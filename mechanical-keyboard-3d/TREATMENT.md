# Lemo-Opuscar Treatment — How Mechanical Keyboards Work (3D & Miniature)

**Medium:** Real-time interactive Three.js WebGL + native 2D Canvas HUD (`1920×1080` dual-layer stage synced to EduX `SceneLessonPlayer` play/pause/scrub clock `t`, plus 5 interactive Three.js 3D miniature labs).  
**Primary Lemo-Opuscar Category:** **3D & Miniature** — synthesizing four authentic library styles across the 5 modules:
1. **Glass Product Render** (`glass-product`): dark-field studio, strip-light PMREM reflections, transmissive polycarbonate housing (`MeshPhysicalMaterial`), internal gold contact leaves, helical coil spring, RGB comet light guide, caustic floor rings, and beat-aligned explode → hover → snap shut.
2. **Brick Toy** (`brick-toy`): glossy ABS beveled switches with clearcoat (`0.85`), 12 fps stop-motion keycap snaps with overshoot arcs, warm daylight studio softboxes on a miniature oak desk, and crisp contact shadows.
3. **Tilt-Shift Miniature** (`tilt-shift`): high-angle 48° miniature full-keyboard city grid with custom GLSL screen-space tilt-shift blur band shader, saturated keycap district paints, and time-lapse electrical matrix scan pulses.
4. **Memphis Diorama** (`memphis-diorama`): warm paper `#FFFCF6` stage, deep-indigo `#25214A` ink contours, 3-tone hard shading, cool purple halftone-dotted shadows, section-hatched cutaway edges, and pop-out callouts for the 7-layer acoustic stack & stabilizers.

---

## 1. Three Candidate Structures

1. **Candidate A — Single Chronological Keypress Journey (0 ms → 5 ms):** One slow-motion finger press pushes a single transparent key down over 5 lessons, pausing inside each component in order. *Weakness:* feels static between layers and hides how 104 keys share 21 matrix wires or why sound profiles change across the whole board.
2. **Candidate B — Historical Timeline (Typewriter → Buckling Spring → Cherry MX → Hall Effect):** Treats mechanical keyboards as a museum parade. *Weakness:* delays explaining how today's actual MX-style mechanical switch, diode matrix, acoustic stack, and USB HID firmware work until late in the course.
3. **Candidate C (CHOSEN) — Inside-Out Scale Escalation Across Four 3D & Miniature Lenses:** Start **inside 1 switch** (Glass Product Render dark studio), compare **3 switch personalities** on a sunny desk (Brick Toy 12 fps snap blocks), zoom out to **104 switches as a tiny city grid** (Tilt-Shift Miniature scan pulses & ghosting), slice the **7-layer sandwich open** (Memphis Diorama acoustic cutaway), and end at **microsecond signal speed** (`chatter → debounce → 0x04 HID packet` from copper leaf to screen).

**Why Candidate C wins:** Every lesson naturally earns its own Lemo-Opuscar 3D & Miniature visual grammar — scale, lens, lighting, material, and motion all escalate alongside the learner's mental model from 4 mm travel inside one crystal-clear switch up to a full desktop keyboard outputting keystrokes in 1 millisecond.

---

## 2. Logline & Arc
- **Logline:** Watch a single miniature plastic cross-stem travel 4 millimetres in 3D macro — triggering gold contacts, dodging matrix ghosting, resonating through seven acoustic foam layers, and firing a clean USB packet in under one millisecond.
- **Arc:** Curiosity ("Why do mechanical keys feel & sound so different?") → Mechanical anatomy (Glass switch cutaway) → Tactility & sound curves (Brick toy switches) → Electrical wiring & diodes (Tilt-shift city matrix) → Acoustics & stabilizers (Memphis layer cutaway) → Firmware timing & USB HID (Micro-bounce to pixel!).

---

## 3. Benchmarks (Grammar Only)
- **Learn from:** Premium hardware exploded launch films (strip-light rim outlines on dark clear plastic, smooth orbital camera drift, crisp 0–4 mm scale gauges) + architectural/miniature tabletop films (selective shallow tilt-shift plane turning a 60% keyboard matrix into a sunlit town grid).
- **Never copy:** Real switch brand names (Cherry, Gateron, Kailh trademarks), proprietary keycap designer sets, logos, or stock music melodies. Every switch model in our studio uses clean procedural geometry built in `three`.

---

## 4. Module Breakdown & Shot Grammar (5 Lessons · 29 Scenes · 15 MCQs)

### Lesson 1 — Inside a Single Switch: Anatomy of a 4 mm Travel (`Glass Product Render`)
- **Hook (`mk-1-1-hook`):** Extreme macro orbit in a black strip-lit studio. A translucent polycarbonate switch silhouette reveals a coral-red cross-stem hovering above a golden helical coil spring and copper leaf pair; downward push triggers an amber-to-ice-blue caustic ring on the gloss floor.
- **Concept (`mk-1-1-parts`):** Exploded 40° vertical spread (`Keycap → Stem → Top Housing → Helical Spring → Copper Contact Leaf → Bottom Housing + LED Light Guide`) pausing in gentle zero-G drift before snapping shut with overshoot.
- **Interactive 3D Lab (`mech-kbd-switch-lab`):** Click/Hold to actuate live 3D Three.js switch (`0.0–4.0 mm`), toggle **Explode View** and **X-Ray Glass**, read live Electrical Contact State (`OPEN` / `ACTUATED AT 2.0 mm` / `BOTTOMED OUT 4.0 mm`).
- **Application (`mk-1-1-actuation`):** Macro side-profile slice showing *pre-travel (2.0 mm)* vs *total travel (4.0 mm)* and *reset hysteresis*.
- **Quiz + Recap:** 3 MCQs (`scene_id`-linked) + Studio Recap.

