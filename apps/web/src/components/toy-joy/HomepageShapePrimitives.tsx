"use client";

import React from "react";

export type SolidShapeKind = "cube" | "cuboid" | "cylinder" | "cone" | "sphere";
export type CraftFaceKind = "none" | "pig" | "cat" | "puppy" | "bird";

/**
 * Glossy 3D-lit clay/plastic color palettes sampled directly from the EduX homepage
 * (`bento-3dlab.jpg` and `hero-world.jpg`):
 * - Cobalt Blue Cube
 * - Coral/Orange Cuboid (ascending stair blocks)
 * - Violet Purple Cylinder (and Lime Cylinder)
 * - Emerald Green Cone
 * - Golden-Yellow Sphere (and Magenta/Cobalt glossy balls)
 */
export const HOMEPAGE_SHAPE_PALETTE: Record<
  SolidShapeKind,
  {
    name: string;
    top: string;
    front: string;
    side: string;
    highlight: string;
    shadow: string;
    badgeBg: string;
    badgeText: string;
    flatFaces: number;
    curvedFaces: number;
    edges: number;
    corners: number;
    edgeType: string;
    kidFact: string;
  }
> = {
  cube: {
    name: "Cube",
    top: "#60A5FA",
    front: "#2563EB",
    side: "#1D4ED8",
    highlight: "#BFDBFE",
    shadow: "#1E3A8A",
    badgeBg: "#EFF6FF",
    badgeText: "#1D4ED8",
    flatFaces: 6,
    curvedFaces: 0,
    edges: 12,
    corners: 8,
    edgeType: "All straight edges",
    kidFact: "All 6 faces are equal squares. A cube is a special cuboid!",
  },
  cuboid: {
    name: "Cuboid",
    top: "#FDBA74",
    front: "#F97316",
    side: "#C2410C",
    highlight: "#FFEDD5",
    shadow: "#9A3412",
    badgeBg: "#FFF7ED",
    badgeText: "#C2410C",
    flatFaces: 6,
    curvedFaces: 0,
    edges: 12,
    corners: 8,
    edgeType: "All straight edges",
    kidFact: "Like a pencil box or brick — 6 flat rectangular faces!",
  },
  cylinder: {
    name: "Cylinder",
    top: "#A78BFA",
    front: "#6D28D9",
    side: "#4C1D95",
    highlight: "#DDD6FE",
    shadow: "#3B0764",
    badgeBg: "#F5F3FF",
    badgeText: "#5B21B6",
    flatFaces: 2,
    curvedFaces: 1,
    edges: 2,
    corners: 0,
    edgeType: "2 curved edges",
    kidFact: "Like a water bottle or drum — 2 flat circles + 1 curved middle!",
  },
  cone: {
    name: "Cone",
    top: "#6EE7B7",
    front: "#10B981",
    side: "#047857",
    highlight: "#A7F3D0",
    shadow: "#065F46",
    badgeBg: "#ECFDF5",
    badgeText: "#047857",
    flatFaces: 1,
    curvedFaces: 1,
    edges: 1,
    corners: 1,
    edgeType: "1 curved edge",
    kidFact: "Like a party cap or ice-cream cone — 1 flat base and 1 pointed tip!",
  },
  sphere: {
    name: "Sphere",
    top: "#FEF08A",
    front: "#EAB308",
    side: "#A16207",
    highlight: "#FEF9C3",
    shadow: "#854D0E",
    badgeBg: "#FEFCE8",
    badgeText: "#A16207",
    flatFaces: 0,
    curvedFaces: 1,
    edges: 0,
    corners: 0,
    edgeType: "No edges at all",
    kidFact: "Like a ball or orange — 1 smooth curved face, rolls any way!",
  },
};

export interface GlossyShapeProps {
  kind: SolidShapeKind;
  size?: number;
  craftFace?: CraftFaceKind;
  showAnatomy?: boolean;
  tintOverride?: { top: string; front: string; side: string; highlight: string };
  className?: string;
}

/**
 * Renders a glossy 3D-shaded solid shape matching the homepage clay/plastic 3D aesthetic.
 */
