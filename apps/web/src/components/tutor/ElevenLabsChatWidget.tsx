"use client";

import React, { useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/api";

export interface ChatMessage {
  id: string;
  role: "student" | "tutor";
  text: string;
  time: string;
}

interface ElevenLabsChatWidgetProps {
  lessonId?: string;
  lessonTitle?: string;
  currentSceneId?: string;
  currentTopic?: string;
  language: "en" | "ml";
  onLanguageChange?: (lang: "en" | "ml") => void;
  /** "floating" renders a flat bottom-right widget (zero shadows); "embedded" fills its parent container */
  variant?: "floating" | "embedded";
}

function nowStamp(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function ElevenLabsChatWidget({
  lessonId,
  lessonTitle,
  currentSceneId,
  currentTopic,
  language,
  onLanguageChange,
  variant = "floating",
}: ElevenLabsChatWidgetProps) {
  const [open, setOpen] = useState(variant === "embedded");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const listRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const isMl = language === "ml";

  const copy = isMl
    ? {
        trigger: "ട്യൂട്ടറോട് ചോദിക്കൂ",
        title: "ക്ലാസ് ട്യൂട്ടർ",
        close: "അടയ്ക്കുക",
        placeholder: "ഈ പാഠത്തെക്കുറിച്ച് എന്തെങ്കിലും ചോദിക്കൂ",
        send: "അയയ്ക്കുക",
        you: "നിങ്ങൾ",
        tutor: "ട്യൂട്ടർ",
        thinking: "ചിന്തിക്കുന്നു...",
        empty: "പാഠത്തിലെ ഏത് ഭാഗവും ലളിതമായി വിശദീകരിക്കാൻ ചോദിക്കാം.",
        prompts: [
          "ഇത് ലളിതമായി വീണ്ടും പറയാമോ?",
          "ഒരു ഉദാഹരണം തരാമോ?",
          "പരീക്ഷയ്ക്ക് എന്താണ് പ്രധാനം?",
        ],
      }
    : {
        trigger: "Ask tutor",
        title: "Lesson tutor",
        close: "Close",
        placeholder: "Ask a question about this lesson",
        send: "Send",
        you: "You",
        tutor: "Tutor",
        thinking: "Thinking...",
        empty: "Ask about anything on screen. Answers stay tied to this lesson.",
        prompts: [
          "Explain this part more simply",
          "Give me a real-life example",
          "What should I remember for exams?",
        ],
      };

  // Reset session when lesson or language changes so backend tutor responds in the selected language
  useEffect(() => {
    setSessionId(null);
    setError("");
  }, [lessonId, language]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, sending, open]);

  useEffect(() => {
    if (open && variant === "floating") {
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open, variant]);

  const ensureSession = async (): Promise<string> => {
    if (sessionId) return sessionId;
    const res = await apiFetch<{ session_id: string; greeting?: string }>("/api/v1/ai/tutor/sessions", {
      method: "POST",
      body: JSON.stringify({
        lesson_id: lessonId ?? null,
        current_scene_id: currentSceneId ?? null,
        language,
        mode: "text",
      }),
    });
    setSessionId(res.session_id);
    return res.session_id;
  };

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || sending) return;
    setInput("");
    setError("");
    setMessages((prev) => [...prev, { id: `s-${Date.now()}`, role: "student", text, time: nowStamp() }]);
    setSending(true);

    try {
      const sid = await ensureSession();
      const contextPrefix = currentTopic ? `[Current part: ${currentTopic}] ` : "";
      const res = await apiFetch<{ reply_text: string }>(`/api/v1/ai/tutor/sessions/${sid}/turn`, {
        method: "POST",
        body: JSON.stringify({
          message: `${contextPrefix}${text}`,
          modality: "text",
          current_scene_id: currentSceneId ?? null,
        }),
      });
      setMessages((prev) => [
        ...prev,
        { id: `t-${Date.now()}`, role: "tutor", text: res.reply_text, time: nowStamp() },
      ]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isMl
          ? "ഇപ്പോൾ മറുപടി ലഭിച്ചില്ല. വീണ്ടും ശ്രമിക്കൂ."
          : "Could not reach the tutor. Try again."
      );
    } finally {
      setSending(false);
    }
  };

  const panelContent = (
    <div
      data-testid="elevenlabs-chat-panel"
      className={
        variant === "embedded"
          ? "flex h-full min-h-0 flex-col bg-[#FFFFFF] text-[#0A0A0A]"
          : "flex h-[480px] w-[368px] max-w-[calc(100vw-24px)] flex-col overflow-hidden rounded-xl border border-[#D4D4D0] bg-[#FFFFFF] text-[#0A0A0A]"
      }
      style={{ boxShadow: "none" }}
    >
      {/* Flat ElevenLabs-style header: pure 1px hairline, no shadow, no gradient, no emoji */}
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-[#E5E5E3] bg-[#FFFFFF] px-4">
        <div className="flex min-w-0 items-center gap-2">
          <span className="h-2 w-2 shrink-0 rounded-full bg-[#0A0A0A]" aria-hidden="true" />
          <span className="truncate text-[13.5px] font-medium tracking-[-0.01em] text-[#0A0A0A]">
            {copy.title}
          </span>
          {currentTopic && (
            <span className="hidden truncate border-l border-[#E5E5E3] pl-2 font-mono text-[11px] text-[#6E6E6A] sm:inline">
              {currentTopic}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {onLanguageChange && (
            <div
              role="group"
              aria-label="Chat language"
              className="inline-flex h-7 items-center rounded-lg border border-[#E5E5E3] bg-[#F7F7F5] p-0.5 text-[11px] font-medium"
            >
              <button
                type="button"
                onClick={() => onLanguageChange("en")}
                className={`h-6 rounded-md px-2 transition-colors ${
                  language === "en" ? "bg-[#0A0A0A] text-[#FFFFFF]" : "text-[#6E6E6A] hover:text-[#0A0A0A]"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => onLanguageChange("ml")}
                className={`h-6 rounded-md px-2 transition-colors ${
                  language === "ml" ? "bg-[#0A0A0A] text-[#FFFFFF]" : "text-[#6E6E6A] hover:text-[#0A0A0A]"
                }`}
              >
                മലയാളം
              </button>
            </div>
          )}

          {variant === "floating" && (
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={copy.close}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-transparent text-[#6E6E6A] transition-colors hover:border-[#E5E5E3] hover:bg-[#F7F7F5] hover:text-[#0A0A0A]"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Messages thread: quiet editorial blocks, zero bubbles/gradients/shadows */}
      <div ref={listRef} className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {messages.length === 0 ? (
          <div className="space-y-4 pt-2">
            <div className="space-y-1">
              {lessonTitle && (
                <p className="font-mono text-[11px] text-[#6E6E6A]">{lessonTitle}</p>
              )}
              <p className="text-[13.5px] leading-relaxed text-[#4A4A46]">{copy.empty}</p>
            </div>
            <div className="space-y-1.5">
              {copy.prompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void sendMessage(prompt)}
                  className="flex w-full items-center justify-between rounded-lg border border-[#E5E5E3] bg-[#F7F7F5] px-3 py-2 text-left text-[13px] text-[#0A0A0A] transition-colors hover:border-[#0A0A0A] hover:bg-[#FFFFFF]"
                >
                  <span>{prompt}</span>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-[#6E6E6A]">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={
                m.role === "student"
                  ? "rounded-lg border border-[#E5E5E3] bg-[#F7F7F5] px-3.5 py-2.5"
                  : "border-l-2 border-[#0A0A0A] pl-3.5"
              }
            >
              <div className="mb-1 flex items-center justify-between gap-2">
                <span className="text-[11.5px] font-medium text-[#6E6E6A]">
                  {m.role === "student" ? copy.you : copy.tutor}
                </span>
                <span className="font-mono text-[10.5px] tabular-nums text-[#8E8E89]">{m.time}</span>
              </div>
              <p className="whitespace-pre-wrap text-[13.5px] leading-[1.55] text-[#0A0A0A]">{m.text}</p>
            </div>
          ))
        )}

        {sending && (
          <div className="border-l-2 border-[#D4D4D0] pl-3.5">
            <span className="text-[11.5px] font-medium text-[#6E6E6A]">{copy.tutor}</span>
            <p className="mt-1 font-mono text-[12px] text-[#6E6E6A]">{copy.thinking}</p>
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-[#D9B8B2] bg-[#FAF4F2] px-3 py-2 text-[12.5px] text-[#7A2E22]">
            {error}
          </div>
        )}
      </div>

      {/* Flat bottom composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage(input);
        }}
        className="shrink-0 border-t border-[#E5E5E3] bg-[#FFFFFF] p-3"
      >
        <div className="flex items-center gap-2 rounded-lg border border-[#D4D4D0] bg-[#F7F7F5] p-1 pl-3 transition-colors focus-within:border-[#0A0A0A] focus-within:bg-[#FFFFFF]">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={copy.placeholder}
            aria-label={copy.placeholder}
            className="min-w-0 flex-1 bg-transparent text-[13.5px] text-[#0A0A0A] placeholder:text-[#8E8E89] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!input.trim() || sending}
            aria-label={copy.send}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#0A0A0A] text-[#FFFFFF] transition-colors hover:bg-[#262624] disabled:bg-[#D4D4D0] disabled:text-[#8E8E89]"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 19V5M5 12l7-7 7 7" />
            </svg>
          </button>
        </div>
      </form>
    </div>
  );

  if (variant === "embedded") {
    return panelContent;
  }

  return (
    <div
      data-testid="elevenlabs-chat-widget"
      className="fixed bottom-16 right-4 z-[60]"
      style={{ boxShadow: "none" }}
    >
      {open ? (
        panelContent
      ) : (
        <button
          type="button"
          data-testid="elevenlabs-chat-trigger"
          onClick={() => setOpen(true)}
          className="inline-flex h-10 items-center gap-2 rounded-full border border-[#0A0A0A] bg-[#FFFFFF] px-4 text-[13px] font-medium text-[#0A0A0A] transition-colors hover:bg-[#0A0A0A] hover:text-[#FFFFFF]"
          style={{ boxShadow: "none" }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
          <span>{copy.trigger}</span>
        </button>
      )}
    </div>
  );
}
