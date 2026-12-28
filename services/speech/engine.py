"""Provider-independent Speech Recognition (STT) and Studio Neural Speech Output (TTS) engine.

FREE ElevenLabs-Grade Multi-Engine Neural TTS Pipeline:
1. Kokoro-82M ONNX (`kokoro-onnx` INT8, Apache-2.0) — 100% local CPU, ~0.2x RTF, studio-grade
   English voices (`af_heart`, `af_bella`, `bf_emma`, `am_michael`, `bm_george`).
2. Microsoft Edge Neural Streaming (`edge-tts`) — 100% free, zero API key, true async MP3 chunk
   streaming + exact millisecond `WordBoundary` timestamps for English & native Malayalam
   (`ml-IN-SobhanaNeural`, `ml-IN-MidhunNeural`, `en-IN-NeerjaExpressiveNeural`, `en-US-AvaMultilingualNeural`).
3. Indic Tiny TTS (`sulabhkatiyar/indic-tiny-tts-*`) — 100% offline local CPU fallback for Indian EN & ML.
4. Optional Google Gemini Neural TTS / OpenAI-compatible TTS / Browser Web Speech fallback.

Real-Time Ephemeral STT Pipeline:
- Local CPU `faster-whisper` (INT8, strictly in-memory BytesIO)
- Google Gemini Transcribe 1 (`store=False`)
- OpenAI-compatible Whisper & Browser Web Speech fallback

Child Privacy Guarantee:
- Raw child microphone bytes are processed strictly in ephemeral memory (`store=False`) and NEVER persisted.
"""
from __future__ import annotations

import asyncio
import base64
from collections import OrderedDict
import hashlib
import io
import json
import logging
import shutil
import threading
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Any, AsyncIterator, Dict, List, Optional, Tuple

import httpx

from services.speech.edge_neural_tts import (
    EDGE_VOICE_PRESETS,
    is_edge_tts_available,
    stream_edge_neural_chunks,
    synthesize_edge_neural,
)
from services.speech.indic_tiny import (
    is_indic_tiny_tts_available,
    synthesize_indic_tiny_wav_bytes,
)
from services.speech.kokoro_tts import (
    KOKORO_VOICE_PRESETS,
    is_kokoro_available,
    stream_kokoro_sentence_wavs,
    synthesize_kokoro_wav,
)

logger = logging.getLogger("edux.speech")


@dataclass
class SynthesisResult:
    audio_base64: str
    mime_type: str
    provider: str
    voice_used: str
    duration_sec: float
    word_timings: List[Dict[str, Any]]


_TTS_LRU_CACHE: "OrderedDict[str, Dict[str, Any]]" = OrderedDict()
_TTS_CACHE_LOCK = threading.Lock()
_TTS_CACHE_MAX = 240
_TTS_DISK_CACHE_DIR = Path(__file__).resolve().parents[2] / "storage" / "tts_cache"
_GEMINI_TTS_COOLDOWN_UNTIL: float = 0.0

_WHISPER_LOCK = threading.Lock()
_WHISPER_MODEL: Any = None
_WHISPER_MODEL_NAME: str = ""


def _cache_get(key: str) -> Optional[Dict[str, Any]]:
    with _TTS_CACHE_LOCK:
        val = _TTS_LRU_CACHE.get(key)
        if val is not None:
            _TTS_LRU_CACHE.move_to_end(key)
            return val
    meta_path = _TTS_DISK_CACHE_DIR / f"{key}.json"
    if meta_path.exists():
        try:
            data = json.loads(meta_path.read_text(encoding="utf-8"))
            if isinstance(data, dict) and data.get("audio_base64"):
                with _TTS_CACHE_LOCK:
                    _TTS_LRU_CACHE[key] = data
                    _TTS_LRU_CACHE.move_to_end(key)
                return data
        except Exception:
            return None
    return None


