#!/usr/bin/env bash
# qa.sh — Pipeline complet de vérification de fidélité (une seule commande).
#
#   bash tools/convert/qa.sh            régénère les squelettes, rend, mesure, calibre, compare (≈ 40 s)
#   bash tools/convert/qa.sh --no-gen   sans régénérer les squelettes (compare l'état actuel du disque)
#
# Étapes :
#   1. pptx2slides.py      squelettes js/slides/NN-<id>.js, css/components.css, lo_quirks.css, manifest
#   2. render.js           rendu LIVRÉ (out/) + scores contre ref-NN.png et contre le PDF d'export Canva (slide 19)
#   3. measure.js          géométrie réelle des textes (lignes, boîtes) -> measure.json
#   4. render.js --lo      rendu avec les défauts de LibreOffice reproduits (out_lo/), passe 1 (sans lo_text.css)
#   5. calibrate.py        décalage du texte de LibreOffice -> lo_text.css
#   6. render.js --lo      passe 2 : rendu final émulé + scores (la vraie erreur de mise en page)
# Résultats : tools/convert/scores.json, scores_lo.json, diff/*.png .
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PY="${ATAY_PYTHON:-/home/mady/Documents/cours/datastory-telling/project/.venv/bin/python}"
cd "$HERE/../.."

if [[ "${1:-}" != "--no-gen" ]]; then
  "$PY" tools/convert/pptx2slides.py --no-harvest --no-assets > /dev/null
fi
echo "=== rendu livré ==="
node tools/convert/render.js
node tools/convert/measure.js
: > tools/convert/lo_text.css
node tools/convert/render.js --lo --no-compare > /dev/null
"$PY" tools/convert/calibrate.py > /dev/null
echo "=== rendu avec défauts LibreOffice reproduits ==="
node tools/convert/render.js --lo
