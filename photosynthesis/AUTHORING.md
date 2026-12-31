# EduX Interactive HTML-as-Video Authoring Guide (Photosynthesis 11.1–11.10)

Every chapter `chXX/` (`ch01` through `ch10`) lives inside `c:\Users\erebs\Desktop\Projects\edux\photosynthesis\chXX\` and shares `../shared/css/course.css`, `../shared/js/gsap.min.js`, `../shared/js/kit.js`, and `../shared/js/player.js`.

## 1. Required files in `chXX/`
1. `index.html` — Exact copy of `../ch01/index.html` (do not change script load order).
2. `narration.json` — Teacher Ms. Asha's voiceover script (`"voice": "af_heart", "speed": 0.92, "lang": "en-us", "lines": [{"id": "...", "text": "..."}, ...]`).
   - Keep to ~38–52 lines total (~3.5–4.5 min of spoken teaching, ~6–8 min with interactive stops).
   - Write like a real, warm, razor-clear science teacher speaking aloud — short sentences, concrete analogies, zero AI buzzwords, zero emojis, zero exclamation spam.
   - Spell out chemical formulas phonetically in `narration.json` when needed so Kokoro pronounces them naturally (e.g., `"C O 2"`, `"A T P"`, `"N A D P H"`, `"RuBisCO"`, `"three P G A"`, `"R u B P"`, `"P six eighty"`, `"P seven hundred"`, `"H two S"`), while writing proper symbols (`CO₂`, `H₂O`, `NADPH`, `3-PGA`) in visual SVG/HTML text!
   - Always include `{"id": "reveal", "text": "Let me show you the answer, and then we'll keep going."}`.
3. `js/scenes.js` — Defines custom SVG scenes (`1600 x 900` stage), state object `S`, `render()` function, and `window.Scenes = { S, render, refs, ... }`.
   - Everything animated by GSAP or learner drags/sliders must either mutate numbers on `S` (applied inside `render()`) or tween SVG attributes/opacity directly via `tl`.
   - Never use `Date.now()`, `setInterval`, or `Math.random()` (use `Kit.rng(seed)`).
4. `js/lesson.js` — Calls `const B = Kit.lesson({ id, title, crumb, kicker, intro, teacher: 'Ms. Asha', nextTitle, nextHref, nextLessonId })`, builds 5–7 chapters with `say()`, `W()`, `draw()`, `erase()`, `scene()`, `note()`, interactive gates, and ends with `B.endGate(...)` and `B.finish()`.

## 2. Kit API (`window.Kit`)
- **Stage & SVG:** `Kit.svg` (`1600x900`), `Kit.el(tag, attrs, parent)`, `Kit.text(parent, x, y, str, attrs)`, `Kit.addDefs(svgDefsHtml)`, `Kit.scene(id, { bg: 'board' | 'url(#...)' | '#hex', visible: true|false })`, `Kit.rng(seed)`, `Kit.clamp(v, a, b)`, `Kit.lerp(a, b, t)`, `Kit.lerpColor('#aabbcc', '#ddeeff', t)`.
- **Palette `Kit.C`:** `chalk: '#F2EFE4'`, `yellow: '#F2C14E'`, `green: '#93D08C'`, `blue: '#86BFEA'`, `pink: '#F2A0A6'`, `orange: '#F0A35E'`, `board: '#1E3A2F'`, `ink: '#1E2430'`.
- **Chalk layer `Kit.A`:**
  - `A.text(x, y, str, { size: 34, color, anchor: 'start'|'middle'|'end' })`
  - `A.lines(x, y, ['line 1', 'line 2'], { size, lh, color, anchor })`
  - `A.arrow(x1, y1, x2, y2, bend = 0.18, color, width)`
  - `A.line(x1, y1, x2, y2, color, width)`
  - `A.path(d, color, width)`
  - `A.circle(cx, cy, rx, ry, color, width)`
  - `A.box(x, y, w, h, color, strokeWidth)`
  - `A.bracket(x1, x2, y, color)`
  - `A.cross(cx, cy, size, color)` / `A.tick(cx, cy, size, color)` / `A.dashedCircle(cx, cy, r, color)`
- **Pointers:**
  - `const off = Kit.drag(svgTarget, (pt, phase) => { ... }, (pt) => { ... })` — always register `ctx.onClose(off)`.
  - `const off = Kit.tap(svgTarget, (pt, event) => { ... })` — always register `ctx.onClose(off)`.
- **Lesson builder `B = Kit.lesson(meta)`:**
  - `B.chapter(title, subtitle)`
  - `B.say(lineId, (t, dur) => { ... }, pad = 0.55)`
  - `B.W(lineId, word, nth = 1)` — **CRITICAL:** `word` must be lowercase alphanumeric/apostrophe only (`w.toLowerCase().replace(/[^a-z0-9']/g, '') === word`) and MUST appear in `narration.json` for `lineId`!
  - `B.draw(chalkElements, atTime, dur = 0.55, gap)` / `B.erase(chalkElements, atTime)`
  - `B.scene(fromGroup, toGroup, atTime, dur = 0.9)`
  - `B.show(svgEls, atTime, dur)` / `B.hide(svgEls, atTime, dur)`
  - `B.note('One crisp takeaway sentence for the student notebook.')` (4–5 notes per lesson)
  - Gates:
    - `B.pollGate({ id, kicker, prompt, options: [{ key, label, reply: 'line_id' }], next })`
    - `B.mcqGate({ id, kicker, prompt, quote?, extra?, layout?, cls?: 'center'|'right'|'left', options: [{ label, img?, correct?: true, fb?: 'wrong_hint_line_id' }], ok: 'ok_line_id', next })`
    - `B.orderGate({ id, kicker, prompt, firstLabel, lastLabel, items: [{ label, html }], shuffle: [...], ok: 'line_id', retry: 'line_id', next })`
    - `B.sortGate({ id, kicker, prompt, bins: [{ key, label }], items: [{ label, html?, bin, fb: 'wrong_line_id' }], ok: 'ok_line_id', next })`
    - `B.gate({ id, label, open(ctx) { const chip = ctx.panel('...', 'chip'); ... ctx.record(id, { correct: true, attempts }); ctx.continueBtn(chip); } })`
    - `B.endGate({ title, mission })`
  - `B.finish()`

## 3. Layout & Quality Rules (Zero Overlap!)
- Stage coordinates are `1600 x 900`.
- Keep important diagrams and chalk labels between `y = 80` and `y = 740` so the bottom caption box (`y = 770..872`) never covers key labels during narration.
- When using a `'chip'` gate (`top-left: x = 48..880, y = 48..150`), do NOT leave chalk text in `x < 900, y < 165`.
- When using `'right'` panel (`x = 992..1552`), keep stage visuals on the left (`x = 80..940`). When using `'left'` panel (`x = 48..648`), keep stage visuals on the right (`x = 680..1540`).
- Every lesson MUST include:
  1. An opening teacher hook + curiosity `pollGate` ("What do you think before I explain?").
  2. At least **one live hands-on SVG lab** (`B.gate` with `Kit.drag`, `Kit.tap`, or interactive slider/toggle inside a `'chip'`/`'bottom'` panel that drives `S` live on the 1600×900 stage!) plus a `sortGate` or `orderGate`.
  3. Misconception-specific spoken hints on wrong answers (never generic "Wrong, try again").
  4. 2–3 NCERT-grounded check questions (`mcqGate`) near the end + `endGate`.
