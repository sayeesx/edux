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
      {/* High-Resolution Editorial Botanical Specimen Plate on Right */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 flex w-[50%] items-center justify-center pr-[52px]"
      >
        <div
          data-gsap="sway"
          className="relative w-full overflow-hidden rounded-[22px] border border-[#E6E3DC] bg-[#FEFDFB] p-3 shadow-[0_24px_60px_rgba(3,93,68,0.09)]"
        >
          <div className="mb-2.5 flex items-center justify-between border-b border-[#ECEAE3] px-1 pb-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#035D44]">
              Unit IV · Plant Physiology · Plate XI
            </span>
            <span className="font-mono text-[10.5px] font-semibold text-[#6B6860]">
              NCERT CH. 11
            </span>
          </div>

          <div className="relative overflow-hidden rounded-[14px]">
            <img
              src="/images/photosynthesis/hero-photosynthesis.jpg"
              alt=""
              className="aspect-[16/10] w-full object-cover"
            />
            {/* Real Public-Domain SEM Micrograph Inset of Tomato Leaf Stoma */}
            <div className="absolute bottom-3 left-3 flex items-center gap-2.5 rounded-xl border border-white/80 bg-[#FEFDFB]/95 p-1.5 pr-3 shadow-lg backdrop-blur-sm">
              <img
                src="/images/photosynthesis/stomata-sem.jpg"
                alt=""
                className="h-14 w-14 rounded-lg object-cover"
              />
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#035D44]">
                  Real SEM · ×1000
                </div>
                <div className="text-[12px] font-bold text-[#1B1A18]">
                  Leaf Stomatal Pore
                </div>
                <div className="font-mono text-[10px] text-[#6B6860]">
                  CO₂ ↔ O₂ &amp; H₂O
                </div>
              </div>
            </div>
          </div>

          <div className="mt-2.5 flex items-center justify-between px-1 text-[11px] font-medium text-[#575550]">
            <span>Overall Equation</span>
            <span className="font-mono font-bold text-[#035D44]">
              6 CO₂ + 12 H₂O —Light→ C₆H₁₂O₆ + 6 H₂O + 6 O₂
            </span>
          </div>
        </div>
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
