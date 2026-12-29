/**
 * Deterministic Remotion-grade Frame Physics & HyperFrames Velocity-Matched Seam Math.
 *
 * Pure, side-effect-free timing primitives so every video frame, exit ramp, spring slam,
 * and stillness-before-climax beat is 100% deterministic and scrub-reproducible.
 */

export type EasingFn = (t: number) => number;

export const Easing = {
  linear: (t: number): number => t,
  power2In: (t: number): number => t * t,
  power2Out: (t: number): number => 1 - (1 - t) * (1 - t),
  power3In: (t: number): number => t * t * t,
  power3Out: (t: number): number => 1 - Math.pow(1 - t, 3),
  power4In: (t: number): number => t * t * t * t,
  power4Out: (t: number): number => 1 - Math.pow(1 - t, 4),
  expoOut: (t: number): number => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
} as const;

export type ExtrapolateType = "clamp" | "extend";

export interface InterpolateOptions {
  extrapolateLeft?: ExtrapolateType;
  extrapolateRight?: ExtrapolateType;
  easing?: EasingFn;
}

/**
 * Remotion-compatible deterministic `interpolate()` with piecewise linear ranges and easing.
 */
export function interpolate(
  input: number,
  inputRange: readonly number[],
  outputRange: readonly number[],
  options: InterpolateOptions = {}
): number {
  if (
    !Number.isFinite(input) ||
    inputRange.length < 2 ||
    inputRange.length !== outputRange.length
  ) {
    return outputRange[0] ?? 0;
  }

  const {
    extrapolateLeft = "clamp",
    extrapolateRight = "clamp",
    easing = Easing.linear,
  } = options;

  // Find segment index
  let seg = 0;
  for (let i = 1; i < inputRange.length - 1; i++) {
    if (input >= inputRange[i]!) {
      seg = i;
    } else {
      break;
    }
  }

  const inMin = inputRange[seg]!;
  const inMax = inputRange[seg + 1]!;
  const outMin = outputRange[seg]!;
  const outMax = outputRange[seg + 1]!;

  if (inMax === inMin) {
    return input >= inMax ? outMax : outMin;
  }

  let progress = (input - inMin) / (inMax - inMin);

  if (progress < 0 && extrapolateLeft === "clamp") {
    progress = 0;
  } else if (progress > 1 && extrapolateRight === "clamp") {
    progress = 1;
  }

  const eased =
    progress >= 0 && progress <= 1
      ? easing(progress)
      : progress;

  return outMin + eased * (outMax - outMin);
}

export interface SpringConfig {
  mass?: number;
  stiffness?: number;
  damping?: number;
  overshootClamping?: boolean;
}

export interface SpringArgs {
  frame: number;
  fps?: number;
  config?: SpringConfig;
  from?: number;
  to?: number;
}

/**
 * Remotion-compatible deterministic closed-form damped harmonic oscillator `spring()`.
 * Returns `from` for `frame <= 0` and converges cleanly to `to`.
 */
export function spring({
  frame,
  fps = 60,
  config = {},
  from = 0,
  to = 1,
}: SpringArgs): number {
  if (!Number.isFinite(frame) || frame <= 0 || !Number.isFinite(fps) || fps <= 0) {
    return from;
  }

  const mass = Math.max(0.05, config.mass ?? 1);
  const stiffness = Math.max(1, config.stiffness ?? 180);
  const damping = Math.max(0.1, config.damping ?? 20);
  const overshootClamping = config.overshootClamping ?? false;

  const t = frame / fps;
  const omega0 = Math.sqrt(stiffness / mass);
  const zeta = damping / (2 * Math.sqrt(stiffness * mass));

  let displacement: number;
  if (zeta < 1) {
    // Underdamped
    const omegaD = omega0 * Math.sqrt(1 - zeta * zeta);
    const envelope = Math.exp(-zeta * omega0 * t);
    displacement =
      envelope *
      (Math.cos(omegaD * t) + ((zeta * omega0) / omegaD) * Math.sin(omegaD * t));
  } else if (Math.abs(zeta - 1) < 1e-6) {
    // Critically damped
    displacement = Math.exp(-omega0 * t) * (1 + omega0 * t);
  } else {
    // Overdamped
    const s = Math.sqrt(zeta * zeta - 1);
    const r1 = -omega0 * (zeta - s);
    const r2 = -omega0 * (zeta + s);
    const c2 = r1 / (r1 - r2);
    const c1 = 1 - c2;
    displacement = c1 * Math.exp(r1 * t) + c2 * Math.exp(r2 * t);
  }

  let value = 1 - displacement;
  if (overshootClamping) {
    value = Math.max(0, Math.min(1, value));
  }
  if (Math.abs(1 - value) < 1e-4 && t > 0.3) {
    value = 1;
  }

  return from + (to - from) * value;
}

