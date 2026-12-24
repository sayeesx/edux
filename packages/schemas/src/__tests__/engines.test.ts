import { describe, expect, it } from "vitest";
import { validateSafeVisualActions, ALL_SCENE_TYPES, ALL_QUESTION_TYPES } from "../index";
import {
  calculateLessonCompletionPct,
  createInitialLessonState,
  evaluateAuthoritativeVideoClock,
  markSceneCompletedIdempotent,
  navigateScene,
} from "../../../lesson-engine/src/index";
import {
  applyValidatedVisualAction,
  createInitialCanvasState,
} from "../../../visual-engine/src/index";

describe("EduX Schemas, Safe Visual Action System, Lesson Engine & Video Clock", () => {
  it("supports all 20 required scene types and 10 question types", () => {
    expect(ALL_SCENE_TYPES.length).toBe(20);
    expect(ALL_QUESTION_TYPES.length).toBe(10);
  });

  it("accepts allowlisted visual actions and strictly rejects arbitrary code or unknown actions", () => {
    const { valid, rejected } = validateSafeVisualActions([
      {
        action: "show_diagram",
        diagram_id: "water-cycle",
        title: "Water Cycle",
        visible_layers: ["sun"],
      },
      {
        action: "show_3d_scene",
        asset_id: "solar-system",
        focus_part: "earth",
        hidden_parts: [],
        show_labels: true,
      },
      {
        action: "eval_js",
        script: "window.location='https://evil.invalid'",
      },
      {
        action: "show_diagram",
        diagram_id: "unapproved-external-model",
        title: "Bad",
      },
    ]);

    expect(valid.length).toBe(2);
    expect(rejected.length).toBe(2);
  });

  it("applies validated actions deterministically to canvas visual state", () => {
    const initial = createInitialCanvasState();
    const res1 = applyValidatedVisualAction(initial, {
      action: "show_3d_scene",
      asset_id: "plant-cell",
      focus_part: "chloroplast",
      hidden_parts: [],
      show_labels: true,
    });
    expect(res1.accepted).toBe(true);
    expect(res1.nextState.activeLayer).toBe("3d");
    expect(res1.nextState.active3DAssetId).toBe("plant-cell");
    expect(res1.nextState.focusPartId).toBe("chloroplast");

    const resReject = applyValidatedVisualAction(res1.nextState, {
      action: "inject_html",
      html: "<script>alert(1)</script>",
    });
    expect(resReject.accepted).toBe(false);
    expect(resReject.nextState.active3DAssetId).toBe("plant-cell");
  });

  it("tracks scene completion idempotently and resumes from saved index", () => {
    const scenes = [
      { id: "s1", scene_key: "k1", order_index: 0, scene_type: "introduction" as const, title: "S1", learning_objective: "", narration_text: "", content: {}, teacher_instructions: {}, interactions: [], visual_actions: [] },
      { id: "s2", scene_key: "k2", order_index: 1, scene_type: "diagram" as const, title: "S2", learning_objective: "", narration_text: "", content: {}, teacher_instructions: {}, interactions: [], visual_actions: [] },
    ];
    let st = createInitialLessonState({
      lessonId: "les-1",
      scenes,
      persistedProgress: { current_scene_index: 1, completed_scene_ids: ["s1"] },
    });
    expect(st.currentSceneIndex).toBe(1);
    expect(calculateLessonCompletionPct(st)).toBe(50);

    // Duplicate completion of s1 must not double-count
    const dup = markSceneCompletedIdempotent(st, "s1");
    expect(dup.wasNewlyCompleted).toBe(false);
    expect(calculateLessonCompletionPct(dup.nextState)).toBe(50);

    const fin = markSceneCompletedIdempotent(st, "s2");
    expect(fin.wasNewlyCompleted).toBe(true);
    expect(calculateLessonCompletionPct(fin.nextState)).toBe(100);

    st = navigateScene(fin.nextState, "prev");
    expect(st.currentSceneIndex).toBe(0);
  });

  it("evaluates authoritative video clock pause triggers without duplicate firing and handles backward seeking", () => {
    const interactions = [
      {
        id: "vi-1",
        media_asset_id: "m1",
        timestamp_ms: 5000,
        duration_ms: 3000,
        pause_on_trigger: true,
        interaction_type: "mcq" as const,
        title: "Quiz at 5s",
        payload: {},
        question_id: "q1",
      },
    ];
    const triggered = new Set<string>();
    const completed = new Set<string>();

    const step1 = evaluateAuthoritativeVideoClock({
      previousClockMs: 4800,
      currentClockMs: 5100,
      interactions,
      triggeredInCurrentPlaybackSet: triggered,
      completedInteractionIds: completed,
    });
    expect(step1.pauseTrigger?.id).toBe("vi-1");
    triggered.add("vi-1");

    // Repeated clock tick at 5200ms must NOT re-trigger pause
    const step2 = evaluateAuthoritativeVideoClock({
      previousClockMs: 5100,
      currentClockMs: 5200,
      interactions,
      triggeredInCurrentPlaybackSet: triggered,
      completedInteractionIds: completed,
    });
    expect(step2.pauseTrigger).toBeNull();

    // Backward seek to 2000ms resets non-completed trigger so crossing 5000ms again pauses properly
    evaluateAuthoritativeVideoClock({
      previousClockMs: 5200,
      currentClockMs: 2000,
      interactions,
      triggeredInCurrentPlaybackSet: triggered,
      completedInteractionIds: completed,
    });
    expect(triggered.has("vi-1")).toBe(false);
  });
});
