"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { Check, Volume2, SlidersHorizontal, ArrowLeft, Eye, Type, Cpu } from "lucide-react";
import { apiFetch } from "@/lib/api";
import {
  TEACHER_PERSONALITIES,
  useAppStore,
  type TeacherPersonalityId,
} from "@/store/useAppStore";
import { STUDIO_VOICE_OPTIONS } from "@/components/cinema/useNarrationAudio";

export default function StudentSettingsPage() {
  const {
    teacherVoice,
    teacherPersonality,
    highContrast,
    largeTextMode,
    lowPerf3dFallback,
    setTeacherVoice,
    setTeacherPersonality,
    setAccessibility,
  } = useAppStore();

  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string>("");
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const flashSaved = (msg: string) => {
    setSavedNotice(msg);
    window.setTimeout(() => setSavedNotice(""), 2200);
  };

  const handleSelectVoice = (voiceId: string) => {
    setTeacherVoice(voiceId);
    const chosen = STUDIO_VOICE_OPTIONS.find((v) => v.id === voiceId);
    flashSaved(`Teacher voice set to ${chosen?.shortLabel ?? voiceId}`);
  };

  const handleSelectPersonality = (id: TeacherPersonalityId) => {
    setTeacherPersonality(id);
    const chosen = TEACHER_PERSONALITIES.find((p) => p.id === id);
    flashSaved(`Teacher personality set to ${chosen?.name ?? id}`);
  };

  const handlePreviewVoice = async (voiceId: string) => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setPreviewingId(voiceId);
    const sampleText =
      "Hello! Welcome to Photosynthesis in Higher Plants. Let us explore how green leaves capture sunlight and build carbohydrates.";
    try {
      const res = await apiFetch<{
        audio_base64: string | null;
        mime_type: string | null;
      }>("/api/v1/ai/tts", {
        method: "POST",
        body: JSON.stringify({
          text: sampleText,
          language: "en",
          voice: voiceId,
          speed: 1.0,
        }),
      });
      if (res.audio_base64) {
        const audio = new Audio(
          `data:${res.mime_type || "audio/wav"};base64,${res.audio_base64}`
        );
        audioRef.current = audio;
        audio.onended = () => setPreviewingId(null);
        audio.onerror = () => setPreviewingId(null);
        await audio.play();
        return;
      }
    } catch {
      // Fall back to browser speech synthesis preview
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const u = new SpeechSynthesisUtterance(sampleText);
      u.lang = voiceId === "edge_neerja" ? "en-IN" : voiceId === "bf_emma" ? "en-GB" : "en-US";
      u.onend = () => setPreviewingId(null);
      u.onerror = () => setPreviewingId(null);
      window.speechSynthesis.speak(u);
    } else {
      setPreviewingId(null);
    }
  };

  return (
    <div className="space-y-8" data-testid="student-settings-page">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E6E3DC] pb-5">
        <div>
          <Link
            href="/student"
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B6860] hover:text-[#1B1A18]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Dashboard
          </Link>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#1B1A18] sm:text-3xl">
            Class &amp; Teacher Settings
          </h1>
          <p className="mt-1 text-sm text-[#6B6860]">
            Choose your preferred English narrator voice and teaching style. These settings apply automatically to every lesson and tutor conversation—keeping the video interface clean and distraction-free.
          </p>
        </div>
        {savedNotice && (
          <div
            data-testid="settings-saved-notice"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#C8DDD4] bg-[#EFF6F2] px-3 py-1.5 text-xs font-semibold text-[#035D44]"
          >
            <Check className="h-3.5 w-3.5" />
            {savedNotice}
          </div>
        )}
      </div>

      {/* Section 1: Teacher Voice */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Volume2 className="h-4 w-4 text-[#035D44]" />
          <h2 className="text-base font-bold text-[#1B1A18]">Teacher Voice (English)</h2>
        </div>
        <p className="text-xs text-[#6B6860]">
          Select a clear studio voice for lesson narration and spoken explanations.
        </p>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {STUDIO_VOICE_OPTIONS.map((v) => {
            const active = teacherVoice === v.id;
            const isPreviewing = previewingId === v.id;
            return (
              <div
                key={v.id}
                data-testid={`voice-card-${v.id}`}
                className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${
                  active
                    ? "border-[#035D44] bg-[#EFF6F2]"
                    : "border-[#E6E3DC] bg-[#FEFDFB] hover:border-[#B8B4A9]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleSelectVoice(v.id)}
                  className="text-left"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#1B1A18]">{v.shortLabel}</span>
                    {active && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#035D44] px-2 py-0.5 text-[10.5px] font-semibold text-white">
                        <Check className="h-3 w-3" />
                        Active
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-xs font-medium text-[#4A4842]">{v.label}</div>
                  <div className="mt-2 text-[11px] text-[#6B6860]">
                    {v.accent} · {v.gender === "female" ? "Female" : "Male"}
                  </div>
                </button>

                <div className="mt-3 flex items-center justify-between border-t border-[#E6E3DC] pt-3">
                  <button
                    type="button"
                    data-testid={`preview-voice-${v.id}`}
                    onClick={() => void handlePreviewVoice(v.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E3DC] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1B1A18] hover:bg-[#F4F3F0]"
                  >
                    <Volume2 className="h-3 w-3 text-[#035D44]" />
                    {isPreviewing ? "Playing..." : "Preview Voice"}
                  </button>
                  {!active && (
                    <button
                      type="button"
                      onClick={() => handleSelectVoice(v.id)}
                      className="text-[11px] font-semibold text-[#035D44] hover:underline"
                    >
                      Select
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 2: Teacher Personality */}
      <section className="space-y-3 border-t border-[#E6E3DC] pt-6">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-[#035D44]" />
          <h2 className="text-base font-bold text-[#1B1A18]">Teacher Personality</h2>
        </div>
        <p className="text-xs text-[#6B6860]">
          Choose how your teacher explains concepts and responds to your questions.
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          {TEACHER_PERSONALITIES.map((p) => {
            const active = teacherPersonality === p.id;
            return (
              <button
                key={p.id}
                type="button"
                data-testid={`personality-card-${p.id}`}
                onClick={() => handleSelectPersonality(p.id)}
                className={`rounded-xl border p-4 text-left transition-colors ${
                  active
                    ? "border-[#035D44] bg-[#EFF6F2]"
                    : "border-[#E6E3DC] bg-[#FEFDFB] hover:border-[#B8B4A9]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[#1B1A18]">{p.name}</span>
                  {active && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#035D44] px-2 py-0.5 text-[10.5px] font-semibold text-white">
                      <Check className="h-3 w-3" />
                      Selected
                    </span>
                  )}
                </div>
                <div className="mt-0.5 text-xs font-semibold text-[#035D44]">{p.tagline}</div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#57534E]">{p.description}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Section 3: Reading & Performance Preferences */}
      <section className="space-y-3 border-t border-[#E6E3DC] pt-6">
        <h2 className="text-base font-bold text-[#1B1A18]">Display &amp; Performance</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => setAccessibility({ highContrast: !highContrast })}
            className={`flex items-center justify-between rounded-xl border p-3.5 text-left text-xs font-semibold ${
              highContrast
                ? "border-[#1B1A18] bg-[#1B1A18] text-white"
                : "border-[#E6E3DC] bg-[#FEFDFB] text-[#1B1A18]"
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Eye className="h-4 w-4" />
              High Contrast
            </span>
            <span>{highContrast ? "On" : "Off"}</span>
          </button>
          <button
            type="button"
            onClick={() => setAccessibility({ largeTextMode: !largeTextMode })}
            className={`flex items-center justify-between rounded-xl border p-3.5 text-left text-xs font-semibold ${
              largeTextMode
                ? "border-[#1B1A18] bg-[#1B1A18] text-white"
                : "border-[#E6E3DC] bg-[#FEFDFB] text-[#1B1A18]"
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Type className="h-4 w-4" />
              Large Text
            </span>
            <span>{largeTextMode ? "On" : "Off"}</span>
          </button>
          <button
            type="button"
            onClick={() => setAccessibility({ lowPerf3dFallback: !lowPerf3dFallback })}
            className={`flex items-center justify-between rounded-xl border p-3.5 text-left text-xs font-semibold ${
              lowPerf3dFallback
                ? "border-[#1B1A18] bg-[#1B1A18] text-white"
                : "border-[#E6E3DC] bg-[#FEFDFB] text-[#1B1A18]"
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Cpu className="h-4 w-4" />
              2D Lite 3D Mode
            </span>
            <span>{lowPerf3dFallback ? "On" : "Off"}</span>
          </button>
        </div>
      </section>
    </div>
  );
}
