"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Gamepad2,
  RotateCcw,
  Sparkles,
  Trophy,
} from "@/components/ui/EduxIcons";
import type { LessonQuestion } from "@edux/schemas";
import type { Lang } from "@/components/cinema/composition";
import { emitStudentInteraction, useLessonDirector } from "@/components/cinema/lessonDirector";

interface GameOption {
  id: string;
  label: string;
}

/**
 * Interactive Educational Game scene (sequence builder / puzzle challenge).
 * Connects directly to real server-side evaluation when a `drag_drop` question is attached.
 */
export function EducationalGameScene({
  heading,
  prompt,
  options,
  question,
  lang,
  onSubmitAnswer,
}: {
  heading: string;
  prompt: string;
  options: GameOption[];
  question?: LessonQuestion | null;
  lang: Lang;
  onSubmitAnswer?: (q: LessonQuestion, payload: Record<string, unknown>) => Promise<void>;
}) {
  const director = useLessonDirector();
  const initialItems = useMemo(() => {
    // Deterministic shuffled order so the game is genuinely playable on frame 0
    if (options.length <= 2) return options;
    return [options[1]!, options[3] ?? options[0]!, options[0]!, ...(options[2] ? [options[2]] : []), ...options.slice(4)];
  }, [options]);

  const [order, setOrder] = useState<GameOption[]>(initialItems);
  const [attempts, setAttempts] = useState(0);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ correct: boolean; message: string } | null>(null);

  const moveItem = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= order.length) return;
    setOrder((prev) => {
      const next = [...prev];
      const temp = next[index]!;
      next[index] = next[target]!;
      next[target] = temp;
      return next;
    });
    setStatus(null);
  };

  const resetOrder = () => {
    setOrder(initialItems);
    setStatus(null);
  };

  const checkSequence = async () => {
    setBusy(true);
    setAttempts((a) => a + 1);
    const orderedIds = order.map((o) => o.id);
    try {
      if (question && onSubmitAnswer) {
        await onSubmitAnswer(question, { ordered_ids: orderedIds });
        emitStudentInteraction(director, {
          kind: "game_attempt",
          label: "Sequence Submitted",
          detail: `Submitted order: ${order.map((o) => o.label).join(" → ")}`,
          teacherReaction: "Great effort submitting your sequence! Let's check each step carefully.",
          mood: "encouraging",
        });
      } else {
        setStatus({
          correct: true,
          message: "Sequence logged! Continue to the verification quiz.",
        });
      }
    } catch {
      setStatus({
        correct: false,
        message: "Could not verify right now. Please try again.",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      data-testid="educational-game-scene"
      className="flex h-full flex-col justify-center px-[76px] py-[36px]"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 pr-[150px]">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-amber-300">
            <Gamepad2 className="h-4 w-4" />
            {lang === "ml" ? "പഠന ഗെയിം" : "Interactive challenge"}
          </span>
          <h2 className="mt-1 text-[40px] font-semibold leading-tight tracking-[-0.025em] text-white">
            {heading}
          </h2>
          <p className="mt-1 text-[19px] text-slate-300">{prompt}</p>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-full border border-white/15 bg-white/[0.06] px-4 py-1.5 font-mono text-[13px] font-semibold text-amber-200">
            Attempts: {attempts}
          </span>
          <button
            type="button"
            onClick={resetOrder}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-[13px] font-semibold text-slate-200 hover:bg-white/10"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Shuffle
          </button>
        </div>
      </div>

      {/* Reorderable Game Tiles */}
      <div className="space-y-3">
        {order.map((item, idx) => (
          <motion.div
            key={item.id}
            layout
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className="flex items-center justify-between gap-4 rounded-2xl border border-white/15 bg-[#0E1729]/95 px-5 py-4 text-white shadow-lg"
          >
            <div className="flex items-center gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-500/20 font-mono text-[20px] font-semibold tabular-nums text-teal-300">
                {idx + 1}
              </span>
              <span className="text-[22px] font-bold">{item.label}</span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label={`Move ${item.label} up`}
                disabled={idx === 0}
                onClick={() => moveItem(idx, -1)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-200 hover:bg-teal-500/20 hover:text-white disabled:opacity-25"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label={`Move ${item.label} down`}
                disabled={idx === order.length - 1}
                onClick={() => moveItem(idx, 1)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-200 hover:bg-teal-500/20 hover:text-white disabled:opacity-25"
              >
                <ArrowDown className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          data-testid="submit-game-sequence-btn"
          disabled={busy}
          onClick={() => void checkSequence()}
          className="inline-flex items-center gap-2 rounded-xl bg-[#4CC38A] px-7 py-3.5 text-[18px] font-semibold text-[#0B1612] transition-colors hover:bg-[#5CD198] disabled:opacity-60"
        >
          <Trophy className="h-5 w-5" />
          {busy ? "Checking..." : lang === "ml" ? "ക്രമം പരിശോധിക്കാം" : "Check My Sequence"}
        </button>

        {status ? (
          <div
            className={`inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-[16px] font-bold ${
              status.correct ? "bg-emerald-500/20 text-emerald-200" : "bg-amber-500/20 text-amber-200"
            }`}
          >
            <CheckCircle2 className="h-5 w-5" />
            {status.message}
          </div>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-[15px] text-slate-400">
            <Sparkles className="h-4 w-4 text-teal-300" />
            Use the arrows to arrange the correct journey from start to finish.
          </span>
        )}
      </div>
    </div>
  );
}
