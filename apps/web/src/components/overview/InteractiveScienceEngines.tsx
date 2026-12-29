"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import katex from "katex";
import * as echarts from "echarts";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { MorphSVGPlugin } from "gsap/MorphSVGPlugin";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { ScrambleTextPlugin } from "gsap/ScrambleTextPlugin";
import { Draggable } from "gsap/Draggable";
import { InertiaPlugin } from "gsap/InertiaPlugin";
import { Flip } from "gsap/Flip";
import { CustomEase } from "gsap/CustomEase";
import { ArrowUpRight, Flame, Play, RefreshCw, Sun, Zap } from "@/components/ui/EduxIcons";
import { overviewSound } from "./soundEngine";

if (typeof window !== "undefined") {
  gsap.registerPlugin(
    useGSAP,
    DrawSVGPlugin,
    MorphSVGPlugin,
    MotionPathPlugin,
    ScrambleTextPlugin,
    Draggable,
    InertiaPlugin,
    Flip,
    CustomEase
  );
}

/* ============================================================================
 * KaTeX Biochemical Formula Renderer
 * ============================================================================ */
export function KatexFormula({
  latex,
  className = "",
}: {
  latex: string;
  className?: string;
}) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex, {
        throwOnError: false,
        displayMode: false,
      });
    } catch {
      return latex;
    }
  }, [latex]);

  return (
    <span
      className={`inline-block font-normal text-[#EDEDED] ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

/* ============================================================================
 * HyperFrames `oversized-cursor` Protagonist (7cqw physical entry + click ignition)
 * ============================================================================ */
export function OversizedProtagonistCursor({
  active,
  targets,
  onClickTarget,
  reducedMotion = false,
}: {
  active: boolean;
  targets: Array<{ left: string; top: string; delaySec: number; actionId: string }>;
  onClickTarget?: (actionId: string) => void;
  reducedMotion?: boolean;
}) {
  const cursorRef = useRef<HTMLDivElement | null>(null);
  const rippleRef = useRef<HTMLDivElement | null>(null);
  const cbRef = useRef(onClickTarget);
  cbRef.current = onClickTarget;

  useGSAP(
    () => {
      const el = cursorRef.current;
      const rip = rippleRef.current;
      if (!el || !active || reducedMotion || targets.length === 0) return;

      const tl = gsap.timeline();
      gsap.set(el, { left: "52%", top: "116%", scale: 1, opacity: 1 });

      targets.forEach((tgt, i) => {
        tl.to(
          el,
          {
            left: tgt.left,
            top: tgt.top,
            duration: i === 0 ? 0.72 : 0.56,
            ease: "power3.out",
          },
          tgt.delaySec
        );
        const clickT = tgt.delaySec + (i === 0 ? 0.78 : 0.62);
        tl.to(
          el,
          {
            scale: 0.84,
            duration: 0.09,
            ease: "power2.in",
            transformOrigin: "21% 14%",
            onStart: () => {
              cbRef.current?.(tgt.actionId);
              if (rip) {
                gsap.fromTo(
                  rip,
                  { left: tgt.left, top: tgt.top, scale: 0.2, opacity: 0.75 },
                  { scale: 2.0, opacity: 0, duration: 0.4, ease: "power2.out" }
                );
              }
            },
          },
          clickT
        );
        tl.to(
          el,
          { scale: 1, duration: 0.2, ease: "power2.out", transformOrigin: "21% 14%" },
          clickT + 0.09
        );
      });

      const last = targets[targets.length - 1]!;
      tl.to(
        el,
        { left: "114%", top: "82%", duration: 0.55, ease: "power2.in" },
        last.delaySec + 1.65
      );
    },
    { dependencies: [active, reducedMotion], revertOnUpdate: true }
  );

  if (!active || reducedMotion) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
      <div
        ref={rippleRef}
        className="absolute h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#EDEDED]/70 opacity-0"
      />
      <div
        ref={cursorRef}
        aria-hidden="true"
        className="absolute h-16 w-16 drop-shadow-[0_6px_14px_rgba(0,0,0,0.45)]"
        style={{ left: "52%", top: "116%", willChange: "transform, left, top" }}
      >
        <svg viewBox="0 0 24 24" className="h-full w-full">
          <path
            d="M4.5 2.5 L19.8 12.2 L12.9 13.7 L16.2 20.3 L13.4 21.7 L10.1 15.1 L5.4 19.3 Z"
            fill="#F4F4F5"
            stroke="#141415"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  );
}

/* ============================================================================
 * ACT 03: ACTION VS. ABSORPTION SPECTRUM (ECharts + GSAP Draggable Prism)
 * ============================================================================ */
function wavelengthToRgb(nm: number): string {
  if (nm < 440) return "#7C3AED";
  if (nm < 485) return "#3B82F6";
  if (nm < 515) return "#06B6D4";
  if (nm < 565) return "#4CC38A";
  if (nm < 595) return "#EAB308";
  if (nm < 630) return "#F97316";
  return "#E5484D";
}

function pigmentAbsorption(nm: number) {
  const g = (x: number, mu: number, s: number, amp: number) =>
    amp * Math.exp(-0.5 * ((x - mu) / s) ** 2);
  const chlA = Math.min(100, g(nm, 430, 18, 94) + g(nm, 662, 16, 86) + g(nm, 615, 22, 16));
  const chlB = Math.min(100, g(nm, 455, 20, 82) + g(nm, 642, 18, 62));
  const carot = Math.min(100, g(nm, 445, 22, 60) + g(nm, 478, 18, 54));
  const action = Math.min(
    100,
    Math.max(8, chlA * 0.72 + chlB * 0.36 + carot * 0.24 + (nm > 520 && nm < 580 ? -12 : 6))
  );
  return {
    chlA: Math.round(chlA),
    chlB: Math.round(chlB),
    carot: Math.round(carot),
    action: Math.round(Math.max(7, Math.min(98, action))),
  };
}

export function ActionSpectrumEChartsLab({
  wavelengthNm,
  onWavelengthChange,
  autoCursor = true,
  reducedMotion = false,
}: {
  wavelengthNm: number;
  onWavelengthChange: (nm: number) => void;
  autoCursor?: boolean;
  reducedMotion?: boolean;
}) {
  const chartDivRef = useRef<HTMLDivElement | null>(null);
  const chartInstRef = useRef<echarts.ECharts | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const [userTookOver, setUserTookOver] = useState(false);

  const spectrumData = useMemo(() => {
    const xs: number[] = [];
    const chlA: number[] = [];
    const chlB: number[] = [];
    const carot: number[] = [];
    const action: number[] = [];
    for (let nm = 400; nm <= 700; nm += 5) {
      const p = pigmentAbsorption(nm);
      xs.push(nm);
      chlA.push(p.chlA);
      chlB.push(p.chlB);
      carot.push(p.carot);
      action.push(p.action);
    }
    return { xs, chlA, chlB, carot, action };
  }, []);

  const current = useMemo(() => pigmentAbsorption(wavelengthNm), [wavelengthNm]);
  const beamColor = wavelengthToRgb(wavelengthNm);
  const isGreenTrash = wavelengthNm >= 515 && wavelengthNm <= 575;

  useEffect(() => {
    if (!chartDivRef.current) return;
    const chart = echarts.init(chartDivRef.current, undefined, { renderer: "canvas" });
    chartInstRef.current = chart;
    const onResize = () => chart.resize();
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      chart.dispose();
      chartInstRef.current = null;
    };
  }, []);

  useEffect(() => {
    const chart = chartInstRef.current;
    if (!chart) return;
    const nearest = Math.round(wavelengthNm / 5) * 5;
    chart.setOption({
      animationDuration: 220,
      backgroundColor: "transparent",
      grid: { top: 32, left: 42, right: 18, bottom: 28 },
      tooltip: {
        trigger: "axis",
        backgroundColor: "#19191B",
        borderColor: "rgba(237,237,237,0.12)",
        textStyle: { color: "#EDEDED", fontSize: 12 },
      },
      legend: {
        top: 0,
        right: 8,
        textStyle: { color: "#A1A1A6", fontSize: 11 },
        itemWidth: 12,
        itemHeight: 4,
      },
      xAxis: {
        type: "category",
        data: spectrumData.xs,
        axisLine: { lineStyle: { color: "rgba(237,237,237,0.10)" } },
        axisLabel: {
          color: "#85858B",
          fontSize: 11,
          formatter: (v: string) => (Number(v) % 50 === 0 ? `${v} nm` : ""),
        },
      },
      yAxis: {
        type: "value",
        max: 100,
        splitLine: { lineStyle: { color: "rgba(237,237,237,0.06)" } },
        axisLabel: { color: "#85858B", fontSize: 11, formatter: "{value}%" },
      },
      series: [
        {
          name: "Action (O₂)",
          type: "line",
          smooth: 0.35,
          showSymbol: false,
          lineStyle: { width: 2.5, color: "#EDEDED" },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: "rgba(237,237,237,0.14)" },
              { offset: 1, color: "rgba(237,237,237,0.01)" },
            ]),
          },
          data: spectrumData.action,
          markLine: {
            symbol: "none",
            silent: true,
            lineStyle: { color: beamColor, width: 2, type: "solid" },
            label: {
              formatter: `${wavelengthNm} nm`,
              color: "#141415",
              backgroundColor: "#EDEDED",
              padding: [3, 6],
              borderRadius: 4,
              fontWeight: 500,
              fontSize: 11,
            },
            data: [{ xAxis: String(nearest) }],
          },
        },
        {
          name: "Chlorophyll-a",
          type: "line",
          smooth: 0.35,
          showSymbol: false,
          lineStyle: { width: 2, color: "#4CC38A" },
          data: spectrumData.chlA,
        },
        {
          name: "Chlorophyll-b",
          type: "line",
          smooth: 0.35,
          showSymbol: false,
          lineStyle: { width: 1.5, color: "#71717A", type: "dashed" },
          data: spectrumData.chlB,
        },
        {
          name: "Carotenoids",
          type: "line",
          smooth: 0.35,
          showSymbol: false,
          lineStyle: { width: 1.5, color: "#F59E0B" },
          data: spectrumData.carot,
        },
      ],
    });
  }, [spectrumData, wavelengthNm, beamColor]);

  useEffect(() => {
    const track = trackRef.current;
    const knob = knobRef.current;
    if (!track || !knob) return;
    const instances = Draggable.create(knob, {
      type: "x",
      bounds: track,
      inertia: true,
      onDrag() {
        setUserTookOver(true);
        const maxX = Math.max(1, track.clientWidth - knob.clientWidth);
        const ratio = Math.max(0, Math.min(1, this.x / maxX));
        onWavelengthChange(Math.round(400 + ratio * 300));
      },
      onThrowUpdate() {
        const maxX = Math.max(1, track.clientWidth - knob.clientWidth);
        const ratio = Math.max(0, Math.min(1, this.x / maxX));
        onWavelengthChange(Math.round(400 + ratio * 300));
      },
    });
    return () => {
      instances.forEach((d) => d.kill());
    };
  }, [onWavelengthChange]);

  useEffect(() => {
    const track = trackRef.current;
    const knob = knobRef.current;
    if (!track || !knob) return;
    const maxX = Math.max(1, track.clientWidth - knob.clientWidth);
    const x = ((wavelengthNm - 400) / 300) * maxX;
    gsap.to(knob, { x, duration: 0.25, ease: "power3.out", overwrite: "auto" });
  }, [wavelengthNm]);

  const cursorTargets = useMemo(
    () => [
      { left: "38%", top: "86%", delaySec: 2.0, actionId: "green-trash" },
      { left: "62%", top: "86%", delaySec: 5.2, actionId: "red-peak" },
    ],
    []
  );

  return (
    <div
      data-testid="echarts-spectrum-lab"
      className="relative flex h-full w-full flex-col justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#19191B] p-5"
    >
      <OversizedProtagonistCursor
        active={autoCursor && !userTookOver}
        targets={cursorTargets}
        reducedMotion={reducedMotion}
        onClickTarget={(id) => {
          overviewSound.playInteract(id === "green-trash" ? 310 : 660);
          onWavelengthChange(id === "green-trash" ? 550 : 662);
        }}
      />

      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <span className="text-[14px] font-medium text-[#EDEDED]">
            Action &amp; absorption spectrum
          </span>
          <span
            className="text-[13px] font-normal"
            style={{ color: isGreenTrash ? "#E5484D" : "#4CC38A" }}
          >
            {isGreenTrash
              ? "Green light reflected — 92% wasted"
              : current.action >= 70
              ? "Peak capture — maximum O₂ output"
              : "Accessory pigment transfer"}
          </span>
        </div>

        <div className="flex items-center gap-4 font-mono text-xs tabular-nums text-[#A1A1A6]">
          <span>Chl-a <strong className="font-medium text-[#EDEDED]">{current.chlA}%</strong></span>
          <span>O₂ rate <strong className="font-medium text-[#4CC38A]">{current.action}%</strong></span>
        </div>
      </div>

      <div ref={chartDivRef} className="min-h-[210px] w-full flex-1" />

      <div className="space-y-3">
        <div
          ref={trackRef}
          className="relative h-7 w-full rounded-lg border border-white/10 p-0.5"
          style={{
            background:
              "linear-gradient(90deg, #6D28D9 0%, #2563EB 20%, #06B6D4 35%, #22C55E 50%, #EAB308 66%, #F97316 80%, #DC2626 100%)",
          }}
        >
          <div
            ref={knobRef}
            data-testid="wavelength-prism-knob"
            title="Drag prism across 400nm–700nm"
            className="flex h-6 w-14 cursor-grab items-center justify-center rounded-md border border-white/30 bg-[#141415] font-mono text-[11px] font-medium tabular-nums text-[#EDEDED] active:cursor-grabbing"
          >
            {wavelengthNm}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {[
              { nm: 430, label: "430 nm blue", id: "btn-430nm" },
              { nm: 550, label: "550 nm green", id: "btn-550nm" },
              { nm: 662, label: "662 nm red", id: "btn-662nm" },
            ].map((p) => (
              <button
                key={p.nm}
                type="button"
                data-testid={p.id}
                onClick={() => {
                  setUserTookOver(true);
                  overviewSound.playInteract(p.nm === 550 ? 310 : 640);
                  onWavelengthChange(p.nm);
                }}
                className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-medium tabular-nums transition-colors ${
                  Math.abs(wavelengthNm - p.nm) <= 12
                    ? "border-[#EDEDED] bg-[#EDEDED] text-[#141415]"
                    : "border-white/[0.08] bg-[#232325] text-[#A1A1A6] hover:text-[#EDEDED]"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <label className="flex items-center gap-2 text-xs text-[#85858B]">
            <span>Wavelength</span>
            <input
              type="range"
              aria-label="Wavelength nanometers"
              min={400}
              max={700}
              value={wavelengthNm}
              onChange={(e) => {
                setUserTookOver(true);
                onWavelengthChange(Number(e.target.value));
              }}
              className="h-1.5 w-24 cursor-pointer accent-[#EDEDED]"
            />
          </label>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * ACT 04: Z-SCHEME REDOX CASCADE (DrawSVG + MotionPath)
 * ============================================================================ */
export function ZSchemeRedoxCanvas({
  cyclic,
  onToggleCyclic,
  photonSpeed,
  onSpeedChange,
}: {
  cyclic: boolean;
  onToggleCyclic: (c: boolean) => void;
  photonSpeed: number;
  onSpeedChange: (v: number) => void;
}) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const yieldRef = useRef<HTMLDivElement | null>(null);

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;

      gsap.fromTo(
        ".z-wire",
        { drawSVG: "0% 0%" },
        { drawSVG: "0% 100%", duration: 0.95, stagger: 0.1, ease: "power3.out" }
      );

      const pathSel = cyclic ? "#z-cyclic-track" : "#z-noncyclic-track";
      const electrons = root.querySelectorAll(".z-electron");
      electrons.forEach((dot, idx) => {
        gsap.killTweensOf(dot);
        gsap.to(dot, {
          duration: Math.max(1.2, 3.4 / Math.max(0.4, photonSpeed)),
          repeat: -1,
          ease: "none",
          delay: idx * (0.95 / Math.max(0.4, photonSpeed)),
          motionPath: {
            path: pathSel,
            align: pathSel,
            alignOrigin: [0.5, 0.5],
          },
        });
      });

      if (yieldRef.current) {
        gsap.to(yieldRef.current, {
          duration: 0.48,
          scrambleText: {
            text: cyclic
              ? "Cyclic · ATP only · no O₂ · no NADPH"
              : "Non-cyclic · O₂ + ATP + NADPH",
            chars: "01ATPNADPH",
            speed: 0.65,
          },
        });
      }
    },
    { scope: rootRef, dependencies: [cyclic, photonSpeed], revertOnUpdate: true }
  );

  return (
    <div
      ref={rootRef}
      data-testid="z-scheme-redox-panel"
      className="flex h-full w-full flex-col justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#19191B] p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[14px] font-medium text-[#EDEDED]">
            Redox potential (−0.8 V to +0.8 V)
          </div>
          <div ref={yieldRef} className="font-mono text-xs text-[#4CC38A]">
            Non-cyclic · O₂ + ATP + NADPH
          </div>
        </div>

        <div className="flex gap-1.5">
          <button
            type="button"
            data-testid="z-noncyclic-btn"
            onClick={() => {
              overviewSound.playInteract(560);
              onToggleCyclic(false);
            }}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
              !cyclic
                ? "border-[#EDEDED] bg-[#EDEDED] text-[#141415]"
                : "border-white/[0.08] bg-[#232325] text-[#A1A1A6] hover:text-[#EDEDED]"
            }`}
          >
            Non-cyclic
          </button>
          <button
            type="button"
            data-testid="z-cyclic-btn"
            onClick={() => {
              overviewSound.playInteract(720);
              onToggleCyclic(true);
            }}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
              cyclic
                ? "border-[#EDEDED] bg-[#EDEDED] text-[#141415]"
                : "border-white/[0.08] bg-[#232325] text-[#A1A1A6] hover:text-[#EDEDED]"
            }`}
          >
            Cyclic (PS I)
          </button>
        </div>
      </div>

      <svg viewBox="0 0 540 260" className="w-full flex-1 rounded-xl border border-white/[0.06] bg-[#141415]">
        <defs>
          <linearGradient id="z-grad" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="50%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#4CC38A" />
          </linearGradient>
        </defs>

        <line x1="46" y1="22" x2="46" y2="236" stroke="rgba(237,237,237,0.10)" strokeWidth="1" />
        <text x="8" y="34" fill="#85858B" fontSize="10" fontFamily="monospace">-0.8 V</text>
        <text x="12" y="132" fill="#85858B" fontSize="10" fontFamily="monospace"> 0.0 V</text>
        <text x="8" y="232" fill="#85858B" fontSize="10" fontFamily="monospace">+0.8 V</text>

        <path
          id="z-noncyclic-track"
          className="z-wire"
          d="M 92 214 L 140 192 L 156 58 L 266 130 L 336 168 L 354 38 L 468 88"
          fill="none"
          stroke={cyclic ? "rgba(237,237,237,0.14)" : "url(#z-grad)"}
          strokeWidth={cyclic ? 1.5 : 3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <path
          id="z-cyclic-track"
          className="z-wire"
          d="M 336 168 L 354 38 C 430 48 430 132 266 130 L 336 168"
          fill="none"
          stroke={cyclic ? "#F59E0B" : "rgba(245,158,11,0.22)"}
          strokeWidth={cyclic ? 3 : 1.2}
          strokeDasharray={cyclic ? "none" : "4 4"}
        />

        <g>
          <rect x="56" y="200" width="76" height="28" rx="6" fill="#19191B" stroke="rgba(56,189,248,0.45)" strokeWidth="1" />
          <text x="94" y="218" textAnchor="middle" fill="#EDEDED" fontSize="10" fontWeight="500">2H₂O → O₂</text>

          <rect x="116" y="176" width="66" height="28" rx="6" fill="#19191B" stroke="rgba(76,195,138,0.45)" strokeWidth="1" />
          <text x="149" y="194" textAnchor="middle" fill="#EDEDED" fontSize="10" fontWeight="500">PS II P680</text>

          <circle cx="156" cy="58" r="13" fill="#F59E0B" />
          <text x="156" y="61" textAnchor="middle" fill="#141415" fontSize="9.5" fontWeight="700">e⁻*</text>

          <rect x="220" y="114" width="92" height="32" rx="6" fill="#19191B" stroke="rgba(245,158,11,0.45)" strokeWidth="1" />
          <text x="266" y="128" textAnchor="middle" fill="#EDEDED" fontSize="9.5" fontWeight="500">Cyt b₆f</text>
          <text x="266" y="140" textAnchor="middle" fill="#A1A1A6" fontSize="8.5">H⁺ → ATP synthase</text>

          <rect x="308" y="154" width="66" height="28" rx="6" fill="#19191B" stroke="rgba(76,195,138,0.45)" strokeWidth="1" />
          <text x="341" y="172" textAnchor="middle" fill="#EDEDED" fontSize="10" fontWeight="500">PS I P700</text>

          <circle cx="354" cy="38" r="13" fill="#4CC38A" />
          <text x="354" y="41" textAnchor="middle" fill="#141415" fontSize="9.5" fontWeight="700">e⁻*</text>

          <rect x="434" y="72" width="90" height="32" rx="6" fill="#19191B" stroke="rgba(237,237,237,0.22)" strokeWidth="1" opacity={cyclic ? 0.3 : 1} />
          <text x="479" y="86" textAnchor="middle" fill="#EDEDED" fontSize="10" fontWeight="500">NADPH</text>
          <text x="479" y="98" textAnchor="middle" fill="#85858B" fontSize="8.5">To stroma</text>
        </g>

        {[0, 1, 2].map((i) => (
          <circle
            key={i}
            className="z-electron"
            r="5.5"
            fill="#EDEDED"
            stroke="#F59E0B"
            strokeWidth="2"
          />
        ))}
      </svg>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex flex-1 items-center gap-2.5 text-xs text-[#A1A1A6]">
          <Zap className="h-4 w-4 text-[#85858B]" />
          <span className="font-mono tabular-nums">Turbine {photonSpeed.toFixed(1)}×</span>
          <input
            type="range"
            aria-label="Photon and ATP Synthase turbine speed"
            min={0.5}
            max={2.4}
            step={0.1}
            value={photonSpeed}
            onChange={(e) => onSpeedChange(Number(e.target.value))}
            className="h-1.5 flex-1 cursor-pointer accent-[#EDEDED]"
          />
        </label>
        <div className="rounded-lg border border-white/[0.08] bg-[#141415] px-2.5 py-1 text-xs">
          <KatexFormula latex="2\text{H}_2\text{O} \to 4\text{H}^+ + 4e^- + \text{O}_2" />
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * ACT 05: CALVIN CYCLE CARBON FORGE (DrawSVG + MorphSVG + ScrambleText)
 * ============================================================================ */
const CARBON_SHAPES = {
  rubp: "M 0,-34 L 32,-10 L 20,28 L -20,28 L -32,-10 Z",
  pga: "M -36,-14 L -8,-14 L -8,14 L -36,14 Z M 8,-14 L 36,-14 L 36,14 L 8,14 Z",
  glucose: "M 0,-38 L 33,-19 L 33,19 L 0,38 L -33,19 L -33,-19 Z",
};

export function CalvinCycleForgeEngine() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [turns, setTurns] = useState(1);
  const [stageIdx, setStageIdx] = useState<0 | 1 | 2>(0);
  const morphRef = useRef<SVGPathElement | null>(null);
  const ledgerRef = useRef<HTMLDivElement | null>(null);

  const atpSpent = turns * 3;
  const nadphSpent = turns * 2;
  const glucoseMade = (turns / 6).toFixed(turns % 6 === 0 ? 0 : 2);

  useGSAP(
    () => {
      gsap.fromTo(
        ".calvin-arc",
        { drawSVG: "0% 0%" },
        { drawSVG: "0% 100%", duration: 0.9, stagger: 0.12, ease: "power3.out" }
      );
      gsap.to(".calvin-orbit-dot", {
        duration: 4.5,
        repeat: -1,
        ease: "none",
        motionPath: {
          path: "#calvin-master-ring",
          align: "#calvin-master-ring",
          alignOrigin: [0.5, 0.5],
        },
      });
    },
    { scope: rootRef }
  );

  useEffect(() => {
    const shapeTarget =
      turns >= 6
        ? CARBON_SHAPES.glucose
        : stageIdx === 1
        ? CARBON_SHAPES.pga
        : CARBON_SHAPES.rubp;

    if (morphRef.current) {
      gsap.to(morphRef.current, {
        duration: 0.6,
        ease: "power3.inOut",
        morphSVG: { shape: shapeTarget, type: "rotational" },
      });
    }
    if (ledgerRef.current) {
      gsap.to(ledgerRef.current, {
        duration: 0.45,
        scrambleText: {
          text: `${turns} CO₂ · ${atpSpent} ATP · ${nadphSpent} NADPH → ${glucoseMade} glucose`,
          chars: "0123456789COATPNADPH",
          speed: 0.65,
        },
      });
    }
  }, [turns, stageIdx, atpSpent, nadphSpent, glucoseMade]);

  const fireTurn = (nextTurns: number) => {
    overviewSound.playInteract(nextTurns >= 6 ? 780 : 520);
    setTurns(nextTurns);
    setStageIdx((s) => ((s + 1) % 3) as 0 | 1 | 2);
  };

  return (
    <div
      ref={rootRef}
      data-testid="calvin-forge-engine"
      className="grid h-full w-full gap-4 md:grid-cols-12"
    >
      <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#19191B] p-5 md:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[14px] font-medium text-[#EDEDED]">
              Stroma carbon cycle
            </div>
            <div ref={ledgerRef} className="font-mono text-xs tabular-nums text-[#4CC38A]">
              1 CO₂ · 3 ATP · 2 NADPH → 0.17 glucose
            </div>
          </div>
          <div className="flex gap-1.5">
            <button
              type="button"
              data-testid="calvin-fire-1-btn"
              onClick={() => fireTurn(turns >= 6 ? 1 : turns + 1)}
              className="rounded-lg border border-white/[0.10] bg-[#232325] px-3 py-1.5 text-xs font-medium text-[#EDEDED] transition-colors hover:bg-[#2C2C30]"
            >
              +1 turn
            </button>
            <button
              type="button"
              data-testid="calvin-forge-6-btn"
              onClick={() => fireTurn(6)}
              className="rounded-lg bg-[#EDEDED] px-3 py-1.5 text-xs font-medium text-[#141415] transition-colors hover:bg-white"
            >
              Forge 1 glucose (6 turns)
            </button>
          </div>
        </div>

        <svg viewBox="0 0 500 250" className="my-1 w-full flex-1 rounded-xl border border-white/[0.06] bg-[#141415]">
          <path
            id="calvin-master-ring"
            d="M 250 34 A 92 92 0 1 1 249.9 34 Z"
            fill="none"
            stroke="rgba(237,237,237,0.06)"
            strokeWidth="1"
          />
          <path
            className="calvin-arc"
            d="M 250 34 A 92 92 0 0 1 332 168"
            fill="none"
            stroke="#4CC38A"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            className="calvin-arc"
            d="M 328 174 A 92 92 0 0 1 172 174"
            fill="none"
            stroke="#F59E0B"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            className="calvin-arc"
            d="M 168 168 A 92 92 0 0 1 246 34"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="5"
            strokeLinecap="round"
          />

          <g transform="translate(250 126)">
            <path
              ref={morphRef}
              d={CARBON_SHAPES.rubp}
              fill={turns >= 6 ? "rgba(76,195,138,0.18)" : "rgba(237,237,237,0.08)"}
              stroke={turns >= 6 ? "#4CC38A" : "#EDEDED"}
              strokeWidth="2.2"
            />
            <text y="4" textAnchor="middle" fill="#EDEDED" fontSize="11" fontWeight="600" fontFamily="monospace">
              {turns >= 6 ? "C₆H₁₂O₆" : stageIdx === 1 ? "2 × 3-PGA" : "5C RuBP"}
            </text>
          </g>

          <text x="358" y="78" fill="#EDEDED" fontSize="11" fontWeight="500">1. Carboxylation</text>
          <text x="358" y="94" fill="#85858B" fontSize="9.5">RuBisCO welds CO₂ + RuBP</text>

          <text x="250" y="238" textAnchor="middle" fill="#A1A1A6" fontSize="10.5" fontWeight="500">
            2. Reduction · 2 ATP + 2 NADPH per turn
          </text>

          <text x="16" y="78" fill="#EDEDED" fontSize="11" fontWeight="500">3. Regeneration</text>
          <text x="16" y="94" fill="#85858B" fontSize="9.5">1 ATP rebuilds 5C RuBP</text>

          <circle className="calvin-orbit-dot" r="6" fill="#EDEDED" stroke="#141415" strokeWidth="2" />
        </svg>

        <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#141415] px-3.5 py-2 text-xs">
          <KatexFormula latex="6\text{CO}_2 + 18\text{ATP} + 12\text{NADPH} \longrightarrow \text{C}_6\text{H}_{12}\text{O}_6" />
          <span className="font-mono text-xs text-[#85858B]">Dark reaction</span>
        </div>
      </div>

      <div className="flex flex-col justify-between gap-3 md:col-span-5">
        <div className="relative flex-1 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#141415]">
          <img
            src="/images/photosynthesis/people/ch07-melvin-calvin-lollipop.jpg"
            alt="Melvin Calvin inspecting his illuminated circular Chlorella algae vessel with radioactive C-14 tracing"
            className="h-full min-h-[210px] w-full object-cover object-top"
          />
          <div className="absolute bottom-3 left-3 right-3 rounded-xl border border-white/10 bg-[#141415]/95 p-3 backdrop-blur-md">
            <div className="text-[13px] font-medium text-[#EDEDED]">Melvin Calvin · ¹⁴C algae vessel</div>
            <div className="mt-1 text-xs leading-snug text-[#A1A1A6]">
              Flashed radioactive ¹⁴CO₂ into green algae for 5 seconds and trapped 3-PGA as the first stable carbon product.
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {[
            { k: "CO₂ fixed", v: `${turns} mol`, c: "text-[#EDEDED]" },
            { k: "ATP spent", v: `${atpSpent}`, c: "text-[#F59E0B]" },
            { k: "NADPH", v: `${nadphSpent}`, c: "text-[#4CC38A]" },
          ].map((stat) => (
            <div
              key={stat.k}
              className="rounded-xl border border-white/[0.08] bg-[#19191B] px-3 py-2.5"
            >
              <div className="text-[11px] text-[#85858B]">{stat.k}</div>
              <div className={`mt-1 font-mono text-base font-medium tabular-nums ${stat.c}`}>{stat.v}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * ACT 06: 60FPS CANVAS2D RUBISCO COLLISION PHYSICS + MORPHSVG KRANZ PUMP
 * ============================================================================ */
const ANATOMY_PATHS = {
  c3: "M 55 15 L 125 15 L 155 55 L 125 95 L 55 95 L 25 55 Z",
  c4: "M 90 8 C 138 8 164 30 164 55 C 164 80 138 102 90 102 C 42 102 16 80 16 55 C 16 30 42 8 90 8 Z",
};

interface GasParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  kind: "co2" | "o2";
}

export function RubiscoPhysicsAndKranzLab({
  mode,
  onModeChange,
  tempC,
  onTempChange,
}: {
  mode: "c3" | "c4";
  onModeChange: (m: "c3" | "c4") => void;
  tempC: number;
  onTempChange: (t: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const morphPathRef = useRef<SVGPathElement | null>(null);

  const wastePct =
    mode === "c4" ? 1 : Math.min(46, Math.max(4, Math.round((tempC - 18) * 1.45)));
  const netYieldPct = 100 - wastePct;

  useEffect(() => {
    if (!morphPathRef.current) return;
    gsap.to(morphPathRef.current, {
      duration: 0.6,
      ease: "power3.inOut",
      morphSVG: mode === "c4" ? ANATOMY_PATHS.c4 : ANATOMY_PATHS.c3,
    });
  }, [mode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 560;
    const H = 260;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const enzymes = [
      { x: W * 0.42, y: H * 0.42, flash: 0, flashColor: "#4CC38A" },
      { x: W * 0.58, y: H * 0.42, flash: 0, flashColor: "#4CC38A" },
      { x: W * 0.42, y: H * 0.62, flash: 0, flashColor: "#4CC38A" },
      { x: W * 0.58, y: H * 0.62, flash: 0, flashColor: "#4CC38A" },
    ];

    const particles: GasParticle[] = Array.from({ length: 48 }, (_, i) => {
      const kind: "co2" | "o2" = i < 24 ? "co2" : "o2";
      const ang = (i * 2.3999) % (Math.PI * 2);
      const spd = 1.1 + (i % 5) * 0.32;
      return {
        x: ((i * 73) % (W - 40)) + 20,
        y: ((i * 47) % (H - 40)) + 20,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        kind,
      };
    });

    let rafId = 0;
    const cx = W / 2;
    const cy = H / 2;
    const vaultR = 86;

    const tick = () => {
      const heatFactor = 0.65 + ((tempC - 20) / 25) * 1.45;
      ctx.fillStyle = "#141415";
      ctx.fillRect(0, 0, W, H);

      if (mode === "c4") {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, vaultR + 10, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(76,195,138,0.45)";
        ctx.lineWidth = 8;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx, cy, vaultR, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(76,195,138,0.08)";
        ctx.fill();
        ctx.strokeStyle = "#4CC38A";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = "#A1A1A6";
        ctx.font = "500 11px monospace";
        ctx.textAlign = "center";
        ctx.fillText("Kranz bundle sheath · O₂ excluded · CO₂ 10×", cx, 22);
        ctx.restore();
      } else {
        ctx.save();
        ctx.fillStyle = "#E5484D";
        ctx.font = "500 11px monospace";
        ctx.textAlign = "center";
        ctx.fillText(`C₃ mesophyll at ${tempC}°C · RuBisCO binding O₂`, cx, 22);
        ctx.restore();
      }

      for (const ez of enzymes) {
        if (ez.flash > 0) ez.flash -= 0.045;
        ctx.save();
        ctx.beginPath();
        ctx.arc(ez.x, ez.y, 17, 0, Math.PI * 2);
        ctx.fillStyle = ez.flash > 0.1 ? ez.flashColor : "#1E1E21";
        ctx.fill();
        ctx.strokeStyle = ez.flash > 0.1 ? "#EDEDED" : "rgba(237,237,237,0.25)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = ez.flash > 0.1 ? "#141415" : "#EDEDED";
        ctx.font = "600 8.5px monospace";
        ctx.textAlign = "center";
        ctx.fillText("RuBisCO", ez.x, ez.y + 3);
        ctx.restore();
      }

      for (const p of particles) {
        p.x += p.vx * heatFactor;
        p.y += p.vy * heatFactor;
        if (p.x < 10 || p.x > W - 10) p.vx *= -1;
        if (p.y < 32 || p.y > H - 10) p.vy *= -1;

        const dxC = p.x - cx;
        const dyC = p.y - cy;
        const distC = Math.hypot(dxC, dyC) || 1;

        if (mode === "c4") {
          if (p.kind === "o2" && distC < vaultR + 15) {
            const nx = dxC / distC;
            const ny = dyC / distC;
            p.x = cx + nx * (vaultR + 16);
            p.y = cy + ny * (vaultR + 16);
            p.vx = Math.abs(p.vx) * Math.sign(nx || 1);
            p.vy = Math.abs(p.vy) * Math.sign(ny || 1);
          }
          if (p.kind === "co2" && distC > vaultR - 14) {
            p.vx -= (dxC / distC) * 0.16;
            p.vy -= (dyC / distC) * 0.16;
          }
        }

        for (const ez of enzymes) {
          const d = Math.hypot(p.x - ez.x, p.y - ez.y);
          if (d < 21) {
            const isError = p.kind === "o2" && mode === "c3";
            ez.flash = 1;
            ez.flashColor = isError ? "#E5484D" : "#4CC38A";
            p.vx *= -1;
            p.vy *= -1;
          }
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.kind === "co2" ? 4.5 : 4.1, 0, Math.PI * 2);
        ctx.fillStyle = p.kind === "co2" ? "#4CC38A" : "#E5484D";
        ctx.fill();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [mode, tempC]);

  return (
    <div
      data-testid="rubisco-physics-lab"
      className="grid h-full w-full gap-4 md:grid-cols-12"
    >
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#19191B] p-5 md:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[14px] font-medium text-[#EDEDED]">
              RuBisCO collisions · CO₂ (green) vs O₂ (red)
            </div>
            <div className="font-mono text-xs tabular-nums text-[#A1A1A6]">
              Net sugar <strong className="font-medium text-[#4CC38A]">{netYieldPct}%</strong> · Photorespiration loss{" "}
              <strong className={`font-medium ${wastePct > 15 ? "text-[#E5484D]" : "text-[#EDEDED]"}`}>{wastePct}%</strong>
            </div>
          </div>

          <div className="flex gap-1.5">
            <button
              type="button"
              data-testid="mode-c3-btn"
              onClick={() => {
                overviewSound.playInteract(340);
                onModeChange("c3");
              }}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                mode === "c3"
                  ? "border-[#E5484D] bg-[#E5484D] text-white"
                  : "border-white/[0.08] bg-[#232325] text-[#A1A1A6] hover:text-[#EDEDED]"
              }`}
            >
              C₃ wheat
            </button>
            <button
              type="button"
              data-testid="mode-c4-btn"
              onClick={() => {
                overviewSound.playInteract(680);
                onModeChange("c4");
              }}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                mode === "c4"
                  ? "border-[#EDEDED] bg-[#EDEDED] text-[#141415]"
                  : "border-white/[0.08] bg-[#232325] text-[#A1A1A6] hover:text-[#EDEDED]"
              }`}
            >
              C₄ maize (Kranz)
            </button>
          </div>
        </div>

        <canvas
          ref={canvasRef}
          className="h-[245px] w-full flex-1 rounded-xl border border-white/[0.06] bg-[#141415]"
        />

        <label className="flex items-center gap-3 text-xs text-[#A1A1A6]">
          <Flame className="h-4 w-4 text-[#85858B]" />
          <span className="w-32 shrink-0 font-mono tabular-nums">Temperature {tempC}°C</span>
          <input
            type="range"
            data-testid="rubisco-temp-slider"
            aria-label="Tropical ambient temperature Celsius"
            min={20}
            max={45}
            value={tempC}
            onChange={(e) => onTempChange(Number(e.target.value))}
            className="h-1.5 flex-1 cursor-pointer accent-[#E5484D]"
          />
        </label>
      </div>

      <div className="flex flex-col justify-between gap-3 md:col-span-4">
        <div className="rounded-2xl border border-white/[0.08] bg-[#19191B] p-4">
          <div className="text-xs font-medium text-[#A1A1A6]">
            {mode === "c4" ? "Kranz bundle sheath" : "Standard C₃ mesophyll"}
          </div>
          <svg viewBox="0 0 180 110" className="mt-1 h-24 w-full">
            <path
              ref={morphPathRef}
              d={ANATOMY_PATHS.c3}
              fill={mode === "c4" ? "rgba(76,195,138,0.14)" : "rgba(229,72,77,0.12)"}
              stroke={mode === "c4" ? "#4CC38A" : "#E5484D"}
              strokeWidth="2.4"
            />
            <circle cx="90" cy="55" r={mode === "c4" ? 20 : 11} fill="#4CC38A" opacity="0.55" />
            <text x="90" y="59" textAnchor="middle" fill="#EDEDED" fontSize="9.5" fontWeight="600" fontFamily="monospace">
              {mode === "c4" ? "Bundle sheath" : "Mesophyll"}
            </text>
          </svg>
        </div>

        <div className="relative flex-1 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#141415]">
          <img
            src="/images/photosynthesis/people/ch08-agronomist-maize-field.jpg"
            alt="Tropical crop agronomist and farmer inspecting backlit C4 maize leaf veins"
            className="h-full min-h-[150px] w-full object-cover object-top"
          />
          <div className="absolute bottom-3 left-3 right-3 rounded-xl border border-white/10 bg-[#141415]/95 px-3 py-2 text-xs text-[#EDEDED] backdrop-blur-sm">
            PEPcase ignores O₂ completely — giving C₄ maize and sugarcane double tropical biomass yield.
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * ACT 07: BLACKMAN'S LAW LIMITING FACTOR CURVE (ECharts + Native Sliders)
 * ============================================================================ */
export function BlackmanEChartsLimitingLab({
  lightPct,
  co2Ppm,
  tempC,
  onLightChange,
  onCo2Change,
  onTempChange,
}: {
  lightPct: number;
  co2Ppm: number;
  tempC: number;
  onLightChange: (v: number) => void;
  onCo2Change: (v: number) => void;
  onTempChange: (v: number) => void;
}) {
  const chartDivRef = useRef<HTMLDivElement | null>(null);
  const chartInstRef = useRef<echarts.ECharts | null>(null);

  const co2Cap = Math.min(100, (co2Ppm / 600) * 100);
  const tempCap =
    tempC < 10
      ? 15
      : tempC <= 35
      ? 35 + ((tempC - 10) / 25) * 65
      : Math.max(12, 100 - (tempC - 35) * 7.5);
  const ceiling = Math.min(co2Cap, tempCap);
  const currentRate = Math.round(Math.min(lightPct * 1.15, ceiling));

  const bottleneck =
    tempC > 39
      ? "Heat denaturation"
      : lightPct * 1.15 < ceiling - 4
      ? "Light intensity"
      : co2Cap <= tempCap
      ? `CO₂ cap (${co2Ppm} ppm)`
      : `Temperature (${tempC}°C)`;

  useEffect(() => {
    if (!chartDivRef.current) return;
    const chart = echarts.init(chartDivRef.current, undefined, { renderer: "canvas" });
    chartInstRef.current = chart;
    const onResize = () => chart.resize();
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      chart.dispose();
      chartInstRef.current = null;
    };
  }, []);

  useEffect(() => {
    const chart = chartInstRef.current;
    if (!chart) return;
    const xs = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
    const ys = xs.map((l) => Math.round(Math.min(l * 1.15, ceiling)));
    const highCo2Ys = xs.map((l) => Math.round(Math.min(l * 1.15, tempCap)));

    chart.setOption({
      animationDuration: 220,
      backgroundColor: "transparent",
      grid: { top: 24, left: 40, right: 16, bottom: 26 },
      xAxis: {
        type: "category",
        data: xs.map((v) => `${v}%`),
        axisLine: { lineStyle: { color: "rgba(237,237,237,0.10)" } },
        axisLabel: { color: "#85858B", fontSize: 11 },
      },
      yAxis: {
        type: "value",
        max: 100,
        splitLine: { lineStyle: { color: "rgba(237,237,237,0.06)" } },
        axisLabel: { color: "#85858B", fontSize: 11 },
      },
      series: [
        {
          name: "High CO₂ potential",
          type: "line",
          showSymbol: false,
          lineStyle: { color: "rgba(161,161,166,0.32)", width: 1.5, type: "dashed" },
          data: highCo2Ys,
        },
        {
          name: "Observed rate",
          type: "line",
          showSymbol: false,
          lineStyle: { color: "#4CC38A", width: 2.5 },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: "rgba(76,195,138,0.22)" },
              { offset: 1, color: "rgba(76,195,138,0.01)" },
            ]),
          },
          data: ys,
          markPoint: {
            symbolSize: 12,
            itemStyle: { color: "#EDEDED", borderColor: "#141415", borderWidth: 2 },
            data: [{ coord: [Math.round(lightPct / 10), currentRate] }],
          },
        },
      ],
    });
  }, [ceiling, tempCap, lightPct, currentRate]);

  return (
    <div
      data-testid="blackman-echarts-lab"
      className="flex h-full w-full flex-col justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#19191B] p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <span className="text-[14px] font-medium text-[#EDEDED]">Limiting factor curve</span>
          <span className="font-mono text-xs text-[#A1A1A6]">
            Capped by <strong className="font-medium text-[#EDEDED]">{bottleneck}</strong>
          </span>
        </div>
        <span className="font-mono text-sm font-medium tabular-nums text-[#4CC38A]">
          {currentRate}% rate
        </span>
      </div>

      <div ref={chartDivRef} className="min-h-[175px] w-full flex-1" />

      <div className="grid gap-2 sm:grid-cols-3">
        <label className="rounded-xl border border-white/[0.08] bg-[#141415] p-3">
          <div className="flex items-center justify-between font-mono text-xs tabular-nums text-[#A1A1A6]">
            <span className="inline-flex items-center gap-1.5"><Sun className="h-3.5 w-3.5 text-[#85858B]" /> Light</span>
            <span className="text-[#EDEDED]">{lightPct}%</span>
          </div>
          <input
            type="range"
            data-testid="blackman-light-slider"
            aria-label="Light intensity percentage"
            min={5}
            max={100}
            value={lightPct}
            onChange={(e) => onLightChange(Number(e.target.value))}
            className="mt-2 h-1.5 w-full cursor-pointer accent-[#EDEDED]"
          />
        </label>

        <label className="rounded-xl border border-white/[0.08] bg-[#141415] p-3">
          <div className="flex items-center justify-between font-mono text-xs tabular-nums text-[#A1A1A6]">
            <span>CO₂</span>
            <span className="text-[#EDEDED]">{co2Ppm} ppm</span>
          </div>
          <input
            type="range"
            data-testid="blackman-co2-slider"
            aria-label="Atmospheric CO2 concentration ppm"
            min={120}
            max={700}
            step={10}
            value={co2Ppm}
            onChange={(e) => onCo2Change(Number(e.target.value))}
            className="mt-2 h-1.5 w-full cursor-pointer accent-[#4CC38A]"
          />
        </label>

        <label className="rounded-xl border border-white/[0.08] bg-[#141415] p-3">
          <div className="flex items-center justify-between font-mono text-xs tabular-nums text-[#A1A1A6]">
            <span>Temp</span>
            <span className="text-[#EDEDED]">{tempC}°C</span>
          </div>
          <input
            type="range"
            data-testid="blackman-temp-slider"
            aria-label="Leaf temperature Celsius"
            min={10}
            max={46}
            value={tempC}
            onChange={(e) => onTempChange(Number(e.target.value))}
            className="mt-2 h-1.5 w-full cursor-pointer accent-[#E5484D]"
          />
        </label>
      </div>
    </div>
  );
}

/* ============================================================================
 * ACT 08: GSAP FLIP 10-SECTION BIOSPHERE SYNTHESIS MATRIX
 * ============================================================================ */
const NCERT_BLUEPRINTS = [
  { code: "11.1", title: "Starch & KOH proof", phase: "foundations", hook: "Chlorophyll, light, and CO₂ required" },
  { code: "11.2", title: "Priestley to van Niel", phase: "foundations", hook: "O₂ split from H₂O, not CO₂" },
  { code: "11.3", title: "Chloroplast division", phase: "foundations", hook: "Grana mint ATP · stroma builds sugar" },
  { code: "11.4", title: "Four leaf pigments", phase: "light", hook: "Green rejected · 430 & 662 nm peaks" },
  { code: "11.5", title: "LHC P680 & P700", phase: "light", hook: "Antennas funnel photons to traps" },
  { code: "11.6", title: "Z-scheme & turbine", phase: "light", hook: "H⁺ pressure spins CF₀–CF₁ at 9,000 rpm" },
  { code: "11.7", title: "Calvin carbon forge", phase: "carbon", hook: "6 turns · 18 ATP + 12 NADPH → glucose" },
  { code: "11.8", title: "C₄ Kranz pump", phase: "carbon", hook: "PEPcase floods bundle sheaths with CO₂" },
  { code: "11.9", title: "Photorespiration", phase: "carbon", hook: "25% C₃ O₂ error eliminated in C₄" },
  { code: "11.10", title: "Blackman's law", phase: "foundations", hook: "0.04% CO₂ caps Earth's plants" },
] as const;

export function BiosphereFlipSynthesis({
  onReplay,
}: {
  onReplay: () => void;
}) {
  const gridRef = useRef<HTMLDivElement | null>(null);
  const [filter, setFilter] = useState<"all" | "light" | "carbon" | "foundations">("all");

  const handleFilter = (next: "all" | "light" | "carbon" | "foundations") => {
    overviewSound.playInteract(600);
    if (!gridRef.current) {
      setFilter(next);
      return;
    }
    const state = Flip.getState(gridRef.current.querySelectorAll(".flip-card"));
    setFilter(next);
    requestAnimationFrame(() => {
      Flip.from(state, {
        duration: 0.48,
        ease: "power3.inOut",
        stagger: 0.025,
        scale: true,
        absolute: false,
      });
    });
  };

  const visible = NCERT_BLUEPRINTS.filter((b) => filter === "all" || b.phase === filter);

  return (
    <div
      data-testid="biosphere-flip-synthesis"
      className="flex h-full w-full flex-col justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#141415]/90 p-5 backdrop-blur-md"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <KatexFormula
            latex="6\text{CO}_2 + 12\text{H}_2\text{O} \xrightarrow[\text{Chlorophyll}]{\text{Sunlight}} \text{C}_6\text{H}_{12}\text{O}_6 + 6\text{H}_2\text{O} + 6\text{O}_2\uparrow"
            className="text-sm sm:text-base"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "all", label: "All 10" },
              { id: "light", label: "Light phase" },
              { id: "carbon", label: "Carbon & C₄" },
              { id: "foundations", label: "Proofs & law" },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              data-testid={`flip-filter-${f.id}`}
              onClick={() => handleFilter(f.id)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                filter === f.id
                  ? "border-[#EDEDED] bg-[#EDEDED] text-[#141415]"
                  : "border-white/[0.08] bg-[#19191B] text-[#A1A1A6] hover:text-[#EDEDED]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div ref={gridRef} className="grid flex-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
        {visible.map((item) => (
          <div
            key={item.code}
            className="flip-card flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#19191B]/95 p-3.5 transition-colors hover:border-white/20"
          >
            <span className="font-mono text-xs tabular-nums text-[#85858B]">{item.code}</span>
            <div className="mt-2">
              <div className="text-[13px] font-medium text-[#EDEDED]">{item.title}</div>
              <div className="mt-1 text-xs leading-snug text-[#85858B]">{item.hook}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-3">
        <button
          type="button"
          onClick={onReplay}
          className="inline-flex items-center gap-2 rounded-lg border border-white/[0.10] bg-[#19191B] px-3.5 py-2 text-xs font-medium text-[#EDEDED] transition-colors hover:bg-[#232325]"
        >
          <RefreshCw className="h-3.5 w-3.5 text-[#A1A1A6]" />
          Replay
        </button>

        <div className="flex items-center gap-2">
          <Link
            href="/courses"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.10] bg-[#19191B] px-3.5 py-2 text-xs font-medium text-[#EDEDED] transition-colors hover:bg-[#232325]"
          >
            Syllabus
            <ArrowUpRight className="h-3.5 w-3.5 text-[#A1A1A6]" />
          </Link>
          <Link
            href="/student"
            className="inline-flex items-center gap-2 rounded-lg bg-[#EDEDED] px-4 py-2 text-xs font-medium text-[#141415] transition-colors hover:bg-white"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            Open sections
          </Link>
        </div>
      </div>
    </div>
  );
}
