"""FREE Microsoft Edge Neural Streaming TTS with exact millisecond WordBoundary timestamps.

Provides studio-grade neural speech in both English (US/UK/Indian Expressive) and native
Malayalam (`ml-IN-SobhanaNeural`, `ml-IN-MidhunNeural`) with zero API keys or usage fees,
plus true async audio streaming and exact word-level karaoke & lip-sync timing metadata.
"""
from __future__ import annotations

import logging
from typing import Any, AsyncIterator, Dict, List, Optional, Tuple

from services.speech.kokoro_tts import normalize_educational_text_for_speech

logger = logging.getLogger("edux.speech.edge_neural")

EDGE_VOICE_PRESETS: Dict[str, Dict[str, str]] = {
    "edge_neerja": {
        "id": "en-IN-NeerjaExpressiveNeural",
        "label": "Neerja (Indian English Expressive)",
        "language": "en",
        "gender": "female",
        "accent": "Indian EN",
    },
    "edge_ava": {
        "id": "en-US-AvaMultilingualNeural",
        "label": "Ava (Expressive Multilingual Female)",
        "language": "en",
        "gender": "female",
        "accent": "US Neural",
    },
    "edge_andrew": {
        "id": "en-US-AndrewMultilingualNeural",
        "label": "Andrew (Warm Multilingual Male)",
        "language": "en",
        "gender": "male",
        "accent": "US Neural",
    },
    "edge_prabhat": {
        "id": "en-IN-PrabhatNeural",
        "label": "Prabhat (Indian English Male)",
        "language": "en",
        "gender": "male",
        "accent": "Indian EN",
    },
    "edge_sobhana": {
        "id": "ml-IN-SobhanaNeural",
        "label": "Sobhana (മലയാളം Neural Female)",
        "language": "ml",
        "gender": "female",
        "accent": "Malayalam",
    },
    "edge_midhun": {
        "id": "ml-IN-MidhunNeural",
        "label": "Midhun (മലയാളം Neural Male)",
        "language": "ml",
        "gender": "male",
        "accent": "Malayalam",
    },
}


def is_edge_tts_available() -> bool:
    try:
        import edge_tts  # noqa: F401
        return True
    except ImportError:
        return False


def resolve_edge_voice(language: str, voice: Optional[str] = None) -> str:
    v = (voice or "").strip()
    if v in EDGE_VOICE_PRESETS:
        return EDGE_VOICE_PRESETS[v]["id"]
    if v.endswith("Neural"):
        return v
    v_low = v.lower()
    if language == "ml":
        if v_low in ("male", "edge_midhun", "midhun", "am_michael", "bm_george"):
            return "ml-IN-MidhunNeural"
        return "ml-IN-SobhanaNeural"
    if v_low in ("male", "edge_andrew", "andrew", "am_michael", "bm_george"):
        return "en-US-AndrewMultilingualNeural"
    if v_low in ("edge_prabhat", "prabhat"):
        return "en-IN-PrabhatNeural"
    if v_low in ("edge_ava", "ava", "af_heart", "af_bella"):
        return "en-US-AvaMultilingualNeural"
    return "en-IN-NeerjaExpressiveNeural"


def _speed_to_edge_rate(speed: float) -> str:
    safe = max(0.75, min(1.5, float(speed or 1.0)))
    pct = int(round((safe - 1.0) * 100))
    return f"+{pct}%" if pct >= 0 else f"{pct}%"


def _prepare_text(text: str, language: str) -> str:
    if language == "ml":
        return " ".join(text.strip().split())
    return normalize_educational_text_for_speech(text)


async def synthesize_edge_neural(
    text: str,
    *,
    language: str = "en",
    voice: Optional[str] = None,
    speed: float = 1.0,
) -> Tuple[bytes, List[Dict[str, Any]], float]:
    """Synthesize MP3 neural speech + exact millisecond WordBoundary timings."""
    import edge_tts

    voice_id = resolve_edge_voice(language, voice)
    spoken = _prepare_text(text, language)
    if not spoken:
        return b"", [], 0.0

    communicate = edge_tts.Communicate(
        spoken,
        voice_id,
        rate=_speed_to_edge_rate(speed),
        boundary="WordBoundary",
    )
    audio_buf = bytearray()
    word_timings: List[Dict[str, Any]] = []
    max_end = 0.0

    async for chunk in communicate.stream():
        ctype = chunk.get("type")
        if ctype == "audio":
            audio_buf.extend(chunk["data"])
        elif ctype == "WordBoundary":
            start_s = round(float(chunk.get("offset", 0)) / 10_000_000.0, 3)
            dur_s = round(float(chunk.get("duration", 0)) / 10_000_000.0, 3)
            end_s = round(start_s + dur_s, 3)
            if end_s > max_end:
                max_end = end_s
            word_timings.append(
                {
                    "word": str(chunk.get("text", "")),
                    "start": start_s,
                    "end": end_s,
                }
            )

    return bytes(audio_buf), word_timings, round(max_end, 3)


async def stream_edge_neural_chunks(
    text: str,
    *,
    language: str = "en",
    voice: Optional[str] = None,
    speed: float = 1.0,
) -> AsyncIterator[bytes]:
    """True async streaming MP3 audio generator for HTTP chunked / WebSocket playback."""
    import edge_tts

    voice_id = resolve_edge_voice(language, voice)
    spoken = _prepare_text(text, language)
    if not spoken:
        return

    communicate = edge_tts.Communicate(
        spoken,
        voice_id,
        rate=_speed_to_edge_rate(speed),
    )
    async for chunk in communicate.stream():
        if chunk.get("type") == "audio" and chunk.get("data"):
            yield bytes(chunk["data"])
