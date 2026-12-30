"""Real Neural Narration Synthesis, Exact Audio Decoding & WebVTT Subtitle Synchronization."""
from __future__ import annotations

import base64
import io
import logging
import re
from pathlib import Path
from typing import Any, Dict, List, Tuple

import av
import numpy as np
import soundfile as sf

from services.speech.engine import SpeechService

logger = logging.getLogger("edux.documentary.audio")

TARGET_SAMPLE_RATE = 48000


def decode_audio_bytes_to_mono_48k(raw_bytes: bytes) -> Tuple[np.ndarray, int]:
    """Decode WAV/MP3/OGG bytes via PyAV into exact float32 mono PCM at 48,000 Hz."""
    container = av.open(io.BytesIO(raw_bytes))
    resampler = av.audio.resampler.AudioResampler(
        format="fltp",
        layout="mono",
        rate=TARGET_SAMPLE_RATE,
    )
    chunks: List[np.ndarray] = []
    for frame in container.decode(audio=0):
        for resampled in resampler.resample(frame):
            arr = resampled.to_ndarray()
            if arr.ndim == 2:
                arr = arr[0]
            chunks.append(arr.astype(np.float32, copy=False))
    for flushed in resampler.resample(None):
        arr = flushed.to_ndarray()
        if arr.ndim == 2:
            arr = arr[0]
        chunks.append(arr.astype(np.float32, copy=False))
    container.close()

    if not chunks:
        raise RuntimeError("Decoded narration audio stream contained 0 audio samples.")
    pcm = np.concatenate(chunks)
    return pcm, TARGET_SAMPLE_RATE


def _normalize_word_timings(
    text: str,
    raw_timings: List[Dict[str, Any]],
    total_duration_sec: float,
) -> List[Dict[str, Any]]:
    """Ensure every narration segment has clean, monotonic word timings matching exact audio duration."""
    if raw_timings:
        cleaned: List[Dict[str, Any]] = []
        for item in raw_timings:
            w = str(item.get("word") or item.get("text") or "").strip()
            if not w:
                continue
            st = float(item.get("start", item.get("start_sec", 0.0)))
            en = float(item.get("end", item.get("end_sec", st + 0.2)))
            cleaned.append({"word": w, "start": round(max(0.0, st), 3), "end": round(max(st + 0.05, en), 3)})
        if cleaned:
            max_end = cleaned[-1]["end"]
            if max_end > 0.2 and abs(max_end - total_duration_sec) > 0.6:
                scale = total_duration_sec / max_end
                for c in cleaned:
                    c["start"] = round(c["start"] * scale, 3)
                    c["end"] = round(c["end"] * scale, 3)
            return cleaned

    # Proportional character/punctuation-weighted alignment matched to exact decoded PCM length
    words = [w for w in re.split(r"\s+", text.strip()) if w]
    if not words:
        return []
    weights: List[float] = []
    for w in words:
        base = max(2.0, float(len(re.sub(r"[^\w]", "", w)) or len(w)))
        if w.endswith((".", "!", "?", "।")):
            base += 4.5
        elif w.endswith((",", ";", ":", "—", "-")):
            base += 2.2
        weights.append(base)
    total_w = sum(weights) or 1.0
    usable = max(0.3, total_duration_sec - 0.15)
    t = 0.08
    out: List[Dict[str, Any]] = []
    for w, wt in zip(words, weights):
        dur = usable * (wt / total_w)
        out.append({"word": w, "start": round(t, 3), "end": round(t + dur, 3)})
        t += dur
    return out


