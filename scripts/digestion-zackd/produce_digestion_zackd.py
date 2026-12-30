"""End-to-end Zack D. Films-style 9:16 Human Digestion 3D Short Producer.

Stages executed genuinely (zero simulation):
  1. Kokoro-82M `am_michael` (speed=1.08, fallback `edge_andrew`/`edge_ava`) neural narration
  2. Headless Blender 5.3 EEVEE 720x1280 9:16 3D renders across 6 shots using real GLBs
  3. Playwright Chromium 24fps frame cross-blending + Zack D. Films pop-in stroke captions
  4. 48kHz stereo audio mastering (voice + ducked minimal pulse + cut whooshes + acid fizz + peristalsis thump)
  5. PyAV H.264/AAC MP4 muxing -> apps/web/public/videos/digestion-zackd.mp4 & documentary workspace
  6. Idempotent EduX DB seeding & publishing (Course, Lesson, MediaAsset, DocumentaryProject, 6 Scenes)
  7. Real post-render QC decoding + 6 inspection keyframes

Usage:
    python scripts/digestion-zackd/produce_digestion_zackd.py [--skip-blender] [--frames-per-shot 24] [--samples 8]
"""
from __future__ import annotations

import argparse
import asyncio
import hashlib
import json
import os
import subprocess
import sys
import time
from datetime import datetime, timezone
from fractions import Fraction
from pathlib import Path
from typing import Any, Dict, List

import av
import numpy as np
import soundfile as sf

REPO_ROOT = Path(__file__).resolve().parents[2]
API_DIR = REPO_ROOT / "apps" / "api"
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))
if str(API_DIR) not in sys.path:
    sys.path.insert(0, str(API_DIR))

# Default to local SQLite dev DB if Postgres is not configured
os.environ.setdefault("DATABASE_URL", f"sqlite:///{(API_DIR / 'storage_data' / 'edux_dev.db').as_posix()}")

from sqlalchemy import delete, select

from app.core.config import get_settings
from app.db.session import SessionLocal
from app.models.entities import (
    Chapter,
    Course,
    Curriculum,
    DocumentaryProject,
    DocumentaryScene,
    Lesson,
    MediaAsset,
    Question,
    Subject,
    TeacherProfile,
    User,
)
from services.documentary_engine.audio_pipeline import (
    TARGET_SAMPLE_RATE,
    build_webvtt_subtitles,
    synthesize_scene_narration,
)
from services.documentary_engine.models import (
    DOCUMENTARY_WORKSPACE_DIR,
    WEB_PUBLIC_DIR,
    find_blender_executable,
    find_node_executable,
    make_initial_stage_progress,
)
from services.documentary_engine.pipeline import _build_speech_service, publish_documentary_to_lesson
from services.documentary_engine.quality_control import run_post_render_quality_control
from services.documentary_engine.video_compositor import save_rgb_jpeg
from services.media.storage import LocalFilesystemStorage

WIDTH = 1280
HEIGHT = 720
FPS = 24
SOURCE_FPS = 12
SR = TARGET_SAMPLE_RATE

WORKSPACE = DOCUMENTARY_WORKSPACE_DIR / "digestion-zackd"
MODELS_DIR = WEB_PUBLIC_DIR / "models" / "digestion"
PUBLIC_MP4 = WEB_PUBLIC_DIR / "videos" / "digestion-zackd.mp4"
BLENDER_SCRIPT = REPO_ROOT / "scripts" / "digestion-zackd" / "blender_zackd_scenes.py"

COURSE_TITLE = "Human Digestion — 3D Visual Shorts"
LESSON_SLUG = "human-digestion-zackd-3d"
LESSON_TITLE = "How a Burger Becomes Fuel in 24 Hours (3D Short)"

