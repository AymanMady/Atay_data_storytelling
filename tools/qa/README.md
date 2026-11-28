# Outils QA (développement uniquement)

Chrome système + Playwright-core (`npm install` dans ce dossier si `node_modules` manque).

| Commande | Rôle |
| --- | --- |
| `node tools/qa/shot.js <id> <étape\|last> out.png [--w 1920 --h 1080] [--query "test=1"]` | capture d'une slide à une étape |
| `node tools/qa/shot-all.js <dossier>` | toutes les slides × étapes |
| `node tools/qa/check.js` | erreurs console / 404 / éléments hors scène sur tout le deck |
| `node tools/qa/make-thumbs.js` | vignettes de la vue d'ensemble (`assets/thumbs/`) |
| `python3 tools/qa/diff.py a.png b.png [out.png]` | écart moyen + image [a \| b \| différence] |

Bibliothèque : `const deck = require('./deck')` → `open({query,w,h})`, `go(page,id,step)`, `shot`, `frames(page,id,{at:[0,150,400]})`
(ouvrir avec `query:'speed=0.1'` pour des animations 10× plus lentes), `state`, `flow`, `errors`.
Références : `tools/reference/slides/ref-NN.png` (NN = numéro Canva).
