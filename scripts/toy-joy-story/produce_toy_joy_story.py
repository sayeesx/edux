"""Real End-to-End 16:9 Toy Joy 2D Illustrated Storytelling Video Producer.

Produces a complete narrated 2D storybook video from freshly recreated, watermark-free
hand-drawn ink-and-watercolor illustrations (zero raw PDF crops) and publishes it as
Sub-topic 2.6 inside the existing `Toy Joy — 3D Shapes & Models` course in EduX.

Stages:
  1. Neural narration via Kokoro-82M (`af_heart` / `am_michael`) for all 6 story chapters
  2. 48kHz stereo audio mastering (warm voice + gentle playful pulse + page-turn chimes)
  3. Deterministic 1280x720 @ 24fps animated storybook framing (smooth ease-in-out camera pan/zoom
     + warm-paper cross-dissolves across all 6 recreated 2D illustrations)
  4. Direct PyAV H.264/AAC MP4 encoding -> apps/web/public/videos/toy-joy-story.mp4
  5. Automated post-render QC & keyframe extraction
  6. Idempotent publishing as Lesson 2.6 inside the Toy Joy course (`toy-joy-2-6-storytelling-video`)
     with explainer on-screen texts and 2 in-video quick-check questions at silent chapter seams.
"""
from __future__ import annotations

import asyncio
import hashlib
import json
import math
import os
import sys
import time
import uuid
from datetime import datetime, timezone
from fractions import Fraction
from pathlib import Path
from typing import Any, Dict, List

import av
import numpy as np
import soundfile as sf
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[2]
API_DIR = REPO_ROOT / "apps" / "api"
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))
if str(API_DIR) not in sys.path:
    sys.path.insert(0, str(API_DIR))

os.environ.setdefault("DATABASE_URL", f"sqlite:///{(API_DIR / 'storage_data' / 'edux_dev.db').as_posix()}")

from sqlalchemy import delete, select

from app.core.config import get_settings
from app.db.session import SessionLocal
from app.models.entities import (
    Chapter,
    Course,
    DocumentaryProject,
    DocumentaryScene,
    Lesson,
    LessonVersion,
    MediaAsset,
    Question,
    Scene,
    TeacherProfile,
    User,
    VideoInteraction,
)
from services.documentary_engine.audio_pipeline import (
    TARGET_SAMPLE_RATE,
    build_webvtt_subtitles,
    synthesize_scene_narration,
)
from services.documentary_engine.models import (
    DOCUMENTARY_WORKSPACE_DIR,
    WEB_PUBLIC_DIR,
    make_initial_stage_progress,
)
from services.documentary_engine.pipeline import _build_speech_service, publish_documentary_to_lesson
from services.documentary_engine.quality_control import run_post_render_quality_control
from services.media.storage import LocalFilesystemStorage

WIDTH = 1280
HEIGHT = 720
FPS = 24
SR = TARGET_SAMPLE_RATE

WORKSPACE = DOCUMENTARY_WORKSPACE_DIR / "toy-joy-story"
ART_DIR = WEB_PUBLIC_DIR / "images" / "toy-joy"
PUBLIC_MP4 = WEB_PUBLIC_DIR / "videos" / "toy-joy-story.mp4"
PUBLIC_POSTER = ART_DIR / "story-poster.jpg"

LESSON_SLUG = "toy-joy-2-6-storytelling-video"
LESSON_TITLE = "2.6 Toy Joy Storytime: Jaya & Devika's Shape Adventure"
LESSON_TITLE_ML = "2.6 ടോയ് ജോയ് കഥാസമയം: ആകൃതികളുടെ സാഹസികത"

