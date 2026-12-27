"use client";

import React from "react";

export interface EduxLogoProps {
  size?: number;
  className?: string;
  /** "default" uses brand #1f4332 + #b7d62f; "light" uses white + #c5e000 for dark surfaces */
  tone?: "default" | "light";
  label?: string;
}

export function EduxLogo({
  size = 28,
  className = "",
  tone = "default",
  label,
}: EduxLogoProps) {
  const darkFill = tone === "light" ? "#ffffff" : "#1f4332";
  const limeFill = tone === "light" ? "#c5e000" : "#b7d62f";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="292 201 440 440"
      width={size}
      height={size}
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{ display: "block", flexShrink: 0 }}
    >
      <g transform="rotate(0 512 421)">
        <path fill={limeFill} d="M431 292H485L512 390C492 390 475 378 466 358Z" />
      </g>
      <g transform="rotate(0 512 421)">
        <path fill={darkFill} d="M540 217H592Q596 217 595 221L561 357C553 377 535 390 513 390Z" />
      </g>
      <g transform="rotate(90 512 421)">
        <path fill={limeFill} d="M431 292H485L512 390C492 390 475 378 466 358Z" />
      </g>
      <g transform="rotate(90 512 421)">
        <path fill={darkFill} d="M540 217H592Q596 217 595 221L561 357C553 377 535 390 513 390Z" />
      </g>
      <g transform="rotate(180 512 421)">
        <path fill={limeFill} d="M431 292H485L512 390C492 390 475 378 466 358Z" />
      </g>
      <g transform="rotate(180 512 421)">
        <path fill={darkFill} d="M540 217H592Q596 217 595 221L561 357C553 377 535 390 513 390Z" />
      </g>
      <g transform="rotate(270 512 421)">
        <path fill={limeFill} d="M431 292H485L512 390C492 390 475 378 466 358Z" />
      </g>
      <g transform="rotate(270 512 421)">
        <path fill={darkFill} d="M540 217H592Q596 217 595 221L561 357C553 377 535 390 513 390Z" />
      </g>
    </svg>
  );
}

