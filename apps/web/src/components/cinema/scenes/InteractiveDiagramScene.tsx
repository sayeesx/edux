"use client";

import React from "react";
import type { ApprovedDiagramId } from "@edux/schemas";
import type { Lang, Selectable } from "@/components/cinema/composition";

/**
 * Clean widescreen @fern-tv diagram plate with auto-highlighted structure focus.
 */
export function InteractiveDiagramScene({
  heading,
  selectables,
  focusId,
  renderDiagram,
  onSelect,
}: {
  heading: string;
  diagramId: ApprovedDiagramId;
  selectables: Selectable[];
  focusId: string | null;
  lang: Lang;
  renderDiagram: (activeId: string | null) => React.ReactNode;
  onSelect: (item: Selectable) => void;
}) {
  return (
    <div
      data-testid="interactive-diagram-scene"
      className="flex h-full flex-col px-[52px] py-[28px]"
    >
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="text-[30px] font-black leading-tight tracking-[-0.03em] text-[#1B1A18]">
          {heading}
        </h2>
        <div className="flex flex-wrap items-center gap-1.5">
          {selectables.slice(0, 5).map((s) => {
            const active = focusId === s.id;
            return (
              <button
                key={s.id}
                type="button"
                data-testid={`select-element-${s.id}`}
                onClick={() => onSelect(s)}
                className={`rounded-full border px-3 py-1 text-[12.5px] font-bold transition-colors ${
                  active
                    ? "border-[#1B1A18] bg-[#1B1A18] text-white"
                    : "border-[#E6E3DC] bg-[#FEFDFB] text-[#4A4842] hover:border-[#1B1A18] hover:text-[#1B1A18]"
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-2xl border border-[#E6E3DC] bg-[#FEFDFB] p-3">
        <div className="w-full max-w-[980px]">{renderDiagram(focusId)}</div>
      </div>
    </div>
  );
}