export function GlossyHomepageShape({
  kind,
  size = 112,
  craftFace = "none",
  showAnatomy = false,
  tintOverride,
  className = "",
}: GlossyShapeProps) {
  const base = HOMEPAGE_SHAPE_PALETTE[kind];
  const colors = tintOverride ?? base;
  const uid = React.useId().replace(/:/g, "");

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      className={`overflow-visible ${className}`}
      aria-label={base.name}
    >
      <defs>
        <linearGradient id={`front-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={colors.top} />
          <stop offset="55%" stopColor={colors.front} />
          <stop offset="100%" stopColor={colors.side} />
        </linearGradient>
        <linearGradient id={`cyl-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={colors.side} />
          <stop offset="28%" stopColor={colors.top} />
          <stop offset="65%" stopColor={colors.front} />
          <stop offset="100%" stopColor={colors.side} />
        </linearGradient>
        <radialGradient id={`sph-${uid}`} cx="34%" cy="30%" r="68%">
          <stop offset="0%" stopColor={colors.highlight} />
          <stop offset="32%" stopColor={colors.top} />
          <stop offset="72%" stopColor={colors.front} />
          <stop offset="100%" stopColor={colors.side} />
        </radialGradient>
        <radialGradient id={`sh-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(20,22,41,0.24)" />
          <stop offset="100%" stopColor="rgba(20,22,41,0)" />
        </radialGradient>
      </defs>

      {/* Soft contact shadow */}
      <ellipse cx="60" cy="105" rx="38" ry="8" fill={`url(#sh-${uid})`} />

      {kind === "cube" && (
        <g>
          {/* Top face */}
          <polygon
            points="60,18 98,36 60,54 22,36"
            fill={colors.top}
            stroke={colors.highlight}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Left-front face */}
          <polygon
            points="22,36 60,54 60,98 22,80"
            fill={colors.front}
            stroke={colors.side}
            strokeWidth="1"
            strokeLinejoin="round"
          />
          {/* Right-side face */}
          <polygon
            points="98,36 60,54 60,98 98,80"
            fill={colors.side}
            stroke={colors.side}
            strokeWidth="1"
            strokeLinejoin="round"
          />
          {/* Specular gloss streak */}
          <path
            d="M32 36 L60 23 L84 34"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.45"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          {craftFace === "pig" && (
            <g transform="translate(26 48)">
              {/* Narrow pig eyes & oval snout on front face */}
              <line x1="6" y1="8" x2="12" y2="10" stroke="#141629" strokeWidth="2.2" strokeLinecap="round" />
              <line x1="20" y1="14" x2="26" y2="16" stroke="#141629" strokeWidth="2.2" strokeLinecap="round" />
              <ellipse cx="16" cy="22" rx="9" ry="6.5" fill="#F9A8D4" stroke="#9D174D" strokeWidth="1.3" />
              <circle cx="13" cy="22" r="1.5" fill="#831843" />
              <circle cx="19" cy="22" r="1.5" fill="#831843" />
            </g>
          )}
          {showAnatomy && (
            <g>
              <circle cx="98" cy="36" r="4.5" fill="#FACC15" stroke="#141629" strokeWidth="1.5" />
              <line x1="60" y1="54" x2="60" y2="98" stroke="#FACC15" strokeWidth="3" strokeLinecap="round" />
            </g>
          )}
        </g>
      )}

      {kind === "cuboid" && (
        <g>
          {/* Top face */}
          <polygon
            points="52,32 106,46 68,62 14,48"
            fill={colors.top}
            stroke={colors.highlight}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Front long face */}
          <polygon
            points="14,48 68,62 68,94 14,80"
            fill={colors.front}
            stroke={colors.side}
            strokeWidth="1"
            strokeLinejoin="round"
          />
          {/* Right end face */}
          <polygon
            points="106,46 68,62 68,94 106,78"
            fill={colors.side}
            stroke={colors.side}
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <path
            d="M24 47 L52 36 L94 47"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.45"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {craftFace === "cat" && (
            <g transform="translate(22 57)">
              <circle cx="10" cy="7" r="2.2" fill="#141629" />
              <circle cx="26" cy="11" r="2.2" fill="#141629" />
              <polygon points="18,12 15,16 21,17" fill="#FDE68A" />
              {/* Long whiskers */}
              <line x1="-2" y1="10" x2="11" y2="14" stroke="#FFFBEB" strokeWidth="1.5" strokeLinecap="round" />
              <line x1="-3" y1="15" x2="11" y2="16" stroke="#FFFBEB" strokeWidth="1.5" strokeLinecap="round" />
              <line x1="25" y1="17" x2="39" y2="19" stroke="#FFFBEB" strokeWidth="1.5" strokeLinecap="round" />
              <line x1="25" y1="20" x2="38" y2="24" stroke="#FFFBEB" strokeWidth="1.5" strokeLinecap="round" />
            </g>
          )}
          {showAnatomy && (
            <g>
              <circle cx="106" cy="46" r="4.5" fill="#FACC15" stroke="#141629" strokeWidth="1.5" />
              <line x1="14" y1="48" x2="68" y2="62" stroke="#FACC15" strokeWidth="3" strokeLinecap="round" />
            </g>
          )}
        </g>
      )}

      {kind === "cylinder" && (
        <g>
          {/* Body */}
          <path
            d="M32 28 L32 90 A28 11 0 0 0 88 90 L88 28 Z"
            fill={`url(#cyl-${uid})`}
          />
          {/* Top circular face */}
          <ellipse
            cx="60"
            cy="28"
            rx="28"
            ry="11"
            fill={colors.top}
            stroke={colors.highlight}
            strokeWidth="1.5"
          />
          {/* Glossy vertical highlight */}
          <rect x="42" y="39" width="7" height="52" rx="3.5" fill="#FFFFFF" fillOpacity="0.28" />
          {craftFace === "puppy" && (
            <g>
              {/* Wide floppy ears */}
              <ellipse cx="30" cy="58" rx="9" ry="17" transform="rotate(14 30 58)" fill="#92400E" />
              <ellipse cx="90" cy="58" rx="9" ry="17" transform="rotate(-14 90 58)" fill="#92400E" />
              <circle cx="51" cy="56" r="3" fill="#FFFFFF" />
              <circle cx="69" cy="56" r="3" fill="#FFFFFF" />
              <circle cx="51" cy="56" r="1.6" fill="#141629" />
              <circle cx="69" cy="56" r="1.6" fill="#141629" />
              <ellipse cx="60" cy="64" rx="4.5" ry="3.2" fill="#141629" />
              <path d="M54 70 Q60 75 66 70" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
            </g>
          )}
          {showAnatomy && (
            <ellipse
              cx="60"
              cy="28"
              rx="28"
              ry="11"
              fill="none"
              stroke="#FACC15"
              strokeWidth="2.8"
            />
          )}
        </g>
      )}

      {kind === "cone" && (
        <g>
          <path
            d="M60 16 L94 90 A34 11 0 0 1 26 90 Z"
            fill={`url(#cyl-${uid})`}
          />
          <ellipse cx="60" cy="90" rx="34" ry="11" fill={colors.side} fillOpacity="0.32" />
          {/* Glossy specular ribbon */}
          <path
            d="M56 26 L41 84"
            stroke="#FFFFFF"
            strokeOpacity="0.35"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          {craftFace === "bird" && (
            <g>
              {/* Pointed bird beak at top & eyes */}
              <polygon points="60,12 52,32 68,32" fill="#FACC15" stroke="#B45309" strokeWidth="1.2" />
              <circle cx="51" cy="48" r="4.2" fill="#FFFFFF" />
              <circle cx="69" cy="48" r="4.2" fill="#FFFFFF" />
              <circle cx="51" cy="48" r="2" fill="#141629" />
              <circle cx="69" cy="48" r="2" fill="#141629" />
            </g>
          )}
          {showAnatomy && (
            <g>
              <circle cx="60" cy="16" r="4.5" fill="#FACC15" stroke="#141629" strokeWidth="1.5" />
              <path d="M26 90 A34 11 0 0 0 94 90" fill="none" stroke="#FACC15" strokeWidth="2.8" />
            </g>
          )}
        </g>
      )}

      {kind === "sphere" && (
        <g>
          <circle cx="60" cy="60" r="38" fill={`url(#sph-${uid})`} />
          {/* Glossy studio specular oval */}
          <ellipse
            cx="45"
            cy="41"
            rx="11"
            ry="6.5"
            transform="rotate(-30 45 41)"
            fill="#FFFFFF"
            fillOpacity="0.58"
          />
          <circle cx="38" cy="52" r="2.6" fill="#FFFFFF" fillOpacity="0.45" />
          {showAnatomy && (
            <path
              d="M28 60 Q60 76 92 60"
              fill="none"
              stroke="#141629"
              strokeDasharray="4 4"
              strokeWidth="2"
            />
          )}
        </g>
      )}
    </svg>
  );
}
