"use client";

import React from "react";
import R3FSceneEngine, { type R3FSceneEngineProps } from "./R3FSceneEngine";

/**
 * Reusable interactive 3D educational scene wrapper powered by Three.js + React Three Fiber + Drei.
 * Supports real Blender GLB models, camera presets, exploded views, hotspots, simulation controls,
 * adaptive quality, and explicit 2D Lite fallback rendering.
 */
export default function Three3DLayer(props: R3FSceneEngineProps) {
  return <R3FSceneEngine {...props} />;
}
