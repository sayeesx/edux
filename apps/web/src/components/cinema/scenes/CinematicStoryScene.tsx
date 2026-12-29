"use client";

import React, { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import type { AtmosphereTheme } from "@edux/schemas";
import { useReducedMotion } from "@/components/cinema/useReducedMotion";

function trimDeck(text: string): string {
  const cleaned = text.replace(/^Section\s+\d+(\.\d+)?\s*[—–-]\s*/i, "").trim();
  const firstSentence = cleaned.split(/(?<=[.!?])\s+/)[0] ?? cleaned;
  const words = firstSentence.split(/\s+/);
  if (words.length <= 14) return firstSentence;
  return `${words.slice(0, 14).join(" ")}…`;
}

/**
 * Minimalist @fern-tv documentary opening frame.
 * Bold kinetic typography + slow virtual-camera push-in on clean visual imagery — zero text clutter.
 */
export function CinematicStoryScene({
  eyebrow,
  headline,
  sub,
  atmosphere = "forest_canopy",
}: {
  eyebrow: string;
  headline: string;
  sub: string;
  atmosphere?: AtmosphereTheme;
  objective?: string;
}) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const reduced = useReducedMotion();

  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    if (reduced) {
      gsap.set(el.querySelectorAll("[data-gsap]"), { opacity: 1, y: 0, scale: 1 });
      return;
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.fromTo("[data-gsap='eyebrow']", { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.4 })
        .fromTo("[data-gsap='headline']", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.55 }, "-=0.25")
        .fromTo("[data-gsap='rule']", { scaleX: 0, transformOrigin: "left center" }, { scaleX: 1, duration: 0.55 }, "-=0.35")
        .fromTo("[data-gsap='sub']", { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.45 }, "-=0.3")
        .fromTo("[data-gsap='frame']", { opacity: 0, scale: 0.97 }, { opacity: 1, scale: 1, duration: 0.7 }, "-=0.55");

      // Slow @fern-tv virtual camera push-in
      gsap.fromTo(
        "[data-gsap='kenburns']",
        { scale: 1.0 },
        { scale: 1.08, duration: 14, ease: "sine.inOut", repeat: -1, yoyo: true }
      );
    }, el);

    return () => ctx.revert();
  }, [headline, atmosphere, reduced]);

  const conciseSub = sub ? trimDeck(sub) : "";

  return (
    <div
      ref={rootRef}
      data-testid="cinematic-story-scene"
      className="relative flex h-full w-full items-center justify-between gap-10 overflow-hidden bg-transparent px-[72px]"
    >
      {/* Left: Stark Minimalist @fern-tv Kinetic Typography */}
      <div className="relative z-10 max-w-[500px]">
        <div
          data-gsap="eyebrow"
          className="font-mono text-[12px] font-bold uppercase tracking-[0.24em] text-[#035D44]"
        >
          CHAPTER 11 · {eyebrow}
        </div>

        <h1
          data-gsap="headline"
          className="mt-3 text-[54px] font-black leading-[1.03] tracking-[-0.035em] text-[#1B1A18]"
        >
          {headline}
        </h1>

        <div data-gsap="rule" className="mt-5 h-[3px] w-16 bg-[#035D44]" />

        {conciseSub && (
          <p
            data-gsap="sub"
            className="mt-4 max-w-[440px] text-[19px] font-medium leading-snug text-[#4A4842]"
          >
            {conciseSub}
          </p>
        )}
      </div>

      {/* Right: Clean Frameless Documentary Visual Window */}
      <div
        data-gsap="frame"
        aria-hidden="true"
        className="relative h-[520px] w-[610px] shrink-0 overflow-hidden rounded-[24px] border border-[#E6E3DC] bg-[#FEFDFB] shadow-[0_24px_60px_rgba(27,26,24,0.08)]"
      >
        <img
          data-gsap="kenburns"
          src="/images/photosynthesis/hero-photosynthesis.jpg"
          alt=""
          className="h-full w-full object-cover"
        />

        {/* Minimalist SEM Macro Lens Badge */}
        <div className="absolute bottom-4 left-4 flex items-center gap-2.5 rounded-xl border border-white/75 bg-[#1B1A18]/90 p-1.5 pr-3.5 text-white shadow-lg backdrop-blur-md">
          <img
            src="/images/photosynthesis/stomata-sem.jpg"
            alt=""
            className="h-11 w-11 rounded-lg object-cover"
          />
          <div>
            <div className="font-mono text-[9.5px] font-bold uppercase tracking-[0.18em] text-[#C5E000]">
              SEM ×1000
            </div>
            <div className="text-[12px] font-bold tracking-tight text-[#F7F6F2]">
              Stomatal Pore
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