def _cache_put(key: str, payload: Dict[str, Any]) -> None:
    with _TTS_CACHE_LOCK:
        _TTS_LRU_CACHE[key] = payload
        _TTS_LRU_CACHE.move_to_end(key)
        while len(_TTS_LRU_CACHE) > _TTS_CACHE_MAX:
            _TTS_LRU_CACHE.popitem(last=False)
    try:
        _TTS_DISK_CACHE_DIR.mkdir(parents=True, exist_ok=True)
        (_TTS_DISK_CACHE_DIR / f"{key}.json").write_text(
            json.dumps(payload, ensure_ascii=False), encoding="utf-8"
        )
    except Exception:
        pass


def _get_faster_whisper(model_size: str) -> Any:
    global _WHISPER_MODEL, _WHISPER_MODEL_NAME
    if _WHISPER_MODEL is not None and _WHISPER_MODEL_NAME == model_size:
        return _WHISPER_MODEL
    with _WHISPER_LOCK:
        if _WHISPER_MODEL is not None and _WHISPER_MODEL_NAME == model_size:
            return _WHISPER_MODEL
        from faster_whisper import WhisperModel

        cache_dir = Path(__file__).resolve().parents[2] / "storage" / "models" / "whisper"
        cache_dir.mkdir(parents=True, exist_ok=True)
        logger.info("Loading local faster-whisper '%s' (CPU int8)...", model_size)
        _WHISPER_MODEL = WhisperModel(
            model_size,
            device="cpu",
            compute_type="int8",
            download_root=str(cache_dir),
        )
        _WHISPER_MODEL_NAME = model_size
        return _WHISPER_MODEL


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

    def list_voices(self) -> List[Dict[str, Any]]:
        voices: List[Dict[str, Any]] = []
        kokoro_ok = is_kokoro_available()
        edge_ok = is_edge_tts_available()

        if kokoro_ok:
            for key, meta in KOKORO_VOICE_PRESETS.items():
                voices.append(
                    {
                        "id": key,
                        "label": meta["label"],
                        "language": "en",
                        "gender": meta["gender"],
                        "accent": meta["accent"],
                        "engine": "kokoro_82m",
                        "local_offline": True,
                        "supports_word_timings": True,
                    }
                )
        if edge_ok:
            for key, meta in EDGE_VOICE_PRESETS.items():
                voices.append(
                    {
                        "id": key,
                        "label": meta["label"],
                        "language": meta["language"],
                        "gender": meta["gender"],
                        "accent": meta["accent"],
                        "engine": "edge_neural",
                        "local_offline": False,
                        "supports_word_timings": True,
                    }
                )
        if is_indic_tiny_tts_available():
            voices.append(
                {
                    "id": "indic_offline",
                    "label": "Indic Tiny (Offline EN/ML)",
                    "language": "both",
                    "gender": "female",
                    "accent": "Indian Local",
                    "engine": "indic_tiny_tts",
                    "local_offline": True,
                    "supports_word_timings": False,
                }
            )
        return voices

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
        kokoro_ready = is_kokoro_available()
        edge_ready = is_edge_tts_available()
        indic_ready = is_indic_tiny_tts_available()

        effective_stt = "browser_fallback"
        if self.stt_provider == "faster_whisper" and fw_installed:
            effective_stt = "faster_whisper"
        elif self.stt_provider == "gemini" and gemini_ready:
            effective_stt = "gemini"
        elif fw_installed:
            effective_stt = "faster_whisper"
        elif self.stt_provider == "openai_compatible" and openai_ready:
            effective_stt = "openai_compatible"

        effective_tts = "browser_fallback"
        if self.tts_provider in ("hybrid_neural", "kokoro_onnx", "kokoro") and (kokoro_ready or edge_ready):
            effective_tts = "kokoro_82m+edge_neural" if (kokoro_ready and edge_ready) else (
                "kokoro_82m" if kokoro_ready else "edge_neural"
            )
        elif self.tts_provider == "edge_tts" and edge_ready:
            effective_tts = "edge_neural"
        elif self.tts_provider == "indic_tiny_tts" and indic_ready:
            effective_tts = "indic_tiny_tts"
        elif self.tts_provider == "gemini" and gemini_ready:
            effective_tts = "gemini"
        elif self.tts_provider == "piper" and piper_found:
            effective_tts = "piper"
        elif self.tts_provider == "openai_compatible" and openai_ready:
            effective_tts = "openai_compatible"
        elif kokoro_ready:
            effective_tts = "kokoro_82m"
        elif edge_ready:
            effective_tts = "edge_neural"

        return {
            "configured_stt": self.stt_provider,
            "effective_stt": effective_stt,
            "configured_tts": self.tts_provider,
            "effective_tts": effective_tts,
            "kokoro_82m_available": kokoro_ready,
            "edge_neural_available": edge_ready,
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
            "voices": self.list_voices(),
            "streaming_supported": kokoro_ready or edge_ready,
            "raw_audio_retention": "none_ephemeral_only",
        }

    async def transcribe_ephemeral_audio(
        self, audio_bytes: bytes, language: str = "en", mime_type: str = "audio/webm"
    ) -> Optional[str]:
        """Transcribe ephemeral child audio strictly in memory (`store=False`) and discard bytes immediately."""
        if not audio_bytes:
            return None

        # 1. Try local CPU faster-whisper first when configured or as fast local engine
        if self.stt_provider in ("faster_whisper", "hybrid"):
            text = await self._transcribe_faster_whisper(audio_bytes, language)
            if text:
                return text

        # 2. Try Gemini Transcribe 1 (`store=False`)
        if self.stt_provider in ("gemini", "hybrid") and self.gemini_api_key:
            text = await self._transcribe_gemini(audio_bytes, language, mime_type)
            if text:
                return text

        # 3. Fallback to local faster-whisper even if primary was Gemini and it failed/timed out
        if self.stt_provider == "gemini":
            text = await self._transcribe_faster_whisper(audio_bytes, language)
            if text:
                return text

        # 4. OpenAI-compatible Whisper endpoint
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

    async def _transcribe_faster_whisper(self, audio_bytes: bytes, language: str) -> Optional[str]:
        try:
            import faster_whisper  # type: ignore  # noqa: F401
        except ImportError:
            return None

        def _sync_fw() -> Optional[str]:
            model = _get_faster_whisper(self.faster_whisper_model or "tiny")
            bio = io.BytesIO(audio_bytes)
            segments, _ = model.transcribe(
                bio,
                language="ml" if language == "ml" else "en",
                beam_size=1,
                vad_filter=True,
            )
            joined = " ".join(seg.text.strip() for seg in segments if seg.text.strip()).strip()
            return joined or None

        try:
            return await asyncio.wait_for(asyncio.to_thread(_sync_fw), timeout=16.0)
        except Exception as exc:
            logger.debug("faster-whisper transcription fallback: %s", exc)
            return None

    async def _transcribe_gemini(
        self, audio_bytes: bytes, language: str, mime_type: str
    ) -> Optional[str]:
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

    def is_gemini_tts_cooling_down(self) -> bool:
        return time.monotonic() < _GEMINI_TTS_COOLDOWN_UNTIL

    def _choose_tts_route(self, language: str, voice: Optional[str]) -> str:
        """Select optimal neural engine based on language, requested voice, and configured provider."""
        v = (voice or "").strip().lower()
        if v.startswith("edge_") or v.endswith("neural"):
            return "edge_neural"
        if v in KOKORO_VOICE_PRESETS:
            return "kokoro_82m" if language == "en" else "edge_neural"
        if v == "indic_offline":
            return "indic_tiny_tts"

        if self.tts_provider == "indic_tiny_tts":
            return "indic_tiny_tts"
        if self.tts_provider == "edge_tts":
            return "edge_neural"
        if self.tts_provider == "gemini":
            return "gemini"
        if self.tts_provider == "openai_compatible":
            return "openai_compatible"

        # Default hybrid_neural / kokoro_onnx:
        # - English: Kokoro-82M ONNX local studio CPU (ElevenLabs-grade, zero quota)
        # - Malayalam: Edge Neural (ml-IN-SobhanaNeural / MidhunNeural, native clarity + exact word timings)
        if language == "ml":
            return "edge_neural" if is_edge_tts_available() else "indic_tiny_tts"
        return "kokoro_82m" if is_kokoro_available() else (
            "edge_neural" if is_edge_tts_available() else "indic_tiny_tts"
        )

    async def synthesize_rich(
        self,
        text: str,
        *,
        language: str = "en",
        voice: Optional[str] = None,
        speed: float = 1.0,
    ) -> Optional[SynthesisResult]:
        """Synthesize studio neural speech returning audio, mime, engine name, duration, and word timings."""
        global _GEMINI_TTS_COOLDOWN_UNTIL
        cleaned = " ".join(text.strip().split())[:1150]
        if len(cleaned) < 2:
            return None

        eff_voice = (voice or self.indic_tiny_tts_voice or "af_heart").strip()
        safe_speed = round(max(0.75, min(1.4, float(speed or 1.0))), 2)
        route = self._choose_tts_route(language, eff_voice)

        cache_key = hashlib.sha256(
            f"v3studio:{route}:{eff_voice}:{safe_speed}:{language}:{cleaned}".encode("utf-8")
        ).hexdigest()
        cached = _cache_get(cache_key)
        if cached:
            return SynthesisResult(
                audio_base64=str(cached["audio_base64"]),
                mime_type=str(cached["mime_type"]),
                provider=str(cached["provider"]),
                voice_used=str(cached.get("voice_used", eff_voice)),
                duration_sec=float(cached.get("duration_sec", 0.0)),
                word_timings=list(cached.get("word_timings", [])),
            )

        # Build prioritized fallback chain so audio ALWAYS succeeds with highest quality available
        chain: List[str] = [route]
        if language == "en":
            for fb in ("kokoro_82m", "edge_neural", "indic_tiny_tts"):
                if fb not in chain:
                    chain.append(fb)
        else:
            for fb in ("edge_neural", "indic_tiny_tts"):
                if fb not in chain:
                    chain.append(fb)

        for engine_name in chain:
            if engine_name == "kokoro_82m" and language == "en" and is_kokoro_available():
                try:
                    wav_bytes, timings, dur = await asyncio.wait_for(
                        asyncio.to_thread(
                            synthesize_kokoro_wav,
                            cleaned,
                            voice=eff_voice,
                            speed=safe_speed,
                        ),
                        timeout=18.0,
                    )
                    if wav_bytes:
                        res = SynthesisResult(
                            audio_base64=base64.b64encode(wav_bytes).decode("ascii"),
                            mime_type="audio/wav",
                            provider="kokoro_82m",
                            voice_used=eff_voice,
                            duration_sec=dur,
                            word_timings=timings,
                        )
                        _cache_put(cache_key, res.__dict__)
                        return res
                except Exception as exc:
                    logger.warning("Kokoro synthesis failed, falling back: %s", exc)

            elif engine_name == "edge_neural" and is_edge_tts_available():
                try:
                    mp3_bytes, timings, dur = await asyncio.wait_for(
                        synthesize_edge_neural(
                            cleaned,
                            language=language,
                            voice=eff_voice,
                            speed=safe_speed,
                        ),
                        timeout=15.0,
                    )
                    if mp3_bytes:
                        res = SynthesisResult(
                            audio_base64=base64.b64encode(mp3_bytes).decode("ascii"),
                            mime_type="audio/mpeg",
                            provider="edge_neural",
                            voice_used=eff_voice,
                            duration_sec=dur,
                            word_timings=timings,
                        )
                        _cache_put(cache_key, res.__dict__)
                        return res
                except Exception as exc:
                    logger.warning("Edge Neural synthesis failed, falling back: %s", exc)

            elif engine_name == "indic_tiny_tts" and is_indic_tiny_tts_available():
                try:
                    indic_voice = "male" if "male" in eff_voice.lower() or eff_voice in ("am_michael", "bm_george", "edge_midhun", "edge_andrew", "edge_prabhat") else "female"
                    wav_bytes = await asyncio.wait_for(
                        asyncio.to_thread(
                            synthesize_indic_tiny_wav_bytes,
                            text=cleaned,
                            language=language,
                            en_repo=self.indic_tiny_tts_en_model,
                            ml_repo=self.indic_tiny_tts_ml_model,
                            voice=indic_voice,
                        ),
                        timeout=20.0,
                    )
                    if wav_bytes:
                        res = SynthesisResult(
                            audio_base64=base64.b64encode(wav_bytes).decode("ascii"),
                            mime_type="audio/wav",
                            provider="indic_tiny_tts",
                            voice_used=indic_voice,
                            duration_sec=0.0,
                            word_timings=[],
                        )
                        _cache_put(cache_key, res.__dict__)
                        return res
                except Exception as exc:
                    logger.warning("Indic Tiny TTS failed: %s", exc)

            elif engine_name == "gemini" and self.gemini_api_key:
                if time.monotonic() < _GEMINI_TTS_COOLDOWN_UNTIL:
                    continue
                res = await self._synthesize_gemini(cleaned)
                if res:
                    _cache_put(cache_key, res.__dict__)
                    return res

            elif engine_name == "openai_compatible" and self.openai_base_url and self.openai_api_key:
                try:
                    async with httpx.AsyncClient(timeout=10.0) as client:
                        r = await client.post(
                            f"{self.openai_base_url}/audio/speech",
                            headers={"Authorization": f"Bearer {self.openai_api_key}"},
                            json={"model": "tts-1", "voice": "nova", "input": cleaned},
                        )
                        if r.status_code == 200:
                            res = SynthesisResult(
                                audio_base64=base64.b64encode(r.content).decode("ascii"),
                                mime_type="audio/mpeg",
                                provider="openai_compatible",
                                voice_used="nova",
                                duration_sec=0.0,
                                word_timings=[],
                            )
                            _cache_put(cache_key, res.__dict__)
                            return res
                except Exception:
                    continue

        return None

    async def _synthesize_gemini(self, cleaned: str) -> Optional[SynthesisResult]:
        global _GEMINI_TTS_COOLDOWN_UNTIL

        def _sync_gemini_tts() -> Optional[Tuple[str, str]]:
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
                return str(out_audio.data), str(getattr(out_audio, "mime_type", None) or "audio/wav")
            return None

        try:
            out = await asyncio.wait_for(asyncio.to_thread(_sync_gemini_tts), timeout=14.0)
            if out:
                return SynthesisResult(
                    audio_base64=out[0],
                    mime_type=out[1],
                    provider="gemini",
                    voice_used="Kore",
                    duration_sec=0.0,
                    word_timings=[],
                )
        except Exception as exc:
            msg = str(exc).lower()
            if "429" in msg or "rate limit" in msg or "too_many_requests" in msg or "quota" in msg:
                _GEMINI_TTS_COOLDOWN_UNTIL = time.monotonic() + (300.0 if "per day" in msg else 45.0)
        return None

    async def synthesize_segment_base64(
        self,
        text: str,
        language: str = "en",
        voice: Optional[str] = None,
        speed: float = 1.0,
    ) -> Optional[Tuple[str, str]]:
        """Backwards-compatible helper returning `(base64_audio, mime_type)`."""
        res = await self.synthesize_rich(text, language=language, voice=voice, speed=speed)
        if not res:
            return None
        return res.audio_base64, res.mime_type

    async def stream_audio_bytes(
        self,
        text: str,
        *,
        language: str = "en",
        voice: Optional[str] = None,
        speed: float = 1.0,
    ) -> Tuple[str, AsyncIterator[bytes]]:
        """Return `(media_type, async_byte_iterator)` for real-time HTTP streaming audio."""
        cleaned = " ".join(text.strip().split())[:1150]
        route = self._choose_tts_route(language, voice)

        if route == "edge_neural" and is_edge_tts_available():
            async def _edge_gen() -> AsyncIterator[bytes]:
                async for chunk in stream_edge_neural_chunks(
                    cleaned, language=language, voice=voice, speed=speed
                ):
                    yield chunk
            return "audio/mpeg", _edge_gen()

        # For Kokoro / local WAV, synthesize and stream in 32KB frames for immediate playback start
        res = await self.synthesize_rich(cleaned, language=language, voice=voice, speed=speed)
        if not res:
            async def _empty() -> AsyncIterator[bytes]:
                if False:
                    yield b""
            return "audio/wav", _empty()

        raw = base64.b64decode(res.audio_base64)
        async def _chunked() -> AsyncIterator[bytes]:
            step = 32768
            for i in range(0, len(raw), step):
                yield raw[i : i + step]
                await asyncio.sleep(0)
        return res.mime_type, _chunked()
