"use client";

import React from "react";
import { ArrowRight, ZoomIn } from "lucide-react";
import type { ApprovedDiagramId } from "@edux/schemas";
import type { Lang, Selectable } from "@/components/cinema/composition";
import { emitStudentInteraction, useLessonDirector } from "@/components/cinema/lessonDirector";

/**
 * Interactive Diagram scene wrapping scientifically accurate textbook plates with
 * synchronized narration spotlights and clickable zoom-in hotspots.
 */
export function InteractiveDiagramScene({
  heading,
  diagramId,
  selectables,
  focusId,
  lang,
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
  const director = useLessonDirector();

  return (
    <div
      data-testid="interactive-diagram-scene"
      className="flex h-full flex-col px-[58px] pt-[36px]"
    >
      <div className="mb-5 flex items-end justify-between gap-4 pr-[150px]">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[13px] font-bold uppercase tracking-[0.16em] text-[#035D44]">
            <ZoomIn className="h-3.5 w-3.5" />
            {lang === "ml" ? "ഇന്ററാക്ടീവ് ചിത്രം" : "Interactive Diagram"}
          </span>
          <h2 className="mt-1 text-[40px] font-extrabold leading-[1.08] tracking-[-0.02em] text-[#1B1A18]">
            {heading}
          </h2>
        </div>
        <span className="shrink-0 rounded-full border border-[#E6E3DC] bg-[#FEFDFB] px-4 py-1.5 text-[14px] font-semibold text-[#1B1A18]">
          {lang === "ml" ? "വിശദാംശങ്ങൾക്ക് തൊടൂ" : "Tap any part to explore"}
        </span>
      </div>

      <div className="flex flex-1 items-start gap-7">
        <div className="w-[790px] shrink-0 overflow-hidden rounded-2xl border border-[#E6E3DC] bg-[#FEFDFB] p-1.5 shadow-sm">
          {renderDiagram(focusId)}
        </div>

        <div className="flex-1 space-y-2.5 pt-2">
          {selectables.slice(0, 6).map((s, idx) => {
            const active = focusId === s.id;
            return (
              <button
                key={s.id}
                type="button"
                data-testid={`select-element-${s.id}`}
                onClick={() => {
                  emitStudentInteraction(director, {
                    kind: "diagram_hotspot",
                    label: s.label,
                    detail: s.detail,
                    teacherReaction: `Good eye! Focusing on ${s.label}: ${s.detail}`,
                    mood: "curious",
                  });
                  onSelect(s);
                }}
                className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-5 py-3.5 text-left transition-all ${
                  active
                    ? "border-[#035D44] bg-[#E8F2EE] text-[#035D44] shadow-2xs"
                    : "border-[#E6E3DC] bg-[#FEFDFB] text-[#1B1A18] hover:border-[#035D44] hover:bg-[#F4F3F0]"
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-[13px] font-bold ${
                      active ? "bg-[#035D44] text-white" : "bg-[#F4F3F0] text-[#1B1A18]"
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span className="truncate text-[18px] font-bold">{s.label}</span>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#035D44]" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
