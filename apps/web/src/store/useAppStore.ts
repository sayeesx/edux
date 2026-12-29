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
  highContrast: boolean;
  largeTextMode: boolean;
  lowPerf3dFallback: boolean;
  isOffline: boolean;
  canvasState: CanvasVisualState;
  setUser: (user: AuthenticatedUser | null) => void;
  setLanguage: (lang: LanguageCode) => void;
  setTeacherVoice: (voiceId: string) => void;
  setTeacherPersonality: (personality: TeacherPersonalityId) => void;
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
  highContrast: false,
  largeTextMode: false,
  lowPerf3dFallback: false,
  isOffline: false,
  canvasState: createInitialCanvasState(),
  setUser: (user) =>
    set((prev) => ({
      user,
      // Strictly English-only learning experience
      language: "en",
      teacherVoice: readLocalStorage("edux_teacher_voice", prev.teacherVoice || "af_heart"),
      teacherPersonality: readLocalStorage(
        "edux_teacher_personality",
        prev.teacherPersonality || "warm_mentor"
      ) as TeacherPersonalityId,
      highContrast: user?.student_profile?.high_contrast ?? prev.highContrast,
      largeTextMode: user?.student_profile?.large_text_mode ?? prev.largeTextMode,
      lowPerf3dFallback:
        user?.student_profile?.low_perf_3d_fallback ?? prev.lowPerf3dFallback,
    })),
  setLanguage: () => {
    // Strictly English-only platform
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem("edux_language", "en");
      } catch {
        // ignore storage quota
      }
    }
    set({ language: "en" });
  },
  setTeacherVoice: (teacherVoice) => {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem("edux_teacher_voice", teacherVoice);
      } catch {
        // ignore storage quota
      }
    }
    set({ teacherVoice });
  },
  setTeacherPersonality: (teacherPersonality) => {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem("edux_teacher_personality", teacherPersonality);
      } catch {
        // ignore storage quota
      }
    }
    set({ teacherPersonality });
  },
  setAccessibility: (opts) =>
    set((prev) => ({
      highContrast: opts.highContrast ?? prev.highContrast,
      largeTextMode: opts.largeTextMode ?? prev.largeTextMode,
      lowPerf3dFallback: opts.lowPerf3dFallback ?? prev.lowPerf3dFallback,
    })),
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
