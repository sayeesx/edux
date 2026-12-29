"use client";

import React, { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import type { AtmosphereTheme } from "@edux/schemas";
import { useReducedMotion } from "@/components/cinema/useReducedMotion";

/**
 * Editorial biology documentary title plate powered by GSAP line-draw choreography.
 * Inspired by classic print botanical plates (NCERT Unit 4 / Campbell Biology) —
 * crisp botanical ink illustration, archival paper tones, zero AI/SaaS gradients or badges.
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
      gsap.set(el.querySelectorAll("[data-gsap]"), { opacity: 1, y: 0, x: 0, strokeDashoffset: 0 });
      return;
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.fromTo(
        "[data-gsap='rule']",
        { scaleX: 0, transformOrigin: "left center" },
        { scaleX: 1, duration: 0.6 }
      )
        .fromTo(
          "[data-gsap='eyebrow']",
          { opacity: 0, y: 8 },
          { opacity: 1, y: 0, duration: 0.45 },
          "-=0.4"
        )
        .fromTo(
          "[data-gsap='headline']",
          { opacity: 0, y: 18 },
          { opacity: 1, y: 0, duration: 0.6 },
          "-=0.3"
        )
        .fromTo(
          "[data-gsap='sub']",
          { opacity: 0, y: 12 },
          { opacity: 1, y: 0, duration: 0.5 },
          "-=0.35"
        )
        .fromTo(
          "[data-gsap='chip']",
          { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: 0.45 },
          "-=0.25"
        );

      // Smooth botanical ink line-draw animation on the specimen plate
      gsap.fromTo(
        "[data-gsap='ink-stroke']",
        { strokeDashoffset: 900, opacity: 0.25 },
        { strokeDashoffset: 0, opacity: 1, duration: 1.8, stagger: 0.14, ease: "power2.out" }
      );

      gsap.to("[data-gsap='sway']", {
        rotation: 1.8,
        y: -4,
        transformOrigin: "70% 85%",
        duration: 5.5,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
    }, el);

    return () => ctx.revert();
  }, [headline, atmosphere, reduced]);

  return (
    <div
      ref={rootRef}
      data-testid="cinematic-story-scene"
      className="relative flex h-full w-full items-center overflow-hidden bg-transparent px-[82px]"
    >
      {/* Editorial Print Botanical Specimen Engraving on Right */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 flex w-[46%] items-center justify-center pr-[44px]"
      >
        <svg viewBox="0 0 520 620" className="h-[88%] w-full">
          {/* Subtle archival specimen frame */}
          <rect
            x="28"
            y="36"
            width="464"
            height="548"
            rx="4"
            fill="#FEFDFB"
            stroke="#E2DFD7"
            strokeWidth="1.5"
          />
          <line x1="52" y1="74" x2="468" y2="74" stroke="#E2DFD7" strokeWidth="1" />
          <text x="52" y="62" fill="#6B6860" fontSize="11" fontWeight="700" letterSpacing="2">
            UNIT IV · PLANT PHYSIOLOGY · PLATE XI
          </text>
          <text x="468" y="62" textAnchor="end" fill="#8A8882" fontSize="10.5" fontFamily="monospace">
            FIG. 11
          </text>

          {/* Animated Botanical Leaf & Microscopic Stoma Engraving */}
          <g data-gsap="sway">
            {/* Primary botanical leaf silhouette in muted herbarium olive */}
            <path
              d="M115 510 C128 320 245 170 412 132 C398 318 292 448 115 510 Z"
              fill="#DCEAD8"
              stroke="#1F4E3D"
              strokeWidth="2.4"
              strokeDasharray="900"
              data-gsap="ink-stroke"
            />
            {/* Secondary shadow leaf */}
            <path
              d="M210 538 C260 408 356 322 444 304 C418 424 334 504 210 538 Z"
              fill="#BBD4B8"
              fillOpacity="0.65"
              stroke="#1F4E3D"
              strokeWidth="1.8"
              strokeDasharray="900"
              data-gsap="ink-stroke"
            />
            {/* Midrib & lateral veins */}
            <path
              d="M95 528 Q265 340 404 140"
              fill="none"
              stroke="#1F4E3D"
              strokeWidth="2.6"
              strokeDasharray="900"
              data-gsap="ink-stroke"
            />
            <path
              d="M175 438 L220 345 M222 385 L278 298 M274 328 L334 252 M224 388 L302 360 M274 330 L348 312 M180 442 L255 426"
              fill="none"
              stroke="#1F4E3D"
              strokeWidth="1.5"
              opacity="0.72"
              strokeDasharray="900"
              data-gsap="ink-stroke"
            />
          </g>

          {/* Inset Microscopic Stoma Circle matching NCERT Unit 4 Cover */}
          <g transform="translate(132, 198)">
            <circle cx="0" cy="0" r="64" fill="#F7F6F2" stroke="#1F4E3D" strokeWidth="1.8" />
            <ellipse cx="-14" cy="0" rx="18" ry="36" fill="#C6DC9C" stroke="#1F4E3D" strokeWidth="1.8" />
            <ellipse cx="14" cy="0" rx="18" ry="36" fill="#C6DC9C" stroke="#1F4E3D" strokeWidth="1.8" />
            <ellipse cx="0" cy="0" rx="5.5" ry="20" fill="#1B1A18" />
            <text x="0" y="82" textAnchor="middle" fill="#6B6860" fontSize="10" fontWeight="600">
              Stomatal Apparatus (×400)
            </text>
          </g>

          <line x1="52" y1="548" x2="468" y2="548" stroke="#E2DFD7" strokeWidth="1" />
          <text x="52" y="568" fill="#6B6860" fontSize="10.5">
            6 CO₂ + 12 H₂O  —Light→  C₆H₁₂O₆ + 6 H₂O + 6 O₂
          </text>
        </svg>
      </div>

      {/* Left Column: Pure Editorial Documentary Typography */}
      <div className="relative z-10 max-w-[610px] space-y-5">
        <div data-gsap="rule" className="h-[3px] w-14 bg-[#035D44]" />

        <div
          data-gsap="eyebrow"
          className="text-[13px] font-bold uppercase tracking-[0.18em] text-[#035D44]"
        >
          NCERT CHAPTER 11 · {eyebrow}
        </div>

        <h1
          data-gsap="headline"
          className="text-[54px] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#1B1A18]"
        >
          {headline}
        </h1>

        {sub && (
          <p
            data-gsap="sub"
            className="max-w-[560px] text-[22px] font-normal leading-relaxed text-[#4A4842]"
          >
            {sub}
          </p>
        )}

        {objective && (
          <div
            data-gsap="chip"
            className="border-l-2 border-[#035D44] bg-[#FEFDFB] px-4 py-2.5 text-[15px] font-medium text-[#3A3832]"
          >
            {objective}
          </div>
        )}
      </div>
    </div>
  );
}
