#!/usr/bin/env bash
# Light web versions + posters of the resident clips, into public/nuevo/media/clips/.
# Usage: scripts/nuevo/media-clips.sh [folder for the originals]   (default: a temp folder)
# Resumable: finished clips are skipped; delete a clip's .mp4 or .jpg to make it again.
# Adding a clip: add a line here and its name to CLIPS in public/nuevo/media.js.
# Needs ffmpeg and curl. Only reads the public /videos/ URLs.
set -euo pipefail
root=$(cd "$(dirname "$0")/../.." && pwd)
out="$root/public/nuevo/media/clips"
src=${1:-${TMPDIR:-/tmp}/br-clips-src}
mkdir -p "$out" "$src"

# path | target MB | longest side in px | poster second (posters: up to 1280 px)
while IFS='|' read -r path mb side at <&3; do
  [ -n "$path" ] || continue
  n=${path##*/}
  [ -s "$out/$n.mp4" ] && [ -s "$out/$n.jpg" ] && { echo "skip $n"; continue; }
  if [ ! -s "$src/$n.mp4" ]; then
    curl -fsS --retry 4 -o "$src/$n.part" "https://blackroomus.com/videos/$path.mp4"
    mv "$src/$n.part" "$src/$n.mp4"
  fi
  in="$src/$n.mp4"
  dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$in")
  kbps=$(awk -v m="$mb" -v d="$dur" 'BEGIN{printf "%d", m*8000/d-96-8}')
  # 960 px and a light denoise: at this weight, dark club footage breaks into blocks at 1280 px.
  size() { echo "scale='if(gte(iw,ih),min($1,iw),-2)':'if(gte(iw,ih),-2,min($1,ih))':flags=lanczos,format=yuv420p"; }
  if [ ! -s "$out/$n.mp4" ]; then
    v=(-map 0:v:0 -vf "hqdn3d=3:2:5:5,$(size "$side")" -c:v libx264 -profile:v high -preset slow -b:v "${kbps}k"
       -maxrate "$((kbps * 3))k" -bufsize "$((kbps * 6))k" -g 96 -x264-params aq-mode=3 -passlogfile "$src/$n")
    ffmpeg -nostdin -v error -y -i "$in" "${v[@]}" -pass 1 -an -f null /dev/null
    ffmpeg -nostdin -v error -y -i "$in" "${v[@]}" -pass 2 -map 0:a:0 -c:a aac -b:a 96k -ac 2 \
      -map_metadata -1 -map_chapters -1 -movflags +faststart -f mp4 "$src/$n.new"
    mv "$src/$n.new" "$out/$n.mp4"
  fi
  ffmpeg -nostdin -v error -y -ss "$at" -i "$in" -frames:v 1 -vf "$(size 1280)" -q:v 5 -map_metadata -1 "$out/$n.jpg"
  echo "$n $(stat -c %s "$in") -> $(stat -c %s "$out/$n.mp4") bytes, poster $(stat -c %s "$out/$n.jpg")"
done 3<<'LIST'
zamurai/zam-clip-1|4.4|960|26.2
zamurai/zam-clip-2|3.0|960|12.2
zamurai/zam-clip-3|3.0|960|29.7
dadrev/dadrev-promo-1|2.2|960|15.7
dadrev/dadrev-promo-2|3.0|960|12.2
dadrev/dadrev-clip-3|3.0|960|8.7
domnrob/dom-m2miami|3.0|960|29.7
domnrob/dom-clubspace|3.0|960|26.2
domnrob/dom-cadzow|3.0|960|29.7
LIST
