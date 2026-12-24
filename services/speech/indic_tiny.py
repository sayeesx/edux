"""Natural on-device Indic Tiny TTS engine for Indian English and Malayalam.

Runs 100% locally on CPU/GPU via PyTorch using Sulabh Katiyar's 22.5M-parameter
Indic Tiny TTS models:
- Indian English: `sulabhkatiyar/indic-tiny-tts-english`
- Malayalam:      `sulabhkatiyar/indic-tiny-tts-malayalam`

Naturalness enhancements:
- Conversational speaking style (`style="conv"`) for warm teacher cadence
- Higher-fidelity flow-matching (`n_timesteps=10`, `temperature=0.62`) for smoother timbre
- Spoken-math & science text normalization (fractions, rupees, °C, formulas, stripping emojis)
- Punctuation-aware breath pauses (`.` 200ms, `?`/`!` 260ms) + cosine micro-fades (zero clicks)
- Consistent RMS loudness normalization with soft headroom limiting
"""
import hashlib
import io
import os
import re
import sys
import wave
from pathlib import Path
from threading import Lock
from typing import Any, Dict, List, Optional

os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")

_LOAD_LOCK = Lock()
_INFER_LOCK = Lock()
_LOADED_MODELS: Dict[str, Any] = {}
_CODE_ADDED_TO_PATH = False

_SENTENCE_SPLIT_RE = re.compile(r"(?<=[.!?।])\s+")
_EMOJI_RE = re.compile(
    "["
    "\U0001F300-\U0001F9FF"
    "\U0001FA00-\U0001FAFF"
    "\u2600-\u27BF"
    "\uFE0F"
    "\u200D"
    "]+",
    flags=re.UNICODE,
)

_COMMON_FRACTIONS_EN = {
    "1/2": "one half",
    "1/3": "one third",
    "2/3": "two thirds",
    "1/4": "one quarter",
    "2/4": "two quarters",
    "3/4": "three quarters",
    "1/5": "one fifth",
    "2/5": "two fifths",
    "1/6": "one sixth",
    "2/6": "two sixths",
    "3/6": "three sixths",
    "1/8": "one eighth",
    "3/8": "three eighths",
    "4/8": "four eighths",
    "7/8": "seven eighths",
    "5/10": "five tenths",
    "9/12": "nine twelfths",
    "6/12": "six twelfths",
    "3/12": "three twelfths",
    "12/12": "twelve twelfths",
}


