"use client";

import React, { useState } from "react";
import type { ApprovedDiagramId } from "@edux/schemas";

type Lang = "en" | "ml";
const T = (lang: Lang, en: string, ml: string) => (lang === "ml" ? ml : en);

/**
 * Scientifically & mathematically accurate, editorial textbook-grade SVG diagram plates.
 * Replaces generic box-and-arrow charts with dimensionally accurate schematics across
 * Physics, Biology, Earth Science, Mathematics, and Geography, with full EN/ML labels.
 */

export function AccurateWaterCyclePlate({
  temperatureC = 28,
  activeId,
  lang = "en",
}: {
  temperatureC?: number;
  activeId?: string | null;
  lang?: Lang;
}) {
  const rate = Math.max(0.25, Math.min(1.6, (temperatureC - 8) / 28));
  const hi = (id: string) => activeId === id;
  return (
    <div className="overflow-hidden rounded-2xl border border-[#DFDBD2] bg-[#FCFBF8] p-3 shadow-xs">
      <svg viewBox="0 0 880 430" className="block h-auto w-full" role="img" aria-label="Hydrological Water Cycle Cross-Section">
        <defs>
          <linearGradient id="wc-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#DCEEFB" />
            <stop offset="68%" stopColor="#F3F9FD" />
            <stop offset="100%" stopColor="#FAF6EC" />
          </linearGradient>
          <linearGradient id="wc-ocean" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1D6FA5" />
            <stop offset="100%" stopColor="#12456B" />
          </linearGradient>
          <linearGradient id="wc-ground" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#D6C7A9" />
            <stop offset="100%" stopColor="#8E795E" />
          </linearGradient>
          <marker id="wc-arr-teal" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0 1.5 L9 5 L0 8.5 Z" fill="#0F766E" />
          </marker>
          <marker id="wc-arr-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0 1.5 L9 5 L0 8.5 Z" fill="#1D4ED8" />
          </marker>
          <marker id="wc-arr-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0 1.5 L9 5 L0 8.5 Z" fill="#B45309" />
          </marker>
        </defs>

        <rect width="880" height="430" fill="url(#wc-sky)" rx="12" />

        {/* Altitude / Thermal Band Indicators */}
        <line x1="28" y1="115" x2="852" y2="115" stroke="#94A3B8" strokeDasharray="5 5" strokeWidth="1" opacity="0.55" />
        <text x="848" y="109" textAnchor="end" fontSize="11" fontWeight="600" fill="#475569">
          {T(lang, "Cool Upper Troposphere (Condensation Altitude ~ 2–4 km)", "തണുത്ത മുകൾവായു (മേഘരൂപീകരണ ഉയരം)")}
        </text>

        {/* Sun & Solar Radiation Rays */}
        <g>
          <circle cx="96" cy="68" r={26 + rate * 6} fill="#FDE68A" opacity="0.55" />
          <circle cx="96" cy="68" r="22" fill="#D97706" stroke={hi("sun") ? "#141413" : "none"} strokeWidth="3" />
          <line x1="114" y1="92" x2="180" y2="296" stroke="#B45309" strokeWidth="2" strokeDasharray="6 4" markerEnd="url(#wc-arr-amber)" />
          <line x1="122" y1="84" x2="245" y2="296" stroke="#B45309" strokeWidth="2" strokeDasharray="6 4" markerEnd="url(#wc-arr-amber)" />
          <text x="140" y="64" fontSize="12.5" fontWeight="700" fill="#92400E">
            {T(lang, `1. Solar Radiation (${Math.round(temperatureC)}°C)`, `1. സൗരോർജ്ജം (${Math.round(temperatureC)}°C)`)}
          </text>
        </g>

        {/* Subsurface Bedrock & Groundwater Aquifer */}
        <path d="M0 365 L880 365 L880 430 L0 430 Z" fill="url(#wc-ground)" />
        <path d="M370 388 Q620 382 860 392 L860 418 L370 412 Z" fill="#1E6091" opacity="0.5" />
        <text x="645" y="407" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#F8FAFC">
          {T(lang, "Groundwater Aquifer & Percolation → Sea", "ഭൂഗർഭജല ശേഖരം → സമുദ്രത്തിലേക്ക്")}
        </text>

        {/* Landform & Western Ghats Mountain Slope */}
        <path
          d="M360 365 Q435 322 525 278 L635 170 L725 215 L815 142 L880 198 L880 365 Z"
          fill="#2D6A4F"
        />
        <path
          d="M635 170 L672 204 L615 205 Z M815 142 L846 178 L788 180 Z"
          fill="#64748B"
          opacity="0.45"
        />

        {/* Ocean Basin */}
        <path d="M0 315 Q185 308 380 318 L380 368 L0 368 Z" fill="url(#wc-ocean)" />
        <text x="175" y="348" textAnchor="middle" fontSize="13" fontWeight="700" fill="#FFFFFF">
          {T(lang, "Ocean & Surface Reservoir (Liquid H₂O)", "സമുദ്രവും ജലാശയങ്ങളും (ദ്രാവക ജലം)")}
        </text>

        {/* Rising Evaporation Vectors */}
        {[155, 225, 295].map((x, idx) => (
          <g key={x}>
            <path
              d={`M ${x} 302 Q ${x - 10} 230 ${x + 12} 152`}
              fill="none"
              stroke="#0F766E"
              strokeWidth={1.8 + rate * 0.9}
              strokeDasharray="5 4"
              markerEnd="url(#wc-arr-teal)"
            />
            <circle r="3.5" fill="#0F766E">
              <animateMotion
                dur={`${Math.max(1.2, 2.8 - rate * 0.9 + idx * 0.25)}s`}
                repeatCount="indefinite"
                path={`M ${x} 302 Q ${x - 10} 230 ${x + 12} 152`}
              />
            </circle>
          </g>
        ))}
        <rect x="132" y="206" width="194" height="30" rx="6" fill="#FFFFFF" stroke="#0F766E" strokeWidth="1.5" />
        <text x="229" y="225" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0F766E">
          {T(lang, "2. Evaporation (Liquid → Gas)", "2. ബാഷ്പീകരണം (ദ്രാവകം → നീരാവി)")}
        </text>

        {/* Advection / Wind Transport */}
        <path d="M335 128 Q430 100 505 98" fill="none" stroke="#475569" strokeWidth="2" markerEnd="url(#wc-arr-teal)" />

        {/* Accurate Cumulus / Nimbus Condensation Clouds */}
        <g>
          <path
            d="M520 112 C495 112 488 85 510 78 C516 55 552 48 574 62 C595 45 642 52 652 74 C678 76 684 112 656 112 Z"
            fill="#E2E8F0"
            stroke={hi("condensation") ? "#141413" : "#94A3B8"}
            strokeWidth={hi("condensation") ? "3" : "1.5"}
          />
          <text x="588" y="88" textAnchor="middle" fontSize="12" fontWeight="700" fill="#1E293B">
            {T(lang, "3. Condensation (Gas → Droplets)", "3. സാന്ദ്രീകരണം (മേഘങ്ങൾ)")}
          </text>
        </g>

        {/* Orographic Precipitation (Strictly falling vertically/windward from cloud base to mountain) */}
        {[530, 560, 590, 620, 648].map((rx, idx) => (
          <g key={rx}>
            <line
              x1={rx}
              y1="118"
              x2={rx - 6}
              y2="215"
              stroke="#1D4ED8"
              strokeWidth="1.8"
              strokeDasharray="6 6"
              markerEnd={idx === 2 ? "url(#wc-arr-blue)" : undefined}
            />
          </g>
        ))}
        <rect x="498" y="148" width="184" height="28" rx="6" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="1.5" />
        <text x="590" y="166" textAnchor="middle" fontSize="12" fontWeight="700" fill="#1D4ED8">
          {T(lang, "4. Precipitation (Rainfall)", "4. വർഷപാതം (മഴ)")}
        </text>

        {/* Surface River Runoff Channel returning to ocean */}
        <path
          d="M625 225 Q545 278 468 308 T372 324"
          fill="none"
          stroke="#2563EB"
          strokeWidth="9"
          strokeLinecap="round"
        />
        <path
          d="M625 225 Q545 278 468 308 T372 324"
          fill="none"
          stroke="#BAE6FD"
          strokeWidth="2.5"
          strokeDasharray="8 8"
        />
        <rect x="445" y="294" width="188" height="28" rx="6" fill="#FFFFFF" stroke="#1E40AF" strokeWidth="1.5" />
        <text x="539" y="312" textAnchor="middle" fontSize="12" fontWeight="700" fill="#1E3A8A">
          {T(lang, "5. Surface Runoff & Collection", "5. നീരൊഴുക്കും ജലസംഭരണവും")}
        </text>

        {/* Infiltration arrows down into groundwater */}
        <line x1="695" y1="290" x2="695" y2="378" stroke="#1E40AF" strokeWidth="1.8" strokeDasharray="4 3" markerEnd="url(#wc-arr-blue)" />
      </svg>
    </div>
  );
}

