"""Provider-independent Speech Recognition (STT) and Neural Speech Output (TTS) adapters.

Supports:
- Google Gemini 3.8 Neural TTS (`gemini-3.8-flash-lite-tts` / `gemini-3.8-flash-tts`) in English & Malayalam
- Google Gemini Transcribe 1 (`gemini-transcribe-1`) multilingual STT
- Local Faster-Whisper / Piper & OpenAI-compatible audio endpoints
- Browser Web Speech fallback when offline

Child Privacy Guarantee:
- Raw child microphone bytes are processed strictly in ephemeral memory (`store=False`) and NEVER persisted.
"""
import asyncio
import base64
from collections import OrderedDict
import hashlib
import shutil
import time
from pathlib import Path
from threading import Lock
from typing import Any, Dict, Optional

import httpx

from services.speech.indic_tiny import (
    is_indic_tiny_tts_available,
    synthesize_indic_tiny_wav_bytes,
)

_TTS_LRU_CACHE: "OrderedDict[str, str]" = OrderedDict()
_TTS_CACHE_LOCK = Lock()
_TTS_CACHE_MAX = 240
_TTS_DISK_CACHE_DIR = Path(__file__).resolve().parents[2] / "storage" / "tts_cache"
_GEMINI_TTS_COOLDOWN_UNTIL: float = 0.0


def _cache_get(key: str) -> Optional[str]:
    with _TTS_CACHE_LOCK:
        val = _TTS_LRU_CACHE.get(key)
        if val is not None:
            _TTS_LRU_CACHE.move_to_end(key)
            return val
    disk_path = _TTS_DISK_CACHE_DIR / f"{key}.b64"
    if disk_path.exists():
        try:
            b64 = disk_path.read_text(encoding="ascii").strip()
            if b64:
                with _TTS_CACHE_LOCK:
                    _TTS_LRU_CACHE[key] = b64
                    _TTS_LRU_CACHE.move_to_end(key)
                return b64
        except Exception:
            return None
    return None


def _cache_put(key: str, b64_audio: str) -> None:
    with _TTS_CACHE_LOCK:
        _TTS_LRU_CACHE[key] = b64_audio
        _TTS_LRU_CACHE.move_to_end(key)
        while len(_TTS_LRU_CACHE) > _TTS_CACHE_MAX:
            _TTS_LRU_CACHE.popitem(last=False)
    try:
        _TTS_DISK_CACHE_DIR.mkdir(parents=True, exist_ok=True)
        (_TTS_DISK_CACHE_DIR / f"{key}.b64").write_text(b64_audio, encoding="ascii")
    except Exception:
        pass


