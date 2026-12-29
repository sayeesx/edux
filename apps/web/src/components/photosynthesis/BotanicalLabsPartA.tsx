"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Droplets,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Sun,
  Wind,
} from "@/components/ui/EduxIcons";
import { emitStudentInteraction, useLessonDirector } from "@/components/cinema/lessonDirector";
import { useReducedMotion } from "@/components/cinema/useReducedMotion";
import {
  AbsorptionActionSpectraChart,
  computePigmentValues,
} from "./NcertScientificCharts";
import { SculptedSunSvg, SculptedDicotLeafSvg } from "./BotanicalArtPrimitives";

/* ============================================================================
 * CHAPTER 02: FOLLOW ONE WATER MOLECULE — 8-STAGE ANATOMICAL CUTAWAY LAB
 * ============================================================================ */
const WATER_STAGES = [
  {
    id: "soil_water",
    step: 1,
    title: "1. Water in the Soil",
    mechanism: "Water Potential Gradient",
    x: 112,
    y: 378,
    summary: "Thin films of water surround mineral soil particles at higher water potential than inside root cells.",
  },
  {
    id: "root_hairs",
    step: 2,
    title: "2. Root Hairs Absorb Water",
    mechanism: "Osmosis",
    x: 196,
    y: 356,
    summary: "Microscopic tubular root hairs multiply surface area; water enters passively by osmosis across the selectively permeable membrane.",
  },
  {
    id: "root_cortex",
    step: 3,
    title: "3. Entering Root Tissues",
    mechanism: "Cortex & Endodermis",
    x: 266,
    y: 332,
    summary: "Water travels through root cortex cell walls and cytoplasm, filtered by the endodermis into the central vascular cylinder.",
  },
  {
    id: "xylem_entry",
    step: 4,
    title: "4. Entering Xylem Vessels",
    mechanism: "Vascular Loading",
    x: 298,
    y: 288,
    summary: "Water enters hollow, dead, lignified xylem vessels—continuous microscopic pipes spanning root to leaf.",
  },
  {
    id: "stem_xylem",
    step: 5,
    title: "5. Rising Up the Stem",
    mechanism: "Cohesion–Tension",
    x: 298,
    y: 204,
    summary: "Hydrogen bonds link water molecules together (cohesion) and to xylem walls (adhesion), lifting an unbroken column upward.",
  },
  {
    id: "leaf_veins",
    step: 6,
    title: "6. Branching Into Leaf Veins",
    mechanism: "Petiole & Midrib Xylem",
    x: 392,
    y: 132,
    summary: "Xylem branches into the petiole, midrib, and fine leaf veins so every photosynthetic cell sits microns from fresh water.",
  },
  {
    id: "leaf_mesophyll",
    step: 7,
    title: "7. Reaching Leaf Tissues",
    mechanism: "Chloroplasts & Cell Walls",
    x: 470,
    y: 112,
    summary: "A small fraction supplies electrons for photosynthesis; most saturates moist mesophyll cell walls facing internal air spaces.",
  },
  {
    id: "transpiration",
    step: 8,
    title: "8. Transpiration Pull",
    mechanism: "Stomatal Evaporation",
    x: 525,
    y: 52,
    summary: "Water evaporates into leaf air spaces and diffuses out open stomata, creating the negative tension pulling the entire column upward.",
  },
] as const;

