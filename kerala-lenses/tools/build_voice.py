"""Render bilingual (English + Malayalam) narration with edge-tts and write js/narration.*.js.

Usage:
  apps/api/.venv/Scripts/python.exe -X utf8 kerala-lenses/tools/build_voice.py
  ... build_voice.py --lang en
  ... build_voice.py --lang ml --only h1,h2
"""
import asyncio
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ONLY = None
LANGS = ["en", "ml"]
if "--only" in sys.argv:
    ONLY = set(sys.argv[sys.argv.index("--only") + 1].split(","))
if "--lang" in sys.argv:
    LANGS = [sys.argv[sys.argv.index("--lang") + 1]]

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

import edge_tts

# MPEG audio bitrate tables (kbps) by (version_group, layer) for Layer III.
_BR_V1_L3 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0]
_BR_V2_L3 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0]
_SR = {3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000]}


def mp3_duration(data: bytes):
    """Estimate duration (seconds) from MP3 frames without external dependencies."""
    i = 0
    if data[:3] == b"ID3":
        size = ((data[6] & 0x7F) << 21) | ((data[7] & 0x7F) << 14) | ((data[8] & 0x7F) << 7) | (data[9] & 0x7F)
        i = 10 + size
    end = len(data)
    if data[-128:-125] == b"TAG":
        end -= 128
    total = 0.0
    frames = 0
    while i + 4 <= end:
        if data[i] != 0xFF or (data[i + 1] & 0xE0) != 0xE0:
            i += 1
            continue
        b1, b2, b3 = data[i + 1], data[i + 2], data[i + 3]
        ver = (b1 >> 3) & 3
        layer = (b1 >> 1) & 3
        br_idx = (b2 >> 4) & 15
        sr_idx = (b2 >> 2) & 3
        pad = (b2 >> 1) & 1
        if ver == 1 or layer != 1 or br_idx in (0, 15) or sr_idx == 3:
            i += 1
            continue
        v1 = ver == 3
        br = (_BR_V1_L3 if v1 else _BR_V2_L3)[br_idx]
        sr = _SR[ver][sr_idx]
        if br == 0 or sr == 0:
            i += 1
            continue
        if v1:
            flen = int(144000 * br / sr) + pad
            spf = 1152
        else:
            flen = int(72000 * br / sr) + pad
            spf = 576
        if flen <= 4:
            i += 1
            continue
        if i + flen > end:
            break
        total += spf / sr
        frames += 1
        i += flen
    return total if frames else 0.0


async def synth(text, voice, rate, sem, attempts=4):
    async with sem:
        for n in range(attempts):
            try:
                kwargs = {"boundary": "WordBoundary"}
                if rate:
                    kwargs["rate"] = rate
                comm = edge_tts.Communicate(text, voice, **kwargs)
                audio = bytearray()
                words = []
                async for ch in comm.stream():
                    if ch["type"] == "audio":
                        audio.extend(ch["data"])
                    elif ch["type"] == "WordBoundary":
                        start = ch["offset"] / 1e7
                        end = (ch["offset"] + ch["duration"]) / 1e7
                        words.append([ch["text"], round(start, 3), round(end, 3)])
                if not audio or not words:
                    raise RuntimeError("empty audio/words")
                dur = mp3_duration(bytes(audio))
                if not dur or dur < 0.5:
                    dur = words[-1][2] + 0.45
                return bytes(audio), words, round(dur, 3)
            except Exception as e:
                if n == attempts - 1:
                    raise
                await asyncio.sleep(1.5 * (n + 1))


async def build_lang(lang):
    cfg_path = os.path.join(HERE, f"narration.{lang}.json")
    cfg = json.load(open(cfg_path, encoding="utf-8"))
    voice = cfg["voice"]
    rate = cfg.get("rate", "")
    out_audio = os.path.join(HERE, "audio", lang)
    os.makedirs(out_audio, exist_ok=True)
    nj = os.path.join(HERE, "js", f"narration.{lang}.js")
    varname = "NARRATION_" + lang.upper()

    # load existing partial output when using --only
    existing = {}
    if ONLY and os.path.exists(nj):
        raw = open(nj, encoding="utf-8").read()
        a = raw.find("{")
        b = raw.rfind("}")
        if a >= 0 and b > a:
            existing = json.loads(raw[a:b + 1])

    todo = [L for L in cfg["lines"] if not ONLY or L["id"] in ONLY]
    sem = asyncio.Semaphore(6)

    async def one(idx, L):
        audio, words, dur = await synth(L["text"], voice, rate, sem)
        fn = L["id"] + ".mp3"
        with open(os.path.join(out_audio, fn), "wb") as f:
            f.write(audio)
        result = {"text": L["text"], "src": f"audio/{lang}/{fn}", "dur": dur, "words": words}
        print(f"[{lang}] {idx:03d}/{len(todo):03d} {L['id']:10s} {dur:6.2f}s  {L['text'][:46]}")
        return L["id"], result

    results = await asyncio.gather(*[one(i + 1, L) for i, L in enumerate(todo)])
    for k, v in results:
        existing[k] = v

    order = [L["id"] for L in cfg["lines"]]
    out = {i: existing[i] for i in order if i in existing}
    with open(nj, "w", encoding="utf-8") as f:
        f.write(f"// Generated by tools/build_voice.py (edge-tts). Do not edit by hand.\nwindow.{varname} = ")
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";\n")
    print(f"wrote {nj} ({len(out)} lines)")


async def main():
    for lang in LANGS:
        await build_lang(lang)


if __name__ == "__main__":
    asyncio.run(main())
