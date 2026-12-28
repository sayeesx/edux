"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import type {
  ApprovedDiagramDefinition,
  CanvasAnnotationItem,
  DiagramNodeSpec,
} from "@edux/visual-engine";
import { AccurateDiagramPlate } from "./AccurateTextbookDiagrams";
import { FunctionMachineLab, LogicGatesLab } from "@/components/cinema/LogicAndFunctionLabs";
import {
  isPhotosynthesisLabDiagram,
  PhotosynthesisLabView,
} from "@/components/photosynthesis";

/**
 * 60fps Hydrological Physics Simulation Canvas for "water-cycle"
 */
export function WaterCycleMotionCanvas({
  temperatureC,
  activeNodeId,
}: {
  temperatureC: number;
  activeNodeId: string | null;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const tempRef = useRef<number>(temperatureC);
  const activeRef = useRef<string | null>(activeNodeId);

  useEffect(() => {
    tempRef.current = temperatureC;
  }, [temperatureC]);

  useEffect(() => {
    activeRef.current = activeNodeId;
  }, [activeNodeId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = 860;
    const H = 380;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    const vapours = Array.from({ length: 42 }, (_, i) => ({
      x: 70 + (i * 7.5) % 270,
      y: 120 + (i * 31) % 190,
      r: 2.2 + (i % 3) * 0.9,
      phase: i * 0.6,
    }));

    const raindrops = Array.from({ length: 48 }, (_, i) => ({
      x: 495 + (i * 19) % 220,
      y: 115 + (i * 29) % 210,
      speed: 3.4 + (i % 4) * 0.8,
    }));

    const riverParticles = Array.from({ length: 18 }, (_, i) => ({
      t: i / 18,
    }));

    let raf = 0;
    let time = 0;

    const drawCloud = (cx: number, cy: number, scale: number, darkness: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);
      const shade = Math.round(248 - darkness * 52);
      ctx.fillStyle = `rgb(${shade}, ${shade + 2}, ${Math.min(255, shade + 8)})`;
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.arc(32, -8, 40, 0, Math.PI * 2);
      ctx.arc(70, -2, 34, 0, Math.PI * 2);
      ctx.arc(96, 8, 24, 0, Math.PI * 2);
      ctx.arc(-26, 10, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const render = () => {
      time += 0.016;
      const heatFactor = Math.max(0.25, Math.min(1.6, (tempRef.current - 5) / 28));
      const focus = activeRef.current;

      // Sky atmosphere gradient
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, "#E0F2FE");
      sky.addColorStop(0.62, "#F0F9FF");
      sky.addColorStop(1, "#FEF9C3");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // Animated Sun & Dynamic Rays
      const sunX = 115;
      const sunY = 74;
      const sunPulse = 32 + Math.sin(time * 2.2) * 2.5 * heatFactor;
      const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 85 * heatFactor + 30);
      glow.addColorStop(0, "rgba(251, 191, 36, 0.55)");
      glow.addColorStop(1, "rgba(251, 191, 36, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 85 * heatFactor + 30, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(sunX, sunY);
      ctx.rotate(time * 0.22);
      ctx.strokeStyle = "rgba(245, 158, 11, 0.55)";
      ctx.lineWidth = 2.2;
      for (let r = 0; r < 12; r++) {
        const ang = (r / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * (sunPulse + 6), Math.sin(ang) * (sunPulse + 6));
        ctx.lineTo(
          Math.cos(ang) * (sunPulse + 16 + heatFactor * 8),
          Math.sin(ang) * (sunPulse + 16 + heatFactor * 8)
        );
        ctx.stroke();
      }
      ctx.restore();

      ctx.fillStyle = "#F59E0B";
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunPulse, 0, Math.PI * 2);
      ctx.fill();

      // Western Ghats Mountain Range & Foothills
      ctx.fillStyle = "#1E3A2F";
      ctx.beginPath();
      ctx.moveTo(430, H);
      ctx.lineTo(595, 165);
      ctx.lineTo(715, 225);
      ctx.lineTo(805, 145);
      ctx.lineTo(W, 220);
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#15803D";
      ctx.beginPath();
      ctx.moveTo(355, H);
      ctx.quadraticCurveTo(510, 255, 645, 240);
      ctx.lineTo(W, 265);
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fill();

      // River Channel Flowing Back to Sea (Collection)
      ctx.strokeStyle = "#0284C7";
      ctx.lineWidth = 14;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(640, 250);
      ctx.bezierCurveTo(575, 285, 520, 322, 390, 338);
      ctx.stroke();

      // Flowing water highlights along river
      for (const rp of riverParticles) {
        rp.t = (rp.t + 0.0045 * (0.7 + heatFactor * 0.4)) % 1;
        const t = rp.t;
        const rx =
          (1 - t) ** 3 * 640 +
          3 * (1 - t) ** 2 * t * 575 +
          3 * (1 - t) * t ** 2 * 520 +
          t ** 3 * 390;
        const ry =
          (1 - t) ** 3 * 250 +
          3 * (1 - t) ** 2 * t * 285 +
          3 * (1 - t) * t ** 2 * 322 +
          t ** 3 * 338;
        ctx.fillStyle = "rgba(186, 230, 253, 0.85)";
        ctx.beginPath();
        ctx.arc(rx, ry, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Undulating Ocean Waves
      for (let layer = 0; layer < 2; layer++) {
        ctx.fillStyle = layer === 0 ? "#0369A1" : "#0284C7";
        ctx.beginPath();
        ctx.moveTo(0, H);
        for (let x = 0; x <= 435; x += 12) {
          const waveY =
            312 +
            layer * 10 +
            Math.sin(x * 0.035 + time * (2.2 + layer) + layer) * 5;
          ctx.lineTo(x, waveY);
        }
        ctx.lineTo(435, H);
        ctx.closePath();
        ctx.fill();
      }

      // Rising Water Vapour Particles (Evaporation)
      for (const vp of vapours) {
        vp.y -= (0.65 + heatFactor * 1.15);
        const sway = Math.sin(time * 2.4 + vp.phase) * 7;
        if (vp.y < 96) {
          vp.y = 308;
        }
        const alpha = Math.max(0.12, Math.min(0.75, ((vp.y - 96) / 210) * 0.75));
        ctx.fillStyle = `rgba(14, 116, 144, ${alpha * Math.min(1.2, heatFactor)})`;
        ctx.beginPath();
        ctx.arc(vp.x + sway, vp.y, vp.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Upper-air Transport Drift Arrows (Evaporation -> Condensation)
      const driftX = 270 + ((time * 48) % 180);
      ctx.fillStyle = "rgba(15, 118, 110, 0.45)";
      ctx.beginPath();
      ctx.arc(driftX, 88 + Math.sin(time * 2) * 4, 4, 0, Math.PI * 2);
      ctx.fill();

      // Drifting Volumetric Clouds (Condensation)
      const cloudDrift = Math.sin(time * 0.55) * 14;
      drawCloud(490 + cloudDrift, 78, 1.05, Math.min(1, heatFactor * 0.65));
      drawCloud(615 - cloudDrift * 0.7, 90, 0.92, Math.min(1, heatFactor * 0.75));

      // Falling Rain Streaks (Precipitation)
      ctx.strokeStyle = "rgba(37, 99, 235, 0.68)";
      ctx.lineWidth = 1.8;
      for (const rd of raindrops) {
        rd.y += rd.speed * (0.65 + heatFactor * 0.55);
        rd.x -= 0.55;
        if (rd.y > 290) {
          rd.y = 112;
          rd.x = 495 + ((rd.x * 13) % 220);
        }
        ctx.beginPath();
        ctx.moveTo(rd.x, rd.y);
        ctx.lineTo(rd.x - 3, rd.y + 11);
        ctx.stroke();
      }

      // Subtle Spotlight Ring for Active Stage Selection
      const spotlights: Record<string, [number, number, number]> = {
        sun: [115, 74, 52],
        evaporation: [205, 210, 68],
        condensation: [565, 84, 78],
        precipitation: [590, 195, 64],
        collection: [525, 300, 60],
        ocean: [210, 340, 62],
      };
      if (focus && spotlights[focus]) {
        const [sx, sy, sr] = spotlights[focus]!;
        ctx.strokeStyle = "rgba(217, 119, 6, 0.85)";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(sx, sy, sr + Math.sin(time * 4) * 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="block h-auto w-full rounded-xl border border-slate-200/90 shadow-inner"
      style={{ aspectRatio: "860 / 380" }}
    />
  );
}

/**
 * 60fps Living Botanical & Cellular Motion Canvas for "photosynthesis"
 */
export function PhotosynthesisMotionCanvas({
  sunlightPct,
}: {
  sunlightPct: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lightRef = useRef<number>(sunlightPct);

  useEffect(() => {
    lightRef.current = sunlightPct;
  }, [sunlightPct]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = 860;
    const H = 360;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    const photons = Array.from({ length: 26 }, (_, i) => ({
      t: (i / 26) % 1,
      lane: (i % 5) - 2,
    }));
    const waterDrops = Array.from({ length: 16 }, (_, i) => ({
      t: i / 16,
    }));
    const oxygenBubbles = Array.from({ length: 22 }, (_, i) => ({
      x: 470 + (i * 17) % 160,
      y: 170 - (i * 19) % 130,
      phase: i * 0.8,
    }));

    let raf = 0;
    let time = 0;

    const render = () => {
      time += 0.016;
      const rate = Math.max(0.05, lightRef.current / 100);

      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, "#FEFCE8");
      bg.addColorStop(0.5, "#F0FDF4");
      bg.addColorStop(1, "#ECFDF5");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Sun source top-left
      ctx.fillStyle = `rgba(245, 158, 11, ${0.25 + rate * 0.75})`;
      ctx.beginPath();
      ctx.arc(88, 66, 34, 0, Math.PI * 2);
      ctx.fill();

      // Stem & Xylem conduit
      ctx.strokeStyle = "#15803D";
      ctx.lineWidth = 18;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(250, H);
      ctx.quadraticCurveTo(270, 250, 340, 205);
      ctx.stroke();

      // Living Leaf Blade
      ctx.fillStyle = "#16A34A";
      ctx.beginPath();
      ctx.moveTo(320, 205);
      ctx.bezierCurveTo(380, 95, 580, 95, 675, 195);
      ctx.bezierCurveTo(575, 295, 385, 285, 320, 205);
      ctx.fill();

      // Central Leaf Midrib & Veins
      ctx.strokeStyle = "#BBF7D0";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(325, 205);
      ctx.quadraticCurveTo(495, 195, 655, 195);
      ctx.stroke();

      // Animated Chloroplast Reaction Discs Inside Leaf
      for (let c = 0; c < 5; c++) {
        const cx = 415 + c * 42;
        const cy = 175 + (c % 2) * 34;
        const pulse = 12 + Math.sin(time * 4 * rate + c) * 2.5 * rate;
        ctx.fillStyle = `rgba(21, 128, 61, 0.9)`;
        ctx.beginPath();
        ctx.ellipse(cx, cy, pulse * 1.35, pulse * 0.85, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(250, 204, 21, ${0.25 + rate * 0.7})`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Streaming Photons from Sun into Chloroplasts
      if (lightRef.current > 2) {
        for (const p of photons) {
          p.t = (p.t + 0.008 * (0.3 + rate)) % 1;
          const px = 95 + p.t * 365;
          const py = 70 + p.t * 115 + p.lane * 12;
          ctx.fillStyle = `rgba(245, 158, 11, ${1 - p.t * 0.35})`;
          ctx.beginPath();
          ctx.arc(px, py, 3.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // H2O molecules streaming up roots/stem into leaf
      for (const wd of waterDrops) {
        wd.t = (wd.t + 0.006 * (0.35 + rate)) % 1;
        const wx = 250 + wd.t * 170;
        const wy = H - wd.t * 165;
        ctx.fillStyle = "#0284C7";
        ctx.beginPath();
        ctx.arc(wx, wy, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Rising Oxygen (O2) bubbles released into atmosphere
      for (const ob of oxygenBubbles) {
        ob.y -= 0.4 + rate * 1.1;
        if (ob.y < 32) ob.y = 175;
        const ox = ob.x + Math.sin(time * 2 + ob.phase) * 6;
        ctx.fillStyle = `rgba(13, 148, 136, ${0.25 + rate * 0.65})`;
        ctx.beginPath();
        ctx.arc(ox, ob.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Live Telemetry Overlay inside canvas bottom-right
      ctx.fillStyle = "rgba(15, 23, 42, 0.86)";
      ctx.beginPath();
      ctx.roundRect(625, 282, 215, 60, 10);
      ctx.fill();
      ctx.fillStyle = "#A7F3D0";
      ctx.font = '600 11px "Geist", ui-sans-serif, system-ui, sans-serif';
      ctx.fillText(`O₂ & Glucose Output: ${Math.round(lightRef.current * 0.96)}%`, 640, 306);
      ctx.fillStyle = "#CBD5E1";
      ctx.font = '500 11px "Geist Mono", ui-monospace, monospace';
      ctx.fillText("6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂", 640, 326);

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="block h-auto w-full rounded-xl border border-slate-200/90 shadow-inner"
      style={{ aspectRatio: "860 / 360" }}
    />
  );
}

/**
 * 60fps Molecular Kinetic Chamber for "states-of-matter"
 */
export function StatesOfMatterMotionCanvas({ tempC }: { tempC: number }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const tempRef = useRef<number>(tempC);

  useEffect(() => {
    tempRef.current = tempC;
  }, [tempC]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = 860;
    const H = 320;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    const particles = Array.from({ length: 36 }, (_, i) => {
      const col = i % 6;
      const row = Math.floor(i / 6);
      return {
        homeX: 310 + col * 42,
        homeY: 95 + row * 36,
        x: 310 + col * 42,
        y: 95 + row * 36,
        vx: (Math.cos(i) || 1) * 2.2,
        vy: (Math.sin(i) || -1) * 2.2,
      };
    });

    let raf = 0;
    let time = 0;

    const render = () => {
      time += 0.016;
      const t = tempRef.current;
      ctx.fillStyle = "#0F172A";
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 2;
      ctx.strokeRect(180, 32, 500, 256);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]!;
        if (t <= 0) {
          // Solid crystal lattice vibration
          p.x = p.homeX + Math.sin(time * 18 + i) * 2.2;
          p.y = p.homeY + Math.cos(time * 18 + i) * 2.2;
        } else if (t < 100) {
          // Cohesive liquid flow at bottom of chamber
          p.x += p.vx * 0.55;
          p.y += p.vy * 0.35 + 0.18;
          if (p.x < 200 || p.x > 660) p.vx *= -1;
          if (p.y < 165) p.vy = Math.abs(p.vy);
          if (p.y > 272) {
            p.y = 272;
            p.vy = -Math.abs(p.vy) * 0.85;
          }
        } else {
          // High-energy gas collisions filling entire chamber
          p.x += p.vx * 2.1;
          p.y += p.vy * 2.1;
          if (p.x < 196 || p.x > 664) p.vx *= -1;
          if (p.y < 48 || p.y > 272) p.vy *= -1;
        }

        ctx.fillStyle = t <= 0 ? "#93C5FD" : t < 100 ? "#38BDF8" : "#FBBF24";
        ctx.beginPath();
        ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
        ctx.fill();
      }

      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="block h-auto w-full rounded-xl border border-slate-700"
      style={{ aspectRatio: "860 / 320" }}
    />
  );
}

export function InteractiveDiagramLayer({
  diagram,
  language,
  highlightedTargetId,
  annotations,
  parameterValue,
  onParameterChange,
}: {
  diagram: ApprovedDiagramDefinition;
  language: "en" | "ml";
  highlightedTargetId: string | null;
  annotations: CanvasAnnotationItem[];
  parameterValue?: number;
  onParameterChange?: (key: string, val: number) => void;
}) {
  const [selectedNode, setSelectedNode] = useState<DiagramNodeSpec | null>(
    () => diagram.nodes.find((n) => n.id === highlightedTargetId) ?? diagram.nodes[0] ?? null
  );
  const [shadedEighths, setShadedEighths] = useState<number>(4);
  const [shadedQuarters, setShadedQuarters] = useState<number>(2);

  useEffect(() => {
    const match =
      diagram.nodes.find((n) => n.id === highlightedTargetId) ?? diagram.nodes[0] ?? null;
    setSelectedNode(match);
  }, [diagram.id, highlightedTargetId, diagram.nodes]);

  const effectiveParam =
    parameterValue ?? diagram.adjustableParameter?.defaultValue ?? 28;
  const nodeMap = new Map(diagram.nodes.map((n) => [n.id, n]));

  return (
    <div className="space-y-3" data-testid="interactive-diagram-layer">
      {/* Header & Real-Time Physics Parameter Slider */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-2.5 shadow-sm">
        <div className="flex items-center gap-2.5">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          <span className="text-sm font-bold tracking-tight text-slate-900">
            {language === "ml" ? diagram.titleMl : diagram.titleEn}
          </span>
        </div>

        {diagram.adjustableParameter && onParameterChange && (
          <label className="flex items-center gap-3 text-xs font-semibold text-slate-700">
            <span>{diagram.adjustableParameter.label}</span>
            <input
              type="range"
              min={diagram.adjustableParameter.min}
              max={diagram.adjustableParameter.max}
              value={effectiveParam}
              onChange={(e) =>
                onParameterChange(
                  diagram.adjustableParameter!.key,
                  Number(e.target.value)
                )
              }
              className="w-32 accent-teal-700"
            />
            <span className="min-w-[50px] rounded-md bg-slate-900 px-2 py-0.5 text-center font-mono text-xs font-bold text-white">
              {effectiveParam}
              {diagram.adjustableParameter.unit}
            </span>
          </label>
        )}
      </div>

      {/* Specialized Real-Motion Visual Simulations */}
      {diagram.id === "water-cycle" ? (
        <div className="space-y-2.5">
          <AccurateDiagramPlate
            diagramId="water-cycle"
            paramValue={effectiveParam}
            activeId={selectedNode?.id ?? highlightedTargetId}
            lang={language}
          />
          <div className="flex flex-wrap gap-1.5">
            {diagram.nodes.map((node) => {
              const active = selectedNode?.id === node.id;
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setSelectedNode(node)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
                    active
                      ? "border-[#14241E] bg-[#14241E] text-white"
                      : "border-[#DFDBD2] bg-white text-slate-700 hover:border-slate-400"
                  }`}
                >
                  {language === "ml" ? node.labelMl : node.label}
                </button>
              );
            })}
          </div>
        </div>
      ) : diagram.id === "photosynthesis" ? (
        <div className="space-y-2.5">
          <AccurateDiagramPlate diagramId="photosynthesis" paramValue={effectiveParam} lang={language} />
          <div className="flex flex-wrap gap-1.5">
            {diagram.nodes.map((node) => {
              const active = selectedNode?.id === node.id;
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setSelectedNode(node)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
                    active
                      ? "border-[#184E3B] bg-[#184E3B] text-white"
                      : "border-[#DFDBD2] bg-white text-slate-700 hover:border-slate-400"
                  }`}
                >
                  {language === "ml" ? node.labelMl : node.label}
                </button>
              );
            })}
          </div>
        </div>
      ) : diagram.id === "function-machine" ? (
        <FunctionMachineLab />
      ) : diagram.id === "logic-gates" ? (
        <LogicGatesLab />
      ) : diagram.id === "electric-circuit" ||
        diagram.id === "number-line" ||
        diagram.id === "kerala-rivers-map" ||
        diagram.id === "food-chain" ||
        diagram.id === "human-digestive-system" ||
        diagram.id === "plant-parts" ? (
        <AccurateDiagramPlate diagramId={diagram.id} lang={language} />
      ) : diagram.id === "fraction-bars" ? (
        /* Framer Motion Spring Equivalent Fractions Manipulator */
        <div className="relative space-y-4 rounded-xl border border-slate-200/90 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-600">
              Tap segments on the Quarter and Eighth bars to align them with 1/2
            </span>
            <span className="rounded-full bg-teal-50 px-3 py-1 font-mono font-bold text-teal-900">
              1/2 = {shadedQuarters}/4 = {shadedEighths}/8{" "}
              {shadedQuarters === 2 && shadedEighths === 4 ? "✓ Exact Equivalence" : ""}
            </span>
          </div>

          <div className="relative space-y-3">
            {/* Vertical 50% Equivalence Reference Guide Line */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 left-1/2 top-0 z-10 border-l-2 border-dashed border-amber-500/80"
            />

            {/* Row 1: 1/2 Reference */}
            <div className="grid grid-cols-2 gap-1.5">
              {[0, 1].map((i) => (
                <div
                  key={i}
                  className={`flex h-12 items-center justify-center rounded-lg text-xs font-bold ${
                    i === 0
                      ? "bg-slate-900 text-white"
                      : "border border-slate-200 bg-slate-50 text-slate-400"
                  }`}
                >
                  1/2
                </div>
              ))}
            </div>

            {/* Row 2: Interactive Quarters */}
            <div className="grid grid-cols-4 gap-1.5">
              {Array.from({ length: 4 }).map((_, idx) => {
                const active = idx < shadedQuarters;
                return (
                  <motion.button
                    key={idx}
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    transition={{ type: "spring", stiffness: 420, damping: 30 }}
                    onClick={() => setShadedQuarters(idx + 1)}
                    className={`flex h-12 items-center justify-center rounded-lg text-xs font-bold transition-colors ${
                      active
                        ? "bg-teal-700 text-white shadow-sm"
                        : "border border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100"
                    }`}
                  >
                    1/4
                  </motion.button>
                );
              })}
            </div>

            {/* Row 3: Interactive Eighths */}
            <div className="grid grid-cols-8 gap-1.5">
              {Array.from({ length: 8 }).map((_, idx) => {
                const active = idx < shadedEighths;
                return (
                  <motion.button
                    key={idx}
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    transition={{ type: "spring", stiffness: 420, damping: 30 }}
                    onClick={() => setShadedEighths(idx + 1)}
                    className={`flex h-12 items-center justify-center rounded-lg text-xs font-bold transition-colors ${
                      active
                        ? "bg-indigo-600 text-white shadow-sm"
                        : "border border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100"
                    }`}
                  >
                    1/8
                  </motion.button>
                );
              })}
            </div>
          </div>
        </div>
      ) : isPhotosynthesisLabDiagram(diagram.id) ? (
        <PhotosynthesisLabView diagramId={diagram.id} highlightedId={highlightedTargetId} />
      ) : diagram.id === "states-of-matter" ? (
        <StatesOfMatterMotionCanvas tempC={effectiveParam} />
      ) : (
        /* Animated Flowing Schematic SVG with Continuous Motion Pulses */
        <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white p-3 shadow-sm">
          <svg
            viewBox="0 0 880 435"
            className="block h-auto w-full"
            role="img"
            aria-label={diagram.titleEn}
          >
            <defs>
              <marker
                id="edux-arrow-clean"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#475569" />
              </marker>
            </defs>

            {diagram.edges.map((edge, idx) => {
              const src = nodeMap.get(edge.from);
              const dst = nodeMap.get(edge.to);
              if (!src || !dst) return null;
              const x1 = src.x + src.width / 2;
              const y1 = src.y + src.height / 2;
              const x2 = dst.x + dst.width / 2;
              const y2 = dst.y + dst.height / 2;
              const pathD = `M ${x1} ${y1} Q ${(x1 + x2) / 2} ${(y1 + y2) / 2 - 18} ${x2} ${y2}`;
              return (
                <g key={`${edge.from}-${edge.to}-${idx}`}>
                  <path
                    d={pathD}
                    fill="none"
                    stroke="#CBD5E1"
                    strokeWidth={2.5}
                    markerEnd="url(#edux-arrow-clean)"
                  />
                  {/* Continuous Animated Traveling Energy Packet */}
                  <circle r="4.5" fill="#0F766E">
                    <animateMotion dur="2.6s" repeatCount="indefinite" path={pathD} />
                  </circle>
                  {edge.label && (
                    <text
                      x={(x1 + x2) / 2}
                      y={(y1 + y2) / 2 - 14}
                      textAnchor="middle"
                      fill="#475569"
                      fontSize={11}
                      fontWeight="600"
                    >
                      {edge.label}
                    </text>
                  )}
                </g>
              );
            })}

            {diagram.nodes.map((node) => {
              const isHighlighted =
                highlightedTargetId === node.id || selectedNode?.id === node.id;
              const rx = node.shape === "pill" ? 28 : node.shape === "ellipse" ? 32 : 12;
              return (
                <g
                  key={node.id}
                  onClick={() => setSelectedNode(node)}
                  className="cursor-pointer"
                  role="button"
                  tabIndex={0}
                  aria-label={node.label}
                >
                  {isHighlighted && (
                    <rect
                      x={node.x - 4}
                      y={node.y - 4}
                      width={node.width + 8}
                      height={node.height + 8}
                      rx={rx + 3}
                      fill="none"
                      stroke="#0F172A"
                      strokeWidth={2.5}
                    />
                  )}
                  <rect
                    x={node.x}
                    y={node.y}
                    width={node.width}
                    height={node.height}
                    rx={rx}
                    fill={node.color}
                  />
                  <text
                    x={node.x + node.width / 2}
                    y={node.y + node.height / 2 + 5}
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize={13}
                    fontWeight="600"
                  >
                    {language === "ml" ? node.labelMl : node.label}
                  </text>
                </g>
              );
            })}

            {annotations.map((ann) => (
              <g key={ann.annotation_id}>
                <rect
                  x={ann.x}
                  y={ann.y}
                  width={210}
                  height={34}
                  rx={8}
                  fill="#0F172A"
                />
                <text x={ann.x + 10} y={ann.y + 21} fill="#F8FAFC" fontSize={11} fontWeight="600">
                  {ann.text.slice(0, 32)}
                </text>
              </g>
            ))}
          </svg>
        </div>
      )}

      {/* Clean Editorial Detail Strip */}
      {selectedNode && (
        <motion.div
          key={selectedNode.id}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          className="flex items-baseline justify-between gap-4 rounded-xl border border-slate-200/80 bg-white px-4 py-3 text-sm shadow-sm"
        >
          <div>
            <span className="font-bold text-slate-900">
              {language === "ml" ? selectedNode.labelMl : selectedNode.label}
            </span>
            <span className="mx-2 text-slate-300">—</span>
            <span className="text-slate-600">{selectedNode.description}</span>
          </div>
        </motion.div>
      )}
    </div>
  );
}
