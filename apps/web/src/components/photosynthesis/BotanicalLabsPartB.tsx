"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  Atom,
  Flame,
  Info,
  Leaf,
  Pause,
  Play,
  RefreshCw,
  Sun,
  Zap,
} from "@/components/ui/EduxIcons";
import { emitStudentInteraction, useLessonDirector } from "@/components/cinema/lessonDirector";
import { useReducedMotion } from "@/components/cinema/useReducedMotion";
import {
  BlackmanLimitingFactorsChart,
  Co2AndTempResponseCharts,
  ZSchemeRedoxChart,
} from "./NcertScientificCharts";

/* ============================================================================
 * CHAPTER 07A: LIGHT-DEPENDENT REACTIONS IN THE THYLAKOID MEMBRANE
 * ============================================================================ */
const LIGHT_RXN_STEPS = [
  {
    id: "psii",
    title: "1. Light Absorption at PSII (P680)",
    body: "Photons strike antenna chlorophyll in Photosystem II, exciting a P680 reaction-center electron to a higher energy level.",
  },
  {
    id: "water_splitting",
    title: "2. Water Splitting (Photolysis) & O₂ Release",
    body: "To replace lost electrons, the water-splitting enzyme splits 2 H₂O → 4 H⁺ (into lumen) + 4 e⁻ (to PSII) + O₂ gas (released).",
  },
  {
    id: "etc",
    title: "3. Electron Transport & Proton Pumping (Cyt b₆f)",
    body: "High-energy electrons flow via plastoquinone to Cytochrome b₆f, which uses their released energy to pump H⁺ protons from stroma into the thylakoid lumen.",
  },
  {
    id: "psi",
    title: "4. Photosystem I (P700) & NADPH Formation",
    body: "Plastocyanin delivers electrons to Photosystem I. A second photon re-energizes them so NADP⁺ Reductase reduces NADP⁺ + H⁺ + 2 e⁻ → NADPH in the stroma.",
  },
  {
    id: "atp_synthase",
    title: "5. Proton Gradient & ATP Synthase",
    body: "High H⁺ concentration in the lumen flows down its electrochemical gradient through ATP synthase, spinning its rotor to synthesize ATP from ADP + Pᵢ.",
  },
] as const;

