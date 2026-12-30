"""Editorial FERN-inspired HTML5/SVG/Canvas Documentary Scene Renderer.

Builds deterministic, zero-idle-wobble visual compositions for every documentary format:
  - animated_typography
  - map_timeline
  - blender_3d (composites editorial HUD + anatomical callouts + captions over real Blender frames)
  - scientific_diagram (bespoke Photosynthesis 2-stage circuit + reusable multi-subject system flow)
  - data_visualisation (animated Chlorophyll absorption/action spectrum + reusable quantitative charts)
  - historical_reconstruction / documentary_plate (Ken Burns archival framing + documentary stamps)
  - motion_graphics / interactive_simulation (editorial synthesis cards & parameter sweep)
"""
from __future__ import annotations

import json
import subprocess
import tempfile
from pathlib import Path
from typing import Any, Dict, List

from services.documentary_engine.models import WEB_PUBLIC_DIR, find_node_executable

NODE_RENDER_SCRIPT = Path(__file__).resolve().parent / "render_web_scene.mjs"


def _build_scene_html(scene_payload: Dict[str, Any]) -> str:
    """Return a self-contained deterministic 16:9 FERN-inspired editorial documentary HTML file."""
    data_json = json.dumps(scene_payload, ensure_ascii=False).replace("</", "<\\/")
    w = int(scene_payload["width"])
    h = int(scene_payload["height"])

    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width={w}, height={h}, initial-scale=1" />
