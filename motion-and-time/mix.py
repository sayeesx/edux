"""Original score + procedural foley + compressed/ducked Kokoro narration -> out/mix.wav
Run with Lemo-Opuscar venv Python:
  C:/Users/erebs/lemo-opuscar/.venv/Scripts/python.exe motion-and-time/mix.py
"""
import os
import sys
import json
import numpy as np
import soundfile as sf
import soxr

HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB', r'C:\Users\erebs\lemo-opuscar')
sys.path.insert(0, LIB)
sys.path.insert(0, os.path.join(LIB, 'core', 'audio'))

import sampler as S
import sfx
from sfx import SR, bp, lp, hp, norm, add, compress, limit

rng = np.random.default_rng(13)
S.seed(13)

ev_data = json.load(open(os.path.join(HERE, 'events.json'), encoding='utf-8'))
DUR = float(ev_data['dur'])
N = int(round((DUR + 0.5) * SR))

def nz(d): return rng.standard_normal(max(1, int(round(d * SR))))
def tt(d): return np.arange(max(1, int(round(d * SR)))) / SR
def ex(d, tau): return np.exp(-tt(d) / tau)
def fit(x, d):
    n = max(1, int(round(d * SR)))
    return np.pad(x, (0, max(0, n - len(x))))[:n]