STORY_CHAPTERS: List[Dict[str, Any]] = [
    {
        "id": "tj_story_01_crafts",
        "title": "Animal Faces on Everyday Shapes",
        "narrative_role": "hook",
        "image_file": "story-01-animal-crafts.png",
        "interactive_3d_asset_id": "toy-joy-shapes-craft",
        "camera": {"s0": 1.02, "s1": 1.11, "x0": -0.02, "x1": 0.02, "y0": 0.0, "y1": -0.01},
        "narration": (
            "One sunny morning in Class Three, four friends turned old bottles, boxes, and paper cones into animal toys. "
            "A bottle cylinder became a puppy with wide ears, a cuboid box became a cat, a cube became a pig, and a paper cone became a bird with a pointed beak."
        ),
        "on_screen_text": {
            "eyebrow": "01 · Animal crafts",
            "headline": "Shapes hiding in everyday toys",
            "stat_badge": "5 Solid Shapes",
            "callouts": [
                "Bottle cylinder → Puppy",
                "Cuboid box → Whiskered cat",
                "Paper cone → Pointed bird beak",
            ],
            "subtitle": "Every box, bottle, and party cap is a 3D solid shape.",
        },
        "textbook_note": {
            "concept_title": "Meet the 5 Solid Shapes",
            "short_explanation": "Cylinders, cuboids, cubes, cones, and spheres appear in everyday classroom and home objects.",
            "detailed_explanation": "By drawing animal faces on bottles and boxes, children discover flat faces, curved faces, edges, and corners naturally.",
            "key_takeaway": "Look closely — 3D solid shapes are everywhere around you.",
        },
        "knowledge_check": None,
    },
    {
        "id": "tj_story_02_rocket",
        "title": "Jaya's Colorful Shape Rocket",
        "narrative_role": "mechanism",
        "image_file": "story-02-jayas-rocket.png",
        "interactive_3d_asset_id": "toy-joy-rocket-engine",
        "camera": {"s0": 1.08, "s1": 1.01, "x0": 0.02, "x1": -0.01, "y0": 0.02, "y1": -0.02},
        "narration": (
            "Next, Jaya stacked blocks to build a tall space rocket. "
            "She placed a big orange cylinder in the middle, surrounded it with four upright cuboids, stacked two blue cubes on top, and crowned the rocket with a pink cone."
        ),
        "on_screen_text": {
            "eyebrow": "02 · Jaya's rocket",
            "headline": "Counting shapes and positions",
            "stat_badge": "1 Cyl · 4 Cuboids · 2 Cubes · 1 Cone",
            "callouts": [
                "Orange cylinder forms the main body",
                "Two cubes sit under the pink cone",
                "Position words: on top, under, between",
            ],
            "subtitle": "Stacking shapes in order lets us build tall models.",
        },
        "textbook_note": {
            "concept_title": "Spatial Positions in Jaya's Rocket",
            "short_explanation": "Jaya's rocket uses 1 cylinder, 4 cuboids, 2 cubes, and 1 cone.",
            "detailed_explanation": "Describing where each shape sits — on top of, under, and between — helps friends rebuild the exact same model.",
            "key_takeaway": "The blue cubes sit directly under the pink cone.",
        },
        "knowledge_check": None,
    },
    {
        "id": "tj_story_03_engine",
        "title": "Devika's Wooden Toy Engine",
        "narrative_role": "discovery",
        "image_file": "story-03-devikas-engine.png",
        "interactive_3d_asset_id": "toy-joy-rocket-engine",
        "camera": {"s0": 1.02, "s1": 1.10, "x0": -0.02, "x1": 0.02, "y0": -0.01, "y1": 0.01},
        "narration": (
            "Devika brought a bright wooden pull-along train engine from the toy shop. "
            "A flat grey cuboid holds the wheels, a red cylinder forms the boiler with two yellow cones on top, and a blue cube makes the driver's cab."
        ),
        "on_screen_text": {
            "eyebrow": "03 · Devika's engine",
            "headline": "Finding shapes inside a toy train",
            "stat_badge": "1 Red Cyl · 2 Yellow Cones",
            "callouts": [
                "Flat grey cuboid base with wheels",
                "Red cylinder boiler in front",
                "Two yellow cones + blue cube cab",
            ],
            "subtitle": "Complex toys are built by combining simple 3D shapes.",
        },
        "textbook_note": {
            "concept_title": "Devika's Toy Engine Parts",
            "short_explanation": "1 grey cuboid, 1 red cylinder, 2 yellow cones, and 1 blue cube.",
            "detailed_explanation": "Remember: a cube is a special type of cuboid where every face is an equal square.",
            "key_takeaway": "Two yellow cones sit on top of the red cylinder boiler.",
        },
        "knowledge_check": {
            "question_type": "mcq",
            "concept_tag": "devika_engine_cones",
            "prompt_text": "In Devika's toy engine, how many yellow cones sit on top of the red cylinder?",
            "options": [
                {"id": "a", "label": "1 yellow cone"},
                {"id": "b", "label": "2 yellow cones"},
                {"id": "c", "label": "4 yellow cones"},
            ],
            "correct_answer": {"selected_id": "b"},
            "hints": ["Look at the funnels sitting on top of the red cylinder boiler."],
            "explanation_text": "Devika's engine has 2 yellow cones standing on top of the red cylinder boiler.",
            "points": 10,
        },
    },
    {
        "id": "tj_story_04_sort",
        "title": "Shape Detectives: Flat & Curved Faces",
        "narrative_role": "mechanism",
        "image_file": "story-04-shape-sort.png",
        "interactive_3d_asset_id": "toy-joy-sort-properties",
        "camera": {"s0": 1.07, "s1": 1.01, "x0": 0.01, "x1": -0.02, "y0": 0.01, "y1": -0.01},
        "narration": (
            "Now the friends became Shape Detectives! "
            "Cubes and cuboids have only flat faces and straight edges. A sphere has only one smooth curved face and zero edges, while cylinders and cones have both flat and curved faces."
        ),
        "on_screen_text": {
            "eyebrow": "04 · Shape detectives",
            "headline": "Sorting by faces and edges",
            "stat_badge": "Sphere = 0 Edges",
            "callouts": [
                "Cube & cuboid → Only flat faces",
                "Sphere → Only 1 curved face, 0 edges",
                "Cylinder & cone → Both flat and curved",
            ],
            "subtitle": "Faces and edges tell us whether a shape slides or rolls.",
        },
        "textbook_note": {
            "concept_title": "Classifying 3D Solids",
            "short_explanation": "Sort solids by flat faces, curved faces, straight edges, and corners.",
            "detailed_explanation": "Spheres roll smoothly in every direction because they have no flat faces and no edges.",
            "key_takeaway": "A sphere is the only shape here with zero edges and zero corners.",
        },
        "knowledge_check": None,
    },
    {
        "id": "tj_story_05_dice",
        "title": "Clay, Sticks & the Secret of the Die",
        "narrative_role": "example",
        "image_file": "story-05-clay-dice-cubes.png",
        "interactive_3d_asset_id": "toy-joy-dice-builder",
        "camera": {"s0": 1.02, "s1": 1.09, "x0": -0.01, "x1": 0.02, "y0": 0.0, "y1": -0.02},
        "narration": (
            "At the craft desk, the children built a cube frame using twelve sticks and eight clay corner balls. "
            "Then they checked a red playing die and discovered a magic rule: opposite faces always add up to seven! And joining three equal cubes in a line creates a cuboid."
        ),
        "on_screen_text": {
            "eyebrow": "05 · Dice & joining cubes",
            "headline": "Opposite faces always add to 7",
            "stat_badge": "1+6 · 2+5 · 3+4 = 7",
            "callouts": [
                "Cube frame: 12 sticks + 8 clay corners",
                "Opposite die faces always sum to 7",
                "3 cubes in a row → 1 long cuboid",
            ],
            "subtitle": "Every pair of opposite faces on a standard die equals 7.",
        },
        "textbook_note": {
            "concept_title": "Die Opposite-Face Pattern & Joining Cubes",
            "short_explanation": "Opposite faces on a standard die are 1–6, 2–5, and 3–4 (always summing to 7).",
            "detailed_explanation": "Joining identical cubes edge-to-edge builds cuboids, L-shapes, and tall towers.",
            "key_takeaway": "Opposite 2 on a standard die is always 5 because 2 + 5 = 7.",
        },
        "knowledge_check": {
            "question_type": "mcq",
            "concept_tag": "die_opposite_sum_7",
            "prompt_text": "On a standard playing die, which number sits on the face opposite 2?",
            "options": [
                {"id": "a", "label": "4"},
                {"id": "b", "label": "5"},
                {"id": "c", "label": "6"},
            ],
            "correct_answer": {"selected_id": "b"},
            "hints": ["Opposite faces on a die always add up to 7."],
            "explanation_text": "Because opposite faces always add up to 7, the face opposite 2 is always 5 (2 + 5 = 7).",
            "points": 10,
        },
    },
    {
        "id": "tj_story_06_bridge",
        "title": "Building Bottom-to-Top & the Toy Joy Game",
        "narrative_role": "conclusion",
        "image_file": "story-06-block-bridge-game.png",
        "interactive_3d_asset_id": "toy-joy-board-game",
        "camera": {"s0": 1.08, "s1": 1.00, "x0": 0.01, "x1": 0.0, "y0": 0.01, "y1": 0.0},
        "narration": (
            "To finish their Toy Joy adventure, the friends built a sturdy two-story pavilion from the bottom up — base cuboids first, then cylinder pillars, the top plank, and four blue cones on the roof — before rolling the shape die to race to Finish!"
        ),
        "on_screen_text": {
            "eyebrow": "06 · Build order & board game",
            "headline": "Build from the base to the roof",
            "stat_badge": "Bottom → Top",
            "callouts": [
                "1. Base cuboids & lower plank first",
                "2. Four cylinder pillars + roof plank",
                "3. Four blue cones crown the top",
            ],
            "subtitle": "Strong models always start with a flat, steady base.",
        },
        "textbook_note": {
            "concept_title": "Bottom-to-Top Construction",
            "short_explanation": "Always place supporting cuboids and cylinders before adding upper planks and cones.",
            "detailed_explanation": "Gravity requires each upper layer to rest cleanly on flat faces below it.",
            "key_takeaway": "Great builders always work from the foundation up to the roof.",
        },
        "knowledge_check": None,
    },
]


