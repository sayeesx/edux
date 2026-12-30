import type { Segment } from "@/components/cinema/composition";

export type OverviewActId =
  | "act-01-exhaust"
  | "act-02-cathedral"
  | "act-03-green-lie"
  | "act-04-turbine"
  | "act-05-carbon-forge"
  | "act-06-rubisco-bug"
  | "act-07-blackman-law"
  | "act-08-biosphere";

export type OverviewSeamType =
  | "cut-the-curve-left"
  | "zoom-through"
  | "rack-focus"
  | "inverse-zoom";

export interface OverviewSeamLedgerRow {
  from: OverviewActId;
  to: OverviewActId;
  cutTimeSec: number;
  technique: OverviewSeamType;
  axis: "x" | "z" | "optic";
  direction: "left" | "push-in" | "pull-back" | "focus-pull";
  exitDurationSec: number;
  entryDurationSec: number;
  peakBlurPx: number;
  /** Brag 2-frame obsidian slam flash on major scale dives */
  hardFlash: boolean;
  reason: string;
}

export interface OverviewActSpec {
  id: OverviewActId;
  index: number;
  ncertRef: string;
  shortLabel: string;
  /** Unslopped sentence-case brutal thesis headline (no trailing period, weight 500–600) */
  brutalTitle: string;
  brutalSubtitle: string;
  /** Scarce promoted apex watermark per HyperFrames `captions-overlay` */
  apexEmbedWord: string;
  /** Tabular scientific shock figure decoded via GSAP ScrambleText */
  shockMetric: string;
  shockUnit: string;
  /** Display caption narration (exact scientific notation: CO₂, H₂O, RuBisCO, CF₀–CF₁) */
  narration: string;
  /** Spoken phonetic TTS layer per HyperFrames `script-voice.md` two-layer contract */
  spokenNarration: string;
  startSec: number;
  durationSec: number;
  accentHex: string;
  equationLatex?: string;
}

