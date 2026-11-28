# ATAY — présentation interactive

*Un pays qui carbure au thé et au sucre* — ta présentation Canva, reconstruite en code (HTML / CSS / JavaScript + D3),
animée et interactive à la manière du site du cours.

## Lancer

* **Double-clic sur `index.html`** (Chrome, Edge ou Firefox récents) : rien à installer, tout est local, ça marche hors-ligne.
* Ou, depuis ce dossier : `python3 -m http.server 8000` puis <http://localhost:8000>.

## Présenter

| Touche | Action |
| --- | --- |
| `→` `↓` `Espace` `Entrée` `PgSuiv` | étape suivante, puis slide suivante |
| `←` `↑` `Retour` `PgPréc` | retour (la slide réapparaît dans son dernier état) |
| `Début` / `Fin` | première / dernière slide |
| `G` ou `Échap` | **vue d'ensemble** (clavier + clic pour sauter) |
| `N` · `T` | **notes de l'orateur** (ton script oral) · minuteur |
| `F` | plein écran |
| `V` | **version complète (38 slides) ↔ courte (30 slides)** |
| `M` | mode **Présenter** ↔ **Défiler** (scrollytelling : la molette fait avancer l'histoire) |
| `Q` | questions « À votre avis ? » (désactivées par défaut) |
| `L` · `B` | laser · écran noir |
| `H` ou `?` | aide |

Chaque slide à graphique se révèle en plusieurs **étapes** (courbe qui se dessine, puis annotations, puis comparaison…).
Au survol d'un graphique : info-bulle avec les valeurs exactes ; plusieurs légendes sont cliquables.
La barre d'adresse suit ta position (`#/the-cafe/1`) : recharger la page ne fait pas perdre sa place.

## Deux versions

* **Courte (30 slides)** : ta présentation Canva (la slide « thé » des Canva 10 et 11 est devenue une seule slide à 2 étapes) + synthèse, conclusion, sources, merci.
* **Complète (38 slides, par défaut)** : ajoute les slides de ta version d'origine qui n'étaient pas encore dans Canva
  (problématique, par habitant, bilan du sucre, concentration, poids économique, ménages, santé, simulation 2030),
  redessinées dans le style des modèles HARVEST. Ces slides sont marquées « bonus » dans la vue d'ensemble en version courte.

## Exporter en PDF (sauvegarde de secours)

Ouvre `index.html?print` (ou `?print&version=courte`), puis **Imprimer → Enregistrer au format PDF**, mise en page paysage,
marges « aucune », « graphiques d'arrière-plan » coché : une page 1920×1080 par slide, en état final.

## Publier (GitHub Pages, comme le site du cours)

Copie `index.html`, `css/`, `js/`, `data/`, `assets/`, `vendor/` dans un dépôt GitHub, active Pages sur la branche : c'est un site statique.
Le dossier `tools/` n'est pas nécessaire pour présenter.
(Les photos « HARVEST » viennent des modèles Canva : vérifie leur licence avant de publier en ligne.)

## Où est quoi

```
index.html            point d'entrée
js/order.js           ordre des slides, sections, versions (core / extra)
js/slides/NN-<id>.js  une slide = un fichier (le titre, le texte, le graphique D3, les étapes, les animations)
data/<id>.js          les données de chaque graphique (générées depuis ../data_prep par tools/data/build_<id>.py)
data/notes.js         notes de l'orateur (générées depuis ../src/script_oral.py)
css/ js/core/         le moteur (navigation, animations, kit D3, interface)
assets/               polices (Vidaloka, Work Sans, Oswald), images, tourbillons
ARCHITECTURE.md       contrat technique + API (pour modifier ou ajouter une slide)
DESIGN.md             charte graphique et recettes de mise en page
tools/                outils de développement : tests (tools/dev), captures et comparaisons (tools/qa), convertisseur PPTX
```

**Modifier un texte** : ouvre le fichier de la slide dans `js/slides/`. **Modifier un chiffre** : relance le script de
`tools/data/` concerné (`../.venv/bin/python tools/data/build_<id>.py`) puis `python3 tools/build_index.py`.
Les chiffres viennent tous de `../data_prep/resultats*.json` et des CSV : aucune valeur n'est retapée à la main.

## Tester (développement)

`cd tools/qa && npm install` (Playwright-core, Chrome système) puis `node tools/qa/check.js` (toutes les slides sans erreur),
`node tools/dev/engine-test.js`, `node tools/dev/ui-test.js`, `node tools/qa/specs/<id>.check.js` (fidélité chiffrée d'une slide).
