#!/usr/bin/env bash
# Ghép các đoạn đã quay thành một video: bash scripts/physics/join-evidence.sh dist/physics-evidence dist/kiem-chung-vat-ly-xuong.mp4
set -e; for i in intro rest rock gate vortex rapid boost current shoal narrow pipe ducks buffalo log wind rain waves softGate hyacinth net raft tour1 tour2 tour3 sum; do test -s "$1/$i.mp4"; echo "file '$i.mp4'"; done > "$1/list.txt"
ffmpeg -v error -y -f concat -safe 0 -i "$1/list.txt" -c:v libx264 -preset medium -crf 26 -pix_fmt yuv420p -movflags +faststart "$2"
