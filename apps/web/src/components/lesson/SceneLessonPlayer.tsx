"use client";

/**
 * Cinematic Lesson Player — renders live HTML as a "video".
 *
 * One authoritative clock drives a compiled timeline of segments. Every frame is computed from
 * the clock, so the lesson plays, pauses, scrubs and seeks like a video — but everything on the
 * stage is real, clickable HTML. Learner choices, element selections and quiz answers recompile
 * the timeline and change what plays next.
 */
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Captions,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  FileText,
  Globe,
  ListOrdered,
  Maximize2,
  MessageSquare,
  MessageSquarePlus,
  PanelRight,
  Pause,
  Play,
  Sparkles,
  UserRound,
  Volume2,
  VolumeX,
  WifiOff,
  X,
} from "lucide-react";
import type {
  ApprovedDiagramId,
  LessonQuestion,
  LessonScene,
  VideoInteractionItem,
} from "@edux/schemas";
import { apiFetch, enqueueOfflineProgress, flushOfflineProgressQueue } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";
import { TeachingCanvas } from "@/components/canvas/TeachingCanvas";
import { EduxLoader } from "@/components/ui/EduxLoader";
import { LiveTutorPanel } from "@/components/tutor/LiveTutorPanel";
import {
  captionWindow,
  compileTimeline,
  findSegmentIndex,
  type Detour,
  type Lang,
  type QuizResult,
  type Segment,
  type Selectable,
} from "@/components/cinema/composition";
import { clamp01, reveal, StageVisualView, type StageContext } from "@/components/cinema/StageVisuals";
import { ExpressiveTeacherAvatar } from "@/components/cinema/ExpressiveTeacherAvatar";
import { useNarrationAudio } from "@/components/cinema/useNarrationAudio";

export interface LessonMeta {
  id: string;
  title: string;
  title_ml: string;
  summary: string;
  language: "en" | "ml";
  grade: number;
  difficulty: string;
  estimated_minutes: number;
  status: string;
  is_sample_content: boolean;
  current_version_number: number;
  subject_name_en: string;
  curriculum_code: string;
  learning_objectives: string[];
  primary_video_asset_id: string | null;
}

