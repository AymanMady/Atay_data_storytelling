# Spécification du graphique « diabete » (Canva 22)

> Fichiers liés : `data/diabete.js` (données) · `tools/data/build_diabete.py` (regénère le fichier et rejoue les assertions) ·
> figure d'origine `figures/f19_diabete_nombre.png` (+ `.svg`). Tout ce qui est écrit ici a été relu sur les images (figure, image du PPTX,
> rendu `ref-22.png`), mesuré en rejouant `g_diabete` (positions exactes du PNG) ou recalculé depuis les sources brutes ; les nombres viennent de `data/diabete.js`.
> Les espaces dans les nombres de ce document sont des U+202F (espace fine insécable), comme dans le deck.

## 1. Message de la slide

**Titre Canva (exact, `ppt/slides/slide22.xml`)** : « Environ 248 000 adultes vivent avec le diabète, 6 fois plus qu'en 1990 »
(apostrophe droite `'` comme dans tout le PPTX ; Vidaloka 53,22 pt = 71 px, noir `#000000`, centré, 2 lignes — « Environ 248 000 adultes vivent avec le diabète, 6 fois plus » puis « qu'en 1990 » —,
interligne 59,61 pt = 79,5 px, boîte x 77,4 · y 31,2 · 1 785,9 × 158,7 px, sans marge intérieure).

Ce que le graphique doit faire comprendre : le **nombre estimé d'adultes diabétiques** (18 ans et plus) est passé d'environ **42 000 en 1990 à environ 248 000 en 2022**
(41 547 → 248 328, soit × 5,98 : « × 6 en 32 ans »). La hausse est l'effet de **deux moteurs** qui se multiplient : la population adulte (× 2,6 : 937 913 → 2 449 323)
et la prévalence brute (× 2,3 : 4,4 % → 10,1 % des 18 ans et plus). 2,6 × 2,3 = 5,98 ≈ 6 : le résultat est exactement le produit des deux facteurs (nombre = prévalence × population).
C'est une **estimation modélisée** (prévalence OMS × population ONU), d'où « environ » dans le titre.

## 2. Images de référence

| Rôle | Chemin | Remarque |
| --- | --- | --- |
| Figure d'origine (vérité visuelle) | `figures/f19_diabete_nombre.png` (+ `.svg`) | 1 848 × 1 001 px, 220 dpi, fond transparent ; code : `src/04_graphiques.py`, fonction `g_diabete()` ; **régénérée à l'identique** (0 pixel de différence, PNG identique octet pour octet) |
| Image du PPTX | `tools/reference/charts/canva_slide22_chart_image24.png` | 1 664 × 901 px : **la même figure redimensionnée** (écart moyen 0,42 / 255 après mise à la même taille ; aucun texte, nombre ni couleur différent) |
| Rendu de la slide Canva | `tools/reference/slides/ref-22.png` | 1 920 × 1 080 px, polices exactes |
| XML de la slide | `tools/reference/pptx_unzipped/ppt/slides/slide22.xml` | position de l'image, du titre et des deux feuilles |
| Ancienne version de la slide (avec zone d'incertitude et encadré) | `apercu_slides/slide_18.png` | **périmée** : voir §11 (la figure actuelle n'a plus la zone orange) |

## 3. Provenance des données

| Fichier | Colonnes / clés | Usage |
| --- | --- | --- |
| `data_prep/diabete_nombre.csv` (33 lignes, 1990–2022) | `diabetiques_18_plus_calc` (= `prevalence_brute_18_pct` ÷ 100 × `population_18_plus`, en personnes), `prevalence_brute_18_pct`, `population_18_plus`, `diabetiques_bas_calc`, `diabetiques_haut_calc` | hauteur de chaque barre (**tracée sans arrondi, en milliers**), étiquettes, info-bulles ; bornes OMS **non dessinées** |
| `data_prep/resultats_complements.json` → `diabete` | `nb_1990/2000/2010/2022` (arrondis au millier), `x_nb_1990_2022` (6), `x_pop_adulte_1990_2022` (2,6), `x_prevalence_1990_2022` (2,3), `prevalence_brute_1990/2022` (4,4 ; 10,1), `nb_2022_bas/haut` (102 000 ; 471 000), `nb_30_plus_2022`… | textes des repères et de l'annotation (la figure les lit ici), recoupement |
| `data_brut/oms_NCD_DIABETES_PREVALENCE_CRUDE.json` | OMS, Global Health Observatory (NCD-RisC) : prévalence **brute**, Mauritanie (`MRT`), les deux sexes, `AGEGROUP_YEARS18-PLUS`, `NumericValue` / `Low` / `High` | source de la prévalence |
| `data_brut/wpp2024_population_age5_MRT.csv` | ONU WPP 2024, variante « Medium », `PopTotal` (en milliers) par groupe de 5 ans : 18 ans et plus = groupes 20+ + **2/5 du groupe 15–19** | source de la population adulte |

