"""Real PyAV (FFmpeg libavcodec/libavformat) Video Editor, Transition Compositor & Audio Muxer.

Encodes real H.264 (`libx264`, `yuv420p`, `+faststart`) + 48kHz stereo AAC `.mp4` videos
directly from rendered scene PNG frames and mastered stereo WAV audio, with genuine
velocity-matched editorial transitions (`cut_the_curve`, `zoom_through`, `dissolve`).
"""
from __future__ import annotations

from fractions import Fraction
from pathlib import Path
from typing import Any, Dict, List

import av
import numpy as np
import soundfile as sf


def load_png_rgb(path: Path) -> np.ndarray:
    """Decode PNG image into an HxWx3 uint8 RGB numpy array via PyAV."""
    container = av.open(str(path))
    try:
        frame = next(container.decode(video=0))
        return frame.to_ndarray(format="rgb24")
    finally:
        container.close()


def save_rgb_jpeg(rgb: np.ndarray, out_path: Path) -> None:
    """Encode an HxWx3 uint8 RGB numpy array to a crisp JPEG poster via PyAV."""
    out_path.parent.mkdir(parents=True, exist_ok=True)
    container = av.open(str(out_path), mode="w")
    try:
        stream = container.add_stream("mjpeg", rate=1)
        stream.width = int(rgb.shape[1])
        stream.height = int(rgb.shape[0])
        stream.pix_fmt = "yuvj420p"
        frame = av.VideoFrame.from_ndarray(rgb, format="rgb24")
        for pkt in stream.encode(frame):
            container.mux(pkt)
        for pkt in stream.encode():
            container.mux(pkt)
    finally:
        container.close()


def _apply_transition_frame(
    a_rgb: np.ndarray,
    b_rgb: np.ndarray,
    progress: float,
    transition_type: str,
) -> np.ndarray:
    """Compute a velocity-matched editorial transition frame between scene A and scene B."""
    p = max(0.0, min(1.0, float(progress)))
    # Power-3 S-curve for crisp FERN/cut-the-curve editorial momentum
    eased = p * p * (3.0 - 2.0 * p)

    if transition_type == "zoom_through":
        # Obsidian 2-frame cinema shutter dip at midpoint for Z-depth dive
        if 0.42 <= p <= 0.58:
            return np.full_like(a_rgb, 9, dtype=np.uint8)
        if p < 0.42:
            fade = max(0.0, 1.0 - (p / 0.42) * 0.45)
            return np.clip(a_rgb.astype(np.float32) * fade, 0, 255).astype(np.uint8)
        fade = min(1.0, 0.55 + ((p - 0.58) / 0.42) * 0.45)
        return np.clip(b_rgb.astype(np.float32) * fade, 0, 255).astype(np.uint8)

    if transition_type == "cut_the_curve":
        # Directional leftward velocity whip wipe with subtle luminance blend
        h, w, _ = a_rgb.shape
        shift = int(round(w * eased))
        out = np.empty_like(a_rgb)
        if shift <= 0:
            return a_rgb
        if shift >= w:
            return b_rgb
        out[:, : w - shift, :] = a_rgb[:, shift:, :]
        out[:, w - shift :, :] = b_rgb[:, :shift, :]
        # Crisp 2px emerald/obsidian seam hairline
        seam_x = max(0, min(w - 2, w - shift))
        out[:, seam_x : seam_x + 2, :] = np.array([16, 185, 129], dtype=np.uint8)
        return out

    # Clean smooth editorial dissolve
    blended = a_rgb.astype(np.float32) * (1.0 - eased) + b_rgb.astype(np.float32) * eased
    return np.clip(blended, 0, 255).astype(np.uint8)


def encode_single_scene_preview_mp4(
    *,
    frame_paths: List[Path],
    audio_wav_path: Path | None,
    fps: int,
    width: int,
    height: int,
    output_mp4_path: Path,
) -> Dict[str, Any]:
    """Encode a single scene clip (video + narration audio) for instant studio preview."""
    return composite_documentary_mp4(
        scene_clips=[
            {
                "frames": frame_paths,
                "transition_type": "dissolve",
                "transition_frames": 0,
            }
        ],
        master_wav_path=audio_wav_path,
        fps=fps,
        width=width,
        height=height,
        output_mp4_path=output_mp4_path,
        poster_jpg_path=None,
    )


