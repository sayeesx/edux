"use client";

import React, { useMemo, useState } from "react";
import katex from "katex";
import { ArrowRight, Cpu, Power, Sparkles } from "lucide-react";

const FUNCTION_RULES = [
  { id: "linear_2x3", label: "f(x) = 2x + 3", latex: "f(x) = 2x + 3", fn: (x: number) => 2 * x + 3, explain: (x: number) => `2(${x}) + 3 = ${2 * x} + 3 = ${2 * x + 3}` },
  { id: "seq_3x1", label: "a(n) = 3n + 1", latex: "a(n) = 3n + 1", fn: (x: number) => 3 * x + 1, explain: (x: number) => `3(${x}) + 1 = ${3 * x} + 1 = ${3 * x + 1}` },
  { id: "quad_x2", label: "g(x) = x² + 1", latex: "g(x) = x^2 + 1", fn: (x: number) => x * x + 1, explain: (x: number) => `${x}^2 + 1 = ${x * x} + 1 = ${x * x + 1}` },
];

/**
 * Interactive Coursera-Grade Function Machine Lab.
 * Students adjust input x, switch rules, watch exact algebraic substitution,
 * and verify deterministic input-output table pairs live.
 */
export function FunctionMachineLab() {
  const [ruleIdx, setRuleIdx] = useState(0);
  const [xVal, setXVal] = useState(4);
  const rule = FUNCTION_RULES[ruleIdx]!;
  const yVal = rule.fn(xVal);

  const formulaHtml = useMemo(() => {
    try {
      return katex.renderToString(rule.latex, { throwOnError: false });
    } catch {
      return rule.label;
    }
  }, [rule]);

  const sampleXs = [0, 1, 2, 4, 7];

  return (
    <div
      data-testid="function-machine-lab"
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <Cpu className="h-4 w-4" />
          </span>
          <div>
            <div className="text-sm font-bold text-slate-900">Interactive Function Machine</div>
            <div className="text-[11px] text-slate-500">Every input x maps to exactly ONE output</div>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {FUNCTION_RULES.map((r, i) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRuleIdx(i)}
              className={`rounded-lg px-2.5 py-1 font-mono text-xs font-semibold transition ${
                i === ruleIdx
                  ? "bg-teal-700 text-white shadow-sm"
                  : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* Live Visual Pipeline: Input x -> Rule Core -> Unique Output */}
      <div className="grid items-center gap-3 rounded-xl bg-slate-950 p-4 text-white sm:grid-cols-11">
        <div className="rounded-xl border border-sky-400/40 bg-sky-500/15 p-3 text-center sm:col-span-3">
          <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">Input (Domain)</div>
          <div className="mt-1 font-mono text-3xl font-extrabold text-white">x = {xVal}</div>
          <input
            type="range"
            min={0}
            max={12}
            value={xVal}
            aria-label="Input x value"
            onChange={(e) => setXVal(Number(e.target.value))}
            className="mt-2 w-full accent-sky-400"
          />
        </div>

        <div className="hidden justify-center sm:col-span-1 sm:flex">
          <ArrowRight className="h-5 w-5 text-sky-400" />
        </div>

        <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 p-3.5 text-center sm:col-span-3">
          <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">Function Rule</div>
          <div
            className="mt-1 text-lg font-bold text-white"
            dangerouslySetInnerHTML={{ __html: formulaHtml }}
          />
          <div className="mt-1.5 rounded-md bg-black/35 px-2 py-1 font-mono text-[11px] text-emerald-200">
            {rule.explain(xVal)}
          </div>
        </div>

        <div className="hidden justify-center sm:col-span-1 sm:flex">
          <ArrowRight className="h-5 w-5 text-amber-400" />
        </div>

        <div className="rounded-xl border border-amber-400/40 bg-amber-500/15 p-3 text-center sm:col-span-3">
          <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">Unique Output</div>
          <div className="mt-1 font-mono text-3xl font-extrabold text-amber-300">{yVal}</div>
          <div className="mt-1 text-[11px] font-medium text-amber-100">
            Ordered pair ({xVal}, {yVal})
          </div>
        </div>
      </div>

      {/* Live Input-Output Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="py-1.5 font-semibold">Input (x)</th>
              {sampleXs.map((sx) => (
                <th key={sx} className="py-1.5 text-center font-mono">
                  <button
                    type="button"
                    onClick={() => setXVal(sx)}
                    className={`rounded-md px-2 py-0.5 font-bold transition ${
                      sx === xVal ? "bg-sky-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {sx}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="py-2 font-semibold text-teal-800">Output f(x)</td>
              {sampleXs.map((sx) => (
                <td
                  key={sx}
                  className={`py-2 text-center font-mono font-bold ${
                    sx === xVal ? "text-amber-600" : "text-slate-800"
                  }`}
                >
                  {rule.fn(sx)}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

type GateKind = "AND" | "OR" | "NOT" | "XOR";

function evalGate(gate: GateKind, a: boolean, b: boolean): boolean {
  if (gate === "AND") return a && b;
  if (gate === "OR") return a || b;
  if (gate === "NOT") return !a;
  return a !== b;
}

/**
 * Interactive Boolean Logic Gate & Live Truth Table Lab.
 * Students flip binary switches A & B, swap between AND / OR / NOT / XOR gates,
 * and verify the exact highlighted truth table row live.
 */
export function LogicGatesLab() {
  const [gate, setGate] = useState<GateKind>("AND");
  const [a, setA] = useState(true);
  const [b, setB] = useState(false);

  const out = evalGate(gate, a, b);
  const rows: Array<{ a: boolean; b: boolean }> =
    gate === "NOT"
      ? [
          { a: false, b: false },
          { a: true, b: false },
        ]
      : [
          { a: false, b: false },
          { a: false, b: true },
          { a: true, b: false },
          { a: true, b: true },
        ];

  return (
    <div
      data-testid="logic-gates-lab"
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <div className="text-sm font-bold text-slate-900">Boolean Logic Gate & Truth Table Lab</div>
            <div className="text-[11px] text-slate-500">Flip switches A and B to test formal logic rules</div>
          </div>
        </div>
        <div className="flex gap-1.5">
          {(["AND", "OR", "NOT", "XOR"] as const).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGate(g)}
              className={`rounded-lg px-3 py-1 font-mono text-xs font-bold transition ${
                gate === g
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      <div className="grid items-center gap-4 sm:grid-cols-12">
        {/* Interactive Circuit Switches + Output Lamp */}
        <div className="space-y-3 rounded-xl bg-slate-950 p-4 text-white sm:col-span-7">
          <div className="flex items-center justify-between gap-3">
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setA((v) => !v)}
                className={`flex w-36 items-center justify-between rounded-xl px-3 py-2 text-xs font-bold transition ${
                  a ? "bg-emerald-500 text-slate-950" : "bg-slate-800 text-slate-300"
                }`}
              >
                <span>Switch A</span>
                <span className="font-mono">{a ? "TRUE (1)" : "FALSE (0)"}</span>
              </button>
              {gate !== "NOT" && (
                <button
                  type="button"
                  onClick={() => setB((v) => !v)}
                  className={`flex w-36 items-center justify-between rounded-xl px-3 py-2 text-xs font-bold transition ${
                    b ? "bg-emerald-500 text-slate-950" : "bg-slate-800 text-slate-300"
                  }`}
                >
                  <span>Switch B</span>
                  <span className="font-mono">{b ? "TRUE (1)" : "FALSE (0)"}</span>
                </button>
              )}
            </div>

            <div className="flex flex-col items-center rounded-xl border border-indigo-400/50 bg-indigo-600/25 px-4 py-3">
              <span className="font-mono text-lg font-extrabold text-indigo-200">{gate}</span>
              <span className="text-[10px] text-indigo-300">GATE</span>
            </div>

            <div
              className={`flex flex-col items-center rounded-2xl border px-4 py-3 transition ${
                out
                  ? "border-amber-300 bg-amber-400/20 text-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.35)]"
                  : "border-slate-700 bg-slate-900 text-slate-400"
              }`}
            >
              <Power className="h-6 w-6" />
              <span className="mt-1 font-mono text-sm font-extrabold">{out ? "TRUE (1)" : "FALSE (0)"}</span>
            </div>
          </div>

          <div className="rounded-lg bg-white/5 px-3 py-1.5 font-mono text-[11px] text-slate-300">
            {gate === "NOT"
              ? `NOT(${a ? "True" : "False"}) = ${out ? "True" : "False"}`
              : `(${a ? "True" : "False"} ${gate} ${b ? "True" : "False"}) = ${out ? "True" : "False"}`}
          </div>
        </div>

        {/* Complete Live Truth Table */}
        <div className="overflow-hidden rounded-xl border border-slate-200 sm:col-span-5">
          <table className="w-full text-center font-mono text-xs">
            <thead className="bg-slate-100 text-slate-600">
              <tr>
                <th className="py-2">A</th>
                {gate !== "NOT" && <th className="py-2">B</th>}
                <th className="py-2 text-indigo-700">{gate}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r, idx) => {
                const rowOut = evalGate(gate, r.a, r.b);
                const isMatch = r.a === a && (gate === "NOT" || r.b === b);
                return (
                  <tr
                    key={idx}
                    onClick={() => {
                      setA(r.a);
                      if (gate !== "NOT") setB(r.b);
                    }}
                    className={`cursor-pointer transition ${
                      isMatch ? "bg-amber-50 font-extrabold text-slate-950" : "bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <td className="py-2">{r.a ? "1" : "0"}</td>
                    {gate !== "NOT" && <td className="py-2">{r.b ? "1" : "0"}</td>}
                    <td className={`py-2 ${rowOut ? "text-emerald-700" : "text-slate-400"}`}>
                      {rowOut ? "1 (T)" : "0 (F)"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