export function AccuratePhotosynthesisPlate({
  sunlightPct = 75,
  lang = "en",
}: {
  sunlightPct?: number;
  lang?: Lang;
}) {
  const glow = Math.max(0.2, Math.min(1, sunlightPct / 100));
  return (
    <div className="overflow-hidden rounded-2xl border border-[#DFDBD2] bg-[#FCFBF8] p-3 shadow-xs">
      <svg viewBox="0 0 880 430" className="block h-auto w-full" role="img" aria-label="Leaf Cross-Section Photosynthesis Diagram">
        <defs>
          <marker id="ps-arr-grn" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0 1.5 L9 5 L0 8.5 Z" fill="#15803D" />
          </marker>
          <marker id="ps-arr-blu" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0 1.5 L9 5 L0 8.5 Z" fill="#0369A1" />
          </marker>
          <marker id="ps-arr-amb" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0 1.5 L9 5 L0 8.5 Z" fill="#B45309" />
          </marker>
        </defs>

        <rect width="880" height="430" fill="#FAF9F5" rx="12" />

        {/* Exact Balanced Chemical Equation Header */}
        <rect x="28" y="16" width="824" height="40" rx="8" fill="#14241E" />
        <text x="440" y="41" textAnchor="middle" fontSize="14.5" fontWeight="700" fill="#FAF8F4">
          6 CO₂ + 6 H₂O + {T(lang, `Sunlight (${Math.round(sunlightPct)}%)`, `സൂര്യപ്രകാശം (${Math.round(sunlightPct)}%)`)}  →  C₆H₁₂O₆ (Glucose) + 6 O₂
        </text>

        {/* Sunlight Photons hitting Upper Epidermis */}
        {[240, 340, 440, 540].map((x) => (
          <line
            key={x}
            x1={x - 24}
            y1="66"
            x2={x}
            y2="122"
            stroke="#D97706"
            strokeWidth={1.5 + glow * 1.8}
            opacity={0.35 + glow * 0.65}
            markerEnd="url(#ps-arr-amb)"
          />
        ))}
        <text x="60" y="96" fontSize="12" fontWeight="700" fill="#92400E">
          {T(lang, "Light Energy (Photons)", "സൂര്യപ്രകാശ ഊർജ്ജം")}
        </text>

        {/* Leaf Transverse Cross-Section Frame */}
        <rect x="190" y="114" width="500" height="16" rx="4" fill="#A7F3D0" stroke="#065F46" strokeWidth="1.2" />
        <text x="178" y="126" textAnchor="end" fontSize="11.5" fontWeight="700" fill="#065F46">
          {T(lang, "Upper Epidermis", "മേൽപ്പുറം")}
        </text>

        {/* Palisade Mesophyll Layer with Columnar Cells & Chloroplasts */}
        <rect x="190" y="130" width="500" height="84" fill="#DCFCE7" stroke="#15803D" strokeWidth="1.4" />
        {Array.from({ length: 10 }).map((_, idx) => {
          const cx = 200 + idx * 48;
          return (
            <g key={idx}>
              <rect x={cx} y="136" width="42" height="72" rx="8" fill="#BBF7D0" stroke="#15803D" strokeWidth="1.2" />
              <ellipse cx={cx + 14} cy="154" rx="6" ry="3.5" fill="#15803D" opacity={0.5 + glow * 0.5} />
              <ellipse cx={cx + 28} cy="172" rx="6" ry="3.5" fill="#15803D" opacity={0.5 + glow * 0.5} />
              <ellipse cx={cx + 16} cy="192" rx="6" ry="3.5" fill="#15803D" opacity={0.5 + glow * 0.5} />
            </g>
          );
        })}
        <text x="178" y="176" textAnchor="end" fontSize="11.5" fontWeight="700" fill="#14532D">
          {T(lang, "Palisade Cells (Chloroplasts)", "ഹരിതകണങ്ങൾ")}
        </text>

        {/* Spongy Mesophyll & Central Vascular Bundle (Xylem + Phloem) */}
        <rect x="190" y="214" width="500" height="92" fill="#F0FDF4" stroke="#15803D" strokeWidth="1.4" />
        {[245, 315, 560, 635].map((sx, idx) => (
          <circle key={sx} cx={sx} cy={idx % 2 === 0 ? 255 : 272} r="22" fill="#BBF7D0" stroke="#16A34A" strokeWidth="1.2" />
        ))}
        {/* Vascular Bundle (Xylem = Blue H2O, Phloem = Amber Glucose) */}
        <circle cx="440" cy="260" r="36" fill="#FFFFFF" stroke="#065F46" strokeWidth="2" />
        <path d="M440 224 A36 36 0 0 0 440 296 Z" fill="#DBEAFE" stroke="#0369A1" strokeWidth="1.2" />
        <path d="M440 224 A36 36 0 0 1 440 296 Z" fill="#FEF3C7" stroke="#B45309" strokeWidth="1.2" />
        <text x="422" y="258" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#0369A1">Xylem</text>
        <text x="422" y="271" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0369A1">H₂O</text>
        <text x="459" y="258" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#92400E">Phloem</text>
        <text x="459" y="271" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#92400E">Sugar</text>

        {/* Water intake arrow from Roots into Xylem */}
        <line x1="70" y1="260" x2="396" y2="260" stroke="#0369A1" strokeWidth="2.4" markerEnd="url(#ps-arr-blu)" />
        <text x="180" y="248" textAnchor="end" fontSize="11.5" fontWeight="700" fill="#0369A1">
          {T(lang, "H₂O from Roots", "വേരുകളിൽ നിന്ന് ജലം")}
        </text>

        {/* Glucose export arrow from Phloem */}
        <line x1="484" y1="260" x2="825" y2="260" stroke="#B45309" strokeWidth="2.4" markerEnd="url(#ps-arr-amb)" />
        <text x="706" y="248" fontSize="11.5" fontWeight="700" fill="#92400E">
          {T(lang, "Glucose (C₆H₁₂O₆) Out", "ഗ്ലൂക്കോസ് (ആഹാരം)")}
        </text>

        {/* Lower Epidermis with Guard-Cell Stoma Pore */}
        <rect x="190" y="306" width="215" height="16" rx="4" fill="#A7F3D0" stroke="#065F46" strokeWidth="1.2" />
        <rect x="475" y="306" width="215" height="16" rx="4" fill="#A7F3D0" stroke="#065F46" strokeWidth="1.2" />
        {/* Guard Cells flanking open stoma */}
        <ellipse cx="416" cy="314" rx="13" ry="9" fill="#15803D" />
        <ellipse cx="464" cy="314" rx="13" ry="9" fill="#15803D" />
        <text x="706" y="319" fontSize="11.5" fontWeight="700" fill="#065F46">
          {T(lang, "Lower Epidermis & Stoma Pore", "ആസ്യരന്ധ്രം (Stoma)")}
        </text>

        {/* Gas Exchange through Stoma: CO2 In, O2 Out */}
        <path d="M385 388 Q425 360 434 312" fill="none" stroke="#475569" strokeWidth="2.5" markerEnd="url(#ps-arr-grn)" />
        <text x="372" y="405" textAnchor="end" fontSize="12.5" fontWeight="700" fill="#334155">
          {T(lang, "CO₂ Enters via Stomata", "CO₂ അകത്തേക്ക്")}
        </text>

        <path d="M446 312 Q456 360 498 388" fill="none" stroke="#15803D" strokeWidth="2.5" markerEnd="url(#ps-arr-grn)" />
        <text x="508" y="405" fontSize="12.5" fontWeight="700" fill="#15803D">
          {T(lang, "O₂ Released into Air", "O₂ പുറത്തേക്ക്")}
        </text>
      </svg>
    </div>
  );
}