def composite_documentary_mp4(
    *,
    scene_clips: List[Dict[str, Any]],
    master_wav_path: Path | None,
    fps: int,
    width: int,
    height: int,
    output_mp4_path: Path,
    poster_jpg_path: Path | None = None,
) -> Dict[str, Any]:
    """Stitch all scenes with transitions + mux 48kHz AAC audio into final faststart H.264 MP4."""
    if not scene_clips:
        raise RuntimeError("No scene clips provided for video compositing.")

    output_mp4_path.parent.mkdir(parents=True, exist_ok=True)
    container = av.open(
        str(output_mp4_path),
        mode="w",
        options={"movflags": "+faststart"},
    )

    try:
        vstream = container.add_stream("libx264", rate=fps)
        vstream.width = width
        vstream.height = height
        vstream.pix_fmt = "yuv420p"
        vstream.options = {
            "preset": "medium",
            "crf": "20",
            "profile": "high",
            "g": str(fps * 2),
        }

        astream = None
        audio_data = None
        audio_sr = 48000
        if master_wav_path and master_wav_path.exists():
            audio_data, audio_sr = sf.read(str(master_wav_path), dtype="float32")
            if audio_data.ndim == 1:
                audio_data = np.stack([audio_data, audio_data], axis=1)
            astream = container.add_stream("aac", rate=audio_sr)
            astream.layout = "stereo"
            astream.bit_rate = 160000

        written_frames = 0
        poster_saved = False

        def write_rgb_frame(rgb: np.ndarray) -> None:
            nonlocal written_frames, poster_saved
            if poster_jpg_path and not poster_saved and written_frames >= min(18, fps):
                save_rgb_jpeg(rgb, poster_jpg_path)
                poster_saved = True
            vframe = av.VideoFrame.from_ndarray(rgb, format="rgb24")
            vframe.pts = written_frames
            vframe.time_base = Fraction(1, fps)
            for pkt in vstream.encode(vframe):
                container.mux(pkt)
            written_frames += 1

        prev_tail_rgb: np.ndarray | None = None
        prev_transition_type = "cut_the_curve"
        prev_transition_frames = 0

        for clip_idx, clip in enumerate(scene_clips):
            frames: List[Path] = [Path(p) for p in clip["frames"]]
            if not frames:
                raise RuntimeError(f"Scene clip {clip_idx} contains zero rendered frames.")

            t_frames = min(prev_transition_frames, max(0, len(frames) // 4)) if clip_idx > 0 else 0
            for f_idx, fpath in enumerate(frames):
                rgb = load_png_rgb(fpath)
                if rgb.shape[1] != width or rgb.shape[0] != height:
                    # Resize via PyAV swscale cleanly
                    vf_tmp = av.VideoFrame.from_ndarray(rgb, format="rgb24").reformat(width=width, height=height, format="rgb24")
                    rgb = vf_tmp.to_ndarray(format="rgb24")

                if clip_idx > 0 and prev_tail_rgb is not None and f_idx < t_frames:
                    prog = (f_idx + 1) / float(t_frames + 1)
                    rgb = _apply_transition_frame(prev_tail_rgb, rgb, prog, prev_transition_type)
                write_rgb_frame(rgb)
                if f_idx == len(frames) - 1:
                    prev_tail_rgb = rgb

            prev_transition_type = str(clip.get("transition_type") or "cut_the_curve")
            prev_transition_frames = int(clip.get("transition_frames", 8))

        if poster_jpg_path and not poster_saved and prev_tail_rgb is not None:
            save_rgb_jpeg(prev_tail_rgb, poster_jpg_path)

        # Flush video encoder
        for pkt in vstream.encode():
            container.mux(pkt)

        # Encode stereo audio stream in 1024-sample AAC chunks aligned to video length
        if astream is not None and audio_data is not None:
            target_audio_samples = int(round((written_frames / float(fps)) * audio_sr))
            if len(audio_data) < target_audio_samples:
                pad = np.zeros((target_audio_samples - len(audio_data), 2), dtype=np.float32)
                audio_data = np.vstack([audio_data, pad])
            else:
                audio_data = audio_data[:target_audio_samples]

            # PyAV AAC expects planar float32 (`fltp`): shape (2, N)
            chunk_size = 1024
            pts_cursor = 0
            for start in range(0, len(audio_data), chunk_size):
                chunk = audio_data[start : start + chunk_size]
                planar = np.ascontiguousarray(chunk.T, dtype=np.float32)
                aframe = av.AudioFrame.from_ndarray(planar, format="fltp", layout="stereo")
                aframe.sample_rate = audio_sr
                aframe.pts = pts_cursor
                aframe.time_base = Fraction(1, audio_sr)
                pts_cursor += chunk.shape[0]
                for pkt in astream.encode(aframe):
                    container.mux(pkt)
            for pkt in astream.encode():
                container.mux(pkt)
    finally:
        container.close()

    duration_ms = int(round((written_frames / float(fps)) * 1000.0))
    return {
        "mp4_path": str(output_mp4_path),
        "size_bytes": output_mp4_path.stat().st_size,
        "frames_written": written_frames,
        "fps": fps,
        "width": width,
        "height": height,
        "duration_ms": duration_ms,
        "poster_path": str(poster_jpg_path) if (poster_jpg_path and poster_jpg_path.exists()) else "",
    }
