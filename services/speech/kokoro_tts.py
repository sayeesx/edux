"""Local CPU studio-grade Neural TTS powered by Kokoro-82M ONNX (`kokoro-onnx`).

Apache-2.0 open-weight 82M-parameter StyleTTS2-class voice model that delivers
ElevenLabs-caliber English prosody, warmth, and natural cadence completely free
and 100% locally on consumer CPUs faster than real-time.
"""
from __future__ import annotations

import io
import logging
import re
import threading
import wave
from pathlib import Path
from typing import Any, Dict, Iterator, List, Optional, Tuple

import numpy as np

logger = logging.getLogger("edux.speech.kokoro")

KOKORO_MODEL_DIR = Path(__file__).resolve().parents[2] / "storage" / "models" / "kokoro"
KOKORO_MODEL_CANDIDATES = (
    "kokoro-v1.0.int8.onnx",
    "kokoro-v1.0.onnx",
    "kokoro-v1.0.fp16.onnx",
)
KOKORO_VOICES_FILENAME = "voices-v1.0.bin"

KOKORO_VOICE_PRESETS: Dict[str, Dict[str, str]] = {
    "af_heart": {
        "id": "af_heart",
        "label": "Heart (Studio Warm Female)",
        "lang": "en-us",
        "gender": "female",
        "accent": "US Studio",
    },
    "af_bella": {
        "id": "af_bella",
        "label": "Bella (Expressive Teacher Female)",
        "lang": "en-us",
        "gender": "female",
        "accent": "US Studio",
    },
    "bf_emma": {
        "id": "bf_emma",
        "label": "Emma (Crisp British Female)",
        "lang": "en-gb",
        "gender": "female",
        "accent": "UK Studio",
    },
    "am_michael": {
        "id": "am_michael",
        "label": "Michael (Engaging Studio Male)",
        "lang": "en-us",
        "gender": "male",
        "accent": "US Studio",
    },
    "bm_george": {
        "id": "bm_george",
        "label": "George (Calm British Male)",
        "lang": "en-gb",
        "gender": "male",
        "accent": "UK Studio",
    },
}

_KOKORO_LOCK = threading.Lock()
_KOKORO_INSTANCE: Any = None


def _resolve_model_paths() -> Optional[Tuple[Path, Path]]:
    voices_path = KOKORO_MODEL_DIR / KOKORO_VOICES_FILENAME
    if not voices_path.exists() or voices_path.stat().st_size < 1_000_000:
        return None
    for cand in KOKORO_MODEL_CANDIDATES:
        p = KOKORO_MODEL_DIR / cand
        if p.exists() and p.stat().st_size > 20_000_000:
            return p, voices_path
    return None


def is_kokoro_available() -> bool:
    try:
        import kokoro_onnx  # noqa: F401
    except ImportError:
        return False
    return _resolve_model_paths() is not None


def _get_kokoro() -> Any:
    global _KOKORO_INSTANCE
    if _KOKORO_INSTANCE is not None:
        return _KOKORO_INSTANCE
    with _KOKORO_LOCK:
        if _KOKORO_INSTANCE is not None:
            return _KOKORO_INSTANCE
        paths = _resolve_model_paths()
        if not paths:
            raise RuntimeError("Kokoro ONNX model weights not found in storage/models/kokoro.")
        from kokoro_onnx import Kokoro

        model_path, voices_path = paths
        logger.info("Loading Kokoro-82M ONNX voice engine from %s", model_path.name)
        _KOKORO_INSTANCE = Kokoro(str(model_path), str(voices_path))
        return _KOKORO_INSTANCE


_FRACTION_WORDS = {
    "1/2": "one half",
    "1/3": "one third",
    "2/3": "two thirds",
    "1/4": "one quarter",
    "3/4": "three quarters",
    "1/5": "one fifth",
    "2/5": "two fifths",
    "3/5": "three fifths",
    "1/8": "one eighth",
    "3/8": "three eighths",
}


