// Cyanotype Blueprint Sheet renderer for "Motion & Time" (NCERT Class 7 Physics)
// Renders: border, header, GENERAL NOTES column, Title Block, Red Stamp,
// FIG. 1 Simple Pendulum (real T=2.0s harmonic swing + oblique extrusion + ledger),
// FIG. 2 Mechanism Section Reference, FIG. 3 Distance-Time Graph (Uniform, Rest, Fast, Slow, Curve).

import { clamp, lerp, seg, ss, eio, eo, back } from '/core/lib.js';
import {
  W, H, SHEET, g, f, ov, cam, proj, LW, FONT, TAU,
  S, camMatrix, line, knock, solid, hatch, circ, rect, gearPts,
  text, dim, balloon, nibs, fxStamp
} from './draw.js';
import { SUBS } from './timeline.js';

const [SW, SH] = SHEET; // 3600 x 2200

// Track visible on-screen blueprint text items for readcheck.mjs
export function collectBlueprintTexts(t, out) {
  const pushBox = (id, str, sx, sy, sw, sh, pass = false) => {
    if (sx + sw < 0 || sx > W || sy + sh < 0 || sy > H) return;
    out.push({ id, text: str, x0: Math.round(sx), y0: Math.round(sy), x1: Math.round(sx + sw), y1: Math.round(sy + sh), pass });
  };
  const worldText = (id, str, wx, wy, size, pass = false) => {
    const [sx, sy] = S(wx, wy);
    const px = size * cam.z;
    const sw = str.length * px * 0.56;
    pushBox(id, str, sx - sw * 0.5, sy - px, sw, px * 1.2, pass);
  };

  if (t >= 0.6 && t < 16.0) {
    worldText('fig1_title', 'FIG. 1 · SIMPLE PENDULUM', 1240, 325, 34, false);
  }
  if (t >= 5.2 && t < 16.0) {
    worldText('fig1_oab', 'A — O — B', 1240, 1280, 28, false);
  }
  if (t >= 11.2 && t < 16.0) {
    worldText('fig1_period', 'T = 40 s / 20 = 2.0 s', 1825, 920, 28, false);
  }
  if (t >= 37.0 && t < 49.6) {
    worldText('fig3_title', 'FIG. 3 · DISTANCE–TIME GRAPH', 2780, 390, 34, false);
  }
  if (t >= 39.2 && t < 49.6) {
    worldText('fig3_uniform', 'UNIFORM · 10 m/s', 2760, 740, 26, false);
  }
  if (t >= 42.3 && t < 49.6) {
    worldText('fig3_rest', 'AT REST · 0 m/s', 3010, 790, 26, false);
  }
  if (t >= 45.0 && t < 49.6) {
    worldText('fig3_fast', 'FAST · 20 m/s', 2650, 520, 26, false);
  }
  if (t >= 46.0 && t < 49.6) {
    worldText('fig3_slow', 'SLOW · 5 m/s', 3160, 1080, 24, false);
  }
  if (t >= 47.0 && t < 49.6) {
    worldText('fig3_nonunif', 'NON-UNIFORM', 3160, 620, 24, false);
  }
  if (t >= 50.0) {
    worldText('sheet_header', 'MOTION & TIME · CLASS VII PHYSICS', 1800, 165, 62, false);
  }
  if (t >= 52.1) {
    worldText('stamp_verdict', 'VERIFIED · T = 2.0 s', 3140, 1875, 42, false);
  }
}

export function drawBlueprint(t, cutOpen) {
  // 1. Sheet outer border, zone grid ticks, header, GENERAL NOTES, and Title Block
  drawSheetFrame(t);

  // 2. FIG. 1 — Simple Pendulum (left-centre of sheet)
  drawFig1Pendulum(t);

  // 3. FIG. 2 — Mechanism Cutaway Reference Schematic (centre of sheet, ties Fig 1 -> Fig 3)
  drawFig2Schematic(t);

  // 4. FIG. 3 — Distance-Time Graph (right-centre of sheet)
  drawFig3Graph(t);

  // 5. Red Rubber Stamp on Title Block (t >= 52.0 s)
  drawStamp(t);

  // 6. Glowing drafting nibs where lines are actively drawing
  nibs(1.0);

  // 7. Vermilion fast-slope highlight on Blueprint overlay (only when cutaway is closed)
  if (cutOpen < 0.05 && t >= 44.4) {
    drawBlueprintVermilionHighlight(t);
  }
}