def _trim_and_pad_narration(pcm: np.ndarray, sr: int = TARGET_SAMPLE_RATE) -> np.ndarray:
    """Trim dead digital silence edges and add crisp documentary lead-in (280ms) & breath tail (520ms)."""
    abs_pcm = np.abs(pcm)
    thresh = 0.004
    active = np.where(abs_pcm > thresh)[0]
    if len(active) > 0:
        start_idx = max(0, int(active[0]) - int(0.06 * sr))
        end_idx = min(len(pcm), int(active[-1]) + int(0.12 * sr))
        pcm = pcm[start_idx:end_idx]

    # Gentle RMS loudness normalization for consistent documentary narrator voice (~ -16 dBFS)
    rms = float(np.sqrt(np.mean(pcm * pcm))) if len(pcm) > 0 else 0.0
    if rms > 1e-5:
        target_rms = 0.155
        gain = min(4.5, target_rms / rms)
        pcm = np.tanh(pcm * gain * 0.92) / 0.92

    # Subtle 12ms raised-cosine fades to prevent clicks
    fade_n = min(int(0.012 * sr), len(pcm) // 4)
    if fade_n > 2:
        ramp = 0.5 * (1.0 - np.cos(np.linspace(0.0, np.pi, fade_n, dtype=np.float32)))
        pcm[:fade_n] *= ramp
        pcm[-fade_n:] *= ramp[::-1]

    lead_in = np.zeros(int(0.28 * sr), dtype=np.float32)
    tail = np.zeros(int(0.55 * sr), dtype=np.float32)
    return np.concatenate([lead_in, pcm.astype(np.float32), tail])


async def synthesize_scene_narration(
    *,
    speech_service: SpeechService,
    narration_text: str,
    language: str,
    voice_id: str,
    speed: float,
    output_wav_path: Path,
) -> Dict[str, Any]:
    """Synthesize real neural narration for one scene and write 48kHz WAV to disk."""
    text = " ".join(narration_text.strip().split())
    if not text:
        raise RuntimeError("Scene narration text is empty.")

    effective_voice = voice_id
    if language == "ml" and not (
        effective_voice.startswith("edge_") or effective_voice == "indic_offline" or "ml-" in effective_voice.lower()
    ):
        effective_voice = "edge_sobhana"

    result = await speech_service.synthesize_rich(
        text,
        language=language,
        voice=effective_voice,
        speed=speed,
    )
    if not result or not result.audio_base64:
        raise RuntimeError(
            f"All neural TTS engines failed for language='{language}' voice='{effective_voice}'. "
            "Check Kokoro/Edge TTS/Indic Tiny TTS availability."
        )

    raw_bytes = base64.b64decode(result.audio_base64)
    raw_pcm, sr = decode_audio_bytes_to_mono_48k(raw_bytes)
    speech_only_sec = len(raw_pcm) / float(sr)

    # Shift word timings by lead-in (0.28s)
    word_timings = _normalize_word_timings(text, result.word_timings, speech_only_sec)
    shifted_timings = [
        {
            "word": w["word"],
            "start": round(w["start"] + 0.28, 3),
            "end": round(w["end"] + 0.28, 3),
        }
        for w in word_timings
    ]

    padded_pcm = _trim_and_pad_narration(raw_pcm, sr)
    output_wav_path.parent.mkdir(parents=True, exist_ok=True)
    sf.write(str(output_wav_path), padded_pcm, sr, subtype="PCM_16")

    duration_ms = int(round((len(padded_pcm) / float(sr)) * 1000.0))
    return {
        "wav_path": str(output_wav_path),
        "mime_type": "audio/wav",
        "provider": result.provider,
        "voice_used": result.voice_used,
        "duration_ms": duration_ms,
        "speech_only_ms": int(round(speech_only_sec * 1000.0)),
        "word_timings": shifted_timings,
        "sample_rate": sr,
    }


def _fmt_vtt_ts(sec: float) -> str:
    sec = max(0.0, sec)
    h = int(sec // 3600)
    m = int((sec % 3600) // 60)
    s = sec % 60
    return f"{h:02d}:{m:02d}:{s:06.3f}"


def build_webvtt_subtitles(scenes_timeline: List[Dict[str, Any]], output_vtt_path: Path) -> str:
    """Build synchronized WebVTT subtitle file from exact per-scene word timings."""
    lines: List[str] = ["WEBVTT", ""]
    cue_idx = 1
    for sc in scenes_timeline:
        scene_start_s = float(sc.get("start_ms", 0)) / 1000.0
        timings = sc.get("word_timings") or []
        if not timings:
            txt = str(sc.get("narration_text") or "").strip()
            if txt:
                dur_s = float(sc.get("duration_ms", 6000)) / 1000.0
                lines.append(str(cue_idx))
                lines.append(f"{_fmt_vtt_ts(scene_start_s + 0.2)} --> {_fmt_vtt_ts(scene_start_s + max(1.0, dur_s - 0.3))}")
                lines.append(txt)
                lines.append("")
                cue_idx += 1
            continue

        # Chunk into crisp editorial 7-to-10 word caption lines
        chunk: List[Dict[str, Any]] = []
        for wt in timings:
            chunk.append(wt)
            w_str = str(wt.get("word", ""))
            should_flush = len(chunk) >= 9 or (len(chunk) >= 5 and w_str.endswith((".", "!", "?", ";", ":")))
            if should_flush:
                c_start = scene_start_s + float(chunk[0]["start"])
                c_end = scene_start_s + float(chunk[-1]["end"]) + 0.12
                lines.append(str(cue_idx))
                lines.append(f"{_fmt_vtt_ts(c_start)} --> {_fmt_vtt_ts(max(c_start + 0.35, c_end))}")
                lines.append(" ".join(str(x["word"]) for x in chunk))
                lines.append("")
                cue_idx += 1
                chunk = []
        if chunk:
            c_start = scene_start_s + float(chunk[0]["start"])
            c_end = scene_start_s + float(chunk[-1]["end"]) + 0.18
            lines.append(str(cue_idx))
            lines.append(f"{_fmt_vtt_ts(c_start)} --> {_fmt_vtt_ts(max(c_start + 0.35, c_end))}")
            lines.append(" ".join(str(x["word"]) for x in chunk))
            lines.append("")
            cue_idx += 1

    vtt_text = "\n".join(lines)
    output_vtt_path.parent.mkdir(parents=True, exist_ok=True)
    output_vtt_path.write_text(vtt_text, encoding="utf-8")
    return vtt_text
