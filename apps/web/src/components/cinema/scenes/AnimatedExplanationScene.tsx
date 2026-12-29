"use client";

import React, { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ArrowRight, BookOpen } from "lucide-react";
import type { AnimationCue } from "@edux/schemas";
import { useReducedMotion } from "@/components/cinema/useReducedMotion";

export interface ExplanationStep {
  id: string;
  label: string;
  detail: string;
}

/**
 * GSAP-choreographed editorial textbook breakdown synchronized with narration time `t`.
 * Clean print-archival styling seamlessly matching EduX's warm paper surface.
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
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.45, ease: "power2.out" }
      );
      gsap.fromTo(
        "[data-exp-card]",
        { opacity: 0, y: 18 },
        { opacity: 1, y: 0, duration: 0.5, stagger: 0.12, ease: "power2.out" }
      );
    }, el);
    return () => ctx.revert();
  }, [heading, items.length, reduced]);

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
      className="flex h-full flex-col justify-center bg-[#F7F6F2] px-[72px] py-[42px] text-[#1B1A18]"
    >
      <div data-exp-head className="mb-8 flex items-end justify-between gap-4 border-b border-[#E6E3DC] pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[13px] font-bold uppercase tracking-[0.14em] text-[#035D44]">
            <BookOpen className="h-3.5 w-3.5" />
            Key Mechanism Breakdown
          </span>
          <h2 className="mt-1.5 text-[40px] font-extrabold leading-[1.12] tracking-[-0.025em] text-[#1B1A18]">
            {heading}
          </h2>
        </div>
        <span className="rounded-lg border border-[#DDD8CE] bg-[#FEFDFB] px-3.5 py-1.5 font-mono text-[13px] font-bold text-[#4E5C54]">
          Stage {Math.max(1, activeIdx + 1)} / {Math.max(1, items.length)}
        </span>
      </div>

      {/* Synchronized Editorial Flow Track */}
      <div className="relative flex w-full items-stretch gap-4">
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
                className={`group relative flex min-h-[240px] flex-1 flex-col justify-between rounded-2xl border p-6 text-left transition-all duration-200 ${
                  isActive
                    ? "border-[#035D44] bg-[#FEFDFB] ring-2 ring-[#035D44]/20"
                    : isPast
                    ? "border-[#D4DFD7] bg-[#FEFDFB]"
                    : "border-[#E6E3DC] bg-[#F4F3EE]/80 opacity-85 hover:opacity-100"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-lg font-mono text-[16px] font-extrabold ${
                      isActive
                        ? "bg-[#035D44] text-white"
                        : isPast
                        ? "bg-[#EAF3EE] text-[#035D44]"
                        : "bg-[#EAE6DE] text-[#575550]"
                    }`}
                  >
                    0{idx + 1}
                  </span>
                  {isActive && (
                    <span className="rounded-md bg-[#EAF3EE] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#035D44]">
                      Active Step
                    </span>
                  )}
                </div>

                <div className="mt-5">
                  <h3 className="text-[22px] font-extrabold leading-tight text-[#1B1A18]">
                    {item.label}
                  </h3>
                  <p className="mt-2 text-[16px] leading-snug text-[#4E5C54]">
                    {item.detail}
                  </p>
                </div>

                <div className="mt-4 flex items-center gap-1.5 text-[13px] font-semibold text-[#035D44] transition-transform group-hover:translate-x-1">
                  Inspect step
                  <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </button>
              {idx < items.length - 1 && (
                <div className="flex shrink-0 items-center">
                  <ArrowRight
                    className={`h-6 w-6 transition-colors ${
                      idx < activeIdx ? "text-[#035D44]" : "text-[#C5BFB4]"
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
