"use client";

import React from "react";

export type SolidShapeKind = "cube" | "cuboid" | "cylinder" | "cone" | "sphere";
export type CraftFaceKind = "none" | "pig" | "cat" | "puppy" | "bird";

/**
 * Glossy 3D-lit clay/plastic color palettes sampled directly from the EduX homepage
 * (`bento-3dlab.jpg` and `hero-world.jpg`):
 * - Cobalt Blue Cube
 * - Coral/Orange Cuboid (ascending stair blocks)
 * - Violet Purple Cylinder
 * - Emerald Green Cone
 * - Golden-Yellow Sphere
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
    highlight: "#DBEAFE",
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
    highlight: "#EDE9FE",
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
    highlight: "#D1FAE5",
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
    highlight: "#FEFCE8",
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
  animated?: boolean;
  tintOverride?: { top: string; front: string; side: string; highlight: string };
  className?: string;
}

/**
 * Mathematically precise 30° isometric & true-perspective glossy 3D solid shapes
 * matching the EduX homepage clay/plastic 3D aesthetic.
 */
export function GlossyHomepageShape({
  kind,
  size = 112,
  craftFace = "none",
  showAnatomy = false,
  animated = false,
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
      className={`overflow-visible transition-transform duration-300 ease-out ${
        animated ? "hover:-translate-y-1.5 hover:scale-105" : ""
      } ${className}`}
      aria-label={base.name}
    >
      <defs>
        {/* Top isometric lighting gradient */}
        <linearGradient id={`top-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={colors.highlight} />
          <stop offset="35%" stopColor={colors.top} />
          <stop offset="100%" stopColor={colors.front} />
        </linearGradient>
        {/* Left-front lit face */}
        <linearGradient id={`left-${uid}`} x1="0" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor={colors.top} stopOpacity="0.92" />
          <stop offset="45%" stopColor={colors.front} />
          <stop offset="100%" stopColor={colors.side} />
        </linearGradient>
        {/* Right-shadowed face */}
        <linearGradient id={`right-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={colors.front} />
          <stop offset="100%" stopColor={colors.side} />
        </linearGradient>
        {/* Smooth cylindrical/conical wrap shading */}
        <linearGradient id={`cyl-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={colors.side} />
          <stop offset="22%" stopColor={colors.top} />
          <stop offset="34%" stopColor={colors.highlight} stopOpacity="0.88" />
          <stop offset="56%" stopColor={colors.front} />
          <stop offset="88%" stopColor={colors.side} />
          <stop offset="100%" stopColor={colors.front} stopOpacity="0.9" />
        </linearGradient>
        {/* Studio sphere radial shading */}
        <radialGradient id={`sph-${uid}`} cx="34%" cy="28%" r="68%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="16%" stopColor={colors.highlight} />
          <stop offset="44%" stopColor={colors.top} />
          <stop offset="76%" stopColor={colors.front} />
          <stop offset="100%" stopColor={colors.side} />
        </radialGradient>
        {/* Soft ambient occlusion contact shadow */}
        <radialGradient id={`sh-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(20,22,41,0.28)" />
          <stop offset="65%" stopColor="rgba(20,22,41,0.1)" />
          <stop offset="100%" stopColor="rgba(20,22,41,0)" />
        </radialGradient>
      </defs>

      {/* Ambient occlusion floor shadow */}
      <ellipse cx="60" cy="107" rx="40" ry="8.5" fill={`url(#sh-${uid})`} />

      {/* EXACT 30° ISOMETRIC CUBE (side = 42, dx = 36.4, dy = 21) */}
      {kind === "cube" && (
        <g>
          {/* Top face */}
          <polygon
            points="60,16 96.4,37 60,58 23.6,37"
            fill={`url(#top-${uid})`}
            stroke={colors.highlight}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          {/* Left-front face */}
          <polygon
            points="23.6,37 60,58 60,100 23.6,79"
            fill={`url(#left-${uid})`}
            stroke={colors.side}
            strokeOpacity="0.45"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          {/* Right-side face */}
          <polygon
            points="96.4,37 60,58 60,100 96.4,79"
            fill={`url(#right-${uid})`}
            stroke={colors.side}
            strokeOpacity="0.6"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          {/* Specular beveled rim highlights */}
          <polyline
            points="28,37 60,56 92,37"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.52"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <line
            x1="60"
            y1="57"
            x2="60"
            y2="96"
            stroke="#FFFFFF"
            strokeOpacity="0.32"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          {craftFace === "pig" && (
            <g transform="translate(27 50)">
              <line x1="6" y1="8" x2="12" y2="11" stroke="#141629" strokeWidth="2.4" strokeLinecap="round" />
              <line x1="19" y1="15" x2="25" y2="18" stroke="#141629" strokeWidth="2.4" strokeLinecap="round" />
              <ellipse cx="15" cy="24" rx="9" ry="6.2" transform="rotate(24 15 24)" fill="#F9A8D4" stroke="#9D174D" strokeWidth="1.3" />
              <circle cx="12.5" cy="23" r="1.5" fill="#831843" />
              <circle cx="17.5" cy="25.5" r="1.5" fill="#831843" />
            </g>
          )}
          {showAnatomy && (
            <g>
              <line x1="60" y1="58" x2="60" y2="100" stroke="#FACC15" strokeWidth="3.5" strokeLinecap="round" />
              <circle cx="96.4" cy="37" r="5" fill="#FACC15" stroke="#141629" strokeWidth="1.6" />
              <circle cx="60" cy="16" r="4" fill="#FACC15" stroke="#141629" strokeWidth="1.4" />
            </g>
          )}
        </g>
      )}

      {/* EXACT 30° ISOMETRIC CUBOID (long rectangular prism) */}
      {kind === "cuboid" && (
        <g>
          {/* Top face */}
          <polygon
            points="44,30 106,48 76,66 14,48"
            fill={`url(#top-${uid})`}
            stroke={colors.highlight}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          {/* Front long face */}
          <polygon
            points="14,48 76,66 76,96 14,78"
            fill={`url(#left-${uid})`}
            stroke={colors.side}
            strokeOpacity="0.45"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          {/* Right short end face */}
          <polygon
            points="106,48 76,66 76,96 106,78"
            fill={`url(#right-${uid})`}
            stroke={colors.side}
            strokeOpacity="0.6"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <polyline
            points="18,48 76,64.5 102,49"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.52"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {craftFace === "cat" && (
            <g transform="translate(22 57)">
              <circle cx="12" cy="8" r="2.5" fill="#141629" />
              <circle cx="30" cy="13" r="2.5" fill="#141629" />
              <polygon points="21,14 18,18 24,19" fill="#FEF08A" />
              <line x1="-2" y1="10" x2="12" y2="14" stroke="#FFFBEB" strokeWidth="1.7" strokeLinecap="round" />
              <line x1="-3" y1="15" x2="12" y2="17" stroke="#FFFBEB" strokeWidth="1.7" strokeLinecap="round" />
              <line x1="29" y1="19" x2="43" y2="21" stroke="#FFFBEB" strokeWidth="1.7" strokeLinecap="round" />
              <line x1="29" y1="22" x2="42" y2="26" stroke="#FFFBEB" strokeWidth="1.7" strokeLinecap="round" />
            </g>
          )}
          {showAnatomy && (
            <g>
              <line x1="14" y1="48" x2="76" y2="66" stroke="#FACC15" strokeWidth="3.5" strokeLinecap="round" />
              <circle cx="106" cy="48" r="5" fill="#FACC15" stroke="#141629" strokeWidth="1.6" />
            </g>
          )}
        </g>
      )}

      {/* TRUE PERSPECTIVE GLOSSY CYLINDER */}
      {kind === "cylinder" && (
        <g>
          <path
            d="M31 28 L31 89 A29 11.5 0 0 0 89 89 L89 28 Z"
            fill={`url(#cyl-${uid})`}
          />
          {/* Top elliptical flat face */}
          <ellipse
            cx="60"
            cy="28"
            rx="29"
            ry="11.5"
            fill={`url(#top-${uid})`}
            stroke={colors.highlight}
            strokeWidth="1.6"
          />
          {/* Rim sheen */}
          <path
            d="M35 28 A25 9 0 0 0 85 28"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.45"
            strokeWidth="1.8"
          />
          {craftFace === "puppy" && (
            <g>
              <ellipse cx="29" cy="58" rx="8.5" ry="17" transform="rotate(14 29 58)" fill="#78350F" />
              <ellipse cx="91" cy="58" rx="8.5" ry="17" transform="rotate(-14 91 58)" fill="#78350F" />
              <circle cx="51" cy="55" r="3.4" fill="#FFFFFF" />
              <circle cx="69" cy="55" r="3.4" fill="#FFFFFF" />
              <circle cx="51" cy="55" r="1.8" fill="#141629" />
              <circle cx="69" cy="55" r="1.8" fill="#141629" />
              <ellipse cx="60" cy="64" rx="4.8" ry="3.4" fill="#141629" />
              <path d="M54 71 Q60 76 66 71" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
            </g>
          )}
          {showAnatomy && (
            <g>
              <ellipse cx="60" cy="28" rx="29" ry="11.5" fill="none" stroke="#FACC15" strokeWidth="3.2" />
              <path d="M31 89 A29 11.5 0 0 0 89 89" fill="none" stroke="#FACC15" strokeWidth="3.2" />
            </g>
          )}
        </g>
      )}

      {/* SMOOTH-TANGENT GLOSSY CONE */}
      {kind === "cone" && (
        <g>
          <path
            d="M60 14 L95 88 A35 12 0 0 1 25 88 Z"
            fill={`url(#cyl-${uid})`}
          />
          <ellipse cx="60" cy="88" rx="35" ry="12" fill={colors.side} fillOpacity="0.28" />
          {/* Specular vertical highlight along left slope */}
          <path
            d="M57 24 L42 84"
            stroke="#FFFFFF"
            strokeOpacity="0.4"
            strokeWidth="5"
            strokeLinecap="round"
          />
          {craftFace === "bird" && (
            <g>
              <polygon points="60,11 52,32 68,32" fill="#FACC15" stroke="#B45309" strokeWidth="1.3" strokeLinejoin="round" />
              <circle cx="51" cy="49" r="4.5" fill="#FFFFFF" />
              <circle cx="69" cy="49" r="4.5" fill="#FFFFFF" />
              <circle cx="51" cy="49" r="2.2" fill="#141629" />
              <circle cx="69" cy="49" r="2.2" fill="#141629" />
            </g>
          )}
          {showAnatomy && (
            <g>
              <circle cx="60" cy="14" r="5" fill="#FACC15" stroke="#141629" strokeWidth="1.6" />
              <path d="M25 88 A35 12 0 0 0 95 88" fill="none" stroke="#FACC15" strokeWidth="3.2" />
            </g>
          )}
        </g>
      )}

      {/* STUDIO-LIT GLOSSY SPHERE */}
      {kind === "sphere" && (
        <g>
          <circle cx="60" cy="59" r="39" fill={`url(#sph-${uid})`} />
          {/* Primary & secondary studio specular catchlights */}
          <ellipse
            cx="45"
            cy="40"
            rx="11.5"
            ry="6.5"
            transform="rotate(-32 45 40)"
            fill="#FFFFFF"
            fillOpacity="0.68"
          />
          <circle cx="37" cy="51" r="2.8" fill="#FFFFFF" fillOpacity="0.52" />
          {/* Warm bottom rim bounce */}
          <path
            d="M36 86 A32 32 0 0 0 84 86"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.28"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          {showAnatomy && (
            <path
              d="M24 59 Q60 77 96 59"
              fill="none"
              stroke="#141629"
              strokeDasharray="5 4"
              strokeWidth="2.4"
            />
          )}
        </g>
      )}
    </svg>
  );
}