export const OVERVIEW_ACTS: OverviewActSpec[] = [
  {
    id: "act-01-exhaust",
    index: 0,
    ncertRef: "11.1 – 11.2",
    shortLabel: "How leaves make food",
    brutalTitle: "How green leaves turn sunlight into food and oxygen",
    brutalSubtitle:
      "Using three simple ingredients — sunlight, water from the soil, and CO₂ from air — green plants build glucose and release the oxygen we breathe",
    apexEmbedWord: "PHOTOSYNTHESIS",
    shockMetric: "100 Gt / yr",
    shockUnit: "Carbon turned into food",
    narration:
      "How does a giant tree grow without ever eating a meal? Inside every green leaf is a sunlit kitchen called photosynthesis. Plants absorb water through their roots, take in carbon dioxide from the air, and use sunlight to turn them into energy-rich glucose — releasing fresh oxygen into the sky. Early experiments by Priestley in 1770, Ingenhousz in 1779, and van Niel in 1931 proved that sunlight, green chlorophyll, and splitting water make this entire process work.",
    spokenNarration:
      "How does a giant tree grow without ever eating a meal? Inside every green leaf is a sunlit kitchen called photosynthesis. Plants absorb water through their roots, take in carbon dioxide from the air, and use sunlight to turn them into energy-rich glucose, releasing fresh oxygen into the sky. Early experiments by Priestley in seventeen seventy, Ingenhousz in seventeen seventy-nine, and van Niel in nineteen thirty-one proved that sunlight, green chlorophyll, and splitting water make this entire process work.",
    startSec: 0,
    durationSec: 22,
    accentHex: "#F59E0B",
    equationLatex:
      "6\\text{CO}_2 + 12\\text{H}_2\\text{O} \\xrightarrow{\\text{Light}} \\text{C}_6\\text{H}_{12}\\text{O}_6 + 6\\text{H}_2\\text{O} + 6\\text{O}_2\\uparrow",
  },
  {
    id: "act-02-cathedral",
    index: 1,
    ncertRef: "11.3",
    shortLabel: "Optical trap",
    brutalTitle: "A leaf is an optical trap, not green paper",
    brutalSubtitle:
      "Clear epidermis focuses photons onto vertical palisade towers; grana mint ATP while stroma builds solid sugar",
    apexEmbedWord: "GRANA",
    shockMetric: "500,000",
    shockUnit: "Chloroplasts per mm²",
    narration:
      "Slice open a leaf and it looks nothing like flat tissue. Clear upper epidermis acts like glass lenses firing light down into palisade columns packed with fifty chloroplasts per cell. Inside each chloroplast, labour splits cleanly: stacked grana trap light for ATP and NADPH, while the surrounding stroma builds sugar.",
    spokenNarration:
      "Slice open a leaf and it looks nothing like flat tissue. Clear upper epidermis acts like glass lenses firing light down into palisade columns packed with fifty chloroplasts per cell. Inside each chloroplast, labour splits cleanly: stacked grana trap light for A T P and N A D P H, while the surrounding stroma builds sugar.",
    startSec: 22,
    durationSec: 22,
    accentHex: "#4CC38A",
  },
  {
    id: "act-03-green-lie",
    index: 2,
    ncertRef: "11.4 – 11.5",
    shortLabel: "The green lie",
    brutalTitle: "Plants throw green light away",
    brutalSubtitle:
      "Chlorophyll-a feeds violently on 430 nm blue and 662 nm red photons; accessory pigments funnel wider bands to P680 and P700",
    apexEmbedWord: "430 · 662 NM",
    shockMetric: "430 · 662 nm",
    shockUnit: "Peak absorption bands",
    narration:
      "Leaves look green only because green photons are rejected trash. Chlorophyll-a absorbs relentlessly in deep blue at 430 nm and red at 662 nm — matching the action spectrum spike for spike. Chlorophyll-b, xanthophylls, and carotenoids act as backup antennas funnelling wider light into P680 and P700 while shielding the core from photo-oxidation.",
    spokenNarration:
      "Leaves look green only because green photons are rejected trash. Chlorophyll A absorbs relentlessly in deep blue at four hundred thirty nanometers and red at six hundred sixty-two nanometers — matching the action spectrum spike for spike. Chlorophyll B, xanthophylls, and carotenoids act as backup antennas funnelling wider light into P six-eighty and P seven-hundred while shielding the core from photo-oxidation.",
    startSec: 44,
    durationSec: 22,
    accentHex: "#38BDF8",
  },
  {
    id: "act-04-turbine",
    index: 3,
    ncertRef: "11.6",
    shortLabel: "9,000 rpm turbine",
    brutalTitle: "Rip water. Build pressure. Spin at 9,000 rpm",
    brutalSubtitle:
      "The Z-scheme rockets electrons twice, packs H⁺ into the lumen, and blasts them out through rotary CF₀–CF₁ ATP synthase",
    apexEmbedWord: "9,000 RPM",
    shockMetric: "9,000 rpm",
    shockUnit: "CF₀–CF₁ rotary turbine",
    narration:
      "Inside the five-nanometer thylakoid membrane, PS II rips electrons straight out of water, venting O₂ into the lumen. Electrons race down the Z-scheme through Cytochrome b₆f, cramming protons inside until chemiosmotic pressure explodes through CF₀–CF₁ ATP synthase — a rotary turbine spinning at 9,000 rpm to forge ATP while PS I powers NADPH.",
    spokenNarration:
      "Inside the five-nanometer thylakoid membrane, photosystem two rips electrons straight out of water, venting oxygen into the lumen. Electrons race down the Z-scheme through cytochrome B six F, cramming protons inside until chemiosmotic pressure explodes through C F zero C F one A T P synthase — a rotary turbine spinning at nine thousand R P M to forge A T P while photosystem one powers N A D P H.",
    startSec: 66,
    durationSec: 26,
    accentHex: "#F59E0B",
    equationLatex:
      "2\\text{H}_2\\text{O} \\xrightarrow{\\text{PS II (P680)}} 4\\text{H}^+ + 4e^- + \\text{O}_2\\uparrow",
  },
  {
    id: "act-05-carbon-forge",
    index: 4,
    ncertRef: "11.7",
    shortLabel: "Carbon forge",
    brutalTitle: "Six turns to weld gas into one glucose",
    brutalSubtitle:
      "No photon touches the Calvin cycle — 18 ATP and 12 NADPH bolt invisible CO₂ onto 5-carbon RuBP in the stroma",
    apexEmbedWord: "18 ATP · 12 NADPH",
    shockMetric: "18 ATP · 12 NADPH",
    shockUnit: "Cost per glucose",
    narration:
      "Zero photons reach the stroma. Melvin Calvin flashed radioactive ¹⁴CO₂ into green algae and caught 3-PGA in seconds. Carboxylation welds CO₂ onto RuBP. Reduction burns ATP and NADPH into sugar. Regeneration spends more ATP to rebuild RuBP. Six ruthless turns cost 18 ATP and 12 NADPH for a single glucose molecule.",
    spokenNarration:
      "Zero photons reach the stroma. Melvin Calvin flashed radioactive carbon-fourteen into green algae and caught three P G A in seconds. Carboxylation welds C O two onto roo-B-P. Reduction burns A T P and N A D P H into sugar. Regeneration spends more A T P to rebuild roo-B-P. Six ruthless turns cost eighteen A T P and twelve N A D P H for a single glucose molecule.",
    startSec: 92,
    durationSec: 22,
    accentHex: "#4CC38A",
    equationLatex:
      "6\\text{CO}_2 + 18\\text{ATP} + 12\\text{NADPH} \\longrightarrow \\text{C}_6\\text{H}_{12}\\text{O}_6 + 18\\text{ADP} + 12\\text{NADP}^+",
  },
  {
    id: "act-06-rubisco-bug",
    index: 5,
    ncertRef: "11.8 – 11.9",
    shortLabel: "RuBisCO & C₄",
    brutalTitle: "RuBisCO misfires 1 in 4 times — C₄ hacked it",
    brutalSubtitle:
      "In scorching heat, RuBisCO grabs O₂ and burns ATP for zero sugar; maize and sugarcane lock O₂ out inside Kranz vaults",
    apexEmbedWord: "KRANZ PUMP",
    shockMetric: "25% loss",
    shockUnit: "C₃ photorespiration at 38°C",
    narration:
      "Biology's worst legacy bug: RuBisCO evolved before oxygen existed. In tropical heat, one in four collisions grabs O₂ instead of CO₂ — burning ATP for zero sugar in photorespiration. Maize and sugarcane hacked evolution with Kranz anatomy: mesophyll PEPcase pumps pure CO₂ into sealed bundle sheaths so RuBisCO never sees oxygen.",
    spokenNarration:
      "Biology's worst legacy bug: roo-biss-koh evolved before oxygen existed. In tropical heat, one in four collisions grabs oxygen instead of C O two — burning A T P for zero sugar in photorespiration. Maize and sugarcane hacked evolution with Kranz anatomy: mesophyll pep-case pumps pure C O two into sealed bundle sheaths so roo-biss-koh never sees oxygen.",
    startSec: 114,
    durationSec: 24,
    accentHex: "#E5484D",
  },
  {
    id: "act-07-blackman-law",
    index: 6,
    ncertRef: "11.10",
    shortLabel: "Blackman's law",
    brutalTitle: "Only the slowest gear sets the speed",
    brutalSubtitle:
      "Blast infinite sunlight while starving CO₂ and the rate flatlines — at 0.04% air concentration, CO₂ caps Earth's plants",
    apexEmbedWord: "0.04% CO₂",
    shockMetric: "0.04% CO₂",
    shockUnit: "Global atmospheric cap",
    narration:
      "F. F. Blackman reduced the whole factory to one iron rule: rate is chained strictly to whichever factor sits closest to its minimum. Blast noon sunlight at a leaf and photosynthesis hits a brick wall — because air holds only 0.04% CO₂. Dry out the soil, stomata slam shut, and carbon intake drops to zero.",
    spokenNarration:
      "F F Blackman reduced the whole factory to one iron rule: rate is chained strictly to whichever factor sits closest to its minimum. Blast noon sunlight at a leaf and photosynthesis hits a brick wall — because air holds only zero point zero four percent C O two. Dry out the soil, stomata slam shut, and carbon intake drops to zero.",
    startSec: 138,
    durationSec: 20,
    accentHex: "#38BDF8",
  },
  {
    id: "act-08-biosphere",
    index: 7,
    ncertRef: "11.1 – 11.10",
    shortLabel: "Complete engine",
    brutalTitle: "Light splits water. Air becomes life",
    brutalSubtitle:
      "Ten NCERT sections, one uninterrupted planetary machine powering every breath and calorie on Earth",
    apexEmbedWord: "BIOSPHERE",
    shockMetric: "10 / 10",
    shockUnit: "Chapter 11 sections",
    narration:
      "Zoom all the way back out. Photons rip water in grana, rotary turbines mint ATP, stroma enzymes weld carbon from thin air, and C₄ pumps conquer tropical heat. Every calorie on Earth runs through this five-micron engine. Select any section below to enter its full lab.",
    spokenNarration:
      "Zoom all the way back out. Photons rip water in grana, rotary turbines mint A T P, stroma enzymes weld carbon from thin air, and C four pumps conquer tropical heat. Every calorie on Earth runs through this five-micron engine. Select any section below to enter its full lab.",
    startSec: 158,
    durationSec: 18,
    accentHex: "#4CC38A",
    equationLatex:
      "6\\text{CO}_2 + 12\\text{H}_2\\text{O} \\xrightarrow[\\text{Chlorophyll}]{\\text{Photons}} \\text{C}_6\\text{H}_{12}\\text{O}_6 + 6\\text{H}_2\\text{O} + 6\\text{O}_2",
  },
];

