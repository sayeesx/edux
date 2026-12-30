"""Core data models, pipeline stage constants, and honest runtime capability discovery."""
from __future__ import annotations

import os
import shutil
from pathlib import Path
from typing import Any, Dict, List, Optional

REPO_ROOT = Path(__file__).resolve().parents[2]
WEB_PUBLIC_DIR = REPO_ROOT / "apps" / "web" / "public"
MODELS_DIR = WEB_PUBLIC_DIR / "models"
IMAGES_DIR = WEB_PUBLIC_DIR / "images"
DOCUMENTARY_WORKSPACE_DIR = REPO_ROOT / "storage" / "documentary_renders"

PIPELINE_STAGES: List[str] = [
    "research",
    "script",
    "storyboard",
    "assets",
    "animation",
    "narration",
    "editing",
    "synchronisation",
    "quality_control",
    "final_video",
]

VISUAL_FORMATS: Dict[str, Dict[str, str]] = {
    "blender_3d": {
        "label": "Blender 3D Animation",
        "engine": "blender_5_eevee",
        "description": "Headless Blender 5.3 EEVEE PBR 3D camera dolly/orbit renders of anatomical & physical models.",
        "accent": "#10B981",
    },
    "motion_graphics": {
        "label": "Editorial Motion Graphics",
        "engine": "chromium_gsap",
        "description": "After Effects-style kinetic layouts, equations, and vector motion composited deterministically.",
        "accent": "#F59E0B",
    },
    "animated_typography": {
        "label": "Animated Typography",
        "engine": "chromium_gsap",
        "description": "High-contrast cold-open title sequences and kinetic thesis statements.",
        "accent": "#38BDF8",
    },
    "scientific_diagram": {
        "label": "Scientific Diagram",
        "engine": "chromium_svg_canvas",
        "description": "Mechanistic biological, chemical, and physical diagrams with animated energy/matter flux.",
        "accent": "#34D399",
    },
    "interactive_simulation": {
        "label": "Interactive Simulation",
        "engine": "chromium_canvas_sim",
        "description": "Dynamic parameter-sweep simulation synced with live interactive lab exploration.",
        "accent": "#A78BFA",
    },
    "map_timeline": {
        "label": "Map & Chronological Timeline",
        "engine": "chromium_svg_timeline",
        "description": "Animated discovery timelines, historical eras, and geographical distributions.",
        "accent": "#FB923C",
    },
    "historical_reconstruction": {
        "label": "Historical Reconstruction",
        "engine": "chromium_archival_plate",
        "description": "Archival experiment plates with parallax Ken Burns motion, annotations, and editorial framing.",
        "accent": "#EAB308",
    },
    "documentary_plate": {
        "label": "Documentary Footage / Plate",
        "engine": "chromium_archival_plate",
        "description": "Real botanical/laboratory photography framed with editorial typography and optical depth.",
        "accent": "#60A5FA",
    },
    "data_visualisation": {
        "label": "Data Visualisation",
        "engine": "chromium_d3_canvas",
        "description": "Quantitative curves, spectra, and empirical graphs animated in sync with narration.",
        "accent": "#F43F5E",
    },
}


def find_blender_executable() -> Optional[str]:
    env_path = os.environ.get("BLENDER_BIN", "").strip()
    if env_path and Path(env_path).exists():
        return env_path
    which_path = shutil.which("blender")
    if which_path:
        return which_path
    candidates = [
        Path(r"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe"),
        Path(r"C:\Program Files\Blender Foundation\Blender 5.2\blender.exe"),
        Path(r"C:\Program Files\Blender Foundation\Blender 5.1\blender.exe"),
        Path(r"C:\Program Files\Blender Foundation\Blender 5.0\blender.exe"),
        Path(r"C:\Program Files\Blender Foundation\Blender 4.3\blender.exe"),
        Path(r"C:\Program Files\Blender Foundation\Blender 4.2\blender.exe"),
        Path("/usr/bin/blender"),
        Path("/Applications/Blender.app/Contents/MacOS/Blender"),
    ]
    for c in candidates:
        if c.exists():
            return str(c)
    return None


def find_node_executable() -> Optional[str]:
    return shutil.which("node") or (
        r"C:\Program Files\nodejs\node.exe" if Path(r"C:\Program Files\nodejs\node.exe").exists() else None
    )


def find_ffmpeg_executable() -> Optional[str]:
    return shutil.which("ffmpeg")


def find_manim_executable() -> Optional[str]:
    return shutil.which("manim")


