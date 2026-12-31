"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import { Check, RotateCcw } from "@/components/ui/EduxIcons";

const LAB_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
import {
  GlossyHomepageShape,
  HOMEPAGE_SHAPE_PALETTE,
  type CraftFaceKind,
  type SolidShapeKind,
} from "./HomepageShapePrimitives";
import { ToyJoyVectorEmoji, type VectorEmojiName } from "./ToyJoyVectorEmojis";

export const TOY_JOY_LAB_DIAGRAM_IDS = [
  "toy-joy-shapes-craft",
  "toy-joy-rocket-engine",
  "toy-joy-sort-properties",
  "toy-joy-dice-builder",
  "toy-joy-board-game",
] as const;

export type ToyJoyLabDiagramId = (typeof TOY_JOY_LAB_DIAGRAM_IDS)[number];

export function isToyJoyLabDiagram(id: string): id is ToyJoyLabDiagramId {
  return (TOY_JOY_LAB_DIAGRAM_IDS as readonly string[]).includes(id);
}

/* ============================================================================
 * 1. MEET THE 5 SOLID SHAPES & CRAFT FACES (NCERT Page 9)
 * ============================================================================ */
function ShapesCraftLab({ highlightedId }: { highlightedId?: string | null }) {
  const shapes: Array<{
    kind: SolidShapeKind;
    craft: CraftFaceKind;
    emoji: VectorEmojiName;
    craftLabel: string;
  }> = [
    { kind: "cylinder", craft: "puppy", emoji: "puppy", craftLabel: "Puppy on bottle (cylinder)" },
    { kind: "cuboid", craft: "cat", emoji: "cat", craftLabel: "Cat on box (cuboid)" },
    { kind: "cube", craft: "pig", emoji: "pig", craftLabel: "Pig on box (cube)" },
    { kind: "cone", craft: "bird", emoji: "bird", craftLabel: "Bird on paper cone" },
    { kind: "sphere", craft: "none", emoji: "beach-ball", craftLabel: "Glossy ball (sphere)" },
  ];

  const [selected, setSelected] = useState<SolidShapeKind>(
    highlightedId && highlightedId in HOMEPAGE_SHAPE_PALETTE
      ? (highlightedId as SolidShapeKind)
      : "cube"
  );
  const [craftMode, setCraftMode] = useState(true);

  const info = HOMEPAGE_SHAPE_PALETTE[selected];
  const selectedEntry = shapes.find((s) => s.kind === selected) ?? shapes[0]!;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: LAB_EASE }}
      className="flex h-full flex-col justify-between gap-4 rounded-2xl border border-[#E6E3DC] bg-[#FCFBF8] p-5 text-[#1F1B16]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <ToyJoyVectorEmoji name={selectedEntry.emoji} size={42} />
          <div>
            <p className="text-xs font-medium text-[#7B7266]">
              Maths Mela · Class 3 · Chapter 2: Toy Joy
            </p>
            <h3 className="text-xl font-semibold tracking-tight text-[#1F1B16]">
              Tap a Homepage 3D Shape to Inspect Faces, Edges &amp; Corners
            </h3>
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-[#E6E3DC] bg-[#F4F3F0] p-1">
          <button
            type="button"
            onClick={() => setCraftMode(true)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              craftMode ? "bg-[#1F1B16] text-white" : "text-[#5E554A] hover:text-[#1F1B16]"
            }`}
          >
            Craft Faces
          </button>
          <button
            type="button"
            onClick={() => setCraftMode(false)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              !craftMode ? "bg-[#1F1B16] text-white" : "text-[#5E554A] hover:text-[#1F1B16]"
            }`}
          >
            Face &amp; Edge Guide
          </button>
        </div>
      </div>

      {/* 5 Glossy Homepage-Style Shape Cards */}
      <div className="grid grid-cols-5 gap-3">
        {shapes.map((item) => {
          const active = selected === item.kind;
          const meta = HOMEPAGE_SHAPE_PALETTE[item.kind];
          return (
            <motion.button
              key={item.kind}
              data-shape-card
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={() => setSelected(item.kind)}
              className={`group flex flex-col items-center rounded-2xl border-2 p-3 transition-colors ${
                active
                  ? "border-[#1F1B16] bg-white"
                  : "border-[#E6E3DC] bg-[#F7F6F2] hover:border-[#1F1B16]/40 hover:bg-white"
              }`}
            >
              <GlossyHomepageShape
                kind={item.kind}
                size={84}
                animated
                craftFace={craftMode ? item.craft : "none"}
                showAnatomy={!craftMode && active}
              />
              <div className="mt-1 flex items-center gap-1.5">
                <ToyJoyVectorEmoji name={item.emoji} size={20} />
                <span className="text-sm font-semibold text-[#1F1B16]">{meta.name}</span>
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Selected Shape Fact Panel + NCERT Page 9 PDF Reference */}
      <div className="grid grid-cols-12 items-center gap-4 rounded-2xl border border-[#E6E3DC] bg-white p-4">
        <motion.div
          key={`${selected}-${craftMode}`}
          initial={{ opacity: 0.6, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: LAB_EASE }}
          className="col-span-3 flex flex-col items-center justify-center rounded-xl bg-[#F7F6F2] p-3"
        >
          <GlossyHomepageShape
            kind={selected}
            size={98}
            animated
            craftFace={craftMode ? selectedEntry.craft : "none"}
            showAnatomy={!craftMode}
          />
          <span className="mt-1 text-center text-xs font-medium text-[#5E554A]">
            {craftMode ? selectedEntry.craftLabel : info.edgeType}
          </span>
        </motion.div>

        <div className="col-span-6 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ToyJoyVectorEmoji name={selectedEntry.emoji} size={24} />
              <h4 className="text-lg font-semibold text-[#1F1B16]">{info.name}</h4>
            </div>
            <span
              style={{ backgroundColor: info.badgeBg, color: info.badgeText }}
              className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
            >
              {info.edgeType}
            </span>
          </div>
          <p className="text-xs leading-relaxed text-[#4E4C47]">{info.kidFact}</p>
          <div className="grid grid-cols-4 gap-2">
            {[
              { label: "Flat faces", val: info.flatFaces },
              { label: "Curved", val: info.curvedFaces },
              { label: "Edges", val: info.edges },
              { label: "Corners", val: info.corners },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] px-2 py-1.5 text-center"
              >
                <div className="font-mono text-lg font-semibold tabular-nums text-[#1F1B16]">
                  {stat.val}
                </div>
                <div className="text-[11px] text-[#6B6860]">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="col-span-3 flex flex-col items-center justify-center rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] p-2">
          <span className="mb-1 text-[10px] font-medium text-[#7B7266]">
            Story illustration · p. 9
          </span>
          <img
            src="/images/toy-joy/story-01-animal-crafts.png"
            alt="Recreated 2D storybook illustration of children making animal craft shapes"
            className="h-[118px] w-full rounded-lg bg-[#FDFBF7] object-cover"
          />
        </div>
      </div>
    </motion.div>
  );
}

/* ============================================================================
 * 2. JAYA'S ROCKET & DEVIKA'S TOY ENGINE (NCERT Pages 9–10)
 * ============================================================================ */
function RocketAndEngineLab() {
  const [model, setModel] = useState<"rocket" | "engine">("rocket");
  const [highlightPart, setHighlightPart] = useState<string>("all");
  const [spatialAnswer, setSpatialAnswer] = useState<string | null>(null);

  const rocketCounts = { cube: 2, cuboid: 4, cone: 1, cylinder: 1 };
  const engineCounts = {
    "Red cylinder": 1,
    "Yellow cones": 2,
    "Grey cuboid": 1,
    "Blue cube": 1,
  };

  return (
    <div className="flex h-full flex-col justify-between gap-4 rounded-2xl border border-[#E6E3DC] bg-[#FCFBF8] p-5 text-[#1F1B16]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <ToyJoyVectorEmoji name={model === "rocket" ? "rocket" : "train"} size={40} />
          <div>
            <p className="text-xs font-medium text-[#7B7266]">
              Pages 9–10 · Counting Shapes &amp; Positions
            </p>
            <h3 className="text-xl font-semibold tracking-tight text-[#1F1B16]">
              {model === "rocket" ? "Jaya's Shape Rocket" : "Devika's Toy Engine"}
            </h3>
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-[#E6E3DC] bg-[#F4F3F0] p-1">
          <button
            type="button"
            onClick={() => {
              setModel("rocket");
              setHighlightPart("all");
              setSpatialAnswer(null);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              model === "rocket" ? "bg-[#1F1B16] text-white" : "text-[#5E554A]"
            }`}
          >
            <ToyJoyVectorEmoji name="rocket" size={16} />
            Jaya&apos;s Rocket
          </button>
          <button
            type="button"
            onClick={() => {
              setModel("engine");
              setHighlightPart("all");
              setSpatialAnswer(null);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              model === "engine" ? "bg-[#1F1B16] text-white" : "text-[#5E554A]"
            }`}
          >
            <ToyJoyVectorEmoji name="train" size={16} />
            Devika&apos;s Toy Engine
          </button>
        </div>
      </div>

      <div className="grid flex-1 grid-cols-12 gap-4">
        <motion.div
          key={model}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.26, ease: LAB_EASE }}
          className="col-span-6 grid grid-cols-2 items-center gap-2 rounded-2xl border border-[#E6E3DC] bg-white p-3"
        >
          <div className="flex flex-col items-center justify-center rounded-xl border border-[#EFECE6] bg-[#FAF9F6] p-2">
            <span className="mb-1 text-[10px] font-medium text-[#7B7266]">
              Storybook · {model === "rocket" ? "Jaya's rocket" : "Devika's engine"}
            </span>
            <img
              src={
                model === "rocket"
                  ? "/images/toy-joy/story-02-jayas-rocket.png"
                  : "/images/toy-joy/story-03-devikas-engine.png"
              }
              alt={model === "rocket" ? "Recreated 2D illustration of Jaya's shape rocket" : "Recreated 2D illustration of Devika's toy engine"}
              className="h-[205px] w-full rounded-lg bg-[#FDFBF7] object-cover"
            />
          </div>
          <div className="flex items-center justify-center">
          {model === "rocket" ? (
            <svg viewBox="0 0 280 250" className="h-[235px] w-full">
              <defs>
                <linearGradient id="rk-cyl" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#C2410C" />
                  <stop offset="30%" stopColor="#FDBA74" />
                  <stop offset="65%" stopColor="#F97316" />
                  <stop offset="100%" stopColor="#9A3412" />
                </linearGradient>
                <linearGradient id="rk-cube" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#60A5FA" />
                  <stop offset="55%" stopColor="#2563EB" />
                  <stop offset="100%" stopColor="#1E3A8A" />
                </linearGradient>
              </defs>
              <ellipse cx="140" cy="232" rx="102" ry="11" fill="#E6E3DC" />
              <rect
                x="52"
                y="186"
                width="36"
                height="40"
                rx="7"
                fill="#10B981"
                stroke="#047857"
                strokeWidth={highlightPart === "cuboid" ? 4.5 : 1.5}
              />
              <rect
                x="84"
                y="162"
                width="26"
                height="64"
                rx="6"
                fill="#EAB308"
                stroke="#A16207"
                strokeWidth={highlightPart === "cuboid" ? 4.5 : 1.5}
              />
              <rect
                x="110"
                y="126"
                width="60"
                height="100"
                rx="12"
                fill="url(#rk-cyl)"
                stroke="#C2410C"
                strokeWidth={highlightPart === "cylinder" ? 4.5 : 1.5}
              />
              <ellipse cx="140" cy="126" rx="30" ry="8" fill="#FFEDD5" />
              <rect
                x="170"
                y="162"
                width="26"
                height="64"
                rx="6"
                fill="#EF4444"
                stroke="#B91C1C"
                strokeWidth={highlightPart === "cuboid" ? 4.5 : 1.5}
              />
              <rect
                x="196"
                y="186"
                width="36"
                height="40"
                rx="7"
                fill="#2563EB"
                stroke="#1D4ED8"
                strokeWidth={highlightPart === "cuboid" ? 4.5 : 1.5}
              />
              <rect
                x="118"
                y="84"
                width="44"
                height="42"
                rx="7"
                fill="url(#rk-cube)"
                stroke="#1D4ED8"
                strokeWidth={highlightPart === "cube" ? 4.5 : 1.5}
              />
              <rect
                x="122"
                y="48"
                width="36"
                height="36"
                rx="7"
                fill="url(#rk-cube)"
                stroke="#1D4ED8"
                strokeWidth={highlightPart === "cube" ? 4.5 : 1.5}
              />
              <polygon
                points="140,12 120,48 160,48"
                fill="#EC4899"
                stroke="#9D174D"
                strokeWidth={highlightPart === "cone" ? 4.5 : 1.5}
                strokeLinejoin="round"
              />
            </svg>
          ) : (
            <svg viewBox="0 0 300 220" className="h-[220px] w-full">
              <defs>
                <linearGradient id="eng-red" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FCA5A5" />
                  <stop offset="35%" stopColor="#EF4444" />
                  <stop offset="100%" stopColor="#991B1B" />
                </linearGradient>
                <linearGradient id="eng-blue" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#60A5FA" />
                  <stop offset="50%" stopColor="#2563EB" />
                  <stop offset="100%" stopColor="#1E3A8A" />
                </linearGradient>
              </defs>
              <rect
                x="34"
                y="144"
                width="226"
                height="28"
                rx="7"
                fill="#94A3B8"
                stroke="#475569"
                strokeWidth={highlightPart === "Grey cuboid" ? 4.5 : 1.5}
              />
              <circle cx="88" cy="176" r="18" fill="#475569" stroke="#1E293B" strokeWidth="3" />
              <circle cx="88" cy="176" r="6" fill="#CBD5E1" />
              <circle cx="218" cy="176" r="18" fill="#475569" stroke="#1E293B" strokeWidth="3" />
              <circle cx="218" cy="176" r="6" fill="#CBD5E1" />
              <rect
                x="56"
                y="88"
                width="112"
                height="56"
                rx="14"
                fill="url(#eng-red)"
                stroke="#991B1B"
                strokeWidth={highlightPart === "Red cylinder" ? 4.5 : 1.5}
              />
              <ellipse cx="62" cy="116" rx="10" ry="28" fill="#FECACA" />
              <polygon
                points="88,88 74,46 102,46"
                fill="#FACC15"
                stroke="#A16207"
                strokeWidth={highlightPart === "Yellow cones" ? 4.5 : 1.5}
                strokeLinejoin="round"
              />
              <polygon
                points="126,88 114,56 138,56"
                fill="#FACC15"
                stroke="#A16207"
                strokeWidth={highlightPart === "Yellow cones" ? 4.5 : 1.5}
                strokeLinejoin="round"
              />
              <rect
                x="168"
                y="62"
                width="76"
                height="82"
                rx="9"
                fill="url(#eng-blue)"
                stroke="#1E40AF"
                strokeWidth={highlightPart === "Blue cube" ? 4.5 : 1.5}
              />
              <rect x="184" y="78" width="24" height="24" rx="5" fill="#DBEAFE" />
              <rect x="214" y="78" width="18" height="24" rx="5" fill="#DBEAFE" />
            </svg>
          )}
          </div>
        </motion.div>

        <div className="col-span-6 flex flex-col justify-between gap-3 rounded-2xl border border-[#E6E3DC] bg-white p-4">
          <div>
            <p className="text-xs font-medium text-[#7B7266]">Tap a row to highlight it on the model</p>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              {model === "rocket"
                ? (Object.entries(rocketCounts) as Array<[SolidShapeKind, number]>).map(([k, count]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setHighlightPart(highlightPart === k ? "all" : k)}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-sm font-medium transition-colors ${
                        highlightPart === k
                          ? "border-[#1F1B16] bg-[#1F1B16] text-white"
                          : "border-[#E6E3DC] bg-[#FAF9F6] text-[#1F1B16] hover:border-[#1F1B16]/40"
                      }`}
                    >
                      <span>{HOMEPAGE_SHAPE_PALETTE[k].name}s</span>
                      <span className="font-mono text-base font-semibold tabular-nums">{count}</span>
                    </button>
                  ))
                : Object.entries(engineCounts).map(([label, count]) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => setHighlightPart(highlightPart === label ? "all" : label)}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-sm font-medium transition-colors ${
                        highlightPart === label
                          ? "border-[#1F1B16] bg-[#1F1B16] text-white"
                          : "border-[#E6E3DC] bg-[#FAF9F6] text-[#1F1B16] hover:border-[#1F1B16]/40"
                      }`}
                    >
                      <span>{label}</span>
                      <span className="font-mono text-base font-semibold tabular-nums">{count}</span>
                    </button>
                  ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] p-3">
            <p className="text-xs font-semibold text-[#1F1B16]">
              {model === "rocket"
                ? "Quick Check: Which shape is directly under the pink cone?"
                : "Quick Check: How many yellow cones sit on top of the red cylinder?"}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {(model === "rocket"
                ? ["Blue cube", "Orange cylinder", "Red cuboid"]
                : ["1 cone", "2 cones", "3 cones"]
              ).map((opt) => {
                const isRight = opt === "Blue cube" || opt === "2 cones";
                const picked = spatialAnswer === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSpatialAnswer(opt)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      picked
                        ? isRight
                          ? "border-emerald-600 bg-emerald-600 text-white"
                          : "border-rose-500 bg-rose-50 text-rose-700"
                        : "border-[#DFDBD2] bg-white text-[#1F1B16] hover:border-[#1F1B16]"
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {spatialAnswer && (
              <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-[#0A5C43]">
                <ToyJoyVectorEmoji name="star" size={16} />
                {spatialAnswer === "Blue cube" || spatialAnswer === "2 cones"
                  ? "Spot on! You read the spatial positions just like Jaya and Devika."
                  : "Look closely at the model and try another choice!"}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. SHAPE DETECTIVE: SORT & CLASSIFY PROPERTIES (NCERT Pages 11–12)
 * ============================================================================ */
type PropertyFilter = "all" | "no-edges" | "only-flat" | "only-curved" | "flat-and-curved";

function SortPropertiesLab() {
  const [filter, setFilter] = useState<PropertyFilter>("all");

  const rules: Array<{ id: PropertyFilter; label: string; matches: SolidShapeKind[]; answer: string }> = [
    { id: "all", label: "Show all 5 shapes", matches: ["cube", "cuboid", "cylinder", "cone", "sphere"], answer: "Tap any rule to spotlight the shapes that match!" },
    { id: "no-edges", label: "No edges", matches: ["sphere"], answer: "Sphere has 0 edges and 0 corners." },
    { id: "only-flat", label: "Only flat faces", matches: ["cube", "cuboid"], answer: "Cube and Cuboid have only flat faces and straight edges." },
    { id: "only-curved", label: "Only curved face", matches: ["sphere"], answer: "Sphere has only one smooth curved face." },
    { id: "flat-and-curved", label: "Both flat & curved faces", matches: ["cylinder", "cone"], answer: "Cylinder (2 flat + 1 curved) and Cone (1 flat + 1 curved)." },
  ];

  const activeRule = rules.find((r) => r.id === filter) ?? rules[0]!;
  const allShapes: SolidShapeKind[] = ["cube", "cuboid", "cylinder", "cone", "sphere"];

  return (
    <div className="flex h-full flex-col justify-between gap-4 rounded-2xl border border-[#E6E3DC] bg-[#FCFBF8] p-5 text-[#1F1B16]">
      <div className="flex items-center gap-3">
        <ToyJoyVectorEmoji name="star" size={38} />
        <div>
          <p className="text-xs font-medium text-[#7B7266]">
            Pages 11–12 · Shape Detective &amp; Classroom Hunt
          </p>
          <h3 className="text-xl font-semibold tracking-tight text-[#1F1B16]">
            Which Shapes Match Each Face &amp; Edge Rule?
          </h3>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {rules.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => setFilter(r.id)}
            className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
              filter === r.id
                ? "border-[#1F1B16] bg-[#1F1B16] text-white"
                : "border-[#DFDBD2] bg-white text-[#1F1B16] hover:border-[#1F1B16]/50"
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-5 gap-3">
        {allShapes.map((kind) => {
          const matched = activeRule.matches.includes(kind);
          const meta = HOMEPAGE_SHAPE_PALETTE[kind];
          return (
            <div
              key={kind}
              className={`relative flex flex-col items-center rounded-2xl border-2 p-3 transition-[opacity,border-color,background-color] duration-200 ${
                matched
                  ? "border-[#0A5C43] bg-white opacity-100"
                  : "border-[#E6E3DC] bg-[#F4F3F0] opacity-30"
              }`}
            >
              {matched && filter !== "all" && (
                <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#0A5C43] text-white">
                  <Check className="h-3.5 w-3.5" />
                </span>
              )}
              <GlossyHomepageShape kind={kind} size={86} animated={matched} />
              <span className="mt-1 text-sm font-semibold text-[#1F1B16]">{meta.name}</span>
              <span className="mt-0.5 text-center text-[11px] text-[#6B6860]">
                {meta.flatFaces} flat · {meta.curvedFaces} curved
              </span>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-12 items-center gap-3 rounded-xl border border-[#E6E3DC] bg-white px-4 py-2.5">
        <p className="col-span-8 text-sm font-medium text-[#1F1B16]">{activeRule.answer}</p>
        <div className="col-span-4 flex items-center justify-end gap-2">
          <span className="text-[10px] font-medium text-[#7B7266]">
            Shape sort
          </span>
          <img
            src="/images/toy-joy/story-04-shape-sort.png"
            alt="Recreated 2D illustration of children sorting 3D shapes"
            className="h-16 w-28 rounded-lg border border-[#E6E3DC] bg-[#FDFBF7] object-cover"
          />
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. DICE OPPOSITE FACES, CLAY & STICKS, AND JOINING CUBES (NCERT Pages 13–15)
 * ============================================================================ */
function DiceAndCubeBuilderLab() {
  const [topFace, setTopFace] = useState<number>(1);
  const [cubeMode, setCubeMode] = useState<"cuboid3" | "lshape3" | "tower6">("cuboid3");
  const opposite = 7 - topFace;

  return (
    <div className="flex h-full flex-col justify-between gap-4 rounded-2xl border border-[#E6E3DC] bg-[#FCFBF8] p-5 text-[#1F1B16]">
      <div className="flex items-center gap-3">
        <ToyJoyVectorEmoji name="die" size={38} />
        <div>
          <p className="text-xs font-medium text-[#7B7266]">
            Pages 13–15 · Dice Pattern &amp; Joining Cubes
          </p>
          <h3 className="text-xl font-semibold tracking-tight text-[#1F1B16]">
            Discover the Opposite-Face Secret &amp; Join Cubes into New Shapes
          </h3>
        </div>
      </div>

      <div className="grid flex-1 grid-cols-12 gap-4">
        <div className="col-span-6 flex flex-col justify-between rounded-2xl border border-[#E6E3DC] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[#1F1B16]">Standard Die (1 to 6)</span>
            <span className="rounded-full bg-[#FEF2F2] px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-[#B91C1C]">
              {topFace} + {opposite} = 7
            </span>
          </div>

          <motion.div
            key={topFace}
            initial={{ opacity: 0.7, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: LAB_EASE }}
            className="my-2 flex items-center justify-center gap-4"
          >
            <img
              src="/images/toy-joy/story-05-clay-dice-cubes.png"
              alt="Recreated 2D illustration of clay sticks, die, and joined cubes"
              className="h-16 w-24 rounded-xl border border-[#E6E3DC] bg-[#FDFBF7] object-cover"
            />
            <div className="flex flex-col items-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl border-2 border-[#B91C1C] bg-[#EF4444] font-mono text-3xl font-semibold text-white">
                {topFace}
              </div>
              <span className="mt-1.5 text-xs font-medium text-[#5E554A]">Top face</span>
            </div>
            <span className="text-lg font-semibold text-[#7B7266]">↔</span>
            <div className="flex flex-col items-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl border-2 border-[#1D4ED8] bg-[#2563EB] font-mono text-3xl font-semibold text-white">
                {opposite}
              </div>
              <span className="mt-1.5 text-xs font-medium text-[#5E554A]">Opposite face</span>
            </div>
          </motion.div>

          <div className="flex flex-wrap justify-center gap-1.5">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setTopFace(n)}
                className={`h-9 w-9 rounded-lg border font-mono text-sm font-semibold tabular-nums transition-colors ${
                  topFace === n
                    ? "border-[#1F1B16] bg-[#1F1B16] text-white"
                    : "border-[#DFDBD2] bg-[#FAF9F6] text-[#1F1B16] hover:border-[#1F1B16]"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
          <p className="mt-2 text-center text-xs text-[#5E554A]">
            Pattern: Opposite faces on a die ALWAYS add up to 7!
          </p>
        </div>

        <div className="col-span-6 flex flex-col justify-between rounded-2xl border border-[#E6E3DC] bg-white p-4">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "cuboid3" as const, label: "3 Cubes → Cuboid" },
              { id: "lshape3" as const, label: "3 Cubes → L-Shape" },
              { id: "tower6" as const, label: "6 Dice → 2×3 Cuboid" },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setCubeMode(m.id)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  cubeMode === m.id
                    ? "border-[#1F1B16] bg-[#1F1B16] text-white"
                    : "border-[#DFDBD2] bg-[#FAF9F6] text-[#1F1B16]"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <motion.div
            key={cubeMode}
            initial={{ opacity: 0.5, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: LAB_EASE }}
            className="flex flex-1 items-center justify-center py-2"
          >
            {cubeMode === "cuboid3" && (
              <div className="flex items-center">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="-mx-2">
                    <GlossyHomepageShape kind="cube" size={76} animated />
                  </div>
                ))}
              </div>
            )}
            {cubeMode === "lshape3" && (
              <div className="flex flex-col items-start">
                <div className="-mb-5 ml-1">
                  <GlossyHomepageShape kind="cube" size={72} animated />
                </div>
                <div className="flex items-center">
                  <GlossyHomepageShape kind="cube" size={72} animated />
                  <div className="-ml-4">
                    <GlossyHomepageShape kind="cube" size={72} animated />
                  </div>
                </div>
              </div>
            )}
            {cubeMode === "tower6" && (
              <div className="grid grid-cols-3 gap-0">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="-m-2">
                    <GlossyHomepageShape kind="cube" size={66} animated />
                  </div>
                ))}
              </div>
            )}
          </motion.div>

          <div className="flex items-center justify-between gap-2">
            <p className="text-left text-xs text-[#5E554A]">
              {cubeMode === "cuboid3"
                ? "Join 3 equal cubes in a straight line to make a long cuboid!"
                : cubeMode === "lshape3"
                ? "Turn one cube up to build a sturdy L-shape corner block."
                : "6 dice arranged 3 × 2 build a solid cuboid — or stack all 6 for a tall tower!"}
            </p>
            <img
              src="/images/toy-joy/story-05-clay-dice-cubes.png"
              alt="Recreated 2D illustration of clay sticks and joined cubes"
              className="h-14 w-24 shrink-0 rounded-lg border border-[#E6E3DC] bg-[#FDFBF7] object-cover"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 5. TOY JOY BOARD GAME & MODEL BUILD ORDER (NCERT Pages 12–15)
 * ============================================================================ */
const BOARD_TILES: Array<{ label: string; shape: SolidShapeKind; emoji: VectorEmojiName }> = [
  { label: "Globe", shape: "sphere", emoji: "globe" },
  { label: "Book", shape: "cuboid", emoji: "book" },
  { label: "Paper Cone", shape: "cone", emoji: "paper-cone" },
  { label: "Pencil Box", shape: "cuboid", emoji: "pencil-box" },
  { label: "Drum", shape: "cylinder", emoji: "drum" },
  { label: "Orange", shape: "sphere", emoji: "orange" },
  { label: "Party Cap", shape: "cone", emoji: "party-cap" },
  { label: "Gift Cube", shape: "cube", emoji: "gift" },
  { label: "Water Bottle", shape: "cylinder", emoji: "bottle" },
  { label: "Die", shape: "cube", emoji: "die" },
  { label: "Beach Ball", shape: "sphere", emoji: "beach-ball" },
  { label: "Finish", shape: "cube", emoji: "trophy" },
];

const DIE_RULES: Record<number, { label: string; shape?: SolidShapeKind }> = {
  1: { label: "1 → Cylinder", shape: "cylinder" },
  2: { label: "2 → Sphere", shape: "sphere" },
  3: { label: "3 → Cone", shape: "cone" },
  4: { label: "4 → Cube", shape: "cube" },
  5: { label: "5 → Cuboid", shape: "cuboid" },
  6: { label: "6 → Move 2 steps!" },
};

function BoardGameAndOrderLab() {
  const [pos, setPos] = useState<number>(0);
  const [lastRoll, setLastRoll] = useState<number | null>(null);
  const [statusMsg, setStatusMsg] = useState<string>("Roll the die to jump to the next matching shape.");

  const rollDie = () => {
    const roll = ((pos * 7 + (lastRoll ?? 2) * 3 + 1) % 6) + 1;
    setLastRoll(roll);
    if (pos >= BOARD_TILES.length - 1) return;

    if (roll === 6) {
      const next = Math.min(BOARD_TILES.length - 1, pos + 2);
      setPos(next);
      setStatusMsg(`Rolled 6! Jumped 2 steps forward to ${BOARD_TILES[next]!.label}.`);
      return;
    }

    const targetShape = DIE_RULES[roll]!.shape!;
    const foundIdx = BOARD_TILES.findIndex((tile, idx) => idx > pos && tile.shape === targetShape);
    if (foundIdx !== -1) {
      setPos(foundIdx);
      setStatusMsg(
        `Rolled ${roll} (${HOMEPAGE_SHAPE_PALETTE[targetShape].name})! Moved to ${BOARD_TILES[foundIdx]!.label}.`
      );
    } else {
      setPos(BOARD_TILES.length - 1);
      setStatusMsg(`Rolled ${roll}! You reached Finish — you win Toy Joy!`);
    }
  };

  return (
    <div className="flex h-full flex-col justify-between gap-4 rounded-2xl border border-[#E6E3DC] bg-[#FCFBF8] p-5 text-[#1F1B16]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <ToyJoyVectorEmoji name="trophy" size={38} />
          <div>
            <p className="text-xs font-medium text-[#7B7266]">
              Pages 12–13 · Toy Joy Border Board Game
            </p>
            <h3 className="text-xl font-semibold tracking-tight text-[#1F1B16]">
              Roll the Shape Die &amp; Race to Finish
            </h3>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={rollDie}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0A5C43] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#084C37]"
          >
            <ToyJoyVectorEmoji name="die" size={18} />
            {pos >= BOARD_TILES.length - 1 ? "Finished!" : "Roll Die"}
          </button>
          <button
            type="button"
            onClick={() => {
              setPos(0);
              setLastRoll(null);
              setStatusMsg("Back at Start! Roll the die to play again.");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFDBD2] bg-white px-3 py-2 text-xs font-semibold text-[#1F1B16] hover:bg-[#F4F3F0]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-6 gap-2.5">
        {BOARD_TILES.map((tile, idx) => {
          const isHere = idx === pos;
          const meta = HOMEPAGE_SHAPE_PALETTE[tile.shape];
          return (
            <motion.div
              key={`${tile.label}-${idx}`}
              animate={isHere ? { y: -2 } : { y: 0 }}
              transition={{ duration: 0.2, ease: LAB_EASE }}
              className={`relative flex flex-col items-center rounded-2xl border-2 p-2.5 text-center transition-colors ${
                isHere
                  ? "border-[#1F1B16] bg-[#FEFCE8]"
                  : idx < pos
                  ? "border-emerald-300 bg-emerald-50/50"
                  : "border-[#E6E3DC] bg-white"
              }`}
            >
              {isHere && (
                <span className="absolute -top-2.5 rounded-full bg-[#1F1B16] px-2 py-0.5 text-[10px] font-semibold text-white">
                  You
                </span>
              )}
              <ToyJoyVectorEmoji name={tile.emoji} size={42} />
              <span className="mt-1 text-xs font-semibold text-[#1F1B16]">{tile.label}</span>
              <span className="text-[11px] text-[#6B6860]">{meta.name}</span>
            </motion.div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E6E3DC] bg-white px-4 py-2.5">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-[#1F1B16]">{statusMsg}</p>
          <span className="font-mono text-[11px] font-semibold tabular-nums text-[#5E554A]">
            {lastRoll ? DIE_RULES[lastRoll]!.label : "1=Cyl · 2=Sph · 3=Cone · 4=Cube · 5=Cuboid · 6=+2"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-medium text-[#7B7266]">
            Build order
          </span>
          <img
            src="/images/toy-joy/story-06-block-bridge-game.png"
            alt="Recreated 2D illustration of multi-layer block model and board game"
            className="h-14 w-28 rounded-lg border border-[#E6E3DC] bg-[#FDFBF7] object-cover"
          />
        </div>
      </div>
    </div>
  );
}

export function ToyJoyLabView({
  diagramId,
  highlightedId,
}: {
  diagramId: ToyJoyLabDiagramId;
  highlightedId?: string | null;
}) {
  switch (diagramId) {
    case "toy-joy-shapes-craft":
      return <ShapesCraftLab highlightedId={highlightedId} />;
    case "toy-joy-rocket-engine":
      return <RocketAndEngineLab />;
    case "toy-joy-sort-properties":
      return <SortPropertiesLab />;
    case "toy-joy-dice-builder":
      return <DiceAndCubeBuilderLab />;
    case "toy-joy-board-game":
      return <BoardGameAndOrderLab />;
  }
}
