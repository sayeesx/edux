"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  BackChevron,
  BookOpen,
  Captions,
  ChevronLeft,
  ChevronRight,
  FileText,
  ListOrdered,
  Maximize2,
  MessageSquare,
  Minimize2,
  PanelRight,
  Pause,
  Play,
  RotateCcw,
  Sun,
} from "@/components/ui/EduxIcons";
import { VolumeControl } from "@/components/cinema/VolumeControl";
import { ElevenLabsChatWidget } from "@/components/tutor/ElevenLabsChatWidget";
import type { LessonMeta } from "@/components/lesson/SceneLessonPlayer";

interface LessonChapter {
  title: string;
  sub?: string;
  t: number;
}
interface LessonBeat {
  id: string;
  t0: number;
  t1: number;
  text: string;
  ch: number;
}
interface LessonGate {
  id: string;
  label?: string;
  t: number;
  end?: boolean;
}
interface LessonNote {
  t: number;
  text: string;
}
interface IframeLessonHandle {
  st: {
    time: number;
    playing: boolean;
    rate: number;
    reached: number;
    cc: boolean;
    started: boolean;
    complete: boolean;
    gate: LessonGate | null;
    ctx: { finish: () => void } | null;
    done: Set<string>;
  };
  L: {
    duration: number;
    chapters: LessonChapter[];
    beats: LessonBeat[];
    gates: LessonGate[];
    notes: LessonNote[];
  };
  voice?: {
    a?: HTMLAudioElement | null;
  };
  seek: (t: number) => void;
  play: () => void;
  pause: () => void;
}

