// Line-Art Cutaway Inspection Plate renderer for "Motion & Time" (Act II: t = 15.8 - 36.7 s)
// Warm white paper #F6F5F0 with 40 px faint grid & 200 px crosses,
// 3-tier black ink hierarchy (#141414 silhouette 2.7px / #2D2C2A occlusion 1.7px / #6B6964 crease 1.0px),
// 45-deg material-coded cross-section hatching, world-anchored straight leaders (IBM Plex Sans/Mono),
// single vermilion accent (#FF4D1A) strictly for the active periodic-motion & speed-measurement path,
// plus a 2.4x Circular Magnifier Cross-Section of the odometer worm-gear drum.

import { clamp, lerp, seg, ss, eio, eo } from '/core/lib.js';
import { W, H, ov, FONT, TAU } from './draw.js';

const PAPER = '#F6F5F0';
const INK = '#141414';
const OCC = '#2D2C2A';
const CREASE = '#6B6964';
const GRAPHITE = '#5A5955';
const ACCENT = '#FF4D1A';

const G0 = '#FBFBF9';
const G1 = '#EDEDEA';
const G2 = '#DCDCD8';
const G3 = '#BCBCB8';
const G4 = '#4A4A49';

export function collectCutawayTexts(t, out) {
  if (t < 16.4 || t > 35.9) return;
  const add = (id, text, x0, y0, x1, y1, pass = false) => out.push({ id, text, x0, y0, x1, y1, pass });
  if (t >= 16.8 && t < 25.0) {
    add('cut_h1', 'PERIODIC TIMEKEEPING', 86, 150, 560, 290);
    add('cut_l1', 'PENDULUM CRUTCH', 690, 210, 930, 260);
    add('cut_l2', '12-TOOTH ESCAPE WHEEL', 1320, 410, 1690, 460);
  }
  if (t >= 22.0 && t < 25.0) {
    add('cut_ruler', '1 s  2 s  3 s  4 s', 740, 770, 1540, 825);
  }
  if (t >= 26.2 && t < 35.7) {
    add('cut_h2', 'SPEED = DISTANCE / TIME', 86, 150, 560, 320);
    add('cut_spd', 'SPEEDOMETER  72 km/h', 620, 185, 960, 240);
    add('cut_odo', 'ODOMETER  00142.9 km', 1120, 680, 1460, 740);
  }
  if (t >= 31.2 && t < 35.7) {
    add('cut_mag', '2.4x ODOMETER DRUM', 1390, 520, 1770, 565);
  }
}

export function drawCutawayPlate(t, open) {
  if (open <= 0.001) return;

  // Section-plane reveal geometry: slides & expands smoothly from left/centre section line
  const pan = eio(seg(t, 24.8, 26.3)); // 0 = Escapement view, 1 = Speedometer & Odometer view
  const clipW = Math.round(W * open);

  ov.save();

  // Subtle physical shadow cast by the vellum cutaway plate onto the blueprint sheet behind it
  if (open < 0.995) {
    ov.save();
    ov.fillStyle = 'rgba(6, 14, 30, 0.42)';
    ov.fillRect(clipW, 0, 28, H);
    ov.restore();
  }

  // Clip to the open cutaway plate area
  ov.beginPath();
  ov.rect(0, 0, clipW, H);
  ov.clip();

  // 1. Warm white technical paper with fixed 40 px grid (4% ink) and 200 px crosses (NEVER moves)
  drawCutawayPaper(ov);

  // Subtle red section-edge indicator on the sweeping reveal front
  if (open < 0.995) {
    ov.strokeStyle = ACCENT;
    ov.lineWidth = 3;
    ov.beginPath();
    ov.moveTo(clipW - 1.5, 0);
    ov.lineTo(clipW - 1.5, H);
    ov.stroke();
  }

  // 2. Top-left small engineering sheet header (mono, graphite)
  ov.fillStyle = GRAPHITE;
  ov.font = `500 13px ${FONT.mono}`;
  ov.textAlign = 'left';
  ov.textBaseline = 'alphabetic';
  ov.letterSpacing = '2.2px';
  ov.fillText('SECTION A–A  ·  LINE-ART CUTAWAY  ·  NCERT CLASS VII PHYSICS', 86, 62);
  ov.letterSpacing = '0px';
  ov.strokeStyle = 'rgba(20,20,20,0.22)';
  ov.lineWidth = 1;
  ov.beginPath();
  ov.moveTo(86, 76);
  ov.lineTo(1834, 76);
  ov.stroke();

  // 3. Mechanism world pans laterally left-to-right from Escapement (pan=0) -> Speedometer/Odometer (pan=1)
  const worldShiftX = -pan * 1580;

  ov.save();
  ov.translate(worldShiftX, 0);

  // Connecting horizontal drive shaft between Escapement and Speedometer (continuous path!)
  drawCouplingShaft(ov, t);

  // Mechanism A: Clockwork Escapement (centred around x = 1140, y = 465)
  if (pan < 0.98) {
    drawEscapementCutaway(ov, t, 1 - clamp((pan - 0.15) / 0.55, 0, 1));
  }

  // Mechanism B: Speedometer & Odometer Cutaway (centred around x = 1580 + 1050 = 2630)
  if (pan > 0.02) {
    drawSpeedometerCutaway(ov, t, clamp(pan / 0.85, 0, 1));
  }

  ov.restore();

  // 4. Screen-space left-column statements (rhyme in same x = 86 column!)
  if (pan < 0.55) {
    const a = 1 - clamp((pan - 0.1) / 0.4, 0, 1);
    drawLeftStatement(ov, t, 16.5, ['PERIODIC', 'TIMEKEEPING'], 0, 'T = 2.0 s  ·  12-TOOTH ESCAPEMENT', a);
  }
  if (pan > 0.45) {
    const a = clamp((pan - 0.45) / 0.45, 0, 1);
    drawLeftStatement(ov, t, 26.0, ['SPEED =', 'DISTANCE', '÷ TIME'], 1, '200 m ÷ 10 s  =  20 m/s  =  72 km/h', a);
  }

  // 5. Circular 2.4x Magnifier Cross-Section inset (t = 30.8–36.0 s, upper right)
  const magU = t < 35.4 ? eo(seg(t, 30.8, 31.5)) : 1 - eio(seg(t, 35.4, 35.9));
  if (magU > 0.01 && pan > 0.85) {
    drawOdometerMagnifier(ov, t, magU);
  }

  ov.restore();
}

