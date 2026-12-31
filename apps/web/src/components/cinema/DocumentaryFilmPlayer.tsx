"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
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
  XCircle,
} from "@/components/ui/EduxIcons";
import type { Approved3DSceneId, LessonQuestion, VideoInteractionItem } from "@edux/schemas";
import { SCENE_3D_LIBRARY } from "@edux/visual-engine";
import { apiFetch, API_BASE_URL } from "@/lib/api";
import { FORMAT_META, type LessonDocumentaryPayload } from "@/lib/documentary";
import { LiveTutorPanel } from "@/components/tutor/LiveTutorPanel";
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

const MOTION_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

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
  const activeCheckpointRef = useRef<VideoInteractionItem | null>(null);
  activeCheckpointRef.current = activeCheckpoint;
  const [upcomingCheckpoint, setUpcomingCheckpoint] = useState<VideoInteractionItem | null>(null);
  const [leadInPct, setLeadInPct] = useState(100);
  const [completedCheckpoints, setCompletedCheckpoints] = useState<Set<string>>(() => new Set());
  const triggeredRef = useRef<Set<string>>(new Set());
  const leadInSpokenRef = useRef<Set<string>>(new Set());
  const skippedLeadInsRef = useRef<Set<string>>(new Set());

  // Inline in-video quiz answering & auto-continue state
  const [pickedOptionId, setPickedOptionId] = useState<string | null>(null);
  const [submittingAnswer, setSubmittingAnswer] = useState(false);
  const [answerFeedback, setAnswerFeedback] = useState<{
    isCorrect: boolean;
    correctId: string | null;
    explanation: string;
    points: number;
  } | null>(null);
  const [continueCountdownSec, setContinueCountdownSec] = useState<number | null>(null);
  const autoContinueTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const LEAD_IN_MS = 3200;

  const restoreVideoVolume = useCallback(() => {
    const el = videoRef.current;
    if (el) {
      el.volume = muted ? 0 : Math.max(0, Math.min(1, narrationVolume));
    }
  }, [muted, narrationVolume]);

  const stopSpeechCue = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }, []);

  const speakLeadInCue = useCallback(() => {
    if (muted || narrationVolume <= 0.02) return;
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance("Now here is a quick question for you.");
      utter.rate = 1.02;
      utter.pitch = 1.0;
      utter.volume = Math.max(0.2, Math.min(1, narrationVolume));
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore speech synthesis restrictions
    }
  }, [muted, narrationVolume]);

  const clearAutoContinue = useCallback(() => {
    if (autoContinueTimerRef.current) {
      clearInterval(autoContinueTimerRef.current);
      autoContinueTimerRef.current = null;
    }
    setContinueCountdownSec(null);
  }, []);

  const resumeAfterCheckpoint = useCallback(() => {
    clearAutoContinue();
    stopSpeechCue();
    if (activeCheckpoint) {
      setCompletedCheckpoints((prev) => {
        const next = new Set(prev);
        next.add(activeCheckpoint.id);
        return next;
      });
    }
    setActiveCheckpoint(null);
    setUpcomingCheckpoint(null);
    setPickedOptionId(null);
    setAnswerFeedback(null);
    restoreVideoVolume();
    const el = videoRef.current;
    if (el) {
      // If near the very end of the video, stay ready; otherwise seamlessly continue the topic!
      if (el.currentTime < el.duration - 0.8) {
        el.playbackRate = playbackSpeed;
        void el.play().catch(() => undefined);
      }
    }
  }, [activeCheckpoint, clearAutoContinue, playbackSpeed, restoreVideoVolume, stopSpeechCue]);

  const skipUpcomingQuestion = useCallback(() => {
    if (!upcomingCheckpoint) return;
    skippedLeadInsRef.current.add(upcomingCheckpoint.id);
    triggeredRef.current.add(upcomingCheckpoint.id);
    setUpcomingCheckpoint(null);
    stopSpeechCue();
    restoreVideoVolume();
  }, [restoreVideoVolume, stopSpeechCue, upcomingCheckpoint]);

  useEffect(() => {
    return () => {
      clearAutoContinue();
      stopSpeechCue();
    };
  }, [clearAutoContinue, stopSpeechCue]);

  useEffect(() => {
    if (!activeCheckpoint) {
      clearAutoContinue();
      setPickedOptionId(null);
      setAnswerFeedback(null);
    }
  }, [activeCheckpoint, clearAutoContinue]);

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
      clearAutoContinue();
      stopSpeechCue();
      setActiveCheckpoint(null);
      setUpcomingCheckpoint(null);
      restoreVideoVolume();
      // Reset future lead-in & checkpoint triggers if seeking backwards
      for (const cp of quizCheckpoints) {
        if (cp.timestamp_ms > targetMs + 400) {
          triggeredRef.current.delete(cp.id);
          leadInSpokenRef.current.delete(cp.id);
          skippedLeadInsRef.current.delete(cp.id);
        }
      }
      if (el) {
        el.currentTime = clampedSec;
      }
      setCurrentSec(clampedSec);
      onSyncProgress?.(Math.round(clampedSec * 1000));
    },
    [clearAutoContinue, durationSec, onSyncProgress, quizCheckpoints, restoreVideoVolume, stopSpeechCue]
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

    const evaluateTimeline = () => {
      const tSec = el.currentTime;
      setCurrentSec(tSec);

      // Hard pause lock: never allow playback to continue while a question is unanswered!
      if (activeCheckpointRef.current) {
        if (!el.paused) {
          el.pause();
          setPlaying(false);
        }
        return;
      }

      const tMs = tSec * 1000;
      let matchedLeadIn: VideoInteractionItem | null = null;
      let matchedPct = 100;

      for (const cp of quizCheckpoints) {
        if (
          !cp.pause_on_trigger ||
          completedCheckpoints.has(cp.id) ||
          triggeredRef.current.has(cp.id) ||
          skippedLeadInsRef.current.has(cp.id)
        ) {
          continue;
        }
        const delta = cp.timestamp_ms - tMs;
        // Phase 1: Gentle visual lead-in ONLY while the narrator finishes speaking cleanly (zero voice overlap)
        if (delta > 160 && delta <= LEAD_IN_MS) {
          matchedLeadIn = cp;
          matchedPct = Math.max(0, Math.min(100, (delta / LEAD_IN_MS) * 100));
          break;
        }
        // Phase 2: Bulletproof pause gate — triggers even if browser throttled timeupdate!
        if (delta <= 160 && delta >= -3000) {
          triggeredRef.current.add(cp.id);
          activeCheckpointRef.current = cp;
          setUpcomingCheckpoint(null);
          el.pause();
          // Clamp playhead cleanly to the exact checkpoint seam
          el.currentTime = cp.timestamp_ms / 1000;
          setCurrentSec(cp.timestamp_ms / 1000);
          setPlaying(false);
          setActiveCheckpoint(cp);
          if (!leadInSpokenRef.current.has(cp.id)) {
            leadInSpokenRef.current.add(cp.id);
            window.setTimeout(() => {
              if (videoRef.current && videoRef.current.paused && activeCheckpointRef.current?.id === cp.id) {
                speakLeadInCue();
              }
            }, 180);
          }
          return;
        }
      }

      if (matchedLeadIn) {
        setUpcomingCheckpoint(matchedLeadIn);
        setLeadInPct(matchedPct);
      } else {
        setUpcomingCheckpoint((prev) => {
          if (prev) restoreVideoVolume();
          return null;
        });
      }
    };

    let rafId = 0;
    const tick = () => {
      if (!el.paused || activeCheckpointRef.current) {
        evaluateTimeline();
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    const onPlay = () => {
      if (activeCheckpointRef.current) {
        el.pause();
        setPlaying(false);
        return;
      }
      setPlaying(true);
    };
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

    el.addEventListener("timeupdate", evaluateTimeline);
    el.addEventListener("play", onPlay);
    el.addEventListener("pause", onPause);
    el.addEventListener("loadedmetadata", onMeta);
    el.addEventListener("error", onErr);
    return () => {
      cancelAnimationFrame(rafId);
      el.removeEventListener("timeupdate", evaluateTimeline);
      el.removeEventListener("play", onPlay);
      el.removeEventListener("pause", onPause);
      el.removeEventListener("loadedmetadata", onMeta);
      el.removeEventListener("error", onErr);
    };
  }, [
    LEAD_IN_MS,
    completedCheckpoints,
    quizCheckpoints,
    restoreVideoVolume,
    speakLeadInCue,
  ]);

  const checkpointQuestion = useMemo(() => {
    if (!activeCheckpoint?.question_id) return null;
    return questions.find((q) => q.id === activeCheckpoint.question_id) ?? null;
  }, [activeCheckpoint, questions]);

  const handleInlineOptionPick = useCallback(
    async (optId: string) => {
      if (!activeCheckpoint || !checkpointQuestion || submittingAnswer || answerFeedback) return;
      stopSpeechCue();
      setPickedOptionId(optId);
      setSubmittingAnswer(true);

      let isCorrect = false;
      let explanation = checkpointQuestion.explanation_text || "";
      let points = checkpointQuestion.points || 10;
      const kcFallback = (activeScene?.knowledge_check || {}) as {
        correct_answer?: { selected_id?: string };
        explanation_text?: string;
      };
      let correctId: string | null = kcFallback.correct_answer?.selected_id ?? null;

      try {
        const res = await apiFetch<{
          is_correct: boolean;
          score_awarded: number;
          feedback_text: string;
        }>("/api/v1/assessments/submit", {
          method: "POST",
          body: JSON.stringify({
            question_id: checkpointQuestion.id,
            lesson_id: lessonId,
            video_interaction_id: activeCheckpoint.id,
            submitted_answer: { selected_id: optId },
            hints_used: 0,
            response_time_ms: 1200,
          }),
        });
        isCorrect = res.is_correct;
        if (isCorrect) correctId = optId;
        explanation = res.feedback_text || explanation;
        points = res.score_awarded || points;
      } catch {
        // Fallback grading from embedded knowledge_check payload if server unreachable
        isCorrect = Boolean(correctId && optId === correctId);
        explanation = explanation || kcFallback.explanation_text || "";
      } finally {
        setSubmittingAnswer(false);
      }

      setAnswerFeedback({ isCorrect, correctId, explanation, points });
      onSyncProgress?.(Math.round(currentSec * 1000), activeCheckpoint.id);

      // Smoothly auto-continue the topic after showing Correct / Wrong feedback!
      const totalWait = isCorrect ? 3 : 5;
      setContinueCountdownSec(totalWait);
      if (autoContinueTimerRef.current) clearInterval(autoContinueTimerRef.current);
      autoContinueTimerRef.current = setInterval(() => {
        setContinueCountdownSec((prev) => {
          if (prev === null || prev <= 1) {
            resumeAfterCheckpoint();
            return null;
          }
          return prev - 1;
        });
      }, 1000);
    },
    [
      activeCheckpoint,
      activeScene,
      answerFeedback,
      checkpointQuestion,
      currentSec,
      lessonId,
      onSyncProgress,
      resumeAfterCheckpoint,
      stopSpeechCue,
      submittingAnswer,
    ]
  );

  // Timed explainer-video overlay progress (0..1 inside the active scene)
  const sceneElapsedMs = Math.max(0, currentSec * 1000 - (activeScene?.start_ms ?? 0));
  const sceneDurationMs = Math.max(1, activeScene?.duration_ms ?? 8000);
  const sceneProgress = Math.min(1, sceneElapsedMs / sceneDurationMs);
  const sceneOverlay = activeScene?.on_screen_text;
  const calloutItems = useMemo(
    () => (Array.isArray(sceneOverlay?.callouts) ? sceneOverlay.callouts.filter(Boolean) : []),
    [sceneOverlay]
  );
  const showExplainerOverlays = !activeCheckpoint && !videoError && (playing || currentSec > 0.1);
  const visibleCalloutCount = useMemo(() => {
    if (!calloutItems.length) return 0;
    return calloutItems.filter((_, i) => sceneProgress >= 0.08 + i * 0.2).length;
  }, [calloutItems, sceneProgress]);
  const showTakeaway = sceneProgress >= 0.56 && sceneProgress <= 0.96;

  const active3DAssetId = (activeScene?.interactive_3d_asset_id ||
    "leaf-cross-section") as Approved3DSceneId;

  const pct = durationSec > 0 ? Math.min(100, (currentSec / durationSec) * 100) : 0;

  return (
    <MotionConfig reducedMotion="user" transition={{ duration: 0.28, ease: MOTION_EASE }}>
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
          {/* Full-bleed Centered 16:9 Landscape Stage (strictly flat, zero shadows) */}
          <div className="relative flex aspect-video w-full flex-1 items-center justify-center overflow-hidden bg-[#ECEAE4] p-2 sm:p-4 lg:aspect-auto">
            <div className="relative flex h-full max-h-full w-full max-w-[1280px] items-center justify-center overflow-hidden rounded-2xl border border-[#1B1A18]/10 bg-[#0F1115]">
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

              {/* Motion.dev Timed Explainer-Video On-Screen Texts (flat editorial style, zero shadows, zero blur slop) */}
              <AnimatePresence mode="wait">
                {showExplainerOverlays && activeScene && (
                  <motion.div
                    key={activeScene.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.24, ease: MOTION_EASE }}
                    className="pointer-events-none absolute inset-0 z-10 overflow-hidden p-4 sm:p-6"
                  >
                    {/* Top-Left Concept Title Card */}
                    <motion.div
                      initial={{ opacity: 0, y: -8 }}
                      animate={{
                        opacity: sceneProgress >= 0.01 && sceneProgress <= 0.97 ? 1 : 0,
                        y: sceneProgress >= 0.01 && sceneProgress <= 0.97 ? 0 : -6,
                      }}
                      transition={{ duration: 0.32, ease: MOTION_EASE }}
                      className="inline-flex max-w-[68%] flex-col gap-0.5 rounded-xl border border-white/12 bg-[#141517]/92 px-4 py-2.5"
                    >
                      <span className="font-mono text-[11px] font-medium text-[#7AD6B3] tabular-nums">
                        {sceneOverlay?.eyebrow
                          ? sceneOverlay.eyebrow.replace(/·/g, " · ")
                          : `${String(activeSceneIndex + 1).padStart(2, "0")} · ${activeScene.narrative_role}`}
                      </span>
                      <span className="text-sm font-semibold leading-tight text-[#F7F6F2] sm:text-base">
                        {sceneOverlay?.headline || activeScene.title}
                      </span>
                    </motion.div>

                    {/* Top-Right Key Stat / Formula Tag */}
                    {(sceneOverlay?.stat_badge || sceneOverlay?.equation_latex) && (
                      <motion.div
                        initial={{ opacity: 0, y: -6 }}
                        animate={{
                          opacity: sceneProgress >= 0.14 && sceneProgress <= 0.94 ? 1 : 0,
                          y: sceneProgress >= 0.14 && sceneProgress <= 0.94 ? 0 : -6,
                        }}
                        transition={{ duration: 0.3, ease: MOTION_EASE }}
                        className="absolute right-4 top-4 rounded-xl border border-[#E2B74B]/30 bg-[#141517]/92 px-3.5 py-2 sm:right-6 sm:top-6"
                      >
                        <span className="font-mono text-xs font-medium text-[#F0CC6F] tabular-nums">
                          {sceneOverlay.stat_badge || sceneOverlay.equation_latex}
                        </span>
                      </motion.div>
                    )}

                    {/* Left-Side Sequential Explanatory Callout Cards */}
                    {calloutItems.length > 0 && (
                      <div className="mt-3 flex max-w-[300px] flex-col items-start gap-2">
                        {calloutItems.map((label, idx) => {
                          const isVisible = idx < visibleCalloutCount;
                          return (
                            <motion.div
                              key={`${activeScene.id}-co-${idx}`}
                              initial={{ opacity: 0, x: -10 }}
                              animate={{
                                opacity: isVisible ? 1 : 0,
                                x: isVisible ? 0 : -10,
                              }}
                              transition={{ duration: 0.28, ease: MOTION_EASE }}
                              className="flex items-center gap-2.5 rounded-lg border border-white/12 bg-[#141517]/90 px-3 py-1.5 text-xs font-medium text-[#F4F3F0]"
                            >
                              <span className="font-mono text-[11px] font-medium text-[#7AD6B3] tabular-nums">
                                {String(idx + 1).padStart(2, "0")}
                              </span>
                              <span className="leading-snug">{label}</span>
                            </motion.div>
                          );
                        })}
                      </div>
                    )}

                    {/* Bottom Key Takeaway Strip */}
                    {(sceneOverlay?.subtitle || activeScene.textbook_note?.key_takeaway) && (
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{
                          opacity: showTakeaway ? 1 : 0,
                          y: showTakeaway ? 0 : 8,
                        }}
                        transition={{ duration: 0.3, ease: MOTION_EASE }}
                        className="absolute bottom-4 left-4 right-4 flex justify-start sm:bottom-5 sm:left-6 sm:right-6"
                      >
                        <div className="inline-flex max-w-xl items-center gap-3 rounded-xl border border-white/12 bg-[#141517]/94 px-4 py-2.5">
                          <span className="h-3.5 w-0.5 shrink-0 rounded-full bg-[#10B981]" />
                          <span className="text-xs font-medium leading-snug text-[#F4F3F0] sm:text-[13px]">
                            {activeScene.textbook_note?.key_takeaway || sceneOverlay?.subtitle}
                          </span>
                        </div>
                      </motion.div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Clean Flat Play Overlay when paused */}
              <AnimatePresence>
                {!playing && !activeCheckpoint && !videoError && (
                  <motion.button
                    type="button"
                    data-testid="doc-big-play-btn"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2, ease: MOTION_EASE }}
                    onClick={togglePlay}
                    aria-label="Play video"
                    className="absolute inset-0 z-20 flex items-center justify-center bg-[#0F1115]/25"
                  >
                    <motion.div
                      whileTap={{ scale: 0.97 }}
                      className="flex items-center gap-2.5 rounded-full border border-[#E6E3DC] bg-[#FEFDFB] px-5 py-3 text-sm font-medium text-[#1B1A18]"
                    >
                      <Play className="h-4 w-4 fill-current text-[#035D44]" />
                      <span>{currentSec > 0.5 ? "Resume lesson" : "Play lesson"}</span>
                    </motion.div>
                  </motion.button>
                )}
              </AnimatePresence>

              {/* Honest Error Banner */}
              {videoError && (
                <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0F1115]/85 p-6 text-center">
                  <div className="max-w-md space-y-2 rounded-xl border border-red-300 bg-white p-5 text-[#111827]">
                    <p className="text-sm font-semibold text-red-700">Video stream error</p>
                    <p className="text-xs text-[#4B5563]">{videoError}</p>
                  </div>
                </div>
              )}

              {/* Smooth Motion.dev Lead-In Cue Before Question (Video finishes speaking cleanly — zero overlap, zero shadows) */}
              <AnimatePresence>
                {upcomingCheckpoint && !activeCheckpoint && !videoError && (
                  <motion.div
                    data-testid="in-video-question-leadin"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    transition={{ duration: 0.26, ease: MOTION_EASE }}
                    className="absolute inset-x-0 bottom-5 z-20 flex justify-center px-4 sm:bottom-7"
                  >
                    <div className="w-full max-w-md overflow-hidden rounded-xl border border-white/15 bg-[#141517]/95">
                      <div className="flex items-center justify-between gap-3 px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <span className="h-2 w-2 shrink-0 rounded-full bg-[#E2B74B]" />
                          <span className="text-xs font-medium text-[#F7F6F2] sm:text-sm">
                            Quick question coming up
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={skipUpcomingQuestion}
                          className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-[#A1A1AA] transition-colors hover:bg-white/10 hover:text-white"
                        >
                          Skip
                        </button>
                      </div>
                      <div className="h-0.5 w-full bg-white/10">
                        <motion.div
                          className="h-full origin-left bg-[#E2B74B]"
                          animate={{ scaleX: leadInPct / 100 }}
                          transition={{ duration: 0.12, ease: "linear" }}
                        />
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Integrated In-Video Question Overlay (Flat Editorial Card, Strict Pause Gate Until Answered) */}
              <AnimatePresence>
                {activeCheckpoint && checkpointQuestion && (
                  <motion.div
                    data-testid="in-video-question-overlay"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.24, ease: MOTION_EASE }}
                    className="absolute inset-0 z-30 flex items-end justify-center bg-[#0F1115]/72 p-4 sm:items-center sm:p-6"
                  >
                    <motion.div
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      transition={{ duration: 0.3, ease: MOTION_EASE }}
                      className="w-full max-w-lg rounded-2xl border border-white/14 bg-[#16181C] p-5 text-[#F7F6F2]"
                    >
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="h-2 w-2 rounded-full bg-[#E2B74B]" />
                          <span className="text-xs font-medium text-[#F0CC6F]">
                            Now here is a quick question for you
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const revisit = Number(
                              activeCheckpoint.payload.revisit_timestamp_ms ?? 0
                            );
                            clearAutoContinue();
                            stopSpeechCue();
                            triggeredRef.current.delete(activeCheckpoint.id);
                            leadInSpokenRef.current.delete(activeCheckpoint.id);
                            activeCheckpointRef.current = null;
                            seekToMs(revisit);
                            void videoRef.current?.play().catch(() => undefined);
                          }}
                          className="text-xs font-medium text-[#A1A1AA] transition-colors hover:text-white"
                        >
                          Replay clip
                        </button>
                      </div>

                      <p className="mb-4 text-sm font-semibold leading-snug text-white sm:text-base">
                        {checkpointQuestion.prompt_text}
                      </p>

                      <div className="grid gap-2">
                        {(checkpointQuestion.options.length > 0
                          ? checkpointQuestion.options
                          : [
                              { id: "true", label: "True" },
                              { id: "false", label: "False" },
                            ]
                        ).map((opt, idx) => {
                          const label =
                            (opt as { label?: string; text?: string }).label ||
                            (opt as { text?: string }).text ||
                            opt.id;
                          const isPicked = pickedOptionId === opt.id;
                          const isRevealedCorrect =
                            Boolean(answerFeedback) &&
                            (answerFeedback?.correctId === opt.id ||
                              (isPicked && answerFeedback?.isCorrect));
                          const isRevealedWrong =
                            Boolean(answerFeedback) && isPicked && !answerFeedback?.isCorrect;

                          let btnCls =
                            "border-white/12 bg-[#1F2228] text-[#F4F3F0] hover:border-white/30 hover:bg-[#262A31]";
                          if (isRevealedCorrect) {
                            btnCls =
                              "border-[#10B981] bg-[#0B2E22] text-[#D1FAE5]";
                          } else if (isRevealedWrong) {
                            btnCls =
                              "border-[#F43F5E] bg-[#31131A] text-[#FFE4E6]";
                          } else if (answerFeedback) {
                            btnCls = "border-white/8 bg-[#1A1C20] text-[#71717A]";
                          }

                          return (
                            <motion.button
                              key={opt.id}
                              type="button"
                              whileTap={answerFeedback ? undefined : { scale: 0.99 }}
                              disabled={submittingAnswer || Boolean(answerFeedback)}
                              onClick={() => void handleInlineOptionPick(opt.id)}
                              className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition-colors sm:text-sm ${btnCls}`}
                            >
                              <span className="flex items-center gap-2.5">
                                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-white/12 bg-white/5 font-mono text-[11px] font-medium">
                                  {String.fromCharCode(65 + idx)}
                                </span>
                                <span>{label}</span>
                              </span>
                              {isRevealedCorrect && (
                                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#34D399]" />
                              )}
                              {isRevealedWrong && (
                                <XCircle className="h-4 w-4 shrink-0 text-[#FB7185]" />
                              )}
                            </motion.button>
                          );
                        })}
                      </div>

                      {/* Instant Correct / Wrong Banner + Auto-Continue Topic */}
                      <AnimatePresence>
                        {answerFeedback && (
                          <motion.div
                            data-testid="in-video-question-feedback"
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.24, ease: MOTION_EASE }}
                            className={`mt-4 rounded-xl border p-3.5 ${
                              answerFeedback.isCorrect
                                ? "border-[#10B981]/40 bg-[#0B2E22]"
                                : "border-[#F43F5E]/40 bg-[#31131A]"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                {answerFeedback.isCorrect ? (
                                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#34D399]" />
                                ) : (
                                  <XCircle className="h-4 w-4 shrink-0 text-[#FB7185]" />
                                )}
                                <span
                                  className={`text-xs font-semibold sm:text-sm ${
                                    answerFeedback.isCorrect ? "text-[#D1FAE5]" : "text-[#FFE4E6]"
                                  }`}
                                >
                                  {answerFeedback.isCorrect
                                    ? `Correct (+${answerFeedback.points} pts)`
                                    : "Not quite"}
                                </span>
                              </div>
                              {continueCountdownSec !== null && (
                                <span className="font-mono text-[11px] text-[#D4D4D8] tabular-nums">
                                  Continuing in {continueCountdownSec}s
                                </span>
                              )}
                            </div>
                            {answerFeedback.explanation && (
                              <p className="mt-1.5 text-xs leading-relaxed text-[#E4E4E7]">
                                {answerFeedback.explanation}
                              </p>
                            )}
                            <div className="mt-3 flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={clearAutoContinue}
                                className="text-xs font-medium text-[#A1A1AA] transition-colors hover:text-white"
                              >
                                {continueCountdownSec !== null ? "Stay paused" : "Paused"}
                              </button>
                              <motion.button
                                type="button"
                                whileTap={{ scale: 0.98 }}
                                onClick={resumeAfterCheckpoint}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#035D44] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#057354]"
                              >
                                <span>Continue topic</span>
                                <ChevronRight className="h-3.5 w-3.5" />
                              </motion.button>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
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
                  className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#FEFDFB] bg-[#035D44]"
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
                      {activeScene?.textbook_note?.detailed_explanation ||
                        activeScene?.textbook_note?.short_explanation ||
                        activeScene?.textbook_note?.summary ||
                        activeScene?.narration_text}
                    </p>
                    {activeScene?.textbook_note?.key_takeaway && (
                      <p className="mt-2.5 rounded-lg bg-[#EAF3EE] px-2.5 py-2 text-[11px] font-semibold text-[#035D44]">
                        Key Takeaway: {activeScene.textbook_note.key_takeaway}
                      </p>
                    )}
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
    </MotionConfig>
  );
}