export const OVERVIEW_TOTAL_SEC = OVERVIEW_ACTS.reduce(
  (acc, act) => Math.max(acc, act.startSec + act.durationSec),
  0
);

/**
 * Remotion-style deterministic linear clamp interpolation for frame-exact HUD/camera choreography.
 */
export function interpolateLinear(
  value: number,
  inputMin: number,
  inputMax: number,
  outputMin: number,
  outputMax: number
): number {
  if (inputMax === inputMin) return outputMax;
  const clamped = Math.max(0, Math.min(1, (value - inputMin) / (inputMax - inputMin)));
  return outputMin + clamped * (outputMax - outputMin);
}

/**
 * HyperFrames `motion-doctrine` Vector Ledger + Brag hard-slam markers.
 */
export const OVERVIEW_VECTOR_LEDGER: OverviewSeamLedgerRow[] = [
  {
    from: "act-01-exhaust",
    to: "act-02-cathedral",
    cutTimeSec: 22,
    technique: "zoom-through",
    axis: "z",
    direction: "push-in",
    exitDurationSec: 0.18,
    entryDurationSec: 0.44,
    peakBlurPx: 14,
    hardFlash: true,
    reason: "Physical scale dive from solar photosphere straight into leaf histology.",
  },
  {
    from: "act-02-cathedral",
    to: "act-03-green-lie",
    cutTimeSec: 44,
    technique: "cut-the-curve-left",
    axis: "x",
    direction: "left",
    exitDurationSec: 0.22,
    entryDurationSec: 0.32,
    peakBlurPx: 8,
    hardFlash: false,
    reason: "Dominant LEFT current into optical absorption spectrum.",
  },
  {
    from: "act-03-green-lie",
    to: "act-04-turbine",
    cutTimeSec: 66,
    technique: "zoom-through",
    axis: "z",
    direction: "push-in",
    exitDurationSec: 0.18,
    entryDurationSec: 0.44,
    peakBlurPx: 14,
    hardFlash: true,
    reason: "Physical scale dive into 5 nm thylakoid membrane.",
  },
  {
    from: "act-04-turbine",
    to: "act-05-carbon-forge",
    cutTimeSec: 92,
    technique: "cut-the-curve-left",
    axis: "x",
    direction: "left",
    exitDurationSec: 0.22,
    entryDurationSec: 0.32,
    peakBlurPx: 8,
    hardFlash: false,
    reason: "Dominant LEFT current carrying ATP & NADPH into stroma.",
  },
  {
    from: "act-05-carbon-forge",
    to: "act-06-rubisco-bug",
    cutTimeSec: 114,
    technique: "rack-focus",
    axis: "optic",
    direction: "focus-pull",
    exitDurationSec: 0.2,
    entryDurationSec: 0.34,
    peakBlurPx: 12,
    hardFlash: true,
    reason: "Single DSLR rack-focus pull exposing RuBisCO's O₂ misfire.",
  },
  {
    from: "act-06-rubisco-bug",
    to: "act-07-blackman-law",
    cutTimeSec: 138,
    technique: "cut-the-curve-left",
    axis: "x",
    direction: "left",
    exitDurationSec: 0.22,
    entryDurationSec: 0.32,
    peakBlurPx: 8,
    hardFlash: false,
    reason: "Dominant LEFT current into systemic limiting factors.",
  },
  {
    from: "act-07-blackman-law",
    to: "act-08-biosphere",
    cutTimeSec: 158,
    technique: "inverse-zoom",
    axis: "z",
    direction: "pull-back",
    exitDurationSec: 0.2,
    entryDurationSec: 0.48,
    peakBlurPx: 14,
    hardFlash: false,
    reason: "Reserved Z-backward arrival pulling out to complete chapter synthesis.",
  },
];

