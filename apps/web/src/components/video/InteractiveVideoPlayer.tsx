"use client";

import React, { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Captions, CheckCircle2 } from "@/components/ui/EduxIcons";
import { evaluateAuthoritativeVideoClock } from "@edux/lesson-engine";
import type { LessonQuestion, VideoInteractionItem } from "@edux/schemas";
import { API_BASE_URL } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";
import { QuestionCard } from "@/components/assessment/QuestionCard";
import { Badge, Button } from "@/components/ui/Primitives";

export function InteractiveVideoPlayer({
  lessonId,
  mediaAssetId,
  durationMs = 16000,
  chapters = [],
  interactions,
  questions,
  initialPositionMs = 0,
  initialCompletedInteractionIds = [],
  isProceduralSample = false,
  onSyncVideoProgress,
}: {
  lessonId: string;
  mediaAssetId: string;
  durationMs?: number;
  chapters?: Array<{ timestamp_ms: number; title: string }>;
  interactions: VideoInteractionItem[];
  questions: LessonQuestion[];
  initialPositionMs?: number;
  initialCompletedInteractionIds?: string[];
  isProceduralSample?: boolean;
  onSyncVideoProgress?: (posMs: number, completedInteractionId?: string) => void;
}) {
  const dispatchVisualAction = useAppStore((s) => s.dispatchVisualAction);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const prevClockRef = useRef<number>(initialPositionMs);
  const triggeredSetRef = useRef<Set<string>>(new Set());
  const [completedSet, setCompletedSet] = useState<Set<string>>(
    () => new Set(initialCompletedInteractionIds)
  );

  const [playing, setPlaying] = useState<boolean>(false);
  const [clockMs, setClockMs] = useState<number>(initialPositionMs);
  const [totalDurationMs, setTotalDurationMs] = useState<number>(Math.max(4000, durationMs));
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [showCaptions, setShowCaptions] = useState<boolean>(true);
  const [activeOverlays, setActiveOverlays] = useState<VideoInteractionItem[]>([]);
  const [pausedCheckpoint, setPausedCheckpoint] = useState<VideoInteractionItem | null>(null);
  const [useProceduralClock, setUseProceduralClock] = useState<boolean>(isProceduralSample);

  const handleAuthoritativeTick = (nextMs: number) => {
    const evalRes = evaluateAuthoritativeVideoClock({
      previousClockMs: prevClockRef.current,
      currentClockMs: nextMs,
      interactions,
      triggeredInCurrentPlaybackSet: triggeredSetRef.current,
      completedInteractionIds: completedSet,
    });
    prevClockRef.current = nextMs;
    setClockMs(nextMs);
    setActiveOverlays(evalRes.activeOverlays);

    // Dispatch any 3D/2D canvas synchronization overlays safely
    for (const ov of evalRes.activeOverlays) {
      if (ov.interaction_type === "overlay_3d" && typeof ov.payload.asset_id === "string") {
        dispatchVisualAction({
          action: "show_3d_scene",
          asset_id: ov.payload.asset_id,
          focus_part: typeof ov.payload.focus_part === "string" ? ov.payload.focus_part : null,
          hidden_parts: [],
          show_labels: true,
        });
      }
    }

    if (evalRes.pauseTrigger) {
      triggeredSetRef.current.add(evalRes.pauseTrigger.id);
      setPlaying(false);
      if (videoRef.current && !videoRef.current.paused) {
        videoRef.current.pause();
      }
      setPausedCheckpoint(evalRes.pauseTrigger);
    }
  };

  // Pause automatically when browser tab is backgrounded
  useEffect(() => {
    const onVis = () => {
      if (document.hidden) {
        setPlaying(false);
        videoRef.current?.pause();
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  // Authoritative rAF clock for procedural sample track (when no external binary video file is loaded)
  useEffect(() => {
    if (!useProceduralClock || !playing) return;
    let rafId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      const delta = (now - lastTs) * playbackRate;
      lastTs = now;
      const next = Math.min(totalDurationMs, prevClockRef.current + delta);
      handleAuthoritativeTick(next);
      if (next >= totalDurationMs) {
        setPlaying(false);
        onSyncVideoProgress?.(totalDurationMs);
        return;
      }
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  });

  const togglePlay = () => {
    if (pausedCheckpoint) return;
    if (useProceduralClock) {
      if (clockMs >= totalDurationMs) {
        prevClockRef.current = 0;
        triggeredSetRef.current.clear();
        setClockMs(0);
      }
      setPlaying((p) => !p);
    } else if (videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.playbackRate = playbackRate;
        void videoRef.current.play();
        setPlaying(true);
      } else {
        videoRef.current.pause();
        setPlaying(false);
      }
    }
  };

  const seekToMs = (targetMs: number) => {
    const clamped = Math.max(0, Math.min(totalDurationMs, targetMs));
    setPausedCheckpoint(null);
    if (!useProceduralClock && videoRef.current) {
      videoRef.current.currentTime = clamped / 1000;
    }
    handleAuthoritativeTick(clamped);
    onSyncVideoProgress?.(Math.round(clamped));
  };

  const completeCheckpointAndResume = (interactionId: string) => {
    const nextDone = new Set(completedSet);
    nextDone.add(interactionId);
    setCompletedSet(nextDone);
    setPausedCheckpoint(null);
    onSyncVideoProgress?.(Math.round(clockMs), interactionId);
    setPlaying(true);
    if (!useProceduralClock && videoRef.current) {
      void videoRef.current.play();
    }
  };

  const activeCaption =
    clockMs < 5000
      ? "The Sun sits at the gravitational center of our Solar System."
      : clockMs < 11000
      ? "Earth orbits third from the Sun inside the habitable liquid-water zone."
      : "Beyond Mars orbit the giant planets Jupiter, Saturn, Uranus, and Neptune.";

  const checkpointQuestion = pausedCheckpoint?.question_id
    ? questions.find((q) => q.id === pausedCheckpoint.question_id) ?? null
    : null;

  return (
    <div className="space-y-3 rounded-2xl border-2 border-slate-300 bg-slate-950 p-4 text-white" data-testid="interactive-video-player">
      {/* Video Viewport with Responsive Coordinate Overlay Mapping */}
      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-slate-900">
        {!useProceduralClock ? (
          <video
            ref={videoRef}
            src={`${API_BASE_URL}/api/v1/media/${mediaAssetId}/stream`}
            className="h-full w-full object-contain"
            playsInline
            onLoadedMetadata={(e) => {
              const dur = Math.round(e.currentTarget.duration * 1000);
              if (dur > 0) setTotalDurationMs(dur);
              if (initialPositionMs > 0) {
                e.currentTarget.currentTime = initialPositionMs / 1000;
              }
            }}
            onTimeUpdate={(e) =>
              handleAuthoritativeTick(Math.round(e.currentTarget.currentTime * 1000))
            }
            onPause={() => setPlaying(false)}
            onPlay={() => setPlaying(true)}
            onError={() => setUseProceduralClock(true)}
          />
        ) : (
          /* Procedural Educational Animation Track synchronized strictly to clockMs */
          <svg viewBox="0 0 800 450" className="h-full w-full">
            <rect width="800" height="450" fill="#0B1120" />
            <circle cx="400" cy="225" r="44" fill="#F59E0B" />
            <text x="400" y="230" textAnchor="middle" fill="#0F172A" fontSize="14" fontWeight="bold">
              SUN
            </text>
            {[
              { name: "Mercury", r: 85, speed: 0.0022, color: "#94A3B8", size: 7 },
              { name: "Venus", r: 122, speed: 0.0016, color: "#FBBF24", size: 10 },
              { name: "Earth", r: 168, speed: 0.0011, color: "#38BDF8", size: 12 },
              { name: "Jupiter", r: 228, speed: 0.0006, color: "#FB923C", size: 20 },
            ].map((pl) => {
              const ang = clockMs * pl.speed;
              const px = 400 + Math.cos(ang) * pl.r;
              const py = 225 + Math.sin(ang) * (pl.r * 0.56);
              return (
                <g key={pl.name}>
                  <ellipse
                    cx="400"
                    cy="225"
                    rx={pl.r}
                    ry={pl.r * 0.56}
                    fill="none"
                    stroke="#1E293B"
                    strokeDasharray="4 4"
                  />
                  <circle cx={px} cy={py} r={pl.size} fill={pl.color} />
                  <text x={px} y={py - pl.size - 6} textAnchor="middle" fill="#E2E8F0" fontSize="12">
                    {pl.name}
                  </text>
                </g>
              );
            })}
          </svg>
        )}

        {/* Active Responsive Percentage-Mapped Hotspots & Annotations */}
        {activeOverlays
          .filter((ov) => ov.id !== pausedCheckpoint?.id)
          .map((ov) => {
            const xPct = Number(ov.payload.x_pct ?? 50);
            const yPct = Number(ov.payload.y_pct ?? 25);
            return (
              <div
                key={ov.id}
                style={{ left: `${xPct}%`, top: `${yPct}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 rounded-xl border-2 border-amber-400 bg-slate-900/95 px-3 py-2 text-xs shadow-lg"
              >
                <div className="font-bold text-amber-300">{ov.title}</div>
                {typeof ov.payload.detail === "string" && (
                  <div className="mt-0.5 max-w-[220px] text-slate-200">{ov.payload.detail}</div>
                )}
              </div>
            );
          })}

        {/* Captions Track */}
        {showCaptions && (
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-lg bg-black/80 px-3 py-1.5 text-center text-xs font-medium text-slate-100">
            {activeCaption}
          </div>
        )}
      </div>

      {/* Authoritative Timeline Scrubber with Interaction Markers */}
      <div className="space-y-1.5">
        <div className="relative flex items-center">
          <input
            type="range"
            aria-label="Video timeline seek"
            min={0}
            max={totalDurationMs}
            value={Math.round(clockMs)}
            onChange={(e) => seekToMs(Number(e.target.value))}
            className="w-full accent-amber-500"
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
          <div className="flex items-center gap-2">
            <Button size="sm" variant="amber" onClick={togglePlay} aria-label={playing ? "Pause video" : "Play video"}>
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {playing ? "Pause" : "Play"}
            </Button>
            <Button size="sm" variant="ghost" className="text-slate-200 hover:bg-slate-800" onClick={() => seekToMs(0)}>
              <RotateCcw className="h-4 w-4" />
            </Button>
            <span className="font-mono">
              {(clockMs / 1000).toFixed(1)}s / {(totalDurationMs / 1000).toFixed(1)}s
            </span>
          </div>

          <div className="flex items-center gap-2">
            {([0.75, 1, 1.25, 1.5] as const).map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => {
                  setPlaybackRate(spd);
                  if (videoRef.current) videoRef.current.playbackRate = spd;
                }}
                className={`rounded px-2 py-0.5 font-semibold ${
                  playbackRate === spd ? "bg-brand text-white" : "bg-slate-800 text-slate-300"
                }`}
              >
                {spd}x
              </button>
            ))}
            <button
              type="button"
              onClick={() => setShowCaptions((c) => !c)}
              className={`inline-flex items-center gap-1 rounded px-2 py-1 font-semibold ${
                showCaptions ? "bg-amber-600 text-white" : "bg-slate-800 text-slate-300"
              }`}
            >
              <Captions className="h-3.5 w-3.5" />
              CC
            </button>
          </div>
        </div>
      </div>

      {/* Chapter & Checkpoint Chips */}
      <div className="flex flex-wrap gap-1.5">
        {chapters.map((ch, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => seekToMs(ch.timestamp_ms)}
            className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-200 hover:border-teal-500"
          >
            {(ch.timestamp_ms / 1000).toFixed(0)}s • {ch.title}
          </button>
        ))}
        {interactions.map((vi) => (
          <button
            key={vi.id}
            type="button"
            onClick={() => seekToMs(vi.timestamp_ms)}
            className="inline-flex items-center gap-1 rounded-md border border-amber-500/50 bg-amber-950/50 px-2.5 py-1 text-xs text-amber-200 hover:bg-amber-900/60"
          >
            {completedSet.has(vi.id) && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
            @{(vi.timestamp_ms / 1000).toFixed(1)}s: {vi.title}
          </button>
        ))}
      </div>

      {/* Paused Interactive Video Checkpoint Modal/Drawer */}
      {pausedCheckpoint && (
        <div
          data-testid="video-checkpoint-card"
          className="rounded-xl border-2 border-amber-400 bg-paper p-4 text-slate-900"
        >
          <div className="mb-2 flex items-center justify-between">
            <Badge tone="amber">
              Interactive Checkpoint @ {(pausedCheckpoint.timestamp_ms / 1000).toFixed(1)}s
            </Badge>
            <span className="text-xs font-semibold text-slate-600">
              Complete interaction to resume playback
            </span>
          </div>
          <h4 className="mb-2 text-base font-bold">{pausedCheckpoint.title}</h4>

          {checkpointQuestion ? (
            <QuestionCard
              question={checkpointQuestion}
              lessonId={lessonId}
              videoInteractionId={pausedCheckpoint.id}
              onCompleted={(isCorrect) => {
                if (isCorrect) {
                  setTimeout(() => completeCheckpointAndResume(pausedCheckpoint.id), 900);
                }
              }}
            />
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-slate-700">
                {String(pausedCheckpoint.payload.detail ?? "Inspect this concept before continuing.")}
              </p>
              <Button onClick={() => completeCheckpointAndResume(pausedCheckpoint.id)}>
                Continue Video
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
