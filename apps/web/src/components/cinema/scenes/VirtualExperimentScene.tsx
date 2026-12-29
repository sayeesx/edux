"use client";

import React, { useRef, useState } from "react";
import { Beaker, ClipboardCheck, Flame, Snowflake, Wind } from "@/components/ui/EduxIcons";
import { StatesOfMatterMotionCanvas } from "@/components/canvas/InteractiveDiagramLayer";
import type { Lang } from "@/components/cinema/composition";
import { emitStudentInteraction, useLessonDirector } from "@/components/cinema/lessonDirector";

interface ExperimentTrial {
  id: number;
  value: number;
  state: string;
  energyLabel: string;
}

/**
 * Student-controlled Virtual Experiment & Interactive Simulation Lab.
 * Includes real-time 60fps particle physics canvas, hypothesis picker,
 * Record Trial lab notebook, and reactive AI teacher cues when phase boundaries are crossed.
 */
export function VirtualExperimentScene({
  heading,
  paramLabel,
  min,
  max,
  unit,
  thresholds,
  autoValue,
  lang,
}: {
  heading: string;
  paramLabel: string;
  min: number;
  max: number;
  unit: string;
  thresholds: Array<{ max: number; state: string; note: string }>;
  autoValue: number;
  lang: Lang;
}) {
  const director = useLessonDirector();
  const [override, setOverride] = useState<number | null>(null);
  const [trials, setTrials] = useState<ExperimentTrial[]>([]);
  const [hypothesis, setHypothesis] = useState<string>("");
  const lastPhaseRef = useRef<string>("");

  const value = Math.round(override ?? autoValue);
  const match = thresholds.find((th) => value <= th.max) ?? thresholds[thresholds.length - 1];
  const phaseName = match?.state ?? (value <= 0 ? "Solid (Ice)" : value >= 100 ? "Gas (Steam)" : "Liquid Water");
  const energyLabel = value <= 0 ? "Low" : value >= 100 ? "Very High" : value >= 50 ? "High" : "Moderate";

  const handleSliderChange = (nextVal: number) => {
    setOverride(nextVal);
    const nextPhase = nextVal <= 0 ? "Solid (Ice)" : nextVal >= 100 ? "Gas (Steam)" : "Liquid Water";
    if (nextPhase !== lastPhaseRef.current) {
      lastPhaseRef.current = nextPhase;
      const reaction =
        nextVal <= 0
          ? `Freeze point reached (${nextVal}${unit})! Water molecules lock tightly into an ice crystal lattice.`
          : nextVal >= 100
          ? `Boiling point reached (${nextVal}${unit})! Fast-moving molecules escape rapidly into steam.`
          : `Liquid range (${nextVal}${unit}): molecules stay close but slide smoothly past each other.`;
      emitStudentInteraction(director, {
        kind: "sim_slider",
        label: `Temperature ${nextVal}${unit}`,
        detail: `Changed phase to ${nextPhase}`,
        value: nextVal,
        teacherReaction: reaction,
        mood: nextVal >= 100 || nextVal <= 0 ? "celebrating" : "curious",
      });
    }
  };

  const recordTrial = () => {
    const nextTrial: ExperimentTrial = {
      id: trials.length + 1,
      value,
      state: phaseName,
      energyLabel,
    };
    setTrials((prev) => [...prev.slice(-3), nextTrial]);
    emitStudentInteraction(director, {
      kind: "experiment_trial",
      label: `Trial #${nextTrial.id} Recorded`,
      detail: `${value}${unit} → ${phaseName}`,
      value,
      teacherReaction:
        trials.length >= 1
          ? `Awesome data collection! Compare your recorded temperatures to see where the state changes.`
          : `First observation logged! Now drag the slider past 100${unit} or below 0${unit} and record another trial.`,
      mood: "encouraging",
    });
  };

  const PhaseIcon = value <= 0 ? Snowflake : value >= 100 ? Wind : Flame;

  return (
    <div
      data-testid="virtual-experiment-scene"
      className="flex h-full flex-col px-[52px] pt-[28px]"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 pr-[150px]">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.16em] text-amber-300">
            <Beaker className="h-3.5 w-3.5" />
            {lang === "ml" ? "വെർച്വൽ പരീക്ഷണം" : "Virtual Experiment Lab"}
          </span>
          <h2 className="mt-0.5 text-[34px] font-extrabold tracking-[-0.02em] text-white">
            {heading}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {["Ice < 0°C", "Liquid 25°C", "Boil 105°C"].map((preset) => {
            const pVal = preset.includes("Ice") ? -6 : preset.includes("Boil") ? 105 : 25;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => handleSliderChange(pVal)}
                className="rounded-xl border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[13px] font-bold text-slate-100 hover:border-teal-400 hover:bg-teal-500/20"
              >
                {preset}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid flex-1 items-start gap-6 lg:grid-cols-12">
        {/* Live Simulation Canvas */}
        <div className="space-y-3 lg:col-span-7">
          <div className="overflow-hidden rounded-2xl border border-white/15 bg-white p-1.5 shadow-2xl">
            <StatesOfMatterMotionCanvas tempC={value} />
          </div>

          {/* Hypothesis Check Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#0F172A]/85 px-4 py-2.5 text-[13px]">
            <span className="font-semibold text-slate-300">
              Hypothesis: When you add heat, particles move...
            </span>
            <div className="flex gap-2">
              {[
                { id: "faster", label: "Faster" },
                { id: "slower", label: "Slower" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setHypothesis(opt.id);
                    emitStudentInteraction(director, {
                      kind: "experiment_trial",
                      label: `Hypothesis: ${opt.label}`,
                      detail: opt.id === "faster" ? "Correctly predicted faster motion" : "Predicted slower motion",
                      teacherReaction:
                        opt.id === "faster"
                          ? "Spot on! Heat energy becomes kinetic energy, so particles speed up."
                          : "Test it with the slider above! Watch the particles speed up as temperature rises.",
                      mood: opt.id === "faster" ? "celebrating" : "guiding",
                    });
                  }}
                  className={`rounded-lg border px-3 py-1 font-bold transition-colors ${
                    hypothesis === opt.id
                      ? opt.id === "faster"
                        ? "border-emerald-400 bg-emerald-500/25 text-emerald-200"
                        : "border-amber-400 bg-amber-500/25 text-amber-200"
                      : "border-white/15 bg-white/5 text-slate-200 hover:bg-white/10"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Apparatus Control Console + Lab Notebook */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-white/15 bg-[#0D1424] p-5 text-white shadow-xl">
            <div className="flex items-center justify-between gap-2">
              <span className="shrink-0 text-[12px] font-bold uppercase tracking-[0.14em] text-slate-400">
                {paramLabel}
              </span>
              <span className="inline-flex max-w-[205px] items-center gap-1.5 truncate rounded-full bg-teal-500/15 px-3 py-1 text-[12px] font-bold text-teal-300">
                <PhaseIcon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{phaseName}</span>
              </span>
            </div>

            <div className="mt-2 flex items-baseline justify-between">
              <div className="font-mono text-[56px] font-extrabold leading-none text-white">
                {value}
                <span className="text-[28px] text-teal-300">{unit}</span>
              </div>
              <div className="text-right text-[12px] text-slate-400">
                Particle Energy
                <div className="text-[16px] font-bold text-amber-300">{energyLabel}</div>
              </div>
            </div>

            <input
              type="range"
              aria-label={paramLabel}
              data-testid="experiment-temp-slider"
              min={min}
              max={max}
              value={value}
              onChange={(e) => handleSliderChange(Number(e.target.value))}
              className="mt-4 w-full accent-teal-400"
            />
            <p className="mt-2 text-[14px] leading-snug text-slate-300">
              {match?.note ?? "Drag the slider to observe how heat transforms matter."}
            </p>

            <button
              type="button"
              data-testid="record-trial-btn"
              onClick={recordTrial}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-teal-500 px-4 py-2.5 text-[14px] font-extrabold text-[#041819] hover:bg-teal-400"
            >
              <ClipboardCheck className="h-4 w-4" />
              Record Observation Trial ({trials.length})
            </button>
          </div>

          {/* Live Lab Notebook Table */}
          <div className="rounded-2xl border border-white/10 bg-[#0A101D] p-4 text-xs text-slate-200">
            <div className="mb-2 flex items-center justify-between font-bold uppercase tracking-[0.12em] text-slate-400">
              <span>Lab Notebook</span>
              <span className="font-mono">{trials.length} / 4</span>
            </div>
            {trials.length === 0 ? (
              <p className="py-2 text-slate-400">
                Drag the temperature slider and click Record Observation Trial to log real data points.
              </p>
            ) : (
              <div className="space-y-1.5">
                {trials.map((tr) => (
                  <div
                    key={tr.id}
                    className="flex items-center justify-between rounded-lg bg-white/[0.05] px-3 py-1.5"
                  >
                    <span className="font-mono font-bold text-teal-300">
                      #{tr.id} · {tr.value}{unit}
                    </span>
                    <span className="font-semibold text-white">{tr.state}</span>
                    <span className="text-amber-300">{tr.energyLabel}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
