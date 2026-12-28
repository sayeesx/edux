"use client";

import React from "react";
import { Check, MessageSquare, Sparkles } from "lucide-react";
import type { Lang } from "@/components/cinema/composition";
import { emitStudentInteraction, useLessonDirector } from "@/components/cinema/lessonDirector";

/**
 * Teacher-Led Discussion & Reflection Conclusion scene.
 * Lets students pick a Socratic reflection prompt and jump straight into the live AI Tutor.
 */
export function TeacherDiscussionScene({
  heading,
  items,
  lang,
}: {
  heading: string;
  items: string[];
  lang: Lang;
}) {
  const director = useLessonDirector();

  const prompts = [
    "Why doesn't Earth ever run out of fresh rainwater?",
    "What would change in the water cycle if the Sun were cooler?",
    "Explain evaporation vs condensation in one real-life example.",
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
      className="flex h-full flex-col justify-center px-[76px] py-[40px]"
    >
      <div className="mb-6 pr-[150px]">
        <span className="inline-flex items-center gap-1.5 text-[13px] font-bold uppercase tracking-[0.16em] text-indigo-300">
          <MessageSquare className="h-4 w-4" />
          {lang === "ml" ? "അധ്യാപക ചർച്ച" : "Teacher-Led Reflection"}
        </span>
        <h2 className="mt-1 text-[42px] font-extrabold leading-tight text-white">
          {heading}
        </h2>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-6">
          {items.map((item, i) => (
            <div
              key={`${item}-${i}`}
              className="flex items-start gap-4 rounded-2xl border border-white/12 bg-[#0E172A]/90 px-5 py-4 text-slate-100"
            >
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
                <Check className="h-4 w-4" />
              </span>
              <p className="text-[19px] leading-snug">{item}</p>
            </div>
          ))}
        </div>

        <div className="space-y-3 rounded-3xl border border-indigo-400/25 bg-indigo-950/35 p-6 lg:col-span-6">
          <div className="flex items-center gap-2 text-[14px] font-bold uppercase tracking-[0.14em] text-indigo-200">
            <Sparkles className="h-4 w-4 text-indigo-300" />
            Discuss Live with AI Teacher
          </div>
          <p className="text-[16px] text-slate-300">
            Tap any question below to open a live voice or text conversation with your tutor:
          </p>
          <div className="space-y-2.5 pt-1">
            {prompts.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => openTutorWithPrompt(p)}
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-white/12 bg-white/[0.06] px-4 py-3.5 text-left text-[17px] font-semibold text-white transition-colors hover:border-indigo-400 hover:bg-indigo-500/25"
              >
                <span>{p}</span>
                <MessageSquare className="h-4 w-4 shrink-0 text-indigo-300" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
