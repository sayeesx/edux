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
    <div className="flex h-[440px] items-center justify-center rounded-2xl border border-white/10 bg-[#070B14] text-sm font-semibold text-slate-300">
      Loading Interactive React Three Fiber 3D Lab...
    </div>
  ),
});

/**
 * Full-stage 3D exploration scene powered by React Three Fiber + Drei + Blender PBR GLB assets.
 */
export function R3FExplorationScene({
  heading,
  assetId,
  secondaryAssetId,
  lang,
}: {
  heading: string;
  assetId: Approved3DSceneId;
  secondaryAssetId?: Approved3DSceneId | null;
  lang: Lang;
}) {
  const reduced = useReducedMotion();
  const asset = SCENE_3D_LIBRARY[assetId] ?? SCENE_3D_LIBRARY["water-cycle-3d"];
  const secondary = secondaryAssetId ? SCENE_3D_LIBRARY[secondaryAssetId] ?? null : null;
  const [focusPartId, setFocusPartId] = useState<string | null>(asset.parts[0]?.id ?? null);

  return (
    <div
      data-testid="r3f-exploration-scene"
      className="flex h-full flex-col px-[48px] pt-[24px]"
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-3 pr-[150px]">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.16em] text-[#057A4B]">
            <Box className="h-3.5 w-3.5" />
            Interactive 3D Plant Model · Spin, Zoom &amp; Hide/Show Parts
          </span>
          <h2 className="mt-0.5 text-[28px] font-extrabold tracking-[-0.02em] text-[#14241E]">
            {heading}
          </h2>
        </div>
        <span className="rounded-full border border-[#BFE0CE] bg-[#ECFDF5] px-3.5 py-1 text-[12px] font-bold text-[#057A4B]">
          Drag · Zoom · Eye Icon to Hide/Show
        </span>
      </div>

      <div className="flex-1">
        <LazyThree3D
          asset={asset}
          secondaryAsset={secondary}
          focusPartId={focusPartId}
          language={lang}
          height={405}
          reducedMotion={reduced}
          onSelectPart={(pid) => setFocusPartId(pid)}
        />
      </div>
    </div>
  );
}
