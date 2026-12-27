"""Reproducible renderer for EduX landing pillar videos:
  - pillar-courses.webm / .mp4 / .jpg      (900x900, 60fps, 6.000s, 360 frames)
  - pillar-interactive.webm / .mp4 / .jpg  (900x900, 60fps, 6.000s, 360 frames)

Also checks geometric/physics invariants across all 360 frames, verifies decoded
loop-wrap RMSE + static studio camera stability, and emits diagnostic contact
sheets in %TEMP%/pillar_review/.
"""

from __future__ import annotations

import base64
import functools
import http.server
import json
import math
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
VIDEO_DIR = REPO_ROOT / "apps" / "web" / "public" / "videos" / "landing"
IMAGE_DIR = REPO_ROOT / "apps" / "web" / "public" / "images" / "landing"
REVIEW_DIR = Path(tempfile.gettempdir()) / "pillar_review"

W, H = 900, 900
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


def render_scene(name: str, html_name: str, width: int = 900, height: int = 900, crf_mp4: int = 19, crf_webm: int = 24) -> None:
    print(f"\n=== Rendering {name} ({html_name}) {width}x{height} ===", flush=True)
    out_mp4 = VIDEO_DIR / f"{name}.mp4"
    out_webm = VIDEO_DIR / f"{name}.webm"
    out_poster = IMAGE_DIR / f"{name}.jpg"
    temp_dir = Path(tempfile.mkdtemp(prefix=f"{name}_"))
    REVIEW_DIR.mkdir(parents=True, exist_ok=True)

    httpd, port = start_server(REPO_ROOT)
    url = f"http://127.0.0.1:{port}/scripts/pillar-videos/{html_name}"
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
            page = browser.new_page(viewport={"width": width, "height": height}, device_scale_factor=1)
            page.on(
                "console",
                lambda msg: console_errors.append(msg.text) if msg.type == "error" else None,
            )
            page.on("pageerror", lambda err: page_errors.append(str(err)))
            page.goto(url, wait_until="networkidle", timeout=60000)
            page.wait_for_function(
                "() => window.__PILLAR_READY__ === true || Boolean(window.__PILLAR_ERROR__)",
                timeout=60000,
            )
            err = page.evaluate("() => window.__PILLAR_ERROR__ || null")
            if err:
                raise RuntimeError(f"{html_name} error: {err}")

            for idx in range(TOTAL_FRAMES):
                t = idx / FPS
                res = page.evaluate(
                    """(t) => {
                        const m = window.__PILLAR_SET_TIME__(t);
                        const c = document.querySelector('canvas');
                        return { m, dataUrl: c.toDataURL('image/png') };
                    }""",
                    t,
                )
                metrics_list.append(res["m"])
                b64 = res["dataUrl"].split(",", 1)[1]
                (temp_dir / f"frame_{idx:04d}.png").write_bytes(base64.b64decode(b64))
                if idx % 60 == 0 or idx == TOTAL_FRAMES - 1:
                    print(f"  [{name}] frame {idx}/{TOTAL_FRAMES - 1} (t={t:.3f}s)")
            browser.close()
    finally:
        httpd.shutdown()
        httpd.server_close()

    if page_errors or console_errors:
        raise RuntimeError(f"{name} errors: page={page_errors} console={console_errors}")

    # Scene-specific invariants
    if name == "pillar-courses":
        max_liq_viol = max(m["liquidViolation"] for m in metrics_list)
        min_lens_clear = min(m["lensBottomY"] - 1.15 for m in metrics_list)
        max_lens_top = max(m["lensTopY"] for m in metrics_list)
        angles = [m["rotorAngleDeg"] for m in metrics_list]
        print(f"  [invariant] max_liq_viol={max_liq_viol:.5f} min_lens_over_rotor={min_lens_clear:.3f} max_lens_top={max_lens_top:.3f} angle_span={angles[-1]-angles[0]:.2f}deg")
        assert max_liq_viol < 0.005, f"Liquid escaped inner glass ring: {max_liq_viol}"
        assert min_lens_clear > 0.25, f"Lens bezel too close to rotor: {min_lens_clear}"
        assert 355.0 <= (angles[-1] - angles[0]) <= 360.5, f"Unexpected turnstile rotation span: {angles[-1] - angles[0]}"
    elif name == "pillar-interactive":
        min_clear = min(m["cubeCollarClearance"] for m in metrics_list)
        max_press = max(m["plusPress"] for m in metrics_list)
        max_lift = max(m["maxTileLift"] for m in metrics_list)
        yaws = [m["cubeYawDeg"] for m in metrics_list]
        print(f"  [invariant] min_cube_collar_clearance={min_clear:.3f} max_plus_press={max_press:.3f} max_tile_lift={max_lift:.3f} yaw_span={yaws[-1]-yaws[0]:.2f}deg")
        assert min_clear > 0.05, f"Cube clipped pedestal collar: {min_clear}"
        assert max_press > 0.9, f"Plus button did not press cleanly: {max_press}"
        assert max_lift > 0.8, f"Floor tiles did not pop up cleanly: {max_lift}"
        assert 355.0 <= (yaws[-1] - yaws[0]) <= 360.5, f"Unexpected cube yaw span: {yaws[-1] - yaws[0]}"

    elif name == "pillar-studio":
        min_g = min(m["minGondolaY"] for m in metrics_list)
        max_g = max(m["maxGondolaY"] for m in metrics_list)
        wa = [m["wheelAngleDeg"] for m in metrics_list]
        print(f"  [invariant] min_gondola_y={min_g:.3f} max_gondola_y={max_g:.3f} wheel_span={wa[-1]-wa[0]:.2f}deg", flush=True)
        assert min_g > 0.08, f"Gondola hit floor: {min_g}"
        assert -360.5 <= (wa[-1] - wa[0]) <= -355.0, f"Unexpected wheel span: {wa[-1]-wa[0]}"
    elif name == "pillar-connected":
        wa = [m["waDeg"] for m in metrics_list]
        print(f"  [invariant] connected wheel_span={wa[-1]-wa[0]:.2f}deg frames={len(metrics_list)}", flush=True)
        assert -360.5 <= (wa[-1] - wa[0]) <= -355.0, f"Unexpected connected wheel span: {wa[-1]-wa[0]}"

    # Write exact frame-0 poster JPG
    f0 = cv2.imread(str(temp_dir / "frame_0000.png"))
    assert f0 is not None
    cv2.imwrite(str(out_poster), f0, [cv2.IMWRITE_JPEG_QUALITY, 92])

    # Encode H.264 MP4 (faststart, yuv420p)
    subprocess.check_call(
        [
            "ffmpeg", "-v", "error", "-y",
            "-framerate", str(FPS),
            "-i", str(temp_dir / "frame_%04d.png"),
            "-c:v", "libx264", "-preset", "slow", "-crf", str(crf_mp4),
            "-pix_fmt", "yuv420p", "-movflags", "+faststart",
            str(out_mp4),
        ]
    )

    # Encode VP9 WebM (yuv420p, crisp high-quality loop)
    subprocess.check_call(
        [
            "ffmpeg", "-v", "error", "-y",
            "-framerate", str(FPS),
            "-i", str(temp_dir / "frame_%04d.png"),
            "-c:v", "libvpx-vp9", "-crf", str(crf_webm), "-b:v", "0",
            "-row-mt", "1", "-deadline", "good", "-cpu-used", "2",
            "-pix_fmt", "yuv420p", "-g", "60", "-auto-alt-ref", "0",
            str(out_webm),
        ]
    )

    # Verify decoded frames on both MP4 and WEBM
    for label, path in ((f"{name}.mp4", out_mp4), (f"{name}.webm", out_webm)):
        cap = cv2.VideoCapture(str(path))
        frames = []
        while True:
            ok, fr = cap.read()
            if not ok:
                break
            frames.append(fr)
        cap.release()
        assert len(frames) == TOTAL_FRAMES, f"{label}: got {len(frames)} frames"
        consec = [rmse(frames[i], frames[i + 1]) for i in range(len(frames) - 1)]
        wrap = rmse(frames[-1], frames[0])
        bg_ref = frames[0][0:80, 0:120]
        bg_max = max(rmse(fr[0:80, 0:120], bg_ref) for fr in frames)
        print(
            f"  [decoded {label}] bytes={path.stat().st_size} frames={len(frames)} "
            f"consec_med={np.median(consec):.3f} consec_max={np.max(consec):.3f} "
            f"wrap_359_0={wrap:.3f} bg_tl_max={bg_max:.3f}"
        )
        assert bg_max < 2.5, f"{label}: camera/bg drift too high ({bg_max})"
        assert wrap < max(10.0, float(np.max(consec)) * 1.6), f"{label}: wrap jump ({wrap})"

        if path == out_mp4:
            # Build 4x3 contact sheet covering full 6.0s loop (every 0.5s = 30 frames)
            tw = 320
            th = max(144, round(tw * height / width))
            tiles = []
            for fi in range(0, TOTAL_FRAMES, 30):
                tile = cv2.resize(frames[fi], (tw, th), interpolation=cv2.INTER_AREA)
                cv2.putText(tile, f"t={fi/FPS:.1f}s", (10, 26), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (30, 30, 30), 2, cv2.LINE_AA)
                tiles.append(tile)
            grid = np.vstack([np.hstack(tiles[r * 4 : (r + 1) * 4]) for r in range(3)])
            cv2.imwrite(str(REVIEW_DIR / f"{name}_sheet.png"), grid)

    shutil.rmtree(temp_dir, ignore_errors=True)
    print(f"  Done -> {out_mp4.name}, {out_webm.name}, {out_poster.name} (sheet in {REVIEW_DIR})", flush=True)


def main() -> None:
    targets = sys.argv[1:] or ["courses", "interactive", "studio", "connected"]
    if "courses" in targets:
        render_scene("pillar-courses", "courses.html", 900, 900)
    if "interactive" in targets:
        render_scene("pillar-interactive", "interactive.html", 900, 900)
    if "studio" in targets:
        render_scene("pillar-studio", "studio.html", 900, 900)
    if "connected" in targets:
        render_scene("pillar-connected", "connected.html", 1280, 576)


if __name__ == "__main__":
    main()

