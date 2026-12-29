"use client";

import React, { useId } from "react";
import { motion } from "framer-motion";

/**
 * Stomata-Grade 2D Botanical & Solar Vector Primitives.
 * Replaces flat `<circle>` suns and 3-point stick leaves across all NCERT Chapter 11
 * interactive labs and textbook diagram plates with cellular relief, photosphere granulation,
 * coronal prominence loops, volumetric photon beams, and translucent dicot venation.
 */

export function SculptedSunSvg({
  cx,
  cy,
  r = 34,
  intensity = 1,
  active = true,
  label,
  raysTo,
}: {
  cx: number;
  cy: number;
  r?: number;
  intensity?: number;
  active?: boolean;
  label?: string;
  /** Optional target coordinates for volumetric golden photon beams */
  raysTo?: Array<{ x: number; y: number }>;
}) {
  const uid = useId().replace(/:/g, "");
  const k = Math.max(0.15, Math.min(1.4, intensity));

  return (
    <g opacity={active ? 1 : 0.22}>
      <defs>
        <radialGradient id={`sun-corona-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFF7D1" stopOpacity="0.95" />
          <stop offset="32%" stopColor="#FBBF24" stopOpacity="0.58" />
          <stop offset="68%" stopColor="#EA580C" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#EA580C" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`sun-photo-${uid}`} cx="38%" cy="34%" r="65%">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="35%" stopColor="#FDE047" />
          <stop offset="72%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </radialGradient>
        <linearGradient id={`sun-beam-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FDE047" stopOpacity={0.34 * k} />
          <stop offset="65%" stopColor="#F59E0B" stopOpacity={0.14 * k} />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Volumetric Diagonal Photon Cones */}
      {active &&
        raysTo?.map((tgt, idx) => {
          const dx = tgt.x - cx;
          const dy = tgt.y - cy;
          const len = Math.max(1, Math.hypot(dx, dy));
          const nx = -dy / len;
          const ny = dx / len;
          const w0 = r * 0.36;
          const w1 = r * 0.85;
          const pts = [
            `${cx + nx * w0},${cy + ny * w0}`,
            `${cx - nx * w0},${cy - ny * w0}`,
            `${tgt.x - nx * w1},${tgt.y - ny * w1}`,
            `${tgt.x + nx * w1},${tgt.y + ny * w1}`,
          ].join(" ");
          return (
            <g key={idx}>
              <polygon points={pts} fill={`url(#sun-beam-${uid})`} />
              <motion.circle
                cx={0}
                cy={0}
                r={3.2}
                fill="#FEF08A"
                stroke="#D97706"
                strokeWidth="0.9"
                initial={{ x: cx + dx * 0.14, y: cy + dy * 0.14, opacity: 0 }}
                animate={{
                  x: [cx + dx * 0.14, tgt.x],
                  y: [cy + dy * 0.14, tgt.y],
                  opacity: [0, 0.95, 0.95, 0],
                }}
                transition={{
                  duration: Math.max(0.85, 1.9 / Math.max(0.5, k)),
                  delay: idx * 0.28,
                  repeat: Infinity,
                  ease: "linear",
                }}
              />
            </g>
          );
        })}

      {/* Outer Corona Halo */}
      <circle cx={cx} cy={cy} r={r * (2.0 + 0.18 * k)} fill={`url(#sun-corona-${uid})`} />

      {/* Sculpted Magnetic Prominence Loops */}
      {active &&
        [0, 52, 118, 185, 248, 304].map((deg, idx) => (
          <g key={deg} transform={`rotate(${deg} ${cx} ${cy})`}>
            <path
              d={`M ${cx + r * 0.88} ${cy - r * 0.22} Q ${cx + r * (1.28 + (idx % 2) * 0.18)} ${cy} ${cx + r * 0.88} ${cy + r * 0.22}`}
              fill="none"
              stroke={idx % 2 === 0 ? "#F97316" : "#FBBF24"}
              strokeWidth={Math.max(1.2, r * 0.08)}
              strokeLinecap="round"
              opacity={0.72}
            />
          </g>
        ))}

      {/* Granulated Photosphere Core */}
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill={`url(#sun-photo-${uid})`}
        stroke="#D97706"
        strokeWidth="1.2"
      />

      {/* Convection Granule Cells */}
      {([
        [-0.36, -0.28, 0.19],
        [0.18, -0.4, 0.16],
        [0.42, 0.08, 0.21],
        [-0.12, 0.36, 0.18],
        [-0.45, 0.18, 0.14],
        [0.05, -0.04, 0.23],
      ] as const).map(([ox, oy, or], i) => (
        <ellipse
          key={i}
          cx={cx + ox * r}
          cy={cy + oy * r}
          rx={or * r}
          ry={or * r * 0.78}
          fill={i % 2 === 0 ? "#FEF9C3" : "#F59E0B"}
          opacity={i % 2 === 0 ? 0.55 : 0.35}
        />
      ))}

      {label && (
        <text
          x={cx}
          y={cy + r + 17}
          textAnchor="middle"
          fill="#92400E"
          fontSize="10.5"
          fontWeight="800"
        >
          {label}
        </text>
      )}
    </g>
  );
}

