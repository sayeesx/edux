"use client";

import React, { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Check, MessageSquare } from "@/components/ui/EduxIcons";
import type { Lang } from "@/components/cinema/composition";
import { useLessonDirector } from "@/components/cinema/lessonDirector";
import { useReducedMotion } from "@/components/cinema/useReducedMotion";

gsap.registerPlugin(useGSAP);

function conciseTakeaway(text: string): string {
  const first = text.split(/(?<=[.!?])\s+/)[0] ?? text;
  const words = first.split(/\s+/);
  return words.length <= 16 ? first : `${words.slice(0, 16).join(" ")}…`;
}

/**
 * Minimalist @fern-tv Chapter Synthesis frame with HyperFrames §6 Waterfall Entry.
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
  const rootRef = useRef<HTMLDivElement | null>(null);
  const reduced = useReducedMotion();

  useGSAP(
    () => {
      if (reduced) {
        gsap.set("[data-syn]", { opacity: 1, y: 0 });
        return;
      }
      const tl = gsap.timeline();
      tl.set("[data-syn='head']", { opacity: 1, y: 24 }, 0);
      tl.to("[data-syn='head']", { y: 0, duration: 0.2, ease: "power4.out" }, 0);
      const cards = rootRef.current?.querySelectorAll("[data-syn='card']") ?? [];
      cards.forEach((el, i) => {
        const at = 0.08 + i * 0.055;
        tl.set(el, { opacity: 1, y: 38 }, at);
        tl.to(el, { y: 0, duration: 0.16, ease: "power4.out" }, at);
      });
    },
    { scope: rootRef, dependencies: [heading, items.length, reduced], revertOnUpdate: true }
  );

  return (
    <div
      ref={rootRef}
      data-testid="teacher-discussion-scene"
      className="flex h-full flex-col justify-center bg-[#F7F6F2] px-[96px] py-[48px] text-[#1B1A18]"
    >
      <div data-syn="head" className="mb-8 flex items-end justify-between gap-4 opacity-0">
        <div>
          <div className="font-mono text-[11.5px] font-medium text-[#035D44]">
            SYNTHESIS
          </div>
          <h2 className="mt-1.5 text-[42px] font-semibold leading-tight tracking-[-0.03em] text-[#1B1A18]">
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
            data-syn="card"
            className="flex flex-col justify-between rounded-2xl border border-[#E6E3DC] bg-[#FEFDFB] p-6 opacity-0"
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
