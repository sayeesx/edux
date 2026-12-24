"use client";

/**
 * Narration audio engine that slaves neural TTS audio to the lesson's single authoritative clock.
 *
 * - Prefetches Gemini TTS audio with a strict concurrency cap (max 2 requests in flight) so
 *   narration fetches NEVER saturate browser HTTP/1.1 connections for quiz/progress API calls.
 * - Reports measured speech durations back so the timeline lays out to exact spoken length.
 * - Seamlessly falls back to browser Web Speech synthesis when the server TTS provider is
 *   temporarily unavailable or rate-limited, keeping the clock running smoothly.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/api";
import type { Lang, Segment } from "./composition";

interface Entry {
  status: "loading" | "ready" | "fallback";
  audio: HTMLAudioElement | null;
  duration: number;
  requestedAt: number;
}

const BUFFER_TIMEOUT_MS = 2800;
const MAX_INFLIGHT = 2;
const SERVER_FALLBACK_COOLDOWN_MS = 60_000;

export function useNarrationAudio({
  enabled,
  language,
  voice = "female",
  segments,
  activeIndex,
  localT,
  playing,
  holding,
  onMeasured,
}: {
  enabled: boolean;
  language: Lang;
  voice?: "female" | "male";
  segments: Segment[];
  activeIndex: number;
  localT: number;
  playing: boolean;
  holding: boolean;
  onMeasured: (narration: string, seconds: number) => void;
}): { buffering: boolean; speaking: boolean } {
  const cacheRef = useRef(new Map<string, Entry>());
  const [, setVersion] = useState(0);
  const speakingRef = useRef(false);
  const [speaking, setSpeaking] = useState(false);
  const onMeasuredRef = useRef(onMeasured);
  onMeasuredRef.current = onMeasured;

  const keyFor = useCallback((text: string) => `${language}|${voice}|${text}`, [language, voice]);

  const inflightRef = useRef(0);
  const reportedRef = useRef(new Set<string>());
  const serverCooldownUntilRef = useRef(0);
  const lastSpokenBrowserKeyRef = useRef<string>("");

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
      // Respect temporary server cooldown (e.g., Gemini Free Tier quota reached)
      if (Date.now() < serverCooldownUntilRef.current) {
        cache.set(key, { status: "fallback", audio: null, duration: 0, requestedAt: performance.now() });
        return;
      }
      // Strict concurrency cap so TTS never starves quiz/progress requests
      const cap = priority ? MAX_INFLIGHT : 1;
      if (inflightRef.current >= cap) return;

      const entry: Entry = { status: "loading", audio: null, duration: 0, requestedAt: performance.now() };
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
      const abortTimer = setTimeout(() => controller.abort(), 14_000);

      void apiFetch<{
        audio_base64: string | null;
        mime_type: string | null;
        rate_limited?: boolean;
      }>("/api/v1/ai/tts", {
        method: "POST",
        signal: controller.signal,
        body: JSON.stringify({ text: text.slice(0, 1100), language, voice }),
      })
        .then((res) => {
          clearTimeout(abortTimer);
          if (entry.status !== "loading") return;
          if (!res.audio_base64) {
            entry.status = "fallback";
            if (res.rate_limited) {
              serverCooldownUntilRef.current = Date.now() + SERVER_FALLBACK_COOLDOWN_MS;
            }
            bump();
            return;
          }
          const audio = new Audio(`data:${res.mime_type || "audio/wav"};base64,${res.audio_base64}`);
          audio.preload = "auto";
          audio.onloadedmetadata = () => {
            const d = Number.isFinite(audio.duration) ? audio.duration : 0;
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
            bump();
          };
          audio.load();
        })
        .catch(() => {
          clearTimeout(abortTimer);
          entry.status = "fallback";
          bump();
        });
    },
    [keyFor, language, voice]
  );

  const active = activeIndex >= 0 ? segments[activeIndex] : undefined;

  // Prefetch current + next segment (respecting strict concurrency cap)
  useEffect(() => {
    if (!enabled || activeIndex < 0) return;
    for (let i = activeIndex; i < Math.min(segments.length, activeIndex + 2); i++) {
      const s = segments[i];
      if (s) ensure(s.narration, true);
    }
    // Gentle look-ahead when idle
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

  // Slave neural audio (or browser Web Speech fallback) to the master clock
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
        if (lastSpokenBrowserKeyRef.current !== activeKey && localT < 1.2) {
          window.speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(active.narration);
          u.lang = language === "ml" ? "ml-IN" : "en-IN";
          u.rate = 0.98;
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

  return { buffering, speaking };
}
