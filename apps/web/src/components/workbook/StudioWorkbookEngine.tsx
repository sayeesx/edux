"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  Mic,
  MicOff,
  RotateCcw,
  Volume2,
  X,
} from "@/components/ui/EduxIcons";
import type { LessonQuestion, LessonScene } from "@edux/schemas";
import { apiFetch } from "@/lib/api";
import { ProtectedContent } from "@/components/ui/ProtectedContent";

export interface WorkbookExerciseWordOrder {
  id: string;
  kind: "word_bank";
  prompt: string;
  audio_text?: string;
  answer_tokens: string[];
  distractor_tokens?: string[];
  explanation: string;
}

export interface WorkbookExerciseMatch {
  id: string;
  kind: "match_pairs";
  prompt: string;
  pairs: Array<{ left: string; right: string }>;
  explanation: string;
}

export interface WorkbookExerciseChoice {
  id: string;
  kind: "listen_choose" | "fill_blank";
  prompt: string;
  audio_text?: string;
  options: string[];
  correct_index: number;
  explanation: string;
}

export interface WorkbookExerciseSpeak {
  id: string;
  kind: "speak_aloud";
  prompt: string;
  audio_text: string;
  target_phrase: string;
  syllable_guide?: string;
  explanation: string;
}

export type WorkbookExercise =
  | WorkbookExerciseWordOrder
  | WorkbookExerciseMatch
  | WorkbookExerciseChoice
  | WorkbookExerciseSpeak;

function deterministicShuffle<T>(arr: T[], seed: number): T[] {
  const out = [...arr];
  let s = seed + 29;
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = s % (i + 1);
    const tmp = out[i]!;
    out[i] = out[j]!;
    out[j] = tmp;
  }
  return out;
}

export function buildWorkbookExercises(
  scenes: LessonScene[],
  questions: LessonQuestion[],
  lessonTitle: string
): WorkbookExercise[] {
  const authored: WorkbookExercise[] = [];
  for (const sc of scenes) {
    const content = (sc.content ?? {}) as Record<string, unknown>;
    if (Array.isArray(content.duolingo_drills)) {
      for (const item of content.duolingo_drills) {
        if (item && typeof item === "object" && "kind" in item) {
          authored.push(item as WorkbookExercise);
        }
      }
    }
  }
  if (authored.length > 0) return authored;

  const synthesized: WorkbookExercise[] = [];

  const termPairs: Array<{ left: string; right: string }> = [];
  for (const sc of scenes) {
    const content = (sc.content ?? {}) as Record<string, unknown>;
    if (Array.isArray(content.key_terms)) {
      for (const t of content.key_terms as Array<Record<string, unknown>>) {
        const left = String(t.term ?? "").trim();
        const right = String(t.meaning ?? "").trim();
        if (left && right && termPairs.length < 4 && !termPairs.some((p) => p.left === left)) {
          termPairs.push({ left, right: right.length > 56 ? `${right.slice(0, 53)}...` : right });
        }
      }
    }
  }
  if (termPairs.length >= 2) {
    synthesized.push({
      id: "wb-match-terms",
      kind: "match_pairs",
      prompt: `Match each concept from ${lessonTitle} to its definition:`,
      pairs: termPairs,
      explanation: "Accurate terminology anchors conceptual reasoning.",
    });
  }

  for (const q of questions) {
    const opts = Array.isArray(q.options) ? q.options : [];
    if (opts.length >= 2) {
      synthesized.push({
        id: `wb-q-${q.id}`,
        kind: "fill_blank",
        prompt: q.prompt_text,
        audio_text: q.prompt_text,
        options: opts.map((o) => String(o.label ?? o.id)),
        correct_index: 0,
        explanation: q.hints?.[0] || "Review the worked derivation carefully.",
      });
    }
  }

  return synthesized;
}

/**
 * EduX Original Editorial Interactive Workbook.
 * Calm warm-paper and ink study workspace — zero gamified clones, full EN/ML UI,
 * studio neural audio playback, and non-copyable protected content.
 */
