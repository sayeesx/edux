// Single source of truth for "Motion & Time" (NCERT Class 7 Physics)
// 120 BPM -> 0.5 s per beat, 2.0 s per 4/4 bar = 1 full pendulum oscillation (T = 2.0 s)
import { clamp, lerp, seg, ss, eio, eo } from '/core/lib.js';

export const BPM = 120;
export const BEAT = 60 / BPM;      // 0.5 s
export const BAR = BEAT * 4;       // 2.0 s
export const DUR = 56.0;           // 28 bars

// Voiceover cues: exact start times aligned with beats & natural ≥0.8s gaps
// (actual wav durations are loaded from voice/dur.json in mix.py; holds satisfy >= max(1.8s, speech + 0.6s))
export const SUBS = [
  { id: '01', t0: 0.50, t1: 3.85, mode: 'bp', pos: [1040, 108], text: 'Every clock begins with something that repeats.' },
  { id: '02', t0: 4.00, t1: 10.10, mode: 'bp', pos: [1000, 96], text: 'A simple pendulum swings from mean position O, out to point A, point B, and back.' },
  { id: '03', t0: 10.20, t1: 15.75, mode: 'bp', pos: [980, 92], text: '20 oscillations in 40 s give a constant time period: 2.0 s.' },
  { id: '04', t0: 16.50, t1: 21.55, mode: 'cut', text: 'Cut the housing open — every swing advances one gear tooth on the beat.' },
  { id: '05', t0: 22.00, t1: 25.30, mode: 'cut', text: 'Periodic motion turns time into a ruler.' },
  { id: '06', t0: 25.70, t1: 30.85, mode: 'cut', text: 'Pair that clock with distance to measure speed: Distance ÷ Time.' },
  { id: '07', t0: 31.00, t1: 36.30, mode: 'cut', text: 'An odometer counts the km; a speedometer reads the speed right now.' },
  { id: '08', t0: 37.10, t1: 42.30, mode: 'bp', pos: [1040, 68], text: 'Plot distance against time — uniform motion draws a straight line.' },
  { id: '09', t0: 44.20, t1: 49.30, mode: 'bp', pos: [1040, 68], text: 'Flat means rest. Steeper means faster. A curve means speed is changing.' },
];