def normalize_educational_text_for_speech(text: str) -> str:
    """Turn STEM symbols, equations, and units into crisp natural spoken English."""
    s = " ".join(text.strip().split())
    s = s.replace("H₂O", "H 2 O").replace("H2O", "H 2 O")
    s = s.replace("CO₂", "C O 2").replace("CO2", "C O 2")
    s = s.replace("O₂", "oxygen").replace("°C", " degrees Celsius").replace("°F", " degrees Fahrenheit")
    s = s.replace("×", " times ").replace("÷", " divided by ").replace("≠", " does not equal ")
    s = s.replace("≤", " is less than or equal to ").replace("≥", " is greater than or equal to ")
    s = s.replace("→", " gives ").replace("⇒", " implies ").replace("—", ", ").replace("–", " to ")
    s = re.sub(r"\bf\s*\(\s*x\s*\)", "f of x", s)
    s = re.sub(r"\bg\s*\(\s*x\s*\)", "g of x", s)
    s = re.sub(r"\bf\s*\(\s*(\d+)\s*\)", r"f of \1", s)
    s = re.sub(r"₹\s*(\d+)(?:\.(\d+))?", lambda m: f"{m.group(1)} rupees" + (f" and {m.group(2)} paise" if m.group(2) else ""), s)
    for frac, spoken in _FRACTION_WORDS.items():
        s = re.sub(rf"(?<!\d){re.escape(frac)}(?!\d)", spoken, s)
    s = re.sub(r"(?<=\w)\s*=\s*(?=\w|\d)", " equals ", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


def resolve_kokoro_voice(voice: Optional[str]) -> Tuple[str, str]:
    v = (voice or "af_heart").strip().lower()
    if v in KOKORO_VOICE_PRESETS:
        preset = KOKORO_VOICE_PRESETS[v]
        return preset["id"], preset["lang"]
    if v == "male":
        return "am_michael", "en-us"
    if v in ("female", "default", ""):
        return "af_heart", "en-us"
    if v.startswith("kokoro:"):
        cand = v.split(":", 1)[1]
        if cand in KOKORO_VOICE_PRESETS:
            p = KOKORO_VOICE_PRESETS[cand]
            return p["id"], p["lang"]
    return "af_heart", "en-us"


def _split_sentences(text: str) -> List[str]:
    parts = [p.strip() for p in re.split(r"(?<=[.!?])\s+", text) if p.strip()]
    return parts or [text]


def _polish_waveform(samples: np.ndarray, sr: int) -> np.ndarray:
    """Apply broadcast RMS leveling, soft peak limiting, and gentle cosine edge fades."""
    arr = np.asarray(samples, dtype=np.float32)
    if arr.size == 0:
        return arr
    # Trim leading/trailing dead air while preserving natural breath
    abs_arr = np.abs(arr)
    nz = np.where(abs_arr > 0.004)[0]
    if nz.size > 0:
        pad = int(0.03 * sr)
        start = max(0, int(nz[0]) - pad)
        end = min(arr.size, int(nz[-1]) + pad)
        arr = arr[start:end]
    # Broadcast RMS target (~-17 dBFS)
    rms = float(np.sqrt(np.mean(arr * arr)) + 1e-8)
    target_rms = 0.14
    gain = min(3.2, max(0.35, target_rms / rms))
    arr = np.tanh(arr * gain * 0.95) * 0.94
    fade = min(int(0.012 * sr), arr.size // 4)
    if fade > 8:
        ramp = 0.5 * (1.0 - np.cos(np.linspace(0.0, np.pi, fade, dtype=np.float32)))
        arr[:fade] *= ramp
        arr[-fade:] *= ramp[::-1]
    return arr


def _samples_to_wav_bytes(samples: np.ndarray, sr: int) -> bytes:
    pcm16 = np.clip(samples * 32767.0, -32768.0, 32767.0).astype(np.int16)
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm16.tobytes())
    return buf.getvalue()


def _estimate_word_timings(
    sentence: str, start_offset: float, duration: float
) -> List[Dict[str, Any]]:
    words = [w for w in sentence.split() if w]
    if not words or duration <= 0:
        return []
    weights = [max(2.0, len(re.sub(r"[^\w]", "", w)) + (1.8 if w.endswith((",", ";", ":")) else 0.0)) for w in words]
    total_w = sum(weights) or 1.0
    cursor = start_offset
    out: List[Dict[str, Any]] = []
    for w, wt in zip(words, weights):
        dur = duration * (wt / total_w)
        out.append({"word": w, "start": round(cursor, 3), "end": round(cursor + dur, 3)})
        cursor += dur
    return out


def synthesize_kokoro_wav(
    text: str,
    *,
    voice: Optional[str] = "af_heart",
    speed: float = 1.0,
) -> Tuple[bytes, List[Dict[str, Any]], float]:
    """Synthesize natural studio English speech on local CPU via Kokoro-82M ONNX.

    Returns `(wav_bytes, word_timings, duration_seconds)`.
    """
    kokoro = _get_kokoro()
    voice_id, lang_code = resolve_kokoro_voice(voice)
    safe_speed = max(0.75, min(1.4, float(speed or 1.0)))

    raw_sentences = _split_sentences(text.strip())
    chunks: List[np.ndarray] = []
    timings: List[Dict[str, Any]] = []
    sr = 24000
    cursor_sec = 0.0
    pause_sec = 0.20

    for idx, orig_sent in enumerate(raw_sentences):
        spoken = normalize_educational_text_for_speech(orig_sent)
        if not spoken:
            continue
        samples, sample_rate = kokoro.create(spoken, voice=voice_id, speed=safe_speed, lang=lang_code)
        sr = int(sample_rate or 24000)
        polished = _polish_waveform(samples, sr)
        dur = polished.size / float(sr)
        timings.extend(_estimate_word_timings(orig_sent, cursor_sec, dur))
        chunks.append(polished)
        cursor_sec += dur
        if idx < len(raw_sentences) - 1:
            gap = np.zeros(int(pause_sec * sr), dtype=np.float32)
            chunks.append(gap)
            cursor_sec += pause_sec

    if not chunks:
        return b"", [], 0.0

    full_audio = np.concatenate(chunks)
    wav_bytes = _samples_to_wav_bytes(full_audio, sr)
    return wav_bytes, timings, round(full_audio.size / float(sr), 3)


def stream_kokoro_sentence_wavs(
    text: str,
    *,
    voice: Optional[str] = "af_heart",
    speed: float = 1.0,
) -> Iterator[Tuple[str, bytes, List[Dict[str, Any]], float]]:
    """Yield `(sentence, wav_bytes, word_timings, duration_sec)` sentence-by-sentence for low-latency streaming."""
    kokoro = _get_kokoro()
    voice_id, lang_code = resolve_kokoro_voice(voice)
    safe_speed = max(0.75, min(1.4, float(speed or 1.0)))
    for orig_sent in _split_sentences(text.strip()):
        spoken = normalize_educational_text_for_speech(orig_sent)
        if not spoken:
            continue
        samples, sample_rate = kokoro.create(spoken, voice=voice_id, speed=safe_speed, lang=lang_code)
        sr = int(sample_rate or 24000)
        polished = _polish_waveform(samples, sr)
        dur = polished.size / float(sr)
        timings = _estimate_word_timings(orig_sent, 0.0, dur)
        yield orig_sent, _samples_to_wav_bytes(polished, sr), timings, round(dur, 3)
