#!/bin/sh
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-/c/Users/erebs/lemo-opuscar}
export LIB
PY="$LIB/.venv/bin/python"
cd "$LIB"
"$PY" core/audio/sampler.py --need "$HERE/mix.py"
"$PY" core/tts/tts.py "$HERE/voice/lines.json" "$HERE/voice"
"$PY" core/tts/asr_check.py "$HERE/voice/lines.json" "$HERE/voice" --lang en
node core/render/events.mjs "$HERE"
node core/render/readcheck.mjs "$HERE"
"$PY" "$HERE/mix.py"
if command -v ffmpeg >/dev/null 2>&1 && command -v ffprobe >/dev/null 2>&1; then
  node core/render/video.mjs "$HERE" --fps 24 --workers 3 --out "$HERE/out/video.mp4"
  sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/motion-and-time.mp4" 24 0
else
  node "$HERE/capture_frames.mjs" --proj "$HERE" --fps 24 --workers 3
  "$PY" "$HERE/render_master.py"
fi
