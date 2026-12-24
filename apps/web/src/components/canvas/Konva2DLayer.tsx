"use client";

import React, { useEffect, useRef, useState } from "react";
import Konva from "konva";
import type { DrawnShapeItem } from "@edux/visual-engine";

const COLOR_HEX: Record<string, string> = {
  teal: "#0F766E",
  amber: "#D97706",
  emerald: "#15803D",
  blue: "#0284C7",
  rose: "#E11D48",
  slate: "#334155",
};

/**
 * Pure Konva.js 2D interactive canvas layer.
 * Uses Konva.Stage / Konva.Layer directly without react-konva's custom reconciler,
 * guaranteeing zero React 19 reconciler version-mismatch exceptions while supporting
 * draggable shapes, arrows, labels, and freehand sketching.
 */
export default function Konva2DLayer({
  shapes,
  highlightedId,
  onAddUserShape,
}: {
  shapes: DrawnShapeItem[];
  highlightedId: string | null;
  onAddUserShape: (shape: DrawnShapeItem) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<Konva.Stage | null>(null);
  const shapesLayerRef = useRef<Konva.Layer | null>(null);
  const sketchLayerRef = useRef<Konva.Layer | null>(null);
  const isDrawingRef = useRef<boolean>(false);
  const activeLineRef = useRef<Konva.Line | null>(null);
  const toolRef = useRef<"select" | "pen" | "circle" | "rectangle" | "arrow">("select");

  const [tool, setTool] = useState<"select" | "pen" | "circle" | "rectangle" | "arrow">("select");
  const [stageWidth, setStageWidth] = useState<number>(760);

  useEffect(() => {
    toolRef.current = tool;
  }, [tool]);

  // Responsive container width observer
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => {
      const w = Math.max(300, Math.floor(el.clientWidth - 4));
      setStageWidth(w);
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Initialize Konva Stage once
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const stage = new Konva.Stage({
      container: el,
      width: stageWidth,
      height: 380,
    });
    const shapesLayer = new Konva.Layer();
    const sketchLayer = new Konva.Layer();
    stage.add(shapesLayer);
    stage.add(sketchLayer);

    stageRef.current = stage;
    shapesLayerRef.current = shapesLayer;
    sketchLayerRef.current = sketchLayer;

    stage.on("mousedown touchstart", () => {
      const currentTool = toolRef.current;
      const pos = stage.getPointerPosition();
      if (!pos) return;

      if (currentTool === "pen") {
        isDrawingRef.current = true;
        const line = new Konva.Line({
          stroke: "#0F766E",
          strokeWidth: 3,
          globalCompositeOperation: "source-over",
          lineCap: "round",
          lineJoin: "round",
          points: [pos.x, pos.y, pos.x, pos.y],
        });
        sketchLayer.add(line);
        activeLineRef.current = line;
        return;
      }

      if (currentTool === "circle" || currentTool === "rectangle" || currentTool === "arrow") {
        const id = `student-${currentTool}-${Date.now().toString(36)}`;
        onAddUserShape({
          shape_id: id,
          shape_kind: currentTool,
          x: Math.round(pos.x),
          y: Math.round(pos.y),
          width: 115,
          height: 72,
          color:
            currentTool === "circle"
              ? "amber"
              : currentTool === "arrow"
              ? "blue"
              : "teal",
          label: currentTool === "arrow" ? "Flow" : "Concept",
        });
        setTool("select");
      }
    });

    stage.on("mousemove touchmove", (e) => {
      if (!isDrawingRef.current || !activeLineRef.current) return;
      e.evt.preventDefault();
      const pos = stage.getPointerPosition();
      if (!pos) return;
      const newPoints = activeLineRef.current.points().concat([pos.x, pos.y]);
      activeLineRef.current.points(newPoints);
      sketchLayer.batchDraw();
    });

    stage.on("mouseup touchend", () => {
      isDrawingRef.current = false;
      activeLineRef.current = null;
    });

    return () => {
      stage.destroy();
      stageRef.current = null;
      shapesLayerRef.current = null;
      sketchLayerRef.current = null;
    };
  }, [onAddUserShape]);

  // Resize stage smoothly without destroying freehand ink
  useEffect(() => {
    if (stageRef.current) {
      stageRef.current.width(stageWidth);
      stageRef.current.batchDraw();
    }
  }, [stageWidth]);

  // Synchronize validated visual engine shapes into Konva shapesLayer
  useEffect(() => {
    const layer = shapesLayerRef.current;
    if (!layer) return;
    layer.destroyChildren();

    if (shapes.length === 0) {
      const hintGroup = new Konva.Group({ x: Math.max(20, stageWidth / 2 - 190), y: 145 });
      hintGroup.add(
        new Konva.Rect({
          width: Math.min(380, stageWidth - 40),
          height: 76,
          cornerRadius: 12,
          fill: "#F8FAFC",
          stroke: "#CBD5E1",
          strokeWidth: 1.5,
        })
      );
      hintGroup.add(
        new Konva.Text({
          x: 16,
          y: 18,
          width: Math.min(348, stageWidth - 72),
          align: "center",
          text: "2D Teaching Sketchboard — Choose Freehand Pen, + Rectangle, + Circle, or + Arrow above, or ask the AI Tutor to sketch!",
          fontSize: 13,
          lineHeight: 1.35,
          fill: "#334155",
        })
      );
      layer.add(hintGroup);
    } else {
      for (const sh of shapes) {
        const fillHex = COLOR_HEX[sh.color] ?? "#0F766E";
        const isHi = highlightedId === sh.shape_id;
        const group = new Konva.Group({
          x: sh.x,
          y: sh.y,
          draggable: true,
        });

        if (sh.shape_kind === "circle") {
          group.add(
            new Konva.Circle({
              radius: Math.max(24, sh.width / 2),
              fill: `${fillHex}24`,
              stroke: isHi ? "#F59E0B" : fillHex,
              strokeWidth: isHi ? 4 : 2.5,
            })
          );
        } else if (sh.shape_kind === "rectangle") {
          group.add(
            new Konva.Rect({
              width: sh.width,
              height: sh.height,
              cornerRadius: 10,
              fill: `${fillHex}22`,
              stroke: isHi ? "#F59E0B" : fillHex,
              strokeWidth: isHi ? 4 : 2.5,
            })
          );
        } else if (sh.shape_kind === "arrow") {
          group.add(
            new Konva.Arrow({
              points: [0, 0, sh.width, 0],
              pointerLength: 10,
              pointerWidth: 10,
              fill: fillHex,
              stroke: fillHex,
              strokeWidth: 3,
            })
          );
        } else {
          group.add(
            new Konva.Line({
              points:
                sh.shape_kind === "triangle"
                  ? [sh.width / 2, 0, sh.width, sh.height, 0, sh.height]
                  : [0, 0, sh.width, sh.height],
              closed: sh.shape_kind === "triangle",
              fill: `${fillHex}22`,
              stroke: fillHex,
              strokeWidth: 2.5,
            })
          );
        }

        if (sh.label) {
          group.add(
            new Konva.Text({
              x: sh.shape_kind === "circle" ? -34 : 10,
              y: sh.shape_kind === "circle" ? -7 : 12,
              text: sh.label,
              fontSize: 14,
              fontStyle: "bold",
              fill: "#0F172A",
            })
          );
        }

        layer.add(group);
      }
    }

    layer.batchDraw();
  }, [shapes, highlightedId, stageWidth]);

  const clearSketchInk = () => {
    sketchLayerRef.current?.destroyChildren();
    sketchLayerRef.current?.batchDraw();
  };

  return (
    <div className="flex flex-col gap-2" data-testid="konva-2d-layer">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white/90 px-3 py-2 text-xs shadow-sm">
        <span className="font-bold text-slate-700">2D Interactive Sketchboard</span>
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "select", label: "Move / Drag" },
              { id: "pen", label: "Freehand Pen" },
              { id: "rectangle", label: "+ Box" },
              { id: "circle", label: "+ Circle" },
              { id: "arrow", label: "+ Arrow" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTool(t.id)}
              className={`rounded-lg px-2.5 py-1 font-semibold transition-colors ${
                tool === t.id
                  ? "bg-brand text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {t.label}
            </button>
          ))}
          <button
            type="button"
            onClick={clearSketchInk}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-600 hover:bg-slate-50"
          >
            Clear Ink
          </button>
        </div>
      </div>

      <div
        ref={containerRef}
        className="w-full overflow-hidden rounded-xl border-2 border-slate-300/80 bg-[#FCFBF7]"
      />
    </div>
  );
}