export function findOverviewAct(tSec: number): OverviewActSpec {
  const clamped = Math.max(0, Math.min(OVERVIEW_TOTAL_SEC - 0.001, tSec));
  for (let i = OVERVIEW_ACTS.length - 1; i >= 0; i--) {
    const act = OVERVIEW_ACTS[i]!;
    if (clamped >= act.startSec) return act;
  }
  return OVERVIEW_ACTS[0]!;
}

export function findSeamBetween(
  fromId: OverviewActId,
  toId: OverviewActId
): OverviewSeamLedgerRow {
  const direct = OVERVIEW_VECTOR_LEDGER.find((r) => r.from === fromId && r.to === toId);
  if (direct) return direct;
  const fromIdx = OVERVIEW_ACTS.findIndex((a) => a.id === fromId);
  const toIdx = OVERVIEW_ACTS.findIndex((a) => a.id === toId);
  return {
    from: fromId,
    to: toId,
    cutTimeSec: OVERVIEW_ACTS[Math.max(0, toIdx)]?.startSec ?? 0,
    technique: toIdx >= fromIdx ? "cut-the-curve-left" : "inverse-zoom",
    axis: toIdx >= fromIdx ? "x" : "z",
    direction: toIdx >= fromIdx ? "left" : "pull-back",
    exitDurationSec: 0.2,
    entryDurationSec: 0.34,
    peakBlurPx: 10,
    hardFlash: false,
    reason: "Direct act jump preserving film current.",
  };
}