Chaîne : OMS (`oms_NCD_DIABETES_PREVALENCE_CRUDE.json`) + ONU (`wpp2024_population_age5_MRT.csv`) → `src/03b_complements.py` (§C « Diabète ») → `diabete_nombre.csv` + `resultats_complements.json` → `g_diabete()` (`src/04_graphiques.py`).
**Recalcul indépendant** (fait dans `build_diabete.py`) : prévalence brute (JSON OMS) × population 18+ (CSV WPP) redonne les 33 valeurs du CSV avec un écart maximal de 10⁻¹⁰ personne ;
×6 = 5,977 ; ×2,6 = 2,611 ; ×2,3 = 2,289. Les valeurs de la figure sont donc exactes, pas seulement cohérentes entre elles.

Seules les **quatre étiquettes de repère** sont arrondies (au millier) ; toutes les barres sont tracées avec la valeur exacte.

### Valeurs (identiques à `data/diabete.js` → `bars.rows[]`) et position sur la slide

`x centre = 411,71 + (année − 1989,2) × 37,268` · `y sommet = 927,03 − nombre ÷ 1 000 × 1,44286` (px de scène, précision ± 0,5 px, mise en page **du PNG** : voir §5).

| année | nombre exact (personnes) | ≈ au millier | prévalence brute (%) | adultes 18 ans + | OMS bas – haut | x centre | y sommet |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1990 | 41 547 | 42 000 | 4,43 | 937 913 | 20 000 – 73 000 | 441,5 | 867,1 |
| 1991 | 43 515 | 44 000 | 4,50 | 967 894 | 21 000 – 75 000 | 478,8 | 864,2 |
| 1992 | 46 126 | 46 000 | 4,55 | 1 014 385 | 23 000 – 78 000 | 516,1 | 860,5 |
| 1993 | 49 048 | 49 000 | 4,60 | 1 066 038 | 25 000 – 82 000 | 553,3 | 856,3 |
| 1994 | 51 682 | 52 000 | 4,67 | 1 106 935 | 27 000 – 86 000 | 590,6 | 852,5 |
| 1995 | 54 008 | 54 000 | 4,75 | 1 136 790 | 29 000 – 89 000 | 627,9 | 849,1 |
| 1996 | 55 926 | 56 000 | 4,85 | 1 153 491 | 30 000 – 92 000 | 665,1 | 846,3 |
| 1997 | 58 151 | 58 000 | 4,94 | 1 177 136 | 32 000 – 95 000 | 702,4 | 843,1 |
| 1998 | 60 798 | 61 000 | 5,02 | 1 210 282 | 34 000 – 98 000 | 739,7 | 839,3 |
| 1999 | 63 654 | 64 000 | 5,11 | 1 246 861 | 36 000 – 102 000 | 776,9 | 835,2 |
| 2000 | 66 756 | 67 000 | 5,19 | 1 287 177 | 38 000 – 106 000 | 814,2 | 830,7 |
| 2001 | 69 790 | 70 000 | 5,28 | 1 321 369 | 40 000 – 110 000 | 851,5 | 826,3 |
| 2002 | 72 781 | 73 000 | 5,39 | 1 350 164 | 42 000 – 113 000 | 888,7 | 822,0 |
| 2003 | 76 029 | 76 000 | 5,51 | 1 381 062 | 44 000 – 118 000 | 926,0 | 817,3 |
| 2004 | 79 507 | 80 000 | 5,63 | 1 413 348 | 47 000 – 123 000 | 963,3 | 812,3 |
| 2005 | 83 276 | 83 000 | 5,75 | 1 447 265 | 50 000 – 127 000 | 1 000,5 | 806,9 |
| 2006 | 87 388 | 87 000 | 5,89 | 1 483 010 | 53 000 – 132 000 | 1 037,8 | 800,9 |
| 2007 | 91 915 | 92 000 | 6,04 | 1 520 965 | 56 000 – 138 000 | 1 075,1 | 794,4 |
| 2008 | 97 680 | 98 000 | 6,22 | 1 569 248 | 60 000 – 147 000 | 1 112,3 | 786,1 |
| 2009 | 104 757 | 105 000 | 6,44 | 1 626 851 | 64 000 – 159 000 | 1 149,6 | 775,9 |
| 2010 | 112 306 | 112 000 | 6,67 | 1 684 384 | 68 000 – 170 000 | 1 186,9 | 765,0 |
| 2011 | 120 314 | 120 000 | 6,91 | 1 741 454 | 73 000 – 183 000 | 1 224,1 | 753,4 |
| 2012 | 128 805 | 129 000 | 7,16 | 1 798 145 | 77 000 – 197 000 | 1 261,4 | 741,2 |
| 2013 | 137 168 | 137 000 | 7,40 | 1 853 322 | 80 000 – 212 000 | 1 298,7 | 729,1 |
| 2014 | 145 573 | 146 000 | 7,63 | 1 908 425 | 83 000 – 228 000 | 1 335,9 | 717,0 |
| 2015 | 154 822 | 155 000 | 7,87 | 1 966 110 | 86 000 – 245 000 | 1 373,2 | 703,6 |
| 2016 | 164 973 | 165 000 | 8,14 | 2 026 429 | 89 000 – 265 000 | 1 410,5 | 689,0 |
| 2017 | 175 971 | 176 000 | 8,42 | 2 089 422 | 92 000 – 287 000 | 1 447,7 | 673,1 |
| 2018 | 187 956 | 188 000 | 8,72 | 2 155 193 | 95 000 – 315 000 | 1 485,0 | 655,8 |
| 2019 | 201 077 | 201 000 | 9,04 | 2 223 848 | 97 000 – 348 000 | 1 522,3 | 636,9 |
| 2020 | 215 351 | 215 000 | 9,38 | 2 295 082 | 98 000 – 385 000 | 1 559,6 | 616,3 |
| 2021 | 230 883 | 231 000 | 9,75 | 2 369 017 | 101 000 – 425 000 | 1 596,8 | 593,9 |
| 2022 | 248 328 | **248 000** | 10,14 | 2 449 323 | 102 000 – 471 000 | 1 634,1 | 568,7 |