export function AccurateElectricCircuitPlate({ lang = "en" }: { lang?: Lang }) {
  const [closed, setClosed] = useState(true);
  return (
    <div className="space-y-3 rounded-2xl border border-[#DFDBD2] bg-[#FCFBF8] p-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-[#161816]">
          {T(lang, "IEC Standard Series Circuit Schematic", "വൈദ്യുത സർക്യൂട്ട് ഡയഗ്രം")}
        </span>
        <button
          type="button"
          onClick={() => setClosed((c) => !c)}
          className={`rounded-lg border px-3 py-1 text-xs font-bold transition ${
            closed
              ? "border-[#184E3B] bg-[#184E3B] text-white"
              : "border-[#B44C2E] bg-[#FDF2EE] text-[#B44C2E]"
          }`}
        >
          {closed
            ? T(lang, "Switch: CLOSED (Current Flows)", "സ്വിച്ച്: അടച്ചിരിക്കുന്നു (പ്രവാഹമുണ്ട്)")
            : T(lang, "Switch: OPEN (No Current)", "സ്വിച്ച്: തുറന്നിരിക്കുന്നു (പ്രവാഹമില്ല)")}
        </button>
      </div>

      <svg viewBox="0 0 840 340" className="block h-auto w-full" role="img" aria-label="Series Electric Circuit">
        <rect width="840" height="340" fill="#FFFFFF" rx="10" />
        {/* Conductive Wire Loop */}
        <path d="M160 130 L160 70 L360 70" fill="none" stroke="#1E293B" strokeWidth="3.5" />
        <path d="M475 70 L680 70 L680 140" fill="none" stroke="#1E293B" strokeWidth="3.5" />
        <path d="M680 212 L680 275 L160 275 L160 202" fill="none" stroke="#1E293B" strokeWidth="3.5" />

        {/* Accurate Battery Cell Symbol (Long Thin = +, Short Thick = -) */}
        <line x1="128" y1="150" x2="192" y2="150" stroke="#1E293B" strokeWidth="3" />
        <line x1="142" y1="176" x2="178" y2="176" stroke="#1E293B" strokeWidth="7" />
        <line x1="160" y1="130" x2="160" y2="150" stroke="#1E293B" strokeWidth="3.5" />
        <line x1="160" y1="176" x2="160" y2="202" stroke="#1E293B" strokeWidth="3.5" />
        <text x="112" y="146" fontSize="18" fontWeight="800" fill="#B44C2E">+</text>
        <text x="114" y="186" fontSize="20" fontWeight="800" fill="#243B6B">−</text>
        <text x="64" y="168" textAnchor="middle" fontSize="12" fontWeight="700" fill="#334155">1.5 V Cell</text>

        {/* Interactive SPST Knife Switch */}
        <circle cx="364" cy="70" r="6" fill="#1E293B" />
        <circle cx="472" cy="70" r="6" fill="#1E293B" />
        <line
          x1="364"
          y1="70"
          x2={closed ? 472 : 458}
          y2={closed ? 70 : 28}
          stroke={closed ? "#184E3B" : "#B44C2E"}
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <text x="418" y="106" textAnchor="middle" fontSize="12" fontWeight="700" fill="#334155">
          {closed ? T(lang, "Closed Switch", "അടച്ച സ്വിച്ച്") : T(lang, "Open Switch (Gap)", "തുറന്ന സ്വിച്ച്")}
        </text>

        {/* Incandescent Lamp Symbol */}
        {closed && <circle cx="680" cy="176" r="52" fill="#FDE68A" opacity="0.55" />}
        <circle cx="680" cy="176" r="34" fill={closed ? "#FEF3C7" : "#F8FAFC"} stroke="#1E293B" strokeWidth="3" />
        <path d="M662 176 Q671 156 680 176 T698 176" fill="none" stroke={closed ? "#D97706" : "#64748B"} strokeWidth="3" />
        <text x="760" y="176" textAnchor="middle" fontSize="12" fontWeight="700" fill="#334155">
          {closed ? T(lang, "Bulb ON", "ബൾബ് കത്തുന്നു") : T(lang, "Bulb OFF", "ബൾബ് അണഞ്ഞു")}
        </text>

        {/* Animated Conventional Current Flow Packets (ONLY when switch is closed!) */}
        {closed &&
          [0, 0.9, 1.8, 2.7].map((delay) => (
            <circle key={delay} r="5.5" fill="#B44C2E">
              <animateMotion
                dur="3.6s"
                begin={`${delay}s`}
                repeatCount="indefinite"
                path="M160 130 L160 70 L680 70 L680 275 L160 275 L160 202"
              />
            </circle>
          ))}

        <text x="420" y="306" textAnchor="middle" fontSize="12" fontWeight="600" fill="#475569">
          {closed
            ? T(lang, "Conventional Current flows from + terminal through the closed loop to − terminal", "വൈദ്യുത പ്രവാഹം + ധ്രുവത്തിൽ നിന്ന് അടച്ച പാതയിലൂടെ − ധ്രുവത്തിലേക്ക് ഒഴുകുന്നു")
            : T(lang, "Air gap breaks the conducting path: I = 0 A", "വായു വിടവ് കാരണം വൈദ്യുത പ്രവാഹം നിലയ്ക്കുന്നു (I = 0 A)")}
        </text>
      </svg>
    </div>
  );
}

