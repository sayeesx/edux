"use client";

import React, { useMemo, useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import type { AtmosphereTheme } from "@edux/schemas";
import { useReducedMotion } from "@/components/cinema/useReducedMotion";

gsap.registerPlugin(useGSAP);

interface DocumentaryFrameSpec {
  heroImg: string;
  heroAlt: string;
  creditLabel: string;
  insetImg: string;
  insetTag: string;
  insetTitle: string;
  sectionCode: string;
}

const CHAPTER_FRAMES: Array<{ match: RegExp; spec: DocumentaryFrameSpec }> = [
  {
    match: /toy joy|3d solid|solid|cube|cylinder|cone|sphere|cuboid|animal craft|shapes|blocks|2\.1/i,
    spec: {
      heroImg: "/images/landing/bento-3dlab.jpg",
      heroAlt: "Glossy 3D cobalt cube, violet cylinder, golden sphere, and emerald cone from the EduX learning world",
      creditLabel: "MATHS MELA · CLASS 3",
      insetImg: "/images/landing/hero-world.jpg",
      insetTag: "CHAPTER 2",
      insetTitle: "5 Solid Shapes",
      sectionCode: "2.1",
    },
  },
  {
    match: /rocket|toy engine|devika|jaya|2\.2/i,
    spec: {
      heroImg: "/images/landing/hero-world.jpg",
      heroAlt: "EduX 3D geometric world with colorful cuboids, cylinders, spheres, and cones",
      creditLabel: "SHAPE BUILDER · CLASS 3",
      insetImg: "/images/landing/bento-3dlab.jpg",
      insetTag: "PAGES 9–10",
      insetTitle: "Rocket & Engine",
      sectionCode: "2.2",
    },
  },
  {
    match: /board game|construct|sort|dice|joining cubes|flat faces|curved faces|2\.3|2\.4|2\.5/i,
    spec: {
      heroImg: "/images/landing/footer-hills.jpg",
      heroAlt: "3D emerald hills with colorful glossy geometric spheres and shapes",
      creditLabel: "TOY JOY LAB · CLASS 3",
      insetImg: "/images/landing/bento-3dlab.jpg",
      insetTag: "PAGES 11–15",
      insetTitle: "Shapes in Action",
      sectionCode: "2.5",
    },
  },
  {
    match: /early experiment|priestley|ingenhousz|11\.2/i,
    spec: {
      heroImg: "/images/photosynthesis/people/ch02-priestley-1770-lab.jpg",
      heroAlt: "Joseph Priestley examining his 1770 bell jar mint plant experiment",
      creditLabel: "RECONSTRUCTION · 1770",
      insetImg: "/images/photosynthesis/people/ch02-ingenhousz-aquatic-sun.jpg",
      insetTag: "1779 FOLLOW-UP",
      insetTitle: "Ingenhousz O₂ Bubbles",
      sectionCode: "11.2",
    },
  },
  {
    match: /where does photosynthesis|chloroplast|mesophyll|11\.3/i,
    spec: {
      heroImg: "/images/photosynthesis/people/ch03-cell-biologist-microscope.jpg",
      heroAlt: "Plant cell biologist inspecting leaf mesophyll tissue under a microscope",
      creditLabel: "OPTICAL MICROSCOPY LAB",
      insetImg: "/images/photosynthesis/ch03-chloroplast-cutaway.jpg",
      insetTag: "FIGURE 11.2",
      insetTitle: "Chloroplast Grana",
      sectionCode: "11.3",
    },
  },
  {
    match: /pigment|chromatography|spectrum|11\.4/i,
    spec: {
      heroImg: "/images/photosynthesis/people/ch04-chromatography-chemist.jpg",
      heroAlt: "Biochemist examining four separated leaf pigment bands in a chromatography jar",
      creditLabel: "CHROMATOGRAPHY LAB",
      insetImg: "/images/photosynthesis/ch04-chromatography-real.jpg",
      insetTag: "FIGURE 11.3",
      insetTitle: "4 Leaf Pigments",
      sectionCode: "11.4",
    },
  },
  {
    match: /light reaction|light harvesting|electron transport|chemiosmosis|z-scheme|11\.5|11\.6/i,
    spec: {
      heroImg: "/images/photosynthesis/people/ch06-biophysicist-thylakoid.jpg",
      heroAlt: "Plant biophysicist measuring chlorophyll fluorescence under optical light beams",
      creditLabel: "BIOPHYSICS SPECTROSCOPY",
      insetImg: "/images/photosynthesis/chloroplast-tem.png",
      insetTag: "TEM ×85,000",
      insetTitle: "Stacked Thylakoids",
      sectionCode: "11.6",
    },
  },
  {
    match: /calvin|biosynthetic|atp and nadph|rubp|11\.7/i,
    spec: {
      heroImg: "/images/photosynthesis/people/ch07-melvin-calvin-lollipop.jpg",
      heroAlt: "Mid-century biochemistry researcher inspecting the circular illuminated Chlorella algae vessel",
      creditLabel: "BERKELEY · C-14 TRACING",
      insetImg: "/images/photosynthesis/ch03-chloroplast-cutaway.jpg",
      insetTag: "FIGURE 11.8",
      insetTitle: "Stroma Matrix",
      sectionCode: "11.7",
    },
  },
  {
    match: /c4|kranz|hatch|photorespiration|rubisco|11\.8|11\.9/i,
    spec: {
      heroImg: "/images/photosynthesis/people/ch08-agronomist-maize-field.jpg",
      heroAlt: "Tropical crop agronomist and farmer examining backlit C4 maize leaf veins",
      creditLabel: "TROPICAL FIELD STUDY",
      insetImg: "/images/photosynthesis/ch08-c4-kranz-anatomy.jpg",
      insetTag: "FIGURE 11.9",
      insetTitle: "Kranz Anatomy",
      sectionCode: "11.8",
    },
  },
  {
    match: /factor|limiting|blackman|11\.10/i,
    spec: {
      heroImg: "/images/photosynthesis/people/ch10-blackman-glasshouse.jpg",
      heroAlt: "Plant physiologist measuring CO2 uptake and light intensity inside a glasshouse conservatory",
      creditLabel: "PHYSIOLOGY GLASSHOUSE",
      insetImg: "/images/photosynthesis/stomata-sem.jpg",
      insetTag: "SEM ×1,000",
      insetTitle: "Stomatal Pore",
      sectionCode: "11.10",
    },
  },
];

const DEFAULT_FRAME: DocumentaryFrameSpec = {
  heroImg: "/images/photosynthesis/people/ch01-botanist-student-field.jpg",
  heroAlt: "Plant physiologist and student examining living green leaf veins with a hand lens in golden morning sunlight",
  creditLabel: "BOTANICAL FIELD STUDY",
  insetImg: "/images/photosynthesis/stomata-sem.jpg",
  insetTag: "SEM ×1,000",
  insetTitle: "Stomatal Pore",
  sectionCode: "11.1",
};

function resolveChapterFrame(eyebrow: string, headline: string, sub: string): DocumentaryFrameSpec {
  const hay = `${eyebrow} ${headline} ${sub}`;
  const found = CHAPTER_FRAMES.find((c) => c.match.test(hay));
  return found ? found.spec : DEFAULT_FRAME;
}

function trimDeck(text: string): string {
  const cleaned = text.replace(/^Section\s+\d+(\.\d+)?\s*[—–-]\s*/i, "").trim();
  const firstSentence = cleaned.split(/(?<=[.!?])\s+/)[0] ?? cleaned;
  const words = firstSentence.split(/\s+/);
  if (words.length <= 14) return firstSentence;
  return `${words.slice(0, 14).join(" ")}…`;
}

/**
 * @fern-tv Minimalist Documentary Opening Frame.
 *
 * Implements HyperFrames `motion-doctrine` + `cut-the-curve`:
 * - §6 Waterfall Entry on headline words (binary 0->1 reveal, `power4.out`, overlapping stagger).
 * - Zero idle wobble: documentary frame executes a purposeful timeline-driven push-in (`1.0 -> 1.07`)
 *   and reveals the macro inset card on a timed narration beat.
 * - Authentic human + botanical photography unique to every NCERT Chapter 11 section.
 */
export function CinematicStoryScene({
  eyebrow,
  headline,
  sub,
  atmosphere = "forest_canopy",
  t = 0.8,
  speechSec = 8,
}: {
  eyebrow: string;
  headline: string;
  sub: string;
  atmosphere?: AtmosphereTheme;
  objective?: string;
  t?: number;
  speechSec?: number;
}) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const reduced = useReducedMotion();

  const frameSpec = useMemo(
    () => resolveChapterFrame(eyebrow, headline, sub),
    [eyebrow, headline, sub]
  );
  const words = useMemo(() => headline.split(/\s+/).filter(Boolean), [headline]);
  const conciseSub = useMemo(() => (sub ? trimDeck(sub) : ""), [sub]);

  // Purposeful timeline-driven documentary push-in (NO infinite sine wobble!)
  const pushProgress = Math.max(0, Math.min(1, t / Math.max(3, speechSec)));
  const kenScale = reduced ? 1 : 1.0 + pushProgress * 0.068;

  useGSAP(
    () => {
      if (reduced) {
        gsap.set("[data-wf], [data-gsap]", { opacity: 1, y: 0, scale: 1, scaleX: 1 });
        return;
      }

      const F = 1 / 60;
      const tl = gsap.timeline();

      // Eyebrow crisp snap
      tl.set("[data-gsap='eyebrow']", { opacity: 1, y: 18 }, 0);
      tl.to("[data-gsap='eyebrow']", { y: 0, duration: 0.16, ease: "power4.out" }, 0);

      // §6 Waterfall Entry: binary 0->1 opacity + overlapping vertical whip varying by word weight
      let cursor = 0.05;
      const wordEls = rootRef.current?.querySelectorAll("[data-wf='word']") ?? [];
      wordEls.forEach((el, idx) => {
        const isAnchor = idx === 0;
        const travel = isAnchor ? 62 : idx === wordEls.length - 1 ? 52 : 42;
        const dur = isAnchor ? 0.2 : 0.15;
        tl.set(el, { opacity: 1, y: travel }, cursor);
        tl.to(el, { y: 0, duration: dur, ease: "power4.out" }, cursor);
        cursor += dur - (isAnchor ? -1 * F : 1.5 * F);
      });

      // Rule draw + deck settle
      const ruleAt = Math.min(0.45, cursor + 0.02);
      tl.fromTo(
        "[data-gsap='rule']",
        { scaleX: 0, transformOrigin: "left center" },
        { scaleX: 1, duration: 0.36, ease: "power4.out" },
        ruleAt
      );
      tl.set("[data-gsap='sub']", { opacity: 1, y: 20 }, ruleAt + 0.08);
      tl.to("[data-gsap='sub']", { y: 0, duration: 0.28, ease: "power4.out" }, ruleAt + 0.08);

      // Documentary hero frame arrives cleanly (composed scale >= 1 to harmonize with Z seams)
      tl.fromTo(
        "[data-gsap='frame']",
        { opacity: 0.3, x: 44 },
        { opacity: 1, x: 0, duration: 0.42, ease: "power4.out" },
        0.04
      );

      // Staged inset badge lands as the documentary beat settles
      tl.set("[data-gsap='inset']", { opacity: 1, y: 28 }, 0.38);
      tl.to("[data-gsap='inset']", { y: 0, duration: 0.26, ease: "power4.out" }, 0.38);
    },
    { scope: rootRef, dependencies: [headline, atmosphere, reduced], revertOnUpdate: true }
  );

  return (
    <div
      ref={rootRef}
      data-testid="cinematic-story-scene"
      className="relative flex h-full w-full items-center justify-between gap-10 overflow-hidden bg-transparent px-[72px]"
    >
      {/* Left: Stark Minimalist @fern-tv Kinetic Typography */}
      <div className="relative z-10 max-w-[490px]">
        <div
          data-gsap="eyebrow"
          className="font-mono text-[12px] font-medium text-[#7B7266] opacity-0"
        >
          Section {frameSpec.sectionCode}
        </div>

        <h1 className="mt-3 flex flex-wrap gap-x-[0.22em] gap-y-1 text-[48px] font-semibold leading-[1.18] tracking-[-0.03em] text-[#1F1B16]">
          {words.map((w, i) => (
            <span key={`${w}-${i}`} className="inline-block overflow-hidden py-1.5 -my-1">
              <span data-wf="word" className="inline-block opacity-0">
                {w}
              </span>
            </span>
          ))}
        </h1>

        <div data-gsap="rule" className="mt-5 h-[2px] w-12 bg-[#0A5C43]" />

        {conciseSub && (
          <p
            data-gsap="sub"
            className="mt-4 max-w-[440px] text-[18px] font-normal leading-snug text-[#5E554A] opacity-0"
          >
            {conciseSub}
          </p>
        )}
      </div>

      {/* Right: Clean Documentary Human + Botanical Frame */}
      <div
        data-gsap="frame"
        className="relative h-[520px] w-[624px] shrink-0 overflow-hidden rounded-2xl border border-[#1F1B16]/10 bg-[#1B1A18] shadow-[0_16px_40px_rgba(31,27,22,0.10)]"
      >
        <img
          src={frameSpec.heroImg}
          alt={frameSpec.heroAlt}
          data-testid="cinematic-hero-person-img"
          style={{ transform: `scale(${kenScale.toFixed(4)})` }}
          className="h-full w-full object-cover object-top transition-transform duration-150 ease-linear"
        />

        {/* Quiet Figure Reference Inset */}
        <div
          data-gsap="inset"
          className="absolute bottom-4 left-4 flex items-center gap-2.5 rounded-xl border border-white/15 bg-[#121213]/90 p-1.5 pr-3.5 text-[#F2F2F3] opacity-0 backdrop-blur-md"
        >
          <img
            src={frameSpec.insetImg}
            alt=""
            aria-hidden="true"
            className="h-11 w-11 rounded-lg object-cover"
          />
          <div>
            <div className="font-mono text-[11px] font-normal text-[#A1A1AA]">
              {frameSpec.insetTag}
            </div>
            <div className="text-[13px] font-medium tracking-tight text-[#F2F2F3]">
              {frameSpec.insetTitle}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
