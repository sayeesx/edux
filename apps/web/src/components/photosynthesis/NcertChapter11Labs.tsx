"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Play, Pause, RotateCcw } from "lucide-react";
import { EngelmannActionSpectrumChart } from "./NcertScientificCharts";

/**
 * Editorial interactive animated laboratories faithfully aligned to
 * NCERT Class 11 Biology — Unit 4, Chapter 11: Photosynthesis in Higher Plants.
 *
 * Strictly print-textbook & documentary visual design (warm ivory paper #FEFDFB/#F7F6F2,
 * ink #1B1A18, botanical olive-green #035D44, hairline rules #E6E3DC — zero AI UI clutter).
 */

/* ============================================================================
 * 11.1 WHAT DO WE KNOW? — Variegated Leaf, Black Paper & Half-Leaf KOH Lab
 * ============================================================================ */
export function NcertStarchKohLab() {
  const [setup, setSetup] = useState<"variegated" | "black_paper" | "koh_tube">("variegated");
  const [sunlightOn, setSunlightOn] = useState(true);
  const [iodineTested, setIodineTested] = useState(false);

  const runIodine = () => setIodineTested(true);
  const reset = () => setIodineTested(false);

  const exposedHasStarch = sunlightOn;
  const exposedFill = iodineTested
    ? exposedHasStarch
      ? "#1E3A5F" // Blue-black starch positive
      : "#D9C382" // Yellow-brown starch negative
    : "#2E7D32";

  const maskedFill = iodineTested ? "#D9C382" : setup === "variegated" ? "#ECE8D8" : "#2B2A27";

  return (
    <div
      data-testid="ncert-starch-koh-lab"
      className="grid h-full gap-4 rounded-xl border border-[#E6E3DC] bg-[#FEFDFB] p-4 text-[#1B1A18] md:grid-cols-12"
    >
      <div className="flex flex-col justify-between md:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E3DC] pb-2.5">
          <div>
            <div className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#6B6860]">
              NCERT Section 11.1 · Classic Starch Experiments
            </div>
            <div className="text-sm font-bold text-[#1B1A18]">
              Prove Chlorophyll, Light &amp; CO₂ Are Essential
            </div>
          </div>
          <div className="flex gap-1">
            {(
              [
                { id: "variegated", label: "Variegated Leaf" },
                { id: "black_paper", label: "Black Paper" },
                { id: "koh_tube", label: "Half-Leaf KOH" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setSetup(tab.id);
                  setIodineTested(false);
                }}
                className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  setup === tab.id
                    ? "border-[#035D44] bg-[#035D44] text-white"
                    : "border-[#E6E3DC] bg-[#F4F3F0] text-[#4A4842] hover:bg-[#EBE8E1]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Live Animated Experimental Plate */}
        <svg viewBox="0 0 540 270" className="my-2 w-full rounded-lg border border-[#E6E3DC] bg-[#F7F6F2]">
          {/* Animated Sun Rays when Sunlight ON */}
          {sunlightOn && (
            <g>
              <circle cx="482" cy="42" r="22" fill="#EAB308" opacity="0.88" />
              {[0, 1, 2, 3].map((i) => (
                <motion.line
                  key={i}
                  x1={452 - i * 16}
                  y1={56 + i * 6}
                  x2={310 - i * 38}
                  y2={125 + i * 10}
                  stroke="#D97706"
                  strokeWidth="2"
                  strokeDasharray="6 6"
                  animate={{ strokeDashoffset: [0, -24] }}
                  transition={{ duration: 1.4, repeat: Infinity, ease: "linear" }}
                  opacity="0.65"
                />
              ))}
              <text x="482" y="78" textAnchor="middle" fill="#854D0E" fontSize="10" fontWeight="700">
                Sunlight ON
              </text>
            </g>
          )}
          {!sunlightOn && (
            <text x="462" y="46" textAnchor="middle" fill="#6B6860" fontSize="11" fontWeight="700">
              Darkness (No Light)
            </text>
          )}

          {/* Setup 1: Variegated Leaf */}
          {setup === "variegated" && (
            <g transform="translate(80, 48)">
              <path
                d="M15 95 C45 20 190 12 295 88 C205 168 55 162 15 95 Z"
                fill={exposedFill}
                stroke="#1B1A18"
                strokeWidth="2"
              />
              {/* Non-green white variegated margins (lack chlorophyll) */}
              <path
                d="M75 44 C122 32 182 32 232 54 C198 76 125 76 75 44 Z"
                fill={maskedFill}
                stroke="#8A8882"
                strokeWidth="1.2"
              />
              <path
                d="M82 132 C135 148 195 142 238 118 C195 104 130 106 82 132 Z"
                fill={maskedFill}
                stroke="#8A8882"
                strokeWidth="1.2"
              />
              <path d="M10 95 Q155 92 288 88" fill="none" stroke="#E6E3DC" strokeWidth="2.4" opacity="0.8" />
              <text x="155" y="182" textAnchor="middle" fill="#1B1A18" fontSize="11" fontWeight="700">
                Green chlorophyll zone vs. pale non-green patches
              </text>
            </g>
          )}

          {/* Setup 2: Partially Covered with Black Paper */}
          {setup === "black_paper" && (
            <g transform="translate(80, 48)">
              <path
                d="M15 95 C45 20 190 12 295 88 C205 168 55 162 15 95 Z"
                fill={exposedFill}
                stroke="#1B1A18"
                strokeWidth="2"
              />
              {/* Central black paper strip */}
              <rect
                x="118"
                y="26"
                width="68"
                height="132"
                rx="4"
                fill={maskedFill}
                stroke="#1B1A18"
                strokeWidth="1.8"
              />
              <text
                x="152"
                y="96"
                textAnchor="middle"
                fill={iodineTested ? "#1B1A18" : "#FEFDFB"}
                fontSize="10"
                fontWeight="700"
              >
                {iodineTested ? "No Starch" : "Black Paper"}
              </text>
              <text x="155" y="182" textAnchor="middle" fill="#1B1A18" fontSize="11" fontWeight="700">
                Only the uncovered leaf regions receive light
              </text>
            </g>
          )}

          {/* Setup 3: Half-Leaf KOH Test Tube Experiment */}
          {setup === "koh_tube" && (
            <g transform="translate(50, 35)">
              {/* Glass test tube / bottle enclosing left half of leaf */}
              <rect
                x="20"
                y="32"
                width="175"
                height="146"
                rx="18"
                fill="#E8F1F5"
                fillOpacity="0.65"
                stroke="#475569"
                strokeWidth="2"
              />
              {/* Split cork */}
              <rect x="184" y="64" width="22" height="84" rx="4" fill="#A16207" stroke="#713F12" strokeWidth="1.5" />
              {/* KOH soaked cotton absorbing CO2 */}
              <ellipse cx="105" cy="156" rx="56" ry="15" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.5" />
              <text x="105" y="160" textAnchor="middle" fill="#334155" fontSize="9.5" fontWeight="700">
                KOH-soaked cotton (absorbs CO₂)
              </text>
              {/* Leaf half inside tube (CO2-free -> negative) */}
              <path
                d="M52 104 C75 68 145 64 192 78 L192 128 C145 142 75 138 52 104 Z"
                fill={iodineTested ? "#D9C382" : "#2E7D32"}
                stroke="#1B1A18"
                strokeWidth="1.8"
              />
              {/* Leaf half outside in air (CO2 present -> positive if sunlit) */}
              <path
                d="M204 78 C265 62 335 76 372 104 C335 136 265 146 204 128 Z"
                fill={exposedFill}
                stroke="#1B1A18"
                strokeWidth="1.8"
              />
              <text x="112" y="54" textAnchor="middle" fill="#475569" fontSize="10" fontWeight="700">
                Inside Tube: No CO₂
              </text>
              <text x="290" y="54" textAnchor="middle" fill="#035D44" fontSize="10" fontWeight="700">
                Exposed to Air: CO₂ Present
              </text>
              <text x="210" y="202" textAnchor="middle" fill="#1B1A18" fontSize="11" fontWeight="700">
                Half-leaf experiment proving CO₂ is required for starch synthesis
              </text>
            </g>
          )}

          {/* Iodine Drop Animation */}
          {iodineTested && (
            <motion.g initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }}>
              <rect x="16" y="14" width="176" height="30" rx="6" fill="#FEFDFB" stroke="#1E3A5F" strokeWidth="1.2" />
              <circle cx="30" cy="29" r="5" fill="#1E3A5F" />
              <text x="42" y="33" fill="#1E3A5F" fontSize="10.5" fontWeight="700">
                Iodine Test Complete
              </text>
            </motion.g>
          )}
        </svg>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSunlightOn((s) => !s);
              setIodineTested(false);
            }}
            className="rounded-lg border border-[#E6E3DC] bg-[#F4F3F0] px-3 py-1.5 text-xs font-semibold text-[#1B1A18] hover:bg-[#EBE8E1]"
          >
            Sunlight: {sunlightOn ? "ON" : "OFF"}
          </button>
          <button
            type="button"
            data-testid="run-iodine-test-btn"
            onClick={runIodine}
            className="rounded-lg bg-[#035D44] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#024936]"
          >
            Test Leaf with Iodine
          </button>
          {iodineTested && (
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E6E3DC] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#6B6860] hover:text-[#1B1A18]"
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
          )}
        </div>
      </div>

      {/* Editorial Findings Panel */}
      <div className="flex flex-col justify-between rounded-xl border border-[#E6E3DC] bg-[#F7F6F2] p-4 md:col-span-5">
        <div className="space-y-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#035D44]">
            Experimental Result
          </div>
          <h3 className="text-base font-bold text-[#1B1A18]">
            {setup === "variegated"
              ? "Chlorophyll Is Required"
              : setup === "black_paper"
              ? "Sunlight Is Required"
              : "Carbon Dioxide (CO₂) Is Required"}
          </h3>
          <p className="text-xs leading-relaxed text-[#4A4842]">
            {!iodineTested
              ? "Set the sunlight condition and click 'Test Leaf with Iodine' to check where starch formed during photosynthesis."
              : !sunlightOn
              ? "With sunlight switched OFF, the entire leaf tests negative (yellow-brown). Without light energy, no starch is synthesised anywhere."
              : setup === "variegated"
              ? "Only the green chlorophyll-containing regions turned blue-black with iodine. Pale non-green patches stayed yellow-brown, proving chlorophyll is necessary."
              : setup === "black_paper"
              ? "Only the uncovered portions exposed to sunlight turned blue-black. The region shielded under black paper tested negative, proving light is necessary."
              : "The exposed half in air turned blue-black, while the half inside the KOH bottle (where KOH absorbed all CO₂) stayed yellow-brown, proving CO₂ is necessary."}
          </p>
        </div>

        <div className="mt-4 space-y-1.5 border-t border-[#E6E3DC] pt-3 text-[11px] text-[#57534E]">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm bg-[#1E3A5F]" />
            <span>
              <strong>Blue-black:</strong> Starch present (Photosynthesis occurred)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm bg-[#D9C382]" />
            <span>
              <strong>Yellow-brown:</strong> No starch (Missing chlorophyll, light, or CO₂)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 11.2 EARLY EXPERIMENTS — Priestley (Fig. 11.1), Ingenhousz, Engelmann & van Niel
 * ============================================================================ */
export function NcertEarlyExperimentsLab() {
  const [exp, setExp] = useState<"priestley" | "ingenhousz" | "engelmann">("priestley");
  const [hasMint, setHasMint] = useState(true);
  const [sunOn, setSunOn] = useState(true);
  const [donor, setDonor] = useState<"h2o" | "h2s">("h2o");

  return (
    <div
      data-testid="ncert-early-experiments-lab"
      className="grid h-full gap-4 rounded-xl border border-[#E6E3DC] bg-[#FEFDFB] p-4 text-[#1B1A18] md:grid-cols-12"
    >
      <div className="flex flex-col justify-between md:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E3DC] pb-2.5">
          <div>
            <div className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#6B6860]">
              NCERT Section 11.2 · Historical Breakthroughs
            </div>
            <div className="text-sm font-bold text-[#1B1A18]">
              How Scientists Discovered Photosynthesis
            </div>
          </div>
          <div className="flex gap-1">
            {(
              [
                { id: "priestley", label: "Priestley (1770)" },
                { id: "ingenhousz", label: "Ingenhousz (1779)" },
                { id: "engelmann", label: "Engelmann & van Niel" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setExp(t.id)}
                className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  exp === t.id
                    ? "border-[#035D44] bg-[#035D44] text-white"
                    : "border-[#E6E3DC] bg-[#F4F3F0] text-[#4A4842] hover:bg-[#EBE8E1]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Interactive Figure 11.1 Priestley Bell Jar Studio Plate */}
        {exp === "priestley" && (
          <div className="relative my-2 overflow-hidden rounded-lg border border-[#E6E3DC] bg-[#F7F6F2]">
            <img
              src="/images/photosynthesis/ch02-priestley-belljar.jpg"
              alt="Joseph Priestley's 1770 bell jar experiment showing mint plant, lit candle, and mouse"
              className={`h-[245px] w-full object-cover transition-all duration-500 ${
                hasMint ? "brightness-100 saturate-100" : "brightness-75 grayscale-[45%]"
              }`}
            />
            {!hasMint && (
              <div className="absolute inset-0 flex items-center justify-center bg-[#1B1A18]/35 backdrop-blur-[1px]">
                <div className="rounded-lg border border-amber-300 bg-[#FEFDFB]/95 px-4 py-2 text-center shadow-lg">
                  <div className="text-xs font-bold text-[#92400E]">Mint Plant Removed — Air Exhausted</div>
                  <div className="text-[11px] text-[#4A4842]">Candle extinguishes &amp; mouse cannot survive without O₂ restoration.</div>
                </div>
              </div>
            )}
            <div className="absolute left-2.5 top-2.5 rounded-md border border-[#E6E3DC] bg-[#FEFDFB]/95 px-2.5 py-1 text-[10.5px] font-bold text-[#1B1A18]">
              {hasMint
                ? "Fig. 11.1 (c–d) · With Mint Plant: Candle Burns & Mouse Lives"
                : "Fig. 11.1 (a–b) · Without Mint Plant: Air Fouled"}
            </div>
          </div>
        )}

        {exp === "ingenhousz" && (
          <svg viewBox="0 0 540 270" className="my-2 w-full rounded-lg border border-[#E6E3DC] bg-[#F7F6F2]">
            {/* Water Beaker */}
            <rect x="130" y="64" width="280" height="176" rx="12" fill="#E0F2FE" stroke="#0369A1" strokeWidth="2" />
            <line x1="130" y1="90" x2="410" y2="90" stroke="#0284C7" strokeWidth="1.5" strokeDasharray="5 4" />
            {/* Aquatic Plant Shoot */}
            <path d="M270 232 Q265 180 272 122" stroke="#15803D" strokeWidth="4" fill="none" />
            {[140, 165, 190, 212].map((y, idx) => (
              <g key={y}>
                <ellipse cx={250} cy={y} rx="18" ry="6" transform={`rotate(-18 250 ${y})`} fill="#2E7D32" />
                <ellipse cx={290} cy={y - 4} rx="18" ry="6" transform={`rotate(18 290 ${y - 4})`} fill="#2E7D32" />
                {sunOn && (
                  <motion.circle
                    cx={246 + (idx % 2) * 46}
                    cy={y - 6}
                    r="4"
                    fill="#FFFFFF"
                    stroke="#0284C7"
                    strokeWidth="1.3"
                    animate={{ y: [0, -78], opacity: [0.95, 0.95, 0] }}
                    transition={{ duration: 1.9 + idx * 0.25, delay: idx * 0.35, repeat: Infinity }}
                  />
                )}
              </g>
            ))}
            {sunOn ? (
              <g>
                <circle cx="478" cy="44" r="20" fill="#EAB308" />
                <text x="478" y="76" textAnchor="middle" fill="#854D0E" fontSize="10" fontWeight="700">
                  Bright Sunlight
                </text>
              </g>
            ) : (
              <rect x="130" y="64" width="280" height="176" rx="12" fill="#1B1A18" fillOpacity="0.28" />
            )}
            <text x="270" y="34" textAnchor="middle" fill="#1B1A18" fontSize="11.5" fontWeight="700">
              Jan Ingenhousz (1779) — {sunOn ? "Oxygen Bubbles Rise Only Around Green Parts in Sunlight" : "In Darkness: Zero Oxygen Bubbles Released"}
            </text>
          </svg>
        )}

        {exp === "engelmann" && (
          <div className="my-2 flex flex-col gap-2">
            <EngelmannActionSpectrumChart />
            <div className="rounded-lg border border-[#E6E3DC] bg-[#F7F6F2] px-3 py-2 text-center">
              <div className="text-[10.5px] font-bold text-[#035D44]">
                Cornelius van Niel (1931): {donor === "h2o" ? "Green Plants (H₂O donor)" : "Purple & Green Sulphur Bacteria (H₂S donor)"}
              </div>
              <div className="mt-0.5 font-mono text-[11.5px] font-bold text-[#1B1A18]">
                {donor === "h2o"
                  ? "6 CO₂ + 12 H₂O  —Light→  C₆H₁₂O₆ + 6 H₂O + 6 O₂ (from H₂O)"
                  : "2 H₂S + CO₂  —Light→  2 S (or SO₄²⁻) + [CH₂O] + H₂O (No O₂)"}
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {exp === "priestley" && (
            <button
              type="button"
              data-testid="toggle-mint-plant-btn"
              onClick={() => setHasMint((m) => !m)}
              className="rounded-lg bg-[#035D44] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#024936]"
            >
              {hasMint ? "Remove Mint Plant" : "Place Mint Plant in Bell Jar"}
            </button>
          )}
          {exp === "ingenhousz" && (
            <button
              type="button"
              onClick={() => setSunOn((s) => !s)}
              className="rounded-lg bg-[#035D44] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#024936]"
            >
              Switch to {sunOn ? "Darkness" : "Bright Sunlight"}
            </button>
          )}
          {exp === "engelmann" && (
            <button
              type="button"
              onClick={() => setDonor((d) => (d === "h2o" ? "h2s" : "h2o"))}
              className="rounded-lg bg-[#035D44] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#024936]"
            >
              Switch Hydrogen Donor: {donor === "h2o" ? "H₂O (Plants)" : "H₂S (Sulphur Bacteria)"}
            </button>
          )}
        </div>
      </div>

      {/* Key Takeaway Sidebar */}
      <div className="flex flex-col justify-between rounded-xl border border-[#E6E3DC] bg-[#F7F6F2] p-4 md:col-span-5">
        <div className="space-y-2.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#035D44]">
            What This Experiment Proved
          </div>
          {exp === "priestley" && (
            <>
              <h3 className="text-base font-bold text-[#1B1A18]">Joseph Priestley (1770)</h3>
              <p className="text-xs leading-relaxed text-[#4A4842]">
                A candle burning or a mouse breathing in a sealed bell jar quickly exhausts the air. Adding a mint plant kept both the flame burning and the mouse alive. Priestley hypothesised: <em>plants restore to the air whatever breathing animals and burning candles remove</em>.
              </p>
            </>
          )}
          {exp === "ingenhousz" && (
            <>
              <h3 className="text-base font-bold text-[#1B1A18]">Jan Ingenhousz (1779)</h3>
              <p className="text-xs leading-relaxed text-[#4A4842]">
                Repeating Priestley&apos;s work in sunlight vs. darkness and observing an aquatic plant, Ingenhousz proved that <strong>sunlight is essential</strong> and that <strong>only green parts of plants release oxygen bubbles</strong>.
              </p>
            </>
          )}
          {exp === "engelmann" && (
            <>
              <h3 className="text-base font-bold text-[#1B1A18]">Engelmann (1882) &amp; van Niel (1931)</h3>
              <p className="text-xs leading-relaxed text-[#4A4842]">
                Engelmann split light onto <em>Cladophora</em>; aerobic bacteria clustered in the <strong>blue and red bands</strong>—the first action spectrum. Later, van Niel compared H₂S-using sulphur bacteria to green plants and inferred that <strong>O₂ released by green plants comes from H₂O, not CO₂</strong> (later confirmed using radioisotopes).
              </p>
            </>
          )}
        </div>

        <div className="mt-3 rounded-lg border border-[#E6E3DC] bg-[#FEFDFB] p-2.5 text-[11px] leading-snug text-[#4A4842]">
          <strong>Julius von Sachs (1854):</strong> Showed that green plants produce <strong>glucose</strong> in special bodies (chloroplasts) and usually store it as <strong>starch</strong>.
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 11.3 CHLOROPLAST STRUCTURE (FIG 11.2) & MESOPHYLL ALIGNMENT LAB
 * ============================================================================ */
const FIG_11_2_PARTS = [
  { id: "outer", label: "Outer membrane", role: "Smooth protective outer envelope surrounding the chloroplast.", zone: "Envelope" },
  { id: "inner", label: "Inner membrane", role: "Selectively permeable inner envelope controlling metabolite transport.", zone: "Envelope" },
  { id: "grana", label: "Grana", role: "Stacked thylakoid membranes that trap light energy and synthesise ATP & NADPH (Light reactions).", zone: "Light Reactions" },
  { id: "lamella", label: "Stromal lamella", role: "Flat membrane bridges linking grana; site of cyclic photophosphorylation (PS I only).", zone: "Light Reactions" },
  { id: "stroma", label: "Stroma", role: "Enzyme-rich fluid matrix where carbon reactions (Calvin cycle) synthesise sugar & starch.", zone: "Carbon Reactions" },
  { id: "ribosomes", label: "Ribosomes", role: "70S ribosomes inside the stroma that synthesise chloroplast proteins.", zone: "Stroma" },
  { id: "starch", label: "Starch granule", role: "Temporary insoluble carbohydrate storage built from excess glucose.", zone: "Carbon Reactions" },
  { id: "lipid", label: "Lipid droplet", role: "Plastoglobule lipid store supporting thylakoid membrane maintenance.", zone: "Stroma" },
] as const;

export function NcertChloroplastAlignmentLab() {
  const [tab, setTab] = useState<"fig11_2" | "tem" | "alignment">("fig11_2");
  const [lightIntensity, setLightIntensity] = useState(30);
  const [activePart, setActivePart] = useState<string>("grana");
  const isIntense = lightIntensity >= 62;
  const partInfo = FIG_11_2_PARTS.find((p) => p.id === activePart) ?? FIG_11_2_PARTS[2]!;

  // Exact percentage coordinates inside tight aspect-[16/9] image box of /images/photosynthesis/ch03-chloroplast-cutaway.jpg
  const CHLORO_PINS = [
    { id: "outer", num: 1, x: 18, y: 42 },
    { id: "inner", num: 2, x: 25, y: 27 },
    { id: "lamella", num: 3, x: 43, y: 50 },
    { id: "grana", num: 4, x: 56, y: 38 },
    { id: "stroma", num: 5, x: 78, y: 44 },
    { id: "ribosomes", num: 6, x: 52, y: 63 },
    { id: "starch", num: 7, x: 39, y: 39 },
    { id: "lipid", num: 8, x: 71, y: 56 },
  ];

  return (
    <div
      data-testid="ncert-chloroplast-alignment-lab"
      className="grid h-full gap-4 rounded-xl border border-[#E6E3DC] bg-[#FEFDFB] p-4 text-[#1B1A18] md:grid-cols-12"
    >
      <div className="flex flex-col justify-between md:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E3DC] pb-2">
          <div>
            <div className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#6B6860]">
              NCERT Section 11.3 · Figure 11.2 Ultrastructure &amp; Alignment
            </div>
            <div className="text-sm font-bold text-[#1B1A18]">
              Section of a Chloroplast &amp; Division of Labour
            </div>
          </div>
          <div className="flex gap-1">
            {(
              [
                { id: "fig11_2", label: "Fig. 11.2 Cutaway" },
                { id: "tem", label: "Real TEM (85k×)" },
                { id: "alignment", label: "Light Alignment" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`rounded-md border px-2 py-1 text-[10.5px] font-semibold ${
                  tab === t.id
                    ? "border-[#035D44] bg-[#035D44] text-white"
                    : "border-[#E6E3DC] bg-[#F7F6F2] text-[#4A4842]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {tab === "fig11_2" && (
          <div className="my-2 flex flex-1 items-center justify-center rounded-lg border border-[#E6E3DC] bg-[#F7F6F2] p-2">
            <div className="relative aspect-[16/9] w-full max-w-[560px] overflow-hidden rounded-md">
              <img
                src="/images/photosynthesis/ch03-chloroplast-cutaway.jpg"
                alt="3D cutaway illustration of chloroplast ultrastructure matching NCERT Figure 11.2"
                className="h-full w-full object-cover"
              />
              {CHLORO_PINS.map((pin) => {
                const sel = activePart === pin.id;
                return (
                  <button
                    key={pin.id}
                    type="button"
                    aria-label={`${pin.num}. ${FIG_11_2_PARTS.find((p) => p.id === pin.id)?.label ?? pin.id}`}
                    onClick={() => setActivePart(pin.id)}
                    style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                    className={`absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 font-mono text-[10px] font-extrabold shadow transition-transform hover:scale-110 ${
                      sel
                        ? "z-20 scale-115 border-[#C5E000] bg-[#035D44] text-white ring-4 ring-[#035D44]/25"
                        : "z-10 border-white bg-[#1B1A18]/85 text-white hover:bg-[#035D44]"
                    }`}
                  >
                    {pin.num}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {tab === "tem" && (
          <div className="relative my-2 flex-1 overflow-hidden rounded-lg border border-[#E6E3DC] bg-[#1B1A18]">
            <img
              src="/images/photosynthesis/chloroplast-tem.png"
              alt="Real transmission electron micrograph of chloroplast grana stacks at 85,000x magnification"
              className="h-full max-h-[260px] w-full object-contain"
            />
            <div className="absolute bottom-2 left-2 rounded-md bg-white/95 px-2.5 py-1 text-[10px] font-semibold text-[#1B1A18]">
              Real Transmission Electron Micrograph (Anemone sp., CC BY-SA 3.0) · Stacked Grana Thylakoids
            </div>
          </div>
        )}

        {tab === "alignment" && (
          <>
            <svg viewBox="0 0 540 220" className="my-2 w-full rounded-lg border border-[#E6E3DC] bg-[#F7F6F2]">
              {[95, 175, 255, 335, 415].map((rx, idx) => (
                <motion.line
                  key={rx}
                  x1={rx}
                  y1="8"
                  x2={rx}
                  y2="46"
                  stroke="#D97706"
                  strokeWidth={isIntense ? 3.2 : 1.6}
                  strokeDasharray="6 5"
                  animate={{ strokeDashoffset: [0, -22] }}
                  transition={{ duration: isIntense ? 0.6 : 1.4, delay: idx * 0.1, repeat: Infinity, ease: "linear" }}
                />
              ))}
              <text x="270" y="20" textAnchor="middle" fill="#854D0E" fontSize="10" fontWeight="700">
                Incident Sunlight ({lightIntensity}%) — {isIntense ? "Perpendicular (Edge-on Protection)" : "Parallel (Maximum Absorption)"}
              </text>
              <rect x="65" y="50" width="410" height="154" rx="22" fill="#ECFDF5" fillOpacity="0.45" stroke="#035D44" strokeWidth="2.5" />
              <rect x="132" y="88" width="276" height="78" rx="30" fill="#E0F2FE" fillOpacity="0.55" stroke="#7DD3FC" strokeWidth="1.5" strokeDasharray="4 4" />
              <text x="270" y="131" textAnchor="middle" fill="#0369A1" fontSize="10.5" fontWeight="600">Central Vacuole</text>
              {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
                const parallelPos = i < 4 ? { x: 130 + i * 92, y: 68, rot: 0 } : { x: 130 + (i - 4) * 92, y: 186, rot: 0 };
                const perpPos = i < 4 ? { x: 86, y: 78 + i * 32, rot: 90 } : { x: 454, y: 78 + (i - 4) * 32, rot: 90 };
                const target = isIntense ? perpPos : parallelPos;
                return (
                  <motion.g
                    key={i}
                    animate={{ x: target.x, y: target.y, rotate: target.rot }}
                    transition={{ type: "spring", stiffness: 65, damping: 14 }}
                  >
                    <ellipse cx="0" cy="0" rx="22" ry="10" fill="#035D44" stroke="#024936" strokeWidth="1.2" />
                    <line x1="-10" y1="-3" x2="10" y2="-3" stroke="#C5E000" strokeWidth="1.4" />
                    <line x1="-9" y1="3" x2="9" y2="3" stroke="#C5E000" strokeWidth="1.4" />
                  </motion.g>
                );
              })}
            </svg>
            <div className="flex items-center gap-3 rounded-lg border border-[#E6E3DC] bg-[#F4F3F0] px-3 py-1.5">
              <label htmlFor="chloro-light-slider" className="text-xs font-semibold text-[#1B1A18]">Light Intensity</label>
              <input id="chloro-light-slider" type="range" min={10} max={100} value={lightIntensity} onChange={(e) => setLightIntensity(Number(e.target.value))} className="flex-1 accent-[#035D44]" />
              <span className="w-10 text-right font-mono text-xs font-bold text-[#035D44]">{lightIntensity}%</span>
            </div>
          </>
        )}
      </div>

      {/* NCERT Fig 11.2 Structure Selector */}
      <div className="flex flex-col justify-between rounded-xl border border-[#E6E3DC] bg-[#F7F6F2] p-3.5 md:col-span-5">
        <div>
          <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#035D44]">
            Figure 11.2 · Division of Labour
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {FIG_11_2_PARTS.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setActivePart(p.id)}
                className={`rounded-md border px-2.5 py-1.5 text-left text-[11px] font-semibold transition-colors ${
                  activePart === p.id
                    ? "border-[#035D44] bg-[#035D44] text-white"
                    : "border-[#E6E3DC] bg-[#FEFDFB] text-[#1B1A18] hover:border-[#035D44]"
                }`}
              >
                {idx + 1}. {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 rounded-lg border border-[#E6E3DC] bg-[#FEFDFB] p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#1B1A18]">{partInfo.label}</span>
            <span className="rounded bg-[#EFF6F2] px-1.5 py-0.5 text-[10px] font-bold text-[#035D44]">
              {partInfo.zone}
            </span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[#4A4842]">{partInfo.role}</p>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 11.5 LIGHT HARVESTING COMPLEX (ANTENNAE) & PHOTOSYSTEMS (NCERT FIG 11.4)
 * ============================================================================ */
export function NcertLhcPhotosystemsLab() {
  const [ps, setPs] = useState<"PSII" | "PSI">("PSII");
  const [pulseCount, setPulseCount] = useState(1);
  const [autoPulse, setAutoPulse] = useState(true);

  useEffect(() => {
    if (!autoPulse) return;
    const id = window.setInterval(() => setPulseCount((c) => c + 1), 2400);
    return () => window.clearInterval(id);
  }, [autoPulse]);

  const peakNm = ps === "PSII" ? "680 nm (P680)" : "700 nm (P700)";

  return (
    <div
      data-testid="ncert-lhc-photosystems-lab"
      className="grid h-full gap-4 rounded-xl border border-[#E6E3DC] bg-[#FEFDFB] p-4 text-[#1B1A18] md:grid-cols-12"
    >
      <div className="flex flex-col justify-between md:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E3DC] pb-2">
          <div>
            <div className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#6B6860]">
              NCERT Section 11.5 · Figure 11.4 Light Harvesting Complex
            </div>
            <div className="text-sm font-bold text-[#1B1A18]">
              Antenna Pigments Funnel Energy to {peakNm}
            </div>
          </div>
          <div className="flex gap-1">
            {(["PSII", "PSI"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  setPs(mode);
                  setPulseCount((c) => c + 1);
                }}
                className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold ${
                  ps === mode
                    ? "border-[#035D44] bg-[#035D44] text-white"
                    : "border-[#E6E3DC] bg-[#F4F3F0] text-[#4A4842]"
                }`}
              >
                {mode === "PSII" ? "PS II (P680)" : "PS I (P700)"}
              </button>
            ))}
          </div>
        </div>

        {/* Animated NCERT Figure 11.4 Plate */}
        <svg viewBox="0 0 540 270" className="my-2 w-full rounded-lg border border-[#E6E3DC] bg-[#F7F6F2]">
          {/* Primary Electron Acceptor Oval at Top */}
          <ellipse cx="270" cy="46" rx="110" ry="22" fill="#FDE68A" stroke="#B45309" strokeWidth="2" />
          <text x="270" y="50" textAnchor="middle" fill="#78350F" fontSize="12" fontWeight="700">
            Primary Electron Acceptor
          </text>

          {/* Upward Electron Transfer Arrow */}
          <path d="M270 144 L270 74" stroke="#0369A1" strokeWidth="8" strokeLinecap="round" opacity="0.25" />
          <motion.circle
            key={`e-${pulseCount}`}
            cx="270"
            r="7"
            fill="#0369A1"
            initial={{ cy: 146, opacity: 0 }}
            animate={{ cy: [146, 72], opacity: [0, 1, 1, 0] }}
            transition={{ duration: 0.9, delay: 1.05, ease: "easeOut" }}
          />
          <text x="308" y="108" fill="#0369A1" fontSize="10.5" fontWeight="700">
            Excited e⁻
          </text>

          {/* Incoming Photon */}
          <motion.g
            key={`ph-${pulseCount}`}
            initial={{ x: -24, y: -24, opacity: 0 }}
            animate={{ x: [0, 56], y: [0, 52], opacity: [0, 1, 0] }}
            transition={{ duration: 0.55 }}
          >
            <line x1="78" y1="108" x2="112" y2="140" stroke="#DC2626" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="114" cy="142" r="5" fill="#DC2626" />
          </motion.g>
          <text x="72" y="102" fill="#B91C1C" fontSize="11" fontWeight="700">
            Photon ({ps === "PSII" ? "680 nm" : "700 nm"})
          </text>

          {/* Antenna Pigment Molecules */}
          {[
            [156, 178, "#65A30D"],
            [188, 212, "#84CC16"],
            [220, 184, "#4D7C0F"],
            [204, 240, "#CA8A04"],
            [252, 232, "#65A30D"],
            [298, 236, "#D97706"],
            [324, 194, "#4D7C0F"],
            [358, 178, "#65A30D"],
            [348, 224, "#84CC16"],
            [386, 206, "#CA8A04"],
          ].map(([cx, cy, fill], idx) => (
            <ellipse
              key={idx}
              cx={cx as number}
              cy={cy as number}
              rx="18"
              ry="11"
              fill={fill as string}
              stroke="#1B1A18"
              strokeWidth="1.2"
              opacity="0.92"
            />
          ))}

          {/* Resonance Energy Hopping Path into Reaction Centre */}
          <motion.path
            key={`hop-${pulseCount}`}
            d="M156 178 L188 212 L220 184 L270 162"
            fill="none"
            stroke="#DC2626"
            strokeWidth="2.6"
            strokeDasharray="160"
            initial={{ strokeDashoffset: 160 }}
            animate={{ strokeDashoffset: 0 }}
            transition={{ duration: 0.65, delay: 0.45 }}
          />

          {/* Single Chlorophyll a Reaction Centre */}
          <ellipse cx="270" cy="162" rx="26" ry="16" fill="#035D44" stroke="#1B1A18" strokeWidth="2" />
          <text x="270" y="166" textAnchor="middle" fill="#FFFFFF" fontSize="10.5" fontWeight="700">
            {ps === "PSII" ? "P680" : "P700"}
          </text>
          <text x="415" y="155" fill="#1B1A18" fontSize="10.5" fontWeight="700">
            Reaction Centre
          </text>
          <text x="415" y="168" fill="#6B6860" fontSize="9.5">
            (Single Chlorophyll a)
          </text>
        </svg>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPulseCount((c) => c + 1)}
            className="rounded-lg bg-[#035D44] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#024936]"
          >
            Fire Light Photon
          </button>
          <button
            type="button"
            onClick={() => setAutoPulse((a) => !a)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#E6E3DC] bg-[#F4F3F0] px-2.5 py-1.5 text-xs font-semibold text-[#1B1A18]"
          >
            {autoPulse ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {autoPulse ? "Pause Pulse" : "Auto Pulse"}
          </button>
        </div>
      </div>

      <div className="flex flex-col justify-between rounded-xl border border-[#E6E3DC] bg-[#F7F6F2] p-4 md:col-span-5">
        <div className="space-y-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#035D44]">
            Photosystem Architecture
          </div>
          <h3 className="text-base font-bold text-[#1B1A18]">
            {ps === "PSII" ? "Photosystem II — P680" : "Photosystem I — P700"}
          </h3>
          <p className="text-xs leading-relaxed text-[#4A4842]">
            {ps === "PSII"
              ? "Named second only by order of discovery—PS II actually functions FIRST in the light reaction. Hundreds of antenna pigments absorb diverse wavelengths and funnel energy to its single chlorophyll a reaction centre with an absorption peak at 680 nm (P680)."
              : "Photosystem I operates second in the non-cyclic chain (and alone during cyclic photophosphorylation in stroma lamellae). Its reaction centre chlorophyll a absorbs maximally at 700 nm (P700)."}
          </p>
        </div>
        <div className="mt-3 rounded-lg border border-[#E6E3DC] bg-[#FEFDFB] p-2.5 text-[11px] text-[#4A4842]">
          <strong>Why Antennae Matter:</strong> Accessory pigments (Chl <em>b</em>, xanthophylls, carotenoids) widen the usable wavelength range and protect Chl <em>a</em> from photo-oxidation.
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 11.8 THE C4 PATHWAY (HATCH & SLACK, FIG. 11.9) & KRANZ ANATOMY LAB
 * ============================================================================ */
const C4_STEPS = [
  {
    id: 0,
    title: "1. Fixation in Mesophyll Cell (PEPcase)",
    detail:
      "Atmospheric CO₂ dissolves as HCO₃⁻ and binds to 3-carbon phosphoenol pyruvate (PEP) via PEP carboxylase (PEPcase) to form 4-carbon oxaloacetic acid (OAA). Mesophyll cells lack RuBisCO.",
  },
  {
    id: 1,
    title: "2. Transport via Plasmodesmata",
    detail:
      "OAA converts to 4-carbon malic acid or aspartic acid and moves through plasmodesmata from the mesophyll cell directly into the thick-walled Kranz bundle sheath cell.",
  },
  {
    id: 2,
    title: "3. Decarboxylation & Calvin Cycle (RuBisCO)",
    detail:
      "Inside the gas-tight bundle sheath cell, the C₄ acid breaks down to release concentrated CO₂ (which enters the Calvin cycle via abundant RuBisCO) plus a 3-carbon acid.",
  },
  {
    id: 3,
    title: "4. Return Transport & PEP Regeneration",
    detail:
      "The 3-carbon acid travels back through plasmodesmata into the mesophyll cell and is converted back into PEP, completing the Hatch and Slack cycle.",
  },
] as const;

export function NcertC4KranzLab() {
  const [view, setView] = useState<"pathway" | "kranz">("pathway");
  const [step, setStep] = useState(0);
  const current = C4_STEPS[step]!;

  return (
    <div
      data-testid="ncert-c4-kranz-lab"
      className="grid h-full gap-4 rounded-xl border border-[#E6E3DC] bg-[#FEFDFB] p-4 text-[#1B1A18] md:grid-cols-12"
    >
      <div className="flex flex-col justify-between md:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E3DC] pb-2">
          <div>
            <div className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#6B6860]">
              NCERT Section 11.8 · Figure 11.9 Hatch &amp; Slack Pathway
            </div>
            <div className="text-sm font-bold text-[#1B1A18]">
              Kranz Anatomy: Mesophyll → Bundle Sheath CO₂ Pump
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setView("pathway")}
              className={`rounded-md border px-2 py-1 text-[10.5px] font-semibold ${
                view === "pathway" ? "border-[#035D44] bg-[#035D44] text-white" : "border-[#E6E3DC] bg-[#F7F6F2] text-[#4A4842]"
              }`}
            >
              Fig. 11.9 Cycle
            </button>
            <button
              type="button"
              onClick={() => setView("kranz")}
              className={`rounded-md border px-2 py-1 text-[10.5px] font-semibold ${
                view === "kranz" ? "border-[#035D44] bg-[#035D44] text-white" : "border-[#E6E3DC] bg-[#F7F6F2] text-[#4A4842]"
              }`}
            >
              Kranz Anatomy Plate
            </button>
          </div>
        </div>

        {view === "kranz" ? (
          <div className="relative my-2 flex-1 overflow-hidden rounded-lg border border-[#E6E3DC] bg-[#F7F6F2]">
            <img
              src="/images/photosynthesis/ch08-c4-kranz-anatomy.jpg"
              alt="Cross-section of maize (C4) leaf displaying Kranz anatomy wreath of bundle sheath cells"
              className="h-full max-h-[268px] w-full object-contain"
            />
            <div className="absolute bottom-2 left-2 right-2 flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#E6E3DC] bg-[#FEFDFB]/95 px-2.5 py-1 text-[10px] font-semibold text-[#1B1A18]">
              <span>Maize (<em>Zea mays</em>) C₄ Leaf · Wreath of thick-walled Bundle Sheath cells around Vascular Bundle</span>
              <span className="font-mono text-[#035D44]">Blue: Xylem · Amber: Phloem</span>
            </div>
          </div>
        ) : (
        /* Animated Figure 11.9 Cross-Cell Shuttle */
        <svg viewBox="0 0 540 278" className="my-2 w-full rounded-lg border border-[#E6E3DC] bg-[#F7F6F2]">
          {/* Upper Cell: Mesophyll Cell */}
          <rect
            x="45"
            y="18"
            width="450"
            height="108"
            rx="20"
            fill="#ECFDF5"
            fillOpacity="0.6"
            stroke={step === 0 || step === 3 ? "#035D44" : "#15803D"}
            strokeWidth={step === 0 || step === 3 ? 3 : 2}
          />
          <text x="64" y="38" fill="#035D44" fontSize="11" fontWeight="700">
            Mesophyll Cell (Has PEPcase · Lacks RuBisCO)
          </text>

          {/* Atmospheric CO2 entering */}
          <motion.circle
            cx="155"
            r="4.5"
            fill="#475569"
            animate={{ cy: [6, 56], opacity: [0, 1, 0] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          />
          <text x="155" y="13" textAnchor="middle" fill="#1B1A18" fontSize="9.5" fontWeight="700">
            Atmospheric CO₂
          </text>

          {/* Fixation Box */}
          <rect x="92" y="54" width="136" height="44" rx="8" fill={step === 0 ? "#035D44" : "#FEFDFB"} stroke="#035D44" strokeWidth="1.5" />
          <text x="160" y="72" textAnchor="middle" fill={step === 0 ? "#FFFFFF" : "#1B1A18"} fontSize="10.5" fontWeight="700">
            1. Fixation (PEPcase)
          </text>
          <text x="160" y="88" textAnchor="middle" fill={step === 0 ? "#D1FAE5" : "#6B6860"} fontSize="9.5">
            HCO₃⁻ + PEP (3C) → C₄ OAA
          </text>

          {/* Regeneration Box */}
          <rect x="314" y="54" width="150" height="44" rx="8" fill={step === 3 ? "#B45309" : "#FEFDFB"} stroke="#B45309" strokeWidth="1.5" />
          <text x="389" y="72" textAnchor="middle" fill={step === 3 ? "#FFFFFF" : "#1B1A18"} fontSize="10.5" fontWeight="700">
            4. Regeneration
          </text>
          <text x="389" y="88" textAnchor="middle" fill={step === 3 ? "#FEF3C7" : "#6B6860"} fontSize="9.5">
            C₃ acid → PEP (3C)
          </text>

          {/* Plasmodesmata Channels */}
          <rect x="148" y="122" width="24" height="32" fill="#E0F2FE" stroke="#0369A1" strokeWidth="1.5" />
          <rect x="377" y="122" width="24" height="32" fill="#FEF3C7" stroke="#B45309" strokeWidth="1.5" />
          <text x="272" y="142" textAnchor="middle" fill="#475569" fontSize="10" fontWeight="700">
            Plasmodesmata Cell Bridges
          </text>

          {/* Animated C4 moving down & C3 moving up */}
          <motion.circle
            cx="160"
            r="5"
            fill="#035D44"
            animate={{ cy: [104, 178] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: "linear" }}
          />
          <motion.circle
            cx="389"
            r="5"
            fill="#B45309"
            animate={{ cy: [178, 104] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: "linear" }}
          />

          {/* Lower Cell: Thick-Walled Bundle Sheath Cell */}
          <rect
            x="45"
            y="150"
            width="450"
            height="112"
            rx="20"
            fill="#EFF6F2"
            stroke={step === 2 ? "#035D44" : "#1B4332"}
            strokeWidth="4.5"
          />
          <text x="64" y="170" fill="#1B4332" fontSize="11" fontWeight="700">
            Bundle Sheath Cell — Kranz Wreath (Thick Gas-Tight Wall · Rich in RuBisCO)
          </text>

          {/* Decarboxylation Box */}
          <rect x="92" y="186" width="152" height="54" rx="8" fill={step === 2 ? "#035D44" : "#FEFDFB"} stroke="#035D44" strokeWidth="1.5" />
          <text x="168" y="206" textAnchor="middle" fill={step === 2 ? "#FFFFFF" : "#1B1A18"} fontSize="10.5" fontWeight="700">
            3. Decarboxylation
          </text>
          <text x="168" y="222" textAnchor="middle" fill={step === 2 ? "#D1FAE5" : "#6B6860"} fontSize="9.5">
            C₄ acid → High CO₂ + C₃ acid
          </text>

          {/* Calvin Cycle inside Bundle Sheath */}
          <ellipse cx="325" cy="213" rx="54" ry="28" fill="#FEFDFB" stroke="#035D44" strokeWidth="2" strokeDasharray="5 3" />
          <text x="325" y="210" textAnchor="middle" fill="#035D44" fontSize="10.5" fontWeight="700">
            Calvin Cycle
          </text>
          <text x="325" y="224" textAnchor="middle" fill="#4A4842" fontSize="9">
            (RuBisCO → Sugar)
          </text>
          <line x1="244" y1="213" x2="269" y2="213" stroke="#035D44" strokeWidth="2" />
          <line x1="244" y1="226" x2="389" y2="226" stroke="#B45309" strokeWidth="1.8" strokeDasharray="4 3" />
          <line x1="389" y1="226" x2="389" y2="180" stroke="#B45309" strokeWidth="1.8" />
        </svg>
        )}
      </div>

      <div className="flex flex-col justify-between rounded-xl border border-[#E6E3DC] bg-[#F7F6F2] p-3.5 md:col-span-5">
        <div className="space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#035D44]">
            Stage Details
          </div>
          <div className="space-y-1.5">
            {C4_STEPS.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStep(st.id)}
                className={`w-full rounded-lg border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                  step === st.id
                    ? "border-[#035D44] bg-[#035D44] text-white"
                    : "border-[#E6E3DC] bg-[#FEFDFB] text-[#1B1A18] hover:border-[#035D44]"
                }`}
              >
                {st.title}
              </button>
            ))}
          </div>
          <p className="rounded-lg border border-[#E6E3DC] bg-[#FEFDFB] p-3 text-xs leading-relaxed text-[#4A4842]">
            {current.detail}
          </p>
        </div>

        <div className="mt-2 rounded-lg border border-[#E6E3DC] bg-[#FEFDFB] p-2.5 text-[11px] text-[#4A4842]">
          <strong>Examples:</strong> Maize, sorghum, and sugarcane (adapted to dry tropical climates; tolerate higher temperatures and lack photorespiration).
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 11.9 PHOTORESPIRATION & COMPLETE NCERT TABLE 11.1 (ALL 16 ROWS + RESPONSIVE STICKY HEADER)
 * ============================================================================ */
const NCERT_TABLE_11_1 = [
  { char: "Cell type in which the Calvin cycle takes place", c3: "Mesophyll", c4: "Bundle sheath" },
  { char: "Cell type in which initial carboxylation occurs", c3: "Mesophyll", c4: "Mesophyll" },
  { char: "Cell types that fix CO₂", c3: "One: Mesophyll", c4: "Two: Mesophyll & Bundle sheath" },
  { char: "Primary CO₂ acceptor", c3: "RuBP", c4: "PEP" },
  { char: "Carbons in primary CO₂ acceptor", c3: "5 carbons", c4: "3 carbons" },
  { char: "Primary CO₂ fixation product", c3: "3-PGA", c4: "OAA (Oxaloacetic acid)" },
  { char: "Carbons in primary CO₂ fixation product", c3: "3 carbons", c4: "4 carbons" },
  { char: "Does the plant have RuBisCO?", c3: "Yes", c4: "Yes" },
  { char: "Does the plant have PEPcase?", c3: "No", c4: "Yes" },
  { char: "Cells containing RuBisCO", c3: "Mesophyll", c4: "Bundle sheath" },
  { char: "CO₂ fixation rate under high light", c3: "Medium", c4: "High" },
  { char: "Photorespiration at low light intensities", c3: "Negligible", c4: "Negligible" },
  { char: "Photorespiration at high light intensities", c3: "High", c4: "Negligible" },
  { char: "Photorespiration at low CO₂ concentrations", c3: "High", c4: "Negligible" },
  { char: "Photorespiration at high CO₂ concentrations", c3: "Negligible", c4: "Negligible" },
  { char: "Temperature optimum", c3: "20–25 °C", c4: "30–40 °C" },
  { char: "Classic crop examples", c3: "Wheat, Rice, Tomato", c4: "Maize, Sorghum, Sugarcane" },
] as const;

export function NcertPhotorespirationLab() {
  const [view, setView] = useState<"rubisco" | "table">("rubisco");
  const [plantType, setPlantType] = useState<"C3" | "C4">("C3");
  const [o2Stress, setO2Stress] = useState(65); // Hot/dry stomatal closure elevates O2:CO2

  const photorespPct = plantType === "C4" ? 2 : Math.round(Math.min(45, o2Stress * 0.55));
  const carbPct = 100 - photorespPct;

  return (
    <div
      data-testid="ncert-photorespiration-lab"
      className="flex h-full flex-col justify-start gap-3 rounded-xl border border-[#E6E3DC] bg-[#FEFDFB] p-4 text-[#1B1A18]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E3DC] pb-2">
        <div>
          <div className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#6B6860]">
            NCERT Section 11.9 · RuBisCO Competitive Binding &amp; Table 11.1
          </div>
          <div className="text-sm font-bold text-[#1B1A18]">
            Photorespiration vs. C₄ Carbon Concentration
          </div>
        </div>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => setView("rubisco")}
            className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold ${
              view === "rubisco"
                ? "border-[#035D44] bg-[#035D44] text-white"
                : "border-[#E6E3DC] bg-[#F4F3F0] text-[#4A4842]"
            }`}
          >
            RuBisCO Simulator
          </button>
          <button
            type="button"
            data-testid="ncert-table-11-1-btn"
            onClick={() => setView("table")}
            className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold ${
              view === "table"
                ? "border-[#035D44] bg-[#035D44] text-white"
                : "border-[#E6E3DC] bg-[#F4F3F0] text-[#4A4842]"
            }`}
          >
            NCERT Table 11.1 (C₃ vs C₄)
          </button>
        </div>
      </div>

      {view === "rubisco" ? (
        <div className="grid flex-1 gap-4 md:grid-cols-12">
          <div className="flex flex-col justify-between md:col-span-7">
            <svg viewBox="0 0 540 225" className="w-full rounded-lg border border-[#E6E3DC] bg-[#F7F6F2]">
              {/* RuBisCO Enzyme Body */}
              <ellipse cx="215" cy="112" rx="88" ry="52" fill="#E8F2EE" stroke="#035D44" strokeWidth="2.5" />
              <text x="215" y="106" textAnchor="middle" fill="#035D44" fontSize="14" fontWeight="800">
                RuBisCO
              </text>
              <text x="215" y="123" textAnchor="middle" fill="#4A4842" fontSize="9.5" fontWeight="600">
                Active site binds CO₂ or O₂
              </text>

              {/* Incoming CO2 molecules */}
              {[0, 1, 2].map((i) => (
                <motion.g
                  key={`c-${i}`}
                  animate={{ x: [0, 95], opacity: [0, 1, 0] }}
                  transition={{ duration: 1.8, delay: i * 0.55, repeat: Infinity }}
                >
                  <circle cx="48" cy={68 + i * 16} r="10" fill="#035D44" />
                  <text x="48" y={71 + i * 16} textAnchor="middle" fill="#FFFFFF" fontSize="8" fontWeight="700">
                    CO₂
                  </text>
                </motion.g>
              ))}

              {/* Incoming O2 competing molecules (much stronger in C3 under heat/stress) */}
              {plantType === "C3" &&
                [0, 1].map((i) => (
                  <motion.g
                    key={`o-${i}`}
                    animate={{ x: [0, 95], opacity: [0, 1, 0] }}
                    transition={{ duration: Math.max(0.9, 2.3 - o2Stress / 65), delay: i * 0.7, repeat: Infinity }}
                  >
                    <circle cx="48" cy={146 + i * 24} r="10" fill="#B45309" />
                    <text x="48" y={149 + i * 24} textAnchor="middle" fill="#FFFFFF" fontSize="8" fontWeight="700">
                      O₂
                    </text>
                  </motion.g>
                ))}

              {/* Productive Output Branch */}
              <rect x="338" y="34" width="184" height="62" rx="8" fill="#EFF6F2" stroke="#035D44" strokeWidth="1.6" />
              <text x="430" y="56" textAnchor="middle" fill="#035D44" fontSize="11" fontWeight="700">
                Carboxylation ({carbPct}%)
              </text>
              <text x="430" y="74" textAnchor="middle" fill="#1B1A18" fontSize="10">
                RuBP + CO₂ → 2 × 3-PGA (3C)
              </text>
              <text x="430" y="88" textAnchor="middle" fill="#4A4842" fontSize="9">
                Feeds Calvin Cycle → Sugars
              </text>

              {/* Wasteful Photorespiration Branch */}
              <rect
                x="338"
                y="124"
                width="184"
                height="68"
                rx="8"
                fill={photorespPct > 10 ? "#FEF3C7" : "#F4F3F0"}
                stroke={photorespPct > 10 ? "#B45309" : "#D6D3CB"}
                strokeWidth="1.6"
              />
              <text x="430" y="145" textAnchor="middle" fill={photorespPct > 10 ? "#92400E" : "#6B6860"} fontSize="11" fontWeight="700">
                Photorespiration ({photorespPct}%)
              </text>
              <text x="430" y="162" textAnchor="middle" fill="#1B1A18" fontSize="9.5">
                1 PGA + 1 Phosphoglycolate (2C)
              </text>
              <text x="430" y="178" textAnchor="middle" fill="#92400E" fontSize="9" fontWeight="600">
                No sugar · No ATP/NADPH · Releases CO₂
              </text>

              <line x1="303" y1="96" x2="338" y2="66" stroke="#035D44" strokeWidth="2" />
              <line x1="303" y1="128" x2="338" y2="156" stroke="#B45309" strokeWidth="2" strokeDasharray="4 3" />
            </svg>

            <div className="mt-2 flex flex-wrap items-center gap-3">
              <div className="inline-flex rounded-lg border border-[#E6E3DC] bg-[#F4F3F0] p-0.5 text-xs font-bold">
                {(["C3", "C4"] as const).map((pt) => (
                  <button
                    key={pt}
                    type="button"
                    onClick={() => setPlantType(pt)}
                    className={`rounded-md px-3 py-1 ${
                      plantType === pt ? "bg-[#035D44] text-white" : "text-[#4A4842]"
                    }`}
                  >
                    {pt === "C3" ? "C₃ Plant (Wheat / Rice)" : "C₄ Plant (Maize / Sorghum)"}
                  </button>
                ))}
              </div>
              <div className="flex flex-1 items-center gap-2 text-xs">
                <span className="font-semibold text-[#6B6860]">O₂ : CO₂ Stress</span>
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={o2Stress}
                  onChange={(e) => setO2Stress(Number(e.target.value))}
                  className="flex-1 accent-[#B45309]"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-[#E6E3DC] bg-[#F7F6F2] p-3.5 md:col-span-5">
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#035D44]">
                Why C₄ Crops Have Higher Yield
              </div>
              <p className="text-xs leading-relaxed text-[#4A4842]">
                {plantType === "C3"
                  ? "In C₃ plants, RuBisCO sits directly in mesophyll cells. When O₂ rises relative to CO₂, RuBisCO binds O₂ instead of CO₂—forming one PGA and one 2-carbon phosphoglycolate. Photorespiration makes zero sugar, consumes ATP, and releases CO₂."
                  : "In C₄ plants, decarboxylation of C₄ acids inside thick-walled bundle sheath cells floods RuBisCO with high intracellular CO₂. This guarantees RuBisCO acts as a carboxylase, eliminating photorespiration and boosting productivity!"}
              </p>
            </div>
            <div className="rounded-lg border border-[#E6E3DC] bg-[#FEFDFB] p-2.5 text-[11px] text-[#4A4842]">
              <strong>NCERT Fact:</strong> RuBisCO is the most abundant enzyme on Earth because its active site can bind both CO₂ and O₂ competitively.
            </div>
          </div>
        </div>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-label="NCERT Table 11.1 comparison between C3 and C4 plants"
          className="edux-thin-scroll max-h-[380px] flex-1 overflow-auto rounded-lg border border-[#E6E3DC]"
        >
          <table className="w-full border-separate border-spacing-0 text-left text-xs">
            <caption className="sr-only">
              Complete NCERT Table 11.1 comparing C3 and C4 photosynthetic pathways
            </caption>
            <thead className="sticky top-0 z-10">
              <tr className="bg-[#035D44] text-[11px] font-bold text-white">
                <th className="border-b border-[#024936] px-3 py-2">Characteristic (NCERT Table 11.1)</th>
                <th className="border-b border-[#024936] px-3 py-2">C₃ Plants</th>
                <th className="border-b border-[#024936] px-3 py-2 text-[#C5E000]">C₄ Plants</th>
              </tr>
            </thead>
            <tbody>
              {NCERT_TABLE_11_1.map((row, i) => (
                <tr
                  key={row.char}
                  className={i % 2 === 0 ? "bg-[#FEFDFB]" : "bg-[#F7F6F2]"}
                >
                  <th scope="row" className="border-b border-[#E6E3DC] px-3 py-1.5 font-semibold text-[#1B1A18]">
                    {row.char}
                  </th>
                  <td className="border-b border-[#E6E3DC] px-3 py-1.5 text-[#4A4842]">{row.c3}</td>
                  <td className="border-b border-[#E6E3DC] px-3 py-1.5 font-semibold text-[#035D44]">{row.c4}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
