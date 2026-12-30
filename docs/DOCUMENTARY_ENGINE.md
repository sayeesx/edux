# EduX Educational Documentary Generation Engine

## Overview

EduX transforms structured curriculum topics into rendered, broadcast-ready H.264/AAC educational documentaries inspired by high-craft editorial documentary channels (concise narrative momentum, restrained dark editorial framing, high-contrast typography, real 3D studio renders, empirical data visualisations, and natural voice narration — using 100% original scripts, visuals, and audio).

## 10-Stage Automated Production Pipeline

Every documentary project executes through 10 persisted, auditable stages (`services/documentary_engine/pipeline.py`):

1. **Research (`research`)** — Compiles verified scientific/curriculum facts, balanced equations, historical milestones, scale comparisons, and academic citations.
2. **Script (`script`)** — Generates a multi-act documentary narrative arc (Cold Open → Historical Discovery → 3D Architectural Inspection → Mechanistic Blueprint → Quantitative Proof → Synthesis) and natural spoken narration scripts in **English (`en`)** or **Malayalam (`ml`)**.
3. **Storyboard (`storyboard`)** — Enforces visual format variety across scenes (`animated_typography`, `map_timeline`, `blender_3d`, `scientific_diagram`, `data_visualisation`, `historical_reconstruction`, `documentary_plate`, `motion_graphics`, `interactive_simulation`) and assigns velocity-matched editorial transitions (`cut_the_curve`, `zoom_through`, `dissolve`).
4. **Assets (`assets`)** — Verifies real local 3D `.glb` specimens (`apps/web/public/models/`) and archival documentary image plates (`apps/web/public/images/`).
5. **Narration (`narration`)** — Synthesizes real neural narration per scene (`services/documentary_engine/audio_pipeline.py`), decodes exact 48 kHz PCM via PyAV, normalizes loudness, and locks scene durations & millisecond word timings to the real voice track.
6. **Animation (`animation`)** — Renders real **Blender 5.3 EEVEE** 3D camera-animated frames for `blender_3d` scenes (`blender_renderer.py`), plus deterministic frame-accurate HTML5/SVG/Canvas editorial scenes via headless Playwright Chromium (`web_scene_renderer.py` + `render_web_scene.mjs`), plus per-scene preview `.mp4` clips.
7. **Editing (`editing`)** — Synthesizes an original copyright-free procedural editorial soundtrack + transition sound design cues auto-ducked -16 dB under narration (`sound_design.py`), then composites all scenes with transitions and muxes H.264/AAC `.mp4` + poster `.jpg` via PyAV (`video_compositor.py`).
8. **Synchronisation (`synchronisation`)** — Generates millisecond-aligned WebVTT (`.vtt`) subtitles and maps interactive 3D exploration & knowledge-check timestamps.
9. **Quality Control (`quality_control`)** — Decodes the actual rendered `.mp4` with PyAV (`quality_control.py`) to audit video/audio codecs, resolution, FPS, A/V sync drift, RMS audio loudness, non-blank frames, OpenMontage 6-dimension Zero-Slideshow-Risk score, scientific fact coverage, and extracted inspection keyframes.
10. **Final Video (`final_video`)** — Stores the finished faststart `.mp4` as a real `MediaAsset` streamed over HTTP 206 Partial Content Range requests and attaches synchronized `VideoInteraction` checkpoints when published to a course lesson.

## Open-Source Tooling, Licensing & Technical Limitations

| Tool | License | Role in EduX | Technical Limitations & Mitigations |
| :--- | :--- | :--- | :--- |
| **Blender 5.3 (`BLENDER_EEVEE`)** | GPL-3.0 | Headless 3D PBR camera dolly/orbit renders of `.glb` botanical, anatomical & physics models | Requires GPU/OpenGL/Vulkan context (headless Linux needs Xvfb/Vulkan). Gracefully reports unavailability in `/api/v1/documentary/capabilities`. |
| **Playwright Chromium** | Apache-2.0 | Deterministic frame-accurate HTML5/Canvas/SVG editorial motion graphics, diagrams, timelines & spectra | Avoids Remotion's commercial seat license for >3-person teams while guaranteeing 100% deterministic `t`-driven frames. |
| **GSAP 3.15** | GSAP Standard No-Charge | In-player velocity-matched transitions & interactive scene choreography | Runs inside Next.js interactive player alongside rendered MP4 playback. |
| **PyAV 19.1 (`libavcodec`/`libavformat`)** | BSD-3-Clause (wrapping LGPL/GPL FFmpeg libs) | H.264 (`libx264`) + AAC encoding, frame decoding QC, and Web/Blender compositing | Eliminates dependency on external `ffmpeg.exe` PATH installation while producing standard `yuv420p` `+faststart` MP4s. |
| **Kokoro-82M ONNX** | Apache-2.0 | Local CPU studio-grade English narration + word timings | English-only; Malayalam automatically routes to Edge Neural / Indic Tiny TTS. |
| **Edge Neural TTS (`edge-tts`)** | LGPL-3.0 client | Free English & native Malayalam (`ml-IN-SobhanaNeural`, `ml-IN-MidhunNeural`) with exact `WordBoundary` timestamps | Requires internet access; falls back cleanly to offline Indic Tiny TTS. |
| **Indic Tiny TTS** | Open weights | 100% offline local CPU fallback for Indian English & Malayalam | Lower prosodic expressiveness than Kokoro/Edge Neural; used as offline resilience layer. |
| **Procedural NumPy/SoundFile DSP** | Original EduX code (Zero copyright risk) | Warm editorial ambient score (auto-ducked under voice) + transition cues | Eliminates third-party music licensing risks completely. |
| **Manim Community** | MIT | Optional mathematical vector animation plugin | Not pre-installed in base venv; engine reports `available: false` honestly and uses deterministic KaTeX/Canvas scientific rendering. |

## API Endpoints

- `GET /api/v1/documentary/capabilities`
- `GET /api/v1/documentary/projects`
- `POST /api/v1/documentary/projects`
- `GET /api/v1/documentary/projects/{project_id}`
- `PUT /api/v1/documentary/projects/{project_id}/scenes/{scene_id}`
- `POST /api/v1/documentary/projects/{project_id}/scenes/reorder`
- `POST /api/v1/documentary/projects/{project_id}/render`
- `POST /api/v1/documentary/projects/{project_id}/scenes/{scene_id}/regenerate`
- `POST /api/v1/documentary/projects/{project_id}/recomposite`
- `PUT /api/v1/documentary/projects/{project_id}/review`
- `POST /api/v1/documentary/projects/{project_id}/publish`
- `GET /api/v1/documentary/files/{file_path}`
