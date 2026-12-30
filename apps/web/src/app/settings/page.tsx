"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Captions,
  Check,
  ChevronRight,
  Cpu,
  Eye,
  Gauge,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Type,
  Volume2,
} from "@/components/ui/EduxIcons";
import { apiFetch } from "@/lib/api";
import {
  TEACHER_PERSONALITIES,
  useAppStore,
  type TeacherPersonalityId,
} from "@/store/useAppStore";
import { STUDIO_VOICE_OPTIONS } from "@/components/cinema/useNarrationAudio";

type SidebarSection = "home" | "voices" | "tts" | "style" | "sound" | "accessibility";
type VoiceFilter = "all" | "female" | "male" | "local";

const VOICE_AVATARS: Record<string, { bg: string; fg: string; desc: string }> = {
  af_heart: {
    bg: "linear-gradient(135deg,#FCE7F3,#FBCFE8)",
    fg: "#BE185D",
    desc: "Warm, balanced studio narrator ideal for everyday concept walkthroughs.",
  },
  af_bella: {
    bg: "linear-gradient(135deg,#FEF3C7,#FDE68A)",
    fg: "#B45309",
    desc: "Bright, expressive delivery with clear pacing for younger learners.",
  },
  bf_emma: {
    bg: "linear-gradient(135deg,#E0E7FF,#C7D2FE)",
    fg: "#4338CA",
    desc: "Crisp British documentary tone for science films and historical stories.",
  },
  am_michael: {
    bg: "linear-gradient(135deg,#DBEAFE,#BFDBFE)",
    fg: "#1D4ED8",
    desc: "Punchy, calm male narrator featured in our 3D Shorts and explainers.",
  },
  edge_neerja: {
    bg: "linear-gradient(135deg,#DCFCE7,#BBF7D0)",
    fg: "#15803D",
    desc: "Clear Indian English neural voice tailored for CBSE & NCERT lessons.",
  },
  edge_ava: {
    bg: "linear-gradient(135deg,#F3E8FF,#E9D5FF)",
    fg: "#7E22CE",
    desc: "Smooth international neural narrator with natural conversational cadence.",
  },
};

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
        checked ? "bg-[#111827]" : "bg-[#E5E7EB]"
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform ${
          checked ? "translate-x-4" : "translate-x-0.5"
        }`}
      />
    </button>
  );
}

export default function StudentSettingsPage() {
  const {
    user,
    teacherVoice,
    teacherPersonality,
    speechSpeed,
    narrationVolume,
    autoCaptions,
    highContrast,
    largeTextMode,
    lowPerf3dFallback,
    setTeacherVoice,
    setTeacherPersonality,
    setSpeechSpeed,
    setNarrationVolume,
    setAutoCaptions,
    setAccessibility,
  } = useAppStore();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeNav, setActiveNav] = useState<SidebarSection>("home");
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [voiceFilter, setVoiceFilter] = useState<VoiceFilter>("all");
  const [previewText, setPreviewText] = useState(
    "When you take a bite of food, your digestive tract turns it into energy in twenty-four hours."
  );
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string>("");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ttsInputRef = useRef<HTMLInputElement | null>(null);
  const styleCardRef = useRef<HTMLDivElement | null>(null);
  const displayCardRef = useRef<HTMLDivElement | null>(null);
  const voicesSectionRef = useRef<HTMLDivElement | null>(null);

  const selectedVoice = useMemo(
    () => STUDIO_VOICE_OPTIONS.find((v) => v.id === teacherVoice) ?? STUDIO_VOICE_OPTIONS[0]!,
    [teacherVoice]
  );

  const filteredVoices = useMemo(() => {
    return STUDIO_VOICE_OPTIONS.filter((v) => {
      if (voiceFilter === "female") return v.gender === "female";
      if (voiceFilter === "male") return v.gender === "male";
      if (voiceFilter === "local") return v.badge === "Studio Neural";
      return true;
    });
  }, [voiceFilter]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = Math.max(0, Math.min(1, narrationVolume));
    }
  }, [narrationVolume]);

  const flashSaved = (msg: string) => {
    setSavedNotice(msg);
    window.setTimeout(() => setSavedNotice(""), 2400);
  };

  const syncBackendAccessibility = (patch: {
    high_contrast?: boolean;
    large_text_mode?: boolean;
    low_perf_3d_fallback?: boolean;
  }) => {
    if (!user) return;
    void apiFetch("/api/v1/auth/preferences", {
      method: "PATCH",
      body: JSON.stringify(patch),
    }).catch(() => undefined);
  };

  const stopPreview = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setPreviewingId(null);
  };

  const playVoicePreview = async (voiceId: string) => {
    if (previewingId === voiceId) {
      stopPreview();
      return;
    }
    stopPreview();
    setPreviewingId(voiceId);

    const text = previewText.trim() || "Welcome to EduX interactive lessons.";
    try {
      const res = await apiFetch<{
        audio_base64: string;
        mime_type?: string;
        provider?: string;
      }>("/api/v1/ai/tts/preview", {
        method: "POST",
        body: JSON.stringify({
          text,
          voice: voiceId,
          speed: speechSpeed || 1.0,
          language: "en",
        }),
      });
      if (res?.audio_base64) {
        const mime = res.mime_type || "audio/wav";
        const audio = new Audio(`data:${mime};base64,${res.audio_base64}`);
        audio.volume = Math.max(0, Math.min(1, narrationVolume));
        audioRef.current = audio;
        audio.onended = () => setPreviewingId(null);
        audio.onerror = () => setPreviewingId(null);
        await audio.play();
        return;
      }
    } catch {
      // Fallback to browser SpeechSynthesis if neural preview endpoint is unavailable
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const u = new SpeechSynthesisUtterance(text);
      u.rate = speechSpeed || 1.0;
      u.volume = Math.max(0, Math.min(1, narrationVolume));
      u.onend = () => setPreviewingId(null);
      u.onerror = () => setPreviewingId(null);
      window.speechSynthesis.speak(u);
    } else {
      setPreviewingId(null);
    }
  };

  const handleSelectVoice = (voiceId: string) => {
    setTeacherVoice(voiceId);
    const chosen = STUDIO_VOICE_OPTIONS.find((v) => v.id === voiceId);
    flashSaved(`Voice set to ${chosen?.shortLabel ?? voiceId}`);
  };

  const handleSelectPersonality = (id: TeacherPersonalityId) => {
    setTeacherPersonality(id);
    const p = TEACHER_PERSONALITIES.find((x) => x.id === id);
    flashSaved(`Style set to ${p?.name ?? id}`);
  };

  const handleCycleSpeed = () => {
    const steps = [0.85, 1.0, 1.15, 1.25];
    const idx = steps.findIndex((s) => Math.abs(s - speechSpeed) < 0.04);
    const next = steps[(idx + 1) % steps.length] ?? 1.0;
    setSpeechSpeed(next);
    flashSaved(`Speed set to ${next.toFixed(2)}x`);
  };

  const handleResetDefaults = () => {
    stopPreview();
    setTeacherVoice("af_heart");
    setTeacherPersonality("warm_mentor");
    setSpeechSpeed(1.0);
    setNarrationVolume(0.95);
    setAutoCaptions(true);
    setAccessibility({ highContrast: false, largeTextMode: false, lowPerf3dFallback: false });
    syncBackendAccessibility({
      high_contrast: false,
      large_text_mode: false,
      low_perf_3d_fallback: false,
    });
    setAccountMenuOpen(false);
    flashSaved("Workspace defaults restored");
  };

  const firstName = (user?.display_name || "Learner").split(" ")[0];

  return (
    <div
      data-testid="settings-studio-page"
      className="mx-auto w-full max-w-[1320px] overflow-visible rounded-[22px] border border-[#EAECEF] bg-white text-[#111827] shadow-[0_1px_4px_rgba(0,0,0,0.03)]"
    >
      <div className="flex min-h-[760px] flex-col md:flex-row">
        {/* Left ElevenLabs-Style Clean White Sidebar */}
        <aside
          className={`relative flex shrink-0 flex-col justify-between border-b border-[#EAECEF] bg-[#FCFCFD] transition-all md:border-b-0 md:border-r ${
            sidebarCollapsed ? "md:w-[72px]" : "md:w-[232px]"
          }`}
        >
          <div className="p-3.5">
            {/* Brand Header */}
            <div className="flex items-center justify-between px-2 py-1.5">
              {!sidebarCollapsed && (
                <span className="text-[15px] font-bold tracking-[-0.03em] text-[#111827]">
                  IIEduX Studio
                </span>
              )}
              <button
                type="button"
                onClick={() => setSidebarCollapsed((c) => !c)}
                aria-label="Toggle workspace sidebar"
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F3F4F6]"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Primary Nav */}
            <nav className="mt-4 space-y-0.5 text-[13.5px]">
              <button
                type="button"
                onClick={() => setActiveNav("home")}
                className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors ${
                  activeNav === "home"
                    ? "bg-[#EFEFF2] font-medium text-[#111827]"
                    : "text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]"
                }`}
              >
                <Sparkles className="h-4 w-4 shrink-0" />
                {!sidebarCollapsed && <span>Home</span>}
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveNav("voices");
                  voicesSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left transition-colors ${
                  activeNav === "voices"
                    ? "bg-[#EFEFF2] font-medium text-[#111827]"
                    : "text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Volume2 className="h-4 w-4 shrink-0" />
                  {!sidebarCollapsed && <span>Voices</span>}
                </span>
                {!sidebarCollapsed && (
                  <span className="rounded bg-[#F3F4F6] px-1.5 py-0.5 text-[11px] text-[#6B7280]">
                    {STUDIO_VOICE_OPTIONS.length}
                  </span>
                )}
              </button>

              {/* Playground Group */}
              {!sidebarCollapsed && (
                <p className="px-2.5 pb-1 pt-5 text-[11px] font-medium text-[#9CA3AF]">
                  Playground
                </p>
              )}
              <button
                type="button"
                onClick={() => {
                  setActiveNav("tts");
                  ttsInputRef.current?.focus();
                }}
                className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors ${
                  activeNav === "tts"
                    ? "bg-[#EFEFF2] font-medium text-[#111827]"
                    : "text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]"
                }`}
              >
                <Play className="h-4 w-4 shrink-0" />
                {!sidebarCollapsed && <span>Text to Speech</span>}
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveNav("style");
                  styleCardRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
                }}
                className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors ${
                  activeNav === "style"
                    ? "bg-[#EFEFF2] font-medium text-[#111827]"
                    : "text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]"
                }`}
              >
                <SlidersHorizontal className="h-4 w-4 shrink-0" />
                {!sidebarCollapsed && <span>Voice Style</span>}
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveNav("sound");
                  styleCardRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
                }}
                className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors ${
                  activeNav === "sound"
                    ? "bg-[#EFEFF2] font-medium text-[#111827]"
                    : "text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]"
                }`}
              >
                <Gauge className="h-4 w-4 shrink-0" />
                {!sidebarCollapsed && <span>Sound &amp; Speed</span>}
              </button>

              {/* Preferences Group */}
              {!sidebarCollapsed && (
                <p className="px-2.5 pb-1 pt-5 text-[11px] font-medium text-[#9CA3AF]">
                  Preferences
                </p>
              )}
              <button
                type="button"
                onClick={() => {
                  setActiveNav("accessibility");
                  displayCardRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
                }}
                className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors ${
                  activeNav === "accessibility"
                    ? "bg-[#EFEFF2] font-medium text-[#111827]"
                    : "text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]"
                }`}
              >
                <Eye className="h-4 w-4 shrink-0" />
                {!sidebarCollapsed && <span>Accessibility</span>}
              </button>

              <Link
                href="/courses"
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-[#4B5563] transition-colors hover:bg-[#F3F4F6] hover:text-[#111827]"
              >
                <span className="flex items-center gap-2.5">
                  <Cpu className="h-4 w-4 shrink-0" />
                  {!sidebarCollapsed && <span>Course Library</span>}
                </span>
                {!sidebarCollapsed && <ChevronRight className="h-3.5 w-3.5 text-[#9CA3AF]" />}
              </Link>
            </nav>
          </div>

          {/* Bottom Utility + My Account Popover (Exact ElevenLabs Reference Pattern) */}
          <div className="relative border-t border-[#EAECEF] p-3">
            {!sidebarCollapsed && (
              <div className="mb-2 space-y-0.5 px-1 text-[12.5px] text-[#4B5563]">
                <div className="flex items-center justify-between rounded-lg px-2 py-1.5">
                  <span className="flex items-center gap-2">
                    <Volume2 className="h-3.5 w-3.5 text-[#6B7280]" />
                    Audio Engine
                  </span>
                  <span className="font-mono text-[11px] text-[#6B7280]">Kokoro</span>
                </div>
                {savedNotice && (
                  <div className="flex items-center gap-1.5 rounded-lg bg-[#ECFDF5] px-2 py-1.5 text-[11.5px] font-medium text-[#065F46]">
                    <Check className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{savedNotice}</span>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => setAccountMenuOpen((o) => !o)}
              className="flex w-full items-center justify-between rounded-xl bg-[#F3F4F6] px-2.5 py-2 text-left transition-colors hover:bg-[#E5E7EB]"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-[#D1D5DB] bg-white font-mono text-[10px] font-semibold text-[#111827]">
                  {Math.round(narrationVolume * 100)}%
                </span>
                {!sidebarCollapsed && (
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-[#111827]">
                      My Account
                    </p>
                    <p className="truncate text-[11px] text-[#6B7280]">My Workspace</p>
                  </div>
                )}
              </div>
              {!sidebarCollapsed && <ChevronRight className="h-3.5 w-3.5 text-[#6B7280]" />}
            </button>

            {/* Floating ElevenLabs-Style Account Popover */}
            {accountMenuOpen && (
              <div className="absolute bottom-14 left-3 z-30 w-[236px] rounded-2xl border border-[#E5E7EB] bg-white p-2 shadow-[0_12px_36px_rgba(17,24,39,0.12)] md:left-[220px]">
                <div className="border-b border-[#F3F4F6] px-3 py-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#6B7280]">Studio Voice</span>
                    <span className="rounded-md border border-[#E5E7EB] bg-[#F9FAFB] px-2 py-0.5 text-[11px] font-semibold text-[#111827]">
                      Active
                    </span>
                  </div>
                  <div className="mt-2.5 space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-[#6B7280]">Voice</span>
                      <span className="font-semibold text-[#111827]">{selectedVoice.shortLabel}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#6B7280]">Speed</span>
                      <span className="font-mono font-semibold text-[#111827]">
                        {speechSpeed.toFixed(2)}x
                      </span>
                    </div>
                  </div>
                </div>
                <div className="space-y-0.5 py-1.5 text-[13px] text-[#374151]">
                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      voicesSectionRef.current?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-1.5 hover:bg-[#F3F4F6]"
                  >
                    <span>Voice Library</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      styleCardRef.current?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-1.5 hover:bg-[#F3F4F6]"
                  >
                    <span>Teaching Style</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleResetDefaults}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-[#374151] hover:bg-[#F3F4F6]"
                  >
                    <span className="flex items-center gap-2">
                      <RotateCcw className="h-3.5 w-3.5 text-[#6B7280]" />
                      Reset Defaults
                    </span>
                  </button>
                </div>
                <div className="border-t border-[#F3F4F6] pt-1.5 text-[13px]">
                  <Link
                    href="/courses"
                    className="flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-[#374151] hover:bg-[#F3F4F6]"
                  >
                    <span>Courses &amp; Lessons</span>
                    <ChevronRight className="h-3.5 w-3.5 text-[#9CA3AF]" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Main Right Workspace Canvas */}
        <main className="flex-1 bg-white px-5 py-6 sm:px-9 sm:py-8">
          {/* Top Announcement Pill */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/courses"
              className="inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-white py-1 pl-1.5 pr-3 text-[12.5px] text-[#374151] transition-colors hover:bg-[#F9FAFB]"
            >
              <span className="rounded-full bg-[#111827] px-2 py-0.5 text-[11px] font-semibold text-white">
                New
              </span>
              <span>Human Digestion 3D Short &amp; Neural Voice Studio live</span>
              <ChevronRight className="h-3.5 w-3.5 text-[#9CA3AF]" />
            </Link>

            {savedNotice && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D1FAE5] bg-[#ECFDF5] px-3 py-1 text-xs font-medium text-[#065F46]">
                <Check className="h-3.5 w-3.5" />
                {savedNotice}
              </span>
            )}
          </div>

          {/* Greeting Header Row */}
          <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[12.5px] font-medium text-[#6B7280]">My Workspace</p>
              <h1 className="mt-0.5 text-2xl font-semibold tracking-[-0.025em] text-[#111827] sm:text-[28px]">
                {getGreeting()}, {firstName}
              </h1>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="hidden text-[12.5px] text-[#6B7280] sm:inline">Test your voice?</span>
              <button
                type="button"
                onClick={() => void playVoicePreview(selectedVoice.id)}
                className="inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-white py-1.5 pl-2 pr-3.5 text-[13px] font-medium text-[#111827] shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors hover:bg-[#F9FAFB]"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-tr from-[#7C3AED] to-[#A855F7] text-white">
                  {previewingId === selectedVoice.id ? (
                    <Pause className="h-3 w-3" />
                  ) : (
                    <Play className="h-3 w-3 fill-current" />
                  )}
                </span>
                <span>{previewingId === selectedVoice.id ? "Stop" : `Preview ${selectedVoice.shortLabel}`}</span>
              </button>
            </div>
          </div>

          {/* 6 Square Quick-Action Tiles (Exact ElevenLabs Reference Row) */}
          <div className="mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
            {/* Tile 1: Instant Speech */}
            <button
              type="button"
              onClick={() => {
                setActiveNav("tts");
                void playVoicePreview(selectedVoice.id);
              }}
              className="group flex flex-col items-center text-center"
            >
              <div className="flex aspect-square w-full items-center justify-center rounded-2xl bg-[#F5F6F8] transition-colors group-hover:bg-[#ECEEF2]">
                <div className="relative flex h-14 w-16 items-center justify-center rounded-xl bg-white shadow-sm">
                  <div className="space-y-1.5 px-2.5">
                    <div className="h-1.5 w-10 rounded-full bg-[#E5E7EB]" />
                    <div className="h-1.5 w-7 rounded-full bg-[#E5E7EB]" />
                  </div>
                  <span className="absolute -bottom-2 -left-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#4F46E5] text-white shadow">
                    <Volume2 className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
              <span className="mt-2.5 text-[13px] font-medium text-[#111827]">Instant speech</span>
            </button>

            {/* Tile 2: Voices */}
            <button
              type="button"
              onClick={() => {
                setActiveNav("voices");
                voicesSectionRef.current?.scrollIntoView({ behavior: "smooth" });
              }}
              className="group flex flex-col items-center text-center"
            >
              <div className="flex aspect-square w-full items-center justify-center rounded-2xl bg-[#F5F6F8] transition-colors group-hover:bg-[#ECEEF2]">
                <div className="relative flex h-14 w-14 items-center justify-center rounded-xl bg-white shadow-sm">
                  <div className="flex items-end gap-1">
                    <span className="h-4 w-1.5 rounded-full bg-[#F87171]" />
                    <span className="h-7 w-1.5 rounded-full bg-[#EF4444]" />
                    <span className="h-5 w-1.5 rounded-full bg-[#FB923C]" />
                    <span className="h-3 w-1.5 rounded-full bg-[#FCA5A5]" />
                  </div>
                </div>
              </div>
              <span className="mt-2.5 text-[13px] font-medium text-[#111827]">Voice library</span>
            </button>

            {/* Tile 3: Teaching Style */}
            <button
              type="button"
              onClick={() => {
                setActiveNav("style");
                styleCardRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
              }}
              className="group flex flex-col items-center text-center"
            >
              <div className="flex aspect-square w-full items-center justify-center rounded-2xl bg-[#F5F6F8] transition-colors group-hover:bg-[#ECEEF2]">
                <div className="relative flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-tr from-[#F59E0B] to-[#FDE047] shadow-sm">
                  <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-[#9333EA] text-white shadow">
                    <Sparkles className="h-3 w-3" />
                  </span>
                </div>
              </div>
              <span className="mt-2.5 text-[13px] font-medium text-[#111827]">Teacher style</span>
            </button>

            {/* Tile 4: Playback Speed */}
            <button
              type="button"
              onClick={handleCycleSpeed}
              className="group flex flex-col items-center text-center"
            >
              <div className="flex aspect-square w-full items-center justify-center rounded-2xl bg-[#F5F6F8] transition-colors group-hover:bg-[#ECEEF2]">
                <div className="relative flex h-14 w-16 flex-col items-center justify-center rounded-xl bg-white shadow-sm">
                  <span className="font-mono text-sm font-bold text-[#111827]">
                    {speechSpeed.toFixed(2)}x
                  </span>
                  <span className="absolute -bottom-2 -left-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#F97316] text-white shadow">
                    <Gauge className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
              <span className="mt-2.5 text-[13px] font-medium text-[#111827]">Speed</span>
            </button>

            {/* Tile 5: Auto Captions */}
            <button
              type="button"
              onClick={() => {
                setAutoCaptions(!autoCaptions);
                flashSaved(`Captions ${!autoCaptions ? "enabled" : "disabled"}`);
              }}
              className="group flex flex-col items-center text-center"
            >
              <div className="flex aspect-square w-full items-center justify-center rounded-2xl bg-[#F5F6F8] transition-colors group-hover:bg-[#ECEEF2]">
                <div className="relative flex h-14 w-16 items-center justify-center rounded-xl bg-white shadow-sm">
                  <Captions
                    className={`h-6 w-6 ${autoCaptions ? "text-[#2563EB]" : "text-[#9CA3AF]"}`}
                  />
                  <span
                    className={`absolute -right-1.5 -top-1.5 rounded-full px-1.5 py-0.5 text-[9px] font-bold text-white ${
                      autoCaptions ? "bg-[#2563EB]" : "bg-[#9CA3AF]"
                    }`}
                  >
                    {autoCaptions ? "ON" : "OFF"}
                  </span>
                </div>
              </div>
              <span className="mt-2.5 text-[13px] font-medium text-[#111827]">Captions</span>
            </button>

            {/* Tile 6: Display & 3D */}
            <button
              type="button"
              onClick={() => {
                setActiveNav("accessibility");
                displayCardRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
              }}
              className="group flex flex-col items-center text-center"
            >
              <div className="flex aspect-square w-full items-center justify-center rounded-2xl bg-[#F5F6F8] transition-colors group-hover:bg-[#ECEEF2]">
                <div className="relative flex h-14 w-16 items-center justify-center rounded-xl bg-white shadow-sm">
                  <Eye className="h-6 w-6 text-[#10B981]" />
                  <span className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#10B981] text-white shadow">
                    <Type className="h-3 w-3" />
                  </span>
                </div>
              </div>
              <span className="mt-2.5 text-[13px] font-medium text-[#111827]">Display &amp; 3D</span>
            </button>
          </div>

          {/* Lower Two-Column Layout (Exact ElevenLabs Split: Left Library, Right 3 Stacked Cards) */}
          <div className="mt-10 grid grid-cols-1 gap-8 xl:grid-cols-12">
            {/* Left Column: Latest from the voice library */}
            <section ref={voicesSectionRef} className="xl:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[16px] font-semibold tracking-tight text-[#111827]">
                  Latest from the library
                </h2>
                <div className="flex items-center gap-1 rounded-lg bg-[#F5F6F8] p-0.5 text-xs">
                  {(
                    [
                      ["all", "All"],
                      ["female", "Female"],
                      ["male", "Male"],
                      ["local", "Studio"],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setVoiceFilter(val)}
                      className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                        voiceFilter === val
                          ? "bg-white text-[#111827] shadow-sm"
                          : "text-[#6B7280] hover:text-[#111827]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-3 divide-y divide-[#F3F4F6]">
                {filteredVoices.map((voice) => {
                  const isSelected = voice.id === selectedVoice.id;
                  const isPlaying = previewingId === voice.id;
                  const av = VOICE_AVATARS[voice.id] ?? {
                    bg: "linear-gradient(135deg,#F3F4F6,#E5E7EB)",
                    fg: "#374151",
                    desc: `${voice.accent} · ${voice.badge}`,
                  };
                  return (
                    <div
                      key={voice.id}
                      onClick={() => handleSelectVoice(voice.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          handleSelectVoice(voice.id);
                        }
                      }}
                      className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl px-2.5 py-3 transition-colors ${
                        isSelected ? "bg-[#F7F8FA]" : "hover:bg-[#FAFAFB]"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <span
                          style={{ background: av.bg, color: av.fg }}
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                        >
                          {voice.shortLabel.slice(0, 2).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-[14px] font-semibold text-[#111827]">
                              {voice.label}
                            </p>
                            {isSelected && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#111827] px-2 py-0.5 text-[10px] font-semibold text-white">
                                <Check className="h-2.5 w-2.5" />
                                Active
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 truncate text-[12.5px] text-[#6B7280]">{av.desc}</p>
                        </div>
                      </div>

                      <button
                        type="button"
                        aria-label={`Preview ${voice.shortLabel}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          void playVoicePreview(voice.id);
                        }}
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors ${
                          isPlaying
                            ? "border-[#111827] bg-[#111827] text-white"
                            : "border-[#E5E7EB] bg-white text-[#374151] hover:bg-[#F3F4F6]"
                        }`}
                      >
                        {isPlaying ? (
                          <Pause className="h-3.5 w-3.5" />
                        ) : (
                          <Play className="h-3.5 w-3.5 fill-current" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Instant Speech Preview Input */}
              <div className="mt-4 flex flex-col gap-2 rounded-2xl border border-[#EAECEF] bg-[#F9FAFB] p-3 sm:flex-row sm:items-center">
                <input
                  ref={ttsInputRef}
                  type="text"
                  value={previewText}
                  onChange={(e) => setPreviewText(e.target.value)}
                  placeholder="Type a line to preview your chosen voice..."
                  className="h-9 flex-1 rounded-lg border border-[#E5E7EB] bg-white px-3 text-[13px] text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#111827] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => void playVoicePreview(selectedVoice.id)}
                  className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#111827] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#1F2937]"
                >
                  {previewingId === selectedVoice.id ? (
                    <Pause className="h-3.5 w-3.5" />
                  ) : (
                    <Play className="h-3.5 w-3.5 fill-current" />
                  )}
                  <span>{previewingId === selectedVoice.id ? "Stop" : "Speak"}</span>
                </button>
              </div>
            </section>

            {/* Right Column: Configure & Customize (3 Clean Reference Cards) */}
            <section className="space-y-4 xl:col-span-5">
              <h2 className="text-[16px] font-semibold tracking-tight text-[#111827]">
                Configure &amp; customize
              </h2>

              {/* Card 1: Teacher Style (Coral-Red Icon Tile) */}
              <div
                ref={styleCardRef}
                className="rounded-2xl border border-[#EAECEF] bg-white p-4 transition-colors hover:border-[#D1D5DB]"
              >
                <div className="flex items-start gap-3.5">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#F5F6F8]">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EF4444] text-white shadow-sm">
                      <Sparkles className="h-4 w-4" />
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[14px] font-semibold text-[#111827]">Teacher Style</h3>
                    <p className="mt-0.5 text-[12.5px] text-[#6B7280]">
                      Choose how lessons and explanations are phrased
                    </p>
                  </div>
                </div>
                <div className="mt-3.5 flex flex-wrap gap-1.5">
                  {TEACHER_PERSONALITIES.map((p) => {
                    const active = p.id === teacherPersonality;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handleSelectPersonality(p.id)}
                        className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? "border-[#111827] bg-[#111827] text-white"
                            : "border-[#E5E7EB] bg-[#F9FAFB] text-[#374151] hover:bg-[#F3F4F6]"
                        }`}
                      >
                        {p.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Card 2: Speed & Volume (Mint-Emerald Icon Tile) */}
              <div className="rounded-2xl border border-[#EAECEF] bg-white p-4 transition-colors hover:border-[#D1D5DB]">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#F5F6F8]">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#10B981] text-white shadow-sm">
                      <Gauge className="h-4 w-4" />
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[14px] font-semibold text-[#111827]">Speed &amp; Volume</h3>
                    <p className="mt-0.5 text-[12.5px] text-[#6B7280]">
                      Fine-tune narration tempo and output loudness
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-3">
                  <div>
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-[#374151]">Speech Speed</span>
                      <span className="font-mono font-semibold text-[#111827]">
                        {speechSpeed.toFixed(2)}x
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.75}
                      max={1.5}
                      step={0.05}
                      value={speechSpeed}
                      onChange={(e) => setSpeechSpeed(Number(e.target.value))}
                      onMouseUp={() => flashSaved(`Speed saved: ${speechSpeed.toFixed(2)}x`)}
                      className="mt-1.5 h-1.5 w-full cursor-pointer accent-[#111827]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-[#374151]">Narration Volume</span>
                      <span className="font-mono font-semibold text-[#111827]">
                        {Math.round(narrationVolume * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={narrationVolume}
                      onChange={(e) => setNarrationVolume(Number(e.target.value))}
                      onMouseUp={() =>
                        flashSaved(`Volume saved: ${Math.round(narrationVolume * 100)}%`)
                      }
                      className="mt-1.5 h-1.5 w-full cursor-pointer accent-[#111827]"
                    />
                  </div>
                </div>
              </div>

              {/* Card 3: Display & Accessibility (Blue-Indigo Icon Tile) */}
              <div
                ref={displayCardRef}
                className="rounded-2xl border border-[#EAECEF] bg-white p-4 transition-colors hover:border-[#D1D5DB]"
              >
                <div className="flex items-start gap-3.5">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#F5F6F8]">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#4F46E5] text-white shadow-sm">
                      <Eye className="h-4 w-4" />
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[14px] font-semibold text-[#111827]">
                      Display &amp; Accessibility
                    </h3>
                    <p className="mt-0.5 text-[12.5px] text-[#6B7280]">
                      Captions, contrast, typography, and 3D performance
                    </p>
                  </div>
                </div>

                <div className="mt-3.5 space-y-2.5 border-t border-[#F3F4F6] pt-3 text-[13px]">
                  <div className="flex items-center justify-between">
                    <span className="text-[#374151]">Auto Captions</span>
                    <ToggleSwitch
                      label="Auto Captions"
                      checked={autoCaptions}
                      onChange={(v) => {
                        setAutoCaptions(v);
                        flashSaved(`Captions ${v ? "on" : "off"}`);
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#374151]">High Contrast</span>
                    <ToggleSwitch
                      label="High Contrast"
                      checked={highContrast}
                      onChange={(v) => {
                        setAccessibility({ highContrast: v });
                        syncBackendAccessibility({ high_contrast: v });
                        flashSaved(`High contrast ${v ? "on" : "off"}`);
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#374151]">Large Text Mode</span>
                    <ToggleSwitch
                      label="Large Text Mode"
                      checked={largeTextMode}
                      onChange={(v) => {
                        setAccessibility({ largeTextMode: v });
                        syncBackendAccessibility({ large_text_mode: v });
                        flashSaved(`Large text ${v ? "on" : "off"}`);
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#374151]">Low-Power 3D Fallback</span>
                    <ToggleSwitch
                      label="Low-Power 3D Fallback"
                      checked={lowPerf3dFallback}
                      onChange={(v) => {
                        setAccessibility({ lowPerf3dFallback: v });
                        syncBackendAccessibility({ low_perf_3d_fallback: v });
                        flashSaved(`3D fallback ${v ? "on" : "off"}`);
                      }}
                    />
                  </div>
                </div>
              </div>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}
