"use client";

import React, { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { Compass, Sparkles } from "lucide-react";
import type { AtmosphereTheme } from "@edux/schemas";
import { useReducedMotion } from "@/components/cinema/useReducedMotion";

/**
 * Bright sunlit botanical textbook opening scene powered by GSAP choreography.
 */
export function CinematicStoryScene({
  eyebrow,
  headline,
  sub,
  atmosphere = "forest_canopy",
  objective,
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
      tl.fromTo(
        "[data-gsap='backdrop']",
        { scale: 1.05, opacity: 0.8 },
        { scale: 1, opacity: 1, duration: 1.4, ease: "power2.out" }
      )
        .fromTo(
          "[data-gsap='eyebrow']",
          { opacity: 0, y: 12 },
          { opacity: 1, y: 0, duration: 0.5 },
          "-=1.0"
        )
        .fromTo(
          "[data-gsap='headline']",
          { opacity: 0, y: 20 },
          { opacity: 1, y: 0, duration: 0.65 },
          "-=0.4"
        )
        .fromTo(
          "[data-gsap='sub']",
          { opacity: 0, y: 14 },
          { opacity: 1, y: 0, duration: 0.55 },
          "-=0.35"
        );

      gsap.to("[data-gsap='drift-a']", {
        x: 20,
        y: -7,
        duration: 7.5,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
      gsap.to("[data-gsap='drift-b']", {
        x: -16,
        y: 6,
        duration: 9,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
      gsap.to("[data-gsap='glow']", {
        scale: 1.06,
        opacity: 0.9,
        duration: 4.5,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
    }, el);

    return () => ctx.revert();
  }, [headline, atmosphere, reduced]);

  const isMonsoon = atmosphere === "monsoon_sky";

  return (
    <div
      ref={rootRef}
      data-testid="cinematic-story-scene"
      className="relative flex h-full w-full items-center overflow-hidden bg-transparent px-[78px]"
    >
      {/* Warm Sunlit EduX Ivory-Botanical Backdrop (blends seamlessly into #F7F6F2 page canvas) */}
      <div
        data-gsap="backdrop"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
      >
        <svg
          viewBox="0 0 1280 720"
          className="h-full w-full"
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            <linearGradient id="cs-light-bg" x1="0" y1="0" x2="1" y2="1">
              {isMonsoon ? (
                <>
                  <stop offset="0%" stopColor="#F7F6F2" stopOpacity="0" />
                  <stop offset="60%" stopColor="#EEF5F2" stopOpacity="0.6" />
                  <stop offset="100%" stopColor="#EBF3F5" stopOpacity="0.7" />
                </>
              ) : (
                <>
                  <stop offset="0%" stopColor="#F7F6F2" stopOpacity="0" />
                  <stop offset="55%" stopColor="#F3F7F2" stopOpacity="0.55" />
                  <stop offset="100%" stopColor="#FCF6E3" stopOpacity="0.7" />
                </>
              )}
            </linearGradient>
            <radialGradient id="cs-light-sun" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0%" stopColor="#FDE047" stopOpacity="0.85" />
              <stop offset="45%" stopColor="#FBBF24" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#FEFCE8" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect width="1280" height="720" fill="url(#cs-light-bg)" />

          {/* Warm Morning Sun Glow */}
          <circle data-gsap="glow" cx="1020" cy="180" r="250" fill="url(#cs-light-sun)" />

          {/* Soft Golden Sunlight Shafts */}
          <g opacity="0.24">
            <polygon points="990,140 580,720 770,720" fill="#FDE047" />
            <polygon points="1030,170 840,720 1080,720" fill="#FEF08A" />
          </g>

          {/* Layered Botanical Leaves & Veins on Right Side */}
          <g data-gsap="drift-a" opacity="0.9">
            <path
              d="M780 620 C820 440 990 310 1215 268 C1170 462 1020 588 780 620 Z"
              fill="#22C55E"
            />
            <path d="M780 620 Q1000 450 1192 282" fill="none" stroke="#DCFCE7" strokeWidth="4" />
            <path
              d="M900 520 L980 410 M980 460 L1070 365 M1055 395 L1130 330"
              fill="none"
              stroke="#DCFCE7"
              strokeWidth="2.2"
              opacity="0.85"
            />
          </g>
          <g data-gsap="drift-b" opacity="0.72">
            <path d="M930 720 C990 560 1120 470 1280 455 L1280 720 Z" fill="#15803D" />
            <path d="M675 720 C720 605 845 540 995 548 C925 648 815 706 675 720 Z" fill="#4ADE80" />
          </g>

          {/* Floating Sunlit Oxygen / Pollen Dots */}
          <g data-gsap="drift-a" opacity="0.75">
            <circle cx="845" cy="235" r="6" fill="#F59E0B" />
            <circle cx="915" cy="340" r="5" fill="#10B981" />
            <circle cx="770" cy="395" r="5" fill="#0EA5E9" />
            <circle cx="1070" cy="215" r="6" fill="#22C55E" />
          </g>
        </svg>
        <div className="absolute inset-0 bg-gradient-to-r from-[#F7F6F2]/92 via-[#F7F6F2]/65 to-transparent" />
      </div>

      {/* Foreground Storytelling Content in EduX Ink */}
      <div className="relative z-10 max-w-[760px] space-y-6">
        <div
          data-gsap="eyebrow"
          className="inline-flex items-center gap-2 rounded-full border border-[#C8DDD4] bg-[#E8F2EE] px-4 py-1.5 text-[15px] font-bold uppercase tracking-[0.14em] text-[#035D44]"
        >
          <Sparkles className="h-4 w-4 text-[#035D44]" />
          {eyebrow}
        </div>

        <h1
          data-gsap="headline"
          className="text-[60px] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#1B1A18]"
        >
          {headline}
        </h1>

        {sub && (
          <p
            data-gsap="sub"
            className="max-w-[660px] text-[25px] font-medium leading-relaxed text-[#4A4842]"
          >
            {sub}
          </p>
        )}

        {objective && (
          <div
            data-gsap="chip"
            className="inline-flex items-center gap-2.5 rounded-2xl border border-[#E6E3DC] bg-[#FEFDFB]/95 px-4 py-2.5 text-[16px] font-semibold text-[#1B1A18] shadow-xs"
          >
            <Compass className="h-5 w-5 text-[#035D44]" />
            <span>{objective}</span>
          </div>
        )}
      </div>
    </div>
  );
}
