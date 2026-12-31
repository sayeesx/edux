"use client";

/**
 * Full-depth Real-Time HTML Labs for NCERT Class 7 Physics: Motion & Time.
 * Deeply powered by Lemo-Opuscar's two Line Diagram style grammars:
 *   1. Blueprint (procedural cyanotype paper, drafting-order nib draw-on, numbered balloons,
 *      live dimension lines, oblique depth extrusion, FIG. revisions, NOTE boxes, red stamp)
 *   2. Line-Art Cutaway (warm white #F6F5F0 paper, 3-tier black ink hierarchy, material-coded
 *      45° cross-section hatching, world-anchored leader tags, 2.4× circular magnifier, and
 *      a single vermilion #FF4D1A force/motion path).
 */

import React, { useEffect, useRef, useState } from "react";
import { RotateCcw } from "@/components/ui/EduxIcons";
import {
  BP,
  CUT,
  drawBlueprintBg,
  drawCutawayBg,
  drawCutawayLeader,
  drawDimensionLine,
  drawGlowingNib,
  drawHatch,
  drawNoteBox,
  drawPartBalloon,
  drawPolyline,
  drawRedStamp,
} from "./blueprintCanvas";

export const MOTION_TIME_LAB_DIAGRAM_IDS = [
  "motion-time-speed-lab",
  "motion-time-history-lab",
  "motion-time-pendulum-lab",
  "motion-time-cutaway-lab",
  "motion-time-graph-lab",
] as const;

export type MotionTimeLabDiagramId = (typeof MOTION_TIME_LAB_DIAGRAM_IDS)[number];

export function isMotionTimeLabDiagram(id: string): id is MotionTimeLabDiagramId {
  return (MOTION_TIME_LAB_DIAGRAM_IDS as readonly string[]).includes(id);
}

/* ============================================================================
 * 1. LESSON 13.1 — BLUEPRINT SPEED RACE LAB (v = d ÷ t)
 * ============================================================================ */
interface MoverPreset {
  id: string;
  label: string;
  speedMs: number;
  note: string;
}

const MOVERS: MoverPreset[] = [
  { id: "walk", label: "Walking Kid", speedMs: 2, note: "2 m every second — relaxed walk to school!" },
  { id: "bike", label: "Bicycle", speedMs: 5, note: "5 m every second — 2.5× faster than walking!" },
  { id: "bus", label: "School Bus", speedMs: 15, note: "15 m every second (54 km/h) on the road." },
  { id: "train", label: "Express Train", speedMs: 30, note: "30 m every second (108 km/h) — zooms past!" },
];