export function LightReactionsLab() {
  const director = useLessonDirector();
  const [stepIdx, setStepIdx] = useState(0);
  const [schemeMode, setSchemeMode] = useState<"non_cyclic" | "cyclic">("non_cyclic");

  const active = LIGHT_RXN_STEPS[stepIdx] ?? LIGHT_RXN_STEPS[0];

  const choose = (idx: number) => {
    setStepIdx(idx);
    const st = LIGHT_RXN_STEPS[idx];
    if (st) {
      emitStudentInteraction(director, {
        kind: "diagram_hotspot",
        label: st.title,
        detail: st.body,
        teacherReaction: st.body,
        mood: "guiding",
      });
    }
  };

  return (
    <div
      data-testid="light-reactions-lab"
      className="grid h-full gap-4 rounded-2xl border border-[#E6E3DC] bg-[#F7F6F2] p-4 text-[#1B1A18] lg:grid-cols-12"
    >
      <div className="flex flex-col justify-start gap-3 lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6E3DC] bg-[#FEFDFB] px-3.5 py-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#1B1A18]">
            <Zap className="h-4 w-4 text-[#035D44]" />
            <span>Section 11.6 · Z-Scheme &amp; Chemiosmosis (Fig. 11.5 – 11.7)</span>
          </div>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setSchemeMode("non_cyclic")}
              className={`rounded-md border px-2.5 py-1 text-[10.5px] font-semibold ${
                schemeMode === "non_cyclic"
                  ? "border-[#035D44] bg-[#035D44] text-white"
                  : "border-[#E6E3DC] bg-[#F7F6F2] text-[#4A4842]"
              }`}
            >
              Non-Cyclic Z-Scheme (11.5)
            </button>
            <button
              type="button"
              onClick={() => setSchemeMode("cyclic")}
              className={`rounded-md border px-2.5 py-1 text-[10.5px] font-semibold ${
                schemeMode === "cyclic"
                  ? "border-[#035D44] bg-[#035D44] text-white"
                  : "border-[#E6E3DC] bg-[#F7F6F2] text-[#4A4842]"
              }`}
            >
              Cyclic PS I (11.6)
            </button>
          </div>
        </div>

        {/* Real Recharts Redox Potential Chart */}
        <ZSchemeRedoxChart mode={schemeMode} />

        {/* Concise Chemiosmotic Gradient Summary Bar (Fig. 11.7) */}
        <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#E6E3DC] bg-[#FEFDFB] p-2.5 text-[11px]">
          <div className="rounded-lg bg-[#EFF6F2] px-2.5 py-2">
            <div className="font-bold text-[#035D44]">(a) Lumen H⁺</div>
            <div className="text-[10.5px] text-[#4A4842]">Water splitting releases 4H⁺ + O₂ inside lumen</div>
          </div>
          <div className="rounded-lg bg-[#F7F6F2] px-2.5 py-2">
            <div className="font-bold text-[#1B1A18]">(b) H-Carrier PQ</div>
            <div className="text-[10.5px] text-[#4A4842]">Shuttles protons from stroma into lumen</div>
          </div>
          <div className="rounded-lg bg-[#FEF6DD] px-2.5 py-2">
            <div className="font-bold text-[#854D0E]">(c) CF₀–CF₁ ATPase</div>
            <div className="text-[10.5px] text-[#4A4842]">Protons exit down gradient → ADP + Pᵢ → ATP</div>
          </div>
        </div>
      </div>

      {/* Right Step Walkthrough */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#E6E3DC] bg-[#FEFDFB] p-4 lg:col-span-4">
        <div className="space-y-2">
          <span className="inline-flex rounded-md bg-[#EFF6F2] px-2 py-0.5 text-[10.5px] font-bold text-[#035D44]">
            Step {stepIdx + 1} of {LIGHT_RXN_STEPS.length}
          </span>
          <h3 className="text-base font-bold text-[#1B1A18]">{active.title}</h3>
          <p className="text-xs leading-relaxed text-[#4A4842]">{active.body}</p>
        </div>

        <div className="space-y-1.5">
          {LIGHT_RXN_STEPS.map((st, idx) => (
            <button
              key={st.id}
              type="button"
              onClick={() => choose(idx)}
              className={`w-full rounded-lg border px-2.5 py-1.5 text-left text-[11px] font-semibold transition-colors ${
                idx === stepIdx
                  ? "border-[#035D44] bg-[#035D44] text-white"
                  : "border-[#E6E3DC] bg-[#F7F6F2] text-[#1B1A18] hover:border-[#035D44]"
              }`}
            >
              {st.title}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * CHAPTER 07B: THE CALVIN CYCLE IN THE CHLOROPLAST STROMA
 * Scientifically accurate: 3 CO2 -> 6 3-PGA -> 6 G3P (1 G3P exits; 2 G3P = 1 Glucose)
 * ============================================================================ */
const CALVIN_PHASES = [
  {
    id: "fixation",
    title: "Phase 1: Carbon Fixation (RuBisCO)",
    carbons: "3 × CO₂ (1C) + 3 × RuBP (5C) → 6 × 3-PGA (3C)",
    energy: "Catalyzed by RuBisCO enzyme in the stroma",
    body: "RuBisCO attaches 3 molecules of inorganic CO₂ onto 3 five-carbon RuBP acceptors, immediately splitting into 6 stable three-carbon 3-PGA molecules.",
  },
  {
    id: "reduction",
    title: "Phase 2: Reduction → G3P Export",
    carbons: "6 × 3-PGA (3C) → 6 × G3P (3C) → 1 net G3P exits!",
    energy: "Consumes 6 ATP and 6 NADPH from Stage A",
    body: "ATP phosphorylates 3-PGA and NADPH donates high-energy electrons, producing 6 G3P molecules. ONE net G3P (3C) leaves the cycle to build carbohydrates (two G3P = 1 six-carbon glucose!).",
  },
  {
    id: "regeneration",
    title: "Phase 3: Regeneration of RuBP",
    carbons: "5 × G3P (15C total) → 3 × RuBP (15C total)",
    energy: "Consumes 3 ATP from Stage A",
    body: "The remaining 5 G3P molecules (15 carbons) are rearranged using 3 ATP into 3 five-carbon RuBP molecules so the cycle is ready to fix fresh CO₂.",
  },
] as const;

export function CalvinCycleLab() {
  const reduced = useReducedMotion();
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [cyclesRun, setCyclesRun] = useState(1);

  const active = CALVIN_PHASES[phaseIdx] ?? CALVIN_PHASES[0];

  return (
    <div
      data-testid="calvin-cycle-lab"
      className="grid h-full gap-4 rounded-2xl border border-[#E6E3DC] bg-[#F4F3F0] p-4 text-[#1B1A18] lg:grid-cols-12"
    >
      <div className="flex flex-col overflow-hidden rounded-xl border border-[#D4DFD7] bg-white lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5ECE7] bg-[#F5F9F6] px-3.5 py-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#1B1A18]">
            <RefreshCw className="h-4 w-4 text-[#035D44]" />
            <span>Stage B: The Calvin Cycle · Inside the Stroma</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setPhaseIdx((p) => (p + 1) % 3);
              if (phaseIdx === 2) setCyclesRun((c) => (c >= 2 ? 1 : c + 1));
            }}
            className="rounded-lg bg-[#035D44] px-3 py-1 text-[11px] font-bold text-white hover:bg-[#04623C]"
          >
            Next Step →
          </button>
        </div>

        <svg viewBox="0 0 600 340" className="h-full w-full flex-1 bg-[#FAFDFB]">
          {/* Central Cycle Ring */}
          <circle
            cx="295"
            cy="176"
            r="102"
            fill="none"
            stroke="#10B981"
            strokeWidth="5"
            strokeDasharray="10 8"
            opacity="0.75"
          >
            {!reduced && <animate attributeName="stroke-dashoffset" from="36" to="0" dur="3.5s" repeatCount="indefinite" />}
          </circle>
          <text x="295" y="168" textAnchor="middle" fill="#065F46" fontSize="13" fontWeight="800">
            CALVIN CYCLE
          </text>
          <text x="295" y="186" textAnchor="middle" fill="#0F766E" fontSize="10.5">
            (Chloroplast Stroma)
          </text>

          {/* Phase 1: Top — Carbon Fixation */}
          <g onClick={() => setPhaseIdx(0)} className="cursor-pointer">
            <rect
              x="185"
              y="22"
              width="220"
              height="68"
              rx="14"
              fill="#0F766E"
              stroke={phaseIdx === 0 ? "#F59E0B" : "#115E59"}
              strokeWidth={phaseIdx === 0 ? 4 : 2}
            />
            <text x="295" y="46" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="800">
              1. Carbon Fixation (RuBisCO)
            </text>
            <text x="295" y="64" textAnchor="middle" fill="#CCFBF1" fontSize="10.5">
              3 CO₂ (1C) + 3 RuBP (5C)
            </text>
            <text x="295" y="80" textAnchor="middle" fill="#FEF08A" fontSize="10.5" fontWeight="700">
              → 6 × 3-PGA (3C)
            </text>
          </g>

          {/* Phase 2: Right/Bottom — Reduction & G3P Exit */}
          <g onClick={() => setPhaseIdx(1)} className="cursor-pointer">
            <rect
              x="362"
              y="196"
              width="216"
              height="78"
              rx="14"
              fill="#1D4ED8"
              stroke={phaseIdx === 1 ? "#F59E0B" : "#1E3A8A"}
              strokeWidth={phaseIdx === 1 ? 4 : 2}
            />
            <text x="470" y="218" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="800">
              2. Reduction → 6 × G3P
            </text>
            <text x="470" y="236" textAnchor="middle" fill="#DBEAFE" fontSize="10">
              Uses 6 ATP + 6 NADPH
            </text>
            <text x="470" y="256" textAnchor="middle" fill="#FEF08A" fontSize="10.5" fontWeight="800">
              1 G3P (3C) leaves ↓
            </text>
          </g>

          <rect x="366" y="290" width="210" height="38" rx="10" fill="#ECFDF5" stroke="#059669" strokeWidth="1.5" />
          <text x="471" y="307" textAnchor="middle" fill="#065F46" fontSize="10.5" fontWeight="800">
            2 × G3P (6 turns) → 1 Glucose (6C)
          </text>
          <text x="471" y="321" textAnchor="middle" fill="#047857" fontSize="9.5">
            G3P builds glucose, starch &amp; cellulose
          </text>

          {/* Phase 3: Left/Bottom — Regeneration of RuBP */}
          <g onClick={() => setPhaseIdx(2)} className="cursor-pointer">
            <rect
              x="22"
              y="196"
              width="212"
              height="78"
              rx="14"
              fill="#D97706"
              stroke={phaseIdx === 2 ? "#1B1A18" : "#92400E"}
              strokeWidth={phaseIdx === 2 ? 3.5 : 2}
            />
            <text x="128" y="218" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="800">
              3. Rebuild RuBP
            </text>
            <text x="128" y="236" textAnchor="middle" fill="#FEF3C7" fontSize="10">
              5 × G3P (15C) + 3 ATP
            </text>
            <text x="128" y="256" textAnchor="middle" fill="#FFFFFF" fontSize="10.5" fontWeight="800">
              → 3 × RuBP (5C) recycled ↑
            </text>
          </g>
        </svg>
      </div>

      {/* Right Carbon-Accounting & Scientific Precision Card */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#D4DFD7] bg-white p-4 lg:col-span-4">
        <div className="space-y-2.5">
          <span className="inline-flex rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-bold text-[#035D44]">
            {active.energy}
          </span>
          <h3 className="text-base font-bold text-[#1B1A18]">{active.title}</h3>
          <div className="rounded-lg border border-[#E6E3DC] bg-[#F4F3F0] px-2.5 py-2 font-mono text-[11px] font-bold text-[#184E3B]">
            {active.carbons}
          </div>
          <p className="text-xs leading-relaxed text-[#4E5C54]">{active.body}</p>
        </div>

        <div className="space-y-1.5">
          {CALVIN_PHASES.map((ph, idx) => (
            <button
              key={ph.id}
              type="button"
              onClick={() => setPhaseIdx(idx)}
              className={`w-full rounded-lg border px-2.5 py-1.5 text-left text-[11.5px] font-semibold transition-colors ${
                idx === phaseIdx
                  ? "border-[#035D44] bg-[#035D44] text-white"
                  : "border-[#E6E3DC] bg-[#F4F3F0] text-[#1B1A18] hover:border-[#035D44]"
              }`}
            >
              {ph.title}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5 rounded-xl border border-[#E6E3DC] bg-[#F7F6F2] p-2">
          <img
            src="/images/photosynthesis/people/ch07-melvin-calvin-lollipop.jpg"
            alt="Melvin Calvin inspecting illuminated Chlorella algae vessel"
            className="h-14 w-20 shrink-0 rounded-lg object-cover object-top"
          />
          <div className="text-[10.5px] leading-snug text-[#4A4842]">
            <strong className="block text-[#1B1A18]">Melvin Calvin (1961 Nobel)</strong>
            Traced C-14 in glowing algae to map this 3-phase cycle.
          </div>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-[11px] leading-snug text-amber-950">
          <strong>Remember ({cyclesRun * 3} CO₂ → {cyclesRun} G3P):</strong> The Calvin cycle makes 3-carbon <strong>G3P</strong> blocks first—two G3P join to make one glucose!
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * CHAPTER 08: HOW GLUCOSE IS USED — 5 METABOLIC PATHWAYS
 * ============================================================================ */
const GLUCOSE_FATES = [
  {
    id: "respiration",
    title: "1. Cellular Respiration (Energy)",
    site: "Mitochondria in ALL living cells (day & night)",
    formula: "C₆H₁₂O₆ + 6 O₂ → 6 CO₂ + 6 H₂O + ATP",
    color: "#EA580C",
    detail: "Plants break down glucose continuously—even in dark roots—to generate ATP for active mineral uptake, cell division, and repair.",
  },
  {
    id: "growth",
    title: "2. Growth & New Biomass",
    site: "Shoot & root meristems, young leaves, flowers",
    formula: "Phloem sucrose → new cells & organs",
    color: "#0F766E",
    detail: "Phloem exports sucrose from leaves to growing tips, supplying carbon and energy to build new stems, roots, buds, and fruits.",
  },
  {
    id: "starch",
    title: "3. Storage as Starch",
    site: "Chloroplasts, root tubers, stems & seeds (amyloplasts)",
    formula: "n Glucose → Insoluble Starch Granules",
    color: "#CA8A04",
    detail: "Linking glucose into insoluble starch lets plants store dense energy reserves without causing osmotic water swelling; broken down at night.",
  },
  {
    id: "cellulose",
    title: "4. Building Cellulose Walls",
    site: "Cell wall synthesis machinery",
    formula: "β-Glucose chains → Rigid Cellulose Microfibrils",
    color: "#15803D",
    detail: "Straight β-glucose polymers hydrogen-bond into strong cellulose fibres—giving herbaceous stems and giant trees structural strength.",
  },
  {
    id: "organic_compounds",
    title: "5. Amino Acids, Proteins & Lipids",
    site: "Cytoplasm & plastids (+ soil nitrates/minerals)",
    formula: "G3P / Glucose + NO₃⁻, SO₄²⁻, PO₄³⁻ → Proteins, Oils, DNA",
    color: "#7C3AED",
    detail: "Carbon backbones combine with nitrogen, sulfur, and phosphorus absorbed by roots to synthesize enzymes, chlorophyll, seed oils, and nucleic acids.",
  },
] as const;

export function GlucoseFateLab() {
  const [selectedId, setSelectedId] = useState<string>("respiration");
  const active = GLUCOSE_FATES.find((f) => f.id === selectedId) ?? GLUCOSE_FATES[0];

  return (
    <div
      data-testid="glucose-fate-lab"
      className="grid h-full gap-4 rounded-2xl border border-[#E6E3DC] bg-[#FCFBF8] p-4 lg:grid-cols-12"
    >
      <div className="flex flex-col justify-center rounded-xl border border-[#D4DFD7] bg-white p-4 lg:col-span-7">
        <svg viewBox="0 0 560 320" className="h-full w-full">
          {/* Central G3P -> Glucose Hub */}
          <rect x="20" y="122" width="136" height="76" rx="16" fill="#1B1A18" />
          <text x="88" y="154" textAnchor="middle" fill="#FDE047" fontSize="13" fontWeight="800">
            G3P → Glucose
          </text>
          <text x="88" y="174" textAnchor="middle" fill="#A7F3D0" fontSize="10.5">
            (C₆H₁₂O₆ / Sucrose)
          </text>

          {/* 5 Animated Metabolic Branches */}
          {GLUCOSE_FATES.map((fate, idx) => {
            const y = 34 + idx * 62;
            const isSel = fate.id === selectedId;
            return (
              <g key={fate.id} onClick={() => setSelectedId(fate.id)} className="cursor-pointer">
                <path
                  d={`M156 160 C215 160 220 ${y} 276 ${y}`}
                  fill="none"
                  stroke={isSel ? fate.color : "#CBD5E1"}
                  strokeWidth={isSel ? 4.5 : 2.5}
                />
                <rect
                  x="276"
                  y={y - 22}
                  width="266"
                  height="44"
                  rx="12"
                  fill={isSel ? fate.color : "#F8FAFC"}
                  stroke={fate.color}
                  strokeWidth={isSel ? 3 : 1.6}
                />
                <text
                  x="292"
                  y={y + 4}
                  fill={isSel ? "#FFFFFF" : "#1B1A18"}
                  fontSize="12"
                  fontWeight="800"
                >
                  {fate.title}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#D4DFD7] bg-white p-4 lg:col-span-5">
        <div className="space-y-2.5">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white"
            style={{ backgroundColor: active.color }}
          >
            <Leaf className="h-3 w-3" />
            {active.site}
          </span>
          <h3 className="text-lg font-bold text-[#1B1A18]">{active.title}</h3>
          <div className="rounded-lg border border-[#E6E3DC] bg-[#F5F9F6] px-3 py-2 font-mono text-xs font-bold text-[#184E3B]">
            {active.formula}
          </div>
          <p className="text-xs leading-relaxed text-[#3F4A44]">{active.detail}</p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {GLUCOSE_FATES.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setSelectedId(f.id)}
              className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                f.id === selectedId
                  ? "border-[#1B1A18] bg-[#1B1A18] text-white"
                  : "border-[#E6E3DC] bg-[#FCFBF8] text-[#2B3D34] hover:border-[#184E3B]"
              }`}
            >
              {f.title}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * CHAPTER 09: INTERACTIVE LIMITING FACTORS SIMULATION (4 FACTORS)
 * Scientifically grounded qualitative C3 physiological model with explicit assumptions
 * ============================================================================ */
function computePhotosynthesisModel(light: number, co2: number, water: number, tempC: number) {
  // 1. Light Michaelis-Menten saturation curve (0..1), half-sat at ~220 umol/m2/s
  const fLight = light / (light + 220);
  // 2. Water availability gates stomatal conductance (0..1)
  const stomatalOpen = Math.max(0.05, Math.min(1, (water - 8) / 72));
  // Effective internal CO2 depends on atmospheric CO2 and stomatal conductance
  const effectiveCo2 = co2 * (0.15 + 0.85 * stomatalOpen);
  const fCo2 = effectiveCo2 / (effectiveCo2 + 240);
  // 3. Asymmetric C3 thermal enzyme curve (optimum ~27 C, declines steeply above 37 C via denaturation/photorespiration)
  let fTemp = 0;
  if (tempC <= 2) {
    fTemp = 0.04;
  } else if (tempC <= 28) {
    fTemp = Math.pow((tempC - 2) / 26, 1.25);
  } else {
    const over = tempC - 28;
    fTemp = Math.max(0.02, Math.exp(-Math.pow(over / 11.5, 2.2)));
  }

  // Smooth Blackman limiting-factor colimitation (minimum governs ceiling)
  const rawMin = Math.min(fLight, fCo2, fTemp);
  const relativeRatePct = Math.round(Math.max(0, Math.min(100, rawMin * 112)));

  let limitingFactor = "Balanced Optimal Range";
  let diagnosis = "All four environmental factors are well-balanced for steady C3 photosynthesis.";
  if (water < 30 && fCo2 <= fLight && fCo2 <= fTemp) {
    limitingFactor = "Water Availability (Stomatal Closure)";
    diagnosis = "Low soil moisture triggers guard cell closure, cutting off CO₂ diffusion even if light is bright.";
  } else if (tempC < 14 && fTemp <= fLight && fTemp <= fCo2) {
    limitingFactor = "Low Temperature (Slow Enzyme Kinetics)";
    diagnosis = "Cold temperatures reduce molecular kinetic energy, slowing RuBisCO and Calvin cycle enzymes.";
  } else if (tempC >= 37 && fTemp <= fLight && fTemp <= fCo2) {
    limitingFactor = "Excessive Heat (Enzyme Denaturation)";
    diagnosis = "High heat destabilizes Calvin cycle enzymes and increases photorespiration, sharply lowering net rate.";
  } else if (fLight <= fCo2 && fLight <= fTemp && light < 550) {
    limitingFactor = "Light Intensity";
    diagnosis = "Photons are limiting ATP and NADPH generation in the thylakoid membrane. Raising CO₂ will not help until light increases.";
  } else if (fCo2 <= fLight && fCo2 <= fTemp && co2 < 650) {
    limitingFactor = "CO₂ Concentration";
    diagnosis = "Light reactions are saturated—RuBisCO in the stroma is waiting for more carbon dioxide.";
  }

  return {
    relativeRatePct,
    stomatalPct: Math.round(stomatalOpen * 100),
    limitingFactor,
    diagnosis,
    fLight,
    fCo2,
    fTemp,
  };
}

export function LimitingFactorsLab() {
  const [light, setLight] = useState(550);
  const [co2, setCo2] = useState(420);
  const [water, setWater] = useState(80);
  const [tempC, setTempC] = useState(25);
  const [showAssumptions, setShowAssumptions] = useState(false);

  const model = useMemo(
    () => computePhotosynthesisModel(light, co2, water, tempC),
    [light, co2, water, tempC]
  );

  // Compute live Recharts curve points matching NCERT Fig. 11.10
  const curvePoints = useMemo(() => {
    const pts: Array<{ light: number; rate: number }> = [];
    for (let l = 0; l <= 1000; l += 25) {
      pts.push({
        light: l,
        rate: computePhotosynthesisModel(l, co2, water, tempC).relativeRatePct,
      });
    }
    return pts;
  }, [co2, water, tempC]);

  const maxRate = Math.max(...curvePoints.map((p) => p.rate), 1);
  const satPt = curvePoints.find((p) => p.rate >= maxRate * 0.92)?.light ?? 420;

  return (
    <div
      data-testid="limiting-factors-lab"
      className="grid h-full gap-4 rounded-2xl border border-[#E6E3DC] bg-[#F7F6F2] p-4 text-[#1B1A18] lg:grid-cols-12"
    >
      {/* Left 4 Environmental Controls */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#E6E3DC] bg-[#FEFDFB] p-4 lg:col-span-5">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#035D44]">
              <Activity className="h-4 w-4 text-[#035D44]" />
              Blackman&apos;s Law Controls
            </span>
            <button
              type="button"
              onClick={() => {
                setLight(550);
                setCo2(420);
                setWater(80);
                setTempC(25);
              }}
              className="rounded-md border border-[#E6E3DC] bg-[#F7F6F2] px-2 py-0.5 text-[10.5px] font-semibold text-[#1B1A18] hover:bg-[#ECEAE3]"
            >
              Reset
            </button>
          </div>

          <label className="block space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="font-semibold text-[#1B1A18]">Light Intensity</span>
              <span className="font-mono font-bold text-[#035D44]">{light} µmol/m²/s</span>
            </div>
            <input
              type="range"
              min={0}
              max={1000}
              step={25}
              value={light}
              aria-label="Light intensity"
              aria-valuetext={`${light} micromoles per square meter per second`}
              onChange={(e) => setLight(Number(e.target.value))}
              className="w-full accent-[#035D44]"
            />
          </label>

          <label className="block space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="font-semibold text-[#1B1A18]">CO₂ Concentration</span>
              <span className="font-mono font-bold text-[#035D44]">{co2} µL/L</span>
            </div>
            <input
              type="range"
              min={50}
              max={1000}
              step={10}
              value={co2}
              aria-label="Carbon dioxide concentration"
              aria-valuetext={`${co2} microliters per liter`}
              onChange={(e) => setCo2(Number(e.target.value))}
              className="w-full accent-[#035D44]"
            />
          </label>

          <label className="block space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="font-semibold text-[#1B1A18]">Water Availability</span>
              <span className="font-mono font-bold text-[#035D44]">{water}% moisture</span>
            </div>
            <input
              type="range"
              min={5}
              max={100}
              step={5}
              value={water}
              aria-label="Soil water availability"
              aria-valuetext={`${water} percent soil moisture`}
              onChange={(e) => setWater(Number(e.target.value))}
              className="w-full accent-[#035D44]"
            />
          </label>

          <label className="block space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="font-semibold text-[#1B1A18]">Temperature</span>
              <span className="font-mono font-bold text-[#035D44]">{tempC} °C</span>
            </div>
            <input
              type="range"
              min={5}
              max={48}
              step={1}
              value={tempC}
              aria-label="Chamber temperature in degrees Celsius"
              aria-valuetext={`${tempC} degrees Celsius`}
              onChange={(e) => setTempC(Number(e.target.value))}
              className="w-full accent-[#035D44]"
            />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {[
            { label: "Drought Stress", fn: () => { setLight(850); setCo2(420); setWater(15); setTempC(30); } },
            { label: "Heat Wave (44°C)", fn: () => { setLight(750); setCo2(420); setWater(75); setTempC(44); } },
            { label: "Shaded Forest", fn: () => { setLight(100); setCo2(420); setWater(85); setTempC(24); } },
            { label: "CO₂ Greenhouse", fn: () => { setLight(850); setCo2(850); setWater(90); setTempC(26); } },
          ].map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={p.fn}
              className="rounded-lg border border-[#E6E3DC] bg-[#F7F6F2] px-2 py-1.5 text-[11px] font-semibold text-[#1B1A18] hover:border-[#035D44] hover:bg-[#EFF6F2]"
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="rounded-lg border border-[#E6E3DC] bg-[#F7F6F2] p-2.5 text-[11px] text-[#4A4842]">
          <div className="flex items-baseline justify-between">
            <span className="font-bold text-[#035D44]">Rate: {model.relativeRatePct}%</span>
            <span className="font-mono text-[10.5px]">Stomata: {model.stomatalPct}%</span>
          </div>
          <div className="mt-1 font-semibold text-[#1B1A18]">Limiting: {model.limitingFactor}</div>
          <button
            type="button"
            onClick={() => setShowAssumptions((s) => !s)}
            className="mt-1 inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#6B6860] underline hover:text-[#1B1A18]"
          >
            <Info className="h-3 w-3" />
            {showAssumptions ? "Hide Assumptions" : "Model Assumptions"}
          </button>
          {showAssumptions && (
            <p className="mt-1 text-[10px] leading-snug text-[#6B6860]">
              Qualitative C₃ response model (0–100% scale). Michaelis–Menten saturation for light &amp; internal CO₂, stomatal closure under water stress, and thermal optimum ~26–28 °C.
            </p>
          )}
        </div>
      </div>

      {/* Right Recharts Figure 11.10 + C3 vs C4 CO2/Temp Curves + Glasshouse Physiologist Card */}
      <div className="flex flex-col justify-center gap-3 lg:col-span-7">
        <div className="flex items-center gap-3 rounded-xl border border-[#E6E3DC] bg-[#FEFDFB] p-2.5">
          <img
            src="/images/photosynthesis/people/ch10-blackman-glasshouse.jpg"
            alt="Plant physiologist measuring CO2 uptake and light intensity inside a glasshouse"
            className="h-14 w-24 shrink-0 rounded-lg object-cover object-top"
          />
          <div className="text-[11px] leading-snug text-[#4A4842]">
            <strong className="block text-[#1B1A18]">F.F. Blackman (1905) · Law of Limiting Factors</strong>
            If a process is controlled by several factors, its rate is capped by the factor nearest its minimal value.
          </div>
        </div>
        <BlackmanLimitingFactorsChart
          light={light}
          curvePoints={curvePoints}
          dotRatePct={model.relativeRatePct}
          saturationPct={satPt}
        />
        <Co2AndTempResponseCharts />
      </div>
    </div>
  );
}

/* ============================================================================
 * CHAPTER 10: THE COMPLETE PHOTOSYNTHESIS JOURNEY (8-STAGE CINEMATIC SYNTHESIS)
 * ============================================================================ */
const JOURNEY_STEPS = [
  { id: "sunlight", title: "1. Sunlight Reaches the Leaf", detail: "Blue and red solar photons pass through the transparent upper epidermis into chloroplast-rich palisade cells.", color: "#F59E0B" },
  { id: "roots", title: "2. Roots Absorb Soil Water", detail: "Root hairs draw water from moist soil by osmosis down a water-potential gradient.", color: "#0284C7" },
  { id: "xylem", title: "3. Xylem Transports Water Upward", detail: "Cohesion-tension pulls an unbroken water column up stem xylem into branching leaf veins.", color: "#0EA5E9" },
  { id: "stomata", title: "4. Stomata Admit CO₂", detail: "Turgid guard cells open lower epidermal pores so atmospheric CO₂ diffuses through spongy air spaces.", color: "#64748B" },
  { id: "light_rxn", title: "5. Light-Dependent Reactions (Thylakoid)", detail: "PSII splits H₂O, electrons power Cyt b₆f and PSI to charge NADPH, and H⁺ gradients drive ATP synthase.", color: "#15803D" },
  { id: "calvin", title: "6. The Calvin Cycle (Stroma)", detail: "RuBisCO fixes CO₂ into 3-PGA; ATP and NADPH reduce it into 3-carbon G3P and regenerate RuBP.", color: "#0F766E" },
  { id: "carbs", title: "7. Carbohydrate Production & Use", detail: "Exported G3P builds glucose, sucrose, starch reserves, cellulose cell walls, and cellular ATP fuel.", color: "#CA8A04" },
  { id: "oxygen", title: "8. Oxygen Release to the Sky", detail: "O₂ generated from water splitting diffuses out through stomata, replenishing Earth's atmosphere.", color: "#10B981" },
] as const;

export function CompleteJourneyLab() {
  const reduced = useReducedMotion();
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(!reduced);

  useEffect(() => {
    if (!playing || reduced) return;
    const id = setInterval(() => setStepIdx((i) => (i + 1) % JOURNEY_STEPS.length), 2900);
    return () => clearInterval(id);
  }, [playing, reduced]);

  const active = JOURNEY_STEPS[stepIdx] ?? JOURNEY_STEPS[0];

  return (
    <div
      data-testid="complete-journey-lab"
      className="flex h-full flex-col justify-between gap-3 rounded-2xl border border-[#E6E3DC] bg-[#F4F3F0] p-4 text-[#1B1A18]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-[#035D44]">
          <Leaf className="h-4 w-4 text-[#035D44]" />
          <span>Complete Photosynthesis Journey · 8 Connected Steps</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full border border-[#BFE0CE] bg-[#ECFDF5] px-3 py-1 font-mono text-[11px] font-bold text-[#035D44]">
            6 CO₂ + 6 H₂O + Light → C₆H₁₂O₆ + 6 O₂
          </span>
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex items-center gap-1 rounded-lg bg-[#035D44] px-3 py-1 text-[11px] font-bold text-white hover:bg-[#04623C]"
          >
            {playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            {playing ? "Pause" : "Play"}
          </button>
        </div>
      </div>

      {/* Connected 8-Node Visual Pipeline */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {JOURNEY_STEPS.map((st, idx) => {
          const isCur = idx === stepIdx;
          const isPast = idx < stepIdx;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => {
                setStepIdx(idx);
                setPlaying(false);
              }}
              className={`rounded-xl border p-2.5 text-left transition-colors ${
                isCur
                  ? "scale-[1.02] border-[#035D44] bg-[#ECFDF5] shadow-md"
                  : isPast
                  ? "border-[#CFE0D6] bg-white opacity-95"
                  : "border-[#E5ECE7] bg-white/80 hover:border-[#035D44]"
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold text-white"
                  style={{ backgroundColor: st.color }}
                >
                  {idx + 1}
                </span>
                <span className="truncate text-[11px] font-bold text-[#1B1A18]">
                  {st.title.replace(/^\d+\.\s*/, "")}
                </span>
              </div>
              <p className="mt-1.5 line-clamp-2 text-[10.5px] leading-snug text-[#4E5C54]">
                {st.detail}
              </p>
            </button>
          );
        })}
      </div>

      {/* Active Stage Spotlight Footer */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#CFE0D6] bg-white px-4 py-3 shadow-sm">
        <div className="space-y-1">
          <div className="text-[11px] font-semibold text-[#035D44]">
            Step {stepIdx + 1} of 8
          </div>
          <h3 className="text-base font-semibold text-[#1B1A18]">{active.title}</h3>
          <p className="max-w-2xl text-xs leading-relaxed text-[#4E5C54]">{active.detail}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStepIdx((i) => (i - 1 + JOURNEY_STEPS.length) % JOURNEY_STEPS.length);
            }}
            className="rounded-lg border border-[#D4DFD7] bg-[#F4F3F0] px-3 py-1.5 text-xs font-bold text-[#1B1A18] hover:bg-[#EAF2ED]"
          >
            ← Prev
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStepIdx((i) => (i + 1) % JOURNEY_STEPS.length);
            }}
            className="rounded-lg bg-[#035D44] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#04623C]"
          >
            Next →
          </button>
        </div>
      </div>
    </div>
  );
}