function drawSheetFrame(t) {
  const uBorder = eo(seg(t, 0.0, 0.9));
  const m = 64, m2 = 82;
  // Double technical border
  line(rect(m, m, SW - m, SH - m), { w: LW.out, closed: true, u: uBorder, nib: false });
  line(rect(m2, m2, SW - m2, SH - m2), { w: LW.thin, closed: true, u: uBorder, nib: false });

  // Zone ticks & alphanumeric indices along margins
  if (uBorder > 0.5) {
    const cols = ['1', '2', '3', '4', '5', '6'];
    const rows = ['A', 'B', 'C', 'D'];
    for (let i = 1; i < 6; i++) {
      const x = m2 + (SW - 2 * m2) * i / 6;
      line([[x, m], [x, m2]], { w: LW.hair, nib: false });
      line([[x, SH - m2], [x, SH - m]], { w: LW.hair, nib: false });
    }
    for (let i = 0; i < 6; i++) {
      const x = m2 + (SW - 2 * m2) * (i + 0.5) / 6;
      text(cols[i], x, m + 14, { size: 14, align: 'center', font: FONT.tech, v: 0.75, nib: false });
      text(cols[i], x, SH - m - 4, { size: 14, align: 'center', font: FONT.tech, v: 0.75, nib: false });
    }
    for (let i = 1; i < 4; i++) {
      const y = m2 + (SH - 2 * m2) * i / 4;
      line([[m, y], [m2, y]], { w: LW.hair, nib: false });
      line([[SW - m2, y], [SW - m, y]], { w: LW.hair, nib: false });
    }
    for (let i = 0; i < 4; i++) {
      const y = m2 + (SH - 2 * m2) * (i + 0.5) / 4;
      text(rows[i], m + 9, y + 5, { size: 14, align: 'center', font: FONT.tech, v: 0.75, nib: false });
      text(rows[i], SW - m - 9, y + 5, { size: 14, align: 'center', font: FONT.tech, v: 0.75, nib: false });
    }
  }

  // Sheet top header
  const uHdr = eo(seg(t, 0.2, 1.3));
  text('NCERT CLASS VII  ·  PHYSICS', SW / 2, 138, { size: 22, align: 'center', font: FONT.tech, weight: 700, ls: 7, u: uHdr, nib: false });
  text('MOTION  AND  TIME', SW / 2, 212, { size: 74, align: 'center', font: FONT.hand, ls: 8, u: uHdr, nib: false });
  line([[SW / 2 - 430, 228], [SW / 2 + 430, 228]], { w: LW.det, u: uHdr, nib: false });
  line([[SW / 2 - 430, 238], [SW / 2 + 430, 238]], { w: LW.hair, u: uHdr, nib: false });

  // GENERAL NOTES column (far left of sheet, x = 130..640)
  // Populates with every voiceover line so the wide finale shows the whole script as engineering notes!
  const nx = 136, ny = 330;
  text('GENERAL NOTES', nx, ny, { size: 24, font: FONT.tech, weight: 700, ls: 3, u: uHdr, nib: false });
  line([[nx, ny + 12], [nx + 470, ny + 12]], { w: LW.thin, u: uHdr, nib: false });
  const fixed = [
    '00. ALL UNITS IN SI (METRE, SECOND) & km/h.',
    '00. PENDULUM LENGTH L = 1.00 m  (g ≈ 9.8 m/s²).',
  ];
  let cy = ny + 52;
  for (const s of fixed) {
    text(s, nx, cy, { size: 17, font: FONT.mono, v: 0.78, u: uHdr, nib: false });
    cy += 30;
  }
  cy += 16;
  for (let i = 0; i < SUBS.length; i++) {
    const sub = SUBS[i];
    const uNote = clamp((t - sub.t0) / 0.55, 0, 1);
    if (uNote <= 0) break;
    const prefix = `${sub.id}. `;
    const wrapped = wrapSimple(prefix + sub.text.toUpperCase(), 38);
    for (let li = 0; li < wrapped.length; li++) {
      const lu = clamp((uNote * wrapped.length) - li, 0, 1);
      text(wrapped[li], nx, cy, { size: 18, font: FONT.hand, v: 0.90, u: lu, nib: false });
      cy += 28;
    }
    cy += 14;
  }

  // Engineering Title Block (bottom right: x = 2660..3518, y = 1770..2118)
  const bx0 = 2660, by0 = 1770, bx1 = SW - m2, by1 = SH - m2;
  const uTB = eo(seg(t, 0.3, 1.2));
  knock(rect(bx0, by0, bx1, by1));
  line(rect(bx0, by0, bx1, by1), { w: LW.out, closed: true, u: uTB, nib: false });
  line([[bx0, by0 + 82], [bx1, by0 + 82]], { w: LW.det, u: uTB, nib: false });
  line([[bx0, by0 + 162], [bx1, by0 + 162]], { w: LW.thin, u: uTB, nib: false });
  line([[bx0, by0 + 252], [bx1, by0 + 252]], { w: LW.thin, u: uTB, nib: false });
  line([[bx0 + 430, by0 + 82], [bx0 + 430, by1]], { w: LW.thin, u: uTB, nib: false });

  text('DRAWING TITLE', bx0 + 18, by0 + 24, { size: 13, font: FONT.tech, v: 0.72, u: uTB, nib: false });
  text('MOTION & TIME  —  COMPLETE SHEET', bx0 + 18, by0 + 62, { size: 32, font: FONT.hand, u: uTB, nib: false });

  text('CURRICULUM', bx0 + 18, by0 + 106, { size: 13, font: FONT.tech, v: 0.72, u: uTB, nib: false });
  text('NCERT CLASS VII · SCIENCE', bx0 + 18, by0 + 142, { size: 22, font: FONT.tech, weight: 700, u: uTB, nib: false });

  text('KEY EQUATIONS', bx0 + 448, by0 + 106, { size: 13, font: FONT.tech, v: 0.72, u: uTB, nib: false });
  text('T = t / n    |    v = d / t', bx0 + 448, by0 + 142, { size: 22, font: FONT.mono, weight: 500, u: uTB, nib: false });

  text('PROJECTION / SCALE', bx0 + 18, by0 + 186, { size: 13, font: FONT.tech, v: 0.72, u: uTB, nib: false });
  text('ORTHOGRAPHIC + SECTION A–A', bx0 + 18, by0 + 224, { size: 20, font: FONT.mono, u: uTB, nib: false });

  text('SI UNIT', bx0 + 448, by0 + 186, { size: 13, font: FONT.tech, v: 0.72, u: uTB, nib: false });
  text('m/s   (1 m/s = 3.6 km/h)', bx0 + 448, by0 + 224, { size: 20, font: FONT.mono, u: uTB, nib: false });

  text('STATUS', bx0 + 18, by0 + 276, { size: 13, font: FONT.tech, v: 0.72, u: uTB, nib: false });
  const verified = t >= 51.4;
  text(verified ? 'PERIODIC · MEASURED · VERIFIED' : 'IN DRAFTING — SHEET 01 OF 01', bx0 + 18, by0 + 318, {
    size: 22, font: FONT.tech, weight: 700, u: verified ? eo(seg(t, 51.4, 52.0)) : uTB, nib: verified && t < 52.0
  });

  text('SHEET / REV', bx0 + 448, by0 + 276, { size: 13, font: FONT.tech, v: 0.72, u: uTB, nib: false });
  text('DWG. NCERT-07-MT   ·   REV 01', bx0 + 448, by0 + 318, { size: 20, font: FONT.mono, u: uTB, nib: false });
}

