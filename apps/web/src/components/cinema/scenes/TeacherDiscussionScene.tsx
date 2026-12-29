"use client";

import React from "react";
import { BookOpen, Check, MessageSquare } from "lucide-react";
import type { Lang } from "@/components/cinema/composition";
import { emitStudentInteraction, useLessonDirector } from "@/components/cinema/lessonDirector";

/**
 * Editorial Chapter Summary & Seminar Discussion scene.
 * Warm archival paper aesthetic matching NCERT textbook plates.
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

  const prompts = [
    "Why does O₂ released in photosynthesis come from water rather than CO₂?",
    "How does Kranz anatomy help C₄ plants like maize avoid photorespiration?",
    "Why is light rarely a limiting factor in nature outside shaded forests?",
  ];

  const openTutorWithPrompt = (prompt: string) => {
    emitStudentInteraction(director, {
      kind: "discussion_prompt",
      label: "Discussion Prompt",
      detail: prompt,
      mood: "curious",
    });
    director?.bus.emit({
      type: "interrupt_and_ask",
      payload: { prompt },
    });
  };

  return (
    <div
      data-testid="teacher-discussion-scene"
      className="flex h-full flex-col justify-center bg-[#F7F6F2] px-[72px] py-[40px] text-[#1B1A18]"
    >
      <div className="mb-6 border-b border-[#E6E3DC] pb-4">
        <span className="inline-flex items-center gap-1.5 text-[13px] font-bold uppercase tracking-[0.14em] text-[#035D44]">
          <BookOpen className="h-4 w-4" />
          Chapter Summary &amp; Seminar Review
        </span>
        <h2 className="mt-1 text-[38px] font-extrabold leading-tight tracking-[-0.02em] text-[#1B1A18]">
          {heading}
        </h2>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-6">
          {items.map((item, i) => (
            <div
              key={`${item}-${i}`}
              className="flex items-start gap-3.5 rounded-xl border border-[#E6E3DC] bg-[#FEFDFB] px-5 py-4 text-[#1B1A18]"
            >
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#EAF3EE] text-[#035D44]">
                <Check className="h-4 w-4" />
              </span>
              <p className="text-[17px] leading-snug text-[#2F3632]">{item}</p>
            </div>
          ))}
        </div>

        <div className="space-y-3 rounded-2xl border border-[#DDD8CE] bg-[#FEFDFB] p-6 lg:col-span-6">
          <div className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-[0.12em] text-[#035D44]">
            <MessageSquare className="h-4 w-4" />
            NCERT Concept Discussion
          </div>
          <p className="text-[15px] text-[#575550]">
            Select any biology question below to discuss it step-by-step with your tutor:
          </p>
          <div className="space-y-2.5 pt-1">
            {prompts.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => openTutorWithPrompt(p)}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#E6E3DC] bg-[#F7F6F2] px-4 py-3 text-left text-[15px] font-semibold text-[#1B1A18] transition-colors hover:border-[#035D44] hover:bg-[#EEF5F0]"
              >
                <span>{p}</span>
                <MessageSquare className="h-4 w-4 shrink-0 text-[#035D44]" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
