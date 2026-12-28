"use client";

import React, { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ArrowRight, Sparkles } from "lucide-react";
import type { AnimationCue } from "@edux/schemas";
import { useReducedMotion } from "@/components/cinema/useReducedMotion";

export interface ExplanationStep {
  id: string;
  label: string;
  detail: string;
}

/**
 * GSAP-choreographed progressive explanation scene synchronized with narration time `t`.
 * Highlights each concept card in rhythm with the spoken teacher explanation and optional cues.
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
  const reduced = useReducedMotion();

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el || reduced) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-exp-head]",
        { opacity: 0, y: 18 },
        { opacity: 1, y: 0, duration: 0.55, ease: "power3.out" }
      );
      gsap.fromTo(
        "[data-exp-card]",
        { opacity: 0, y: 24, scale: 0.96 },
        { opacity: 1, y: 0, scale: 1, duration: 0.6, stagger: 0.14, ease: "power3.out" }
      );
    }, el);
    return () => ctx.revert();
  }, [heading, items.length, reduced]);

  // Determine active highlighted step from animation cues or even speech pacing
  let activeIdx = -1;
  const activeCue = [...cues].reverse().find((c) => t >= c.at_sec);
  if (activeCue) {
    activeIdx = items.findIndex((it) => it.id === activeCue.target);
  }
  if (activeIdx < 0 && items.length > 0) {
    const progress = Math.max(0, Math.min(0.999, (t - 0.3) / Math.max(1.2, speechSec * 0.9)));
    activeIdx = Math.floor(progress * items.length);
  }

  return (
    <div
      ref={containerRef}
      data-testid="animated-explanation-scene"
      className="flex h-full flex-col justify-center px-[76px] py-[44px]"
    >
      <div data-exp-head className="mb-10 flex items-center justify-between gap-4 pr-[150px]">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[14px] font-bold uppercase tracking-[0.16em] text-teal-300">
            <Sparkles className="h-3.5 w-3.5" />
            Animated Explanation
          </span>
          <h2 className="mt-2 text-[46px] font-extrabold leading-[1.1] tracking-[-0.02em] text-white">
            {heading}
          </h2>
        </div>
        <span className="rounded-full border border-white/15 bg-white/[0.06] px-4 py-1.5 font-mono text-[14px] font-semibold text-slate-200">
          Step {Math.max(1, activeIdx + 1)} / {Math.max(1, items.length)}
        </span>
      </div>

      {/* Synchronized Flow Track */}
      <div className="relative flex w-full items-stretch gap-5">
        {items.map((item, idx) => {
          const isActive = idx === activeIdx;
          const isPast = idx < activeIdx;
          return (
            <React.Fragment key={item.id}>
              <button
                type="button"
                data-exp-card
                data-testid={`select-element-${item.id}`}
                onClick={() => onSelectStep?.(item)}
                className={`group relative flex min-h-[250px] flex-1 flex-col justify-between rounded-[24px] border p-7 text-left transition-all duration-300 ${
                  isActive
                    ? "border-teal-400 bg-gradient-to-br from-[#0F2A30] to-[#0D1E2E] shadow-[0_0_40px_rgba(45,212,191,0.22)]"
                    : isPast
                    ? "border-white/20 bg-[#101829]/90"
                    : "border-white/10 bg-[#0C1220]/75 opacity-80 hover:opacity-100"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-xl font-mono text-[18px] font-extrabold ${
                      isActive
                        ? "bg-teal-400 text-[#05181A]"
                        : isPast
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-white/10 text-slate-300"
                    }`}
                  >
                    0{idx + 1}
                  </span>
                  {isActive && (
                    <span className="rounded-full bg-teal-400/20 px-3 py-1 text-[12px] font-bold uppercase tracking-wider text-teal-200">
                      Now Explaining
                    </span>
                  )}
                </div>

                <div className="mt-6">
                  <h3 className="text-[24px] font-extrabold leading-tight text-white">
                    {item.label}
                  </h3>
                  <p className="mt-2.5 text-[18px] leading-snug text-slate-300">
                    {item.detail}
                  </p>
                </div>

                <div className="mt-5 flex items-center gap-1.5 text-[14px] font-semibold text-teal-300 opacity-80 transition-transform group-hover:translate-x-1">
                  Tap to zoom in
                  <ArrowRight className="h-4 w-4" />
                </div>
              </button>
              {idx < items.length - 1 && (
                <div className="flex shrink-0 items-center">
                  <ArrowRight
                    className={`h-7 w-7 transition-colors ${
                      idx < activeIdx ? "text-teal-300" : "text-white/25"
                    }`}
                  />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
