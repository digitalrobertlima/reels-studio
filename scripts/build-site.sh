#!/usr/bin/env bash
# Monta o site do GitHub Pages: PWA na raiz + templates/fontes (para o preview) + vídeos.
#   scripts/build-site.sh <pasta_saida> [pasta_com_renders]
set -euo pipefail
cd "$(dirname "$0")/.."
OUT="${1:-_site}"
RENDERS="${2:-}"

rm -rf "$OUT"
mkdir -p "$OUT/templates" "$OUT/fonts" "$OUT/renders"
cp -r pwa/. "$OUT/"
cp -r renderer/templates/. "$OUT/templates/"
# marca Focinhos Amados: logo e fotos reais (a prévia do app usa ../assets a partir de templates/)
mkdir -p "$OUT/assets/marcas/focinhos-amados/fotos"
cp renderer/assets/marcas/focinhos-amados/logo-1024.png "$OUT/assets/marcas/focinhos-amados/"
cp renderer/assets/marcas/focinhos-amados/fotos/*.jpg "$OUT/assets/marcas/focinhos-amados/fotos/" 2>/dev/null || true
mkdir -p "$OUT/prompts" && cp docs/prompt-shorts.md docs/prompt-video-longo.md docs/prompt-focinhos.md "$OUT/prompts/" # botões "Copiar prompt" do app
cp renderer/fonts/fonts.css "$OUT/fonts/"
cp renderer/fonts/*.woff2 "$OUT/fonts/" 2>/dev/null || echo "aviso: sem .woff2 (rode 'npm install' em renderer/)"
if [ -n "$RENDERS" ] && [ -d "$RENDERS" ]; then
  find "$RENDERS" -maxdepth 1 -type f \( -name '*.mp4' -o -name '*.jpg' -o -name 'index.json' \) -exec cp {} "$OUT/renders/" \;
fi
[ -f "$OUT/renders/index.json" ] || echo '{"updated_at":null,"items":[]}' > "$OUT/renders/index.json"
touch "$OUT/.nojekyll"
echo "site em $OUT: $(du -sh "$OUT" | cut -f1), $(find "$OUT/renders" -name '*.mp4' | wc -l) vídeo(s)"
