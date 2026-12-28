"use client";

/**
 * Studio Neural Narration Audio Engine slaved to the lesson's single authoritative clock.
 *
 * - Routes narration through EduX's FREE ElevenLabs-grade Hybrid Neural TTS stack:
 *   Kokoro-82M ONNX (local CPU studio English) + Edge Neural Streaming (Indian EN / US / Native Malayalam)
 *   + Indic Tiny TTS offline fallback.
 * - Captures exact `word_timings` (WordBoundary timestamps) for millisecond-accurate karaoke captions.
 * - Supports real-time voice preset switching, playback speed (0.85x - 1.25x), and strict concurrency
 *   capping so audio prefetch never starves quiz/progress API calls.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/api";
import type { Lang, Segment } from "./composition";

export interface WordTiming {
  word: string;
  start: number;
  end: number;
}

export interface VoiceOption {
  id: string;
  label: string;
  shortLabel: string;
  gender: "female" | "male";
  lang: "en" | "ml" | "both";
  badge: string;
}

export const STUDIO_VOICE_OPTIONS: VoiceOption[] = [
  { id: "af_heart", label: "Heart · Kokoro Studio Female", shortLabel: "Heart (Studio)", gender: "female", lang: "en", badge: "Kokoro-82M" },
  { id: "af_bella", label: "Bella · Kokoro Expressive", shortLabel: "Bella (Studio)", gender: "female", lang: "en", badge: "Kokoro-82M" },
  { id: "bf_emma", label: "Emma · British Clear Female", shortLabel: "Emma (UK)", gender: "female", lang: "en", badge: "Kokoro-82M" },
  { id: "am_michael", label: "Michael · Kokoro Studio Male", shortLabel: "Michael (Studio)", gender: "male", lang: "en", badge: "Kokoro-82M" },
  { id: "edge_neerja", label: "Neerja · Indian EN Expressive", shortLabel: "Neerja (IN)", gender: "female", lang: "en", badge: "Edge Neural" },
  { id: "edge_ava", label: "Ava · Multilingual Studio", shortLabel: "Ava (Neural)", gender: "female", lang: "en", badge: "Edge Neural" },
  { id: "edge_sobhana", label: "Sobhana · മലയാളം Female", shortLabel: "Sobhana (ML)", gender: "female", lang: "ml", badge: "Edge Neural" },
  { id: "edge_midhun", label: "Midhun · മലയാളം Male", shortLabel: "Midhun (ML)", gender: "male", lang: "ml", badge: "Edge Neural" },
];

interface Entry {
  status: "loading" | "ready" | "fallback";
  audio: HTMLAudioElement | null;
  duration: number;
  wordTimings: WordTiming[];
  provider: string;
  requestedAt: number;
}

const BUFFER_TIMEOUT_MS = 3200;
const MAX_INFLIGHT = 2;
const SERVER_FALLBACK_COOLDOWN_MS = 60_000;

export function useNarrationAudio({
  enabled,
  language,
  voice = "af_heart",
  speed = 1.0,
  volume = 1.0,
  segments,
  activeIndex,
  localT,
  playing,
  holding,
  onMeasured,
}: {
  enabled: boolean;
  language: Lang;
  voice?: string;
  speed?: number;
  volume?: number;
  segments: Segment[];
  activeIndex: number;
  localT: number;
  playing: boolean;
  holding: boolean;
  onMeasured: (narration: string, seconds: number) => void;
}): {
  buffering: boolean;
  speaking: boolean;
  activeWordTimings: WordTiming[];
  activeProvider: string;
} {
  const cacheRef = useRef(new Map<string, Entry>());
  const [, setVersion] = useState(0);
  const speakingRef = useRef(false);
  const [speaking, setSpeaking] = useState(false);
  const onMeasuredRef = useRef(onMeasured);
  onMeasuredRef.current = onMeasured;

  const safeSpeed = Math.round(Math.max(0.75, Math.min(1.4, speed)) * 100) / 100;
  const keyFor = useCallback(
    (text: string) => `${language}|${voice}|${safeSpeed}|${text}`,
    [language, voice, safeSpeed]
  );

  const inflightRef = useRef(0);
  const reportedRef = useRef(new Set<string>());
  const serverCooldownUntilRef = useRef(0);
  const lastSpokenBrowserKeyRef = useRef<string>("");

  // Immediately stop old-language/old-voice audio when the student toggles EN <-> ML
  useEffect(() => {
    for (const e of cacheRef.current.values()) {
      if (e.audio && !e.audio.paused) {
        e.audio.pause();
      }
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    lastSpokenBrowserKeyRef.current = "";
  }, [language, voice]);

  const ensure = useCallback(
    (text: string, priority: boolean) => {
      if (text.trim().length < 2) return;
      const key = keyFor(text);
      const cache = cacheRef.current;
      const existing = cache.get(key);
      if (existing) {
        if (existing.status === "ready" && !reportedRef.current.has(key)) {
          reportedRef.current.add(key);
          onMeasuredRef.current(text, existing.duration);
        }
        return;
      }
      if (Date.now() < serverCooldownUntilRef.current) {
        cache.set(key, {
          status: "fallback",
          audio: null,
          duration: 0,
          wordTimings: [],
          provider: "browser_fallback",
          requestedAt: performance.now(),
        });
        return;
      }
      const cap = priority ? MAX_INFLIGHT : 1;
      if (inflightRef.current >= cap) return;

      const entry: Entry = {
        status: "loading",
        audio: null,
        duration: 0,
        wordTimings: [],
        provider: "loading",
        requestedAt: performance.now(),
      };
      cache.set(key, entry);
      inflightRef.current += 1;
      let settled = false;
      const bump = () => {
        if (!settled) {
          settled = true;
          inflightRef.current = Math.max(0, inflightRef.current - 1);
        }
        setVersion((v) => v + 1);
      };

      const controller = new AbortController();
      const abortTimer = setTimeout(() => controller.abort(), 18_000);

      void apiFetch<{
        audio_base64: string | null;
        mime_type: string | null;
        provider?: string;
        duration_sec?: number;
        word_timings?: WordTiming[];
        rate_limited?: boolean;
      }>("/api/v1/ai/tts", {
        method: "POST",
        signal: controller.signal,
        body: JSON.stringify({
          text: text.slice(0, 1100),
          language,
          voice,
          speed: safeSpeed,
        }),
      })
        .then((res) => {
          clearTimeout(abortTimer);
          if (entry.status !== "loading") return;
          if (!res.audio_base64) {
            entry.status = "fallback";
            entry.provider = "browser_fallback";
            if (res.rate_limited) {
              serverCooldownUntilRef.current = Date.now() + SERVER_FALLBACK_COOLDOWN_MS;
            }
            bump();
            return;
          }
          entry.provider = res.provider || "kokoro_82m";
          entry.wordTimings = Array.isArray(res.word_timings) ? res.word_timings : [];
          const audio = new Audio(`data:${res.mime_type || "audio/wav"};base64,${res.audio_base64}`);
          audio.preload = "auto";
          audio.volume = Math.max(0, Math.min(1, volume));
          audio.onloadedmetadata = () => {
            const d = Number.isFinite(audio.duration) && audio.duration > 0
              ? audio.duration
              : (res.duration_sec ?? 0);
            entry.audio = audio;
            entry.duration = d;
            entry.status = d > 0 ? "ready" : "fallback";
            if (entry.status === "ready") {
              reportedRef.current.add(key);
              onMeasuredRef.current(text, d);
            }
            bump();
          };
          audio.onerror = () => {
            entry.status = "fallback";
            entry.provider = "browser_fallback";
            bump();
          };
          audio.load();
        })
        .catch(() => {
          clearTimeout(abortTimer);
          entry.status = "fallback";
          entry.provider = "browser_fallback";
          bump();
        });
    },
    [keyFor, language, voice, safeSpeed, volume]
  );

  const active = activeIndex >= 0 ? segments[activeIndex] : undefined;

  useEffect(() => {
    if (!enabled || activeIndex < 0) return;
    for (let i = activeIndex; i < Math.min(segments.length, activeIndex + 2); i++) {
      const s = segments[i];
      if (s) ensure(s.narration, true);
    }
    if (inflightRef.current === 0) {
      for (let i = activeIndex + 2; i < Math.min(segments.length, activeIndex + 5); i++) {
        const s = segments[i];
        if (s && !cacheRef.current.has(keyFor(s.narration))) {
          ensure(s.narration, false);
          break;
        }
      }
    }
  });

  const activeEntry = active && enabled ? cacheRef.current.get(keyFor(active.narration)) : undefined;
  const buffering = Boolean(
    enabled &&
      playing &&
      !holding &&
      activeEntry &&
      activeEntry.status === "loading" &&
      localT < 0.25 &&
      performance.now() - activeEntry.requestedAt < BUFFER_TIMEOUT_MS
  );

  useEffect(() => {
    if (!buffering || !activeEntry) return;
    const remaining = Math.max(0, BUFFER_TIMEOUT_MS - (performance.now() - activeEntry.requestedAt));
    const timer = setTimeout(() => setVersion((v) => v + 1), remaining + 20);
    return () => clearTimeout(timer);
  }, [buffering, activeEntry]);

  useEffect(() => {
    const cache = cacheRef.current;
    const activeKey = active ? keyFor(active.narration) : "";
    for (const [k, e] of cache) {
      if (k !== activeKey && e.audio && !e.audio.paused) e.audio.pause();
    }
    const e = cache.get(activeKey);
    const hasSpeechApi = typeof window !== "undefined" && "speechSynthesis" in window;
    let nowSpeaking = false;

    if (enabled && e && e.status === "ready" && e.audio) {
      if (hasSpeechApi && window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
        lastSpokenBrowserKeyRef.current = "";
      }
      const a = e.audio;
      a.volume = Math.max(0, Math.min(1, volume));
      const want = playing && !holding && localT < e.duration - 0.04;
      if (want) {
        if (a.paused) {
          try {
            a.currentTime = Math.max(0, localT);
          } catch {
            // ignore seek errors before metadata
          }
          void a.play().catch(() => undefined);
        } else if (Math.abs(a.currentTime - localT) > 0.35) {
          try {
            a.currentTime = Math.max(0, localT);
          } catch {
            // ignore
          }
        }
        nowSpeaking = true;
      } else if (!a.paused) {
        a.pause();
      }
    } else if (enabled && active && e?.status === "fallback" && hasSpeechApi) {
      const want = playing && !holding && localT < active.speechSec;
      if (want) {
        if (lastSpokenBrowserKeyRef.current !== activeKey && localT < Math.max(1.2, active.speechSec - 0.5)) {
          window.speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(active.narration);
          u.lang = language === "ml" ? "ml-IN" : "en-IN";
          u.rate = safeSpeed;
          u.volume = Math.max(0, Math.min(1, volume));
          window.speechSynthesis.speak(u);
          lastSpokenBrowserKeyRef.current = activeKey;
        }
        nowSpeaking = window.speechSynthesis.speaking || localT < active.speechSec;
      } else {
        if (window.speechSynthesis.speaking) window.speechSynthesis.cancel();
        if (!playing) lastSpokenBrowserKeyRef.current = "";
      }
    } else {
      if (e?.audio && !e.audio.paused) e.audio.pause();
      if (hasSpeechApi && (!enabled || !playing)) {
        if (window.speechSynthesis.speaking) window.speechSynthesis.cancel();
        lastSpokenBrowserKeyRef.current = "";
      }
    }

    if (nowSpeaking !== speakingRef.current) {
      speakingRef.current = nowSpeaking;
      setSpeaking(nowSpeaking);
    }
  });

  useEffect(() => {
    const cache = cacheRef.current;
    return () => {
      for (const e of cache.values()) e.audio?.pause();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  return {
    buffering,
    speaking,
    activeWordTimings: activeEntry?.status === "ready" ? activeEntry.wordTimings : [],
    activeProvider: activeEntry?.provider || "kokoro_82m",
  };
}
