"use client";

import { create } from "zustand";
import type { LanguageCode, UserRole } from "@edux/schemas";
import {
  type CanvasVisualState,
  applyValidatedVisualAction,
  createInitialCanvasState,
} from "@edux/visual-engine";

export type TeacherPersonalityId =
  | "warm_mentor"
  | "lab_scientist"
  | "exam_coach"
  | "naturalist";

export interface TeacherPersonalityOption {
  id: TeacherPersonalityId;
  name: string;
  tagline: string;
  description: string;
  promptStyle: string;
}

export const TEACHER_PERSONALITIES: TeacherPersonalityOption[] = [
  {
    id: "warm_mentor",
    name: "Warm Mentor",
    tagline: "Patient, encouraging, everyday examples",
    description:
      "Explains concepts step by step with calm encouragement and clear analogies before introducing textbook terms.",
    promptStyle:
      "Speak like a warm, patient biology teacher using clear everyday analogies and gentle step-by-step checks.",
  },
  {
    id: "lab_scientist",
    name: "Lab Scientist",
    tagline: "Experimental, evidence-first, curious",
    description:
      "Guides you through observations, hypotheses, and experiments like Priestley, Engelmann, and Calvin.",
    promptStyle:
      "Teach like a hands-on plant physiologist focusing on experimental evidence, observations, and cause-and-effect reasoning.",
  },
  {
    id: "exam_coach",
    name: "Board Exam Coach",
    tagline: "Structured, NCERT-precise, high-yield",
    description:
      "Highlights key NCERT definitions, pathways, equations, and C3 vs C4 distinctions clearly for mastery.",
    promptStyle:
      "Teach with crisp NCERT Class 11 precision, highlighting key terms, exact equations, and common exam misconceptions.",
  },
  {
    id: "naturalist",
    name: "Documentary Naturalist",
    tagline: "Vivid, visual, story-driven biology",
    description:
      "Narrates plant physiology like a nature documentary—connecting sunlight, forests, crops, and living cells.",
    promptStyle:
      "Narrate like a calm science documentary host connecting cellular mechanisms to living plants in nature.",
  },
];

function readLocalStorage(key: string, fallback: string): string {
  if (typeof window === "undefined") return fallback;
  try {
    return window.localStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
}

function readLocalBool(key: string, fallback: boolean): boolean {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === "true" || raw === "1") return true;
    if (raw === "false" || raw === "0") return false;
    return fallback;
  } catch {
    return fallback;
  }
}

function readLocalNum(key: string, fallback: number): number {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const n = Number(raw);
    return Number.isFinite(n) ? n : fallback;
  } catch {
    return fallback;
  }
}

function writeLocalStorage(key: string, value: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // ignore storage quota
  }
}

export interface AuthenticatedUser {
  id: string;
  username: string;
  email?: string | null;
  role: UserRole;
  display_name: string;
  preferred_language: LanguageCode;
  student_profile?: {
    id: string;
    grade: number;
    age_years: number;
    curriculum_id: string | null;
    curriculum_code: "CBSE" | "KERALA_STATE";
    daily_limit_minutes: number;
    microphone_allowed: boolean;
    ai_tutor_allowed: boolean;
    parental_consent_verified: boolean;
    low_perf_3d_fallback: boolean;
    high_contrast: boolean;
    large_text_mode: boolean;
  };
  teacher_profile?: {
    id: string;
    specialization: string;
    is_verified_teacher: boolean;
  };
  parent_profile?: {
    id: string;
    verified_adult: boolean;
    default_daily_limit_minutes: number;
  };
}

