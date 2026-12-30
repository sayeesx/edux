"""Original Procedural Documentary Sound Design & Auto-Ducked Editorial Score Engine.

Synthesizes 100% copyright-free, broadcast-clean documentary audio beds, transition risers,
and discovery chimes using NumPy DSP, mixed under real neural narration with smooth
sidechain-style ducking (-16 dB under speech) and soft peak limiting.
"""
from __future__ import annotations

from pathlib import Path
from typing import Any, Dict, List

import numpy as np
import soundfile as sf

SAMPLE_RATE = 48000


def _moving_average(x: np.ndarray, window: int) -> np.ndarray:
    if window <= 1 or len(x) == 0:
        return x
    kernel = np.ones(window, dtype=np.float32) / float(window)
    return np.convolve(x, kernel, mode="same").astype(np.float32)


def _generate_ambient_score(total_samples: int, sr: int = SAMPLE_RATE) -> np.ndarray:
    """Create a warm, restrained FERN-style editorial documentary harmonic bed (stereo)."""
    t = np.arange(total_samples, dtype=np.float32) / float(sr)
    # Slow editorial 4-chord progression (Dm9 -> Bbmaj7 -> Fmaj7 -> Csus2) changing every 8s
    chord_freqs = [
        (73.42, 146.83, 220.00, 261.63, 329.63),   # Dm9
        (58.27, 116.54, 174.61, 220.00, 293.66),   # Bbmaj7
        (87.31, 174.61, 220.00, 261.63, 329.63),   # Fmaj7
        (65.41, 130.81, 196.00, 220.00, 293.66),   # C6/9
    ]
    chord_len = 8.0
    left = np.zeros(total_samples, dtype=np.float32)
    right = np.zeros(total_samples, dtype=np.float32)

    num_chords = int(np.ceil((total_samples / float(sr)) / chord_len)) + 1
    for ci in range(num_chords):
        start_s = ci * chord_len
        end_s = (ci + 1) * chord_len + 1.2  # overlap crossfade
        i0 = max(0, int(start_s * sr))
        i1 = min(total_samples, int(end_s * sr))
        if i0 >= i1:
            continue
        seg_t = t[i0:i1] - start_s
        seg_dur = max(0.2, (i1 - i0) / float(sr))
        env = np.sin(np.clip(seg_t / seg_dur, 0.0, 1.0) * np.pi).astype(np.float32) ** 0.75
        freqs = chord_freqs[ci % len(chord_freqs)]
        pad_l = np.zeros(i1 - i0, dtype=np.float32)
        pad_r = np.zeros(i1 - i0, dtype=np.float32)
        for fi, f in enumerate(freqs):
            amp = 0.28 if fi == 0 else (0.16 if fi == 1 else 0.09)
            detune = 1.0 + (0.0018 if fi % 2 == 0 else -0.0016)
            pad_l += amp * np.sin(2.0 * np.pi * f * seg_t)
            pad_r += amp * np.sin(2.0 * np.pi * (f * detune) * seg_t + 0.35)
        left[i0:i1] += pad_l * env
        right[i0:i1] += pad_r * env

    # Subtle editorial warm pulse every 2.0s (soft low-passed marimba-like harmonic)
    pulse_env = np.exp(-((t % 2.0) * 4.5)).astype(np.float32)
    pulse = 0.045 * pulse_env * np.sin(2.0 * np.pi * 293.66 * t)
    left += pulse * 0.85
    right += pulse * 1.0

    # Gentle fade in (1.2s) and fade out (2.2s)
    fi_n = min(int(1.2 * sr), total_samples // 3)
    fo_n = min(int(2.2 * sr), total_samples // 3)
    if fi_n > 1:
        ramp_in = np.linspace(0.0, 1.0, fi_n, dtype=np.float32)
        left[:fi_n] *= ramp_in
        right[:fi_n] *= ramp_in
    if fo_n > 1:
        ramp_out = np.linspace(1.0, 0.0, fo_n, dtype=np.float32)
        left[-fo_n:] *= ramp_out
        right[-fo_n:] *= ramp_out

    stereo = np.stack([left, right], axis=1)
    # Keep music bed subtle (-22 dBFS baseline before ducking)
    peak = float(np.max(np.abs(stereo))) or 1.0
    return (stereo / peak * 0.14).astype(np.float32)


def _add_transition_whoosh(stereo: np.ndarray, at_sec: float, sr: int = SAMPLE_RATE) -> None:
    """Inject a restrained editorial transition swell/whoosh at scene boundary."""
    dur_s = 0.42
    n = int(dur_s * sr)
    center = int(at_sec * sr)
    i0 = max(0, center - n // 2)
    i1 = min(len(stereo), i0 + n)
    m = i1 - i0
    if m < 64:
        return
    rng = np.random.default_rng(int(at_sec * 1000) + 17)
    noise = rng.standard_normal(m).astype(np.float32)
    # Smooth low-pass filter to make noise warm air rather than harsh static
    warm = _moving_average(noise, 36)
    env = np.sin(np.linspace(0.0, np.pi, m, dtype=np.float32)) ** 2
    sub_t = np.linspace(0.0, dur_s, m, dtype=np.float32)
    sub = 0.11 * np.sin(2.0 * np.pi * (92.0 - 38.0 * sub_t / dur_s) * sub_t) * env
    cue = (warm * 0.22 * env + sub).astype(np.float32)
    stereo[i0:i1, 0] += cue
    stereo[i0:i1, 1] += cue


def _add_discovery_chime(stereo: np.ndarray, at_sec: float, sr: int = SAMPLE_RATE) -> None:
    """Inject a gentle harmonic bell resonance on scientific discovery/data scenes."""
    dur_s = 0.9
    n = int(dur_s * sr)
    i0 = max(0, int(at_sec * sr))
    i1 = min(len(stereo), i0 + n)
    m = i1 - i0
    if m < 64:
        return
    t = np.arange(m, dtype=np.float32) / float(sr)
    env = (1.0 - np.exp(-t * 60.0)) * np.exp(-t * 4.2)
    chime = (0.065 * np.sin(2.0 * np.pi * 587.33 * t) + 0.032 * np.sin(2.0 * np.pi * 880.0 * t)) * env
    stereo[i0:i1, 0] += chime * 0.9
    stereo[i0:i1, 1] += chime * 1.1


def build_master_documentary_audio(
    *,
    scenes_audio_plan: List[Dict[str, Any]],
    total_duration_ms: int,
    output_wav_path: Path,
) -> Dict[str, Any]:
    """Mix per-scene narration WAVs with auto-ducked ambient score and transition cues."""
    total_samples = max(SAMPLE_RATE, int(round((total_duration_ms / 1000.0) * SAMPLE_RATE)))
    voice_track = np.zeros(total_samples, dtype=np.float32)
    sfx_stereo = np.zeros((total_samples, 2), dtype=np.float32)

    placed_scenes = 0
    for idx, sc in enumerate(scenes_audio_plan):
        start_s = float(sc["start_ms"]) / 1000.0
        wav_path = Path(str(sc.get("wav_path") or ""))
        if wav_path.exists():
            data, sr = sf.read(str(wav_path), dtype="float32")
            if data.ndim == 2:
                data = data.mean(axis=1)
            if sr != SAMPLE_RATE and len(data) > 0:
                x_old = np.linspace(0.0, 1.0, len(data), dtype=np.float32)
                new_len = int(round(len(data) * SAMPLE_RATE / float(sr)))
                x_new = np.linspace(0.0, 1.0, new_len, dtype=np.float32)
                data = np.interp(x_new, x_old, data).astype(np.float32)
            i0 = max(0, int(round(start_s * SAMPLE_RATE)))
            i1 = min(total_samples, i0 + len(data))
            if i1 > i0:
                voice_track[i0:i1] += data[: i1 - i0]
                placed_scenes += 1

        if idx > 0:
            _add_transition_whoosh(sfx_stereo, start_s, SAMPLE_RATE)
        if sc.get("narrative_role") in ("discovery", "data_proof", "conclusion"):
            _add_discovery_chime(sfx_stereo, start_s + 0.35, SAMPLE_RATE)

    music_stereo = _generate_ambient_score(total_samples, SAMPLE_RATE)

    # Smooth speech activity envelope for musical ducking (-15 dB under active voice)
    voice_env = _moving_average(np.abs(voice_track), int(0.35 * SAMPLE_RATE))
    duck_factor = np.clip(1.0 - (voice_env / 0.035) * 0.72, 0.24, 1.0).astype(np.float32)
    music_ducked = music_stereo * duck_factor[:, None]

    # Combine voice (centered), ducked ambient score, and sound design cues
    mix = np.zeros((total_samples, 2), dtype=np.float32)
    mix[:, 0] = voice_track * 0.92 + music_ducked[:, 0] + sfx_stereo[:, 0]
    mix[:, 1] = voice_track * 0.92 + music_ducked[:, 1] + sfx_stereo[:, 1]

    # Soft transparent brickwall limiter (never clips above -0.8 dBFS)
    mix = np.tanh(mix * 1.08) * 0.91

    output_wav_path.parent.mkdir(parents=True, exist_ok=True)
    sf.write(str(output_wav_path), mix, SAMPLE_RATE, subtype="PCM_16")

    rms = float(np.sqrt(np.mean(mix * mix)))
    rms_db = float(20.0 * np.log10(max(rms, 1e-6)))
    return {
        "master_wav_path": str(output_wav_path),
        "sample_rate": SAMPLE_RATE,
        "channels": 2,
        "duration_ms": int(round((total_samples / float(SAMPLE_RATE)) * 1000.0)),
        "placed_narration_scenes": placed_scenes,
        "rms_db": round(rms_db, 2),
    }
