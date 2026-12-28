import {
  type LessonScene,
  type NarrativeStage,
  type VideoInteractionItem,
  NarrativeStageSchema,
  resolveImmersiveMode,
} from "@edux/schemas";

export const NARRATIVE_ARC_LABELS: Record<
  NarrativeStage,
  { shortEn: string; shortMl: string; fullEn: string }
> = {
  opening_hook: { shortEn: "Hook", shortMl: "തുടക്കം", fullEn: "Opening Hook" },
  problem_intro: { shortEn: "Problem", shortMl: "ചോദ്യം", fullEn: "Problem Introduction" },
  discovery: { shortEn: "Discover", shortMl: "കണ്ടെത്തൽ", fullEn: "Discovery" },
  explanation: { shortEn: "Explain", shortMl: "വിവരണം", fullEn: "Animated Explanation" },
  demonstration: { shortEn: "3D Demo", shortMl: "3D മാതൃക", fullEn: "Demonstration" },
  student_interaction: { shortEn: "Experiment", shortMl: "പരീക്ഷണം", fullEn: "Student Interaction" },
  challenge: { shortEn: "Game", shortMl: "കളി", fullEn: "Challenge" },
  verification: { shortEn: "Verify", shortMl: "പരിശോധന", fullEn: "Knowledge Verification" },
  conclusion: { shortEn: "Wrap-up", shortMl: "സംഗ്രഹം", fullEn: "Conclusion" },
};

export interface NarrativeArcStep {
  sceneId: string;
  sceneIndex: number;
  title: string;
  stage: NarrativeStage;
  shortLabelEn: string;
  shortLabelMl: string;
  immersiveMode: ReturnType<typeof resolveImmersiveMode>;
}

export function buildNarrativeArcSummary(scenes: LessonScene[]): NarrativeArcStep[] {
  const n = scenes.length;
  return scenes.map((scene, idx) => {
    const content = scene.content as Record<string, unknown>;
    const parsedStage = NarrativeStageSchema.safeParse(content?.narrative_stage);
    const immersiveMode = resolveImmersiveMode(scene);

    let stage: NarrativeStage;
    if (parsedStage.success) {
      stage = parsedStage.data;
    } else if (idx === 0) {
      stage = "opening_hook";
    } else if (immersiveMode === "3d_exploration") {
      stage = "demonstration";
    } else if (immersiveMode === "virtual_experiment" || immersiveMode === "interactive_simulation") {
      stage = "student_interaction";
    } else if (immersiveMode === "educational_game") {
      stage = "challenge";
    } else if (immersiveMode === "knowledge_challenge") {
      stage = "verification";
    } else if (immersiveMode === "teacher_discussion" || idx === n - 1) {
      stage = "conclusion";
    } else if (idx === 1) {
      stage = "explanation";
    } else {
      stage = "discovery";
    }

    const labels = NARRATIVE_ARC_LABELS[stage];
    return {
      sceneId: scene.id,
      sceneIndex: idx,
      title: scene.title,
      stage,
      shortLabelEn: labels.shortEn,
      shortLabelMl: labels.shortMl,
      immersiveMode,
    };
  });
}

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