export type ExitSeamKind =
  | "cut-the-curve-left"
  | "cut-the-curve-right"
  | "zoom-through"
  | "inverse-zoom"
  | "rack-focus";

export interface ExitSeamParams {
  kind: ExitSeamKind;
  exitDurationSec: number;
  travelPx?: number;
  peakBlurPx?: number;
  exitScale?: number;
}

export interface ExitSeamTransform {
  active: boolean;
  progress: number;
  x: number;
  scale: number;
  opacity: number;
  blurPx: number;
}

/**
 * Computes the exact HyperFrames `cut-the-curve` outgoing exit acceleration in the
 * final `exitDurationSec` before a cut. Guarantees mid-motion cut velocity and matching
 * Z scale-velocity sign (`d(scale)/dt > 0` for zoom-through, `< 0` for inverse-zoom).
 */
export function computeExitSeamTransform(
  remainingSec: number,
  params: ExitSeamParams
): ExitSeamTransform {
  const dur = params.exitDurationSec;
  if (
    !Number.isFinite(remainingSec) ||
    !Number.isFinite(dur) ||
    dur <= 0 ||
    remainingSec > dur
  ) {
    return { active: false, progress: 0, x: 0, scale: 1, opacity: 1, blurPx: 0 };
  }

  const p = Math.max(0, Math.min(1, 1 - remainingSec / dur));
  const peakBlur = params.peakBlurPx ?? 8;

  if (params.kind === "zoom-through") {
    const targetScale = params.exitScale ?? 1.2;
    const eased = Easing.power3In(p);
    return {
      active: true,
      progress: p,
      x: 0,
      scale: 1 + (targetScale - 1) * eased,
      // Cut-the-curve §1: exit opacity MUST be linear so it doesn't hold near 1 too long
      opacity: 1 - 0.85 * p,
      blurPx: peakBlur * eased,
    };
  }

  if (params.kind === "inverse-zoom") {
    const targetScale = params.exitScale ?? 0.8;
    const eased = Easing.power3In(p);
    return {
      active: true,
      progress: p,
      x: 0,
      scale: 1 + (targetScale - 1) * eased,
      opacity: 1 - 0.85 * p,
      blurPx: peakBlur * eased,
    };
  }

  if (params.kind === "rack-focus") {
    const eased = Easing.power2In(p);
    return {
      active: true,
      progress: p,
      x: 0,
      scale: 1 + 0.04 * eased,
      // Cut-the-curve §5: rack-focus stays fully opaque until the swap frame
      opacity: 1,
      blurPx: peakBlur * eased,
    };
  }

  // Cut-the-curve X-axis (LEFT default / RIGHT reverse)
  const dir = params.kind === "cut-the-curve-right" ? 1 : -1;
  const travel = Math.abs(params.travelPx ?? 180);
  const eased = Easing.power4In(p);
  // Cut-the-curve §3: exit fade completes faster than travel (by ~65% progress -> 0.25)
  const fadeP = Math.min(1, p / 0.65);
  return {
    active: true,
    progress: p,
    x: dir * travel * eased,
    scale: 1,
    opacity: 1 - 0.75 * fadeP,
    blurPx: peakBlur * eased,
  };
}

/**
 * Formats a deterministic 60fps timecode frame counter (Remotion / broadcast style).
 */
export function toFrameIndex(seconds: number, fps = 60): number {
  if (!Number.isFinite(seconds) || seconds < 0 || !Number.isFinite(fps) || fps <= 0) {
    return 0;
  }
  return Math.floor(seconds * fps);
}
