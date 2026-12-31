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
    match: /13\.1|fast, slow|speed race|distance divided by time/i,
    spec: {
      heroImg: "/images/motion-time/plate-sheet.jpg",
      heroAlt: "Cyanotype Blueprint engineering sheet for NCERT Class 7 Physics Motion and Time",
      creditLabel: "Blueprint Sheet · 13.1",
      insetImg: "/images/motion-time/plate-speedometer.jpg",
      insetTag: "v = d ÷ t",
      insetTitle: "Measuring Speed",
      sectionCode: "13.1",
    },
  },
  {
    match: /13\.2|pendulum|galileo|oscillation|time period/i,
    spec: {
      heroImg: "/images/motion-time/plate-pendulum.jpg",
      heroAlt: "Blueprint drafting plate of a Simple Pendulum swinging between A, O, and B",
      creditLabel: "Blueprint Fig. 1 · 13.2",
      insetImg: "/images/motion-time/plate-escapement.jpg",
      insetTag: "T = 2.0 s",
      insetTitle: "Periodic Motion",
      sectionCode: "13.2",
    },
  },
  {
    match: /13\.3|cutaway|clockwork|escapement|speedometer|odometer/i,
    spec: {
      heroImg: "/images/motion-time/plate-speedometer.jpg",
      heroAlt: "Line-Art Cutaway plate of a Speedometer and Odometer with 2.4x circular magnifier",
      creditLabel: "Line-Art Cutaway · 13.3",
      insetImg: "/images/motion-time/plate-escapement.jpg",
      insetTag: "Section A–A",
      insetTitle: "Inside the Clock",
      sectionCode: "13.3",
    },
  },
  {
    match: /13\.4|distance.?time graph|graph like a map|slope/i,
    spec: {
      heroImg: "/images/motion-time/plate-graph.jpg",
      heroAlt: "Blueprint Fig. 3 Distance-Time Graph showing uniform, rest, fast, and curved motion",
      creditLabel: "Blueprint Fig. 3 · 13.4",
      insetImg: "/images/motion-time/plate-sheet.jpg",
      insetTag: "Motion Map",
      insetTitle: "Reading Slopes",
      sectionCode: "13.4",
    },
  },
  {
    match: /rocket|toy engine|devika|jaya|building toys|2\.2/i,
    spec: {
      heroImg: "/images/toy-joy/story-02-jayas-rocket.png",
      heroAlt: "Hand-drawn 2D storybook illustration of Jaya building her colorful shape rocket",
      creditLabel: "Toy Joy Story · 2.2",
      insetImg: "/images/toy-joy/story-03-devikas-engine.png",
      insetTag: "Model 2",
      insetTitle: "Devika's Toy Engine",
      sectionCode: "2.2",
    },
  },
  {
    match: /sort|classify|shape detective|flat faces|curved faces|2\.3/i,
    spec: {
      heroImg: "/images/toy-joy/story-04-shape-sort.png",
      heroAlt: "Hand-drawn 2D storybook illustration of two children sorting 3D shapes on a classroom table",
      creditLabel: "Toy Joy Story · 2.3",
      insetImg: "/images/toy-joy/story-01-animal-crafts.png",
      insetTag: "5 Solids",
      insetTitle: "Faces & Edges",
      sectionCode: "2.3",
    },
  },
  {
    match: /dice|secret of the die|joining cubes|clay|2\.4/i,
    spec: {
      heroImg: "/images/toy-joy/story-05-clay-dice-cubes.png",
      heroAlt: "Hand-drawn 2D storybook illustration of clay sticks cube frame, red die, and joined cubes",
      creditLabel: "Toy Joy Story · 2.4",
      insetImg: "/images/toy-joy/story-02-jayas-rocket.png",
      insetTag: "Die Rule",
      insetTitle: "Opposite Faces = 7",
      sectionCode: "2.4",
    },
  },
  {
    match: /board game|model order|build order|2\.5/i,
    spec: {
      heroImg: "/images/toy-joy/story-06-block-bridge-game.png",
      heroAlt: "Hand-drawn 2D storybook illustration of children building a two-story block bridge and board game",
      creditLabel: "Toy Joy Story · 2.5",
      insetImg: "/images/toy-joy/story-03-devikas-engine.png",
      insetTag: "Build Order",
      insetTitle: "Bottom to Top",
      sectionCode: "2.5",
    },
  },
  {
    match: /toy joy|3d solid|solid|cube|cylinder|cone|sphere|cuboid|animal craft|shapes|blocks|2\.1/i,
    spec: {
      heroImg: "/images/toy-joy/story-01-animal-crafts.png",
      heroAlt: "Hand-drawn 2D storybook illustration of four children holding puppy, cat, pig, and bird shape crafts",
      creditLabel: "Toy Joy Story · 2.1",
      insetImg: "/images/toy-joy/story-04-shape-sort.png",
      insetTag: "Chapter 2",
      insetTitle: "5 Solid Shapes",
      sectionCode: "2.1",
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

      {/* Right: Clean Documentary Human + Botanical Frame (or white-paper NCERT PDF illustration plate for Toy Joy) */}
      {(() => {
        const isPdfPlate = frameSpec.heroImg.startsWith("/images/toy-joy/");
        return (
          <div
            data-gsap="frame"
            className={`relative h-[520px] w-[624px] shrink-0 overflow-hidden rounded-2xl border border-[#1F1B16]/12 ${
              isPdfPlate ? "bg-white" : "bg-[#1B1A18]"
            }`}
          >
            <img
              src={frameSpec.heroImg}
              alt={frameSpec.heroAlt}
              data-testid="cinematic-hero-person-img"
              style={{ transform: `scale(${kenScale.toFixed(4)})` }}
              className={
                isPdfPlate
                  ? "h-full w-full object-contain p-5 pb-20 transition-transform duration-150 ease-linear"
                  : "h-full w-full object-cover object-top transition-transform duration-150 ease-linear"
              }
            />

            {/* Quiet Figure Reference Inset */}
            <div
              data-gsap="inset"
              className="absolute bottom-4 left-4 flex items-center gap-2.5 rounded-xl border border-white/15 bg-[#121213] p-1.5 pr-3.5 text-[#F2F2F3] opacity-0"
            >
              <img
                src={frameSpec.insetImg}
                alt=""
                aria-hidden="true"
                className={`h-11 w-11 rounded-lg ${isPdfPlate ? "bg-white object-contain p-0.5" : "object-cover"}`}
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
        );
      })()}
    </div>
  );
}
