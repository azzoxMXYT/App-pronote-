#!/usr/bin/env bash
# Creates the synthetic test video and thumbnail used by e2e/ (no third-party content).
# Needs an ffmpeg binary: set FFMPEG=/path/to/ffmpeg if it is not on PATH.
set -euo pipefail
FF="${FFMPEG:-ffmpeg}"
OUT="${TEST_MEDIA_DIR:-/tmp/seed}"
mkdir -p "$OUT"
"$FF" -y -loglevel error -f lavfi -i testsrc2=size=640x360:rate=25 -f lavfi -i sine=frequency=440 \
  -t 12 -c:v libx264 -pix_fmt yuv420p -c:a aac -shortest -movflags +faststart "$OUT/v1.mp4"
"$FF" -y -loglevel error -ss 1 -i "$OUT/v1.mp4" -frames:v 1 "$OUT/t1.jpg"
echo "wrote $OUT/v1.mp4 and $OUT/t1.jpg"
