"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  BackChevron,
  BookOpen,
  Box,
  CheckCircle2,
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
  SlidersHorizontal,
} from "@/components/ui/EduxIcons";
import type { Approved3DSceneId, LessonQuestion, VideoInteractionItem } from "@edux/schemas";
import { SCENE_3D_LIBRARY } from "@edux/visual-engine";
import { API_BASE_URL } from "@/lib/api";
import { FORMAT_META, type LessonDocumentaryPayload } from "@/lib/documentary";
import { LiveTutorPanel } from "@/components/tutor/LiveTutorPanel";
import { QuestionCard } from "@/components/assessment/QuestionCard";
import { VolumeControl } from "@/components/cinema/VolumeControl";
import { useAppStore } from "@/store/useAppStore";

const LazyThree3D = dynamic(() => import("@/components/canvas/Three3DLayer"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[320px] items-center justify-center rounded-xl border border-[#E6E3DC] bg-[#F4F3F0] text-xs font-medium text-[#6B6860]">
      Loading 3D Specimen...
    </div>
  ),
});

function fmtTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r < 10 ? "0" : ""}${r}`;
}

/**
 * Video player matched directly to the Photosynthesis & Toy Joy player (`SceneLessonPlayer`):
 * - Minimalist #FEFDFB top bar with 01..06 chapter pills, Workbook, Settings, and collapsible drawer toggle.
 * - Full-width centered 16:9 landscape stage with click-to-play/pause and fullscreen support.
 * - Sleek #FEFDFB bottom transport bar with #035D44 Play/Pause, Repeat, -10s, +10s, Next, scrub bar, VolumeControl, speed cycle, and Fullscreen.
 * - No subtitle overlay clutter.
 */
export function DocumentaryFilmPlayer({
  lessonId,
  lessonTitle,
  documentary,
  questions,
  videoInteractions,
  onSwitchToInteractiveStage,
  onSwitchToPractice,
  hasPractice,
  hasInteractiveStage = true,
  onSyncProgress,
}: {
  lessonId: string;
  lessonTitle: string;
  documentary: LessonDocumentaryPayload;
  questions: LessonQuestion[];
  videoInteractions: VideoInteractionItem[];
  onSwitchToInteractiveStage: () => void;
  onSwitchToPractice: () => void;
  hasPractice: boolean;
  hasInteractiveStage?: boolean;
  onSyncProgress?: (posMs: number, completedInteractionId?: string) => void;
}) {
  const { narrationVolume, setNarrationVolume, speechSpeed } = useAppStore();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);

  const [playing, setPlaying] = useState(false);
  const [currentSec, setCurrentSec] = useState(0);
  const [durationSec, setDurationSec] = useState(
    Math.max(1, documentary.total_duration_ms / 1000)
  );
  const [playbackSpeed, setPlaybackSpeed] = useState(speechSpeed || 1.0);
  const [muted, setMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [videoError, setVideoError] = useState("");
  const [rightTab, setRightTab] = useState<"chapters" | "explore3d" | "textbook" | "tutor">(
    "chapters"
  );
  const [activeCheckpoint, setActiveCheckpoint] = useState<VideoInteractionItem | null>(null);
  const [completedCheckpoints, setCompletedCheckpoints] = useState<Set<string>>(() => new Set());
  const triggeredRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    setPlaybackSpeed(speechSpeed || 1.0);
    if (videoRef.current) videoRef.current.playbackRate = speechSpeed || 1.0;
  }, [speechSpeed]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.volume = muted ? 0 : Math.max(0, Math.min(1, narrationVolume));
    }
  }, [narrationVolume, muted]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const videoSrc = `${API_BASE_URL}${documentary.video_stream_url}`;
  const posterSrc = documentary.poster_url ? `${API_BASE_URL}${documentary.poster_url}` : undefined;

  const activeSceneIndex = useMemo(() => {
    const ms = currentSec * 1000;
    const idx = documentary.scenes.findIndex(
      (s) => ms >= s.start_ms && ms < s.start_ms + s.duration_ms
    );
    if (idx >= 0) return idx;
    return ms >= documentary.total_duration_ms
      ? Math.max(0, documentary.scenes.length - 1)
      : 0;
  }, [currentSec, documentary.scenes, documentary.total_duration_ms]);

  const activeScene = documentary.scenes[activeSceneIndex] ?? documentary.scenes[0];

  const quizCheckpoints = useMemo(
    () => videoInteractions.filter((vi) => vi.interaction_type === "mcq" && vi.question_id),
    [videoInteractions]
  );

  const togglePlay = useCallback(() => {
    const el = videoRef.current;
    if (!el || activeCheckpoint) return;
    if (el.paused) {
      el.playbackRate = playbackSpeed;
      void el.play().catch((err) => {
        setVideoError(err instanceof Error ? err.message : "Playback failed.");
      });
    } else {
      el.pause();
    }
  }, [activeCheckpoint, playbackSpeed]);

  const seekToMs = useCallback(
    (targetMs: number) => {
      const el = videoRef.current;
      const clampedSec = Math.max(0, Math.min(durationSec, targetMs / 1000));
      setActiveCheckpoint(null);
      if (el) {
        el.currentTime = clampedSec;
      }
      setCurrentSec(clampedSec);
      onSyncProgress?.(Math.round(clampedSec * 1000));
    },
    [durationSec, onSyncProgress]
  );

  const cycleSpeed = () => {
    const next =
      playbackSpeed === 1.0
        ? 1.15
        : playbackSpeed === 1.15
        ? 1.25
        : playbackSpeed === 1.25
        ? 0.85
        : 1.0;
    setPlaybackSpeed(next);
    if (videoRef.current) {
      videoRef.current.playbackRate = next;
    }
  };

  const toggleFullscreen = async () => {
    const target = stageContainerRef.current;
    if (!target) return;
    if (!document.fullscreenElement) {
      await target.requestFullscreen?.().catch(() => undefined);
    } else {
      await document.exitFullscreen?.().catch(() => undefined);
    }
  };

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    const onTime = () => {
      const tSec = el.currentTime;
      setCurrentSec(tSec);
      const tMs = tSec * 1000;
      for (const cp of quizCheckpoints) {
        if (
          cp.pause_on_trigger &&
          !completedCheckpoints.has(cp.id) &&
          !triggeredRef.current.has(cp.id) &&
          Math.abs(tMs - cp.timestamp_ms) < 420
        ) {
          triggeredRef.current.add(cp.id);
          el.pause();
          setPlaying(false);
          setActiveCheckpoint(cp);
          break;
        }
      }
    };
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onMeta = () => {
      if (el.duration && Number.isFinite(el.duration)) {
        setDurationSec(el.duration);
      }
    };
    const onErr = () => {
      setVideoError(
        "Unable to stream the rendered video. Verify the backend media server is running."
      );
    };

    el.addEventListener("timeupdate", onTime);
    el.addEventListener("play", onPlay);
    el.addEventListener("pause", onPause);
    el.addEventListener("loadedmetadata", onMeta);
    el.addEventListener("error", onErr);
    return () => {
      el.removeEventListener("timeupdate", onTime);
      el.removeEventListener("play", onPlay);
      el.removeEventListener("pause", onPause);
      el.removeEventListener("loadedmetadata", onMeta);
      el.removeEventListener("error", onErr);
    };
  }, [quizCheckpoints, completedCheckpoints]);

  const checkpointQuestion = useMemo(() => {
    if (!activeCheckpoint?.question_id) return null;
    return questions.find((q) => q.id === activeCheckpoint.question_id) ?? null;
  }, [activeCheckpoint, questions]);

  const active3DAssetId = (activeScene?.interactive_3d_asset_id ||
    "leaf-cross-section") as Approved3DSceneId;

  const pct = durationSec > 0 ? Math.min(100, (currentSec / durationSec) * 100) : 0;

  return (
    <div
      data-testid="documentary-film-player"
      className="relative flex min-h-screen flex-col bg-[#F7F6F2] text-[#1B1A18] lg:h-screen lg:overflow-hidden"
    >
      {/* Minimalist Top Bar (Matched to Photosynthesis & Toy Joy SceneLessonPlayer) */}
      <header className="relative flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E3DC] bg-[#FEFDFB] px-4 py-2">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/courses"
            aria-label="Back to courses"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#6B6860] hover:bg-[#F4F3F0] hover:text-[#1B1A18]"
          >
            <BackChevron className="h-4 w-4" />
          </Link>
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="truncate text-sm font-semibold tracking-tight text-[#1B1A18]">
              {documentary.title || lessonTitle}
            </span>
            <span className="hidden text-[#C5BFB4] sm:inline">/</span>
            <div className="hidden items-center gap-1 sm:flex" aria-label="Lesson chapters">
              {documentary.scenes.map((sc, idx) => {
                const isCur = idx === activeSceneIndex;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    title={sc.title}
                    onClick={() => seekToMs(sc.start_ms)}
                    className={`inline-flex h-6 items-center rounded-md px-2 font-mono text-[11px] font-bold transition-colors ${
                      isCur
                        ? "bg-[#1B1A18] text-[#F7F6F2]"
                        : "text-[#6B6860] hover:bg-[#F4F3F0] hover:text-[#1B1A18]"
                    }`}
                  >
                    {String(idx + 1).padStart(2, "0")}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {hasInteractiveStage && (
            <button
              type="button"
              data-testid="switch-live-stage-btn"
              onClick={() => {
                videoRef.current?.pause();
                onSwitchToInteractiveStage();
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E6E3DC] bg-[#F4F3F0] px-2.5 text-xs font-semibold text-[#1B1A18] hover:bg-[#EBE8E1]"
            >
              Interactive Stage
            </button>
          )}
          {hasPractice && (
            <button
              type="button"
              onClick={() => {
                videoRef.current?.pause();
                onSwitchToPractice();
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#035D44] bg-[#035D44] px-2.5 text-xs font-semibold text-white transition hover:bg-[#024936]"
            >
              <FileText className="h-3.5 w-3.5" />
              Workbook
            </button>
          )}
          <Link
            href="/settings"
            title="Voice & Teacher Settings"
            aria-label="Voice & Teacher Settings"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6E3DC] bg-[#F4F3F0] text-[#4A4842] hover:bg-[#EBE8E1] hover:text-[#1B1A18]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen((o) => !o)}
            aria-label="Toggle notes and chapters panel"
            title="Chapters, 3D Lab & Notes"
            className={`flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
              sidebarOpen
                ? "border-[#1B1A18] bg-[#1B1A18] text-white"
                : "border-[#E6E3DC] bg-[#F4F3F0] text-[#1B1A18] hover:bg-[#EBE8E1]"
            }`}
          >
            <PanelRight className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Notes</span>
          </button>
        </div>
      </header>

      {/* Main Split: Full-Width 16:9 Video Stage + Optional Collapsible Right Drawer */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <div
          ref={stageContainerRef}
          className="relative flex min-h-0 min-w-0 flex-1 flex-col bg-[#F7F6F2]"
        >
          {/* Full-bleed Centered 16:9 Landscape Stage */}
          <div className="relative flex aspect-video w-full flex-1 items-center justify-center overflow-hidden bg-[#B4C2D2]/25 p-2 sm:p-4 lg:aspect-auto">
            <div className="relative flex h-full max-h-full w-full max-w-[1280px] items-center justify-center overflow-hidden rounded-2xl bg-[#0B0E14] shadow-sm">
              <video
                ref={videoRef}
                data-testid="documentary-video-el"
                src={videoSrc}
                poster={posterSrc}
                muted={muted}
                playsInline
                preload="auto"
                onClick={togglePlay}
                className="h-full w-full cursor-pointer object-contain"
              />

              {/* Clean Play Overlay when paused */}
              {!playing && !activeCheckpoint && !videoError && (
                <button
                  type="button"
                  data-testid="doc-big-play-btn"
                  onClick={togglePlay}
                  aria-label="Play video"
                  className="absolute inset-0 flex items-center justify-center bg-black/20 transition hover:bg-black/10"
                >
                  <div className="flex items-center gap-2.5 rounded-full bg-white px-5 py-3 text-sm font-semibold text-[#1B1A18] shadow-lg">
                    <Play className="h-4 w-4 fill-current text-[#035D44]" />
                    <span>{currentSec > 0.5 ? "Resume Lesson" : "Play Lesson"}</span>
                  </div>
                </button>
              )}

              {/* Honest Error Banner */}
              {videoError && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/80 p-6 text-center">
                  <div className="max-w-md space-y-2 rounded-xl border border-red-200 bg-white p-5 text-[#111827]">
                    <p className="text-sm font-semibold text-red-700">Video Stream Error</p>
                    <p className="text-xs text-[#4B5563]">{videoError}</p>
                  </div>
                </div>
              )}

              {/* Synchronized Knowledge Check Overlay */}
              {activeCheckpoint && checkpointQuestion && (
                <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
                  <div className="max-h-full w-full max-w-xl overflow-y-auto rounded-2xl border border-[#E6E3DC] bg-white p-5 text-[#1B1A18] shadow-2xl">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <span className="rounded-md bg-[#EAF3EE] px-2.5 py-1 text-[11px] font-semibold text-[#035D44]">
                        Knowledge Check
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const revisit = Number(
                            activeCheckpoint.payload.revisit_timestamp_ms ?? 0
                          );
                          triggeredRef.current.delete(activeCheckpoint.id);
                          seekToMs(revisit);
                        }}
                        className="text-xs font-medium text-[#5E554A] hover:text-[#1B1A18] hover:underline"
                      >
                        Revisit this section
                      </button>
                    </div>
                    <QuestionCard
                      question={checkpointQuestion}
                      lessonId={lessonId}
                      videoInteractionId={activeCheckpoint.id}
                      onCompleted={() => {
                        const next = new Set(completedCheckpoints);
                        next.add(activeCheckpoint.id);
                        setCompletedCheckpoints(next);
                        onSyncProgress?.(Math.round(currentSec * 1000), activeCheckpoint.id);
                      }}
                    />
                    <div className="mt-4 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const next = new Set(completedCheckpoints);
                          next.add(activeCheckpoint.id);
                          setCompletedCheckpoints(next);
                          setActiveCheckpoint(null);
                          void videoRef.current?.play();
                        }}
                        className="rounded-lg bg-[#035D44] px-4 py-2 text-xs font-semibold text-white hover:bg-[#024936]"
                      >
                        Continue
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Warm Light Transport Bar (Exact Match to Photosynthesis & Toy Joy SceneLessonPlayer) */}
          <div className="flex flex-wrap items-center gap-1.5 border-t border-[#E6E3DC] bg-[#FEFDFB] px-3 py-2 text-xs text-[#1B1A18]">
            <button
              type="button"
              aria-label={playing ? "Pause" : "Play"}
              data-testid="doc-play-toggle"
              onClick={togglePlay}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#035D44] text-white hover:bg-[#024936]"
            >
              {playing ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
            </button>

            <button
              type="button"
              aria-label="Repeat section"
              title="Repeat current section"
              onClick={() => seekToMs(activeScene?.start_ms ?? 0)}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E6E3DC] bg-[#F4F3F0] text-[#1B1A18] hover:bg-[#EBE8E1]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              aria-label="Back 10 seconds"
              onClick={() => seekToMs(Math.max(0, (currentSec - 10) * 1000))}
              className="inline-flex h-7 shrink-0 items-center rounded-lg border border-[#E6E3DC] bg-[#F4F3F0] px-2 font-mono text-[11px] font-semibold text-[#1B1A18] hover:bg-[#EBE8E1]"
            >
              -10s
            </button>

            <button
              type="button"
              aria-label="Forward 10 seconds"
              onClick={() => seekToMs(Math.min(durationSec * 1000, (currentSec + 10) * 1000))}
              className="inline-flex h-7 shrink-0 items-center rounded-lg border border-[#E6E3DC] bg-[#F4F3F0] px-2 font-mono text-[11px] font-semibold text-[#1B1A18] hover:bg-[#EBE8E1]"
            >
              +10s
            </button>

            {activeSceneIndex < documentary.scenes.length - 1 && (
              <button
                type="button"
                aria-label="Next section"
                onClick={() => seekToMs(documentary.scenes[activeSceneIndex + 1]?.start_ms ?? 0)}
                className="inline-flex h-7 shrink-0 items-center gap-0.5 rounded-lg border border-[#E6E3DC] bg-[#F4F3F0] px-2 text-[11px] font-semibold text-[#1B1A18] hover:bg-[#EBE8E1]"
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            )}

            <span className="shrink-0 font-mono text-[11px] font-semibold text-[#6B6860]">
              {fmtTime(currentSec)} / {fmtTime(durationSec)}
            </span>

            {/* Slim Scrub Bar */}
            <div
              role="slider"
              aria-label="Lesson timeline"
              aria-valuemin={0}
              aria-valuemax={Math.round(durationSec)}
              aria-valuenow={Math.round(currentSec)}
              tabIndex={0}
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                seekToMs(ratio * durationSec * 1000);
              }}
              className="group relative flex h-6 min-w-[120px] flex-1 cursor-pointer items-center"
            >
              <div className="relative h-[6px] w-full rounded-full bg-[#E6E3DC]">
                <div
                  className="h-full rounded-full bg-[#035D44]"
                  style={{ width: `${pct}%` }}
                />
                {quizCheckpoints.map((cp) => {
                  const posPct =
                    (cp.timestamp_ms / Math.max(1, documentary.total_duration_ms)) * 100;
                  return (
                    <span
                      key={cp.id}
                      title={cp.title}
                      style={{ left: `${Math.min(98, posPct)}%` }}
                      className="absolute top-1/2 h-[10px] w-[3px] -translate-y-1/2 rounded-full bg-amber-500"
                    />
                  );
                })}
                <span
                  className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#FEFDFB] bg-[#035D44] shadow"
                  style={{ left: `${pct}%` }}
                />
              </div>
            </div>

            <VolumeControl
              theme="light"
              volume={narrationVolume}
              muted={muted || narrationVolume <= 0.001}
              onVolumeChange={(v) => {
                setNarrationVolume(v);
                if (v > 0 && muted) setMuted(false);
                if (v <= 0.001) setMuted(true);
                if (videoRef.current) {
                  videoRef.current.muted = v <= 0.001;
                  videoRef.current.volume = v;
                }
              }}
              onToggleMute={() => {
                setMuted((m) => {
                  const next = !m;
                  if (videoRef.current) videoRef.current.muted = next;
                  return next;
                });
              }}
            />

            <button
              type="button"
              aria-label="Playback speed"
              onClick={cycleSpeed}
              className="inline-flex h-7 items-center rounded-lg border border-[#E6E3DC] bg-[#F4F3F0] px-2 font-mono text-[11px] font-semibold text-[#1B1A18] hover:bg-[#EBE8E1]"
            >
              {playbackSpeed}x
            </button>

            <button
              type="button"
              aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
              onClick={() => void toggleFullscreen()}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#E6E3DC] bg-[#F4F3F0] text-[#1B1A18] hover:bg-[#EBE8E1]"
            >
              {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        {/* Optional Collapsible Right Drawer (Hidden by Default like Photosynthesis & Toy Joy) */}
        {sidebarOpen && (
          <aside className="flex flex-col border-t border-[#E6E3DC] bg-[#FEFDFB] lg:w-[360px] lg:border-l lg:border-t-0 lg:overflow-hidden">
            <div className="grid grid-cols-4 border-b border-[#E6E3DC] text-xs font-medium">
              {(
                [
                  { id: "chapters", label: "Acts", icon: ListOrdered },
                  { id: "explore3d", label: "3D Lab", icon: Box },
                  { id: "textbook", label: "Notes", icon: BookOpen },
                  { id: "tutor", label: "Tutor", icon: MessageSquare },
                ] as const
              ).map((t) => {
                const Icon = t.icon;
                const isAct = rightTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    data-testid={`doc-tab-${t.id}`}
                    onClick={() => setRightTab(t.id)}
                    className={`flex items-center justify-center gap-1.5 border-b-2 py-3 transition ${
                      isAct
                        ? "border-[#035D44] bg-[#F7F6F2] text-[#035D44]"
                        : "border-transparent text-[#6B6860] hover:text-[#1B1A18]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {rightTab === "chapters" && (
                <div className="space-y-2.5">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-[#7B7266]">
                    Chapters ({documentary.scenes.length})
                  </p>
                  {documentary.scenes.map((sc, idx) => {
                    const isNow = idx === activeSceneIndex;
                    const meta = FORMAT_META[sc.visual_format] || FORMAT_META.motion_graphics;
                    return (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => seekToMs(sc.start_ms)}
                        className={`w-full rounded-xl border p-3 text-left transition ${
                          isNow
                            ? "border-[#035D44] bg-[#EFF6F2]"
                            : "border-[#E6E3DC] bg-white hover:bg-[#F7F6F2]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] text-[#6B6860]">
                            {String(idx + 1).padStart(2, "0")} · {fmtTime(sc.start_ms / 1000)}
                          </span>
                          <span className="rounded-md bg-[#F4F3F0] px-1.5 py-0.5 text-[10px] font-medium text-[#5E554A]">
                            {meta.label}
                          </span>
                        </div>
                        <p className="mt-1 text-sm font-semibold text-[#1B1A18]">{sc.title}</p>
                        <p className="mt-1 line-clamp-2 text-xs text-[#5E554A]">
                          {sc.narration_text}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}

              {rightTab === "explore3d" && (
                <div className="space-y-3">
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[#035D44]">
                      Interactive 3D Specimen
                    </p>
                    <h3 className="text-sm font-semibold text-[#1B1A18]">
                      {activeScene?.title || "3D Specimen"}
                    </h3>
                  </div>
                  <div className="overflow-hidden rounded-xl border border-[#E6E3DC] bg-[#0B1016]">
                    <LazyThree3D
                      asset={SCENE_3D_LIBRARY[active3DAssetId] ?? SCENE_3D_LIBRARY["leaf-cross-section"]}
                      focusPartId={null}
                      height={360}
                      timelineTime={Math.max(0, currentSec - (activeScene?.start_ms ?? 0) / 1000)}
                      timelineDuration={Math.max(1, (activeScene?.duration_ms ?? 8000) / 1000)}
                      timelinePlaying={playing}
                    />
                  </div>
                </div>
              )}

              {rightTab === "textbook" && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-[#E6E3DC] bg-[#F7F6F2] p-4">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[#035D44]">
                      Chapter {activeSceneIndex + 1} Notes
                    </p>
                    <h3 className="mt-1 text-base font-semibold text-[#1B1A18]">
                      {activeScene?.textbook_note?.concept_title || activeScene?.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#4E4C47]">
                      {activeScene?.textbook_note?.summary || activeScene?.narration_text}
                    </p>
                  </div>
                  {(documentary.research_dossier?.citations || []).length > 0 && (
                    <div className="space-y-1.5 border-t border-[#E6E3DC] pt-3">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-[#7B7266]">
                        Sources
                      </p>
                      {(documentary.research_dossier?.citations || []).map((c, i) => (
                        <p key={i} className="flex items-start gap-1.5 text-[11px] text-[#5E554A]">
                          <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-[#035D44]" />
                          <span>{c}</span>
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {rightTab === "tutor" && (
                <div className="rounded-xl bg-white">
                  <LiveTutorPanel
                    lessonId={lessonId}
                    currentSceneId={activeScene?.id}
                    studentActionContext={`Watching "${documentary.title}" at ${fmtTime(currentSec)} — Chapter: ${activeScene?.title ?? ""}.`}
                  />
                </div>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
