#!/usr/bin/env bash
# Renderiza todas as versões (MP4 H.264, 30 fps) e as capas (PNG) em renders/.
# Uso: bash tools/render-all.sh            (todas)
#      bash tools/render-all.sh 60-9x16    (só uma)
set -euo pipefail
cd "$(dirname "$0")/.."
# Chrome do sistema (o cache padrão do HyperFrames em ~/.cache é recusado aqui)
export HYPERFRAMES_BROWSER_PATH="${HYPERFRAMES_BROWSER_PATH:-/usr/bin/google-chrome}"
node tools/build.mjs
mkdir -p renders
targets=("${@:-60-9x16 60-16x9 30-9x16 30-16x9 15-9x16 15-16x9}")
for t in ${targets[@]}; do
  echo "== video-$t"
  npx hyperframes render "composicoes/video-$t" -o "renders/colatto-${t%%-*}s-${t#*-}.mp4" \
    --fps 30 --quality looks --video-frame-format png -w 4 --quiet
done
if [ $# -eq 0 ]; then
  for f in 9x16 16x9; do
    tmp="$(mktemp -d)"
    npx hyperframes snapshot "composicoes/capa-$f" --at 0.5 --no-end -o "$tmp" >/dev/null
    cp "$tmp"/frame-00-*.png "renders/capa-$f.png"
    rm -rf "$tmp"
  done
fi
ls -la renders