function SpeedBlueprintLab() {
  const [selectedId, setSelectedId] = useState<string>("bus");
  const [distanceM, setDistanceM] = useState<number>(120);
  const [timeS, setTimeS] = useState<number>(10);
  const [customMode, setCustomMode] = useState<boolean>(false);
  const [raceEpoch, setRaceEpoch] = useState<number>(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeMover = MOVERS.find((m) => m.id === selectedId) ?? MOVERS[2]!;
  const mySpeed = customMode ? Number((distanceM / Math.max(1, timeS)).toFixed(1)) : activeMover.speedMs;
  const kmh = (mySpeed * 3.6).toFixed(1);
  const refSpeed = 5;

  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const render = (now: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = canvas.clientWidth || 860;
      const ch = canvas.clientHeight || 315;
      if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
        canvas.width = Math.round(cw * dpr);
        canvas.height = Math.round(ch * dpr);
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const elapsed = ((now - t0) / 1000) % 7.2;
      const simT = Math.min(elapsed, 5.0);
      const draftU = Math.min(1, elapsed / 0.7);
      const finished = elapsed >= 5.0;

      drawBlueprintBg(
        ctx,
        cw,
        ch,
        "FIG. 1 · LIVE SPEED COMPARISON SHEET",
        `CLOCK: ${simT.toFixed(1)} s / 5.0 s`,
        11
      );

      const padL = 96;
      const padR = 54;
      const trackW = cw - padL - padR;
      const maxScaleM = Math.max(60, Math.ceil((Math.max(mySpeed, refSpeed) * 5.2) / 20) * 20);
      const toX = (m: number) => padL + (Math.min(m, maxScaleM) / maxScaleM) * trackW;

      // Baseline datum ruler drawn in drafting order
      const rulerY = ch - 68;
      drawPolyline(ctx, [[padL, rulerY], [padL + trackW, rulerY]], draftU, {
        color: "rgba(231,240,249,0.75)",
        width: 1.5,
        nib: draftU < 0.99,
      });

      ctx.font = "500 10px ui-monospace, monospace";
      ctx.textAlign = "center";
      for (let i = 0; i <= 5; i++) {
        const m = Math.round((maxScaleM / 5) * i);
        const x = toX(m);
        ctx.strokeStyle = "rgba(231,240,249,0.55)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, rulerY - 5);
        ctx.lineTo(x, rulerY + 5);
        ctx.stroke();
        ctx.fillStyle = "rgba(231,240,249,0.85)";
        ctx.fillText(`${m} m`, x, rulerY + 17);
        ctx.save();
        ctx.strokeStyle = "rgba(231,240,249,0.12)";
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.moveTo(x, 48);
        ctx.lineTo(x, rulerY - 8);
        ctx.stroke();
        ctx.restore();
      }

      const drawLane = (y: number, name: string, speed: number, primary: boolean) => {
        const distNow = speed * simT;
        const curX = toX(distNow);

        // Centre line (long-short dash convention)
        ctx.save();
        ctx.strokeStyle = "rgba(231,240,249,0.34)";
        ctx.lineWidth = 1;
        ctx.setLineDash([16, 4, 3, 4]);
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(padL + trackW, y);
        ctx.stroke();
        ctx.restore();

        // Active path stroke
        ctx.strokeStyle = primary ? "#FF6B3D" : BP.ink;
        ctx.lineWidth = primary ? 3 : 2;
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(curX, y);
        ctx.stroke();

        // Equal-interval 1-second markers
        for (let s = 1; s <= Math.floor(simT); s++) {
          const tx = toX(speed * s);
          ctx.fillStyle = primary ? "#FF6B3D" : BP.ink;
          ctx.beginPath();
          ctx.arc(tx, y, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.font = "500 9.5px ui-monospace, monospace";
          ctx.textAlign = "center";
          ctx.fillText(`${s}s`, tx, y + 15);
        }

        // Schematic vehicle box with oblique fill + wheels
        ctx.save();
        ctx.translate(curX, y - 16);
        ctx.fillStyle = "#163169";
        ctx.strokeStyle = primary ? "#FF6B3D" : BP.ink;
        ctx.lineWidth = 2;
        ctx.fillRect(-16, -12, 32, 18);
        ctx.strokeRect(-16, -12, 32, 18);
        ctx.beginPath();
        ctx.arc(-9, 8, 4.5, 0, Math.PI * 2);
        ctx.arc(9, 8, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        if (simT < 5.0) drawGlowingNib(ctx, curX, y, primary ? "#FF4D1A" : "#FFFFFF");

        // Dynamic live dimension line measuring covered distance on primary lane!
        if (primary && curX - padL > 48) {
          drawDimensionLine(ctx, padL, y - 42, curX, y - 42, `d = ${distNow.toFixed(0)} m`, "#FFAB91");
        }

        // Left lane label
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "600 11.5px system-ui, sans-serif";
        ctx.textAlign = "right";
        ctx.fillText(name, padL - 12, y - 3);
        ctx.font = "500 10px ui-monospace, monospace";
        ctx.fillStyle = primary ? "#FF9E80" : "rgba(231,240,249,0.75)";
        ctx.fillText(`${speed} m/s`, padL - 12, y + 11);
      };

      drawLane(118, customMode ? "Your Racer" : activeMover.label, mySpeed, true);
      drawLane(198, "Bicycle (Ref)", refSpeed, false);

      // Part balloon explaining uniform ticks
      if (simT >= 1.2) {
        drawPartBalloon(ctx, toX(mySpeed), 118, toX(mySpeed) + 28, 152, 1, "EQUAL 1s GAPS");
      }

      // Drawing-note box bottom-left
      drawNoteBox(
        ctx,
        26,
        ch - 48,
        Math.min(540, cw - 210),
        "01",
        customMode
          ? `${distanceM} m ÷ ${timeS} s = ${mySpeed} m/s (${kmh} km/h)`
          : `${activeMover.label}: ${activeMover.note}`
      );

      // Red rubber stamp verdict once the 5 s run completes!
      if (finished) {
        drawRedStamp(
          ctx,
          cw - 110,
          ch - 38,
          `VERIFIED · ${mySpeed} m/s`,
          `${kmh} km/h · v = d ÷ t`,
          -0.08
        );
      }

      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [mySpeed, kmh, customMode, activeMover.label, activeMover.note, distanceM, timeS, raceEpoch]);

  return (
    <div className="flex h-full flex-col justify-between gap-2.5 rounded-2xl border border-[#1E3A73] bg-[#0F2248] p-3.5 text-white">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-[10.5px] uppercase tracking-wider text-[#93B4E8]">
            Lemo-Opuscar Blueprint · Class 7 Physics · Lesson 13.1
          </p>
          <h3 className="text-base font-semibold text-white">
            Live Speed Track — Watch the Glowing Nib Mark Every 1 Second!
          </h3>
        </div>
        <div className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 p-1">
          <button
            type="button"
            onClick={() => setCustomMode(false)}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
              !customMode ? "bg-white text-[#152E63]" : "text-white/80 hover:text-white"
            }`}
          >
            Fun Racers
          </button>
          <button
            type="button"
            onClick={() => setCustomMode(true)}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
              customMode ? "bg-white text-[#152E63]" : "text-white/80 hover:text-white"
            }`}
          >
            Custom Formula
          </button>
          <button
            type="button"
            onClick={() => setRaceEpoch((e) => e + 1)}
            className="inline-flex items-center gap-1 rounded-lg bg-[#FF4D1A] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#E03D0E]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Replay
          </button>
        </div>
      </div>

      <div className="relative min-h-[260px] flex-1 overflow-hidden rounded-xl border border-white/20">
        <canvas ref={canvasRef} className="h-full w-full" />
      </div>

      <div className="grid grid-cols-12 items-center gap-2.5">
        <div className="col-span-8">
          {!customMode ? (
            <div className="grid grid-cols-4 gap-1.5">
              {MOVERS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(m.id);
                    setRaceEpoch((e) => e + 1);
                  }}
                  className={`rounded-xl border px-2.5 py-1.5 text-left transition-colors ${
                    selectedId === m.id
                      ? "border-[#FF6B3D] bg-[#1E4287] text-white"
                      : "border-white/15 bg-white/5 text-white/80 hover:bg-white/10"
                  }`}
                >
                  <div className="text-xs font-semibold">{m.label}</div>
                  <div className="font-mono text-[10.5px] text-[#93B4E8]">{m.speedMs} m/s</div>
                </button>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5">
              <label className="text-xs">
                <span className="flex justify-between font-mono text-[#BFD6F6]">
                  <span>Distance (d)</span>
                  <strong>{distanceM} m</strong>
                </span>
                <input
                  type="range"
                  min={20}
                  max={300}
                  step={10}
                  value={distanceM}
                  onChange={(e) => setDistanceM(Number(e.target.value))}
                  className="mt-0.5 w-full accent-[#FF4D1A]"
                />
              </label>
              <label className="text-xs">
                <span className="flex justify-between font-mono text-[#BFD6F6]">
                  <span>Time (t)</span>
                  <strong>{timeS} s</strong>
                </span>
                <input
                  type="range"
                  min={2}
                  max={20}
                  step={1}
                  value={timeS}
                  onChange={(e) => setTimeS(Number(e.target.value))}
                  className="mt-0.5 w-full accent-[#FF4D1A]"
                />
              </label>
            </div>
          )}
        </div>

        <div className="col-span-4 rounded-xl border border-[#FF6B3D]/50 bg-[#152E63] px-3 py-1.5">
          <div className="flex items-baseline justify-between font-mono">
            <span className="text-[11px] text-[#93B4E8]">v = d ÷ t</span>
            <span className="text-base font-bold text-[#FF8A65]">
              {mySpeed} m/s <span className="text-[11px] font-normal text-white/80">({kmh} km/h)</span>
            </span>
          </div>
          <p className="truncate text-[11px] text-[#D8E7FA]">1 m/s = 3.6 km/h</p>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. LESSON 13.2 — BLUEPRINT REVISION SHEET: HISTORY OF TIMEKEEPING
 *    Native Blueprint move: "REV 1" struck through and rewritten "REV 2 -> REV 4"!
 * ============================================================================ */
type RevKey = "sundial" | "sandglass" | "water" | "pendulum";

const REVISIONS: Array<{
  key: RevKey;
  rev: string;
  era: string;
  title: string;
  limit: string;
  note: string;
}> = [
  {
    key: "sundial",
    rev: "REV 1",
    era: "~1500 BCE",
    title: "SUNDIAL",
    limit: "Fails at night & on cloudy days!",
    note: "A shadow pointer (gnomon) sweeps across stone markings as the Sun moves — like Jantar Mantar in Jaipur!",
  },
  {
    key: "sandglass",
    rev: "REV 2",
    era: "~1300 CE",
    title: "SANDGLASS",
    limit: "Only measures one fixed countdown.",
    note: "Fine sand falls steadily through a narrow glass neck — great for short timed games or cooking!",
  },
  {
    key: "water",
    rev: "REV 3",
    era: "~500 BCE",
    title: "WATER CLOCK",
    limit: "Needs steady refilling & freezes in winter.",
    note: "Water drips at a steady rate into a marked bowl so you can track hours even in the dark.",
  },
  {
    key: "pendulum",
    rev: "REV 4",
    era: "1656 CE",
    title: "PENDULUM",
    limit: "VERIFIED · Repeats every 2.0 s!",
    note: "Periodic swinging gave humanity accurate wall clocks that tick day and night, rain or shine!",
  },
];

function HistoryBlueprintLab() {
  const [revKey, setRevKey] = useState<RevKey>("sundial");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeIdx = REVISIONS.findIndex((r) => r.key === revKey);
  const active = REVISIONS[activeIdx] ?? REVISIONS[0]!;

  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const render = (now: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = canvas.clientWidth || 860;
      const ch = canvas.clientHeight || 315;
      if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
        canvas.width = Math.round(cw * dpr);
        canvas.height = Math.round(ch * dpr);
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const t = (now - t0) / 1000;
      const drawU = Math.min(1, t / 0.85);

      drawBlueprintBg(
        ctx,
        cw,
        ch,
        `FIG. 2 · TIMEKEEPING REVISIONS`,
        `${active.rev} · ${active.title} (${active.era})`,
        29
      );

      // Native Blueprint revision trail across top: struck-through earlier revs!
      let rx = 32;
      for (let i = 0; i < REVISIONS.length; i++) {
        const item = REVISIONS[i]!;
        const isCurrent = i === activeIdx;
        const isOld = i < activeIdx;
        ctx.font = isCurrent ? "700 12px ui-monospace, monospace" : "500 11px ui-monospace, monospace";
        const label = `${item.rev}: ${item.title}`;
        const tw = ctx.measureText(label).width;
        ctx.fillStyle = isCurrent ? "#FFAB91" : isOld ? "rgba(231,240,249,0.45)" : "rgba(231,240,249,0.6)";
        ctx.textAlign = "left";
        ctx.fillText(label, rx, 62);
        if (isOld) {
          ctx.strokeStyle = "#E05A4D";
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(rx - 2, 58);
          ctx.lineTo(rx + tw + 2, 58);
          ctx.stroke();
        } else if (isCurrent) {
          ctx.strokeStyle = "#FF6B3D";
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(rx, 66);
          ctx.lineTo(rx + tw, 66);
          ctx.stroke();
        }
        rx += tw + 28;
      }

      // Main blueprint drawing area on left-center
      const cx = cw * 0.36;
      const cy = ch * 0.54;

      if (revKey === "sundial") {
        // Horizontal dial plate ellipse
        ctx.strokeStyle = BP.ink;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 28, 128, 46, 0, 0, Math.PI * 2);
        ctx.stroke();
        // Hour ticks
        for (let k = -4; k <= 4; k++) {
          const a = Math.PI + (k / 4) * (Math.PI * 0.45);
          const x1 = cx + Math.cos(a) * 102;
          const y1 = cy + 28 + Math.sin(a) * 34;
          const x2 = cx + Math.cos(a) * 124;
          const y2 = cy + 28 + Math.sin(a) * 44;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
        // Triangular gnomon
        drawPolyline(ctx, [[cx, cy + 28], [cx, cy - 58], [cx + 42, cy + 28]], drawU, {
          width: 2.5,
          nib: drawU < 0.99,
        });
        // Moving sun arc & shadow line
        const sunA = Math.PI + 0.35 + ((t * 0.32) % 2.4);
        const sx = cx + Math.cos(sunA) * 155;
        const sy = cy - 42 + Math.sin(sunA) * 40;
        ctx.strokeStyle = "#FFAB91";
        ctx.lineWidth = 1.6;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(cx, cy + 28);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "#FF6B3D";
        ctx.beginPath();
        ctx.arc(sx, sy, 10, 0, Math.PI * 2);
        ctx.fill();
        drawPartBalloon(ctx, cx + 10, cy - 22, cx + 92, cy - 58, 1, "GNOMON");
        drawPartBalloon(ctx, cx - 72, cy + 36, cx - 142, cy + 68, 2, "SHADOW LINE");
      } else if (revKey === "sandglass") {
        const drop = (t * 0.3) % 1;
        // Wooden frame top & bottom
        ctx.strokeStyle = BP.ink;
        ctx.lineWidth = 2.4;
        ctx.fillStyle = "#163169";
        ctx.fillRect(cx - 64, cy - 78, 128, 12);
        ctx.strokeRect(cx - 64, cy - 78, 128, 12);
        ctx.fillRect(cx - 64, cy + 66, 128, 12);
        ctx.strokeRect(cx - 64, cy + 66, 128, 12);
        drawHatch(ctx, cx - 64, cy - 78, 128, 12, 8);
        drawHatch(ctx, cx - 64, cy + 66, 128, 12, 8);
        // Glass bulbs
        drawPolyline(
          ctx,
          [[cx - 46, cy - 66], [cx - 4, cy], [cx - 46, cy + 66], [cx + 46, cy + 66], [cx + 4, cy], [cx + 46, cy - 66], [cx - 46, cy - 66]],
          drawU,
          { width: 2.2, nib: drawU < 0.99 }
        );
        // Falling sand stream
        ctx.strokeStyle = "#FF8A65";
        ctx.lineWidth = 2;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx, cy + 64);
        ctx.stroke();
        ctx.setLineDash([]);
        // Bottom mound growing
        ctx.fillStyle = "rgba(255, 138, 101, 0.45)";
        ctx.beginPath();
        ctx.moveTo(cx - 38, cy + 66);
        ctx.lineTo(cx, cy + 66 - 44 * drop);
        ctx.lineTo(cx + 38, cy + 66);
        ctx.closePath();
        ctx.fill();
        drawPartBalloon(ctx, cx + 6, cy, cx + 92, cy - 22, 1, "NARROW NECK");
        drawPartBalloon(ctx, cx + 22, cy + 56, cx + 92, cy + 42, 2, "SAND LEVEL");
      } else if (revKey === "water") {
        const fill = (t * 0.25) % 1;
        // Upper dripping vessel
        ctx.strokeStyle = BP.ink;
        ctx.lineWidth = 2.2;
        ctx.strokeRect(cx - 56, cy - 78, 112, 48);
        ctx.strokeRect(cx - 44, cy + 8, 88, 66);
        drawHatch(ctx, cx - 44, cy + 74 - 50 * fill, 88, 50 * fill, 7, "rgba(147,197,253,0.45)", 0);
        // Falling water drop
        const dy = cy - 30 + ((t * 95) % 42);
        ctx.fillStyle = "#93C5FD";
        ctx.beginPath();
        ctx.arc(cx, dy, 4, 0, Math.PI * 2);
        ctx.fill();
        // Graduated scale on lower bowl
        for (let k = 1; k <= 4; k++) {
          const ly = cy + 74 - k * 14;
          ctx.beginPath();
          ctx.moveTo(cx + 44, ly);
          ctx.lineTo(cx + 54, ly);
          ctx.stroke();
        }
        drawPartBalloon(ctx, cx, dy, cx + 92, cy - 18, 1, "STEADY DRIP");
        drawPartBalloon(ctx, cx + 52, cy + 46, cx + 92, cy + 54, 2, "HOUR MARKS");
      } else {
        const ang = 0.42 * Math.sin(Math.PI * t);
        const px = cx;
        const py = cy - 66;
        const L = 122;
        ctx.fillStyle = "#163169";
        ctx.fillRect(px - 62, py - 14, 124, 14);
        drawHatch(ctx, px - 62, py - 14, 124, 14, 7);
        ctx.strokeStyle = BP.ink;
        ctx.lineWidth = 2;
        ctx.strokeRect(px - 62, py - 14, 124, 14);
        const bx = px + Math.sin(ang) * L;
        const by = py + Math.cos(ang) * L;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(bx, by);
        ctx.stroke();
        ctx.fillStyle = "#163169";
        ctx.strokeStyle = "#FF6B3D";
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(bx, by, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        drawPartBalloon(ctx, bx + 12, by, bx + 62, by - 22, 1, "CONSTANT T = 2.0 s", "#FFAB91");
      }

      // Right-hand engineering revision card
      const kx = cw * 0.63;
      const ky = 84;
      const kw = cw * 0.33;
      ctx.fillStyle = BP.noteBg;
      ctx.fillRect(kx, ky, kw, 146);
      ctx.strokeStyle = "rgba(231,240,249,0.8)";
      ctx.lineWidth = 1.4;
      ctx.strokeRect(kx, ky, kw, 146);
      ctx.fillStyle = "#93B4E8";
      ctx.font = "700 10px ui-monospace, monospace";
      ctx.textAlign = "left";
      ctx.fillText("WHY INVENTORS UPGRADED IT:", kx + 14, ky + 24);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "700 14px system-ui, sans-serif";
      ctx.fillText(`${active.rev} — ${active.title}`, kx + 14, ky + 48);
      ctx.fillStyle = revKey === "pendulum" ? "#86EFAC" : "#FFAB91";
      ctx.font = "600 11px ui-monospace, monospace";
      ctx.fillText(active.limit, kx + 14, ky + 72);

      // Wrap simple description
      ctx.fillStyle = "#E7F0F9";
      ctx.font = "400 11px system-ui, sans-serif";
      const words = active.note.split(" ");
      let line = "";
      let ly = ky + 98;
      for (const w of words) {
        const test = (line + " " + w).trim();
        if (ctx.measureText(test).width > kw - 28 && line) {
          ctx.fillText(line, kx + 14, ly);
          line = w;
          ly += 16;
        } else line = test;
      }
      if (line) ctx.fillText(line, kx + 14, ly);

      drawNoteBox(
        ctx,
        26,
        ch - 48,
        Math.min(540, cw - 205),
        "02",
        "Key Idea: Good clocks need a motion that REPEATS in equal intervals!"
      );

      if (revKey === "pendulum") {
        drawRedStamp(ctx, cw - 110, ch - 38, "APPROVED · REV 4", "PERIODIC TIMEKEEPER", -0.08);
      }

      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [revKey, activeIdx, active]);

  return (
    <div className="flex h-full flex-col justify-between gap-2.5 rounded-2xl border border-[#1E3A73] bg-[#0F2248] p-3.5 text-white">
      <div>
        <p className="font-mono text-[10.5px] uppercase tracking-wider text-[#93B4E8]">
          Lemo-Opuscar Blueprint Revision Sheet · Lesson 13.2
        </p>
        <h3 className="text-base font-semibold text-white">
          Tap Each Revision (REV 1 → REV 4) to Watch Clocks Evolve!
        </h3>
      </div>

      <div className="relative min-h-[260px] flex-1 overflow-hidden rounded-xl border border-white/20">
        <canvas ref={canvasRef} className="h-full w-full" />
      </div>

      <div className="grid grid-cols-4 gap-2">
        {REVISIONS.map((r) => (
          <button
            key={r.key}
            type="button"
            onClick={() => setRevKey(r.key)}
            className={`rounded-xl border px-3 py-2 text-left transition-colors ${
              revKey === r.key
                ? "border-[#FF6B3D] bg-[#1E4287] text-white"
                : "border-white/15 bg-white/5 text-white/80 hover:bg-white/10"
            }`}
          >
            <div className="font-mono text-[10.5px] text-[#93B4E8]">{r.rev} · {r.era}</div>
            <div className="text-xs font-semibold">{r.title}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. LESSON 13.3 — BLUEPRINT SIMPLE PENDULUM LAB (T = t ÷ n)
 * ============================================================================ */
function PendulumBlueprintLab() {
  const [lengthM, setLengthM] = useState<number>(1.0);
  const [heavyBob, setHeavyBob] = useState<boolean>(false);
  const [obliqueDepth, setObliqueDepth] = useState<number>(0.42);
  const [countEpoch, setCountEpoch] = useState<number>(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const periodS = 2 * Math.PI * Math.sqrt(lengthM / 9.81);

  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const render = (now: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = canvas.clientWidth || 860;
      const ch = canvas.clientHeight || 315;
      if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
        canvas.width = Math.round(cw * dpr);
        canvas.height = Math.round(ch * dpr);
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const elapsed = (now - t0) / 1000;
      const oscFloat = elapsed / periodS;
      const completedOsc = Math.floor(oscFloat);
      const phase = (oscFloat % 1) * Math.PI * 2;
      const maxAng = 0.44;
      const theta = maxAng * Math.sin(phase);

      drawBlueprintBg(
        ctx,
        cw,
        ch,
        "FIG. 1 · SIMPLE PENDULUM (HARMONIC SHEET)",
        `OBLIQUE k = ${obliqueDepth.toFixed(2)}`,
        13
      );

      const px = cw * 0.36;
      const py = 62;
      const pxLen = 104 + (lengthM - 0.5) * 60;
      const bobR = heavyBob ? 21 : 15;

      // Vertical mean centre line
      ctx.save();
      ctx.strokeStyle = "rgba(231,240,249,0.45)";
      ctx.lineWidth = 1.1;
      ctx.setLineDash([16, 4, 3, 4]);
      ctx.beginPath();
      ctx.moveTo(px, py - 10);
      ctx.lineTo(px, py + pxLen + 42);
      ctx.stroke();
      ctx.restore();

      // Hatched rigid support
      ctx.fillStyle = "#163169";
      ctx.fillRect(px - 68, py - 18, 136, 16);
      drawHatch(ctx, px - 68, py - 18, 136, 16, 7);
      ctx.strokeStyle = BP.ink;
      ctx.lineWidth = 2;
      ctx.strokeRect(px - 68, py - 18, 136, 16);

      // Extremes A and B + arc
      const ax = px + Math.sin(maxAng) * pxLen;
      const ay = py + Math.cos(maxAng) * pxLen;
      const bx = px - Math.sin(maxAng) * pxLen;
      const by = py + Math.cos(maxAng) * pxLen;

      ctx.save();
      ctx.strokeStyle = "rgba(231,240,249,0.34)";
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(px, py, pxLen, Math.PI / 2 - maxAng, Math.PI / 2 + maxAng);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(ax, ay, bobR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(bx, by, bobR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "700 11px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.fillText("B", bx, by + bobR + 15);
      ctx.fillText("O (MEAN)", px, py + pxLen + bobR + 18);
      ctx.fillText("A", ax, ay + bobR + 15);

      // Live vertical dimension line L
      drawDimensionLine(ctx, px - 122, py, px - 122, py + pxLen, `L = ${lengthM.toFixed(2)} m`);

      // Swinging thread & oblique-extruded brass bob
      const cx = px + Math.sin(theta) * pxLen;
      const cy = py + Math.cos(theta) * pxLen;
      ctx.strokeStyle = BP.ink;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(cx, cy);
      ctx.stroke();

      const steps = Math.round(obliqueDepth * 22);
      for (let k = steps; k >= 1; k--) {
        ctx.fillStyle = "#163169";
        ctx.strokeStyle = "rgba(231,240,249,0.8)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx + k * 0.9, cy - k * 0.9, bobR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = "#163169";
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(cx, cy, bobR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Numbered engineering balloons
      drawPartBalloon(ctx, px - 40, py - 10, px - 102, py - 14, 1, "SUPPORT");
      drawPartBalloon(ctx, (px + cx) / 2, (py + cy) / 2, px + 88, py + pxLen * 0.44, 2, "THREAD");

      // Right-hand Experiment Log Ledger
      const lx = cw * 0.61;
      const ly = 50;
      const lw = cw * 0.35;
      const lh = ch - 108;
      ctx.fillStyle = BP.noteBg;
      ctx.fillRect(lx, ly, lw, lh);
      ctx.strokeStyle = BP.ink;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(lx, ly, lw, lh);
      ctx.fillStyle = "#93B4E8";
      ctx.font = "700 10.5px ui-monospace, monospace";
      ctx.textAlign = "left";
      ctx.fillText("EXPERIMENT LOG · T = t ÷ n", lx + 14, ly + 22);
      ctx.beginPath();
      ctx.moveTo(lx, ly + 30);
      ctx.lineTo(lx + lw, ly + 30);
      ctx.stroke();

      const row = (lbl: string, val: string, ry: number, acc = false) => {
        ctx.fillStyle = "rgba(231,240,249,0.78)";
        ctx.font = "500 11.5px ui-monospace, monospace";
        ctx.textAlign = "left";
        ctx.fillText(lbl, lx + 14, ry);
        ctx.fillStyle = acc ? "#FF8A65" : "#FFFFFF";
        ctx.font = "700 17px ui-monospace, monospace";
        ctx.textAlign = "right";
        ctx.fillText(val, lx + lw - 14, ry + 1);
      };
      row("Swings (n)", `${completedOsc}`, ly + 60);
      row("Time (t)", `${elapsed.toFixed(1)} s`, ly + 92);
      row("Period (T)", `${periodS.toFixed(2)} s`, ly + 124, true);
      row("20 Swings", `${(periodS * 20).toFixed(1)} s`, ly + 154);

      // 1-oscillation progress bar
      const q = oscFloat % 1;
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      ctx.fillRect(lx + 14, ly + 172, lw - 28, 9);
      ctx.fillStyle = "#FF6B3D";
      ctx.fillRect(lx + 14, ly + 172, (lw - 28) * q, 9);

      drawNoteBox(
        ctx,
        26,
        ch - 48,
        Math.min(540, cw - 205),
        "03",
        heavyBob
          ? "Bob is 4× heavier — yet Time Period T stayed the EXACT same!"
          : "1 full swing = O → A → O → B → O. Longer string = slower swing!"
      );

      drawRedStamp(
        ctx,
        cw - 110,
        ch - 38,
        `T = ${periodS.toFixed(2)} s`,
        "GALILEO VERIFIED",
        -0.09,
        0.88
      );

      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [lengthM, heavyBob, obliqueDepth, periodS, countEpoch]);

  return (
    <div className="flex h-full flex-col justify-between gap-2.5 rounded-2xl border border-[#1E3A73] bg-[#0F2248] p-3.5 text-white">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-[10.5px] uppercase tracking-wider text-[#93B4E8]">
            Lemo-Opuscar Blueprint · Lesson 13.3
          </p>
          <h3 className="text-base font-semibold text-white">
            Galileo&apos;s Pendulum Sheet — Slide Length, Weight &amp; Oblique 3D Depth!
          </h3>
        </div>
        <button
          type="button"
          onClick={() => setCountEpoch((e) => e + 1)}
          className="inline-flex items-center gap-1 rounded-lg bg-[#FF4D1A] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#E03D0E]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Stopwatch
        </button>
      </div>

      <div className="relative min-h-[260px] flex-1 overflow-hidden rounded-xl border border-white/20">
        <canvas ref={canvasRef} className="h-full w-full" />
      </div>

      <div className="grid grid-cols-12 items-center gap-2.5">
        <label className="col-span-4 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs">
          <span className="flex justify-between font-mono text-[#BFD6F6]">
            <span>String Length (L)</span>
            <strong>{lengthM.toFixed(2)} m</strong>
          </span>
          <input
            type="range"
            min={0.5}
            max={2.0}
            step={0.1}
            value={lengthM}
            onChange={(e) => setLengthM(Number(e.target.value))}
            className="mt-0.5 w-full accent-[#FF4D1A]"
          />
        </label>

        <label className="col-span-4 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs">
          <span className="flex justify-between font-mono text-[#BFD6F6]">
            <span>Oblique Extrusion (k)</span>
            <strong>{obliqueDepth.toFixed(2)}</strong>
          </span>
          <input
            type="range"
            min={0}
            max={0.6}
            step={0.06}
            value={obliqueDepth}
            onChange={(e) => setObliqueDepth(Number(e.target.value))}
            className="mt-0.5 w-full accent-[#FF4D1A]"
          />
        </label>

        <div className="col-span-4 flex gap-1.5">
          <button
            type="button"
            onClick={() => setHeavyBob(false)}
            className={`flex-1 rounded-xl border px-2 py-1.5 text-xs font-semibold ${
              !heavyBob ? "border-[#FF6B3D] bg-[#1E4287]" : "border-white/15 bg-white/5 text-white/75"
            }`}
          >
            Light Bob (50 g)
          </button>
          <button
            type="button"
            onClick={() => setHeavyBob(true)}
            className={`flex-1 rounded-xl border px-2 py-1.5 text-xs font-semibold ${
              heavyBob ? "border-[#FF6B3D] bg-[#1E4287]" : "border-white/15 bg-white/5 text-white/75"
            }`}
          >
            Heavy Bob (200 g)
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. LESSON 13.4 — LINE-ART CUTAWAY: CLOCK ESCAPEMENT, SPEEDOMETER & ODOMETER
 * ============================================================================ */
function CutawayMechanismLab() {
  const [speedKmh, setSpeedKmh] = useState<number>(72);
  const [slicePct, setSlicePct] = useState<number>(100);
  const [showMagnifier, setShowMagnifier] = useState<boolean>(true);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const odoRef = useRef<number>(142.8);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const render = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      odoRef.current += (speedKmh / 3600) * dt * 22;

      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = canvas.clientWidth || 860;
      const ch = canvas.clientHeight || 315;
      if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
        canvas.width = Math.round(cw * dpr);
        canvas.height = Math.round(ch * dpr);
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      drawCutawayBg(
        ctx,
        cw,
        ch,
        "SECTION A–A  ·  LINE-ART CUTAWAY  ·  3-TIER INK HIERARCHY",
        "VERMILION = ACTIVE MOTION PATH"
      );

      const t = now / 1000;
      const hx = 28;
      const hy = 46;
      const hw = cw - 56;
      const hh = ch - 68;
      const wt = 14;

      ctx.fillStyle = CUT.g0;
      ctx.fillRect(hx + wt, hy + wt, hw - 2 * wt, hh - 2 * wt);

      // Left: 12-tooth escape wheel
      const ex = hx + hw * 0.19;
      const ey = hy + hh * 0.57;
      const beatF = t / 0.5;
      const stepIdx = Math.floor(beatF);
      const frac = beatF - stepIdx;
      const stepEase = 1 - Math.pow(1 - Math.min(1, frac / 0.28), 3);
      const wheelRot = (stepIdx + stepEase) * ((Math.PI * 2) / 12);
      const rock = 0.16 * Math.sin(Math.PI * t);

      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(wheelRot);
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const a0 = (i / 12) * Math.PI * 2;
        const aTip = a0 + (0.14 / 12) * Math.PI * 2;
        const aBack = a0 + (0.38 / 12) * Math.PI * 2;
        const aNext = ((i + 1) / 12) * Math.PI * 2;
        if (i === 0) ctx.moveTo(Math.cos(a0) * 42, Math.sin(a0) * 42);
        else ctx.lineTo(Math.cos(a0) * 42, Math.sin(a0) * 42);
        ctx.lineTo(Math.cos(aTip) * 56, Math.sin(aTip) * 56);
        ctx.lineTo(Math.cos(aBack) * 42, Math.sin(aBack) * 42);
        ctx.lineTo(Math.cos(aNext) * 42, Math.sin(aNext) * 42);
      }
      ctx.closePath();
      ctx.fillStyle = CUT.g2;
      ctx.fill();
      ctx.strokeStyle = CUT.ink;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.strokeStyle = CUT.accent;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, 35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = CUT.g4;
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Anchor pallet
      ctx.save();
      ctx.translate(ex, ey - 66);
      ctx.rotate(rock);
      ctx.fillStyle = CUT.g3;
      ctx.strokeStyle = CUT.ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-40, 21);
      ctx.lineTo(0, -6);
      ctx.lineTo(40, 21);
      ctx.lineTo(32, 29);
      ctx.lineTo(0, 5);
      ctx.lineTo(-32, 29);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = CUT.accent;
      ctx.beginPath();
      ctx.arc(-34, 24, 4, 0, Math.PI * 2);
      ctx.arc(34, 24, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Vermilion drive shaft coupling escapement -> speedometer
      const sx = hx + hw * 0.50;
      const sy = hy + hh * 0.54;
      ctx.strokeStyle = CUT.accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ex + 56, ey);
      ctx.lineTo(sx - 78, ey);
      ctx.stroke();

      // Speedometer dial
      const sr = 72;
      ctx.fillStyle = CUT.g2;
      ctx.beginPath();
      ctx.arc(sx, sy, sr + 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = CUT.ink;
      ctx.lineWidth = 2.6;
      ctx.stroke();

      ctx.fillStyle = CUT.g0;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = CUT.occ;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      const aMin = Math.PI * 0.78;
      const aMax = Math.PI * 2.22;
      const needleA = aMin + (speedKmh / 120) * (aMax - aMin);
      if (speedKmh > 0) {
        ctx.strokeStyle = CUT.accent;
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.arc(sx, sy, sr - 7, aMin, needleA);
        ctx.stroke();
      }
      for (let v = 0; v <= 120; v += 20) {
        const a = aMin + (v / 120) * (aMax - aMin);
        ctx.strokeStyle = CUT.ink;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(sx + Math.cos(a) * (sr - 14), sy + Math.sin(a) * (sr - 14));
        ctx.lineTo(sx + Math.cos(a) * (sr - 4), sy + Math.sin(a) * (sr - 4));
        ctx.stroke();
        ctx.fillStyle = CUT.ink;
        ctx.font = "600 9.5px ui-monospace, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(v), sx + Math.cos(a) * (sr - 25), sy + Math.sin(a) * (sr - 25));
      }
      ctx.textBaseline = "alphabetic";

      // Spinning inner magnet cup
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(t * (speedKmh / 14));
      ctx.fillStyle = CUT.g1;
      ctx.strokeStyle = CUT.crease;
      ctx.lineWidth = 1.2;
      ctx.fillRect(-19, -6.5, 38, 13);
      ctx.strokeRect(-19, -6.5, 38, 13);
      ctx.restore();

      // Vermilion needle
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(needleA);
      ctx.fillStyle = CUT.accent;
      ctx.beginPath();
      ctx.moveTo(-11, -2.8);
      ctx.lineTo(sr - 11, -1);
      ctx.lineTo(sr - 11, 1);
      ctx.lineTo(-11, 2.8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = CUT.ink;
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = CUT.accent;
      ctx.font = "700 11px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.fillText(`${speedKmh} km/h = ${(speedKmh / 3.6).toFixed(1)} m/s`, sx, sy + 42);

      // Right: Odometer drums
      const ox = hx + hw * 0.80;
      const oy = hy + hh * 0.65;
      ctx.strokeStyle = CUT.accent;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(sx + sr + 8, sy);
      ctx.lineTo(ox - 70, sy);
      ctx.lineTo(ox - 70, oy);
      ctx.stroke();

      const odoStr = odoRef.current.toFixed(1).padStart(7, "0");
      const digits = odoStr.replace(".", "").split("");
      const boxW = 128;
      const boxH = 40;
      ctx.fillStyle = CUT.g2;
      ctx.fillRect(ox - boxW / 2 - 4, oy - boxH / 2 - 4, boxW + 8, boxH + 8);
      ctx.strokeStyle = CUT.ink;
      ctx.lineWidth = 2;
      ctx.strokeRect(ox - boxW / 2 - 4, oy - boxH / 2 - 4, boxW + 8, boxH + 8);

      const cwDig = boxW / 6;
      for (let i = 0; i < 6; i++) {
        const dx = ox - boxW / 2 + i * cwDig;
        const isTenth = i === 5;
        ctx.fillStyle = isTenth ? CUT.g0 : CUT.g4;
        ctx.fillRect(dx, oy - boxH / 2, cwDig - 1.5, boxH);
        ctx.strokeStyle = CUT.ink;
        ctx.lineWidth = 1;
        ctx.strokeRect(dx, oy - boxH / 2, cwDig - 1.5, boxH);
        ctx.fillStyle = isTenth ? CUT.accent : CUT.g0;
        ctx.font = "700 17px ui-monospace, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(digits[i] ?? "0", dx + cwDig / 2 - 0.75, oy + 1);
      }
      ctx.textBaseline = "alphabetic";

      // 2.4x Circular Magnifier Cross-Section on tenths drum
      if (showMagnifier && slicePct > 55) {
        const mx = ox + 12;
        const my = hy + 68;
        const mr = 44;
        ctx.save();
        ctx.strokeStyle = CUT.accent;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(ox + boxW / 2 - 10, oy - boxH / 2);
        ctx.lineTo(mx, my + mr);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.beginPath();
        ctx.arc(mx, my, mr, 0, Math.PI * 2);
        ctx.clip();
        ctx.fillStyle = CUT.paper;
        ctx.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
        ctx.fillStyle = CUT.g0;
        ctx.fillRect(mx - 22, my - 30, 44, 60);
        ctx.strokeStyle = CUT.ink;
        ctx.lineWidth = 2;
        ctx.strokeRect(mx - 22, my - 30, 44, 60);
        ctx.fillStyle = CUT.accent;
        ctx.font = "700 32px ui-monospace, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(digits[5] ?? "8", mx, my + 1);
        ctx.restore();

        ctx.strokeStyle = CUT.ink;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(mx, my, mr, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = CUT.accent;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(mx, my, mr + 4, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Material-coded cross-section hatching: steel top/bottom (45°), polymer side walls (-45°)
      drawHatch(ctx, hx, hy, hw, wt, 7, "rgba(20,20,20,0.34)", Math.PI / 4);
      drawHatch(ctx, hx, hy + hh - wt, hw, wt, 7, "rgba(20,20,20,0.34)", Math.PI / 4);
      drawHatch(ctx, hx, hy + wt, wt, hh - 2 * wt, 10, "rgba(20,20,20,0.22)", -Math.PI / 4);
      drawHatch(ctx, hx + hw - wt, hy + wt, wt, hh - 2 * wt, 10, "rgba(20,20,20,0.22)", -Math.PI / 4);
      ctx.strokeStyle = CUT.ink;
      ctx.lineWidth = 2.7;
      ctx.strokeRect(hx, hy, hw, hh);
      ctx.strokeStyle = CUT.occ;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(hx + wt, hy + wt, hw - 2 * wt, hh - 2 * wt);

      // World-anchored straight leader tags cleanly OUTSIDE cutaway walls
      if (slicePct > 30) {
        drawCutawayLeader(ctx, ex, ey - 72, ex + 44, hy - 8, "ESCAPEMENT", "1 TOOTH / 0.5 s", true, "left");
      }
      if (slicePct > 60) {
        drawCutawayLeader(ctx, sx, sy - sr, sx - 24, hy + hh + 12, "SPEEDOMETER", "INSTANT km/h", true, "right");
      }
      if (slicePct > 85) {
        drawCutawayLeader(ctx, ox, oy + 22, ox - 4, hy + hh + 12, "ODOMETER", "TOTAL km", false, "left");
      }

      // Sliding Section A-A metal cover
      const coverStartX = hx + (hw * slicePct) / 100;
      if (slicePct < 99) {
        const covW = hx + hw - coverStartX;
        ctx.fillStyle = CUT.g2;
        ctx.fillRect(coverStartX, hy, covW, hh);
        ctx.strokeStyle = CUT.ink;
        ctx.lineWidth = 2.4;
        ctx.strokeRect(coverStartX, hy, covW, hh);
        ctx.strokeStyle = CUT.accent;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(coverStartX, hy - 6);
        ctx.lineTo(coverStartX, hy + hh + 6);
        ctx.stroke();
        if (covW > 140) {
          ctx.fillStyle = CUT.g4;
          ctx.font = "700 12px ui-monospace, monospace";
          ctx.textAlign = "center";
          ctx.fillText("METAL HOUSING · SLIDE TO CUT OPEN", coverStartX + covW / 2, hy + hh / 2);
        }
      }

      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [speedKmh, slicePct, showMagnifier]);

  return (
    <div className="flex h-full flex-col justify-between gap-2.5 rounded-2xl border border-[#D8D4C9] bg-[#F6F5F0] p-3.5 text-[#141414]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-[10.5px] uppercase tracking-wider text-[#5A5955]">
            Lemo-Opuscar Line-Art Cutaway · Lesson 13.4
          </p>
          <h3 className="text-base font-semibold text-[#141414]">
            Slice Open the Metal Case &amp; Rev the Speedometer!
          </h3>
        </div>
        <button
          type="button"
          onClick={() => setShowMagnifier((v) => !v)}
          className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
            showMagnifier
              ? "border-[#FF4D1A] bg-[#FF4D1A] text-white"
              : "border-[#141414]/25 bg-white text-[#141414]"
          }`}
        >
          {showMagnifier ? "2.4× Magnifier: ON" : "2.4× Magnifier: OFF"}
        </button>
      </div>

      <div className="relative min-h-[260px] flex-1 overflow-hidden rounded-xl border border-[#141414]/20">
        <canvas ref={canvasRef} className="h-full w-full" />
      </div>

      <div className="grid grid-cols-12 items-center gap-2.5">
        <label className="col-span-4 rounded-xl border border-[#141414]/15 bg-white px-3 py-1.5 text-xs">
          <span className="flex justify-between font-mono text-[#5A5955]">
            <span>Section A–A Slice</span>
            <strong className="text-[#141414]">{slicePct}%</strong>
          </span>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={slicePct}
            onChange={(e) => setSlicePct(Number(e.target.value))}
            className="mt-0.5 w-full accent-[#FF4D1A]"
          />
        </label>

        <label className="col-span-4 rounded-xl border border-[#141414]/15 bg-white px-3 py-1.5 text-xs">
          <span className="flex justify-between font-mono text-[#5A5955]">
            <span>Vehicle Throttle</span>
            <strong className="text-[#FF4D1A]">{speedKmh} km/h</strong>
          </span>
          <input
            type="range"
            min={0}
            max={120}
            step={6}
            value={speedKmh}
            onChange={(e) => setSpeedKmh(Number(e.target.value))}
            className="mt-0.5 w-full accent-[#FF4D1A]"
          />
        </label>

        <div className="col-span-4 rounded-xl border border-[#141414] bg-white px-3 py-1.5 text-[11px] text-[#5A5955]">
          <strong className="text-[#141414]">Speedometer</strong> = speed now (km/h).{" "}
          <strong className="text-[#141414]">Odometer</strong> = total km!
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 5. LESSON 13.5 — BLUEPRINT DISTANCE–TIME GRAPH EXPLORER
 *    Includes kid story presets AND interactive Click-to-Plot custom journey!
 * ============================================================================ */
type StoryKey = "uniform" | "rest" | "fast" | "curve" | "all" | "custom";

const GRAPH_STORIES: Array<{
  key: StoryKey;
  label: string;
  badge: string;
  note: string;
}> = [
  { key: "uniform", label: "Steady Walk", badge: "10 m/s", note: "Equal distance every second → straight diagonal line!" },
  { key: "rest", label: "Ice-Cream Stop", badge: "0 m/s", note: "Time ticks on, distance stays flat → AT REST!" },
  { key: "fast", label: "Sprint to Bus", badge: "20 m/s", note: "Steeper straight line = MUCH faster speed!" },
  { key: "curve", label: "Rollercoaster", badge: "Curved", note: "Changing speed bends the line into a curve!" },
  { key: "all", label: "Compare All 4", badge: "Full Map", note: "Flat = Rest · Steep = Fast · Straight = Uniform · Curve = Changing!" },
  { key: "custom", label: "Plot Your Own", badge: "Click Grid", note: "Tap anywhere on the cyanotype grid to plot your own journey!" },
];

function GraphBlueprintLab() {
  const [story, setStory] = useState<StoryKey>("all");
  const [playEpoch, setPlayEpoch] = useState<number>(0);
  const [customPts, setCustomPts] = useState<Array<[number, number]>>([[0, 0], [3, 30], [6, 30], [10, 90]]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const activeMeta = GRAPH_STORIES.find((s) => s.key === story) ?? GRAPH_STORIES[4]!;

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (story !== "custom") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const cw = rect.width;
    const ch = rect.height;
    const ox = 86;
    const oy = ch - 68;
    const gw = cw * 0.62;
    const gh = ch - 118;
    const sec = Math.round(((mx - ox) / gw) * 12);
    const dist = Math.round(((oy - my) / gh) * 120 / 10) * 10;
    if (sec < 1 || sec > 12 || dist < 0 || dist > 120) return;
    setCustomPts((prev) => {
      const filtered = prev.filter((p) => p[0] !== sec);
      const next: Array<[number, number]> = [...filtered, [sec, dist]];
      return next.sort((a, b) => a[0] - b[0]);
    });
  };

  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const render = (now: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = canvas.clientWidth || 860;
      const ch = canvas.clientHeight || 315;
      if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
        canvas.width = Math.round(cw * dpr);
        canvas.height = Math.round(ch * dpr);
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const prog = Math.min(1, (now - t0) / 1000 / 1.8);
      const easeP = 1 - Math.pow(1 - prog, 3);

      drawBlueprintBg(
        ctx,
        cw,
        ch,
        "FIG. 3 · DISTANCE–TIME GRAPH SHEET",
        story === "custom" ? "CLICK GRID TO PLOT POINTS" : `MODE: ${activeMeta.label.toUpperCase()}`,
        19
      );

      const ox = 86;
      const oy = ch - 68;
      const gw = cw * 0.62;
      const gh = ch - 118;
      const X = (s: number) => ox + (s / 12) * gw;
      const Y = (d: number) => oy - (d / 120) * gh;

      // Axes & coordinate ticks
      ctx.strokeStyle = BP.ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ox + gw + 12, oy);
      ctx.moveTo(ox, oy);
      ctx.lineTo(ox, oy - gh - 12);
      ctx.stroke();

      ctx.font = "500 10px ui-monospace, monospace";
      for (let s = 2; s <= 12; s += 2) {
        ctx.fillStyle = "rgba(231,240,249,0.85)";
        ctx.textAlign = "center";
        ctx.fillText(`${s}s`, X(s), oy + 14);
        ctx.strokeStyle = "rgba(231,240,249,0.10)";
        ctx.beginPath();
        ctx.moveTo(X(s), oy);
        ctx.lineTo(X(s), Y(120));
        ctx.stroke();
      }
      for (let d = 20; d <= 120; d += 20) {
        ctx.fillStyle = "rgba(231,240,249,0.85)";
        ctx.textAlign = "right";
        ctx.fillText(`${d}m`, ox - 8, Y(d) + 3);
        ctx.strokeStyle = "rgba(231,240,249,0.10)";
        ctx.beginPath();
        ctx.moveTo(ox, Y(d));
        ctx.lineTo(X(12), Y(d));
        ctx.stroke();
      }

      if (story === "custom") {
        const scrPts: Array<[number, number]> = customPts.map(([s, d]) => [X(s), Y(d)]);
        drawPolyline(ctx, scrPts, 1, { color: "#FF6B3D", width: 3 });
        for (let i = 0; i < customPts.length; i++) {
          const [s, d] = customPts[i]!;
          ctx.fillStyle = "#163169";
          ctx.strokeStyle = "#FFFFFF";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(X(s), Y(d), 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          if (i > 0) {
            const [ps, pd] = customPts[i - 1]!;
            const spd = ((d - pd) / Math.max(0.5, s - ps)).toFixed(1);
            const tag = Math.abs(d - pd) < 0.1 ? "REST" : `${spd} m/s`;
            ctx.fillStyle = "#FFAB91";
            ctx.font = "600 9.5px ui-monospace, monospace";
            ctx.textAlign = "center";
            ctx.fillText(tag, (X(ps) + X(s)) / 2, (Y(pd) + Y(d)) / 2 - 8);
          }
        }
      } else {
        const show = (k: StoryKey) => story === "all" || story === k;
        if (show("uniform")) {
          const pts: Array<[number, number]> = [[X(0), Y(0)], [X(6), Y(60)]];
          drawPolyline(ctx, pts, easeP, { color: BP.ink, width: 2.6, nib: story === "uniform" });
          if (easeP > 0.72) {
            ctx.save();
            ctx.strokeStyle = "rgba(231,240,249,0.65)";
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.moveTo(X(2), Y(20));
            ctx.lineTo(X(4), Y(20));
            ctx.lineTo(X(4), Y(40));
            ctx.stroke();
            ctx.restore();
            ctx.fillStyle = "#FFFFFF";
            ctx.font = "600 10.5px ui-monospace, monospace";
            ctx.textAlign = "left";
            ctx.fillText("UNIFORM · 10 m/s", X(6.2), Y(64));
          }
        }
        if (show("rest")) {
          const s0 = story === "all" ? 6 : 0;
          const s1 = story === "all" ? 11 : 10;
          drawPolyline(ctx, [[X(s0), Y(60)], [X(s1), Y(60)]], easeP, {
            color: "#93C5FD",
            width: 2.8,
            nib: story === "rest",
          });
          ctx.fillStyle = "#BFDBFE";
          ctx.font = "700 10.5px ui-monospace, monospace";
          ctx.textAlign = "center";
          ctx.fillText("AT REST · 0 m/s", X((s0 + s1) / 2), Y(60) - 9);
        }
        if (show("fast")) {
          drawPolyline(ctx, [[X(0), Y(0)], [X(6), Y(120)]], easeP, {
            color: "#FF4D1A",
            width: 3.2,
            nib: story === "fast",
            nibColor: "#FF4D1A",
          });
          ctx.fillStyle = "#FF8A65";
          ctx.font = "700 10.5px ui-monospace, monospace";
          ctx.textAlign = "left";
          ctx.fillText("FAST · 20 m/s", X(4.4), Y(112));
        }
        if (show("curve")) {
          const pts: Array<[number, number]> = [];
          for (let i = 0; i <= 32; i++) {
            const ts = (i / 32) * 11.2;
            pts.push([X(ts), Y(Math.min(118, 0.92 * ts * ts))]);
          }
          drawPolyline(ctx, pts, easeP, { color: "#FDE047", width: 2.6, dash: [8, 4] });
          ctx.fillStyle = "#FEF08A";
          ctx.font = "700 10.5px ui-monospace, monospace";
          ctx.textAlign = "right";
          ctx.fillText("NON-UNIFORM", X(11.6), Y(88));
        }
      }

      // Legend card right side
      const rx = ox + gw + 30;
      const ry = 54;
      const rw = cw - rx - 24;
      ctx.fillStyle = BP.noteBg;
      ctx.fillRect(rx, ry, rw, 174);
      ctx.strokeStyle = "rgba(231,240,249,0.78)";
      ctx.lineWidth = 1.3;
      ctx.strokeRect(rx, ry, rw, 174);
      ctx.fillStyle = "#93B4E8";
      ctx.font = "700 10px ui-monospace, monospace";
      ctx.textAlign = "left";
      ctx.fillText("NCERT SLOPE GUIDE", rx + 12, ry + 20);
      [
        { c: "#FF4D1A", t: "Steep Line", d: "Fast steady speed" },
        { c: "#E7F0F9", t: "Straight Line", d: "Uniform motion" },
        { c: "#93C5FD", t: "Flat Line", d: "Stopped (0 m/s)" },
        { c: "#FDE047", t: "Curve", d: "Changing speed" },
      ].forEach((it, i) => {
        const iy = ry + 48 + i * 32;
        ctx.strokeStyle = it.c;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(rx + 12, iy);
        ctx.lineTo(rx + 32, iy);
        ctx.stroke();
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "600 11px system-ui, sans-serif";
        ctx.fillText(it.t, rx + 39, iy + 2);
        ctx.fillStyle = "rgba(231,240,249,0.70)";
        ctx.font = "500 9.5px ui-monospace, monospace";
        ctx.fillText(it.d, rx + 39, iy + 14);
      });

      drawNoteBox(ctx, 26, ch - 46, Math.min(540, cw - 205), "05", activeMeta.note);
      if (story === "all" && easeP > 0.95) {
        drawRedStamp(ctx, cw - 110, ch - 36, "CH. 13 VERIFIED", "MOTION & TIME", -0.08);
      }

      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [story, playEpoch, customPts, activeMeta.note]);

  return (
    <div className="flex h-full flex-col justify-between gap-2.5 rounded-2xl border border-[#1E3A73] bg-[#0F2248] p-3.5 text-white">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-[10.5px] uppercase tracking-wider text-[#93B4E8]">
            Lemo-Opuscar Blueprint · Lesson 13.5
          </p>
          <h3 className="text-base font-semibold text-white">
            Distance–Time Graph Sheet — Tap a Story or Click the Grid to Plot!
          </h3>
        </div>
        <button
          type="button"
          onClick={() => {
            if (story === "custom") setCustomPts([[0, 0], [3, 30], [6, 30], [10, 90]]);
            setPlayEpoch((e) => e + 1);
          }}
          className="inline-flex items-center gap-1 rounded-lg bg-[#FF4D1A] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#E03D0E]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          {story === "custom" ? "Reset Points" : "Redraw Nib"}
        </button>
      </div>

      <div className="relative min-h-[260px] flex-1 overflow-hidden rounded-xl border border-white/20">
        <canvas
          ref={canvasRef}
          onClick={handleCanvasClick}
          className={`h-full w-full ${story === "custom" ? "cursor-crosshair" : ""}`}
        />
      </div>

      <div className="grid grid-cols-6 gap-1.5">
        {GRAPH_STORIES.map((s) => (
          <button
            key={s.key}
            type="button"
            onClick={() => {
              setStory(s.key);
              setPlayEpoch((e) => e + 1);
            }}
            className={`rounded-xl border px-2 py-1.5 text-left transition-colors ${
              story === s.key
                ? "border-[#FF6B3D] bg-[#1E4287] text-white"
                : "border-white/15 bg-white/5 text-white/80 hover:bg-white/10"
            }`}
          >
            <div className="truncate text-xs font-semibold">{s.label}</div>
            <div className="font-mono text-[10px] text-[#93B4E8]">{s.badge}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
 * ROUTER ENTRY
 * ============================================================================ */
export function MotionTimeLabView({
  diagramId,
}: {
  diagramId: MotionTimeLabDiagramId;
  highlightedId?: string | null;
}) {
  switch (diagramId) {
    case "motion-time-speed-lab":
      return <SpeedBlueprintLab />;
    case "motion-time-history-lab":
      return <HistoryBlueprintLab />;
    case "motion-time-pendulum-lab":
      return <PendulumBlueprintLab />;
    case "motion-time-cutaway-lab":
      return <CutawayMechanismLab />;
    case "motion-time-graph-lab":
      return <GraphBlueprintLab />;
  }
}