function drawFig1Pendulum(t) {
  const px = 1220, py = 460;   // pivot coordinates on blueprint sheet
  const L = 540;               // string length in sheet units (= 1.00 m)
  const bobR = 46;
  const maxAng = 0.44;         // ~25.2 deg amplitude (readable and realistic)

  // True simple harmonic motion synced 1:1 to 120 BPM (period T = 2.0 s)
  // t < 2.0: bob held at O (0), released cleanly on t = 2.0 (Bar 2 beat 1)
  let theta = 0;
  if (t >= 2.0) {
    const ramp = clamp((t - 2.0) / 0.35, 0, 1);
    theta = maxAng * Math.sin(Math.PI * (t - 2.0)) * (0.2 + 0.8 * ss(ramp));
  }

  // Drafting order:
  // 1. Centre line (0.5–1.3 s)
  const uCL = eo(seg(t, 0.5, 1.3));
  line([[px, py - 95], [px, py + L + 165]], { w: LW.thin, dash: 'center', u: uCL });
  // Ground / datum baseline
  line([[px - 370, py + L + 190], [px + 370, py + L + 190]], { w: LW.det, u: eo(seg(t, 0.8, 1.6)), nib: false });

  // Figure title (cleanly left of SECTION A-A arrow!)
  text('FIG. 1  ·  SIMPLE PENDULUM', px - 340, py - 118, { size: 33, font: FONT.hand, u: eo(seg(t, 0.4, 1.2)), nib: false });
  line([[px - 340, py - 104], [px + 65, py - 104]], { w: LW.hair, u: eo(seg(t, 0.5, 1.3)), nib: false });

  // 2. Rigid support clamp & beam (1.0–1.8 s)
  const uSup = eo(seg(t, 1.0, 1.7));
  const beam = rect(px - 190, py - 68, px + 190, py - 24);
  solid(beam, { th: 44, w: LW.out, u: uSup });
  hatch(beam, { sp: 13, ang: Math.PI / 4, u: eo(seg(t, 1.15, 1.8)), v: 0.72 });
  // Clamp bracket around pivot
  const clampPoly = [[px - 34, py - 24], [px + 34, py - 24], [px + 22, py + 12], [px - 22, py + 12]];
  solid(clampPoly, { th: 36, w: LW.det, u: uSup });
  // Pivot pin
  solid(circ(px, py, 10, 24), { d0: -4, th: 44, w: LW.det, u: eo(seg(t, 1.2, 1.7)) });

  // 3. Extreme positions A (right) and B (left) + oscillation arc (4.3–5.8 s)
  const uArc = eo(seg(t, 4.3, 5.5));
  if (uArc > 0) {
    // Swept arc along bob path
    const arcPts = circ(px, py, L, 48, Math.PI / 2 - maxAng - 0.08, Math.PI / 2 + maxAng + 0.08);
    line(arcPts, { w: LW.thin, dash: 'hidden', u: uArc });
    // Graduated ticks along lower protractor arc
    const tickR = L + 74;
    const tArc = circ(px, py, tickR, 40, Math.PI / 2 - maxAng, Math.PI / 2 + maxAng);
    line(tArc, { w: LW.hair, u: uArc, nib: false });
    for (let k = -4; k <= 4; k++) {
      const a = Math.PI / 2 + (k / 4) * maxAng;
      const len = k === 0 || Math.abs(k) === 4 ? 18 : 10;
      line([[px + Math.cos(a) * (tickR - len), py + Math.sin(a) * (tickR - len)],
            [px + Math.cos(a) * (tickR + 4), py + Math.sin(a) * (tickR + 4)]], { w: LW.hair, u: uArc, nib: false });
    }
    // Ghost dashed circles & threads at extreme A (right) and extreme B (left)
    const ax = px + Math.sin(maxAng) * L, ay = py + Math.cos(maxAng) * L;
    const bx = px - Math.sin(maxAng) * L, by = py + Math.cos(maxAng) * L;
    line([[px, py], [ax, ay]], { w: LW.hair, dash: 'hidden', v: 0.65, u: uArc, nib: false });
    line([[px, py], [bx, by]], { w: LW.hair, dash: 'hidden', v: 0.65, u: uArc, nib: false });
    line(circ(ax, ay, bobR, 36), { w: LW.thin, dash: 'hidden', closed: true, v: 0.72, u: uArc, nib: false });
    line(circ(bx, by, bobR, 36), { w: LW.thin, dash: 'hidden', closed: true, v: 0.72, u: uArc, nib: false });

    // Position labels A, O, B cleanly beneath arc
    const uLab = eo(seg(t, 5.0, 5.8));
    text('B  (EXTREME)', bx - 10, by + 110, { size: 24, align: 'center', font: FONT.tech, weight: 700, u: uLab, nib: false });
    text('O  (MEAN)', px, py + L + 125, { size: 26, align: 'center', font: FONT.tech, weight: 700, u: uLab, nib: false });
    text('A  (EXTREME)', ax + 10, ay + 110, { size: 24, align: 'center', font: FONT.tech, weight: 700, u: uLab, nib: false });

    // Oscillation path arrow label beneath
    text('1 OSCILLATION :  O → A → O → B → O', px, py + L + 172, {
      size: 24, align: 'center', font: FONT.mono, weight: 500, u: eo(seg(t, 6.2, 7.6)), nib: false
    });
  }

  // 4. Active taut thread & brass bob (1.3–2.0 s draw-on, then swings live)
  const uBob = eo(seg(t, 1.35, 2.0));
  const curX = px + Math.sin(theta) * L;
  const curY = py + Math.cos(theta) * L;
  // Thread
  line([[px, py + 8], [curX - Math.sin(theta) * bobR, curY - Math.cos(theta) * bobR]], {
    w: LW.det, u: eo(seg(t, 1.25, 1.75))
  });
  // Bob with oblique depth extrusion (turns solid in Shot S2 as proj.k ramps 0 -> 0.42!)
  const bobPoly = circ(curX, curY, bobR, 44);
  solid(bobPoly, { d0: 0, th: 52, w: LW.out, u: uBob, conn: false });
  if (uBob > 0.7) {
    // Inner technical specular/weight ring & crosshairs on bob face
    line(circ(curX, curY, bobR * 0.68, 32), { w: LW.hair, closed: true, v: 0.75, nib: false });
    line([[curX - 14, curY], [curX + 14, curY]], { w: LW.hair, v: 0.85, nib: false });
    line([[curX, curY - 14], [curX, curY + 14]], { w: LW.hair, v: 0.85, nib: false });
    // Subtle 45° crescent hatching on lower-right of bob
    hatch(circ(curX + 14, curY + 14, bobR * 0.52, 24), { sp: 9, ang: Math.PI / 4, v: 0.55 });
  }

  // 5. Length dimension line L = 1.00 m (cleanly left of extreme B!)
  dim([px - 310, py], [px - 310, py + L], -58, 'L = 1.00 m', { u: eo(seg(t, 8.0, 9.2)), size: 25 });

  // 6. Numbered part balloons (6.8–8.6 s, zero overlap with ledger or A EXTREME!)
  balloon([px - 120, py - 46], [px - 295, py - 95], 1, 'RIGID SUPPORT', { u: eo(seg(t, 6.8, 7.6)) });
  balloon([px - 8, py + 230], [px - 285, py + 215], 2, 'THREAD', { u: eo(seg(t, 7.3, 8.1)) });
  balloon([px + 34, py + L - 10], [px + 195, py + L - 110], 3, 'BOB', { u: eo(seg(t, 7.8, 8.6)) });

  // 7. Live Oscillation Ledger Box (shifted cleanly right: x = 1605..2075, y = 555..975)
  const uLed = eo(seg(t, 10.0, 11.2));
  if (uLed > 0) {
    const lx0 = 1605, ly0 = 555, lx1 = 2075, ly1 = 975;
    knock(rect(lx0, ly0, lx1, ly1));
    line(rect(lx0, ly0, lx1, ly1), { w: LW.det, closed: true, u: uLed });
    line([[lx0, ly0 + 56], [lx1, ly0 + 56]], { w: LW.thin, u: uLed, nib: false });
    text('EXPERIMENT LOG  ·  PERIODICITY', lx0 + 24, ly0 + 38, { size: 19, font: FONT.tech, weight: 700, ls: 2, u: uLed, nib: false });

    // Count up from 1 -> 20 oscillations cleanly during 10.4–12.0 s
    const countP = eo(seg(t, 10.4, 12.0));
    const nOsc = Math.max(1, Math.round(lerp(1, 20, countP)));
    const elapsed = (nOsc * 2.0).toFixed(1);

    text('OSCILLATIONS (n)', lx0 + 26, ly0 + 106, { size: 18, font: FONT.tech, v: 0.78, u: uLed, nib: false });
    text(String(nOsc).padStart(2, '0'), lx1 - 28, ly0 + 112, { size: 42, align: 'right', font: FONT.mono, weight: 500, u: uLed, nib: false });

    line([[lx0 + 20, ly0 + 134], [lx1 - 20, ly0 + 134]], { w: LW.hair, dash: 'hidden', v: 0.55, u: uLed, nib: false });

    text('TOTAL TIME (t)', lx0 + 26, ly0 + 186, { size: 18, font: FONT.tech, v: 0.78, u: uLed, nib: false });
    text(`${elapsed} s`, lx1 - 28, ly0 + 190, { size: 42, align: 'right', font: FONT.mono, weight: 500, u: uLed, nib: false });

    // Formula box highlights on 11.8 s
    const uEq = eo(seg(t, 11.6, 12.8));
    if (uEq > 0) {
      const fx0 = lx0 + 20, fy0 = ly0 + 228, fx1 = lx1 - 20, fy1 = ly1 - 22;
      line(rect(fx0, fy0, fx1, fy1), { w: LW.out, closed: true, u: uEq });
      text('TIME PERIOD   T = t / n', (fx0 + fx1) / 2, fy0 + 48, { size: 22, align: 'center', font: FONT.tech, weight: 700, u: uEq, nib: false });
      text('T = 40 s / 20 = 2.0 s', (fx0 + fx1) / 2, fy0 + 106, { size: 27, align: 'center', font: FONT.mono, weight: 500, u: eo(seg(t, 12.1, 13.2)), nib: false });
      text('CONSTANT FOR FIXED LENGTH L', (fx0 + fx1) / 2, fy0 + 148, { size: 16, align: 'center', font: FONT.tech, v: 0.82, u: eo(seg(t, 12.8, 13.8)), nib: false });
    }
  }

  // 8. Phantom cutting-plane line SECTION A–A sweeping across pivot (14.8–16.0 s, stays on sheet for finale!)
  const uSec = eo(seg(t, 14.85, 15.85));
  if (uSec > 0) {
    const sx = px;
    const yTop = py - 110, yBot = py + 310;
    line([[sx, yTop], [sx, yBot]], { w: LW.out, dash: 'phantom', u: uSec });
    if (uSec > 0.7) {
      const uA = clamp((uSec - 0.7) / 0.3, 0, 1);
      // Section arrows pointing right into the cutaway
      line([[sx, yTop], [sx + 52, yTop]], { w: LW.out, u: uA, nib: false });
      line([[sx, yBot], [sx + 52, yBot]], { w: LW.out, u: uA, nib: false });
      text('A', sx + 68, yTop + 10, { size: 30, font: FONT.tech, weight: 700, u: uA, nib: false });
      text('A', sx + 68, yBot + 10, { size: 30, font: FONT.tech, weight: 700, u: uA, nib: false });
      text('SECTION A–A  (CUTAWAY)', sx + 22, yBot + 48, { size: 19, font: FONT.mono, u: uA, nib: false });
    }
  }
}

