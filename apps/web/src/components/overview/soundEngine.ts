"use client";

import type { OverviewSeamType } from "./overviewTimeline";

/**
 * Procedural Web Audio API Cinematic Sound Designer for the Photosynthesis Overview Film.
 *
 * Follows HyperFrames `references/sound.md`: every visible seam cut, thesis slam, photon
 * burst, and interactive click fires a subtle, synthesized foley cue locked to the frame—
 * with zero external audio asset latency and automatic graceful silence if AudioContext
 * is locked or muted.
 */
class OverviewSoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === "undefined") return null;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      try {
        this.ctx = new Ctor();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public unlock() {
    this.ensureContext();
  }

  /** Velocity-matched seam whoosh / sub-drop calibrated to the HyperFrames seam type */
  public playSeam(seam: OverviewSeamType) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Filtered air-whoosh noise burst
    const dur = seam === "inverse-zoom" ? 0.45 : seam === "zoom-through" ? 0.36 : 0.28;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.4;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuf;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.setValueAtTime(2.6, now);

    if (seam === "zoom-through") {
      filter.frequency.setValueAtTime(240, now);
      filter.frequency.exponentialRampToValueAtTime(1900, now + dur);
    } else if (seam === "inverse-zoom") {
      filter.frequency.setValueAtTime(1500, now);
      filter.frequency.exponentialRampToValueAtTime(140, now + dur);
    } else if (seam === "rack-focus") {
      filter.frequency.setValueAtTime(600, now);
      filter.frequency.exponentialRampToValueAtTime(1100, now + dur * 0.45);
      filter.frequency.exponentialRampToValueAtTime(320, now + dur);
    } else {
      filter.frequency.setValueAtTime(360, now);
      filter.frequency.exponentialRampToValueAtTime(1250, now + dur * 0.55);
      filter.frequency.exponentialRampToValueAtTime(420, now + dur);
    }

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(0.085, now + dur * 0.35);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + dur + 0.02);

    // 2. Sub-bass impact drop + crisp transient click on Z-axis arrival / push
    if (seam === "zoom-through" || seam === "inverse-zoom") {
      const osc = ctx.createOscillator();
      const oGain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(seam === "inverse-zoom" ? 102 : 128, now);
      osc.frequency.exponentialRampToValueAtTime(32, now + 0.36);

      oGain.gain.setValueAtTime(0.0001, now);
      oGain.gain.linearRampToValueAtTime(0.14, now + 0.014);
      oGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

      osc.connect(oGain);
      oGain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.4);

      // Sharp 18ms mechanical shutter transient for Brag hard-slam feel
      const snap = ctx.createOscillator();
      const sGain = ctx.createGain();
      snap.type = "triangle";
      snap.frequency.setValueAtTime(seam === "zoom-through" ? 920 : 640, now);
      snap.frequency.exponentialRampToValueAtTime(140, now + 0.022);
      sGain.gain.setValueAtTime(0.0001, now);
      sGain.gain.linearRampToValueAtTime(0.06, now + 0.003);
      sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);
      snap.connect(sGain);
      sGain.connect(ctx.destination);
      snap.start(now);
      snap.stop(now + 0.028);
    }
  }

  /** Crisp quantum ping when clicking interactive sliders, firing Calvin turns, or toggling C3/C4 */
  public playInteract(freqHz = 540) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freqHz, now);
    osc.frequency.exponentialRampToValueAtTime(freqHz * 1.42, now + 0.09);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }
}

export const overviewSound = new OverviewSoundEngine();
