#!/usr/bin/env bash
# ENTREGA IMEDIATA: publica UM vídeo pronto na galeria assim que ele termina (sem esperar os outros da fila).
# Uso (dentro do checkout do repositório): scripts/entregar.sh <pasta com <id>/entry.json>
# Vários renders podem entregar ao mesmo tempo: o push usa "force-with-lease" e tenta de novo se outro chegou antes.
set -u
ART="$1"
[ -d "$ART" ] || { echo "entrega: nada em $ART"; exit 0; }
for t in 1 2 3 4 5 6 7 8 9 10; do
  R=$(mktemp -d); base=""
  if git fetch -q --depth=1 origin renders 2>/dev/null; then
    base=$(git rev-parse FETCH_HEAD)
    git --work-tree="$R" checkout FETCH_HEAD -- . && git reset -q
  fi
  node renderer/run-jobs.mjs --merge "$ART" --renders "$R" > /dev/null || { echo "entrega: falha ao juntar"; exit 0; }
  (
    cd "$R" && rm -rf .git && git init -q -b renders &&
    git config user.name "reels-studio[bot]" && git config user.email "41898282+github-actions[bot]@users.noreply.github.com" &&
    git add -A && git commit -q -m "renders: entrega imediata $(date -u +%H:%M:%S)"
  )
  lease="--force-with-lease=renders:${base}"; [ -z "$base" ] && lease="--force"
  if (cd "$R" && git push -q $lease "https://x-access-token:${GH_TOKEN}@github.com/${GITHUB_REPOSITORY}.git" renders 2>/dev/null); then
    echo "entrega: publicado na galeria (tentativa $t)"
    gh workflow run deploy-pwa.yml --ref main >/dev/null 2>&1 || echo "entrega: o site atualiza no fim da fila"
    exit 0
  fi
  sleep $(( (RANDOM % 6) + 2 ))
done
echo "entrega: muitos vídeos ao mesmo tempo; este entra na publicação final da fila"
exit 0