function drawFig2Schematic(t) {
  // Orthographic miniature section schematic in bottom-centre (x = 960..2150, y = 1480..2040)
  // Visible in the grand wide finale so the whole sheet feels richly engineered!
  const u = eo(seg(t, 34.0, 36.5));
  if (u <= 0) return;

  const bx = 940, by = 1495, bw = 1140, bh = 515;
  line(rect(bx, by, bx + bw, by + bh), { w: LW.thin, dash: 'hidden', closed: true, v: 0.65, u, nib: false });
  text('FIG. 2  ·  SECTION A–A  (ESCAPEMENT & SPEEDOMETER COUPLED)', bx + 22, by - 16, {
    size: 26, font: FONT.hand, u, nib: false
  });

  // Left: Escapement gear schematic ticking on beat
  const gx = bx + 230, gy = by + 265;
  const stepIdx = Math.floor(t / 0.5);
  const frac = (t / 0.5) - stepIdx;
  const toothRot = (stepIdx + eo(clamp(frac / 0.35, 0, 1))) * (TAU / 12);
  solid(gearPts(gx, gy, 12, 16, toothRot), { w: LW.det, u });
  line(circ(gx, gy, 42, 32), { w: LW.thin, closed: true, u, nib: false });
  text('12T ESCAPE WHEEL', gx, gy + 165, { size: 18, align: 'center', font: FONT.mono, u, nib: false });

  // Drive shaft dashed connector
  line([[gx + 115, gy], [bx + 610, gy]], { w: LW.det, dash: 'center', u, nib: false });
  text('DRIVE SHAFT', bx + 470, gy - 18, { size: 17, align: 'center', font: FONT.mono, u, nib: false });

  // Right: Speedometer & Odometer orthographic dial
  const dx = bx + 785, dy = by + 255, dr = 145;
  line(circ(dx, dy, dr, 48), { w: LW.out, closed: true, u, nib: false });
  line(circ(dx, dy, dr - 16, 48, Math.PI * 0.8, Math.PI * 2.2), { w: LW.thin, u, nib: false });
  // Needle at 72 km/h
  const na = Math.PI * 0.8 + (72 / 120) * (Math.PI * 1.4);
  line([[dx, dy], [dx + Math.cos(na) * (dr - 28), dy + Math.sin(na) * (dr - 28)]], { w: LW.out, u, nib: false });
  solid(circ(dx, dy, 12, 20), { w: LW.det, u });
  // Odometer readout box
  line(rect(dx - 68, dy + 42, dx + 68, dy + 82), { w: LW.thin, closed: true, u, nib: false });
  text('00142.9 km', dx, dy + 69, { size: 19, align: 'center', font: FONT.mono, u, nib: false });
  text('72 km/h  =  20 m/s', dx, dy + 178, { size: 20, align: 'center', font: FONT.mono, weight: 500, u, nib: false });
}

