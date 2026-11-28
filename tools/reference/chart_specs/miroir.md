# Spécification du graphique « miroir » (Canva 19)

> Fichiers liés : `data/miroir.js` (données) · `tools/data/build_miroir.py` (regénère le fichier et rejoue les assertions) ·
> figure d'origine `figures/f12_the_miroir.png` (+ `.svg`). Tout ce qui est écrit ici a été relu sur les images (figure, image du PPTX,
> rendu `ref-19.png`, export Canva `canva_slide19_export.pdf`), mesuré en rejouant `g_the_miroir` (positions exactes du PNG) ou recalculé depuis les sources brutes ;
> les nombres viennent de `data/miroir.js`. Les espaces dans les nombres de ce document sont des U+202F (espace fine insécable), comme dans le deck.

## 1. Message de la slide

**Titre Canva (exact, `ppt/slides/slide19.xml`)** : « La Chine déclare 3 fois plus de thé vendu que la Mauritanie n'en déclare acheté »
(apostrophe droite `'` comme dans tout le PPTX ; Vidaloka 53,22 pt = 71 px, noir `#000000`, centré, 2 lignes — « La Chine déclare 3 fois plus de thé vendu que la » puis « Mauritanie n'en déclare acheté » —,
interligne 59,61 pt = 79,5 px, boîte x 224,6 · y 31,2 · 1 523,8 × 158,7 px, sans marge intérieure).

Ce que le graphique doit faire comprendre : pour **le même commerce de thé**, la Mauritanie déclare des importations bien plus faibles (**points verts**, « déclaré par la Mauritanie ») que celles que ses
exportateurs déclarent lui avoir vendues (**points orange**, « déclaré par les exportateurs (Chine…) ») ; la **barre grise** entre les deux est l'écart. Chaque année, de 2015 à 2025\*, le point orange est
2,5 à 3,7 fois plus haut que le point vert ; en moyenne **× 3,2** (« 3 fois » dans le titre). Cumulé : 225 M USD déclarés par la Mauritanie contre 725 M USD déclarés par les exportateurs, soit **499 M USD d'écart**.
Il s'agit de **valeurs en dollars** (pas de tonnes : les tonnes sont du même ordre de grandeur des deux côtés).

## 2. Images de référence

| Rôle | Chemin | Remarque |
| --- | --- | --- |
| Figure d'origine (vérité visuelle) | `figures/f12_the_miroir.png` (+ `.svg`) | 1 848 × 1 001 px, 220 dpi, fond transparent ; code : `src/04_graphiques.py`, fonction `g_the_miroir()` ; **régénérée à l'identique** (0 pixel de différence, PNG identique octet pour octet) |
| Image du PPTX | `tools/reference/charts/canva_slide19_chart_image22.png` | 1 664 × 901 px : **la même figure redimensionnée** (écart moyen 0,31 / 255 après mise à la même taille ; aucun texte, nombre ni couleur différent) |
| Rendu de la slide (LibreOffice) | `tools/reference/slides/ref-19.png` | 1 920 × 1 080 px, polices exactes ; **feuilles rognées** par la conversion |
| Export Canva réel de la slide | `tools/reference/canva_slide19_export.pdf` (1 page, 1 440 × 810 pt) | rendu de Canva lui-même : graphique identique ; **les deux feuilles y sont entières** (voir §5) ; titre : ligne 1 x 266 → 1 707, ligne 2 x 516 → 1 457, lignes de base ≈ y 92 et 171 |
| XML de la slide | `tools/reference/pptx_unzipped/ppt/slides/slide19.xml` | position de l'image, du titre et des deux feuilles |

## 3. Provenance des données

