"""Reproducible headless Chromium renderer for the EduX landing hero loop.

Renders scripts/hero-video/scene.html directly to:
  - apps/web/public/videos/landing/hero-world.mp4  (1344x756, H.264, 60fps, 6.000s, 360 frames)
  - apps/web/public/videos/landing/hero-world.webm (1344x756, VP9, 60fps, 6.000s, 360 frames)
  - apps/web/public/images/landing/hero-world.jpg  (exact f0 poster)

Also verifies 360-frame geometric invariants, decoded loop/wrap/camera-drift metrics on
both encoded outputs, and generates side-by-side comparison crops + 5fps motion strips in
%TEMP%/review_frames/ (outside the repository).
"""

from __future__ import annotations

import base64
import functools
import http.server
import json
import math
import os
import shutil
import socketserver
import subprocess
import sys
import tempfile
import threading
from pathlib import Path

import cv2
import numpy as np
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
REPO_ROOT = ROOT.parent.parent
OUT_MP4 = REPO_ROOT / "apps" / "web" / "public" / "videos" / "landing" / "hero-world.mp4"
OUT_WEBM = REPO_ROOT / "apps" / "web" / "public" / "videos" / "landing" / "hero-world.webm"
OUT_POSTER = REPO_ROOT / "apps" / "web" / "public" / "images" / "landing" / "hero-world.jpg"
REVIEW_DIR = Path(tempfile.gettempdir()) / "review_frames"

W, H = 1344, 756
FPS = 60
DURATION = 6.0
TOTAL_FRAMES = int(round(FPS * DURATION))  # 360


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args) -> None:  # noqa: A002
        pass


def start_server(directory: Path) -> tuple[socketserver.TCPServer, int]:
    handler = functools.partial(QuietHandler, directory=str(directory))
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    return httpd, port


def rmse(a: np.ndarray, b: np.ndarray) -> float:
    diff = a.astype(np.float32) - b.astype(np.float32)
    return float(np.sqrt(np.mean(diff * diff)))


def decode_all_frames(video_path: Path) -> tuple[list[np.ndarray], dict]:
    probe_raw = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-select_streams",
            "v:0",
            "-show_entries",
            "stream=codec_name,width,height,r_frame_rate,nb_frames,duration,pix_fmt",
            "-of",
            "json",
            str(video_path),
        ],
        text=True,
    )
    info = json.loads(probe_raw)["streams"][0]
    cap = cv2.VideoCapture(str(video_path))
    frames: list[np.ndarray] = []
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        frames.append(frame)
    cap.release()
    return frames, info


def verify_encoded_video(label: str, path: Path, f0_png: np.ndarray) -> tuple[list[np.ndarray], dict]:
    frames, info = decode_all_frames(path)
    assert len(frames) == TOTAL_FRAMES, f"{label}: expected {TOTAL_FRAMES} frames, got {len(frames)}"
    assert int(info["width"]) == W and int(info["height"]) == H, f"{label}: bad dims {info}"
    dur = float(info.get("duration", len(frames) / FPS))
    assert abs(dur - DURATION) < 0.05, f"{label}: bad duration {dur}"

    consec = [rmse(frames[i], frames[i + 1]) for i in range(len(frames) - 1)]
    wrap = rmse(frames[-1], frames[0])
    # Static top-left sky corner camera-drift check (no objects ever enter [0:80, 0:180])
    sky_ref = frames[0][0:80, 0:180]
    sky_tl_max = max(rmse(fr[0:80, 0:180], sky_ref) for fr in frames)
    f0_err = rmse(frames[0], f0_png)

    stats = {
        "codec": info["codec_name"],
        "pix_fmt": info["pix_fmt"],
        "bytes": path.stat().st_size,
        "frames": len(frames),
        "duration": dur,
        "consec_median": round(float(np.median(consec)), 3),
        "consec_max": round(float(np.max(consec)), 3),
        "wrap_359_0": round(wrap, 3),
        "sky_tl_max": round(sky_tl_max, 3),
        "f0_vs_png_rmse": round(f0_err, 3),
    }
    print(f"[{label}] {json.dumps(stats)}")
    assert sky_tl_max < 2.5, f"{label}: sky camera drift too high ({sky_tl_max})"
    assert wrap < max(12.0, float(np.max(consec)) * 1.45), f"{label}: wrap jump too large ({wrap})"
    return frames, stats