class SpeechService:
    def __init__(
        self,
        *,
        stt_provider: str,
        tts_provider: str,
        gemini_api_key: str = "",
        gemini_tts_model: str = "gemini-3.8-flash-lite-tts",
        gemini_stt_model: str = "gemini-transcribe-1",
        indic_tiny_tts_en_model: str = "sulabhkatiyar/indic-tiny-tts-english",
        indic_tiny_tts_ml_model: str = "sulabhkatiyar/indic-tiny-tts-malayalam",
        indic_tiny_tts_voice: str = "female",
        faster_whisper_model: str = "tiny",
        piper_binary_path: str = "",
        piper_voice_en: str = "",
        piper_voice_ml: str = "",
        openai_base_url: str = "",
        openai_api_key: str = "",
    ) -> None:
        self.stt_provider = stt_provider
        self.tts_provider = tts_provider
        self.gemini_api_key = gemini_api_key.strip()
        self.gemini_tts_model = gemini_tts_model
        self.gemini_stt_model = gemini_stt_model
        self.indic_tiny_tts_en_model = indic_tiny_tts_en_model
        self.indic_tiny_tts_ml_model = indic_tiny_tts_ml_model
        self.indic_tiny_tts_voice = indic_tiny_tts_voice
        self.faster_whisper_model = faster_whisper_model
        self.piper_binary_path = piper_binary_path
        self.piper_voice_en = piper_voice_en
        self.piper_voice_ml = piper_voice_ml
        self.openai_base_url = openai_base_url.rstrip("/")
        self.openai_api_key = openai_api_key.strip()

    def capabilities(self) -> Dict[str, Any]:
        gemini_ready = bool(self.gemini_api_key)
        piper_found = bool(
            self.piper_binary_path and Path(self.piper_binary_path).exists()
        ) or bool(shutil.which("piper"))
        fw_installed = False
        try:
            import faster_whisper  # type: ignore  # noqa: F401
            fw_installed = True
        except ImportError:
            fw_installed = False

        openai_ready = bool(self.openai_base_url and self.openai_api_key)
        indic_ready = is_indic_tiny_tts_available()

        effective_stt = "browser_fallback"
        if self.stt_provider == "gemini" and gemini_ready:
            effective_stt = "gemini"
        elif self.stt_provider == "faster_whisper" and fw_installed:
            effective_stt = "faster_whisper"
        elif self.stt_provider == "openai_compatible" and openai_ready:
            effective_stt = "openai_compatible"

        effective_tts = "browser_fallback"
        if self.tts_provider == "indic_tiny_tts" and indic_ready:
            effective_tts = "indic_tiny_tts"
        elif self.tts_provider == "gemini" and gemini_ready:
            effective_tts = "gemini"
        elif self.tts_provider == "piper" and piper_found:
            effective_tts = "piper"
        elif self.tts_provider == "openai_compatible" and openai_ready:
            effective_tts = "openai_compatible"

        return {
            "configured_stt": self.stt_provider,
            "effective_stt": effective_stt,
            "configured_tts": self.tts_provider,
            "effective_tts": effective_tts,
            "indic_tiny_tts_available": indic_ready,
            "indic_tiny_tts_models": {
                "en": self.indic_tiny_tts_en_model,
                "ml": self.indic_tiny_tts_ml_model,
                "voice": self.indic_tiny_tts_voice,
            },
            "gemini_audio_available": gemini_ready,
            "faster_whisper_available": fw_installed,
            "piper_available": piper_found,
            "openai_audio_available": openai_ready,
            "raw_audio_retention": "none_ephemeral_only",
        }

    async def transcribe_ephemeral_audio(
        self, audio_bytes: bytes, language: str = "en", mime_type: str = "audio/webm"
    ) -> Optional[str]:
        """Transcribe ephemeral child audio in memory (`store=False`) and discard bytes immediately."""
        if not audio_bytes:
            return None

        if self.stt_provider == "gemini" and self.gemini_api_key:
            b64_data = base64.b64encode(audio_bytes).decode("ascii")
            lang_bcp = "ml-IN" if language == "ml" else "en-IN"

            def _sync_gemini_stt() -> Optional[str]:
                from google import genai

                client = genai.Client(
                    api_key=self.gemini_api_key,
                    http_options={
                        "api_version": "v1beta",
                        "timeout": 12000,
                        "retry_options": {"attempts": 1},
                    },
                )
                interaction = client.interactions.create(
                    model=self.gemini_stt_model,
                    store=False,
                    timeout=12.0,
                    input=[{"type": "audio", "data": b64_data, "mime_type": mime_type}],
                    generation_config={
                        "transcription_config": {
                            "mode": "smart",
                            "language_codes": [lang_bcp],
                        }
                    },
                )
                text = (interaction.output_text or "").strip()
                return text or None

            try:
                return await asyncio.wait_for(asyncio.to_thread(_sync_gemini_stt), timeout=14.0)
            except Exception:
                return None

        if self.stt_provider == "openai_compatible" and self.openai_base_url and self.openai_api_key:
            try:
                async with httpx.AsyncClient(timeout=10.0) as client:
                    files = {"file": ("chunk.webm", audio_bytes, mime_type)}
                    data = {"model": "whisper-1", "language": language}
                    r = await client.post(
                        f"{self.openai_base_url}/audio/transcriptions",
                        headers={"Authorization": f"Bearer {self.openai_api_key}"},
                        files=files,
                        data=data,
                    )
                    if r.status_code == 200:
                        return str(r.json().get("text", "")).strip() or None
            except Exception:
                return None
        return None

    def is_gemini_tts_cooling_down(self) -> bool:
        return time.monotonic() < _GEMINI_TTS_COOLDOWN_UNTIL

    async def synthesize_segment_base64(
        self, text: str, language: str = "en", voice: Optional[str] = None
    ) -> Optional[tuple[str, str]]:
        """Return (base64_audio, mime_type) when neural TTS is active, else None."""
        global _GEMINI_TTS_COOLDOWN_UNTIL
        cleaned = " ".join(text.strip().split())[:1150]
        if len(cleaned) < 2:
            return None

        eff_voice = (voice or self.indic_tiny_tts_voice or "female").lower()
        cache_key = hashlib.sha256(
            f"{self.tts_provider}:v2conv:{eff_voice}:{language}:{cleaned}".encode("utf-8")
        ).hexdigest()
        cached = _cache_get(cache_key)
        if cached:
            mime = "audio/wav" if self.tts_provider in ("indic_tiny_tts", "gemini") else "audio/mpeg"
            return cached, mime

        if self.tts_provider == "indic_tiny_tts" and is_indic_tiny_tts_available():
            try:
                wav_bytes = await asyncio.wait_for(
                    asyncio.to_thread(
                        synthesize_indic_tiny_wav_bytes,
                        text=cleaned,
                        language=language,
                        en_repo=self.indic_tiny_tts_en_model,
                        ml_repo=self.indic_tiny_tts_ml_model,
                        voice=eff_voice,
                    ),
                    timeout=20.0,
                )
                if wav_bytes:
                    b64_wav = base64.b64encode(wav_bytes).decode("ascii")
                    _cache_put(cache_key, b64_wav)
                    return b64_wav, "audio/wav"
            except Exception:
                return None

        if self.tts_provider == "gemini" and self.gemini_api_key:
            if time.monotonic() < _GEMINI_TTS_COOLDOWN_UNTIL:
                return None

            def _sync_gemini_tts() -> Optional[tuple[str, str]]:
                from google import genai

                client = genai.Client(
                    api_key=self.gemini_api_key,
                    http_options={
                        "api_version": "v1beta",
                        "timeout": 12000,
                        "retry_options": {"attempts": 1},
                    },
                )
                interaction = client.interactions.create(
                    model=self.gemini_tts_model,
                    store=False,
                    timeout=12.0,
                    input=[
                        {
                            "type": "user_input",
                            "content": [
                                {
                                    "type": "text",
                                    "text": cleaned,
                                    "annotations": [
                                        {
                                            "type": "speech_metadata",
                                            "speaker": "Teacher",
                                            "style": "warm, clear, calm, encouraging school teacher",
                                        }
                                    ],
                                }
                            ],
                        }
                    ],
                    response_format={"type": "audio"},
                    generation_config={
                        "speech_config": {
                            "speakers": [{"speaker": "Teacher", "voice": "Kore"}],
                        }
                    },
                )
                out_audio = getattr(interaction, "output_audio", None)
                if out_audio and getattr(out_audio, "data", None):
                    b64_str = str(out_audio.data)
                    mime = str(getattr(out_audio, "mime_type", None) or "audio/wav")
                    return b64_str, mime
                return None

            try:
                res = await asyncio.wait_for(asyncio.to_thread(_sync_gemini_tts), timeout=14.0)
                if res:
                    _cache_put(cache_key, res[0])
                    return res
            except Exception as exc:
                msg = str(exc).lower()
                if "429" in msg or "rate limit" in msg or "too_many_requests" in msg or "quota" in msg:
                    # Back off immediately when Free Tier RPD/RPM quota is hit so we never stall requests
                    _GEMINI_TTS_COOLDOWN_UNTIL = time.monotonic() + (300.0 if "per day" in msg else 45.0)
                return None

        if self.tts_provider == "openai_compatible" and self.openai_base_url and self.openai_api_key:
            try:
                async with httpx.AsyncClient(timeout=10.0) as client:
                    r = await client.post(
                        f"{self.openai_base_url}/audio/speech",
                        headers={"Authorization": f"Bearer {self.openai_api_key}"},
                        json={"model": "tts-1", "voice": "nova", "input": cleaned},
                    )
                    if r.status_code == 200:
                        b64_mp3 = base64.b64encode(r.content).decode("ascii")
                        _cache_put(cache_key, b64_mp3)
                        return b64_mp3, "audio/mpeg"
            except Exception:
                return None
        return None
