"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import type { Approved3DSceneId } from "@edux/schemas";
import { SCENE_3D_LIBRARY } from "@edux/visual-engine";
import type { Lang } from "@/components/cinema/composition";
import { useReducedMotion } from "@/components/cinema/useReducedMotion";

const LazyThree3D = dynamic(() => import("@/components/canvas/Three3DLayer"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[672px] items-center justify-center rounded-2xl border border-[#E6E3DC] bg-[#F3F2EC] font-mono text-xs font-bold uppercase tracking-[0.18em] text-[#6B6860]">
      Loading 3D Specimen...
    </div>
  ),
});

/**
 * Full-bleed @fern-tv style 3D documentary stage powered by React Three Fiber + Blender PBR GLBs.
 * Zero button clutter — the virtual camera automatically moves across every biological structure
 * in sync with the video timeline and demonstrates its function directly on the 3D model.
 */
export function R3FExplorationScene({
  heading,
  assetId,
  secondaryAssetId,
  timelineTime,
  timelineDuration,
  timelinePlaying = true,
}: {
  heading: string;
  assetId: Approved3DSceneId;
  secondaryAssetId?: Approved3DSceneId | null;
  lang?: Lang;
  timelineTime?: number;
  timelineDuration?: number;
  timelinePlaying?: boolean;
}) {
  const reduced = useReducedMotion();
  const asset = SCENE_3D_LIBRARY[assetId] ?? SCENE_3D_LIBRARY["living-plant"];
  const secondary = secondaryAssetId ? SCENE_3D_LIBRARY[secondaryAssetId] ?? null : null;
  const [focusPartId, setFocusPartId] = useState<string | null>(null);

  return (
    <div
      data-testid="r3f-exploration-scene"
      className="relative flex h-full w-full flex-col px-6 py-5"
    >
      {/* Quiet Editorial Specimen Heading */}
      <div className="pointer-events-none absolute left-10 top-8 z-10 select-none">
        <h2 className="text-[22px] font-semibold leading-tight tracking-[-0.02em] text-[#1B1A18]">
          {heading}
        </h2>
      </div>

      <div className="min-h-0 flex-1">
        <LazyThree3D
          asset={asset}
          secondaryAsset={secondary}
          focusPartId={focusPartId}
          language="en"
          height={680}
          reducedMotion={reduced}
          onSelectPart={(pid) => setFocusPartId(pid)}
          timelineTime={timelineTime}
          timelineDuration={timelineDuration}
          timelinePlaying={timelinePlaying}
        />
      </div>
    </div>
  );
}
