"""Python wrapper invoking headless Blender 5.3 for real 3D documentary scene rendering."""
from __future__ import annotations

import json
import logging
import subprocess
import tempfile
from pathlib import Path
from typing import Any, Dict, List

from services.documentary_engine.models import MODELS_DIR, find_blender_executable

logger = logging.getLogger("edux.documentary.blender")

WORKER_SCRIPT = Path(__file__).resolve().parent / "blender_scene_worker.py"


def render_blender_3d_frames(
    *,
    glb_model: str,
    camera_move: str,
    palette_accent: str,
    width: int,
    height: int,
    duration_ms: int,
    blender_fps: int,
    output_dir: Path,
    samples: int = 8,
    timeout_sec: int = 420,
) -> Dict[str, Any]:
    """Execute headless Blender 5.3 to render real EEVEE 3D frames for a documentary scene."""
    blender_bin = find_blender_executable()
    if not blender_bin:
        raise RuntimeError(
            "Blender executable not found on system. Install Blender 4.2+/5.x or set BLENDER_BIN."
        )

    glb_path = ""
    if glb_model:
        candidate = Path(glb_model)
        if not candidate.is_absolute():
            candidate = MODELS_DIR / glb_model
        if candidate.exists():
            glb_path = str(candidate)
        else:
            logger.warning("Requested GLB model '%s' not found at %s; using procedural 3D hero.", glb_model, candidate)

    output_dir.mkdir(parents=True, exist_ok=True)
    # Render 14-18 real Blender 5.3 EEVEE PBR orbit keyframes (cross-blended to 24fps in compositor)
    num_frames = max(14, min(18, int(round((duration_ms / 1000.0) * blender_fps))))

    cfg = {
        "glb_path": glb_path,
        "camera_move": camera_move or "hero_cutaway_orbit",
        "palette_accent": palette_accent or "#10B981",
        "width": width,
        "height": height,
        "num_frames": num_frames,
        "samples": samples,
        "output_dir": str(output_dir),
    }

    with tempfile.NamedTemporaryFile(mode="w", suffix=".json", delete=False, encoding="utf-8") as tf:
        json.dump(cfg, tf)
        cfg_path = Path(tf.name)

    try:
        proc = subprocess.run(
            [
                blender_bin,
                "--background",
                "--factory-startup",
                "--python",
                str(WORKER_SCRIPT),
                "--",
                str(cfg_path),
            ],
            capture_output=True,
            text=True,
            timeout=timeout_sec,
        )
        if proc.returncode != 0:
            err_tail = (proc.stderr or proc.stdout or "")[-1200:]
            raise RuntimeError(f"Blender 3D render failed (exit {proc.returncode}): {err_tail}")

        frames: List[Path] = sorted(output_dir.glob("blender_*.png"))
        if len(frames) < num_frames:
            raise RuntimeError(
                f"Blender produced only {len(frames)}/{num_frames} frames. Output tail: {(proc.stdout or '')[-500:]}"
            )
        return {
            "engine": "blender_5_eevee",
            "blender_bin": blender_bin,
            "glb_path": glb_path,
            "frame_count": len(frames),
            "frames": [str(f) for f in frames],
            "blender_fps": blender_fps,
        }
    finally:
        cfg_path.unlink(missing_ok=True)
