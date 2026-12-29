"use client";
import { Glyph } from "@/components/ui/EduxIcons";

import React from "react";
import type { StageVisual } from "./composition";

export type TeacherMood =
  | "welcoming"
  | "explaining"
  | "thinking"
  | "amazed"
  | "celebrating"
  | "encouraging";

export function deriveTeacherMood(visual: StageVisual, holding: boolean): {
  mood: TeacherMood;
  reactionIcon: string;
  reactionLabel: string;
} {
  if (visual.kind === "feedback") {
    if (visual.correct) {
      return { mood: "celebrating", reactionIcon: "bi-stars", reactionLabel: "Awesome!" };
    }
    return { mood: "encouraging", reactionIcon: "bi-lightbulb-fill", reactionLabel: "Nice try!" };
  }
  if (visual.kind === "choice" || visual.kind === "quiz") {
    return {
      mood: "thinking",
      reactionIcon: holding ? "bi-hand-index-thumb-fill" : "bi-question-circle-fill",
      reactionLabel: holding ? "Your turn!" : "Think!",
    };
  }
  if (visual.kind === "model3d" || visual.kind === "spotlight" || visual.kind === "simulation") {
    return { mood: "amazed", reactionIcon: "bi-zoom-in", reactionLabel: "Look closely!" };
  }
  if (visual.kind === "title") {
    return { mood: "welcoming", reactionIcon: "bi-hand-thumbs-up-fill", reactionLabel: "Let's go!" };
  }
  if (visual.kind === "recap") {
    return { mood: "celebrating", reactionIcon: "bi-trophy-fill", reactionLabel: "Recap!" };
  }
  return { mood: "explaining", reactionIcon: "bi-play-circle-fill", reactionLabel: "Watch!" };
}

