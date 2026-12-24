"use client";

import React, { useMemo } from "react";
import katex from "katex";

export function FormulaBlock({
  latex,
  label,
  steps = [],
}: {
  latex: string;
  label?: string;
  steps?: string[];
}) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex, {
        throwOnError: false,
        displayMode: true,
        trust: false,
        strict: "ignore",
      });
    } catch {
      return "";
    }
  }, [latex]);

  return (
    <div className="rounded-xl border-2 border-teal-200 bg-teal-50/50 p-4">
      {label && (
        <div className="mb-1 text-xs font-bold uppercase tracking-wide text-teal-900">
          {label}
        </div>
      )}
      {html ? (
        <div
          className="overflow-x-auto py-2 text-lg text-slate-900"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      ) : (
        <pre className="font-mono text-base font-semibold text-slate-900">{latex}</pre>
      )}
      {steps.length > 0 && (
        <ol className="mt-2 list-inside list-decimal space-y-1 text-sm text-slate-700">
          {steps.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>
      )}
    </div>
  );
}