Le nombre croît **chaque année** (33 barres strictement croissantes) : aucune rupture, aucune année manquante, aucune valeur provisoire signalée.

### Utilisation de `data/diabete.js`

| Clé | Contenu | Usage dans le graphique |
| --- | --- | --- |
| `meta.title` / `meta.titleTypo` | titre Canva exact (espaces ordinaires) / variante avec U+202F dans « 248 000 » | titre de la slide / `aria-label` |
| `meta.canvaChartBox` | `{x 313,05 ; y 227,64 ; w 1373,67 ; h 744,36}` (px de scène) | position de l'image d'origine sur la slide Canva (le graphique D3 occupe la même zone) |
| `meta.canvaPlotBox`, `meta.ptToScenePx` | `{x0 411,7 ; x1 1663,9 ; yTop 234,5 ; yBottom 927,0}` (boîte des axes sur la scène, relue sur le PNG) ; 1 pt de la figure = 2,2713 px | reproduction exacte de la mise en page Canva (§5) |
| `meta.uncertainty` | `drawn: false` + note | rappel : la zone d'incertitude n'est **pas** dans la figure actuelle (§11) |
| `axis.x` | `min` 1989,2 · `max` 2022,8 · `ticks`/`tickLabels` : 1990, 1995, 2000, 2005, 2010, 2015, **2022** | échelle x et graduations affichées |
| `axis.y` | `min` 0 · `max` 480 · `ticks` 0, 100, 200, 300, 400 · `unitDivisor` 1000 · `label` | échelle y **en milliers**, grille, libellé |
| `bars.widthYears` / `color` / `highlightYear` / `highlightColor` | 0,72 · `#AFC49A` · 2022 · `#B9782D` | barres |
| `bars.rows[]` | `year`, `count` (**personnes, valeur brute à tracer ÷ 1 000**), `prevalencePct`, `population18Plus`, `low`, `high` | barres, info-bulles ; `low`/`high` jamais dessinés par défaut |
| `labels[]` | 4 repères `{year, count, text, figureText, dy 8, fontPt, bold, color}` | étiquettes 1990, 2000, 2010 (gris) et 2022 (orange gras) |
| `annotation.headline` / `.detail` | textes exacts (`text`, `lines`), position en unités de données (`x` 1990,6 ; `y` 420 / 385), `fontPt`, `color`, `anchorV` | « × 6 en 32 ans » et la décomposition |
| `facts` | ×6 / ×2,6 / ×2,3 (arrondis et exacts), 46 % de la hausse due à la prévalence, 30 ans et plus, 11 300 par an | info-bulles ; encadré d'origine |
| `panelOriginal` | sous-titre, source, encadré d'origine (**absents de Canva**) | facultatif, jamais dans l'état de repos |

## 4. Inventaire exhaustif de la figure

### 4.1 Cadre