<style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{
    width: {w}px;
    height: {h}px;
    overflow: hidden;
    background: #090C10;
    color: #F4F2EC;
    font-family: "Inter", "Segoe UI", "Noto Sans Malayalam", system-ui, -apple-system, sans-serif;
    -webkit-font-smoothing: antialiased;
  }}
  #stage {{
    position: relative;
    width: {w}px;
    height: {h}px;
    overflow: hidden;
    background: radial-gradient(ellipse at 50% 25%, #121A24 0%, #090C10 72%);
  }}
  .drafting-grid {{
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(to right, rgba(244,242,236,0.032) 1px, transparent 1px),
      linear-gradient(to bottom, rgba(244,242,236,0.032) 1px, transparent 1px);
    background-size: 64px 64px;
    pointer-events: none;
  }}
  .vignette {{
    position: absolute;
    inset: 0;
    background: radial-gradient(circle at 50% 50%, transparent 55%, rgba(4,6,9,0.72) 100%);
    pointer-events: none;
    z-index: 40;
  }}
  .eyebrow {{
    font-family: "JetBrains Mono", "Consolas", monospace;
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: var(--accent, #10B981);
    display: inline-flex;
    align-items: center;
    gap: 10px;
  }}
  .eyebrow-dot {{
    width: 8px;
    height: 8px;
    border-radius: 999px;
    background: var(--accent, #10B981);
    box-shadow: 0 0 12px var(--accent, #10B981);
  }}
  .topbar {{
    position: absolute;
    top: 32px;
    left: 52px;
    right: 52px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    z-index: 45;
  }}
  .act-pill {{
    font-family: "JetBrains Mono", "Consolas", monospace;
    font-size: 12px;
    letter-spacing: 0.1em;
    color: rgba(244,242,236,0.72);
    background: rgba(14,19,26,0.72);
    border: 1px solid rgba(244,242,236,0.12);
    padding: 6px 14px;
    border-radius: 999px;
    backdrop-filter: blur(8px);
  }}
  .caption-rail {{
    position: absolute;
    left: 50%;
    bottom: 26px;
    transform: translateX(-50%);
    max-width: 82%;
    z-index: 50;
    background: rgba(9, 12, 16, 0.84);
    border: 1px solid rgba(244, 242, 236, 0.14);
    border-radius: 12px;
    padding: 10px 22px;
    font-size: 21px;
    line-height: 1.38;
    font-weight: 500;
    color: #F8F7F4;
    text-align: center;
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.48);
    letter-spacing: -0.005em;
  }}
  .caption-rail .word-active {{
    color: var(--accent, #10B981);
    font-weight: 700;
  }}
  .caption-rail:empty {{ display: none; }}
  .progress-hairline {{
    position: absolute;
    left: 0;
    bottom: 0;
    height: 3px;
    background: var(--accent, #10B981);
    z-index: 55;
  }}
  .blender-bg {{
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    z-index: 5;
  }}
  .blender-hud-left {{
    position: absolute;
    left: 52px;
    top: 86px;
    max-width: 470px;
    z-index: 30;
    background: linear-gradient(180deg, rgba(9,12,16,0.78) 0%, rgba(9,12,16,0.52) 100%);
    border: 1px solid rgba(244,242,236,0.12);
    border-left: 3px solid var(--accent, #10B981);
    border-radius: 12px;
    padding: 18px 22px;
  }}
  .blender-callouts {{
    position: absolute;
    right: 52px;
    top: 96px;
    width: 280px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    z-index: 30;
  }}
  .callout-card {{
    background: rgba(11, 15, 21, 0.80);
    border: 1px solid rgba(244, 242, 236, 0.14);
    border-radius: 10px;
    padding: 11px 14px;
    font-size: 14px;
    font-weight: 600;
    color: #F4F2EC;
    display: flex;
    align-items: center;
    gap: 10px;
  }}
  .callout-idx {{
    font-family: "JetBrains Mono", "Consolas", monospace;
    font-size: 11px;
    color: var(--accent, #10B981);
    background: rgba(16,185,129,0.14);
    padding: 3px 7px;
    border-radius: 6px;
  }}
  #scene-canvas {{
    position: absolute;
    inset: 0;
    z-index: 15;
  }}
</style>
</head>
<body>
<div id="stage">
  <div class="drafting-grid"></div>
  <img id="blender-frame" class="blender-bg" style="display:none;" alt="" />
  <img id="blender-frame-next" class="blender-bg" style="display:none; opacity:0;" alt="" />
  <canvas id="scene-canvas" width="{w}" height="{h}"></canvas>
  <div id="overlay-layer" style="position:absolute; inset:0; z-index:25;"></div>
  <div class="topbar">
    <div class="eyebrow"><span class="eyebrow-dot"></span><span id="eyebrow-text"></span></div>
    <div class="act-pill" id="act-pill"></div>
  </div>
  <div class="caption-rail" id="caption-rail"></div>
  <div class="progress-hairline" id="progress-bar" style="width:0%;"></div>
  <div class="vignette"></div>
</div>
<script>
const CFG = {data_json};
const W = CFG.width;
const H = CFG.height;
const DUR = Math.max(1.0, CFG.duration_ms / 1000);
const ACCENT = (CFG.asset_config && CFG.asset_config.palette_accent) || "#10B981";
document.documentElement.style.setProperty("--accent", ACCENT);

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeOut3 = (v) => 1 - Math.pow(1 - clamp01(v), 3);
const easeOut4 = (v) => 1 - Math.pow(1 - clamp01(v), 4);
const easeInOut3 = (v) => {{
  const x = clamp01(v);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}};
const rev = (t, start, dur = 0.55) => easeOut4((t - start) / dur);

const canvas = document.getElementById("scene-canvas");
const ctx = canvas.getContext("2d");
const overlay = document.getElementById("overlay-layer");
const captionEl = document.getElementById("caption-rail");
const progressEl = document.getElementById("progress-bar");
const blenderImg = document.getElementById("blender-frame");
const blenderImgNext = document.getElementById("blender-frame-next");

document.getElementById("eyebrow-text").textContent = (CFG.on_screen_text && CFG.on_screen_text.eyebrow) || CFG.visual_format.toUpperCase();
document.getElementById("act-pill").textContent = (CFG.on_screen_text && CFG.on_screen_text.lower_third) || CFG.title;

let plateImg = null;
const plateUrl = CFG.asset_config && CFG.asset_config.image_plate ? CFG.asset_config.image_plate.replace(/^\\/+/, "") : "";

function loadImage(src) {{
  return new Promise((resolve) => {{
    if (!src) return resolve(null);
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  }});
}}

function updateCaptions(t) {{
  const words = CFG.word_timings || [];
  if (!words.length) {{
    captionEl.innerHTML = "";
    return;
  }}
  // Find active word index and show clean 9-word window
  let activeIdx = -1;
  for (let i = 0; i < words.length; i++) {{
    if (t >= words[i].start - 0.05 && t <= words[i].end + 0.25) {{
      activeIdx = i;
      break;
    }}
    if (t > words[i].end) activeIdx = i;
  }}
  if (activeIdx < 0 || t > words[words.length - 1].end + 0.7) {{
    captionEl.innerHTML = "";
    return;
  }}
  const pageSize = 9;
  const pageStart = Math.floor(activeIdx / pageSize) * pageSize;
  const slice = words.slice(pageStart, Math.min(words.length, pageStart + pageSize));
  captionEl.innerHTML = slice.map((w, idx) => {{
    const gIdx = pageStart + idx;
    const isNow = gIdx === activeIdx;
    const safe = String(w.word).replace(/&/g, "&amp;").replace(/</g, "&lt;");
    return isNow ? `<span class="word-active">${{safe}}</span>` : safe;
  }}).join(" ");
}}

function roundRect(ctx, x, y, w, h, r) {{
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}}

function wrapText(ctx, text, x, y, maxW, lineH, maxLines = 4) {{
  const words = String(text || "").split(/\\s+/);
  let line = "";
  let cy = y;
  let count = 0;
  for (const w of words) {{
    const test = line ? line + " " + w : w;
    if (ctx.measureText(test).width > maxW && line) {{
      ctx.fillText(line, x, cy);
      cy += lineH;
      count++;
      if (count >= maxLines - 1) {{
        line = w;
        break;
      }}
      line = w;
    }} else {{
      line = test;
    }}
  }}
  if (line && count < maxLines) ctx.fillText(line, x, cy);
  return cy + lineH;
}}

/* --------------------- FORMAT 1: ANIMATED TYPOGRAPHY --------------------- */
function drawAnimatedTypography(t) {{
  ctx.clearRect(0, 0, W, H);
  const ost = CFG.on_screen_text || {{}};
  const metrics = (CFG.asset_config && CFG.asset_config.key_metrics) || [];
  const headline = ost.headline || CFG.title;
  const sub = ost.subtitle || "";
  const eq = ost.equation_latex
    ? ost.equation_latex
        .replace(/\\\\rightarrow/g, "→")
        .replace(/\\\\xrightarrow\\{{[^}}]*\\}}/g, "→")
        .replace(/_2/g, "₂")
        .replace(/_6/g, "₆")
        .replace(/_\\{{12\\}}/g, "₁₂")
        .replace(/_12/g, "₁₂")
        .replace(/\\^\\+/g, "⁺")
        .replace(/\\^-/g, "⁻")
        .replace(/[_^{{}}]/g, "")
    : "";

  // Subtle diagonal optical beam sweeping slowly across obsidian background
  const sweep = easeInOut3(t / DUR);
  const grad = ctx.createLinearGradient(W * (0.1 + 0.5 * sweep), 0, W * (0.65 + 0.25 * sweep), H);
  grad.addColorStop(0, "rgba(16,185,129,0.00)");
  grad.addColorStop(0.5, "rgba(16,185,129,0.11)");
  grad.addColorStop(1, "rgba(16,185,129,0.00)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Editorial vertical index rail on left
  const railP = rev(t, 0.15, 0.7);
  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(76, 148);
  ctx.lineTo(76, 148 + 250 * railP);
  ctx.stroke();

  // Staggered kinetic headline words
  const words = headline.split(/\\s+/);
  ctx.font = "700 66px Inter, Segoe UI, sans-serif";
  ctx.textBaseline = "top";
  let wx = 108;
  let wy = 148;
  words.forEach((word, i) => {{
    const p = rev(t, 0.2 + i * 0.11, 0.5);
    const mw = ctx.measureText(word + " ").width;
    if (wx + mw > W - 110) {{
      wx = 108;
      wy += 78;
    }}
    ctx.save();
    ctx.globalAlpha = p;
    ctx.fillStyle = i === words.length - 1 ? ACCENT : "#F8F7F4";
    ctx.fillText(word, wx, wy + (1 - p) * 26);
    ctx.restore();
    wx += mw;
  }});

  // Subtitle
  const subP = rev(t, 0.75, 0.55);
  ctx.save();
  ctx.globalAlpha = subP;
  ctx.font = "400 24px Inter, Segoe UI, sans-serif";
  ctx.fillStyle = "rgba(244,242,236,0.78)";
  wrapText(ctx, sub, 108, wy + 92, W - 240, 34, 2);
  ctx.restore();

  // Equation plate if present
  if (eq) {{
    const eqP = rev(t, 1.35, 0.6);
    ctx.save();
    ctx.globalAlpha = eqP;
    const bx = 108, by = wy + 168, bw = Math.min(820, W - 216), bh = 62;
    roundRect(ctx, bx, by + (1 - eqP) * 16, bw, bh, 12);
    ctx.fillStyle = "rgba(18, 25, 34, 0.90)";
    ctx.fill();
    ctx.strokeStyle = "rgba(16, 185, 129, 0.42)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.font = "600 24px JetBrains Mono, Consolas, monospace";
    ctx.fillStyle = "#F4F2EC";
    ctx.fillText(eq, bx + 26, by + 18 + (1 - eqP) * 16);
    ctx.restore();
  }}

  // Bottom 3 quantitative telemetry cards
  if (metrics.length) {{
    const cardW = 320;
    const gap = 28;
    const startX = 108;
    const cy = H - 225;
    metrics.slice(0, 3).forEach((m, i) => {{
      const mp = rev(t, 1.7 + i * 0.25, 0.55);
      ctx.save();
      ctx.globalAlpha = mp;
      const x = startX + i * (cardW + gap);
      const y = cy + (1 - mp) * 24;
      roundRect(ctx, x, y, cardW, 112, 14);
      ctx.fillStyle = "rgba(16, 22, 30, 0.88)";
      ctx.fill();
      ctx.strokeStyle = "rgba(244,242,236,0.12)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = ACCENT;
      ctx.font = "700 34px JetBrains Mono, Consolas, sans-serif";
      ctx.fillText(String(m.value), x + 22, y + 20);
      ctx.fillStyle = "rgba(244,242,236,0.72)";
      ctx.font = "500 16px Inter, Segoe UI, sans-serif";
      ctx.fillText(String(m.label), x + 22, y + 68);
      ctx.restore();
    }});
  }}
}}

/* --------------------- FORMAT 2: MAP / TIMELINE --------------------- */
function drawMapTimeline(t) {{
  ctx.clearRect(0, 0, W, H);
  const ost = CFG.on_screen_text || {{}};
  const events = (CFG.asset_config && CFG.asset_config.timeline_events) || [];
  const headline = ost.headline || CFG.title;

  // Title header
  const hp = rev(t, 0.1, 0.5);
  ctx.save();
  ctx.globalAlpha = hp;
  ctx.font = "700 40px Inter, Segoe UI, sans-serif";
  ctx.fillStyle = "#F8F7F4";
  ctx.textBaseline = "top";
  ctx.fillText(headline, 54, 86);
  ctx.restore();

  // Optional archival specimen plate on top-right
  if (plateImg) {{
    const pp = rev(t, 0.35, 0.6);
    const pw = 290, ph = 165, px = W - 54 - pw, py = 84;
    ctx.save();
    ctx.globalAlpha = pp;
    roundRect(ctx, px, py, pw, ph, 12);
    ctx.clip();
    const zoom = 1.0 + 0.08 * (t / DUR);
    const dw = pw * zoom, dh = ph * zoom;
    ctx.drawImage(plateImg, px - (dw - pw) / 2, py - (dh - ph) / 2, dw, dh);
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = pp;
    roundRect(ctx, px, py, pw, ph, 12);
    ctx.strokeStyle = "rgba(245, 158, 11, 0.5)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }}

  // Main horizontal editorial rail
  const railY = 390;
  const x0 = 72;
  const x1 = W - 72;
  const progress = easeInOut3(clamp01((t - 0.3) / Math.max(2.0, DUR - 1.4)));

  ctx.strokeStyle = "rgba(244,242,236,0.14)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x0, railY);
  ctx.lineTo(x1, railY);
  ctx.stroke();

  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x0, railY);
  ctx.lineTo(x0 + (x1 - x0) * progress, railY);
  ctx.stroke();

  const count = Math.max(1, events.length);
  events.forEach((ev, i) => {{
    const frac = count === 1 ? 0.5 : i / (count - 1);
    const nx = x0 + 44 + (x1 - x0 - 88) * frac;
    const appearAt = 0.4 + frac * Math.max(1.8, DUR - 2.6);
    const ep = rev(t, appearAt, 0.55);
    const isHighlight = String(ev.year).includes("1931") || i === events.length - 1;
    const isAbove = i % 2 === 0;

    // Node dot
    ctx.save();
    ctx.globalAlpha = ep;
    ctx.beginPath();
    ctx.arc(nx, railY, isHighlight ? 11 : 8, 0, Math.PI * 2);
    ctx.fillStyle = isHighlight ? "#F59E0B" : ACCENT;
    ctx.fill();
    ctx.strokeStyle = "#090C10";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Stem
    const stemH = isAbove ? -34 : 34;
    ctx.strokeStyle = "rgba(244,242,236,0.32)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(nx, railY + (isAbove ? -11 : 11));
    ctx.lineTo(nx, railY + stemH);
    ctx.stroke();

    // Card
    const cw = Math.min(245, Math.floor((W - 140) / Math.min(count, 4)) + 48);
    const ch = 132;
    const cx = Math.max(48, Math.min(W - 48 - cw, nx - cw / 2));
    const cy = isAbove ? railY - 34 - ch : railY + 34;

    roundRect(ctx, cx, cy + (1 - ep) * (isAbove ? 14 : -14), cw, ch, 12);
    ctx.fillStyle = isHighlight ? "rgba(38, 28, 12, 0.92)" : "rgba(16, 22, 30, 0.90)";
    ctx.fill();
    ctx.strokeStyle = isHighlight ? "#F59E0B" : "rgba(244,242,236,0.16)";
    ctx.lineWidth = isHighlight ? 2 : 1;
    ctx.stroke();

    ctx.textBaseline = "top";
    ctx.font = "700 13px JetBrains Mono, Consolas, monospace";
    ctx.fillStyle = isHighlight ? "#FBBF24" : ACCENT;
    ctx.fillText(String(ev.year), cx + 14, cy + 12 + (1 - ep) * (isAbove ? 14 : -14));

    ctx.font = "700 16px Inter, Segoe UI, sans-serif";
    ctx.fillStyle = "#F8F7F4";
    ctx.fillText(String(ev.scientist || ""), cx + 14, cy + 32 + (1 - ep) * (isAbove ? 14 : -14));

    ctx.font = "400 13px Inter, Segoe UI, sans-serif";
    ctx.fillStyle = "rgba(244,242,236,0.78)";
    wrapText(ctx, String(ev.finding || ""), cx + 14, cy + 56 + (1 - ep) * (isAbove ? 14 : -14), cw - 28, 18, 3);
    ctx.restore();
  }});
}}

/* --------------------- FORMAT 3: SCIENTIFIC DIAGRAM --------------------- */
function drawPhotosynthesisCircuit(t) {{
  ctx.clearRect(0, 0, W, H);
  const ost = CFG.on_screen_text || {{}};
  ctx.textBaseline = "top";
  ctx.font = "700 38px Inter, Segoe UI, sans-serif";
  ctx.fillStyle = "#F8F7F4";
  ctx.fillText(ost.headline || CFG.title, 54, 84);

  // Left Chamber: Thylakoid Light Reactions
  const leftP = rev(t, 0.25, 0.55);
  const lx = 64, ly = 160, lw = 490, lh = 410;
  ctx.save();
  ctx.globalAlpha = leftP;
  roundRect(ctx, lx, ly, lw, lh, 18);
  ctx.fillStyle = "rgba(12, 34, 28, 0.72)";
  ctx.fill();
  ctx.strokeStyle = "rgba(16, 185, 129, 0.45)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.font = "700 14px JetBrains Mono, monospace";
  ctx.fillStyle = "#34D399";
  ctx.fillText("CHAMBER 01 · THYLAKOID MEMBRANE", lx + 24, ly + 22);
  ctx.font = "700 24px Inter, sans-serif";
  ctx.fillStyle = "#F8F7F4";
  ctx.fillText("Light-Dependent Reactions", lx + 24, ly + 46);

  // Animated solar photon beams striking PS II
  const photonPhase = clamp01((t - 0.5) / 2.2);
  for (let b = 0; b < 3; b++) {{
    const bx0 = lx + 54 + b * 48;
    const by0 = ly + 96;
    const bx1 = lx + 128 + b * 32;
    const by1 = ly + 215;
    const p = clamp01((t * 0.85 - b * 0.18) % 1.0);
    ctx.strokeStyle = "rgba(251, 191, 36, 0.45)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx0, by0);
    ctx.lineTo(bx1, by1);
    ctx.stroke();
    // Moving photon packet
    const px = bx0 + (bx1 - bx0) * p;
    const py = by0 + (by1 - by0) * p;
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.fillStyle = "#FBBF24";
    ctx.fill();
  }}
  ctx.font = "600 13px JetBrains Mono, monospace";
  ctx.fillStyle = "#FBBF24";
  ctx.fillText("SOLAR PHOTONS (430 & 660 nm)", lx + 34, ly + 82);

  // PS II & PS I protein complexes
  roundRect(ctx, lx + 78, ly + 210, 138, 86, 14);
  ctx.fillStyle = "#0F766E";
  ctx.fill();
  ctx.strokeStyle = "#34D399";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 18px Inter, sans-serif";
  ctx.fillText("PS II (P680)", lx + 98, ly + 230);
  ctx.font = "400 12px Inter, sans-serif";
  ctx.fillStyle = "#CCFBF1";
  ctx.fillText("Splits H2O -> O2", lx + 98, ly + 258);

  roundRect(ctx, lx + 286, ly + 210, 148, 86, 14);
  ctx.fillStyle = "#065F46";
  ctx.fill();
  ctx.strokeStyle = "#34D399";
  ctx.stroke();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 18px Inter, sans-serif";
  ctx.fillText("PS I (P700)", lx + 306, ly + 230);
  ctx.font = "400 12px Inter, sans-serif";
  ctx.fillStyle = "#CCFBF1";
  ctx.fillText("Charges NADPH", lx + 306, ly + 258);

  // Electron transport arrow PS II -> PS I
  ctx.strokeStyle = "#38BDF8";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(lx + 216, ly + 253);
  ctx.lineTo(lx + 286, ly + 253);
  ctx.stroke();
  const ep = (t * 0.9) % 1.0;
  ctx.beginPath();
  ctx.arc(lx + 216 + 70 * ep, ly + 253, 5, 0, Math.PI * 2);
  ctx.fillStyle = "#7DD3FC";
  ctx.fill();

  // Photolysis H2O -> O2 bubbles rising
  ctx.font = "700 15px JetBrains Mono, monospace";
  ctx.fillStyle = "#38BDF8";
  ctx.fillText("2 H2O  ->  4 H+  +  4 e-  +  O2 ^", lx + 42, ly + 332);
  for (let o = 0; o < 4; o++) {{
    const op = ((t * 0.55) + o * 0.25) % 1.0;
    const ox = lx + 355 + Math.sin(o * 2.1) * 26;
    const oy = ly + 352 - op * 140;
    ctx.beginPath();
    ctx.arc(ox, oy, 7, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(56, 189, 248, ${{0.9 - op * 0.7}})`;
    ctx.fill();
  }}
  ctx.restore();

  // Right Chamber: Stroma Calvin Cycle
  const rightP = rev(t, 0.85, 0.6);
  const rx = 726, ry = 160, rw = 490, rh = 410;
  ctx.save();
  ctx.globalAlpha = rightP;
  roundRect(ctx, rx, ry, rw, rh, 18);
  ctx.fillStyle = "rgba(32, 24, 14, 0.74)";
  ctx.fill();
  ctx.strokeStyle = "rgba(245, 158, 11, 0.45)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.font = "700 14px JetBrains Mono, monospace";
  ctx.fillStyle = "#FBBF24";
  ctx.fillText("CHAMBER 02 · FLUID STROMA", rx + 24, ry + 22);
  ctx.font = "700 24px Inter, sans-serif";
  ctx.fillStyle = "#F8F7F4";
  ctx.fillText("Calvin Cycle (C3 Carbon Fixation)", rx + 24, ry + 46);

  // Rotating Calvin ring
  const cx = rx + rw / 2;
  const cy = ry + 242;
  const rad = 104;
  ctx.strokeStyle = "rgba(245, 158, 11, 0.35)";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, rad, 0, Math.PI * 2);
  ctx.stroke();

  // Active sweeping arc synced to timeline clock
  const sweepA = -Math.PI / 2 + (t / DUR) * Math.PI * 2.2;
  ctx.strokeStyle = "#F59E0B";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, rad, sweepA, sweepA + 1.35);
  ctx.stroke();

  // 3 Calvin stages
  const stages = [
    {{ label: "1. Carboxylation (RuBisCO)", a: -Math.PI / 2 }},
    {{ label: "2. Reduction (Triose-P)", a: Math.PI / 6 }},
    {{ label: "3. Regeneration (RuBP)", a: 5 * Math.PI / 6 }},
  ];
  stages.forEach((st) => {{
    const sx = cx + Math.cos(st.a) * rad;
    const sy = cy + Math.sin(st.a) * rad;
    ctx.beginPath();
    ctx.arc(sx, sy, 9, 0, Math.PI * 2);
    ctx.fillStyle = "#FBBF24";
    ctx.fill();
    ctx.font = "600 13px Inter, sans-serif";
    ctx.fillStyle = "#F8F7F4";
    ctx.save();
    if (st.a === -Math.PI / 2) {{
      ctx.textAlign = "center";
      ctx.fillText(st.label, sx, sy - 30);
    }} else if (st.a < 1) {{
      ctx.textAlign = "center";
      ctx.fillText(st.label, sx - 12, sy + 20);
    }} else {{
      ctx.textAlign = "center";
      ctx.fillText(st.label, sx + 16, sy + 20);
    }}
    ctx.restore();
  }});

  // Center output: C6H12O6 Glucose
  const gluP = rev(t, Math.min(3.5, DUR * 0.45), 0.7);
  ctx.save();
  ctx.globalAlpha = gluP;
  ctx.font = "700 22px JetBrains Mono, monospace";
  ctx.fillStyle = "#34D399";
  ctx.textAlign = "center";
  ctx.fillText("C6H12O6", cx, cy - 16);
  ctx.font = "600 13px Inter, sans-serif";
  ctx.fillStyle = "rgba(244,242,236,0.85)";
  ctx.fillText("Glucose / Starch", cx, cy + 12);
  ctx.restore();
  ctx.restore();

  // Energy Carrier Bridge between Left & Right Chambers (ATP + NADPH -> and <- ADP + NADP+)
  const brP = rev(t, 1.35, 0.5);
  ctx.save();
  ctx.globalAlpha = brP;
  // Top bridge: ATP + NADPH
  ctx.strokeStyle = "#10B981";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(lx + lw, 286);
  ctx.lineTo(rx, 286);
  ctx.stroke();
  const f1 = (t * 0.75) % 1.0;
  ctx.beginPath();
  ctx.arc(lx + lw + (rx - (lx + lw)) * f1, 286, 7, 0, Math.PI * 2);
  ctx.fillStyle = "#34D399";
  ctx.fill();
  ctx.font = "700 14px JetBrains Mono, monospace";
  ctx.fillStyle = "#34D399";
  ctx.textAlign = "center";
  ctx.fillText("ATP + NADPH ->", (lx + lw + rx) / 2, 256);

  // Bottom return bridge: ADP + NADP+
  ctx.strokeStyle = "rgba(148, 163, 184, 0.65)";
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.moveTo(rx, 434);
  ctx.lineTo(lx + lw, 434);
  ctx.stroke();
  ctx.setLineDash([]);
  const f2 = (t * 0.65) % 1.0;
  ctx.beginPath();
  ctx.arc(rx - (rx - (lx + lw)) * f2, 434, 6, 0, Math.PI * 2);
  ctx.fillStyle = "#CBD5E1";
  ctx.fill();
  ctx.fillStyle = "#CBD5E1";
  ctx.fillText("<- ADP + NADP+", (lx + lw + rx) / 2, 446);
  ctx.restore();
}}

function drawGenericSystemDiagram(t) {{
  ctx.clearRect(0, 0, W, H);
  const ost = CFG.on_screen_text || {{}};
  const nodes = (CFG.asset_config && CFG.asset_config.flow_nodes) || [
    {{ title: "Inputs", detail: "Raw energy & parameters" }},
    {{ title: "Core Process", detail: "Primary transformation mechanism" }},
    {{ title: "Output", detail: "Measurable physical result" }},
  ];
  ctx.textBaseline = "top";
  ctx.font = "700 40px Inter, sans-serif";
  ctx.fillStyle = "#F8F7F4";
  ctx.fillText(ost.headline || CFG.title, 54, 86);

  const cardW = 320, cardH = 260, gap = 92;
  const startX = (W - (nodes.length * cardW + (nodes.length - 1) * gap)) / 2;
  const cy = 225;

  nodes.forEach((nd, i) => {{
    const p = rev(t, 0.35 + i * 0.55, 0.6);
    const x = startX + i * (cardW + gap);
    ctx.save();
    ctx.globalAlpha = p;
    roundRect(ctx, x, cy + (1 - p) * 20, cardW, cardH, 16);
    ctx.fillStyle = "rgba(16, 23, 33, 0.90)";
    ctx.fill();
    ctx.strokeStyle = i === 1 ? ACCENT : "rgba(244,242,236,0.16)";
    ctx.lineWidth = i === 1 ? 2.5 : 1.5;
    ctx.stroke();

    ctx.font = "700 13px JetBrains Mono, monospace";
    ctx.fillStyle = ACCENT;
    ctx.fillText(`STAGE 0${{i + 1}}`, x + 24, cy + 24 + (1 - p) * 20);
    ctx.font = "700 24px Inter, sans-serif";
    ctx.fillStyle = "#F8F7F4";
    ctx.fillText(String(nd.title), x + 24, cy + 52 + (1 - p) * 20);
    ctx.font = "400 16px Inter, sans-serif";
    ctx.fillStyle = "rgba(244,242,236,0.78)";
    wrapText(ctx, String(nd.detail), x + 24, cy + 102 + (1 - p) * 20, cardW - 48, 25, 5);
    ctx.restore();

    if (i < nodes.length - 1) {{
      const ax0 = x + cardW + 8;
      const ax1 = x + cardW + gap - 8;
      const ay = cy + cardH / 2;
      ctx.strokeStyle = ACCENT;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ax0, ay);
      ctx.lineTo(ax1, ay);
      ctx.stroke();
      const fp = (t * 0.8 + i * 0.3) % 1.0;
      ctx.beginPath();
      ctx.arc(ax0 + (ax1 - ax0) * fp, ay, 6, 0, Math.PI * 2);
      ctx.fillStyle = "#F8F7F4";
      ctx.fill();
    }}
  }});
}}

/* --------------------- FORMAT 4: DATA VISUALISATION --------------------- */
function drawDataVisualisation(t) {{
  ctx.clearRect(0, 0, W, H);
  const ost = CFG.on_screen_text || {{}};
  const ds = (CFG.asset_config && CFG.asset_config.chart_dataset) || {{
    x_label: "Wavelength (nm)",
    y_label: "Relative Rate (%)",
    wavelengths: [400, 430, 455, 500, 550, 600, 640, 665, 700],
    series: [
      {{ name: "Chlorophyll a", color: "#10B981", values: [38, 95, 42, 12, 6, 15, 48, 92, 14] }},
      {{ name: "Action Spectrum", color: "#F59E0B", values: [48, 92, 86, 44, 22, 34, 78, 90, 18] }},
    ],
  }};

  ctx.textBaseline = "top";
  ctx.font = "700 38px Inter, sans-serif";
  ctx.fillStyle = "#F8F7F4";
  ctx.fillText(ost.headline || CFG.title, 54, 82);
  ctx.font = "400 18px Inter, sans-serif";
  ctx.fillStyle = "rgba(244,242,236,0.72)";
  ctx.fillText(ost.subtitle || "", 54, 130);

  const gx = 120, gy = 204, gw = W - 200, gh = 326;
  // Chart container
  roundRect(ctx, gx - 24, gy - 44, gw + 48, gh + 110, 16);
  ctx.fillStyle = "rgba(14, 20, 28, 0.88)";
  ctx.fill();
  ctx.strokeStyle = "rgba(244,242,236,0.12)";
  ctx.lineWidth = 1;
  ctx.stroke();

  // Horizontal gridlines
  for (let i = 0; i <= 4; i++) {{
    const y = gy + gh - (gh * i) / 4;
    ctx.strokeStyle = "rgba(244,242,236,0.08)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(gx, y);
    ctx.lineTo(gx + gw, y);
    ctx.stroke();
    ctx.font = "500 12px JetBrains Mono, monospace";
    ctx.fillStyle = "rgba(244,242,236,0.55)";
    ctx.fillText(`${{i * 25}}%`, gx - 48, y - 6);
  }}

  // Visible spectrum bar along X axis (400-700nm)
  const specGrad = ctx.createLinearGradient(gx, 0, gx + gw, 0);
  specGrad.addColorStop(0.0, "#6D28D9");
  specGrad.addColorStop(0.18, "#2563EB");
  specGrad.addColorStop(0.36, "#06B6D4");
  specGrad.addColorStop(0.50, "#10B981");
  specGrad.addColorStop(0.68, "#EAB308");
  specGrad.addColorStop(0.84, "#F97316");
  specGrad.addColorStop(1.0, "#DC2626");
  roundRect(ctx, gx, gy + gh + 10, gw, 12, 6);
  ctx.fillStyle = specGrad;
  ctx.fill();

  const xs = ds.wavelengths || [];
  const minX = xs[0] || 400;
  const maxX = xs[xs.length - 1] || 700;
  const toX = (val) => gx + ((val - minX) / Math.max(1, maxX - minX)) * gw;
  const toY = (val) => gy + gh - (clamp01(val / 100) * gh);

  xs.forEach((wl) => {{
    ctx.font = "500 12px JetBrains Mono, monospace";
    ctx.fillStyle = "rgba(244,242,236,0.65)";
    ctx.fillText(`${{wl}}nm`, toX(wl) - 18, gy + gh + 28);
  }});

  // Progressive curve drawing
  (ds.series || []).forEach((ser, si) => {{
    const drawP = easeInOut3(clamp01((t - (0.35 + si * 0.55)) / Math.max(1.6, DUR * 0.45)));
    const vals = ser.values || [];
    if (!vals.length || drawP <= 0.01) return;

    ctx.save();
    ctx.beginPath();
    ctx.rect(gx, gy - 10, gw * drawP, gh + 20);
    ctx.clip();

    ctx.beginPath();
    vals.forEach((v, idx) => {{
      const px = toX(xs[idx]);
      const py = toY(v);
      if (idx === 0) ctx.moveTo(px, py);
      else {{
        const prevX = toX(xs[idx - 1]);
        const prevY = toY(vals[idx - 1]);
        const midX = (prevX + px) / 2;
        ctx.bezierCurveTo(midX, prevY, midX, py, px, py);
      }}
    }});
    ctx.strokeStyle = ser.color || ACCENT;
    ctx.lineWidth = si === 2 ? 3 : 4;
    if (si === 2) ctx.setLineDash([8, 6]);
    ctx.stroke();
    ctx.restore();

    // Legend pill placed cleanly in dedicated top header bar above the plot curves
    const legX = gx + 10 + si * 245;
    ctx.fillStyle = ser.color || ACCENT;
    roundRect(ctx, legX, gy - 32, 13, 13, 4);
    ctx.fill();
    ctx.font = "600 13px Inter, sans-serif";
    ctx.fillStyle = "#F8F7F4";
    ctx.fillText(ser.name, legX + 20, gy - 33);
  }});

  // Peak annotations locking in cleanly
  const pins = [
    {{ wl: 430, val: 95, label: "Blue Peak (430 nm)", color: "#38BDF8", at: 1.5 }},
    {{ wl: 550, val: 14, label: "Green Reflected (~550 nm)", color: "#34D399", at: 2.3 }},
    {{ wl: 665, val: 92, label: "Red Peak (665 nm)", color: "#F43F5E", at: 2.9 }},
  ];
  pins.forEach((pin) => {{
    const pp = rev(t, Math.min(pin.at, DUR * 0.55), 0.45);
    if (pp <= 0.01) return;
    const px = toX(pin.wl);
    const py = toY(pin.val);
    ctx.save();
    ctx.globalAlpha = pp;
    ctx.beginPath();
    ctx.arc(px, py, 7, 0, Math.PI * 2);
    ctx.fillStyle = pin.color;
    ctx.fill();
    const lw = ctx.measureText(pin.label).width + 24;
    const lx = Math.max(gx + 10, Math.min(gx + gw - lw - 10, px - lw / 2));
    const ly = pin.val > 50 ? py - 38 : py - 46;
    roundRect(ctx, lx, ly, lw, 28, 8);
    ctx.fillStyle = "rgba(9,12,16,0.92)";
    ctx.fill();
    ctx.strokeStyle = pin.color;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.font = "600 12px JetBrains Mono, monospace";
    ctx.fillStyle = "#F8F7F4";
    ctx.fillText(pin.label, lx + 12, ly + 7);
    ctx.restore();
  }});
}}

/* --------------------- FORMAT 5: ARCHIVAL / MOTION GRAPHICS --------------------- */
function drawMotionGraphicsOrPlate(t) {{
  ctx.clearRect(0, 0, W, H);
  const ost = CFG.on_screen_text || {{}};
  const takeaways = ost.takeaways || (CFG.textbook_note && CFG.textbook_note.summary ? [CFG.textbook_note.summary] : []);

  if (plateImg) {{
    const zoom = 1.02 + 0.08 * easeInOut3(t / DUR);
    const dw = W * zoom, dh = H * zoom;
    ctx.save();
    ctx.globalAlpha = 0.48;
    ctx.drawImage(plateImg, -(dw - W) / 2, -(dh - H) / 2, dw, dh);
    ctx.restore();
    const sc = ctx.createLinearGradient(0, 0, 0, H);
    sc.addColorStop(0, "rgba(9,12,16,0.78)");
    sc.addColorStop(0.55, "rgba(9,12,16,0.45)");
    sc.addColorStop(1, "rgba(9,12,16,0.92)");
    ctx.fillStyle = sc;
    ctx.fillRect(0, 0, W, H);
  }}

  const hp = rev(t, 0.15, 0.55);
  ctx.save();
  ctx.globalAlpha = hp;
  ctx.textBaseline = "top";
  ctx.font = "700 46px Inter, sans-serif";
  ctx.fillStyle = "#F8F7F4";
  ctx.fillText(ost.headline || CFG.title, 64, 110 + (1 - hp) * 18);
  ctx.font = "400 22px Inter, sans-serif";
  ctx.fillStyle = "rgba(244,242,236,0.78)";
  ctx.fillText(ost.subtitle || "", 64, 170 + (1 - hp) * 18);
  ctx.restore();

  takeaways.slice(0, 3).forEach((tk, i) => {{
    const tp = rev(t, 0.7 + i * 0.45, 0.55);
    const y = 248 + i * 114;
    ctx.save();
    ctx.globalAlpha = tp;
    roundRect(ctx, 64 + (1 - tp) * 32, y, W - 128, 94, 14);
    ctx.fillStyle = "rgba(15, 22, 31, 0.88)";
    ctx.fill();
    ctx.strokeStyle = i === 0 ? ACCENT : "rgba(244,242,236,0.14)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.font = "700 13px JetBrains Mono, monospace";
    ctx.fillStyle = ACCENT;
    ctx.fillText(`0${{i + 1}}`, 90 + (1 - tp) * 32, y + 20);
    ctx.font = "500 19px Inter, sans-serif";
    ctx.fillStyle = "#F8F7F4";
    wrapText(ctx, String(tk), 132 + (1 - tp) * 32, y + 18, W - 220, 27, 2);
    ctx.restore();
  }});
}}

/* --------------------- FORMAT 6: BLENDER 3D EDITORIAL HUD --------------------- */
function setupBlenderOverlayDom() {{
  const ost = CFG.on_screen_text || {{}};
  const callouts = ost.callouts || [];
  overlay.innerHTML = `
    <div class="blender-hud-left" id="b-hud">
      <div style="font-size:28px;font-weight:700;line-height:1.18;color:#F8F7F4;margin-bottom:6px;">${{(ost.headline || CFG.title).replace(/</g, "&lt;")}}</div>
      <div style="font-size:14px;color:rgba(244,242,236,0.78);line-height:1.45;">${{(ost.subtitle || "").replace(/</g, "&lt;")}}</div>
    </div>
    <div class="blender-callouts" id="b-callouts">
      ${{callouts.slice(0, 4).map((c, idx) => `
        <div class="callout-card" data-idx="${{idx}}" style="opacity:0;transform:translateX(24px);">
          <span class="callout-idx">0${{idx + 1}}</span>
          <span>${{String(c).replace(/</g, "&lt;")}}</span>
        </div>
      `).join("")}}
    </div>
  `;
}}

async function setBlenderFrameForTime(t) {{
  const bFrames = CFG.blender_frames || [];
  if (!bFrames.length) return;
  const exact = clamp01(t / DUR) * (bFrames.length - 1);
  const idx = Math.floor(exact);
  const nextIdx = Math.min(bFrames.length - 1, idx + 1);
  const frac = exact - idx;

  const src = bFrames[idx];
  if (blenderImg.dataset.cur !== src) {{
    blenderImg.dataset.cur = src;
    await new Promise((resolve) => {{
      blenderImg.onload = () => resolve();
      blenderImg.onerror = () => resolve();
      blenderImg.src = src;
    }});
  }}
  blenderImg.style.display = "block";

  if (nextIdx !== idx && frac > 0.02) {{
    const nextSrc = bFrames[nextIdx];
    if (blenderImgNext.dataset.cur !== nextSrc) {{
      blenderImgNext.dataset.cur = nextSrc;
      await new Promise((resolve) => {{
        blenderImgNext.onload = () => resolve();
        blenderImgNext.onerror = () => resolve();
        blenderImgNext.src = nextSrc;
      }});
    }}
    blenderImgNext.style.display = "block";
    blenderImgNext.style.opacity = String(frac);
  }} else {{
    blenderImgNext.style.display = "none";
    blenderImgNext.style.opacity = "0";
  }}
  const hud = document.getElementById("b-hud");
  if (hud) {{
    const hp = rev(t, 0.2, 0.55);
    hud.style.opacity = String(hp);
    hud.style.transform = `translateY(${{(1 - hp) * 14}}px)`;
  }}
  document.querySelectorAll("#b-callouts .callout-card").forEach((el, idx) => {{
    const cp = rev(t, 0.8 + idx * 0.65, 0.5);
    el.style.opacity = String(cp);
    el.style.transform = `translateX(${{(1 - cp) * 24}}px)`;
  }});
}}

window.__DOC_SET_TIME__ = async (t, frameIdx) => {{
  progressEl.style.width = `${{clamp01(t / DUR) * 100}}%`;
  updateCaptions(t);

  if (CFG.visual_format === "blender_3d" && (CFG.blender_frames || []).length > 0) {{
    ctx.clearRect(0, 0, W, H);
    await setBlenderFrameForTime(t);
    return;
  }}

  if (CFG.visual_format === "animated_typography") {{
    drawAnimatedTypography(t);
  }} else if (CFG.visual_format === "map_timeline") {{
    drawMapTimeline(t);
  }} else if (CFG.visual_format === "scientific_diagram") {{
    if (CFG.asset_config && CFG.asset_config.diagram_type === "photosynthesis_two_stage_circuit") {{
      drawPhotosynthesisCircuit(t);
    }} else {{
      drawGenericSystemDiagram(t);
    }}
  }} else if (CFG.visual_format === "data_visualisation") {{
    drawDataVisualisation(t);
  }} else {{
    drawMotionGraphicsOrPlate(t);
  }}
}};

(async () => {{
  if (plateUrl) {{
    plateImg = await loadImage(plateUrl);
  }}
  if (CFG.visual_format === "blender_3d" && (CFG.blender_frames || []).length > 0) {{
    setupBlenderOverlayDom();
  }}
  await window.__DOC_SET_TIME__(0, 0);
  window.__DOC_READY__ = true;
}})();
</script>
</body>
</html>
"""


def render_web_documentary_scene(
    *,
    scene_data: Dict[str, Any],
    width: int,
    height: int,
    fps: int,
    duration_ms: int,
    scene_work_dir: Path,
    blender_frame_files: List[str] | None = None,
    timeout_sec: int = 240,
) -> Dict[str, Any]:
    """Render deterministic PNG frames for a documentary scene via Playwright Chromium."""
    node_bin = find_node_executable()
    if not node_bin:
        raise RuntimeError("Node.js executable not found; cannot launch Chromium motion graphics renderer.")

    scene_work_dir.mkdir(parents=True, exist_ok=True)
    frames_dir = scene_work_dir / "frames"
    frames_dir.mkdir(parents=True, exist_ok=True)
    # Clean any stale frames before re-render
    for old in frames_dir.glob("frame_*.png"):
        old.unlink(missing_ok=True)

    # Map Blender frame paths relative to scene_work_dir so HTTP server serves them cleanly
    rel_blender_frames: List[str] = []
    for bf in blender_frame_files or []:
        p = Path(bf)
        try:
            rel_blender_frames.append(p.relative_to(scene_work_dir).as_posix())
        except ValueError:
            # Copy or reference via relative symlink fallback
            rel_blender_frames.append(p.name)

    total_frames = max(12, int(round((duration_ms / 1000.0) * fps)))
    payload = {
        "width": width,
        "height": height,
        "fps": fps,
        "duration_ms": duration_ms,
        "title": scene_data.get("title", ""),
        "visual_format": scene_data.get("visual_format", "motion_graphics"),
        "on_screen_text": scene_data.get("on_screen_text_json") or {},
        "asset_config": scene_data.get("asset_config_json") or {},
        "textbook_note": scene_data.get("textbook_note_json") or {},
        "word_timings": scene_data.get("word_timings") or [],
        "blender_frames": rel_blender_frames,
    }

    html_path = scene_work_dir / "scene.html"
    html_path.write_text(_build_scene_html(payload), encoding="utf-8")

    cfg = {
        "htmlFile": str(html_path),
        "sceneDir": str(scene_work_dir),
        "publicDir": str(WEB_PUBLIC_DIR),
        "outputDir": str(frames_dir),
        "width": width,
        "height": height,
        "fps": fps,
        "totalFrames": total_frames,
    }
    with tempfile.NamedTemporaryFile(mode="w", suffix=".json", delete=False, encoding="utf-8") as tf:
        json.dump(cfg, tf)
        cfg_path = Path(tf.name)

    try:
        proc = subprocess.run(
            [node_bin, str(NODE_RENDER_SCRIPT), str(cfg_path)],
            capture_output=True,
            text=True,
            timeout=timeout_sec,
        )
        if proc.returncode != 0:
            err = (proc.stderr or proc.stdout or "")[-1200:]
            raise RuntimeError(f"Chromium scene render failed (exit {proc.returncode}): {err}")

        rendered = sorted(frames_dir.glob("frame_*.png"))
        if len(rendered) < total_frames:
            raise RuntimeError(f"Chromium rendered {len(rendered)}/{total_frames} frames.")

        # Save mid-scene preview frame for studio inspector
        mid_frame = rendered[len(rendered) // 2]
        return {
            "engine": "blender_5_eevee+chromium_hud" if rel_blender_frames else "chromium_editorial_canvas",
            "frames_dir": str(frames_dir),
            "frame_count": len(rendered),
            "preview_frame_path": str(mid_frame),
            "frames": [str(f) for f in rendered],
        }
    finally:
        cfg_path.unlink(missing_ok=True)
