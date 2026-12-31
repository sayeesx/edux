# Why does the Moon change shape? (interactive HTML lesson)

A course for ages 9–12 that plays like a video but is built entirely from HTML. Your teacher, Ms. Asha, explains each idea, draws on the screen in chalk, and stops so the learner can try things for themselves.

Open `index.html` in a browser. It also runs straight from `file://`, so you don't need a server.

## How it works
| Piece | Tool | Why |
| --- | --- | --- |
| Clock / animation | [GSAP 3](https://github.com/greensock/GSAP) timeline (paused, scrubbed by the player) | Uses the same "HTML page + paused timeline = video" model as HeyGen's HyperFrames, but here it plays live so the learner can interact |
| Voice | [Kokoro-82M](https://github.com/hexgrad/kokoro) (Apache-2.0, offline) via `kokoro-onnx` | A natural voice with no API cost or cloud dependency |
| Word timing | [faster-whisper](https://github.com/SYSTRAN/faster-whisper) | Karaoke captions; chalk drawings start on the exact spoken word, e.g. `W('o3','earth')` |
| Drawings | Hand-written SVG (`js/scenes.js`) | Scene state is just numbers, so seeking, dragging and the timeline all render the same way |

## Files
- `narration.json`: the script. Change a line, then run `C:/Users/erebs/lemo-opuscar/.venv/Scripts/python.exe tools/build_voice.py --only id1,id2`
- `js/lesson.js`: the lesson itself, built from chapters, `say()` beats, `gate()` interactions and `note()` takeaways
- `js/player.js`: the generic player: clock, audio sync, captions, gates, scrubbing, chapters, transcript, notes and saved progress
- `diary.html`: a printable "Moon diary" homework sheet

## Platform hooks
The player posts `window.parent.postMessage({source:'edux-lesson', type:'start'|'answer'|'gate'|'complete', ...})`, so the EduX app can embed it in an iframe and record results. Progress is saved in `localStorage` under the key `edux.lesson.moon-phases.v1`.