| Fichier | Colonnes / clés | Usage |
| --- | --- | --- |
| `data_prep/commerce_annuel.csv` (produit `the`, 2015–2025) | `valeur_usd` (÷ 10⁶ = M USD, **point vert**), `miroir_valeur_usd` (÷ 10⁶, **point orange**), `quantite_t`, `miroir_quantite_t`, `valeur_unitaire_usd_kg_calc`, `miroir_valeur_unitaire_usd_kg_calc`, `ratio_miroir_sur_declare_calc`, `statut_annee` | position des points (**tracée sans aucun arrondi**), étiquettes (arrondies à l'entier), info-bulles |
| `data_prep/miroir_par_pays.csv` (thé, `pays == 'Chine'`) | `valeur_usd` | part de la Chine (info-bulle ; non affichée par la figure) |
| `data_prep/resultats.json` | `prix_unitaires.the_ratio_miroir_moy_2015_2025` (3,2), `the_ratio_miroir_min/max` (2,5 ; 3,7), `the_miroir_musd`, `the_miroir_cumul_2015_2025_musd` (725), `the_declare_cumul_2015_2025_musd` (225), `the_ecart_cumul_2015_2025_musd` (499), `facture.the_musd`, `annee_reference.2024` | texte « valeur × 3,2 », recoupements, encadré d'origine |
| `data_brut/comtrade/mrt_world_YYYY.json` | UN Comtrade, déclaration de la Mauritanie : `cmdCode 0902`, `flowCode M`, `primaryValue` (valeur CAF, USD), `netWgt` (kg) | **valeur déclarée par la Mauritanie** (recalcul indépendant) |
| `data_brut/comtrade/miroir_YYYY.json` | UN Comtrade, exportations déclarées par les partenaires vers la Mauritanie (`partnerCode 478`, `flowCode X`, `cmdCode 0902`), `primaryValue` (valeur FOB) sommée sur tous les déclarants (9 à 18 pays selon l'année) | **valeur déclarée par les exportateurs** (recalcul indépendant) |

Chaîne : UN Comtrade → `src/02_preparer.py` → `commerce_annuel.csv` (+ `miroir_par_pays.csv`) → `src/03_analyser.py` → `resultats.json` ; la figure lit directement le CSV.
**Recalcul indépendant** (fait dans `build_miroir.py`) : la somme des fichiers Comtrade bruts redonne les 22 valeurs annuelles du CSV (écart ≤ 10⁻¹³ M USD) ; moyenne des rapports annuels = 3,2356 ; rapport des cumuls = 3,217.
Seules les **six étiquettes de valeur** sont arrondies (entier) ; les points sont placés sur les valeurs exactes.

### Valeurs (identiques à `data/miroir.js` → `rows[]`) et position sur la slide

`x centre = 387,74 + (année − 2014,5) × 91,496` · `y(v) = 904,03 − v × 6,8306` (v en M USD ; px de scène, précision ± 0,5 px, mise en page **du PNG** : voir §5).

| année | déclaré par la Mauritanie (M USD) | déclaré par les exportateurs (M USD) | écart (M USD) | rapport (miroir ÷ déclaré) | tonnes déclarées | tonnes miroir | part de la Chine | x centre | y point vert | y point orange |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 2015 | 15,19 | 56,47 | 41,28 | 3,72 | 11 579 | 13 005 | 98,6 % | 433,5 | 800,3 | 518,3 |
| 2016 | 18,84 | 61,09 | 42,25 | 3,24 | 16 164 | **3 673** (aberrant) | 98,1 % | 525,0 | 775,3 | 486,8 |
| 2017 | 18,65 | 65,92 | 47,27 | 3,54 | 17 218 | 15 604 | 98,1 % | 616,5 | 776,7 | 453,8 |
| 2018 | 18,88 | 60,80 | 41,92 | 3,22 | 17 453 | 14 240 | 99,1 % | 708,0 | 775,1 | 488,7 |
| 2019 | 20,59 | 64,43 | 43,84 | 3,13 | 18 580 | 14 653 | 98,7 % | 799,5 | 763,4 | 464,0 |
| 2020 | 19,48 | 61,33 | 41,85 | 3,15 | 15 806 | 14 277 | 98,2 % | 891,0 | 771,0 | 485,1 |
| 2021 | 24,29 | 77,15 | 52,86 | 3,18 | 18 659 | 17 744 | 98,5 % | 982,5 | 738,1 | 377,0 |
| 2022 | 22,74 | 57,50 | 34,76 | **2,53** (minimum) | 17 424 | 12 872 | 97,3 % | 1 074,0 | 748,7 | 511,3 |
| 2023 | 22,43 | 67,77 | 45,34 | 3,02 | 17 327 | 15 995 | 99,1 % | 1 165,5 | 750,8 | 441,1 |
| 2024 | 21,43 | 67,11 | 45,67 | 3,13 | 18 339 | 16 057 | 98,3 % | 1 257,0 | 757,6 | 445,6 |
| 2025\* | 22,73 | 85,03 | 62,30 | **3,74** (maximum) | 19 625 | 20 447 | 97,9 % | 1 348,5 | 748,7 | 323,2 |

Cumuls 2015–2025 (valeurs exactes) : déclaré 225,244 M USD · miroir 724,595 M USD · écart **499,351** M USD (→ « 499 », **jamais** 725 − 225 = 500) · rapport des cumuls 3,217 · Chine seule 98,3 % de la valeur miroir, rapport 3,164.
La valeur « × 3,2 » de la figure est la **moyenne des rapports annuels** (3,2356) ; le rapport des cumuls (3,217) donne le même arrondi.

### Utilisation de `data/miroir.js`

| Clé | Contenu | Usage dans le graphique |
| --- | --- | --- |
| `meta.title`, `meta.unit`, `meta.years`, `meta.provisional_year` (2025), `meta.labelled_years` (2015, 2020, 2025) | titre exact, unité, années | titre, `aria-label`, années étiquetées |
| `meta.axes.x` | `domain` [2014,5 ; 2027,8] ; `tick_labels` = 6 objets `{year, text}` (2015, 2017, 2019, 2021, 2023, « 2025* ») | échelle x et graduations affichées |
| `meta.axes.y` | `domain` [0 ; 100] ; `ticks` 0, 20 … 100 | échelle y, grille |
| `meta.canvaChartBox`, `meta.canvaPlotBox`, `meta.ptToScenePx` | boîte de l'image sur la slide, boîte des axes (px de scène), 1 pt de la figure en px | reproduction exacte de la mise en page Canva (§5) |
| `rows[]` | `year`, `declared_musd` (**valeur brute à tracer**), `mirror_musd`, `gap_musd`, `ratio`, `declared_label` / `mirror_label` (texte de l'étiquette de la figure ; `null` hors 2015, 2020, 2025), `declared_t`, `mirror_t`, `declared_usd_kg`, `mirror_usd_kg`, `china_musd`, `china_share_pct`, `note` (2016), `provisional`, `status` | points, barres grises, étiquettes, info-bulles |
| `summary` | `ratio_mean_2015_2025` (3,2), `ratio_mean_raw` (3,2356), `ratio_min/max` (+ année), `cumulative_*` (225 / 725 / 499, valeurs brutes aussi), `china_*`, `year_2024_range_musd` | annotation, info-bulle de l'annotation |
| `labels` | `y_axis`, `series_mirror`, `series_declared`, `gap` : textes exacts (`\n` = saut de ligne) | à afficher tels quels |
| `original` | sous-titre, source et encadré « Ce qu'il faut retenir » de la slide d'origine | facultatif : absent de la slide Canva |

## 4. Inventaire exhaustif de la figure

### 4.1 Cadre

* Toile 8,4 × 4,55 pouces à 220 dpi = 1 848 × 1 001 px, **fond transparent** (fond blanc sur la slide). Police d'origine : Liberation Sans ; version web : Work Sans (voir §9).
* Ni titre, ni sous-titre, ni légende encadrée, ni source, ni cadre dans l'image.
* Conversion typographique : **1 pt de la figure = 2,2713 px de scène** (image posée à l'échelle 0,7433 de la figure à 220 dpi ; 604,8 × 327,6 pt → 1 373,7 × 744,4 px).
* **Mise en page du PNG ≠ mise en page du SVG** : matplotlib recalcule la mise en page (`layout="constrained"`) avec les métriques de texte du moteur de sortie ; la boîte des axes du SVG est décalée de 1 à 9 px (PNG de 1 848 px) par rapport à celle du PNG. Canva affiche le **PNG** : toutes les positions de ce document sont celles du PNG (relues en rejouant `g_the_miroir` avec Agg à 220 dpi, et contrôlées sur `ref-19.png` et l'export Canva : écart ≤ 0,5 px). Ne **pas** caler la slide sur le SVG.

### 4.2 Axes et grille

| Élément | Valeur |
| --- | --- |
| Axe x | étendue **2014,5 → 2027,8** (13,3 ans ; le vide de 2025,5 à 2027,8 loge les deux libellés directs) ; une graduation par année 2015…2025 (sans repère visible, longueur 0) ; étiquettes affichées : **2015, 2017, 2019, 2021, 2023, 2025\*** (une année sur deux + l'année provisoire) ; 11,5 pt = 26,1 px, `#5E5B52`, centrées sous leur année, ligne de base y ≈ 937 (encre y 918,5 → 937,1) |
| Axe y | étendue **0 → 100** ; graduations **0, 20, 40, 60, 80, 100** (dont 100 = sommet du tracé) ; 11,5 pt = 26,1 px, `#5E5B52`, alignées à droite sur x = 374,0 (13,7 px à gauche de l'axe), centrées sur leur trait de grille |
| Libellé de l'axe y | « millions de dollars US courants », pivoté de 90°, 12 pt = 27,3 px, `#5E5B52`, encre x 296,7 → 317,5, y 373,4 → 751,2 (centre y ≈ 562) |
| Traits d'axe | gauche (de 0 à 100) et bas uniquement, `#A7A396`, 0,8 pt = 1,8 px ; haut et droite absents |
| Grille | **horizontale seulement**, `#DEDACB`, 0,7 pt = 1,6 px, de x = 387,7 à 1 604,6 ; traits à 0 (confondu avec l'axe), 20, 40, 60, 80, 100 ; **recouverte** par les barres grises (la grille est sous tout) ; aucune grille verticale |

### 4.3 Marques

| Marque | Description |
| --- | --- |
| **11 barres grises** (« écart ») | trait vertical de `déclaré` à `miroir`, `#DEDACB`, épaisseur **6 pt = 13,6 px**, extrémités plates (non arrondies), sans contour ; dessinées **sous** les points (`zorder` 1) ; elles couvrent la grille (la grille passe derrière) |
| **11 points orange** | cercle `#B9782D` plein, rayon 4,74 pt (surface 90 pt²) + contour de même couleur de 1 pt → Ø ≈ 23,8 px ; centre = (année ; `miroir_musd`) ; dessinés au-dessus des barres |
| **11 points verts** | cercle `#086536` plein, mêmes dimensions ; centre = (année ; `declared_musd`) |

Il n'y a **aucun autre élément graphique** : pas de ligne de moyenne, pas de zone, pas de flèche, pas de légende encadrée, pas de hachure.

### 4.4 Textes (exacts, tous présents dans l'image du PPTX)

Positions = ligne de base à gauche du texte (écriture matplotlib), puis boîte d'encre mesurée sur la scène (px).

| texte exact (\n = saut de ligne) | rôle | ancre en coordonnées de donnée | couleur | taille | graisse | boîte d'encre sur la scène (px) |
| --- | --- | --- | --- | --- | --- | --- |
| `Écart moyen 2015–2025 : valeur × 3,2` | annotation (tiret demi-cadratin « – » entre les années) | (2014,7 ; 94), aligné à gauche, ligne de base | **#171717** | 12,0 pt → 27,3 px | **gras** | x 407,5 → 894,4 · y 237,4 → 267,8 |
| `déclaré par les\nexportateurs (Chine…)` | libellé de la série orange (« … » = U+2026) | (2025,35 ; valeur miroir 2025 = 85,03), aligné à gauche, **centré verticalement** sur le point | #B9782D | 11,0 pt → 25,0 px | gras | ligne 1 x 1 381,2 → 1 555,9 · y 297,6 → 321,4 ; ligne 2 x 1 381,2 → 1 651,8 · y 325,1 → 348,9 |
| `déclaré par la\nMauritanie` | libellé de la série verte | (2025,35 ; valeur déclarée 2025 = 22,73), idem | #086536 | 11,0 pt → 25,0 px | gras | ligne 1 x 1 381,2 → 1 542,5 · y 722,9 → 746,7 ; ligne 2 x 1 382,0 → 1 505,4 · y 750,5 → 769,8 |
| `56` · `61` · `85` | valeur miroir 2015, 2020, 2025 | (année ; miroir + 4), centré, ligne de base | #B9782D | 10,5 pt → 23,8 px | normal | 25 px de large : x 420,9 → 446,1 (2015) · 878,8 → 903,3 (2020) · 1 335,9 → 1 361,2 (2025) ; y 474,6 → 490,9 · 441,1 → 458,2 · 279,0 → 296,1 |
| `15` · `19` · `23` | valeur déclarée 2015, 2020, 2025 | (année ; déclaré − 7), centré, ligne de base | #086536 | 10,5 pt → 23,8 px | normal | x 421,6 → 446,1 · 879,5 → 903,3 · 1 335,9 → 1 361,2 ; y 831,5 → 848,6 · 802,5 → 818,9 · 780,2 → 796,6 |
| `2015` `2017` `2019` `2021` `2023` `2025*` | graduations x | — | #5E5B52 | 11,5 pt → 26,1 px | normal | largeur 55 px (65 px pour « 2025\* »), centrées sur l'année (centres x 433,5 · 616,5 · 799,5 · 982,5 · 1 165,5 · 1 348,5) |
| `0` `20` `40` `60` `80` `100` | graduations y | — | #5E5B52 | 11,5 pt → 26,1 px | normal | fin à x = 374,0 |
| `millions de dollars US courants` | libellé de l'axe y | — | #5E5B52 | 12,0 pt → 27,3 px | normal | pivoté, voir §4.2 |

Les étiquettes de valeur sont des **entiers sans unité**, uniquement pour **2015, 2020 et 2025** (6 étiquettes) ; orange **au-dessus** du point orange, vert **au-dessous** du point vert. 2020 n'a pas de graduation x (ce sont les années impaires qui en ont).
Les textes de la figure n'ont **ni séparateur de milliers** ni nombre ≥ 1 000.

### 4.5 Ce qui n'existe PAS dans la figure (à ne pas ajouter par défaut)

* Aucune valeur sur les 16 autres points (8 années × 2), aucune étiquette de rapport (« × 3,7 »…), aucune ligne de moyenne, aucune légende encadrée, aucun titre d'axe x.
* Rien qui distingue **2025\*** hormis l'astérisque sur la graduation (même couleur, même forme, pas de hachure ni de pointillé).
* Aucune mention de « CAF », « FOB », « Comtrade », « données miroirs » ni du **tonnage** : ces notions sont dans le sous-titre et l'encadré d'origine (absents de la slide Canva) et dans `original`.
* Pas de repère de la Chine seule : « (Chine…) » est tout ce que dit la figure (voir §11).

### 4.6 Éléments conditionnels

« **2025\*** » : l'astérisque marque l'année provisoire (statut CSV : « provisoire (publication récente, révisable) »), sans note sur la slide Canva (la note était dans le sous-titre d'origine : « 2025\* provisoire »).

## 5. Mise en page cible sur la slide Canva

* Image du graphique : x **290,04** · y **204,64** · largeur **1 373,67** · hauteur **744,36** px de scène (`meta.canvaChartBox`) ; feuilles décoratives (image `image2.png`, boîtes avant rotation de 23,65°) en bas à gauche (x −93,2 → 248, y 770,9 → 1 218,4) et à droite (x 1 674,2 → 1 790,4, y 551,9 → 704,3).
  **Dans l'export Canva réel** (`canva_slide19_export.pdf`), les feuilles sont entières : la grande en bas à gauche pointe vers (285, 843) et déborde de la scène à gauche et en bas ; la petite à droite occupe environ x 1 705 → 1 775, y 542 → 700. Le rendu LibreOffice `ref-19.png` les rogne : se fier à l'export Canva.
* Boîte du tracé (axes) sur la scène : **x 387,7 (2014,5) → 1 604,6 (2027,8) · y 221,0 (v = 100) → 904,0 (v = 0)** (relue sur le PNG, précision ± 0,5 px ; `meta.canvaPlotBox`) ; mesurée sur l'export Canva : axe y à x = 387, fin des traits à x = 1 605, axe x à y = 904–905.
* Formules : `x_scène(année) = 387,74 + (année − 2014,5) × 91,496` ; `y_scène(v) = 904,03 − v × 6,8306` (v en M USD). Pas entre deux années : 91,50 px (centres : 433,5 en 2015 → 1 348,5 en 2025).
* Titre : boîte y 31 → 190 ; le haut du tracé (y = 221, graduation « 100 ») est 31 px sous cette boîte ; sous les graduations de l'axe x (fin à y ≈ 937) l'image s'arrête à y = 948,7 et la slide reste vide jusqu'en bas (y = 1 080).
* Libellés directs : **à droite** de la colonne 2025 (début à x = 1 380,5 ; ink dès 1 381,2), à 32 px du centre du point ; la ligne « exportateurs (Chine…) » se termine à x = 1 651,8 (**au-delà du bord droit du tracé**, 1 604,6) mais avant la feuille de droite (qui est à y ≥ 542, donc plus bas).
* Textes de valeur : la ligne de base de « 85 » est à y = 296,1, soit ≈ 15 px au-dessus du bord haut du point orange 2025 (centre y = 323,2, rayon extérieur 11,9 px) ; « 23 » (encre 780 → 797) est à ≈ 20 px sous le point vert (centre 748,7).

## 6. Étapes narratives proposées (`steps: 2`)

| État | Ce qui est visible (cumulatif) | Mouvement suggéré | Pourquoi |
| --- | --- | --- | --- |
| **0** (entrée) | axes, grille, « millions de dollars US courants » ; **points verts** 2015 → 2025 ; étiquettes vertes « 15 », « 19 », « 23 » ; libellé « déclaré par la Mauritanie » | les points verts apparaissent de gauche à droite (rebond `spring`, 70 ms d'écart) ; les étiquettes en fondu | on pose d'abord ce que la Mauritanie déclare : une valeur basse et stable (15 → 23 M USD) |
| **1** | + **points orange** 2015 → 2025 ; **barres grises** ; étiquettes orange « 56 », « 61 », « 85 » ; libellé « déclaré par les exportateurs (Chine…) » | chaque point orange **monte depuis son point vert** en tirant la barre grise (800 ms, `out`, 70 ms d'écart) ; étiquettes puis libellé en fondu | le même commerce, déclaré par l'autre côté : l'écart apparaît visuellement |
| **2** (final = figure) | + annotation « **Écart moyen 2015–2025 : valeur × 3,2** » | balayage de gauche à droite (`wipe-x`, 500 ms) ; le « 3,2 » compte de 1,0 à 3,2 (1 décimale, `kit.fr`) | c'est le message du titre : « 3 fois plus » |

`final()` et `?print` = état 2. `step(i)` est idempotent : l'état 2 contient 0 et 1. `reduced` : états finaux immédiats.
Durée prévue (script oral) : 40 s. Transition orale actuelle (`data/notes.js`, reprise du script d'origine) : « Fin du deuxième verre : deux fournisseurs, une facture qui double, des chiffres fragiles. Troisième verre : quel est le véritable impact ? » — **elle ne colle plus à l'ordre Canva** (miroir est suivie de `budgets`, puis de la slide-verre 3) : à signaler à l'auteur des notes.

## 7. Contenu d'info-bulle recommandé (survol ou focus d'une colonne d'année)

```
2020
Déclaré par la Mauritanie : 19,5 M USD  (15 806 t ; 1,23 USD/kg)       (pastille verte)
Déclaré par les exportateurs : 61,3 M USD  (14 277 t ; 4,30 USD/kg)    (pastille orange)
Écart : 41,9 M USD — valeur × 3,1
dont Chine : 98 % de la valeur côté exportateurs
```

Format : `kit.fr(valeur, 1)` + « M USD » ; rapport `kit.fr(ratio, 1)` (3,1483 → « 3,1 » ; 3,0218 → « 3,0 ») ; part de la Chine arrondie à l'entier ; tonnes entières (U+202F) ; valeur unitaire à 2 décimales (`declared_usd_kg`, `mirror_usd_kg`).
**2016** : écrire « 16 164 t déclarées ; 3 673 t côté exportateurs (quantité aberrante : valeur unitaire non significative) » et **ne pas** afficher le 16,63 USD/kg ; **2025** : titre « 2025\* — provisoire ».
Survol de l'annotation « valeur × 3,2 » : « Rapport annuel : de 2,5 (2022) à 3,7 (2025 : 3,74 ; 2015 : 3,72) · cumul 2015–2025 : 225 M USD déclarés contre 725 M USD côté exportateurs, soit 499 M USD d'écart ».
Survol d'un libellé de série : « déclaré par la Mauritanie : importations (valeur CAF, Comtrade) » / « déclaré par les exportateurs : exportations vers la Mauritanie (valeur FOB, « données miroirs ») ; la Chine pèse 98 % de ce total ».

## 8. Interactions recommandées

1. **Survol / focus d'une colonne** (zone de 91 px de large centrée sur l'année) : info-bulle ci-dessus ; les autres années passent à 45 % d'opacité (points et barre) ; le point survolé grossit de 12 % (jamais de nouvelle couleur).
2. **Clic sur un libellé de série** (« déclaré par la Mauritanie » ou « … exportateurs ») : isole la série (l'autre à 25 %, la barre grise reste) ; second clic = retour ; accessible au clavier (`button`, `aria-pressed`).
3. **Survol de l'annotation « valeur × 3,2 »** : les 11 barres grises s'épaississent à 18 px et l'info-bulle du §7 s'affiche ; aucun nombre nouveau n'est dessiné dans le graphique.
4. **Case « Chine seule »** (facultatif, désactivée par défaut) : remplace la valeur orange par `china_musd` (97 à 99 % de la valeur) pour réconcilier le titre (« La Chine ») avec la figure (« exportateurs (Chine…) ») ; hors état de repos et d'impression.
5. **Clavier** : le groupe est focusable (`role="img"` + `aria-label` « Valeur du thé déclarée par la Mauritanie et par ses exportateurs, 2015–2025 : en moyenne 3,2 fois plus côté exportateurs ») ; ← / → change d'année, Échap quitte ; chaque point a un `aria-label` (« 2020 : déclaré par la Mauritanie 19,5 M USD ; déclaré par les exportateurs 61,3 M USD »).

## 9. Pièges de fidélité

1. **Valeurs brutes** : placer les points sur `declared_musd` / `mirror_musd` (9 décimales) ; seules les 6 étiquettes sont arrondies (JavaScript : `Math.round(56,47)` = 56, 61,33 → 61, 85,03 → 85, 15,19 → 15, 19,48 → 19, 22,73 → 23 ; aucun cas à 0,5).
2. **Six étiquettes seulement**, centrées sur l'année, orange **au-dessus** (valeur + 4) et vert **au-dessous** (valeur − 7) ; ne pas étiqueter les autres années.
3. **Une année sur deux sur l'axe x**, plus « 2025* » ; les étiquettes de valeur de **2020** tombent entre « 2019 » et « 2021 ».
4. **L'axe x s'étend à 2027,8** pour loger les libellés directs : ne pas le rogner à 2025,5 ; les libellés sont **à droite** de la colonne 2025, centrés verticalement sur leur point (orange à y = 323, vert à y = 749 ; début du texte à x = 1 380,5).
5. **Barres grises** : 13,6 px, extrémités plates, entre les **centres** des deux points, **sous** les points et **au-dessus** de la grille ; la grille ne doit pas les traverser.
6. **« × 3,2 » = moyenne des rapports annuels** (3,2356), pas le rapport des cumuls (3,217) : l'arrondi est le même ; « Écart moyen 2015–2025 : valeur × 3,2 » (tiret demi-cadratin, « × » U+00D7, virgule décimale) en **noir `#171717` gras**, pas orange.
7. **« 499 M USD », pas « 500 »** : valeurs exactes 724,595 − 225,244 = 499,351 ; ne pas recalculer à partir des cumuls arrondis (725 − 225 = 500).
8. **Largeurs avec Work Sans (même taille)** : « exportateurs (Chine…) » 278,8 px (Liberation : 269,3), « déclaré par les » 183,3 (175,0), « Mauritanie » 133,5 (124,9), annotation noire 502 px (481, × 1,04), « millions de dollars US courants » 420 px (374, × 1,12) ; la ligne la plus longue se termine alors à x ≈ 1 659, soit 5 px avant le bord droit de l'image d'origine (1 663,7) : aucune gêne (rien à droite à cette hauteur ; la feuille de droite est plus bas).
9. **Couleurs** : orange `#B9782D` pour la série « exportateurs » **et** son libellé ; vert profond `#086536` pour la série « Mauritanie » **et** son libellé ; gris `#DEDACB` pour l'écart. Le vert est celui du graphique (`#086536`), pas celui de la marque (`#05602D`).
10. **Séparateur / signes** : aucun nombre ≥ 1 000 dans la figure ; si l'info-bulle en affiche (tonnes), utiliser U+202F ; « − » U+2212 pour une éventuelle différence négative (aucune ici : l'orange est **toujours** au-dessus du vert).
11. **Pas de hachure ni de différence pour 2025\*** dans la figure ; la note « * 2025 provisoire » est un ajout facultatif et signalé.

## 10. Vérifications chiffrées pour un relecteur (DOM final, dernier état)

Attributs `data-*` recommandés : `data-year`, `data-series` (`declared` | `mirror` | `gap`), `data-value` (valeur brute en M USD, 6 décimales), `data-label` (texte de l'étiquette).

| Valeur / texte | Où elle doit apparaître |
| --- | --- |
| « 56 » · « 61 » · « 85 » (orange, normal) | au-dessus des points orange 2015, 2020, 2025 ; **aucune autre** étiquette orange |
| « 15 » · « 19 » · « 23 » (vert, normal) | au-dessous des points verts 2015, 2020, 2025 ; **aucune autre** étiquette verte |
| déclaré (M USD) 15,2 · 18,8 · 18,6 · 18,9 · 20,6 · 19,5 · 24,3 · 22,7 · 22,4 · 21,4 · 22,7 | points verts, années 2015 → 2025 (valeurs brutes à 1 décimale) |
| miroir (M USD) 56,5 · 61,1 · 65,9 · 60,8 · 64,4 · 61,3 · 77,1 · 57,5 · 67,8 · 67,1 · 85,0 | points orange, années 2015 → 2025 |
| 11 barres grises `#DEDACB`, épaisseur 13,6 px | de y(déclaré) à y(miroir) pour chaque année |
| « déclaré par les » / « exportateurs (Chine…) » | libellé orange `#B9782D` gras, 2 lignes, x ≈ 1 381, centré sur y ≈ 323 |
| « déclaré par la » / « Mauritanie » | libellé vert `#086536` gras, 2 lignes, x ≈ 1 381, centré sur y ≈ 749 |
| « Écart moyen 2015–2025 : valeur × 3,2 » | noir `#171717` gras, 27 px, x ≈ 407, ligne de base y ≈ 262 (encre y 237 → 268) |
| « 2015 », « 2017 », « 2019 », « 2021 », « 2023 », « 2025* » | étiquettes de l'axe x (et aucune autre) |
| « 0 », « 20 », « 40 », « 60 », « 80 », « 100 » + « millions de dollars US courants » | axe y |
| titre : « La Chine déclare 3 fois plus de thé vendu que la Mauritanie n'en déclare acheté » | titre de la slide |
| calculs | moyenne des rapports annuels 3,2356 → 3,2 · cumuls 225 / 725 / 499 M USD · min 2,53 (2022) · max 3,74 (2025) · 3,2 → « 3 fois » (arrondi à 0 décimale) |
| positions (± 3 px) | point orange 2025 : (1 348, 323) · point vert 2025 : (1 348, 749) · point orange 2021 : (982, 377) · point vert 2015 : (433, 800) · axe y : x ≈ 388 · axe x : y ≈ 904 · grille 100 : y ≈ 221 |
| si l'infobulle est affichée sur 2020 | « 19,5 M USD » · « 61,3 M USD » · « 41,9 M USD » · « × 3,1 » · « 98 % » |
| si le panneau « détails » est affiché | « 499 M » (« USD d'écart cumulé 2015–2025 (miroir − déclaré) ») · « 2024 : 18 339 t déclarées ici, 15 860 t côté chinois ; 1,2 USD/kg déclarés contre ≈ 4,3 USD/kg côté chinois » · « la facture réelle du thé 2024 se situe entre 21 et 67 M USD » |

## 11. Écarts et ambiguïtés

* **« La Chine » (titre) ≠ « exportateurs (Chine…) » (figure).** Les points orange cumulent **tous** les pays déclarants (9 à 18 selon l'année) ; la Chine en représente **97 à 99 %** de la valeur chaque année (98,3 % sur 2015–2025) :
  le titre reste exact pour la Chine seule (rapport des cumuls 3,16 → « 3 fois »). Recommandation : laisser le titre et la figure tels quels ; donner la part de la Chine dans l'info-bulle (§7) et l'option du §8.4.
* **« 3 fois plus de thé vendu » : c'est un écart de valeur (USD), pas de quantité.** Le titre ne dit pas « en valeur » ; seuls l'axe (« millions de dollars US courants ») et l'annotation (« valeur × 3,2 ») le précisent. Les tonnes concordent à peu près des deux côtés
  (tonnes miroir ÷ tonnes déclarées : de 0,74 en 2022 à 1,12 en 2015, hors 2016). À signaler à l'auteur : lire le titre à l'oral comme « 3 fois plus **en valeur** » ; l'encadré d'origine (« Mêmes tonnes, pas même prix ») le dit en toutes lettres.
* **2016 : quantité miroir aberrante** (3 673 t, contre 12 872 à 20 447 t les autres années ; valeur unitaire miroir 16,63 USD/kg). La **valeur** 2016 (61,1 M USD) est cohérente avec les autres années : le rapport en valeur n'est pas affecté ; seule l'info-bulle (tonnes, USD/kg) l'est.
* **2025\* provisoire** : c'est l'année du **rapport maximal** (3,74) ; l'astérisque est la seule trace dans la figure. La valeur exportateurs 2025 (85,0) dépasse nettement les années précédentes (56,5 à 77,1).
* **Sens de l'écart** : une valeur CAF (importation, à l'arrivée) devrait dépasser la valeur FOB (exportation, au départ) ; ici c'est l'inverse, chaque année. Les données ne permettent pas de conclure (sous-évaluation à l'import ou surfacturation à l'export) : ne pas l'écrire sur la slide ; la phrase est dans le script oral et `original`.
* **Figure d'origine ≠ image du PPTX** : aucune différence (même figure redimensionnée) ; rendu LibreOffice (`ref-19.png`) et export Canva identiques pour le graphique, **différents pour les feuilles** (voir §5).
* **Sous-titre, source, encadré** de la slide d'origine absents de la slide Canva (décision de l'auteur) : texte dans `data/miroir.js` → `original` ; à n'afficher que sur demande (« Détails »), jamais dans l'état de repos.
* **Cohérence titre ↔ figure** : 3,2356 → « 3 fois » ; la figure donne bien × 3,2 ; chaque année l'orange est au-dessus du vert (rapport de 2,5 à 3,7).

## 12. Question « À votre avis ? » suggérée (`predict`, désactivée par défaut)

« Pour le thé, combien de fois plus de valeur les exportateurs déclarent-ils avoir vendue à la Mauritanie que celle qu'elle déclare avoir achetée ? » — options : × 1 (les deux déclarations concordent) · × 1,5 · **× 3** (bonne réponse) · × 10.
Explication : « En moyenne × 3,2 sur 2015–2025 : 725 M USD déclarés par les exportateurs contre 225 M USD par la Mauritanie. Les tonnes, elles, concordent à peu près. »