export function WaterTransportPathwayLab({
  highlightedId,
}: {
  highlightedId?: string | null;
}) {
  const director = useLessonDirector();
  const reduced = useReducedMotion();
  const [stageIdx, setStageIdx] = useState(0);
  const [playing, setPlaying] = useState(!reduced);

  useEffect(() => {
    if (!highlightedId) return;
    const found = WATER_STAGES.findIndex((s) => s.id === highlightedId);
    if (found >= 0) setStageIdx(found);
  }, [highlightedId]);

  useEffect(() => {
    if (!playing || reduced) return;
    const id = setInterval(() => {
      setStageIdx((prev) => (prev + 1) % WATER_STAGES.length);
    }, 2800);
    return () => clearInterval(id);
  }, [playing, reduced]);

  const active = WATER_STAGES[stageIdx] ?? WATER_STAGES[0];

  const selectStage = (idx: number) => {
    setStageIdx(idx);
    setPlaying(false);
    const st = WATER_STAGES[idx];
    if (st) {
      emitStudentInteraction(director, {
        kind: "diagram_hotspot",
        label: st.title,
        detail: `${st.mechanism}: ${st.summary}`,
        teacherReaction: `${st.mechanism} — ${st.summary}`,
        mood: "curious",
      });
    }
  };

  return (
    <div
      data-testid="water-transport-lab"
      className="grid h-full gap-4 rounded-2xl border border-[#E6E3DC] bg-[#F4F3F0] p-4 lg:grid-cols-12"
    >
      {/* Left Interactive Cutaway Botanical Plate */}
      <div className="relative flex flex-col overflow-hidden rounded-xl border border-[#CFE0D6] bg-gradient-to-b from-[#E7F4FA] via-[#F2F9F4] to-[#4A3222] lg:col-span-8">
        <div className="flex items-center justify-between gap-2 border-b border-[#CFE0D6]/80 bg-white/85 px-3.5 py-2 backdrop-blur-sm">
          <div className="flex items-center gap-2 text-xs font-bold text-[#143326]">
            <Droplets className="h-4 w-4 text-[#0284C7]" />
            <span>Follow One Water Molecule (H₂O) · Soil to Transpiration</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="inline-flex items-center gap-1 rounded-lg border border-[#C7D8CE] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#143326] hover:bg-[#EEF6F1]"
            >
              {playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              {playing ? "Pause Flow" : "Play Journey"}
            </button>
            <button
              type="button"
              onClick={() => selectStage(0)}
              aria-label="Restart water journey"
              className="inline-flex items-center rounded-lg border border-[#C7D8CE] bg-white p-1 text-[#143326] hover:bg-[#EEF6F1]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <svg viewBox="0 0 600 420" className="h-full w-full flex-1">
          <defs>
            <linearGradient id="wt-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#DBEAFE" />
              <stop offset="65%" stopColor="#ECFEFF" />
              <stop offset="100%" stopColor="#F0FDF4" />
            </linearGradient>
            <linearGradient id="wt-soil" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#5C3D28" />
              <stop offset="100%" stopColor="#2D1C12" />
            </linearGradient>
            <linearGradient id="wt-xylem" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#0369A1" />
              <stop offset="100%" stopColor="#38BDF8" />
            </linearGradient>
          </defs>

          {/* Sky & Soil Split + Sculpted 3D-style Sun driving Transpiration */}
          <rect x="0" y="0" width="600" height="292" fill="url(#wt-sky)" />
          <SculptedSunSvg
            cx={88}
            cy={58}
            r={30}
            intensity={1.15}
            active={true}
            label="Solar Heat"
            raysTo={[
              { x: 420, y: 118 },
              { x: 488, y: 108 },
            ]}
          />
          <rect x="0" y="292" width="600" height="128" fill="url(#wt-soil)" />
          <path d="M0 292 Q150 284 300 292 T600 290 L600 302 L0 302 Z" fill="#3F6212" opacity="0.72" />

          {/* Soil Particles & Interstitial Water Films */}
          {[
            [68, 340], [104, 372], [148, 355], [182, 390], [82, 394],
            [405, 344], [462, 376], [516, 348], [362, 385],
          ].map(([cx, cy], i) => (
            <g key={i}>
              <circle cx={cx} cy={cy} r={14} fill="#38BDF8" opacity="0.22" />
              <ellipse cx={cx} cy={cy} rx={10} ry={7} fill="#785238" />
            </g>
          ))}

          {/* Root System Cutaway */}
          <path
            d="M276 292 C272 332 252 365 215 388 L230 396 C265 375 288 345 298 318 C312 348 345 374 395 392 L404 380 C355 362 325 335 320 292 Z"
            fill="#D6B588"
            stroke="#9A7B52"
            strokeWidth="2"
          />
          {/* Root Hairs reaching into soil water */}
          <path d="M242 350 Q210 356 178 362" fill="none" stroke="#F5E6CA" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M225 368 Q192 378 160 382" fill="none" stroke="#F5E6CA" strokeWidth="4" strokeLinecap="round" />
          <path d="M262 328 Q228 328 198 334" fill="none" stroke="#F5E6CA" strokeWidth="4" strokeLinecap="round" />

          {/* Herbaceous Cutaway Stem */}
          <path
            d="M274 294 L274 128 Q274 114 298 114 Q322 114 322 128 L322 294 Z"
            fill="#2E7D32"
            stroke="#1B5E20"
            strokeWidth="2"
          />
          {/* Cutaway Inner Stem Window revealing Xylem Vessels */}
          <rect x="286" y="130" width="24" height="196" rx="6" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.5" />
          {/* Continuous Xylem Conduits */}
          <path
            d="M196 356 Q256 346 298 312 L298 148 Q312 138 392 132 L470 112"
            fill="none"
            stroke="url(#wt-xylem)"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <path
            d="M196 356 Q256 346 298 312 L298 148 Q312 138 392 132 L470 112"
            fill="none"
            stroke="#BAE6FD"
            strokeWidth="2.5"
            strokeDasharray="8 10"
          >
            {!reduced && playing && (
              <animate attributeName="stroke-dashoffset" from="36" to="0" dur="1.4s" repeatCount="indefinite" />
            )}
          </path>

          {/* Left Balancing Leaf */}
          <path
            d="M276 190 C215 170 155 178 122 212 C168 232 228 228 276 202 Z"
            fill="#15803D"
            stroke="#14532D"
            strokeWidth="2"
          />
          <path d="M276 196 Q205 198 134 210" fill="none" stroke="#86EFAC" strokeWidth="2.5" />

          {/* Hero Right Cutaway Leaf */}
          <path
            d="M320 148 C375 95 470 84 548 106 C512 162 426 178 320 158 Z"
            fill="#16A34A"
            stroke="#14532D"
            strokeWidth="2.5"
          />
          {/* Branching Leaf Veins carrying blue water */}
          <path d="M320 152 Q418 128 532 108" fill="none" stroke="#38BDF8" strokeWidth="4" strokeLinecap="round" />
          <path d="M385 135 L438 104 M412 128 L466 138 M454 119 L498 98" fill="none" stroke="#7DD3FC" strokeWidth="2" />

          {/* Transpiration Vapour Rising From Leaf Stomata */}
          <g stroke="#0284C7" strokeWidth="2.2" fill="none" strokeDasharray="5 5" opacity="0.85">
            <path d="M476 96 Q492 66 516 42" />
            <path d="M510 100 Q530 70 546 46" />
            <path d="M442 104 Q456 76 476 52" />
          </g>
          <text x="456" y="34" fill="#0369A1" fontSize="11.5" fontWeight="700">
            Transpiration (H₂O vapour ↑)
          </text>

          {/* Interactive 8 Station Hotspots */}
          {WATER_STAGES.map((st, idx) => {
            const isCurrent = idx === stageIdx;
            const visited = idx < stageIdx;
            return (
              <g
                key={st.id}
                role="button"
                tabIndex={0}
                aria-label={st.title}
                onClick={() => selectStage(idx)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") selectStage(idx);
                }}
                className="cursor-pointer"
              >
                {isCurrent && (
                  <circle cx={st.x} cy={st.y} r="18" fill="#0EA5E9" opacity="0.28">
                    {!reduced && (
                      <animate attributeName="r" values="14;22;14" dur="1.6s" repeatCount="indefinite" />
                    )}
                  </circle>
                )}
                <circle
                  cx={st.x}
                  cy={st.y}
                  r={isCurrent ? 11 : 8}
                  fill={isCurrent ? "#0284C7" : visited ? "#0F766E" : "#FFFFFF"}
                  stroke={isCurrent ? "#FDE047" : "#0369A1"}
                  strokeWidth={isCurrent ? 3 : 2}
                />
                <text
                  x={st.x}
                  y={st.y + 3.5}
                  textAnchor="middle"
                  fill={isCurrent || visited ? "#FFFFFF" : "#0369A1"}
                  fontSize="9.5"
                  fontWeight="800"
                >
                  {st.step}
                </text>
              </g>
            );
          })}

          {/* Tracked Individual H2O Molecule Badge */}
          <g transform={`translate(${active.x}, ${active.y - 24})`}>
            <rect x="-34" y="-13" width="68" height="22" rx="11" fill="#0F172A" />
            <text x="0" y="2" textAnchor="middle" fill="#38BDF8" fontSize="10.5" fontWeight="800">
              H₂O · #{active.step}
            </text>
          </g>
        </svg>
      </div>

      {/* Right Stage Inspector & 8-Step Selector */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#E6E3DC] bg-white p-4 lg:col-span-4">
        <div className="space-y-2.5">
          <span className="inline-flex items-center rounded-full bg-[#E0F2FE] px-2.5 py-0.5 text-[11px] font-bold text-[#0369A1]">
            {active.mechanism}
          </span>
          <h3 className="text-base font-bold text-[#1B1A18]">{active.title}</h3>
          <p className="text-xs leading-relaxed text-[#3F4A44]">{active.summary}</p>
        </div>

        <div className="space-y-1.5">
          <div className="text-[11px] font-medium text-[#6B7A72]">
            Click any station along the water pathway
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {WATER_STAGES.map((st, idx) => (
              <button
                key={st.id}
                type="button"
                onClick={() => selectStage(idx)}
                className={`rounded-lg border px-2 py-1.5 text-left text-[11px] font-semibold transition-colors ${
                  idx === stageIdx
                    ? "border-[#0284C7] bg-[#0284C7] text-white"
                    : "border-[#E6E3DC] bg-[#F4F3F0] text-[#1D3228] hover:border-[#0284C7]"
                }`}
              >
                {st.title}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * CHAPTER 03: INSIDE THE LEAF — 11-STRUCTURE HISTOLOGICAL CROSS-SECTION LAB
 * ============================================================================ */
interface LeafLayerInfo {
  id: string;
  label: string;
  category: "Dermal" | "Mesophyll" | "Vascular" | "Gas Exchange";
  summary: string;
  adaptation: string;
}

const LEAF_STRUCTURES: LeafLayerInfo[] = [
  {
    id: "cuticle",
    label: "Waxy Cuticle",
    category: "Dermal",
    summary: "Transparent waterproof lipid coating covering the upper leaf surface.",
    adaptation: "Prevents uncontrolled evaporation while allowing sunlight to enter freely.",
  },
  {
    id: "upper_epidermis",
    label: "Upper Epidermis",
    category: "Dermal",
    summary: "Single layer of tightly interlocked, clear, brick-like protective cells.",
    adaptation: "Lacks chloroplasts so photons pass directly into the palisade cells beneath.",
  },
  {
    id: "palisade_mesophyll",
    label: "Palisade Mesophyll",
    category: "Mesophyll",
    summary: "Tall, tightly packed vertical cells loaded with chloroplasts.",
    adaptation: "Primary engine of photosynthesis—chloroplasts stream along cell edges to capture top-down light.",
  },
  {
    id: "spongy_mesophyll",
    label: "Spongy Mesophyll",
    category: "Mesophyll",
    summary: "Loosely arranged rounded photosynthetic cells beneath the palisade layer.",
    adaptation: "Creates large wet cell-surface area for absorbing CO₂ from internal air spaces.",
  },
  {
    id: "air_spaces",
    label: "Air Spaces",
    category: "Gas Exchange",
    summary: "Interconnecting gas channels surrounding spongy mesophyll cells.",
    adaptation: "Connect lower stomata straight to mesophyll surfaces for rapid CO₂ and O₂ diffusion.",
  },
  {
    id: "vein",
    label: "Vein (Vascular Bundle)",
    category: "Vascular",
    summary: "Protective bundle sheath collar enclosing the leaf's xylem and phloem.",
    adaptation: "Supports the thin leaf blade structurally and regulates transport into surrounding cells.",
  },
  {
    id: "xylem",
    label: "Xylem",
    category: "Vascular",
    summary: "Thick-walled hollow vessels located on the upper (adaxial) side of the vein.",
    adaptation: "Delivers water and dissolved mineral ions continuously upward from roots.",
  },
  {
    id: "phloem",
    label: "Phloem",
    category: "Vascular",
    summary: "Living sieve tubes located on the lower (abaxial) side of the vein.",
    adaptation: "Exports newly synthesized sucrose from leaf cells to stems, roots, and fruits.",
  },
  {
    id: "lower_epidermis",
    label: "Lower Epidermis",
    category: "Dermal",
    summary: "Shaded underside protective cell layer studded with microscopic pores.",
    adaptation: "Keeping most stomata on the cooler lower side limits excessive midday water loss.",
  },
  {
    id: "guard_cells",
    label: "Guard Cells",
    category: "Gas Exchange",
    summary: "Paired kidney-shaped chloroplast-containing epidermal cells framing each stoma.",
    adaptation: "Swell with water (turgid) to bow open the pore; lose water (flaccid) to seal it shut.",
  },
  {
    id: "stomata",
    label: "Stomata",
    category: "Gas Exchange",
    summary: "Adjustable microscopic openings connecting internal leaf air spaces to outside air.",
    adaptation: "Admit CO₂ for the Calvin cycle while releasing O₂ and transpirational water vapour.",
  },
];

export function LeafCrossSectionLab({
  highlightedId,
}: {
  highlightedId?: string | null;
}) {
  const director = useLessonDirector();
  const [selectedId, setSelectedId] = useState<string>("palisade_mesophyll");

  useEffect(() => {
    if (highlightedId && LEAF_STRUCTURES.some((s) => s.id === highlightedId)) {
      setSelectedId(highlightedId);
    }
  }, [highlightedId]);

  const active = LEAF_STRUCTURES.find((s) => s.id === selectedId) ?? LEAF_STRUCTURES[2]!;

  const pick = (id: string) => {
    setSelectedId(id);
    const info = LEAF_STRUCTURES.find((s) => s.id === id);
    if (info) {
      emitStudentInteraction(director, {
        kind: "diagram_hotspot",
        label: info.label,
        detail: `${info.summary} ${info.adaptation}`,
        teacherReaction: `${info.label}: ${info.adaptation}`,
        mood: "guiding",
      });
    }
  };

  // Exact percentage coordinates matching /images/photosynthesis/leaf-cross-section-plate.jpg
  const HOTSPOTS: Array<{ id: string; num: number; x: number; y: number }> = [
    { id: "cuticle", num: 1, x: 46, y: 17 },
    { id: "upper_epidermis", num: 2, x: 31, y: 28 },
    { id: "palisade_mesophyll", num: 3, x: 29, y: 40 },
    { id: "spongy_mesophyll", num: 4, x: 28, y: 63 },
    { id: "air_spaces", num: 5, x: 64, y: 67 },
    { id: "vein", num: 6, x: 56, y: 54 },
    { id: "xylem", num: 7, x: 48, y: 47 },
    { id: "phloem", num: 8, x: 47, y: 60 },
    { id: "lower_epidermis", num: 9, x: 24, y: 78 },
    { id: "guard_cells", num: 10, x: 62, y: 84 },
    { id: "stomata", num: 11, x: 34, y: 81 },
  ];

  return (
    <div
      data-testid="leaf-cross-section-lab"
      className="grid h-full gap-4 rounded-2xl border border-[#E6E3DC] bg-[#F7F6F2] p-4 lg:grid-cols-12"
    >
      <div className="flex flex-col overflow-hidden rounded-xl border border-[#E6E3DC] bg-[#FEFDFB] lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E3DC] bg-[#FEFDFB] px-3.5 py-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#1B1A18]">
            <Layers className="h-4 w-4 text-[#035D44]" />
            <span>Dicot Leaf Histological Cutaway · 11 Interactive Structures</span>
          </div>
          <span className="rounded-md bg-[#EFF6F2] px-2 py-0.5 text-[10.5px] font-semibold text-[#035D44]">
            Click any numbered pin
          </span>
        </div>

        <div className="relative flex-1 overflow-hidden bg-[#F7F6F2]">
          <img
            src="/images/photosynthesis/leaf-cross-section-plate.jpg"
            alt="3D histological cutaway cross-section of a dicot leaf"
            className="h-full w-full object-contain"
          />
          {HOTSPOTS.map((hs) => {
            const isSel = selectedId === hs.id;
            const label = LEAF_STRUCTURES.find((s) => s.id === hs.id)?.label ?? hs.id;
            return (
              <button
                key={hs.id}
                type="button"
                aria-label={`${hs.num}. ${label}`}
                onClick={() => pick(hs.id)}
                style={{ left: `${hs.x}%`, top: `${hs.y}%` }}
                className={`absolute flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 font-mono text-[11px] font-semibold shadow-sm transition-colors ${
                  isSel
                    ? "z-20 scale-115 border-[#C5E000] bg-[#035D44] text-white ring-4 ring-[#035D44]/25"
                    : "z-10 border-white bg-[#1B1A18]/85 text-white hover:bg-[#035D44]"
                }`}
              >
                {hs.num}
              </button>
            );
          })}
        </div>
      </div>

      {/* Right Interactive Structure Directory (All 11 Structures) */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#E6E3DC] bg-[#FEFDFB] p-4 lg:col-span-4">
        <div className="space-y-2">
          <span className="inline-flex rounded-md bg-[#EFF6F2] px-2.5 py-0.5 text-[11px] font-bold text-[#035D44]">
            {active.category}
          </span>
          <h3 className="text-base font-bold text-[#1B1A18]">{active.label}</h3>
          <p className="text-xs leading-relaxed text-[#4A4842]">{active.summary}</p>
          <div className="rounded-lg border border-[#C8DDD4] bg-[#EFF6F2] p-2.5 text-[11.5px] leading-snug text-[#1B1A18]">
            <strong>Biological Function:</strong> {active.adaptation}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-[11px] font-medium text-[#6B6860]">
            All 11 Anatomical Structures
          </div>
          <div className="flex flex-wrap gap-1.5">
            {LEAF_STRUCTURES.map((st, idx) => (
              <button
                key={st.id}
                type="button"
                onClick={() => pick(st.id)}
                className={`rounded-md border px-2 py-1 text-[10.5px] font-semibold transition-colors ${
                  selectedId === st.id
                    ? "border-[#035D44] bg-[#035D44] text-white"
                    : "border-[#E6E3DC] bg-[#F7F6F2] text-[#1B1A18] hover:border-[#035D44]"
                }`}
              >
                {idx + 1}. {st.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * CHAPTER 05: SUNLIGHT CAPTURE & PIGMENT ABSORPTION SPECTRUM SIMULATOR
 * Based on OpenStax Biology 2e Fig. 8.12 spectrophotometric profiles
 * ============================================================================ */
function wavelengthToHex(nm: number): string {
  if (nm < 440) return "#6D28D9";
  if (nm < 485) return "#2563EB";
  if (nm < 510) return "#0891B2";
  if (nm < 565) return "#16A34A";
  if (nm < 595) return "#CA8A04";
  if (nm < 625) return "#EA580C";
  return "#DC2626";
}

function pigmentAbsorption(nm: number) {
  // Gaussian mixture approximating published Chl a, Chl b, and Carotenoid spectra (0..1)
  const g = (x: number, mu: number, sig: number) => Math.exp(-0.5 * Math.pow((x - mu) / sig, 2));
  const chlA = Math.min(1, 0.94 * g(nm, 430, 20) + 0.86 * g(nm, 662, 18) + 0.08 * g(nm, 615, 22));
  const chlB = Math.min(1, 0.96 * g(nm, 453, 22) + 0.62 * g(nm, 642, 18));
  const carot = Math.min(1, 0.72 * g(nm, 450, 26) + 0.64 * g(nm, 482, 22));
  const combinedAbs = Math.min(0.95, Math.max(chlA, chlB * 0.92, carot * 0.75));
  const remaining = Math.max(0.05, 1 - combinedAbs);
  const reflected = remaining * 0.56;
  const transmitted = remaining * 0.44;
  return { chlA, chlB, carot, absorbed: combinedAbs, reflected, transmitted };
}

export function SunlightAbsorptionLab() {
  const [mode, setMode] = useState<"white" | "mono">("mono");
  const [wavelength, setWavelength] = useState<number>(665);

  const metrics = useMemo(() => pigmentAbsorption(wavelength), [wavelength]);
  const chartVals = useMemo(() => computePigmentValues(wavelength), [wavelength]);
  const beamColor = mode === "white" ? "#EAB308" : wavelengthToHex(wavelength);

  return (
    <div
      data-testid="sunlight-absorption-lab"
      className="grid h-full gap-4 rounded-2xl border border-[#E6E3DC] bg-[#F7F6F2] p-4 text-[#1B1A18] lg:grid-cols-12"
    >
      {/* Left: Optical Leaf Interaction + Recharts NCERT Fig. 11.3a/b/c */}
      <div className="flex flex-col gap-3 lg:col-span-8">
        <div className="rounded-xl border border-[#E6E3DC] bg-[#FEFDFB] p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[#1B1A18]">
              <Sun className="h-4 w-4 text-[#035D44]" />
              <span>Section 11.4 · Light Absorption, Reflection &amp; Transmission</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: "White Sun", action: () => setMode("white"), active: mode === "white" },
                { label: "Blue 430 nm", action: () => { setMode("mono"); setWavelength(430); }, active: mode === "mono" && wavelength === 430 },
                { label: "Green 545 nm", action: () => { setMode("mono"); setWavelength(545); }, active: mode === "mono" && wavelength === 545 },
                { label: "Red 665 nm", action: () => { setMode("mono"); setWavelength(665); }, active: mode === "mono" && wavelength === 665 },
              ].map((b) => (
                <button
                  key={b.label}
                  type="button"
                  onClick={b.action}
                  className={`rounded-md border px-2.5 py-1 text-[10.5px] font-semibold transition-colors ${
                    b.active
                      ? "border-[#035D44] bg-[#035D44] text-white"
                      : "border-[#E6E3DC] bg-[#F7F6F2] text-[#1B1A18] hover:bg-[#ECEAE3]"
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          <svg viewBox="0 0 600 130" className="w-full rounded-lg border border-[#E6E3DC] bg-[#F7F6F2]">
            {mode === "white" ? (
              <g>
                <line x1="70" y1="8" x2="262" y2="62" stroke="#2563EB" strokeWidth="5" opacity="0.85" />
                <line x1="80" y1="8" x2="274" y2="62" stroke="#16A34A" strokeWidth="5" opacity="0.85" />
                <line x1="90" y1="8" x2="286" y2="62" stroke="#DC2626" strokeWidth="5" opacity="0.85" />
                <text x="16" y="24" fill="#1B1A18" fontSize="11" fontWeight="700">White Sunlight</text>
              </g>
            ) : (
              <g>
                <line x1="74" y1="10" x2="274" y2="64" stroke={beamColor} strokeWidth="10" opacity="0.92" />
                <text x="16" y="26" fill={beamColor} fontSize="11.5" fontWeight="800">{wavelength} nm Beam</text>
              </g>
            )}
            <SculptedDicotLeafSvg
              x={160}
              y={66}
              scale={1.0}
              fillTop="#0B7A57"
              fillBottom="#035D44"
              veinColor="#BFE3B4"
              strokeColor="#024936"
            />
            <ellipse cx="278" cy="67" rx="52" ry="9" fill={mode === "white" ? "#C5E000" : beamColor} opacity={mode === "white" ? 0.85 : metrics.absorbed * 0.9} />
            <text x="278" y="70" textAnchor="middle" fill="#1B1A18" fontSize="9.5" fontWeight="800">
              ABSORBED ({Math.round((mode === "white" ? 0.78 : metrics.absorbed) * 100)}%)
            </text>
            <line x1="286" y1="58" x2="465" y2="14" stroke={mode === "white" ? "#16A34A" : beamColor} strokeWidth={mode === "white" ? 7 : Math.max(2, metrics.reflected * 14)} opacity={mode === "white" ? 0.92 : Math.max(0.25, metrics.reflected * 1.35)} />
            <text x="392" y="16" fill="#035D44" fontSize="10.5" fontWeight="700">
              Reflected ({Math.round((mode === "white" ? 0.13 : metrics.reflected) * 100)}%) → Eyes
            </text>
            <line x1="292" y1="76" x2="462" y2="118" stroke={mode === "white" ? "#22C55E" : beamColor} strokeWidth={mode === "white" ? 4.5 : Math.max(1.5, metrics.transmitted * 12)} opacity={mode === "white" ? 0.78 : Math.max(0.2, metrics.transmitted * 1.3)} />
            <text x="392" y="121" fill="#4A4842" fontSize="10" fontWeight="700">
              Transmitted ({Math.round((mode === "white" ? 0.09 : metrics.transmitted) * 100)}%)
            </text>
          </svg>
        </div>

        {/* Real Recharts NCERT Figure 11.3a, 11.3b, 11.3c */}
        <AbsorptionActionSpectraChart
          selectedNm={mode === "mono" ? wavelength : undefined}
          onSelectNm={(nm) => {
            setMode("mono");
            setWavelength(nm);
          }}
        />
      </div>

      {/* Right Interactive Wavelength Controls & Real Chromatography Strip */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#E6E3DC] bg-[#FEFDFB] p-4 lg:col-span-4">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-[#035D44]">
            <Sun className="h-4 w-4 text-[#035D44]" />
            <span>Inspect Wavelength ({wavelength} nm)</span>
          </div>
          <label className="block space-y-1.5 text-xs">
            <div className="flex justify-between font-semibold">
              <span>Visible Spectrum</span>
              <span className="font-mono font-bold text-[#035D44]">{wavelength} nm</span>
            </div>
            <input
              type="range"
              min={400}
              max={700}
              step={5}
              value={wavelength}
              aria-label="Test light wavelength in nanometers"
              aria-valuetext={`${wavelength} nanometers`}
              onChange={(e) => {
                setMode("mono");
                setWavelength(Number(e.target.value));
              }}
              className="w-full accent-[#035D44]"
            />
          </label>

          <div className="space-y-1.5 rounded-xl border border-[#E6E3DC] bg-[#F7F6F2] p-3 text-xs">
            <div className="flex justify-between">
              <span className="text-[#4A4842]">Chlorophyll a (Blue-green):</span>
              <span className="font-mono font-bold text-[#035D44]">{chartVals.chlA}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#4A4842]">Chlorophyll b (Yellow-green):</span>
              <span className="font-mono font-bold text-[#65A30D]">{chartVals.chlB}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#4A4842]">Carotenoids (Yellow-orange):</span>
              <span className="font-mono font-bold text-[#D97706]">{chartVals.carotenoids}%</span>
            </div>
            <div className="flex justify-between border-t border-[#E6E3DC] pt-1.5">
              <span className="font-semibold text-[#1B1A18]">Action (O₂ Release):</span>
              <span className="font-mono font-bold text-[#035D44]">{chartVals.action}%</span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#C8DDD4] bg-[#EFF6F2] p-3 text-xs leading-relaxed text-[#1B1A18]">
          {wavelength >= 505 && wavelength <= 575 ? (
            <>
              <strong>Green Light ({wavelength} nm):</strong> Chlorophyll barely absorbs green light, so leaves reflect it back to your eyes—yet accessory pigments still drive modest photosynthesis in Fig. 11.3c!
            </>
          ) : (
            <>
              <strong>High-Efficiency Region ({wavelength} nm):</strong> Blue and red wavelengths drive maximum absorption in chlorophyll <em>a</em> and peak O₂ release in the action spectrum.
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * CHAPTER 06: STOMATA OPENING/CLOSING & DIFFERENTIAL GAS FLUX LAB
 * ============================================================================ */
export function StomataGasExchangeLab() {
  const reduced = useReducedMotion();
  const [turgor, setTurgor] = useState<number>(84);

  const openRatio = turgor / 100;
  const poreWidth = 6 + openRatio * 46;
  const co2Flux = Math.round(openRatio * 24);
  const o2Flux = Math.round(openRatio * 24);
  // Scientifically realistic trade-off: H2O vapour escapes far faster than CO2 enters (~100-400x in nature; shown scaled cleanly with explicit note)
  const h2oFlux = Math.round(openRatio * 220);

  return (
    <div
      data-testid="stomata-gas-lab"
      className="grid h-full gap-4 rounded-2xl border border-[#E6E3DC] bg-[#FCFBF8] p-4 lg:grid-cols-12"
    >
      <div className="flex flex-col overflow-hidden rounded-xl border border-[#D4DFD7] bg-white lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5ECE7] bg-[#F5F9F6] px-3.5 py-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#1B1A18]">
            <Wind className="h-4 w-4 text-[#0F766E]" />
            <span>Stomatal Aperture &amp; Unequal Gas Exchange Lab</span>
          </div>
          <div className="flex gap-1.5">
            {[
              { label: "Bright Morning (Open)", val: 92 },
              { label: "Warm Noon (Partial)", val: 48 },
              { label: "Drought / Night (Closed)", val: 8 },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setTurgor(p.val)}
                className="rounded-lg border border-[#CFE0D6] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#184E3B] hover:bg-[#EEF5F0]"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <svg viewBox="0 0 600 320" className="h-full w-full flex-1">
          <rect width="600" height="320" fill="#ECFDF5" />
          {/* Surrounding Epidermal Pavement Cells */}
          {[
            [95, 78], [505, 78], [78, 175], [522, 175], [105, 265], [495, 265],
          ].map(([cx, cy], i) => (
            <ellipse key={i} cx={cx} cy={cy} rx="68" ry="44" fill="#BBF7D0" stroke="#4ADE80" strokeWidth="2" />
          ))}

          {/* Sub-stomatal Dark Pore Cavity */}
          <ellipse cx="300" cy="164" rx={poreWidth} ry={66} fill="#0F172A" />

          {/* Paired Bean-Shaped Guard Cells Bending Apart With Turgor */}
          <path
            d={`M300 84 C${250 - openRatio * 34} 84 ${224 - openRatio * 42} 122 ${224 - openRatio * 42} 164 C${224 - openRatio * 42} 206 ${250 - openRatio * 34} 244 300 244 C${288 - openRatio * 28} 214 ${288 - openRatio * 28} 114 300 84 Z`}
            fill="#15803D"
            stroke="#064E3B"
            strokeWidth="4"
          />
          <path
            d={`M300 84 C${350 + openRatio * 34} 84 ${376 + openRatio * 42} 122 ${376 + openRatio * 42} 164 C${376 + openRatio * 42} 206 ${350 + openRatio * 34} 244 300 244 C${312 + openRatio * 28} 214 ${312 + openRatio * 28} 114 300 84 Z`}
            fill="#15803D"
            stroke="#064E3B"
            strokeWidth="4"
          />
          {/* Chloroplasts inside Guard Cells */}
          {[-1, 1].map((side) =>
            [118, 152, 184, 214].map((cy, idx) => (
              <circle
                key={`${side}-${idx}`}
                cx={300 + side * (40 + openRatio * 30)}
                cy={cy}
                r="6.5"
                fill="#4ADE80"
              />
            ))
          )}

          {/* Differential Gas Arrows (only active when pore is open) */}
          {openRatio > 0.14 && (
            <g>
              {/* CO2 Entering */}
              <path
                d="M150 54 Q238 90 294 152"
                fill="none"
                stroke="#475569"
                strokeWidth={2.5 + openRatio * 2}
                strokeDasharray="6 5"
              >
                {!reduced && <animate attributeName="stroke-dashoffset" from="22" to="0" dur="1.6s" repeatCount="indefinite" />}
              </path>
              <rect x="64" y="34" width="112" height="24" rx="8" fill="#334155" />
              <text x="120" y="50" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700">
                CO₂ In ({co2Flux} units)
              </text>

              {/* O2 Leaving */}
              <path
                d="M306 154 Q366 96 452 54"
                fill="none"
                stroke="#059669"
                strokeWidth={2.5 + openRatio * 2}
                strokeDasharray="6 5"
              >
                {!reduced && <animate attributeName="stroke-dashoffset" from="22" to="0" dur="1.6s" repeatCount="indefinite" />}
              </path>
              <rect x="424" y="34" width="116" height="24" rx="8" fill="#059669" />
              <text x="482" y="50" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700">
                O₂ Out ({o2Flux} units)
              </text>

              {/* H2O Vapour Escaping Much Faster */}
              {[-18, 0, 18].map((dx, i) => (
                <path
                  key={i}
                  d={`M${300 + dx * 0.4} 178 Q${300 + dx * 2.2} 245 ${300 + dx * 4.5} 296`}
                  fill="none"
                  stroke="#0284C7"
                  strokeWidth={2.5 + openRatio * 2.5}
                  strokeDasharray="6 4"
                >
                  {!reduced && <animate attributeName="stroke-dashoffset" from="20" to="0" dur="0.75s" repeatCount="indefinite" />}
                </path>
              ))}
              <rect x="195" y="282" width="210" height="26" rx="8" fill="#0284C7" />
              <text x="300" y="299" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800">
                H₂O Vapour Out ({h2oFlux} units — Faster!)
              </text>
            </g>
          )}

          {openRatio <= 0.14 && (
            <g>
              <rect x="180" y="274" width="240" height="30" rx="10" fill="#B45309" />
              <text x="300" y="293" textAnchor="middle" fill="#FFFFFF" fontSize="11.5" fontWeight="800">
                Stoma Closed — Water Conserved, CO₂ Halted
              </text>
            </g>
          )}
        </svg>
      </div>

      {/* Right Turgor Control & Trade-Off Analysis */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#D4DFD7] bg-white p-4 lg:col-span-4">
        <div className="space-y-3">
          <h3 className="text-base font-bold text-[#1B1A18]">Guard Cell Water Turgor</h3>
          <label className="block space-y-1.5 text-xs">
            <div className="flex justify-between font-semibold text-[#3F4A44]">
              <span>Osmotic Turgor</span>
              <span className="font-mono font-bold text-[#184E3B]">{turgor}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={turgor}
              aria-label="Guard cell water turgor percentage"
              aria-valuetext={`${turgor}% turgor`}
              onChange={(e) => setTurgor(Number(e.target.value))}
              className="w-full accent-[#184E3B]"
            />
          </label>

          <div className="space-y-2 rounded-xl border border-[#E2EAE4] bg-[#F4F3F0] p-3 text-xs">
            <div className="flex justify-between">
              <span className="text-[#475569]">State:</span>
              <span className="font-bold text-[#1B1A18]">
                {turgor >= 60 ? "Turgid (Pore Open)" : turgor >= 25 ? "Partially Open" : "Flaccid (Pore Closed)"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#475569]">Relative CO₂ Intake:</span>
              <span className="font-mono font-bold text-slate-800">{co2Flux}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#475569]">Relative O₂ Release:</span>
              <span className="font-mono font-bold text-emerald-700">{o2Flux}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#475569]">Relative H₂O Vapour Loss:</span>
              <span className="font-mono font-bold text-sky-700">{h2oFlux}</span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11.5px] leading-relaxed text-amber-950">
          <strong>Key Biological Trade-Off:</strong> Gases do NOT move at equal rates. Internal leaf air is nearly 100% humid, so water vapour escapes far faster than scarce atmospheric CO₂ (0.04%) can diffuse in.
        </div>
      </div>
    </div>
  );
}
