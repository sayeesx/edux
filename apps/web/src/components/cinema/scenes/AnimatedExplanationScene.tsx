"use client";

import React, { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import type { AnimationCue } from "@edux/schemas";
import { useReducedMotion } from "@/components/cinema/useReducedMotion";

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
 * Spotlights one active step cleanly so the screen never fills with dense paragraphs.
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
      gsap.fromTo("[data-exp-head]", { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.4, ease: "power2.out" });
      gsap.fromTo("[data-exp-card]", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.45, stagger: 0.1, ease: "power2.out" });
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
      className="flex h-full flex-col justify-center bg-[#F7F6F2] px-[84px] py-[48px] text-[#1B1A18]"
    >
      <div data-exp-head className="mb-10 flex items-baseline justify-between gap-4">
        <h2 className="text-[42px] font-black leading-[1.06] tracking-[-0.03em] text-[#1B1A18]">
          {heading}
        </h2>
        <span className="font-mono text-[13px] font-bold tracking-[0.18em] text-[#035D44]">
          0{Math.max(1, activeIdx + 1)} / 0{Math.max(1, items.length)}
        </span>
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
              className={`relative flex min-h-[215px] flex-1 flex-col justify-between rounded-2xl border p-6 text-left transition-all duration-300 ${
                isActive
                  ? "border-[#1B1A18] bg-[#1B1A18] text-[#F7F6F2] shadow-xl"
                  : "border-[#E6E3DC] bg-[#FEFDFB] text-[#1B1A18] opacity-75 hover:opacity-100"
              }`}
            >
              <span
                className={`font-mono text-[13px] font-bold tracking-[0.18em] ${
                  isActive ? "text-[#C5E000]" : "text-[#035D44]"
                }`}
              >
                0{idx + 1}
              </span>

              <div className="mt-4">
                <h3 className="text-[22px] font-extrabold leading-tight tracking-[-0.02em]">
                  {item.label}
                </h3>
                {isActive && (
                  <p className="mt-2.5 text-[15px] leading-snug text-[#D6D3CB]">
                    {shortDetail(item.detail)}
                  </p>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
