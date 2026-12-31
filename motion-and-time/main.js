// Main entry for "Motion & Time" (NCERT Class 7 Physics — Blueprint + Line-Art Cutaway)
// Exposes window.DUR, window.EV, window.TEXTS(t), window.render(t), window.READY

import { clamp, seg, eo } from '/core/lib.js';
import { makePaper } from './paper.js';
import { W, H, SHEET, inkC, fxC, ovC, ov, proj, FONT, setCam, clear } from './draw.js';
import { DUR, SUBS, getCam, getOblique, getCutawayOpen, buildEvents } from './timeline.js';
import { drawBlueprint, collectBlueprintTexts } from './blueprint_scene.js';
import { drawCutawayPlate, collectCutawayTexts } from './cutaway_scene.js';

const canvas = document.getElementById('c');
const composite = makePaper(canvas, W, H);
const NO_SUB = new URLSearchParams(location.search).has('nosub');

window.DUR = DUR;
window.EV = buildEvents();

// Report all visible on-screen non-subtitle labels for readcheck.mjs
window.TEXTS = (t) => {
  const out = [];
  const cutOpen = getCutawayOpen(t);
  setCam(getCam(t));
  if (cutOpen < 0.85) collectBlueprintTexts(t, out);
  if (cutOpen > 0.15) collectCutawayTexts(t, out);
  return out;
};

// Render Blueprint drawing-note subtitle OR Line-Art Cutaway paper-plate subtitle
function drawSubtitles(t, cutOpen) {
  if (NO_SUB) return;
  for (const s of SUBS) {
    if (t < s.t0 || t > s.t1) continue;
    const uIn = eo(seg(t, s.t0, s.t0 + 0.34));
    const uOut = 1 - eo(seg(t, s.t1 - 0.18, s.t1));
    const alpha = clamp(Math.min(uIn * 3, uOut), 0, 1);

    if (s.mode === 'cut' || cutOpen > 0.5) {
      drawCutawaySub(s.text, uIn, alpha);
    } else {
      drawBlueprintSub(s.id, s.text, s.pos || [100, 96], uIn, alpha);
    }
    break;
  }
}

// Blueprint style subtitle: translucent cyanotype note box with double white rules & NOTE/n cell
function drawBlueprintSub(id, text, pos, uIn, alpha) {
  ov.save();
  ov.globalAlpha = alpha;
  const maxW = 820;
  ov.font = `400 34px ${FONT.hand}`;
  const lines = wrapCanvas(ov, text, maxW - 120);
  const lh = 44;
  const boxW = Math.min(maxW, Math.max(...lines.map(l => ov.measureText(l).width)) + 150);
  const boxH = Math.max(92, lines.length * lh + 32);
  const x = clamp(pos[0], 54, W - boxW - 54);
  const y = clamp(pos[1], 48, H - boxH - 48);

  // Translucent dark Prussian backing
  ov.fillStyle = 'rgba(11, 27, 62, 0.78)';
  ov.fillRect(x, y, boxW, boxH);
  // Double crisp white technical rules
  ov.strokeStyle = 'rgba(231, 240, 249, 0.94)';
  ov.lineWidth = 1.6;
  ov.strokeRect(x, y, boxW, boxH);
  ov.lineWidth = 0.9;
  ov.strokeRect(x + 5, y + 5, boxW - 10, boxH - 10);
  // Left NOTE / nn cell
  ov.beginPath();
  ov.moveTo(x + 92, y + 5);
  ov.lineTo(x + 92, y + boxH - 5);
  ov.stroke();
  // Small leader tick at bottom-left
  ov.beginPath();
  ov.moveTo(x, y + boxH);
  ov.lineTo(x - 16, y + boxH + 16);
  ov.stroke();

  ov.fillStyle = 'rgba(231, 240, 249, 0.85)';
  ov.textAlign = 'center';
  ov.textBaseline = 'middle';
  ov.font = `700 13px ${FONT.tech}`;
  ov.fillText('NOTE', x + 48, y + boxH * 0.36);
  ov.font = `700 24px ${FONT.mono}`;
  ov.fillText(id, x + 48, y + boxH * 0.66);

  // Text written left-to-right
  ov.save();
  ov.beginPath();
  ov.rect(x + 104, y + 8, (boxW - 114) * uIn, boxH - 16);
  ov.clip();
  ov.fillStyle = '#EEF5FC';
  ov.font = `400 34px ${FONT.hand}`;
  ov.textAlign = 'left';
  ov.textBaseline = 'alphabetic';
  const startY = y + (boxH - lines.length * lh) / 2 + 32;
  for (let i = 0; i < lines.length; i++) {
    ov.fillText(lines[i], x + 112, startY + i * lh);
  }
  ov.restore();
  ov.restore();
}

// Line-Art Cutaway style subtitle: warm paper plate bottom-left with thin black left rule
function drawCutawaySub(text, uIn, alpha) {
  ov.save();
  ov.globalAlpha = alpha;
  const x = 86, y = 948;
  ov.font = `600 28px ${FONT.sans}`;
  const tw = ov.measureText(text).width;
  const padX = 24, boxH = 66;
  const boxW = Math.min(1560, tw + padX * 2 + 16);

  // Warm paper plate so subtitle never collides with grid or edges
  ov.fillStyle = 'rgba(246, 245, 240, 0.94)';
  ov.fillRect(x, y, boxW, boxH);
  // Crisp left ink rule
  ov.fillStyle = '#141414';
  ov.fillRect(x, y, 4, boxH);

  // Plotter left-to-right text reveal
  ov.save();
  ov.beginPath();
  ov.rect(x + 8, y, (boxW - 12) * uIn, boxH);
  ov.clip();
  ov.fillStyle = '#141414';
  ov.textAlign = 'left';
  ov.textBaseline = 'middle';
  ov.fillText(text, x + 22, y + boxH / 2 + 1);
  ov.restore();
  ov.restore();
}

function wrapCanvas(ctx, str, maxW) {
  const words = str.split(' ');
  const out = [];
  let cur = '';
  for (const w of words) {
    const test = (cur + ' ' + w).trim();
    if (ctx.measureText(test).width > maxW && cur) {
      out.push(cur);
      cur = w;
    } else cur = test;
  }
  if (cur) out.push(cur);
  return out;
}

window.render = (t) => {
  t = clamp(t, 0, DUR);
  clear();
  const c = getCam(t);
  setCam(c);
  proj.k = getOblique(t);

  const cutOpen = getCutawayOpen(t);

  // Render cyanotype Blueprint sheet (skip heavy drawing only when cutaway completely occludes it)
  if (cutOpen < 0.999) {
    drawBlueprint(t, cutOpen);
  }

  // Render Line-Art Cutaway plate onto overlay canvas during Act II
  if (cutOpen > 0.001) {
    drawCutawayPlate(t, cutOpen);
  }

  // Render styled subtitles on top
  drawSubtitles(t, cutOpen);

  // Final WebGL2 cyanotype + overlay composite
  const fade = t < 0.25 ? 1 - eo(t / 0.25) : t > DUR - 0.35 ? eo((t - (DUR - 0.35)) / 0.35) : 0;
  composite(inkC, fxC, ovC, { sheet: SHEET, cam: c, seed: 13, fade });
};

// Wait for all self-hosted OFL fonts before signalling READY
document.fonts.ready.then(() => {
  window.render(0);
  window.READY = true;
});
