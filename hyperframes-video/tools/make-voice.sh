#!/usr/bin/env bash
# Gera a narração pt-BR com o Kokoro local (HyperFrames tts) a partir de narracao/*.txt.
# Pré-requisito (uma vez):  python3 -m venv .venv && .venv/bin/pip install kokoro-onnx soundfile
#   (no Ubuntu, antes: sudo apt install python3-pip python3-venv)
# Uso: bash tools/make-voice.sh [voz]      voz: pf_dora (feminina, padrão) ou pm_alex (masculina)
set -euo pipefail
cd "$(dirname "$0")/.."
VOICE="${1:-pf_dora}"
export PATH="$PWD/.venv/bin:$PATH"
export HYPERFRAMES_PYTHON="$PWD/.venv/bin/python"
# O HyperFrames recusa cache em pasta com escrita de grupo/outros (~/.cache e esta pasta
# aqui são assim). Use uma pasta privada, por exemplo:
#   mkdir -p ~/.hf-colatto && chmod 700 ~/.hf-colatto && HYPERFRAMES_CACHE_DIR=~/.hf-colatto bash tools/make-voice.sh
: "${HYPERFRAMES_CACHE_DIR:?defina HYPERFRAMES_CACHE_DIR para uma pasta privada (veja o comentário acima)}"
mkdir -p assets/audio/vo
for f in narracao/*.txt; do
  id="$(basename "$f" .txt)"
  speed=1.0
  [ "$id" = "receita-curta" ] && speed=1.12   # precisa caber em ~8,5 s no corte de 15 s
  npx hyperframes tts --text-file "$f" --voice "$VOICE" --lang pt-br --speed "$speed" -o "assets/audio/vo/$id.wav"
  printf '%-14s %ss\n' "$id" "$(ffprobe -v error -show_entries format=duration -of csv=p=0 "assets/audio/vo/$id.wav")"
done
echo "Narração pronta. Rode: bash tools/render-all.sh"