# =====================================================================
# 1. ORIGINAL SCORE (120 BPM, 1 bar = 2.0 s = 1 pendulum oscillation)
#    D minor (Acts I & II) -> D major (Act III Climax & Verdict)
# =====================================================================
def build_score():
    ev = []
    B = 0.5  # 1 beat = 0.5 s

    def n(t, inst, pitch, dur, vel=0.65, pan=0.0, **kw):
        if kw:
            ev.append(dict(t=t, inst=inst, pitch=pitch, dur=dur, vel=vel, pan=pan, **kw))
        else:
            ev.append((t, inst, pitch, dur, vel, pan))

    # --- ACT I: BLUEPRINT PENDULUM (0.5 - 14.8 s, Bars 1-7) ---
    # Harpsichord clockwork invention (eighth notes in D minor)
    prog_act1 = [
        ('D4', 'A4', 'F4', 'A4', 'D4', 'A4', 'E4', 'A4', 'D3', 'A2'),  # Bar 1 (0.5-2.0 partial)
        ('D4', 'F4', 'A4', 'F4', 'E4', 'G4', 'A4', 'G4', 'D3', 'A2'),  # Bar 2
        ('Bb3', 'D4', 'F4', 'D4', 'C4', 'E4', 'G4', 'E4', 'Bb2', 'C3'),# Bar 3
        ('D4', 'A4', 'F4', 'A4', 'E4', 'A4', 'G4', 'E4', 'D3', 'A2'),  # Bar 4
        ('F4', 'A4', 'C5', 'A4', 'G4', 'Bb4', 'D5', 'Bb4', 'F3', 'G2'),# Bar 5
        ('A4', 'E4', 'C#5', 'A4', 'A4', 'G4', 'F4', 'E4', 'A2', 'A2'), # Bar 6
        ('D4', 'F4', 'A4', 'D5', 'A4', 'F4', 'E4', 'D4', 'D3', 'A2'),  # Bar 7 -> ritard into Silence 1
    ]
    for bar_i, row in enumerate(prog_act1):
        t0 = bar_i * 2.0
        for step in range(8):
            ts = t0 + step * 0.25
            if ts < 0.50 or ts >= 14.70:
                continue
            vel = 0.56 if step % 2 == 0 else 0.42
            if bar_i == 6 and step >= 5:
                vel *= 0.72
            n(ts, 'harpsichord', row[step], 0.22, vel, -0.22)
        # Bassoon staccato enters Bar 2 beat 1 (pendulum release!)
        if bar_i >= 1 and t0 < 14.4:
            n(t0 + 0.0, 'bassoon_stac', row[8], 0.35, 0.62, -0.35)
            if t0 + 1.0 < 14.4:
                n(t0 + 1.0, 'bassoon_stac', row[9], 0.35, 0.56, -0.35)
        # Violins spiccato counterpoint on Bars 4-6
        if 3 <= bar_i <= 5:
            for k in (0, 2, 4, 6):
                p = ['A4', 'F4', 'G4', 'E4'][k // 2] if bar_i != 4 else ['C5', 'A4', 'D5', 'Bb4'][k // 2]
                n(t0 + k * 0.25, 'violins_spic', p, 0.20, 0.46, 0.32)
        # Glockenspiel crystalline ticks at pendulum extremes A (beat 2) & B (beat 4)
        if 1 <= bar_i <= 6:
            n(t0 + 0.5, 'glockenspiel', 'A5', 0.9, 0.32, 0.38)
            if t0 + 1.5 < 14.6:
                n(t0 + 1.5, 'glockenspiel', 'D6', 0.9, 0.28, -0.38)

    # --- SILENCE 1: 14.8 - 16.0 s (clean breath before Cutaway Turn!) ---

    # --- ACT II: LINE-ART CUTAWAY (16.0 - 35.8 s, Bars 9-18) ---
    # Hard vibraphone pulses locked to 12-tooth escapement + contrabass pizzicato + glockenspiel
    cut_chords = [
        ('D4', 'A4', 'F5', 'D2', 'A2'),   # Bar 9  (16-18)
        ('D4', 'A4', 'E5', 'D2', 'A2'),   # Bar 10 (18-20)
        ('Bb3', 'F4', 'D5', 'Bb1', 'F2'), # Bar 11 (20-22)
        ('C4', 'G4', 'E5', 'C2', 'G2'),   # Bar 12 (22-24) time ruler
        ('D4', 'A4', 'F5', 'D2', 'A2'),   # Bar 13 (24-26) pan to speedometer
        ('F4', 'C5', 'A5', 'F2', 'C3'),   # Bar 14 (26-28) speed = d/t
        ('G4', 'D5', 'Bb5', 'G2', 'D3'),  # Bar 15 (28-30) needle hits 72 km/h
        ('A4', 'E5', 'C#5', 'A2', 'E3'),  # Bar 16 (30-32) magnifier opens!
        ('D4', 'A4', 'F5', 'D2', 'A2'),   # Bar 17 (32-34) odometer rolls 8->9
        ('A3', 'E4', 'A4', 'A1', 'E2'),   # Bar 18 (34-36) transition back
    ]
    for i, (c1, c2, c3, b1, b2) in enumerate(cut_chords):
        t0 = 16.0 + i * 2.0
        # Vibraphone hard mallets pulsing on every 0.5 s escapement beat + subtle 8th off-beat
        pat = [c1, c2, c3, c2, c1, c3, c2, c1]
        for step in range(8):
            ts = t0 + step * 0.25
            if ts >= 35.8:
                break
            vel = 0.54 if step % 2 == 0 else 0.34
            n(ts, 'vibraphone_hard', pat[step], 0.35, vel, -0.18 if step % 2 == 0 else 0.22)
        # Contrabass pizzicato walking clean on beats 1 & 3
        n(t0 + 0.0, 'contrabass_pizz', b1, 0.75, 0.66, -0.15)
        if t0 + 1.0 < 35.6:
            n(t0 + 1.0, 'contrabass_pizz', b2, 0.75, 0.60, -0.15)
        # Delicate glockenspiel accent on downbeat of bars 12, 14, 16
        if i in (3, 5, 7):
            n(t0 + 0.0, 'glockenspiel', c3, 1.4, 0.34, 0.35)

    # Harp arpeggio sweep when 2.4x magnifier opens at 30.8 s
    for k, p in enumerate(['A4', 'C#5', 'E5', 'A5', 'D6']):
        n(30.80 + k * 0.075, 'harp', p, 1.8, 0.56, -0.25 + k * 0.14)

    # --- ACT IIIa: BLUEPRINT GRAPH UNIFORM LINE (36.0 - 42.0 s, Bars 19-21) ---
    graph_bars = [
        ('D4', 'F4', 'A4', 'D5', 'A4', 'F4', 'E4', 'F4', 'D3', 'A2'),
        ('G4', 'Bb4', 'D5', 'Bb4', 'A4', 'G4', 'F4', 'E4', 'G2', 'A2'),
        ('D4', 'F4', 'A4', 'D5', 'C5', 'A4', 'G4', 'F4', 'D3', 'D2'),
    ]
    for bi, row in enumerate(graph_bars):
        t0 = 36.0 + bi * 2.0
        for step in range(8):
            ts = t0 + step * 0.25
            if ts >= 41.95:
                break
            n(ts, 'harpsichord', row[step], 0.24, 0.55 if step % 2 == 0 else 0.40, -0.2)
        n(t0, 'bassoon_stac', row[8], 0.38, 0.60, -0.3)
        n(t0 + 1.0, 'bassoon_stac', row[9], 0.38, 0.55, -0.3)
        n(t0, 'harp', row[0], 1.6, 0.48, 0.28)

    # --- SILENCE 2: AT REST FLAT PLATEAU (42.0 - 44.4 s) ---
    # Lone ethereal bowed vibraphone harmonic (quiet stillness while speed = 0)
    n(42.05, 'vibraphone_bowed', 'D5', 2.25, 0.34, 0.0, attack=0.35, release=0.45)

    # --- ACT IIIb: D-MAJOR CLIMAX — ALL MOTION CURVES COMPARED (44.5 - 49.5 s) ---
    # Both Blueprint (harpsichord + violins_spic + bassoon) AND Cutaway (vibraphone + glockenspiel + harp) unite!
    climax = [
        ('D4', 'F#4', 'A4', 'D5', 'F#5', 'D5', 'A4', 'F#4', 'D3', 'A2'), # 44.5-46.5
        ('G4', 'B4', 'D5', 'G5', 'F#5', 'D5', 'B4', 'G4', 'G2', 'D3'),   # 46.5-48.5
        ('A4', 'C#5', 'E5', 'A5', 'G5', 'E5', 'C#5', 'A4', 'A2', 'E2'),  # 48.5-50.5
    ]
    for ci, row in enumerate(climax):
        t0 = 44.5 + ci * 2.0
        for step in range(8):
            ts = t0 + step * 0.25
            if ts >= 50.0:
                break
            n(ts, 'harpsichord', row[step], 0.25, 0.60, -0.25)
            if step % 2 == 0:
                n(ts, 'vibraphone_hard', row[step], 0.42, 0.50, 0.25)
                n(ts, 'violins_spic', row[(step + 2) % 8], 0.22, 0.50, 0.35)
        n(t0, 'bassoon_stac', row[8], 0.40, 0.64, -0.3)
        if t0 + 1.0 < 50.0:
            n(t0 + 1.0, 'bassoon_stac', row[9], 0.40, 0.58, -0.3)
        n(t0, 'glockenspiel', row[3], 1.2, 0.38, 0.3)

    # --- FINALE & VERDICT STAMP (50.0 - 56.0 s, VOICELESS!) ---
    # Broad augmentation cadence: G (50.0) -> A7 (51.0) -> D MAJOR RESOLUTION ON STAMP (52.0 s!)
    for p, pan in [('G3', -0.3), ('B4', 0.1), ('D5', 0.3)]:
        n(50.0, 'harp', p, 1.8, 0.56, pan)
    n(50.0, 'harpsichord', 'G4', 0.85, 0.56, -0.2)
    n(50.0, 'contrabass_pizz', 'G2', 1.0, 0.64, -0.1)

    for p, pan in [('A3', -0.3), ('C#5', 0.1), ('E5', 0.3)]:
        n(51.0, 'harp', p, 1.6, 0.58, pan)
    n(51.0, 'harpsichord', 'A4', 0.85, 0.58, -0.2)
    n(51.0, 'contrabass_pizz', 'A2', 1.0, 0.66, -0.1)

    # 52.0 s: RED STAMP LANDS — glorious D-major cadence!
    for k, p in enumerate(['D3', 'A3', 'D4', 'F#4', 'A4', 'D5', 'F#5']):
        n(52.00 + k * 0.045, 'harp', p, 3.4, 0.64, -0.35 + k * 0.11)
    for p in ['D4', 'F#4', 'A4', 'D5']:
        n(52.00, 'harpsichord', p, 2.8, 0.64, -0.15)
    n(52.00, 'contrabass_pizz', 'D2', 2.4, 0.72, 0.0)
    n(52.00, 'vibraphone_bowed', 'D5', 3.4, 0.42, 0.1, attack=0.15, release=0.8)
    n(52.05, 'glockenspiel', 'D6', 3.5, 0.52, 0.25)
    # Final delicate echo note on pen-cap click (53.5 s)
    n(53.50, 'glockenspiel', 'A5', 2.2, 0.32, -0.2)

    score = S.render(ev, dur=DUR + 0.5, master=False)
    score = S.room(score, size=0.38, mix=0.16, damp=0.55)
    return score

# =====================================================================
# 2. PROCEDURAL FOLEY (from events.json via core/audio/sfx.py)
# =====================================================================
def pen(d, v=1.0):
    d = max(d, 0.06)
    x = bp(nz(d), 1800, 6200, 2)
    grain = np.clip(lp(rng.standard_normal(len(x)), 55) * 5 + 1, 0.25, 2.0)
    e = np.minimum(1, tt(d) / 0.018) * np.minimum(1, (d - tt(d)) / 0.03)
    return norm(x * grain * e) * 0.42 * v

def letter(d, v=1.0):
    out = np.zeros(int(d * SR) + SR // 10)
    p = 0.0
    while p < d:
        L = rng.uniform(0.045, 0.10)
        s = pen(L, rng.uniform(0.55, 1.0))
        i = int(p * SR)
        out[i:i + len(s)] += s[:len(out) - i]
        p += L + rng.uniform(0.025, 0.065)
    return out * v

def hatchs(d, v=1.0):
    out = np.zeros(int(d * SR) + SR // 10)
    p = 0.0
    while p < d:
        s = pen(0.048, rng.uniform(0.6, 1.0))
        i = int(p * SR)
        out[i:i + len(s)] += s[:len(out) - i]
        p += 1.0 / 13.0
    return out * v

def compass(d, v=1.0):
    x = pen(d, 0.75)
    q = tt(d)
    sq = np.sin(2 * np.pi * (2500 + 70 * np.sin(2 * np.pi * 5 * q)) * q) * 0.04 * np.sin(np.pi * q / d)
    return (x + sq[:len(x)]) * v

def slide(d, v=1.0, f=850):
    q = tt(d)
    x = lp(nz(d), f) * (1 + 0.25 * np.sin(2 * np.pi * 28 * q))
    e = np.sin(np.pi * np.minimum(1, q / d)) ** 0.75
    return norm(x * e) * 0.42 * v

def slap():
    d = 0.38
    x = fit(sfx.thump(1.0, 92) * 0.85, d)
    c = hp(nz(d), 1400) * ex(d, 0.012)
    return norm(x + c * 0.75) * 0.8

def brass_click(v=1.0, p=1.0):
    d = 0.085
    q = tt(d)
    x = hp(nz(d), 2800) * ex(d, 0.0014) + sum(
        a * np.sin(2 * np.pi * f * p * q + rng.random() * 6) * ex(d, tau)
        for f, a, tau in [(3100, 0.55, 0.014), (5100, 0.38, 0.009), (1650, 0.28, 0.018)]
    )
    return norm(x) * v

def escapement_tick(v=1.0, p=1.0):
    d = 0.065
    q = tt(d)
    body = np.sin(2 * np.pi * 1150 * p * q) * ex(d, 0.006) * 0.55
    crisp = bp(nz(d), 2200, 5800, 2) * ex(d, 0.003) * 0.65
    ring = np.sin(2 * np.pi * 3900 * p * q) * ex(d, 0.011) * 0.35
    return norm(body + crisp + ring) * 0.72 * v

def pendulum_pass(v=1.0):
    d = 0.34
    q = tt(d)
    e = np.sin(np.pi * q / d) ** 2
    return norm(lp(nz(d), 900) * e) * 0.22 * v

def section_sweep(d, v=1.0):
    q = tt(d)
    # Narrow swept noise band + faint drafting-blade zing (low-passed so voice stays crystal clear)
    f_sweep = 400 + 1800 * (q / d)
    phase = 2 * np.pi * np.cumsum(f_sweep) / SR
    tone = np.sin(phase) * 0.14
    air = bp(nz(d), 600, 2400, 2) * np.sin(np.pi * q / d) ** 1.4
    return norm(air + tone) * 0.55 * v

def ratchet(d, v=1.0):
    out = np.zeros(int(d * SR) + SR // 10)
    n_ticks = max(4, int(d * 18))
    for k in range(n_ticks):
        i = int((k / n_ticks) * d * SR)
        s = brass_click(0.65, 1.2 + k * 0.03)
        out[i:i + len(s)] += s[:len(out) - i]
    return norm(out) * 0.52 * v

def accent_rise(d, v=1.0):
    q = tt(d)
    f = 440 * (2 ** (0.55 * (q / d)))
    ph = 2 * np.pi * np.cumsum(f) / SR
    e = np.sin(np.pi * np.minimum(1, q / d)) ** 0.8
    x = (np.sin(ph) * 0.7 + np.sin(2 * ph) * 0.25) * e
    return norm(x) * 0.30 * v

def magnifier_pop(v=1.0):
    d = 0.28
    q = tt(d)
    x = np.sin(2 * np.pi * 1760 * q) * ex(d, 0.045) * 0.6 + np.sin(2 * np.pi * 2640 * q) * ex(d, 0.03) * 0.4 + hp(nz(d), 2400) * ex(d, 0.004) * 0.4
    return norm(x) * 0.58 * v

def odometer_click(v=1.0):
    d = 0.055
    q = tt(d)
    x = np.sin(2 * np.pi * 780 * q) * ex(d, 0.006) * 0.6 + bp(nz(d), 1400, 4200, 2) * ex(d, 0.004) * 0.5
    return norm(x) * 0.52 * v

def paper_lift(d, v=1.0):
    q = tt(d)
    x = bp(nz(d), 800, 3200, 2) * np.sin(np.pi * q / d) ** 1.1
    return norm(x) * 0.44 * v

def brake_click(v=1.0):
    d = 0.14
    x = fit(sfx.thump(0.7, 130), d) * 0.6 + fit(brass_click(0.8, 0.85), d)
    return norm(x) * 0.65 * v

def rubberstamp():
    d = 0.48
    x = fit(sfx.thump(1.0, 62), d) + hp(nz(d), 900) * ex(d, 0.011) * 0.65 + lp(nz(d), 1400) * ex(d, 0.04) * 0.35
    return norm(x) * 0.95

def cap_click():
    d = 0.06
    q = tt(d)
    return norm(hp(nz(d), 2200) * ex(d, 0.003) + np.sin(2 * np.pi * 2500 * q) * ex(d, 0.01) * 0.55) * 0.68

def build_foley():
    FX = np.zeros((N, 2), np.float32)
    # Subtle room tone bed (-46 dBFS), fades out smoothly at end
    bed = norm(lp(sfx.brown(DUR + 0.5), 340)) * 0.012
    env_bed = np.ones(len(bed))
    fade_n = int(1.5 * SR)
    env_bed[-fade_n:] = np.linspace(1.0, 0.0, fade_n)
    add(FX, bed * env_bed, 0.0, 1.0, 0.0)

    for e in ev_data['ev']:
        t = e['t']
        ty = e['type']
        v = e.get('v', 1.0)
        d = e.get('d', 0.5)
        pan = e.get('pan', 0.0)
        p = e.get('p', 1.0)
        if ty == 'slap': add(FX, slap(), t, 0.72 * v, pan)
        elif ty == 'tsquare': add(FX, slide(d, v), t, 0.55, pan)
        elif ty == 'pen': add(FX, pen(d, v), t, 0.45, pan)
        elif ty == 'letter': add(FX, letter(d, v), t, 0.42, pan)
        elif ty == 'hatch': add(FX, hatchs(d, v), t, 0.40, pan)
        elif ty == 'compass': add(FX, compass(d, v), t, 0.45, pan)
        elif ty == 'brass': add(FX, brass_click(v, p), t, 0.62, pan)
        elif ty == 'tick': add(FX, escapement_tick(v, 1.15), t, 0.42, pan)
        elif ty == 'pendulum_pass': add(FX, pendulum_pass(v), t, 0.48, pan)
        elif ty == 'section_sweep': add(FX, section_sweep(d, v), t, 0.65, pan)
        elif ty == 'escapement_tick': add(FX, escapement_tick(v, p), t, 0.52, pan)
        elif ty == 'ratchet': add(FX, ratchet(d, v), t, 0.55, pan)
        elif ty == 'cutaway_whoosh': add(FX, slide(d, v, 1100), t, 0.58, pan)
        elif ty == 'accent_rise': add(FX, accent_rise(d, v), t, 0.46, pan)
        elif ty == 'magnifier_pop': add(FX, magnifier_pop(v), t, 0.60, pan)
        elif ty == 'odometer_click': add(FX, odometer_click(v), t, 0.50, pan)
        elif ty == 'paper_lift': add(FX, paper_lift(d, v), t, 0.62, pan)
        elif ty == 'brake_click': add(FX, brake_click(v), t, 0.62, pan)
        elif ty == 'stamp': add(FX, rubberstamp(), t, 0.92, pan)
        elif ty == 'cap': add(FX, cap_click(), t, 0.65, pan)
    return FX

# =====================================================================
# 3. VOICEOVER + SMOOTH DUCKING + FINAL MASTER WAV
# =====================================================================
VO_STARTS = {
    '01': 0.50,
    '02': 4.00,
    '03': 10.20,
    '04': 16.50,
    '05': 22.00,
    '06': 25.70,
    '07': 31.00,
    '08': 37.10,
    '09': 44.20,
}

def build_voice():
    VO = np.zeros((N, 2), np.float32)
    mask = np.zeros(N, np.float32)
    vdir = os.path.join(HERE, 'voice')
    for lid, t0 in VO_STARTS.items():
        wpath = os.path.join(vdir, f'{lid}.wav')
        y, sr = sf.read(wpath, dtype='float32')
        if y.ndim > 1:
            y = y.mean(axis=1)
        if sr != SR:
            y = soxr.resample(y, sr, SR, quality='HQ')
        # Light high-pass (75 Hz) + clean vocal compression so RMS stays steady
        y = hp(y, 75)
        y = compress(y, thr=0.22, ratio=3.2, att=0.006, rel=0.08)
        # Normalize each line to consistent vocal RMS (-18 dBFS raw -> sits cleanly +10 dB over bed)
        rms = np.sqrt(np.mean(y ** 2) + 1e-12)
        y = y * (0.145 / rms)
        add(VO, y, t0, 1.0, 0.0)
        i0 = max(0, int((t0 - 0.14) * SR))
        i1 = min(N, int((t0 + len(y) / SR + 0.24) * SR))
        mask[i0:i1] = 1.0
    # Smooth look-ahead ducking envelope (low-pass at 4 Hz -> ~80-150 ms smooth ramp)
    duck_env = np.clip(lp(mask, 4.0), 0.0, 1.0)
    return VO, duck_env

def export_srt():
    lines = json.load(open(os.path.join(HERE, 'voice', 'lines.json'), encoding='utf-8'))
    durs = json.load(open(os.path.join(HERE, 'voice', 'dur.json'), encoding='utf-8'))
    cues = []
    # Match exact subtitle holds in timeline.js
    holds = {
        '01': (0.50, 3.85), '02': (4.00, 10.10), '03': (10.20, 15.75),
        '04': (16.50, 21.55), '05': (22.00, 25.30), '06': (25.70, 30.85),
        '07': (31.00, 36.30), '08': (37.10, 42.30), '09': (44.20, 49.30),
    }
    def fmt(sec):
        ms = int(round(sec * 1000))
        h, ms = divmod(ms, 3600000)
        m, ms = divmod(ms, 60000)
        s, ms = divmod(ms, 1000)
        return f'{h:02d}:{m:02d}:{s:02d},{ms:03d}'
    srt_lines = []
    for idx, item in enumerate(lines, 1):
        t0, t1 = holds[item['id']]
        srt_lines.append(f"{idx}\n{fmt(t0)} --> {fmt(t1)}\n{item['sub']}\n")
    srt_path = os.path.join(HERE, 'motion-and-time.srt')
    with open(srt_path, 'w', encoding='utf-8') as f:
        f.write('\n'.join(srt_lines))
    print('wrote', srt_path)

if __name__ == '__main__':
    os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
    print('Rendering original score...')
    MUS = build_score()[:N]
    if len(MUS) < N:
        MUS = np.pad(MUS, ((0, N - len(MUS)), (0, 0)))

    # Normalize score RMS gently so voice (+10 dB) and music sit cleanly together
    mus_rms = np.sqrt(np.mean(MUS ** 2) + 1e-12)
    MUS = MUS * (0.072 / mus_rms)

    print('Synthesizing procedural foley...')
    FX = build_foley()

    print('Mixing voiceover with ducking...')
    VO, duck = build_voice()

    # Duck music to 0.34x and foley to 0.50x while narrator speaks
    m_gain = (1.0 - 0.66 * duck)[:, None]
    f_gain = (1.0 - 0.50 * duck)[:, None]

    MIX = VO + MUS * m_gain + FX * f_gain

    # Trim cleanly to exact film DUR with gentle 0.25 s end fade-out
    N_out = int(round(DUR * SR))
    MIX = MIX[:N_out].astype(np.float32)
    fo = int(0.25 * SR)
    MIX[-fo:] *= np.linspace(1.0, 0.0, fo, dtype=np.float32)[:, None]

    # Soft peak safety limit before loudnorm mastering
    MIX = limit(MIX, ceil=0.92)
    out_wav = os.path.join(HERE, 'out', 'mix.wav')
    sf.write(out_wav, MIX, SR, subtype='PCM_24')
    print(f'wrote {out_wav} ({DUR:.2f}s, peak={np.max(np.abs(MIX)):.3f})')

    export_srt()
    print('--- CREDITS ---')
    for line in S.credits(['harpsichord', 'bassoon_stac', 'violins_spic', 'harp', 'glockenspiel', 'vibraphone_hard', 'vibraphone_bowed', 'contrabass_pizz']):
        print(line)
