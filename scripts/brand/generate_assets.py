"""Generate crisp EduX brand icons, favicons, PWA icons, and OpenGraph social card."""

from __future__ import annotations

import base64
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
PUB = REPO_ROOT / "apps" / "web" / "public"
HERO_JPG = PUB / "images" / "landing" / "hero-world.jpg"

def logo_svg(dark: str = "#1f4332", lime: str = "#b7d62f", size: int = 512, pad_view: str = "292 201 440 440") -> str:
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="{pad_view}" width="{size}" height="{size}">
  <g transform="rotate(0 512 421)"><path fill="{lime}" d="M431 292H485L512 390C492 390 475 378 466 358Z"/></g>
  <g transform="rotate(0 512 421)"><path fill="{dark}" d="M540 217H592Q596 217 595 221L561 357C553 377 535 390 513 390Z"/></g>
  <g transform="rotate(90 512 421)"><path fill="{lime}" d="M431 292H485L512 390C492 390 475 378 466 358Z"/></g>
  <g transform="rotate(90 512 421)"><path fill="{dark}" d="M540 217H592Q596 217 595 221L561 357C553 377 535 390 513 390Z"/></g>
  <g transform="rotate(180 512 421)"><path fill="{lime}" d="M431 292H485L512 390C492 390 475 378 466 358Z"/></g>
  <g transform="rotate(180 512 421)"><path fill="{dark}" d="M540 217H592Q596 217 595 221L561 357C553 377 535 390 513 390Z"/></g>
  <g transform="rotate(270 512 421)"><path fill="{lime}" d="M431 292H485L512 390C492 390 475 378 466 358Z"/></g>
  <g transform="rotate(270 512 421)"><path fill="{dark}" d="M540 217H592Q596 217 595 221L561 357C553 377 535 390 513 390Z"/></g>
