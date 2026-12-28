import { describe, expect, it } from "vitest";
import {
  validateSafeVisualActions,
  validateCinematicSceneConfig,
  resolveImmersiveMode,
  ALL_SCENE_TYPES,
  ALL_QUESTION_TYPES,
  IMMERSIVE_SCENE_MODES,
  NARRATIVE_STAGES,
} from "../index";
import {
  buildNarrativeArcSummary,
  calculateLessonCompletionPct,
  createInitialLessonState,
  evaluateAuthoritativeVideoClock,
  markSceneCompletedIdempotent,
  navigateScene,
} from "../../../lesson-engine/src/index";
import {
  applyValidatedVisualAction,
  createInitialCanvasState,
  SCENE_3D_LIBRARY,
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

  it("supports Logic & Function Machine interactive 2D diagrams and Blender 3D asset", () => {
    const { valid, rejected } = validateSafeVisualActions([
      { action: "show_diagram", diagram_id: "function-machine", title: "Function Machine", visible_layers: [] },
      { action: "show_diagram", diagram_id: "logic-gates", title: "Boolean Logic Gates", visible_layers: [] },
      { action: "show_3d_scene", asset_id: "function-machine-3d", focus_part: "transform_core", hidden_parts: [], show_labels: true },
    ]);
    expect(valid.length).toBe(3);
    expect(rejected.length).toBe(0);

    const res = applyValidatedVisualAction(createInitialCanvasState(), valid[2]);
    expect(res.accepted).toBe(true);
    expect(res.nextState.active3DAssetId).toBe("function-machine-3d");
    expect(res.nextState.focusPartId).toBe("transform_core");
  });

  it("registers Blender PBR .glb asset URLs, licenses, and camera presets for all 15 interactive 3D scenes including 6 botanical Photosynthesis assets", () => {
    const assets = Object.values(SCENE_3D_LIBRARY);
    expect(assets.length).toBe(15);
    const ids = new Set(assets.map((a) => a.id));
    for (const botId of [
      "living-plant",
      "plant-water-transport",
      "leaf-cross-section",
      "chloroplast-3d",
      "stomata-closeup",
      "thylakoid-reactions",
    ]) {
      expect(ids.has(botId as never)).toBe(true);
    }
    for (const asset of assets) {
      expect(asset.glbUrl).toMatch(/^\/models\/[a-z0-9-]+\.glb$/);
      expect(asset.parts.length).toBeGreaterThanOrEqual(3);
      expect(asset.license.length).toBeGreaterThan(3);
      expect(asset.cameraPresets.length).toBeGreaterThanOrEqual(2);
    }
  });

  it("validates all 11 immersive scene modes, 9 narrative stages, and cinematic scene configs", () => {
    expect(IMMERSIVE_SCENE_MODES.length).toBe(11);
    expect(NARRATIVE_STAGES.length).toBe(9);

    const ok = validateCinematicSceneConfig({
      immersive_mode: "3d_exploration",
      narrative_stage: "demonstration",
      atmosphere: "lab_obsidian",
      visual_assets: [
        {
          id: "water-cycle-glb",
          kind: "glb_3d",
          asset_ref: "/models/water-cycle-3d.glb",
          label: "3D Water Cycle",
          fallback_label: "Interactive 2D Water Cycle",
          license: "CC0-1.0 / EduX Original",
        },
      ],
      animation_timeline: [
        { at_sec: 1.2, target: "cloud", effect: "camera_focus", duration_sec: 0.8 },
      ],
      camera_instructions: { preset: "closeup", duration_sec: 1.1 },
      interaction_definitions: [
        { id: "heat", kind: "slider", label: "Solar Heat", parameter_key: "temperature_c", min: 10, max: 45, unit: "°C" },
      ],
      transition_behaviour: { kind: "camera_dolly", duration_ms: 500 },
      accessibility: {
        alt_text: "Interactive 3D watershed showing sun, sea, ridge, and clouds.",
        reduced_motion_summary: "Static labeled view of the water cycle model.",
        keyboard_hints: "Space to play or pause",
        high_contrast_safe: true,
      },
    });
    expect(ok.valid).toBe(true);

    const bad = validateCinematicSceneConfig({
      immersive_mode: "arbitrary_html_hack",
      narrative_stage: "opening_hook",
    });
    expect(bad.valid).toBe(false);

    const arc = buildNarrativeArcSummary([
      { id: "s1", scene_key: "intro", order_index: 0, scene_type: "introduction", title: "Hook", learning_objective: "", narration_text: "", content: {}, teacher_instructions: {}, interactions: [], visual_actions: [] },
      { id: "s2", scene_key: "sim", order_index: 1, scene_type: "simulation", title: "Experiment", learning_objective: "", narration_text: "", content: {}, teacher_instructions: {}, interactions: [], visual_actions: [] },
      { id: "s3", scene_key: "m3d", order_index: 2, scene_type: "interactive_3d", title: "3D Lab", learning_objective: "", narration_text: "", content: {}, teacher_instructions: {}, interactions: [], visual_actions: [] },
      { id: "s4", scene_key: "quiz", order_index: 3, scene_type: "quiz", title: "Verify", learning_objective: "", narration_text: "", content: {}, teacher_instructions: {}, interactions: [], visual_actions: [] },
    ]);
    expect(arc[0]?.stage).toBe("opening_hook");
    expect(arc[1]?.immersiveMode).toBe("virtual_experiment");
    expect(arc[2]?.immersiveMode).toBe("3d_exploration");
    expect(arc[3]?.stage).toBe("verification");
    expect(resolveImmersiveMode({ id: "x", scene_key: "x", order_index: 0, scene_type: "diagram", title: "", learning_objective: "", narration_text: "", content: { immersive_mode: "historical_reconstruction" }, teacher_instructions: {}, interactions: [], visual_actions: [] })).toBe("historical_reconstruction");
  });
});
