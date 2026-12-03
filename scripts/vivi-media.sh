#!/usr/bin/env bash
# ==========================================================================
# Pipeline audiovisual da Vivi Naturalis.
#
# Uso:
#   ./scripts/vivi-media.sh <entrada> <nome-saida> [legendas.srt]
#
# Exemplo:
#   ./scripts/vivi-media.sh ~/Downloads/reel.mp4 bastidores-01 \
#     clients/vivinaturalis/public/assets/video/legendas/bastidores-01.srt
#
# Gera:
#   clients/vivinaturalis/public/assets/video/tv/<nome>.mp4
#   clients/vivinaturalis/public/assets/video/tv/<nome>.webm
#   clients/vivinaturalis/public/assets/video/thumbs/<nome>.jpg
#   clients/vivinaturalis/public/assets/video/tv/<nome>-legendado.mp4
# ==========================================================================
set -euo pipefail

IN="${1:-}"
NAME="${2:-}"
SUBS="${3:-}"

if [[ -z "$IN" || -z "$NAME" ]]; then
  echo "Uso: $0 <entrada> <nome-saida> [legendas.srt]" >&2
  exit 1
fi

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TV="$ROOT/clients/vivinaturalis/public/assets/video/tv"
THUMBS="$ROOT/clients/vivinaturalis/public/assets/video/thumbs"
mkdir -p "$TV" "$THUMBS"

echo "→ MP4 (H.264 + AAC, faststart, áudio normalizado)"
ffmpeg -y -i "$IN" \
  -vf "scale='min(1080,iw)':-2" \
  -c:v libx264 -preset slow -crf 23 -pix_fmt yuv420p \
  -movflags +faststart \
  -af "loudnorm=I=-16:TP=-1.5:LRA=11" \
  -c:a aac -b:a 128k \
  "$TV/$NAME.mp4"

echo "→ WebM (VP9 + Opus)"
ffmpeg -y -i "$TV/$NAME.mp4" \
  -c:v libvpx-vp9 -crf 32 -b:v 0 -row-mt 1 \
  -c:a libopus -b:a 96k \
  "$TV/$NAME.webm"

echo "→ Thumbnail"
ffmpeg -y -ss 00:00:02 -i "$TV/$NAME.mp4" -frames:v 1 -q:v 2 "$THUMBS/$NAME.jpg"

if [[ -n "$SUBS" && -f "$SUBS" ]]; then
  echo "→ Versão com legendas embutidas"
  ffmpeg -y -i "$TV/$NAME.mp4" \
    -vf "subtitles='$SUBS':force_style='FontName=DejaVu Sans,FontSize=22,PrimaryColour=&H00FBF8F2,OutlineColour=&H00143A2C,BorderStyle=3,Outline=1,Shadow=0,MarginV=28'" \
    -c:v libx264 -preset slow -crf 22 -pix_fmt yuv420p -movflags +faststart \
    -c:a copy \
    "$TV/$NAME-legendado.mp4"
fi

echo "Pronto. Atualize src/data/viviContent.js com:"
echo "  video: '/assets/video/tv/$NAME.mp4'"
echo "  poster: '/assets/video/thumbs/$NAME.jpg'"
