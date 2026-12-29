"use client";

import React, { useMemo, useState } from "react";
import katex from "katex";
import { ArrowRight, Cpu, Power, SlidersHorizontal } from "@/components/ui/EduxIcons";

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
      className="space-y-4 rounded-2xl border border-[#E6E4DF] bg-white p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EEF4F0] text-[#184E3B]">
            <Cpu className="h-4 w-4" />
          </span>
          <div>
            <div className="text-sm font-semibold text-[#141413]">Interactive Function Machine</div>
            <div className="text-xs text-[#6B6860]">Every input x maps to exactly one output</div>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {FUNCTION_RULES.map((r, i) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRuleIdx(i)}
              className={`rounded-lg px-2.5 py-1 font-mono text-xs font-medium transition-colors ${
                i === ruleIdx
                  ? "bg-[#14241E] text-white"
                  : "border border-[#E6E4DF] bg-[#FAF9F6] text-[#575550] hover:bg-[#F3F1EB] hover:text-[#141413]"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* Live Visual Pipeline: Input x -> Rule Core -> Unique Output */}
      <div className="grid items-center gap-3 rounded-xl bg-[#141715] p-4 text-white sm:grid-cols-11">
        <div className="rounded-xl border border-white/10 bg-[#1C211E] p-3 text-center sm:col-span-3">
          <div className="text-[11px] font-medium text-[#A3A19B]">Input (Domain)</div>
          <div className="mt-1 font-mono text-3xl font-semibold tabular-nums text-white">x = {xVal}</div>
          <input
            type="range"
            min={0}
            max={12}
            value={xVal}
            aria-label="Input x value"
            onChange={(e) => setXVal(Number(e.target.value))}
            className="mt-2 w-full accent-[#184E3B]"
          />
        </div>

        <div className="hidden justify-center sm:col-span-1 sm:flex">
          <ArrowRight className="h-5 w-5 text-[#6B6860]" />
        </div>

        <div className="rounded-xl border border-white/10 bg-[#1C211E] p-3.5 text-center sm:col-span-3">
          <div className="text-[11px] font-medium text-[#A3A19B]">Function rule</div>
          <div
            className="mt-1 text-lg font-semibold text-white"
            dangerouslySetInnerHTML={{ __html: formulaHtml }}
          />
          <div className="mt-1.5 rounded-md bg-black/35 px-2 py-1 font-mono text-[11px] tabular-nums text-[#D4D2CC]">
            {rule.explain(xVal)}
          </div>
        </div>

        <div className="hidden justify-center sm:col-span-1 sm:flex">
          <ArrowRight className="h-5 w-5 text-[#6B6860]" />
        </div>

        <div className="rounded-xl border border-[#184E3B]/60 bg-[#14241E] p-3 text-center sm:col-span-3">
          <div className="text-[11px] font-medium text-[#A3C4B5]">Unique output</div>
          <div className="mt-1 font-mono text-3xl font-semibold tabular-nums text-white">{yVal}</div>
          <div className="mt-1 font-mono text-[11px] tabular-nums text-[#C8DDD4]">
            Ordered pair ({xVal}, {yVal})
          </div>
        </div>
      </div>

      {/* Live Input-Output Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#E6E4DF] text-[#6B6860]">
              <th className="py-1.5 font-medium">Input (x)</th>
              {sampleXs.map((sx) => (
                <th key={sx} className="py-1.5 text-center font-mono tabular-nums">
                  <button
                    type="button"
                    onClick={() => setXVal(sx)}
                    className={`rounded-md px-2 py-0.5 font-medium transition-colors ${
                      sx === xVal ? "bg-[#14241E] text-white" : "bg-[#FAF9F6] text-[#575550] hover:bg-[#EFECE5]"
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
              <td className="py-2 font-medium text-[#184E3B]">Output f(x)</td>
              {sampleXs.map((sx) => (
                <td
                  key={sx}
                  className={`py-2 text-center font-mono tabular-nums font-semibold ${
                    sx === xVal ? "text-[#184E3B]" : "text-[#141413]"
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
      className="space-y-4 rounded-2xl border border-[#E6E4DF] bg-white p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EEF4F0] text-[#184E3B]">
            <SlidersHorizontal className="h-4 w-4" />
          </span>
          <div>
            <div className="text-sm font-semibold text-[#141413]">Boolean Logic Gate &amp; Truth Table Lab</div>
            <div className="text-xs text-[#6B6860]">Flip switches A and B to test formal logic rules</div>
          </div>
        </div>
        <div className="flex gap-1.5">
          {(["AND", "OR", "NOT", "XOR"] as const).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGate(g)}
              className={`rounded-lg px-3 py-1 font-mono text-xs font-medium transition-colors ${
                gate === g
                  ? "bg-[#14241E] text-white"
                  : "border border-[#E6E4DF] bg-[#FAF9F6] text-[#575550] hover:bg-[#F3F1EB] hover:text-[#141413]"
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      <div className="grid items-center gap-4 sm:grid-cols-12">
        {/* Interactive Circuit Switches + Output Lamp */}
        <div className="space-y-3 rounded-xl bg-[#141715] p-4 text-white sm:col-span-7">
          <div className="flex items-center justify-between gap-3">
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setA((v) => !v)}
                className={`flex w-36 items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                  a ? "bg-[#184E3B] text-white" : "bg-[#242926] text-[#A3A19B]"
                }`}
              >
                <span>Switch A</span>
                <span className="font-mono tabular-nums">{a ? "True (1)" : "False (0)"}</span>
              </button>
              {gate !== "NOT" && (
                <button
                  type="button"
                  onClick={() => setB((v) => !v)}
                  className={`flex w-36 items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                    b ? "bg-[#184E3B] text-white" : "bg-[#242926] text-[#A3A19B]"
                  }`}
                >
                  <span>Switch B</span>
                  <span className="font-mono tabular-nums">{b ? "True (1)" : "False (0)"}</span>
                </button>
              )}
            </div>

            <div className="flex flex-col items-center rounded-xl border border-white/15 bg-[#1C211E] px-4 py-3">
              <span className="font-mono text-lg font-semibold text-white">{gate}</span>
              <span className="text-[11px] text-[#A3A19B]">Gate</span>
            </div>

            <div
              className={`flex flex-col items-center rounded-xl border px-4 py-3 transition-colors ${
                out
                  ? "border-[#184E3B] bg-[#14241E] text-[#C8DDD4]"
                  : "border-white/10 bg-[#1C211E] text-[#8A857B]"
              }`}
            >
              <Power className="h-5 w-5" />
              <span className="mt-1 font-mono text-sm font-semibold tabular-nums">{out ? "True (1)" : "False (0)"}</span>
            </div>
          </div>

          <div className="rounded-lg bg-white/5 px-3 py-1.5 font-mono text-[11px] text-[#C8C6C0]">
            {gate === "NOT"
              ? `NOT(${a ? "True" : "False"}) = ${out ? "True" : "False"}`
              : `(${a ? "True" : "False"} ${gate} ${b ? "True" : "False"}) = ${out ? "True" : "False"}`}
          </div>
        </div>

        {/* Complete Live Truth Table */}
        <div className="overflow-hidden rounded-xl border border-[#E6E4DF] sm:col-span-5">
          <table className="w-full text-center font-mono text-xs tabular-nums">
            <thead className="bg-[#FAF9F6] text-[#575550]">
              <tr>
                <th className="py-2 font-medium">A</th>
                {gate !== "NOT" && <th className="py-2 font-medium">B</th>}
                <th className="py-2 font-semibold text-[#184E3B]">{gate}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE5]">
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
                    className={`cursor-pointer transition-colors ${
                      isMatch ? "bg-[#EEF4F0] font-semibold text-[#141413]" : "bg-white text-[#575550] hover:bg-[#FAF9F6]"
                    }`}
                  >
                    <td className="py-2">{r.a ? "1" : "0"}</td>
                    {gate !== "NOT" && <td className="py-2">{r.b ? "1" : "0"}</td>}
                    <td className={`py-2 ${rowOut ? "text-[#184E3B]" : "text-[#8A857B]"}`}>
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