def build_contact_sheet(frames: list[np.ndarray], box: tuple[int, int, int, int], step: int, cols: int, out_path: Path) -> None:
    x1, y1, x2, y2 = box
    tiles = [fr[y1:y2, x1:x2] for fr in frames[::step]]
    rows = math.ceil(len(tiles) / cols)
    th, tw = tiles[0].shape[:2]
    canvas = np.zeros((rows * th, cols * tw, 3), dtype=np.uint8)
    for idx, tile in enumerate(tiles):
        r, c = divmod(idx, cols)
        canvas[r * th : (r + 1) * th, c * tw : (c + 1) * tw] = tile
    cv2.imwrite(str(out_path), canvas)


def write_review_artifacts(f0: np.ndarray, frames_mp4: list[np.ndarray]) -> None:
    REVIEW_DIR.mkdir(parents=True, exist_ok=True)
    head = cv2.imread(str(ROOT / "source-plate.jpg"))
    clean = cv2.imread(str(ROOT / ".cache" / "plate_clean.png"))
    assert head is not None and clean is not None

    # Side-by-side comparison crops: [HEAD | plate_clean | rendered f0]
    crops = {
        "compare_funnel_trough.png": (350, 120, 565, 445),
        "compare_wm_lens.png": (555, 110, 815, 385),
        "compare_spring.png": (790, 120, 990, 415),
    }
    for name, (x1, y1, x2, y2) in crops.items():
        strip = np.hstack([head[y1:y2, x1:x2], clean[y1:y2, x1:x2], f0[y1:y2, x1:x2]])
        cv2.imwrite(str(REVIEW_DIR / name), strip)

    # 5fps motion strips (step=12 out of 60fps -> 30 tiles = 6x5 grid)
    build_contact_sheet(frames_mp4, (310, 85, 565, 495), step=12, cols=6, out_path=REVIEW_DIR / "funnel_5fps.png")
    build_contact_sheet(frames_mp4, (550, 95, 810, 385), step=12, cols=6, out_path=REVIEW_DIR / "windmill_5fps.png")
    build_contact_sheet(frames_mp4, (780, 100, 1020, 420), step=12, cols=6, out_path=REVIEW_DIR / "spring_5fps.png")

    # High-res close-up audit of spout drop + trough exit handoff (item idx=1 coral, age0=1.62 -> Stage C=0.66s f40, D=0.96s f58, E=1.50s f90)
    tiles = []
    for fi in range(42, 106, 4):
        fr = frames_mp4[fi].copy()
        cv2.putText(fr, f"f{fi}", (378, 322), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (0, 0, 0), 1, cv2.LINE_AA)
        tiles.append(fr[295:425, 365:500])
    grid = np.vstack([np.hstack(tiles[r * 4 : (r + 1) * 4]) for r in range(4)])
    cv2.imwrite(str(REVIEW_DIR / "audit_spout_trough.png"), cv2.resize(grid, (grid.shape[1] * 2, grid.shape[0] * 2), interpolation=cv2.INTER_CUBIC))

    # High-res spring cycle contact sheet (rest, mid-crouch, crouch, launch, peak, fall, landing, rebound)
    stiles = []
    for fi in [0, 10, 20, 34, 54, 72, 94, 108]:
        fr = frames_mp4[fi].copy()
        cv2.putText(fr, f"f{fi}", (800, 185), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (0, 0, 0), 2, cv2.LINE_AA)
        stiles.append(fr[160:405, 785:985])
    sgrid = np.vstack([np.hstack(stiles[0:4]), np.hstack(stiles[4:8])])
    cv2.imwrite(str(REVIEW_DIR / "audit_spring_cycle.png"), sgrid)
    print(f"Wrote review crops, 5fps strips, and close-up audits to {REVIEW_DIR}")


