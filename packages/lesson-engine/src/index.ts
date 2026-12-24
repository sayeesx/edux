import type { LessonScene, VideoInteractionItem } from "@edux/schemas";

export interface LessonRuntimeState {
  lessonId: string;
  scenes: LessonScene[];
  currentSceneIndex: number;
  completedSceneIds: string[];
  completedVideoInteractionIds: string[];
  savedAnswers: Record<string, unknown>;
  lastVideoPositionMs: number;
}

export function createInitialLessonState(params: {
  lessonId: string;
  scenes: LessonScene[];
  persistedProgress?: {
    current_scene_index?: number;
    completed_scene_ids?: string[];
    completed_video_interaction_ids?: string[];
    saved_answers?: Record<string, unknown>;
    last_video_position_ms?: number;
  } | null;
}): LessonRuntimeState {
  const maxIdx = Math.max(0, params.scenes.length - 1);
  const resumeIndex = Math.min(
    Math.max(0, params.persistedProgress?.current_scene_index ?? 0),
    maxIdx
  );
  return {
    lessonId: params.lessonId,
    scenes: params.scenes,
    currentSceneIndex: resumeIndex,
    completedSceneIds: Array.from(new Set(params.persistedProgress?.completed_scene_ids ?? [])),
    completedVideoInteractionIds: Array.from(
      new Set(params.persistedProgress?.completed_video_interaction_ids ?? [])
    ),
    savedAnswers: { ...(params.persistedProgress?.saved_answers ?? {}) },
    lastVideoPositionMs: params.persistedProgress?.last_video_position_ms ?? 0,
  };
}

export function markSceneCompletedIdempotent(
  state: LessonRuntimeState,
  sceneId: string
): { nextState: LessonRuntimeState; wasNewlyCompleted: boolean } {
  const validIds = new Set(state.scenes.map((s) => s.id));
  if (!validIds.has(sceneId)) {
    return { nextState: state, wasNewlyCompleted: false };
  }
  if (state.completedSceneIds.includes(sceneId)) {
    return { nextState: state, wasNewlyCompleted: false };
  }
  return {
    nextState: {
      ...state,
      completedSceneIds: [...state.completedSceneIds, sceneId],
    },
    wasNewlyCompleted: true,
  };
}

export function navigateScene(
  state: LessonRuntimeState,
  direction: "next" | "prev" | number
): LessonRuntimeState {
  if (state.scenes.length === 0) return state;
  let target = state.currentSceneIndex;
  if (direction === "next") {
    target = Math.min(state.scenes.length - 1, state.currentSceneIndex + 1);
  } else if (direction === "prev") {
    target = Math.max(0, state.currentSceneIndex - 1);
  } else {
    target = Math.min(Math.max(0, direction), state.scenes.length - 1);
  }
  return { ...state, currentSceneIndex: target };
}

export function calculateLessonCompletionPct(state: LessonRuntimeState): number {
  if (state.scenes.length === 0) return 0;
  const validIds = new Set(state.scenes.map((s) => s.id));
  const doneCount = state.completedSceneIds.filter((id) => validIds.has(id)).length;
  return Math.min(100, Math.round((doneCount / state.scenes.length) * 100));
}

/**
 * Single authoritative video playback clock evaluator.
 * Handles seeking, repeated timestamps, pause triggers, and prevents duplicate triggers.
 */
export function evaluateAuthoritativeVideoClock(params: {
  previousClockMs: number;
  currentClockMs: number;
  interactions: VideoInteractionItem[];
  triggeredInCurrentPlaybackSet: Set<string>;
  completedInteractionIds: Set<string>;
}): {
  activeOverlays: VideoInteractionItem[];
  pauseTrigger: VideoInteractionItem | null;
} {
  const {
    previousClockMs,
    currentClockMs,
    interactions,
    triggeredInCurrentPlaybackSet,
    completedInteractionIds,
  } = params;

  // Detect backward seek: allow re-viewing non-completed pause checkpoints if user scrubbed backward prior to timestamp
  const scrubbedBackward = currentClockMs + 250 < previousClockMs;
  if (scrubbedBackward) {
    for (const item of interactions) {
      if (item.timestamp_ms > currentClockMs && !completedInteractionIds.has(item.id)) {
        triggeredInCurrentPlaybackSet.delete(item.id);
      }
    }
  }

  const activeOverlays: VideoInteractionItem[] = [];
  let pauseTrigger: VideoInteractionItem | null = null;

  for (const item of interactions) {
    const windowStart = item.timestamp_ms;
    const windowEnd = item.timestamp_ms + item.duration_ms;

    if (currentClockMs >= windowStart && currentClockMs <= windowEnd) {
      activeOverlays.push(item);
    }

    // Trigger pause once when authoritative clock crosses into [timestamp_ms, timestamp_ms + 800ms]
    const crossedThreshold =
      item.pause_on_trigger &&
      !completedInteractionIds.has(item.id) &&
      !triggeredInCurrentPlaybackSet.has(item.id) &&
      currentClockMs >= windowStart &&
      currentClockMs <= windowStart + Math.max(1200, item.duration_ms);

    if (crossedThreshold && !pauseTrigger) {
      pauseTrigger = item;
    }
  }

  return { activeOverlays, pauseTrigger };
}
