#!/usr/bin/env bash
# Regenerates the cockpit voice clips in src/voice/.
#
# Needs ffmpeg (with rubberband) and Piper (pip install piper-tts) with the
# public-domain LJSpeech voice, en_US-ljspeech-high:
# https://huggingface.co/rhasspy/piper-voices/tree/main/en/en_US/ljspeech/high
#
# Usage: PIPER_MODEL=/path/to/en_US-ljspeech-high.onnx scripts/generate-voice.sh
# Set PIPER to the Piper command if it is not "python3 -m piper".
set -euo pipefail

: "${PIPER_MODEL:?Set PIPER_MODEL to the en_US-ljspeech-high.onnx path}"
PIPER="${PIPER:-python3 -m piper}"
out="$(cd "$(dirname "$0")/.." && pwd)/src/voice"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

# Clip name and spoken text. Clip names match VoiceLine in src/voice.ts. The
# full stop gives each word a clear ending; without it the K in "Lock" barely sounds.
lines=(
  "lock:Lock."
  "ahead:Ahead."
  "free:Free."
  "defensive:Defensive."
  "roll:Roll."
  "spread:Spread."
  "trailing:Trailing."
)

# Cockpit radio treatment: slightly lower and faster, telephone band, a
# short metallic slap, trimmed silence with a 30 ms fade-out, and matched
# loudness.
treatment="rubberband=pitch=0.86:tempo=1.08,highpass=f=300,lowpass=f=3400,\
acrusher=bits=10:mix=0.25,aecho=0.8:0.35:28:0.3,\
silenceremove=start_periods=1:start_threshold=-45dB,areverse,\
silenceremove=start_periods=1:start_threshold=-50dB,afade=t=in:d=0.03,areverse,\
loudnorm=I=-16:TP=-1.5:LRA=7"

for entry in "${lines[@]}"; do
  name="${entry%%:*}"
  text="${entry#*:}"
  echo "$text" | $PIPER -m "$PIPER_MODEL" --length-scale 0.9 -f "$work/$name.wav" >/dev/null 2>&1
  ffmpeg -hide_banner -loglevel error -y -i "$work/$name.wav" -af "$treatment" \
    -ac 1 -ar 44100 -c:a libmp3lame -b:a 64k "$out/$name.mp3"
  echo "$out/$name.mp3"
done
