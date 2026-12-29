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
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  BookOpen,
  Captions,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  FileText,
  Gauge,
  Globe,
  ListOrdered,
  Maximize2,
  MessageSquare,
  MessageSquarePlus,
  Minimize2,
  PanelRight,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Sun,
  UserRound,
  Volume2,
  VolumeX,
  WifiOff,
  X,
} from "lucide-react";
import { buildNarrativeArcSummary } from "@edux/lesson-engine";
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
import { STUDIO_VOICE_OPTIONS, useNarrationAudio, type WordTiming } from "@/components/cinema/useNarrationAudio";
import {
  LessonDirectorProvider,
  useLessonDirector,
  type DirectorEvent,
} from "@/components/cinema/lessonDirector";
import { useReducedMotion } from "@/components/cinema/useReducedMotion";
import { ProtectedContent } from "@/components/ui/ProtectedContent";
import { buildWorkbookExercises, StudioWorkbookEngine } from "@/components/workbook/StudioWorkbookEngine";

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

function TeacherReactionToast({ sceneId }: { sceneId: string }) {
  const director = useLessonDirector();
  const reaction = director?.lastReaction ?? null;

  useEffect(() => {
    director?.dismissReaction();
  }, [sceneId]);

  useEffect(() => {
    if (!reaction) return;
    const id = setTimeout(() => director?.dismissReaction(), 6500);
    return () => clearTimeout(id);
  }, [reaction, director]);

  if (!reaction) return null;
  return (
    <motion.div
      key={reaction.id}
      initial={{ opacity: 0, x: 10, scale: 0.96 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 10 }}
      data-testid="teacher-reaction-toast"
      className="pointer-events-auto absolute right-full top-2 mr-2.5 w-[240px] rounded-2xl border border-teal-400/45 bg-[#0A1322]/95 px-3 py-2 text-[11px] leading-snug text-slate-100 shadow-2xl backdrop-blur-md"
    >
      <div className="mb-0.5 flex items-center justify-between gap-2">
        <span className="font-bold text-teal-300">{reaction.source}</span>
        <button
          type="button"
          aria-label="Dismiss teacher tip"
          onClick={() => director?.dismissReaction()}
          className="text-slate-400 hover:text-white"
        >
          <X className="h-3 w-3" />
        </button>
      </div>
      <p>{reaction.message}</p>
    </motion.div>
  );
}