export function AccurateNumberLinePlate({ lang = "en" }: { lang?: Lang }) {
  const [tenths, setTenths] = useState(5); // 0 to 20 -> 0.0 to 2.0
  const val = tenths / 10;
  const xPos = 80 + (tenths / 20) * 720;

  return (
    <div className="space-y-3 rounded-2xl border border-[#DFDBD2] bg-[#FCFBF8] p-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-bold text-[#161816]">
          {T(lang, "Precision Number Line (0 to 2 in Tenths)", "കൃത്യമായ സംഖ്യാരേഖ (0 മുതൽ 2 വരെ)")}
        </span>
        <span className="rounded-md bg-[#14241E] px-2.5 py-1 font-mono font-bold text-white">
          x = {val.toFixed(1)} ({tenths}/10)
        </span>
      </div>

      <svg viewBox="0 0 880 180" className="block h-auto w-full" role="img" aria-label="Precision Number Line">
        <rect width="880" height="180" fill="#FFFFFF" rx="10" />
        {/* Distance segment from 0 to x */}
        <line x1="80" y1="95" x2={xPos} y2="95" stroke="#184E3B" strokeWidth="6" strokeLinecap="round" />
        {/* Main Axis */}
        <line x1="52" y1="95" x2="828" y2="95" stroke="#1E293B" strokeWidth="2.5" />
        <polygon points="828,89 842,95 828,101" fill="#1E293B" />

        {Array.from({ length: 21 }).map((_, i) => {
          const x = 80 + (i / 20) * 720;
          const isMajor = i % 5 === 0;
          const isWhole = i % 10 === 0;
          return (
            <g key={i} onClick={() => setTenths(i)} className="cursor-pointer">
              <line
                x1={x}
                y1={isWhole ? 75 : isMajor ? 82 : 88}
                x2={x}
                y2={isWhole ? 115 : isMajor ? 108 : 102}
                stroke={isWhole ? "#161816" : "#64748B"}
                strokeWidth={isWhole ? 3 : 1.5}
              />
              {isMajor && (
                <text x={x} y="136" textAnchor="middle" fontSize={isWhole ? 14 : 11.5} fontWeight={isWhole ? 800 : 600} fill="#1E293B">
                  {(i / 10).toFixed(isWhole ? 0 : 1)}
                </text>
              )}
            </g>
          );
        })}

        {/* Active Marker Pin */}
        <circle cx={xPos} cy="95" r="9" fill="#B44C2E" stroke="#FFFFFF" strokeWidth="3" />
        <rect x={xPos - 36} y="24" width="72" height="28" rx="6" fill="#B44C2E" />
        <text x={xPos} y="43" textAnchor="middle" fontSize="13" fontWeight="700" fill="#FFFFFF">
          {val.toFixed(1)}
        </text>
      </svg>

      <input
        type="range"
        min={0}
        max={20}
        value={tenths}
        aria-label="Position on number line"
        onChange={(e) => setTenths(Number(e.target.value))}
        className="w-full accent-[#184E3B]"
      />
    </div>
  );
}