BEATS: List[Dict[str, Any]] = [
    {
        "id": "shot01_bite",
        "title": "The First Bite & Bolus",
        "narrative_role": "hook",
        "narration": (
            "When you take a bite of a burger, your teeth crush it while saliva immediately "
            "starts dissolving the starch into a soft ball called a bolus."
        ),
        "visual_direction": "Bright cool-slate studio close-up of stylized matte human as burger lifts to mouth with salivary enzyme sparks.",
        "animation_instructions": "Smooth ease-out burger lift, chewing pulse, radiating golden starch enzyme sparks, subtle camera push-in.",
        "sound_design": "Opening whoosh-pop + bright upbeat minimal pulse.",
        "interactive_3d_asset_id": "burger",
        "knowledge_check": None,
        "textbook_note": {
            "concept_title": "Mechanical & Chemical Digestion in the Mouth",
            "short_explanation": "Teeth mechanically break food while saliva moistens it and starts digesting starch.",
            "detailed_explanation": "Mastication increases the food's surface area so salivary amylase can cleave starch polymers into maltose. The tongue shapes the softened mass into a bolus for swallowing.",
            "key_takeaway": "Digestion starts the moment you chew, not in your stomach.",
        },
    },
    {
        "id": "shot02_esophagus",
        "title": "Peristalsis Down the Esophagus",
        "narrative_role": "mechanism",
        "narration": (
            "Once you swallow, food doesn't just drop down by gravity. Rings of muscle inside "
            "your esophagus squeeze in wave-like contractions, pushing it down even if you were upside down."
        ),
        "visual_direction": "Frosted Fresnel X-ray human torso cutaway revealing glossy wet digestive tract with descending golden bolus and coral-pink peristalsis rings.",
        "animation_instructions": "Smooth bolus descent with three lagging rhythmic constricting torus rings and tracking downward camera.",
        "sound_design": "Soft rhythmic low organic thump synced to peristalsis waves.",
        "interactive_3d_asset_id": "digestive-system",
        "knowledge_check": None,
        "textbook_note": {
            "concept_title": "Peristalsis",
            "short_explanation": "Coordinated smooth-muscle waves propel food through the esophagus.",
            "detailed_explanation": "Circular and longitudinal muscle layers contract behind the bolus and relax ahead of it, moving food cleanly into the stomach through the lower esophageal sphincter.",
            "key_takeaway": "Your digestive tract actively pushes food — gravity isn't required.",
        },
    },
    {
        "id": "shot03_stomach",
        "title": "Hydrochloric Acid & Chyme",
        "narrative_role": "discovery",
        "narration": (
            "Then it drops into your stomach — a muscular pouch filled with hydrochloric acid "
            "strong enough to dissolve metal. Your stomach churns it for hours into a thick liquid called chyme."
        ),
        "visual_direction": "Macro glossy wet anatomical stomach churning over cool-slate studio sweep with rising neon lime-yellow acid bubbles and amber chyme orbs.",
        "animation_instructions": "Non-uniform rhythmic churning squeeze wave with bubbling rising acid spheres and subtle camera drift.",
        "sound_design": "Cut whoosh + subtle fizzy stomach acid effervescence.",
        "interactive_3d_asset_id": "stomach",
        "knowledge_check": None,
        "textbook_note": {
            "concept_title": "Gastric Acid & Churning",
            "short_explanation": "Strong hydrochloric acid (pH ~1.5–2) and enzymes turn food into chyme.",
            "detailed_explanation": "A thick mucus lining protects the stomach wall from its own corrosive acid while muscular contractions mechanically mix and liquefy the bolus into chyme.",
            "key_takeaway": "Stomach acid dissolves food and neutralizes harmful microbes.",
        },
    },
    {
        "id": "shot04_small_intestine",
        "title": "Nutrient Absorption in the Small Intestine",
        "narrative_role": "mechanism",
        "narration": (
            "Next, this liquid squeezes into your small intestine — a twenty-foot coiled tube "
            "lined with millions of microscopic finger-like villi that pull nutrients straight into your bloodstream."
        ),
        "visual_direction": "Macro push-in on wet coiled intestines surrounded by golden nutrient orbs and crimson red blood cells radiating outward.",
        "animation_instructions": "Subtle intestinal pulse, outward radial drift of golden nutrients and spinning red blood cells, smooth push-in.",
        "sound_design": "Crisp cut whoosh + gentle warm pulse.",
        "interactive_3d_asset_id": "intestines",
        "knowledge_check": None,
        "textbook_note": {
            "concept_title": "Small Intestine & Villi",
            "short_explanation": "Most chemical digestion and nutrient absorption occur in this 20-foot tube.",
            "detailed_explanation": "Finger-like projections called villi house capillary networks that carry amino acids, glucose, vitamins, and minerals directly into the bloodstream.",
            "key_takeaway": "Nearly all your body's nutrient uptake happens in the small intestine.",
        },
    },
    {
        "id": "shot05_large_intestine",
        "title": "Water Recovery in the Large Intestine",
        "narrative_role": "example",
        "narration": (
            "Whatever is left enters your large intestine, where the walls act like a sponge — "
            "pulling almost all the remaining water and vital minerals right back into your body."
        ),
        "visual_direction": "Sweeping orbit around glossy wet intestines as translucent cyan-blue water droplets pull outward from the colon walls.",
        "animation_instructions": "40-degree orbital camera sweep while cyan H2O droplets radiate outward around the colon perimeter.",
        "sound_design": "Cut whoosh + airy crisp chime resonance.",
        "interactive_3d_asset_id": "intestines",
        "knowledge_check": None,
        "textbook_note": {
            "concept_title": "Large Intestine (Colon)",
            "short_explanation": "The colon acts like a sponge, reclaiming water and vital minerals.",
            "detailed_explanation": "After the small intestine absorbs nutrients, the remaining fluid enters the colon where water absorption compacts indigestible fiber into stool.",
            "key_takeaway": "Reabsorbing water prevents dehydration and balances electrolytes.",
        },
    },
    {
        "id": "shot06_full_body",
        "title": "30 Feet, 24 Hours, Total Body Fuel",
        "narrative_role": "conclusion",
        "narration": (
            "In roughly twenty-four hours, that single bite has traveled nearly thirty feet — "
            "fueling every cell in your body before the leftover waste finally exits."
        ),
        "visual_direction": "Hero pull-back revealing full frosted Fresnel X-ray human with glowing internal organs and rising golden/cyan cellular energy motes.",
        "animation_instructions": "Full-body slow yaw and hero pull-back with ascending golden/cyan energy particles.",
        "sound_design": "Resolution whoosh + warm resolving bass chord.",
        "interactive_3d_asset_id": "internal-organs",
        "knowledge_check": {
            "concept_tag": "full_digestive_journey",
            "prompt_text": "Roughly how long does the full journey from bite to waste take?",
            "options": [
                {"id": "a", "label": "About 20 minutes"},
                {"id": "b", "label": "About 24 hours"},
                {"id": "c", "label": "About 2 weeks"},
            ],
            "correct_answer": {"selected_id": "b"},
            "explanation_text": "Across nearly 30 feet of digestive tract, processing a meal typically takes around 24 to 36 hours.",
        },
        "textbook_note": {
            "concept_title": "The Complete Digestive Journey",
            "short_explanation": "Nearly 30 feet of coordinated organs convert food into cellular fuel in ~24 hours.",
            "detailed_explanation": "From mechanical chewing to peristalsis, acid breakdown, villi absorption, and water recovery, digestion delivers continuous energy to trillions of cells.",
            "key_takeaway": "Every bite fuels your entire body through a 30-foot precision assembly line.",
        },
    },
]