/**
 * Feeds the phonetic `spokenNarration` layer into Kokoro-82M / Edge Neural TTS so
 * CO₂, RuBisCO, CF₀–CF₁, and NADPH speak naturally while display captions stay exact.
 */
export function buildOverviewNarrationSegments(): Segment[] {
  return OVERVIEW_ACTS.map((act) => ({
    id: act.id,
    sceneId: act.id,
    sceneIndex: act.index,
    section: act.shortLabel,
    narration: act.spokenNarration,
    sourceNarration: act.narration,
    visual: {
      kind: "recap",
      heading: act.brutalTitle,
      items: [act.brutalSubtitle],
    },
    kind: "narration",
    start: act.startSec,
    duration: act.durationSec,
    end: act.startSec + act.durationSec,
    speechSec: Math.max(4, act.durationSec - 1.2),
  }));
}

export function getActiveCaptionSlice(
  act: OverviewActSpec,
  localT: number
): { words: string[]; activeWordIndex: number } {
  const allWords = act.narration.split(/\s+/).filter(Boolean);
  if (allWords.length === 0) return { words: [], activeWordIndex: 0 };
  const speechDur = Math.max(4, act.durationSec - 1.4);
  const progress = Math.max(0, Math.min(0.999, localT / speechDur));
  const globalIdx = Math.floor(progress * allWords.length);
  const windowSize = 8;
  const page = Math.floor(globalIdx / windowSize);
  const start = page * windowSize;
  const slice = allWords.slice(start, start + windowSize);
  return {
    words: slice,
    activeWordIndex: Math.max(0, globalIdx - start),
  };
}