def list_available_glb_models() -> List[Dict[str, str]]:
    if not MODELS_DIR.exists():
        return []
    out: List[Dict[str, str]] = []
    for f in sorted(MODELS_DIR.glob("*.glb")):
        out.append(
            {
                "id": f.stem,
                "filename": f.name,
                "public_url": f"/models/{f.name}",
                "path": str(f),
            }
        )
    return out


def list_available_image_plates() -> List[Dict[str, str]]:
    if not IMAGES_DIR.exists():
        return []
    out: List[Dict[str, str]] = []
    for f in sorted(IMAGES_DIR.rglob("*")):
        if f.is_file() and f.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp"):
            rel = f.relative_to(WEB_PUBLIC_DIR).as_posix()
            out.append(
                {
                    "id": rel,
                    "filename": f.name,
                    "public_url": f"/{rel}",
                    "path": str(f),
                }
            )
    return out


def detect_production_capabilities() -> Dict[str, Any]:
    """Honestly report installed renderers, codecs, licenses, and technical limitations."""
    blender_bin = find_blender_executable()
    node_bin = find_node_executable()
    ffmpeg_bin = find_ffmpeg_executable()
    manim_bin = find_manim_executable()

    pyav_ok = False
    pyav_codecs: Dict[str, bool] = {"libx264": False, "aac": False, "libvpx": False}
    try:
        import av

        pyav_ok = True
        avail = av.codecs_available
        pyav_codecs = {
            "libx264": "libx264" in avail,
            "aac": "aac" in avail,
            "libvpx": "libvpx" in avail or "libvpx-vp9" in avail,
        }
    except Exception:
        pass

    playwright_node_ok = False
    if node_bin and (REPO_ROOT / "node_modules" / "playwright-core").exists():
        playwright_node_ok = True

    return {
        "pipeline_stages": PIPELINE_STAGES,
        "visual_formats": VISUAL_FORMATS,
        "tools": {
            "blender": {
                "available": bool(blender_bin),
                "path": blender_bin or "",
                "license": "GPL-3.0",
                "role": "Headless 3D PBR scene rendering (BLENDER_EEVEE) for anatomical & scientific models",
                "limitations": "EEVEE requires an OpenGL/Vulkan GPU context; headless Linux servers need Xvfb or Vulkan.",
            },
            "chromium_gsap_renderer": {
                "available": playwright_node_ok,
                "path": node_bin or "",
                "license": "Apache-2.0 (Playwright) + GSAP Standard No-Charge License",
                "role": "Deterministic frame-accurate motion graphics, typography, scientific diagrams, timelines & data visualisations",
                "limitations": "Renders HTML/SVG/Canvas frame-by-frame; avoids Remotion commercial seat licensing constraints.",
            },
            "pyav_ffmpeg": {
                "available": pyav_ok,
                "ffmpeg_cli_available": bool(ffmpeg_bin),
                "codecs": pyav_codecs,
                "license": "BSD-3-Clause (PyAV) + LGPL/GPL (FFmpeg libavcodec/libavformat)",
                "role": "H.264/AAC encoding, transition compositing, audio/video muxing, and post-render frame decoding QC",
                "limitations": "Embedded libavcodec handles H.264/AAC directly even when standalone ffmpeg CLI is absent.",
            },
            "manim": {
                "available": bool(manim_bin),
                "path": manim_bin or "",
                "license": "MIT (Manim Community)",
                "role": "Optional mathematical equation & vector-field animation renderer when installed",
                "limitations": "Not installed in default venv; engine uses deterministic KaTeX/Canvas/SVG scientific renderer when absent.",
            },
            "narration_tts": {
                "engines": ["kokoro_82m (Apache-2.0, EN local)", "edge_neural (EN + Malayalam ml-IN)", "indic_tiny_tts (EN + ML offline)"],
                "languages_supported": ["en", "ml"],
                "role": "Natural neural narration with millisecond word-boundary timestamps for exact caption & visual sync",
                "limitations": "Edge Neural requires internet connectivity; offline Malayalam automatically falls back to Indic Tiny TTS.",
            },
            "sound_design": {
                "available": True,
                "license": "100% Original Procedural DSP (Zero copyright encumbrance)",
                "role": "Warm documentary ambient score (ducked under voice), transition risers, and discovery cues",
                "limitations": "Synthesized procedurally with NumPy/SoundFile so there are zero third-party music licensing violations.",
            },
        },
        "available_glb_models": list_available_glb_models(),
        "available_image_plates": list_available_image_plates()[:60],
    }


def make_initial_stage_progress() -> List[Dict[str, Any]]:
    return [
        {
            "stage": s,
            "status": "pending",
            "started_at": None,
            "finished_at": None,
            "duration_ms": 0,
            "message": "",
            "error": "",
        }
        for s in PIPELINE_STAGES
    ]
