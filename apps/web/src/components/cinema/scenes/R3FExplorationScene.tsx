"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import { Box } from "lucide-react";
import type { Approved3DSceneId } from "@edux/schemas";
import { SCENE_3D_LIBRARY } from "@edux/visual-engine";
import type { Lang } from "@/components/cinema/composition";
import { useReducedMotion } from "@/components/cinema/useReducedMotion";

const LazyThree3D = dynamic(() => import("@/components/canvas/Three3DLayer"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[425px] items-center justify-center rounded-xl border border-[#E6E3DC] bg-[#F4F3F0] text-sm font-semibold text-[#6B6860]">
      Preparing Interactive 3D Specimen...
    </div>
  ),
});

/**
 * Full-width editorial 3D exploration plate powered by React Three Fiber + Blender PBR GLBs.
 * Auto-rotates and showcases specimen anatomy to the viewer with full orbit, zoom, explode & hide/show controls.
 */
export function R3FExplorationScene({
  heading,
  assetId,
  secondaryAssetId,
}: {
  heading: string;
  assetId: Approved3DSceneId;
  secondaryAssetId?: Approved3DSceneId | null;
  lang?: Lang;
}) {
  const reduced = useReducedMotion();
  const asset = SCENE_3D_LIBRARY[assetId] ?? SCENE_3D_LIBRARY["living-plant"];
  const secondary = secondaryAssetId ? SCENE_3D_LIBRARY[secondaryAssetId] ?? null : null;
  const [focusPartId, setFocusPartId] = useState<string | null>(asset.parts[0]?.id ?? null);

  return (
    <div
      data-testid="r3f-exploration-scene"
      className="flex h-full flex-col px-[44px] pt-[22px]"
    >
      <div className="mb-2.5 flex flex-wrap items-end justify-between gap-3 border-b border-[#E6E3DC] pb-2">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-[0.16em] text-[#035D44]">
            <Box className="h-3.5 w-3.5" />
            3D Specimen Plate · Auto-Rotating Showcase
          </span>
          <h2 className="mt-0.5 text-[26px] font-extrabold tracking-[-0.02em] text-[#1B1A18]">
            {heading}
          </h2>
        </div>
        <span className="text-[12px] font-medium text-[#6B6860]">
          Drag to orbit · Scroll to zoom · Eye icon hides or reveals parts
        </span>
      </div>

      <div className="flex-1">
        <LazyThree3D
          asset={asset}
          secondaryAsset={secondary}
          focusPartId={focusPartId}
          language="en"
          height={420}
          reducedMotion={reduced}
          onSelectPart={(pid) => setFocusPartId(pid)}
        />
      </div>
    </div>
  );
}
