"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { SplitText } from "gsap/SplitText";
import { ScrambleTextPlugin } from "gsap/ScrambleTextPlugin";
import {
  BackChevron,
  Captions,
  ChevronLeft,
  ChevronRight,
  Expand,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Sun,
  Volume2,
  VolumeX,
} from "@/components/ui/EduxIcons";
import { useAppStore } from "@/store/useAppStore";
import { useNarrationAudio } from "@/components/cinema/useNarrationAudio";
import { useReducedMotion } from "@/components/cinema/useReducedMotion";
import {
  computeExitSeamTransform,
  spring as remotionSpring,
  toFrameIndex,
} from "@/components/cinema/remotionPhysics";
import {
  buildOverviewNarrationSegments,
  findOverviewAct,
  findSeamBetween,
  getActiveCaptionSlice,
  interpolateLinear,
  OVERVIEW_ACTS,
  OVERVIEW_TOTAL_SEC,
  type OverviewActId,
} from "./overviewTimeline";
import { overviewSound } from "./soundEngine";
import type { OverviewSpecimenKey } from "./WebGLCinemaStages";
import {
  ActionSpectrumEChartsLab,
  BiosphereFlipSynthesis,
  BlackmanEChartsLimitingLab,
  CalvinCycleForgeEngine,
  KatexFormula,
  RubiscoPhysicsAndKranzLab,
  ZSchemeRedoxCanvas,
} from "./InteractiveScienceEngines";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP, SplitText, ScrambleTextPlugin);
}