// Camera trajectory on the 3600 x 2200 cyanotype blueprint sheet
export function getCam(t) {
  // Subtle physical camera bump on red rubber stamp impact at t = 52.0 s
  let bumpY = 0, bumpZ = 0;
  if (t >= 52.0 && t < 52.45) {
    const dt = t - 52.0;
    const dec = Math.exp(-dt * 16) * Math.sin(dt * 42);
    bumpY = dec * 14;
    bumpZ = dec * 0.006;
  }

  // Shot S1 (0–6 s): Tight settle onto Fig. 1 pendulum upper/centre (keeps FIG. 1 title cleanly in frame!)
  if (t < 6.0) {
    const u0 = eo(seg(t, 0.0, 1.4));
    const u1 = ss(seg(t, 1.4, 6.0));
    const x = lerp(1180, 1320, u0) + lerp(0, 60, u1);
    const y = lerp(760, 810, u0) + lerp(0, 45, u1);
    const z = lerp(0.88, 0.96, u0) + lerp(0, -0.05, u1);
    return { x, y, z, r: 0 };
  }
  // Shot S2 (6–11 s): Medium on full Fig. 1 pendulum + oblique depth reveal
  if (t < 11.0) {
    const u = eio(seg(t, 6.0, 10.6));
    return {
      x: lerp(1380, 1475, u),
      y: lerp(855, 885, u),
      z: lerp(0.91, 0.87, u),
      r: 0,
    };
  }
  // Shot S3 (11–16 s): Shift slightly right to frame oscillation ledger + L=1.00m + section line
  if (t < 16.0) {
    const u = eio(seg(t, 11.0, 13.0));
    return {
      x: lerp(1475, 1540, u),
      y: lerp(885, 895, u),
      z: lerp(0.87, 0.85, u),
      r: 0,
    };
  }
  // Act II (16–36.2 s): Cutaway plate covers screen; blueprint smoothly pre-positions to Fig. 3 underneath
  if (t < 36.2) {
    const u = eio(seg(t, 20.0, 35.5));
    return {
      x: lerp(1540, 2610, u),
      y: lerp(895, 880, u),
      z: lerp(0.85, 0.96, u),
      r: 0,
    };
  }
  // Shot S6 (36.2–44.5 s): Fig. 3 Distance–Time Graph tracking glide right (zero desk edge peeking!)
  if (t < 44.5) {
    const u = eio(seg(t, 36.5, 42.0));
    return {
      x: lerp(2610, 2655, u),
      y: lerp(880, 880, u),
      z: lerp(0.96, 0.96, u),
      r: 0,
    };
  }
  // Shot S7 (44.5–49.5 s): Hold wide on Fig. 3 to show all four motion slopes side by side (zero desk edge!)
  if (t < 49.5) {
    const u = eio(seg(t, 44.5, 48.8));
    return {
      x: lerp(2655, 2625, u),
      y: lerp(880, 885, u),
      z: lerp(0.96, 0.92, u),
      r: 0,
    };
  }
  // Shot S8 (49.5–56.0 s): Grand pull-back to full cyanotype blueprint sheet on dark drafting desk
  const u = eio(seg(t, 49.5, 52.2));
  return {
    x: lerp(2625, 1800, u),
    y: lerp(885, 1100, u) + bumpY,
    z: lerp(0.92, 0.468, u) + bumpZ,
    r: 0,
  };
}

// Oblique depth factor on Blueprint (0 -> 0.42 during Shot S2, stays clean through finale)
export function getOblique(t) {
  return 0.42 * eio(seg(t, 6.4, 9.2));
}

// Cutaway vellum plate reveal progress (0 = hidden, 1 = full frame Line-Art Cutaway)
export function getCutawayOpen(t) {
  if (t < 15.8 || t > 36.6) return 0;
  if (t < 16.6) return eio(seg(t, 15.8, 16.6));
  if (t > 35.8) return 1 - eio(seg(t, 35.8, 36.6));
  return 1;
}