function drawFig3Graph(t) {
  const uAx = eo(seg(t, 36.2, 37.5));
  if (uAx <= 0) return;

  // Graph coordinate frame on right side of Blueprint sheet
  const ox = 2360, oy = 1320;      // origin (t=0, d=0)
  const gxW = 960, gxH = 840;      // 12 s wide (80 units/s), 120 m tall (7 units/m)
  const X = sec => ox + (sec / 12) * gxW;
  const Y = dist => oy - (dist / 120) * gxH;

  text('FIG. 3  ·  DISTANCE–TIME GRAPH', ox, oy - gxH - 72, { size: 34, font: FONT.hand, u: uAx, nib: false });
  line([[ox, oy - gxH - 58], [ox + 490, oy - gxH - 58]], { w: LW.hair, u: uAx, nib: false });

  // Faint coordinate grid inside graph
  const uGrid = eo(seg(t, 36.6, 37.6));
  if (uGrid > 0) {
    for (let s = 2; s <= 12; s += 2) {
      line([[X(s), oy], [X(s), Y(120)]], { w: LW.hair, dash: 'dot', v: 0.45, u: uGrid, nib: false });
      text(`${s}`, X(s), oy + 34, { size: 21, align: 'center', font: FONT.mono, u: uGrid, nib: false });
    }
    for (let d = 20; d <= 120; d += 20) {
      line([[ox, Y(d)], [X(12), Y(d)]], { w: LW.hair, dash: 'dot', v: 0.45, u: uGrid, nib: false });
      text(`${d}`, ox - 18, Y(d) + 7, { size: 21, align: 'right', font: FONT.mono, u: uGrid, nib: false });
    }
    text('0', ox - 16, oy + 32, { size: 21, align: 'right', font: FONT.mono, u: uGrid, nib: false });
  }

  // Crisp X and Y axes with arrows
  line([[ox, oy], [X(12) + 40, oy]], { w: LW.out, u: uAx });
  line([[ox, oy], [ox, Y(120) - 42]], { w: LW.out, u: uAx });
  if (uAx > 0.85) {
    line([[X(12) + 26, oy - 9], [X(12) + 42, oy], [X(12) + 26, oy + 9]], { w: LW.det, nib: false });
    line([[ox - 9, Y(120) - 28], [ox, Y(120) - 44], [ox + 9, Y(120) - 28]], { w: LW.det, nib: false });
    text('TIME   t  (s)  →', ox + gxW / 2, oy + 82, { size: 24, align: 'center', font: FONT.tech, weight: 700, ls: 2, u: uAx, nib: false });
    text('DISTANCE   d  (m)  →', ox - 86, oy - gxH / 2, { size: 24, align: 'center', rot: -Math.PI / 2, font: FONT.tech, weight: 700, ls: 2, u: uAx, nib: false });
  }

  // 1. Uniform Motion straight line: (0,0) -> (6,60) [10 m/s] (37.8–41.4 s)
  const uUnif = eo(seg(t, 37.8, 41.2));
  if (uUnif > 0) {
    const pStart = [X(0), Y(0)], pEnd = [X(6), Y(60)];
    line([pStart, pEnd], { w: LW.out * 1.15, u: uUnif });
    // Plotted points (2,20), (4,40), (6,60)
    for (const [ts, ds] of [[2, 20], [4, 40], [6, 60]]) {
      const thresh = ts / 6;
      if (uUnif >= thresh * 0.96) {
        knock(circ(X(ts), Y(ds), 9, 20));
        line(circ(X(ts), Y(ds), 9, 24), { w: LW.det, closed: true, nib: false });
      }
    }
    // Slope triangle (2,20) -> (4,20) -> (4,40)
    const uTri = eo(seg(t, 39.4, 41.0));
    if (uTri > 0) {
      const tri = [[X(2), Y(20)], [X(4), Y(20)], [X(4), Y(40)]];
      hatch(tri, { sp: 11, ang: Math.PI / 4, v: 0.45, u: uTri });
      line([[X(2), Y(20)], [X(4), Y(20)], [X(4), Y(40)]], { w: LW.thin, dash: 'hidden', u: uTri, nib: false });
      text('Δt = 2 s', X(3), Y(20) + 32, { size: 20, align: 'center', font: FONT.mono, u: uTri, nib: false });
      text('Δd = 20 m', X(4) + 14, Y(30) + 7, { size: 20, align: 'left', font: FONT.mono, u: uTri, nib: false });
    }
    text('UNIFORM · 10 m/s', X(5.2), Y(64), { size: 24, align: 'right', font: FONT.tech, weight: 700, u: eo(seg(t, 40.0, 41.0)), nib: false });
  }

  // 2. Horizontal AT REST plateau: (6,60) -> (10,60) during Silence 2 (42.0–43.8 s)
  const uRest = eo(seg(t, 42.0, 43.8));
  if (uRest > 0) {
    line([[X(6), Y(60)], [X(10), Y(60)]], { w: LW.out * 1.15, u: uRest });
    if (uRest > 0.92) {
      knock(circ(X(10), Y(60), 9, 20));
      line(circ(X(10), Y(60), 9, 24), { w: LW.det, closed: true, nib: false });
    }
    text('AT REST  ·  v = 0 m/s', X(8.0), Y(60) - 24, {
      size: 24, align: 'center', font: FONT.tech, weight: 700, u: eo(seg(t, 42.4, 43.4)), nib: false
    });
  }

  // 3. Fast Uniform (steeper slope: (0,0) -> (6,120) [20 m/s]) (44.5–45.7 s)
  const uFast = eo(seg(t, 44.5, 45.7));
  if (uFast > 0) {
    line([[X(0), Y(0)], [X(6), Y(120)]], { w: LW.out * 1.25, u: uFast });
    text('FAST · 20 m/s (STEEPER)', X(5.3), Y(112), {
      size: 23, align: 'right', font: FONT.tech, weight: 700, u: eo(seg(t, 45.0, 45.8)), nib: false
    });
  }

  // 4. Slow Uniform (gentler dashed slope: (0,0) -> (12,60) [5 m/s]) (45.8–46.9 s)
  const uSlow = eo(seg(t, 45.8, 46.9));
  if (uSlow > 0) {
    line([[X(0), Y(0)], [X(12), Y(60)]], { w: LW.det, dash: 'hidden', u: uSlow });
    text('SLOW · 5 m/s', X(11.6), Y(48), {
      size: 22, align: 'right', font: FONT.mono, u: eo(seg(t, 46.0, 46.8)), nib: false
    });
  }

  // 5. Non-Uniform Motion (accelerating curve: d = 0.88 * t^2 up to t=11.5s) (46.8–48.2 s)
  const uCurve = eo(seg(t, 46.8, 48.2));
  if (uCurve > 0) {
    const cPts = [];
    for (let i = 0; i <= 48; i++) {
      const ts = (i / 48) * 11.4;
      const ds = Math.min(118, 0.90 * ts * ts);
      cPts.push([X(ts), Y(ds)]);
    }
    line(cPts, { w: LW.out, dash: [18, 8], u: uCurve });
    text('NON-UNIFORM (CURVE)', X(10.8), Y(94), {
      size: 23, align: 'right', font: FONT.tech, weight: 700, u: eo(seg(t, 47.0, 47.8)), nib: false
    });
  }
}

