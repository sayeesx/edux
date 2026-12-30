"use client";

import React from "react";

export type VectorEmojiName =
  | "puppy"
  | "cat"
  | "pig"
  | "bird"
  | "rocket"
  | "train"
  | "die"
  | "globe"
  | "book"
  | "drum"
  | "party-cap"
  | "orange"
  | "gift"
  | "beach-ball"
  | "bottle"
  | "pencil-box"
  | "paper-cone"
  | "trophy"
  | "star";

/**
 * Glossy Fluent/3D-emoji-style vector illustrations for Class 3 Toy Joy.
 * Pure crisp SVG with radial shading and specular highlights — never system text emojis.
 */
export function ToyJoyVectorEmoji({
  name,
  size = 36,
  className = "",
}: {
  name: VectorEmojiName;
  size?: number;
  className?: string;
}) {
  const uid = React.useId().replace(/:/g, "");

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={`shrink-0 overflow-visible ${className}`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`em-gold-${uid}`} cx="35%" cy="28%" r="70%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="55%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </radialGradient>
        <radialGradient id={`em-pink-${uid}`} cx="35%" cy="28%" r="70%">
          <stop offset="0%" stopColor="#FBCFE8" />
          <stop offset="60%" stopColor="#F472B6" />
          <stop offset="100%" stopColor="#BE185D" />
        </radialGradient>
        <radialGradient id={`em-blue-${uid}`} cx="35%" cy="28%" r="70%">
          <stop offset="0%" stopColor="#93C5FD" />
          <stop offset="55%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#1E3A8A" />
        </radialGradient>
        <radialGradient id={`em-orange-${uid}`} cx="32%" cy="28%" r="70%">
          <stop offset="0%" stopColor="#FED7AA" />
          <stop offset="50%" stopColor="#F97316" />
          <stop offset="100%" stopColor="#C2410C" />
        </radialGradient>
        <radialGradient id={`em-green-${uid}`} cx="35%" cy="28%" r="70%">
          <stop offset="0%" stopColor="#A7F3D0" />
          <stop offset="55%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#047857" />
        </radialGradient>
        <radialGradient id={`em-red-${uid}`} cx="35%" cy="28%" r="70%">
          <stop offset="0%" stopColor="#FCA5A5" />
          <stop offset="55%" stopColor="#EF4444" />
          <stop offset="100%" stopColor="#991B1B" />
        </radialGradient>
      </defs>

      {name === "puppy" && (
        <g>
          <ellipse cx="14" cy="34" rx="9" ry="16" transform="rotate(16 14 34)" fill="#78350F" />
          <ellipse cx="50" cy="34" rx="9" ry="16" transform="rotate(-16 50 34)" fill="#78350F" />
          <circle cx="32" cy="34" r="20" fill={`url(#em-gold-${uid})`} />
          <ellipse cx="32" cy="41" rx="11" ry="8" fill="#FEF3C7" />
          <circle cx="24" cy="30" r="3.4" fill="#1F1B16" />
          <circle cx="40" cy="30" r="3.4" fill="#1F1B16" />
          <circle cx="25" cy="29" r="1.2" fill="#FFFFFF" />
          <circle cx="41" cy="29" r="1.2" fill="#FFFFFF" />
          <ellipse cx="32" cy="38" rx="4.5" ry="3.2" fill="#1F1B16" />
          <path d="M27 44 Q32 49 37 44" fill="none" stroke="#78350F" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}

      {name === "cat" && (
        <g>
          <polygon points="14,28 18,10 30,20" fill="#EA580C" />
          <polygon points="50,28 46,10 34,20" fill="#EA580C" />
          <polygon points="17,25 19,14 27,20" fill="#FBCFE8" />
          <polygon points="47,25 45,14 37,20" fill="#FBCFE8" />
          <circle cx="32" cy="36" r="19" fill={`url(#em-orange-${uid})`} />
          <circle cx="24" cy="33" r="3.2" fill="#1F1B16" />
          <circle cx="40" cy="33" r="3.2" fill="#1F1B16" />
          <circle cx="25" cy="32" r="1.1" fill="#FFFFFF" />
          <circle cx="41" cy="32" r="1.1" fill="#FFFFFF" />
          <polygon points="32,37 29,41 35,41" fill="#FBCFE8" />
          <path d="M8 36 L21 38 M8 42 L21 41 M56 36 L43 38 M56 42 L43 41" stroke="#FFFBEB" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {name === "pig" && (
        <g>
          <ellipse cx="16" cy="18" rx="7" ry="9" transform="rotate(-24 16 18)" fill="#DB2777" />
          <ellipse cx="48" cy="18" rx="7" ry="9" transform="rotate(24 48 18)" fill="#DB2777" />
          <circle cx="32" cy="35" r="20" fill={`url(#em-pink-${uid})`} />
          <line x1="20" y1="29" x2="27" y2="29" stroke="#1F1B16" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="37" y1="29" x2="44" y2="29" stroke="#1F1B16" strokeWidth="2.8" strokeLinecap="round" />
          <ellipse cx="32" cy="40" rx="10" ry="7" fill="#F9A8D4" stroke="#9D174D" strokeWidth="1.5" />
          <circle cx="28.5" cy="40" r="2" fill="#831843" />
          <circle cx="35.5" cy="40" r="2" fill="#831843" />
        </g>
      )}

      {name === "bird" && (
        <g>
          <circle cx="32" cy="35" r="19" fill={`url(#em-green-${uid})`} />
          <circle cx="24" cy="31" r="4.5" fill="#FFFFFF" />
          <circle cx="40" cy="31" r="4.5" fill="#FFFFFF" />
          <circle cx="24.5" cy="31" r="2.2" fill="#1F1B16" />
          <circle cx="40.5" cy="31" r="2.2" fill="#1F1B16" />
          <polygon points="32,33 25,44 39,44" fill="#FACC15" stroke="#B45309" strokeWidth="1.4" strokeLinejoin="round" />
        </g>
      )}

      {name === "rocket" && (
        <g>
          <path d="M22 48 L12 56 L24 52 Z" fill="#EF4444" />
          <path d="M42 48 L52 56 L40 52 Z" fill="#EF4444" />
          <path d="M32 8 C42 18 44 34 42 48 L22 48 C20 34 22 18 32 8 Z" fill={`url(#em-blue-${uid})`} />
          <path d="M32 8 C37 13 39 18 40 22 L24 22 C25 18 27 13 32 8 Z" fill="#EC4899" />
          <circle cx="32" cy="32" r="6.5" fill="#E0F2FE" stroke="#FFFFFF" strokeWidth="2.5" />
          <path d="M27 50 Q32 62 37 50 Z" fill="#FACC15" />
        </g>
      )}

      {name === "train" && (
        <g>
          <rect x="10" y="39" width="44" height="8" rx="4" fill="#64748B" />
          <rect x="14" y="25" width="24" height="15" rx="5" fill={`url(#em-red-${uid})`} />
          <polygon points="21,25 17,13 25,13" fill="#FACC15" />
          <rect x="36" y="18" width="16" height="22" rx="4" fill={`url(#em-blue-${uid})`} />
          <rect x="40" y="22" width="8" height="8" rx="2" fill="#DBEAFE" />
          <circle cx="20" cy="49" r="5.5" fill="#1E293B" stroke="#94A3B8" strokeWidth="2" />
          <circle cx="44" cy="49" r="5.5" fill="#1E293B" stroke="#94A3B8" strokeWidth="2" />
        </g>
      )}

      {name === "die" && (
        <g>
          <rect x="10" y="10" width="44" height="44" rx="11" fill={`url(#em-red-${uid})`} />
          <circle cx="22" cy="22" r="3.6" fill="#FFFFFF" />
          <circle cx="42" cy="22" r="3.6" fill="#FFFFFF" />
          <circle cx="32" cy="32" r="3.6" fill="#FFFFFF" />
          <circle cx="22" cy="42" r="3.6" fill="#FFFFFF" />
          <circle cx="42" cy="42" r="3.6" fill="#FFFFFF" />
        </g>
      )}

      {name === "globe" && (
        <g>
          <circle cx="32" cy="32" r="22" fill={`url(#em-blue-${uid})`} />
          <path d="M22 18 Q30 16 34 24 Q28 30 22 26 Z" fill="#34D399" />
          <path d="M36 30 Q46 30 48 40 Q40 48 34 40 Z" fill="#10B981" />
          <ellipse cx="23" cy="21" rx="6" ry="3.5" transform="rotate(-30 23 21)" fill="#FFFFFF" fillOpacity="0.45" />
        </g>
      )}

      {name === "book" && (
        <g>
          <rect x="12" y="14" width="40" height="36" rx="6" fill={`url(#em-orange-${uid})`} />
          <rect x="16" y="18" width="32" height="28" rx="3" fill="#FFFBEB" />
          <line x1="22" y1="26" x2="42" y2="26" stroke="#EA580C" strokeWidth="3" strokeLinecap="round" />
          <line x1="22" y1="34" x2="36" y2="34" stroke="#FDBA74" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}

      {name === "drum" && (
        <g>
          <rect x="12" y="20" width="40" height="26" rx="8" fill={`url(#em-red-${uid})`} />
          <ellipse cx="32" cy="20" rx="20" ry="7" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2" />
          <path d="M16 26 L24 44 L32 26 L40 44 L48 26" fill="none" stroke="#FACC15" strokeWidth="2.4" strokeLinejoin="round" />
        </g>
      )}

      {name === "party-cap" && (
        <g>
          <polygon points="32,10 14,52 50,52" fill={`url(#em-pink-${uid})`} stroke="#BE185D" strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="32" cy="10" r="5" fill="#FACC15" />
          <circle cx="28" cy="34" r="3" fill="#FEF08A" />
          <circle cx="38" cy="42" r="3" fill="#93C5FD" />
        </g>
      )}

      {name === "orange" && (
        <g>
          <circle cx="32" cy="36" r="20" fill={`url(#em-orange-${uid})`} />
          <path d="M32 16 Q40 10 44 16 Q38 22 32 16 Z" fill="#10B981" />
          <ellipse cx="24" cy="28" rx="5.5" ry="3" transform="rotate(-30 24 28)" fill="#FFFFFF" fillOpacity="0.45" />
        </g>
      )}

      {name === "gift" && (
        <g>
          <rect x="12" y="22" width="40" height="32" rx="6" fill={`url(#em-blue-${uid})`} />
          <rect x="28" y="22" width="8" height="32" fill="#FACC15" />
          <rect x="12" y="34" width="40" height="8" fill="#FACC15" />
          <ellipse cx="26" cy="18" rx="7" ry="4.5" transform="rotate(-20 26 18)" fill="#F43F5E" />
          <ellipse cx="38" cy="18" rx="7" ry="4.5" transform="rotate(20 38 18)" fill="#F43F5E" />
        </g>
      )}

      {name === "beach-ball" && (
        <g>
          <circle cx="32" cy="32" r="22" fill={`url(#em-gold-${uid})`} />
          <path d="M32 10 A22 22 0 0 1 54 32 L32 32 Z" fill="#EF4444" />
          <path d="M32 54 A22 22 0 0 1 10 32 L32 32 Z" fill="#2563EB" />
          <circle cx="32" cy="32" r="5" fill="#FFFFFF" />
        </g>
      )}

      {name === "bottle" && (
        <g>
          <rect x="25" y="10" width="14" height="8" rx="3" fill="#1D4ED8" />
          <rect x="20" y="18" width="24" height="36" rx="7" fill={`url(#em-blue-${uid})`} />
          <rect x="24" y="24" width="4.5" height="24" rx="2.2" fill="#FFFFFF" fillOpacity="0.4" />
        </g>
      )}

      {name === "pencil-box" && (
        <g>
          <rect x="10" y="20" width="44" height="24" rx="6" fill={`url(#em-pink-${uid})`} />
          <rect x="16" y="26" width="32" height="12" rx="3" fill="#FFF1F2" />
          <line x1="20" y1="32" x2="44" y2="32" stroke="#EC4899" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}

      {name === "paper-cone" && (
        <g>
          <polygon points="32,54 16,14 48,14" fill={`url(#em-gold-${uid})`} stroke="#B45309" strokeWidth="1.4" strokeLinejoin="round" />
          <ellipse cx="32" cy="14" rx="16" ry="5" fill="#FEF3C7" />
        </g>
      )}

      {name === "trophy" && (
        <g>
          <path d="M18 14 H46 V28 C46 37 40 42 32 42 C24 42 18 37 18 28 Z" fill={`url(#em-gold-${uid})`} />
          <rect x="28" y="42" width="8" height="8" fill="#D97706" />
          <rect x="20" y="50" width="24" height="6" rx="3" fill="#92400E" />
        </g>
      )}

      {name === "star" && (
        <polygon
          points="32,8 39,23 55,25 43,36 46,52 32,44 18,52 21,36 9,25 25,23"
          fill={`url(#em-gold-${uid})`}
          stroke="#B45309"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}
