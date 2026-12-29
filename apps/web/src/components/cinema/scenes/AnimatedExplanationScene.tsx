"use client";

import React, { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import type { AnimationCue } from "@edux/schemas";
import { useReducedMotion } from "@/components/cinema/useReducedMotion";
import { NUDGE_CURVE } from "@/components/cinema/vectorLedger";

gsap.registerPlugin(useGSAP);

export interface ExplanationStep {
  id: string;
  label: string;
  detail: string;
}

function shortDetail(text: string): string {
  const first = text.split(/(?<=[.!?])\s+/)[0] ?? text;
  const words = first.split(/\s+/);
  return words.length <= 14 ? first : `${words.slice(0, 14).join(" ")}…`;
}

/**
 * Minimalist @fern-tv kinetic step sequence synchronized with narration time `t`.
 * Uses HyperFrames §6 Waterfall Entry + §7 Nudge Curve (10% ramp-in / 65% linear burst / 25% tail).
 */
export function AnimatedExplanationScene({
  heading,
  items,
  t,
  speechSec,
  cues = [],
  onSelectStep,
}: {
  heading: string;
  items: ExplanationStep[];
  t: number;
  speechSec: number;
  cues?: AnimationCue[];
  onSelectStep?: (step: ExplanationStep) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const railRef = useRef<HTMLDivElement | null>(null);
  const prevActiveRef = useRef<number>(-1);
  const reduced = useReducedMotion();

  let activeIdx = -1;
  const activeCue = [...cues].reverse().find((c) => t >= c.at_sec);
  if (activeCue) {
    activeIdx = items.findIndex((it) => it.id === activeCue.target);
  }
  if (activeIdx < 0 && items.length > 0) {
    const progress = Math.max(0, Math.min(0.999, (t - 0.3) / Math.max(1.2, speechSec * 0.9)));
    activeIdx = Math.floor(progress * items.length);
  }

  const stepSpan = Math.max(0.8, (speechSec * 0.9) / Math.max(1, items.length));
  const localStepProgress =
    activeIdx >= 0
      ? Math.max(0, Math.min(1, (t - 0.3 - activeIdx * stepSpan) / stepSpan))
      : 0;

  useGSAP(
    () => {
      if (reduced) {
        gsap.set("[data-exp-head], [data-exp-card]", { opacity: 1, y: 0 });
        return;
      }
      const tl = gsap.timeline();
      tl.set("[data-exp-head]", { opacity: 1, y: 24 }, 0);
      tl.to("[data-exp-head]", { y: 0, duration: 0.18, ease: "power4.out" }, 0);

      const cards = containerRef.current?.querySelectorAll("[data-exp-card]") ?? [];
      cards.forEach((el, idx) => {
        const at = 0.08 + idx * 0.05;
        tl.set(el, { opacity: 1, y: 38 }, at);
        tl.to(el, { y: 0, duration: 0.16, ease: "power4.out" }, at);
      });
    },
    { scope: containerRef, dependencies: [heading, items.length, reduced], revertOnUpdate: true }
  );

  // §7 Three-Phase Nudge Curve moving the spotlight indicator rail cleanly across active steps
  useGSAP(
    () => {
      if (!railRef.current || items.length === 0) return;
      const pct = (Math.max(0, activeIdx) / Math.max(1, items.length)) * 100;
      const widthPct = 100 / Math.max(1, items.length);
      if (reduced || prevActiveRef.current === -1) {
        gsap.set(railRef.current, { left: `${pct}%`, width: `${widthPct}%` });
        prevActiveRef.current = activeIdx;
        return;
      }
      const fromPct = (Math.max(0, prevActiveRef.current) / Math.max(1, items.length)) * 100;
      const delta = pct - fromPct;
      if (Math.abs(delta) < 0.01) return;
      prevActiveRef.current = activeIdx;

      const totalDur = 0.42;
      const tl = gsap.timeline();
      tl.to(railRef.current, {
        left: `${fromPct + delta * NUDGE_CURVE.rampRatioDist}%`,
        duration: totalDur * NUDGE_CURVE.rampRatioTime,
        ease: "power3.in",
      })
        .to(railRef.current, {
          left: `${fromPct + delta * (NUDGE_CURVE.rampRatioDist + NUDGE_CURVE.burstRatioDist)}%`,
          duration: totalDur * NUDGE_CURVE.burstRatioTime,
          ease: "none",
        })
        .to(railRef.current, {
          left: `${pct}%`,
          duration: totalDur * NUDGE_CURVE.tailRatioTime,
          ease: "power4.out",
        });
    },
    { scope: containerRef, dependencies: [activeIdx, items.length, reduced] }
  );

  return (
    <div
      ref={containerRef}
      data-testid="animated-explanation-scene"
      className="flex h-full flex-col justify-center bg-[#F7F6F2] px-[84px] py-[48px] text-[#1B1A18]"
    >
      <div data-exp-head className="mb-8 flex items-baseline justify-between gap-4 opacity-0">
        <h2 className="text-[40px] font-semibold leading-[1.06] tracking-[-0.03em] text-[#1B1A18]">
          {heading}
        </h2>
        <span className="font-mono text-[13px] font-medium tabular-nums text-[#035D44]">
          0{Math.max(1, activeIdx + 1)} / 0{Math.max(1, items.length)}
        </span>
      </div>

      {/* §7 Nudge-Curve Active Indicator Track */}
      <div className="relative mb-5 h-[3px] w-full overflow-hidden rounded-full bg-[#E6E3DC]">
        <div ref={railRef} className="absolute inset-y-0 rounded-full bg-[#035D44]" />
      </div>

      <div className="flex w-full items-stretch gap-5">
        {items.map((item, idx) => {
          const isActive = idx === activeIdx;
          return (
            <button
              key={item.id}
              type="button"
              data-exp-card
              data-testid={`select-element-${item.id}`}
              onClick={() => onSelectStep?.(item)}
              className={`relative flex min-h-[228px] flex-1 flex-col justify-between overflow-hidden rounded-2xl border p-6 text-left opacity-0 transition-colors duration-200 ${
                isActive
                  ? "border-[#1B1A18] bg-[#1B1A18] text-[#F7F6F2]"
                  : "border-[#E6E3DC] bg-[#FEFDFB] text-[#1B1A18] hover:border-[#035D44]"
              }`}
            >
              <span
                className={`font-mono text-[13px] font-medium tabular-nums ${
                  isActive ? "text-[#C5E000]" : "text-[#035D44]"
                }`}
              >
                0{idx + 1}
              </span>

              <div className="mt-4">
                <h3 className="text-[22px] font-semibold leading-tight tracking-[-0.02em]">
                  {item.label}
                </h3>
                {isActive && (
                  <p className="mt-2.5 text-[15px] leading-snug text-[#D6D3CB]">
                    {shortDetail(item.detail)}
                  </p>
                )}
              </div>

              {/* Live beat progress fill so paused frames prove meaningful progression */}
              {isActive && (
                <div className="mt-4 h-[2px] w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full bg-[#C5E000]"
                    style={{ width: `${Math.round(localStepProgress * 100)}%` }}
                  />
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
