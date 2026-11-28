# assets/img — images de la présentation ATAY

Fichier généré par `tools/convert/assets_build.py` (appelé par `pptx2slides.py` ; `python tools/convert/assets_build.py` ne réécrit
que ce README) : ne pas l'éditer à la main, éditer `tools/convert/deck_config.py` (table `ASSETS`).

Source : `finale_presentation/ATAY.pptx` (dézippé dans `tools/reference/pptx_unzipped/ppt/media/`).

## Conventions

* détourés avec transparence (feuille, verres, assiette) : **WebP q 90 avec alpha** ;
* photos : **JPEG progressif q 82**, 2000 px de large au plus ;
* noms stables et sémantiques : `leaf`, `glass`, `plate-pour` (décor Canva) · `hist-<sujet>` (histoire du thé, slides 6 à 11) · `harvest-<sujet>` (photos des modèles HARVEST) ;
* les SVG vectoriels (tourbillons de la slide Plan) sont dans `../svg/` ;
  le dossier est supprimé quand tous les graphiques sont refaits (aucune autre image n'est inutilisée) ;
* ajouter une image : l'inscrire dans `ASSETS` (usage + texte alternatif en français) puis relancer le convertisseur, ou la déposer ici en respectant ces noms ;
  `alt=""` + `aria-hidden` pour une image décorative.

## Images

| Fichier | Usage | Utilisé par | Image source du PPTX | Dimensions | Poids |
| --- | --- | --- | --- | --- | --- |
| `assets/img/plate-pour.webp` | Couverture (slide Titre) : plateau, deux verres et théière qui verse le thé | title | `image1.png` | 577×433 | 34 Ko |
| `assets/img/leaf.webp` | Feuille verte avec ombre portée douce (décor récurrent, posée en coin et pivotée) | title, verre-1, the-importations, the-cafe, the-kg-hab, sucre-importations, verre-2, fournisseurs, prix-2020, facture, miroir, budgets, verre-3, diabete, css/components.css, catalogue HARVEST, recette h24 | `image2.png` | 495×648 | 54 Ko |
| `assets/img/glass.webp` | Verre de thé mauritanien (mousse + thé), détouré : slide Plan et slides des 3 verres | plan, verre-1, verre-2, verre-3, css/components.css | `image7.png` | 242×372 | 14 Ko |
| `assets/img/hist-intro.jpg` | Histoire du thé (intro) : un homme verse le thé sous une tente | histoire-intro | `image8.png` | 480×343 | 24 Ko |
| `assets/img/hist-chine.jpg` | Histoire 1 (Les origines — La Chine) : gravure ancienne d'une maison de thé | histoire-1 | `image9.png` | 500×326 | 48 Ko |
| `assets/img/hist-caravane.jpg` | Histoire 2 (L'arrivée en Mauritanie) : caravane de chameaux (noir et blanc) | histoire-2 | `image10.png` | 1844×1844 | 521 Ko |
| `assets/img/hist-luxe.jpg` | Histoire 3 (Un produit de luxe) : photographie d'archive (noir et blanc) | histoire-3 | `image11.png` | 558×558 | 37 Ko |
| `assets/img/hist-diffusion.jpg` | Histoire 4 (La diffusion) : le thé partagé sur un tapis devant une case en paille | histoire-4 | `image12.png` | 2000×1334 | 597 Ko |
| `assets/img/hist-tradition.jpg` | Histoire 5 (La naissance d'une tradition) : une femme sert le thé dans une case | histoire-5 | `image13.png` | 2000×1334 | 476 Ko |
| `assets/img/harvest-camomile-cup.jpg` | HARVEST « Benefits of Tea » (R4) : mains tenant une tasse avec une camomille | catalogue HARVEST, recette h23 | `image25.jpeg` | 2000×1331 | 193 Ko |
| `assets/img/harvest-tea-pour.jpg` | HARVEST « Brewing the Perfect Cup » (R1) : thé versé, infuseurs et fleurs séchées | recette h24 | `image26.jpeg` | 1556×1037 | 226 Ko |
| `assets/img/harvest-cup-biscuits.jpg` | HARVEST « Brewing the Perfect Cup » (R1) : tasse blanche et biscuits | recette h24 | `image27.jpeg` | 1555×1008 | 119 Ko |
| `assets/img/harvest-cookies-cup.jpg` | HARVEST « A Journey in Aroma » (R2) : tasse ancienne et biscuits | catalogue HARVEST, recette h25 | `image28.jpeg` | 1200×800 | 132 Ko |
| `assets/img/harvest-glass-tray.jpg` | HARVEST « Moments Shared Over Tea » (R3) : verre de thé sur un plateau en bois | catalogue HARVEST, recette h27 | `image29.jpeg` | 1344×2016 | 574 Ko |
| `assets/img/harvest-tea-tray.jpg` | HARVEST « Moments Shared Over Tea » (R3) : service à thé vu du dessus | catalogue HARVEST, recette h27 | `image30.jpeg` | 1900×1267 | 280 Ko |
| `assets/img/harvest-saucer-light.jpg` | HARVEST « Moments Shared Over Tea » (R3) : tasse de thé en contre-jour | catalogue HARVEST, recette h27 | `image31.jpeg` | 1200×1800 | 248 Ko |
| `assets/svg/swirl-plan.svg` | Tourbillon de traits verts (bas-gauche de la slide Plan) | plan | `image4.svg (repli PNG : image3.png)` | vectoriel | 109 Ko |
| `assets/svg/wave-plan.svg` | Vague de traits verts (haut-droite de la slide Plan) | plan | `image6.svg (repli PNG : image5.png)` | vectoriel | 10 Ko |

Les photos `harvest-*` viennent des modèles de design HARVEST (Canva 23-28) : elles illustrent les recettes (`tools/reference/harvest_recipes/`) et servent de décor
aux slides nouvelles (problématique, conclusion…). Elles ne sont pas encore utilisées par une slide du deck : « Utilisé par » ne liste que les recettes.
**Licence** : photos de la banque d'images de Canva — à vérifier avant toute publication publique du site (GitHub Pages).

| `assets/img/tea-palmeraie.jpg` | Photo de l'étudiant : service à thé rouge et verres d'atay devant une palmeraie (slide « synthèse », en remplacement de `harvest-tea-pour.jpg`) | fournie par l'étudiant | 480×638 | 60 Ko |
| `assets/img/atay-verres-menthe.jpg` | Photo de l'étudiant : deux verres d'atay mousseux et de la menthe sur un plateau (slide « problématique », en remplacement de `harvest-glass-tray.jpg`) | fournie par l'étudiant | 736×920 | 100 Ko |
