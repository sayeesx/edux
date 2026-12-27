"""Render high-contrast glossy 3D clay bento images (bento-3dlab.jpg & bento-scert-maths.jpg)."""

from __future__ import annotations

import argparse
import base64
import functools
import http.server
import socketserver
import threading
from pathlib import Path

from PIL import Image, ImageEnhance
from playwright.sync_api import sync_playwright

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
OUT_DIR = REPO_ROOT / "apps" / "web" / "public" / "images" / "landing"

TARGETS = {
    "3dlab": ("bento-3dlab.jpg", 1024, 1024),
    "scert": ("bento-scert-maths.jpg", 1280, 1024),
}


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args) -> None:  # noqa: A002
        pass


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--mode", choices=["3dlab", "scert", "all"], default="scert")
    args = parser.parse_args()

    modes = ["3dlab", "scert"] if args.mode == "all" else [args.mode]

    handler = functools.partial(QuietHandler, directory=str(REPO_ROOT))
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()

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
            for mode in modes:
                filename, width, height = TARGETS[mode]
                page = browser.new_page(viewport={"width": width, "height": height}, device_scale_factor=1)
                url = f"http://127.0.0.1:{port}/scripts/brand/render_bento.html?mode={mode}"
                page.goto(url, wait_until="networkidle")
                page.wait_for_function("() => window.__BENTO_READY__ === true", timeout=30000)
                data_url = page.evaluate("() => document.querySelector('canvas').toDataURL('image/png')")
                tmp_png = OUT_DIR / f"_tmp_{mode}.png"
                tmp_png.write_bytes(base64.b64decode(data_url.split(",", 1)[1]))

                img = Image.open(tmp_png).convert("RGB")
                img = ImageEnhance.Color(img).enhance(1.12)
                img = ImageEnhance.Contrast(img).enhance(1.06)
                img.save(OUT_DIR / filename, quality=95)
                tmp_png.unlink(missing_ok=True)
                page.close()
                print(f"Saved {OUT_DIR / filename} ({width}x{height})")
            browser.close()
    finally:
        httpd.shutdown()
        httpd.server_close()


if __name__ == "__main__":
    main()
