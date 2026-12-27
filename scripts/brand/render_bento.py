"""Render crisp matching glossy 3D clay bento images (bento-3dlab.jpg & bento-maths.jpg)."""

from __future__ import annotations

import base64
import functools
import http.server
import socketserver
import threading
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
OUT_DIR = REPO_ROOT / "apps" / "web" / "public" / "images" / "landing"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args) -> None:  # noqa: A002
        pass


def main() -> None:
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
            page = browser.new_page(viewport={"width": 1024, "height": 1024}, device_scale_factor=1)
            for mode, filename in (("3dlab", "bento-3dlab.jpg"), ("maths", "bento-maths.jpg")):
                url = f"http://127.0.0.1:{port}/scripts/brand/render_bento.html?mode={mode}"
                page.goto(url, wait_until="networkidle")
                page.wait_for_function("() => window.__BENTO_READY__ === true", timeout=30000)
                data_url = page.evaluate("() => document.querySelector('canvas').toDataURL('image/png')")
                tmp_png = OUT_DIR / f"_tmp_{mode}.png"
                tmp_png.write_bytes(base64.b64decode(data_url.split(",", 1)[1]))
                Image.open(tmp_png).convert("RGB").save(OUT_DIR / filename, quality=94)
                tmp_png.unlink(missing_ok=True)
                print(f"Saved {OUT_DIR / filename}")
            browser.close()
    finally:
        httpd.shutdown()
        httpd.server_close()


if __name__ == "__main__":
    main()