* Toile 8,4 × 4,55 pouces à 220 dpi = 1 848 × 1 001 px, **fond transparent** (fond blanc sur la slide). Police d'origine : Liberation Sans ; version web : Work Sans (voir §9).
* Ni titre, ni sous-titre, ni légende, ni source, ni cadre dans l'image.
* Conversion typographique : **1 pt de la figure = 2,2713 px de scène** (image posée à l'échelle 0,7433 de la figure à 220 dpi ; 604,8 × 327,6 pt → 1 373,7 × 744,4 px).
* **Mise en page du PNG ≠ mise en page du SVG** (matplotlib recalcule la mise en page `constrained` avec les métriques de texte du moteur de sortie ; écart ≤ 1 px ici, jusqu'à 9 px sur la figure « miroir ») : Canva affiche le **PNG**, toutes les positions de ce document sont celles du PNG (relues en rejouant `g_diabete` avec Agg à 220 dpi ; écart ≤ 0,5 px contrôlé sur `ref-22.png`).

### 4.2 Axes et grille

| Élément | Valeur |
| --- | --- |
| Axe x | étendue **1989,2 → 2022,8** (33,6 ans) ; graduations **uniquement** 1990, 1995, 2000, 2005, 2010, 2015 et **2022** (la graduation 2020 n'existe pas : la dernière est 2022, dernière barre) ; 11,5 pt = 26,1 px, `#5E5B52`, centrées sous la barre de l'année, encre y 941,5 → 960,1 (≈ 14 px sous l'axe) ; aucun repère (longueur 0) ; les autres années n'ont pas de graduation |
| Axe y | étendue **0 → 480** (en milliers) ; graduations **0, 100, 200, 300, 400** (pas de « 500 », pas de « 480 ») ; 11,5 pt = 26,1 px, `#5E5B52`, alignées à droite sur x = 397,8 (13,9 px à gauche de l'axe), centrées sur leur trait de grille |
| Libellé de l'axe y | « milliers d'adultes diabétiques (18 ans +) », pivoté de 90°, 12 pt = 27,3 px, `#5E5B52`, encre x 319,7 → 347,2, centré verticalement sur y ≈ 580,5 (étendue 338,4 → 822,5) |
| Traits d'axe | gauche (de y = 0 à y = 480) et bas uniquement, `#A7A396`, 0,8 pt = 1,8 px ; haut et droite absents |
| Grille | **horizontale seulement**, `#DEDACB`, 0,7 pt = 1,6 px, derrière les barres, de x = 411,7 à 1 663,9 ; traits à 0 (confondu avec l'axe), 100, 200, 300, 400 ; aucune grille verticale |

### 4.3 Marques

| Marque | Description |
| --- | --- |
| **33 barres** (1990 → 2022) | largeur **0,72 an = 26,8 px**, pas 37,27 px (écart libre 10,4 px), centrées sur l'année, ancrées à y = 0, sans bordure, sans hachure, sans ombre ; **sauge `#AFC49A`** pour 1990 → 2021 (32 barres), **orange `#B9782D`** pour 2022 (1 barre) |
| Hauteur | nombre ÷ 1 000 (milliers) : de 41,5 (1990, 59,9 px) à 248,3 (2022, 358,2 px) |

Il n'y a **aucun autre élément graphique** : pas de ligne, pas de marqueur, pas de flèche, pas de zone colorée.

### 4.4 Textes (exacts, tous présents dans l'image du PPTX)

Positions = ligne de base à gauche du texte (écriture matplotlib), puis boîte d'encre mesurée sur la scène (px).

| texte exact (\n = saut de ligne) | rôle | ancre en coordonnées de donnée | couleur | taille | graisse | boîte d'encre sur la scène (px) |
| --- | --- | --- | --- | --- | --- | --- |
| `42 000` | repère 1990 | (1990 ; 41,5 + 8), centré, ligne de base | #5E5B52 | 10,5 pt → 23,8 px | normal | x 405,2 → 477,3 · y 838,9 → 856,0 |
| `67 000` | repère 2000 | (2000 ; 66,8 + 8), centré | #5E5B52 | 10,5 pt → 23,8 px | normal | x 778,4 → 850,5 · y 802,5 → 819,6 |
| `112 000` | repère 2010 | (2010 ; 112,3 + 8), centré | #5E5B52 | 10,5 pt → 23,8 px | normal | x 1 145,6 → 1 228,8 · y 737,0 → 753,4 |
| `248 000` | repère 2022 | (2022 ; 248,3 + 8), centré | **#B9782D** | 11,0 pt → 25,0 px | **gras** | x 1 589,3 → 1 679,3 · y 540,0 → 557,1 |
| `× 6 en 32 ans` | titre d'annotation | (1990,6 ; 420), aligné à gauche, ligne de base | **#B9782D** | 15,0 pt → 34,1 px | **gras** | x 465,4 → 678,8 · y 296,8 → 321,3 |
| `population adulte × 2,6   ×   prévalence brute × 2,3` | détail, ligne 1 (3 espaces de chaque côté du second ×) | (1990,6 ; 385), aligné à gauche, **ancré en haut** | #5E5B52 | 10,5 pt → 23,8 px | normal | x 465,4 → 1 001,4 · y 375,6 → 398,7 |
| `(4,4 % → 10,1 % des 18 ans et plus)` | détail, ligne 2 (interligne 1,4 : lignes de base à 31,2 px) | idem | #5E5B52 | 10,5 pt → 23,8 px | normal | x 465,4 → 852,7 · y 406,9 → 429,9 |
| `1990` `1995` `2000` `2005` `2010` `2015` `2022` | graduations x | — | #5E5B52 | 11,5 pt → 26,1 px | normal | largeur 54–55 px, centrées sur l'année (centres x 441,5 · 627,9 · 814,2 · 1 000,5 · 1 186,9 · 1 373,2 · 1 634,1) ; encre y 941,5 → 960,1 |
| `0` `100` `200` `300` `400` | graduations y | — | #5E5B52 | 11,5 pt → 26,1 px | normal | fin à x = 397,8 |
| `milliers d'adultes diabétiques (18 ans +)` | libellé de l'axe y | — | #5E5B52 | 12,0 pt → 27,3 px | normal | pivoté, voir §4.2 |

Les étiquettes de repère sont **centrées sur leur barre** et posées 8 milliers (11,5 px) au-dessus de son sommet. Seules 4 barres sur 33 portent une valeur.
La flèche « → » est le caractère U+2192 (petite flèche dans Liberation Sans). Les textes de la figure utilisent le séparateur d'espace ordinaire ; le deck utilise U+202F (§9).

### 4.5 Ce qui n'existe PAS dans la figure (à ne pas ajouter par défaut)

* **Aucune zone d'incertitude OMS** (ni fond orange clair, ni bornes, ni légende « zone orange ») : elle existait dans l'ancienne version (`apercu_slides/slide_18.png`) mais **la figure actuelle et la slide Canva 22 ne la dessinent pas** ; `build_diabete.py` échoue si `g_diabete()` se remet à utiliser `fill_between`/`axvspan`. Voir §11.
* Aucune légende, aucun titre d'axe x, aucune valeur sur les 29 autres barres, aucune ligne de tendance, aucune flèche entre 1990 et 2022, aucune unité dans les étiquettes (« 248 000 » seul), aucune note sur la méthode.
* Sous-titre, source et encadré « Ce qu'il faut retenir » de la slide d'origine : absents de la slide Canva (texte exact dans `data/diabete.js`, clé `panelOriginal`).

### 4.6 Éléments conditionnels

Aucun : tous les éléments de la figure sont toujours affichés. La seule couleur d'accent est l'orange (barre 2022, « 248 000 », « × 6 en 32 ans »).

## 5. Mise en page cible sur la slide Canva

* Image du graphique : x **313,05** · y **227,64** · largeur **1 373,67** · hauteur **744,36** px de scène (EMU 2 981 805 / 2 168 283 / 13 084 230 / 7 090 017) ; feuilles décoratives (image `image2.png`, boîtes avant rotation de 23,65°) en bas à gauche (x −93,2 → 248, y 770,9 → 1 218,4) et à droite (x 1 674,2 → 1 790,4, y 551,9 → 704,3). Les deux feuilles ont exactement le même XML que sur la slide 19 : dans l'export Canva réel de la slide 19 (`tools/reference/canva_slide19_export.pdf`) elles sont **entières** (la petite, à droite, occupe x ≈ 1 705 → 1 775, y ≈ 542 → 700, soit ≈ 26 px après la fin de l'étiquette « 248 000 ») alors que le rendu LibreOffice `ref-22.png` les rogne : se fier à l'export Canva.
* Boîte du tracé (axes) sur la scène : **x 411,7 (1989,2) → 1 663,9 (2022,8) · y 234,5 (v = 480) → 927,0 (v = 0)** (relue sur le PNG, précision ± 0,5 px ; `meta.canvaPlotBox`).
* Formules : `x_scène(année) = 411,71 + (année − 1989,2) × 37,268` ; `y_scène(v) = 927,03 − v × 1,44286` (v en **milliers**). Largeur de barre 26,83 px ; pas 37,27 px.
* Zone du titre au-dessus : y 31 → 190. Le haut du tracé (y = 234,5) est à 45 px sous le bas du titre.
* Les repères sont posés 11,5 px au-dessus du sommet de leur barre ; l'annotation se loge dans le grand vide en haut à gauche (au-dessus des barres basses) : titre à y 297 → 321, détail à y 376 → 430, de x = 465 (≈ 52 px à droite de l'axe).
* Réserve pour le graphique web : la plus haute barre (248 k) laisse 334 px libres au-dessus d'elle jusqu'au haut du tracé.

## 6. Étapes narratives proposées (`steps: 2`)

| État | Ce qui est visible (cumulatif) | Mouvement suggéré | Pourquoi |
| --- | --- | --- | --- |
| **0** (entrée) | axes, grille, libellé de l'axe y ; barres **1990 → 2021** (sauge) ; repères gris « 42 000 », « 67 000 », « 112 000 » | barres qui poussent depuis l'axe, de gauche à droite, décalées de 35 ms (≈ 1,2 s en tout) ; chaque repère apparaît (fondu + légère montée) quand sa barre arrive | on lit la durée : 1990, 2000, 2010 posent le rythme de la hausse avant le résultat |
| **1** | + barre **2022 orange** ; repère « **248 000** » (compteur 0 → 248 000, format `kit.fr`, U+202F) ; annotation « **× 6 en 32 ans** » | la barre orange monte en 700 ms avec un léger rebond ; le compteur court en parallèle ; l'annotation entre par un balayage de gauche à droite (`wipe-x`, 500 ms) | c'est le message du titre : 248 000, soit 6 fois plus |
| **2** (final = figure) | + détail « population adulte × 2,6 × prévalence brute × 2,3 » puis « (4,4 % → 10,1 % des 18 ans et plus) » | fondu en deux temps (ligne 1 puis ligne 2, 250 ms d'écart) ; les deux facteurs peuvent compter de 0 à 2,6 et de 0 à 2,3 (1 décimale) | explique le « pourquoi » : deux moteurs |

`final()` et `?print` = état 2. `step(i)` est idempotent : l'état 2 contient 0 et 1. `reduced` : états finaux immédiats.
Variante à 3 étapes (si l'on veut détacher l'annotation) : état 1 = 2022 + 248 000 ; état 2 = « × 6 en 32 ans » ; état 3 = décomposition.
Durée prévue (script oral) : 35 s ; transition orale : « Que se passera-t-il demain si rien ne change ? ».

## 7. Contenu d'info-bulle recommandé (survol ou focus d'une barre)

```
2015
≈ 155 000 adultes diabétiques de 18 ans et plus          (2022 : « ≈ 248 000 »)
Prévalence brute : 7,9 % de 1 966 000 adultes
Intervalle d'incertitude OMS : 86 000 – 245 000
Par rapport à 1990 : × 3,7                               (1990 : ligne absente ; 2022 : « × 6 »)
```

Format : nombre arrondi **au millier** (cohérent avec les repères de la figure) ; prévalence à 1 décimale (`kit.fr(p, 1)` + « % ») ; population arrondie au millier ; rapport à 1990 calculé sur les **valeurs exactes**
(154 822 / 41 547 = 3,73 → « × 3,7 ») ; l'intervalle OMS vient de `low`/`high` (arrondi au millier). Pour 2022 l'intervalle est « 102 000 – 471 000 » : à écrire tel quel, car le titre dit seulement « environ ».
Survol de « × 6 en 32 ans » : « 41 547 → 248 328 : × 5,98, arrondi à × 6 » ; survol des facteurs : « population adulte : 937 913 → 2 449 323 (× 2,61) » et « prévalence brute : 4,43 % → 10,14 % (× 2,29) » ; « 2,61 × 2,29 = 5,98 ».

## 8. Interactions recommandées

1. **Survol / focus d'une barre** : info-bulle ci-dessus ; les autres barres passent à 60 % d'opacité ; la barre survolée garde sa couleur (jamais de nouvelle couleur d'accent).
2. **Survol de l'annotation « × 6 en 32 ans »** : un fin trait pointillé gris (`#A7A396`) relie le sommet de la barre 1990 (y = 867,1) à celui de 2022 et rappelle « 42 000 → 248 000 » ; il disparaît quand on quitte l'annotation (aucun chiffre nouveau).
3. **Survol des deux facteurs du détail** : surlignage orange doux du facteur survolé et info-bulle de l'item précédent (population adulte / prévalence brute).
4. **Case ou bouton « Intervalle OMS »** (désactivé par défaut, hors état de repos) : superpose, derrière les barres, la bande `low`–`high` en `#E9D3B5` (opacité 60 %) avec la légende « intervalle d'incertitude de l'OMS » : c'est le dessin de l'ancienne version, reconstruit depuis des données présentes ; il ne change pas l'état d'impression.
5. **Clavier** : le groupe de barres est focusable (`role="img"` + `aria-label` « Nombre estimé d'adultes diabétiques, 1990–2022 : environ 42 000 en 1990, 248 000 en 2022, soit 6 fois plus ») ; ← / → change de barre, Début / Fin = 1990 / 2022, Échap quitte ; chaque barre a un `aria-label` (« 2015 : environ 155 000 adultes diabétiques »).

## 9. Pièges de fidélité

1. **Pas de zone d'incertitude** dans l'état de repos (§4.5, §11). Ne pas la « restaurer » d'après le sous-titre, le script oral ou l'ancienne slide.
2. **Barres en milliers, valeurs exactes** : tracer `count ÷ 1 000` sans arrondi ; seules les 4 étiquettes sont arrondies (JavaScript : `Math.round(41,547)` = 42, 66,756 → 67, 112,306 → 112, 248,328 → 248 ; aucun cas à 0,5).
3. **Seule la barre 2022 est orange**, avec « 248 000 » (gras) et « × 6 en 32 ans » (gras) : trois éléments orange, rien d'autre ; tout le reste est sauge `#AFC49A` ou gris `#5E5B52`.
4. **Graduations x** : exactement 1990, 1995, 2000, 2005, 2010, 2015, **2022** (pas de 2020) ; **graduations y** : 0, 100, 200, 300, 400 (pas de 500) alors que l'axe va à 480.
5. **« × 6 », pas « × 5,98 »** dans l'annotation ; « × 2,6 » et « × 2,3 » à 1 décimale ; « 4,4 % → 10,1 % » à 1 décimale ; le détail porte « prévalence **brute** » (pas « standardisée » : la slide « sante » (version complète) donne 11,6 % en prévalence standardisée, jamais à mélanger avec 10,1 %).
6. **Repère « 42 000 »** : centré sur la barre 1990 (x = 441,5), il **déborde de 6,5 px sur l'axe y** (encre dès x = 405,2 contre un axe à x = 411,7) dans la figure et dans le rendu Canva ; avec Work Sans (80,9 px au lieu de 72,9) il commencerait à x ≈ 401. Reproduire tel quel ou, pour la lisibilité, l'aligner à gauche à x = 418 (jamais de changement de texte).
7. **Repère « 112 000 »** : sa ligne de base (y = 753,4) tombe exactement sur le sommet de la barre 2011 (120,3 k → y = 753,4) et son dernier « 0 » chevauche cette barre en x (1 211 → 1 229) : texte et barre se touchent. Garder la position ; ne pas faire descendre l'étiquette dans la barre.
8. **« 248 000 »** dépasse le bord droit du tracé (encre jusqu'à x = 1 679,3 contre 1 663,9) et se loge juste avant la feuille de droite (qui commence à x ≈ 1 705). En Work Sans gras (101,9 px au lieu de 90,3) : ancrer le **bord droit** à x ≈ 1 680 (début ≈ 1 578), pas le centre, pour ne pas toucher la feuille.
9. **Détail sur deux lignes** : les 3 espaces autour du second « × » de la ligne 1 s'effondrent en HTML ; utiliser `white-space: pre` ou des marges (≈ 0,75 em de chaque côté). Largeur avec Work Sans (même taille) : ligne 1 596 px (533 en Liberation, × 1,12), ligne 2 396 px (388, × 1,02) ; le bloc (x 465 → 1 060, y 376 → 430) reste très au-dessus des barres (sommet le plus haut sous ce bloc : barre 2006, y ≈ 801). « → » existe dans Work Sans (U+2192) : ne pas le remplacer.
10. **Libellé de l'axe y** : 531 px de long en Work Sans (479 en Liberation, × 1,11) : tient dans la hauteur du tracé (692 px) ; garder le centrage à y ≈ 580,5.
11. **Séparateurs** : la figure écrit « 248 000 » avec l'espace ordinaire (le code utilise U+202F) ; le deck utilise partout U+202F (`kit.fr`) ; aucune différence visuelle voulue. Le fichier `data/diabete.js` fournit `figureText` (espace ordinaire) et `text` (U+202F).
12. **Titre** : « 6 fois plus qu'en 1990 » est arrondi (5,98) ; le nombre « 248 000 » est arrondi (248 328). Ne jamais afficher 248 328 ni 5,98 dans l'état de repos (réservés à l'info-bulle).

## 10. Vérifications chiffrées pour un relecteur (DOM final, dernier état)

Attributs `data-*` recommandés : `data-year`, `data-value` (nombre **exact** en personnes, 1 décimale), `data-label` (texte de l'étiquette), `data-role` (`bar` | `marker-label` | `headline` | `detail`).

| Valeur / texte | Où elle doit apparaître |
| --- | --- |
| 33 barres, années 1990 → 2022, valeurs exactes de la table du §3 | une barre par année ; hauteur = nombre ÷ 1 000 × 1,44286 px (± 1 px) ; largeur 26,8 px |
| couleurs : 32 barres `#AFC49A`, 1 barre (2022) `#B9782D` | pas de hachure, pas de contour |
| « 42 000 » · « 67 000 » · « 112 000 » (gris `#5E5B52`, normal) · « **248 000** » (orange `#B9782D`, gras) | centrés sur les barres 1990, 2000, 2010, 2022 ; ~ 11,5 px au-dessus du sommet ; **aucune autre étiquette de valeur** |
| « × 6 en 32 ans » | orange gras, ≈ 34 px, aligné à gauche, encre dès x ≈ 465, ligne de base y ≈ 321 |
| « population adulte × 2,6 × prévalence brute × 2,3 » et « (4,4 % → 10,1 % des 18 ans et plus) » | gris, 2 lignes, encre dès x ≈ 465, lignes de base y ≈ 393 et 425 (espaces normalisés pour le test) |
| « 1990 », « 1995 », « 2000 », « 2005 », « 2010 », « 2015 », « 2022 » | graduations de l'axe x (et aucune autre) |
| « 0 », « 100 », « 200 », « 300 », « 400 » + « milliers d'adultes diabétiques (18 ans +) » | graduations et libellé de l'axe y |
| titre : « Environ 248 000 adultes vivent avec le diabète, 6 fois plus qu'en 1990 » | titre de la slide |
| calculs | 248 328 / 41 547 = 5,977 → 6 · 2 449 323 / 937 913 = 2,611 → 2,6 · 10,1387 / 4,4297 = 2,289 → 2,3 · 2,611 × 2,289 = 5,977 |
| positions (± 3 px) | sommet de la barre 2022 : y ≈ 569 (x centre 1 634) · sommet 1990 : y ≈ 867 (x centre 441,5) · sommet 2010 : y ≈ 765 · axe y : x ≈ 412 · axe x : y ≈ 927 · grille 400 : y ≈ 350 |
| si l'infobulle est affichée sur 2022 | « ≈ 248 000 » · « 10,1 % de 2 449 000 adultes » · « 102 000 – 471 000 » · « × 6 » |
| si le panneau « détails » est affiché | « ≈ 248 000 » (« OMS : 102 000 à 471 000 ») · « population adulte × 2,6, prévalence × 2,3 : la hausse vient pour moitié de la démographie, pour moitié du risque » (46 % de la hausse due à la prévalence) · « ≈ 156 000 des 182 000 diabétiques de 30 ans et plus (14 % traités) » · « ≈ 11 300 malades de plus par an depuis 2010 » |

## 11. Écarts et ambiguïtés

* **Zone d'incertitude OMS — la figure d'origine contredit la description de départ du graphique, le sous-titre et le script oral.** La description de départ du graphique (brief de la mission), le sous-titre d'origine (« zone orange : intervalle d'incertitude de l'OMS »)
  et le script oral (« La zone orange claire est l'intervalle d'incertitude de l'OMS, large : de 102 000 à 471 000 en 2022 ») décrivent une ancienne version. La figure actuelle (`g_diabete`, fichiers du 26/11 à 19 h 06),
  l'image du PPTX et le rendu Canva **ne contiennent aucune zone**. L'axe y à 480 est probablement un reliquat (la borne haute 2022, 471 k, tenait juste dedans). Recommandation : fidélité à la figure (pas de zone par défaut), bornes disponibles dans `bars.rows[].low/high`
  pour l'info-bulle et l'option du §8.4 ; **à signaler à l'auteur** : mettre à jour la note orale (`data/notes.js`, champ « graphique ») pour ne plus parler de zone orange.
* **Incertitude réelle élevée.** L'intervalle OMS 2022 va de 102 000 à 471 000 (de 0,4 à 1,9 fois la valeur centrale) : « environ 248 000 » est la valeur centrale de l'estimation, pas une mesure. Le titre Canva le dit par « environ » ; l'info-bulle doit donner l'intervalle.
* **« 6 fois plus »** : le rapport exact est 5,977 ; arrondi à 6 par `resultats_complements.json` (x_nb_1990_2022 = 6,0). Cohérent avec « × 6 en 32 ans » et le titre.
* **Prévalence brute et non standardisée** (10,1 % en 2022 ; la slide « santé » précédente donne 11,6 % en prévalence standardisée) : normal, deux indicateurs différents ; le détail de la figure le dit (« brute »).
* **Population adulte** : 18–19 ans estimés à 2/5 du groupe d'âge 15–19 ans (ONU WPP 2024) ; calcul de l'auteur, mentionné dans la source d'origine mais pas sur la slide Canva (aucune source n'y figure : les sources sont reprises par la slide « sources »).
* **Figure d'origine ≠ image du PPTX** : aucune différence (même figure redimensionnée).
* **Sous-titre, source, encadré** de la slide d'origine absents de la slide Canva (décision de l'auteur) : texte dans `data/diabete.js` → `panelOriginal` ; à n'afficher que sur demande (« Détails »), jamais dans l'état de repos.
* **Cohérence titre ↔ figure** : 248 328 → « 248 000 » ; 248 328 / 41 547 = 5,98 → « 6 fois plus » ; 2,6 × 2,3 = 6,0 : tout concorde.

## 12. Question « À votre avis ? » suggérée (`predict`, désactivée par défaut)

« Depuis 1990, par combien le nombre d'adultes diabétiques en Mauritanie a-t-il été multiplié ? » — options : × 2 · × 3 · **× 6** (bonne réponse) · × 10.
Explication : « Environ 42 000 en 1990, environ 248 000 en 2022. Deux moteurs : la population adulte × 2,6 et la prévalence brute × 2,3. » (la question ne contient aucun chiffre du titre).