const SolarPlasmaWebGLStage = dynamic(
  () => import("./WebGLCinemaStages").then((m) => m.SolarPlasmaWebGLStage),
  { ssr: false }
);
const SpecimenDiveWebGLStage = dynamic(
  () => import("./WebGLCinemaStages").then((m) => m.SpecimenDiveWebGLStage),
  { ssr: false }
);

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r < 10 ? "0" : ""}${r}`;
}

export function PhotosynthesisMasterFilm() {
  const { teacherVoice } = useAppStore();
  const reducedMotion = useReducedMotion();

  const [t, setT] = useState(0);
  const tRef = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [speed, setSpeed] = useState(1.0);
  const [audioOn, setAudioOn] = useState(true);
  const [showCaptions, setShowCaptions] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Interactive simulation states per act
  const [solarFlux, setSolarFlux] = useState(1.1);
  const [act2Specimen, setAct2Specimen] = useState<OverviewSpecimenKey>("living-plant");
  const [act2Exploded, setAct2Exploded] = useState(false);
  const [act2UserPinned, setAct2UserPinned] = useState(false);
  const [wavelengthNm, setWavelengthNm] = useState(430);
  const [zCyclic, setZCyclic] = useState(false);
  const [turbineSpeed, setTurbineSpeed] = useState(1.2);
  const [plantPathway, setPlantPathway] = useState<"c3" | "c4">("c3");
  const [tropTempC, setTropTempC] = useState(38);
  const [blackmanLight, setBlackmanLight] = useState(82);
  const [blackmanCo2, setBlackmanCo2] = useState(380);
  const [blackmanTemp, setBlackmanTemp] = useState(28);

  const shellRef = useRef<HTMLDivElement | null>(null);
  const seamWrapperRef = useRef<HTMLDivElement | null>(null);
  const slamFlashRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const shockMetricRef = useRef<HTMLDivElement | null>(null);
  const prevActIdRef = useRef<OverviewActId | null>(null);

  const activeAct = useMemo(() => findOverviewAct(t), [t]);
  const localT = Math.max(0, Math.min(activeAct.durationSec, t - activeAct.startSec));
  const actProgressPct = interpolateLinear(localT, 0, activeAct.durationSec, 0, 100);
  const localFrame = toFrameIndex(localT, 60);
  const totalFrame = toFrameIndex(t, 60);

  // Remotion deterministic spring for shock-metric impact slam (stillness comma of 6 frames -> crisp snap).
  // When paused or scrubbed to act start, render landed (1) so jumped acts never freeze dimmed at 0.35 opacity.
  const metricSlam =
    reducedMotion || !playing
      ? 1
      : remotionSpring({
          frame: Math.max(0, localFrame - 6),
          fps: 60,
          config: { mass: 0.9, stiffness: 280, damping: 24, overshootClamping: true },
        });

  // HyperFrames `cut-the-curve` outgoing exit acceleration in the final exitDurationSec before the cut
  const nextAct = OVERVIEW_ACTS[activeAct.index + 1];
  const outgoingSeam = useMemo(
    () => (nextAct ? findSeamBetween(activeAct.id, nextAct.id) : null),
    [activeAct.id, nextAct]
  );
  const remainingSec = Math.max(0, activeAct.durationSec - localT);
  const exitTransform = useMemo(() => {
    if (reducedMotion || !playing || !outgoingSeam) {
      return { active: false, progress: 0, x: 0, scale: 1, opacity: 1, blurPx: 0 };
    }
    return computeExitSeamTransform(remainingSec, {
      kind: outgoingSeam.technique,
      exitDurationSec: outgoingSeam.exitDurationSec,
      travelPx: 200,
      peakBlurPx: outgoingSeam.peakBlurPx,
    });
  }, [reducedMotion, playing, outgoingSeam, remainingSec]);

  const exitWrapperStyle = useMemo<React.CSSProperties | undefined>(() => {
    if (!exitTransform.active) return undefined;
    return {
      transform: `translate3d(${exitTransform.x.toFixed(1)}px, 0, 0) scale(${exitTransform.scale.toFixed(4)})`,
      opacity: exitTransform.opacity,
      filter: exitTransform.blurPx > 0.25 ? `blur(${exitTransform.blurPx.toFixed(1)}px)` : undefined,
    };
  }, [exitTransform]);

  const effectiveAct2Specimen: OverviewSpecimenKey = useMemo(() => {
    if (act2UserPinned) return act2Specimen;
    if (localT < 7.5) return "living-plant";
    if (localT < 14.5) return "leaf-cross-section";
    return "chloroplast-3d";
  }, [act2UserPinned, act2Specimen, localT]);

  const narrationSegments = useMemo(() => buildOverviewNarrationSegments(), []);
  const handleMeasured = useCallback(() => undefined, []);

  useNarrationAudio({
    enabled: audioOn && started,
    voice: teacherVoice,
    speed,
    segments: narrationSegments,
    activeIndex: activeAct.index,
    localT,
    playing,
    holding: false,
    onMeasured: handleMeasured,
  });

  useEffect(() => {
    overviewSound.setMuted(!audioOn);
  }, [audioOn]);

  useEffect(() => {
    tRef.current = t;
  }, [t]);

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000) * speed;
      last = now;
      const next = tRef.current + dt;
      if (next >= OVERVIEW_TOTAL_SEC) {
        tRef.current = OVERVIEW_TOTAL_SEC - 0.05;
        setT(tRef.current);
        setPlaying(false);
        return;
      }
      tRef.current = next;
      setT(next);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed]);

  // HyperFrames Velocity-Matched Seam Engine + Brag Hard-Slam + GSAP SplitText & ScrambleText
  useGSAP(
    () => {
      const wrap = seamWrapperRef.current;
      const prevId = prevActIdRef.current;
      prevActIdRef.current = activeAct.id;

      if (wrap) {
        gsap.killTweensOf(wrap);
        if (reducedMotion || !prevId || prevId === activeAct.id) {
          gsap.set(wrap, { x: 0, scale: 1, opacity: 1, filter: "blur(0px)" });
        } else {
          const seam = findSeamBetween(prevId, activeAct.id);
          if (started) overviewSound.playSeam(seam.technique);

          // Brag 2-frame obsidian slam shutter on scale dives & RuBisCO reveal (WCAG-safe single non-repeating cut)
          if (seam.hardFlash && slamFlashRef.current) {
            gsap.fromTo(
              slamFlashRef.current,
              { opacity: 0.72 },
              { opacity: 0, duration: 0.14, ease: "power2.out" }
            );
          }

          if (seam.technique === "zoom-through") {
            gsap.fromTo(
              wrap,
              { scale: 0.8, opacity: 0.25, filter: `blur(${seam.peakBlurPx}px)`, x: 0 },
              { scale: 1, opacity: 1, filter: "blur(0px)", duration: seam.entryDurationSec, ease: "expo.out", clearProps: "filter" }
            );
          } else if (seam.technique === "inverse-zoom") {
            gsap.fromTo(
              wrap,
              { scale: 1.2, opacity: 0.25, filter: `blur(${seam.peakBlurPx}px)`, x: 0 },
              { scale: 1, opacity: 1, filter: "blur(0px)", duration: seam.entryDurationSec, ease: "expo.out", clearProps: "filter" }
            );
          } else if (seam.technique === "rack-focus") {
            gsap.fromTo(
              wrap,
              { scale: 1.04, opacity: 0.94, filter: `blur(${seam.peakBlurPx}px)`, x: 0 },
              { scale: 1, opacity: 1, filter: "blur(0px)", duration: seam.entryDurationSec, ease: "power2.out", clearProps: "filter" }
            );
          } else {
            gsap.fromTo(
              wrap,
              { x: 200, opacity: 0.35, filter: `blur(${seam.peakBlurPx}px)`, scale: 1 },
              { x: 0, opacity: 1, filter: "blur(0px)", duration: seam.entryDurationSec, ease: "power4.out", clearProps: "filter" }
            );
          }
        }
      }

      let splitInst: ReturnType<typeof SplitText.create> | null = null;
      if (titleRef.current && !reducedMotion) {
        splitInst = SplitText.create(titleRef.current, {
          type: "words",
          mask: "words",
        });
        gsap.fromTo(
          splitInst.words,
          { yPercent: 110, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.42,
            stagger: 0.036,
            ease: "power4.out",
            clearProps: "transform",
          }
        );
      }

      if (shockMetricRef.current && !reducedMotion) {
        gsap.to(shockMetricRef.current, {
          duration: 0.58,
          scrambleText: {
            text: activeAct.shockMetric,
            chars: "0123456789%nm",
            revealDelay: 0.06,
            speed: 0.7,
          },
        });
      }

      return () => {
        splitInst?.revert();
      };
    },
    { scope: shellRef, dependencies: [activeAct.id, reducedMotion], revertOnUpdate: true }
  );

  const jumpToAct = useCallback((idx: number) => {
    const target = OVERVIEW_ACTS[Math.max(0, Math.min(OVERVIEW_ACTS.length - 1, idx))]!;
    overviewSound.unlock();
    setStarted(true);
    setAct2UserPinned(false);
    tRef.current = target.startSec + 0.02;
    setT(tRef.current);
  }, []);

  const togglePlay = useCallback(() => {
    overviewSound.unlock();
    setStarted(true);
    setPlaying((p) => {
      if (!p && tRef.current >= OVERVIEW_TOTAL_SEC - 0.4) {
        tRef.current = 0;
        setT(0);
      }
      return !p;
    });
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!shellRef.current || typeof document === "undefined") return;
    if (!document.fullscreenElement) {
      shellRef.current.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => undefined);
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => undefined);
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === "Space") {
        e.preventDefault();
        togglePlay();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        jumpToAct(activeAct.index + 1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        jumpToAct(activeAct.index - 1);
      } else if (e.key.toLowerCase() === "m") {
        setAudioOn((a) => !a);
      } else if (e.key.toLowerCase() === "f") {
        toggleFullscreen();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeAct.index, jumpToAct, toggleFullscreen, togglePlay]);

  const captionSlice = useMemo(
    () => getActiveCaptionSlice(activeAct, localT),
    [activeAct, localT]
  );

  const stomataAperture = useMemo(() => {
    const heatPenalty = blackmanTemp > 38 ? 0.35 : 1.0;
    return Math.max(0.25, Math.min(1.15, (blackmanLight / 80) * heatPenalty));
  }, [blackmanLight, blackmanTemp]);

  return (
    <div
      ref={shellRef}
      data-testid="photosynthesis-master-film"
      className="flex h-screen w-screen flex-col overflow-hidden bg-[#141415] text-[#EDEDED] select-none"
    >
      {/* Quiet Unslopped Dark Graphite Top Bar (56px, hairline border, half-arrow back) */}
      <header className="relative flex h-14 shrink-0 items-center justify-between gap-4 border-b border-white/[0.08] bg-[#0F0F10] px-5">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/student"
            aria-label="Back to dashboard"
            data-testid="overview-back-btn"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#19191B] text-[#A1A1A6] transition-colors hover:border-white/20 hover:text-[#EDEDED]"
          >
            <BackChevron className="h-4 w-4" />
          </Link>

          <span className="truncate text-[14px] font-medium tracking-[-0.01em] text-[#EDEDED]">
            Photosynthesis
          </span>
          <span className="hidden font-mono text-xs tabular-nums text-[#85858B] sm:inline">
            {activeAct.ncertRef}
          </span>
          <span className="hidden font-mono text-[11px] tabular-nums text-[#636369] md:inline">
            F {String(totalFrame).padStart(4, "0")}
          </span>
        </div>

        {/* Minimalist Segmented Chapter Rail */}
        <nav aria-label="Film acts" className="hidden items-center gap-1 lg:flex">
          {OVERVIEW_ACTS.map((act) => {
            const isActive = act.id === activeAct.id;
            const isPast = act.index < activeAct.index;
            return (
              <button
                key={act.id}
                type="button"
                data-testid={`overview-act-pill-${act.index}`}
                onClick={() => jumpToAct(act.index)}
                className={`h-7 rounded-md px-2.5 font-mono text-xs font-medium tabular-nums transition-colors ${
                  isActive
                    ? "bg-[#EDEDED] text-[#141415]"
                    : isPast
                    ? "bg-[#232325] text-[#A1A1A6] hover:text-[#EDEDED]"
                    : "text-[#85858B] hover:bg-[#19191B] hover:text-[#EDEDED]"
                }`}
              >
                {String(act.index + 1).padStart(2, "0")}
              </button>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            aria-label="Previous act"
            onClick={() => jumpToAct(activeAct.index - 1)}
            disabled={activeAct.index === 0}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#19191B] text-[#A1A1A6] transition-colors hover:text-[#EDEDED] disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Next act"
            onClick={() => jumpToAct(activeAct.index + 1)}
            disabled={activeAct.index === OVERVIEW_ACTS.length - 1}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#19191B] text-[#A1A1A6] transition-colors hover:text-[#EDEDED] disabled:opacity-30"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Subtle 2px Remotion-interpolated per-act progress hairline */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-white/[0.04]">
          <div
            className="h-full bg-[#4CC38A]"
            style={{ width: `${actProgressPct}%` }}
          />
        </div>
      </header>

      {/* Main Opaque Graphite Stage (seam-craft #141415 white-flash guard) */}
      <main className="relative flex-1 overflow-hidden bg-[#141415]">
        {/* Brag 2-frame obsidian slam shutter layer */}
        <div
          ref={slamFlashRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 bg-[#0A0A0B] opacity-0"
        />

        {/* Scarce apex typographic watermark behind foreground (`captions-overlay`) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center overflow-hidden"
        >
          <span className="whitespace-nowrap font-semibold tracking-[-0.05em] text-white/[0.024] text-[13vw]">
            {activeAct.apexEmbedWord}
          </span>
        </div>

        {/* HyperFrames Velocity-Matched Seam Wrapper (GSAP entry + Remotion deterministic exit ramp) */}
        <div
          ref={seamWrapperRef}
          data-testid={`overview-stage-${activeAct.id}`}
          className="relative z-10 flex h-full w-full flex-col px-6 pb-12 pt-5 sm:px-8"
          style={{ willChange: "transform, opacity" }}
        >
          <div className="flex h-full w-full flex-col" style={exitWrapperStyle}>
          {/* Quiet Editorial Brutal Thesis Row — ZERO AI Tag Pills, Sentence Case, Weight 500–600 */}
          <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-3xl">
              <h1
                key={activeAct.id}
                ref={titleRef}
                data-testid="overview-act-headline"
                className="text-2xl font-medium leading-[1.1] tracking-[-0.025em] text-[#EDEDED] sm:text-3xl lg:text-[34px]"
              >
                {activeAct.brutalTitle}
              </h1>
              <p className="mt-1.5 max-w-2xl text-[13.5px] font-normal leading-snug text-[#A1A1A6]">
                {activeAct.brutalSubtitle}
              </p>
            </div>

            <div
              className="shrink-0 text-right"
              style={{
                opacity: 0.35 + 0.65 * metricSlam,
                transform: `translate3d(0, ${((1 - metricSlam) * 14).toFixed(1)}px, 0)`,
              }}
            >
              <div
                ref={shockMetricRef}
                className="font-mono text-2xl font-medium tracking-[-0.02em] tabular-nums text-[#EDEDED]"
              >
                {activeAct.shockMetric}
              </div>
              <div className="mt-0.5 text-xs text-[#85858B]">
                {activeAct.shockUnit}
              </div>
            </div>
          </div>

          {/* ACT-SPECIFIC LIVE SCIENTIFIC ENGINE */}
          <div className="relative min-h-0 flex-1">
            {/* ACT 01: GLSL Solar Plasma + Bloom + Priestley & Ingenhousz Proofs */}
            {activeAct.id === "act-01-exhaust" && (
              <div className="grid h-full gap-4 lg:grid-cols-12">
                <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#141415] lg:col-span-8">
                  <SolarPlasmaWebGLStage
                    solarFlux={solarFlux}
                    localT={localT}
                    duration={activeAct.durationSec}
                    variant="hook"
                  />

                  <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#141415]/90 px-4 py-2.5 backdrop-blur-md">
                    <label className="flex flex-1 items-center gap-3 text-xs text-[#A1A1A6]">
                      <Sun className="h-4 w-4 shrink-0 text-[#85858B]" />
                      <span className="shrink-0 font-mono tabular-nums text-[#EDEDED]">
                        Solar flux {Math.round(solarFlux * 100)}%
                      </span>
                      <input
                        type="range"
                        data-testid="act1-solar-flux-slider"
                        aria-label="Solar photon flux multiplier"
                        min={0.2}
                        max={2.0}
                        step={0.05}
                        value={solarFlux}
                        onChange={(e) => setSolarFlux(Number(e.target.value))}
                        className="h-1.5 flex-1 cursor-pointer accent-[#EDEDED]"
                      />
                    </label>
                    <div className="rounded-lg border border-white/[0.08] bg-[#19191B] px-3 py-1 text-xs">
                      <KatexFormula latex={activeAct.equationLatex!} />
                    </div>
                  </div>
                </div>

                <div className="grid gap-3 lg:col-span-4">
                  <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#19191B]">
                    <img
                      src="/images/photosynthesis/people/ch02-priestley-1770-lab.jpg"
                      alt="Joseph Priestley 1770 mint and bell jar oxygen experiment"
                      className="h-full min-h-[140px] w-full object-cover object-top"
                    />
                    <div className="absolute bottom-2.5 left-2.5 right-2.5 rounded-xl border border-white/10 bg-[#141415]/95 px-3 py-2 backdrop-blur-sm">
                      <div className="font-mono text-[11px] text-[#85858B]">Joseph Priestley · 1770</div>
                      <div className="mt-0.5 text-xs text-[#EDEDED]">Mint plant restores suffocated bell-jar air</div>
                    </div>
                  </div>

                  <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#19191B]">
                    <img
                      src="/images/photosynthesis/people/ch02-ingenhousz-aquatic-sun.jpg"
                      alt="Jan Ingenhousz 1779 sunlit aquatic plant oxygen bubbles"
                      className="h-full min-h-[140px] w-full object-cover object-top"
                    />
                    <div className="absolute bottom-2.5 left-2.5 right-2.5 rounded-xl border border-white/10 bg-[#141415]/95 px-3 py-2 backdrop-blur-sm">
                      <div className="font-mono text-[11px] text-[#85858B]">Ingenhousz &amp; van Niel · 1779</div>
                      <div className="mt-0.5 text-xs text-[#EDEDED]">Only sunlit green tissue vents O₂ from split H₂O</div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ACT 02: Live 3D Specimen Dive */}
            {activeAct.id === "act-02-cathedral" && (
              <div className="relative h-full w-full overflow-hidden rounded-2xl border border-white/[0.08] bg-[#141415]">
                <SpecimenDiveWebGLStage
                  specimenKey={effectiveAct2Specimen}
                  exploded={act2Exploded}
                  speedMult={1.15}
                  localT={localT}
                  duration={activeAct.durationSec}
                />

                <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-[#141415]/90 p-1 backdrop-blur-md">
                  {(
                    [
                      { id: "living-plant", label: "Whole plant" },
                      { id: "leaf-cross-section", label: "Leaf histology" },
                      { id: "chloroplast-3d", label: "Chloroplast grana" },
                    ] as const
                  ).map((spec) => (
                    <button
                      key={spec.id}
                      type="button"
                      data-testid={`act2-specimen-${spec.id}`}
                      onClick={() => {
                        overviewSound.playInteract(580);
                        setAct2UserPinned(true);
                        setAct2Specimen(spec.id);
                      }}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                        effectiveAct2Specimen === spec.id
                          ? "bg-[#EDEDED] text-[#141415]"
                          : "text-[#A1A1A6] hover:text-[#EDEDED]"
                      }`}
                    >
                      {spec.label}
                    </button>
                  ))}
                </div>

                <div className="absolute right-3 top-3">
                  <button
                    type="button"
                    data-testid="act2-explode-btn"
                    onClick={() => {
                      overviewSound.playInteract(act2Exploded ? 420 : 680);
                      setAct2Exploded((e) => !e);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium backdrop-blur-md transition-colors ${
                      act2Exploded
                        ? "border-[#EDEDED] bg-[#EDEDED] text-[#141415]"
                        : "border-white/10 bg-[#141415]/90 text-[#EDEDED] hover:border-white/25"
                    }`}
                  >
                    <Expand className="h-3.5 w-3.5" />
                    {act2Exploded ? "Reassemble" : "Explode"}
                  </button>
                </div>

                <div className="absolute bottom-3 right-3 hidden items-center gap-3 rounded-xl border border-white/10 bg-[#141415]/95 p-2 pr-3.5 backdrop-blur-md sm:flex">
                  <img
                    src="/images/photosynthesis/people/ch03-cell-biologist-microscope.jpg"
                    alt="Cell biologist examining leaf mesophyll under microscope"
                    className="h-11 w-11 rounded-lg object-cover object-top"
                  />
                  <div>
                    <div className="text-xs font-medium text-[#EDEDED]">Grana mint ATP · Stroma builds sugar</div>
                    <div className="font-mono text-[11px] text-[#85858B]">Drag to orbit specimen</div>
                  </div>
                </div>
              </div>
            )}

            {/* ACT 03: Action vs Absorption Spectrum */}
            {activeAct.id === "act-03-green-lie" && (
              <div className="grid h-full gap-4 lg:grid-cols-12">
                <div className="min-h-0 lg:col-span-8">
                  <ActionSpectrumEChartsLab
                    wavelengthNm={wavelengthNm}
                    onWavelengthChange={setWavelengthNm}
                    autoCursor={playing}
                    reducedMotion={reducedMotion}
                  />
                </div>
                <div className="flex flex-col justify-between gap-3 lg:col-span-4">
                  <div className="relative flex-1 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#19191B]">
                    <img
                      src="/images/photosynthesis/people/ch04-chromatography-chemist.jpg"
                      alt="Biochemist inspecting separated leaf pigments in chromatography jar"
                      className="h-full min-h-[180px] w-full object-cover object-top"
                    />
                    <div className="absolute bottom-3 left-3 right-3 rounded-xl border border-white/10 bg-[#141415]/95 p-3 backdrop-blur-md">
                      <div className="text-xs font-medium text-[#EDEDED]">Four separated leaf pigments</div>
                      <div className="mt-1.5 grid grid-cols-2 gap-1 font-mono text-[11px] text-[#A1A1A6]">
                        <span><span className="text-[#4CC38A]">●</span> Chl-a</span>
                        <span><span className="text-[#A3E635]">●</span> Chl-b</span>
                        <span><span className="text-[#EAB308]">●</span> Xanthophyll</span>
                        <span><span className="text-[#F59E0B]">●</span> Carotene</span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-white/[0.08] bg-[#19191B] p-4">
                    <div className="text-xs font-medium text-[#EDEDED]">Light-harvesting complex</div>
                    <p className="mt-1 text-xs leading-relaxed text-[#A1A1A6]">
                      Accessory pigments funnel absorbed energy into one Chlorophyll-a trap: PS II (P680) or PS I (P700).
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* ACT 04: Split Live 3D Thylakoid + Z-Scheme */}
            {activeAct.id === "act-04-turbine" && (
              <div className="grid h-full gap-4 lg:grid-cols-12">
                <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#141415] lg:col-span-6">
                  <SpecimenDiveWebGLStage
                    specimenKey="thylakoid-reactions"
                    exploded={false}
                    speedMult={turbineSpeed}
                    localT={localT}
                    duration={activeAct.durationSec}
                  />
                  <div className="absolute left-3 top-3 rounded-lg border border-white/10 bg-[#141415]/90 px-3 py-1 font-mono text-xs tabular-nums text-[#EDEDED] backdrop-blur-md">
                    CF₀–CF₁ synthase · {Math.round(7500 * turbineSpeed).toLocaleString()} rpm
                  </div>
                </div>
                <div className="min-h-0 lg:col-span-6">
                  <ZSchemeRedoxCanvas
                    cyclic={zCyclic}
                    onToggleCyclic={setZCyclic}
                    photonSpeed={turbineSpeed}
                    onSpeedChange={setTurbineSpeed}
                  />
                </div>
              </div>
            )}

            {/* ACT 05: Calvin Cycle */}
            {activeAct.id === "act-05-carbon-forge" && <CalvinCycleForgeEngine />}

            {/* ACT 06: RuBisCO Physics + Kranz Morph */}
            {activeAct.id === "act-06-rubisco-bug" && (
              <RubiscoPhysicsAndKranzLab
                mode={plantPathway}
                onModeChange={setPlantPathway}
                tempC={tropTempC}
                onTempChange={setTropTempC}
              />
            )}

            {/* ACT 07: Blackman's Law + Live 3D Stomata */}
            {activeAct.id === "act-07-blackman-law" && (
              <div className="grid h-full gap-4 lg:grid-cols-12">
                <div className="min-h-0 lg:col-span-7">
                  <BlackmanEChartsLimitingLab
                    lightPct={blackmanLight}
                    co2Ppm={blackmanCo2}
                    tempC={blackmanTemp}
                    onLightChange={setBlackmanLight}
                    onCo2Change={setBlackmanCo2}
                    onTempChange={setBlackmanTemp}
                  />
                </div>
                <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#141415] lg:col-span-5">
                  <SpecimenDiveWebGLStage
                    specimenKey="stomata-closeup"
                    exploded={false}
                    speedMult={Math.max(0.35, blackmanCo2 / 380)}
                    localT={localT}
                    duration={activeAct.durationSec}
                    aperture={stomataAperture}
                  />
                  <div className="absolute left-3 top-3 rounded-lg border border-white/10 bg-[#141415]/90 px-3 py-1 font-mono text-xs text-[#EDEDED] backdrop-blur-md">
                    Stomatal pore · {blackmanTemp > 38 ? "Closing under heat" : "Open"}
                  </div>
                </div>
              </div>
            )}

            {/* ACT 08: Biosphere Finale */}
            {activeAct.id === "act-08-biosphere" && (
              <div className="relative h-full w-full overflow-hidden rounded-2xl border border-white/[0.08]">
                <div className="pointer-events-none absolute inset-0 opacity-40">
                  <SolarPlasmaWebGLStage
                    solarFlux={1.2}
                    localT={localT}
                    duration={activeAct.durationSec}
                    variant="finale"
                  />
                </div>
                <div className="relative z-10 h-full w-full">
                  <BiosphereFlipSynthesis
                    onReplay={() => {
                      overviewSound.playSeam("zoom-through");
                      tRef.current = 0;
                      setT(0);
                      setStarted(true);
                      setPlaying(true);
                    }}
                  />
                </div>
              </div>
            )}
          </div>
          </div>
        </div>

        {/* HyperFrames `captions-overlay`: Quiet Verbatim Lower-Third Rail */}
        {showCaptions && started && captionSlice.words.length > 0 && (
          <div
            data-testid="overview-caption-rail"
            className="pointer-events-none absolute bottom-3 left-1/2 z-20 max-w-[82%] -translate-x-1/2 rounded-lg border border-white/10 bg-[#0F0F10]/90 px-4 py-1.5 text-center text-[13.5px] font-normal tracking-tight text-[#A1A1A6] backdrop-blur-md"
          >
            {captionSlice.words.map((word, idx) => (
              <span
                key={`${word}-${idx}`}
                className={`mx-[3px] inline-block transition-colors ${
                  idx === captionSlice.activeWordIndex
                    ? "font-medium text-[#EDEDED]"
                    : idx < captionSlice.activeWordIndex
                    ? "text-[#D4D4D8]"
                    : "text-[#71717A]"
                }`}
              >
                {word}
              </span>
            ))}
          </div>
        )}

        {/* Million-Dollar Criterion / Apple Opening Screen — Zero Slop Gradients or Pills */}
        {!started && (
          <div
            data-testid="overview-poster-overlay"
            className="absolute inset-0 z-30 flex items-center bg-[#0F0F10]/95 px-10 backdrop-blur-[2px] sm:px-16"
          >
            <div className="max-w-xl">
              <div className="flex items-center gap-3">
                <span className="h-[2px] w-7 bg-[#4CC38A]" aria-hidden="true" />
                <p className="font-mono text-xs text-[#85858B]">
                  NCERT Class XI Biology · Chapter 11
                </p>
              </div>
              <h2 className="mt-4 text-4xl font-medium leading-[1.04] tracking-[-0.03em] text-[#EDEDED] sm:text-5xl">
                Photosynthesis
              </h2>
              <p className="mt-4 text-base font-normal leading-relaxed text-[#A1A1A6]">
                Every breath you take is chemical exhaust from plants ripping water apart with light.
              </p>
              <div className="mt-7 flex items-center gap-4">
                <button
                  type="button"
                  data-testid="start-master-film-btn"
                  onClick={() => {
                    overviewSound.unlock();
                    overviewSound.playSeam("zoom-through");
                    setStarted(true);
                    setPlaying(true);
                  }}
                  className="inline-flex h-11 items-center gap-2.5 rounded-lg bg-[#EDEDED] px-6 text-sm font-medium text-[#141415] transition-colors hover:bg-white"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Play film
                </button>
                <span className="font-mono text-xs tabular-nums text-[#85858B]">
                  {formatClock(OVERVIEW_TOTAL_SEC)} · 8 acts
                </span>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Quiet Unslopped Video Scrubber Bar */}
      <footer className="flex h-14 shrink-0 items-center gap-3 border-t border-white/[0.08] bg-[#0F0F10] px-5">
        <button
          type="button"
          data-testid="overview-play-pause-btn"
          aria-label={playing ? "Pause" : "Play"}
          onClick={togglePlay}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EDEDED] text-[#141415] transition-colors hover:bg-white"
        >
          {playing ? <Pause className="h-4 w-4 fill-current" /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
        </button>

        <button
          type="button"
          aria-label="Restart active act"
          onClick={() => jumpToAct(activeAct.index)}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#19191B] text-[#A1A1A6] transition-colors hover:text-[#EDEDED]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>

        <span className="w-20 shrink-0 font-mono text-xs tabular-nums text-[#85858B]">
          {formatClock(t)} / {formatClock(OVERVIEW_TOTAL_SEC)}
        </span>

        <div className="relative flex flex-1 items-center">
          <input
            type="range"
            data-testid="overview-timeline-scrubber"
            aria-label="Master film timeline scrubber"
            aria-valuetext={`${activeAct.shortLabel} at ${formatClock(t)}`}
            min={0}
            max={OVERVIEW_TOTAL_SEC}
            step={0.1}
            value={t}
            onChange={(e) => {
              const val = Number(e.target.value);
              setStarted(true);
              tRef.current = val;
              setT(val);
            }}
            className="z-10 h-1.5 w-full cursor-pointer accent-[#4CC38A]"
          />
          <div className="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2">
            {OVERVIEW_ACTS.slice(1).map((act) => (
              <span
                key={act.id}
                style={{ left: `${(act.startSec / OVERVIEW_TOTAL_SEC) * 100}%` }}
                className="absolute h-2.5 w-[1px] -translate-y-1/2 bg-white/20"
              />
            ))}
          </div>
        </div>

        <button
          type="button"
          aria-label={audioOn ? "Mute narration and SFX" : "Unmute narration and SFX"}
          onClick={() => setAudioOn((a) => !a)}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#19191B] text-[#A1A1A6] transition-colors hover:text-[#EDEDED]"
        >
          {audioOn ? <Volume2 className="h-3.5 w-3.5 text-[#EDEDED]" /> : <VolumeX className="h-3.5 w-3.5 text-[#85858B]" />}
        </button>

        <button
          type="button"
          aria-label="Cycle playback speed"
          onClick={() => setSpeed((s) => (s === 1 ? 1.25 : s === 1.25 ? 0.85 : 1))}
          className="h-8 rounded-lg border border-white/[0.08] bg-[#19191B] px-2.5 font-mono text-xs font-medium tabular-nums text-[#A1A1A6] transition-colors hover:text-[#EDEDED]"
        >
          {speed}×
        </button>

        <button
          type="button"
          aria-label={showCaptions ? "Hide captions" : "Show captions"}
          onClick={() => setShowCaptions((c) => !c)}
          className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 font-mono text-xs font-medium transition-colors ${
            showCaptions
              ? "border-white/20 bg-[#232325] text-[#EDEDED]"
              : "border-white/[0.08] bg-[#19191B] text-[#85858B]"
          }`}
        >
          <Captions className="h-3.5 w-3.5" />
          CC
        </button>

        <button
          type="button"
          aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          onClick={toggleFullscreen}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#19191B] text-[#A1A1A6] transition-colors hover:text-[#EDEDED]"
        >
          {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
        </button>
      </footer>
    </div>
  );
}