### Lesson 2 — Linear vs Tactile vs Clicky Stems (`Brick Toy`)
- **Hook (`mk-2-1-hook`):** Warm sunlit wooden desk with three oversized glossy ABS brick-style switches standing on a matte grey baseplate (`Coral Linear`, `Amber Tactile`, `Cobalt Clicky`) snapping down in 12 fps stop-motion poses!
- **Concept (`mk-2-1-stems`):** Close-up on the stem leg cam geometry: straight rail (`Linear`), rounded bump cam (`Tactile`), and sliding white secondary click-jacket (`Clicky`) colliding at the actuation floor.
- **Interactive 3D Lab (`mech-kbd-stems-lab`):** Press each 3D miniature brick switch, switch camera to Stem Cam Macro, see live Force (`gf`) vs Travel (`mm`) curve trace synchronized to compression, with synthesized clean WebAudio *Thock / Tactile Bump / Click-Jacket* feedback!
- **Compare + Quiz + Recap.**

### Lesson 3 — How 108 Keys Share Only 24 Wires (`Tilt-Shift Miniature`)
- **Hook (`mk-3-1-hook`):** 48° high oblique macro view through a real GLSL **Tilt-Shift blur band shader**. A colorful 60% mechanical keyboard sits like a model town grid; sunlit blue shadows sweep across sculptural Cherry-profile keycap rooftops while cyan scan pulses race row by row (`R0–R5`).
- **Concept (`mk-3-1-matrix`):** Lift keycaps away to reveal glowing miniature Row & Column copper bus bars + tiny directional glass **1N4148 Diodes** sitting beside every switch pin, stopping backward current loops (*Ghosting / NKRO*).
- **Interactive 3D Lab (`mech-kbd-matrix-lab`):** Interactive 4×4 miniature 3D keyboard grid with real Tilt-Shift post-blur slider (`Sharp Strip`) + click keys to hold (`W + A + Shift`), toggle **Diodes ON/OFF** to witness a live phantom Ghost Key light up and vanish!
- **Compare (`2-Key Rollover vs NKRO`) + Quiz + Recap.**

### Lesson 4 — Acoustic Stack, PCB & Stabilizers (`Memphis Diorama Cutaway`)
- **Hook (`mk-4-1-hook`):** Warm off-white `#FFFCF6` stage; grainy organic vignette grows open around a high-3/4 Memphis diorama cutaway of a miniature mechanical keyboard wrapped in deep `#25214A` ink edges and purple halftone shadows, complete with hatched cross-section cut faces!
- **Concept (`mk-4-1-layers`):** Seven distinct diorama layers lift up like miniature architectural slabs (`CNC Aluminum Case → Poron Case Foam → Hot-Swap PCB → IXPE Switch Pad → Plate Foam → Switch Plate → Sculpted PBT Keycaps`), plus a brass **Stabilizer Wire** linking both ends of the Spacebar so off-center taps drop evenly!
- **Interactive 3D Lab (`mech-kbd-cutaway-lab`):** Toggle/peel any of the 7 miniature layers, switch Plate material (`Aluminum Clack` vs `Polycarbonate Thock`), and tap the **Spacebar left/center/right** with **Stabilizer ON/OFF** to watch uneven rattle vs synchronized balance!
- **Table (`Foam & Plate Acoustic Guide`) + Quiz + Recap.**

### Lesson 5 — Contact Chatter, Debounce & USB HID in 1 ms (`Dual 3D Studio`)
- **Hook (`mk-5-1-hook`):** Extreme macro inside the brass contact leaf + miniature MCU chip on the PCB: one physical key tap causes the gold leaf to physically bounce open/closed 4 times in 3 milliseconds before settling, while an oscilloscope pulse filter cleans it into one sharp `0 → 1` digital edge!
- **Concept (`mk-5-1-hid`):** Trace the digital byte packet (`[Mod: 0x00 | Key: 0x04 'A']`) flying along the coiled miniature aviator USB cable at **1000 Hz (1 ms)** polling rate.
- **Interactive 3D Lab (`mech-kbd-debounce-lab`):** Slide **Metal Spring Chatter (`0–8 ms`)**, adjust **Firmware Debounce (`0–10 ms`)**, and switch **USB Polling (`125 Hz / 1000 Hz / 8000 Hz`)**, typing live on a 3D miniature test key to watch double-typing bugs appear and disappear!
- **Formula (`f_poll = 1 / T_interval`), Quiz + Recap.**

---

## 5. Audio, Typography & Continuity Rules
- **Type:** `IBMPlexSans` (titles & clean frosted HUD bars), `B612` (keycap legends & tactile badges), `IBMPlexMono` (`0.0 mm`, `45 gf`, `0x04`, `1000 Hz`), `ArchitectsDaughter` (playful miniature dimension notes).
- **Audio:** Interactive labs synthesize clean acoustic click/thock/bump envelopes on user click (`AudioContext`, zero external MP3 dependencies).
- **Determinism:** Every Three.js stage animation uses pure time functions `f(t)` — pause/scrub reproduces exact rotations, exploded offsets, focus bands, and LED pulses.
