"use client";

import React, { useMemo, useState } from "react";
import katex from "katex";
import { Calculator } from "@/components/ui/EduxIcons";

/**
 * Interactive Mathematical Visualisation scene pairing live KaTeX symbolic math
 * with synchronized manipulable visual bars/multipliers.
 */
export function MathVisualisationScene({
  heading,
  latex,
  steps,
}: {
  heading: string;
  latex: string;
  steps: string[];
}) {
  const [multiplier, setMultiplier] = useState(2);

  const isFractionLesson = /\\frac|fraction|half/i.test(`${heading} ${latex}`);
  const displayLatex = isFractionLesson
    ? `\\frac{1}{2} = \\frac{1 \\times ${multiplier}}{2 \\times ${multiplier}} = \\frac{${multiplier}}{${multiplier * 2}}`
    : latex;

  const html = useMemo(() => {
    try {
      return katex.renderToString(displayLatex, {
        throwOnError: false,
        displayMode: true,
        trust: false,
        strict: "ignore",
      });
    } catch {
      return "";
    }
  }, [displayLatex]);

  return (
    <div
      data-testid="math-visualisation-scene"
      className="flex h-full flex-col justify-center px-[76px] py-[40px]"
    >
      <div className="mb-6 flex items-center justify-between gap-4 pr-[150px]">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[13px] font-bold uppercase tracking-[0.16em] text-[#057A4B]">
            <Calculator className="h-4 w-4" />
            Science Formula &amp; Steps
          </span>
          <h2 className="mt-1 text-[40px] font-extrabold leading-tight text-[#14241E]">
            {heading}
          </h2>
        </div>

        {isFractionLesson && (
          <div className="flex items-center gap-2 rounded-2xl border border-white/15 bg-white/[0.06] px-4 py-2 text-sm text-white">
            <span className="font-semibold text-slate-300">Scale Factor</span>
            {[1, 2, 3, 4].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMultiplier(m)}
                className={`h-8 w-8 rounded-lg font-mono text-sm font-bold ${
                  multiplier === m ? "bg-sky-400 text-[#071020]" : "bg-white/10 text-slate-200 hover:bg-white/20"
                }`}
              >
                {m}x
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Rendered KaTeX Formula Plate */}
      <div className="rounded-3xl border border-[#DCE5DF] bg-white px-8 py-6 text-[38px] text-[#14241E] shadow-md">
        {html ? (
          <div dangerouslySetInnerHTML={{ __html: html }} />
        ) : (
          <pre className="font-mono">{displayLatex}</pre>
        )}
      </div>

      {/* Live Proportional Bar Mirror */}
      {isFractionLesson && (
        <div className="mt-6 space-y-3 rounded-2xl border border-white/15 bg-[#0D1526] p-5">
          {[
            { label: "1/2", parts: 2, take: 1, color: "#0EA5E9" },
            { label: `${multiplier}/${multiplier * 2}`, parts: multiplier * 2, take: multiplier, color: "#14B8A6" },
          ].map((row) => (
            <div key={row.label} className="flex items-center gap-4">
              <span className="w-16 text-right font-mono text-[22px] font-bold text-white">
                {row.label}
              </span>
              <div
                className="relative grid flex-1 gap-1"
                style={{ gridTemplateColumns: `repeat(${row.parts}, 1fr)` }}
              >
                <div className="pointer-events-none absolute inset-y-0 left-1/2 z-10 border-l-2 border-dashed border-amber-400" />
                {Array.from({ length: row.parts }).map((_, i) => (
                  <div
                    key={i}
                    className="h-11 rounded-lg border border-white/15"
                    style={{
                      backgroundColor: i < row.take ? row.color : "rgba(255,255,255,0.06)",
                    }}
                  />
                ))}
              </div>
              <span className="w-14 font-mono text-sm font-semibold text-amber-300">50%</span>
            </div>
          ))}
        </div>
      )}

      {steps.length > 0 && (
        <ol className="mt-6 grid gap-3 sm:grid-cols-3">
          {steps.slice(0, 3).map((s, i) => (
            <li
              key={`${s}-${i}`}
              className="rounded-2xl border border-white/10 bg-[#0D1526]/90 p-4 text-[16px] leading-snug text-slate-200"
            >
              <span className="mb-1 block font-mono text-xs font-bold text-sky-300">
                STEP 0{i + 1}
              </span>
              {s}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