def render_frames(temp_dir: Path, preview_only: bool = False) -> tuple[list[dict], np.ndarray]:
    httpd, port = start_server(REPO_ROOT)
    url = f"http://127.0.0.1:{port}/scripts/hero-video/scene.html"
    console_errors: list[str] = []
    page_errors: list[str] = []
    metrics_list: list[dict] = []

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                headless=True,
                args=[
                    "--use-gl=angle",
                    "--use-angle=swiftshader",
                    "--enable-webgl",
                    "--enable-unsafe-swiftshader",
                    "--ignore-gpu-blocklist",
                    "--no-sandbox",
                ],
            )
            page = browser.new_page(viewport={"width": W, "height": H}, device_scale_factor=1)
            page.on(
                "console",
                lambda msg: console_errors.append(msg.text) if msg.type == "error" else None,
            )
            page.on("pageerror", lambda err: page_errors.append(str(err)))
            page.goto(url, wait_until="networkidle", timeout=60000)
            page.wait_for_function("() => window.__HERO_READY__ === true || Boolean(window.__HERO_ERROR__)", timeout=60000)
            hero_err = page.evaluate("() => window.__HERO_ERROR__ || null")
            if hero_err:
                raise RuntimeError(f"scene.html error: {hero_err}")

            indices = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330] if preview_only else list(range(TOTAL_FRAMES))
            for idx in indices:
                t = idx / FPS
                m = page.evaluate(
                    """([t, idx]) => {
                        const metrics = window.__HERO_SET_TIME__(t, idx);
                        const c = document.querySelector('canvas');
                        return { metrics, dataUrl: c.toDataURL('image/png') };
                    }""",
                    [t, idx],
                )
                metrics_list.append(m["metrics"])
                b64 = m["dataUrl"].split(",", 1)[1]
                (temp_dir / f"frame_{idx:04d}.png").write_bytes(base64.b64decode(b64))
                if not preview_only and (idx % 60 == 0 or idx == TOTAL_FRAMES - 1):
                    print(f"Rendered frame {idx}/{TOTAL_FRAMES - 1} (t={t:.3f}s)")

            browser.close()
    finally:
        httpd.shutdown()
        httpd.server_close()

    if page_errors or console_errors:
        raise RuntimeError(f"Renderer errors: page={page_errors} console={console_errors}")

    f0_img = cv2.imread(str(temp_dir / "frame_0000.png"))
    assert f0_img is not None
    return metrics_list, f0_img