/**
 * Anatomically sculpted serrated dicot leaf with cellular chlorophyll sheen,
 * midrib groove, primary/secondary/tertiary reticulate venation, and optional mask.
 */
export function SculptedDicotLeafSvg({
  x = 0,
  y = 0,
  scale = 1,
  rotation = 0,
  fillTop = "#1E7A46",
  fillBottom = "#14532D",
  veinColor = "#B8DF98",
  strokeColor = "#0D3B22",
}: {
  x?: number;
  y?: number;
  scale?: number;
  rotation?: number;
  fillTop?: string;
  fillBottom?: string;
  veinColor?: string;
  strokeColor?: string;
}) {
  const uid = useId().replace(/:/g, "");
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotation}) scale(${scale})`}>
      <defs>
        <linearGradient id={`leaf-lam-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={fillTop} />
          <stop offset="52%" stopColor={fillBottom} />
          <stop offset="100%" stopColor={fillTop} />
        </linearGradient>
      </defs>

      {/* Petiole stalk */}
      <path d="M-24,4 Q-8,2 8,0" fill="none" stroke="#3F6212" strokeWidth="5.5" strokeLinecap="round" />

      {/* Organic serrated blade outline */}
      <path
        d="M4,0 C24,-34 62,-56 106,-60 C118,-56 126,-62 138,-58 C154,-52 164,-56 176,-48 C194,-38 206,-40 218,-30 C236,-18 252,-12 272,0 C252,14 236,22 218,32 C202,42 188,42 174,50 C158,58 144,54 130,60 C112,64 96,56 80,54 C48,46 22,28 4,0 Z"
        fill={`url(#leaf-lam-${uid})`}
        stroke={strokeColor}
        strokeWidth="2"
      />

      {/* Glossy waxy cuticle specular ribbon */}
      <path
        d="M34,-12 C86,-42 152,-44 218,-18 C160,-28 96,-24 34,-12 Z"
        fill="#FFFFFF"
        opacity="0.16"
      />

      {/* Primary Midrib */}
      <path
        d="M6,0 Q128,-3 262,0"
        fill="none"
        stroke={veinColor}
        strokeWidth="3.4"
        strokeLinecap="round"
        opacity="0.92"
      />

      {/* Reticulate Lateral Veins (alternating pinnate) */}
      {[
        [38, -2, 68, -36, 98, -50],
        [72, -1, 108, -38, 146, -49],
        [110, -2, 148, -34, 184, -40],
        [148, -1, 184, -26, 214, -26],
        [188, -1, 218, -16, 240, -13],
        [44, 2, 76, 36, 106, 48],
        [82, 2, 118, 38, 152, 46],
        [120, 1, 156, 32, 190, 36],
        [158, 1, 190, 24, 220, 24],
        [194, 0, 222, 14, 244, 12],
      ].map(([x0, y0, x1, y1, x2, y2], idx) => (
        <path
          key={idx}
          d={`M${x0},${y0} Q${x1},${y1} ${x2},${y2}`}
          fill="none"
          stroke={veinColor}
          strokeWidth={idx % 5 < 3 ? 1.8 : 1.2}
          strokeLinecap="round"
          opacity="0.78"
        />
      ))}

      {/* Subtle cellular mesophyll highlight dots */}
      {[
        [86, -22], [126, -18], [164, -14], [100, 18], [142, 22], [182, 12],
      ].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="2.2" fill="#D9F99D" opacity="0.28" />
      ))}
    </g>
  );
}