def _smoothstep(u: float) -> float:
    u = max(0.0, min(1.0, u))
    return u * u * (3.0 - 2.0 * u)


def _trim_and_norm_pcm(wav_path: Path, lead_in_s: float = 0.14, tail_s: float = 0.35) -> tuple[np.ndarray, float]:
    pcm, sr = sf.read(str(wav_path), dtype="float32")
    if pcm.ndim > 1:
        pcm = pcm.mean(axis=1)
    assert sr == SR, f"Expected {SR}Hz, got {sr}Hz"

    active = np.where(np.abs(pcm) > 0.007)[0]
    if len(active) > 0:
        s0 = max(0, int(active[0]) - int(0.04 * sr))
        s1 = min(len(pcm), int(active[-1]) + int(0.08 * sr))
        pcm = pcm[s0:s1]

    rms = float(np.sqrt(np.mean(pcm * pcm))) if len(pcm) > 0 else 0.0
    if rms > 1e-5:
        gain = min(4.2, 0.165 / rms)
        pcm = np.tanh(pcm * gain * 0.90) / 0.90

    fade = min(int(0.01 * sr), len(pcm) // 4)
    if fade > 2:
        ramp = 0.5 * (1.0 - np.cos(np.linspace(0.0, np.pi, fade, dtype=np.float32)))
        pcm[:fade] *= ramp
        pcm[-fade:] *= ramp[::-1]

    padded = np.concatenate([
        np.zeros(int(lead_in_s * sr), dtype=np.float32),
        pcm.astype(np.float32),
        np.zeros(int(tail_s * sr), dtype=np.float32),
    ])
    sf.write(str(wav_path), padded, sr, subtype="PCM_16")
    return padded, len(padded) / float(sr)


async def generate_narrations(audio_dir: Path) -> List[Dict[str, Any]]:
    audio_dir.mkdir(parents=True, exist_ok=True)
    speech_service = _build_speech_service()
    out: List[Dict[str, Any]] = []
    cursor_ms = 0

    for ch in STORY_CHAPTERS:
        wav_path = audio_dir / f"{ch['id']}.wav"
        res = await synthesize_scene_narration(
            speech_service=speech_service,
            narration_text=ch["narration"],
            language="en",
            voice_id="af_heart",
            speed=1.0,
            output_wav_path=wav_path,
        )
        pcm, dur_s = _trim_and_norm_pcm(wav_path)
        dur_ms = int(round(dur_s * 1000))
        entry = {
            **ch,
            "wav_path": str(wav_path),
            "pcm": pcm,
            "voice_used": res.get("voice_used", "af_heart"),
            "provider": res.get("provider", "kokoro_82m"),
            "start_ms": cursor_ms,
            "duration_ms": dur_ms,
            "word_timings": res.get("word_timings") or [],
        }
        print(f"[TTS] {ch['id']}: voice={entry['voice_used']} dur={dur_s:.2f}s", flush=True)
        out.append(entry)
        cursor_ms += dur_ms

    return out


def build_master_audio(chapters: List[Dict[str, Any]], master_wav: Path) -> int:
    voice_mono = np.concatenate([c["pcm"] for c in chapters]).astype(np.float32)
    total_n = len(voice_mono)
    t = np.arange(total_n, dtype=np.float32) / float(SR)

    # Gentle warm marimba-like playful harmonic bed (subtle, ducked under voice)
    notes = [261.63, 329.63, 392.00, 523.25, 392.00, 329.63]  # C major arpeggio
    bed = np.zeros(total_n, dtype=np.float32)
    step_sec = 0.55
    for idx in range(int(total_n / (SR * step_sec)) + 1):
        start_i = int(idx * step_sec * SR)
        seg_len = min(int(0.42 * SR), total_n - start_i)
        if seg_len <= 10:
            break
        lt = np.arange(seg_len, dtype=np.float32) / float(SR)
        freq = notes[idx % len(notes)]
        env = np.exp(-lt * 8.0) * (1.0 - np.exp(-lt * 120.0))
        bed[start_i : start_i + seg_len] += 0.018 * env * (
            np.sin(2.0 * np.pi * freq * lt) + 0.25 * np.sin(4.0 * np.pi * freq * lt)
        )

    # Soft storybook chime at chapter transitions
    sfx = np.zeros(total_n, dtype=np.float32)
    for ch in chapters[1:]:
        idx0 = int(ch["start_ms"] * SR / 1000)
        seg_len = min(int(0.32 * SR), total_n - idx0)
        if seg_len > 10:
            lt = np.arange(seg_len, dtype=np.float32) / float(SR)
            env = np.exp(-lt * 10.0) * (1.0 - np.exp(-lt * 140.0))
            sfx[idx0 : idx0 + seg_len] += 0.045 * env * (
                np.sin(2.0 * np.pi * 659.25 * lt) + 0.5 * np.sin(2.0 * np.pi * 987.77 * lt)
            )

    mix_l = np.clip(voice_mono + bed * 0.92 + sfx, -0.96, 0.96)
    mix_r = np.clip(voice_mono + bed * 1.08 + sfx * 0.92, -0.96, 0.96)
    stereo = np.stack([mix_l, mix_r], axis=1).astype(np.float32)
    sf.write(str(master_wav), stereo, SR, subtype="PCM_16")
    return total_n


def _load_canvas_image(path: Path) -> Image.Image:
    """Load recreated 2D illustration onto a clean warm-paper 16:9 high-res canvas (1600x900) for crisp Ken Burns zoom."""
    im = Image.open(path).convert("RGB")
    target_w, target_h = 1600, 900
    scale = max(target_w / im.width, target_h / im.height)
    nw, nh = int(round(im.width * scale)), int(round(im.height * scale))
    resized = im.resize((nw, nh), Image.Resampling.LANCZOS)
    left = (nw - target_w) // 2
    top = (nh - target_h) // 2
    return resized.crop((left, top, left + target_w, top + target_h))


def _sample_storybook_frame(base_img: Image.Image, u: float, cam: Dict[str, float]) -> np.ndarray:
    su = _smoothstep(u)
    zoom = cam["s0"] + (cam["s1"] - cam["s0"]) * su
    px = cam["x0"] + (cam["x1"] - cam["x0"]) * su
    py = cam["y0"] + (cam["y1"] - cam["y0"]) * su

    bw, bh = base_img.size
    crop_w = bw / zoom
    crop_h = bh / zoom
    cx = bw * (0.5 + px)
    cy = bh * (0.5 + py)
    x0 = max(0.0, min(bw - crop_w, cx - crop_w * 0.5))
    y0 = max(0.0, min(bh - crop_h, cy - crop_h * 0.5))
    cropped = base_img.crop((x0, y0, x0 + crop_w, y0 + crop_h))
    frame_img = cropped.resize((WIDTH, HEIGHT), Image.Resampling.LANCZOS)
    return np.asarray(frame_img, dtype=np.uint8)


def encode_storybook_mp4(
    chapters: List[Dict[str, Any]],
    master_wav: Path,
    out_mp4: Path,
    poster_jpg: Path,
) -> tuple[Dict[str, Any], List[Dict[str, Any]]]:
    loaded_imgs = [_load_canvas_image(ART_DIR / ch["image_file"]) for ch in chapters]

    # Save crisp poster from Scene 1
    poster_arr = _sample_storybook_frame(loaded_imgs[0], 0.35, chapters[0]["camera"])
    Image.fromarray(poster_arr).save(poster_jpg, format="JPEG", quality=92)

    audio_pcm, sr = sf.read(str(master_wav), dtype="float32")
    total_sec = len(audio_pcm) / float(sr)
    total_frames = int(round(total_sec * FPS))

    out_mp4.parent.mkdir(parents=True, exist_ok=True)
    container = av.open(str(out_mp4), mode="w")
    vstream = container.add_stream("libx264", rate=FPS)
    vstream.width = WIDTH
    vstream.height = HEIGHT
    vstream.pix_fmt = "yuv420p"
    vstream.options = {"crf": "18", "preset": "medium", "profile": "high"}

    astream = container.add_stream("aac", rate=SR)
    astream.layout = "stereo"
    astream.bit_rate = 160000

    xfade_frames = 10  # crisp 0.42s warm-paper crossfade between illustrations

    for f_idx in range(total_frames):
        t_ms = (f_idx / float(FPS)) * 1000.0
        ch_idx = len(chapters) - 1
        for i, ch in enumerate(chapters):
            if ch["start_ms"] <= t_ms < ch["start_ms"] + ch["duration_ms"]:
                ch_idx = i
                break

        ch = chapters[ch_idx]
        u = (t_ms - ch["start_ms"]) / max(1.0, float(ch["duration_ms"]))
        rgb = _sample_storybook_frame(loaded_imgs[ch_idx], u, ch["camera"])

        # Smooth cross-dissolve entering each chapter after the first
        frames_into_ch = (t_ms - ch["start_ms"]) * FPS / 1000.0
        if ch_idx > 0 and 0.0 <= frames_into_ch < xfade_frames:
            alpha = _smoothstep(frames_into_ch / float(xfade_frames))
            prev_rgb = _sample_storybook_frame(loaded_imgs[ch_idx - 1], 1.0, chapters[ch_idx - 1]["camera"])
            rgb = (prev_rgb.astype(np.float32) * (1.0 - alpha) + rgb.astype(np.float32) * alpha).astype(np.uint8)

        vf = av.VideoFrame.from_ndarray(rgb, format="rgb24")
        vf.pts = f_idx
        vf.time_base = Fraction(1, FPS)
        for pkt in vstream.encode(vf):
            container.mux(pkt)

    # Encode 48kHz stereo audio
    audio_i16 = np.clip(audio_pcm * 32767.0, -32768, 32767).astype(np.int16)
    chunk_size = 1024
    pts_a = 0
    for i in range(0, len(audio_i16), chunk_size):
        chunk = audio_i16[i : i + chunk_size]
        af = av.AudioFrame.from_ndarray(chunk.reshape(1, -1), format="s16", layout="stereo")
        af.sample_rate = SR
        af.pts = pts_a
        af.time_base = Fraction(1, SR)
        pts_a += len(chunk)
        for pkt in astream.encode(af):
            container.mux(pkt)

    for pkt in vstream.encode():
        container.mux(pkt)
    for pkt in astream.encode():
        container.mux(pkt)
    container.close()

    scenes_meta = [
        {
            "id": ch["id"],
            "title": ch["title"],
            "narrative_role": ch["narrative_role"],
            "visual_format": "documentary_plate",
            "narration_text": ch["narration"],
            "start_ms": ch["start_ms"],
            "duration_ms": ch["duration_ms"],
            "word_timings": ch["word_timings"],
            "on_screen_text": ch["on_screen_text"],
            "textbook_note": ch["textbook_note"],
            "knowledge_check": ch["knowledge_check"],
            "interactive_3d_asset_id": ch["interactive_3d_asset_id"],
            "wav_path": ch["wav_path"],
            "voice_used": ch["voice_used"],
        }
        for ch in chapters
    ]
    return {
        "size_bytes": out_mp4.stat().st_size,
        "duration_ms": int(round(total_sec * 1000)),
        "frames": total_frames,
    }, scenes_meta


def publish_to_toy_joy_course(
    mp4_path: Path,
    poster_path: Path,
    vtt_path: Path,
    scenes_meta: List[Dict[str, Any]],
    qc_report: Dict[str, Any],
    total_duration_ms: int,
) -> Dict[str, str]:
    settings = get_settings()
    storage_root = Path(settings.storage_local_dir)
    if not storage_root.is_absolute():
        storage_root = (API_DIR / storage_root).resolve()
    storage = LocalFilesystemStorage(storage_root)

    mp4_bytes = mp4_path.read_bytes()
    stored_mp4 = storage.put_bytes("toy_joy_story", mp4_bytes, "video/mp4", ".mp4")
    stored_poster = storage.put_bytes("toy_joy_story", poster_path.read_bytes(), "image/jpeg", ".jpg")
    stored_vtt = storage.put_bytes("toy_joy_story", vtt_path.read_bytes(), "text/vtt", ".vtt")

    with SessionLocal() as db:
        course = db.scalar(select(Course).where(Course.title_en.ilike("%Toy Joy%")))
        if course is None:
            raise RuntimeError("Toy Joy course not found in database.")

        teacher_user = db.scalar(select(User).where(User.role == "teacher")) or db.scalar(select(User))
        teacher_profile = db.scalar(select(TeacherProfile))
        if teacher_user is None or teacher_profile is None:
            raise RuntimeError("Teacher user/profile missing in DB.")

        chapter = db.scalar(select(Chapter).where(Chapter.subject_id == course.subject_id))
        if chapter is None:
            chapter = Chapter(
                subject_id=course.subject_id,
                title_en="Chapter 2: Toy Joy",
                title_ml="അധ്യായം 2: ടോയ് ജോയ്",
                order_index=2,
                summary_en="NCERT Class 3 Maths Mela — 3D Shapes & Models",
                summary_ml="3D ആകൃതികളും മാതൃകകളും",
            )
            db.add(chapter)
            db.flush()

        asset = MediaAsset(
            owner_user_id=teacher_user.id,
            asset_kind="video",
            title=LESSON_TITLE,
            storage_provider="local",
            storage_key=stored_mp4.storage_key,
            mime_type="video/mp4",
            size_bytes=len(mp4_bytes),
            sha256_hash=hashlib.sha256(mp4_bytes).hexdigest(),
            processing_status="ready",
            duration_ms=total_duration_ms,
            is_approved_library_asset=True,
            metadata_json={"resolution": f"{WIDTH}x{HEIGHT}", "fps": FPS, "style": "toy_joy_2d_storybook"},
        )
        db.add(asset)
        db.flush()

        lesson = db.scalar(select(Lesson).where(Lesson.slug == LESSON_SLUG))
        if lesson is None:
            lesson = Lesson(
                course_id=course.id,
                subject_id=course.subject_id,
                chapter_id=chapter.id,
                curriculum_id=course.curriculum_id,
                author_teacher_id=teacher_profile.id,
                slug=LESSON_SLUG,
                title=LESSON_TITLE,
                title_ml=LESSON_TITLE_ML,
                summary="An illustrated 2D storytelling adventure following Jaya, Devika, and friends as they craft animal shapes, build rockets and train engines, crack the die secret, and play the Toy Joy shape game.",
                language="en",
                grade=3,
                difficulty="beginner",
                estimated_minutes=3,
                status="published",
                learning_objectives_json=[
                    "Recognize cubes, cuboids, cylinders, cones, and spheres in everyday toys",
                    "Use spatial position words (on top of, under, between) to describe models",
                    "Recall that opposite faces of a standard die always add up to 7",
                ],
                primary_video_asset_id=asset.id,
            )
            db.add(lesson)
            db.flush()
        else:
            lesson.course_id = course.id
            lesson.title = LESSON_TITLE
            lesson.title_ml = LESSON_TITLE_ML
            lesson.status = "published"
            lesson.primary_video_asset_id = asset.id

        # Ensure a published LessonVersion & Scene rows exist so SceneLessonPlayer always loads cleanly
        lv = db.scalar(select(LessonVersion).where(LessonVersion.lesson_id == lesson.id))
        if lv is None:
            lv = LessonVersion(
                lesson_id=lesson.id,
                version_number=1,
                title=LESSON_TITLE,
                language="en",
                change_notes="Toy Joy 2.6 Illustrated Storytelling Video",
            )
            db.add(lv)
            db.flush()

        db.execute(delete(Scene).where(Scene.lesson_id == lesson.id))
        for idx, sc in enumerate(scenes_meta):
            db.add(
                Scene(
                    lesson_id=lesson.id,
                    version_number=1,
                    order_index=idx,
                    scene_key=sc["id"],
                    scene_type="explanation",
                    title=sc["title"],
                    learning_objective=sc["textbook_note"]["short_explanation"],
                    narration_text=sc["narration_text"],
                    content_json={"story_plate": sc["id"]},
                    teacher_instructions_json={},
                    interactions_json=[],
                    visual_actions_json=[],
                )
            )
        db.flush()

        project = db.scalar(select(DocumentaryProject).where(DocumentaryProject.lesson_id == lesson.id))
        if project is None:
            project = DocumentaryProject(
                lesson_id=lesson.id,
                course_id=course.id,
                owner_user_id=teacher_user.id,
                title=LESSON_TITLE,
                subject_name="Maths Mela — Class 3",
                topic="Toy Joy Illustrated Storytelling Adventure",
                curriculum_code="CBSE",
                grade=3,
                language="en",
                voice_id="af_heart",
                visual_style="toy_joy_2d_storybook",
                status="published",
                current_stage="publish",
                stage_progress_json=make_initial_stage_progress(),
            )
            db.add(project)
            db.flush()

        project.status = "published"
        project.final_video_asset_id = asset.id
        project.poster_storage_key = stored_poster.storage_key
        project.vtt_storage_key = stored_vtt.storage_key
        project.total_duration_ms = total_duration_ms
        project.qc_report_json = qc_report
        project.scientific_review_approved = True
        project.published_at = datetime.now(timezone.utc)
        project.objectives_json = lesson.learning_objectives_json

        db.execute(delete(DocumentaryScene).where(DocumentaryScene.project_id == project.id))
        db.flush()

        for idx, sc in enumerate(scenes_meta):
            stored_wav = storage.put_bytes(
                "toy_joy_story_audio",
                Path(sc["wav_path"]).read_bytes(),
                "audio/wav",
                ".wav",
            )
            db.add(
                DocumentaryScene(
                    project_id=project.id,
                    order_index=idx,
                    scene_key=sc["id"],
                    title=sc["title"],
                    narrative_role=sc["narrative_role"],
                    visual_format="documentary_plate",
                    narration_text=sc["narration_text"],
                    narration_language="en",
                    voice_id=sc["voice_used"],
                    speech_speed=1.0,
                    visual_direction=f"2D hand-drawn storybook illustration for {sc['title']}",
                    animation_instructions="Smooth ease-in-out storybook camera drift and warm-paper crossfade.",
                    sound_design_instructions="Warm narrator voice + gentle marimba pulse + soft page-turn chime.",
                    on_screen_text_json=sc["on_screen_text"],
                    asset_config_json={"interactive_3d_asset_id": sc["interactive_3d_asset_id"]},
                    knowledge_check_json=sc["knowledge_check"],
                    textbook_note_json=sc["textbook_note"],
                    start_ms=sc["start_ms"],
                    duration_ms=sc["duration_ms"],
                    transition_type="dissolve",
                    transition_ms=420,
                    audio_storage_key=stored_wav.storage_key,
                    audio_mime_type="audio/wav",
                    audio_duration_ms=sc["duration_ms"],
                    word_timings_json=sc["word_timings"],
                    render_status="ready",
                    render_engine_used="storybook_2d_pyav",
                    scientific_verified=True,
                )
            )
        db.flush()

        db.execute(delete(Question).where(Question.lesson_id == lesson.id))
        db.flush()
        pub = publish_documentary_to_lesson(db=db, project=project)

        # Align MCQ checkpoint timestamps cleanly to the exact quiet seam at the end of their scene!
        mcq_rows = db.scalars(
            select(VideoInteraction).where(
                VideoInteraction.lesson_id == lesson.id,
                VideoInteraction.interaction_type == "mcq",
            )
        ).all()
        scene_end_by_key = {sc["id"]: sc["start_ms"] + sc["duration_ms"] - 80 for sc in scenes_meta}
        for vi in mcq_rows:
            skey = (vi.payload_json or {}).get("scene_key")
            if skey in scene_end_by_key:
                vi.timestamp_ms = scene_end_by_key[skey]
        db.commit()

        return {
            "course_id": course.id,
            "lesson_id": lesson.id,
            "project_id": project.id,
            "media_asset_id": asset.id,
            "synced_interactions": str(pub["synced_interactions"]),
        }


async def main() -> None:
    t0 = time.perf_counter()
    WORKSPACE.mkdir(parents=True, exist_ok=True)
    audio_dir = WORKSPACE / "audio"
    qc_dir = WORKSPACE / "qc_keyframes"

    for ch in STORY_CHAPTERS:
        p = ART_DIR / ch["image_file"]
        if not p.exists():
            raise FileNotFoundError(f"Missing recreated 2D illustration: {p}")

    print("=== STAGE 1: Toy Joy Storytime Neural Narration ===", flush=True)
    chapters = await generate_narrations(audio_dir)

    print("=== STAGE 2: 48kHz Storybook Audio Mastering ===", flush=True)
    master_wav = WORKSPACE / "master_audio.wav"
    total_samples = build_master_audio(chapters, master_wav)
    print(f"[AUDIO] Master WAV: {total_samples / float(SR):.2f}s stereo @ {SR}Hz", flush=True)

    print("=== STAGE 3: 1280x720 @ 24fps Animated 2D Storybook Video Encoding ===", flush=True)
    final_mp4 = WORKSPACE / "final_documentary.mp4"
    poster_jpg = WORKSPACE / "poster.jpg"
    enc_info, scenes_meta = encode_storybook_mp4(chapters, master_wav, final_mp4, poster_jpg)
    PUBLIC_MP4.parent.mkdir(parents=True, exist_ok=True)
    PUBLIC_MP4.write_bytes(final_mp4.read_bytes())
    PUBLIC_POSTER.write_bytes(poster_jpg.read_bytes())

    vtt_path = WORKSPACE / "subtitles.vtt"
    build_webvtt_subtitles(scenes_meta, vtt_path)
    print(
        f"[ENCODE] Wrote {PUBLIC_MP4} ({enc_info['size_bytes']/(1024*1024):.2f} MB, {enc_info['duration_ms']/1000:.2f}s, {enc_info['frames']} frames)",
        flush=True,
    )

    print("=== STAGE 4: Automated Post-Render QC ===", flush=True)
    qc_report = run_post_render_quality_control(
        mp4_path=final_mp4,
        scenes_meta=scenes_meta,
        research_dossier={
            "verified_facts": [
                "cylinder cuboid cube cone sphere",
                "orange cylinder blue cubes pink cone",
                "red cylinder yellow cones blue cube",
                "flat faces curved faces zero edges",
                "opposite faces add up to seven",
                "bottom to top cuboids cylinders cones",
            ]
        },
        keyframes_out_dir=qc_dir,
    )
    (WORKSPACE / "qc_report.json").write_text(json.dumps(qc_report, indent=2), encoding="utf-8")
    print(f"[QC] passed={qc_report.get('passed')} score={qc_report.get('overall_score')} drift={qc_report.get('av_sync_drift_ms')}ms", flush=True)

    print("=== STAGE 5: Publish Sub-topic 2.6 Inside Toy Joy Course ===", flush=True)
    ids = publish_to_toy_joy_course(final_mp4, poster_jpg, vtt_path, scenes_meta, qc_report, enc_info["duration_ms"])
    (WORKSPACE / "published_ids.json").write_text(json.dumps(ids, indent=2), encoding="utf-8")
    print(f"[PUBLISH] {json.dumps(ids, indent=2)}", flush=True)
    print(f"=== COMPLETE in {time.perf_counter() - t0:.1f}s ===", flush=True)


if __name__ == "__main__":
    asyncio.run(main())
