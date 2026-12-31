"use client";

/**
 * Time-driven stage visuals. Each component renders a "frame" purely from the segment's local
 * time `t`, so scrubbing and seeking reproduce the exact same picture — like a video — while every
 * element stays live, clickable HTML.
 */
import React, { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import katex from "katex";
import { ArrowRight,
  Check,
  CheckCircle2,
  Home,
  RotateCcw,
  School,
  Trees,
  XCircle,
  ZoomIn, Glyph } from "@/components/ui/EduxIcons";
import type {
  ApprovedDiagramId,
  LessonQuestion,
  VideoInteractionItem,
} from "@edux/schemas";
import { DIAGRAM_LIBRARY, SCENE_3D_LIBRARY } from "@edux/visual-engine";
import {
  StatesOfMatterMotionCanvas,
} from "@/components/canvas/InteractiveDiagramLayer";
import { AccurateDiagramPlate } from "@/components/canvas/AccurateTextbookDiagrams";
import { FunctionMachineLab, LogicGatesLab } from "@/components/cinema/LogicAndFunctionLabs";
import {
  isPhotosynthesisLabDiagram,
  PhotosynthesisLabView,
} from "@/components/photosynthesis";
import {
  GlossyHomepageShape,
  isToyJoyLabDiagram,
  ToyJoyLabView,
  ToyJoyVectorEmoji,
} from "@/components/toy-joy";
import {
  isMotionTimeLabDiagram,
  LemoOpuscarStageScene,
  MotionTimeLabView,
} from "@/components/motion-time";
import {
  isMechKbdLabDiagram,
  MechKbdLabView,
  MechKbdStageScene,
} from "@/components/mech-keyboard";
import {
  DigitalTeacherStoryboard,
  type DialogueStoryboardData,
  type GrammarSlotRow,
  type PhoneticCard,
} from "@/components/cinema/DigitalTeacherStoryboard";
import { QuestionCard } from "@/components/assessment/QuestionCard";
import { InteractiveVideoPlayer } from "@/components/video/InteractiveVideoPlayer";
import { CinematicStoryScene } from "./scenes/CinematicStoryScene";
import { AnimatedExplanationScene } from "./scenes/AnimatedExplanationScene";
import { InteractiveDiagramScene } from "./scenes/InteractiveDiagramScene";
import { R3FExplorationScene } from "./scenes/R3FExplorationScene";
import { VirtualExperimentScene } from "./scenes/VirtualExperimentScene";
import { EducationalGameScene } from "./scenes/EducationalGameScene";
import { MathVisualisationScene } from "./scenes/MathVisualisationScene";
import { HistoricalReconstructionScene } from "./scenes/HistoricalReconstructionScene";
import { KnowledgeChallengeScene } from "./scenes/KnowledgeChallengeScene";
import { TeacherDiscussionScene } from "./scenes/TeacherDiscussionScene";
import type { Lang, QuizResult, Segment, Selectable, StageVisual } from "./composition";

const LazyStageThree3D = dynamic(() => import("@/components/canvas/Three3DLayer"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[420px] items-center justify-center rounded-2xl border border-[#E6E3DC] bg-[#F4F3F0] text-sm font-semibold text-[#6B6860]">
      Loading Interactive Blender 3D Model...
    </div>
  ),
});

/* ---------------------------- animation math ---------------------------- */

export const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
export const easeOut = (v: number): number => 1 - Math.pow(1 - clamp01(v), 3);
export const easeInOut = (v: number): number => {
  const x = clamp01(v);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
export const reveal = (t: number, at: number, dur = 0.5): number => easeOut((t - at) / dur);

function fx(r: number, axis: "y" | "x" = "y", dist = 20): React.CSSProperties {
  const off = (1 - r) * dist;
  return {
    opacity: r,
    transform: axis === "y" ? `translateY(${off}px)` : `translateX(${-off}px)`,
  };
}

/** Evenly distribute n reveals across the spoken part of a segment. */
function staggerTimes(n: number, speech: number, startAt = 0.8): number[] {
  const span = Math.max(0.6 * n, speech * 0.88 - startAt);
  const gap = n > 0 ? Math.max(0.45, span / n) : 0;
  return Array.from({ length: n }, (_, i) => startAt + i * gap);
}

const L = (lang: Lang, en: string, ml: string): string => (lang === "ml" ? ml : en);

/* ------------------------------ context ------------------------------ */

export interface StageContext {
  seg: Segment;
  t: number;
  playing?: boolean;
  holding: boolean;
  lang: Lang;
  lessonId: string;
  isSample: boolean;
  questions: LessonQuestion[];
  choices: Record<string, string>;
  quizResults: Record<string, QuizResult>;
  videoInteractions: VideoInteractionItem[];
  initialVideoPosMs: number;
  completedVideoInteractionIds: string[];
  onChoose: (variable: string, optionId: string) => void;
  onSelect: (seg: Segment, item: Selectable, diagramId: ApprovedDiagramId | null) => void;
  onAnswer: (q: LessonQuestion, payload: Record<string, unknown>) => Promise<void>;
  onQuestionCompleted: (q: LessonQuestion, correct: boolean) => void;
  onSkipQuestion?: (questionId: string) => void;
  onRetry: (questionId: string) => void;
  onVideoDone: (segId: string) => void;
  onVideoProgress: (posMs: number, viId?: string) => void;
}

/* --------------------------- diagram motion --------------------------- */

function FractionMotion({ t }: { t: number }) {
  const rows = [
    { parts: 2, take: 1, color: "#1B1A18", label: "1/2", pct: "50%" },
    { parts: 4, take: 2, color: "#184E3B", label: "2/4", pct: "50%" },
    { parts: 6, take: 3, color: "#243B6B", label: "3/6", pct: "50%" },
    { parts: 8, take: 4, color: "#B44C2E", label: "4/8", pct: "50%" },
  ];
  return (
    <div className="space-y-3 rounded-2xl border border-[#DFDBD2] bg-[#FCFBF8] p-5 shadow-sm">
      <div className="flex items-center justify-between text-xs font-semibold text-[#575550]">
        <span>Exact Proportional Equivalence Alignment</span>
        <span className="font-mono font-bold text-[#1B1A18]">1/2 = 2/4 = 3/6 = 4/8 = 0.50</span>
      </div>
      <div className="space-y-3">
        {rows.map((row, ri) => {
          const rowStart = 0.35 + ri * 1.1;
          return (
            <div key={row.label} className="flex items-center gap-4" style={fx(reveal(t, rowStart - 0.25))}>
              <div className="w-[62px] text-right font-mono text-[22px] font-bold text-[#161816]">{row.label}</div>
              {/* Put the 50% vertical meridian strictly inside the bar column so it aligns with mathematical precision */}
              <div className="relative flex-1">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-0 left-1/2 top-0 z-10 border-l-2 border-dashed border-[#B44C2E]"
                />
                <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${row.parts}, 1fr)` }}>
                  {Array.from({ length: row.parts }).map((_, i) => {
                    const fill = i < row.take ? reveal(t, rowStart + i * 0.22, 0.32) : 0;
                    return (
                      <div key={i} className="relative h-[50px] overflow-hidden rounded-lg border border-[#D8D3C8] bg-white">
                        <div
                          className="absolute inset-y-0 left-0"
                          style={{ width: `${fill * 100}%`, backgroundColor: row.color }}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="w-[46px] font-mono text-xs font-semibold text-[#6B6860]">{row.pct}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function NodeGraphMotion({
  diagramId,
  t,
  activeId,
  lang,
}: {
  diagramId: ApprovedDiagramId;
  t: number;
  activeId: string | null;
  lang: Lang;
}) {
  const def = DIAGRAM_LIBRARY[diagramId];
  const nodeMap = new Map(def.nodes.map((n) => [n.id, n]));
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
      <svg viewBox="0 0 880 455" className="block h-auto w-full">
        {def.edges.map((edge, i) => {
          const a = nodeMap.get(edge.from);
          const b = nodeMap.get(edge.to);
          if (!a || !b) return null;
          const x1 = a.x + a.width / 2;
          const y1 = a.y + a.height / 2;
          const x2 = b.x + b.width / 2;
          const y2 = b.y + b.height / 2;
          const len = Math.hypot(x2 - x1, y2 - y1);
          const p = reveal(t, 0.6 + i * 0.35, 0.6);
          return (
            <line
              key={`${edge.from}-${edge.to}`}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#94A3B8"
              strokeWidth={3}
              strokeDasharray={len}
              strokeDashoffset={len * (1 - p)}
            />
          );
        })}
        {def.nodes.map((n, i) => {
          const r = reveal(t, 0.2 + i * 0.25, 0.45);
          const active = activeId === n.id;
          return (
            <g key={n.id} style={{ opacity: r }} transform={`translate(0 ${(1 - r) * 16})`}>
              {active && (
                <rect
                  x={n.x - 6}
                  y={n.y - 6}
                  width={n.width + 12}
                  height={n.height + 12}
                  rx={18}
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth={4}
                />
              )}
              <rect x={n.x} y={n.y} width={n.width} height={n.height} rx={14} fill={n.color} />
              <text
                x={n.x + n.width / 2}
                y={n.y + n.height / 2 + 6}
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize={16}
                fontWeight={700}
              >
                {lang === "ml" ? n.labelMl : n.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function DiagramMotion({
  diagramId,
  t,
  activeId,
  lang,
}: {
  diagramId: ApprovedDiagramId;
  t: number;
  activeId: string | null;
  lang: Lang;
}) {
  if (diagramId === "water-cycle") {
    return (
      <AccurateDiagramPlate
        diagramId="water-cycle"
        paramValue={26 + 10 * Math.sin(t * 0.45)}
        activeId={activeId}
        lang={lang}
      />
    );
  }
  if (diagramId === "photosynthesis") {
    return (
      <AccurateDiagramPlate
        diagramId="photosynthesis"
        paramValue={35 + 60 * clamp01(t / 5)}
        lang={lang}
      />
    );
  }
  if (diagramId === "states-of-matter") {
    const cycle = (t % 12) / 12;
    return <StatesOfMatterMotionCanvas tempC={-10 + 130 * cycle} />;
  }
  if (diagramId === "fraction-bars") {
    return <FractionMotion t={t} />;
  }
  if (isPhotosynthesisLabDiagram(diagramId)) {
    return <PhotosynthesisLabView diagramId={diagramId} highlightedId={activeId} />;
  }
  if (isToyJoyLabDiagram(diagramId)) {
    return <ToyJoyLabView diagramId={diagramId} highlightedId={activeId} />;
  }
  if (isMotionTimeLabDiagram(diagramId)) {
    return <MotionTimeLabView diagramId={diagramId} highlightedId={activeId} />;
  }
  if (diagramId === "function-machine") {
    return <FunctionMachineLab />;
  }
  if (diagramId === "logic-gates") {
    return <LogicGatesLab />;
  }
  const accurate = (
    <AccurateDiagramPlate diagramId={diagramId} activeId={activeId} lang={lang} />
  );
  if (
    diagramId === "electric-circuit" ||
    diagramId === "number-line" ||
    diagramId === "kerala-rivers-map" ||
    diagramId === "food-chain" ||
    diagramId === "human-digestive-system" ||
    diagramId === "plant-parts"
  ) {
    return accurate;
  }
  return <NodeGraphMotion diagramId={diagramId} t={t} activeId={activeId} lang={lang} />;
}

/* ------------------------------- visuals ------------------------------- */

function Heading({ text, t, align = "left" }: { text: string; t: number; align?: "left" | "center" }) {
  return (
    <h2
      style={fx(reveal(t, 0.05, 0.55))}
      className={`text-[46px] font-semibold leading-[1.1] tracking-[-0.02em] text-[#141629] ${
        align === "center" ? "text-center" : ""
      }`}
    >
      {text}
    </h2>
  );
}

function pickTopicIcon(text: string): string {
  const s = text.toLowerCase();
  if (/(water|rain|cloud|monsoon|evapor|ജല|മഴ)/.test(s)) return "bi-droplet-fill";
  if (/(fraction|half|quarter|decimal|rupee|ഭിന്ന|ദശാംശ)/.test(s)) return "bi-pie-chart-fill";
  if (/(perimeter|area|cube|cylinder|cone|solid|geometry|3d|ചുറ്റളവ്|പരപ്പളവ്|ജ്യാമിത|സമചതുര)/.test(s)) return "bi-box-fill";
  if (/(factor|multiple|prime|lcm|ഘടക|ഗുണിത)/.test(s)) return "bi-calculator-fill";
  if (/(plant|photo|leaf|സസ്യ|പ്രകാശ)/.test(s)) return "bi-flower1";
  if (/(solar|planet|earth|space|സൗര|ഗ്രഹ)/.test(s)) return "bi-globe-americas";
  return "bi-stars";
}

function TitleView({ v, t }: { v: Extract<StageVisual, { kind: "title" }>; t: number }) {
  const words = v.headline.split(/\s+/).filter(Boolean);
  const topicIcon = pickTopicIcon(`${v.headline} ${v.sub}`);
  const subParts = v.sub.split(/[—–:]/).map((s) => s.trim()).filter(Boolean);
  const hasTwoParts = subParts.length >= 2;
  const highlightText = hasTwoParts ? subParts[0]! : v.eyebrow;
  const pillText = hasTwoParts ? subParts[1]! : v.sub || v.eyebrow;
  const pillR = reveal(t, 0.48, 0.45);
  return (
    <div className="flex h-full flex-col items-center justify-center px-[110px] text-center">
      {/* Bold white headline on dark indigo Eduzere hero stage */}
      <h1 className="text-[62px] font-semibold leading-[1.08] tracking-[-0.03em] text-white">
        {words.map((w, i) => (
          <span
            key={`${w}-${i}`}
            className="inline-block"
            style={{ ...fx(reveal(t, 0.08 + i * 0.06, 0.42)), marginRight: "0.22em" }}
          >
            {w}
          </span>
        ))}
      </h1>

      {/* Signature golden-yellow highlight pill */}
      <div
        style={{ ...fx(reveal(t, 0.34, 0.45)), transform: `scale(${0.92 + 0.08 * reveal(t, 0.34, 0.45)})` }}
        className="mt-7 inline-flex items-center rounded-[20px] bg-[#FACC15] px-8 py-3.5 shadow-[0_12px_36px_rgba(250,204,21,0.32)]"
      >
        <span className="text-[32px] font-semibold tracking-[-0.02em] text-[#141629] underline decoration-[#141629]/60 decoration-[2px] underline-offset-4">
          {highlightText.slice(0, 44)}
        </span>
      </div>

      {/* Signature frosted glass pill with Bootstrap topic icon */}
      <div
        style={fx(pillR)}
        className="mt-7 inline-flex max-w-[820px] items-center gap-4 rounded-[20px] border border-white/15 bg-white/[0.09] px-8 py-4 backdrop-blur-md"
      >
        <Glyph name={topicIcon} className="inline-block h-7 w-7 text-[28px] text-[#FACC15]" aria-hidden="true"  />
        <span className="truncate text-[26px] font-bold tracking-[-0.015em] text-white">
          {pillText.slice(0, 62)}
        </span>
      </div>
    </div>
  );
}

function TableView({
  v,
  t,
  speech,
}: {
  v: Extract<StageVisual, { kind: "table" }>;
  t: number;
  speech: number;
}) {
  const speakTimes = staggerTimes(v.rows.length, speech, 0.9);
  let activeRow = -1;
  speakTimes.forEach((at, i) => {
    if (t >= at && t < speech + 0.4) activeRow = i;
  });
  const big = v.rows.length <= 4;
  return (
    <div className="flex h-full flex-col items-center px-[140px] pt-[70px]">
      <Heading text={v.heading} t={t} align="center" />
      <div
        style={fx(reveal(t, 0.14, 0.38))}
        className="mt-[56px] w-full overflow-hidden rounded-[18px] bg-white shadow-[0_14px_42px_rgba(15,23,42,0.08)]"
      >
        <div className="grid grid-cols-2 bg-[#119B6A] text-white">
          <div className="px-7 py-4 text-[25px] font-bold tracking-[-0.01em]">{v.head[0]}</div>
          <div className="px-7 py-4 text-[25px] font-bold tracking-[-0.01em]">{v.head[1]}</div>
        </div>
        {v.rows.map((row, i) => {
          const r = reveal(t, 0.22 + i * 0.12, 0.34);
          return (
            <div
              key={`${row[0]}-${i}`}
              style={fx(r, "x", 24)}
              className={`grid grid-cols-2 border-t border-slate-100 transition-colors duration-300 ${
                activeRow === i ? "bg-emerald-50/85" : "bg-white"
              }`}
            >
              <div className={`flex items-center gap-3 px-7 py-4 font-semibold text-[#141629] ${big ? "text-[25px]" : "text-[21px]"}`}>
                <span>{row[0]}</span>
              </div>
              <div className={`px-7 py-4 font-semibold text-[#141629] ${big ? "text-[25px]" : "text-[21px]"}`}>
                {row[1]}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function BulletsView({
  v,
  t,
  speech,
}: {
  v: Extract<StageVisual, { kind: "bullets" }>;
  t: number;
  speech: number;
}) {
  const times = staggerTimes(v.items.length, speech, 0.65);
  let activeIdx = -1;
  times.forEach((at, i) => {
    if (t >= at && t < speech + 0.4) activeIdx = i;
  });
  const useFlowCards = v.items.length >= 2 && v.items.length <= 3;
  if (useFlowCards) {
    const icons = ["bi-lightbulb-fill", "bi-lightning-charge-fill", "bi-bullseye"];
    return (
      <div className="flex h-full flex-col items-center justify-center px-[84px]">
        <Heading text={v.heading} t={t} align="center" />
        <div className="mt-14 flex w-full items-center justify-center gap-5">
          {v.items.map((item, i) => {
            const r = reveal(t, 0.18 + i * 0.16, 0.38);
            const isActive = activeIdx === i;
            return (
              <React.Fragment key={`${item}-${i}`}>
                <div
                  style={fx(r)}
                  className={`relative flex min-h-[220px] flex-1 flex-col items-center justify-center rounded-[26px] bg-white px-7 py-8 text-center transition-colors duration-300 ${
                    isActive
                      ? "shadow-[0_22px_54px_rgba(239,68,68,0.16)] ring-2 ring-[#EF4444]/35"
                      : "shadow-[0_18px_48px_rgba(16,20,38,0.09)]"
                  }`}
                >
                  <span className="absolute -top-4 left-1/2 flex h-9 w-9 -translate-x-1/2 items-center justify-center rounded-full bg-[#EF4444] font-mono text-[16px] font-bold text-white shadow">
                    {i + 1}
                  </span>
                  <Glyph name={icons[i % icons.length]} className="inline-block h-7 w-7 mb-3 text-[34px] text-[#EF4444]" aria-hidden="true"  />
                  <p className="text-[22px] font-semibold leading-snug text-[#141629]">{item}</p>
                </div>
                {i < v.items.length - 1 && (
                  <span
                    style={{ opacity: reveal(t, 0.28 + i * 0.16, 0.3) }}
                    className="shrink-0 text-[30px] font-bold text-[#EF4444]"
                    aria-hidden="true"
                  >
                    →
                  </span>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    );
  }
  return (
    <div className="flex h-full flex-col px-[130px] pt-[90px]">
      <Heading text={v.heading} t={t} />
      <div className="mt-12 space-y-6">
        {v.items.map((item, i) => {
          const r = reveal(t, times[i] ?? 0, 0.55);
          return (
            <div key={`${item}-${i}`} style={fx(r)} className="flex items-start gap-5">
              <span className="mt-1 flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full bg-[#141629] font-mono text-[18px] font-bold text-white">
                {i + 1}
              </span>
              <p className="text-[29px] leading-[1.35] text-slate-800">{item}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function StepsView({ ctx, v }: { ctx: StageContext; v: Extract<StageVisual, { kind: "steps" }> }) {
  const { t, seg } = ctx;
  const times = staggerTimes(v.steps.length, seg.speechSec, 0.65);
  const lineP = clamp01((t - 0.5) / Math.max(1, seg.speechSec * 0.85));
  return (
    <div className="flex h-full flex-col items-center px-[84px] pt-[74px]">
      <Heading text={v.heading} t={t} align="center" />
      {/* Signature Eduzere alternating blue path timeline */}
      <div className="relative mt-24 flex w-full flex-1 items-center">
        <div className="relative w-full">
          <div className="h-[5px] w-full rounded-full bg-[#3B82F6]/20">
            <div
              className="h-full rounded-full bg-[#3B82F6]"
              style={{ width: `${Math.max(8, lineP * 100)}%` }}
            />
          </div>
          <div
            className="absolute inset-x-0 top-1/2 grid -translate-y-1/2"
            style={{ gridTemplateColumns: `repeat(${v.steps.length}, 1fr)` }}
          >
            {v.steps.map((s, i) => {
              const r = reveal(t, times[i] ?? 0, 0.5);
              const above = i % 2 === 0;
              return (
                <button
                  key={s.id}
                  type="button"
                  data-testid={`select-element-${s.id}`}
                  onClick={() => ctx.onSelect(seg, s, null)}
                  style={{ opacity: r }}
                  className="group relative flex flex-col items-center text-center"
                >
                  <div
                    className={`absolute flex w-[240px] flex-col items-center ${
                      above ? "bottom-[28px]" : "top-[28px]"
                    }`}
                  >
                    {above && (
                      <>
                        <span className="text-[22px] font-bold leading-tight text-[#141629]">
                          {s.label}
                        </span>
                        <span className="mt-1 font-mono text-[22px] font-semibold tabular-nums text-[#3B82F6]">
                          {i + 1}
                        </span>
                      </>
                    )}
                    {!above && (
                      <>
                        <span className="font-mono text-[22px] font-semibold tabular-nums text-[#3B82F6]">
                          {i + 1}
                        </span>
                        <span className="mt-1 text-[22px] font-bold leading-tight text-[#141629]">
                          {s.label}
                        </span>
                      </>
                    )}
                    <span className="mt-1 line-clamp-2 text-[15px] text-slate-600">
                      {s.detail}
                    </span>
                  </div>
                  <span className="h-[22px] w-[22px] rounded-full border-[4px] border-[#3B82F6] bg-white shadow-sm transition-colors group-hover:border-[#035D44]" />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function CompareView({
  v,
  t,
}: {
  v: Extract<StageVisual, { kind: "compare" }>;
  t: number;
}) {
  return (
    <div className="flex h-full flex-col px-[110px] pt-[80px]">
      <Heading text={v.heading} t={t} />
      <div className="mt-12 grid grid-cols-2 gap-8">
        {[
          { bi: "bi-check-circle-fill text-emerald-600", title: v.leftTitle, points: v.leftPoints, tone: "border-emerald-400 bg-white", dot: "bg-emerald-600", at: 0.5, axis: "x" as const },
          { bi: "bi-exclamation-triangle-fill text-amber-500", title: v.rightTitle, points: v.rightPoints, tone: "border-amber-400 bg-white", dot: "bg-amber-500", at: 1.2, axis: "x" as const },
        ].map((col) => (
          <div key={col.title} style={fx(reveal(t, col.at, 0.6), col.axis, 50)} className={`rounded-3xl border-2 p-8 shadow-sm ${col.tone}`}>
            <div className="flex items-center gap-3 text-[29px] font-semibold text-[#141629]">
              <Glyph name={col.bi} className="inline-block h-4 w-4" aria-hidden="true"  />
              <span>{col.title}</span>
            </div>
            <ul className="mt-5 space-y-4">
              {col.points.map((p, i) => (
                <li key={`${p}-${i}`} style={fx(reveal(t, col.at + 0.5 + i * 0.5))} className="flex items-start gap-3 text-[23px] leading-snug text-slate-700">
                  <span className={`mt-3 h-2.5 w-2.5 shrink-0 rounded-full ${col.dot}`} />
                  {p}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

function FormulaView({
  v,
  t,
  speech,
}: {
  v: Extract<StageVisual, { kind: "formula" }>;
  t: number;
  speech: number;
}) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(v.latex, { throwOnError: false, displayMode: true, trust: false, strict: "ignore" });
    } catch {
      return "";
    }
  }, [v.latex]);
  const times = staggerTimes(v.steps.length, speech, 1.6);
  return (
    <div className="flex h-full flex-col px-[130px] pt-[80px]">
      <Heading text={v.heading} t={t} />
      <div
        style={fx(reveal(t, 0.5, 0.7))}
        className="mt-10 rounded-3xl border border-slate-200 bg-white px-10 py-6 text-[44px] text-[#141629] shadow-sm"
      >
        {html ? <div dangerouslySetInnerHTML={{ __html: html }} /> : <pre className="font-mono">{v.latex}</pre>}
      </div>
      <ol className="mt-8 space-y-4">
        {v.steps.map((s, i) => (
          <li key={`${s}-${i}`} style={fx(reveal(t, times[i] ?? 0))} className="flex items-start gap-4 text-[25px] leading-snug text-slate-700">
            <span className="font-mono font-bold text-teal-700">0{i + 1}</span>
            {s}
          </li>
        ))}
      </ol>
    </div>
  );
}

function ExploreView({ ctx, v }: { ctx: StageContext; v: Extract<StageVisual, { kind: "explore" }> }) {
  const { t, seg } = ctx;
  const n = v.selectables.length;
  const progress = clamp01((t - 0.6) / Math.max(1, seg.speechSec));
  const focusIdx = n > 0 ? Math.min(n - 1, Math.floor(progress * n)) : -1;
  const focusId = focusIdx >= 0 ? v.selectables[focusIdx]?.id ?? null : null;
  return (
    <div className="flex h-full flex-col px-[64px] pt-[48px]">
      <Heading text={v.heading} t={t} />
      <div className="mt-7 flex gap-8">
        <div className="w-[800px] shrink-0" style={fx(reveal(t, 0.25, 0.6))}>
          <DiagramMotion diagramId={v.diagramId} t={t} activeId={focusId} lang={ctx.lang} />
        </div>
        <div className="flex-1 space-y-3">
          <div style={fx(reveal(t, 0.4))} className="flex items-center gap-2 text-[15px] font-medium text-slate-500">
            <ZoomIn className="h-4 w-4" />
            {L(ctx.lang, "Tap to zoom in", "തൊട്ടാൽ കൂടുതൽ")}
          </div>
          {v.selectables.slice(0, 6).map((s, i) => (
            <button
              key={s.id}
              type="button"
              data-testid={`select-element-${s.id}`}
              onClick={() => ctx.onSelect(seg, s, v.diagramId)}
              style={fx(reveal(t, 0.55 + i * 0.12))}
              className={`flex w-full items-center justify-between rounded-2xl border px-5 py-3.5 text-left text-[20px] font-semibold transition-colors ${
                focusIdx === i
                  ? "border-[#141629] bg-[#141629] text-white"
                  : "border-slate-200 bg-white/90 text-slate-800 hover:border-slate-400"
              }`}
            >
              <span className="truncate">{s.label}</span>
              <ArrowRight className="h-5 w-5 shrink-0 opacity-60" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function SimulationView({ ctx, v }: { ctx: StageContext; v: Extract<StageVisual, { kind: "simulation" }> }) {
  const { t, seg } = ctx;
  const [override, setOverride] = useState<number | null>(null);
  const auto = v.min + (v.max - v.min) * easeInOut((t - 0.8) / Math.max(2, seg.speechSec - 0.5));
  const value = Math.round(override ?? auto);
  const match = v.thresholds.find((th) => value <= th.max) ?? v.thresholds[v.thresholds.length - 1];
  return (
    <div className="flex h-full flex-col px-[64px] pt-[48px]">
      <Heading text={v.heading} t={t} />
      <div className="mt-7 flex gap-8">
        <div className="w-[760px] shrink-0" style={fx(reveal(t, 0.3, 0.6))}>
          <StatesOfMatterMotionCanvas tempC={value} />
        </div>
        <div className="flex-1 space-y-5" style={fx(reveal(t, 0.6))}>
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="text-[16px] font-medium text-slate-500">{v.paramLabel}</div>
            <div className="mt-1 font-mono text-[64px] font-bold leading-none text-[#141629]">
              {value}
              <span className="text-[32px] text-slate-400">{v.unit}</span>
            </div>
            <input
              type="range"
              aria-label={v.paramLabel}
              min={v.min}
              max={v.max}
              value={value}
              onChange={(e) => setOverride(Number(e.target.value))}
              className="mt-5 w-full accent-teal-700"
            />
            {override === null && (
              <div className="mt-2 text-[15px] text-slate-500">{L(ctx.lang, "Drag to take control", "നിയന്ത്രിക്കാൻ വലിക്കൂ")}</div>
            )}
          </div>
          {match && (
            <div className="rounded-3xl bg-[#141629] p-6 text-white">
              <div className="text-[28px] font-semibold">{match.state}</div>
              <div className="mt-2 text-[19px] leading-snug text-slate-300">{match.note}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Model3DView({ ctx, v }: { ctx: StageContext; v: Extract<StageVisual, { kind: "model3d" }> }) {
  const asset = SCENE_3D_LIBRARY[v.assetId] ?? SCENE_3D_LIBRARY["living-plant"];
  return (
    <div className="flex h-full flex-col px-6 py-5">
      <LazyStageThree3D
        asset={asset}
        focusPartId={null}
        language={ctx.lang}
        height={675}
        timelineTime={ctx.t}
        timelineDuration={ctx.seg.speechSec}
        timelinePlaying={ctx.playing ?? true}
      />
    </div>
  );
}

const ICONS = { home: Home, school: School, outdoors: Trees } as const;
const CHOICE_BI = { home: "bi-house-door-fill", school: "bi-building-fill", outdoors: "bi-tree-fill" } as const;

function ChoiceView({ ctx, v }: { ctx: StageContext; v: Extract<StageVisual, { kind: "choice" }> }) {
  const chosen = ctx.choices[v.variable];
  return (
    <div className="flex h-full flex-col items-center px-[110px] pt-[80px]">
      <div style={fx(reveal(ctx.t, 0.02))} className="mb-3 inline-flex items-center gap-2 rounded-full bg-amber-100 px-4 py-1 text-[16px] font-bold text-amber-900">
        <Glyph name="bi-hand-index-thumb-fill" className="inline-block h-4 w-4" aria-hidden="true"  />
        {L(ctx.lang, "Your Turn — Pick One!", "നിങ്ങളുടെ ഊഴം — ഒന്ന് തിരഞ്ഞെടുക്കൂ!")}
      </div>
      <Heading text={v.heading} t={ctx.t} align="center" />
      <div className="mt-12 grid w-full grid-cols-3 gap-7">
        {v.options.map((o, i) => {
          const Icon = ICONS[o.icon];
          const active = chosen === o.id;
          return (
            <button
              key={o.id}
              type="button"
              data-testid={`choice-${o.id}`}
              onClick={() => ctx.onChoose(v.variable, o.id)}
              style={fx(reveal(ctx.t, 0.45 + i * 0.16, 0.5))}
              className={`flex min-h-[250px] flex-col items-start justify-between rounded-[24px] border-2 p-8 text-left transition-colors ${
                active
                  ? "border-[#141629] bg-[#141629] text-white"
                  : "border-slate-200 bg-white/95 text-[#141629] hover:border-slate-900"
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <span className={`flex h-[64px] w-[64px] items-center justify-center rounded-2xl text-[28px] ${active ? "bg-white/15 text-[#C5E000]" : "bg-emerald-50 text-[#035D44]"}`}>
                  <Icon className="h-7 w-7" />
                </span>
              </div>
              <span>
                <span className="block text-[28px] font-semibold leading-tight">{o.label}</span>
                <span className={`mt-2 block text-[19px] ${active ? "text-slate-300" : "text-slate-500"}`}>{o.hint}</span>
              </span>
            </button>
          );
        })}
      </div>
      {ctx.holding && !chosen && (
        <div className="mt-9 inline-flex items-center gap-2 rounded-lg border border-amber-500/25 bg-amber-500/10 px-4 py-2 text-[17px] font-medium text-amber-900">
          <Glyph name="bi-arrow-down-circle-fill" className="inline-block h-4 w-4" aria-hidden="true"  />
          {L(ctx.lang, "The lesson is waiting for your answer", "ക്ലാസ് നിങ്ങളുടെ ഉത്തരത്തിനായി കാത്തിരിക്കുന്നു")}
        </div>
      )}
    </div>
  );
}

function QuizView({ ctx, questionId }: { ctx: StageContext; questionId: string }) {
  const q = ctx.questions.find((qq) => qq.id === questionId);
  const result = ctx.quizResults[questionId];
  const [selected, setSelected] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [hint, setHint] = useState(false);

  useEffect(() => {
    if (!result) setSelected("");
  }, [result]);

  if (!q) return null;
  const isChoiceType = q.question_type === "mcq" || q.question_type === "true_false";
  const options =
    q.options.length > 0
      ? q.options
      : [
          { id: "true", label: L(ctx.lang, "True", "ശരി") },
          { id: "false", label: L(ctx.lang, "False", "തെറ്റ്") },
        ];

  const answer = async (optId: string) => {
    if (busy || result) return;
    setSelected(optId);
    setBusy(true);
    setError("");
    try {
      await ctx.onAnswer(
        q,
        q.question_type === "true_false" ? { value: optId === "true" } : { selected_id: optId }
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not check your answer.");
      setSelected("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex h-full flex-col px-[110px] pt-[70px]">
      <div style={fx(reveal(ctx.t, 0.05))} className="inline-flex items-center gap-2 text-[15px] font-medium text-teal-700">
        <Glyph name="bi-bullseye" className="inline-block h-4 w-4" aria-hidden="true"  />
        {L(ctx.lang, "Quick check", "ചെറിയ ചോദ്യം")}
      </div>
      <h2 style={fx(reveal(ctx.t, 0.2, 0.6))} className="mt-3 text-[38px] font-semibold leading-[1.15] tracking-[-0.02em] text-[#141629]">
        {q.prompt_text}
      </h2>

      {isChoiceType ? (
        <div className={`mt-10 grid gap-5 ${options.length > 2 ? "grid-cols-2" : "grid-cols-2"}`}>
          {options.map((o, i) => {
            const isSel = selected === o.id;
            const state = result && isSel ? (result.correct ? "right" : "wrong") : isSel ? "pending" : "idle";
            return (
              <button
                key={o.id}
                type="button"
                disabled={Boolean(result) || busy}
                onClick={() => void answer(o.id)}
                style={fx(reveal(ctx.t, 0.7 + i * 0.15))}
                className={`flex items-center gap-5 rounded-[20px] border-2 px-6 py-5 text-left text-[22px] font-medium transition-colors ${
                  state === "right"
                    ? "border-emerald-500 bg-emerald-50 text-emerald-950"
                    : state === "wrong"
                    ? "border-amber-500 bg-amber-50 text-amber-950"
                    : state === "pending"
                    ? "border-[#141629] bg-slate-50 text-[#141629]"
                    : "border-slate-200 bg-white/90 text-slate-800 hover:border-slate-400"
                } disabled:cursor-default`}
              >
                <span className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-xl bg-[#141629] font-mono text-[18px] font-bold text-white">
                  {String.fromCharCode(65 + i)}
                </span>
                {(() => {
                  const optText = o.label ?? (o as { text?: string }).text ?? "";
                  const lbl = optText.toLowerCase();
                  if (/\bcuboid\b/.test(lbl)) return <GlossyHomepageShape kind="cuboid" size={44} />;
                  if (/\bcube\b/.test(lbl)) return <GlossyHomepageShape kind="cube" size={44} />;
                  if (/\bcylinder\b/.test(lbl)) return <GlossyHomepageShape kind="cylinder" size={44} />;
                  if (/\bcone\b/.test(lbl)) return <GlossyHomepageShape kind="cone" size={44} />;
                  if (/\bsphere\b/.test(lbl)) return <GlossyHomepageShape kind="sphere" size={44} />;
                  if (/\bdrum\b/.test(lbl)) return <ToyJoyVectorEmoji name="drum" size={38} />;
                  if (/\bglobe\b/.test(lbl)) return <ToyJoyVectorEmoji name="globe" size={38} />;
                  if (/party cap/.test(lbl)) return <ToyJoyVectorEmoji name="party-cap" size={38} />;
                  if (/\bbook\b/.test(lbl)) return <ToyJoyVectorEmoji name="book" size={38} />;
                  return null;
                })()}
                <span className="leading-snug">{o.label ?? (o as { text?: string }).text ?? ""}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="mt-6 w-[860px]" style={{ zoom: 1.35 }}>
          <QuestionCard
            question={q}
            lessonId={ctx.lessonId}
            sceneId={q.scene_id ?? undefined}
            onCompleted={(ok) => ctx.onQuestionCompleted(q, ok)}
          />
        </div>
      )}

      <div className="mt-7 flex items-center gap-4">
        {result && isChoiceType && (
          <div
            data-testid="question-feedback"
            className={`rounded-2xl px-5 py-3 text-[20px] font-bold ${
              result.correct ? "bg-emerald-600 text-white" : "bg-amber-500 text-white"
            }`}
          >
            {result.correct ? L(ctx.lang, "Correct", "ശരിയാണ്") : L(ctx.lang, "Not quite", "ശരിയായില്ല")}
          </div>
        )}
        {!result && q.hints.length > 0 && isChoiceType && (
          <button
            type="button"
            onClick={() => setHint(true)}
            className="rounded-2xl border border-slate-300 bg-white px-5 py-3 text-[18px] font-semibold text-slate-700 hover:border-slate-500"
          >
            {L(ctx.lang, "Need a hint?", "സൂചന വേണോ?")}
          </button>
        )}
        {!result && ctx.onSkipQuestion && (
          <button
            type="button"
            data-testid="skip-question-btn"
            onClick={() => ctx.onSkipQuestion?.(q.id)}
            className="rounded-2xl border border-slate-300 bg-white px-5 py-3 text-[18px] font-semibold text-slate-700 hover:border-[#141629] hover:text-[#141629]"
          >
            {L(ctx.lang, "Skip Question", "ചോദ്യം ഒഴിവാക്കുക")}
          </button>
        )}
        {hint && !result && <p className="text-[19px] text-slate-600">{q.hints[0]}</p>}
        {error && <p className="text-[18px] font-semibold text-red-700">{error}</p>}
        {ctx.holding && !result && (
          <span className="text-[17px] font-medium text-amber-800">
            {L(ctx.lang, "The lesson is waiting for your answer", "ക്ലാസ് നിങ്ങളുടെ ഉത്തരത്തിനായി കാത്തിരിക്കുന്നു")}
          </span>
        )}
      </div>
    </div>
  );
}

function FeedbackView({ ctx, v }: { ctx: StageContext; v: Extract<StageVisual, { kind: "feedback" }> }) {
  const r = reveal(ctx.t, 0.05, 0.45);
  return (
    <div
      data-testid="quiz-feedback-segment"
      className="relative flex h-full flex-col items-center justify-center px-[160px] text-center"
    >
      <div
        style={{ opacity: r, transform: `scale(${0.88 + 0.12 * r})` }}
        className={`flex h-[96px] w-[96px] items-center justify-center rounded-full border-2 ${
          v.correct
            ? "border-[#035D44] bg-[#035D44] text-white"
            : "border-[#B45309] bg-[#B45309] text-white"
        }`}
      >
        {v.correct ? <CheckCircle2 className="h-12 w-12 text-white" /> : <XCircle className="h-12 w-12 text-white" />}
      </div>
      <h2
        data-testid="question-feedback"
        style={fx(reveal(ctx.t, 0.16))}
        className="mt-7 text-[52px] font-semibold tracking-[-0.025em] text-[#141629]"
      >
        {v.heading}
      </h2>
      <p style={fx(reveal(ctx.t, 0.35))} className="mt-4 max-w-[860px] text-[25px] leading-snug text-[#4E4C47]">
        {v.body}
      </p>
      {!v.correct && (
        <button
          type="button"
          data-testid="retry-question-btn"
          onClick={() => ctx.onRetry(v.questionId)}
          style={fx(reveal(ctx.t, 0.65))}
          className="mt-8 inline-flex items-center gap-2.5 rounded-xl bg-[#141629] px-7 py-3.5 text-[18px] font-semibold text-white transition-colors hover:bg-[#27293D]"
        >
          <RotateCcw className="h-5 w-5" />
          {L(ctx.lang, "Try again", "വീണ്ടും ശ്രമിക്കൂ")}
        </button>
      )}
    </div>
  );
}

function SpotlightView({ ctx, v }: { ctx: StageContext; v: Extract<StageVisual, { kind: "spotlight" }> }) {
  const hasCanvas = v.diagramId !== null;
  const words = v.body.split(/\s+/).filter(Boolean);
  const progress = clamp01((ctx.t - 0.8) / Math.max(1, ctx.seg.speechSec - 0.6));
  const shown = Math.ceil(words.length * progress);
  return (
    <div data-testid="spotlight-visual" className="flex h-full items-center gap-12 px-[90px]">
      <div className={hasCanvas ? "w-[520px] shrink-0" : "flex-1"}>
        <div style={fx(reveal(ctx.t, 0.05))} className="inline-flex items-center gap-2 rounded-lg bg-[#141629] px-4 py-1.5 text-[15px] font-medium text-white">
          <ZoomIn className="h-4 w-4" />
          {L(ctx.lang, "Zooming in", "കൂടുതൽ അടുത്ത്")}
        </div>
        <h2 style={fx(reveal(ctx.t, 0.2, 0.6))} className="mt-6 text-[58px] font-semibold leading-[1.05] tracking-[-0.02em] text-[#141629]">
          {v.label}
        </h2>
        <p className="mt-6 text-[27px] leading-[1.4] text-slate-700">
          {words.map((w, i) => (
            <span key={`${w}-${i}`} style={{ opacity: i < shown ? 1 : 0.18, transition: "opacity 0.2s" }}>
              {w}{" "}
            </span>
          ))}
        </p>
      </div>
      {hasCanvas && v.diagramId && (
        <div className="flex-1" style={fx(reveal(ctx.t, 0.4, 0.7))}>
          <DiagramMotion diagramId={v.diagramId} t={ctx.t} activeId={v.focusId} lang={ctx.lang} />
        </div>
      )}
    </div>
  );
}

function VideoView({ ctx, v }: { ctx: StageContext; v: Extract<StageVisual, { kind: "video" }> }) {
  return (
    <div className="relative flex h-full flex-col items-center px-[60px] pt-[24px]">
      <div className="w-[880px] text-[16px]">
        <InteractiveVideoPlayer
          lessonId={ctx.lessonId}
          mediaAssetId={v.mediaAssetId}
          durationMs={v.durationMs}
          chapters={v.chapters}
          interactions={ctx.videoInteractions}
          questions={ctx.questions}
          initialPositionMs={ctx.initialVideoPosMs}
          initialCompletedInteractionIds={ctx.completedVideoInteractionIds}
          isProceduralSample={ctx.isSample}
          onSyncVideoProgress={ctx.onVideoProgress}
        />
      </div>
      <button
        type="button"
        data-testid="continue-after-video"
        onClick={() => ctx.onVideoDone(ctx.seg.id)}
        className="absolute right-[40px] top-[30px] inline-flex items-center gap-2 rounded-2xl bg-[#141629] px-6 py-3.5 text-[19px] font-bold text-white shadow-lg hover:bg-slate-800"
      >
        {L(ctx.lang, "Continue lesson", "ക്ലാസ് തുടരുക")}
        <ArrowRight className="h-5 w-5" />
      </button>
    </div>
  );
}

function RecapView({
  v,
  t,
  speech,
}: {
  v: Extract<StageVisual, { kind: "recap" }>;
  t: number;
  speech: number;
}) {
  const times = staggerTimes(v.items.length, speech, 0.8);
  return (
    <div className="flex h-full flex-col px-[130px] pt-[90px]">
      <Heading text={v.heading} t={t} />
      <div className="mt-12 space-y-5">
        {v.items.map((item, i) => {
          const r = reveal(t, times[i] ?? 0, 0.5);
          return (
            <div key={`${item}-${i}`} style={fx(r)} className="flex items-start gap-5 rounded-2xl bg-white/85 px-6 py-5 shadow-sm">
              <span className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white" style={{ transform: `scale(${0.6 + 0.4 * r})` }}>
                <Check className="h-5 w-5" />
              </span>
              <p className="text-[25px] leading-snug text-slate-800">{item}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------ dispatcher ------------------------------ */

export function StageVisualView({ ctx }: { ctx: StageContext }) {
  const v = ctx.seg.visual;
  const speech = ctx.seg.speechSec;
  switch (v.kind) {
    case "title":
      if (ctx.seg.sceneKey?.startsWith("mt-")) {
        return (
          <LemoOpuscarStageScene
            sceneKey={ctx.seg.sceneKey}
            headline={v.headline}
            eyebrow={v.eyebrow}
            sub={v.sub}
            narration={ctx.seg.narration}
            t={ctx.t}
            speechSec={speech}
          />
        );
      }
      if (ctx.seg.sceneKey?.startsWith("mk-")) {
        return (
          <MechKbdStageScene
            sceneKey={ctx.seg.sceneKey}
            headline={v.headline}
            eyebrow={v.eyebrow}
            sub={v.sub}
            narration={ctx.seg.narration}
            t={ctx.t}
            speechSec={speech}
          />
        );
      }
      return (
        <CinematicStoryScene
          eyebrow={v.eyebrow}
          headline={v.headline}
          sub={v.sub}
          atmosphere={ctx.seg.atmosphere}
          t={ctx.t}
          speechSec={speech}
        />
      );
    case "table":
      return <TableView v={v} t={ctx.t} speech={speech} />;
    case "bullets":
      return (
        <AnimatedExplanationScene
          heading={v.heading}
          items={v.items.map((text, idx) => ({
            id: `bullet-${idx + 1}`,
            label: `Key Idea ${idx + 1}`,
            detail: text,
          }))}
          t={ctx.t}
          speechSec={speech}
          cues={ctx.seg.animationTimeline}
          onSelectStep={(step) => ctx.onSelect(ctx.seg, step, null)}
        />
      );
    case "steps":
      if (ctx.seg.immersiveMode === "historical_reconstruction") {
        return (
          <HistoricalReconstructionScene
            heading={v.heading}
            steps={v.steps}
            onSelect={(step) => ctx.onSelect(ctx.seg, step, null)}
          />
        );
      }
      return (
        <AnimatedExplanationScene
          heading={v.heading}
          items={v.steps}
          t={ctx.t}
          speechSec={speech}
          cues={ctx.seg.animationTimeline}
          onSelectStep={(step) => ctx.onSelect(ctx.seg, step, null)}
        />
      );
    case "compare":
      return <CompareView v={v} t={ctx.t} />;
    case "formula":
      return (
        <MathVisualisationScene
          heading={v.heading}
          latex={v.latex}
          steps={v.steps}
        />
      );
    case "explore": {
      const n = v.selectables.length;
      const progress = clamp01((ctx.t - 0.6) / Math.max(1, speech));
      const focusIdx = n > 0 ? Math.min(n - 1, Math.floor(progress * n)) : -1;
      const focusId = focusIdx >= 0 ? v.selectables[focusIdx]?.id ?? null : null;
      if (isPhotosynthesisLabDiagram(v.diagramId)) {
        return (
          <div
            data-testid="photosynthesis-stage-lab"
            className="flex h-full flex-col px-8 py-6"
          >
            <div className="min-h-0 flex-1">
              <PhotosynthesisLabView diagramId={v.diagramId} />
            </div>
          </div>
        );
      }
      if (isToyJoyLabDiagram(v.diagramId)) {
        return (
          <div
            data-testid="toy-joy-stage-lab"
            className="flex h-full flex-col px-8 py-6"
          >
            <div className="min-h-0 flex-1">
              <ToyJoyLabView diagramId={v.diagramId} />
            </div>
          </div>
        );
      }
      if (isMotionTimeLabDiagram(v.diagramId)) {
        return (
          <div
            data-testid="motion-time-stage-lab"
            className="flex h-full flex-col px-8 py-5"
          >
            <div className="min-h-0 flex-1">
              <MotionTimeLabView diagramId={v.diagramId} />
            </div>
          </div>
        );
      }
      if (isMechKbdLabDiagram(v.diagramId)) {
        return (
          <div
            data-testid="mech-kbd-stage-lab"
            className="flex h-full flex-col px-8 py-5"
          >
            <div className="min-h-0 flex-1">
              <MechKbdLabView diagramId={v.diagramId} />
            </div>
          </div>
        );
      }
      return (
        <InteractiveDiagramScene
          heading={v.heading}
          diagramId={v.diagramId}
          selectables={v.selectables}
          focusId={focusId}
          lang={ctx.lang}
          renderDiagram={(activeId) => (
            <DiagramMotion diagramId={v.diagramId} t={ctx.t} activeId={activeId} lang={ctx.lang} />
          )}
          onSelect={(item) => ctx.onSelect(ctx.seg, item, v.diagramId)}
        />
      );
    }
    case "game": {
      const gameQ = v.questionId
        ? ctx.questions.find((qq) => qq.id === v.questionId) ?? null
        : null;
      return (
        <EducationalGameScene
          heading={v.heading}
          prompt={v.prompt}
          options={v.options}
          question={gameQ}
          lang={ctx.lang}
          onSubmitAnswer={ctx.onAnswer}
        />
      );
    }
    case "simulation": {
      const auto = v.min + (v.max - v.min) * easeInOut((ctx.t - 0.8) / Math.max(2, speech - 0.5));
      return (
        <VirtualExperimentScene
          heading={v.heading}
          paramLabel={v.paramLabel}
          min={v.min}
          max={v.max}
          unit={v.unit}
          thresholds={v.thresholds}
          autoValue={auto}
          lang={ctx.lang}
        />
      );
    }
    case "model3d":
      return (
        <R3FExplorationScene
          heading={v.heading}
          assetId={v.assetId}
          secondaryAssetId={v.secondaryAssetId}
          lang={ctx.lang}
          timelineTime={ctx.t}
          timelineDuration={speech}
          timelinePlaying={ctx.playing ?? true}
        />
      );
    case "choice":
      return <ChoiceView ctx={ctx} v={v} />;
    case "quiz": {
      const q = ctx.questions.find((qq) => qq.id === v.questionId);
      if (!q) return null;
      return (
        <KnowledgeChallengeScene
          question={q}
          result={ctx.quizResults[v.questionId]}
          holding={ctx.holding}
          lang={ctx.lang}
          lessonId={ctx.lessonId}
          onAnswer={ctx.onAnswer}
          onQuestionCompleted={ctx.onQuestionCompleted}
          onSkip={ctx.onSkipQuestion}
        />
      );
    }
    case "feedback":
      return <FeedbackView ctx={ctx} v={v} />;
    case "spotlight":
      return <SpotlightView ctx={ctx} v={v} />;
    case "video":
      return <VideoView ctx={ctx} v={v} />;
    case "storyboard":
      return (
        <div className="flex h-full flex-col overflow-y-auto px-[76px] pt-[34px]">
          <div style={fx(reveal(ctx.t, 0.05))} className="mb-3 text-[32px] font-semibold text-[#141629]">
            {v.heading}
          </div>
          <DigitalTeacherStoryboard
            storyboard={v.storyboard as DialogueStoryboardData | undefined}
            phonetics={v.phonetics as PhoneticCard[] | undefined}
            grammarSlots={v.grammarSlots as GrammarSlotRow[] | undefined}
            t={ctx.t}
            speechSec={speech}
            showMalayalamHints={false}
          />
        </div>
      );
    case "recap":
      return (
        <TeacherDiscussionScene
          heading={v.heading}
          items={v.items}
          lang={ctx.lang}
        />
      );
  }
}
