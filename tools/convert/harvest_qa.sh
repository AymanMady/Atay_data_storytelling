#!/usr/bin/env bash
# harvest_qa.sh — Régénère et vérifie les recettes HARVEST (une seule commande, ~20 s).
#   1. harvest.py            hNN.html + harvest_manifest.json + harvest_lo.css (+ tables du README)
#   2. render_harvest.js     rendus livrés (texte d'origine et texte neutre) + mesure des lignes de texte
#   3. compare_harvest.py    écart au rendu de référence (ref-NN.png) : mode LIVRÉ
#   4. compare_harvest.py --calibrate   décalage du texte de LibreOffice -> harvest_lo_text.css
#   5. render_harvest.js --lo + compare_harvest.py --lo   mode ÉMULÉ : l'écart restant = la vraie erreur de mise en page
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PY="${ATAY_PYTHON:-/home/mady/Documents/cours/datastory-telling/project/.venv/bin/python}"
cd "$HERE/../.."
"$PY" tools/convert/harvest.py
: > tools/convert/harvest_lo_text.css
node tools/convert/render_harvest.js
"$PY" tools/convert/compare_harvest.py
"$PY" tools/convert/compare_harvest.py --calibrate
echo "=== rendu avec défauts LibreOffice reproduits ==="
node tools/convert/render_harvest.js --lo
"$PY" tools/convert/compare_harvest.py --lo
