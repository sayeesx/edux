"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Mic,
  MicOff,
  PhoneOff,
  Send,
  Square,
  Volume2,
  VolumeX,
} from "lucide-react";
import { UI_COPY } from "@edux/schemas";
import { apiFetch, getStoredAccessToken, WS_BASE_URL } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";
import { Button } from "@/components/ui/Primitives";
import { STUDIO_VOICE_OPTIONS } from "@/components/cinema/useNarrationAudio";
import { useLessonDirector } from "@/components/cinema/lessonDirector";

interface AdaptiveStateHUD {
  mastery_pct: number;
  zpd_band: string;
  strategy_label: string;
  recommended_difficulty: string;
  active_misconceptions?: string[];
}

interface ChatMsg {
  id: string;
  sender: "student" | "tutor" | "system";
  text: string;
  safetyFlagged?: boolean;
}

export function LiveTutorPanel({
  lessonId,
  currentSceneId,
  studentActionContext,
  darkTheme = false,
  onSpeakingChange,
}: {
  lessonId?: string;
  currentSceneId?: string;
  studentActionContext?: string;
  darkTheme?: boolean;
  onSpeakingChange?: (speaking: boolean) => void;
}) {
  const { user, language, dispatchVisualAction, dispatchVisualActions } = useAppStore();
  const director = useLessonDirector();
  const copy = UI_COPY[language];

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [wsConnected, setWsConnected] = useState<boolean>(false);
  const [micActive, setMicActive] = useState<boolean>(false);
  const [tutorSpeaking, setTutorSpeaking] = useState<boolean>(false);
  const [voiceOutputEnabled, setVoiceOutputEnabled] = useState<boolean>(true);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [streamingText, setStreamingText] = useState<string>("");
  const [interimVoiceText, setInterimVoiceText] = useState<string>("");
  const [micLevel, setMicLevel] = useState<number>(0);
  const [adaptiveState, setAdaptiveState] = useState<AdaptiveStateHUD | null>(null);
  const [tutorVoice, setTutorVoice] = useState<string>(language === "ml" ? "edge_sobhana" : "af_heart");
  const [inputText, setInputText] = useState<string>("");
  const [errorBanner, setErrorBanner] = useState<string>("");

  const wsRef = useRef<WebSocket | null>(null);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioQueueRef = useRef<Array<{ text: string; lang: string; b64: string | null; mime: string }>>([]);
  const isPlayingQueueRef = useRef<boolean>(false);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const speechRecRef = useRef<{ stop: () => void } | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const meterRafRef = useRef<number>(0);

  const micAllowedByParent = user?.student_profile?.microphone_allowed ?? true;
  const tutorAllowedByParent = user?.student_profile?.ai_tutor_allowed ?? true;

  const updateSpeaking = (val: boolean) => {
    setTutorSpeaking(val);
    onSpeakingChange?.(val);
  };

  const stopAllSpeechOutput = () => {
    audioQueueRef.current = [];
    isPlayingQueueRef.current = false;
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    updateSpeaking(false);
  };

  const drainAudioQueue = () => {
    if (!voiceOutputEnabled || isPlayingQueueRef.current) return;
    const next = audioQueueRef.current.shift();
    if (!next) {
      updateSpeaking(false);
      return;
    }
    isPlayingQueueRef.current = true;
    updateSpeaking(true);

    if (next.b64) {
      const audio = new Audio(`data:${next.mime || "audio/wav"};base64,${next.b64}`);
      activeAudioRef.current = audio;
      audio.onended = () => {
        isPlayingQueueRef.current = false;
        activeAudioRef.current = null;
        drainAudioQueue();
      };
      audio.onerror = () => {
        isPlayingQueueRef.current = false;
        activeAudioRef.current = null;
        drainAudioQueue();
      };
      void audio.play().catch(() => {
        isPlayingQueueRef.current = false;
        activeAudioRef.current = null;
        drainAudioQueue();
      });
      return;
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const utter = new SpeechSynthesisUtterance(next.text);
      utter.lang = next.lang === "ml" ? "ml-IN" : "en-IN";
      utter.rate = 0.98;
      utter.onend = () => {
        isPlayingQueueRef.current = false;
        drainAudioQueue();
      };
      utter.onerror = () => {
        isPlayingQueueRef.current = false;
        drainAudioQueue();
      };
      window.speechSynthesis.speak(utter);
    } else {
      isPlayingQueueRef.current = false;
      updateSpeaking(false);
    }
  };

  const enqueueSegment = (
    text: string,
    lang: string,
    audioBase64?: string | null,
    mimeType?: string | null
  ) => {
    if (!voiceOutputEnabled) return;
    audioQueueRef.current.push({
      text,
      lang,
      b64: audioBase64 ?? null,
      mime: mimeType || "audio/wav",
    });
    drainAudioQueue();
  };

  const stopMicrophoneCapture = () => {
    if (meterRafRef.current) {
      cancelAnimationFrame(meterRafRef.current);
      meterRafRef.current = 0;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
    setMicLevel(0);
    setInterimVoiceText("");
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    mediaRecorderRef.current = null;
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (speechRecRef.current) {
      try {
        speechRecRef.current.stop();
      } catch {
        // ignore
      }
      speechRecRef.current = null;
    }
    setMicActive(false);
  };

  const connectWebSocket = (sid: string) => {
    const tok = getStoredAccessToken();
    const url = `${WS_BASE_URL}/api/v1/ai/tutor/sessions/${sid}/live${
      tok ? `?token=${encodeURIComponent(tok)}` : ""
    }`;
    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      setWsConnected(true);
      setErrorBanner("");
    };

    ws.onmessage = (ev) => {
      try {
        const frame = JSON.parse(ev.data as string) as Record<string, unknown>;
        const ftype = frame.type;

        if (ftype === "visual_action" && frame.action) {
          dispatchVisualAction(frame.action);
          director?.bus.emit({
            type: "ai_visual_action",
            payload: frame.action as Record<string, unknown>,
          });
        } else if (ftype === "adaptive_state" && frame.plan && typeof frame.plan === "object") {
          setAdaptiveState(frame.plan as AdaptiveStateHUD);
        } else if (ftype === "tutor_chunk" && typeof frame.text === "string") {
          setStreamingText((prev) => prev + (frame.text as string));
        } else if (ftype === "tts_segment" && typeof frame.text === "string") {
          enqueueSegment(
            frame.text,
            String(frame.language ?? language),
            (frame.audio_base64 as string | null) ?? null,
            (frame.mime_type as string | null) ?? "audio/wav"
          );
        } else if (ftype === "interrupted") {
          stopAllSpeechOutput();
          setStreamingText("");
        } else if (ftype === "transcript_confirmed" && typeof frame.text === "string") {
          setMessages((prev) => [
            ...prev,
            { id: `stu-${Date.now()}`, sender: "student", text: frame.text as string },
          ]);
        } else if (ftype === "turn_complete") {
          const full = String(frame.full_text ?? "");
          setStreamingText("");
          setMessages((prev) => [
            ...prev,
            {
              id: `tut-${Date.now()}`,
              sender: "tutor",
              text: full,
              safetyFlagged: Boolean(frame.safety_flagged),
            },
          ]);
          if (Array.isArray(frame.visual_actions)) {
            dispatchVisualActions(frame.visual_actions);
          }
        } else if (ftype === "session_ended") {
          setSessionId(null);
          setWsConnected(false);
        }
      } catch {
        // ignore malformed frame
      }
    };

    ws.onclose = () => {
      setWsConnected(false);
    };
  };

  useEffect(() => {
    return () => {
      stopMicrophoneCapture();
      stopAllSpeechOutput();
      wsRef.current?.close();
    };
  }, []);

  const startSession = async () => {
    setErrorBanner("");
    try {
      const res = await apiFetch<{
        session_id: string;
        greeting: string;
      }>("/api/v1/ai/tutor/sessions", {
        method: "POST",
        body: JSON.stringify({
          lesson_id: lessonId ?? null,
          current_scene_id: currentSceneId ?? null,
          language,
          mode: micAllowedByParent ? "voice_stream" : "text",
        }),
      });
      setSessionId(res.session_id);
      setMessages([{ id: "greeting", sender: "tutor", text: res.greeting }]);
      connectWebSocket(res.session_id);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Could not start tutor session.");
    }
  };

  const interruptTutor = () => {
    stopAllSpeechOutput();
    setStreamingText("");
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "interrupt" }));
    }
  };

  const endSessionExplicitly = async () => {
    stopMicrophoneCapture();
    stopAllSpeechOutput();
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "end_session" }));
    } else if (sessionId) {
      await apiFetch(`/api/v1/ai/tutor/sessions/${sessionId}/end`, { method: "POST" }).catch(
        () => undefined
      );
    }
    wsRef.current?.close();
    setSessionId(null);
    setWsConnected(false);
    setStreamingText("");
  };

  const sendTutorTurn = async (
    text: string,
    intentHint?: "ask" | "simplify" | "another_example" | "hint" | "answer",
    modality: "text" | "voice" = "text"
  ) => {
    const trimmed = text.trim();
    if (!trimmed || !sessionId) return;
    interruptTutor();
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, sender: "student", text: trimmed }]);
    setInputText("");

    const actionCtx = studentActionContext || director?.bus.buildStudentContextSummary() || "";
    const enrichedMessage = actionCtx ? `${trimmed}\n[Context: ${actionCtx}]` : trimmed;

    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: "user_turn",
          text: enrichedMessage,
          modality,
          current_scene_id: currentSceneId ?? null,
          intent_hint: intentHint ?? null,
        })
      );
      return;
    }

    try {
      const fallbackRes = await apiFetch<{
        reply_text: string;
        visual_actions: unknown[];
        safety_flagged: boolean;
        adaptive_state?: AdaptiveStateHUD | null;
      }>(`/api/v1/ai/tutor/sessions/${sessionId}/turn`, {
        method: "POST",
        body: JSON.stringify({
          message: enrichedMessage,
          modality,
          current_scene_id: currentSceneId ?? null,
          intent_hint: intentHint ?? null,
        }),
      });
      if (fallbackRes.adaptive_state) {
        setAdaptiveState(fallbackRes.adaptive_state);
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `t-${Date.now()}`,
          sender: "tutor",
          text: fallbackRes.reply_text,
          safetyFlagged: fallbackRes.safety_flagged,
        },
      ]);
      dispatchVisualActions(fallbackRes.visual_actions);
      const tts = await apiFetch<{ audio_base64: string | null; mime_type: string | null }>(
        "/api/v1/ai/tts",
        {
          method: "POST",
          body: JSON.stringify({ text: fallbackRes.reply_text, language }),
        }
      ).catch(() => null);
      enqueueSegment(
        fallbackRes.reply_text,
        language,
        tts?.audio_base64 ?? null,
        tts?.mime_type ?? "audio/wav"
      );
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Tutor request failed.");
    }
  };

  const toggleLiveMicrophone = async () => {
    if (micActive) {
      stopMicrophoneCapture();
      return;
    }
    if (!micAllowedByParent) {
      setErrorBanner("Microphone access is disabled in Parent Privacy Controls.");
      return;
    }
    interruptTutor();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      setMicActive(true);

      // Real-time Web Audio API RMS microphone level meter
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AudioCtx();
        audioCtxRef.current = ctx;
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);
        const buf = new Uint8Array(analyser.frequencyBinCount);
        const tickMeter = () => {
          analyser.getByteTimeDomainData(buf);
          let sum = 0;
          for (let i = 0; i < buf.length; i++) {
            const d = (buf[i]! - 128) / 128;
            sum += d * d;
          }
          const rms = Math.sqrt(sum / buf.length);
          setMicLevel(Math.min(1, rms * 4.5));
          meterRafRef.current = requestAnimationFrame(tickMeter);
        };
        meterRafRef.current = requestAnimationFrame(tickMeter);
      } catch {
        // ignore if AudioContext unavailable
      }

      let interimTranscript = "";
      const SpeechRec =
        typeof window !== "undefined"
          ? ((window as unknown as Record<string, unknown>).SpeechRecognition ??
              (window as unknown as Record<string, unknown>).webkitSpeechRecognition)
          : null;

      if (SpeechRec) {
        const rec = new (SpeechRec as new () => {
          lang: string;
          continuous: boolean;
          interimResults: boolean;
          onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
          start: () => void;
          stop: () => void;
        })();
        rec.lang = language === "ml" ? "ml-IN" : "en-IN";
        rec.continuous = false;
        rec.interimResults = true;
        rec.onresult = (ev) => {
          const last = ev.results[ev.results.length - 1];
          interimTranscript = last?.[0]?.transcript ?? "";
          setInterimVoiceText(interimTranscript);
        };
        rec.start();
        speechRecRef.current = rec;
      }

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: "speech_start" }));
      }

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0 && wsRef.current?.readyState === WebSocket.OPEN) {
          const reader = new FileReader();
          reader.onloadend = () => {
            const b64 = String(reader.result ?? "").split(",")[1] ?? "";
            if (b64 && wsRef.current?.readyState === WebSocket.OPEN) {
              wsRef.current.send(JSON.stringify({ type: "audio_chunk", data: b64 }));
            }
          };
          reader.readAsDataURL(ev.data);
        }
      };

      recorder.onstop = () => {
        if (wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current.send(
            JSON.stringify({
              type: "audio_end",
              client_transcript: interimTranscript,
              current_scene_id: currentSceneId ?? null,
            })
          );
        } else if (interimTranscript) {
          void sendTutorTurn(interimTranscript, "ask", "voice");
        }
      };

      recorder.start(400);
    } catch {
      setMicActive(false);
      setErrorBanner("Microphone permission denied or no audio input device detected.");
    }
  };

  if (!tutorAllowedByParent) {
    return (
      <aside
        className={`rounded-xl border p-4 text-xs ${
          darkTheme
            ? "border-white/10 bg-white/[0.03] text-slate-400"
            : "border-slate-200 bg-white text-slate-600"
        }`}
      >
        AI Teacher sessions are paused by parent privacy settings.
      </aside>
    );
  }

  return (
    <aside
      aria-label="Live AI Teacher"
      data-testid="live-tutor-panel"
      className={`flex flex-col rounded-2xl p-3.5 ${
        darkTheme
          ? "border border-white/[0.08] bg-[#131724] text-slate-100"
          : "border border-slate-200/90 bg-white text-slate-900 shadow-sm"
      }`}
    >
      <div
        className={`mb-2.5 flex items-center justify-between gap-2 pb-2.5 ${
          darkTheme ? "border-b border-white/[0.07]" : "border-b border-slate-100"
        }`}
      >
        <div className="flex items-center gap-2">
          <span
            className={`h-2 w-2 rounded-full ${
              micActive
                ? "animate-ping bg-red-500"
                : sessionId
                ? wsConnected
                  ? "bg-emerald-400"
                  : "bg-amber-400"
                : "bg-slate-400"
            }`}
          />
          <h3 className="text-xs font-bold tracking-tight">EduX AI Tutor</h3>
        </div>

        <div className="flex items-center gap-1.5">
          <select
            aria-label="Tutor neural voice"
            value={tutorVoice}
            onChange={(e) => {
              const nv = e.target.value;
              setTutorVoice(nv);
              if (wsRef.current?.readyState === WebSocket.OPEN) {
                wsRef.current.send(JSON.stringify({ type: "set_voice", voice: nv }));
              }
            }}
            className={`max-w-[116px] rounded-lg border px-1.5 py-1 text-[10px] font-semibold focus:outline-none ${
              darkTheme
                ? "border-white/10 bg-[#0B0E17] text-slate-200"
                : "border-slate-200 bg-slate-50 text-slate-700"
            }`}
          >
            {STUDIO_VOICE_OPTIONS.filter((v) => v.lang === language || v.lang === "both").map((v) => (
              <option key={v.id} value={v.id} className="bg-slate-900 text-white">
                {v.shortLabel}
              </option>
            ))}
          </select>
          <button
            type="button"
            aria-label={voiceOutputEnabled ? "Mute tutor voice" : "Unmute tutor voice"}
            onClick={() => {
              if (voiceOutputEnabled) stopAllSpeechOutput();
              setVoiceOutputEnabled((v) => !v);
            }}
            className={`rounded-lg p-1.5 transition-colors ${
              darkTheme
                ? "text-slate-400 hover:bg-white/10 hover:text-white"
                : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            {voiceOutputEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Live BKT Adaptive Teaching Strategy HUD */}
      {sessionId && adaptiveState && (
        <div
          data-testid="adaptive-strategy-hud"
          className={`mb-2 flex flex-wrap items-center justify-between gap-1.5 rounded-xl px-2.5 py-1.5 text-[10px] ${
            darkTheme
              ? "border border-teal-500/25 bg-teal-950/35 text-teal-200"
              : "border border-teal-200 bg-teal-50/80 text-teal-900"
          }`}
        >
          <span className="font-bold">
            Adaptive: {adaptiveState.strategy_label}
          </span>
          <span className="font-mono font-semibold">
            BKT Mastery {adaptiveState.mastery_pct}% · {adaptiveState.recommended_difficulty}
          </span>
        </div>
      )}

      {/* Live Microphone Waveform & Interim Speech Preview */}
      {micActive && (
        <div
          className={`mb-2 flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-[11px] ${
            darkTheme ? "bg-red-950/40 text-red-200" : "bg-red-50 text-red-800"
          }`}
        >
          <div className="flex h-4 items-end gap-0.5">
            {[0.4, 0.75, 1.0, 0.8, 0.5].map((mul, idx) => (
              <span
                key={idx}
                className="w-1 rounded-full bg-red-500 transition-all duration-75"
                style={{ height: `${Math.max(22, Math.round(micLevel * mul * 100))}%` }}
              />
            ))}
          </div>
          <span className="truncate font-medium">
            {interimVoiceText || "Listening... speak your question"}
          </span>
        </div>
      )}

      {!sessionId ? (
        <div className="space-y-2.5 py-1">
          <p className={`text-xs leading-relaxed ${darkTheme ? "text-slate-400" : "text-slate-600"}`}>
            Ask questions by voice or text, interrupt anytime, or request a visual demonstration on the stage.
          </p>
          <button
            type="button"
            onClick={() => void startSession()}
            data-testid="start-tutor-btn"
            className="flex min-h-[40px] w-full items-center justify-center rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-teal-500"
          >
            Start Live AI Tutor
          </button>
        </div>
      ) : (
        <>
          <div
            className={`mb-2.5 max-h-[240px] min-h-[140px] space-y-2 overflow-y-auto rounded-xl p-2.5 ${
              darkTheme ? "bg-[#0B0E17]" : "bg-slate-50"
            }`}
          >
            {messages.map((m) => (
              <div
                key={m.id}
                className={`rounded-xl px-3 py-2 text-xs leading-relaxed ${
                  m.sender === "student"
                    ? "ml-6 bg-teal-600 text-white"
                    : m.safetyFlagged
                    ? "mr-3 border border-amber-500/40 bg-amber-950/40 text-amber-200"
                    : darkTheme
                    ? "mr-3 border border-white/[0.06] bg-white/[0.04] text-slate-200"
                    : "mr-3 border border-slate-200 bg-white text-slate-800"
                }`}
              >
                {m.text}
              </div>
            ))}
            {streamingText && (
              <div
                className={`mr-3 rounded-xl px-3 py-2 text-xs leading-relaxed ${
                  darkTheme
                    ? "border border-teal-500/30 bg-teal-950/40 text-teal-100"
                    : "border border-teal-200 bg-teal-50 text-slate-900"
                }`}
              >
                {streamingText}
              </div>
            )}
          </div>

          <div className="mb-2 flex flex-wrap gap-1">
            {[
              { label: copy.simplifyConcept, intent: "simplify" as const, prompt: "Please simplify this concept with an everyday example." },
              { label: "Explain differently", intent: "simplify" as const, prompt: "Explain this concept in a completely different way using an analogy." },
              { label: "Give example", intent: "ask" as const, prompt: "Give me a concrete step-by-step worked example." },
              { label: "Test me", intent: "ask" as const, prompt: "Test my understanding with one short check question." },
              { label: copy.giveHint, intent: "hint" as const, prompt: "Give me a short hint without revealing the answer." },
              { label: "Show in 3D", intent: "ask" as const, prompt: "Show me an interactive 3D model on the board and highlight its key part." },
            ].map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => void sendTutorTurn(chip.prompt, chip.intent)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  darkTheme
                    ? "border-white/10 bg-white/[0.03] text-slate-300 hover:border-teal-400/50 hover:text-white"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300"
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendTutorTurn(inputText, "ask", "text");
            }}
            className="space-y-2"
          >
            <div className="flex gap-1.5">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={
                  language === "ml"
                    ? "നിങ്ങളുടെ സംശയം ചോദിക്കൂ..."
                    : "Ask a question..."
                }
                aria-label="Ask AI Tutor"
                data-testid="tutor-input"
                className={`min-h-[38px] flex-1 rounded-xl border px-3 text-xs focus:outline-none ${
                  darkTheme
                    ? "border-white/10 bg-[#0B0E17] text-white placeholder:text-slate-500 focus:border-teal-500"
                    : "border-slate-200 bg-white text-slate-900 focus:border-slate-400"
                }`}
              />
              <button
                type="submit"
                aria-label="Send message"
                data-testid="tutor-send-btn"
                className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white hover:bg-teal-500"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5">
                {micAllowedByParent && (
                  <button
                    type="button"
                    onClick={() => void toggleLiveMicrophone()}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-semibold ${
                      micActive
                        ? "bg-red-600 text-white"
                        : darkTheme
                        ? "border border-white/10 bg-white/[0.05] text-slate-200 hover:bg-white/10"
                        : "border border-slate-200 bg-slate-50 text-slate-700"
                    }`}
                  >
                    {micActive ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                    {micActive ? "Send Voice" : copy.startVoice}
                  </button>
                )}

                {(tutorSpeaking || Boolean(streamingText)) && (
                  <Button
                    type="button"
                    size="sm"
                    variant="amber"
                    onClick={interruptTutor}
                    data-testid="interrupt-tutor-btn"
                  >
                    <Square className="h-3 w-3" />
                    {copy.interruptTutor}
                  </Button>
                )}
              </div>

              <button
                type="button"
                onClick={() => void endSessionExplicitly()}
                data-testid="end-tutor-btn"
                className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[11px] font-semibold text-red-400 hover:bg-red-500/10"
              >
                <PhoneOff className="h-3 w-3" />
                End
              </button>
            </div>
          </form>
        </>
      )}

      {errorBanner && (
        <div className="mt-2 rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-[11px] text-red-300">
          {errorBanner}
        </div>
      )}
    </aside>
  );
}
