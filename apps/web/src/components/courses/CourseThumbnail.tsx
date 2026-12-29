"use client";
import { Glyph } from "@/components/ui/EduxIcons";

import React from "react";

export function CourseThumbnail({
  title,
  subjectCode,
  curriculumCode,
  grade,
  language,
  compact = false,
  eduzereStyle = false,
}: {
  title: string;
  subjectCode: string;
  curriculumCode: string;
  grade: number;
  language?: string;
  compact?: boolean;
  eduzereStyle?: boolean;
}) {
  const t = `${title} ${subjectCode}`.toLowerCase();

  let bg = "#09090B";
  let accent = "#10B981";
  let secondary = "#34D399";
  let iconClass = "bi-book-fill";
  let motif: "fractions" | "geometry" | "numbers" | "water" | "plants" | "general" = "general";

  if (/(fraction|decimal|ഭിന്ന)/.test(t)) {
    bg = "#0F172A";
    accent = "#F59E0B";
    secondary = "#FDE68A";
    iconClass = "bi-calculator-fill";
    motif = "fractions";
  } else if (/(geometry|area|perimeter|solid|3d|ജ്യാമിത)/.test(t)) {
    bg = "#18181B";
    accent = "#6366F1";
    secondary = "#A5B4FC";
    iconClass = "bi-compass-fill";
    motif = "geometry";
  } else if (/(factor|multiple|prime|number|math)/.test(t)) {
    bg = "#111827";
    accent = "#EC4899";
    secondary = "#F9A8D4";
    iconClass = "bi-123";
    motif = "numbers";
  } else if (/(water|science|cbse-sci)/.test(t)) {
    bg = "#042F2E";
    accent = "#14B8A6";
    secondary = "#99F6E4";
    iconClass = "bi-droplet-fill";
    motif = "water";
  } else if (/(plant|photo|bsci|kerala)/.test(t)) {
    bg = "#052E16";
    accent = "#22C55E";
    secondary = "#86EFAC";
    iconClass = "bi-tree-fill";
    motif = "plants";
  }

  const categoryPill = subjectCode.includes("MATH")
    ? language === "ml"
      ? "Malayalam Maths"
      : "Mathematics"
    : language === "ml"
    ? "School tuition"
    : "Science";

  return (
    <div
      className={`relative w-full overflow-hidden ${
        eduzereStyle ? "border-b border-[#0F172A]/[0.08]" : "border-b-2 border-zinc-950"
      } ${compact ? "h-32" : "h-40"}`}
      style={{
        background: eduzereStyle
          ? `radial-gradient(circle at 75% 25%, ${accent}44 0%, transparent 52%), linear-gradient(135deg, ${bg} 0%, #1B184B 100%)`
          : bg,
      }}
    >
      {/* Brutalist dot-grid backdrop */}
      <svg
        viewBox="0 0 360 150"
        className="absolute inset-0 h-full w-full opacity-95"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <pattern id={`grid-${motif}-${grade}`} width="20" height="20" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1" fill="rgba(255,255,255,0.14)" />
          </pattern>
        </defs>
        <rect width="360" height="150" fill={`url(#grid-${motif}-${grade})`} />

        {motif === "fractions" && (
          <g transform="translate(155 24)">
            <rect x="0" y="0" width="175" height="24" rx="6" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.25)" />
            <rect x="0" y="0" width="88" height="24" rx="6" fill={accent} />
            <rect x="0" y="34" width="175" height="24" rx="6" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.25)" />
            <rect x="0" y="34" width="42" height="24" rx="5" fill={secondary} />
            <rect x="46" y="34" width="42" height="24" rx="5" fill={secondary} />
            <rect x="0" y="68" width="175" height="24" rx="6" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.25)" />
            {[0, 22, 44, 66].map((x) => (
              <rect key={x} x={x} y="68" width="19" height="24" rx="4" fill="#38BDF8" />
            ))}
            <line x1="88" y1="-6" x2="88" y2="100" stroke="#FFFFFF" strokeWidth="2" strokeDasharray="4 3" />
          </g>
        )}

        {motif === "geometry" && (
          <g transform="translate(190 18)" stroke={secondary} strokeWidth="2" fill="none">
            <polygon points="45,10 105,30 105,88 45,108 -15,88 -15,30" fill="rgba(99,102,241,0.25)" />
            <polyline points="-15,30 45,50 105,30" />
            <line x1="45" y1="50" x2="45" y2="108" />
            <circle cx="128" cy="76" r="24" fill="rgba(16,185,129,0.28)" stroke="#34D399" />
            <polygon points="128,16 106,52 150,52" fill="rgba(245,158,11,0.32)" stroke="#FBBF24" />
          </g>
        )}

        {motif === "numbers" && (
          <g transform="translate(168 22)" fontFamily="monospace" fontWeight="700">
            {[
              { x: 0, y: 0, n: "2", hi: true },
              { x: 42, y: 0, n: "3", hi: true },
              { x: 84, y: 0, n: "4", hi: false },
              { x: 126, y: 0, n: "5", hi: true },
              { x: 0, y: 42, n: "6", hi: false },
              { x: 42, y: 42, n: "7", hi: true },
              { x: 84, y: 42, n: "11", hi: true },
              { x: 126, y: 42, n: "12", hi: false },
            ].map((cell) => (
              <g key={cell.n} transform={`translate(${cell.x} ${cell.y})`}>
                <rect
                  width="34"
                  height="34"
                  rx="7"
                  fill={cell.hi ? accent : "rgba(255,255,255,0.10)"}
                />
                <text x="17" y="22" textAnchor="middle" fill="#FFFFFF" fontSize="14">
                  {cell.n}
                </text>
              </g>
            ))}
          </g>
        )}

        {motif === "water" && (
          <g>
            <circle cx="295" cy="36" r="18" fill="#FBBF24" />
            <path d="M0 112 Q90 88 180 110 T360 102 L360 150 L0 150 Z" fill="rgba(20,184,166,0.45)" />
            <path d="M0 124 Q90 105 180 124 T360 118 L360 150 L0 150 Z" fill="rgba(56,189,248,0.55)" />
            <ellipse cx="220" cy="48" rx="36" ry="15" fill="rgba(255,255,255,0.85)" />
          </g>
        )}

        {motif === "plants" && (
          <g transform="translate(215 16)">
            <circle cx="95" cy="22" r="16" fill="#FACC15" />
            <path d="M15 95 C25 35 85 20 115 45 C95 85 55 105 15 95 Z" fill={accent} opacity="0.85" />
            <path d="M15 95 Q62 66 108 48" stroke="#FFFFFF" strokeWidth="2.5" fill="none" />
          </g>
        )}
      </svg>

      {/* Overlay Tags */}
      <div className="relative z-10 flex h-full flex-col justify-between p-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-black/45 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-md">
            {eduzereStyle
              ? categoryPill
              : `${curriculumCode === "KERALA_STATE" ? "Kerala SCERT" : "CBSE"} · Class ${grade}`}
          </span>
          {language === "ml" && (
            <span className="rounded-full bg-emerald-400 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-950">
              SCERT
            </span>
          )}
        </div>
        {!eduzereStyle && (
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-white/25 bg-black/45 text-lg text-white backdrop-blur-sm"
            >
              <Glyph name={iconClass} className="inline-block h-4 w-4" style={{ color: secondary }}  />
            </span>
            <span className="rounded-md bg-white/15 px-2 py-0.5 font-mono text-[11px] font-medium text-white/90 backdrop-blur-sm">
              Interactive Video · 2D/3D
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
