"use client";

import React, { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ComposedChart,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

/* ============================================================================
 * SHARED SCIENTIFIC SPECTRUM HELPERS (OpenStax / NCERT Fig. 11.3a-c)
 * ============================================================================ */
function gauss(x: number, mu: number, sigma: number) {
  return Math.exp(-0.5 * Math.pow((x - mu) / sigma, 2));
}

export function computePigmentValues(nm: number) {
  const chlA = Math.min(
    100,
    Math.round((0.96 * gauss(nm, 430, 19) + 0.85 * gauss(nm, 662, 17) + 0.08 * gauss(nm, 615, 22)) * 100)
  );
  const chlB = Math.min(
    100,
    Math.round((0.98 * gauss(nm, 453, 20) + 0.62 * gauss(nm, 642, 17) + 0.07 * gauss(nm, 595, 22)) * 100)
  );
  const carotenoids = Math.min(
    100,
    Math.round((0.76 * gauss(nm, 450, 24) + 0.68 * gauss(nm, 482, 20)) * 100)
  );
  // Action spectrum (O2 evolution) peaks in blue & red, stays noticeably elevated in green via accessory pigments
  const action = Math.min(
    100,
    Math.round(
      (0.95 * gauss(nm, 438, 28) +
        0.9 * gauss(nm, 665, 25) +
        0.34 * gauss(nm, 545, 58)) *
        100
    )
  );
  return { nm, chlA, chlB, carotenoids, action };
}

export function VibgyorBar({ selectedNm }: { selectedNm?: number }) {
  const pct = selectedNm ? Math.max(0, Math.min(100, ((selectedNm - 400) / 300) * 100)) : null;
  return (
    <div className="relative mt-1 px-[34px] pr-[18px]">
      <div
        className="h-2.5 w-full rounded-full border border-[#E6E3DC]"
        style={{
          background:
            "linear-gradient(90deg, #5B21B6 0%, #2563EB 18%, #06B6D4 32%, #16A34A 48%, #EAB308 66%, #EA580C 82%, #DC2626 100%)",
        }}
      />
      {pct !== null && (
        <div
          className="absolute -top-0.5 h-3.5 w-1.5 -translate-x-1/2 rounded-full border border-white bg-[#1B1A18] shadow"
          style={{ left: `calc(34px + (100% - 52px) * ${pct / 100})` }}
        />
      )}
      <div className="mt-1 flex justify-between font-mono text-[9.5px] font-semibold text-[#6B6860]">
        <span>400 nm (Violet)</span>
        <span>500 (Blue-Green)</span>
        <span>600 (Orange)</span>
        <span>700 nm (Red)</span>
      </div>
    </div>
  );
}

const CHART_TOOLTIP_STYLE = {
  backgroundColor: "#FEFDFB",
  border: "1px solid #E6E3DC",
  borderRadius: "10px",
  fontSize: "11px",
  color: "#1B1A18",
  boxShadow: "0 8px 24px rgba(27,26,24,0.08)",
};

/* ============================================================================
 * NCERT FIGURE 11.3a, 11.3b, 11.3c — Recharts Interactive Spectra Suite
 * ============================================================================ */
export function AbsorptionActionSpectraChart({
  selectedNm,
  onSelectNm,
}: {
  selectedNm?: number;
  onSelectNm?: (nm: number) => void;
}) {
  const [fig, setFig] = useState<"11.3a" | "11.3b" | "11.3c">("11.3a");

  const data = useMemo(() => {
    const rows = [];
    for (let nm = 400; nm <= 700; nm += 5) {
      rows.push(computePigmentValues(nm));
    }
    return rows;
  }, []);

  return (
    <div className="rounded-xl border border-[#E6E3DC] bg-[#FEFDFB] p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="text-[11px] font-bold text-[#1B1A18]">
          {fig === "11.3a"
            ? "Figure 11.3a · Absorption Spectrum of Pigments"
            : fig === "11.3b"
            ? "Figure 11.3b · Action Spectrum (O₂ Release)"
            : "Figure 11.3c · Action vs. Chlorophyll a Absorption"}
        </div>
        <div className="flex gap-1">
          {(
            [
              { id: "11.3a", label: "Fig. 11.3a" },
              { id: "11.3b", label: "Fig. 11.3b" },
              { id: "11.3c", label: "Fig. 11.3c" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFig(t.id)}
              className={`rounded-md border px-2 py-0.5 text-[10.5px] font-semibold transition-colors ${
                fig === t.id
                  ? "border-[#035D44] bg-[#035D44] text-white"
                  : "border-[#E6E3DC] bg-[#F7F6F2] text-[#575550] hover:bg-[#ECEAE3]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="h-[175px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          {fig === "11.3a" ? (
            <LineChart
              data={data}
              margin={{ top: 8, right: 16, left: -18, bottom: 2 }}
              onClick={(e) => {
                if (e && e.activeLabel && onSelectNm) onSelectNm(Number(e.activeLabel));
              }}
            >
              <CartesianGrid stroke="#ECEAE3" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="nm" tick={{ fontSize: 10, fill: "#6B6860" }} tickLine={false} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "#6B6860" }} tickLine={false} unit="%" />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} labelFormatter={(l) => `${l} nm`} />
              {selectedNm && <ReferenceLine x={selectedNm} stroke="#1B1A18" strokeDasharray="4 3" strokeWidth={1.5} />}
              <Line type="monotone" dataKey="chlA" name="Chlorophyll a" stroke="#035D44" strokeWidth={2.5} dot={false} />
              <Line type="monotone" dataKey="chlB" name="Chlorophyll b" stroke="#65A30D" strokeWidth={2.1} dot={false} />
              <Line type="monotone" dataKey="carotenoids" name="Carotenoids" stroke="#D97706" strokeWidth={2} strokeDasharray="5 3" dot={false} />
            </LineChart>
          ) : fig === "11.3b" ? (
            <AreaChart
              data={data}
              margin={{ top: 8, right: 16, left: -18, bottom: 2 }}
              onClick={(e) => {
                if (e && e.activeLabel && onSelectNm) onSelectNm(Number(e.activeLabel));
              }}
            >
              <defs>
                <linearGradient id="eduxActionGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#035D44" stopOpacity={0.32} />
                  <stop offset="95%" stopColor="#035D44" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#ECEAE3" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="nm" tick={{ fontSize: 10, fill: "#6B6860" }} tickLine={false} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "#6B6860" }} tickLine={false} unit="%" />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} labelFormatter={(l) => `${l} nm`} />
              {selectedNm && <ReferenceLine x={selectedNm} stroke="#1B1A18" strokeDasharray="4 3" strokeWidth={1.5} />}
              <Area type="monotone" dataKey="action" name="Rate of Photosynthesis (O₂)" stroke="#035D44" strokeWidth={2.5} fill="url(#eduxActionGrad)" />
            </AreaChart>
          ) : (
            <ComposedChart
              data={data}
              margin={{ top: 8, right: 16, left: -18, bottom: 2 }}
              onClick={(e) => {
                if (e && e.activeLabel && onSelectNm) onSelectNm(Number(e.activeLabel));
              }}
            >
              <CartesianGrid stroke="#ECEAE3" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="nm" tick={{ fontSize: 10, fill: "#6B6860" }} tickLine={false} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "#6B6860" }} tickLine={false} unit="%" />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} labelFormatter={(l) => `${l} nm`} />
              {selectedNm && <ReferenceLine x={selectedNm} stroke="#1B1A18" strokeDasharray="4 3" strokeWidth={1.5} />}
              <Area type="monotone" dataKey="chlA" name="Absorption (Chl a)" stroke="#0284C7" strokeWidth={2} fill="#E0F2FE" fillOpacity={0.55} />
              <Line type="monotone" dataKey="action" name="Rate of Photosynthesis" stroke="#1B1A18" strokeWidth={2.4} dot={false} />
            </ComposedChart>
          )}
        </ResponsiveContainer>
      </div>
      <VibgyorBar selectedNm={selectedNm} />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-[#575550]">
        <div className="flex items-center gap-3 font-semibold">
          {fig === "11.3a" && (
            <>
              <span className="text-[#035D44]">━ Chl a (Blue-green)</span>
              <span className="text-[#65A30D]">━ Chl b (Yellow-green)</span>
              <span className="text-[#D97706]">╌ Carotenoids (Yellow-orange)</span>
            </>
          )}
          {fig === "11.3b" && <span className="text-[#035D44]">━ O₂ Evolution Peak (Blue &amp; Red)</span>}
          {fig === "11.3c" && (
            <>
              <span className="text-[#1B1A18]">━ Action Spectrum</span>
              <span className="text-[#0284C7]">━ Chl a Absorption (not 1:1 overlap!)</span>
            </>
          )}
        </div>
        <span className="text-[#7A7872]">Click any point to inspect wavelength</span>
      </div>
    </div>
  );
}

/* ============================================================================
 * ENGELMANN (1843–1909) PRISM + CLADOPHORA ACTION SPECTRUM (Recharts)
 * ============================================================================ */
export function EngelmannActionSpectrumChart() {
  const data = useMemo(() => {
    const rows = [];
    for (let nm = 400; nm <= 700; nm += 10) {
      rows.push({
        nm,
        bacteria: Math.min(100, Math.round((0.92 * gauss(nm, 435, 24) + 0.88 * gauss(nm, 665, 22) + 0.14) * 100)),
      });
    }
    return rows;
  }, []);

  return (
    <div className="rounded-lg border border-[#E6E3DC] bg-[#FEFDFB] p-2.5">
      <div className="mb-1 text-[10.5px] font-bold text-[#1B1A18]">
        T.W. Engelmann · Aerobic Bacteria Accumulation Along Split Spectrum (First Action Spectrum)
      </div>
      <div className="h-[135px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 6, right: 12, left: -22, bottom: 0 }}>
            <defs>
              <linearGradient id="engGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#035D44" stopOpacity={0.4} />
                <stop offset="95%" stopColor="#035D44" stopOpacity={0.04} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#ECEAE3" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="nm" tick={{ fontSize: 9.5, fill: "#6B6860" }} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 9.5, fill: "#6B6860" }} unit="%" />
            <Tooltip contentStyle={CHART_TOOLTIP_STYLE} labelFormatter={(l) => `${l} nm`} />
            <Area type="monotone" dataKey="bacteria" name="Bacteria Density (O₂)" stroke="#035D44" strokeWidth={2.2} fill="url(#engGrad)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <VibgyorBar />
    </div>
  );
}

/* ============================================================================
 * NCERT FIGURE 11.5 — Z-SCHEME ON REAL REDOX POTENTIAL SCALE (Recharts)
 * Note: Y-axis is reversed so MORE NEGATIVE redox potential sits at TOP (higher electron energy!)
 * ============================================================================ */
const Z_SCHEME_POINTS = [
  { step: "H₂O Split", energy: -0.82, label: "2H₂O → 4H⁺ + 4e⁻ + O₂", note: "Inner thylakoid lumen side of PS II (+0.82 V)" },
  { step: "PS II (P680)", energy: -1.1, label: "P680 Ground State", note: "Absorbs 680 nm red photon (+1.10 V)" },
  { step: "e⁻ Acceptor", energy: 0.8, label: "Primary Acceptor (Pheo)", note: "Uphill jump after 680 nm excitation (−0.80 V)" },
  { step: "PQ", energy: 0.0, label: "Plastoquinone (H-carrier)", note: "Shuttles e⁻ + pumps H⁺ from stroma to lumen" },
  { step: "Cyt b₆f", energy: -0.1, label: "Cytochrome b₆f", note: "Downhill redox drop fuels proton pumping" },
  { step: "PC", energy: -0.37, label: "Plastocyanin", note: "Delivers e⁻ to PS I on lumen face" },
  { step: "PS I (P700)", energy: -0.43, label: "P700 Ground State", note: "Absorbs 700 nm red photon (+0.43 V)" },
  { step: "e⁻ Acceptor*", energy: 1.2, label: "Primary Acceptor (A₀)", note: "Second uphill jump to highest energy (−1.20 V)" },
  { step: "Fd", energy: 0.43, label: "Ferredoxin (Fd)", note: "Transfers electrons to NADP⁺ reductase (FNR)" },
  { step: "NADPH", energy: 0.32, label: "NADP⁺ + H⁺ → NADPH", note: "Stroma side reduction (−0.32 V) for Calvin Cycle" },
];

const CYCLIC_POINTS = [
  { step: "PS I (P700)", energy: -0.43, label: "P700 Reaction Centre", note: "Stroma lamellae lack PS II & NADP reductase" },
  { step: "e⁻ Acceptor*", energy: 1.2, label: "Primary Acceptor", note: "Excited by light > 680 nm" },
  { step: "Fd / PQ", energy: 0.1, label: "Cyclic ETS Return", note: "Cycles back via Cyt b₆f to make ATP only" },
  { step: "Cyt b₆f", energy: -0.1, label: "Cytochrome b₆f (ATP)", note: "Pumps H⁺ → ATP synthesis (NO NADPH, NO O₂)" },
  { step: "PC → P700", energy: -0.43, label: "Returns to P700", note: "Completes closed cyclic photophosphorylation loop" },
];

export function ZSchemeRedoxChart({
  mode = "non_cyclic",
}: {
  mode?: "non_cyclic" | "cyclic";
}) {
  const data = mode === "cyclic" ? CYCLIC_POINTS : Z_SCHEME_POINTS;
  return (
    <div className="rounded-xl border border-[#E6E3DC] bg-[#FEFDFB] p-3">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-[#1B1A18]">
          {mode === "cyclic"
            ? "Figure 11.6 · Cyclic Photophosphorylation (PS I Only · ATP Only)"
            : "Figure 11.5 · Z-Scheme Electron Transport (Redox Potential Scale)"}
        </span>
        <span className="shrink-0 whitespace-nowrap rounded bg-[#EFF6F2] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#035D44]">
          {mode === "cyclic" ? "ATP only · No O₂" : "ATP + NADPH + O₂"}
        </span>
      </div>
      <div className="h-[230px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 14, right: 16, left: -10, bottom: 6 }}>
            <CartesianGrid stroke="#ECEAE3" strokeDasharray="3 3" />
            <XAxis dataKey="step" tick={{ fontSize: 9.5, fill: "#4A4842" }} interval={0} angle={-12} textAnchor="end" height={42} />
            <YAxis
              domain={[-1.4, 1.4]}
              tick={{ fontSize: 9.5, fill: "#6B6860" }}
              tickFormatter={(v: number) => `${(-v).toFixed(1)}V`}
              label={{ value: "Redox E₀′ (V)", angle: -90, position: "insideLeft", offset: 18, style: { fontSize: 9.5, fill: "#6B6860" } }}
            />
            <Tooltip
              contentStyle={CHART_TOOLTIP_STYLE}
              formatter={(value: unknown) => [`${(-Number(value)).toFixed(2)} V`, "Redox Potential"]}
              labelFormatter={(l) => {
                const pt = data.find((d) => d.step === l);
                return pt ? `${pt.label} — ${pt.note}` : String(l);
              }}
            />
            <Line
              type="linear"
              dataKey="energy"
              stroke={mode === "cyclic" ? "#D97706" : "#035D44"}
              strokeWidth={3}
              dot={{ r: 5, fill: "#C5E000", stroke: "#035D44", strokeWidth: 2 }}
              activeDot={{ r: 7, fill: "#035D44", stroke: "#C5E000", strokeWidth: 2 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/* ============================================================================
 * NCERT FIGURE 11.10 — BLACKMAN'S LAW OF LIMITING FACTORS (Recharts)
 * ============================================================================ */
export function BlackmanLimitingFactorsChart({
  light,
  curvePoints,
  dotRatePct,
  saturationPct,
}: {
  light: number;
  curvePoints: Array<{ light: number; rate: number }>;
  dotRatePct: number;
  saturationPct: number;
}) {
  return (
    <div className="rounded-xl border border-[#E6E3DC] bg-[#FEFDFB] p-3">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-[#1B1A18]">
          Figure 11.10 · Rate of Photosynthesis vs. Light Intensity
        </span>
        <span className="font-mono text-[10px] font-semibold text-[#035D44]">
          Saturation D ≈ 10% full sun
        </span>
      </div>
      <div className="h-[175px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={curvePoints} margin={{ top: 20, right: 16, left: -16, bottom: 4 }}>
            <CartesianGrid stroke="#ECEAE3" strokeDasharray="3 3" />
            <ReferenceArea x1={0} x2={saturationPct * 0.65} fill="#C5E000" fillOpacity={0.1} label={{ value: "Region A", position: "insideTopLeft", fontSize: 9.5, fill: "#035D44" }} />
            <ReferenceArea x1={saturationPct} x2={1000} fill="#F4F3F0" fillOpacity={0.55} label={{ value: "C (Plateau)", position: "insideTopRight", fontSize: 9.5, fill: "#6B6860" }} />
            <XAxis
              dataKey="light"
              type="number"
              domain={[0, 1000]}
              tick={{ fontSize: 9.5, fill: "#6B6860" }}
              label={{ value: "Light intensity (µmol/m²/s)", position: "insideBottom", offset: -2, style: { fontSize: 9.5, fill: "#6B6860" } }}
            />
            <YAxis domain={[0, 100]} tick={{ fontSize: 9.5, fill: "#6B6860" }} unit="%" />
            <Tooltip contentStyle={CHART_TOOLTIP_STYLE} labelFormatter={(l) => `Light: ${l} µmol/m²/s`} formatter={(v: unknown) => [`${v}%`, "Relative Rate (E)"]} />
            <ReferenceLine x={saturationPct} stroke="#6B6860" strokeDasharray="4 3" label={{ value: "D", position: "top", fontSize: 10, fill: "#1B1A18" }} />
            <Line type="monotone" dataKey="rate" name="Photosynthesis Rate" stroke="#035D44" strokeWidth={2.8} dot={false} />
            <ReferenceDot x={light} y={dotRatePct} r={6} fill="#C5E000" stroke="#035D44" strokeWidth={2.5} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/* ============================================================================
 * NCERT 11.10.2 & 11.10.3 — C3 vs C4 CO2 & Temperature Response Charts
 * ============================================================================ */
export function Co2AndTempResponseCharts() {
  const [metric, setMetric] = useState<"co2" | "temp">("co2");

  const co2Data = useMemo(() => {
    const pts = [];
    for (let c = 50; c <= 600; c += 25) {
      const c4 = Math.min(100, Math.round((1 - Math.exp(-c / 115)) * 102));
      const c3 = Math.min(100, Math.round((1 - Math.exp(-c / 215)) * 98));
      pts.push({ co2: c, C3: c3, C4: c4 });
    }
    return pts;
  }, []);

  const tempData = useMemo(() => {
    const pts = [];
    for (let t = 5; t <= 48; t += 2) {
      const c3 = Math.max(4, Math.round(gauss(t, 23, 8.5) * 86));
      const c4 = Math.max(4, Math.round(gauss(t, 35, 8.8) * 100));
      pts.push({ temp: t, C3: c3, C4: c4 });
    }
    return pts;
  }, []);

  return (
    <div className="rounded-xl border border-[#E6E3DC] bg-[#FEFDFB] p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-[#1B1A18]">
          {metric === "co2"
            ? "11.10.2 · CO₂ Saturation (C₄: 360 µL/L vs. C₃: >450 µL/L)"
            : "11.10.3 · Temperature Optimum (C₃: 20–25 °C vs. C₄: 30–40 °C)"}
        </span>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => setMetric("co2")}
            className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${metric === "co2" ? "border-[#035D44] bg-[#035D44] text-white" : "border-[#E6E3DC] bg-[#F7F6F2] text-[#575550]"}`}
          >
            CO₂ Curve
          </button>
          <button
            type="button"
            onClick={() => setMetric("temp")}
            className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${metric === "temp" ? "border-[#035D44] bg-[#035D44] text-white" : "border-[#E6E3DC] bg-[#F7F6F2] text-[#575550]"}`}
          >
            Temp Curve
          </button>
        </div>
      </div>

      <div className="h-[145px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          {metric === "co2" ? (
            <LineChart data={co2Data} margin={{ top: 6, right: 14, left: -18, bottom: 2 }}>
              <CartesianGrid stroke="#ECEAE3" strokeDasharray="3 3" />
              <XAxis dataKey="co2" tick={{ fontSize: 9.5, fill: "#6B6860" }} unit="" />
              <YAxis domain={[0, 100]} tick={{ fontSize: 9.5, fill: "#6B6860" }} unit="%" />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} labelFormatter={(l) => `${l} µL/L CO₂`} />
              <ReferenceLine x={360} stroke="#035D44" strokeDasharray="4 3" label={{ value: "C₄ 360", position: "top", fontSize: 9, fill: "#035D44" }} />
              <ReferenceLine x={450} stroke="#D97706" strokeDasharray="4 3" label={{ value: "C₃ >450", position: "top", fontSize: 9, fill: "#B45309" }} />
              <Line type="monotone" dataKey="C4" name="C₄ (Maize/Sorghum)" stroke="#035D44" strokeWidth={2.4} dot={false} />
              <Line type="monotone" dataKey="C3" name="C₃ (Wheat/Tomato)" stroke="#D97706" strokeWidth={2.2} strokeDasharray="5 3" dot={false} />
            </LineChart>
          ) : (
            <LineChart data={tempData} margin={{ top: 6, right: 14, left: -18, bottom: 2 }}>
              <CartesianGrid stroke="#ECEAE3" strokeDasharray="3 3" />
              <XAxis dataKey="temp" tick={{ fontSize: 9.5, fill: "#6B6860" }} unit="°C" />
              <YAxis domain={[0, 100]} tick={{ fontSize: 9.5, fill: "#6B6860" }} unit="%" />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} labelFormatter={(l) => `${l} °C`} />
              <Line type="monotone" dataKey="C4" name="C₄ Optimum (30–40 °C)" stroke="#035D44" strokeWidth={2.4} dot={false} />
              <Line type="monotone" dataKey="C3" name="C₃ Optimum (20–25 °C)" stroke="#D97706" strokeWidth={2.2} strokeDasharray="5 3" dot={false} />
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}
