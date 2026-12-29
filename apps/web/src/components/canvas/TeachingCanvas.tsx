"use client";

import React from "react";
import dynamic from "next/dynamic";
import { Box, Layers, PenTool, Lightbulb } from "@/components/ui/EduxIcons";
import { DIAGRAM_LIBRARY, SCENE_3D_LIBRARY } from "@edux/visual-engine";
import type { Approved3DSceneId } from "@edux/schemas";
import { useAppStore } from "@/store/useAppStore";
import { InteractiveDiagramLayer } from "./InteractiveDiagramLayer";
import { FormulaBlock } from "./FormulaBlock";
import { VisualErrorBoundary } from "./VisualErrorBoundary";
import { EduxPageLoader } from "@/components/ui/EduxLoader";

const LazyKonva2DLayer = dynamic(() => import("./Konva2DLayer"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[360px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50">
      <EduxPageLoader size={48} label="Initializing 2D Sketchboard..." />
    </div>
  ),
});

const LazyThree3DLayer = dynamic(() => import("./Three3DLayer"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[380px] items-center justify-center rounded-2xl border border-slate-800 bg-slate-950 text-white">
      <EduxPageLoader size={48} label="Loading Blender PBR 3D Lab..." />
    </div>
  ),
});

const BOTANICAL_3D_IDS = new Set<Approved3DSceneId>([
  "living-plant",
  "plant-water-transport",
  "leaf-cross-section",
  "chloroplast-3d",
  "stomata-closeup",
  "thylakoid-reactions",
]);

const ALL_3D_ASSETS = Object.values(SCENE_3D_LIBRARY).filter((item) =>
  BOTANICAL_3D_IDS.has(item.id)
);

export function TeachingCanvas() {
  const {
    canvasState,
    language,
    setCanvasLayer,
    dispatchVisualAction,
  } = useAppStore();

  const activeDiagram =
    DIAGRAM_LIBRARY[canvasState.activeDiagramId] ?? DIAGRAM_LIBRARY["complete-photosynthesis-journey"];
  const active3DAsset =
    (BOTANICAL_3D_IDS.has(canvasState.active3DAssetId)
      ? SCENE_3D_LIBRARY[canvasState.active3DAssetId]
      : SCENE_3D_LIBRARY["living-plant"]) ?? SCENE_3D_LIBRARY["living-plant"];

  const paramKey = activeDiagram.adjustableParameter?.key;
  const currentParamVal = paramKey
    ? Number(canvasState.parameters[paramKey] ?? activeDiagram.adjustableParameter?.defaultValue ?? 0)
    : undefined;

  const activeLayer = canvasState.activeLayer;

  return (
    <section
      aria-label="Interactive 3D and 2D Teaching Smartboard"
      className="rounded-2xl border border-slate-200/80 bg-[#F7F6F1] p-3.5 shadow-sm"
    >
      {/* Accessible 3-Mode Lab Switcher: 3D Lab · 2D Lab · Sketchboard */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Teaching canvas mode"
          className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200/90 bg-white p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeLayer === "3d"}
            data-testid="tab-3d-lab"
            onClick={() => setCanvasLayer("3d")}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
              activeLayer === "3d"
                ? "bg-slate-900 text-white shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Box className="h-3.5 w-3.5" />
            Interactive 3D Lab
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeLayer === "diagram"}
            data-testid="tab-2d-lab"
            onClick={() => setCanvasLayer("diagram")}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
              activeLayer === "diagram"
                ? "bg-slate-900 text-white shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Interactive 2D Lab
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeLayer === "2d"}
            data-testid="tab-sketchboard"
            onClick={() => setCanvasLayer("2d")}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
              activeLayer === "2d"
                ? "bg-slate-900 text-white shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <PenTool className="h-3.5 w-3.5" />
            2D Sketchboard
          </button>
        </div>

        {activeLayer === "3d" && (
          <select
            aria-label="Select 3D Learning Model"
            data-testid="select-3d-model"
            value={active3DAsset.id}
            onChange={(e) =>
              dispatchVisualAction({
                action: "show_3d_scene",
                asset_id: e.target.value as Approved3DSceneId,
                focus_part: null,
                hidden_parts: [],
                show_labels: true,
              })
            }
            className="h-[34px] rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-800 focus:border-slate-900 focus:outline-none"
          >
            {ALL_3D_ASSETS.map((item) => (
              <option key={item.id} value={item.id}>
                {language === "ml" ? item.titleMl : item.titleEn}
              </option>
            ))}
          </select>
        )}
      </div>

      {canvasState.formula && (
        <div className="mb-3">
          <FormulaBlock
            latex={canvasState.formula.latex}
            label={canvasState.formula.label}
            steps={canvasState.formula.steps}
          />
        </div>
      )}

      {activeLayer === "3d" ? (
        <VisualErrorBoundary
          fallback={
            <InteractiveDiagramLayer
              diagram={DIAGRAM_LIBRARY[active3DAsset.fallbackDiagramId] ?? activeDiagram}
              language={language}
              highlightedTargetId={canvasState.highlightedTargetId}
              annotations={canvasState.annotations}
            />
          }
        >
          <LazyThree3DLayer
            asset={active3DAsset}
            focusPartId={canvasState.focusPartId ?? canvasState.highlightedTargetId}
            initialHiddenParts={canvasState.hiddenParts}
            initialShowLabels={canvasState.show3DLabels}
            language={language}
            onSelectPart={(partId) =>
              dispatchVisualAction({
                action: "highlight_object",
                target_id: partId,
                color: "amber",
                pulse: true,
              })
            }
          />
        </VisualErrorBoundary>
      ) : activeLayer === "diagram" ? (
        <InteractiveDiagramLayer
          diagram={activeDiagram}
          language={language}
          highlightedTargetId={canvasState.highlightedTargetId}
          annotations={canvasState.annotations}
          parameterValue={currentParamVal}
          onParameterChange={(key, value) =>
            dispatchVisualAction({ action: "change_parameter", parameter_key: key, value, unit: "" })
          }
        />
      ) : (
        <VisualErrorBoundary
          fallback={
            <InteractiveDiagramLayer
              diagram={activeDiagram}
              language={language}
              highlightedTargetId={canvasState.highlightedTargetId}
              annotations={canvasState.annotations}
            />
          }
        >
          <LazyKonva2DLayer
            shapes={canvasState.drawnShapes}
            highlightedId={canvasState.highlightedTargetId}
            onAddUserShape={(sh) =>
              dispatchVisualAction({
                action: "draw_shape",
                shape_id: sh.shape_id,
                shape_kind: sh.shape_kind,
                x: sh.x,
                y: sh.y,
                width: sh.width,
                height: sh.height,
                color: sh.color,
                label: sh.label,
              })
            }
          />
        </VisualErrorBoundary>
      )}

      {canvasState.activeHint && (
        <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/90 p-3 text-xs text-amber-950">
          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <div>
            <span className="font-bold">Hint: </span>
            {canvasState.activeHint.text}
          </div>
        </div>
      )}
    </section>
  );
}