const STAGE_W = 1280;
const STAGE_H = 720;

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r < 10 ? "0" : ""}${r}`;
}

export function SceneLessonPlayer({
  lesson,
  scenes,
  questions,
  videoInteractions,
  initialProgress,
  previewMode = false,
}: {
  lesson: LessonMeta;
  scenes: LessonScene[];
  questions: LessonQuestion[];
  videoInteractions: VideoInteractionItem[];
  initialProgress: {
    current_scene_index?: number;
    completed_scene_ids?: string[];
    completed_video_interaction_ids?: string[];
    saved_answers?: Record<string, unknown>;
    last_video_position_ms?: number;
  } | null;
  previewMode?: boolean;
}) {
  const { language: uiLanguage, setLanguage, isOffline, setIsOffline, dispatchVisualActions } =
    useAppStore();
  const narrationLang: Lang = uiLanguage;

  /* ----------------------------- branching state ----------------------------- */
  const [choices, setChoices] = useState<Record<string, string>>(() => {
    const saved = initialProgress?.saved_answers?.learner_context_id;
    const init: Record<string, string> = {};
    if (typeof saved === "string") init.context = saved;
    return init;
  });
  const [detours, setDetours] = useState<Detour[]>([]);
  const [quizResults, setQuizResults] = useState<Record<string, QuizResult>>({});
  const [videoDone, setVideoDone] = useState<Record<string, boolean>>({});
  const [measured, setMeasured] = useState<Record<string, number>>({});
  const [translations, setTranslations] = useState<Record<string, string>>({});

  /* ------------------------------- player state ------------------------------- */
  const [t, setT] = useState(0);
  const tRef = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [voiceGender, setVoiceGender] = useState<"female" | "male">("female");
  const [showCaptions, setShowCaptions] = useState(true);
  const [showTeacher, setShowTeacher] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [rightTab, setRightTab] = useState<"transcript" | "classes" | "tutor">("transcript");
  const [filter, setFilter] = useState<"everything" | "commands">("everything");
  const [following, setFollowing] = useState(true);
  const [moduleOpen, setModuleOpen] = useState(true);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackText, setFeedbackText] = useState("");
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [completedSceneIds, setCompletedSceneIds] = useState<string[]>(
    initialProgress?.completed_scene_ids ?? []
  );
  const [syncNotice, setSyncNotice] = useState("");
  const [tutorSpeaking, setTutorSpeaking] = useState(false);

  /* ------------------------------ timeline compile ------------------------------ */
  const segments = useMemo(
    () =>
      compileTimeline({
        lessonTitle: lesson.title,
        subjectName: lesson.subject_name_en,
        language: narrationLang,
        scenes,
        questions,
        choices,
        detours,
        quizResults,
        measured,
        primaryVideoAssetId: lesson.primary_video_asset_id,
        translate: (txt) =>
          narrationLang === lesson.language ? txt : translations[`${narrationLang}|${txt}`] ?? txt,
      }),
    [lesson, scenes, questions, choices, detours, quizResults, measured, narrationLang, translations]
  );
  const total = segments.length > 0 ? segments[segments.length - 1]!.end : 0;
  const activeIndex = findSegmentIndex(segments, t);
  const active = activeIndex >= 0 ? segments[activeIndex] : undefined;
  const localT = active ? Math.max(0, Math.min(active.duration, t - active.start)) : 0;

  const isGateOpen = useCallback(
    (seg: Segment | undefined): boolean => {
      if (!seg?.gate) return false;
      if (seg.gate === "choice" && seg.visual.kind === "choice") return !choices[seg.visual.variable];
      if (seg.gate === "quiz" && seg.visual.kind === "quiz") return !quizResults[seg.visual.questionId];
      if (seg.gate === "video") return !videoDone[seg.id];
      return false;
    },
    [choices, quizResults, videoDone]
  );
  const holding = Boolean(active && isGateOpen(active) && localT >= active.duration - 0.08);

  /* --------------------------------- audio --------------------------------- */
  const handleMeasured = useCallback((narration: string, seconds: number) => {
    setMeasured((prev) => (Math.abs((prev[narration] ?? -1) - seconds) < 0.05 ? prev : { ...prev, [narration]: seconds }));
  }, []);
  const audio = useNarrationAudio({
    enabled: voiceOn,
    language: narrationLang,
    voice: voiceGender,
    segments,
    activeIndex,
    localT,
    playing,
    holding,
    onMeasured: handleMeasured,
  });

  /* ----------------------------- authoritative clock ----------------------------- */
  const segmentsRef = useRef(segments);
  segmentsRef.current = segments;
  const gateRef = useRef(isGateOpen);
  gateRef.current = isGateOpen;
  const bufferingRef = useRef(audio.buffering);
  bufferingRef.current = audio.buffering;
  const totalRef = useRef(total);
  totalRef.current = total;

  const seek = useCallback((x: number) => {
    const v = Math.max(0, Math.min(totalRef.current, x));
    tRef.current = v;
    setT(v);
  }, []);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!bufferingRef.current) {
        const segs = segmentsRef.current;
        const cur = segs[findSegmentIndex(segs, tRef.current)];
        let next = tRef.current + dt;
        if (cur && gateRef.current(cur) && next >= cur.end - 0.05) {
          next = Math.max(tRef.current, cur.end - 0.05);
        }
        if (next >= totalRef.current) {
          next = totalRef.current;
          setPlaying(false);
        }
        if (next !== tRef.current) {
          tRef.current = next;
          setT(next);
        }
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  // Seek requests that depend on a recompiled timeline (detours / retries)
  const pendingSeekRef = useRef<string | null>(null);

  // Keep the playhead anchored to the same moment of the same segment when the timeline is
  // re-laid out (e.g. measured narration lengths arrive for earlier segments).
  const prevSegmentsRef = useRef(segments);
  const anchorRef = useRef<{ id: string; local: number } | null>(null);
  useLayoutEffect(() => {
    if (prevSegmentsRef.current !== segments) {
      prevSegmentsRef.current = segments;
      const a = anchorRef.current;
      if (a && !pendingSeekRef.current) {
        const s = segments.find((x) => x.id === a.id);
        if (s) {
          const target = s.start + Math.min(a.local, s.duration);
          if (Math.abs(target - tRef.current) > 0.005) {
            tRef.current = target;
            setT(target);
            return;
          }
        }
      }
    }
    const cur = segments[findSegmentIndex(segments, tRef.current)];
    if (cur) anchorRef.current = { id: cur.id, local: tRef.current - cur.start };
  });
  useEffect(() => {
    const id = pendingSeekRef.current;
    if (!id) return;
    const target = segments.find((s) => s.id === id);
    if (target) {
      pendingSeekRef.current = null;
      seek(target.start + 0.01);
    }
  }, [segments, seek]);

  /* ---------------------------------- persistence ---------------------------------- */
  const sceneEnteredAtRef = useRef<number>(Date.now());
  const persistProgress = useCallback(
    async (
      targetIndex: number,
      completedSceneId?: string,
      videoPosMs?: number,
      completedVideoInteractionId?: string,
      savedAnswersPatch?: Record<string, unknown>
    ) => {
      if (completedSceneId) {
        setCompletedSceneIds((prev) => (prev.includes(completedSceneId) ? prev : [...prev, completedSceneId]));
      }
      if (previewMode) return;
      const elapsedSec = Math.min(300, Math.max(1, Math.round((Date.now() - sceneEnteredAtRef.current) / 1000)));
      sceneEnteredAtRef.current = Date.now();
      const payload = {
        current_scene_index: targetIndex,
        completed_scene_id: completedSceneId ?? null,
        completed_video_interaction_id: completedVideoInteractionId ?? null,
        saved_answers_patch: savedAnswersPatch ?? {},
        time_spent_delta_seconds: elapsedSec,
        last_video_position_ms: videoPosMs ?? null,
      };
      try {
        await apiFetch(`/api/v1/lessons/${lesson.id}/progress`, {
          method: "POST",
          keepalive: true,
          body: JSON.stringify(payload),
        });
      } catch {
        enqueueOfflineProgress(lesson.id, payload);
      }
    },
    [lesson.id, previewMode]
  );

  // Resume at saved scene
  const lastSceneRef = useRef<number>(initialProgress?.current_scene_index ?? 0);
  const resumedRef = useRef(false);
  useEffect(() => {
    if (resumedRef.current || segments.length === 0) return;
    resumedRef.current = true;
    const idx = initialProgress?.current_scene_index ?? 0;
    const first = segments.find((s) => s.sceneIndex === idx);
    if (first && idx > 0) seek(first.start);
    lastSceneRef.current = idx;
  }, [segments, initialProgress, seek]);

  // Mark scenes complete as the clock passes them
  useEffect(() => {
    if (!active) return;
    const prevIdx = lastSceneRef.current;
    if (active.sceneIndex > prevIdx) {
      for (let i = prevIdx; i < active.sceneIndex; i++) {
        const sc = scenes[i];
        if (sc) void persistProgress(active.sceneIndex, sc.id);
      }
    }
    lastSceneRef.current = active.sceneIndex;
  }, [active?.sceneIndex, active, scenes, persistProgress]);

  const finishedRef = useRef(false);
  useEffect(() => {
    if (total > 0 && t >= total - 0.02 && !holding && !finishedRef.current) {
      finishedRef.current = true;
      const last = scenes[scenes.length - 1];
      if (last) void persistProgress(scenes.length - 1, last.id);
    }
  }, [t, total, holding, scenes, persistProgress]);

  // Keep the tutor board in sync with the scene being taught
  useEffect(() => {
    const sc = scenes.find((s) => s.id === active?.sceneId);
    if (sc?.visual_actions?.length) dispatchVisualActions(sc.visual_actions);
  }, [active?.sceneId, scenes, dispatchVisualActions]);

  // Offline sync
  useEffect(() => {
    const onOnline = () => {
      setIsOffline(false);
      void flushOfflineProgressQueue().then((n) => {
        if (n > 0) setSyncNotice(`Synced ${n} update(s)`);
      });
    };
    const onOffline = () => setIsOffline(true);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [setIsOffline]);

  /* ------------------------- narration translation ------------------------- */
  const requestedRef = useRef(new Set<string>());
  useEffect(() => {
    if (narrationLang === lesson.language || previewMode) return;
    const pending = Array.from(
      new Set(
        segments
          .map((s) => s.sourceNarration)
          .filter((src) => src.trim().length > 1 && !translations[`${narrationLang}|${src}`])
          .filter((src) => !requestedRef.current.has(`${narrationLang}|${src}`))
      )
    );
    if (pending.length === 0) return;
    pending.forEach((p) => requestedRef.current.add(`${narrationLang}|${p}`));
    const chunks: string[][] = [];
    for (let i = 0; i < pending.length; i += 30) chunks.push(pending.slice(i, i + 30));
    for (const chunk of chunks) {
      void apiFetch<{ translations: string[] }>("/api/v1/ai/translate", {
        method: "POST",
        body: JSON.stringify({ texts: chunk, target_language: narrationLang }),
      })
        .then((res) => {
          if (res.translations.length !== chunk.length) return;
          setTranslations((prev) => {
            const next = { ...prev };
            chunk.forEach((src, i) => {
              next[`${narrationLang}|${src}`] = res.translations[i] ?? src;
            });
            return next;
          });
        })
        .catch(() => undefined);
    }
  }, [narrationLang, lesson.language, segments, translations, previewMode]);

  /* ------------------------------ interaction handlers ------------------------------ */
  const handleChoose = useCallback(
    (variable: string, optionId: string) => {
      setChoices((prev) => ({ ...prev, [variable]: optionId }));
      if (variable === "context" && active?.sceneId) {
        pendingSeekRef.current = `${active.sceneId}:example-${optionId}`;
      }
      setStarted(true);
      setPlaying(true);
      if (variable === "context") {
        void persistProgress(active?.sceneIndex ?? 0, undefined, undefined, undefined, {
          learner_context_id: optionId,
        });
      }
    },
    [active?.sceneId, active?.sceneIndex, persistProgress]
  );

  const handleSelect = useCallback(
    (seg: Segment, item: Selectable, diagramId: ApprovedDiagramId | null) => {
      setDetours((prev) => {
        const n = prev.filter((d) => d.afterId === seg.id).length;
        const key = `${item.id}-${n}`;
        pendingSeekRef.current = `${seg.id}:detour:${key}`;
        return [
          ...prev,
          { afterId: seg.id, key, label: item.label, detail: item.detail || item.label, diagramId, focusId: item.id },
        ];
      });
      setStarted(true);
      setPlaying(true);
    },
    []
  );

  const handleAnswer = useCallback(
    async (q: LessonQuestion, payload: Record<string, unknown>) => {
      if (previewMode) {
        const ca = (q.correct_answer ?? {}) as Record<string, unknown>;
        const correct =
          "selected_id" in payload
            ? String(payload.selected_id) === String(ca.selected_id)
            : Boolean(payload.value) === Boolean(ca.value);
        setQuizResults((prev) => ({
          ...prev,
          [q.id]: { correct, feedback: q.explanation_text ?? "", hint: q.hints[0] ?? null },
        }));
        setPlaying(true);
        return;
      }
      const res = await apiFetch<{ is_correct: boolean; feedback_text: string; next_hint: string | null }>(
        "/api/v1/assessments/submit",
        {
          method: "POST",
          body: JSON.stringify({
            question_id: q.id,
            lesson_id: lesson.id,
            scene_id: q.scene_id ?? null,
            submitted_answer: payload,
            hints_used: 0,
            response_time_ms: 4000,
          }),
        }
      );
      setQuizResults((prev) => ({
        ...prev,
        [q.id]: { correct: res.is_correct, feedback: res.feedback_text, hint: res.next_hint },
      }));
      const quizSeg = segmentsRef.current.find(
        (s) => s.visual.kind === "quiz" && s.visual.questionId === q.id
      );
      if (quizSeg) pendingSeekRef.current = `${quizSeg.id}:feedback`;
      setStarted(true);
      setPlaying(true);
    },
    [lesson.id, previewMode]
  );

  const handleQuestionCompleted = useCallback((q: LessonQuestion, correct: boolean) => {
    setQuizResults((prev) => ({
      ...prev,
      [q.id]: { correct, feedback: q.explanation_text ?? "", hint: q.hints[0] ?? null },
    }));
    setPlaying(true);
  }, []);

  const handleRetry = useCallback((questionId: string) => {
    const quizSeg = segmentsRef.current.find(
      (s) => s.visual.kind === "quiz" && s.visual.questionId === questionId
    );
    setQuizResults((prev) => {
      const next = { ...prev };
      delete next[questionId];
      return next;
    });
    if (quizSeg) pendingSeekRef.current = quizSeg.id;
  }, []);

  const handleVideoDone = useCallback((segId: string) => {
    setVideoDone((prev) => ({ ...prev, [segId]: true }));
    setPlaying(true);
  }, []);

  const handleVideoProgress = useCallback(
    (posMs: number, viId?: string) => {
      void persistProgress(active?.sceneIndex ?? 0, undefined, posMs, viId);
    },
    [active?.sceneIndex, persistProgress]
  );

  /* ------------------------------- transport controls ------------------------------- */
  const togglePlay = useCallback(() => {
    setStarted(true);
    if (playing) {
      setPlaying(false);
    } else {
      if (tRef.current >= totalRef.current - 0.05) seek(0);
      setPlaying(true);
    }
  }, [playing, seek]);

  const goToScene = useCallback(
    async (idx: number) => {
      const initialTarget = segmentsRef.current.find((s) => s.sceneIndex === idx);
      if (!initialTarget) return;
      const currentScene = active ? scenes[active.sceneIndex] : undefined;
      lastSceneRef.current = idx;
      if (currentScene && idx > (active?.sceneIndex ?? 0)) {
        await persistProgress(idx, currentScene.id);
      } else {
        await persistProgress(idx);
      }
      const target = segmentsRef.current.find((s) => s.sceneIndex === idx) ?? initialTarget;
      anchorRef.current = { id: target.id, local: 0.02 };
      seek(target.start + 0.02);
    },
    [active, scenes, persistProgress, seek]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.code === "Space") {
        e.preventDefault();
        togglePlay();
      } else if (e.key === "ArrowRight") {
        seek(tRef.current + 5);
      } else if (e.key === "ArrowLeft") {
        seek(tRef.current - 5);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [togglePlay, seek]);

  /* ------------------------------- stage scaling ------------------------------- */
  const frameRef = useRef<HTMLDivElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [frameSize, setFrameSize] = useState({ w: STAGE_W, h: STAGE_H });
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const update = () => setFrameSize({ w: el.clientWidth, h: el.clientHeight });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const scale = Math.max(0.1, Math.min(frameSize.w / STAGE_W, frameSize.h / STAGE_H));
  const stageLeft = (frameSize.w - STAGE_W * scale) / 2;
  const stageTop = (frameSize.h - STAGE_H * scale) / 2;
  const stageBox = { left: stageLeft, top: stageTop, width: STAGE_W * scale, height: STAGE_H * scale };

  /* ------------------------------- transcript follow ------------------------------- */
  const listRef = useRef<HTMLDivElement | null>(null);
  const activeItemRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (!following || rightTab !== "transcript") return;
    const c = listRef.current;
    const el = activeItemRef.current;
    if (c && el) c.scrollTo({ top: Math.max(0, el.offsetTop - c.clientHeight / 3), behavior: "smooth" });
  }, [active?.id, following, rightTab]);

  /* ------------------------------- scrubber ------------------------------- */
  const barRef = useRef<HTMLDivElement | null>(null);
  const seekFromPointer = (clientX: number) => {
    const r = barRef.current?.getBoundingClientRect();
    if (!r || r.width <= 0) return;
    seek(clamp01((clientX - r.left) / r.width) * total);
  };

  if (!active) {
    return <div className="p-8 text-slate-300">This lesson has no scenes yet.</div>;
  }

  // Keep frame 0 legible (never blank during TTS buffering or on the poster), while preserving smooth reveal motion
  const visualT = started && !audio.buffering ? localT : Math.max(localT, 0.95);
  const stageCtx: StageContext = {
    seg: active,
    t: visualT,
    holding,
    lang: narrationLang,
    lessonId: lesson.id,
    isSample: lesson.is_sample_content,
    questions,
    choices,
    quizResults,
    videoInteractions,
    initialVideoPosMs: initialProgress?.last_video_position_ms ?? 0,
    completedVideoInteractionIds: initialProgress?.completed_video_interaction_ids ?? [],
    onChoose: handleChoose,
    onSelect: handleSelect,
    onAnswer: handleAnswer,
    onQuestionCompleted: handleQuestionCompleted,
    onRetry: handleRetry,
    onVideoDone: handleVideoDone,
    onVideoProgress: handleVideoProgress,
  };

  // Segment enter/exit transitions (always clearly visible on frame 0)
  const enter = reveal(visualT, 0, 0.42);
  const exit = isGateOpen(active) ? 1 : clamp01((active.duration - localT) / 0.28);
  const segOpacity = Math.min(0.88 + 0.12 * enter, Math.max(0.25, exit));

  const speechProgress = clamp01(localT / Math.max(0.5, active.speechSec));
  const caption = captionWindow(active.narration, speechProgress);
  const speakingNow = audio.speaking || tutorSpeaking;
  const sceneTotal = scenes.length;
  const visibleSegments =
    filter === "commands" ? segments.filter((s) => s.kind !== "narration") : segments;
  const commandCount = segments.filter((s) => s.kind !== "narration").length;
  const bgX = 30 + 12 * Math.sin(t / 7);
  const bgY = 35 + 10 * Math.cos(t / 9);
  const stageBg =
    active.visual.kind === "title"
      ? `radial-gradient(circle at ${100 - bgX}% ${bgY}%, rgba(91,76,240,0.48) 0%, transparent 48%), radial-gradient(circle at ${bgX}% ${88 - bgY / 3}%, rgba(14,116,144,0.42) 0%, transparent 46%), linear-gradient(135deg, #0D1022 0%, #151436 52%, #0B1628 100%)`
      : active.visual.kind === "compare" || active.visual.kind === "bullets"
      ? `radial-gradient(circle at ${bgX}% ${82 - bgY / 2}%, #FFE0CE 0%, transparent 52%), radial-gradient(circle at ${100 - bgX}% ${bgY}%, #FFEAD8 0%, transparent 46%), linear-gradient(135deg, #FFF7F2 0%, #FFF2EA 100%)`
      : active.visual.kind === "choice"
      ? `radial-gradient(circle at ${bgX}% ${bgY}%, #FEF3C7 0%, transparent 52%), radial-gradient(circle at ${100 - bgX}% 84%, #DCFCE7 0%, transparent 48%), linear-gradient(135deg, #FFFDF5 0%, #FEFCE8 52%, #F3FBF7 100%)`
      : active.visual.kind === "steps" || active.visual.kind === "formula"
      ? `radial-gradient(circle at ${bgX}% ${bgY}%, #DCEBFF 0%, transparent 50%), radial-gradient(circle at ${100 - bgX}% 82%, #E5F0FF 0%, transparent 48%), linear-gradient(135deg, #F6FAFF 0%, #EEF4FF 100%)`
      : `radial-gradient(circle at ${bgX}% ${bgY}%, #D1FAE5 0%, transparent 50%), radial-gradient(circle at ${100 - bgX}% ${85 - bgY / 3}%, #CFFAFE 0%, transparent 48%), linear-gradient(135deg, #F2FCF7 0%, #F7FDFB 50%, #ECFAFE 100%)`;

  return (
    <div ref={rootRef} className="flex min-h-screen flex-col bg-[#0A0B10] text-slate-100 lg:h-screen lg:overflow-hidden">
      {/* ---------------------------------- Header (57px Eduzere Dark Bar) ---------------------------------- */}
      <header className="relative flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[#0F1118] px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-3">
          {!previewMode && (
            <Link
              href="/student"
              aria-label="Back to dashboard"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-300 hover:bg-white/[0.06] hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
          )}
          <div className="min-w-0">
            <div className="truncate text-[11px] font-medium text-slate-400">
              {lesson.title} · Scene {active.sceneIndex + 1} of {sceneTotal}
            </div>
            <h1 className="truncate text-sm font-bold tracking-tight text-white">
              {scenes[active.sceneIndex]?.title ?? lesson.title}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isOffline && (
            <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-2 py-1 text-[11px] font-semibold text-amber-300">
              <WifiOff className="h-3 w-3" />
              Offline
            </span>
          )}
          {syncNotice && <span className="text-[11px] text-emerald-400">{syncNotice}</span>}
          <button
            type="button"
            onClick={() => {
              setFeedbackOpen((o) => !o);
              setFeedbackSent(false);
            }}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-teal-400/50 bg-teal-500/15 px-3 text-xs font-semibold text-slate-100 transition-colors hover:bg-teal-500/25"
          >
            <MessageSquarePlus className="h-3.5 w-3.5 text-teal-300" />
            Feedback
          </button>
          <button
            type="button"
            onClick={() => setShowTeacher((s) => !s)}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors ${
              showTeacher
                ? "border-[#5B4CF0]/60 bg-[#5B4CF0]/20 text-indigo-100"
                : "border-white/10 text-slate-400 hover:text-white"
            }`}
          >
            <UserRound className="h-3.5 w-3.5" />
            Teacher
          </button>
          <button
            type="button"
            aria-label="Previous scene"
            disabled={active.sceneIndex === 0}
            onClick={() => void goToScene(active.sceneIndex - 1)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-white/[0.08] hover:text-white disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          {active.sceneIndex < sceneTotal - 1 ? (
            <button
              type="button"
              data-testid="complete-and-next-scene-btn"
              onClick={() => void goToScene(active.sceneIndex + 1)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-white/[0.08] hover:text-white"
              aria-label="Next scene"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              data-testid="finish-lesson-btn"
              onClick={() => {
                const last = scenes[sceneTotal - 1];
                if (last) void persistProgress(sceneTotal - 1, last.id);
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {completedSceneIds.includes(scenes[sceneTotal - 1]?.id ?? "") ? "Completed" : "Finish"}
            </button>
          )}
          <button
            type="button"
            aria-label="Toggle sidebar"
            onClick={() => setSidebarOpen((o) => !o)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-white/[0.08] hover:text-white"
          >
            <PanelRight className="h-4 w-4" />
          </button>
        </div>

        {/* Quick Feedback Popover */}
        {feedbackOpen && (
          <div className="absolute right-4 top-14 z-50 w-72 rounded-xl border border-white/15 bg-[#161923] p-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">Class Feedback</span>
              <button
                type="button"
                aria-label="Close feedback"
                onClick={() => setFeedbackOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            {feedbackSent ? (
              <p className="mt-3 text-xs font-medium text-emerald-400">
                Thank you! Your feedback helps improve this class.
              </p>
            ) : (
              <form
                className="mt-3 space-y-2.5"
                onSubmit={(e) => {
                  e.preventDefault();
                  setFeedbackSent(true);
                  setFeedbackText("");
                }}
              >
                <textarea
                  rows={3}
                  required
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder="Was anything unclear or awesome in this scene?"
                  className="w-full rounded-lg border border-white/15 bg-black/40 p-2 text-xs text-white placeholder:text-slate-500 focus:border-teal-400 focus:outline-none"
                />
                <button
                  type="submit"
                  className="w-full rounded-lg bg-[#5B4CF0] py-1.5 text-xs font-semibold text-white hover:bg-[#4B3CE0]"
                >
                  Send Feedback
                </button>
              </form>
            )}
          </div>
        )}
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* ------------------------------ Video frame column ------------------------------ */}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-black">
          <div ref={frameRef} className="relative aspect-video w-full overflow-hidden bg-black lg:aspect-auto lg:flex-1">
            {/* Scaled 1280x720 HTML stage with dynamic Eduzere per-slide atmospheric theme */}
            <div
              data-testid="cinema-stage"
              className="absolute overflow-hidden transition-[background] duration-500"
              style={{
                left: stageLeft,
                top: stageTop,
                width: STAGE_W,
                height: STAGE_H,
                transform: `scale(${scale})`,
                transformOrigin: "top left",
                background: stageBg,
              }}
            >
              <div
                key={active.id}
                className="absolute inset-0"
                style={{ opacity: segOpacity, transform: `scale(${0.985 + 0.015 * enter})` }}
              >
                <StageVisualView ctx={stageCtx} />
              </div>
            </div>

            {/* Subtle Voice Sync pill aligned to stage box */}
            <div className="pointer-events-none absolute" style={stageBox}>
              {audio.buffering && (
                <div className="absolute bottom-[4%] right-[3%] flex items-center gap-2 rounded-full bg-[#14151C]/80 px-3.5 py-1.5 text-[11px] font-semibold text-white backdrop-blur-sm">
                  <EduxLoader size={16} tone="light" label="Syncing voice" />
                  Syncing voice
                </div>
              )}
            </div>

            {/* Draggable expressive teacher presence */}
            {showTeacher && (
              <motion.div
                drag
                dragConstraints={frameRef}
                dragMomentum={false}
                className="absolute z-20 flex cursor-grab flex-col items-center active:cursor-grabbing"
                style={{ right: 8 + Math.max(0, stageLeft), top: 6 + Math.max(0, stageTop) }}
              >
                <ExpressiveTeacherAvatar
                  visual={active.visual}
                  holding={holding}
                  speakingNow={speakingNow}
                  t={t}
                  voice={voiceGender}
                />
                <button
                  type="button"
                  data-testid="ask-me-btn"
                  onClick={() => {
                    setPlaying(false);
                    setSidebarOpen(true);
                    setRightTab("tutor");
                  }}
                  className="relative z-10 -mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#6355F5] to-[#7B66FF] px-3.5 py-1 text-[11px] font-bold text-white shadow-[0_6px_18px_rgba(99,85,245,0.48)] transition-transform hover:scale-105 hover:brightness-110"
                >
                  <Sparkles className="h-3 w-3" />
                  Ask me
                </button>
              </motion.div>
            )}

            {/* Centered glowing indigo Start / Play overlay (exact Eduzere style) */}
            {!started && (
              <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/25">
                <button
                  type="button"
                  data-testid="start-lesson-btn"
                  onClick={togglePlay}
                  aria-label="Start lesson"
                  className="flex h-[74px] w-[74px] items-center justify-center rounded-full bg-[#6355F5] text-white shadow-[0_0_40px_rgba(99,85,245,0.65)] transition-transform hover:scale-105"
                >
                  <Play className="ml-1 h-8 w-8 fill-current" />
                </button>
              </div>
            )}

            {/* Eduzere Floating Ask-Me Glass Card + Interactive 2D/3D Tutor Board */}
            {rightTab === "tutor" && (
              <div className="absolute inset-0 z-40 grid gap-3 overflow-y-auto bg-[#0B0D14]/88 p-3 backdrop-blur-md lg:grid-cols-12 lg:p-5">
                <div className="rounded-2xl bg-[#F7F8FC] p-3 text-slate-900 shadow-2xl lg:col-span-7">
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#101426]">
                      <Sparkles className="h-3.5 w-3.5 text-[#5B4CF0]" />
                      Live 2D / 3D Teaching Board
                    </span>
                    <button
                      type="button"
                      data-testid="close-tutor-board-btn"
                      onClick={() => {
                        setRightTab("transcript");
                        setPlaying(true);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#5B4CF0] px-4 py-1.5 text-xs font-semibold text-white shadow hover:bg-[#4B3CE0]"
                    >
                      <Play className="h-3 w-3 fill-current" />
                      Continue
                    </button>
                  </div>
                  <TeachingCanvas />
                </div>

                {/* Floating Dark Translucent Ask-Me Card */}
                <div className="flex flex-col rounded-2xl border border-white/15 bg-[#232735]/95 p-3.5 text-white shadow-2xl lg:col-span-5">
                  <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-2.5">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#5B4CF0] text-xs font-bold">
                        AI
                      </span>
                      <div>
                        <div className="text-xs font-semibold text-white">Ask me</div>
                        <div className="text-[10px] text-slate-400">Paused · Context synced</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setRightTab("transcript")}
                      className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                      aria-label="Close Ask me"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="min-h-0 flex-1 overflow-y-auto">
                    <LiveTutorPanel
                      lessonId={lesson.id}
                      currentSceneId={active.sceneId}
                      darkTheme
                      onSpeakingChange={setTutorSpeaking}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Below-Stage Letterbox Karaoke Captions (Exact Eduzere pill placement — zero slide overlap!) */}
          {showCaptions && started && caption.words.length > 0 && (
            <div className="flex min-h-[44px] items-center justify-center bg-black px-5 py-1.5 text-center">
              <div className="max-w-3xl rounded-lg bg-[#12141D] px-4 py-1.5 text-[15px] font-semibold leading-snug text-white shadow-md">
                {caption.words.map((w, i) => (
                  <span
                    key={`${w}-${i}`}
                    className={
                      i === caption.activeIdx
                        ? "text-[#FACC15]"
                        : i < caption.activeIdx
                        ? "text-white"
                        : "text-white/85"
                    }
                  >
                    {w}{" "}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* ------------------------------ Transport bar ------------------------------ */}
          <div className="flex flex-wrap items-center gap-3 border-t border-white/[0.06] bg-[#0A0B10] px-4 py-2.5 text-xs">
            <button
              type="button"
              aria-label={playing ? "Pause" : "Play"}
              data-testid="play-pause-btn"
              onClick={togglePlay}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white hover:bg-white/10"
            >
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </button>
            <span className="shrink-0 font-mono text-[11px] text-slate-300">
              {formatClock(t)} / {formatClock(total)}
            </span>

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
              className="group relative flex h-6 min-w-[140px] flex-1 cursor-pointer items-center"
            >
              <div className="relative h-[5px] w-full rounded-full bg-white/15">
                <div className="h-full rounded-full bg-cyan-400" style={{ width: `${total ? (t / total) * 100 : 0}%` }} />
                {segments.map((s) =>
                  s.start > 0 ? (
                    <span
                      key={s.id}
                      className={`absolute top-1/2 h-[9px] w-[2px] -translate-y-1/2 rounded-full ${
                        s.gate ? "bg-amber-400" : s.kind === "detour" ? "bg-indigo-400" : "bg-white/45"
                      }`}
                      style={{ left: `${(s.start / total) * 100}%` }}
                    />
                  ) : null
                )}
                <span
                  className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-cyan-400 shadow"
                  style={{ left: `${total ? (t / total) * 100 : 0}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              aria-label={voiceOn ? "Mute narration" : "Unmute narration"}
              onClick={() => setVoiceOn((v) => !v)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
            >
              {voiceOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
            <button
              type="button"
              aria-label="Switch teacher voice"
              onClick={() => setVoiceGender((g) => (g === "female" ? "male" : "female"))}
              className="inline-flex h-7 items-center gap-1.5 rounded-md border border-white/15 bg-white/[0.04] px-2.5 text-[11px] font-medium text-slate-200 hover:bg-white/10"
            >
              <i className={`bi ${voiceGender === "female" ? "bi-person-standing-dress" : "bi-person-standing"}`} />
              {voiceGender === "female" ? "Female" : "Male"}
            </button>
            <button
              type="button"
              aria-label="Toggle captions"
              onClick={() => setShowCaptions((c) => !c)}
              className={`inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-bold ${
                showCaptions ? "border-white bg-white text-[#0A0B10]" : "border-white/20 text-slate-400"
              }`}
            >
              <Captions className="h-3.5 w-3.5" />
              CC
            </button>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/50 bg-indigo-950/50 px-3 py-1">
              <Globe className="h-3 w-3 text-indigo-300" />
              <select
                aria-label="Narration language"
                value={uiLanguage}
                onChange={(e) => setLanguage(e.target.value as Lang)}
                className="bg-transparent text-[11px] font-semibold text-indigo-100 focus:outline-none"
              >
                <option value="en" className="bg-slate-900">English</option>
                <option value="ml" className="bg-slate-900">മലയാളം</option>
              </select>
            </div>
            <button
              type="button"
              aria-label="Fullscreen"
              onClick={() => {
                if (!document.fullscreenElement) rootRef.current?.requestFullscreen?.().catch(() => undefined);
                else document.exitFullscreen?.().catch(() => undefined);
              }}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* ------------------------------ Right rail (Eduzere 380-420px dark rail) ------------------------------ */}
        {sidebarOpen && (
          <aside className="flex min-h-0 w-full shrink-0 flex-col border-t border-white/[0.08] bg-[#0F1118] lg:w-[390px] xl:w-[410px] lg:border-l lg:border-t-0">
            <div className="grid grid-cols-2 border-b border-white/[0.08] text-xs font-semibold">
              {(
                [
                  { id: "transcript", label: "Transcript", icon: FileText },
                  { id: "classes", label: "Classes", icon: ListOrdered },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const activeTab = rightTab === tab.id || (rightTab === "tutor" && tab.id === "transcript");
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setRightTab(tab.id)}
                    className={`flex items-center justify-center gap-1.5 border-b-2 py-3.5 transition-colors ${
                      activeTab
                        ? "border-[#5B4CF0] text-white"
                        : "border-transparent text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {(rightTab === "transcript" || rightTab === "tutor") && (
              <div className="flex min-h-0 flex-1 flex-col">
                <div className="flex items-center justify-between gap-2 px-4 py-2.5 text-xs">
                  <div className="flex items-center gap-1 rounded-lg bg-white/[0.04] p-0.5">
                    <button
                      type="button"
                      onClick={() => setFilter("everything")}
                      className={`rounded-md px-2.5 py-1 font-semibold ${filter === "everything" ? "bg-white/10 text-white" : "text-slate-400"}`}
                    >
                      Everything
                    </button>
                    <button
                      type="button"
                      onClick={() => setFilter("commands")}
                      className={`rounded-md px-2.5 py-1 font-semibold ${filter === "commands" ? "bg-white/10 text-white" : "text-slate-400"}`}
                    >
                      Commands · {commandCount}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFollowing((f) => !f)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold ${
                      following ? "bg-indigo-600 text-white" : "border border-white/10 text-slate-400"
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${following ? "bg-white" : "bg-slate-500"}`} />
                    Following
                  </button>
                </div>

                <div ref={listRef} className="relative max-h-[60vh] flex-1 overflow-y-auto px-4 pb-6 lg:max-h-none">
                  {visibleSegments.map((s, i) => {
                    const prev = visibleSegments[i - 1];
                    const isActive = s.id === active.id;
                    const isPast = s.end <= t && !isActive;
                    return (
                      <div key={s.id}>
                        {(!prev || prev.section !== s.section) && (
                          <div className="mb-2 mt-5 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">
                            {s.section}
                          </div>
                        )}
                        <button
                          ref={isActive ? activeItemRef : null}
                          type="button"
                          data-testid="transcript-item"
                          onClick={() => {
                            setStarted(true);
                            seek(s.start + 0.01);
                          }}
                          className={`mb-1.5 w-full rounded-xl px-3.5 py-2.5 text-left text-[13.5px] leading-relaxed transition-colors ${
                            isActive
                              ? "border border-[#5B4CF0]/60 bg-[#211E46] font-medium text-white shadow-[0_4px_16px_rgba(91,76,240,0.18)]"
                              : isPast
                              ? "text-slate-300 hover:bg-white/[0.03]"
                              : "text-slate-500 hover:bg-white/[0.03] hover:text-slate-300"
                          }`}
                        >
                          {s.narration}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {rightTab === "classes" && (
              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                <div className="rounded-xl border border-white/[0.08] bg-white/[0.02]">
                  <button
                    type="button"
                    onClick={() => setModuleOpen((o) => !o)}
                    className="flex w-full items-center justify-between px-3.5 py-3 text-left"
                  >
                    <div>
                      <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        MODULE 1
                      </div>
                      <div className="mt-0.5 text-xs font-bold text-white">{lesson.title}</div>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span className="font-mono">{scenes.length}</span>
                      {moduleOpen ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </div>
                  </button>

                  {moduleOpen && (
                    <div className="space-y-1 border-t border-white/[0.06] p-2">
                      {scenes.map((sc, idx) => {
                        const done = completedSceneIds.includes(sc.id);
                        const isCur = idx === active.sceneIndex;
                        const first = segments.find((s) => s.sceneIndex === idx);
                        return (
                          <button
                            key={sc.id}
                            type="button"
                            data-testid="chapter-item"
                            onClick={() => {
                              setStarted(true);
                              void goToScene(idx);
                            }}
                            className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs transition-colors ${
                              isCur
                                ? "bg-[#5B4CF0]/25 text-white"
                                : "text-slate-300 hover:bg-white/[0.04]"
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span
                                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                                  isCur
                                    ? "bg-[#5B4CF0] text-white"
                                    : done
                                    ? "bg-emerald-500/20 text-emerald-400"
                                    : "bg-white/[0.08] text-slate-400"
                                }`}
                              >
                                {isCur ? (
                                  <Play className="ml-0.5 h-3 w-3 fill-current" />
                                ) : done ? (
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                ) : (
                                  idx + 1
                                )}
                              </span>
                              <span className="truncate font-medium">{sc.title}</span>
                            </div>
                            <span className="shrink-0 font-mono text-[11px] text-slate-400">
                              {first ? formatClock(first.start) : "0:00"}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