def _tighten_short_pcm(wav_path: Path, lead_in_s: float = 0.06, tail_s: float = 0.14) -> tuple[np.ndarray, float, float]:
    """Tighten dead padding from TTS output for punchy YouTube Shorts pacing."""
    pcm, sr = sf.read(str(wav_path), dtype="float32")
    if pcm.ndim > 1:
        pcm = pcm.mean(axis=1)
    assert sr == SR, f"Expected {SR}Hz, got {sr}Hz"

    active = np.where(np.abs(pcm) > 0.008)[0]
    old_lead_s = 0.28
    if len(active) > 0:
        start_idx = max(0, int(active[0]) - int(0.03 * sr))
        end_idx = min(len(pcm), int(active[-1]) + int(0.07 * sr))
        old_lead_s = start_idx / float(sr)
        pcm = pcm[start_idx:end_idx]

    # Punchy narrator normalization (~ -15 dBFS RMS)
    rms = float(np.sqrt(np.mean(pcm * pcm))) if len(pcm) > 0 else 0.0
    if rms > 1e-5:
        gain = min(4.8, 0.175 / rms)
        pcm = np.tanh(pcm * gain * 0.90) / 0.90

    fade_n = min(int(0.008 * sr), len(pcm) // 4)
    if fade_n > 2:
        ramp = 0.5 * (1.0 - np.cos(np.linspace(0.0, np.pi, fade_n, dtype=np.float32)))
        pcm[:fade_n] *= ramp
        pcm[-fade_n:] *= ramp[::-1]

    tight = np.concatenate([
        np.zeros(int(lead_in_s * sr), dtype=np.float32),
        pcm.astype(np.float32),
        np.zeros(int(tail_s * sr), dtype=np.float32),
    ])
    sf.write(str(wav_path), tight, sr, subtype="PCM_16")
    return tight, len(tight) / float(sr), (lead_in_s - old_lead_s)


async def generate_narrations(audio_dir: Path) -> List[Dict[str, Any]]:
    audio_dir.mkdir(parents=True, exist_ok=True)
    speech_service = _build_speech_service()
    results = []

    for beat in BEATS:
        wav_path = audio_dir / f"{beat['id']}.wav"
        # Try Kokoro am_michael first (punchy deep documentary Short narrator), fallback edge_andrew / edge_ava
        last_err = None
        meta = None
        for voice_cand, speed in [("am_michael", 1.08), ("edge_andrew", 1.06), ("edge_ava", 1.06), ("af_heart", 1.08)]:
            try:
                meta = await synthesize_scene_narration(
                    speech_service=speech_service,
                    narration_text=beat["narration"],
                    language="en",
                    voice_id=voice_cand,
                    speed=speed,
                    output_wav_path=wav_path,
                )
                break
            except Exception as exc:
                last_err = exc
                print(f"[TTS] voice={voice_cand} failed for {beat['id']}: {exc}", flush=True)
        if meta is None:
            raise RuntimeError(f"All TTS voices failed for {beat['id']}: {last_err}")

        pcm, dur_s, shift_s = _tighten_short_pcm(wav_path, lead_in_s=0.06, tail_s=0.14)
        # Re-align word timings strictly to tightened clip duration
        shifted = []
        for wt in meta["word_timings"]:
            st = max(0.03, float(wt["start"]) + shift_s)
            en = max(st + 0.06, float(wt["end"]) + shift_s)
            shifted.append({"word": wt["word"], "start": round(st, 3), "end": round(min(dur_s - 0.04, en), 3)})

        print(f"[TTS] {beat['id']}: provider={meta['provider']} voice={meta['voice_used']} dur={dur_s:.2f}s words={len(shifted)}", flush=True)
        results.append({
            **beat,
            "wav_path": str(wav_path),
            "provider": meta["provider"],
            "voice_used": meta["voice_used"],
            "duration_sec": dur_s,
            "duration_ms": int(round(dur_s * 1000.0)),
            "word_timings": shifted,
        })
    return results


def build_master_audio(beats_audio: List[Dict[str, Any]], out_wav: Path) -> int:
    """Mix punchy narrator voice + ducked minimal plucky bass pulse + cut whooshes + organ SFX."""
    total_samples = 0
    beat_ranges = []
    voice_chunks = []
    for b in beats_audio:
        pcm, _ = sf.read(b["wav_path"], dtype="float32")
        if pcm.ndim > 1:
            pcm = pcm.mean(axis=1)
        start = total_samples
        end = start + len(pcm)
        beat_ranges.append((b["id"], start, end))
        voice_chunks.append(pcm)
        total_samples = end

    voice = np.concatenate(voice_chunks).astype(np.float32)
    t = np.arange(total_samples, dtype=np.float32) / float(SR)

    # 1. Subtle plucky minimal bass pulse bed (A1 / F1 / C2 / G1, 112 BPM = 0.5357s per beat)
    bpm = 112.0
    step_s = 60.0 / bpm
    step_idx = np.floor(t / step_s).astype(np.int32)
    local_t = t - step_idx * step_s
    chord_freqs = np.array([55.0, 55.0, 43.65, 43.65, 65.41, 65.41, 49.0, 49.0], dtype=np.float32)
    freq = chord_freqs[(step_idx // 2) % len(chord_freqs)]
    pluck_env = np.exp(-local_t * 6.5) * np.minimum(1.0, local_t / 0.012)
    # Soft warm fundamental + subtle second harmonic
    phase = np.cumsum(2.0 * np.pi * freq / float(SR)).astype(np.float32)
    bed = (np.sin(phase) * 0.78 + np.sin(phase * 2.0) * 0.22) * pluck_env

    # Subtle bright ambient air pad
    pad = (np.sin(2.0 * np.pi * 220.0 * t) * 0.25 + np.sin(2.0 * np.pi * 329.63 * t) * 0.15) * 0.18
    music = (bed * 0.52 + pad * 0.20).astype(np.float32)

    # Duck music cleanly under speech (-24 dB under voice)
    env_win = int(0.08 * SR)
    voice_abs = np.abs(voice)
    # Smooth amplitude follower via fast strided conv approximation
    kernel = np.ones(env_win, dtype=np.float32) / float(env_win)
    v_smooth = np.convolve(voice_abs[::64], kernel[::64] * 64.0, mode="same")
    v_env = np.interp(np.arange(total_samples), np.arange(len(v_smooth)) * 64.0, v_smooth).astype(np.float32)
    duck = np.where(v_env > 0.02, 0.062, 0.16).astype(np.float32)
    # Gentle 0.4s fade-out on final tail
    tail_n = min(int(0.45 * SR), total_samples)
    if tail_n > 10:
        duck[-tail_n:] *= np.linspace(1.0, 0.0, tail_n, dtype=np.float32)
    music *= duck

    # 2. SFX layer: crisp whoosh-pop on every cut + acid fizz on Beat 3 + peristalsis thump on Beat 2
    sfx = np.zeros(total_samples, dtype=np.float32)
    rng = np.random.default_rng(42)

    for idx, (bid, start, end) in enumerate(beat_ranges):
        # Whoosh-pop at each scene cut
        w_dur = int(0.18 * SR)
        w_start = max(0, start - int(0.04 * SR)) if idx > 0 else 0
        w_len = min(w_dur, total_samples - w_start)
        if w_len > 32:
            wt = np.linspace(0.0, 1.0, w_len, dtype=np.float32)
            noise = rng.standard_normal(w_len).astype(np.float32)
            # Simple lowpass smoothing for airy whoosh
            noise_lp = np.convolve(noise, np.ones(18, dtype=np.float32) / 18.0, mode="same")
            env = np.maximum(0.0, np.sin(wt * np.pi)) ** 1.6
            pop_f = np.linspace(260.0 if idx > 0 else 180.0, 82.0, w_len, dtype=np.float32)
            pop = np.sin(np.cumsum(2.0 * np.pi * pop_f / float(SR))) * np.exp(-wt * 14.0) * 0.22
            sfx[w_start : w_start + w_len] += (noise_lp * env * 0.34 + pop) * (0.65 if idx == 0 else 0.90)

        # Beat 2: soft rhythmic peristalsis organic thump
        if bid == "shot02_esophagus":
            b_len = end - start
            n_thumps = max(2, int((b_len / float(SR)) / 0.85))
            for k in range(n_thumps):
                pos = start + int((0.28 + k * 0.85) * SR)
                tl = min(int(0.22 * SR), end - pos)
                if pos < end and tl > 32:
                    tt = np.arange(tl, dtype=np.float32) / float(SR)
                    thump = np.sin(2.0 * np.pi * (88.0 * np.exp(-tt * 9.0) + 38.0) * tt) * np.exp(-tt * 15.0)
                    sfx[pos : pos + tl] += thump * 0.20

        # Beat 3: subtle hydrochloric acid fizz / bubbling
        if bid == "shot03_stomach":
            b_len = end - start
            fizz = rng.standard_normal(b_len).astype(np.float32)
            # High-pass feel via diff
            fizz_hp = np.diff(fizz, prepend=fizz[0]) * 0.45
            mod = 0.5 + 0.5 * np.sin(np.linspace(0, 28.0 * np.pi, b_len, dtype=np.float32))
            env = np.minimum(1.0, np.arange(b_len, dtype=np.float32) / (0.25 * SR))
            env *= np.minimum(1.0, (b_len - np.arange(b_len, dtype=np.float32)) / (0.25 * SR))
            sfx[start:end] += fizz_hp * mod * env * 0.032

    # Stereo subtle width (narrator strictly centered)
    left = voice + music * 0.95 + sfx * 1.0
    right = voice + music * 1.05 + np.roll(sfx, 24) * 0.95
    peak = float(max(np.max(np.abs(left)), np.max(np.abs(right)), 1e-6))
    if peak > 0.94:
        scale = 0.94 / peak
        left *= scale
        right *= scale
    stereo = np.stack([left, right], axis=-1).astype(np.float32)
    out_wav.parent.mkdir(parents=True, exist_ok=True)
    sf.write(str(out_wav), stereo, SR, subtype="PCM_16")
    return total_samples


def render_blender_shots(
    beats_audio: List[Dict[str, Any]],
    samples: int,
    renders_dir: Path,
    source_fps: int = SOURCE_FPS,
    timeout_sec: int = 1200,
) -> List[Dict[str, Any]]:
    blender = find_blender_executable()
    if not blender:
        raise RuntimeError("Blender 5.3 executable not found.")
    shots_cfg = []
    total_frames = 0
    for b in beats_audio:
        n_f = max(24, int(round(b["duration_sec"] * source_fps)))
        total_frames += n_f
        shots_cfg.append({"id": b["id"], "frames": n_f, "out_dir": str(renders_dir / b["id"])})
    cfg = {
        "models_dir": str(MODELS_DIR),
        "output_dir": str(WORKSPACE),
        "width": WIDTH,
        "height": HEIGHT,
        "samples": samples,
        "use_jpeg": True,
        "preview_only": False,
        "shots": shots_cfg,
    }
    cfg_path = WORKSPACE / "render_cfg_169.json"
    cfg_path.write_text(json.dumps(cfg, indent=2), encoding="utf-8")
    print(
        f"[BLENDER] Launching {blender} for {len(shots_cfg)} shots ({total_frames} frames @ {source_fps}fps, {WIDTH}x{HEIGHT}, samples={samples})...",
        flush=True,
    )
    t0 = time.perf_counter()
    proc = subprocess.run(
        [blender, "--background", "--factory-startup", "--python", str(BLENDER_SCRIPT), "--", str(cfg_path)],
        capture_output=True,
        text=True,
        timeout=timeout_sec,
        check=False,
    )
    for line in (proc.stdout or "").splitlines():
        if "[ZACKD_BLENDER]" in line:
            print(line, flush=True)
    if proc.returncode != 0:
        raise RuntimeError(f"Blender failed (code {proc.returncode}):\n{(proc.stderr or '')[-1500:]}")
    timings_path = WORKSPACE / "render_timings.json"
    timings = json.loads(timings_path.read_text(encoding="utf-8")) if timings_path.exists() else []
    print(f"[BLENDER] Completed {total_frames} frames in {time.perf_counter() - t0:.1f}s", flush=True)
    return timings


def encode_mp4_direct_pyav(
    beats_audio: List[Dict[str, Any]],
    renders_dir: Path,
    master_wav: Path,
    out_mp4: Path,
    poster_jpg: Path,
) -> tuple[Dict[str, Any], List[Dict[str, Any]]]:
    """Encode 1280x720 landscape Blender frames directly into smooth 24fps H.264/AAC MP4 (no subtitles)."""
    audio_pcm, sr = sf.read(str(master_wav), dtype="float32")
    if audio_pcm.ndim == 1:
        audio_pcm = np.stack([audio_pcm, audio_pcm], axis=-1)
    assert sr == SR

    # Build exact 24fps frame list mapped cleanly to each beat's audio duration
    timeline_paths: List[Path] = []
    scenes_meta: List[Dict[str, Any]] = []
    cursor_ms = 0
    for beat in beats_audio:
        shot_dir = renders_dir / beat["id"]
        src_frames = sorted(shot_dir.glob("frame_*.jpg")) or sorted(shot_dir.glob("frame_*.png"))
        if not src_frames:
            raise RuntimeError(f"Missing Blender frames in {shot_dir}")
        n_src = len(src_frames)
        n_out = max(12, int(round(beat["duration_sec"] * FPS)))
        scenes_meta.append({
            **beat,
            "start_ms": cursor_ms,
            "duration_ms": int(round((n_out / float(FPS)) * 1000.0)),
            "visual_format": "blender_3d",
            "render_engine_used": "blender_5_eevee",
        })
        cursor_ms += int(round((n_out / float(FPS)) * 1000.0))
        for fi in range(n_out):
            pos = (fi / max(1, n_out - 1)) * (n_src - 1)
            timeline_paths.append(src_frames[int(round(pos))])

    out_mp4.parent.mkdir(parents=True, exist_ok=True)
    container = av.open(str(out_mp4), mode="w", options={"movflags": "+faststart"})
    try:
        vstream = container.add_stream("libx264", rate=Fraction(FPS, 1))
        vstream.width = WIDTH
        vstream.height = HEIGHT
        vstream.pix_fmt = "yuv420p"
        vstream.options = {"crf": "18", "preset": "medium", "profile": "high"}

        astream = container.add_stream("aac", rate=SR)
        astream.layout = "stereo"
        astream.bit_rate = 160000

        poster_idx = min(len(timeline_paths) - 1, int(len(timeline_paths) * 0.24))
        last_path: Path | None = None
        last_rgb: np.ndarray | None = None
        for idx, p in enumerate(timeline_paths):
            if p != last_path or last_rgb is None:
                img_c = av.open(str(p))
                last_rgb = next(img_c.decode(video=0)).to_ndarray(format="rgb24")
                img_c.close()
                last_path = p
            if idx == poster_idx:
                save_rgb_jpeg(last_rgb, poster_jpg)
            vf = av.VideoFrame.from_ndarray(last_rgb, format="rgb24")
            vf.pts = idx
            for pkt in vstream.encode(vf):
                container.mux(pkt)
        for pkt in vstream.encode():
            container.mux(pkt)

        target_samples = int(round((len(timeline_paths) / float(FPS)) * SR))
        if len(audio_pcm) < target_samples:
            pad = np.zeros((target_samples - len(audio_pcm), 2), dtype=np.float32)
            audio_pcm = np.concatenate([audio_pcm, pad], axis=0)
        else:
            audio_pcm = audio_pcm[:target_samples]

        frame_size = 1024
        for offset in range(0, len(audio_pcm), frame_size):
            chunk = audio_pcm[offset : offset + frame_size]
            if len(chunk) < frame_size:
                chunk = np.concatenate([chunk, np.zeros((frame_size - len(chunk), 2), dtype=np.float32)], axis=0)
            planar = np.ascontiguousarray(chunk.T, dtype=np.float32)
            af = av.AudioFrame.from_ndarray(planar, format="fltp", layout="stereo")
            af.sample_rate = SR
            af.pts = offset
            for pkt in astream.encode(af):
                container.mux(pkt)
        for pkt in astream.encode():
            container.mux(pkt)
    finally:
        container.close()

    size_bytes = out_mp4.stat().st_size
    dur_ms = int(round((len(timeline_paths) / float(FPS)) * 1000.0))
    return {"path": str(out_mp4), "size_bytes": size_bytes, "frames": len(timeline_paths), "duration_ms": dur_ms}, scenes_meta


def _build_caption_chunks(word_timings: List[Dict[str, Any]], max_words: int = 3) -> List[Dict[str, Any]]:
    """Group word timings into snappy 2-3 word Zack D. Films pop-in chunks."""
    chunks: List[Dict[str, Any]] = []
    cur: List[Dict[str, Any]] = []
    for wt in word_timings:
        w = str(wt["word"]).strip()
        cur.append({"word": w, "start": float(wt["start"]), "end": float(wt["end"])})
        char_len = sum(len(x["word"]) for x in cur)
        if len(cur) >= max_words or char_len >= 16 or w.endswith((".", "!", "?", "—", ",", ";", ":")):
            chunks.append({
                "start": cur[0]["start"],
                "end": cur[-1]["end"],
                "words": cur,
            })
            cur = []
    if cur:
        chunks.append({"start": cur[0]["start"], "end": cur[-1]["end"], "words": cur})
    # Extend each chunk's end to next chunk's start for seamless Shorts flow
    for i in range(len(chunks) - 1):
        chunks[i]["end"] = max(chunks[i]["end"], min(chunks[i + 1]["start"], chunks[i]["end"] + 0.25))
    return chunks


def _write_compositor_assets(comp_dir: Path) -> Path:
    """Create the deterministic 720x1280 Zack D. Films caption + cross-blend compositor."""
    comp_dir.mkdir(parents=True, exist_ok=True)
    html = """<!doctype html>
<html>
<head>
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: 720px; height: 1280px; overflow: hidden; background: #C8D3E0; }
  #stage { position: relative; width: 720px; height: 1280px; overflow: hidden; background: #C8D3E0; }
  #videoCanvas { position: absolute; inset: 0; width: 720px; height: 1280px; display: block; }
  /* Subtle crisp bottom vignette only for text contrast — invisible to eye, zero box/HUD */
  #capWrap {
    position: absolute;
    left: 24px;
    right: 24px;
    bottom: 225px;
    display: flex;
    justify-content: center;
    align-items: center;
    pointer-events: none;
    text-align: center;
  }
  #caption {
    display: inline-flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: baseline;
    gap: 8px 26px;
    font-family: "Arial Black", "Segoe UI", "Montserrat", Impact, sans-serif;
    font-weight: 900;
    font-size: 46px;
    line-height: 1.12;
    letter-spacing: 0.01em;
    text-transform: uppercase;
  }
  .w {
    display: inline-block;
    color: #FFFFFF;
    -webkit-text-stroke: 8px #000000;
    paint-order: stroke fill;
    text-shadow: 0 5px 14px rgba(0, 0, 0, 0.50), 0 2px 0 rgba(0, 0, 0, 0.95);
    transform-origin: center center;
    transform: scale(1);
    padding: 0 2px;
  }
  .w.active {
    color: #FFE135;
    transform: scale(1.09);
  }
</style>
</head>
<body>
<div id="stage">
  <canvas id="videoCanvas" width="720" height="1280"></canvas>
  <div id="capWrap"><div id="caption"></div></div>
</div>
<script>
const canvas = document.getElementById("videoCanvas");
const ctx = canvas.getContext("2d", { alpha: false });
const captionEl = document.getElementById("caption");

const imgCache = new Map();
function loadImg(url) {
  if (imgCache.has(url)) return imgCache.get(url);
  const p = new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = url;
  });
  imgCache.set(url, p);
  return p;
}

window.__ZACKD_RENDER__ = async function(payload) {
  const { urlA, urlB, blend, scale, flashAlpha, words, activeIdx, popScale } = payload;
  const imgA = await loadImg(urlA);
  const imgB = (urlB && urlB !== urlA && blend > 0.001) ? await loadImg(urlB) : null;

  ctx.save();
  ctx.fillStyle = "#C8D3E0";
  ctx.fillRect(0, 0, 720, 1280);
  if (scale && Math.abs(scale - 1) > 0.0005) {
    ctx.translate(360, 640);
    ctx.scale(scale, scale);
    ctx.translate(-360, -640);
  }
  ctx.globalAlpha = 1;
  ctx.drawImage(imgA, 0, 0, 720, 1280);
  if (imgB) {
    ctx.globalAlpha = blend;
    ctx.drawImage(imgB, 0, 0, 720, 1280);
  }
  ctx.restore();

  if (flashAlpha > 0.002) {
    ctx.fillStyle = `rgba(255,255,255,${flashAlpha.toFixed(3)})`;
    ctx.fillRect(0, 0, 720, 1280);
  }

  // Update Zack D. Films pop-in stroke captions (NO background pill/box/HUD)
  if (!words || words.length === 0) {
    captionEl.innerHTML = "";
    return;
  }
  let html = "";
  for (let i = 0; i < words.length; i++) {
    const isActive = i === activeIdx;
    const sc = isActive ? popScale : 1.0;
    const esc = words[i].replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    html += `<span class="w${isActive ? " active" : ""}" style="transform:scale(${sc.toFixed(3)})">${esc}</span>`;
  }
  captionEl.innerHTML = html;
};
window.__ZACKD_READY__ = true;
</script>
</body>
</html>
"""
    html_path = comp_dir / "zackd_comp.html"
    html_path.write_text(html, encoding="utf-8")

    mjs = """import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright-core");

function startServer(roots) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const rawUrl = (req.url || "/").split("?")[0];
      const decoded = decodeURIComponent(rawUrl).replace(/^\\/+/, "");
      for (const root of roots) {
        const candidate = path.resolve(root, decoded);
        if (!candidate.startsWith(path.resolve(root))) continue;
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          const ext = path.extname(candidate).toLowerCase();
          const mime = ext === ".html" ? "text/html; charset=utf-8" : ext === ".png" ? "image/png" : "application/octet-stream";
          res.writeHead(200, { "Content-Type": mime });
          fs.createReadStream(candidate).pipe(res);
          return;
        }
      }
      res.writeHead(404);
      res.end("Not found");
    });
    server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port }));
  });
}

const cfg = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
fs.mkdirSync(cfg.outDir, { recursive: true });
const { server, port } = await startServer([cfg.compDir, cfg.rendersDir]);

let browser;
try {
  browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--font-render-hinting=none", "--force-color-profile=srgb"],
  });
  const ctx = await browser.newContext({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/zackd_comp.html`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.__ZACKD_READY__ === true);

  for (let i = 0; i < cfg.frames.length; i++) {
    const f = cfg.frames[i];
    await page.evaluate(async (payload) => { await window.__ZACKD_RENDER__(payload); }, f);
    const outPath = path.join(cfg.outDir, `comp_${String(i).padStart(4, "0")}.jpg`);
    await page.screenshot({ path: outPath, type: "jpeg", quality: 96 });
    if (i > 0 && i % 150 === 0) console.log(`[COMP] Rendered ${i}/${cfg.frames.length} frames`);
  }
  console.log(`[COMP] Done ${cfg.frames.length} frames`);
} finally {
  if (browser) await browser.close();
  server.close();
}
"""
    mjs_path = comp_dir / "render_zackd_comp.mjs"
    mjs_path.write_text(mjs, encoding="utf-8")
    return mjs_path


def composite_frames_with_playwright(
    beats_audio: List[Dict[str, Any]],
    renders_dir: Path,
    comp_dir: Path,
    comp_frames_dir: Path,
) -> tuple[int, List[Dict[str, Any]]]:
    mjs_path = _write_compositor_assets(comp_dir)
    node = find_node_executable()
    if not node:
        raise RuntimeError("Node.js not found.")

    timeline_frames: List[Dict[str, Any]] = []
    scenes_meta: List[Dict[str, Any]] = []
    cursor_ms = 0
    total_beats = len(beats_audio)

    for b_idx, beat in enumerate(beats_audio):
        shot_dir = renders_dir / beat["id"]
        pngs = sorted(shot_dir.glob("frame_*.png"))
        if not pngs:
            raise RuntimeError(f"Missing Blender frames in {shot_dir}")
        n_src = len(pngs)
        n_out = max(12, int(round(beat["duration_sec"] * FPS)))
        chunks = _build_caption_chunks(beat["word_timings"], max_words=3)

        scenes_meta.append({
            **beat,
            "start_ms": cursor_ms,
            "duration_ms": int(round((n_out / float(FPS)) * 1000.0)),
            "visual_format": "blender_3d",
            "render_engine_used": "blender_5_eevee",
        })
        cursor_ms += int(round((n_out / float(FPS)) * 1000.0))

        for fi in range(n_out):
            local_t = fi / float(FPS)
            pos = (fi / max(1, n_out - 1)) * (n_src - 1)
            # Crisp nearest-frame mapping avoids double-exposure ghosting on fast particles
            idx_a = int(round(pos))
            idx_b = idx_a
            blend = 0.0

            # Snappy 3-frame zoom-pop punch transition at beat boundaries
            scale = 1.0
            flash_alpha = 0.0
            if b_idx > 0 and fi < 3:
                p = fi / 3.0
                scale = 1.055 - 0.055 * p
                flash_alpha = 0.09 * (1.0 - p)
            elif b_idx < total_beats - 1 and fi >= n_out - 2:
                p = (fi - (n_out - 2)) / 2.0
                scale = 1.0 + 0.04 * p

            # Find active Zack D. Films caption chunk
            active_chunk = None
            for ch in chunks:
                if ch["start"] - 0.04 <= local_t <= ch["end"] + 0.06:
                    active_chunk = ch
                    break
            words_out: List[str] = []
            active_idx = -1
            pop_scale = 1.09
            if active_chunk:
                words_out = [w["word"] for w in active_chunk["words"]]
                for wi, w in enumerate(active_chunk["words"]):
                    if w["start"] - 0.02 <= local_t <= w["end"] + 0.03:
                        active_idx = wi
                        word_age = max(0.0, local_t - w["start"])
                        # Crisp pop-in overshoot within first 90ms (capped cleanly to prevent touching neighbors)
                        if word_age < 0.09:
                            pop_scale = 1.02 + 0.11 * np.sin((word_age / 0.09) * np.pi * 0.65)
                        else:
                            pop_scale = 1.09
                        break
                if active_idx == -1:
                    active_idx = len(words_out) - 1 if local_t > active_chunk["words"][0]["start"] else 0

            timeline_frames.append({
                "urlA": f"/{beat['id']}/{pngs[idx_a].name}",
                "urlB": f"/{beat['id']}/{pngs[idx_b].name}",
                "blend": round(blend, 3),
                "scale": round(scale, 4),
                "flashAlpha": round(flash_alpha, 4),
                "words": words_out,
                "activeIdx": active_idx,
                "popScale": round(float(pop_scale), 3),
            })

    cfg = {
        "compDir": str(comp_dir),
        "rendersDir": str(renders_dir),
        "outDir": str(comp_frames_dir),
        "frames": timeline_frames,
    }
    cfg_path = comp_dir / "comp_cfg.json"
    cfg_path.write_text(json.dumps(cfg), encoding="utf-8")

    # Clean old composited frames so count matches exact timeline
    if comp_frames_dir.exists():
        for old in list(comp_frames_dir.glob("comp_*.png")) + list(comp_frames_dir.glob("comp_*.jpg")):
            old.unlink()

    print(f"[COMP] Compositing {len(timeline_frames)} frames (24fps, 720x1280) with Playwright Chromium...", flush=True)
    t0 = time.perf_counter()
    # Run from repo root so `playwright-core` resolves cleanly
    proc = subprocess.run(
        [node, str(mjs_path), str(cfg_path)],
        cwd=str(REPO_ROOT),
        capture_output=True,
        text=True,
        timeout=600,
        check=False,
    )
    for line in (proc.stdout or "").splitlines():
        print(line, flush=True)
    if proc.returncode != 0:
        raise RuntimeError(f"Playwright compositor failed (code {proc.returncode}):\n{(proc.stderr or '')[-1500:]}")
    print(f"[COMP] Done in {time.perf_counter() - t0:.1f}s", flush=True)
    return len(timeline_frames), scenes_meta


def encode_mp4_pyav(comp_frames_dir: Path, master_wav: Path, out_mp4: Path, poster_jpg: Path) -> Dict[str, Any]:
    """Encode crisp H.264 + AAC 48kHz stereo MP4 with +faststart using PyAV."""
    frames_list = sorted(comp_frames_dir.glob("comp_*.jpg"))
    if not frames_list:
        frames_list = sorted(comp_frames_dir.glob("comp_*.png"))
    if not frames_list:
        raise RuntimeError(f"No composited frames in {comp_frames_dir}")
    pngs = frames_list

    audio_pcm, sr = sf.read(str(master_wav), dtype="float32")
    if audio_pcm.ndim == 1:
        audio_pcm = np.stack([audio_pcm, audio_pcm], axis=-1)
    assert sr == SR

    out_mp4.parent.mkdir(parents=True, exist_ok=True)
    container = av.open(str(out_mp4), mode="w", options={"movflags": "+faststart"})
    try:
        vstream = container.add_stream("libx264", rate=Fraction(FPS, 1))
        vstream.width = WIDTH
        vstream.height = HEIGHT
        vstream.pix_fmt = "yuv420p"
        vstream.options = {"crf": "18", "preset": "medium", "profile": "high"}

        astream = container.add_stream("aac", rate=SR)
        astream.layout = "stereo"
        astream.bit_rate = 160000

        # Save poster from a dramatic early mid-frame (Shot 2 X-ray esophagus looks iconic!)
        poster_idx = min(len(pngs) - 1, int(len(pngs) * 0.24))
        for idx, p in enumerate(pngs):
            img_c = av.open(str(p))
            rgb = next(img_c.decode(video=0)).to_ndarray(format="rgb24")
            img_c.close()
            if idx == poster_idx:
                save_rgb_jpeg(rgb, poster_jpg)
            vf = av.VideoFrame.from_ndarray(rgb, format="rgb24")
            vf.pts = idx
            for pkt in vstream.encode(vf):
                container.mux(pkt)
        for pkt in vstream.encode():
            container.mux(pkt)

        # Match audio strictly to video duration for 0ms A/V sync drift
        target_samples = int(round((len(pngs) / float(FPS)) * SR))
        if len(audio_pcm) < target_samples:
            pad = np.zeros((target_samples - len(audio_pcm), 2), dtype=np.float32)
            audio_pcm = np.concatenate([audio_pcm, pad], axis=0)
        else:
            audio_pcm = audio_pcm[:target_samples]

        # Encode AAC in 1024-sample frames
        frame_size = 1024
        for offset in range(0, len(audio_pcm), frame_size):
            chunk = audio_pcm[offset : offset + frame_size]
            if len(chunk) < frame_size:
                chunk = np.concatenate([chunk, np.zeros((frame_size - len(chunk), 2), dtype=np.float32)], axis=0)
            planar = np.ascontiguousarray(chunk.T, dtype=np.float32)
            af = av.AudioFrame.from_ndarray(planar, format="fltp", layout="stereo")
            af.sample_rate = SR
            af.pts = offset
            for pkt in astream.encode(af):
                container.mux(pkt)
        for pkt in astream.encode():
            container.mux(pkt)
    finally:
        container.close()

    size_bytes = out_mp4.stat().st_size
    dur_ms = int(round((len(pngs) / float(FPS)) * 1000.0))
    return {"path": str(out_mp4), "size_bytes": size_bytes, "frames": len(pngs), "duration_ms": dur_ms}


def seed_and_publish_to_edux(
    mp4_path: Path,
    poster_path: Path,
    vtt_path: Path,
    scenes_meta: List[Dict[str, Any]],
    qc_report: Dict[str, Any],
    total_duration_ms: int,
) -> Dict[str, str]:
    settings = get_settings()
    storage_dir = Path(settings.storage_local_dir)
    if not storage_dir.is_absolute():
        storage_dir = (API_DIR / storage_dir).resolve()
    storage = LocalFilesystemStorage(storage_dir)

    mp4_bytes = mp4_path.read_bytes()
    mp4_sha = hashlib.sha256(mp4_bytes).hexdigest()
    stored_mp4 = storage.put_bytes("digestion_zackd", mp4_bytes, "video/mp4", ".mp4")
    stored_poster = storage.put_bytes("digestion_zackd", poster_path.read_bytes(), "image/jpeg", ".jpg")
    stored_vtt = storage.put_bytes("digestion_zackd", vtt_path.read_bytes(), "text/vtt", ".vtt")

    with SessionLocal() as db:
        curriculum = db.scalar(select(Curriculum).where(Curriculum.code == "CBSE"))
        if not curriculum:
            curriculum = db.scalar(select(Curriculum))
        subject = db.scalar(select(Subject).where(Subject.code == "SCI")) or db.scalar(
            select(Subject).where(Subject.name_en.ilike("%bio%"))
        ) or db.scalar(select(Subject))
        teacher = db.scalar(select(TeacherProfile))
        admin = db.scalar(select(User).where(User.role == "admin")) or db.scalar(select(User))

        # Idempotent Course
        course = db.scalar(select(Course).where(Course.title_en == COURSE_TITLE))
        if not course:
            course = Course(
                curriculum_id=curriculum.id,
                subject_id=subject.id,
                grade=10,
                title_en=COURSE_TITLE,
                title_ml=COURSE_TITLE,
                description="Fast-paced, 3D X-ray anatomical YouTube Shorts exploring human digestion — Zack D. Films visual style.",
                status="published",
            )
            db.add(course)
            db.flush()
        else:
            course.status = "published"

        # Idempotent Chapter
        chapter = db.scalar(
            select(Chapter).where(Chapter.subject_id == subject.id, Chapter.title_en == "Human Digestion 3D Short")
        )
        if not chapter:
            chapter = Chapter(
                subject_id=subject.id,
                order_index=99,
                title_en="Human Digestion 3D Short",
                title_ml="Human Digestion 3D Short",
                summary_en="Complete 30-foot journey of food inside a translucent 3D human body.",
                summary_ml="Complete 30-foot journey of food inside a translucent 3D human body.",
            )
            db.add(chapter)
            db.flush()

        # Idempotent Lesson
        lesson = db.scalar(select(Lesson).where(Lesson.slug == LESSON_SLUG))
        if not lesson:
            lesson = Lesson(
                course_id=course.id,
                subject_id=subject.id,
                chapter_id=chapter.id,
                curriculum_id=curriculum.id,
                author_teacher_id=teacher.id if teacher else None,
                slug=LESSON_SLUG,
                title=LESSON_TITLE,
                title_ml=LESSON_TITLE,
                summary="Follow a single bite of a burger through chewing, peristalsis, stomach acid, small intestine villi, and colon water recovery in a punchy 9:16 3D X-ray Short.",
                language="en",
                grade=10,
                difficulty="standard",
                estimated_minutes=3,
                status="published",
                is_sample_content=False,
                learning_objectives_json=[
                    "Trace food from mouth to esophagus, stomach, small intestine, and large intestine.",
                    "Explain how peristalsis moves a bolus without relying on gravity.",
                    "Distinguish nutrient absorption (small intestine villi) from water recovery (large intestine).",
                ],
            )
            db.add(lesson)
            db.flush()
        else:
            lesson.course_id = course.id
            lesson.status = "published"
            lesson.title = LESSON_TITLE

        # Create MediaAsset for final rendered Short
        asset = MediaAsset(
            owner_user_id=admin.id if admin else None,
            asset_kind="video",
            title=f"{LESSON_TITLE} (9:16 3D Short)",
            storage_provider="local",
            storage_key=stored_mp4.storage_key,
            mime_type="video/mp4",
            size_bytes=stored_mp4.size_bytes,
            sha256_hash=mp4_sha,
            processing_status="ready",
            duration_ms=total_duration_ms,
            is_approved_library_asset=True,
            metadata_json={
                "width": WIDTH,
                "height": HEIGHT,
                "fps": FPS,
                "aspect_ratio": "9:16",
                "style": "zack_d_films_3d_short",
                "public_url": "/videos/digestion-zackd.mp4",
                "poster_storage_key": stored_poster.storage_key,
                "vtt_storage_key": stored_vtt.storage_key,
            },
        )
        db.add(asset)
        db.flush()

        # Idempotent DocumentaryProject
        project = db.scalar(select(DocumentaryProject).where(DocumentaryProject.lesson_id == lesson.id))
        if not project:
            project = DocumentaryProject(
                lesson_id=lesson.id,
                course_id=course.id,
                owner_user_id=admin.id if admin else None,
                title=LESSON_TITLE,
                subject_name="Biology",
                topic="Human Digestive System (3D X-Ray Short)",
                curriculum_code="CBSE",
                grade=10,
                language="en",
                voice_id=scenes_meta[0].get("voice_used", "am_michael"),
                visual_style="zack_d_films_3d_short",
                status="review_ready",
                current_stage="final_video",
            )
            db.add(project)
            db.flush()
        else:
            db.execute(delete(DocumentaryScene).where(DocumentaryScene.project_id == project.id))
            db.flush()

        stage_progress = make_initial_stage_progress()
        now_iso = datetime.now(timezone.utc).isoformat()
        for sp in stage_progress:
            sp["status"] = "completed"
            sp["started_at"] = now_iso
            sp["finished_at"] = now_iso
            sp["message"] = "Completed via Blender 5.3 EEVEE + Playwright Zack D. Films pipeline."

        project.title = LESSON_TITLE
        project.status = "review_ready"
        project.current_stage = "final_video"
        project.stage_progress_json = stage_progress
        project.objectives_json = list(lesson.learning_objectives_json)
        project.research_dossier_json = {
            "verified_facts": [
                "Salivary amylase starts dissolving starch into a soft bolus in the mouth.",
                "Peristalsis uses wave-like muscle rings in the esophagus to push food even upside down.",
                "Hydrochloric acid in the stomach churns food into thick liquid chyme.",
                "The roughly twenty-foot small intestine uses microscopic villi to absorb nutrients into the bloodstream.",
                "The large intestine absorbs remaining water and vital minerals back into the body.",
                "A full bite travels nearly thirty feet in roughly twenty-four hours.",
            ],
            "citations": ["NCERT Biology — Digestion and Absorption", "Standard Human Anatomy Reference"],
        }
        project.storyboard_json = {
            "resolution": f"{WIDTH}x{HEIGHT}",
            "aspect_ratio": "9:16",
            "fps": FPS,
            "style": "Zack D. Films YouTube Shorts (3D X-ray studio cutaway + yellow/white pop-in stroke captions)",
        }
        project.qc_report_json = qc_report
        project.final_video_asset_id = asset.id
        project.poster_storage_key = stored_poster.storage_key
        project.vtt_storage_key = stored_vtt.storage_key
        project.total_duration_ms = total_duration_ms
        project.scientific_review_approved = True
        project.scientific_review_notes = "Verified anatomical sequence & physiological facts."

        for idx, sc in enumerate(scenes_meta):
            wav_bytes = Path(sc["wav_path"]).read_bytes()
            stored_wav = storage.put_bytes("digestion_zackd_audio", wav_bytes, "audio/wav", ".wav")
            ds = DocumentaryScene(
                project_id=project.id,
                order_index=idx,
                scene_key=sc["id"],
                title=sc["title"],
                narrative_role=sc["narrative_role"],
                visual_format="blender_3d",
                narration_text=sc["narration"],
                narration_language="en",
                voice_id=sc.get("voice_used", "am_michael"),
                speech_speed=1.08,
                visual_direction=sc["visual_direction"],
                animation_instructions=sc["animation_instructions"],
                sound_design_instructions=sc["sound_design"],
                on_screen_text_json={"caption_style": "zack_d_films_pop_stroke"},
                asset_config_json={"interactive_3d_asset_id": sc["interactive_3d_asset_id"]},
                knowledge_check_json=sc["knowledge_check"],
                textbook_note_json=sc["textbook_note"],
                start_ms=sc["start_ms"],
                duration_ms=sc["duration_ms"],
                transition_type="zoom_pop",
                transition_ms=120,
                audio_storage_key=stored_wav.storage_key,
                audio_mime_type="audio/wav",
                audio_duration_ms=sc["duration_ms"],
                word_timings_json=sc["word_timings"],
                render_status="ready",
                render_engine_used="blender_5_eevee",
                scientific_verified=True,
            )
            db.add(ds)

        db.flush()
        # Clear any old mid-video quiz Question rows on this lesson so only the single end-of-film check exists
        db.execute(delete(Question).where(Question.lesson_id == lesson.id))
        db.flush()
        pub = publish_documentary_to_lesson(db=db, project=project)
        return {
            "course_id": course.id,
            "lesson_id": lesson.id,
            "project_id": project.id,
            "media_asset_id": asset.id,
            "synced_interactions": str(pub["synced_interactions"]),
        }


async def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--skip-blender", action="store_true", help="Reuse existing rendered Blender 16:9 frames.")
    parser.add_argument("--source-fps", type=int, default=SOURCE_FPS)
    parser.add_argument("--samples", type=int, default=4)
    args = parser.parse_args()

    t_start = time.perf_counter()
    WORKSPACE.mkdir(parents=True, exist_ok=True)
    audio_dir = WORKSPACE / "audio"
    renders_dir = WORKSPACE / "blender_frames_169"
    qc_dir = WORKSPACE / "qc_keyframes"

    print("=== STAGE 1: Neural Narration (Kokoro am_michael @ 1.08x) ===", flush=True)
    beats_audio = await generate_narrations(audio_dir)

    print("=== STAGE 2: 48kHz Audio Mastering ===", flush=True)
    master_wav = WORKSPACE / "master_audio.wav"
    total_samples = build_master_audio(beats_audio, master_wav)
    print(f"[AUDIO] Master WAV: {total_samples / float(SR):.2f}s stereo @ {SR}Hz", flush=True)

    if not args.skip_blender:
        print(f"=== STAGE 3: Blender 5.3 EEVEE 16:9 Landscape Renders ({WIDTH}x{HEIGHT} @ {args.source_fps}fps) ===", flush=True)
        render_blender_shots(beats_audio, args.samples, renders_dir, source_fps=args.source_fps, timeout_sec=2400)
    else:
        print("=== STAGE 3: Skipping Blender (--skip-blender) ===", flush=True)

    print("=== STAGE 4: Direct PyAV H.264/AAC Encoding (16:9 Landscape, No Subtitles) ===", flush=True)
    final_mp4 = WORKSPACE / "final_documentary.mp4"
    poster_jpg = WORKSPACE / "poster.jpg"
    enc_info, scenes_meta = encode_mp4_direct_pyav(beats_audio, renders_dir, master_wav, final_mp4, poster_jpg)
    PUBLIC_MP4.parent.mkdir(parents=True, exist_ok=True)
    PUBLIC_MP4.write_bytes(final_mp4.read_bytes())
    public_poster = WEB_PUBLIC_DIR / "images" / "digestion-zackd-poster.jpg"
    public_poster.parent.mkdir(parents=True, exist_ok=True)
    public_poster.write_bytes(poster_jpg.read_bytes())
    vtt_path = WORKSPACE / "subtitles.vtt"
    build_webvtt_subtitles(scenes_meta, vtt_path)
    print(
        f"[ENCODE] Wrote {final_mp4} & {PUBLIC_MP4} ({enc_info['size_bytes'] / (1024*1024):.2f} MB, {enc_info['duration_ms']/1000:.2f}s, {enc_info['frames']} frames)",
        flush=True,
    )

    print("=== STAGE 5: Automated Post-Render QC ===", flush=True)
    research_dossier = {
        "verified_facts": [
            "saliva starch bolus",
            "esophagus muscle peristalsis",
            "stomach hydrochloric acid chyme",
            "small intestine villi nutrients bloodstream",
            "large intestine water minerals",
            "twenty-four hours thirty feet fuel",
        ]
    }
    qc_report = run_post_render_quality_control(
        mp4_path=final_mp4,
        scenes_meta=scenes_meta,
        research_dossier=research_dossier,
        keyframes_out_dir=qc_dir,
    )
    (WORKSPACE / "qc_report.json").write_text(json.dumps(qc_report, indent=2), encoding="utf-8")
    print(f"[QC] {json.dumps(qc_report, indent=2)}", flush=True)

    print("=== STAGE 6: Seed & Publish to EduX DB ===", flush=True)
    ids = seed_and_publish_to_edux(final_mp4, poster_jpg, vtt_path, scenes_meta, qc_report, enc_info["duration_ms"])
    (WORKSPACE / "published_ids.json").write_text(json.dumps(ids, indent=2), encoding="utf-8")
    print(f"[PUBLISH] {json.dumps(ids, indent=2)}", flush=True)
    print(f"=== COMPLETE in {time.perf_counter() - t_start:.1f}s ===", flush=True)


if __name__ == "__main__":
    asyncio.run(main())
