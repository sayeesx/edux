"""Static checker + batch Kokoro/Whisper voice builder for photosynthesis chapters.

Modes:
  python tools/batch_voice.py --check ch01 ch02 ...
    Verifies narration.json, index.html, scenes.js, lesson.js, every say('id'), fb/ok/reply/retry id,
    and every W('id', 'word', nth) BEFORE or AFTER voice rendering!

  python tools/batch_voice.py ch02 ch03 ...
    Loads Kokoro + faster-whisper ONCE in memory and renders audio/*.mp3 + js/narration.js
    for every listed chapter sequentially (fast, low RAM, deterministic).
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIB = os.environ.get("LEMO_OPUSCAR", r"C:/Users/erebs/lemo-opuscar")
TTS_DIR = os.path.join(LIB, "core", "tts")


def clean_word(w: str) -> str:
    return re.sub(r"[^a-z0-9']", "", w.lower())


def check_chapter(ch: str) -> list[str]:
    cdir = os.path.join(ROOT, ch)
    errs = []
    for rel in ("index.html", "narration.json", os.path.join("js", "scenes.js"), os.path.join("js", "lesson.js")):
        if not os.path.exists(os.path.join(cdir, rel)):
            errs.append(f"{ch}: missing {rel}")
    if errs:
        return errs

    cfg = json.load(open(os.path.join(cdir, "narration.json"), encoding="utf-8"))
    lines = {}
    for L in cfg.get("lines", []):
        lid = L["id"]
        if lid in lines:
            errs.append(f"{ch}: duplicate line id '{lid}'")
        lines[lid] = L["text"]

    if "reveal" not in lines:
        errs.append(f"{ch}: missing 'reveal' line in narration.json")

    lesson_src = open(os.path.join(cdir, "js", "lesson.js"), encoding="utf-8").read()

    # Check say('id')
    for m in re.finditer(r"""\bsay\(\s*['"]([a-zA-Z0-9_-]+)['"]""", lesson_src):
        lid = m.group(1)
        if lid not in lines:
            errs.append(f"{ch}: say('{lid}') not in narration.json")

    # Check reply/ok/fb/retry: 'id'
    for m in re.finditer(r"""\b(?:reply|ok|fb|retry|reveal)\s*:\s*['"]([a-zA-Z0-9_-]+)['"]""", lesson_src):
        lid = m.group(1)
        if lid not in lines:
            errs.append(f"{ch}: feedback id '{lid}' not in narration.json")

    # Check W('id', 'word', nth?)
    for m in re.finditer(r"""\bW\(\s*['"]([a-zA-Z0-9_-]+)['"]\s*,\s*['"]([^'"]+)['"](?:\s*,\s*(\d+))?\s*\)""", lesson_src):
        lid, word, nth_s = m.group(1), m.group(2), m.group(3)
        nth = int(nth_s) if nth_s else 1
        if lid not in lines:
            errs.append(f"{ch}: W('{lid}', '{word}') -> line id missing")
            continue
        tokens = [clean_word(t) for t in lines[lid].split()]
        count = sum(1 for t in tokens if t == word)
        if count < nth:
            errs.append(f"{ch}: W('{lid}', '{word}', {nth}) not matched in: {lines[lid]!r} (tokens={tokens})")

    return errs


def syllables(w):
    w = re.sub(r"[^a-z]", "", w.lower())
    if not w:
        return 1
    n = len(re.findall(r"[aeiouy]+", w))
    if w.endswith("e") and n > 1:
        n -= 1
    return max(1, n)


def estimate(words, dur):
    weights = []
    for w in words:
        pause = 2.2 if w[-1] in ".?!" else 1.2 if w[-1] in ",;:" else 0
        weights.append((syllables(w) + 0.6, pause))
    total = sum(a + b for a, b in weights)
    t, out = 0.0, []
    for w, (a, b) in zip(words, weights):
        s = t
        t += a / total * dur
        out.append([w, round(s, 3), round(t, 3)])
        t += b / total * dur
    return out


def build_chapters(chapters: list[str]):
    all_errs = []
    for ch in chapters:
        all_errs.extend(check_chapter(ch))
    if all_errs:
        print("STATIC CHECK ERRORS:\n" + "\n".join(all_errs), file=sys.stderr)
        sys.exit(1)

    import numpy as np
    import soundfile as sf

    try:
        import espeakng_loader
        d = os.path.realpath(espeakng_loader.get_data_path())
        if len(d.encode()) >= 160:
            short = os.path.realpath(os.path.join(os.path.expanduser("~"), ".cache", "lemo-opuscar", "espeak-ng-data"))
            if os.path.isdir(short):
                espeakng_loader.get_data_path = lambda: short
    except Exception:
        pass

    from kokoro_onnx import Kokoro
    k = Kokoro(os.path.join(TTS_DIR, "kokoro-v1.0.onnx"), os.path.join(TTS_DIR, "voices-v1.0.bin"))

    try:
        from faster_whisper import WhisperModel
        asr = WhisperModel("base.en", device="cpu", compute_type="int8")
    except Exception as e:
        print("faster-whisper unavailable, estimating word timings:", e)
        asr = None

    def aligned(words, wav_path, dur):
        if asr is None:
            return estimate(words, dur)
        segs, _ = asr.transcribe(wav_path, word_timestamps=True, language="en", beam_size=1)
        got = [w for s in segs for w in (s.words or [])]
        if len(got) != len(words):
            return estimate(words, dur)
        return [[w, round(g.start, 3), round(g.end, 3)] for w, g in zip(words, got)]

    for ch in chapters:
        cdir = os.path.join(ROOT, ch)
        out_audio = os.path.join(cdir, "audio")
        os.makedirs(out_audio, exist_ok=True)
        cfg = json.load(open(os.path.join(cdir, "narration.json"), encoding="utf-8"))
        nj = os.path.join(cdir, "js", "narration.js")

        existing = {}
        if os.path.exists(nj):
            try:
                raw = open(nj, encoding="utf-8").read()
                existing = json.loads(raw[raw.index("{"): raw.rindex("}") + 1])
            except Exception:
                existing = {}

        result = {}
        rendered = 0
        for L in cfg["lines"]:
            lid = L["id"]
            mp3_path = os.path.join(out_audio, f"{lid}.mp3")
            prev = existing.get(lid)
            if prev and prev.get("text") == L["text"] and os.path.exists(mp3_path):
                result[lid] = prev
                continue
            a, sr = k.create(
                L["text"],
                voice=L.get("voice", cfg.get("voice", "af_heart")),
                speed=L.get("speed", cfg.get("speed", 0.92)),
                lang=L.get("lang", cfg.get("lang", "en-us")),
            )
            nz = np.where(np.abs(a) > np.abs(a).max() * 0.02)[0]
            a = a[max(0, nz[0] - int(0.03 * sr)): nz[-1] + int(0.12 * sr)]
            a = (a / max(1e-6, np.abs(a).max()) * 0.89).astype(np.float32)
            tmp = os.path.join(out_audio, f"{lid}.wav")
            sf.write(tmp, a, sr)
            dur = round(len(a) / sr, 3)
            words = L["text"].split()
            timings = aligned(words, tmp, dur)
            sf.write(mp3_path, a, sr, format="MP3")
            os.remove(tmp)
            result[lid] = {"text": L["text"], "src": f"audio/{lid}.mp3", "dur": dur, "words": timings}
            rendered += 1

        with open(nj, "w", encoding="utf-8") as f:
            f.write("// Generated by tools/batch_voice.py. Do not edit by hand.\nwindow.NARRATION = ")
            json.dump(result, f, ensure_ascii=False, separators=(",", ":"))
            f.write(";\n")
        print(f"[{ch}] ready: {len(result)} lines ({rendered} newly rendered)")


if __name__ == "__main__":
    args = sys.argv[1:]
    if not args:
        print(__doc__)
        sys.exit(2)
    if args[0] == "--check":
        errs = []
        for c in args[1:]:
            e = check_chapter(c)
            if e:
                errs.extend(e)
            else:
                print(f"[{c}] static check OK")
        if errs:
            print("\n".join(errs), file=sys.stderr)
            sys.exit(1)
    else:
        build_chapters(args)