export function AccurateKeralaWatershedPlate({ lang = "en" }: { lang?: Lang }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#DFDBD2] bg-[#FCFBF8] p-3 shadow-xs">
      <svg viewBox="0 0 880 390" className="block h-auto w-full" role="img" aria-label="Kerala East-to-West Elevation and Watershed Profile">
        <rect width="880" height="390" fill="#F6FAFC" rx="12" />
        {/* Elevation Grid */}
        {[80, 170, 260, 320].map((y, idx) => (
          <g key={y}>
            <line x1="65" y1={y} x2="845" y2={y} stroke="#CBD5E1" strokeDasharray="4 4" strokeWidth="1" />
            <text x="58" y={y + 4} textAnchor="end" fontSize="10.5" fontWeight="600" fill="#64748B">
              {["1500m", "600m", "75m", "0m"][idx]}
            </text>
          </g>
        ))}

        {/* Arabian Sea (West) */}
        <rect x="65" y="320" width="185" height="50" fill="#1D6FA5" />
        <text x="155" y="350" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#FFFFFF">
          {T(lang, "Arabian Sea (West)", "അറബിക്കടൽ (പടിഞ്ഞാറ്)")}
        </text>

        {/* Coastal Lowland -> Midland -> Western Ghats Highland Cross-Section */}
        <path
          d="M240 320 L355 312 Q475 292 585 245 L715 110 L815 92 L845 140 L845 370 L240 370 Z"
          fill="#2D6A4F"
        />
        <path d="M240 320 L365 312 L365 370 L240 370 Z" fill="#C9B79C" opacity="0.65" />

        {/* West-flowing River (Periyar / Bharathapuzha) */}
        <path d="M745 116 Q635 205 510 278 T246 322" fill="none" stroke="#38BDF8" strokeWidth="6" strokeLinecap="round" />

        {/* Region Callouts */}
        <rect x="615" y="42" width="215" height="38" rx="6" fill="#14241E" />
        <text x="722" y="65" textAnchor="middle" fontSize="12" fontWeight="700" fill="#FFFFFF">
          {T(lang, "Western Ghats (>600m)", "പശ്ചിമഘട്ടം (മലനാട്)")}
        </text>

        <rect x="415" y="182" width="210" height="38" rx="6" fill="#FFFFFF" stroke="#184E3B" strokeWidth="1.5" />
        <text x="520" y="205" textAnchor="middle" fontSize="12" fontWeight="700" fill="#184E3B">
          {T(lang, "Midlands · 41 West-Flowing Rivers", "ഇടനാട് · 41 പടിഞ്ഞാറൻ നദികൾ")}
        </text>

        <rect x="220" y="254" width="175" height="34" rx="6" fill="#FFFFFF" stroke="#1D6FA5" strokeWidth="1.5" />
        <text x="307" y="275" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#1D6FA5">
          {T(lang, "Backwaters & Coast", "തീരദേശവും കായലുകളും")}
        </text>
      </svg>
    </div>
  );
}

