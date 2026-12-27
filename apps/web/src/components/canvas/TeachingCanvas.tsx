"use client";

import React from "react";
import dynamic from "next/dynamic";
import { Box, Layers, PenTool, Lightbulb } from "lucide-react";
import { DIAGRAM_LIBRARY, SCENE_3D_LIBRARY } from "@edux/visual-engine";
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
    <div className="flex h-[370px] items-center justify-center rounded-xl border border-slate-800 bg-[#070B14]">
      <EduxPageLoader size={48} tone="light" label="Initializing 3D Spatial Lab..." />
    </div>
  ),
});

export function TeachingCanvas() {
  const {
    canvasState,
    language,
    lowPerf3dFallback,
    setAccessibility,
    setCanvasLayer,
    dispatchVisualAction,
  } = useAppStore();

  const activeDiagram =
    DIAGRAM_LIBRARY[canvasState.activeDiagramId] ?? DIAGRAM_LIBRARY["water-cycle"];
  const active3DAsset =
    SCENE_3D_LIBRARY[canvasState.active3DAssetId] ?? SCENE_3D_LIBRARY["water-cycle-3d"];

  const paramKey = activeDiagram.adjustableParameter?.key;
  const currentParamVal = paramKey
    ? Number(canvasState.parameters[paramKey] ?? activeDiagram.adjustableParameter?.defaultValue ?? 0)
    : undefined;

  return (
    <section
      aria-label="Interactive Teaching Canvas"
      className="rounded-2xl border border-slate-200/80 bg-[#F7F6F1] p-3.5 shadow-sm"
    >
      {/* Clean Segmented Mode Switcher */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200/90 bg-white p-1">
          <button
            type="button"
            onClick={() => setCanvasLayer("diagram")}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
              canvasState.activeLayer === "diagram"
                ? "bg-slate-900 text-white shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Interactive Diagram
          </button>
          <button
            type="button"
            onClick={() => setCanvasLayer("2d")}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
              canvasState.activeLayer === "2d"
                ? "bg-slate-900 text-white shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <PenTool className="h-3.5 w-3.5" />
            2D Sketchboard
          </button>
          <button
            type="button"
            onClick={() => setCanvasLayer("3d")}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
              canvasState.activeLayer === "3d"
                ? "bg-slate-900 text-white shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Box className="h-3.5 w-3.5" />
            3D Learning Lab
          </button>
        </div>

        {canvasState.activeLayer === "3d" && (
          <button
            type="button"
            onClick={() => setAccessibility({ lowPerf3dFallback: !lowPerf3dFallback })}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            {lowPerf3dFallback ? "Enable 3D WebGL" : "2D Lite Fallback"}
          </button>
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

      {canvasState.activeLayer === "diagram" && (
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
      )}

      {canvasState.activeLayer === "2d" && (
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

      {canvasState.activeLayer === "3d" &&
        (lowPerf3dFallback ? (
          <div className="space-y-2">
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
              2D Lite mode active for low-memory devices ({active3DAsset.titleEn}).
            </div>
            <InteractiveDiagramLayer
              diagram={DIAGRAM_LIBRARY[active3DAsset.fallbackDiagramId]}
              language={language}
              highlightedTargetId={canvasState.highlightedTargetId}
              annotations={canvasState.annotations}
            />
          </div>
        ) : (
          <VisualErrorBoundary
            fallback={
              <InteractiveDiagramLayer
                diagram={DIAGRAM_LIBRARY[active3DAsset.fallbackDiagramId]}
                language={language}
                highlightedTargetId={canvasState.highlightedTargetId}
                annotations={canvasState.annotations}
              />
            }
          >
            <LazyThree3DLayer
              asset={active3DAsset}
              focusPartId={canvasState.focusPartId}
              initialHiddenParts={canvasState.hiddenParts}
              initialShowLabels={canvasState.show3DLabels}
              language={language}
            />
          </VisualErrorBoundary>
        ))}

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
