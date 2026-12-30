"use client";

import React, { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "@/components/ui/EduxIcons";

export function VolumeControl({
  volume,
  muted,
  onVolumeChange,
  onToggleMute,
  theme = "dark",
}: {
  volume: number;
  muted: boolean;
  onVolumeChange: (nextVolume: number) => void;
  onToggleMute: () => void;
  theme?: "light" | "dark";
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const effectiveVol = muted ? 0 : Math.max(0, Math.min(1, volume));
  const pct = Math.round(effectiveVol * 100);
  const isDark = theme === "dark";

  return (
    <div ref={rootRef} className="relative shrink-0" data-no-stage-pause="true">
      <button
        type="button"
        data-testid="sound-volume-btn"
        aria-label="Open volume control"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={
          isDark
            ? "flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-200 transition-colors hover:bg-white/10 hover:text-white"
            : "flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6E3DC] bg-[#F4F3F0] text-[#1B1A18] transition-colors hover:bg-[#EBE8E1]"
        }
      >
        {muted || effectiveVol <= 0.001 ? (
          <VolumeX className="h-4 w-4" />
        ) : (
          <Volume2 className="h-4 w-4" />
        )}
      </button>

      {open && (
        <div
          data-testid="volume-bar-popover"
          className={`absolute bottom-full right-0 z-50 mb-2.5 w-52 rounded-xl border p-3 shadow-xl backdrop-blur-md ${
            isDark
              ? "border-white/15 bg-[#12151C]/95 text-white"
              : "border-[#E0DDD5] bg-white/95 text-[#1B1A18]"
          }`}
        >
          <div className="mb-2 flex items-center justify-between text-[11px] font-semibold">
            <span className={isDark ? "text-slate-300" : "text-[#575550]"}>Sound Volume</span>
            <span className="font-mono tabular-nums text-emerald-500">{pct}%</span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              aria-label={muted ? "Unmute sound" : "Mute sound"}
              onClick={onToggleMute}
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                isDark
                  ? "border-white/10 bg-white/5 text-slate-200 hover:bg-white/15"
                  : "border-[#E6E3DC] bg-[#F4F3F0] text-[#1B1A18] hover:bg-[#E7E4DC]"
              }`}
            >
              {muted || effectiveVol <= 0.001 ? (
                <VolumeX className="h-3.5 w-3.5" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" />
              )}
            </button>
            <input
              type="range"
              data-testid="volume-bar-slider"
              aria-label="Audio volume"
              min={0}
              max={100}
              step={1}
              value={pct}
              onChange={(e) => {
                const next = Number(e.target.value) / 100;
                onVolumeChange(next);
              }}
              className="h-1.5 flex-1 cursor-pointer accent-emerald-500"
            />
          </div>
        </div>
      )}
    </div>
  );
}
