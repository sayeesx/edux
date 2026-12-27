"use client";

import React from "react";

export interface EduxLoaderProps {
  size?: number;
  className?: string;
  /** "default" uses #1f4332 + #b7d62f; "light" uses white + #c5e000 for dark buttons/surfaces */
  tone?: "default" | "light";
  label?: string;
}

export function EduxLoader({
  size = 44,
  className = "",
  tone = "default",
  label = "Loading",
}: EduxLoaderProps) {
  const darkFill = tone === "light" ? "#ffffff" : "#1f4332";
  const limeFill = tone === "light" ? "#c5e000" : "#b7d62f";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="272 181 480 480"
      width={size}
      height={size}
      role="img"
      aria-label={label}
      className={className}
      style={{ display: "block", flexShrink: 0 }}
    >
      <g transform="rotate(0 512 421)">
        <path className="edux-lb0" fill={limeFill} d="M431 292H485L512 390C492 390 475 378 466 358Z" />
      </g>
      <g transform="rotate(0 512 421)">
        <path className="edux-lb1" fill={darkFill} d="M540 217H592Q596 217 595 221L561 357C553 377 535 390 513 390Z" />
      </g>
      <g transform="rotate(90 512 421)">
        <path className="edux-lb2" fill={limeFill} d="M431 292H485L512 390C492 390 475 378 466 358Z" />
      </g>
      <g transform="rotate(90 512 421)">
        <path className="edux-lb3" fill={darkFill} d="M540 217H592Q596 217 595 221L561 357C553 377 535 390 513 390Z" />
      </g>
      <g transform="rotate(180 512 421)">
        <path className="edux-lb4" fill={limeFill} d="M431 292H485L512 390C492 390 475 378 466 358Z" />
      </g>
      <g transform="rotate(180 512 421)">
        <path className="edux-lb5" fill={darkFill} d="M540 217H592Q596 217 595 221L561 357C553 377 535 390 513 390Z" />
      </g>
      <g transform="rotate(270 512 421)">
        <path className="edux-lb6" fill={limeFill} d="M431 292H485L512 390C492 390 475 378 466 358Z" />
      </g>
      <g transform="rotate(270 512 421)">
        <path className="edux-lb7" fill={darkFill} d="M540 217H592Q596 217 595 221L561 357C553 377 535 390 513 390Z" />
      </g>
    </svg>
  );
}

export function EduxPageLoader({
  label,
  fullScreen = false,
  size = 64,
  tone = "default",
}: {
  label?: string;
  fullScreen?: boolean;
  size?: number;
  tone?: "default" | "light";
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={
        fullScreen
          ? "flex min-h-[70vh] w-full flex-col items-center justify-center gap-3 px-4 py-12"
          : "flex w-full flex-col items-center justify-center gap-2.5 px-4 py-12"
      }
    >
      <EduxLoader size={size} tone={tone} label={label || "Loading"} />
      {label ? (
        <p
          className={
            tone === "light"
              ? "text-sm font-medium text-white/85"
              : "text-sm font-medium text-[#575550]"
          }
        >
          {label}
        </p>
      ) : (
        <span className="sr-only">Loading</span>
      )}
    </div>
  );
}