export function StudioWorkbookEngine({
  lessonTitle,
  language = "en",
  exercises,
  onExit,
  onSwitchToLesson,
  onComplete,
}: {
  lessonTitle: string;
  language?: "en" | "ml";
  exercises: WorkbookExercise[];
  onExit?: () => void;
  onSwitchToLesson?: () => void;
  onComplete?: (summary: { correct: number; total: number; accuracyPct: number }) => void;
}) {
  const isMl = language === "ml";
  const [index, setIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [finished, setFinished] = useState(false);

  const [selectedTokens, setSelectedTokens] = useState<number[]>([]);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [matchedLefts, setMatchedLefts] = useState<string[]>([]);
  const [pickedLeft, setPickedLeft] = useState<string | null>(null);
  const [wrongPairFlash, setWrongPairFlash] = useState<string | null>(null);
  const [spokenTranscript, setSpokenTranscript] = useState<string>("");
  const [listeningMic, setListeningMic] = useState(false);
  const [status, setStatus] = useState<"idle" | "correct" | "incorrect">("idle");
  const [note, setNote] = useState("");
  const speechRecRef = useRef<{ stop: () => void } | null>(null);

  const item = exercises[index];

  const tokenPool = useMemo(() => {
    if (!item || item.kind !== "word_bank") return [];
    const combined = [...item.answer_tokens, ...(item.distractor_tokens ?? [])];
    return deterministicShuffle(combined, index * 31 + combined.length);
  }, [item, index]);

  const rightPool = useMemo(() => {
    if (!item || item.kind !== "match_pairs") return [];
    return deterministicShuffle(
      item.pairs.map((p) => p.right),
      index * 17 + item.pairs.length
    );
  }, [item, index]);

  const playVoice = useCallback(
    async (text: string, speed = 1.0) => {
      if (!text.trim()) return;
      try {
        const res = await apiFetch<{ audio_base64: string | null; mime_type: string | null }>(
          "/api/v1/ai/tts",
          {
            method: "POST",
            body: JSON.stringify({
              text,
              language: isMl ? "ml" : "en",
              voice: isMl ? "edge_sobhana" : "af_heart",
              speed,
            }),
          }
        );
        if (res.audio_base64) {
          const audio = new Audio(`data:${res.mime_type || "audio/wav"};base64,${res.audio_base64}`);
          await audio.play();
          return;
        }
      } catch {
        // fallback below
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = isMl ? "ml-IN" : "en-IN";
        u.rate = speed;
        window.speechSynthesis.speak(u);
      }
    },
    [isMl]
  );

  useEffect(() => {
    if (item && (item.kind === "listen_choose" || item.kind === "speak_aloud") && item.audio_text) {
      void playVoice(item.audio_text, 1.0);
    }
  }, [item, playVoice]);

  const resetInputs = () => {
    setSelectedTokens([]);
    setSelectedOption(null);
    setMatchedLefts([]);
    setPickedLeft(null);
    setWrongPairFlash(null);
    setSpokenTranscript("");
    setStatus("idle");
    setNote("");
    speechRecRef.current?.stop();
    speechRecRef.current = null;
    setListeningMic(false);
  };

  const handleMatchRight = (rightVal: string) => {
    if (!item || item.kind !== "match_pairs" || !pickedLeft || status !== "idle") return;
    const expected = item.pairs.find((p) => p.left === pickedLeft)?.right;
    if (expected === rightVal) {
      const next = [...matchedLefts, pickedLeft];
      setMatchedLefts(next);
      setPickedLeft(null);
      if (next.length === item.pairs.length) {
        setStatus("correct");
        setNote(item.explanation);
        setCorrectCount((c) => c + 1);
        setAnsweredCount((a) => a + 1);
      }
    } else {
      setWrongPairFlash(rightVal);
      setTimeout(() => setWrongPairFlash(null), 450);
    }
  };

  const toggleMic = () => {
    if (!item || item.kind !== "speak_aloud") return;
    if (listeningMic) {
      speechRecRef.current?.stop();
      setListeningMic(false);
      return;
    }
    const SpeechRec =
      typeof window !== "undefined"
        ? ((window as unknown as Record<string, unknown>).SpeechRecognition ??
            (window as unknown as Record<string, unknown>).webkitSpeechRecognition)
        : null;
    if (!SpeechRec) {
      setSpokenTranscript(item.target_phrase);
      return;
    }
    const rec = new (SpeechRec as new () => {
      lang: string;
      interimResults: boolean;
      onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onend: () => void;
      start: () => void;
      stop: () => void;
    })();
    rec.lang = "en-IN";
    rec.interimResults = true;
    rec.onresult = (ev) => {
      const last = ev.results[ev.results.length - 1];
      setSpokenTranscript(last?.[0]?.transcript ?? "");
    };
    rec.onend = () => setListeningMic(false);
    setListeningMic(true);
    rec.start();
    speechRecRef.current = rec;
  };

  const canCheck = useMemo(() => {
    if (!item || status !== "idle") return false;
    if (item.kind === "word_bank") return selectedTokens.length > 0;
    if (item.kind === "listen_choose" || item.kind === "fill_blank") return selectedOption !== null;
    if (item.kind === "speak_aloud") return spokenTranscript.trim().length > 2;
    return false;
  }, [item, status, selectedTokens.length, selectedOption, spokenTranscript]);

  const checkAnswer = () => {
    if (!item || status !== "idle") return;
    let ok = false;
    let sol = "";
    if (item.kind === "word_bank") {
      const built = selectedTokens.map((i) => tokenPool[i]).join(" ").trim();
      sol = item.answer_tokens.join(" ").trim();
      ok = built.toLowerCase() === sol.toLowerCase();
    } else if (item.kind === "listen_choose" || item.kind === "fill_blank") {
      ok = selectedOption === item.correct_index;
      sol = item.options[item.correct_index] ?? "";
    } else if (item.kind === "speak_aloud") {
      const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s]/g, "").split(/\s+/).filter(Boolean);
      const tWords = norm(item.target_phrase);
      const sWords = new Set(norm(spokenTranscript));
      ok = tWords.filter((w) => sWords.has(w)).length / Math.max(1, tWords.length) >= 0.55;
      sol = item.target_phrase;
    }
    setAnsweredCount((a) => a + 1);
    if (ok) {
      setStatus("correct");
      setCorrectCount((c) => c + 1);
      setNote(item.explanation);
    } else {
      setStatus("incorrect");
      setNote(`${isMl ? "ശരിയായ ഉത്തരം" : "Reference answer"}: "${sol}". ${item.explanation}`);
    }
  };

  const nextExercise = () => {
    if (index + 1 >= exercises.length) {
      setFinished(true);
      const acc = Math.round((correctCount / Math.max(1, answeredCount)) * 100);
      onComplete?.({ correct: correctCount, total: exercises.length, accuracyPct: acc });
    } else {
      setIndex((i) => i + 1);
      resetInputs();
    }
  };

  if (exercises.length === 0) {
    return (
      <ProtectedContent className="mx-auto max-w-2xl rounded-2xl border border-[#DFDBD2] bg-white p-8 text-center">
        <p className="text-sm text-[#575550]">
          {isMl ? "ഈ പാഠത്തിൽ പരിശീലന ചോദ്യങ്ങളില്ല." : "No workbook exercises available for this chapter yet."}
        </p>
      </ProtectedContent>
    );
  }

  if (finished) {
    const accuracyPct = Math.round((correctCount / Math.max(1, answeredCount)) * 100);
    return (
      <ProtectedContent className="mx-auto w-full max-w-xl rounded-2xl border border-[#DFDBD2] bg-[#FCFBF8] p-8 shadow-sm">
        <div className="text-xs font-medium text-[#184E3B]">
          {isMl ? "പരിശീലനം പൂർത്തിയായി" : "Workbook completed"}
        </div>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#161816]">{lessonTitle}</h2>
        <div className="mt-6 grid grid-cols-2 gap-4 border-y border-[#E6E2D9] py-5">
          <div>
            <div className="text-xs text-[#6B6860]">{isMl ? "കൃത്യത" : "Accuracy"}</div>
            <div className="mt-1 font-mono text-3xl font-semibold tabular-nums text-[#184E3B]">{accuracyPct}%</div>
          </div>
          <div>
            <div className="text-xs text-[#6B6860]">{isMl ? "ശരിയായ ഉത്തരങ്ങൾ" : "Verified answers"}</div>
            <div className="mt-1 font-mono text-3xl font-semibold tabular-nums text-[#161816]">
              {correctCount} / {exercises.length}
            </div>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              setIndex(0);
              setCorrectCount(0);
              setAnsweredCount(0);
              setFinished(false);
              resetInputs();
            }}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#D4CFC4] bg-white px-4 text-xs font-semibold text-[#161816] hover:bg-[#F4F1EA]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {isMl ? "വീണ്ടും പരിശീലിക്കുക" : "Retry Workbook"}
          </button>
          {onSwitchToLesson && (
            <button
              type="button"
              onClick={onSwitchToLesson}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#14241E] px-5 text-xs font-semibold text-white hover:bg-[#1E352D]"
            >
              {isMl ? "പാഠത്തിലേക്ക് മടങ്ങുക" : "Return to Narrated Lesson"}
            </button>
          )}
        </div>
      </ProtectedContent>
    );
  }

  return (
    <ProtectedContent
      data-testid="studio-workbook-engine"
      className="mx-auto flex w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#DFDBD2] bg-[#FCFBF8] shadow-sm"
    >
      {/* Editorial Top Bar */}
      <div className="flex items-center justify-between gap-4 border-b border-[#E6E2D9] bg-[#F4F1EA] px-6 py-4">
        <div className="flex items-center gap-3">
          {onExit && (
            <button
              type="button"
              onClick={onExit}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#D8D3C8] bg-white px-2.5 text-xs font-semibold text-[#161816] hover:bg-[#FAF9F5]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {isMl ? "പാഠം" : "Lesson"}
            </button>
          )}
          <div>
            <div className="text-xs font-medium text-[#184E3B]">
              {isMl ? "ഇന്ററാക്ടീവ് വർക്ക്ബുക്ക്" : "Interactive workbook"}
            </div>
            <div className="text-sm font-semibold text-[#161816]">{lessonTitle}</div>
          </div>
        </div>
        <div className="font-mono text-xs font-semibold tabular-nums text-[#575550]">
          {String(index + 1).padStart(2, "0")} / {String(exercises.length).padStart(2, "0")}
        </div>
      </div>

      {/* Subtle Progress Hairline */}
      <div className="h-1 w-full overflow-hidden bg-[#E6E2D9]">
        <div
          className="h-full w-full origin-left bg-[#184E3B] transition-transform duration-300"
          style={{ transform: `scaleX(${(index + (status !== "idle" ? 1 : 0)) / Math.max(1, exercises.length)})` }}
        />
      </div>

      {/* Exercise Body */}
      <div className="space-y-6 p-6 sm:p-8">
        {item && (
          <>
            <h2 className="text-xl font-semibold leading-snug tracking-tight text-[#161816]">
              {item.prompt}
            </h2>

            {"audio_text" in item && item.audio_text && (
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void playVoice(item.audio_text!, 1.0)}
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#14241E] px-4 text-xs font-semibold text-white hover:bg-[#1E352D]"
                >
                  <Volume2 className="h-4 w-4" />
                  {isMl ? "ശബ്ദം കേൾക്കുക" : "Play Audio"}
                </button>
                <button
                  type="button"
                  onClick={() => void playVoice(item.audio_text!, 0.8)}
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#D4CFC4] bg-white px-3.5 text-xs font-semibold text-[#161816] hover:bg-[#F4F1EA]"
                >
                  {isMl ? "പതുക്കെ (0.8x)" : "Slow Playback (0.8x)"}
                </button>
              </div>
            )}

            {item.kind === "word_bank" && (
              <div className="space-y-5">
                <div className="flex min-h-[68px] flex-wrap items-center gap-2 rounded-xl border border-dashed border-[#C7C1B5] bg-white p-3.5">
                  {selectedTokens.length === 0 ? (
                    <span className="text-xs font-medium text-[#8A857B]">
                      {isMl ? "വാക്കുകൾ ക്രമത്തിൽ തിരഞ്ഞെടുക്കുക..." : "Select word blocks below in grammatical order..."}
                    </span>
                  ) : (
                    selectedTokens.map((poolIdx, pos) => (
                      <button
                        key={`sel-${poolIdx}-${pos}`}
                        type="button"
                        disabled={status !== "idle"}
                        onClick={() => setSelectedTokens((prev) => prev.filter((_, i) => i !== pos))}
                        className="rounded-lg border border-[#184E3B] bg-[#EEF4F0] px-3 py-1.5 text-sm font-semibold text-[#14241E]"
                      >
                        {tokenPool[poolIdx]}
                      </button>
                    ))
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {tokenPool.map((tok, poolIdx) => {
                    const used = selectedTokens.includes(poolIdx);
                    return (
                      <button
                        key={`pool-${tok}-${poolIdx}`}
                        type="button"
                        disabled={used || status !== "idle"}
                        onClick={() => setSelectedTokens((prev) => [...prev, poolIdx])}
                        className={`rounded-lg border px-3.5 py-2 text-sm font-semibold transition-colors ${
                          used
                            ? "border-[#EAE6DD] bg-[#F4F1EA] text-transparent"
                            : "border-[#D4CFC4] bg-white text-[#161816] hover:border-[#184E3B]"
                        }`}
                      >
                        {tok}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {item.kind === "match_pairs" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  {item.pairs.map((p) => {
                    const matched = matchedLefts.includes(p.left);
                    const picked = pickedLeft === p.left;
                    return (
                      <button
                        key={p.left}
                        type="button"
                        disabled={matched}
                        onClick={() => setPickedLeft(p.left)}
                        className={`w-full rounded-xl border px-4 py-3 text-left text-sm font-semibold transition-colors ${
                          matched
                            ? "border-[#CFE3D9] bg-[#EEF4F0] text-[#184E3B] opacity-65"
                            : picked
                            ? "border-[#243B6B] bg-[#EBF0FA] text-[#243B6B]"
                            : "border-[#DFDBD2] bg-white text-[#161816] hover:border-[#184E3B]"
                        }`}
                      >
                        {p.left}
                      </button>
                    );
                  })}
                </div>
                <div className="space-y-2">
                  {rightPool.map((rightVal) => {
                    const owner = item.pairs.find((p) => p.right === rightVal)?.left ?? "";
                    const matched = matchedLefts.includes(owner);
                    const wrong = wrongPairFlash === rightVal;
                    return (
                      <button
                        key={rightVal}
                        type="button"
                        disabled={matched || !pickedLeft}
                        onClick={() => handleMatchRight(rightVal)}
                        className={`w-full rounded-xl border px-4 py-3 text-left text-sm font-medium transition-colors ${
                          matched
                            ? "border-[#CFE3D9] bg-[#EEF4F0] text-[#184E3B] opacity-65"
                            : wrong
                            ? "border-[#B44C2E] bg-[#FDF1EC] text-[#B44C2E]"
                            : "border-[#DFDBD2] bg-white text-[#161816] hover:border-[#243B6B]"
                        }`}
                      >
                        {rightVal}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {(item.kind === "listen_choose" || item.kind === "fill_blank") && (
              <div className="space-y-2.5">
                {item.options.map((opt, oi) => {
                  const active = selectedOption === oi;
                  return (
                    <button
                      key={`${opt}-${oi}`}
                      type="button"
                      disabled={status !== "idle"}
                      onClick={() => setSelectedOption(oi)}
                      className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition-colors ${
                        active
                          ? "border-[#14241E] bg-[#EEF4F0] font-semibold text-[#14241E]"
                          : "border-[#DFDBD2] bg-white text-[#161816] hover:border-[#A8A295]"
                      }`}
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-[#D4CFC4] bg-white font-mono text-xs font-semibold text-[#575550]">
                        {String.fromCharCode(65 + oi)}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {item.kind === "speak_aloud" && (
              <div className="space-y-3 rounded-xl border border-[#DFDBD2] bg-white p-5">
                <div className="text-base font-semibold text-[#161816]">&ldquo;{item.audio_text}&rdquo;</div>
                {item.syllable_guide && (
                  <div className="inline-block rounded bg-[#F4F1EA] px-2.5 py-1 font-mono text-xs font-semibold text-[#B44C2E]">
                    {item.syllable_guide}
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    disabled={status !== "idle"}
                    onClick={toggleMic}
                    className={`inline-flex h-10 items-center gap-2 rounded-lg px-4 text-xs font-semibold text-white ${
                      listeningMic ? "bg-[#B44C2E]" : "bg-[#184E3B]"
                    }`}
                  >
                    {listeningMic ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                    {listeningMic
                      ? isMl ? "നിർത്തുക" : "Stop Recording"
                      : isMl ? "ഉച്ചരിച്ചു നോക്കുക" : "Record Pronunciation"}
                  </button>
                  <button
                    type="button"
                    disabled={status !== "idle"}
                    onClick={() => setSpokenTranscript(item.target_phrase)}
                    className="text-xs font-medium text-[#6B6860] underline hover:text-[#161816]"
                  >
                    {isMl ? "മൈക്രോഫോൺ ഇല്ലാതെ തുടരുക" : "Continue without microphone"}
                  </button>
                </div>
                {spokenTranscript && (
                  <div className="rounded-lg bg-[#F4F1EA] px-3.5 py-2 text-xs font-semibold text-[#161816]">
                    {isMl ? "കേട്ടത്" : "Transcript"}: &ldquo;{spokenTranscript}&rdquo;
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Calm Editorial Verification Footer */}
      <div
        className={`flex flex-wrap items-center justify-between gap-4 border-t px-6 py-4 ${
          status === "correct"
            ? "border-[#CFE3D9] bg-[#EEF4F0]"
            : status === "incorrect"
            ? "border-[#E9C8BD] bg-[#FDF1EC]"
            : "border-[#E6E2D9] bg-[#F4F1EA]"
        }`}
      >
        <div className="min-w-0 flex-1 text-xs">
          {status === "correct" && (
            <div className="flex items-start gap-2 text-[#184E3B]">
              <Check className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <span className="font-semibold">{isMl ? "ശരിയാണ്." : "Correct."}</span>{" "}
                <span className="font-medium">{note}</span>
              </div>
            </div>
          )}
          {status === "incorrect" && (
            <div className="flex items-start gap-2 text-[#B44C2E]">
              <X className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <span className="font-semibold">{isMl ? "വീണ്ടും പരിശോധിക്കൂ." : "Review solution."}</span>{" "}
                <span className="font-medium">{note}</span>
              </div>
            </div>
          )}
        </div>

        {status === "idle" ? (
          <button
            type="button"
            disabled={!canCheck}
            onClick={checkAnswer}
            data-testid="workbook-check-btn"
            className={`h-10 rounded-lg px-6 text-xs font-semibold transition-colors ${
              canCheck
                ? "bg-[#14241E] text-white hover:bg-[#1E352D]"
                : "cursor-not-allowed bg-[#DFDBD2] text-[#8A857B]"
            }`}
          >
            {isMl ? "പരിശോധിക്കുക" : "Verify Answer"}
          </button>
        ) : (
          <button
            type="button"
            onClick={nextExercise}
            data-testid="workbook-next-btn"
            className="h-10 rounded-lg bg-[#184E3B] px-6 text-xs font-semibold text-white hover:bg-[#143D2F]"
          >
            {index + 1 >= exercises.length
              ? isMl ? "ഫലം കാണുക" : "Finish Workbook"
              : isMl ? "അടുത്ത ചോദ്യം" : "Next Exercise"}
          </button>
        )}
      </div>
    </ProtectedContent>
  );
}
