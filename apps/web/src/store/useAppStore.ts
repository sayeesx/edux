"use client";

import { create } from "zustand";
import type { LanguageCode, UserRole } from "@edux/schemas";
import {
  type CanvasVisualState,
  applyValidatedVisualAction,
  createInitialCanvasState,
} from "@edux/visual-engine";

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
  highContrast: boolean;
  largeTextMode: boolean;
  lowPerf3dFallback: boolean;
  isOffline: boolean;
  canvasState: CanvasVisualState;
  setUser: (user: AuthenticatedUser | null) => void;
  setLanguage: (lang: LanguageCode) => void;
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
  highContrast: false,
  largeTextMode: false,
  lowPerf3dFallback: false,
  isOffline: false,
  canvasState: createInitialCanvasState(),
  setUser: (user) =>
    set((prev) => {
      let savedLang: LanguageCode | null = null;
      if (typeof window !== "undefined") {
        const stored = window.localStorage.getItem("edux_language");
        if (stored === "en" || stored === "ml") savedLang = stored;
      }
      return {
        user,
        language: savedLang ?? user?.preferred_language ?? prev.language,
        highContrast: user?.student_profile?.high_contrast ?? prev.highContrast,
        largeTextMode: user?.student_profile?.large_text_mode ?? prev.largeTextMode,
        lowPerf3dFallback:
          user?.student_profile?.low_perf_3d_fallback ?? prev.lowPerf3dFallback,
      };
    }),
  setLanguage: (language) => {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem("edux_language", language);
      } catch {
        // ignore storage quota
      }
    }
    set({ language });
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