export function AccurateFoodChainPlate({ lang = "en" }: { lang?: Lang }) {
  const tiers = [
    { y: 52, w: 180, fill: "#B44C2E", title: T(lang, "Apex Consumer (Hawk)", "ഉന്നത ഉപഭോക്താവ്"), energy: "1 kcal" },
    { y: 124, w: 320, fill: "#D97706", title: T(lang, "Secondary Consumer (Frog / Snake)", "ദ്വിതീയ ഉപഭോക്താവ്"), energy: "10 kcal" },
    { y: 196, w: 470, fill: "#243B6B", title: T(lang, "Primary Consumer (Grasshopper)", "പ്രാഥമിക ഉപഭോക്താവ്"), energy: "100 kcal" },
    { y: 268, w: 620, fill: "#184E3B", title: T(lang, "Producers (Green Plants · Photosynthesis)", "ഉൽപ്പാദകർ (ഹരിതസസ്യങ്ങൾ)"), energy: "1,000 kcal" },
  ];
  return (
    <div className="overflow-hidden rounded-2xl border border-[#DFDBD2] bg-[#FCFBF8] p-3 shadow-xs">
      <svg viewBox="0 0 880 370" className="block h-auto w-full" role="img" aria-label="Ecological 10% Energy Pyramid">
        <rect width="880" height="370" fill="#FFFFFF" rx="12" />
        <text x="440" y="30" textAnchor="middle" fontSize="14" fontWeight="800" fill="#161816">
          {T(lang, "Ecological Trophic Pyramid — 10% Energy Transfer Law", "ആഹാരശൃംഖല & 10% ഊർജ്ജ കൈമാറ്റ നിയമം")}
        </text>
        {tiers.map((tier) => (
          <g key={tier.energy}>
            <rect x={440 - tier.w / 2} y={tier.y} width={tier.w} height="58" rx="8" fill={tier.fill} />
            <text x="440" y={tier.y + 25} textAnchor="middle" fontSize="13" fontWeight="700" fill="#FFFFFF">
              {tier.title}
            </text>
            <text x="440" y={tier.y + 45} textAnchor="middle" fontSize="11.5" fontWeight="600" fill="#FDE68A">
              {tier.energy}
            </text>
          </g>
        ))}
        <text x="440" y="352" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="#475569">
          {T(lang, "Only ~10% of stored energy passes to the next trophic level; ~90% is used for life processes & heat.", "ഓരോ തലത്തിലേക്കും ഏകദേശം 10% ഊർജ്ജം മാത്രമാണ് കൈമാറുന്നത്.")}
        </text>
      </svg>
    </div>
  );
}