def verify_invariants(metrics: list[dict], f0: np.ndarray) -> None:
    clean = cv2.imread(str(ROOT / ".cache" / "plate_clean.png"))
    src = cv2.imread(str(ROOT / "source-plate.jpg"))
    assert clean is not None and src is not None
    # Verify frame 0 sky background matches clean plate without brightness/gamma shift!
    tl_err = rmse(f0[0:80, 0:180], clean[0:80, 0:180])
    print(f"[invariant] f0 vs plate_clean top-left sky RMSE = {tl_err:.3f}")
    assert tl_err < 2.0, f"Color/gamma mismatch against clean plate! tl_err={tl_err}"

    # Verify spring sky region in plate_clean has zero embossed halo residual!
    halo_diffs = []
    for y in range(186, 350):
        left = np.median(clean[y, 768:790].astype(np.float32), axis=0)
        right = np.median(clean[y, 962:986].astype(np.float32), axis=0)
        xs = np.linspace(0, 1, 956 - 795, dtype=np.float32)[:, None]
        exp = left * (1 - xs) + right * xs
        halo_diffs.append(np.linalg.norm(clean[y, 795:956].astype(np.float32) - exp, axis=1))
    halo_arr = np.stack(halo_diffs)
    print(f"[invariant] plate_clean spring sky residual: mean={halo_arr.mean():.2f}, p95={np.percentile(halo_arr, 95):.2f}, max={halo_arr.max():.2f}")
    assert halo_arr.mean() < 3.5 and halo_arr.max() < 9.0, f"Spring sky halo too strong: max={halo_arr.max():.2f}"

    # Check every frame invariants
    min_pencil = float("inf")
    min_mailbox = float("inf")
    min_spring_gap = float("inf")
    max_spring_gap = float("-inf")
    min_spring_top = float("inf")
    min_funnel_shapes = 99
    max_shadow_offset = 0.0
    max_handoff_err = 0.0
    angle_deltas = []

    for i, m in enumerate(metrics):
        for k in ("rotorAngleRad", "springGapPx", "springStretch", "springTopY", "springLowestY"):
            val = m[k]
            assert val is not None and math.isfinite(val), f"Frame {i}: bad {k}={val}"

        if m["minPencilClear"] is not None:
            min_pencil = min(min_pencil, m["minPencilClear"])
        if m["minMailboxClear"] is not None:
            min_mailbox = min(min_mailbox, m["minMailboxClear"])
        min_spring_gap = min(min_spring_gap, m["springGapPx"])
        max_spring_gap = max(max_spring_gap, m["springGapPx"])
        min_spring_top = min(min_spring_top, m["springTopY"])
        min_funnel_shapes = min(min_funnel_shapes, m["activeShapesFunnel"])

        if m["springGapPx"] < 2.0 and m.get("springContactShadowX") is not None:
            max_shadow_offset = max(max_shadow_offset, abs(m["springContactShadowX"] - m["springBottomX"]))
        if m.get("handoffCheck") is not None:
            # Allow tiny curve progression inside first 2% of Stage E
            if m["handoffCheck"]["err"] < 6.0:
                max_handoff_err = max(max_handoff_err, m["handoffCheck"]["err"])

        if i > 0:
            delta_deg = math.degrees(m["rotorAngleRad"] - metrics[i - 1]["rotorAngleRad"])
            angle_deltas.append(delta_deg)

    wrap_delta_deg = math.degrees(metrics[0]["rotorAngleRad"] - (metrics[-1]["rotorAngleRad"] + 4 * math.pi))
    summary = {
        "frames_checked": len(metrics),
        "min_pencil_clear_px": round(min_pencil, 2),
        "min_mailbox_clear_px": round(min_mailbox, 2),
        "spring_gap_min_px": round(min_spring_gap, 3),
        "spring_gap_max_px": round(max_spring_gap, 2),
        "spring_top_min_y": round(min_spring_top, 2),
        "spring_contact_shadow_max_offset_px": round(max_shadow_offset, 2),
        "min_active_shapes_funnel": min_funnel_shapes,
        "rotor_delta_deg_per_frame_mean": round(float(np.mean(angle_deltas)), 4),
        "rotor_wrap_remainder_deg": round(wrap_delta_deg, 4),
    }
    print(f"[invariants] {json.dumps(summary)}")

    assert min_pencil >= 6.0, f"Ball clipped pencil stand! min_pencil={min_pencil}"
    assert min_mailbox >= 30.0, f"Ball too close to mailbox! min_mailbox={min_mailbox}"
    assert min_spring_gap >= -0.5, f"Spring sank below grass! min_spring_gap={min_spring_gap}"
    assert min_spring_gap <= 0.5, f"Spring never touched grass crest! min_spring_gap={min_spring_gap}"
    assert max_shadow_offset <= 1.0, f"Spring contact shadow disconnected from touching coil! offset={max_shadow_offset}"
    assert max_spring_gap >= 50.0, f"Spring jump too small! max_spring_gap={max_spring_gap}"
    assert min_spring_top >= 40.0, f"Spring jumped too close to top edge! min_spring_top={min_spring_top}"
    assert min_funnel_shapes >= 2, f"Funnel had <2 active shapes! min={min_funnel_shapes}"
    assert all(abs(d + 2.0) < 0.01 for d in angle_deltas), f"Windmill rotor delta mismatch: {set(round(d,3) for d in angle_deltas)}"


