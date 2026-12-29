"use client";

import React from "react";
import { Check, MessageSquare } from "lucide-react";
import type { Lang } from "@/components/cinema/composition";
import { useLessonDirector } from "@/components/cinema/lessonDirector";

function conciseTakeaway(text: string): string {
  const first = text.split(/(?<=[.!?])\s+/)[0] ?? text;
  const words = first.split(/\s+/);
  return words.length <= 16 ? first : `${words.slice(0, 16).join(" ")}…`;
}

/**
 * Minimalist @fern-tv Chapter Synthesis frame — crisp takeaways, zero wall-of-text clutter.
 */
export function TeacherDiscussionScene({
  heading,
  items,
}: {
  heading: string;
  items: string[];
  lang?: Lang;
}) {
  const director = useLessonDirector();

  return (
    <div
      data-testid="teacher-discussion-scene"
      className="flex h-full flex-col justify-center bg-[#F7F6F2] px-[96px] py-[48px] text-[#1B1A18]"
    >
      <div className="mb-8 flex items-end justify-between gap-4">
        <div>
          <div className="font-mono text-[11.5px] font-bold uppercase tracking-[0.22em] text-[#035D44]">
            SYNTHESIS
          </div>
          <h2 className="mt-1.5 text-[42px] font-black leading-tight tracking-[-0.03em] text-[#1B1A18]">
            {heading}
          </h2>
        </div>

        <button
          type="button"
          onClick={() =>
            director?.bus.emit({
              type: "interrupt_and_ask",
              payload: { prompt: "Can you quiz me on the key idea of this section?" },
            })
          }
          className="inline-flex items-center gap-2 rounded-full bg-[#1B1A18] px-5 py-2.5 text-[14px] font-bold text-[#F7F6F2] transition hover:bg-[#035D44]"
        >
          <MessageSquare className="h-4 w-4 text-[#C5E000]" />
          Ask Tutor
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {items.slice(0, 3).map((item, i) => (
          <div
            key={`${item}-${i}`}
            className="flex flex-col justify-between rounded-2xl border border-[#E6E3DC] bg-[#FEFDFB] p-6"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[12px] font-bold tracking-[0.18em] text-[#035D44]">
                0{i + 1}
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#EAF3EE] text-[#035D44]">
                <Check className="h-3.5 w-3.5" />
              </span>
            </div>
            <p className="mt-6 text-[19px] font-bold leading-snug tracking-[-0.015em] text-[#1B1A18]">
              {conciseTakeaway(item)}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
