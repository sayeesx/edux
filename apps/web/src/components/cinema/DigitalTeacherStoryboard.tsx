"use client";

import React, { useState } from "react";
import { Volume2 } from "lucide-react";
import { apiFetch } from "@/lib/api";

export interface DialogueLine {
  speaker: string;
  role: "teacher" | "student_f" | "student_m";
  side: "left" | "right";
  text: string;
  hint_ml?: string;
}

export interface DialogueStoryboardData {
  setting: "classroom" | "home" | "bookshop";
  title: string;
  lines: DialogueLine[];
}

export interface PhoneticCard {
  word: string;
  syllables: string;
  use: string;
  meaning_ml?: string;
}

export interface GrammarSlotRow {
  subject: string;
  verb: string;
  object: string;
  rule: string;
}

async function speakLine(text: string, speed = 1.0): Promise<void> {
  try {
    const res = await apiFetch<{ audio_base64: string | null; mime_type: string | null }>(
      "/api/v1/ai/tts",
      {
        method: "POST",
        body: JSON.stringify({ text, language: "en", voice: "af_heart", speed }),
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
    u.lang = "en-IN";
    u.rate = speed;
    window.speechSynthesis.speak(u);
  }
}

/**
 * Editorial Language Lab Plate — clean paper-and-ink situational dialogue script,
 * phonetic stress reference cards, and color-coded grammatical structure tables.
 */
export function DigitalTeacherStoryboard({
  storyboard,
  phonetics,
  grammarSlots,
  t,
  speechSec,
  showMalayalamHints = true,
}: {
  storyboard?: DialogueStoryboardData;
  phonetics?: PhoneticCard[];
  grammarSlots?: GrammarSlotRow[];
  t: number;
  speechSec: number;
  showMalayalamHints?: boolean;
}) {
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const lines = storyboard?.lines ?? [];
  const activeLineIdx =
    lines.length > 0
      ? Math.min(lines.length - 1, Math.floor((t / Math.max(2, speechSec)) * lines.length))
      : -1;

  const roleAccent = (role: DialogueLine["role"]) =>
    role === "teacher"
      ? "bg-[#184E3B] text-white"
      : role === "student_f"
      ? "bg-[#243B6B] text-white"
      : "bg-[#B44C2E] text-white";

  return (
    <div className="space-y-4">
      {storyboard && lines.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-[#DFDBD2] bg-[#FCFBF8] shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E2D9] bg-[#F4F1EA] px-5 py-3">
            <div>
              <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#184E3B]">
                Situational Dialogue Script · {storyboard.setting}
              </span>
              <h3 className="text-base font-bold text-[#161816]">{storyboard.title}</h3>
            </div>
            <span className="text-xs font-medium text-[#6B6860]">
              Click any line to listen
            </span>
          </div>

          <div className="divide-y divide-[#ECE8DF] p-4">
            {lines.map((line, idx) => {
              const isActive = speakingIdx !== null ? speakingIdx === idx : idx === activeLineIdx;
              const initials = line.speaker
                .split(" ")
                .map((p) => p[0])
                .join("")
                .slice(0, 2)
                .toUpperCase();
              return (
                <button
                  key={`${line.speaker}-${idx}`}
                  type="button"
                  onClick={() => {
                    setSpeakingIdx(idx);
                    void speakLine(line.text).finally(() => setSpeakingIdx(null));
                  }}
                  className={`flex w-full items-start gap-3.5 rounded-xl px-3.5 py-3 text-left transition-colors ${
                    isActive ? "bg-[#EEF4F0]" : "hover:bg-[#F7F5EF]"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${roleAccent(
                      line.role
                    )}`}
                  >
                    {initials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#184E3B]">
                        {line.speaker}
                      </span>
                      <span className="font-mono text-[10px] text-[#8A857B]">0{idx + 1}</span>
                    </div>
                    <div className="mt-0.5 text-[16px] font-semibold leading-snug text-[#161816]">
                      {line.text}
                    </div>
                    {showMalayalamHints && line.hint_ml && (
                      <div className="mt-1 text-xs font-medium text-[#575550]">
                        {line.hint_ml}
                      </div>
                    )}
                  </div>
                  <span
                    className={`mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                      isActive
                        ? "border-[#184E3B] bg-[#184E3B] text-white"
                        : "border-[#DFDBD2] bg-white text-[#575550]"
                    }`}
                  >
                    <Volume2 className="h-4 w-4" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {phonetics && phonetics.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {phonetics.map((p) => (
            <button
              key={p.word}
              type="button"
              onClick={() => void speakLine(p.word, 0.88)}
              className="flex items-start gap-3 rounded-xl border border-[#DFDBD2] bg-white p-4 text-left transition hover:border-[#184E3B]"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EEF4F0] text-[#184E3B]">
                <Volume2 className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base font-bold text-[#161816]">{p.word}</span>
                  <span className="rounded bg-[#F4F1EA] px-2 py-0.5 font-mono text-xs font-semibold text-[#B44C2E]">
                    {p.syllables}
                  </span>
                </div>
                <div className="mt-1 text-xs text-[#575550]">{p.use}</div>
                {p.meaning_ml && (
                  <div className="mt-0.5 text-xs font-semibold text-[#184E3B]">{p.meaning_ml}</div>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      {grammarSlots && grammarSlots.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-[#DFDBD2] bg-white">
          <div className="border-b border-[#E6E2D9] bg-[#14241E] px-4 py-2 text-[11px] font-bold uppercase tracking-[0.1em] text-[#F8F6F0]">
            Grammatical Structure Reference (Subject · Verb · Object)
          </div>
          <div className="divide-y divide-[#EFECE4] p-3">
            {grammarSlots.map((row, idx) => (
              <div key={idx} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div className="flex flex-wrap items-center gap-1.5 text-sm font-semibold">
                  <span className="rounded-md bg-[#EBF0FA] px-2.5 py-1 text-[#243B6B]">{row.subject}</span>
                  <span className="rounded-md bg-[#E8F3EE] px-2.5 py-1 text-[#184E3B]">{row.verb}</span>
                  <span className="rounded-md bg-[#FDF1EC] px-2.5 py-1 text-[#B44C2E]">{row.object}</span>
                </div>
                <span className="text-xs font-medium text-[#6B6860]">{row.rule}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
