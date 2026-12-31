"use client";

/**
 * Full-Craft Real-Time Lemo-Opuscar Stage for EduX (1920x1080 dual-layer WebGL2 + crisp 2D overlay).
 * Renders all 19 Motion & Time story/explanation scenes deterministically from `(sceneKey, t, speechSec)`.
 */

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  LEMO_FONT,
  LemoDraftingEngine,
  SHEET_H,
  SHEET_W,
  STAGE_H,
  STAGE_W,
  TAU,
  clamp,
  eo,
  eio,
  lerp,
  seg,
} from "./lemoWebGLEngine";

interface Props {
  sceneKey: string;
  headline: string;
  eyebrow: string;
  sub: string;
  narration: string;
  t: number;
  speechSec: number;
}

function splitCaptionSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

// Crisp Blueprint NOTE / n box on native 2D overlay canvas
function drawBlueprintNoteOverlay(
  ov: CanvasRenderingContext2D,
  noteNo: string,
  text: string,
  uIn: number,
  pos: [number, number] = [92, 875]
) {
  if (!text) return;
  ov.save();
  const maxW = 1040;
  ov.font = `400 32px ${LEMO_FONT.hand}`;
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const test = (cur + " " + w).trim();
    if (ov.measureText(test).width > maxW - 155 && cur) {
      lines.push(cur);
      cur = w;
    } else cur = test;
  }
  if (cur) lines.push(cur);

  const lh = 42;
  const boxW = Math.min(maxW, Math.max(...lines.map((l) => ov.measureText(l).width)) + 175);
  const boxH = Math.max(92, lines.length * lh + 30);
  const x = clamp(pos[0], 60, STAGE_W - boxW - 60);
  const y = clamp(pos[1], 60, STAGE_H - boxH - 42);

  ov.fillStyle = "rgba(11, 27, 62, 0.84)";
  ov.fillRect(x, y, boxW, boxH);
  ov.strokeStyle = "rgba(231, 240, 249, 0.94)";
  ov.lineWidth = 1.8;
  ov.strokeRect(x, y, boxW, boxH);
  ov.lineWidth = 0.95;
  ov.strokeRect(x + 5, y + 5, boxW - 10, boxH - 10);
  ov.beginPath();
  ov.moveTo(x + 92, y + 5);
  ov.lineTo(x + 92, y + boxH - 5);
  ov.stroke();
  ov.beginPath();
  ov.moveTo(x, y + boxH);
  ov.lineTo(x - 16, y + boxH + 16);
  ov.stroke();

  ov.fillStyle = "rgba(231, 240, 249, 0.82)";
  ov.textAlign = "center";
  ov.textBaseline = "middle";
  ov.font = `700 13px ${LEMO_FONT.tech}`;
  ov.fillText("NOTE", x + 48, y + boxH * 0.35);
  ov.font = `700 24px ${LEMO_FONT.mono}`;
  ov.fillStyle = "#FFFFFF";
  ov.fillText(noteNo, x + 48, y + boxH * 0.67);

  ov.save();
  ov.beginPath();
  ov.rect(x + 102, y + 6, (boxW - 112) * uIn, boxH - 12);
  ov.clip();
  ov.fillStyle = "#EEF5FC";
  ov.font = `400 32px ${LEMO_FONT.hand}`;
  ov.textAlign = "left";
  ov.textBaseline = "alphabetic";
  const sy = y + (boxH - lines.length * lh) / 2 + 31;
  for (let i = 0; i < lines.length; i++) {
    ov.fillText(lines[i]!, x + 112, sy + i * lh);
  }
  ov.restore();
  ov.restore();
}

// Crisp Line-Art Cutaway paper-plate caption bottom-left
function drawCutawayCaptionOverlay(ov: CanvasRenderingContext2D, text: string, uIn: number) {
  if (!text) return;
  ov.save();
  const x = 86;
  const y = 948;
  ov.font = `600 28px ${LEMO_FONT.sans}`;
  const tw = ov.measureText(text).width;
  const boxW = Math.min(1680, tw + 64);
  const boxH = 66;
  ov.fillStyle = "rgba(246, 245, 240, 0.96)";
  ov.fillRect(x, y, boxW, boxH);
  ov.fillStyle = "#141414";
  ov.fillRect(x, y, 4.5, boxH);
  ov.save();
  ov.beginPath();
  ov.rect(x + 10, y, (boxW - 14) * uIn, boxH);
  ov.clip();
  ov.fillStyle = "#141414";
  ov.textAlign = "left";
  ov.textBaseline = "middle";
  ov.fillText(text, x + 22, y + boxH / 2 + 1);
  ov.restore();
  ov.restore();
}

function drawCutawayPaperFrame(ov: CanvasRenderingContext2D, openFrac: number, header: string) {
  const clipW = Math.round(STAGE_W * openFrac);
  if (clipW <= 1) return;
  ov.save();
  if (openFrac < 0.995) {
    ov.fillStyle = "rgba(6, 14, 30, 0.42)";
    ov.fillRect(clipW, 0, 28, STAGE_H);
  }
  ov.beginPath();
  ov.rect(0, 0, clipW, STAGE_H);
  ov.clip();
  ov.fillStyle = "#F6F5F0";
  ov.fillRect(0, 0, STAGE_W, STAGE_H);
  ov.strokeStyle = "rgba(20,20,20,0.045)";
  ov.lineWidth = 1;
  ov.beginPath();
  for (let x = 40; x < STAGE_W; x += 40) {
    ov.moveTo(x + 0.5, 0);
    ov.lineTo(x + 0.5, STAGE_H);
  }
  for (let y = 40; y < STAGE_H; y += 40) {
    ov.moveTo(0, y + 0.5);
    ov.lineTo(STAGE_W, y + 0.5);
  }
  ov.stroke();
  ov.strokeStyle = "rgba(20,20,20,0.16)";
  ov.beginPath();
  for (let x = 200; x < STAGE_W; x += 200) {
    for (let y = 200; y < STAGE_H; y += 200) {
      ov.moveTo(x - 5, y + 0.5);
      ov.lineTo(x + 6, y + 0.5);
      ov.moveTo(x + 0.5, y - 5);
      ov.lineTo(x + 0.5, y + 6);
    }
  }
  ov.stroke();
  if (openFrac < 0.995) {
    ov.strokeStyle = "#FF4D1A";
    ov.lineWidth = 3;
    ov.beginPath();
    ov.moveTo(clipW - 1.5, 0);
    ov.lineTo(clipW - 1.5, STAGE_H);
    ov.stroke();
  }
  ov.fillStyle = "#5A5955";
  ov.font = `500 13px ${LEMO_FONT.mono}`;
  ov.textAlign = "left";
  ov.letterSpacing = "2px";
  ov.fillText(header, 86, 60);
  ov.letterSpacing = "0px";
  ov.strokeStyle = "rgba(20,20,20,0.22)";
  ov.beginPath();
  ov.moveTo(86, 74);
  ov.lineTo(1834, 74);
  ov.stroke();
  ov.restore();
}

function drawCutawayHatchRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  sp = 9,
  ang = Math.PI / 4,
  col = "rgba(20,20,20,0.34)"
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.strokeStyle = col;
  ctx.lineWidth = 1;
  const diag = Math.hypot(w, h) + sp;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  ctx.beginPath();
  for (let d = -diag; d <= diag; d += sp) {
    ctx.moveTo(cx - s * d - c * diag, cy + c * d - s * diag);
    ctx.lineTo(cx - s * d + c * diag, cy + c * d + s * diag);
  }
  ctx.stroke();
  ctx.restore();
}

