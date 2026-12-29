/**
 * HyperFrames Vector Ledger & Velocity-Matched Seam Engine.
 *
 * Enforces `motion-doctrine`, `cut-the-curve`, and `seam-craft`:
 * - Dominant film current: LEFT (ordinary forward progression).
 * - Z-forward zoom-through (growing scale on both sides): entering deeper into a 3D specimen or spotlight.
 * - Z-backward inverse zoom-through (shrinking scale on both sides): synthesis, payoff, quiz feedback, or recap arrival.
 * - Exact mirrored eases (`power4.in` exit -> `power4.out` entry; `power3.in` exit -> `expo.out` entry).
 * - Zero crossfade dissolves; opaque `#F7F6F2` stage ground guarantees zero white flashes.
 */
import type { Segment } from "./composition";

export type SeamTechnique =
  | "cut_the_curve_left"
  | "cut_the_curve_right"
  | "zoom_through_forward"
  | "inverse_zoom_backward";

export interface SeamSpec {
  technique: SeamTechnique;
  axis: "x" | "z";
  /** Direction sign on the axis: -1 leftward / pull-back, +1 rightward / push-forward. */
  direction: 1 | -1;
  exitDuration: number;
  entryDuration: number;
  exitEase: string;
  entryEase: string;
  travelPx: number;
  blurPx: number;
  exitScale: number;
  entryStartScale: number;
  entryStartOpacity: number;
  reason: string;
}

const DEFAULT_CURRENT_LEFT: SeamSpec = {
  technique: "cut_the_curve_left",
  axis: "x",
  direction: -1,
  exitDuration: 0.24,
  entryDuration: 0.34,
  exitEase: "power4.in",
  entryEase: "power4.out",
  travelPx: 148,
  blurPx: 7,
  exitScale: 1,
  entryStartScale: 1,
  entryStartOpacity: 0.35,
  reason: "Film current (LEFT): neutral forward progress between lesson beats",
};

const REVERSE_RIGHT: SeamSpec = {
  technique: "cut_the_curve_right",
  axis: "x",
  direction: 1,
  exitDuration: 0.24,
  entryDuration: 0.34,
  exitEase: "power4.in",
  entryEase: "power4.out",
  travelPx: -148,
  blurPx: 7,
  exitScale: 1,
  entryStartScale: 1,
  entryStartOpacity: 0.35,
  reason: "User navigated backward against the film current",
};

const ZOOM_THROUGH_FORWARD: SeamSpec = {
  technique: "zoom_through_forward",
  axis: "z",
  direction: 1,
  exitDuration: 0.2,
  entryDuration: 0.44,
  exitEase: "power3.in",
  entryEase: "expo.out",
  travelPx: 0,
  blurPx: 10,
  exitScale: 1.16,
  entryStartScale: 0.84,
  entryStartOpacity: 0.22,
  reason: "Z-forward zoom-through: pushing deeper into a 3D specimen or magnified cutaway",
};

const INVERSE_ZOOM_BACKWARD: SeamSpec = {
  technique: "inverse_zoom_backward",
  axis: "z",
  direction: -1,
  exitDuration: 0.22,
  entryDuration: 0.46,
  exitEase: "power3.in",
  entryEase: "expo.out",
  travelPx: 0,
  blurPx: 9,
  exitScale: 0.86,
  entryStartScale: 1.16,
  entryStartOpacity: 0.22,
  reason: "Z-backward inverse zoom: payoff arrival for synthesis, recap, or quiz feedback",
};

/**
 * Compute the seam vector between two adjacent segments using the HyperFrames Vector Law.
 * Guarantees same axis, same direction, and matched d(scale)/dt sign on both sides of the cut.
 */
export function computeSeamVector(prev: Segment | undefined, next: Segment): SeamSpec {
  if (!prev || prev.id === next.id) {
    return { ...DEFAULT_CURRENT_LEFT, exitDuration: 0, entryDuration: 0.32 };
  }

  // Backward jump (user scrubbed or clicked Previous)
  if (next.start < prev.start - 0.05) {
    return REVERSE_RIGHT;
  }

  const pk = prev.visual.kind;
  const nk = next.visual.kind;

  // Pushing deeper into a 3D specimen, interactive lab, or spotlight detour
  if (
    nk === "spotlight" ||
    (pk === "title" && (nk === "model3d" || nk === "explore")) ||
    (pk === "explore" && nk === "model3d")
  ) {
    return ZOOM_THROUGH_FORWARD;
  }

  // Stepping back out to an arrival / payoff / feedback / synthesis beat
  if (nk === "recap" || nk === "feedback" || (pk === "model3d" && nk === "quiz")) {
    return INVERSE_ZOOM_BACKWARD;
  }

  // Default dominant current (LEFT)
  return DEFAULT_CURRENT_LEFT;
}

/**
 * HyperFrames §7 Nudge Curve ratios (10% ramp-in / 65% linear burst / 25% long tail).
 * Prevents the robotic smack of single-ease `power4.inOut` slides.
 */
export const NUDGE_CURVE = {
  rampRatioDist: 0.1,
  rampRatioTime: 0.2,
  burstRatioDist: 0.65,
  burstRatioTime: 0.18,
  tailRatioDist: 0.25,
  tailRatioTime: 0.62,
} as const;