export function SceneLessonPlayer({
  lesson,
  scenes,
  questions,
  videoInteractions,
  initialProgress,
  previewMode = false,
  initialMode = "video",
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
  initialMode?: "video" | "practice";
}) {
  const {
    language: uiLanguage,
    setLanguage,
    isOffline,
    setIsOffline,
    lowPerf3dFallback,
    setAccessibility,
    dispatchVisualActions,
  } = useAppStore();
  const reducedMotion = useReducedMotion();
  const narrationLang: Lang = uiLanguage;
  const narrativeArc = useMemo(() => buildNarrativeArcSummary(scenes), [scenes]);
  const [studentActionSummary, setStudentActionSummary] = useState("");
  const [learningMode, setLearningMode] = useState<"video" | "practice">(initialMode);
  const workbookExercises = useMemo(
    () => buildWorkbookExercises(scenes, questions, lesson.title),
    [scenes, questions, lesson.title]
  );

  /* ----------------------------- branching state ----------------------------- */
  const [choices, setChoices] = useState<Record<string, string>>(() => {
    const saved = initialProgress?.saved_answers?.learner_context_id;
    const init: Record<string, string> = {};
    if (typeof saved === "string") init.context = saved;
    return init;
  });
  const [detours, setDetours] = useState<Detour[]>([]);
  const [quizResults, setQuizResults] = useState<Record<string, QuizResult>>({});
  const [skippedQuestions, setSkippedQuestions] = useState<Record<string, boolean>>({});
  const [videoDone, setVideoDone] = useState<Record<string, boolean>>({});
  const [measured, setMeasured] = useState<Record<string, number>>({});
  const [translations, setTranslations] = useState<Record<string, string>>(() => {
    if (typeof window === "undefined") return {};
    try {
      const raw = window.localStorage.getItem(`edux_ml_cache_${lesson.id}`);
      return raw ? (JSON.parse(raw) as Record<string, string>) : {};
    } catch {
      return {};
    }
  });
  const [blueLightFilter, setBlueLightFilter] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    try {
      return window.localStorage.getItem("edux_blue_light_filter") === "1";
    } catch {
      return false;
    }
  });
  const [stageFlash, setStageFlash] = useState<"paused" | "playing" | null>(null);
  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem("edux_blue_light_filter", blueLightFilter ? "1" : "0");
    } catch {
      // ignore storage errors
    }
  }, [blueLightFilter]);

  /* ------------------------------- player state ------------------------------- */
  const [t, setT] = useState(0);
  const tRef = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [voicePreset, setVoicePreset] = useState<string>(
    uiLanguage === "ml" ? "edge_sobhana" : "af_heart"
  );
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0);
  const voiceGender: "female" | "male" = useMemo(() => {
    const found = STUDIO_VOICE_OPTIONS.find((v) => v.id === voicePreset);
    return found?.gender ?? "female";
  }, [voicePreset]);
  useEffect(() => {
    const match = STUDIO_VOICE_OPTIONS.find((v) => v.id === voicePreset);
    if (uiLanguage === "ml" && match?.lang !== "ml") {
      setVoicePreset("edge_sobhana");
    } else if (uiLanguage === "en" && match?.lang === "ml") {
      setVoicePreset("af_heart");
    }
  }, [uiLanguage, voicePreset]);
  const [showCaptions, setShowCaptions] = useState(true);
  const [showTeacher, setShowTeacher] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [rightTab, setRightTab] = useState<"textbook" | "transcript" | "classes" | "tutor">(
    scenes.some((s) => Boolean((s.content as Record<string, unknown> | undefined)?.textbook_card))
      ? "textbook"
      : "transcript"
  );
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
      if (seg.gate === "quiz" && seg.visual.kind === "quiz") {
        return !quizResults[seg.visual.questionId] && !skippedQuestions[seg.visual.questionId];
      }
      if (seg.gate === "video") return !videoDone[seg.id];
      return false;
    },
    [choices, quizResults, skippedQuestions, videoDone]
  );
  const holding = Boolean(active && isGateOpen(active) && localT >= active.duration - 0.08);

  /* --------------------------------- audio --------------------------------- */
  const handleMeasured = useCallback((narration: string, seconds: number) => {
    setMeasured((prev) => (Math.abs((prev[narration] ?? -1) - seconds) < 0.05 ? prev : { ...prev, [narration]: seconds }));
  }, []);
  const audio = useNarrationAudio({
    enabled: voiceOn,
    language: narrationLang,
    voice: voicePreset,
    speed: playbackSpeed,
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

  /* ------------------------- realtime EN<->ML pre-warm translation ------------------------- */
  const requestedRef = useRef(new Set<string>());
  useEffect(() => {
    if (previewMode) return;
    // Always pre-warm Malayalam translations in the background right on lesson mount so switching EN <-> ML is 0ms instant!
    const targetLang: Lang = lesson.language === "ml" ? "en" : "ml";
    const textbookTexts: string[] = [];
    for (const sc of scenes) {
      if (sc.title) textbookTexts.push(sc.title);
      const tb = (sc.content as Record<string, unknown> | undefined)?.textbook_card as
        | {
            concept_title?: string;
            short_explanation?: string;
            detailed_explanation?: string;
            key_takeaway?: string;
          }
        | undefined;
      if (tb?.concept_title) textbookTexts.push(tb.concept_title);
      if (tb?.short_explanation) textbookTexts.push(tb.short_explanation);
      if (tb?.detailed_explanation) textbookTexts.push(tb.detailed_explanation);
      if (tb?.key_takeaway) textbookTexts.push(tb.key_takeaway);
    }
    const allSources = [
      ...segments.map((s) => s.sourceNarration),
      ...textbookTexts,
    ];
    const pending = Array.from(
      new Set(
        allSources
          .filter((src) => src.trim().length > 1 && !translations[`${targetLang}|${src}`])
          .filter((src) => !requestedRef.current.has(`${targetLang}|${src}`))
      )
    );
    if (pending.length === 0) return;
    pending.forEach((p) => requestedRef.current.add(`${targetLang}|${p}`));
    const chunks: string[][] = [];
    for (let i = 0; i < pending.length; i += 30) chunks.push(pending.slice(i, i + 30));
    for (const chunk of chunks) {
      void apiFetch<{ translations: string[]; provider?: string }>("/api/v1/ai/translate", {
        method: "POST",
        body: JSON.stringify({ texts: chunk, target_language: targetLang }),
      })
        .then((res) => {
          if (res.translations.length !== chunk.length || res.provider === "none") {
            chunk.forEach((p) => requestedRef.current.delete(`${targetLang}|${p}`));
            return;
          }
          setTranslations((prev) => {
            const next = { ...prev };
            chunk.forEach((src, i) => {
              next[`${targetLang}|${src}`] = res.translations[i] ?? src;
            });
            try {
              window.localStorage.setItem(`edux_ml_cache_${lesson.id}`, JSON.stringify(next));
            } catch {
              // ignore quota errors
            }
            return next;
          });
        })
        .catch(() => {
          chunk.forEach((p) => requestedRef.current.delete(`${targetLang}|${p}`));
        });
    }
  }, [lesson.id, lesson.language, scenes, segments, translations, previewMode]);

  const tx = useCallback(
    (txt: string | undefined): string => {
      if (!txt) return "";
      if (narrationLang === lesson.language) return txt;
      return translations[`${narrationLang}|${txt}`] ?? txt;
    },
    [narrationLang, lesson.language, translations]
  );

  const handleSkipQuestion = useCallback(
    (questionId: string) => {
      setSkippedQuestions((prev) => ({ ...prev, [questionId]: true }));
      const curIdx = findSegmentIndex(segmentsRef.current, tRef.current);
      const nextSeg = curIdx >= 0 ? segmentsRef.current[curIdx + 1] : undefined;
      if (nextSeg) {
        seek(nextSeg.start + 0.02);
        setPlaying(true);
      } else {
        setPlaying(false);
      }
    },
    [seek]
  );

  const handleStageScreenClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!started) return;
      // Ignore drags (e.g., orbiting 3D model)
      if (pointerDownPosRef.current) {
        const dx = e.clientX - pointerDownPosRef.current.x;
        const dy = e.clientY - pointerDownPosRef.current.y;
        if (Math.hypot(dx, dy) > 8) return;
      }
      const target = e.target as HTMLElement | null;
      if (
        target?.closest(
          'button, a, input, select, textarea, label, [role="button"], [role="slider"], [data-no-stage-pause]'
        )
      ) {
        return;
      }
      if (playing) {
        setPlaying(false);
        setStageFlash("paused");
      } else if (!holding) {
        setPlaying(true);
        setStageFlash("playing");
      }
      window.setTimeout(() => setStageFlash(null), 650);
    },
    [started, playing, holding]
  );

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

  /* ------------------------------- fullscreen & stage scaling ------------------------------- */
  const frameRef = useRef<HTMLDivElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const videoContainerRef = useRef<HTMLDivElement | null>(null);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [isTheaterFullscreen, setIsTheaterFullscreen] = useState(false);
  const isFullscreen = isNativeFullscreen || isTheaterFullscreen;

  useEffect(() => {
    const syncFs = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      const activeEl = doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
      const nowNative = Boolean(activeEl);
      setIsNativeFullscreen(nowNative);
      if (!nowNative) {
        // When user presses Escape out of native fullscreen, keep everything cleanly synced
      }
    };
    document.addEventListener("fullscreenchange", syncFs);
    document.addEventListener("webkitfullscreenchange", syncFs as EventListener);
    return () => {
      document.removeEventListener("fullscreenchange", syncFs);
      document.removeEventListener("webkitfullscreenchange", syncFs as EventListener);
    };
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const nativeEl = doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;

    if (nativeEl || isTheaterFullscreen) {
      setIsTheaterFullscreen(false);
      if (nativeEl) {
        try {
          if (doc.exitFullscreen) await doc.exitFullscreen();
          else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
        } catch {
          // ignore exit errors
        }
      }
      return;
    }

    const target = videoContainerRef.current ?? rootRef.current;
    if (!target) {
      setIsTheaterFullscreen(true);
      return;
    }

    const fsTarget = target as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
      mozRequestFullScreen?: () => Promise<void> | void;
      msRequestFullscreen?: () => Promise<void> | void;
    };

    try {
      if (fsTarget.requestFullscreen) {
        await fsTarget.requestFullscreen();
      } else if (fsTarget.webkitRequestFullscreen) {
        await fsTarget.webkitRequestFullscreen();
      } else if (fsTarget.mozRequestFullScreen) {
        await fsTarget.mozRequestFullScreen();
      } else if (fsTarget.msRequestFullscreen) {
        await fsTarget.msRequestFullscreen();
      } else {
        setIsTheaterFullscreen(true);
        return;
      }
      // Verify native fullscreen actually engaged; if restricted by embed/browser policy, fall back seamlessly
      window.setTimeout(() => {
        const currentEl = doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
        if (!currentEl) setIsTheaterFullscreen(true);
      }, 120);
    } catch {
      setIsTheaterFullscreen(true);
    }
  }, [isTheaterFullscreen]);

  useEffect(() => {
    const onFsKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "f" || e.key === "F") {
        e.preventDefault();
        void toggleFullscreen();
      } else if (e.key === "Escape" && isTheaterFullscreen) {
        setIsTheaterFullscreen(false);
      }
    };
    window.addEventListener("keydown", onFsKey);
    return () => window.removeEventListener("keydown", onFsKey);
  }, [toggleFullscreen, isTheaterFullscreen]);

  const [frameSize, setFrameSize] = useState({ w: STAGE_W, h: STAGE_H });
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const update = () => {
      if (el.clientWidth > 0 && el.clientHeight > 0) {
        setFrameSize({ w: el.clientWidth, h: el.clientHeight });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener("resize", update);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [isFullscreen, sidebarOpen]);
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
    onSkipQuestion: handleSkipQuestion,
    onRetry: handleRetry,
    onVideoDone: handleVideoDone,
    onVideoProgress: handleVideoProgress,
  };

  // Segment enter/exit transitions (always clearly visible on frame 0)
  const enter = reveal(visualT, 0, 0.42);
  const exit = isGateOpen(active) ? 1 : clamp01((active.duration - localT) / 0.28);
  const segOpacity = Math.min(0.88 + 0.12 * enter, Math.max(0.25, exit));

  const speechProgress = clamp01(localT / Math.max(0.5, active.speechSec));
  const caption = useMemo(() => {
    const timings: WordTiming[] = audio.activeWordTimings;
    if (timings.length > 0) {
      let curIdx = timings.findIndex((w) => localT >= w.start && localT <= w.end + 0.08);
      if (curIdx < 0) {
        curIdx = timings.reduce((acc, w, i) => (localT >= w.start ? i : acc), 0);
      }
      const winSize = 12;
      const startWin = Math.floor(curIdx / winSize) * winSize;
      const slice = timings.slice(startWin, startWin + winSize);
      return {
        words: slice.map((s) => s.word),
        activeIdx: Math.max(0, curIdx - startWin),
      };
    }
    return captionWindow(active.narration, speechProgress);
  }, [audio.activeWordTimings, active.narration, localT, speechProgress]);
  const speakingNow = audio.speaking || tutorSpeaking;
  const sceneTotal = scenes.length;
  const visibleSegments =
    filter === "commands" ? segments.filter((s) => s.kind !== "narration") : segments;
  const commandCount = segments.filter((s) => s.kind !== "narration").length;
  const bgX = 30 + 12 * Math.sin(t / 7);
  const bgY = 35 + 10 * Math.cos(t / 9);
  const stageBg =
    active.visual.kind === "compare"
      ? `radial-gradient(circle at ${bgX}% ${82 - bgY / 2}%, rgba(251, 191, 36, 0.14) 0%, transparent 54%), #F7F6F2`
      : active.visual.kind === "choice"
      ? `radial-gradient(circle at ${bgX}% ${bgY}%, rgba(253, 224, 71, 0.14) 0%, transparent 54%), #F7F6F2`
      : `radial-gradient(circle at ${bgX}% ${bgY}%, rgba(3, 93, 68, 0.065) 0%, transparent 52%), radial-gradient(circle at ${100 - bgX}% ${85 - bgY / 3}%, rgba(245, 158, 11, 0.07) 0%, transparent 48%), #F7F6F2`;

  const handleDirectorEvent = useCallback(
    (ev: DirectorEvent) => {
      if (ev.type === "interrupt_and_ask") {
        setPlaying(false);
        setSidebarOpen(true);
        setRightTab("tutor");
        if (ev.payload.prompt) {
          setStudentActionSummary(ev.payload.prompt);
        }
      } else if (ev.type === "resume_lesson") {
        setRightTab("transcript");
        setPlaying(true);
      } else if (ev.type === "student_interaction") {
        setStudentActionSummary(`${ev.payload.label}: ${ev.payload.detail}`);
      }
    },
    []
  );

  if (learningMode === "practice") {
    return (
      <ProtectedContent className="flex min-h-screen flex-col items-center justify-center bg-[#F4F1EA] p-4 sm:p-8">
        <StudioWorkbookEngine
          lessonTitle={narrationLang === "ml" && lesson.title_ml ? lesson.title_ml : lesson.title}
          language={narrationLang}
          exercises={workbookExercises}
          onExit={() => setLearningMode("video")}
          onSwitchToLesson={() => setLearningMode("video")}
          onComplete={() => {
            void persistProgress(Math.max(0, scenes.length - 1), scenes[scenes.length - 1]?.id);
          }}
        />
      </ProtectedContent>
    );
  }

  return (
    <LessonDirectorProvider onEvent={handleDirectorEvent}>
    <ProtectedContent>
    <div
      ref={rootRef}
      style={blueLightFilter && !isNativeFullscreen ? { filter: "sepia(0.16) saturate(0.92)" } : undefined}
      className="relative flex min-h-screen flex-col bg-[#F7F6F2] text-[#1B1A18] transition-[filter] duration-300 lg:h-screen lg:overflow-hidden"
    >
      {/* Optional Warm Eye-Comfort Blue Light Filter Overlay (windowed mode) */}
      {blueLightFilter && !isNativeFullscreen && (
        <div
          aria-hidden="true"
          data-testid="blue-light-overlay"
          className="pointer-events-none fixed inset-0 z-[120]"
          style={{ backgroundColor: "rgba(255, 178, 72, 0.22)", mixBlendMode: "multiply" }}
        />
      )}

      {/* ---------------------------------- Light Header Bar (Blended to EduX Page Theme) ---------------------------------- */}
      <header className="relative flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E3DC] bg-[#FEFDFB] px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-3">
          {!previewMode && (
            <Link
              href="/student"
              aria-label="Back to dashboard"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#6B6860] hover:bg-[#F4F3F0] hover:text-[#1B1A18]"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
          )}
          <div className="min-w-0">
            <div className="truncate text-[11px] font-medium text-[#6B6860]">
              {narrationLang === "ml" && lesson.title_ml ? lesson.title_ml : lesson.title} ·{" "}
              {narrationLang === "ml" ? `ഭാഗം ${active.sceneIndex + 1} / ${sceneTotal}` : `Scene ${active.sceneIndex + 1} of ${sceneTotal}`}
            </div>
            <h1 className="truncate text-sm font-bold tracking-tight text-[#1B1A18]">
              {tx(scenes[active.sceneIndex]?.title) || lesson.title}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {workbookExercises.length > 0 && (
            <button
              type="button"
              data-testid="switch-workbook-mode-btn"
              onClick={() => {
                setPlaying(false);
                setLearningMode("practice");
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#035D44] bg-[#035D44] px-3 text-xs font-semibold text-white transition hover:bg-[#024936]"
            >
              <FileText className="h-3.5 w-3.5" />
              {narrationLang === "ml" ? "വർക്ക്ബുക്ക്" : "Workbook"} ({workbookExercises.length})
            </button>
          )}
          {isOffline && (
            <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-1 text-[11px] font-semibold text-amber-900">
              <WifiOff className="h-3 w-3" />
              Offline
            </span>
          )}
          <span
            data-testid="class-stars-badge"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 text-xs font-bold text-amber-900"
            title="Stars earned in this interactive class"
          >
            <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
            {completedSceneIds.length +
              Object.values(quizResults).filter((r) => r.correct).length +
              detours.length}
          </span>
          {syncNotice && <span className="text-[11px] text-[#035D44]">{syncNotice}</span>}
          <button
            type="button"
            onClick={() => {
              setFeedbackOpen((o) => !o);
              setFeedbackSent(false);
            }}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E6E3DC] bg-[#F4F3F0] px-3 text-xs font-semibold text-[#1B1A18] transition-colors hover:bg-[#EBE8E1]"
          >
            <MessageSquarePlus className="h-3.5 w-3.5 text-[#035D44]" />
            {narrationLang === "ml" ? "അഭിപ്രായം" : "Feedback"}
          </button>
          <button
            type="button"
            onClick={() => setShowTeacher((s) => !s)}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors ${
              showTeacher
                ? "border-[#035D44] bg-[#E8F2EE] text-[#035D44]"
                : "border-[#E6E3DC] bg-[#FEFDFB] text-[#6B6860] hover:text-[#1B1A18]"
            }`}
          >
            <UserRound className="h-3.5 w-3.5" />
            {narrationLang === "ml" ? "അധ്യാപകൻ" : "Teacher"}
          </button>
          <button
            type="button"
            aria-label="Previous scene"
            disabled={active.sceneIndex === 0}
            onClick={() => void goToScene(active.sceneIndex - 1)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6B6860] hover:bg-[#F4F3F0] hover:text-[#1B1A18] disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          {active.sceneIndex < sceneTotal - 1 ? (
            <button
              type="button"
              data-testid="complete-and-next-scene-btn"
              onClick={() => void goToScene(active.sceneIndex + 1)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6B6860] hover:bg-[#F4F3F0] hover:text-[#1B1A18]"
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
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#035D44] px-3 text-xs font-semibold text-white hover:bg-[#024936]"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {completedSceneIds.includes(scenes[sceneTotal - 1]?.id ?? "") ? "Completed" : "Finish"}
            </button>
          )}
          <button
            type="button"
            aria-label="Toggle sidebar"
            onClick={() => setSidebarOpen((o) => !o)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6B6860] hover:bg-[#F4F3F0] hover:text-[#1B1A18]"
          >
            <PanelRight className="h-4 w-4" />
          </button>
        </div>

        {/* Quick Feedback Popover */}
        {feedbackOpen && (
          <div className="absolute right-4 top-14 z-50 w-72 rounded-xl border border-[#DCE5DF] bg-white p-4 shadow-xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#14241E]">Class Feedback</span>
              <button
                type="button"
                aria-label="Close feedback"
                onClick={() => setFeedbackOpen(false)}
                className="text-[#6B7A72] hover:text-[#14241E]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            {feedbackSent ? (
              <p className="mt-3 text-xs font-medium text-[#057A4B]">
                Thank you! Your feedback helps make this class even better.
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
                  placeholder="Was anything confusing or super fun in this part?"
                  className="w-full rounded-lg border border-[#D4DFD7] bg-[#F7FAF8] p-2 text-xs text-[#14241E] placeholder:text-[#7E8C84] focus:border-[#057A4B] focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  className="w-full rounded-lg bg-[#057A4B] py-1.5 text-xs font-semibold text-white hover:bg-[#04623C]"
                >
                  Send Feedback
                </button>
              </form>
            )}
          </div>
        )}
      </header>

      <div className="flex items-center gap-1.5 overflow-x-auto border-b border-[#E6E3DC] bg-[#F4F3F0]/80 px-4 py-1.5" aria-label="Lesson narrative arc">
        {narrativeArc.map((step) => {
          const isCur = step.sceneIndex === active.sceneIndex;
          const isDone = completedSceneIds.includes(step.sceneId);
          return (
            <button
              key={step.sceneId}
              type="button"
              onClick={() => {
                setStarted(true);
                void goToScene(step.sceneIndex);
              }}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold transition-colors ${
                isCur
                  ? "border-[#035D44] bg-[#E8F2EE] text-[#035D44]"
                  : isDone
                  ? "border-[#C8DDD4] bg-[#FEFDFB] text-[#1D4E3E]"
                  : "border-[#E6E3DC] bg-[#FEFDFB] text-[#6B6860] hover:border-[#035D44] hover:text-[#1B1A18]"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isCur ? "bg-[#035D44]" : isDone ? "bg-emerald-600" : "bg-[#C7C3B9]"
                }`}
              />
              {narrationLang === "ml" ? step.shortLabelMl : step.shortLabelEn}
            </button>
          );
        })}
      </div>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* ------------------------------ Seamless EduX-Blended Video Stage Column (Fullscreen Target) ------------------------------ */}
        <div
          ref={videoContainerRef}
          data-testid="video-stage-container"
          data-fullscreen={isFullscreen ? "true" : "false"}
          style={blueLightFilter && isNativeFullscreen ? { filter: "sepia(0.16) saturate(0.92)" } : undefined}
          className={
            isTheaterFullscreen
              ? "fixed inset-0 z-[100] flex h-screen w-screen flex-col bg-[#F7F6F2]"
              : isNativeFullscreen
              ? "relative flex h-screen w-screen flex-col bg-[#F7F6F2]"
              : "relative flex min-h-0 min-w-0 flex-1 flex-col bg-[#F7F6F2]"
          }
        >
          {/* In-Fullscreen Blue Light Filter Overlay (ensures eye-comfort works inside OS fullscreen too) */}
          {blueLightFilter && isNativeFullscreen && (
            <div
              aria-hidden="true"
              data-testid="blue-light-overlay"
              className="pointer-events-none absolute inset-0 z-[90]"
              style={{ backgroundColor: "rgba(255, 178, 72, 0.22)", mixBlendMode: "multiply" }}
            />
          )}

          {/* Compact floating Exit Fullscreen pill while in Fullscreen mode */}
          {isFullscreen && (
            <div
              data-no-stage-pause="true"
              className="absolute left-4 top-3 z-40 flex items-center gap-2 rounded-full border border-[#E6E3DC] bg-[#FEFDFB]/92 px-3.5 py-1.5 text-xs font-semibold text-[#1B1A18] shadow-sm backdrop-blur-md"
            >
              <span className="max-w-[260px] truncate">{tx(scenes[active.sceneIndex]?.title) || lesson.title}</span>
              <button
                type="button"
                data-testid="exit-fullscreen-pill-btn"
                onClick={() => void toggleFullscreen()}
                className="inline-flex items-center gap-1 rounded-full bg-[#035D44] px-2.5 py-0.5 text-[11px] font-bold text-white hover:bg-[#024936]"
              >
                <Minimize2 className="h-3 w-3" />
                {narrationLang === "ml" ? "പുറത്ത് കടക്കുക" : "Exit Fullscreen"}
              </button>
            </div>
          )}

          <div
            ref={frameRef}
            onPointerDown={(e) => {
              pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
            }}
            onClick={handleStageScreenClick}
            style={{ background: stageBg }}
            className="relative aspect-video w-full overflow-hidden transition-[background] duration-500 lg:aspect-auto lg:flex-1"
          >
            {/* Scaled 1280x720 Seamless HTML Stage (transparent backdrop blends organically into #F7F6F2 page theme) */}
            <div
              data-testid="cinema-stage"
              className="absolute overflow-hidden"
              style={{
                left: stageLeft,
                top: stageTop,
                width: STAGE_W,
                height: STAGE_H,
                transform: `scale(${scale})`,
                transformOrigin: "top left",
                background: "transparent",
              }}
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={active.id}
                  initial={reducedMotion ? { opacity: 1 } : { opacity: 0.4, scale: 0.99 }}
                  animate={{ opacity: segOpacity, scale: reducedMotion ? 1 : 0.985 + 0.015 * enter }}
                  exit={reducedMotion ? { opacity: 1 } : { opacity: 0, scale: 1.01 }}
                  transition={{ duration: reducedMotion ? 0 : 0.3, ease: "easeOut" }}
                  className="absolute inset-0"
                >
                  <StageVisualView ctx={stageCtx} />
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Instant Click-to-Pause Visual Ripple Flash */}
            {stageFlash && (
              <div
                data-testid="stage-pause-flash"
                className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
              >
                <div className="flex items-center gap-2 rounded-full bg-[#14241E]/85 px-5 py-3 text-sm font-bold text-white shadow-xl backdrop-blur-sm">
                  {stageFlash === "paused" ? (
                    <>
                      <Pause className="h-5 w-5" />
                      <span>{narrationLang === "ml" ? "നിർത്തി" : "Paused"}</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-5 w-5 fill-current" />
                      <span>{narrationLang === "ml" ? "തുടരുന്നു" : "Playing"}</span>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Subtle Voice Sync pill aligned to stage box */}
            <div className="pointer-events-none absolute" style={stageBox}>
              {audio.buffering && (
                <div className="absolute bottom-[4%] right-[3%] flex items-center gap-2 rounded-full border border-[#DCE5DF] bg-white/95 px-3.5 py-1.5 text-[11px] font-semibold text-[#14241E] shadow-sm backdrop-blur-sm">
                  <EduxLoader size={16} tone="default" label="Syncing voice" />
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
                data-no-stage-pause="true"
                className="absolute z-20 flex cursor-grab flex-col items-center active:cursor-grabbing"
                style={{ right: 12 + Math.max(0, stageLeft), top: 6 + Math.max(0, stageTop) }}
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
                  onClick={(e) => {
                    e.stopPropagation();
                    setPlaying(false);
                    setSidebarOpen(true);
                    setRightTab("tutor");
                  }}
                  className="relative z-10 -mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-[#057A4B] px-3.5 py-1 text-[11px] font-bold text-white shadow-md transition-transform hover:scale-105 hover:bg-[#04623C]"
                >
                  <Sparkles className="h-3 w-3" />
                  {narrationLang === "ml" ? "ചോദിക്കൂ" : "Ask me"}
                </button>
                <TeacherReactionToast sceneId={active.sceneId} />
              </motion.div>
            )}

            {/* Bright Warm-Blended Start Hero Overlay */}
            {!started && (
              <div
                data-no-stage-pause="true"
                className="absolute inset-0 z-30 flex items-center justify-center bg-[#F7F6F2]/85 p-6 backdrop-blur-[6px]"
              >
                <motion.div
                  initial={{ opacity: 0, y: 12, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.35 }}
                  className="flex max-w-xl flex-col items-center rounded-3xl border border-[#E6E3DC] bg-[#FEFDFB] px-7 py-7 text-center shadow-xl"
                >
                  <div className="mb-3 inline-flex flex-wrap items-center justify-center gap-2">
                    <span className="rounded-full border border-[#C8DDD4] bg-[#E8F2EE] px-3 py-1 text-[11px] font-bold tracking-wide text-[#035D44]">
                      {narrationLang === "ml" ? "സസ്യ ജീവശാസ്ത്രം" : "Plant Biology"} · {lesson.estimated_minutes} min
                    </span>
                  </div>
                  <h2 className="text-xl font-extrabold tracking-tight text-[#1B1A18] sm:text-2xl">
                    {narrationLang === "ml" && lesson.title_ml ? lesson.title_ml : lesson.title}
                  </h2>
                  <p className="mt-2 max-w-md text-xs leading-relaxed text-[#6B6860] sm:text-sm">
                    {lesson.summary}
                  </p>
                  {lesson.learning_objectives.length > 0 && (
                    <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                      {lesson.learning_objectives.slice(0, 3).map((obj, idx) => (
                        <span
                          key={idx}
                          className="rounded-xl border border-[#E6E3DC] bg-[#F4F3F0] px-2.5 py-1 text-[11px] font-medium text-[#3A3832]"
                        >
                          ✦ {obj}
                        </span>
                      ))}
                    </div>
                  )}
                  <button
                    type="button"
                    data-testid="start-lesson-btn"
                    onClick={togglePlay}
                    aria-label="Start lesson"
                    className="mt-6 inline-flex items-center gap-3 rounded-full bg-[#035D44] px-7 py-3.5 text-sm font-extrabold text-white shadow-lg transition-all hover:scale-105 hover:bg-[#024936] active:scale-[0.98]"
                  >
                    <Play className="h-5 w-5 fill-current" />
                    {narrationLang === "ml" ? "ക്ലാസ് തുടങ്ങാം" : "Start Interactive Class"}
                  </button>
                </motion.div>
              </div>
            )}
          </div>

          {/* Warm EduX-Blended Karaoke Captions Strip */}
          {showCaptions && started && caption.words.length > 0 && (
            <div className="flex min-h-[44px] items-center justify-center bg-[#F7F6F2] px-5 pb-2 pt-1 text-center">
              <div className="max-w-3xl rounded-xl border border-[#E6E3DC] bg-[#FEFDFB] px-4 py-1.5 text-[15px] font-semibold leading-snug text-[#1B1A18] shadow-2xs">
                {caption.words.map((w, i) => (
                  <span
                    key={`${w}-${i}`}
                    className={
                      i === caption.activeIdx
                        ? "rounded bg-[#E8F2EE] px-0.5 text-[#035D44]"
                        : i < caption.activeIdx
                        ? "text-[#1B1A18]"
                        : "text-[#6B6860]"
                    }
                  >
                    {w}{" "}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* ------------------------------ Warm Light Transport Bar (+ Blue Light Filter, Instant EN/ML & Fullscreen) ------------------------------ */}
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
              aria-label="Repeat explanation"
              title="Repeat current explanation"
              data-testid="repeat-scene-btn"
              onClick={() => {
                tRef.current = active.start;
                setT(active.start);
                setPlaying(true);
              }}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E6E3DC] bg-[#F4F3F0] text-[#1B1A18] hover:bg-[#EBE8E1]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <span className="shrink-0 font-mono text-[11px] font-semibold text-[#6B6860]">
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
              className="group relative flex h-6 min-w-[120px] flex-1 cursor-pointer items-center"
            >
              <div className="relative h-[6px] w-full rounded-full bg-[#E6E3DC]">
                <div className="h-full rounded-full bg-[#035D44]" style={{ width: `${total ? (t / total) * 100 : 0}%` }} />
                {segments.map((s) =>
                  s.start > 0 ? (
                    <span
                      key={s.id}
                      className={`absolute top-1/2 h-[10px] w-[2px] -translate-y-1/2 rounded-full ${
                        s.gate ? "bg-amber-500" : s.kind === "detour" ? "bg-indigo-500" : "bg-[#B8B4A9]"
                      }`}
                      style={{ left: `${(s.start / total) * 100}%` }}
                    />
                  ) : null
                )}
                <span
                  className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#FEFDFB] bg-[#035D44] shadow"
                  style={{ left: `${total ? (t / total) * 100 : 0}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              aria-label={voiceOn ? "Mute narration" : "Unmute narration"}
              onClick={() => setVoiceOn((v) => !v)}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6E3DC] bg-[#F4F3F0] text-[#1B1A18] hover:bg-[#EBE8E1]"
            >
              {voiceOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>

            <div className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#E6E3DC] bg-[#F4F3F0] px-1.5 text-[11px] font-medium text-[#1B1A18]">
              <span
                className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#035D44]"
                title={`Active TTS: ${audio.activeProvider}`}
              />
              <select
                aria-label="Studio neural voice"
                data-testid="voice-preset-select"
                value={voicePreset}
                onChange={(e) => setVoicePreset(e.target.value)}
                className="max-w-[108px] truncate bg-transparent text-[11px] font-semibold text-[#1B1A18] focus:outline-none"
              >
                {STUDIO_VOICE_OPTIONS.filter((v) => v.lang === narrationLang || v.lang === "both").map(
                  (v) => (
                    <option key={v.id} value={v.id}>
                      {v.shortLabel}
                    </option>
                  )
                )}
              </select>
            </div>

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

            {/* Blue Light Filter Eye-Comfort Toggle */}
            <button
              type="button"
              data-testid="blue-light-filter-btn"
              aria-label="Blue Light Filter"
              aria-pressed={blueLightFilter}
              onClick={() => setBlueLightFilter((b) => !b)}
              title="Toggle warm Blue Light Filter for comfortable reading"
              className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[11px] font-bold transition-colors ${
                blueLightFilter
                  ? "border-amber-500 bg-amber-100 text-amber-950"
                  : "border-[#E6E3DC] bg-[#F4F3F0] text-[#4A4842] hover:border-amber-400 hover:bg-amber-50"
              }`}
            >
              <Sun className={`h-3.5 w-3.5 ${blueLightFilter ? "text-amber-600" : "text-[#5E6D64]"}`} />
              <span>{narrationLang === "ml" ? "ബ്ലൂ ലൈറ്റ്" : "Blue Light"}</span>
            </button>

            <button
              type="button"
              aria-label="Toggle 2D Lite performance mode"
              onClick={() => setAccessibility({ lowPerf3dFallback: !lowPerf3dFallback })}
              className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[11px] font-bold ${
                lowPerf3dFallback
                  ? "border-amber-400 bg-amber-50 text-amber-900"
                  : "border-[#E6E3DC] bg-[#F4F3F0] text-[#4A4842] hover:bg-[#EBE8E1]"
              }`}
              title="Toggle 2D Lite mode for low-RAM devices"
            >
              <Gauge className="h-3 w-3" />
              {lowPerf3dFallback ? "2D Lite" : "3D"}
            </button>

            <button
              type="button"
              aria-label="Toggle captions"
              onClick={() => setShowCaptions((c) => !c)}
              className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[11px] font-bold ${
                showCaptions
                  ? "border-[#1B1A18] bg-[#1B1A18] text-white"
                  : "border-[#E6E3DC] bg-[#F4F3F0] text-[#6B6860]"
              }`}
            >
              <Captions className="h-3.5 w-3.5" />
              CC
            </button>

            {/* Instant 0ms English / Malayalam Toggle Pills */}
            <div
              role="group"
              aria-label="Instant language switch"
              className="inline-flex h-7 items-center rounded-lg border border-[#E6E3DC] bg-[#F4F3F0] p-0.5 text-[11px] font-bold"
            >
              <button
                type="button"
                data-testid="player-lang-en"
                onClick={() => setLanguage("en")}
                className={`inline-flex h-6 items-center gap-1 rounded-md px-2 transition-colors ${
                  uiLanguage === "en" ? "bg-[#035D44] text-white" : "text-[#6B6860] hover:text-[#1B1A18]"
                }`}
              >
                <Globe className="h-3 w-3" />
                EN
              </button>
              <button
                type="button"
                data-testid="player-lang-ml"
                onClick={() => setLanguage("ml")}
                className={`inline-flex h-6 items-center rounded-md px-2 transition-colors ${
                  uiLanguage === "ml" ? "bg-[#035D44] text-white" : "text-[#6B6860] hover:text-[#1B1A18]"
                }`}
              >
                മലയാളം
              </button>
            </div>

            <button
              type="button"
              data-testid="fullscreen-toggle-btn"
              aria-label={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
              aria-pressed={isFullscreen}
              title={isFullscreen ? "Exit Fullscreen (Esc)" : "Fullscreen (F)"}
              onClick={() => void toggleFullscreen()}
              className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
                isFullscreen
                  ? "border-[#035D44] bg-[#035D44] text-white hover:bg-[#024936]"
                  : "border-[#E6E3DC] bg-[#F4F3F0] text-[#1B1A18] hover:bg-[#EBE8E1]"
              }`}
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* ------------------------------ Warm Light Right Rail (Textbook · Script · Sections · AI Teacher) ------------------------------ */}
        {sidebarOpen && !isFullscreen && (
          <aside className="flex min-h-0 w-full shrink-0 flex-col border-t border-[#E6E3DC] bg-[#FEFDFB] lg:w-[395px] xl:w-[415px] lg:border-l lg:border-t-0">
            <div className="grid grid-cols-4 border-b border-[#E6E3DC] bg-[#F4F3F0]/70 text-[11px] font-semibold">
              {(
                [
                  { id: "textbook", label: narrationLang === "ml" ? "പാഠം" : "Textbook", icon: BookOpen },
                  { id: "transcript", label: narrationLang === "ml" ? "വാക്കുകൾ" : "Script", icon: FileText },
                  { id: "classes", label: narrationLang === "ml" ? "ഭാഗങ്ങൾ" : "Sections", icon: ListOrdered },
                  { id: "tutor", label: narrationLang === "ml" ? "അധ്യാപകൻ" : "AI Teacher", icon: MessageSquare },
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
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {rightTab === "textbook" && (() => {
              const curScene = scenes[active.sceneIndex] ?? scenes[0];
              const tb = (curScene?.content as Record<string, unknown> | undefined)?.textbook_card as
                | {
                    concept_title?: string;
                    short_explanation?: string;
                    detailed_explanation?: string;
                    terminology?: Array<{ term: string; definition: string }>;
                    key_takeaway?: string;
                    scale_note?: string;
                    references?: string[];
                  }
                | undefined;
              return (
                <div
                  data-testid="textbook-companion-panel"
                  className="flex-1 space-y-4 overflow-y-auto p-4 text-xs text-[#3A3832]"
                >
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#035D44]">
                      {narrationLang === "ml"
                        ? `ഭാഗം ${active.sceneIndex + 1} / ${scenes.length} · ശാസ്ത്ര കുറിപ്പ്`
                        : `Section ${active.sceneIndex + 1} of ${scenes.length} · Science Notes`}
                    </div>
                    <h3 className="mt-1 text-base font-extrabold leading-snug text-[#1B1A18]">
                      {tx(tb?.concept_title || curScene?.title || lesson.title)}
                    </h3>
                  </div>

                  <div className="rounded-xl border border-[#C8DDD4] bg-[#EFF6F2] p-3.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#035D44]">
                      {narrationLang === "ml" ? "ചുരുക്കത്തിൽ" : "Short Scientific Explanation"}
                    </div>
                    <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#143326]">
                      {tx(tb?.short_explanation || curScene?.learning_objective || lesson.summary)}
                    </p>
                  </div>

                  {tb?.detailed_explanation && (
                    <div className="space-y-1.5">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#6B6860]">
                        {narrationLang === "ml" ? "കൂടുതൽ അറിയാം" : "Detailed Explanation"}
                      </div>
                      <p className="leading-relaxed text-[#4A4842]">{tx(tb.detailed_explanation)}</p>
                    </div>
                  )}

                  {tb?.terminology && tb.terminology.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#6B6860]">
                        {narrationLang === "ml" ? "പ്രധാന പദങ്ങൾ" : "Important Terminology"}
                      </div>
                      <div className="space-y-1.5">
                        {tb.terminology.map((item) => (
                          <div
                            key={item.term}
                            className="rounded-lg border border-[#E6E3DC] bg-[#F7F6F2] px-3 py-2"
                          >
                            <span className="font-bold text-[#035D44]">{item.term}: </span>
                            <span className="text-[#4A4842]">{item.definition}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {tb?.key_takeaway && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
                        {narrationLang === "ml" ? "ഓർത്തിരിക്കേണ്ടത്" : "Key Takeaway"}
                      </div>
                      <p className="mt-1 font-medium leading-relaxed text-amber-950">
                        {tx(tb.key_takeaway)}
                      </p>
                    </div>
                  )}

                  {tb?.scale_note && (
                    <div className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-[11px] leading-snug text-sky-950">
                      <strong>Size Note:</strong> {tb.scale_note}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setRightTab("tutor")}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#035D44] px-3.5 py-2.5 text-xs font-bold text-white transition hover:bg-[#024936]"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    {narrationLang === "ml"
                      ? "AI അധ്യാപകനോട് ചോദിക്കൂ"
                      : "Ask AI Teacher About This"}
                  </button>

                  {tb?.references && tb.references.length > 0 && (
                    <div className="border-t border-[#E5ECE7] pt-3">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#6B7A72]">
                        Verified Biological Sources
                      </div>
                      <ul className="mt-1.5 space-y-1 text-[10.5px] text-[#5E6D64]">
                        {tb.references.map((ref) => (
                          <li key={ref}>• {ref}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })()}

            {rightTab === "tutor" && (
              <div className="min-h-0 flex-1 overflow-y-auto p-3">
                <LiveTutorPanel
                  lessonId={lesson.id}
                  currentSceneId={scenes[active.sceneIndex]?.id}
                  studentActionContext={studentActionSummary}
                  darkTheme={false}
                  onSpeakingChange={setTutorSpeaking}
                />
              </div>
            )}

            {rightTab === "transcript" && (
              <div className="flex min-h-0 flex-1 flex-col">
                <div className="flex items-center justify-between gap-2 border-b border-[#EDF2EE] px-4 py-2.5 text-xs">
                  <div className="flex items-center gap-1 rounded-lg bg-[#F2F6F3] p-0.5">
                    <button
                      type="button"
                      onClick={() => setFilter("everything")}
                      className={`rounded-md px-2.5 py-1 font-semibold ${filter === "everything" ? "bg-white text-[#14241E] shadow-2xs" : "text-[#5E6D64]"}`}
                    >
                      Everything
                    </button>
                    <button
                      type="button"
                      onClick={() => setFilter("commands")}
                      className={`rounded-md px-2.5 py-1 font-semibold ${filter === "commands" ? "bg-white text-[#14241E] shadow-2xs" : "text-[#5E6D64]"}`}
                    >
                      Steps · {commandCount}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFollowing((f) => !f)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold ${
                      following ? "bg-[#057A4B] text-white" : "border border-[#DCE5DF] text-[#5E6D64]"
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${following ? "bg-white" : "bg-[#9BB0A4]"}`} />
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
                          <div className="mb-2 mt-5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#6B7A72]">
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
                              ? "border border-[#BFE0CE] bg-[#ECFDF5] font-semibold text-[#14241E] shadow-2xs"
                              : isPast
                              ? "text-[#3F4A44] hover:bg-[#F5F9F6]"
                              : "text-[#6B7A72] hover:bg-[#F5F9F6] hover:text-[#14241E]"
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
                <div className="rounded-xl border border-[#DCE5DF] bg-[#FAFDFB]">
                  <button
                    type="button"
                    onClick={() => setModuleOpen((o) => !o)}
                    className="flex w-full items-center justify-between px-3.5 py-3 text-left"
                  >
                    <div>
                      <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#057A4B]">
                        CHAPTER SECTIONS
                      </div>
                      <div className="mt-0.5 text-xs font-bold text-[#14241E]">
                        {narrationLang === "ml" && lesson.title_ml ? lesson.title_ml : lesson.title}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[#5E6D64]">
                      <span className="font-mono">{scenes.length}</span>
                      {moduleOpen ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </div>
                  </button>

                  {moduleOpen && (
                    <div className="space-y-1 border-t border-[#E5ECE7] p-2">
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
                                ? "bg-[#ECFDF5] text-[#057A4B]"
                                : "text-[#3F4A44] hover:bg-white"
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span
                                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                                  isCur
                                    ? "bg-[#057A4B] text-white"
                                    : done
                                    ? "bg-emerald-100 text-emerald-700"
                                    : "bg-[#E5ECE7] text-[#5E6D64]"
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
                              <span className="truncate font-semibold">{tx(sc.title)}</span>
                            </div>
                            <span className="shrink-0 font-mono text-[11px] text-[#6B7A72]">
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
    </ProtectedContent>
    </LessonDirectorProvider>
  );
}