function drawCutawayLeader(
  ctx: CanvasRenderingContext2D,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  name: string,
  spec: string,
  u: number,
  accent = false,
  align: "left" | "right" = "left"
) {
  if (u <= 0.01) return;
  const col = accent ? "#FF4D1A" : "#141414";
  const shelf = align === "left" ? 190 : -190;
  ctx.save();
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.arc(ax, ay, 4.2, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = col;
  ctx.lineWidth = accent ? 1.8 : 1.4;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(lerp(ax, bx, Math.min(1, u * 1.6)), lerp(ay, by, Math.min(1, u * 1.6)));
  if (u > 0.5) {
    ctx.lineTo(bx + shelf * clamp((u - 0.5) * 2, 0, 1), by);
  }
  ctx.stroke();
  if (u > 0.45) {
    const tx = align === "left" ? bx + 8 : bx - 8;
    ctx.textAlign = align;
    ctx.fillStyle = col;
    ctx.font = `600 20px ${LEMO_FONT.sans}`;
    ctx.fillText(name, tx, by - 8);
    ctx.fillStyle = "#5A5955";
    ctx.font = `500 15px ${LEMO_FONT.mono}`;
    ctx.fillText(spec, tx, by + 18);
  }
  ctx.restore();
}

// Detailed Blueprint Sheet Border + Zone Ticks (1..6, A..D) + Double-Underline Header
function drawBlueprintSheetChrome(E: LemoDraftingEngine, figHeader: string, title: string, t: number) {
  const m1 = 56, m2 = 74;
  const u = eo(seg(t, 0, 0.7));
  E.line(E.rect(m1, m1, SHEET_W - m1, SHEET_H - m1), { w: E.LW.out, closed: true, u, nib: false });
  E.line(E.rect(m2, m2, SHEET_W - m2, SHEET_H - m2), { w: E.LW.thin, closed: true, u, nib: false });
  if (u > 0.5) {
    for (let i = 1; i < 6; i++) {
      const x = m2 + ((SHEET_W - 2 * m2) * i) / 6;
      E.line([[x, m1], [x, m2]], { w: E.LW.hair, nib: false });
      E.line([[x, SHEET_H - m2], [x, SHEET_H - m1]], { w: E.LW.hair, nib: false });
    }
    for (let i = 0; i < 6; i++) {
      const x = m2 + ((SHEET_W - 2 * m2) * (i + 0.5)) / 6;
      E.text(String(i + 1), x, m1 + 14, { size: 13, font: LEMO_FONT.tech, align: "center", v: 0.72, nib: false });
    }
    const rows = ["A", "B", "C", "D"];
    for (let i = 1; i < 4; i++) {
      const y = m2 + ((SHEET_H - 2 * m2) * i) / 4;
      E.line([[m1, y], [m2, y]], { w: E.LW.hair, nib: false });
      E.line([[SHEET_W - m2, y], [SHEET_W - m1, y]], { w: E.LW.hair, nib: false });
    }
    for (let i = 0; i < 4; i++) {
      const y = m2 + ((SHEET_H - 2 * m2) * (i + 0.5)) / 4;
      E.text(rows[i]!, m1 + 9, y + 5, { size: 13, font: LEMO_FONT.tech, align: "center", v: 0.72, nib: false });
    }
  }
  E.text(figHeader, SHEET_W / 2, 134, { size: 21, font: LEMO_FONT.tech, weight: 700, ls: 6, align: "center", u, nib: false, v: 0.82 });
  E.text(title.toUpperCase(), SHEET_W / 2, 202, { size: 56, font: LEMO_FONT.hand, ls: 4, align: "center", u, nib: false });
  E.line([[SHEET_W / 2 - 460, 218], [SHEET_W / 2 + 460, 218]], { w: E.LW.det, u, nib: false });
  E.line([[SHEET_W / 2 - 460, 227], [SHEET_W / 2 + 460, 227]], { w: E.LW.hair, u, nib: false });
}

// Detailed Blueprint Drafting Illustrations for Vehicles (NO ugly plain boxes!)
function drawBlueprintBus(E: LemoDraftingEngine, x: number, y: number, wheelRot: number) {
  // Bus hull silhouette
  E.solid([[x - 74, y - 62], [x + 62, y - 62], [x + 76, y - 34], [x + 76, y - 8], [x - 74, y - 8]], { w: E.LW.out });
  // Cabin windows + windshield
  for (const wx of [-56, -24, 8, 36]) {
    E.line(E.rect(x + wx, y - 52, x + wx + 22, y - 30), { w: E.LW.thin, closed: true, nib: false });
  }
  E.line([[x - 72, y - 22], [x + 74, y - 22]], { w: E.LW.hair, nib: false });
  // Spoked wheels
  for (const wx of [x - 42, x + 42]) {
    E.solid(E.circ(wx, y - 4, 15, 22), { w: E.LW.det });
    E.line(E.circ(wx, y - 4, 6, 14), { w: E.LW.hair, closed: true, nib: false });
    E.line([[wx + Math.cos(wheelRot) * 13, y - 4 + Math.sin(wheelRot) * 13], [wx - Math.cos(wheelRot) * 13, y - 4 - Math.sin(wheelRot) * 13]], { w: E.LW.hair, nib: false });
  }
}

function drawBlueprintBicycle(E: LemoDraftingEngine, x: number, y: number, wheelRot: number) {
  const r = 18;
  for (const wx of [x - 32, x + 32]) {
    E.line(E.circ(wx, y - r, r, 24), { w: E.LW.out, closed: true, nib: false });
    E.line(E.circ(wx, y - r, 4, 12), { w: E.LW.thin, closed: true, nib: false });
    for (let k = 0; k < 3; k++) {
      const a = wheelRot + (k * Math.PI) / 3;
      E.line([[wx + Math.cos(a) * r, y - r + Math.sin(a) * r], [wx - Math.cos(a) * r, y - r - Math.sin(a) * r]], { w: E.LW.hair, nib: false });
    }
  }
  // Diamond bicycle frame, saddle & handlebars
  E.line([[x - 32, y - r], [x - 4, y - r], [x + 22, y - 42], [x - 14, y - 42], [x - 32, y - r]], { w: E.LW.det, nib: false });
  E.line([[x - 4, y - r], [x - 16, y - 50]], { w: E.LW.det, nib: false });
  E.line([[x - 24, y - 50], [x - 8, y - 50]], { w: E.LW.out, nib: false }); // saddle
  E.line([[x + 32, y - r], [x + 18, y - 54], [x + 28, y - 58]], { w: E.LW.det, nib: false }); // fork + handlebar
}

function drawBlueprintRunner(E: LemoDraftingEngine, x: number, y: number, stridePhase: number) {
  const s = Math.sin(stridePhase) * 14;
  E.solid(E.circ(x + 2, y - 56, 9, 18), { w: E.LW.det }); // head
  E.line([[x + 2, y - 47], [x - 2, y - 24]], { w: E.LW.out, nib: false }); // torso
  E.line([[x - 2, y - 24], [x - 2 + s, y]], { w: E.LW.det, nib: false }); // front leg
  E.line([[x - 2, y - 24], [x - 2 - s, y]], { w: E.LW.det, nib: false }); // back leg
  E.line([[x, y - 42], [x - s * 0.9, y - 26]], { w: E.LW.thin, nib: false }); // arm
  E.line([[x, y - 42], [x + s * 0.9, y - 26]], { w: E.LW.thin, nib: false }); // arm
}

// Render the exact scene choreography for (sceneKey, t, dur)
function renderMotionTimeScene(
  E: LemoDraftingEngine,
  sceneKey: string,
  headline: string,
  t: number,
  dur: number,
  sentences: string[]
) {
  const p = clamp(t / Math.max(4, dur), 0, 1);
  const isCutaway = sceneKey.startsWith("mt-13-4");

  // Blueprint sheet camera choreography (smooth, spacious framing across 3200x1960 sheet)
  let camX = lerp(1550, 1650, eio(p));
  let camY = lerp(940, 965, eio(p));
  let camZ = lerp(0.68, 0.64, eio(p));
  let obl = 0;

  if (sceneKey === "mt-13-2-india") {
    obl = 0.44 * eio(seg(p, 0.3, 0.72));
    camZ = lerp(0.68, 0.63, eio(p));
  } else if (sceneKey === "mt-13-3-parts") {
    camX = lerp(1580, 1600, eio(p));
    camY = lerp(910, 985, eio(p));
    camZ = lerp(0.74, 0.66, eio(p));
    obl = 0.38 * eio(seg(p, 0.15, 0.55));
  } else if (sceneKey === "mt-13-5-slope") {
    camX = lerp(1580, 1710, eio(seg(p, 0.2, 0.8)));
    camY = lerp(980, 900, eio(seg(p, 0.2, 0.8)));
    camZ = lerp(0.66, 0.80, eio(seg(p, 0.2, 0.8)));
  } else if (sceneKey === "mt-13-5-summary") {
    const bump = p > 0.78 && p < 0.83 ? Math.exp(-(p - 0.78) * 90) * Math.sin((p - 0.78) * 240) * 16 : 0;
    camX = lerp(1880, 1600, eio(seg(p, 0.1, 0.65)));
    camY = lerp(910, 980, eio(seg(p, 0.1, 0.65))) + bump;
    camZ = lerp(0.72, 0.54, eio(seg(p, 0.1, 0.65)));
    obl = 0.42;
  }

  E.clear();
  E.setCam({ x: camX, y: camY, z: camZ, r: 0 });
  E.proj.k = obl;

  // =========================================================================
  // BLUEPRINT SCENES (Acts 13.1, 13.2, 13.3, 13.5)
  // =========================================================================
  if (!isCutaway) {
    drawBlueprintSheetChrome(E, "NCERT CLASS VII  ·  PHYSICS  ·  MOTION & TIME", headline, t);

    if (sceneKey === "mt-13-1-hook") {
      const lx0 = 780, lx1 = 2480;
      const lanes = [
        { y: 520, name: "SCHOOL BUS", speed: 15, kind: "bus" },
        { y: 760, name: "BICYCLE", speed: 5, kind: "bike" },
        { y: 1000, name: "WALKING KID", speed: 2, kind: "kid" },
      ] as const;
      const raceU = eo(seg(p, 0.12, 0.88));
      const simT = raceU * 5.0;

      // Baseline distance scale ruler
      E.line([[lx0, 1135], [lx1, 1135]], { w: E.LW.det, u: eo(seg(t, 0.1, 0.6)), nib: false });
      for (let m = 0; m <= 80; m += 20) {
        const rx = lx0 + (m / 80) * (lx1 - lx0);
        E.line([[rx, 1122], [rx, 1148]], { w: E.LW.thin, nib: false });
        E.text(`${m} m`, rx, 1185, { size: 22, font: LEMO_FONT.mono, align: "center", nib: false });
      }

      for (let i = 0; i < lanes.length; i++) {
        const L = lanes[i]!;
        E.line([[lx0, L.y], [lx1, L.y]], { w: E.LW.thin, dash: "center", u: eo(seg(t, 0.1, 0.8)), nib: false });
        const distNow = L.speed * simT;
        const curX = lx0 + (distNow / 80) * (lx1 - lx0);
        E.line([[lx0, L.y], [curX, L.y]], { w: E.LW.out, u: 1, nib: false });
        for (let s = 1; s <= Math.floor(simT); s++) {
          const tx = lx0 + ((L.speed * s) / 80) * (lx1 - lx0);
          E.solid(E.circ(tx, L.y, 7, 16), { w: E.LW.det });
          E.text(`${s}s`, tx, L.y + 34, { size: 20, font: LEMO_FONT.mono, align: "center", nib: false });
        }
        if (L.kind === "bus") drawBlueprintBus(E, curX, L.y - 8, simT * 4.5);
        else if (L.kind === "bike") drawBlueprintBicycle(E, curX, L.y - 8, simT * 2.5);
        else drawBlueprintRunner(E, curX, L.y - 8, simT * 4.0);

        E.nibsList.push([curX, L.y, 0]);
        E.text(L.name, lx0 - 28, L.y - 10, { size: 26, font: LEMO_FONT.tech, weight: 700, align: "right", nib: false });
        E.text(`${L.speed} m/s`, lx0 - 28, L.y + 22, { size: 22, font: LEMO_FONT.mono, align: "right", v: 0.8, nib: false });
        if (i === 0 && curX - lx0 > 120) {
          E.dim([lx0, L.y - 98], [curX, L.y - 98], 0, `d = ${distNow.toFixed(0)} m`, 1);
        }
      }
      if (p > 0.72) {
        E.stamp(2250, 1245, "SPEED = d ÷ t", "MORE DISTANCE / SECOND", eo(seg(p, 0.72, 0.82)));
      }
    } else if (sceneKey === "mt-13-1-types") {
      const boxes = [
        { x: 960, title: "FIG. 1A · STRAIGHT LINE", sub: "RECTILINEAR MOTION" },
        { x: 1600, title: "FIG. 1B · CIRCULAR", sub: "CIRCULAR MOTION" },
        { x: 2240, title: "FIG. 1C · PERIODIC", sub: "REPEATING MOTION" },
      ];
      boxes.forEach((b, i) => {
        const uBox = eo(seg(p, i * 0.18, i * 0.18 + 0.22));
        E.line(E.rect(b.x - 270, 390, b.x + 270, 1080), { w: E.LW.det, closed: true, u: uBox, nib: false });
        E.text(b.title, b.x, 448, { size: 24, font: LEMO_FONT.tech, weight: 700, align: "center", u: uBox, nib: false });
        E.text(b.sub, b.x, 1035, { size: 21, font: LEMO_FONT.mono, align: "center", u: uBox, nib: false, v: 0.85 });
      });
      // 1A: Detailed rolling bicycle on straight path
      const bx = lerp(780, 1140, (t * 0.22) % 1);
      E.line([[740, 840], [1180, 840]], { w: E.LW.det, u: eo(seg(p, 0.08, 0.3)), nib: false });
      drawBlueprintBicycle(E, bx, 838, t * 2.5);
      // 1B: 3-blade ceiling fan with circular dashed orbit
      const fx = 1600, fy = 710;
      E.line(E.circ(fx, fy, 175, 48), { w: E.LW.thin, dash: "hidden", closed: true, u: eo(seg(p, 0.22, 0.45)) });
      E.solid(E.circ(fx, fy, 26, 24), { w: E.LW.out });
      for (let k = 0; k < 3; k++) {
        const a = t * 2.8 + (k * TAU) / 3;
        E.solid([[fx + Math.cos(a - 0.16) * 28, fy + Math.sin(a - 0.16) * 28], [fx + Math.cos(a - 0.07) * 165, fy + Math.sin(a - 0.07) * 165], [fx + Math.cos(a + 0.07) * 165, fy + Math.sin(a + 0.07) * 165], [fx + Math.cos(a + 0.16) * 28, fy + Math.sin(a + 0.16) * 28]], { w: E.LW.det });
      }
      // 1C: Swinging pendulum
      const px = 2240, py = 520, ang = 0.42 * Math.sin(Math.PI * t);
      E.solid(E.rect(px - 80, py - 24, px + 80, py), { w: E.LW.det });
      E.line([[px, py], [px, py + 340]], { w: E.LW.hair, dash: "center", nib: false });
      E.line([[px, py], [px + Math.sin(ang) * 310, py + Math.cos(ang) * 310]], { w: E.LW.det });
      E.solid(E.circ(px + Math.sin(ang) * 310, py + Math.cos(ang) * 310, 32, 28), { w: E.LW.out });
    } else if (sceneKey === "mt-13-1-uniform") {
      const x0 = 780, x1 = 2420;
      E.text("UNIFORM MOTION  (EQUAL DISTANCE EVERY SECOND)", x0, 440, { size: 28, font: LEMO_FONT.tech, weight: 700, u: eo(seg(p, 0.05, 0.25)) });
      E.line([[x0, 560], [x1, 560]], { w: E.LW.out, u: eo(seg(p, 0.1, 0.4)) });
      for (let k = 0; k <= 4; k++) {
        const x = lerp(x0, x1, k / 4);
        E.solid(E.circ(x, 560, 10, 18), { w: E.LW.det, u: eo(seg(p, 0.1 + k * 0.08, 0.25 + k * 0.08)) });
        E.text(`${k}s (${k * 10}m)`, x, 616, { size: 22, font: LEMO_FONT.mono, align: "center", u: eo(seg(p, 0.2, 0.5)), nib: false });
        if (k < 4) E.dim([x, 510], [lerp(x0, x1, (k + 1) / 4), 510], 0, "10 m", eo(seg(p, 0.35, 0.6)));
      }
      E.text("NON-UNIFORM MOTION  (REAL TRAFFIC: SPEEDS UP & STOPS)", x0, 815, { size: 28, font: LEMO_FONT.tech, weight: 700, u: eo(seg(p, 0.35, 0.55)) });
      E.line([[x0, 930], [x1, 930]], { w: E.LW.out, u: eo(seg(p, 0.4, 0.7)) });
      const stops = [0, 0.14, 0.58, 0.58, 1.0];
      const lbls = ["0s (0m)", "1s (4m)", "2s (18m)", "3s (STOP!)", "4s (32m)"];
      for (let k = 0; k < stops.length; k++) {
        const x = lerp(x0, x1, stops[k]!);
        E.solid(E.circ(x, 930 + (k === 3 ? 36 : 0), 10, 18), { w: E.LW.det, u: eo(seg(p, 0.45 + k * 0.07, 0.6 + k * 0.07)) });
        E.text(lbls[k]!, x, 1002 + (k === 3 ? 34 : 0), { size: 22, font: LEMO_FONT.mono, align: "center", u: eo(seg(p, 0.55, 0.8)), nib: false });
      }
    } else if (sceneKey === "mt-13-1-worked") {
      const bx = 800, by = 380;
      E.solid(E.rect(bx, by, bx + 1600, by + 760), { w: E.LW.out, u: eo(seg(p, 0.05, 0.25)) });
      E.line([[bx, by + 150], [bx + 1600, by + 150]], { w: E.LW.det, u: eo(seg(p, 0.15, 0.3)), nib: false });
      E.text("SPEED FORMULA:   v = d ÷ t", bx + 800, by + 98, { size: 48, font: LEMO_FONT.tech, weight: 700, align: "center", u: eo(seg(p, 0.1, 0.35)) });
      E.text("EXAMPLE 1:   100 m in 20 s   →   100 ÷ 20 = 5 m/s", bx + 95, by + 275, { size: 34, font: LEMO_FONT.mono, u: eo(seg(p, 0.28, 0.48)) });
      E.text("EXAMPLE 2:   240 km in 4 h   →   240 ÷ 4 = 60 km/h", bx + 95, by + 375, { size: 34, font: LEMO_FONT.mono, u: eo(seg(p, 0.45, 0.65)) });
      E.line([[bx + 90, by + 460], [bx + 1510, by + 460]], { w: E.LW.thin, dash: "hidden", u: eo(seg(p, 0.55, 0.7)), nib: false });
      E.text("MAGIC CONVERSION:   m/s  × 3.6  =  km/h", bx + 800, by + 565, { size: 38, font: LEMO_FONT.tech, weight: 700, align: "center", u: eo(seg(p, 0.6, 0.78)) });
      E.text("20 m/s × 3.6 = 72 km/h     |     36 km/h ÷ 3.6 = 10 m/s", bx + 800, by + 660, { size: 30, font: LEMO_FONT.mono, align: "center", u: eo(seg(p, 0.72, 0.88)) });
      if (p > 0.78) E.stamp(2180, 1215, "VERIFIED · × 3.6", "SI UNIT: m/s", eo(seg(p, 0.78, 0.88)));
    } else if (sceneKey === "mt-13-2-hook") {
      const cx = 1600, cy = 790;
      E.line(E.circ(cx, cy, 420, 72), { w: E.LW.thin, dash: "center", closed: true, u: eo(seg(p, 0.08, 0.45)) });
      E.solid(E.circ(cx, cy, 82, 36), { w: E.LW.out, u: eo(seg(p, 0.05, 0.25)) });
      E.hatch(E.circ(cx, cy, 76, 28), { sp: 11, u: eo(seg(p, 0.12, 0.35)) });
      E.text("SUN", cx, cy + 10, { size: 28, font: LEMO_FONT.tech, weight: 700, align: "center", nib: false });
      const eAng = -0.6 + p * TAU * 0.85;
      const ex = cx + Math.cos(eAng) * 420;
      const ey = cy + Math.sin(eAng) * 420;
      E.line(E.circ(ex, ey, 105, 40), { w: E.LW.hair, dash: "hidden", closed: true, nib: false });
      E.solid(E.circ(ex, ey, 36, 28), { w: E.LW.out });
      const mAng = t * 1.8;
      const mx = ex + Math.cos(mAng) * 105;
      const my = ey + Math.sin(mAng) * 105;
      E.solid(E.circ(mx, my, 13, 18), { w: E.LW.det });
      E.balloon([ex, ey], [ex + 190, ey - 105], 1, "EARTH (1 DAY SPIN)", eo(seg(p, 0.25, 0.45)));
      E.balloon([mx, my], [mx + 150, my + 85], 2, "MOON (1 MONTH)", eo(seg(p, 0.42, 0.62)));
      E.balloon([cx + 420, cy], [cx + 580, cy + 30], 3, "ORBIT = 1 YEAR", eo(seg(p, 0.58, 0.78)));
    } else if (sceneKey === "mt-13-2-india") {
      const cx = 1520, cy = 980;
      E.line(E.circ(cx, cy - 30, 480, 52, Math.PI * 0.08, Math.PI * 0.92), { w: E.LW.out, u: eo(seg(p, 0.08, 0.35)) });
      const gnomon: Array<[number, number]> = [[cx - 40, cy - 20], [cx + 350, cy - 20], [cx + 350, cy - 370]];
      E.solid(gnomon, { th: 88, w: E.LW.out, u: eo(seg(p, 0.2, 0.5)) });
      E.hatch(gnomon, { sp: 16, u: eo(seg(p, 0.35, 0.6)) });
      const sa = lerp(Math.PI * 1.15, Math.PI * 1.85, (t * 0.12) % 1);
      const sx = cx + Math.cos(sa) * 620;
      const sy = cy - 50 + Math.sin(sa) * 440;
      E.solid(E.circ(sx, sy, 32, 24), { w: E.LW.out });
      E.line([[sx, sy], [cx + 350, cy - 370], [cx + 350 - Math.cos(sa) * 290, cy + 230]], { w: E.LW.thin, dash: "hidden" });
      E.balloon([cx + 250, cy - 170], [cx - 240, cy - 290], 1, "SAMRAT YANTRA GNOMON", eo(seg(p, 0.45, 0.7)));
      E.dim([cx - 40, cy + 440], [cx + 350, cy + 440], 0, "JAIPUR STONE SUNDIAL", eo(seg(p, 0.6, 0.85)));
    } else if (sceneKey === "mt-13-2-units") {
      const lx = 780;
      const rows = ["60 SECONDS  =  1 MINUTE", "60 MINUTES  =  1 HOUR", "24 HOURS    =  1 DAY", "365 DAYS    =  1 YEAR"];
      rows.forEach((r, i) => {
        const u = eo(seg(p, i * 0.14, i * 0.14 + 0.22));
        E.solid(E.rect(lx, 420 + i * 162, lx + 820, 535 + i * 162), { w: E.LW.det, u });
        E.text(r, lx + 410, 492 + i * 162, { size: 30, font: LEMO_FONT.mono, align: "center", u, nib: false });
      });
      const qx = 2080, qy = 830;
      const vib = Math.sin(t * 28) * 8;
      E.line(E.circ(qx, qy - 80, 210, 44), { w: E.LW.thin, dash: "center", closed: true, u: eo(seg(p, 0.35, 0.6)) });
      E.line([[qx - 20, qy + 45], [qx - 20, qy - 40], [qx - 58 - vib, qy - 225]], { w: E.LW.out, u: eo(seg(p, 0.4, 0.7)) });
      E.line([[qx + 20, qy + 45], [qx + 20, qy - 40], [qx + 58 + vib, qy - 225]], { w: E.LW.out, u: eo(seg(p, 0.4, 0.7)) });
      E.text("QUARTZ CRYSTAL", qx, qy + 180, { size: 28, font: LEMO_FONT.tech, weight: 700, align: "center", u: eo(seg(p, 0.6, 0.8)), nib: false });
      E.text("32,768 VIBRATIONS / s", qx, qy + 225, { size: 24, font: LEMO_FONT.mono, align: "center", u: eo(seg(p, 0.68, 0.88)), v: 0.85, nib: false });
    } else if (sceneKey === "mt-13-3-hook") {
      const px = 1600, py = 350, L = 470;
      const ang = 0.40 * Math.sin(Math.PI * t);
      E.line([[px, py], [px, py + L + 95]], { w: E.LW.hair, dash: "center", nib: false });
      const bx = px + Math.sin(ang) * L, by = py + Math.cos(ang) * L;
      E.line([[px, py], [bx, by]], { w: E.LW.det });
      E.solid([[bx - 52, by - 18], [bx + 52, by - 18], [bx + 36, by + 36], [bx - 36, by + 36]], { w: E.LW.out });
      E.solid(E.circ(bx, by - 28, 14, 18), { w: E.LW.det });
      E.balloon([bx + 52, by], [bx + 210, by - 50], 1, "CATHEDRAL LAMP", eo(seg(p, 0.15, 0.4)));
      const hx0 = 920, hx1 = 2280, hy = 1100;
      E.line([[hx0, hy], [hx1, hy]], { w: E.LW.thin, dash: "hidden", nib: false });
      const pulsePts: Array<[number, number]> = [];
      for (let i = 0; i <= 120; i++) {
        const x = lerp(hx0, hx1, i / 120);
        const ph = (i / 20) % 1;
        const spike = ph > 0.4 && ph < 0.5 ? -62 : ph >= 0.5 && ph < 0.58 ? 30 : 0;
        pulsePts.push([x, hy + spike]);
      }
      E.line(pulsePts, { w: E.LW.out, u: eo(seg(p, 0.25, 0.9)) });
      E.text("GALILEO'S PULSE: SAME BEATS EVERY SWING!", 1600, 1195, { size: 30, font: LEMO_FONT.tech, weight: 700, align: "center", u: eo(seg(p, 0.5, 0.8)), nib: false });
    } else if (sceneKey === "mt-13-3-parts") {
      const px = 1600, py = 390, L = 540, maxA = 0.46;
      const ph = (p * 1.5) % 1;
      const ang = maxA * Math.sin(ph * TAU);
      E.line([[px, py], [px, py + L + 150]], { w: E.LW.thin, dash: "center", nib: false });
      E.solid(E.rect(px - 190, py - 40, px + 190, py), { th: 42, w: E.LW.out });
      E.hatch(E.rect(px - 190, py - 40, px + 190, py), { sp: 12 });
      const ax = px + Math.sin(maxA) * L, ay = py + Math.cos(maxA) * L;
      const bxp = px - Math.sin(maxA) * L, byp = py + Math.cos(maxA) * L;
      E.line(E.circ(px, py, L, 48, Math.PI / 2 - maxA, Math.PI / 2 + maxA), { w: E.LW.det, dash: "hidden" });
      E.line(E.circ(ax, ay, 46, 32), { w: E.LW.thin, dash: "hidden", closed: true, nib: false });
      E.line(E.circ(bxp, byp, 46, 32), { w: E.LW.thin, dash: "hidden", closed: true, nib: false });
      const cx = px + Math.sin(ang) * L, cy = py + Math.cos(ang) * L;
      E.line([[px, py], [cx, cy]], { w: E.LW.det });
      E.solid(E.circ(cx, cy, 46, 36), { th: 52, w: E.LW.out });
      E.text("B (EXTREME)", bxp - 15, byp + 104, { size: 28, font: LEMO_FONT.tech, weight: 700, align: "center", nib: false });
      E.text("O (MEAN)", px, py + L + 118, { size: 30, font: LEMO_FONT.tech, weight: 700, align: "center", nib: false });
      E.text("A (EXTREME)", ax + 15, ay + 104, { size: 28, font: LEMO_FONT.tech, weight: 700, align: "center", nib: false });
      E.dim([px - 310, py], [px - 310, py + L], -55, "L = 1.00 m", eo(seg(p, 0.2, 0.55)));
      E.text("1 OSCILLATION  =  O → A → O → B → O", px, py + L + 190, { size: 30, font: LEMO_FONT.mono, align: "center", u: eo(seg(p, 0.35, 0.7)), nib: false });
    } else if (sceneKey === "mt-13-3-activity") {
      const px = 1120, py = 380, L = 520;
      const ang = 0.42 * Math.sin(Math.PI * t);
      E.line([[px, py], [px, py + L + 80]], { w: E.LW.hair, dash: "center", nib: false });
      E.solid(E.rect(px - 150, py - 32, px + 150, py), { w: E.LW.out });
      E.line([[px, py], [px + Math.sin(ang) * L, py + Math.cos(ang) * L]], { w: E.LW.det });
      E.solid(E.circ(px + Math.sin(ang) * L, py + Math.cos(ang) * L, 44, 32), { w: E.LW.out });
      const lx = 1600, ly = 410;
      const nOsc = Math.max(1, Math.round(lerp(1, 20, eo(seg(p, 0.1, 0.68)))));
      E.solid(E.rect(lx, ly, lx + 780, ly + 620), { w: E.LW.out, u: eo(seg(p, 0.05, 0.2)) });
      E.line([[lx, ly + 96], [lx + 780, ly + 96]], { w: E.LW.det, nib: false });
      E.text("NCERT ACTIVITY LOG", lx + 390, ly + 62, { size: 28, font: LEMO_FONT.tech, weight: 700, align: "center", nib: false });
      E.text(`OSCILLATIONS (n) :   ${String(nOsc).padStart(2, "0")}`, lx + 56, ly + 204, { size: 34, font: LEMO_FONT.mono, nib: false });
      E.text(`TOTAL TIME (t)   :   ${(nOsc * 2.0).toFixed(1)} s`, lx + 56, ly + 306, { size: 34, font: LEMO_FONT.mono, nib: false });
      E.solid(E.rect(lx + 46, ly + 372, lx + 734, ly + 564), { w: E.LW.out, u: eo(seg(p, 0.55, 0.72)) });
      E.text("T = 40 s ÷ 20 = 2.0 s", lx + 390, ly + 486, { size: 42, font: LEMO_FONT.mono, align: "center", u: eo(seg(p, 0.62, 0.8)), nib: false });
      if (p > 0.78) E.stamp(1990, 1140, "VERIFIED · T = 2.0 s", "20 SWINGS AVERAGED", eo(seg(p, 0.78, 0.88)));
    } else if (sceneKey === "mt-13-3-worked") {
      const pends = [
        { x: 960, L: 255, r: 32, T: 1.0, title: "SHORT (T = 1.0 s)" },
        { x: 1600, L: 520, r: 32, T: 2.0, title: "LONG (T = 2.0 s)" },
        { x: 2240, L: 520, r: 54, T: 2.0, title: "HEAVY BOB (T = 2.0 s)" },
      ];
      pends.forEach((pd, i) => {
        const py = 380;
        const ang = 0.36 * Math.sin((TAU * t) / pd.T);
        E.solid(E.rect(pd.x - 130, py - 26, pd.x + 130, py), { w: E.LW.det });
        E.line([[pd.x, py], [pd.x, py + pd.L + 70]], { w: E.LW.hair, dash: "center", nib: false });
        const bx = pd.x + Math.sin(ang) * pd.L, by = py + Math.cos(ang) * pd.L;
        E.line([[pd.x, py], [bx, by]], { w: E.LW.det });
        E.solid(E.circ(bx, by, pd.r, 32), { w: E.LW.out });
        E.text(pd.title, pd.x, 1020, { size: 26, font: LEMO_FONT.tech, weight: 700, align: "center", u: eo(seg(p, i * 0.15, i * 0.15 + 0.25)), nib: false });
      });
      E.text("MASS DOES NOT CHANGE T  —  ONLY STRING LENGTH L DOES!", 1600, 1140, { size: 30, font: LEMO_FONT.mono, align: "center", u: eo(seg(p, 0.55, 0.8)), nib: false });
    } else if (sceneKey === "mt-13-5-hook" || sceneKey === "mt-13-5-slope") {
      const ox = 980, oy = 1070, gw = 1240, gh = 670;
      const X = (s: number) => ox + (s / 8) * gw;
      const Y = (d: number) => oy - (d / 80) * gh;
      const uAx = eo(seg(p, 0.05, 0.3));
      E.line([[ox, oy], [ox + gw + 42, oy]], { w: E.LW.out, u: uAx });
      E.line([[ox, oy], [ox, oy - gh - 42]], { w: E.LW.out, u: uAx });
      for (let s = 2; s <= 8; s += 2) {
        E.line([[X(s), oy], [X(s), Y(80)]], { w: E.LW.hair, dash: "dot", v: 0.45, u: uAx, nib: false });
        E.text(`${s}s`, X(s), oy + 42, { size: 24, font: LEMO_FONT.mono, align: "center", u: uAx, nib: false });
      }
      for (let d = 20; d <= 80; d += 20) {
        E.line([[ox, Y(d)], [X(8), Y(d)]], { w: E.LW.hair, dash: "dot", v: 0.45, u: uAx, nib: false });
        E.text(`${d}m`, ox - 20, Y(d) + 8, { size: 24, font: LEMO_FONT.mono, align: "right", u: uAx, nib: false });
      }
      E.text("TIME  t  (s)  →", ox + gw / 2, oy + 96, { size: 28, font: LEMO_FONT.tech, weight: 700, align: "center", u: uAx, nib: false });
      E.text("DISTANCE  d  (m)", ox - 102, oy - gh / 2, { size: 28, font: LEMO_FONT.tech, weight: 700, align: "center", rot: -Math.PI / 2, u: uAx, nib: false });
      const uLine = eo(seg(p, 0.25, 0.72));
      E.line([[X(0), Y(0)], [X(6), Y(60)]], { w: E.LW.out, u: uLine });
      for (const [ts, ds] of [[2, 20], [4, 40], [6, 60]] as Array<[number, number]>) {
        if (uLine >= ts / 6) {
          E.solid(E.circ(X(ts), Y(ds), 11, 20), { w: E.LW.det });
          E.text(`(${ts}, ${ds})`, X(ts) - 24, Y(ds) - 18, { size: 23, font: LEMO_FONT.mono, align: "right", nib: false });
        }
      }
      if (sceneKey === "mt-13-5-slope") {
        const uTri = eo(seg(p, 0.4, 0.75));
        const tri: Array<[number, number]> = [[X(2), Y(20)], [X(4), Y(20)], [X(4), Y(40)]];
        E.hatch(tri, { sp: 11, u: uTri });
        E.line([[X(2), Y(20)], [X(4), Y(20)], [X(4), Y(40)]], { w: E.LW.thin, dash: "hidden", u: uTri });
        E.text("RUN Δt = 2 s", X(3), Y(20) + 38, { size: 24, font: LEMO_FONT.mono, align: "center", u: uTri, nib: false });
        E.text("RISE Δd = 20 m", X(4) + 20, Y(30) + 8, { size: 24, font: LEMO_FONT.mono, u: uTri, nib: false });
        if (p > 0.72) E.stamp(2050, 560, "SLOPE = 10 m/s", "RISE ÷ RUN = Δd ÷ Δt", eo(seg(p, 0.72, 0.85)));
      }
    } else if (sceneKey === "mt-13-5-shapes") {
      const cards = [
        { x: 840, y: 420, title: "STRAIGHT = UNIFORM", type: "straight" },
        { x: 1680, y: 420, title: "FLAT = AT REST (0)", type: "flat" },
        { x: 840, y: 815, title: "STEEPER = FASTER", type: "steep" },
        { x: 1680, y: 815, title: "CURVE = NON-UNIFORM", type: "curve" },
      ];
      cards.forEach((c, idx) => {
        const u = eo(seg(p, idx * 0.18, idx * 0.18 + 0.25));
        E.solid(E.rect(c.x, c.y, c.x + 740, c.y + 335), { w: E.LW.det, u });
        E.text(c.title, c.x + 370, c.y + 54, { size: 28, font: LEMO_FONT.tech, weight: 700, align: "center", u, nib: false });
        const gx0 = c.x + 84, gy0 = c.y + 286, gw = 570, gh = 185;
        E.line([[gx0, gy0], [gx0 + gw, gy0]], { w: E.LW.thin, u, nib: false });
        E.line([[gx0, gy0], [gx0, gy0 - gh]], { w: E.LW.thin, u, nib: false });
        if (c.type === "straight") E.line([[gx0, gy0], [gx0 + gw, gy0 - gh * 0.8]], { w: E.LW.out, u });
        if (c.type === "flat") E.line([[gx0, gy0 - gh * 0.55], [gx0 + gw, gy0 - gh * 0.55]], { w: E.LW.out, u });
        if (c.type === "steep") {
          E.line([[gx0, gy0], [gx0 + gw, gy0 - gh * 0.45]], { w: E.LW.thin, dash: "hidden", u, nib: false });
          E.line([[gx0, gy0], [gx0 + gw * 0.52, gy0 - gh * 0.95]], { w: E.LW.out, u });
        }
        if (c.type === "curve") {
          const pts: Array<[number, number]> = [];
          for (let i = 0; i <= 24; i++) pts.push([gx0 + (i / 24) * gw, gy0 - Math.pow(i / 24, 2) * gh * 0.9]);
          E.line(pts, { w: E.LW.out, u });
        }
      });
    } else if (sceneKey === "mt-13-5-summary") {
      // Grand complete sheet pull-back: Fig 1 Pendulum + Fig 2 Cutaway + Fig 3 Graph + Title Block + Red Stamp!
      const px = 820, py = 440, L = 440, ang = 0.4 * Math.sin(Math.PI * t);
      E.text("FIG. 1 · SIMPLE PENDULUM", px, 365, { size: 30, font: LEMO_FONT.hand, align: "center", nib: false });
      E.line([[px, py], [px, py + L + 60]], { w: E.LW.hair, dash: "center", nib: false });
      E.solid(E.rect(px - 140, py - 28, px + 140, py), { th: 32, w: E.LW.out });
      E.line([[px, py], [px + Math.sin(ang) * L, py + Math.cos(ang) * L]], { w: E.LW.det });
      E.solid(E.circ(px + Math.sin(ang) * L, py + Math.cos(ang) * L, 36, 28), { th: 40, w: E.LW.out });
      E.text("T = t ÷ n = 2.0 s", px, py + L + 115, { size: 28, font: LEMO_FONT.mono, align: "center", nib: false });

      E.line(E.rect(450, 1180, 1460, 1740), { w: E.LW.thin, dash: "hidden", closed: true, nib: false });
      E.text("FIG. 2 · SECTION A–A (CLOCK & SPEEDOMETER)", 955, 1150, { size: 26, font: LEMO_FONT.hand, align: "center", nib: false });
      const gearRot = (Math.floor(t / 0.5) + eo(clamp((t % 0.5) / 0.16, 0, 1))) * (TAU / 12);
      E.solid(E.gearPts(710, 1455, 12, 15, gearRot), { w: E.LW.det });
      E.line([[840, 1455], [1055, 1455]], { w: E.LW.det, dash: "center", nib: false });
      E.line(E.circ(1235, 1455, 130, 40), { w: E.LW.out, closed: true, nib: false });
      E.text("72 km/h = 20 m/s", 1235, 1645, { size: 25, font: LEMO_FONT.mono, align: "center", nib: false });

      const gx = 1860, gy = 1040, gw = 880, gh = 610;
      E.text("FIG. 3 · DISTANCE–TIME GRAPH", gx + 440, 365, { size: 30, font: LEMO_FONT.hand, align: "center", nib: false });
      E.line([[gx, gy], [gx + gw, gy]], { w: E.LW.out, nib: false });
      E.line([[gx, gy], [gx, gy - gh]], { w: E.LW.out, nib: false });
      E.line([[gx, gy], [gx + gw * 0.5, gy - gh * 0.5], [gx + gw * 0.85, gy - gh * 0.5]], { w: E.LW.out, nib: false });
      E.line([[gx, gy], [gx + gw * 0.5, gy - gh * 0.95]], { w: E.LW.out, nib: false });
      E.text("UNIFORM · REST · FAST", gx + 440, gy + 66, { size: 26, font: LEMO_FONT.mono, align: "center", nib: false });

      E.solid(E.rect(2060, 1440, 3100, 1860), { w: E.LW.out });
      E.line([[2060, 1550], [3100, 1550]], { w: E.LW.det, nib: false });
      E.line([[2060, 1700], [3100, 1700]], { w: E.LW.thin, nib: false });
      E.text("NCERT CLASS VII  ·  CHAPTER 13: MOTION & TIME", 2095, 1510, { size: 28, font: LEMO_FONT.tech, weight: 700, nib: false });
      E.text("FORMULAS:   v = d ÷ t   |   T = t ÷ n   |   1 m/s = 3.6 km/h", 2095, 1640, { size: 25, font: LEMO_FONT.mono, nib: false });
      E.text("STATUS:  ALL CONCEPTS MASTERED & VERIFIED", 2095, 1795, { size: 26, font: LEMO_FONT.tech, weight: 700, nib: false });

      if (p > 0.72) E.stamp(2580, 1300, "CHAPTER 13", "VERIFIED · COMPLETE", eo(seg(p, 0.72, 0.82)));
    }

    E.renderNibs(1.0);
  }

  // =========================================================================
  // LINE-ART CUTAWAY SCENES (Act 13.4 — razor-sharp native 2D 1920x1080!)
  // =========================================================================
  if (isCutaway) {
    const openFrac = sceneKey === "mt-13-4-hook" ? eio(seg(p, 0.05, 0.36)) : 1.0;
    if (openFrac < 1) {
      drawBlueprintSheetChrome(E, "SECTION A–A  ·  PREPARING CUTAWAY", headline, t);
      E.line([[960, 310], [960, 1650]], { w: E.LW.out, dash: "phantom", u: eo(seg(p, 0, 0.25)) });
    }
    const ov = E.ov;
    drawCutawayPaperFrame(ov, openFrac, "SECTION A–A  ·  LINE-ART CUTAWAY  ·  NCERT CLASS VII PHYSICS");

    if (openFrac > 0.2) {
      ov.save();
      ov.beginPath();
      ov.rect(0, 0, Math.round(STAGE_W * openFrac), STAGE_H);
      ov.clip();

      if (sceneKey === "mt-13-4-hook" || sceneKey === "mt-13-4-escapement") {
        const hx = 740, hy = 160, hw = 740, hh = 590, wt = 26;
        ov.fillStyle = "#EDEDEA";
        ov.fillRect(hx, hy, hw, hh);
        ov.fillStyle = "#FBFBF9";
        ov.fillRect(hx + wt, hy + wt, hw - 2 * wt, hh - 2 * wt);
        drawCutawayHatchRect(ov, hx, hy, hw, wt, 9);
        drawCutawayHatchRect(ov, hx, hy + hh - wt, hw, wt, 9);
        drawCutawayHatchRect(ov, hx, hy + wt, wt, hh - 2 * wt, 9);
        drawCutawayHatchRect(ov, hx + hw - wt, hy + wt, wt, hh - 2 * wt, 9);
        ov.strokeStyle = "#141414";
        ov.lineWidth = 2.8;
        ov.strokeRect(hx, hy, hw, hh);
        ov.strokeStyle = "#2D2C2A";
        ov.lineWidth = 1.7;
        ov.strokeRect(hx + wt, hy + wt, hw - 2 * wt, hh - 2 * wt);
        const bolts: Array<[number, number]> = [[hx + 13, hy + 13], [hx + hw - 13, hy + 13], [hx + 13, hy + hh - 13], [hx + hw - 13, hy + hh - 13]];
        for (const [bx, by] of bolts) {
          ov.fillStyle = "#DCDCD8";
          ov.beginPath(); ov.arc(bx, by, 7, 0, TAU); ov.fill();
          ov.strokeStyle = "#141414"; ov.lineWidth = 1.4; ov.stroke();
          ov.beginPath(); ov.moveTo(bx - 5, by - 2); ov.lineTo(bx + 5, by + 2); ov.stroke();
        }

        ov.fillStyle = "#141414";
        ov.font = `600 54px ${LEMO_FONT.sans}`;
        ov.textAlign = "left";
        ov.fillText("INSIDE THE", 86, 200);
        ov.fillStyle = "#FF4D1A";
        ov.fillText("CLOCKWORK", 86, 265);
        ov.fillStyle = "#5A5955";
        ov.font = `500 16px ${LEMO_FONT.mono}`;
        ov.fillText("1 SWING  →  1 TOOTH PER 0.5 s BEAT", 86, 312);

        const cx = hx + 370, cy = hy + 340;
        const beatF = t / 0.5;
        const stepIdx = Math.floor(beatF);
        const stepFrac = beatF - stepIdx;
        const rot = (stepIdx + eo(clamp(stepFrac / 0.28, 0, 1))) * (TAU / 12);
        ov.save();
        ov.translate(cx, cy);
        ov.rotate(rot);
        ov.beginPath();
        for (let i = 0; i < 12; i++) {
          const a0 = (i / 12) * TAU, a1 = a0 + (0.14 / 12) * TAU, a2 = a0 + (0.38 / 12) * TAU, a3 = ((i + 1) / 12) * TAU;
          if (i === 0) ov.moveTo(Math.cos(a0) * 112, Math.sin(a0) * 112);
          else ov.lineTo(Math.cos(a0) * 112, Math.sin(a0) * 112);
          ov.lineTo(Math.cos(a1) * 145, Math.sin(a1) * 145);
          ov.lineTo(Math.cos(a2) * 112, Math.sin(a2) * 112);
          ov.lineTo(Math.cos(a3) * 112, Math.sin(a3) * 112);
        }
        ov.closePath();
        ov.fillStyle = "#DCDCD8"; ov.fill();
        ov.strokeStyle = "#141414"; ov.lineWidth = 2.8; ov.stroke();
        for (let s = 0; s < 4; s++) {
          ov.beginPath();
          ov.arc(0, 0, 92, (s * TAU) / 4 + 0.18, ((s + 1) * TAU) / 4 - 0.18);
          ov.arc(0, 0, 42, ((s + 1) * TAU) / 4 - 0.18, (s * TAU) / 4 + 0.18, true);
          ov.closePath();
          ov.fillStyle = "#FBFBF9"; ov.fill();
          ov.strokeStyle = "#2D2C2A"; ov.lineWidth = 1.6; ov.stroke();
        }
        ov.strokeStyle = "#FF4D1A"; ov.lineWidth = 3.5;
        ov.beginPath(); ov.arc(0, 0, 102, 0, TAU * clamp(p * 2.5, 0, 1)); ov.stroke();
        ov.fillStyle = "#4A4A49"; ov.beginPath(); ov.arc(0, 0, 24, 0, TAU); ov.fill();
        ov.restore();

        const py = cy - 178;
        const rock = 0.16 * Math.sin(Math.PI * t);
        ov.save();
        ov.translate(cx, py);
        ov.rotate(rock);
        ov.fillStyle = "#BCBCB8"; ov.strokeStyle = "#141414"; ov.lineWidth = 2.4;
        ov.beginPath();
        ov.moveTo(-14, -14); ov.lineTo(14, -14); ov.lineTo(96, 44); ov.lineTo(80, 68);
        ov.lineTo(66, 56); ov.lineTo(74, 44); ov.lineTo(12, 8); ov.lineTo(-12, 8);
        ov.lineTo(-74, 44); ov.lineTo(-66, 56); ov.lineTo(-80, 68); ov.lineTo(-96, 44);
        ov.closePath(); ov.fill(); ov.stroke();
        ov.fillStyle = "#FF4D1A";
        ov.beginPath(); ov.arc(-78, 56, 6.5, 0, TAU); ov.arc(78, 56, 6.5, 0, TAU); ov.fill();
        ov.restore();

        drawCutawayLeader(ov, cx + 82, py + 32, hx + hw + 38, py - 10, "ANCHOR PALLET", "TICK-TOCK LOCK", eo(seg(p, 0.25, 0.45)), false, "left");
        drawCutawayLeader(ov, cx + 118, cy + 56, hx + hw + 38, cy + 115, "12-TOOTH ESCAPE WHEEL", "1 TOOTH PER 0.5 s BEAT", eo(seg(p, 0.4, 0.65)), true, "left");
      } else if (sceneKey === "mt-13-4-compare") {
        const spdKmh = p < 0.55 ? lerp(0, 72, eo(seg(p, 0.05, 0.38))) : lerp(72, 0, eo(seg(p, 0.55, 0.78)));
        const odoKm = 142.4 + lerp(0, 0.5, clamp(p / 0.75, 0, 1));
        const sx = 760, sy = 485, sr = 185;

        ov.fillStyle = "#141414";
        ov.font = `600 54px ${LEMO_FONT.sans}`;
        ov.textAlign = "left";
        ov.fillText("SPEEDOMETER", 86, 200);
        ov.fillStyle = "#FF4D1A";
        ov.fillText("VS ODOMETER", 86, 265);
        ov.fillStyle = "#5A5955";
        ov.font = `500 16px ${LEMO_FONT.mono}`;
        ov.fillText(spdKmh < 1 ? "STOPPED → NEEDLE = 0, ODOMETER REMEMBERS!" : "SPEED NOW vs TOTAL DISTANCE", 86, 312);

        ov.fillStyle = "#DCDCD8"; ov.beginPath(); ov.arc(sx, sy, sr + 18, 0, TAU); ov.fill();
        ov.strokeStyle = "#141414"; ov.lineWidth = 2.8; ov.stroke();
        ov.fillStyle = "#FBFBF9"; ov.beginPath(); ov.arc(sx, sy, sr, 0, TAU); ov.fill();
        ov.strokeStyle = "#2D2C2A"; ov.lineWidth = 1.7; ov.stroke();
        const a0 = Math.PI * 0.78, a1 = Math.PI * 2.22;
        const na = lerp(a0, a1, spdKmh / 120);
        ov.strokeStyle = "#FF4D1A"; ov.lineWidth = 6;
        ov.beginPath(); ov.arc(sx, sy, sr - 14, a0, na); ov.stroke();
        for (let v = 0; v <= 120; v += 20) {
          const a = lerp(a0, a1, v / 120);
          ov.strokeStyle = "#141414"; ov.lineWidth = 2.2;
          ov.beginPath(); ov.moveTo(sx + Math.cos(a) * (sr - 28), sy + Math.sin(a) * (sr - 28)); ov.lineTo(sx + Math.cos(a) * (sr - 6), sy + Math.sin(a) * (sr - 6)); ov.stroke();
          ov.fillStyle = "#141414"; ov.font = `500 18px ${LEMO_FONT.mono}`; ov.textAlign = "center"; ov.textBaseline = "middle";
          ov.fillText(String(v), sx + Math.cos(a) * (sr - 48), sy + Math.sin(a) * (sr - 48));
        }
        ov.textBaseline = "alphabetic";
        ov.save();
        ov.translate(sx, sy); ov.rotate(na);
        ov.fillStyle = "#FF4D1A"; ov.beginPath(); ov.moveTo(-26, -5); ov.lineTo(sr - 24, -1.8); ov.lineTo(sr - 24, 1.8); ov.lineTo(-26, 5); ov.closePath(); ov.fill();
        ov.fillStyle = "#141414"; ov.beginPath(); ov.arc(0, 0, 12, 0, TAU); ov.fill();
        ov.restore();
        ov.fillStyle = "#FF4D1A"; ov.font = `600 24px ${LEMO_FONT.mono}`; ov.textAlign = "center";
        ov.fillText(`${Math.round(spdKmh)} km/h`, sx, sy + 110);

        const ox = 1310, oy = 590;
        ov.strokeStyle = "#FF4D1A"; ov.lineWidth = 3.5;
        ov.beginPath(); ov.moveTo(sx + sr + 18, sy); ov.lineTo(ox - 135, sy); ov.lineTo(ox - 135, oy); ov.stroke();
        const digs = odoKm.toFixed(1).padStart(7, "0").replace(".", "").split("");
        ov.fillStyle = "#DCDCD8"; ov.fillRect(ox - 135, oy - 48, 270, 96);
        ov.strokeStyle = "#141414"; ov.lineWidth = 2.5; ov.strokeRect(ox - 135, oy - 48, 270, 96);
        digs.forEach((d, i) => {
          const dx = ox - 124 + i * 41.3;
          ov.fillStyle = i === 5 ? "#FBFBF9" : "#4A4A49";
          ov.fillRect(dx, oy - 38, 39, 76);
          ov.strokeStyle = "#141414"; ov.lineWidth = 1.4; ov.strokeRect(dx, oy - 38, 39, 76);
          ov.fillStyle = i === 5 ? "#FF4D1A" : "#FBFBF9";
          ov.font = `600 32px ${LEMO_FONT.mono}`; ov.textAlign = "center"; ov.textBaseline = "middle";
          ov.fillText(d, dx + 19.5, oy + 1);
        });
        ov.textBaseline = "alphabetic";

        const mx = 1580, my = 265, mr = 160 * eo(seg(p, 0.25, 0.45));
        if (mr > 10) {
          ov.save();
          ov.beginPath(); ov.arc(mx, my, mr, 0, TAU); ov.clip();
          ov.fillStyle = "#F6F5F0"; ov.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
          ov.fillStyle = "#FBFBF9"; ov.fillRect(mx - 60, my - 88, 120, 176);
          ov.strokeStyle = "#141414"; ov.lineWidth = 3; ov.strokeRect(mx - 60, my - 88, 120, 176);
          ov.fillStyle = "#FF4D1A"; ov.font = `600 84px ${LEMO_FONT.mono}`; ov.textAlign = "center"; ov.textBaseline = "middle";
          ov.fillText(digs[5] ?? "9", mx, my);
          ov.restore();
          ov.strokeStyle = "#141414"; ov.lineWidth = 3.2; ov.beginPath(); ov.arc(mx, my, mr, 0, TAU); ov.stroke();
          ov.strokeStyle = "#FF4D1A"; ov.lineWidth = 1.5; ov.beginPath(); ov.arc(mx, my, mr + 6, 0, TAU); ov.stroke();
        }
      } else {
        ov.fillStyle = "#141414"; ov.font = `600 54px ${LEMO_FONT.sans}`; ov.textAlign = "left";
        ov.fillText("ODOMETER", 86, 200);
        ov.fillStyle = "#FF4D1A"; ov.fillText("TRIP PUZZLE", 86, 265);
        const rx0 = 600, rx1 = 1720, ry = 460;
        const uR = eo(seg(p, 0.1, 0.65));
        ov.strokeStyle = "#FF4D1A"; ov.lineWidth = 6;
        ov.beginPath(); ov.moveTo(rx0, ry); ov.lineTo(lerp(rx0, rx1, uR), ry); ov.stroke();
        const card = (cx: number, timeLbl: string, odoLbl: string, show: number) => {
          if (show <= 0) return;
          ov.save(); ov.globalAlpha = show;
          ov.fillStyle = "#FBFBF9"; ov.fillRect(cx - 175, ry - 180, 350, 128);
          ov.strokeStyle = "#141414"; ov.lineWidth = 2.6; ov.strokeRect(cx - 175, ry - 180, 350, 128);
          ov.fillStyle = "#5A5955"; ov.font = `500 18px ${LEMO_FONT.mono}`; ov.textAlign = "center";
          ov.fillText(timeLbl, cx, ry - 132);
          ov.fillStyle = "#141414"; ov.font = `600 38px ${LEMO_FONT.mono}`;
          ov.fillText(odoLbl, cx, ry - 76);
          ov.restore();
        };
        card(rx0 + 135, "8:30 AM (START)", "57,321 km", eo(seg(p, 0.05, 0.25)));
        card(rx1 - 135, "8:50 AM (END)", "57,336 km", eo(seg(p, 0.35, 0.55)));
        if (p > 0.55) {
          ov.fillStyle = "#141414"; ov.font = `600 32px ${LEMO_FONT.mono}`; ov.textAlign = "center";
          ov.fillText("Δd = 15 km   |   Δt = 20 min (1/3 h)", (rx0 + rx1) / 2, ry + 84);
          ov.fillStyle = "#FF4D1A"; ov.font = `600 44px ${LEMO_FONT.mono}`;
          ov.fillText("AVERAGE SPEED = 45 km/h  (12.5 m/s)", (rx0 + rx1) / 2, ry + 162);
        }
      }
      ov.restore();
    }
  }

  // Active sentence caption synced to playback clock `t`!
  const list = sentences.length > 0 ? sentences : [headline];
  const idx = Math.min(list.length - 1, Math.floor(clamp(p, 0, 0.999) * list.length));
  const segSpan = 1 / list.length;
  const localU = eo(clamp((p - idx * segSpan) / Math.min(0.08, segSpan * 0.35), 0, 1));
  const caption = list[idx] || "";
  if (isCutaway) {
    drawCutawayCaptionOverlay(E.ov, caption, localU);
  } else {
    drawBlueprintNoteOverlay(E.ov, String(idx + 1).padStart(2, "0"), caption, localU);
  }

  const fade = t < 0.18 ? 1 - eo(t / 0.18) : 0;
  E.composite(13 + sceneKey.length * 7, fade);
}

export function LemoOpuscarStageScene({
  sceneKey,
  headline,
  narration,
  t,
  speechSec,
}: Props) {
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const ovCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<LemoDraftingEngine | null>(null);
  const [fontsLoaded, setFontsLoaded] = useState(false);

  const sentences = useMemo(() => splitCaptionSentences(narration), [narration]);

  useEffect(() => {
    let alive = true;
    const glCanvas = glCanvasRef.current;
    const ovCanvas = ovCanvasRef.current;
    if (!glCanvas || !ovCanvas) return;
    engineRef.current = new LemoDraftingEngine(glCanvas, ovCanvas);
    void document.fonts.ready.then(() => {
      if (alive) setFontsLoaded(true);
    });
    return () => {
      alive = false;
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    renderMotionTimeScene(engine, sceneKey, headline, t, speechSec, sentences);
  }, [sceneKey, headline, t, speechSec, sentences, fontsLoaded]);

  return (
    <div
      data-testid="lemo-opuscar-realtime-stage"
      className="relative h-full w-full overflow-hidden bg-[#0D1116]"
    >
      <canvas
        ref={glCanvasRef}
        width={STAGE_W}
        height={STAGE_H}
        className="absolute inset-0 h-full w-full object-contain"
      />
      <canvas
        ref={ovCanvasRef}
        width={STAGE_W}
        height={STAGE_H}
        className="pointer-events-none absolute inset-0 h-full w-full object-contain"
      />
    </div>
  );
}
