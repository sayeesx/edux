import { describe, expect, it } from "vitest";
import {
  computeExitSeamTransform,
  Easing,
  interpolate,
  spring,
  toFrameIndex,
} from "../remotionPhysics";

describe("remotionPhysics deterministic video engine", () => {
  it("clamps interpolate() at boundaries and handles zero-span ranges safely", () => {
    expect(interpolate(-10, [0, 10], [100, 200])).toBe(100);
    expect(interpolate(25, [0, 10], [100, 200])).toBe(200);
    expect(interpolate(5, [0, 10], [100, 200])).toBe(150);
    expect(interpolate(5, [5, 5], [10, 90])).toBe(90);
    expect(interpolate(Number.NaN, [0, 10], [12, 50])).toBe(12);
  });

  it("supports piecewise multi-stop interpolate() and custom easing", () => {
    expect(interpolate(0.5, [0, 0.5, 1], [0, 100, 50])).toBe(100);
    expect(interpolate(0.75, [0, 0.5, 1], [0, 100, 50])).toBe(75);
    const eased = interpolate(0.5, [0, 1], [0, 1], { easing: Easing.power4In });
    expect(eased).toBeCloseTo(0.0625, 5);
  });

  it("computes deterministic spring() across underdamped, critically damped, and overdamped regimes", () => {
    expect(spring({ frame: -5, fps: 60, from: 10, to: 100 })).toBe(10);
    expect(spring({ frame: 0, fps: 60, from: 10, to: 100 })).toBe(10);
    expect(spring({ frame: 300, fps: 60, from: 10, to: 100 })).toBe(100);

    // Underdamped spring with overshootClamping stays within [0, 1]
    const clampedPeak = spring({
      frame: 14,
      fps: 60,
      config: { mass: 1, stiffness: 260, damping: 10, overshootClamping: true },
    });
    expect(clampedPeak).toBeGreaterThan(0);
    expect(clampedPeak).toBeLessThanOrEqual(1);

    // Critically damped: damping = 2 * sqrt(stiffness * mass)
    const crit = spring({
      frame: 30,
      fps: 60,
      config: { mass: 1, stiffness: 100, damping: 20 },
    });
    expect(crit).toBeGreaterThan(0.9);
    expect(crit).toBeLessThanOrEqual(1);

    // Overdamped
    const over = spring({
      frame: 60,
      fps: 60,
      config: { mass: 1, stiffness: 100, damping: 40 },
    });
    expect(over).toBeGreaterThan(0.8);
    expect(over).toBeLessThanOrEqual(1);
  });

  it("enforces HyperFrames cut-the-curve exit acceleration and Z scale-sign monotonicity", () => {
    // Inactive outside exit window
    const idle = computeExitSeamTransform(1.2, {
      kind: "cut-the-curve-left",
      exitDurationSec: 0.22,
    });
    expect(idle.active).toBe(false);
    expect(idle.x).toBe(0);
    expect(idle.scale).toBe(1);

    // Leftward cut-the-curve accelerates negative X with early opacity fade
    const leftMid = computeExitSeamTransform(0.11, {
      kind: "cut-the-curve-left",
      exitDurationSec: 0.22,
      travelPx: 200,
      peakBlurPx: 8,
    });
    const leftEnd = computeExitSeamTransform(0.0, {
      kind: "cut-the-curve-left",
      exitDurationSec: 0.22,
      travelPx: 200,
      peakBlurPx: 8,
    });
    expect(leftMid.active).toBe(true);
    expect(leftMid.x).toBeLessThan(0);
    expect(leftEnd.x).toBeCloseTo(-200, 4);
    expect(leftEnd.opacity).toBeCloseTo(0.25, 4);
    expect(leftEnd.blurPx).toBeCloseTo(8, 4);

    // Z forward zoom-through: strictly growing scale (d(scale)/dt > 0)
    const zPushStart = computeExitSeamTransform(0.18, {
      kind: "zoom-through",
      exitDurationSec: 0.18,
      peakBlurPx: 14,
    });
    const zPushEnd = computeExitSeamTransform(0, {
      kind: "zoom-through",
      exitDurationSec: 0.18,
      peakBlurPx: 14,
    });
    expect(zPushEnd.scale).toBeGreaterThan(zPushStart.scale);
    expect(zPushEnd.scale).toBeCloseTo(1.2, 4);

    // Z backward inverse-zoom: strictly shrinking scale (d(scale)/dt < 0)
    const zPullEnd = computeExitSeamTransform(0, {
      kind: "inverse-zoom",
      exitDurationSec: 0.2,
      peakBlurPx: 12,
    });
    expect(zPullEnd.scale).toBeCloseTo(0.8, 4);

    // Rack-focus stays 100% opaque until cut per cut-the-curve §5
    const rack = computeExitSeamTransform(0, {
      kind: "rack-focus",
      exitDurationSec: 0.2,
      peakBlurPx: 12,
    });
    expect(rack.opacity).toBe(1);
    expect(rack.blurPx).toBeCloseTo(12, 4);
  });

  it("converts seconds to deterministic non-negative frame indices", () => {
    expect(toFrameIndex(-1, 60)).toBe(0);
    expect(toFrameIndex(0, 60)).toBe(0);
    expect(toFrameIndex(1.5, 60)).toBe(90);
    expect(toFrameIndex(Number.NaN, 60)).toBe(0);
  });
});