export function AccurateDigestivePlate({ lang = "en" }: { lang?: Lang }) {
  const steps = [
    { y: 42, title: T(lang, "1. Oral Cavity & Salivary Glands", "1. വായും ഉമിനീരും"), desc: T(lang, "Teeth grind food; salivary amylase starts breaking starch into maltose.", "പല്ലുകൾ ചവയ്ക്കുകയും ഉമിനീർ അന്നജത്തെ വിഘടിപ്പിക്കുകയും ചെയ്യുന്നു."), color: "#184E3B" },
    { y: 120, title: T(lang, "2. Esophagus (Food Pipe)", "2. അന്നനാളം"), desc: T(lang, "Rhythmic muscular waves (peristalsis) move the bolus down to the stomach.", "പേശീചലനം വഴി ആഹാരം ആമാശയത്തിലേക്ക് നീങ്ങുന്നു."), color: "#243B6B" },
    { y: 198, title: T(lang, "3. Stomach (Gastric Digestion)", "3. ആമാശയം"), desc: T(lang, "Hydrochloric acid kills microbes; pepsin begins protein digestion.", "ഹൈഡ്രോക്ലോറിക് ആസിഡും എൻസൈമുകളും ആഹാരം ദഹിപ്പിക്കുന്നു."), color: "#B44C2E" },
    { y: 276, title: T(lang, "4. Small Intestine (Villi Absorption)", "4. ചെറുകുടൽ (പോഷക ആഗിരണം)"), desc: T(lang, "Bile & pancreatic juices finish digestion; villi absorb nutrients into blood.", "ദഹനം പൂർത്തിയായി പോഷകങ്ങൾ രക്തത്തിലേക്ക് ആഗിരണം ചെയ്യുന്നു."), color: "#0F766E" },
    { y: 354, title: T(lang, "5. Large Intestine", "5. വൻകുടൽ"), desc: T(lang, "Reabsorbs water and minerals before waste elimination.", "ജലവും ലവണങ്ങളും വീണ്ടും ആഗിരണം ചെയ്യുന്നു."), color: "#475569" },
  ];
  return (
    <div className="overflow-hidden rounded-2xl border border-[#DFDBD2] bg-[#FCFBF8] p-4 shadow-xs">
      <svg viewBox="0 0 880 430" className="block h-auto w-full" role="img" aria-label="Human Digestive System Pathway">
        <rect width="880" height="430" fill="#FFFFFF" rx="12" />
        {/* Stylized Anatomical Tract Silhouette (Left Column) */}
        <path d="M140 55 L140 155 C140 190 190 205 182 238 C174 265 110 260 112 295 C115 322 178 320 175 348 C172 374 128 378 140 404" fill="none" stroke="#E2E8F0" strokeWidth="26" strokeLinecap="round" />
        <path d="M140 55 L140 155 C140 190 190 205 182 238 C174 265 110 260 112 295 C115 322 178 320 175 348 C172 374 128 378 140 404" fill="none" stroke="#B44C2E" strokeWidth="6" strokeLinecap="round" />
        {steps.map((st, idx) => (
          <g key={idx}>
            <circle cx="145" cy={st.y + 26} r="10" fill={st.color} stroke="#FFFFFF" strokeWidth="3" />
            <line x1="158" y1={st.y + 26} x2="230" y2={st.y + 26} stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="4 3" />
            <rect x="234" y={st.y} width="612" height="58" rx="10" fill="#FAF9F5" stroke="#E3DFD5" strokeWidth="1.5" />
            <text x="252" y={st.y + 23} fontSize="13.5" fontWeight="800" fill={st.color}>{st.title}</text>
            <text x="252" y={st.y + 44} fontSize="12" fontWeight="500" fill="#475569">{st.desc}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export function AccuratePlantPartsPlate({ lang = "en" }: { lang?: Lang }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#DFDBD2] bg-[#FCFBF8] p-3 shadow-xs">
      <svg viewBox="0 0 880 420" className="block h-auto w-full" role="img" aria-label="Anatomy of a Flowering Plant">
        <rect width="880" height="420" fill="#FCFBF8" rx="12" />
        {/* Soil Line */}
        <rect x="0" y="295" width="880" height="125" fill="#EDE4D3" />
        <line x1="0" y1="295" x2="880" y2="295" stroke="#8E795E" strokeWidth="2.5" />

        {/* Taproot & Lateral Root Hairs */}
        <path d="M440 295 L440 392 M440 318 L392 355 M440 336 L492 368 M440 358 L405 388 M440 365 L475 395" stroke="#78350F" strokeWidth="4" strokeLinecap="round" fill="none" />
        {/* Stem */}
        <path d="M440 295 L440 105" stroke="#184E3B" strokeWidth="11" strokeLinecap="round" />
        {/* Veined Leaves */}
        <path d="M440 228 Q350 205 322 162 Q382 152 440 202 Z" fill="#2D6A4F" />
        <path d="M440 190 Q530 165 558 122 Q498 112 440 162 Z" fill="#15803D" />
        {/* Flower (Petals + Center Pistil) */}
        {[0, 60, 120, 180, 240, 300].map((deg) => (
          <ellipse
            key={deg}
            cx="440"
            cy="72"
            rx="16"
            ry="28"
            fill="#D97706"
            opacity="0.88"
            transform={`rotate(${deg} 440 94)`}
          />
        ))}
        <circle cx="440" cy="94" r="14" fill="#78350F" />

        {/* Clean Anatomical Callouts */}
        <g fontSize="12.5" fontWeight="700" fill="#161816">
          <line x1="472" y1="88" x2="605" y2="68" stroke="#94A3B8" strokeWidth="1.5" />
          <text x="615" y="72">{T(lang, "Flower — Pollination & Seed Formation", "പൂവ് — പരാഗണവും വിത്തുൽപ്പാദനവും")}</text>

          <line x1="548" y1="145" x2="605" y2="145" stroke="#94A3B8" strokeWidth="1.5" />
          <text x="615" y="149">{T(lang, "Leaves — Photosynthesis & Transpiration", "ഇലകൾ — പ്രകാശസംശ്ലേഷണം")}</text>

          <line x1="446" y1="242" x2="605" y2="242" stroke="#94A3B8" strokeWidth="1.5" />
          <text x="615" y="246">{T(lang, "Stem — Xylem (H₂O ↑) & Phloem (Food ↓)", "തണ്ട് — ജലവും ആഹാരവും കടത്തുന്നു")}</text>

          <line x1="482" y1="358" x2="605" y2="358" stroke="#94A3B8" strokeWidth="1.5" />
          <text x="615" y="362">{T(lang, "Root System — Anchors & Absorbs Water", "വേരുകൾ — ജലവും ലവണങ്ങളും വലിച്ചെടുക്കുന്നു")}</text>
        </g>
      </svg>
    </div>
  );
}

/**
 * Unified dispatcher returning the scientifically accurate diagram plate for any approved ID.
 */
export function AccurateDiagramPlate({
  diagramId,
  paramValue,
  activeId,
  lang = "en",
}: {
  diagramId: ApprovedDiagramId;
  paramValue?: number;
  activeId?: string | null;
  lang?: Lang;
}) {
  switch (diagramId) {
    case "water-cycle":
      return <AccurateWaterCyclePlate temperatureC={paramValue ?? 28} activeId={activeId} lang={lang} />;
    case "photosynthesis":
      return <AccuratePhotosynthesisPlate sunlightPct={paramValue ?? 75} lang={lang} />;
    case "electric-circuit":
      return <AccurateElectricCircuitPlate lang={lang} />;
    case "number-line":
      return <AccurateNumberLinePlate lang={lang} />;
    case "kerala-rivers-map":
      return <AccurateKeralaWatershedPlate lang={lang} />;
    case "food-chain":
      return <AccurateFoodChainPlate lang={lang} />;
    case "human-digestive-system":
      return <AccurateDigestivePlate lang={lang} />;
    case "plant-parts":
      return <AccuratePlantPartsPlate lang={lang} />;
    default:
      return null;
  }
}
