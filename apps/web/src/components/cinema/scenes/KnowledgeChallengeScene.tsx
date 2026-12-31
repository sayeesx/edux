"use client";

import React, { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Lightbulb, SkipForward } from "@/components/ui/EduxIcons";
import type { LessonQuestion } from "@edux/schemas";
import type { Lang, QuizResult } from "@/components/cinema/composition";
import { QuestionCard } from "@/components/assessment/QuestionCard";
import { emitStudentInteraction, useLessonDirector } from "@/components/cinema/lessonDirector";
import { GlossyHomepageShape, ToyJoyVectorEmoji } from "@/components/toy-joy";

/**
 * Light-themed Knowledge Challenge scene with verified grading, hints, and Skip Question button.
 */
export function KnowledgeChallengeScene({
  question,
  result,
  holding,
  lang,
  lessonId,
  onAnswer,
  onQuestionCompleted,
  onSkip,
}: {
  question: LessonQuestion;
  result?: QuizResult;
  holding: boolean;
  lang: Lang;
  lessonId: string;
  onAnswer: (q: LessonQuestion, payload: Record<string, unknown>) => Promise<void>;
  onQuestionCompleted: (q: LessonQuestion, correct: boolean) => void;
  onSkip?: (questionId: string) => void;
}) {
  const director = useLessonDirector();
  const [selected, setSelected] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    if (!result) setSelected("");
  }, [result]);

  const isChoiceType = question.question_type === "mcq" || question.question_type === "true_false";
  const options =
    question.options.length > 0
      ? question.options
      : [
          { id: "true", label: lang === "ml" ? "ശരി" : "True" },
          { id: "false", label: lang === "ml" ? "തെറ്റ്" : "False" },
        ];

  const handleAnswer = async (optId: string) => {
    if (busy || result) return;
    setSelected(optId);
    setBusy(true);
    setError("");
    try {
      await onAnswer(
        question,
        question.question_type === "true_false" ? { value: optId === "true" } : { selected_id: optId }
      );
      emitStudentInteraction(director, {
        kind: "quiz_answer",
        label: "Answered Challenge",
        detail:
          (() => {
            const matched = options.find((o) => o.id === optId) as { id: string; label?: string; text?: string } | undefined;
            return matched?.label ?? matched?.text ?? optId;
          })(),
        mood: "encouraging",
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not check your answer.");
      setSelected("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.div
      data-testid="knowledge-challenge-scene"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="flex h-full flex-col justify-center bg-transparent px-[84px] py-[40px]"
    >
      <div className="mb-3 flex items-center justify-end gap-3 border-b border-[#E6E3DC] pb-3">
        {!result && onSkip && (
          <button
            type="button"
            data-testid="skip-question-btn"
            onClick={() => onSkip(question.id)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E3DC] bg-[#FEFDFB] px-3.5 py-1.5 text-[14px] font-medium text-[#4A4842] transition-colors hover:border-[#1B1A18] hover:bg-[#F4F3F0] hover:text-[#1B1A18]"
          >
            <span>Skip</span>
            <SkipForward className="h-4 w-4" />
          </button>
        )}
      </div>

      <h2 className="mt-2 max-w-[980px] text-[34px] font-semibold leading-[1.2] tracking-[-0.02em] text-[#1B1A18]">
        {question.prompt_text}
      </h2>

      {isChoiceType ? (
        <div className="mt-8 grid grid-cols-2 gap-4">
          {options.map((o, i) => {
            const isSel = selected === o.id;
            const state = result && isSel ? (result.correct ? "right" : "wrong") : isSel ? "pending" : "idle";
            return (
              <motion.button
                key={o.id}
                type="button"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24, delay: i * 0.04, ease: [0.22, 1, 0.36, 1] }}
                whileTap={result || busy ? undefined : { scale: 0.99 }}
                disabled={Boolean(result) || busy}
                onClick={() => void handleAnswer(o.id)}
                className={`flex items-center gap-4 rounded-[20px] border-2 px-6 py-5 text-left text-[20px] font-semibold transition-colors ${
                  state === "right"
                    ? "border-emerald-600 bg-emerald-50 text-[#064E3B]"
                    : state === "wrong"
                    ? "border-amber-500 bg-amber-50 text-amber-950"
                    : state === "pending"
                    ? "border-[#057A4B] bg-[#ECFDF5] text-[#14241E]"
                    : "border-[#DCE5DF] bg-white text-[#14241E] hover:border-[#057A4B] hover:bg-[#F2FAF5]"
                } disabled:cursor-default`}
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#14241E] font-mono text-[18px] font-bold text-white">
                  {String.fromCharCode(65 + i)}
                </span>
                {(() => {
                  const optText = (o.label ?? (o as { text?: string }).text ?? "");
                  const lbl = optText.toLowerCase();
                  if (/\bcuboid\b/.test(lbl)) return <GlossyHomepageShape kind="cuboid" size={44} />;
                  if (/\bcube\b/.test(lbl)) return <GlossyHomepageShape kind="cube" size={44} />;
                  if (/\bcylinder\b/.test(lbl)) return <GlossyHomepageShape kind="cylinder" size={44} />;
                  if (/\bcone\b/.test(lbl)) return <GlossyHomepageShape kind="cone" size={44} />;
                  if (/\bsphere\b/.test(lbl)) return <GlossyHomepageShape kind="sphere" size={44} />;
                  if (/\bdrum\b/.test(lbl)) return <ToyJoyVectorEmoji name="drum" size={38} />;
                  if (/\bglobe\b/.test(lbl)) return <ToyJoyVectorEmoji name="globe" size={38} />;
                  if (/party cap/.test(lbl)) return <ToyJoyVectorEmoji name="party-cap" size={38} />;
                  if (/\bbook\b/.test(lbl)) return <ToyJoyVectorEmoji name="book" size={38} />;
                  return null;
                })()}
                <span className="leading-snug">{o.label ?? (o as { text?: string }).text ?? ""}</span>
              </motion.button>
            );
          })}
        </div>
      ) : (
        <div className="mt-6 w-[860px] rounded-2xl border border-[#DCE5DF] bg-white p-4 text-slate-900" style={{ zoom: 1.2 }}>
          <QuestionCard
            question={question}
            lessonId={lessonId}
            sceneId={question.scene_id ?? undefined}
            onCompleted={(ok) => onQuestionCompleted(question, ok)}
          />
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-4">
        {!result && question.hints.length > 0 && isChoiceType && (
          <button
            type="button"
            onClick={() => setShowHint(true)}
            className="inline-flex items-center gap-2 rounded-2xl border border-[#DCE5DF] bg-white px-5 py-2.5 text-[16px] font-semibold text-[#14241E] hover:border-[#057A4B]"
          >
            <Lightbulb className="h-4 w-4 text-amber-500" />
            {lang === "ml" ? "സൂചന വേണോ?" : "Need a hint?"}
          </button>
        )}
        {showHint && !result && (
          <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-[16px] font-medium text-amber-950">
            {question.hints[0]}
          </p>
        )}
        {error && <p className="text-[17px] font-semibold text-rose-700">{error}</p>}
        {holding && !result && (
          <span className="text-[16px] font-semibold text-[#057A4B]">
            {lang === "ml"
              ? "ഉത്തരം തിരഞ്ഞെടുക്കൂ അല്ലെങ്കിൽ ഒഴിവാക്കൂ"
              : "Pick an answer—or click Skip to continue"}
          </span>
        )}
      </div>
    </motion.div>
  );
}