// Single vermilion accent highlight along the steep Fast Uniform slope on the Blueprint overlay
function drawBlueprintVermilionHighlight(t) {
  const uFast = eo(seg(t, 44.5, 45.7));
  if (uFast <= 0) return;
  const ox = 2360, oy = 1320, gxW = 960, gxH = 840;
  const p0 = S(ox, oy);
  const p1 = S(ox + (6 / 12) * gxW * uFast, oy - (120 / 120) * gxH * uFast);
  ov.save();
  ov.strokeStyle = 'rgba(255, 77, 26, 0.88)';
  ov.lineWidth = Math.max(2.5, 4.2 * Math.pow(cam.z, 0.65));
  ov.lineCap = 'round';
  ov.beginPath();
  ov.moveTo(p0[0], p0[1]);
  ov.lineTo(p1[0], p1[1]);
  ov.stroke();
  // Glowing vermilion dot at active tip
  if (uFast < 0.99) {
    ov.fillStyle = '#FF4D1A';
    ov.beginPath();
    ov.arc(p1[0], p1[1], 6, 0, TAU);
    ov.fill();
  }
  ov.restore();
}

function drawStamp(t) {
  if (t < 52.0) return;
  const u = clamp((t - 52.0) / 0.08, 0, 1);
  // Rubber stamp lands cleanly in the open cyanotype sky right above the Title Block!
  const sx = 3090, sy = 1625;
  fxStamp((ctx) => {
    camMatrix(ctx, sx, sy, -0.10);
    ctx.fillStyle = `rgba(0,0,255,${0.95 * u})`;
    ctx.strokeStyle = `rgba(0,0,255,${0.98 * u})`;
    ctx.lineWidth = 7;
    ctx.strokeRect(-270, -72, 540, 144);
    ctx.lineWidth = 3;
    ctx.strokeRect(-257, -59, 514, 118);
    ctx.font = `700 44px ${FONT.tech}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('VERIFIED · T = 2.0 s', 0, -14);
    ctx.font = `500 22px ${FONT.mono}`;
    ctx.fillText('PERIODIC MOTION  ·  v = d / t', 0, 32);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  });
}

function wrapSimple(str, maxChars) {
  const words = str.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > maxChars && cur) {
      lines.push(cur);
      cur = w;
    } else cur = (cur + ' ' + w).trim();
  }
  if (cur) lines.push(cur);
  return lines;
}