function drawCutawayPaper(ctx) {
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  // 40 px grid at ~4.5% ink
  ctx.strokeStyle = 'rgba(20, 20, 20, 0.045)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 40; x < W; x += 40) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, H); }
  for (let y = 40; y < H; y += 40) { ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); }
  ctx.stroke();
  // Small registration crosses every 200 px
  ctx.strokeStyle = 'rgba(20, 20, 20, 0.16)';
  ctx.beginPath();
  for (let x = 200; x < W; x += 200) {
    for (let y = 200; y < H; y += 200) {
      ctx.moveTo(x - 5, y + 0.5); ctx.lineTo(x + 6, y + 0.5);
      ctx.moveTo(x + 0.5, y - 5); ctx.lineTo(x + 0.5, y + 6);
    }
  }
  ctx.stroke();
}

function drawLeftStatement(ctx, t, tStart, lines, accentIdx, spec, alpha) {
  if (alpha <= 0.01) return;
  const u = eo(seg(t, tStart, tStart + 0.65));
  if (u <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  const x = 86;
  let y = 188;
  ctx.font = `600 54px ${FONT.sans}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  for (let i = 0; i < lines.length; i++) {
    const lu = clamp((u * lines.length) - i * 0.75, 0, 1);
    if (lu > 0) {
      const w = ctx.measureText(lines[i]).width + 12;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x - 2, y - 56, w * lu, 74);
      ctx.clip();
      ctx.fillStyle = i === accentIdx ? ACCENT : INK;
      ctx.fillText(lines[i], x, y);
      ctx.restore();
    }
    y += 66;
  }
  // Thin hairline + mono spec
  const uSpec = eo(seg(t, tStart + 0.45, tStart + 1.0));
  if (uSpec > 0) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y - 34);
    ctx.lineTo(x + 360 * uSpec, y - 34);
    ctx.stroke();
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y - 22, 460 * uSpec, 36);
    ctx.clip();
    ctx.fillStyle = GRAPHITE;
    ctx.font = `500 16px ${FONT.mono}`;
    ctx.fillText(spec, x, y - 2);
    ctx.restore();
  }
  ctx.restore();
}

// 45-degree technical cross-section hatching helper
function hatchRect(ctx, x, y, w, h, spacing = 10, color = 'rgba(20,20,20,0.28)', lineW = 1.0, angle = Math.PI / 4) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineW;
  const diag = Math.hypot(w, h) + spacing;
  const cx = x + w / 2, cy = y + h / 2;
  const c = Math.cos(angle), s = Math.sin(angle);
  ctx.beginPath();
  for (let d = -diag; d <= diag; d += spacing) {
    ctx.moveTo(cx - s * d - c * diag, cy + c * d - s * diag);
    ctx.lineTo(cx - s * d + c * diag, cy + c * d + s * diag);
  }
  ctx.stroke();
  ctx.restore();
}

// World-anchored straight technical leader with anchor dot, uppercase name, optional mono spec
function leaderTag(ctx, ax, ay, bx, by, name, spec, u, accent = false, align = 'left') {
  if (u <= 0.01) return;
  const uLine = clamp(u * 1.8, 0, 1);
  const uText = clamp((u - 0.35) / 0.65, 0, 1);
  const col = accent ? ACCENT : INK;

  // Elbow path: anchor -> bend -> horizontal shelf
  const shelf = align === 'left' ? 185 : -185;
  const ex = bx + shelf * uLine;

  ctx.save();
  // Anchor dot
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.arc(ax, ay, 4.2, 0, TAU);
  ctx.fill();
  // Leader stroke
  ctx.strokeStyle = col;
  ctx.lineWidth = accent ? 1.8 : 1.4;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(lerp(ax, bx, uLine), lerp(ay, by, uLine));
  if (uLine > 0.55) {
    const shU = clamp((uLine - 0.55) / 0.45, 0, 1);
    ctx.lineTo(bx + shelf * shU, by);
  }
  ctx.stroke();

  if (uText > 0.01) {
    const tx = align === 'left' ? bx + 8 : bx - 8;
    ctx.font = `600 20px ${FONT.sans}`;
    ctx.letterSpacing = '1.2px';
    const tw = Math.max(ctx.measureText(name).width, spec ? spec.length * 10 : 0) + 24;
    ctx.save();
    ctx.beginPath();
    if (align === 'left') ctx.rect(tx - 4, by - 30, tw * uText, 64);
    else ctx.rect(tx - tw * uText + 4, by - 30, tw * uText, 64);
    ctx.clip();
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = col;
    ctx.fillText(name, tx, by - 8);
    if (spec) {
      ctx.letterSpacing = '0px';
      ctx.font = `500 15px ${FONT.mono}`;
      ctx.fillStyle = GRAPHITE;
      ctx.fillText(spec, tx, by + 18);
    }
    ctx.restore();
    ctx.letterSpacing = '0px';
  }
  ctx.restore();
}

function drawCouplingShaft(ctx, t) {
  const y = 470;
  const x0 = 1140, x1 = 2360;
  // Steel casing tube
  ctx.fillStyle = G1;
  ctx.fillRect(x0, y - 18, x1 - x0, 36);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x0, y - 18); ctx.lineTo(x1, y - 18);
  ctx.moveTo(x0, y + 18); ctx.lineTo(x1, y + 18);
  ctx.stroke();

  // Inner shaft
  ctx.fillStyle = G2;
  ctx.fillRect(x0, y - 8, x1 - x0, 16);
  ctx.strokeStyle = OCC;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x0, y - 8); ctx.lineTo(x1, y - 8);
  ctx.moveTo(x0, y + 8); ctx.lineTo(x1, y + 8);
  ctx.stroke();

  // Single vermilion impulse path travelling along shaft from Escapement -> Speedometer (t = 23.0–27.2 s)
  const pathU = clamp((t - 23.2) / 3.4, 0, 1);
  if (pathU > 0) {
    const pxEnd = lerp(x0, x1, eio(pathU));
    ctx.strokeStyle = ACCENT;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(pxEnd, y);
    ctx.stroke();
    // Travelling pulse ticks along shaft
    ctx.fillStyle = '#FF8A66';
    for (let k = 0; k < 5; k++) {
      const px = x0 + ((t * 360 + k * 240) % (x1 - x0));
      if (px < pxEnd) {
        ctx.beginPath();
        ctx.arc(px, y, 3.8, 0, TAU);
        ctx.fill();
      }
    }
  }
}

function drawEscapementCutaway(ctx, t, alpha) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;

  const cx = 1140, cy = 470;
  const wallT = 26;
  const hx = cx - 340, hy = cy - 295, hw = 680, hh = 560;

  // 1. Sectioned steel outer housing (45-deg tight metal hatch)
  ctx.fillStyle = G1;
  ctx.fillRect(hx, hy, hw, hh);
  // Inner recessed chamber
  ctx.fillStyle = G0;
  ctx.fillRect(hx + wallT, hy + wallT, hw - 2 * wallT, hh - 2 * wallT);
  // Cross-section hatch on the 4 cut walls (metal material!)
  hatchRect(ctx, hx, hy, hw, wallT, 9, 'rgba(20,20,20,0.34)', 1.0);
  hatchRect(ctx, hx, hy + hh - wallT, hw, wallT, 9, 'rgba(20,20,20,0.34)', 1.0);
  hatchRect(ctx, hx, hy + wallT, wallT, hh - 2 * wallT, 9, 'rgba(20,20,20,0.34)', 1.0);
  hatchRect(ctx, hx + hw - wallT, hy + wallT, wallT, hh - 2 * wallT, 9, 'rgba(20,20,20,0.34)', 1.0);

  // Housing silhouette (Tier 1: 2.7px #141414) + inner wall occlusion (Tier 2: 1.7px #2D2C2A)
  ctx.strokeStyle = INK; ctx.lineWidth = 2.7;
  ctx.strokeRect(hx, hy, hw, hh);
  ctx.strokeStyle = OCC; ctx.lineWidth = 1.7;
  ctx.strokeRect(hx + wallT, hy + wallT, hw - 2 * wallT, hh - 2 * wallT);

  // Corner mounting bolts
  for (const [bx, by] of [[hx + 13, hy + 13], [hx + hw - 13, hy + 13], [hx + 13, hy + hh - 13], [hx + hw - 13, hy + hh - 13]]) {
    ctx.fillStyle = G2;
    ctx.beginPath(); ctx.arc(bx, by, 7, 0, TAU); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx - 5, by - 2); ctx.lineTo(bx + 5, by + 2); ctx.stroke();
  }

  // 2. Stepped 12-tooth Escape Wheel (advances 1 tooth = 30 deg on every 0.5 s beat!)
  const beatF = Math.max(0, t - 16.0) / 0.5;
  const stepIdx = Math.floor(beatF);
  const stepFrac = beatF - stepIdx;
  // Crisp escapement impulse: fast advance in first 28% of beat, then locked dead still!
  const stepEase = eo(clamp(stepFrac / 0.28, 0, 1));
  const wheelAngle = (stepIdx + stepEase) * (TAU / 12);

  // Active impulse flash when tooth strikes pallet
  const pulse = Math.exp(-stepFrac * 8.5);
  const accentFlow = clamp((t - 16.2) / 2.2, 0, 1);

  const wR = 138;
  drawEscapeWheel(ctx, cx, cy, wR, 12, wheelAngle, accentFlow, pulse);

  // 3. Rocking Anchor Pallet & Pendulum Crutch (above escape wheel at py = cy - 172)
  const py = cy - 172;
  const rockAng = 0.16 * Math.sin(Math.PI * (t - 16.0)); // period 2.0 s, locked to pendulum!
  drawAnchorPallet(ctx, cx, py, rockAng, accentFlow, pulse);

  // Pendulum rod stub rising from crutch (connected to Fig. 1!)
  ctx.save();
  ctx.translate(cx, py);
  ctx.rotate(rockAng * 1.4);
  ctx.fillStyle = G2;
  ctx.fillRect(-5, -96, 10, 96);
  ctx.strokeStyle = INK; ctx.lineWidth = 2.0;
  ctx.strokeRect(-5, -96, 10, 96);
  // Vermilion periodic impulse trace down the pendulum crutch
  if (accentFlow > 0) {
    ctx.strokeStyle = ACCENT;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, -90);
    ctx.lineTo(0, -90 + 90 * clamp(accentFlow * 2, 0, 1));
    ctx.stroke();
  }
  ctx.restore();

  // 4. Secondary meshing pinion gear (drives output shaft right)
  const mx = cx + 210, my = cy;
  const meshRot = -wheelAngle * 1.5 + 0.22;
  drawCleanGear(ctx, mx, my, 8, 9, meshRot, G2, accentFlow > 0.65);

  // 5. Model-scale Time Ruler underneath the mechanism (t = 21.8–25.0 s)
  const uRuler = eo(seg(t, 21.8, 23.0));
  if (uRuler > 0) {
    const rx0 = hx + 30, rx1 = hx + hw - 30, ry = hy + hh + 56;
    const curX = lerp(rx0, rx1, uRuler);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.moveTo(rx0, ry); ctx.lineTo(curX, ry); ctx.stroke();
    // 4 seconds = 8 half-second ticks
    for (let k = 0; k <= 8; k++) {
      const tx = lerp(rx0, rx1, k / 8);
      if (tx > curX + 1) break;
      const major = k % 2 === 0;
      ctx.strokeStyle = major ? INK : CREASE;
      ctx.lineWidth = major ? 2.0 : 1.2;
      ctx.beginPath();
      ctx.moveTo(tx, ry - (major ? 14 : 8));
      ctx.lineTo(tx, ry + (major ? 14 : 8));
      ctx.stroke();
      if (major) {
        ctx.fillStyle = INK;
        ctx.font = `500 20px ${FONT.mono}`;
        ctx.textAlign = 'center';
        ctx.fillText(`${k / 2} s`, tx, ry + 38);
      }
    }
    // Live vermilion cursor gliding across the time ruler (1 tick per 0.5 s)
    const rProg = ((t - 22.0) % 4.0) / 4.0;
    if (t >= 22.0) {
      const vx = lerp(rx0, rx1, clamp(rProg, 0, 1));
      ctx.strokeStyle = ACCENT; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(rx0, ry); ctx.lineTo(vx, ry); ctx.stroke();
      ctx.fillStyle = ACCENT;
      ctx.beginPath(); ctx.arc(vx, ry, 6, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = GRAPHITE;
    ctx.font = `500 14px ${FONT.mono}`;
    ctx.textAlign = 'right';
    ctx.fillText('EQUAL INTERVALS  (Δt = 0.5 s / STEP)', rx1, ry - 20);
  }

  // 6. World-anchored straight technical leaders placed cleanly OUTSIDE the hatched housing walls!
  const wipeOut = 1 - clamp((t - 24.4) / 0.4, 0, 1);
  leaderTag(ctx, cx - 8, py - 42, hx - 32, hy + 68, 'PENDULUM CRUTCH', 'PERIOD T = 2.0 s',
    eo(seg(t, 16.8, 17.5)) * wipeOut, true, 'right');
  leaderTag(ctx, cx + 82, py + 32, hx + hw + 38, hy + 118, 'ANCHOR PALLET', 'LOCKS & RELEASES',
    eo(seg(t, 17.5, 18.2)) * wipeOut, false, 'left');
  leaderTag(ctx, cx + 118, cy + 56, hx + hw + 38, cy + 178, '12-TOOTH ESCAPE WHEEL', '1 TOOTH PER 0.5 s BEAT',
    eo(seg(t, 18.2, 18.9)) * wipeOut, true, 'left');

  ctx.restore();
}

function drawEscapeWheel(ctx, cx, cy, r, teeth, rot, accentFlow, pulse) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);

  // Sawtooth clockwork escape-wheel silhouette
  const rOut = r, rIn = r * 0.78, rHub = r * 0.24;
  ctx.beginPath();
  for (let i = 0; i < teeth; i++) {
    const a0 = (i / teeth) * TAU;
    const aTip = a0 + (0.14 / teeth) * TAU;
    const aBack = a0 + (0.38 / teeth) * TAU;
    const aNext = ((i + 1) / teeth) * TAU;
    const p0x = Math.cos(a0) * rIn, p0y = Math.sin(a0) * rIn;
    const p1x = Math.cos(aTip) * rOut, p1y = Math.sin(aTip) * rOut;
    const p2x = Math.cos(aBack) * rIn, p2y = Math.sin(aBack) * rIn;
    if (i === 0) ctx.moveTo(p0x, p0y); else ctx.lineTo(p0x, p0y);
    ctx.lineTo(p1x, p1y);
    ctx.lineTo(p2x, p2y);
    ctx.lineTo(Math.cos(aNext) * rIn, Math.sin(aNext) * rIn);
  }
  ctx.closePath();
  ctx.fillStyle = G2;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.7;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Inner cutout spokes (4 spokes)
  const rRing = r * 0.64;
  for (let s = 0; s < 4; s++) {
    const a1 = s * TAU / 4 + 0.18, a2 = (s + 1) * TAU / 4 - 0.18;
    ctx.beginPath();
    ctx.arc(0, 0, rRing, a1, a2);
    ctx.arc(0, 0, rHub + 12, a2, a1, true);
    ctx.closePath();
    ctx.fillStyle = G0;
    ctx.fill();
    ctx.strokeStyle = OCC;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  // Vermilion accent path flooding rim & active top tooth
  if (accentFlow > 0.2) {
    const uRim = clamp((accentFlow - 0.2) / 0.6, 0, 1);
    ctx.strokeStyle = ACCENT;
    ctx.lineWidth = 3.2 + pulse * 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.71, -Math.PI / 2, -Math.PI / 2 + TAU * uRim);
    ctx.stroke();
  }

  // Central arbor hub
  ctx.fillStyle = G4;
  ctx.beginPath(); ctx.arc(0, 0, rHub * 0.72, 0, TAU); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.0; ctx.stroke();
  ctx.fillStyle = accentFlow > 0.5 ? ACCENT : G0;
  ctx.beginPath(); ctx.arc(0, 0, 9, 0, TAU); ctx.fill();

  ctx.restore();
}

function drawAnchorPallet(ctx, cx, py, ang, accentFlow, pulse) {
  ctx.save();
  ctx.translate(cx, py);
  ctx.rotate(ang);

  // Classic anchor fork shape spanning left & right over escape wheel top
  ctx.beginPath();
  ctx.moveTo(-14, -14);
  ctx.lineTo(14, -14);
  ctx.lineTo(96, 44);
  ctx.lineTo(80, 68);
  ctx.lineTo(66, 56);
  ctx.lineTo(74, 44);
  ctx.lineTo(12, 8);
  ctx.lineTo(-12, 8);
  ctx.lineTo(-74, 44);
  ctx.lineTo(-66, 56);
  ctx.lineTo(-80, 68);
  ctx.lineTo(-96, 44);
  ctx.closePath();

  ctx.fillStyle = G3;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Vermilion pallet impulse jewels at the two tips
  if (accentFlow > 0.1) {
    ctx.fillStyle = ACCENT;
    ctx.beginPath(); ctx.arc(-78, 56, 6 + pulse * 2.2, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(78, 56, 6 + pulse * 2.2, 0, TAU); ctx.fill();
  }

  // Pivot pin
  ctx.fillStyle = G0;
  ctx.beginPath(); ctx.arc(0, 0, 10, 0, TAU); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.0; ctx.stroke();

  ctx.restore();
}

function drawCleanGear(ctx, cx, cy, T, m, rot, fillCol, accentHub = false) {
  const r = m * T / 2, ra = r + m, rf = r - 1.2 * m;
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < T; i++) {
    const a = rot + i * TAU / T, h = TAU / T;
    const pts = [[rf, -0.3], [ra, -0.15], [ra, 0.15], [rf, 0.3]];
    for (let j = 0; j < pts.length; j++) {
      const aa = a + pts[j][1] * h;
      const px = cx + Math.cos(aa) * pts[j][0], py = cy + Math.sin(aa) * pts[j][0];
      if (i === 0 && j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
  }
  ctx.closePath();
  ctx.fillStyle = fillCol; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.fillStyle = accentHub ? ACCENT : G0;
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.32, 0, TAU); ctx.fill();
  ctx.strokeStyle = OCC; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.restore();
}

function drawSpeedometerCutaway(ctx, t, alpha) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;

  // World centre of Speedometer/Odometer pod (appears at screen x ~ 1050 when pan = 1)
  const ox = 1580; // pan shift
  const sx = ox + 860, sy = 485;  // Speedometer dial centre
  const dx = ox + 1310, dy = 590; // Odometer drum centre (clean vertical separation below magnifier!)

  // Cutaway housing framing both instruments
  const hx = ox + 590, hy = 200, hw = 1040, hh = 575, wt = 24;
  ctx.fillStyle = G1;
  ctx.fillRect(hx, hy, hw, hh);
  ctx.fillStyle = G0;
  ctx.fillRect(hx + wt, hy + wt, hw - 2 * wt, hh - 2 * wt);
  // Material-differentiated 45-deg section hatching: steel outer wall (tight), polymer bezel (wider opposite angle)
  hatchRect(ctx, hx, hy, hw, wt, 9, 'rgba(20,20,20,0.34)', 1.0, Math.PI / 4);
  hatchRect(ctx, hx, hy + hh - wt, hw, wt, 9, 'rgba(20,20,20,0.34)', 1.0, Math.PI / 4);
  hatchRect(ctx, hx, hy + wt, wt, hh - 2 * wt, 14, 'rgba(20,20,20,0.22)', 1.0, -Math.PI / 4);
  hatchRect(ctx, hx + hw - wt, hy + wt, wt, hh - 2 * wt, 14, 'rgba(20,20,20,0.22)', 1.0, -Math.PI / 4);

  ctx.strokeStyle = INK; ctx.lineWidth = 2.7; ctx.strokeRect(hx, hy, hw, hh);
  ctx.strokeStyle = OCC; ctx.lineWidth = 1.6; ctx.strokeRect(hx + wt, hy + wt, hw - 2 * wt, hh - 2 * wt);

  // ——— LEFT INSTRUMENT: SPEEDOMETER CUTAWAY ———
  const R = 185;
  // Outer bevel ring
  ctx.fillStyle = G2;
  ctx.beginPath(); ctx.arc(sx, sy, R + 18, 0, TAU); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.7; ctx.stroke();

  // Dial face (paper white)
  ctx.fillStyle = G0;
  ctx.beginPath(); ctx.arc(sx, sy, R, 0, TAU); ctx.fill();
  ctx.strokeStyle = OCC; ctx.lineWidth = 1.7; ctx.stroke();

  // Inner cutaway window showing spinning permanent magnet + aluminium eddy-current cup
  ctx.save();
  ctx.beginPath(); ctx.arc(sx, sy, 68, 0, TAU); ctx.clip();
  ctx.fillStyle = G1; ctx.fillRect(sx - 70, sy - 70, 140, 140);
  // Spinning magnet rotor
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate((t - 25.0) * 5.2);
  ctx.fillStyle = G3; ctx.fillRect(-48, -14, 96, 28);
  ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.strokeRect(-48, -14, 96, 28);
  ctx.fillStyle = G4; ctx.fillRect(0, -14, 48, 28); // North/South split
  ctx.restore();
  ctx.restore();
  ctx.strokeStyle = OCC; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(sx, sy, 68, 0, TAU); ctx.stroke();

  // Graduated speed scale: 0 to 120 km/h (locks exact to 72 km/h = 20 m/s once settled)
  const aMin = Math.PI * 0.78, aMax = Math.PI * 2.22;
  const speedU = eo(seg(t, 26.2, 28.2));
  const curKmh = speedU >= 0.999 ? 72.0 : lerp(0, 72.0, speedU);
  const needleA = lerp(aMin, aMax, curKmh / 120);

  // Vermilion swept speed arc up to current needle reading
  if (speedU > 0.01) {
    ctx.strokeStyle = ACCENT;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(sx, sy, R - 14, aMin, needleA);
    ctx.stroke();
  }

  for (let v = 0; v <= 120; v += 10) {
    const a = lerp(aMin, aMax, v / 120);
    const maj = v % 20 === 0;
    const r0 = R - (maj ? 28 : 18), r1 = R - 6;
    ctx.strokeStyle = maj ? INK : CREASE;
    ctx.lineWidth = maj ? 2.2 : 1.2;
    ctx.beginPath();
    ctx.moveTo(sx + Math.cos(a) * r0, sy + Math.sin(a) * r0);
    ctx.lineTo(sx + Math.cos(a) * r1, sy + Math.sin(a) * r1);
    ctx.stroke();
    if (maj) {
      ctx.fillStyle = INK;
      ctx.font = `500 18px ${FONT.mono}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(v), sx + Math.cos(a) * (R - 48), sy + Math.sin(a) * (R - 48));
    }
  }

  // Unit & live digital equivalence inside dial
  ctx.fillStyle = GRAPHITE;
  ctx.font = `500 16px ${FONT.mono}`;
  ctx.textAlign = 'center';
  ctx.fillText('km/h', sx, sy + 96);
  ctx.fillStyle = ACCENT;
  ctx.font = `600 22px ${FONT.mono}`;
  ctx.fillText(`${Math.round(curKmh)} km/h  (${(curKmh / 3.6).toFixed(0)} m/s)`, sx, sy + 128);

  // Vermilion Speedometer Pointer Needle
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(needleA);
  ctx.fillStyle = ACCENT;
  ctx.beginPath();
  ctx.moveTo(-26, -5);
  ctx.lineTo(R - 24, -1.8);
  ctx.lineTo(R - 24, 1.8);
  ctx.lineTo(-26, 5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(0, 0, 12, 0, TAU); ctx.fill();
  ctx.fillStyle = G0;
  ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, TAU); ctx.fill();
  ctx.restore();

  // ——— RIGHT INSTRUMENT: ODOMETER WORM-GEAR & NUMBER DRUMS ———
  // Drive gear coupling speedometer shaft -> odometer worm gear
  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(sx + R + 18, sy);
  ctx.lineTo(dx - 135, sy);
  ctx.lineTo(dx - 135, dy);
  ctx.lineTo(dx - 115, dy);
  ctx.stroke();

  // Worm gear wheel
  drawCleanGear(ctx, dx - 135, dy, 10, 5.5, (t - 25.0) * 1.4, G2, true);

  // 6-drum Odometer window housing
  const dw = 248, dh = 86;
  const dwx = dx - 92, dwy = dy - dh / 2;
  ctx.fillStyle = G2;
  ctx.fillRect(dwx - 12, dwy - 12, dw + 24, dh + 24);
  ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
  ctx.strokeRect(dwx - 12, dwy - 12, dw + 24, dh + 24);

  // Individual cylindrical digit drums: 0 0 1 4 2 . [8 -> 9]
  const digits = ['0', '0', '1', '4', '2', '8'];
  const roll = eio(seg(t, 32.0, 34.4)); // smooth tenths rollover 8 -> 9
  const cellW = dw / 6;
  for (let i = 0; i < 6; i++) {
    const cx0 = dwx + i * cellW;
    const isTenths = i === 5;
    ctx.fillStyle = isTenths ? G0 : G4;
    ctx.fillRect(cx0, dwy, cellW - 2, dh);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
    ctx.strokeRect(cx0, dwy, cellW - 2, dh);

    ctx.save();
    ctx.beginPath(); ctx.rect(cx0, dwy, cellW - 2, dh); ctx.clip();
    ctx.font = `600 34px ${FONT.mono}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (isTenths) {
      ctx.fillStyle = ACCENT;
      ctx.fillText('8', cx0 + cellW / 2 - 1, dy - roll * 56);
      ctx.fillText('9', cx0 + cellW / 2 - 1, dy + 56 - roll * 56);
    } else {
      ctx.fillStyle = G0;
      ctx.fillText(digits[i], cx0 + cellW / 2 - 1, dy);
    }
    ctx.restore();
  }
  ctx.fillStyle = INK;
  ctx.font = `600 18px ${FONT.mono}`;
  ctx.textAlign = 'center';
  ctx.fillText('TOTAL DISTANCE (km)', dx + 32, dwy + dh + 38);

  // World-anchored leaders cleanly OUTSIDE housing walls (zero wall crossings!)
  leaderTag(ctx, sx - 85, sy - 165, sx - 130, hy - 34, 'SPEEDOMETER', 'INSTANTANEOUS SPEED (km/h)',
    eo(seg(t, 26.8, 27.6)), true, 'left');
  leaderTag(ctx, sx, sy + 64, sx - 90, hy + hh + 42, 'MAGNETIC DRAG CUP', 'DEFLECTS WITH SHAFT RPM',
    eo(seg(t, 28.0, 28.8)), false, 'right');
  leaderTag(ctx, dx + 25, dwy + dh + 12, dx + 25, hy + hh + 42, 'ODOMETER DRUMS', 'COUNTS CUMULATIVE km',
    eo(seg(t, 31.2, 32.0)), true, 'left');

  ctx.restore();
}

// 2.4x Circular Magnifier Cross-Section of the Odometer Worm-Gear & Tenths Drum
function drawOdometerMagnifier(ctx, t, u) {
  const mcx = 1605, mcy = 258, mr = 165 * u;
  // Target point on the odometer drum in screen coordinates (pan = 1 -> x = 1420, y = 590)
  const tx = 1420, ty = 590;

  ctx.save();
  // Dashed connector line from odometer target to magnifier rim
  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 1.8;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.moveTo(tx, ty);
  ctx.lineTo(mcx - mr * 0.45, mcy + mr * 0.86);
  ctx.stroke();
  ctx.setLineDash([]);

  // Small highlight ring on target part
  ctx.strokeStyle = ACCENT; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(tx, ty, 24, 0, TAU); ctx.stroke();

  // Magnifier interior (clipped circle, crisp warm paper + 2.4x detail!)
  ctx.save();
  ctx.beginPath(); ctx.arc(mcx, mcy, mr, 0, TAU); ctx.clip();
  ctx.fillStyle = PAPER;
  ctx.fillRect(mcx - mr, mcy - mr, mr * 2, mr * 2);

  // Subtle 2.4x zoomed grid inside magnifier
  ctx.strokeStyle = 'rgba(20,20,20,0.06)'; ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = mcx - 200; x <= mcx + 200; x += 32) { ctx.moveTo(x, mcy - 200); ctx.lineTo(x, mcy + 200); }
  for (let y = mcy - 200; y <= mcy + 200; y += 32) { ctx.moveTo(mcx - 200, y); ctx.lineTo(mcx + 200, y); }
  ctx.stroke();

  // Enlarged cutaway worm gear meshing with tenths wheel
  const roll = eio(seg(t, 32.0, 34.4));
  // Left: enlarged worm gear teeth
  drawCleanGear(ctx, mcx - 95, mcy + 15, 10, 12, (t - 25.0) * 1.4, G2, true);

  // Right: enlarged cross-section of tenths number drum with 45-deg hatched shaft
  ctx.fillStyle = G0;
  ctx.fillRect(mcx + 4, mcy - 110, 120, 220);
  ctx.strokeStyle = INK; ctx.lineWidth = 3.0;
  ctx.strokeRect(mcx + 4, mcy - 110, 120, 220);
  // Hatched cutaway rim top & bottom
  hatchRect(ctx, mcx + 4, mcy - 110, 120, 26, 8, 'rgba(20,20,20,0.36)', 1.2);
  hatchRect(ctx, mcx + 4, mcy + 84, 120, 26, 8, 'rgba(20,20,20,0.36)', 1.2);

  // Giant rolling 8 -> 9 tenths digits inside magnifier
  ctx.save();
  ctx.beginPath(); ctx.rect(mcx + 8, mcy - 82, 112, 164); ctx.clip();
  ctx.font = `600 84px ${FONT.mono}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = ACCENT;
  ctx.fillText('8', mcx + 64, mcy - roll * 116);
  ctx.fillText('9', mcx + 64, mcy + 116 - roll * 116);
  ctx.restore();

  // Center axle line
  ctx.strokeStyle = OCC; ctx.lineWidth = 1.4; ctx.setLineDash([12, 5, 3, 5]);
  ctx.beginPath(); ctx.moveTo(mcx - 170, mcy + 15); ctx.lineTo(mcx + 170, mcy + 15); ctx.stroke();
  ctx.setLineDash([]);

  ctx.restore();

  // Crisp double magnifier bezel
  ctx.strokeStyle = INK; ctx.lineWidth = 3.2;
  ctx.beginPath(); ctx.arc(mcx, mcy, mr, 0, TAU); ctx.stroke();
  ctx.strokeStyle = ACCENT; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(mcx, mcy, mr + 6, 0, TAU); ctx.stroke();

  // Magnifier caption badge cleanly between magnifier and odometer (y ~ 450, well above odometer at y=545!)
  if (u > 0.7) {
    ctx.fillStyle = PAPER;
    ctx.fillRect(mcx - 195, mcy + mr + 10, 390, 28);
    ctx.fillStyle = INK;
    ctx.font = `600 15px ${FONT.mono}`;
    ctx.textAlign = 'center';
    ctx.fillText('2.4× SECTION · WORM GEAR → TENTHS DRUM', mcx, mcy + mr + 28);
  }
  ctx.restore();
}