interface IframeWindow extends Window {
  __lesson?: IframeLessonHandle;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r < 10 ? "0" : ""}${r}`;
}

export function InteractiveHtmlLessonPlayer({
  lesson,
  interactiveUrl,
  hasWorkbook = false,
  onOpenWorkbook,
}: {
  lesson: LessonMeta & { course_id?: string | null };
  interactiveUrl: string;
  hasWorkbook?: boolean;
  onOpenWorkbook?: () => void;
}) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const pendingResumeTimeRef = useRef<number | null>(null);

  const [language, setLanguage] = useState<"en" | "ml">(lesson.language === "ml" ? "ml" : "en");
  const [iframeBilingual, setIframeBilingual] = useState(false);

  // Synced snapshot from iframe's __lesson
  const [ready, setReady] = useState(false);
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const [total, setTotal] = useState(0);
  const [activeGate, setActiveGate] = useState<LessonGate | null>(null);
  const [chapters, setChapters] = useState<LessonChapter[]>([]);
  const [beats, setBeats] = useState<LessonBeat[]>([]);
  const [gates, setGates] = useState<LessonGate[]>([]);
  const [notes, setNotes] = useState<LessonNote[]>([]);
  const [doneGates, setDoneGates] = useState<string[]>([]);

  // Player controls matching Toy Joy (SceneLessonPlayer)
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0);
  const [volume, setVolume] = useState<number>(1.0);
  const [muted, setMuted] = useState<boolean>(false);
  const [ccOn, setCcOn] = useState<boolean>(true);
  const [blueLightFilter, setBlueLightFilter] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [rightTab, setRightTab] = useState<"sections" | "script" | "notes" | "tutor">("sections");

  const getHandle = useCallback((): IframeLessonHandle | null => {
    try {
      const w = iframeRef.current?.contentWindow as IframeWindow | null;
      return w?.__lesson ?? null;
    } catch {
      return null;
    }
  }, []);

  const currentChapterIdx = (() => {
    if (!chapters.length) return 0;
    let idx = 0;
    for (let i = 0; i < chapters.length; i++) {
      if (t >= chapters[i]!.t - 0.1) idx = i;
    }
    return idx;
  })();

  const currentChapter = chapters[currentChapterIdx];

  // Build iframe URL with language query for bilingual lessons (zero changes to course files)
  const iframeSrc = (() => {
    const sep = interactiveUrl.includes("?") ? "&" : "?";
    return `${interactiveUrl}${sep}v=5&lang=${language}`;
  })();

  // Hide the iframe's internal chrome so Toy Joy's player chrome is the single unified player
  const handleIframeLoad = useCallback(() => {
    try {
      const doc = iframeRef.current?.contentDocument;
      if (!doc) return;
      if (!doc.getElementById("edux-toyjoy-embed-style")) {
        const style = doc.createElement("style");
        style.id = "edux-toyjoy-embed-style";
        style.textContent = `
          html, body { height: 100% !important; overflow: hidden !important; background: #05080F !important; }
          .top, .controls, .rail { display: none !important; }
          .app { max-width: none !important; padding: 0 !important; margin: 0 !important; height: 100% !important; }
          .layout { display: block !important; height: 100% !important; }
          .player { height: 100% !important; border-radius: 0 !important; box-shadow: none !important; background: #05080F !important; }
          .stage-wrap { height: 100% !important; width: 100% !important; aspect-ratio: auto !important; }
        `;
        doc.head.appendChild(style);
      }
      const hasLangSwitch = Boolean(doc.getElementById("langToggle"));
      setIframeBilingual(hasLangSwitch);

      const h = getHandle();
      if (h) {
        setReady(true);
        setTotal(h.L.duration || 0);
        setChapters([...h.L.chapters]);
        setBeats([...h.L.beats]);
        setGates([...h.L.gates]);
        setNotes([...h.L.notes]);

        if (pendingResumeTimeRef.current !== null) {
          const target = Math.min(h.L.duration, pendingResumeTimeRef.current);
          pendingResumeTimeRef.current = null;
          const startBtn = doc.getElementById("btnStart") as HTMLButtonElement | null;
          if (startBtn && !doc.getElementById("start")?.hasAttribute("hidden")) {
            startBtn.click();
          }
          h.st.reached = Math.max(h.st.reached, target);
          h.seek(target);
          h.play();
        }
      }
    } catch {
      // ignore
    }
  }, [getHandle]);

  // Poll iframe __lesson state smoothly to keep Toy Joy controls in sync
  useEffect(() => {
    const id = window.setInterval(() => {
      const h = getHandle();
      if (!h) return;
      if (!ready) {
        setReady(true);
        setTotal(h.L.duration || 0);
        setChapters([...h.L.chapters]);
        setBeats([...h.L.beats]);
        setGates([...h.L.gates]);
        setNotes([...h.L.notes]);
      }
      setT(h.st.time);
      setPlaying(h.st.playing && !h.st.gate);
      setStarted(h.st.started);
      setActiveGate(h.st.gate);
      setDoneGates([...h.st.done]);

      // Keep iframe audio volume & rate synced
      if (h.voice?.a) {
        h.voice.a.volume = muted ? 0 : volume;
        h.voice.a.playbackRate = playbackSpeed;
      }
      h.st.rate = playbackSpeed;
    }, 150);
    return () => window.clearInterval(id);
  }, [getHandle, ready, volume, muted, playbackSpeed]);

  // Fullscreen listener
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const ensureStarted = useCallback(() => {
    const doc = iframeRef.current?.contentDocument;
    const startOverlay = doc?.getElementById("start");
    const startBtn = doc?.getElementById("btnStart") as HTMLButtonElement | null;
    if (startOverlay && !startOverlay.hidden && startBtn) {
      startBtn.click();
      return true;
    }
    return false;
  }, []);

  const togglePlay = useCallback(() => {
    const h = getHandle();
    if (!h) return;
    if (ensureStarted()) return;
    if (h.st.gate) return;
    if (h.st.playing) h.pause();
    else h.play();
  }, [getHandle, ensureStarted]);

  const seekTo = useCallback(
    (targetSec: number, autoPlay?: boolean) => {
      const h = getHandle();
      if (!h) return;
      ensureStarted();
      const clamped = Math.max(0, Math.min(h.L.duration, targetSec));
      h.st.reached = Math.max(h.st.reached, clamped);
      h.seek(clamped);
      setT(clamped);
      if (autoPlay) h.play();
    },
    [getHandle, ensureStarted]
  );

  const handleRepeatChapter = useCallback(() => {
    const startT = chapters[currentChapterIdx]?.t ?? 0;
    seekTo(startT, true);
  }, [chapters, currentChapterIdx, seekTo]);

  const handleSkip = useCallback(() => {
    const h = getHandle();
    if (!h) return;
    ensureStarted();
    // If paused at an interactive question/gate, skip that gate immediately
    if (h.st.gate && !h.st.gate.end) {
      h.st.done.add(h.st.gate.id);
      h.st.ctx?.finish();
      return;
    }
    // Otherwise skip to the next chapter
    const nextCh = chapters[currentChapterIdx + 1];
    if (nextCh) {
      // Mark any gates before nextCh as skipped so the clock doesn't immediately stop
      for (const g of h.L.gates) {
        if (!g.end && g.t <= nextCh.t) h.st.done.add(g.id);
      }
      seekTo(nextCh.t, true);
    } else {
      seekTo(Math.min(h.L.duration, h.st.time + 10), true);
    }
  }, [getHandle, ensureStarted, chapters, currentChapterIdx, seekTo]);

  const handleLanguageChange = useCallback(
    (nextLang: "en" | "ml") => {
      if (nextLang === language) return;
      if (iframeBilingual) {
        const h = getHandle();
        if (h && h.st.started) {
          pendingResumeTimeRef.current = h.st.time;
        }
      }
      setLanguage(nextLang);
    },
    [language, iframeBilingual, getHandle]
  );

  const handleToggleCC = useCallback(() => {
    const next = !ccOn;
    setCcOn(next);
    const doc = iframeRef.current?.contentDocument;
    const btn = doc?.getElementById("btnCC") as HTMLButtonElement | null;
    if (btn) btn.click();
  }, [ccOn]);

  const toggleFullscreen = useCallback(async () => {
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => undefined);
    } else {
      await stageContainerRef.current?.requestFullscreen().catch(() => undefined);
    }
  }, []);

  const seekFromPointer = useCallback(
    (clientX: number) => {
      const rect = barRef.current?.getBoundingClientRect();
      if (!rect || !total) return;
      const frac = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      seekTo(frac * total);
    },
    [total, seekTo]
  );

  const isMl = language === "ml";
  const displayTitle = isMl && lesson.title_ml ? lesson.title_ml : lesson.title;

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#F7F6F2] text-[#1B1A18]">
      {/* ------------------------------ Toy Joy Warm-Light Top Header ------------------------------ */}
      <header className="relative z-20 flex min-h-[48px] shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#E6E3DC] bg-[#FEFDFB] px-3 py-1.5">
        <div className="flex min-w-0 items-center gap-2">
          <Link
            href={lesson.course_id ? `/courses/${lesson.course_id}` : "/courses"}
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-[#E6E3DC] bg-[#F4F3F0] px-2.5 text-xs font-semibold text-[#1B1A18] transition-colors hover:bg-[#EBE8E1]"
          >
            <BackChevron className="h-3.5 w-3.5" />
            <span>{isMl ? "തിരികെ" : "Back"}</span>
          </Link>

          <div className="min-w-0">
            <h1 className="truncate text-xs font-semibold text-[#1B1A18] sm:text-sm">{displayTitle}</h1>
          </div>

          {/* Clickable numbered section pills (exact Toy Joy pattern) */}
          {chapters.length > 0 && (
            <div className="hidden items-center gap-1 pl-2 md:flex">
              {chapters.map((ch, idx) => {
                const isCur = idx === currentChapterIdx;
                const isPast = idx < currentChapterIdx;
                return (
                  <button
                    key={`${ch.title}-${idx}`}
                    type="button"
                    data-testid={`scene-pill-${idx}`}
                    title={ch.title}
                    onClick={() => seekTo(ch.t, true)}
                    className={`inline-flex h-6 items-center rounded-md px-2 font-mono text-[11px] font-bold transition-colors ${
                      isCur
                        ? "bg-[#1B1A18] text-[#F7F6F2]"
                        : isPast
                        ? "bg-[#EAF3EE] text-[#035D44] hover:bg-[#DCECE4]"
                        : "text-[#6B6860] hover:bg-[#F4F3F0] hover:text-[#1B1A18]"
                    }`}
                  >
                    {String(idx + 1).padStart(2, "0")}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Language Switcher (EN / മലയാളം) */}
          <div
            role="group"
            data-testid="lesson-language-switch"
            aria-label="Language switch"
            className="inline-flex h-8 items-center rounded-lg border border-[#E6E3DC] bg-[#F4F3F0] p-0.5 text-xs font-semibold"
          >
            <button
              type="button"
              data-testid="lang-btn-en"
              onClick={() => handleLanguageChange("en")}
              className={`h-7 rounded-md px-2.5 transition-colors ${
                language === "en" ? "bg-[#1B1A18] text-white" : "text-[#4A4842] hover:text-[#1B1A18]"
              }`}
            >
              English
            </button>
            <button
              type="button"
              data-testid="lang-btn-ml"
              onClick={() => handleLanguageChange("ml")}
              className={`h-7 rounded-md px-2.5 transition-colors ${
                language === "ml" ? "bg-[#1B1A18] text-white" : "text-[#4A4842] hover:text-[#1B1A18]"
              }`}
            >
              മലയാളം
            </button>
          </div>

          {hasWorkbook && onOpenWorkbook && (
            <button
              type="button"
              onClick={onOpenWorkbook}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#035D44] bg-[#035D44] px-2.5 text-xs font-semibold text-white transition hover:bg-[#024936]"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>{isMl ? "വർക്ക്ബുക്ക്" : "Workbook"}</span>
            </button>
          )}

          <button
            type="button"
            aria-label="Previous section"
            disabled={currentChapterIdx === 0}
            onClick={() => seekTo(chapters[currentChapterIdx - 1]?.t ?? 0, true)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6B6860] hover:bg-[#F4F3F0] hover:text-[#1B1A18] disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            data-testid="header-skip-btn"
            aria-label="Skip to next section"
            onClick={handleSkip}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6B6860] hover:bg-[#F4F3F0] hover:text-[#1B1A18]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            data-testid="toggle-notes-drawer-btn"
            aria-label="Toggle notes and tutor drawer"
            aria-expanded={sidebarOpen}
            onClick={() => setSidebarOpen((o) => !o)}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
              sidebarOpen
                ? "border-[#1B1A18] bg-[#1B1A18] text-white"
                : "border-[#E6E3DC] bg-[#F4F3F0] text-[#1B1A18] hover:bg-[#EBE8E1]"
            }`}
          >
            <PanelRight className="h-3.5 w-3.5" />
            <span>{isMl ? "കുറിപ്പുകൾ" : "Notes"}</span>
          </button>
        </div>
      </header>

      {/* ------------------------------ Main Body: Toy Joy Stage + Right Rail ------------------------------ */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <div
          ref={stageContainerRef}
          data-testid="video-stage-container"
          style={blueLightFilter ? { filter: "sepia(0.16) saturate(0.92)" } : undefined}
          className="relative flex min-h-0 min-w-0 flex-1 flex-col bg-[#05080F]"
        >
          {blueLightFilter && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-30"
              style={{ backgroundColor: "rgba(255, 178, 72, 0.20)", mixBlendMode: "multiply" }}
            />
          )}

          {/* Live Interactive HTML Stage (zero changes to underlying course/video) */}
          <div className="relative min-h-0 flex-1 w-full bg-[#05080F]">
            <iframe
              key={`${lesson.id}-${iframeBilingual ? language : "default"}`}
              ref={iframeRef}
              src={iframeSrc}
              title={displayTitle}
              onLoad={handleIframeLoad}
              className="h-full w-full border-0"
              allow="autoplay; fullscreen"
            />
          </div>

          {/* ------------------------------ Toy Joy Warm-Light Transport Bar ------------------------------ */}
          <div className="flex flex-wrap items-center gap-1.5 border-t border-[#E6E3DC] bg-[#FEFDFB] px-3 py-2 text-xs text-[#1B1A18]">
            <button
              type="button"
              aria-label={playing ? "Pause" : "Play"}
              data-testid="play-pause-btn"
              onClick={togglePlay}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#035D44] text-white hover:bg-[#024936]"
            >
              {playing ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
            </button>

            <button
              type="button"
              aria-label="Repeat section"
              title="Repeat current section"
              onClick={handleRepeatChapter}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E6E3DC] bg-[#F4F3F0] text-[#1B1A18] hover:bg-[#EBE8E1]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              aria-label="Back 10 seconds"
              title="Back 10 seconds"
              onClick={() => seekTo(Math.max(0, t - 10))}
              className="inline-flex h-7 shrink-0 items-center rounded-lg border border-[#E6E3DC] bg-[#F4F3F0] px-2 font-mono text-[11px] font-semibold text-[#1B1A18] hover:bg-[#EBE8E1]"
            >
              -10s
            </button>

            <button
              type="button"
              aria-label="Skip forward 10 seconds"
              title="Skip forward 10 seconds"
              data-testid="skip-forward-10s-btn"
              onClick={() => seekTo(Math.min(total, t + 10))}
              className="inline-flex h-7 shrink-0 items-center rounded-lg border border-[#E6E3DC] bg-[#F4F3F0] px-2 font-mono text-[11px] font-semibold text-[#1B1A18] hover:bg-[#EBE8E1]"
            >
              +10s
            </button>

            {/* Primary Skip Button: skips active interactive gate OR skips to next section */}
            <button
              type="button"
              data-testid="skip-btn"
              aria-label={activeGate && !activeGate.end ? "Skip question" : "Skip to next section"}
              onClick={handleSkip}
              className={`inline-flex h-7 shrink-0 items-center gap-0.5 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors ${
                activeGate && !activeGate.end
                  ? "border-[#1B1A18] bg-[#1B1A18] text-white hover:bg-[#33322E]"
                  : "border-[#E6E3DC] bg-[#F4F3F0] text-[#1B1A18] hover:bg-[#EBE8E1]"
              }`}
            >
              <span>
                {activeGate && !activeGate.end
                  ? isMl
                    ? "ചോദ്യം ഒഴിവാക്കുക"
                    : "Skip question"
                  : isMl
                  ? "അടുത്തത്"
                  : "Skip"}
              </span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>

            <span className="shrink-0 font-mono text-[11px] font-semibold tabular-nums text-[#6B6860]">
              {formatClock(t)} / {formatClock(total)}
            </span>

            {/* Scrubber bar (exact Toy Joy emerald track + amber gate ticks) */}
            <div
              ref={barRef}
              role="slider"
              tabIndex={0}
              aria-label="Lesson timeline"
              aria-valuemin={0}
              aria-valuemax={Math.round(total)}
              aria-valuenow={Math.round(t)}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                seekFromPointer(e.clientX);
              }}
              onPointerMove={(e) => {
                if (e.buttons === 1) seekFromPointer(e.clientX);
              }}
              className="group relative flex h-6 min-w-[120px] flex-1 cursor-pointer items-center"
            >
              <div className="relative h-[6px] w-full rounded-full bg-[#E6E3DC]">
                <div
                  className="h-full rounded-full bg-[#035D44]"
                  style={{ width: `${total ? (t / total) * 100 : 0}%` }}
                />
                {gates
                  .filter((g) => !g.end && total > 0)
                  .map((g) => (
                    <span
                      key={g.id}
                      title={g.label || g.id}
                      className={`absolute top-1/2 h-[10px] w-[3px] -translate-y-1/2 rounded-full ${
                        doneGates.includes(g.id) ? "bg-[#035D44]" : "bg-amber-500"
                      }`}
                      style={{ left: `${(g.t / total) * 100}%` }}
                    />
                  ))}
                <span
                  className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#FEFDFB] bg-[#035D44]"
                  style={{ left: `${total ? (t / total) * 100 : 0}%` }}
                />
              </div>
            </div>

            <VolumeControl
              theme="light"
              volume={volume}
              muted={muted || volume <= 0.001}
              onVolumeChange={(v) => {
                setVolume(v);
                if (v > 0 && muted) setMuted(false);
                if (v <= 0.001) setMuted(true);
              }}
              onToggleMute={() => setMuted((m) => !m)}
            />

            <button
              type="button"
              aria-label="Playback speed"
              data-testid="playback-speed-btn"
              onClick={() =>
                setPlaybackSpeed((s) => (s === 1.0 ? 1.15 : s === 1.15 ? 1.25 : s === 1.25 ? 0.85 : 1.0))
              }
              className="inline-flex h-7 items-center rounded-lg border border-[#E6E3DC] bg-[#F4F3F0] px-2 font-mono text-[11px] font-semibold text-[#1B1A18] hover:bg-[#EBE8E1]"
            >
              {playbackSpeed}x
            </button>

            <button
              type="button"
              aria-label="Captions"
              aria-pressed={ccOn}
              onClick={handleToggleCC}
              className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold transition-colors ${
                ccOn
                  ? "border-[#035D44] bg-[#EAF3EE] text-[#035D44]"
                  : "border-[#E6E3DC] bg-[#F4F3F0] text-[#6B6860]"
              }`}
            >
              <Captions className="h-3.5 w-3.5" />
              <span>CC</span>
            </button>

            <button
              type="button"
              data-testid="blue-light-filter-btn"
              aria-label="Blue Light Filter"
              aria-pressed={blueLightFilter}
              onClick={() => setBlueLightFilter((b) => !b)}
              title="Toggle warm Blue Light Filter"
              className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[11px] font-bold transition-colors ${
                blueLightFilter
                  ? "border-amber-500 bg-amber-100 text-amber-950"
                  : "border-[#E6E3DC] bg-[#F4F3F0] text-[#4A4842] hover:border-amber-400 hover:bg-amber-50"
              }`}
            >
              <Sun className={`h-3.5 w-3.5 ${blueLightFilter ? "text-amber-600" : "text-[#6B6860]"}`} />
            </button>

            <button
              type="button"
              aria-label={isFullscreen ? "Exit full screen" : "Full screen"}
              onClick={() => void toggleFullscreen()}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#E6E3DC] bg-[#F4F3F0] text-[#1B1A18] hover:bg-[#EBE8E1]"
            >
              {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        {/* ------------------------------ Toy Joy Right Rail (Sections · Script · Notes · Tutor) ------------------------------ */}
        {sidebarOpen && !isFullscreen && (
          <aside className="flex min-h-0 w-full shrink-0 flex-col border-t border-[#E6E3DC] bg-[#FEFDFB] lg:w-[390px] xl:w-[410px] lg:border-l lg:border-t-0">
            <div className="grid grid-cols-4 border-b border-[#E6E3DC] bg-[#F4F3F0]/70 text-[11px] font-semibold">
              {(
                [
                  { id: "sections", label: isMl ? "ഭാഗങ്ങൾ" : "Sections", icon: ListOrdered },
                  { id: "script", label: isMl ? "സ്ക്രിപ്റ്റ്" : "Script", icon: FileText },
                  { id: "notes", label: isMl ? "കുറിപ്പുകൾ" : "Notes", icon: BookOpen },
                  { id: "tutor", label: isMl ? "ട്യൂട്ടർ" : "Tutor", icon: MessageSquare },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const activeTab = rightTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    data-testid={`rail-tab-${tab.id}`}
                    onClick={() => setRightTab(tab.id)}
                    className={`flex items-center justify-center gap-1 border-b-2 py-3.5 transition-colors ${
                      activeTab
                        ? "border-[#035D44] bg-[#FEFDFB] text-[#035D44]"
                        : "border-transparent text-[#6B6860] hover:text-[#1B1A18]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {rightTab === "sections" && (
              <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto p-3">
                {chapters.map((ch, idx) => {
                  const isCur = idx === currentChapterIdx;
                  return (
                    <button
                      key={`${ch.title}-${idx}`}
                      type="button"
                      onClick={() => seekTo(ch.t, true)}
                      className={`flex w-full items-start justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                        isCur
                          ? "border-[#035D44] bg-[#EAF3EE]/60 text-[#1B1A18]"
                          : "border-[#E6E3DC] bg-[#FEFDFB] text-[#3A3832] hover:bg-[#F7F6F2]"
                      }`}
                    >
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span
                          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-[11px] font-bold ${
                            isCur ? "bg-[#035D44] text-white" : "bg-[#F4F3F0] text-[#6B6860]"
                          }`}
                        >
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <div className="min-w-0">
                          <div className="text-[13px] font-semibold leading-snug">{ch.title}</div>
                          {ch.sub && <div className="mt-0.5 text-[11.5px] text-[#6B6860]">{ch.sub}</div>}
                        </div>
                      </div>
                      <span className="shrink-0 font-mono text-[11px] tabular-nums text-[#6B6860]">
                        {formatClock(ch.t)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {rightTab === "script" && (
              <div className="min-h-0 flex-1 space-y-1 overflow-y-auto p-3">
                {beats.map((b) => {
                  const isCur = t >= b.t0 && t < b.t1;
                  return (
                    <button
                      key={`${b.id}-${b.t0}`}
                      type="button"
                      onClick={() => seekTo(b.t0, true)}
                      className={`block w-full rounded-lg border px-3 py-2 text-left text-[12.5px] leading-relaxed transition-colors ${
                        isCur
                          ? "border-[#035D44] bg-[#EAF3EE]/60 text-[#1B1A18]"
                          : "border-transparent text-[#4A4842] hover:border-[#E6E3DC] hover:bg-[#F7F6F2]"
                      }`}
                    >
                      <span className="mr-2 font-mono text-[11px] tabular-nums text-[#6B6860]">
                        {formatClock(b.t0)}
                      </span>
                      <span>{b.text}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {rightTab === "notes" && (
              <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-4">
                {notes.length === 0 ? (
                  <p className="text-xs text-[#6B6860]">
                    {isMl ? "ഈ പാഠത്തിലെ പ്രധാന കുറിപ്പുകൾ ഇവിടെ കാണാം." : "Key takeaways for this lesson appear here."}
                  </p>
                ) : (
                  notes.map((n, i) => (
                    <div
                      key={`${n.t}-${i}`}
                      className="rounded-xl border border-[#E6E3DC] bg-[#F7F6F2] p-3 text-[13px] leading-relaxed text-[#1B1A18]"
                    >
                      <span className="mr-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#035D44] font-mono text-[10px] font-semibold text-white">
                        {i + 1}
                      </span>
                      {n.text}
                    </div>
                  ))
                )}
              </div>
            )}

            {rightTab === "tutor" && (
              <div className="min-h-0 flex-1">
                <ElevenLabsChatWidget
                  variant="embedded"
                  lessonId={lesson.id}
                  lessonTitle={displayTitle}
                  currentTopic={currentChapter?.title}
                  language={language}
                  onLanguageChange={handleLanguageChange}
                />
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Flat ElevenLabs-style floating chat widget (zero shadows) when Tutor tab isn't open */}
      {(!sidebarOpen || rightTab !== "tutor") && !isFullscreen && (
        <ElevenLabsChatWidget
          variant="floating"
          lessonId={lesson.id}
          lessonTitle={displayTitle}
          currentTopic={currentChapter?.title}
          language={language}
          onLanguageChange={handleLanguageChange}
        />
      )}
    </div>
  );
}
