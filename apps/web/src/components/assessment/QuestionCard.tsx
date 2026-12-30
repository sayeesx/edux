"use client";

import React, { useRef, useState } from "react";
import { CheckCircle2, HelpCircle, Mic, MicOff, XCircle, ArrowUp, ArrowDown } from "@/components/ui/EduxIcons";
import type { LessonQuestion } from "@edux/schemas";
import { apiFetch } from "@/lib/api";
import { Badge, Button, Card } from "@/components/ui/Primitives";

interface SubmitResult {
  attempt_id: string;
  is_correct: boolean;
  score_awarded: number;
  max_points: number;
  attempt_number: number;
  feedback_text: string;
  next_hint: string | null;
  learning_state: {
    concept_tag: string;
    mastery_status: string;
    evidence_accuracy_pct: number;
  };
}

export function QuestionCard({
  question,
  lessonId,
  sceneId,
  videoInteractionId,
  onCompleted,
}: {
  question: LessonQuestion;
  lessonId?: string;
  sceneId?: string;
  videoInteractionId?: string;
  onCompleted?: (isCorrect: boolean) => void;
}) {
  const startedAtRef = useRef<number>(Date.now());
  const [selectedId, setSelectedId] = useState<string>("");
  const [multiIds, setMultiIds] = useState<string[]>([]);
  const [textVal, setTextVal] = useState<string>("");
  const [orderedIds, setOrderedIds] = useState<string[]>(() =>
    question.options.map((o) => o.id)
  );
  const [pairs, setPairs] = useState<Record<string, string>>({});
  const [hintsShown, setHintsShown] = useState<number>(0);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [listening, setListening] = useState<boolean>(false);

  const moveDragItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= orderedIds.length) return;
    const copy = [...orderedIds];
    const tmp = copy[idx]!;
    copy[idx] = copy[target]!;
    copy[target] = tmp;
    setOrderedIds(copy);
  };

  const captureSpokenAnswer = () => {
    const SpeechRec =
      typeof window !== "undefined"
        ? ((window as unknown as Record<string, unknown>).SpeechRecognition ??
            (window as unknown as Record<string, unknown>).webkitSpeechRecognition)
        : null;
    if (!SpeechRec) {
      setErrorMsg("Browser speech recognition unavailable on this device—type your spoken answer below.");
      return;
    }
    const rec = new (SpeechRec as new () => {
      lang: string;
      interimResults: boolean;
      onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
    })();
    rec.lang = question.language === "ml" ? "ml-IN" : "en-IN";
    rec.interimResults = false;
    setListening(true);
    rec.onresult = (ev) => {
      const transcript = ev.results[0]?.[0]?.transcript ?? "";
      if (transcript) setTextVal(transcript);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  };

  const buildSubmissionPayload = (): Record<string, unknown> => {
    switch (question.question_type) {
      case "mcq":
        return { selected_id: selectedId };
      case "multi_select":
        return { selected_ids: multiIds };
      case "true_false":
        return { value: selectedId === "true" };
      case "numerical":
        return { value: Number(textVal) };
      case "short_answer":
      case "spoken_answer":
        return { text: textVal };
      case "drag_drop":
        return { ordered_ids: orderedIds };
      case "matching":
      case "label_diagram":
        return { pairs };
      case "interactive_problem":
        return { target_state: { value: textVal } };
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg("");
    try {
      const elapsed = Math.max(200, Date.now() - startedAtRef.current);
      const res = await apiFetch<SubmitResult>("/api/v1/assessments/submit", {
        method: "POST",
        body: JSON.stringify({
          question_id: question.id,
          lesson_id: lessonId ?? null,
          scene_id: sceneId ?? null,
          video_interaction_id: videoInteractionId ?? null,
          submitted_answer: buildSubmissionPayload(),
          hints_used: hintsShown,
          response_time_ms: elapsed,
        }),
      });
      setResult(res);
      onCompleted?.(res.is_correct);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not check answer.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="border-2 border-slate-300 bg-white">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge tone="teal">{question.concept_tag.replace(/_/g, " ")}</Badge>
          <span className="text-xs font-semibold text-slate-500">
            {question.points} pts • {question.question_type.replace(/_/g, " ")}
          </span>
        </div>

        <p className="text-base font-bold leading-snug text-slate-900">
          {question.prompt_text}
        </p>

        {/* MCQ & True/False */}
        {(question.question_type === "mcq" || question.question_type === "true_false") && (
          <div className="grid gap-2">
            {(question.options.length > 0
              ? question.options
              : [
                  { id: "true", label: "True" },
                  { id: "false", label: "False" },
                ]
            ).map((opt) => (
              <label
                key={opt.id}
                className={`flex min-h-[46px] cursor-pointer items-center gap-3 rounded-lg border-2 px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  selectedId === opt.id
                    ? "border-brand bg-teal-50 text-slate-900"
                    : "border-slate-200 bg-slate-50/60 hover:border-slate-300"
                }`}
              >
                <input
                  type="radio"
                  name={`q-${question.id}`}
                  value={opt.id}
                  checked={selectedId === opt.id}
                  onChange={() => setSelectedId(opt.id)}
                  className="h-4 w-4 accent-brand"
                />
                <span>{(opt as { label?: string; text?: string }).label || (opt as { text?: string }).text || opt.id}</span>
              </label>
            ))}
          </div>
        )}

        {/* Multi-Select */}
        {question.question_type === "multi_select" && (
          <div className="grid gap-2">
            {question.options.map((opt) => {
              const checked = multiIds.includes(opt.id);
              return (
                <label
                  key={opt.id}
                  className={`flex min-h-[46px] cursor-pointer items-center gap-3 rounded-lg border-2 px-3.5 py-2.5 text-sm font-medium ${
                    checked ? "border-brand bg-teal-50" : "border-slate-200"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      setMultiIds((prev) =>
                        checked ? prev.filter((x) => x !== opt.id) : [...prev, opt.id]
                      )
                    }
                    className="h-4 w-4 accent-brand"
                  />
                  <span>{(opt as { label?: string; text?: string }).label || (opt as { text?: string }).text || opt.id}</span>
                </label>
              );
            })}
          </div>
        )}

        {/* Numerical / Short Answer / Spoken Answer / Interactive Problem */}
        {(question.question_type === "numerical" ||
          question.question_type === "short_answer" ||
          question.question_type === "spoken_answer" ||
          question.question_type === "interactive_problem") && (
          <div className="space-y-2">
            <div className="flex gap-2">
              <input
                type={question.question_type === "numerical" ? "number" : "text"}
                step="any"
                value={textVal}
                onChange={(e) => setTextVal(e.target.value)}
                placeholder={
                  question.question_type === "numerical"
                    ? "Enter number..."
                    : "Type your answer..."
                }
                aria-label={question.prompt_text}
                className="min-h-[46px] w-full rounded-lg border-2 border-slate-300 px-3.5 py-2 text-base text-slate-900 focus:border-brand focus:outline-none"
              />
              {question.question_type === "spoken_answer" && (
                <Button
                  type="button"
                  variant={listening ? "amber" : "outline"}
                  onClick={captureSpokenAnswer}
                >
                  {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  {listening ? "Listening..." : "Speak"}
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Accessible Drag & Drop Ordering (Keyboard + Touch Up/Down + Pointer) */}
        {question.question_type === "drag_drop" && (
          <div className="space-y-2" role="list" aria-label="Reorderable steps">
            {orderedIds.map((id, index) => {
              const item = question.options.find((o) => o.id === id);
              return (
                <div
                  key={id}
                  role="listitem"
                  className="flex items-center justify-between gap-2 rounded-lg border-2 border-slate-200 bg-slate-50 px-3 py-2"
                >
                  <span className="text-sm font-semibold text-slate-800">
                    {index + 1}. {item?.label ?? id}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Move ${item?.label ?? id} up`}
                      disabled={index === 0}
                      onClick={() => moveDragItem(index, -1)}
                      className="rounded border border-slate-300 bg-white p-1.5 text-slate-700 disabled:opacity-40"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Move ${item?.label ?? id} down`}
                      disabled={index === orderedIds.length - 1}
                      onClick={() => moveDragItem(index, 1)}
                      className="rounded border border-slate-300 bg-white p-1.5 text-slate-700 disabled:opacity-40"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Matching / Label Diagram */}
        {(question.question_type === "matching" || question.question_type === "label_diagram") && (
          <div className="space-y-2">
            {question.options.map((opt) => (
              <div key={opt.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 p-2.5">
                <span className="text-sm font-semibold text-slate-800">{opt.label}</span>
                <input
                  type="text"
                  value={pairs[opt.id] ?? ""}
                  onChange={(e) => setPairs((p) => ({ ...p, [opt.id]: e.target.value }))}
                  placeholder="Match / Label..."
                  className="min-h-[38px] rounded-md border border-slate-300 px-2.5 text-sm"
                />
              </div>
            ))}
          </div>
        )}

        {/* Progressive Hints */}
        {question.hints.length > 0 && hintsShown > 0 && (
          <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
            <div className="font-bold">Hint:</div>
            <ul className="mt-1 list-inside list-disc space-y-1">
              {question.hints.slice(0, hintsShown).map((h, i) => (
                <li key={i}>{h}</li>
              ))}
            </ul>
          </div>
        )}

        {errorMsg && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            {errorMsg}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" loading={submitting}>
            Check Answer
          </Button>
          {question.hints.length > hintsShown && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setHintsShown((h) => Math.min(question.hints.length, h + 1))}
            >
              <HelpCircle className="h-4 w-4" />
              Show Hint ({hintsShown}/{question.hints.length})
            </Button>
          )}
        </div>

        {/* Verified Server Grading Feedback */}
        {result && (
          <div
            data-testid="question-feedback"
            className={`rounded-xl border-2 p-3.5 text-sm ${
              result.is_correct
                ? "border-emerald-300 bg-emerald-50 text-emerald-950"
                : "border-amber-300 bg-amber-50 text-amber-950"
            }`}
          >
            <div className="flex items-center gap-2 font-bold">
              {result.is_correct ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-700" />
              ) : (
                <XCircle className="h-5 w-5 text-amber-700" />
              )}
              <span>
                {result.is_correct
                  ? `Correct! (+${result.score_awarded} pts)`
                  : `Attempt #${result.attempt_number} — Try again!`}
              </span>
            </div>
            <p className="mt-1">{result.feedback_text}</p>
            <div className="mt-2 text-xs font-semibold text-slate-700">
              Measured Concept Mastery ({result.learning_state.concept_tag}):{" "}
              <span className="uppercase">{result.learning_state.mastery_status.replace(/_/g, " ")}</span>{" "}
              ({result.learning_state.evidence_accuracy_pct}% accuracy)
            </div>
          </div>
        )}
      </form>
    </Card>
  );
}
