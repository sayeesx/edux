"use client";

import React, { useState } from "react";
import { History, MapPin } from "lucide-react";
import type { Selectable } from "@/components/cinema/composition";

/**
 * Historical & Geographical Reconstruction scene with an interactive timeline scrubber
 * and clickable artifact/era hotspots.
 */
export function HistoricalReconstructionScene({
  heading,
  steps,
  onSelect,
}: {
  heading: string;
  steps: Selectable[];
  onSelect?: (step: Selectable) => void;
}) {
  const [activeIdx, setActiveIdx] = useState(0);
  const current = steps[activeIdx] ?? steps[0];

  return (
    <div
      data-testid="historical-reconstruction-scene"
      className="flex h-full flex-col justify-between bg-gradient-to-br from-[#1A130D] via-[#261B12] to-[#140F0A] px-[72px] py-[44px]"
    >
      <div>
        <span className="inline-flex items-center gap-1.5 text-[13px] font-bold uppercase tracking-[0.16em] text-amber-300">
          <History className="h-4 w-4" />
          Historical Reconstruction
        </span>
        <h2 className="mt-1 text-[42px] font-extrabold leading-tight text-amber-50">
          {heading}
        </h2>
      </div>

      {/* Central Era Diorama Plate */}
      {current && (
        <div className="my-6 grid flex-1 items-center gap-8 lg:grid-cols-12">
          <div className="flex flex-col justify-center rounded-3xl border border-amber-200/20 bg-black/35 p-8 backdrop-blur-sm lg:col-span-7">
            <div className="inline-flex w-fit items-center gap-2 rounded-full bg-amber-500/20 px-3.5 py-1 font-mono text-[13px] font-bold text-amber-200">
              <MapPin className="h-3.5 w-3.5" />
              Stage {activeIdx + 1} of {steps.length}
            </div>
            <h3 className="mt-4 text-[34px] font-extrabold leading-tight text-white">
              {current.label}
            </h3>
            <p className="mt-3 text-[21px] leading-relaxed text-amber-100/85">
              {current.detail}
            </p>
            {onSelect && (
              <button
                type="button"
                onClick={() => onSelect(current)}
                className="mt-6 w-fit rounded-xl bg-amber-400 px-5 py-2.5 text-[15px] font-extrabold text-[#1C1208] hover:bg-amber-300"
              >
                Inspect Primary Evidence
              </button>
            )}
          </div>

          <div className="space-y-2.5 lg:col-span-5">
            {steps.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                data-testid={`select-element-${s.id}`}
                onClick={() => setActiveIdx(idx)}
                className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-all ${
                  idx === activeIdx
                    ? "border-amber-400 bg-amber-500/20 text-white"
                    : "border-white/10 bg-white/[0.04] text-amber-100/75 hover:bg-white/[0.09]"
                }`}
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-400/20 font-mono text-sm font-bold text-amber-200">
                  {idx + 1}
                </span>
                <span className="truncate text-[17px] font-bold">{s.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Era Scrubber */}
      <div className="space-y-2">
        <div className="flex justify-between text-[12px] font-bold uppercase tracking-wider text-amber-200/70">
          <span>Timeline Scrubber</span>
          <span>
            {activeIdx + 1} / {Math.max(1, steps.length)}
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={Math.max(0, steps.length - 1)}
          value={activeIdx}
          onChange={(e) => setActiveIdx(Number(e.target.value))}
          aria-label="Historical era timeline"
          className="w-full accent-amber-400"
        />
      </div>
    </div>
  );
}