def _prepare_spoken_text(text: str, language: str) -> str:
    """Convert raw educational text (with emojis, math, units) into natural spoken phrasing."""
    s = _EMOJI_RE.sub(" ", text)
    s = s.replace("—", ", ").replace("–", ", ").replace("•", ", ")
    s = s.replace("↑", "").replace("↓", "").replace("→", " to ")

    if language == "ml":
        s = re.sub(r"(\d+(?:\.\d+)?)\s*°C", r"\1 ഡിഗ്രി സെൽഷ്യസ്", s)
        s = s.replace("H₂O", "എച്ച് ടു ഓ").replace("H2O", "എച്ച് ടു ഓ")
        s = s.replace("CO₂", "കാർബൺ ഡൈ ഓക്സൈഡ്").replace("O₂", "ഓക്സിജൻ")
        s = s.replace("×", " ഗുണം ").replace("=", " സമം ")
        s = re.sub(r"\s+", " ", s).strip()
        return s

    # Indian English natural verbalization
    s = re.sub(
        r"₹\s*(\d+)\.(\d{2})\b",
        lambda m: f"{m.group(1)} rupees and {int(m.group(2))} paise"
        if int(m.group(2)) > 0
        else f"{m.group(1)} rupees",
        s,
    )
    s = re.sub(r"₹\s*(\d[\d,]*)", lambda m: f"{m.group(1).replace(',', '')} rupees", s)
    s = re.sub(r"(-?\d+(?:\.\d+)?)\s*°C", r"\1 degrees Celsius", s)
    s = s.replace("°", " degrees ")
    s = s.replace("H₂O", "H 2 O").replace("H2O", "H 2 O")
    s = s.replace("CO₂", "carbon dioxide").replace("O₂", "oxygen")
    s = re.sub(r"\bsq\s*m\b", "square metres", s, flags=re.IGNORECASE)
    s = re.sub(r"\bsq\s*cm\b", "square centimetres", s, flags=re.IGNORECASE)
    s = re.sub(r"\b(\d+)\s*m\b", r"\1 metres", s)
    s = re.sub(r"\b(\d+)\s*cm\b", r"\1 centimetres", s)
    s = re.sub(r"\bLCM\b", "L C M", s)
    s = re.sub(r"\bHCF\b", "H C F", s)
    s = re.sub(r"\b3D\b", "3 D", s)
    s = re.sub(r"\b2D\b", "2 D", s)

    for frac, spoken in _COMMON_FRACTIONS_EN.items():
        s = re.sub(rf"(?<!\d){re.escape(frac)}(?!\d)", spoken, s)
    s = re.sub(r"(?<!\d)(\d+)/(\d+)(?!\d)", r"\1 over \2", s)

    s = s.replace("×", " times ").replace("÷", " divided by ")
    s = re.sub(r"\s*\+\s*", " plus ", s)
    s = re.sub(r"\s*=\s*", " equals ", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


def _split_for_tts(text: str, max_chars: int = 200) -> List[str]:
    """Break narration into well-paced sentences for expressive intonation."""
    cleaned = " ".join(text.strip().split())
    if not cleaned:
        return []
    raw_sentences = _SENTENCE_SPLIT_RE.split(cleaned)
    chunks: List[str] = []
    for sent in raw_sentences:
        sent = sent.strip()
        if not sent:
            continue
        if len(sent) <= max_chars:
            chunks.append(sent)
            continue
        parts = re.split(r"(?<=[,;:])\s+", sent)
        buf = ""
        for p in parts:
            if len(buf) + len(p) + 1 <= max_chars:
                buf = f"{buf} {p}".strip()
            else:
                if buf:
                    chunks.append(buf)
                if len(p) <= max_chars:
                    buf = p
                else:
                    words = p.split(" ")
                    cur = ""
                    for w in words:
                        if len(cur) + len(w) + 1 <= max_chars:
                            cur = f"{cur} {w}".strip()
                        else:
                            if cur:
                                chunks.append(cur)
                            cur = w
                    buf = cur
        if buf:
            chunks.append(buf)
    return chunks


def is_indic_tiny_tts_available() -> bool:
    """Return True if local torch + numpy + safetensors + huggingface_hub are installed."""
    try:
        import huggingface_hub  # noqa: F401
        import numpy  # noqa: F401
        import safetensors  # noqa: F401
        import torch  # noqa: F401

        return True
    except ImportError:
        return False


def _resolve_model_dir(repo_or_path: str) -> str:
    p = Path(repo_or_path)
    if p.exists() and p.is_dir():
        return str(p)
    from huggingface_hub import snapshot_download

    try:
        return snapshot_download(
            repo_or_path,
            ignore_patterns=["onnx/*"],
            local_files_only=True,
        )
    except Exception:
        return snapshot_download(
            repo_or_path,
            ignore_patterns=["onnx/*"],
        )


def _get_model(repo_or_path: str) -> Any:
    global _CODE_ADDED_TO_PATH
    with _LOAD_LOCK:
        cached = _LOADED_MODELS.get(repo_or_path)
        if cached is not None:
            return cached
        model_dir = _resolve_model_dir(repo_or_path)
        if not _CODE_ADDED_TO_PATH:
            if model_dir not in sys.path:
                sys.path.insert(0, model_dir)
            _CODE_ADDED_TO_PATH = True
        from indic_tiny_tts import TinyTTS  # type: ignore

        model = TinyTTS.from_pretrained(model_dir)
        # Tune for warm, natural, teacher-grade conversational clarity
        model.n_timesteps = 10
        model.temperature = 0.62
        model.pause_s = 0.16
        try:
            model.style = "conv"
        except Exception:
            pass
        _LOADED_MODELS[repo_or_path] = model
        return model


def _apply_micro_fade(arr: Any, sr: int, fade_ms: float = 12.0) -> Any:
    """Apply smooth raised-cosine fade-in/out to eliminate clicks between chunks."""
    import numpy as np

    n = int(sr * fade_ms / 1000.0)
    if arr.size < n * 2 or n <= 1:
        return arr
    out = arr.copy()
    ramp = 0.5 * (1.0 - np.cos(np.linspace(0.0, np.pi, n, dtype=np.float32)))
    out[:n] *= ramp
    out[-n:] *= ramp[::-1]
    return out


def synthesize_indic_tiny_wav_bytes(
    *,
    text: str,
    language: str,
    en_repo: str = "sulabhkatiyar/indic-tiny-tts-english",
    ml_repo: str = "sulabhkatiyar/indic-tiny-tts-malayalam",
    voice: str = "female",
    speed: Optional[float] = None,
) -> Optional[bytes]:
    """Synthesize natural conversational speech locally into 24 kHz 16-bit mono WAV bytes."""
    import numpy as np

    spoken = _prepare_spoken_text(text, language)
    chunks = _split_for_tts(spoken)
    if not chunks:
        return None

    repo = ml_repo if language == "ml" else en_repo
    voice_choice = "male" if voice.lower() == "male" else "female"
    # Warm unhurried classroom pace (children aged 8-12)
    eff_speed = speed if speed is not None else (0.95 if language == "ml" else 0.93)
    model = _get_model(repo)
    sample_rate = int(getattr(model, "sample_rate", 24000) or 24000)

    # Consistent per-language speaker seed so voice timbre stays stable across chunks
    base_seed = 4242 if language == "en" else 7373

    pieces: List[Any] = []
    with _INFER_LOCK:
        for idx, chunk in enumerate(chunks):
            chunk_seed = (base_seed + int(hashlib.md5(chunk.encode("utf-8")).hexdigest()[:4], 16) % 7)
            wav_arr = model.synthesize(
                chunk,
                voice=voice_choice,
                speed=eff_speed,
                seed=chunk_seed,
            )
            arr = np.asarray(wav_arr, dtype=np.float32).reshape(-1)
            if arr.size > 0:
                arr = _apply_micro_fade(arr, sample_rate, fade_ms=12.0)
                pieces.append(arr)
                if idx < len(chunks) - 1:
                    # Punctuation-aware natural breath pause
                    pause_sec = 0.27 if chunk.endswith(("?", "!")) else 0.20
                    pieces.append(np.zeros(int(sample_rate * pause_sec), dtype=np.float32))

    if not pieces:
        return None

    full = np.concatenate(pieces)
    # Trim extreme leading/trailing dead silence while preserving 40ms natural room tail
    active = np.where(np.abs(full) > 0.004)[0]
    if active.size > 0:
        pad = int(sample_rate * 0.04)
        lo = max(0, int(active[0]) - pad)
        hi = min(full.size, int(active[-1]) + pad)
        full = full[lo:hi]

    # Gentle RMS loudness normalization (-18 dBFS target) + soft limiter for broadcast warmth
    rms = float(np.sqrt(np.mean(full * full))) if full.size else 0.0
    if rms > 1e-5:
        target_rms = 0.13
        gain = min(2.4, max(0.5, target_rms / rms))
        full = full * gain
    peak = float(np.max(np.abs(full))) if full.size else 0.0
    if peak > 0.94:
        full = np.tanh(full * 1.05) * 0.93

    pcm16 = np.clip(full * 32767.0, -32768.0, 32767.0).astype(np.int16)

    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(pcm16.tobytes())
    return buf.getvalue()