export function ExpressiveTeacherAvatar({
  visual,
  holding,
  speakingNow,
  t,
  voice = "female",
}: {
  visual: StageVisual;
  holding: boolean;
  speakingNow: boolean;
  t: number;
  voice?: "female" | "male";
}) {
  const { mood, reactionIcon, reactionLabel } = deriveTeacherMood(visual, holding);

  // Natural blinking every ~3.4 seconds
  const blinkPhase = t % 3.4;
  const isBlinking = blinkPhase > 3.26 && mood !== "celebrating";

  // Smooth lip-sync phoneme shapes while speaking
  const speechWave = speakingNow ? Math.sin(t * 17) * 0.6 + Math.sin(t * 29) * 0.4 : 0;
  const mouthOpen = speakingNow && speechWave > 0.15;
  const mouthWide = speakingNow && speechWave > 0.55;

  // Subtle head nod & tilt driven by mood and speaking cadence
  const headTilt =
    mood === "thinking"
      ? 6 * Math.sin(t * 1.4) + 4
      : mood === "celebrating"
      ? 5 * Math.sin(t * 7)
      : speakingNow
      ? 2.2 * Math.sin(t * 3.8)
      : 0;
  const headBobY =
    mood === "celebrating"
      ? -Math.abs(Math.sin(t * 7)) * 3.5
      : speakingNow
      ? Math.sin(t * 6.5) * 1.1
      : 0;

  const browLift = mood === "amazed" || mood === "welcoming" ? -2.2 : mood === "celebrating" ? -1.8 : 0;
  const isFemale = voice === "female";

  const ringGrad =
    mood === "celebrating"
      ? "linear-gradient(150deg,#10B981,#059669)"
      : mood === "thinking"
      ? "linear-gradient(150deg,#F59E0B,#D97706)"
      : mood === "amazed"
      ? "linear-gradient(150deg,#06B6D4,#2563EB)"
      : "linear-gradient(150deg,#18181B,#4F46E5)";

  return (
    <div className="relative flex flex-col items-center">
      {/* Live expression reaction pill (hidden on compact mobile viewports so it never covers choice cards) */}
      <div
        data-testid="teacher-expression-badge"
        className="mb-1 hidden items-center gap-1.5 rounded-full border border-white/15 bg-[#09090B]/90 px-2.5 py-0.5 text-[10px] font-semibold tracking-tight text-white shadow-md backdrop-blur-sm sm:inline-flex"
      >
        <Glyph name={reactionIcon} className="inline-block h-4 w-4 text-[#FACC15]" aria-hidden="true"  />
        <span>{reactionLabel}</span>
      </div>

      <div
        className={`relative rounded-[18px] p-0.5 transition-shadow duration-300 sm:rounded-[22px] sm:p-1 ${
          mood === "celebrating"
            ? "shadow-[0_0_0_5px_rgba(16,185,129,0.28),0_0_0_10px_rgba(16,185,129,0.12)]"
            : speakingNow
            ? "shadow-[0_0_0_4px_rgba(116,96,255,0.34),0_0_0_10px_rgba(116,96,255,0.14)]"
            : "shadow-[0_8px_24px_rgba(15,23,42,0.22)]"
        }`}
        style={{ background: ringGrad }}
      >
        <div className="flex h-[44px] w-[44px] items-end justify-center overflow-hidden rounded-[15px] bg-gradient-to-b from-[#1A1D2E] to-[#0D0F18] sm:h-[72px] sm:w-[72px] sm:rounded-[16px]">
          <svg viewBox="0 0 100 100" className="h-[94%] w-[94%]" aria-hidden="true">
            {/* Shoulders & blazer */}
            <path d="M16 100C16 78 31 68 50 68C69 68 84 78 84 100Z" fill="#F8FAFC" />
            <path
              d="M16 100C16 80 29 70 42 69L50 86L58 69C71 70 84 80 84 100Z"
              fill={isFemale ? "#0F766E" : "#1E293B"}
            />

            {/* Animated head group */}
            <g transform={`translate(0 ${headBobY.toFixed(2)}) rotate(${headTilt.toFixed(2)} 50 44)`}>
              {/* Back hair for female voice */}
              {isFemale && (
                <path
                  d="M27 42C26 22 36 14 50 14C64 14 74 22 73 42L76 66C70 69 64 67 62 60L38 60C36 67 30 69 24 66Z"
                  fill="#1C1614"
                />
              )}
              {/* Neck */}
              <rect x="43" y="53" width="14" height="14" rx="5" fill="#BE825B" />
              {/* Face */}
              <ellipse cx="50" cy="40" rx="17.5" ry="20.5" fill="#CE9167" />

              {/* Soft blush on celebration or welcome */}
              {(mood === "celebrating" || mood === "welcoming") && (
                <>
                  <ellipse cx="38" cy="46" rx="3.4" ry="2" fill="#F43F5E" opacity="0.28" />
                  <ellipse cx="62" cy="46" rx="3.4" ry="2" fill="#F43F5E" opacity="0.28" />
                </>
              )}

              {/* Top hair */}
              <path
                d={
                  isFemale
                    ? "M32 36C33 20 42 15 50 15C59 15 67 20 68 36C63 26 55 24 44 26C38 27 35 31 32 36Z"
                    : "M33 35C33 21 42 16 50 16C60 16 68 22 67 35C64 28 58 25 50 25C42 25 36 28 33 35Z"
                }
                fill="#1C1614"
              />

              {/* Subtle beard for male voice */}
              {!isFemale && (
                <path
                  d="M36 48C38 58 44 62.5 50 62.5C56 62.5 62 58 64 48C62 54.5 57 58.5 50 58.5C43 58.5 38 54.5 36 48Z"
                  fill="#29201B"
                  opacity="0.85"
                />
              )}

              {/* Expressive Eyebrows */}
              <path
                d={`M38 ${(34 + browLift).toFixed(1)} Q42.5 ${(32 + browLift).toFixed(1)} 46.5 ${(34 + browLift).toFixed(1)}`}
                stroke="#1C1614"
                strokeWidth="2"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d={`M53.5 ${(34 + browLift - (mood === "thinking" ? 2.2 : 0)).toFixed(1)} Q57.5 ${(32 + browLift - (mood === "thinking" ? 2.5 : 0)).toFixed(1)} 62 ${(34 + browLift).toFixed(1)}`}
                stroke="#1C1614"
                strokeWidth="2"
                strokeLinecap="round"
                fill="none"
              />

              {/* Expressive Eyes */}
              {mood === "celebrating" ? (
                <>
                  <path d="M39 41 Q42.5 37 46 41" stroke="#1C1614" strokeWidth="2.3" strokeLinecap="round" fill="none" />
                  <path d="M54 41 Q57.5 37 61 41" stroke="#1C1614" strokeWidth="2.3" strokeLinecap="round" fill="none" />
                </>
              ) : isBlinking ? (
                <>
                  <line x1="39.5" y1="40.5" x2="45.5" y2="40.5" stroke="#1C1614" strokeWidth="2" strokeLinecap="round" />
                  <line x1="54.5" y1="40.5" x2="60.5" y2="40.5" stroke="#1C1614" strokeWidth="2" strokeLinecap="round" />
                </>
              ) : (
                <>
                  <circle cx="42.5" cy="40" r={mood === "amazed" ? "2.6" : "2.2"} fill="#1C1614" />
                  <circle cx="57.5" cy="40" r={mood === "amazed" ? "2.6" : "2.2"} fill="#1C1614" />
                  <circle cx="43.3" cy="39.2" r="0.8" fill="#FFFFFF" />
                  <circle cx="58.3" cy="39.2" r="0.8" fill="#FFFFFF" />
                </>
              )}

              {/* Dynamic Lip-Synced Mouth */}
              {mood === "celebrating" ? (
                <path d="M42.5 49.5 Q50 58 57.5 49.5 Z" fill="#FFFFFF" stroke="#9F4A3B" strokeWidth="1.2" />
              ) : mouthWide ? (
                <ellipse cx="50" cy="51.8" rx="5.2" ry="3.6" fill="#7F2E28" />
              ) : mouthOpen ? (
                <ellipse cx="50" cy="51.6" rx="4.1" ry="2.5" fill="#7F2E28" />
              ) : mood === "thinking" ? (
                <path d="M46 52 Q50 51.2 54.5 52.5" stroke="#7F2E28" strokeWidth="2" strokeLinecap="round" fill="none" />
              ) : (
                <path d="M44 50.8 Q50 55.2 56 50.8" stroke="#7F2E28" strokeWidth="2.1" strokeLinecap="round" fill="none" />
              )}
            </g>

            {/* Waving hand on welcome */}
            {mood === "welcoming" && (
              <g transform={`rotate(${(Math.sin(t * 9) * 14).toFixed(1)} 82 78)`}>
                <circle cx="82" cy="70" r="6.5" fill="#CE9167" />
              </g>
            )}
          </svg>
        </div>
      </div>
    </div>
  );
}