interface AppState {
  user: AuthenticatedUser | null;
  language: LanguageCode;
  teacherVoice: string;
  teacherPersonality: TeacherPersonalityId;
  speechSpeed: number;
  narrationVolume: number;
  autoCaptions: boolean;
  highContrast: boolean;
  largeTextMode: boolean;
  lowPerf3dFallback: boolean;
  isOffline: boolean;
  canvasState: CanvasVisualState;
  hydrateClientSettings: () => void;
  setUser: (user: AuthenticatedUser | null) => void;
  setLanguage: (lang: LanguageCode) => void;
  setTeacherVoice: (voiceId: string) => void;
  setTeacherPersonality: (personality: TeacherPersonalityId) => void;
  setSpeechSpeed: (speed: number) => void;
  setNarrationVolume: (vol: number) => void;
  setAutoCaptions: (enabled: boolean) => void;
  setAccessibility: (opts: {
    highContrast?: boolean;
    largeTextMode?: boolean;
    lowPerf3dFallback?: boolean;
  }) => void;
  setIsOffline: (offline: boolean) => void;
  resetCanvasState: () => void;
  setCanvasLayer: (layer: "diagram" | "2d" | "3d") => void;
  dispatchVisualAction: (rawAction: unknown) => { accepted: boolean; error?: string };
  dispatchVisualActions: (rawActions: unknown[]) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  user: null,
  language: "en",
  teacherVoice: readLocalStorage("edux_teacher_voice", "af_heart"),
  teacherPersonality: readLocalStorage(
    "edux_teacher_personality",
    "warm_mentor"
  ) as TeacherPersonalityId,
  speechSpeed: readLocalNum("edux_speech_speed", 1.0),
  narrationVolume: readLocalNum("edux_narration_volume", 0.9),
  autoCaptions: readLocalBool("edux_auto_captions", true),
  highContrast: readLocalBool("edux_high_contrast", false),
  largeTextMode: readLocalBool("edux_large_text", false),
  lowPerf3dFallback: readLocalBool("edux_low_perf_3d", false),
  isOffline: false,
  canvasState: createInitialCanvasState(),
  hydrateClientSettings: () => {
    set({
      teacherVoice: readLocalStorage("edux_teacher_voice", "af_heart"),
      teacherPersonality: readLocalStorage(
        "edux_teacher_personality",
        "warm_mentor"
      ) as TeacherPersonalityId,
      speechSpeed: Math.max(0.75, Math.min(1.4, readLocalNum("edux_speech_speed", 1.0))),
      narrationVolume: Math.max(0, Math.min(1, readLocalNum("edux_narration_volume", 0.9))),
      autoCaptions: readLocalBool("edux_auto_captions", true),
      highContrast: readLocalBool("edux_high_contrast", false),
      largeTextMode: readLocalBool("edux_large_text", false),
      lowPerf3dFallback: readLocalBool("edux_low_perf_3d", false),
    });
  },
  setUser: (user) =>
    set((prev) => ({
      user,
      language: "en",
      teacherVoice: readLocalStorage("edux_teacher_voice", prev.teacherVoice || "af_heart"),
      teacherPersonality: readLocalStorage(
        "edux_teacher_personality",
        prev.teacherPersonality || "warm_mentor"
      ) as TeacherPersonalityId,
      highContrast: readLocalBool(
        "edux_high_contrast",
        user?.student_profile?.high_contrast ?? prev.highContrast
      ),
      largeTextMode: readLocalBool(
        "edux_large_text",
        user?.student_profile?.large_text_mode ?? prev.largeTextMode
      ),
      lowPerf3dFallback: readLocalBool(
        "edux_low_perf_3d",
        user?.student_profile?.low_perf_3d_fallback ?? prev.lowPerf3dFallback
      ),
    })),
  setLanguage: () => {
    writeLocalStorage("edux_language", "en");
    set({ language: "en" });
  },
  setTeacherVoice: (teacherVoice) => {
    writeLocalStorage("edux_teacher_voice", teacherVoice);
    set({ teacherVoice });
  },
  setTeacherPersonality: (teacherPersonality) => {
    writeLocalStorage("edux_teacher_personality", teacherPersonality);
    set({ teacherPersonality });
  },
  setSpeechSpeed: (speed) => {
    const clamped = Math.round(Math.max(0.75, Math.min(1.4, speed)) * 100) / 100;
    writeLocalStorage("edux_speech_speed", String(clamped));
    set({ speechSpeed: clamped });
  },
  setNarrationVolume: (vol) => {
    const clamped = Math.round(Math.max(0, Math.min(1, vol)) * 100) / 100;
    writeLocalStorage("edux_narration_volume", String(clamped));
    set({ narrationVolume: clamped });
  },
  setAutoCaptions: (autoCaptions) => {
    writeLocalStorage("edux_auto_captions", String(autoCaptions));
    set({ autoCaptions });
  },
  setAccessibility: (opts) =>
    set((prev) => {
      const nextHc = opts.highContrast ?? prev.highContrast;
      const nextLt = opts.largeTextMode ?? prev.largeTextMode;
      const nextLp = opts.lowPerf3dFallback ?? prev.lowPerf3dFallback;
      writeLocalStorage("edux_high_contrast", String(nextHc));
      writeLocalStorage("edux_large_text", String(nextLt));
      writeLocalStorage("edux_low_perf_3d", String(nextLp));
      return {
        highContrast: nextHc,
        largeTextMode: nextLt,
        lowPerf3dFallback: nextLp,
      };
    }),
  setIsOffline: (isOffline) => set({ isOffline }),
  resetCanvasState: () => set({ canvasState: createInitialCanvasState() }),
  setCanvasLayer: (layer) =>
    set((prev) => ({
      canvasState: { ...prev.canvasState, activeLayer: layer },
    })),
  dispatchVisualAction: (rawAction) => {
    const { canvasState } = get();
    const res = applyValidatedVisualAction(canvasState, rawAction);
    if (res.accepted) {
      set({ canvasState: res.nextState });
    }
    return { accepted: res.accepted, error: res.error };
  },
  dispatchVisualActions: (rawActions) => {
    let current = get().canvasState;
    for (const act of rawActions) {
      const res = applyValidatedVisualAction(current, act);
      if (res.accepted) {
        current = res.nextState;
      }
    }
    set({ canvasState: current });
  },
}));
