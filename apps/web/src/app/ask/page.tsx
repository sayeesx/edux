"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { LayoutGrid, Sparkles } from "@/components/ui/EduxIcons";
import { useAppStore } from "@/store/useAppStore";
import { LiveTutorPanel } from "@/components/tutor/LiveTutorPanel";
import { TeachingCanvas } from "@/components/canvas/TeachingCanvas";

export default function AskAIPage() {
  const { user } = useAppStore();
  const [showBoard, setShowBoard] = useState(true);
  const [initialQuestion, setInitialQuestion] = useState("");

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) setInitialQuestion(q);
  }, []);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E6F4EF] text-[#035D44]">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-xl font-semibold tracking-[-0.025em] text-[#1B1A18]">
              AI Biology Teacher
            </h1>
            <p className="text-xs text-[#6B6860]">
              Your interactive AI teacher for Photosynthesis: The Secret Life of Plants. Ask
              questions, inspect 3D plant anatomy, or speak aloud.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowBoard((b) => !b)}
          className={`inline-flex h-9 items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
            showBoard
              ? "border-[#035D44] bg-[#035D44] text-white"
              : "border-[#E6E3DC] bg-[#FEFDFB] text-[#1B1A18] hover:bg-[#F4F3F0]"
          }`}
        >
          <LayoutGrid className="h-3.5 w-3.5" />
          {showBoard ? "Hide 2D/3D Board" : "Open 2D/3D Teaching Board"}
        </button>
      </div>

      {initialQuestion && (
        <div className="rounded-2xl border border-[#C1E4D8] bg-[#E6F4EF] px-4 py-3 text-xs text-[#1B1A18]">
          <span className="font-semibold text-[#035D44]">Your question: </span>
          {initialQuestion}
        </div>
      )}

      {!user ? (
        <div className="flex min-h-[460px] flex-col items-center justify-center rounded-[22px] border border-[#E6E3DC] bg-[#FEFDFB] p-8 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E6F4EF] text-[#035D44]">
            <Sparkles className="h-6 w-6" />
          </span>
          <h2 className="mt-4 text-lg font-semibold text-[#1B1A18]">Ask me anything</h2>
          <p className="mt-1.5 max-w-sm text-sm text-[#6B6860]">
            Sign in with a student account to start a live voice or text tutoring session with
            interactive diagrams and 3D models.
          </p>
          <div className="mt-5 flex gap-2.5">
            <Link
              href="/login"
              className="inline-flex h-10 items-center rounded-xl bg-[#035D44] px-5 text-xs font-semibold text-white hover:bg-[#024B37]"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="inline-flex h-10 items-center rounded-xl border border-[#E6E3DC] bg-[#FEFDFB] px-5 text-xs font-semibold text-[#1B1A18] hover:bg-[#F4F3F0]"
            >
              Create Student Account
            </Link>
          </div>
        </div>
      ) : (
        <div className={`grid gap-5 ${showBoard ? "lg:grid-cols-12" : ""}`}>
          <div className={showBoard ? "lg:col-span-5" : "mx-auto w-full max-w-3xl"}>
            <LiveTutorPanel />
          </div>
          {showBoard && (
            <div className="lg:col-span-7">
              <TeachingCanvas />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