</svg>
"""


def main() -> None:
    PUB.mkdir(parents=True, exist_ok=True)
    # 1. Crisp vector favicon (public/icon.svg)
    (PUB / "icon.svg").write_text(logo_svg(size=192), encoding="utf-8")

    # 2. Render PNGs via Playwright for razor-sharp anti-aliasing
    hero_b64 = base64.b64encode(HERO_JPG.read_bytes()).decode("ascii")

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)

        # Transparent mark icons for favicons (16, 32, 48)
        for sz, out_name in ((16, "favicon-16x16.png"), (32, "favicon-32x32.png"), (48, "favicon-48x48.png")):
            page = browser.new_page(viewport={"width": sz, "height": sz}, device_scale_factor=1)
            page.set_content(f"""<!doctype html><html><body style="margin:0;background:transparent;display:grid;place-items:center;width:{sz}px;height:{sz}px;">
              {logo_svg(size=sz, pad_view="296 205 432 432")}
            </body></html>""")
            page.screenshot(path=str(PUB / out_name), omit_background=True)
            page.close()

        # Apple touch icon (180x180) on clean #FAF9F5 square
        page = browser.new_page(viewport={"width": 180, "height": 180}, device_scale_factor=1)
        page.set_content(f"""<!doctype html><html><body style="margin:0;width:180px;height:180px;background:#FAF9F5;display:grid;place-items:center;">
          {logo_svg(size=132, pad_view="292 201 440 440")}
        </body></html>""")
        page.screenshot(path=str(PUB / "apple-touch-icon.png"))
        page.close()

        # Android / PWA icons (192x192 & 512x512 on clean ivory + maskable 512x512 on deep forest green)
        for sz, out_name in ((192, "icon-192.png"), (512, "icon-512.png")):
            inner = round(sz * 0.72)
            page = browser.new_page(viewport={"width": sz, "height": sz}, device_scale_factor=1)
            page.set_content(f"""<!doctype html><html><body style="margin:0;width:{sz}px;height:{sz}px;background:#FAF9F5;display:grid;place-items:center;">
              {logo_svg(size=inner, pad_view="292 201 440 440")}
            </body></html>""")
            page.screenshot(path=str(PUB / out_name))
            page.close()

        page = browser.new_page(viewport={"width": 512, "height": 512}, device_scale_factor=1)
        page.set_content(f"""<!doctype html><html><body style="margin:0;width:512px;height:512px;background:#1f4332;display:grid;place-items:center;">
          {logo_svg(dark="#ffffff", lime="#c5e000", size=304, pad_view="292 201 440 440")}
        </body></html>""")
        page.screenshot(path=str(PUB / "icon-maskable-512.png"))
        page.close()

        # OpenGraph & Twitter Card (1200x630)
        og_html = f"""<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{
    width: 1200px; height: 630px; overflow: hidden;
    font-family: "Segoe UI", system-ui, -apple-system, sans-serif;
    background: #035d44;
    color: #fefdfb;
  }}
  .wrap {{
    position: relative; width: 1200px; height: 630px; overflow: hidden;
    background: #035d44;
  }}
  .bg {{
    position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: center 35%;
  }}
  .scrim {{
    position: absolute; inset: 0;
    background: linear-gradient(105deg, rgba(16, 42, 31, 0.94) 0%, rgba(16, 42, 31, 0.80) 46%, rgba(16, 42, 31, 0.22) 78%, rgba(16, 42, 31, 0.08) 100%);
  }}
  .content {{
    position: relative; z-index: 2; height: 100%; padding: 62px 72px;
    display: flex; flex-direction: column; justify-content: space-between; max-width: 720px;
  }}
  .brand {{
    display: inline-flex; align-items: center; gap: 16px;
    background: rgba(255, 255, 255, 0.96); color: #141413;
    padding: 12px 22px 12px 14px; border-radius: 18px; width: max-content;
    box-shadow: 0 12px 32px rgba(0,0,0,0.18);
  }}
  .brand span {{
    font-size: 32px; font-weight: 800; letter-spacing: -0.04em;
  }}
  h1 {{
    font-size: 72px; font-weight: 700; line-height: 1.02; letter-spacing: -0.04em;
    margin-bottom: 20px;
  }}
  p {{
    font-size: 24px; line-height: 1.38; color: rgba(254, 253, 251, 0.90);
    max-width: 560px;
  }}
  .pills {{
    display: flex; gap: 10px; margin-top: 28px;
  }}
  .pill {{
    padding: 9px 18px; border-radius: 999px; font-size: 16px; font-weight: 600;
    background: rgba(197, 224, 0, 0.18); border: 1.5px solid rgba(197, 224, 0, 0.65); color: #e9fa7a;
  }}
  .pill.solid {{
    background: #c5e000; color: #141413; border-color: #c5e000;
  }}
</style>
</head>
<body>
  <div class="wrap">
    <img class="bg" src="data:image/jpeg;base64,{hero_b64}" alt="" />
    <div class="scrim"></div>
    <div class="content">
      <div class="brand">
        {logo_svg(size=44, pad_view="292 201 440 440")}
        <span>EduX</span>
      </div>
      <div>
        <h1>Make learning feel like magic</h1>
        <p>Interactive 2D/3D classes and a friendly bilingual AI teacher crafted for ages 8–12.</p>
        <div class="pills">
          <span class="pill solid">CBSE &amp; Kerala SCERT</span>
          <span class="pill">English &amp; മലയാളം</span>
          <span class="pill">Child-Safe AI</span>
        </div>
      </div>
    </div>
  </div>
</body>
</html>"""
        page = browser.new_page(viewport={"width": 1200, "height": 630}, device_scale_factor=1)
        page.set_content(og_html, wait_until="load")
        page.screenshot(path=str(PUB / "opengraph-image.png"))
        page.screenshot(path=str(PUB / "twitter-image.png"))
        page.close()

        browser.close()

    # 3. Combine 16, 32, 48 PNGs into true multi-resolution favicon.ico
    im48 = Image.open(PUB / "favicon-48x48.png").convert("RGBA")
    im32 = Image.open(PUB / "favicon-32x32.png").convert("RGBA")
    im16 = Image.open(PUB / "favicon-16x16.png").convert("RGBA")
    im48.save(PUB / "favicon.ico", format="ICO", sizes=[(16, 16), (32, 32), (48, 48)], append_images=[im32, im16])
    (PUB / "favicon-48x48.png").unlink(missing_ok=True)
    print("Generated all favicons, PWA icons, OpenGraph, and Twitter images in", PUB)


if __name__ == "__main__":
    main()