/**
 * Rich multi-whorl aquatic Elodea/Hydrilla plant for Jan Ingenhousz's 1779 oxygen bubble experiment.
 */
export function SculptedAquaticPlantSvg({
  cx = 270,
  baseY = 232,
  sunOn = true,
}: {
  cx?: number;
  baseY?: number;
  sunOn?: boolean;
}) {
  const whorls = [
    { y: baseY - 22, span: 36 },
    { y: baseY - 46, span: 42 },
    { y: baseY - 70, span: 44 },
    { y: baseY - 94, span: 40 },
    { y: baseY - 116, span: 32 },
  ];
  return (
    <g>
      {/* Pebbled substrate */}
      {([
        [-48, 2, 14, 7], [-22, 4, 18, 8], [10, 3, 16, 7], [38, 2, 15, 7], [-4, -1, 13, 6],
      ] as const).map(([ox, oy, rx, ry], i) => (
        <ellipse
          key={i}
          cx={cx + ox}
          cy={baseY + oy}
          rx={rx}
          ry={ry}
          fill={i % 2 === 0 ? "#78716C" : "#A8A29E"}
          stroke="#44403C"
          strokeWidth="0.9"
        />
      ))}

      {/* Main curved aquatic stems */}
      <path
        d={`M${cx - 6},${baseY} Q${cx - 18},${baseY - 62} ${cx - 8},${baseY - 128}`}
        fill="none"
        stroke="#166534"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      <path
        d={`M${cx + 8},${baseY} Q${cx + 22},${baseY - 56} ${cx + 12},${baseY - 108}`}
        fill="none"
        stroke="#15803D"
        strokeWidth="3.6"
        strokeLinecap="round"
      />

      {/* Whorled translucent green leaflets */}
      {whorls.map((w, idx) => (
        <g key={idx}>
          <path
            d={`M${cx - 8},${w.y} Q${cx - w.span * 0.65},${w.y - 11} ${cx - w.span},${w.y - 3} Q${cx - w.span * 0.5},${w.y + 7} ${cx - 8},${w.y} Z`}
            fill="#16A34A"
            stroke="#14532D"
            strokeWidth="0.8"
          />
          <path
            d={`M${cx - 8},${w.y} Q${cx + w.span * 0.52},${w.y - 14} ${cx + w.span * 0.92},${w.y - 6} Q${cx + w.span * 0.44},${w.y + 5} ${cx - 8},${w.y} Z`}
            fill="#22C55E"
            stroke="#14532D"
            strokeWidth="0.8"
            opacity="0.94"
          />
          {sunOn && (
            <>
              <motion.circle
                cx={cx - w.span * 0.62 + (idx % 2) * 8}
                cy={0}
                r={3.5 + (idx % 2) * 1.1}
                fill="#FFFFFF"
                fillOpacity="0.9"
                stroke="#0284C7"
                strokeWidth="1.1"
                initial={{ y: w.y - 4, opacity: 0.95 }}
                animate={{ y: [w.y - 4, 88], opacity: [0.95, 0.95, 0] }}
                transition={{ duration: 1.8 + idx * 0.22, delay: idx * 0.28, repeat: Infinity, ease: "easeOut" }}
              />
              <motion.circle
                cx={cx + w.span * 0.56}
                cy={0}
                r={3.0}
                fill="#FFFFFF"
                fillOpacity="0.85"
                stroke="#0284C7"
                strokeWidth="1"
                initial={{ y: w.y - 6, opacity: 0.9 }}
                animate={{ y: [w.y - 6, 86], opacity: [0.9, 0.9, 0] }}
                transition={{ duration: 1.6 + idx * 0.2, delay: idx * 0.4 + 0.3, repeat: Infinity, ease: "easeOut" }}
              />
            </>
          )}
        </g>
      ))}
    </g>
  );
}