// Sound/foley cue events exported to events.json -> consumed by mix.py
export function buildEvents() {
  const ev = [];
  const push = (t, type, extra = {}) => ev.push({ t: +t.toFixed(3), type, ...extra });

  // Act I — Blueprint drafting foley
  push(0.05, 'slap', { v: 0.9 });
  push(0.25, 'tsquare', { d: 0.55, v: 0.8 });
  push(0.50, 'pen', { d: 0.85, v: 0.9, pan: -0.25 });       // centre line drops
  push(1.10, 'hatch', { d: 0.65, v: 0.7, pan: -0.2 });      // rigid support hatch
  push(1.50, 'compass', { d: 0.60, v: 0.8, pan: -0.15 });   // bob circle
  push(2.00, 'brass', { v: 0.85, p: 1.0, pan: -0.1 });      // pendulum release!
  // Soft pendulum whoosh at mean O every 1.0 s during Act I
  for (let t = 3.0; t <= 14.0; t += 1.0) {
    push(t, 'pendulum_pass', { v: t < 11 ? 0.55 : 0.35, pan: (t % 2 === 0 ? -0.15 : 0.15) });
  }
  push(4.50, 'compass', { d: 0.75, v: 0.7, pan: 0.0 });     // oscillation arc
  push(5.30, 'letter', { d: 0.55, v: 0.65, pan: 0.2 });     // A, O, B labels
  push(6.50, 'tsquare', { d: 0.50, v: 0.5, pan: -0.1 });    // oblique depth turn
  push(8.20, 'pen', { d: 0.65, v: 0.65, pan: -0.35 });      // L = 1.00 m dim
  push(10.00, 'letter', { d: 0.90, v: 0.7, pan: 0.35 });    // ledger box
  for (let k = 0; k < 6; k++) {
    push(10.5 + k * 0.25, 'tick', { v: 0.45, pan: 0.35 });  // counter ticking
  }
  push(12.00, 'pen', { d: 0.60, v: 0.75, pan: 0.35 });      // T = 2.0 s frame
  // Silence 1 -> Section A-A J-cut sweep into Cutaway!
  push(15.05, 'section_sweep', { d: 0.95, v: 0.95, pan: 0.0 });

  // Act II — Line-Art Cutaway foley (Escapement & Speedometer/Odometer)
  push(16.00, 'escapement_tick', { v: 1.0, p: 1.0, pan: 0.0 }); // FIRST sound after Silence 1!
  for (let t = 16.5; t <= 24.5; t += 0.5) {
    push(t, 'escapement_tick', { v: 0.72, p: (Math.round(t * 2) % 2 === 0 ? 1.0 : 1.18), pan: -0.1 });
  }
  push(18.00, 'accent_rise', { d: 1.4, v: 0.65, pan: 0.0 });
  push(22.00, 'ratchet', { d: 0.65, v: 0.75, pan: 0.15 });      // time ruler extends
  push(25.10, 'cutaway_whoosh', { d: 0.75, v: 0.85, pan: 0.1 }); // pan to speedometer housing
  push(26.50, 'accent_rise', { d: 1.6, v: 0.75, pan: -0.15 });  // vermilion floods needle
  push(28.50, 'letter', { d: 0.55, v: 0.5, pan: 0.2 });         // spec labels
  push(30.80, 'magnifier_pop', { v: 0.9, pan: 0.35 });          // 2.4x magnifier opens
  for (let k = 0; k < 5; k++) {
    push(31.5 + k * 0.8, 'odometer_click', { v: 0.7, pan: 0.35 });
  }
  // Transition back to Blueprint (L-cut paper lift)
  push(35.80, 'paper_lift', { d: 0.75, v: 0.85, pan: 0.0 });

  // Act III — Blueprint Distance–Time Graph & Verdict
  push(36.60, 'pen', { d: 0.85, v: 0.85, pan: -0.2 });          // X & Y axes
  push(38.00, 'pen', { d: 1.40, v: 0.75, pan: 0.0 });           // uniform line drawn
  push(39.00, 'tick', { v: 0.65, pan: -0.1 });
  push(40.00, 'tick', { v: 0.65, pan: 0.0 });
  push(41.00, 'tick', { v: 0.65, pan: 0.1 });
  // Silence 2 — flat rest brake!
  push(42.00, 'brake_click', { v: 0.85, pan: 0.15 });
  push(42.30, 'pen', { d: 1.40, v: 0.45, pan: 0.2 });           // horizontal rest line
  // Fast steep vermilion slope + Slow + Non-uniform curve
  push(44.50, 'accent_rise', { d: 1.25, v: 0.95, pan: 0.0 });   // FIRST strong sound after Silence 2!
  push(45.90, 'pen', { d: 0.95, v: 0.65, pan: 0.15 });          // slow dashed line
  push(47.20, 'compass', { d: 1.15, v: 0.75, pan: 0.25 });      // non-uniform curve
  // Finale: pull-back, title block, red stamp, pen cap
  push(49.60, 'tsquare', { d: 0.75, v: 0.65, pan: 0.0 });
  push(51.00, 'letter', { d: 0.80, v: 0.65, pan: 0.35 });       // title block status
  push(52.00, 'stamp', { v: 1.0, pan: 0.30 });                  // RED STAMP VERIFIED!
  push(53.50, 'cap', { v: 0.85, pan: 0.25 });                   // pen cap click

  return ev;
}