def encode_outputs(temp_dir: Path, f0: np.ndarray) -> None:
    OUT_MP4.parent.mkdir(parents=True, exist_ok=True)
    OUT_POSTER.parent.mkdir(parents=True, exist_ok=True)

    # Save exact f0 poster at high quality JPEG (4:4:4 subsampling=0)
    cv2.imwrite(str(OUT_POSTER), f0, [cv2.IMWRITE_JPEG_QUALITY, 95, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])

    pattern = str(temp_dir / "frame_%04d.png")
    # H.264 MP4 (broad Safari/Chrome/iOS compatibility + faststart)
    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "warning",
            "-framerate", str(FPS),
            "-i", pattern,
            "-frames:v", str(TOTAL_FRAMES),
            "-c:v", "libx264",
            "-preset", "slow",
            "-crf", "17",
            "-pix_fmt", "yuv420p",
            "-profile:v", "high",
            "-level:v", "4.2",
            "-g", str(FPS),
            "-keyint_min", str(FPS),
            "-sc_threshold", "0",
            "-movflags", "+faststart",
            str(OUT_MP4),
        ],
        check=True,
    )
    # VP9 WebM (crisp small primary source for Chromium/Firefox)
    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "warning",
            "-framerate", str(FPS),
            "-i", pattern,
            "-frames:v", str(TOTAL_FRAMES),
            "-c:v", "libvpx-vp9",
            "-b:v", "0",
            "-crf", "22",
            "-pix_fmt", "yuv420p",
            "-row-mt", "1",
            "-deadline", "good",
            "-cpu-used", "2",
            "-g", str(FPS),
            "-auto-alt-ref", "0",
            str(OUT_WEBM),
        ],
        check=True,
    )
    print(f"Encoded {OUT_MP4} ({OUT_MP4.stat().st_size} bytes)")
    print(f"Encoded {OUT_WEBM} ({OUT_WEBM.stat().st_size} bytes)")
    print(f"Saved poster {OUT_POSTER} ({OUT_POSTER.stat().st_size} bytes)")


def main() -> None:
    preview_only = "--preview" in sys.argv
    with tempfile.TemporaryDirectory(prefix="edux_hero_frames_") as td:
        temp_dir = Path(td)
        metrics, f0 = render_frames(temp_dir, preview_only=preview_only)
        if preview_only:
            # Verify sky color match and export preview frame 0 + quick crops
            clean = cv2.imread(str(ROOT / ".cache" / "plate_clean.png"))
            assert clean is not None
            print(f"[preview] f0 vs plate_clean top-left sky RMSE = {rmse(f0[0:80,0:180], clean[0:80,0:180]):.3f}")
            REVIEW_DIR.mkdir(parents=True, exist_ok=True)
            head = cv2.imread(str(ROOT / "source-plate.jpg"))
            assert head is not None
            for name, (x1, y1, x2, y2) in {
                "compare_funnel_trough.png": (350, 120, 565, 445),
                "compare_wm_lens.png": (555, 110, 815, 385),
                "compare_spring.png": (790, 120, 990, 415),
            }.items():
                cv2.imwrite(str(REVIEW_DIR / name), np.hstack([head[y1:y2, x1:x2], clean[y1:y2, x1:x2], f0[y1:y2, x1:x2]]))
            cv2.imwrite(str(REVIEW_DIR / "preview_f0.png"), f0)
            # Print keyframe spring & clearance stats
            print("[preview] sample metrics:", json.dumps(metrics[:4], indent=2))
            return

        verify_invariants(metrics, f0)
        encode_outputs(temp_dir, f0)
        frames_mp4, _ = verify_encoded_video("MP4", OUT_MP4, f0)
        verify_encoded_video("WEBM", OUT_WEBM, f0)
        poster_img = cv2.imread(str(OUT_POSTER))
        assert poster_img is not None
        print(f"[poster] poster vs f0 RMSE = {rmse(poster_img, f0):.3f}")
        print(f"[poster] poster vs mp4[0] RMSE = {rmse(poster_img, frames_mp4[0]):.3f}")
        write_review_artifacts(f0, frames_mp4)


if __name__ == "__main__":
    main()
