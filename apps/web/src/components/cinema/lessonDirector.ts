"use client";

import React, { createContext, useContext, useMemo, useRef, useState } from "react";

export interface TeacherReactionEvent {
  id: string;
  source: string;
  message: string;
  mood: "curious" | "encouraging" | "celebrating" | "guiding";
  timestamp: number;
}

export interface StudentInteractionEvent {
  id: string;
  kind:
    | "3d_part_select"
    | "3d_camera_preset"
    | "3d_model_switch"
    | "3d_explode"
    | "sim_slider"
    | "experiment_trial"
    | "diagram_hotspot"
    | "game_attempt"
    | "quiz_answer"
    | "discussion_prompt";
  label: string;
  detail: string;
  value?: number | string | boolean;
  teacherReaction?: string;
  mood?: TeacherReactionEvent["mood"];
  timestamp: number;
}

export interface NarrationCueEvent {
  sceneId: string;
  target: string;
  effect: string;
  note?: string;
  atSec: number;
}

export type DirectorEvent =
  | { type: "student_interaction"; payload: StudentInteractionEvent }
  | { type: "narration_cue"; payload: NarrationCueEvent }
  | { type: "ai_visual_action"; payload: Record<string, unknown> }
  | { type: "interrupt_and_ask"; payload: { prompt?: string; contextSummary?: string } }
  | { type: "resume_lesson" };

type DirectorListener = (event: DirectorEvent) => void;

export interface LessonDirectorBus {
  emit: (event: DirectorEvent) => void;
  subscribe: (listener: DirectorListener) => () => void;
  getRecentInteractions: () => StudentInteractionEvent[];
  clearRecentInteractions: () => void;
  buildStudentContextSummary: () => string;
}

export function createLessonDirector(): LessonDirectorBus {
  const listeners = new Set<DirectorListener>();
  let recent: StudentInteractionEvent[] = [];

  return {
    emit(event) {
      if (event.type === "student_interaction") {
        recent = [...recent.slice(-9), event.payload];
      }
      for (const listener of listeners) {
        try {
          listener(event);
        } catch {
          // isolate subscriber errors
        }
      }
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getRecentInteractions() {
      return recent;
    },
    clearRecentInteractions() {
      recent = [];
    },
    buildStudentContextSummary() {
      if (recent.length === 0) return "";
      const lastFew = recent.slice(-4).map((item) => `${item.label}: ${item.detail}`);
      return `Recent student actions on stage -> ${lastFew.join(" | ")}`;
    },
  };
}

interface DirectorContextValue {
  bus: LessonDirectorBus;
  lastReaction: TeacherReactionEvent | null;
  dismissReaction: () => void;
  recentInteractions: StudentInteractionEvent[];
}

const LessonDirectorContext = createContext<DirectorContextValue | null>(null);

export function LessonDirectorProvider({
  children,
  onEvent,
}: {
  children: React.ReactNode;
  onEvent?: (event: DirectorEvent) => void;
}) {
  const busRef = useRef<LessonDirectorBus | null>(null);
  if (!busRef.current) busRef.current = createLessonDirector();
  const bus = busRef.current;

  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  const [lastReaction, setLastReaction] = useState<TeacherReactionEvent | null>(null);
  const [recentInteractions, setRecentInteractions] = useState<StudentInteractionEvent[]>([]);

  const value = useMemo<DirectorContextValue>(
    () => ({
      bus,
      lastReaction,
      dismissReaction: () => setLastReaction(null),
      recentInteractions,
    }),
    [bus, lastReaction, recentInteractions]
  );

  React.useEffect(() => {
    return bus.subscribe((ev) => {
      if (ev.type === "student_interaction") {
        setRecentInteractions(bus.getRecentInteractions());
        if (ev.payload.teacherReaction) {
          setLastReaction({
            id: ev.payload.id,
            source: ev.payload.label,
            message: ev.payload.teacherReaction,
            mood: ev.payload.mood ?? "encouraging",
            timestamp: ev.payload.timestamp,
          });
        }
      }
      onEventRef.current?.(ev);
    });
  }, [bus]);

  return React.createElement(LessonDirectorContext.Provider, { value }, children);
}

export function useLessonDirector(): DirectorContextValue | null {
  return useContext(LessonDirectorContext);
}

export function emitStudentInteraction(
  director: DirectorContextValue | null,
  data: Omit<StudentInteractionEvent, "id" | "timestamp">
): void {
  if (!director) return;
  director.bus.emit({
    type: "student_interaction",
    payload: {
      ...data,
      id: `${data.kind}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
    },
  });
}
