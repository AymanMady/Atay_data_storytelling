# Spécification du graphique « bilan-sucre » (slide « extra », n° 8 de la version d'origine)

> Fichiers liés : `data/bilan-sucre.js` (données) · `tools/data/build_bilan-sucre.py` (regénère le fichier et rejoue les assertions) ·
> figure d'origine `figures/f07_bilan_sucre.png` (+ `.svg`) · slide d'origine `apercu_slides/slide_08.png`.
> Cette slide **n'existe pas dans Canva** : pas d'image PPTX, pas de `ref-NN.png`, pas de position sur la scène ; **la vérité visuelle est `figures/f07_bilan_sucre.png`**.
> Elle se dessine selon la recette **R1 « Graphique + panneau »** (`DESIGN.md`), comme `par-habitant`.
> Tout ce qui est écrit ici a été relu sur la figure, mesuré en rejouant `g_bilan` (positions exactes du PNG) ou recalculé depuis les sources brutes ;
> les nombres viennent de `data/bilan-sucre.js`. Les espaces dans les nombres de ce document sont des U+202F (espace fine insécable), comme dans le deck.

## 1. Message de la slide

**Titre (version d'origine, `src/05_presentation.py`, slide 8 ; `data.meta.title`)** : « Plus de la moitié du sucre importé n'apparaît pas dans l'alimentation »
(apostrophe droite `'`, comme dans tout le PPTX ; Vidaloka 71 px, noir, 2 lignes dans le gabarit des slides de graphique).
Sous-titre d'origine : « Disponibilité intérieure de sucre = importations − exportations ± stocks (production nulle), milliers de tonnes, 2010–2023 ».
Source d'origine : « FAOSTAT, bilans alimentaires 2010–2023 (sucre, équivalent brut) ; valeurs 2023 imputées par la FAO (flag I). Parts calculées par l'auteur. »

Ce que le graphique doit faire comprendre : pour chaque année 2010–2023, la **disponibilité intérieure de sucre** (barre entière) se découpe en **alimentation humaine** (vert olive, en bas) et **« autres usages non alimentaires »**
(orange, au-dessus), un poste d'équilibrage de la méthode FAO. En **2023**, sur 416 kt disponibles, 188 kt (45 %) sont comptées comme alimentation (37,5 kg par habitant et par an, ≈ 103 g par jour) et **228 kt (55 %) n'apparaissent pas dans l'alimentation** :
c'est le message du titre. L'alimentation progresse (124 kt en 2010, 201 kt en 2022, puis 188 kt en 2023 : le script oral dit « régulièrement », voir §11) ; les « autres usages » étaient de 25 kt en 2013 et **explosent depuis 2019** (180, 276, 155, 295, 228 kt).

**Encadré « Ce qu'il faut retenir » de la slide d'origine** (`data.panelOriginal`, à placer dans le panneau olive de la recette R1) :
KPI **« 55 % »** — « du sucre disponible classé en « autres usages » (2023) » ; 01 **Dans l'assiette :** 188 kt, soit 37,5 kg/hab./an ≈ 103 g par jour. ; 02 **L'écart :** 25 kt en 2013, 228 kt en 2023. ;
03 **Hypothèses à vérifier :** réexportations informelles vers les voisins, usages industriels, stocks. Les données ne permettent pas de trancher.

Durée prévue (script oral) : 45 s. Transition orale (`data/notes.js`) : « Fin du premier verre : nous consommons beaucoup, de façon stable. Servons le deuxième : qui nous fournit, et à quel prix ? » (elle convient : `bilan-sucre` est la dernière slide du premier verre).

## 2. Images de référence (chemins relatifs à la racine `atay-datastory/`)

| Rôle | Fichier | Remarque |
| --- | --- | --- |
| Figure d'origine, **vérité visuelle** | `figures/f07_bilan_sucre.png` et `.svg` | 1 848 × 1 001 px, 220 dpi, fond transparent ; code : `src/04_graphiques.py`, fonction `g_bilan()` ; **régénérée à l'identique** (PNG identique octet pour octet à celui que produit le code actuel) |
| Slide d'origine complète (avec encadré, sous-titre, source) | `apercu_slides/slide_08.png` | style ancien (fond beige, titre vert serif) : ne sert que pour les textes et la disposition du panneau |
| Planche des slides d'origine | `apercu_slides/planche.png` | contexte |
| Recette de mise en page R1 | `presentation_web/tools/reference/slides/ref-24.png` (« Brewing the Perfect Cup ») + `DESIGN.md` | panneau olive à droite avec KPI puis points numérotés 01 / 02 / 03 |
| Gabarit voisin | `tools/reference/chart_specs/par-habitant.md` §5 | mêmes cartes et même panneau (cohérence entre les slides « extra ») |

## 3. Provenance des données

| Fichier | Colonnes / clés | Usage |
| --- | --- | --- |
| `data_prep/bilans_alimentaires_fao.csv` (`produit == 'sucre'`, 2010–2023) | `alimentation_kt`, `autres_usages_kt` (**valeurs tracées**), `disponibilite_interieure_kt`, `importations_kt`, `exportations_kt` (vide/0), `variation_stocks_kt`, `part_autres_usages_pct_calc`, `alimentation_kg_hab_an`, `flag_alimentation` | barres, étiquettes, info-bulles |
| `data_prep/resultats.json` → `bilan_fao_2023` | 188 / 228 / 416 kt, 45 % / 55 %, 37,5 kg/hab., 103 g/jour, 25 kt (2013), 295 kt (2022), 54 % (moyenne 2019–2023), +3,3 %/an (alimentation 2010–2023), flags « I » | étiquettes de 2023, encadré d'origine |
| `data_brut/fao_fbs_tous_pays.zip` → `FoodBalanceSheets_E_All_Data_(Normalized).csv` | FAOSTAT, bilans alimentaires, `Area == Mauritania`, `Item Code 2542` (« Sugar (Raw Equivalent) »), éléments `Food`, `Other uses (non-food)`, `Domestic supply quantity`, `Import quantity`, `Stock Variation`, `Residuals`, `Flag` | **recalcul indépendant** (voir ci-dessous) |

Chaîne : FAOSTAT FBS → `src/02_preparer.py` (§G ; il lit un extrait « Mauritanie » du projet MauriData, absent de ce dossier) → `bilans_alimentaires_fao.csv` + `src/03_analyser.py` → `resultats.json` ; la figure lit directement le CSV (`g_bilan`). Le fichier FAOSTAT complet de `data_brut/` redonne les mêmes valeurs.
**Recalcul indépendant** (fait dans `build_bilan-sucre.py`, qui rejoue 40 assertions) : `Food`, `Other uses (non-food)`, `Domestic supply quantity`, `Import quantity`, `Stock Variation` du fichier FAOSTAT brut redonnent **exactement** les 14 × 5 valeurs
du CSV (écart 0) ; le poste `Residuals` est nul toute la période ; **le flag est « I » (valeur imputée par la FAO) pour toutes les années 2010–2023**, pas seulement 2023 (voir §11).
Les 28 rectangles du SVG de la figure redonnent les 28 valeurs (14 alimentation + 14 autres usages) à 10⁻³ kt près.

Seules les **étiquettes de 2023** sont du texte ; toutes les hauteurs de barre sont des valeurs FAO entières (kt, sans arrondi supplémentaire).
Les pourcentages « 55 % » et « 45 % » viennent de `resultats.json` (`sucre_part_autres_pct` = 55, `sucre_part_alimentation_pct` = 45), qui arrondit 54,81 % et 45,19 % (colonne `part_autres_usages_pct_calc` du CSV).

### Valeurs (identiques à `data/bilan-sucre.js` → `bars[]`) et position dans la figure

Positions en **px du PNG d'origine** (1 848 × 1 001 ; origine en haut à gauche) : `x centre = 132,72 + (année − 2009,4) × 113,741` · `y(v) = 940,52 − v × 1,72473` (v en kt).

| année | graduation | alimentation (kt) | autres usages (kt) | total de la barre (kt) | disponibilité FAO (kt) | importations FAO (kt) | variation de stocks (kt) | part des autres usages | x centre | y limite vert/orange | y sommet |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 2010 | « 2010 » | 124 | 65 | 189 | 189 | 215 | 27 | 34,4 % | 201,0 | 726,7 | 614,5 |
| 2011 | « 11 » | 129 | 66 | 195 | 195 | 220 | 25 | 33,8 % | 314,7 | 718,0 | 604,2 |
| 2012 | « 12 » | 134 | 41 | 175 | 174 | 136 | −39 | 23,6 % | 428,4 | 709,4 | 638,7 |
| 2013 | « 13 » | 139 | 25 | 164 | 164 | 85 | −79 | 15,2 % | 542,2 | 700,8 | 657,7 |
| 2014 | « 14 » | 145 | 64 | 209 | 209 | 368 | 159 | 30,6 % | 655,9 | 690,4 | 580,1 |
| 2015 | « 15 » | 150 | 74 | 224 | 224 | 427 | 203 | 33,0 % | 769,7 | 681,8 | 554,2 |
| 2016 | « 16 » | 153 | 56 | 209 | 210 | 299 | 89 | 26,7 % | 883,4 | 676,6 | 580,1 |
| 2017 | « 17 » | 158 | 93 | 251 | 251 | 516 | 264 | 37,1 % | 997,2 | 668,0 | 507,6 |
| 2018 | « 18 » | 162 | 63 | 225 | 226 | 197 | −29 | 27,9 % | 1 110,9 | 661,1 | 552,5 |
| 2019 | « 19 » | 171 | 180 | 351 | 352 | 512 | 160 | **51,1 %** | 1 224,6 | 645,6 | 335,1 |
| 2020 | « 20 » | 178 | 276 | 454 | 455 | 455 | 0 | **60,7 %** | 1 338,4 | 633,5 | 157,5 |
| 2021 | « 21 » | 195 | 155 | 350 | 349 | 351 | 1 | 44,4 % | 1 452,1 | 604,2 | 336,9 |
| 2022 | « 22 » | 201 | 295 | 496 | 496 | 497 | 1 | **59,5 %** | 1 565,9 | 593,9 | 85,1 |
| 2023 | « 2023 » | **188** | **228** | 416 | 416 | 416 | 1 | **54,8 %** | 1 679,6 | 616,3 | 223,0 |

Le **total de la barre** est `alimentation + autres usages` (c'est ce que dessine la figure) ; il diffère de la disponibilité FAO de ±1 kt en 2012, 2016, 2018, 2019, 2020 et 2021 (arrondis de la FAO).
La part des autres usages (`otherSharePct`) est calculée par le pipeline sur la **disponibilité FAO** (base différente de la barre pour ces 6 années ; l'arrondi à l'entier ne diffère que pour 2012 : 24 % sur la base FAO, 23 % sur la barre).

### Utilisation de `data/bilan-sucre.js`

| Clé | Contenu | Usage dans le graphique |
| --- | --- | --- |
| `meta` | `title`, `subtitleOriginal`, `sourceOriginal`, `unit`, `figure` (fichier, `sizePx`, `axesPx`), `definition`, `stackNote`, `exportsNote`, `faoFlag` | titre, `aria-label`, notes |
| `axis.x` | `min` 2009,4 · `max` 2024,4 · `tickLabels` (14 : « 2010 », « 11 » … « 22 », « 2023 ») · `barWidth` 0,7 | échelle x et graduations |
| `axis.y` | `min` 0 · `max` 540 · `ticks` 0, 100 … 500 · `label` | échelle y, grille, libellé |
| `bars[]` | `year`, `tickLabel`, `foodKt` (**vert, bas de la pile**), `otherKt` (**orange, au-dessus**), `stackKt`, `supplyKt`, `importsKt`, `stockVarKt`, `otherSharePct` | barres, info-bulles |
| `annotations.endLabels[]` | 2 étiquettes de 2023 : `{role, x 2023,45, y 302 / 94, align start, valign middle, lines}` (« 228 kt » / « 55 % » ; « 188 kt » / « 45 % ») | étiquettes à droite de la dernière barre |
| `annotations.legend[]` | 3 lignes de légende directe : `{x 2010,6, y 470 / 435 / 395, text, weight}` | texte dans le tracé, en haut à gauche |
| `facts` | chiffres de l'encadré d'origine, `yearsOtherAbove50` | KPI, info-bulles |
| `panelOriginal` | encadré d'origine (KPI + 3 points) | panneau olive (recette R1) |

## 4. Inventaire exhaustif de la figure d'origine

### 4.1 Cadre

* Toile 8,4 × 4,55 pouces à 220 dpi = 1 848 × 1 001 px, **fond transparent**. Police d'origine : Liberation Sans ; version web : Work Sans (voir §9). 1 pt = 3,0556 px du PNG.
* Ni titre, ni sous-titre, ni source, ni cadre, ni légende encadrée dans l'image. **Boîte des axes** (PNG) : x 132,72 → 1 838,83 · y 9,17 (v = 540) → 940,52 (v = 0) — relue en rejouant `g_bilan` avec Agg à 220 dpi (mise en page du PNG ; celle du SVG diffère de quelques px).

### 4.2 Axes et grille

| Élément | Valeur |
| --- | --- |
| Axe x | étendue **2009,4 → 2024,4** (15 ans) ; **une graduation par année** 2010 … 2023, **toutes étiquetées** : « 2010 », « 11 », « 12 », « 13 », « 14 », « 15 », « 16 », « 17 », « 18 », « 19 », « 20 », « 21 », « 22 », « 2023 » ; 11,5 pt = 35,1 px (PNG), `#5E5B52`, centrées sous la barre, encre y 960 → 985 ; aucun repère (longueur 0) |
| Axe y | étendue **0 → 540** ; graduations **0, 100, 200, 300, 400, 500** (pas de « 540 » ni de « 600 ») ; 11,5 pt, `#5E5B52`, alignées à droite sur x = 114 (PNG), centrées sur leur trait de grille |
| Libellé de l'axe y | « milliers de tonnes (équivalent sucre brut) », pivoté de 90°, 12 pt = 36,7 px (PNG), `#5E5B52`, encre x 9 → 46, y 141 → 808 (centre y ≈ 475) |
| Traits d'axe | gauche et bas uniquement, `#A7A396`, 0,8 pt = 2,4 px (PNG) ; haut et droite absents |
| Grille | **horizontale seulement**, `#DEDACB`, 0,7 pt = 2,1 px (PNG), derrière les barres ; traits à 0 (confondu avec l'axe), 100, 200, 300, 400, 500 ; aucune grille verticale |

### 4.3 Marques

| Marque | Description |
| --- | --- |
| **14 barres empilées** (2010 → 2023) | largeur **0,7 an = 79,6 px (PNG)**, pas 113,74 px (écart libre 34,1 px), centrées sur l'année, sans bordure ni hachure ni ombre |
| Segment **alimentation humaine** | de 0 à `alimentation_kt`, **vert olive `#6E963D`** (c'est la couleur « sucre » des graphiques, pas le vert profond `#086536` du thé) |
| Segment **autres usages** | de `alimentation_kt` à `alimentation_kt + autres_usages_kt`, **orange `#B9782D`** |

Ordre d'empilement : **vert en bas, orange au-dessus** (`ax.bar` alimentation, puis `ax.bar … bottom=alimentation`). Il n'y a **aucun autre élément graphique** (pas de ligne, pas de marqueur, pas de flèche).

### 4.4 Textes (exacts)

Boîtes d'encre mesurées dans le PNG (px du PNG, origine en haut à gauche). Le texte d'origine utilise l'espace ordinaire dans « 228 kt » et « 55 % ».

| texte exact (\n = saut de ligne) | rôle | ancre en coordonnées de donnée | couleur | taille | graisse | boîte d'encre (px du PNG) |
| --- | --- | --- | --- | --- | --- | --- |
| `autres usages non alimentaires` | légende directe, ligne 1 | (2010,6 ; 470), aligné à gauche, ligne de base | **#B9782D** | 12,0 pt → 36,7 px | **gras** | x 270 → 826 · y 103 → 138 |
| `(écart importations − alimentation, non expliqué)` | légende directe, ligne 2 (« − » = U+2212) | (2010,6 ; 435) | #B9782D | 10,5 pt → 32,1 px | normal | x 271 → 958 · y 166 → 198 |
| `alimentation humaine (disponibilité alimentaire)` | légende directe, ligne 3 | (2010,6 ; 395) | **#6E963D** | 12,0 pt → 36,7 px | **gras** | x 270 → 1 110 · y 231 → 268 |
| `228 kt\n55 %` | étiquette de fin, autres usages 2023 | (2023,45 ; 302 = 188 + 228 ÷ 2), aligné à gauche, **centré verticalement** | #B9782D | 11,0 pt → 33,6 px | gras | « 228 kt » x 1 732 → 1 827 · y 385 → 411 ; « 55 % » x 1 732 → 1 807 · y 424 → 447 |
| `188 kt\n45 %` | étiquette de fin, alimentation 2023 | (2023,45 ; 94 = 188 ÷ 2) | #6E963D | 11,0 pt → 33,6 px | gras | « 188 kt » x 1 733 → 1 827 · y 744 → 769 ; « 45 % » x 1 731 → 1 807 · y 782 → 806 |
| `2010` `11` `12` … `22` `2023` | graduations x | — | #5E5B52 | 11,5 pt → 35,1 px | normal | centrées sur l'année ; encre y 960 → 985 (« 2010 » x 164 → 238 ; « 2023 » x 1 643 → 1 717) |
| `0` `100` `200` `300` `400` `500` | graduations y | — | #5E5B52 | 11,5 pt → 35,1 px | normal | fin à x = 114 ; « 500 » y 67 → 91 |
| `milliers de tonnes (équivalent sucre brut)` | libellé de l'axe y | — | #5E5B52 | 12,0 pt → 36,7 px | normal | pivoté, voir §4.2 |

Les étiquettes de fin sont **à droite** de la barre 2023 (encre dès x = 1 731, la barre se termine à x = 1 719) et restent dans le tracé (fin du texte à x = 1 827 pour un bord à 1 838,8 : 12 px de marge, 21 px avant le bord de l'image).
Chaque ligne d'étiquette est « valeur + espace + unité » (« 228 kt », « 55 % ») sans autre caractère.

### 4.5 Ce qui n'existe PAS dans la figure (à ne pas ajouter par défaut)

* Aucune légende encadrée ni pastille de légende (la légende est le texte coloré en haut à gauche) ; aucune étiquette de valeur sur les 13 autres barres ; aucune ligne à 50 % ; aucun repère de « plus de la moitié » ; aucune mention de « FAO », « flag I » ni de « kg/hab. » dans l'image.
* Aucune distinction pour 2023 (même couleurs, pas de hachure alors que la source la dit « imputée ») ; aucune année en pointillé.
* Sous-titre, source et encadré « Ce qu'il faut retenir » de la slide d'origine : absents de l'image (texte exact dans `data/bilan-sucre.js` → `meta.subtitleOriginal`, `meta.sourceOriginal`, `panelOriginal`).

### 4.6 Éléments conditionnels

Aucun : tous les éléments de la figure sont toujours affichés. Deux couleurs seulement : vert olive (alimentation) et orange (autres usages = le chiffre à retenir).

## 5. Mise en page cible (recette R1 ; pas de slide Canva)

Référence de gabarit : mêmes cartes que `par-habitant` (titre Vidaloka 71 px sur 2 lignes ; carte blanche arrondie ; panneau olive `#648B33` à droite avec KPI en Vidaloka orange puis points **01 / 02 / 03** en Work Sans Bold 64 px blanc + texte 20–22 px ; feuille rognée en coin ; bloc olive décalé derrière la carte).

* **Carte blanche** : x 165 → 1 245, y 300 → 1 010 (1 080 × 710 px) comme `par-habitant` ; **panneau olive** x 1 285 → 1 800, y 300 → 1 010. Variante recommandée si l'on veut garder les textes de la légende sur une ligne (voir §9.1) : carte x 120 → 1 290, panneau x 1 320 → 1 800.
* **Tracé dans la carte** (carte 1 080 px) : marges gauche 130 (graduations de 22 px + libellé pivoté de 24 px), droite 50 (les étiquettes de fin, 12 px après la barre, dépassent de ≈ 40 px le bord du tracé), haut 30, bas 80 (graduations de 22 px) → tracé ≈ 900 × 600 px : pas 60 px par année, barre 42 px, 1,11 px par kt. (Carte élargie à 1 170 px : tracé 990 px, pas 66 px.)
* **Tailles de texte** (px de scène, `ARCHITECTURE.md` §8) : graduations 22 ; libellé de l'axe y 24 ; légende directe 24 gras (ligne 2 : 22–24 normal) ; **étiquettes de fin 26 gras** ; KPI du panneau en Vidaloka (couleur d'accent `#B9782D`).
* Positions relatives à conserver (unités de données) : légende à x = 2010,6, lignes de base à 470 / 435 / 395 kt ; étiquettes de fin à x = 2023,45 (centrées à 302 et 94 kt). Ces positions donnent des interlignes de 35 kt puis 40 kt (≈ 39 puis 44 px à l'échelle ci-dessus).

Formules D3 :

```js
const D = ctx.data['bilan-sucre'];
const x = d3.scaleLinear().domain([D.axis.x.min, D.axis.x.max]).range([0, iw]);   // 2009,4 → 2024,4 ; centre de barre = x(année)
const y = d3.scaleLinear().domain([D.axis.y.min, D.axis.y.max]).range([ih, 0]);   // 0 → 540 kt
const bw = D.axis.x.barWidth * (iw / 15);                                         // 0,7 an
// vert : y(0) → y(foodKt) ; orange : y(foodKt) → y(stackKt) ; étiquettes de fin : x(2023,45), y(302) et y(94), ancrage « start » / « middle »
```

## 6. Étapes narratives proposées (`steps: 3` ⇒ états 0 à 3 ; état final = figure d'origine + panneau)

| État | Ce qui est visible (cumulatif) | Mouvement suggéré | Pourquoi |
| --- | --- | --- | --- |
| **0** (entrée) | titre, carte, axes, grille, libellé de l'axe y ; barres **vertes** 2010 → 2023 ; légende « alimentation humaine (disponibilité alimentaire) » | les barres vertes poussent depuis l'axe, de gauche à droite (60 ms d'écart, 700 ms chacune) ; la ligne de légende verte entre en fondu | on pose d'abord ce qui arrive vraiment dans l'assiette : une progression (124 kt en 2010, 201 kt en 2022, 188 kt en 2023) |
| **1** | + segments **orange** 2010 → 2023 ; légende « autres usages non alimentaires » et « (écart importations − alimentation, non expliqué) » | les segments orange se posent sur le vert, de gauche à droite (60 ms d'écart) ; les deux lignes de légende en fondu | on découvre l'écart : de 25 à 93 kt jusqu'en 2018, de 155 à 295 kt depuis 2019 |
| **2** | + étiquettes de fin **« 228 kt / 55 % »** et **« 188 kt / 45 % »** | compteurs 0 → 228, 0 → 188, 0 → 55, 0 → 45 (`kit.fr`) ; la barre 2023 est mise en valeur un instant (les autres à 60 % pendant 1,2 s) | le chiffre du titre : en 2023, 55 % du sucre disponible n'est pas de l'alimentation |
| **3** (final) | + **panneau olive** : KPI « 55 % » (compteur 0 → 55), légende, points 01 / 02 / 03 | KPI en 800 ms ; points en cascade de 120 ms | l'encadré d'origine arrive en dernier, comme `par-habitant` |

`step(i)` est idempotent (l'état 3 inclut 0, 1, 2). `final()` = état 3 sans animation ; `?print` = état 3 ; `reduced` : états finaux instantanés.
Question « À votre avis ? » optionnelle (le titre contient « plus de la moitié » mais pas de chiffre) : *« En 2023, quelle part du sucre disponible en Mauritanie n'est pas comptée comme alimentation humaine par la FAO ? »* — options : 15 % · 25 % · **55 %** (bonne réponse) · 85 % ; explication : « 228 kt sur 416 kt classés en autres usages (poste d'équilibrage de la méthode FAO). »

## 7. Contenu d'info-bulle recommandé (survol ou focus d'une barre)

```
2017
Alimentation humaine : 158 kt (63 %)
Autres usages : 93 kt (37 %)
Disponibilité intérieure : 251 kt
Importations : 516 kt · variation de stocks : +264 kt (stocks en hausse)
```

Format : kt entiers (U+202F, espace insécable avant « kt » et « % ») ; part des autres usages = `otherSharePct` arrondi à l'entier, part de l'alimentation = 100 − cette valeur ; ligne « Disponibilité intérieure » = `supplyKt` (±1 kt de la barre : arrondis FAO) ;
la ligne importations / stocks est **systématique** parce que la barre n'est pas égale aux importations avant 2020 (voir §11). Pour 2023 : « Importations : 416 kt · variation de stocks : +1 kt ».
Survol des étiquettes de fin ou du KPI : « 228 ÷ 416 = 54,8 % → 55 % ; 188 ÷ 416 = 45,2 % → 45 % ». Survol de la légende grise : « poste d'équilibrage de la méthode FAO, pas une mesure ; hypothèses : réexportations informelles, usages industriels, stocks ».
Format des unités : « kt » = milliers de tonnes (équivalent sucre brut) ; `aria-label` d'une barre : « 2017 : alimentation 158 kt, autres usages 93 kt ».

## 8. Interactions recommandées

1. **Survol / focus d'une barre** : info-bulle ci-dessus ; les autres barres passent à 60 % d'opacité ; la barre survolée garde ses couleurs.
2. **Clic sur une ligne de légende** (« alimentation humaine… » ou « autres usages non alimentaires ») : isole la série (l'autre à 25 %) ; second clic = retour ; boutons accessibles (`aria-pressed`).
3. **Survol des étiquettes de fin ou du KPI « 55 % »** : met en valeur la barre 2023 et affiche le calcul 228 ÷ 416.
4. **Bouton « Part des autres usages par année »** (désactivé par défaut, hors état de repos et d'impression) : affiche au-dessus de chaque barre l'entier (34, 34, 24, 15, 31, 33, 27, 37, 28, 51, 61, 44, 59, 55) pour montrer que « plus de la moitié » vaut en 2019, 2020, 2022 et 2023 ; **ajout calculé**, pas dans la figure d'origine.
5. **Clavier** : le groupe de barres est focusable (`role="img"` + `aria-label` « Disponibilité de sucre 2010–2023 : alimentation humaine et autres usages ; en 2023, 188 kt d'alimentation et 228 kt d'autres usages, soit 55 % ») ; ← / → change d'année, Début / Fin, Échap quitte ; chaque barre porte `data-year`, `data-series`, `data-value`.

## 9. Pièges de fidélité

1. **Largeur de la légende directe.** La 3e ligne (« alimentation humaine (disponibilité alimentaire) ») fait 840 px sur un tracé de 1 706 px (px du PNG) dans la figure et s'arrête à l'année 2018,0 ; la barre 2019 commence 75 px plus loin. Avec Work Sans, elle mesure **574 px à 24 px gras** (621 px à 26 px) ; la ligne 2 (« (écart importations − alimentation, non expliqué) ») 576 px à 24 px normal.
   Elles doivent finir **avant la barre 2020** (454 kt, x = 2019,65), sinon elles la traversent : il faut un pas ≥ 63,5 px par an, soit un **tracé ≥ 950 px de large à 24 px** (≥ 900 px à 22 px). Dans la carte R1 de 1 080 px (tracé ≈ 900 px), la légende à 22 px gras tient tout juste (526 px pour 543 px disponibles) ; à 24 px, couper la ligne 3 en deux lignes sans changer le texte (« alimentation humaine » / « (disponibilité alimentaire) », 260 px et 307 px à 24 px gras) ou élargir la carte à 1 170 px (tracé 990 px, §5).
2. **Pile = alimentation + autres usages** (pas la disponibilité FAO) : tracer `foodKt` puis `otherKt` au-dessus ; ±1 kt de différence avec `supplyKt` en 6 années ; la barre la plus haute est 2022 (496 kt < 540) ; ne pas rogner l'axe.
3. **Les 14 graduations sont étiquetées** (« 2010 », « 11 », … « 22 », « 2023 ») : ne pas ne garder qu'une année sur deux.
4. **Axe y à 540 avec dernière graduation 500** ; la légende utilise l'espace entre 395 et 470 kt (au-dessus de toutes les barres jusqu'à 2019).
5. **Étiquettes de fin** : à droite de la barre 2023 (x = 2023,45 → 12 px de la barre dans la figure ; en web garder ≥ 12 px), 2 lignes, **centrées verticalement sur leur segment** (94 et 302 kt), gras, de la couleur du segment, sans autre texte. Avec Work Sans gras 26 px : « 228 kt » 82 px, « 55 % » 62 px, « 188 kt » 79 px ; entre le début de l'étiquette et le bord du tracé il n'y a que 0,95 an (57 px pour un pas de 60 px) : **laisser dépasser les étiquettes du tracé** (≈ 40 px, marge droite de la carte ≥ 50 px).
6. **Couleurs** : vert olive `#6E963D` pour l'alimentation **et** sa légende **et** son étiquette ; orange `#B9782D` pour les autres usages ; ne pas utiliser le vert profond `#086536` (thé).
7. **Pourcentages** : 55 % = 228 ÷ 416 = 54,81 % ; 45 % = 188 ÷ 416 = 45,19 % ; 100 − 55 = 45 ✓. Toujours arrondir la valeur **exacte** (JavaScript : `Math.round(54,81)` = 55 ; aucun cas à 0,5 sur les 14 années).
8. **« − » U+2212** dans la légende ; espace insécable avant « % » et « kt » (deck) alors que la figure a l'espace ordinaire.
9. **Aucune distinction visuelle de 2023** dans l'état de repos (la source dit « imputée » : voir §11) ; ne pas hachurer ni ajouter d'astérisque sans l'indiquer comme ajout.
10. **Titre et KPI** : « Plus de la moitié » est vrai pour **2023** (55 %) et 4 années sur 14 seulement (§11) ; ne pas écrire « chaque année ».

## 10. Vérifications chiffrées pour le relecteur (DOM final, état 3)

Attributs `data-*` recommandés : `data-year`, `data-series` (`food` | `other`), `data-value` (kt, entier), `data-label` (texte de l'étiquette).

| Valeur / texte | Où elle doit apparaître |
| --- | --- |
| 14 barres, 28 segments : alimentation 124, 129, 134, 139, 145, 150, 153, 158, 162, 171, 178, 195, 201, **188** kt | segments verts `#6E963D`, années 2010 → 2023, au **bas** de chaque barre |
| autres usages 65, 66, 41, 25, 64, 74, 56, 93, 63, 180, 276, 155, **295**, **228** kt | segments orange `#B9782D` posés sur le vert, années 2010 → 2023 |
| hauteurs de pile 189, 195, 175, 164, 209, 224, 209, 251, 225, 351, 454, 350, 496, 416 kt | sommets des barres ; la plus haute 2022 (496), la plus basse 2013 (164) |
| « 228 kt » / « 55 % » (orange, gras) · « 188 kt » / « 45 % » (vert olive, gras) | étiquettes de fin à droite de la barre 2023, centrées sur le segment orange puis le segment vert ; **aucune autre** étiquette de valeur sur les barres |
| « autres usages non alimentaires » (orange gras) · « (écart importations − alimentation, non expliqué) » (orange, normal) · « alimentation humaine (disponibilité alimentaire) » (vert olive gras) | légende directe en haut à gauche, 3 lignes dans cet ordre |
| « 2010 », « 11 » … « 22 », « 2023 » (14 graduations) · « 0 », « 100 » … « 500 » · « milliers de tonnes (équivalent sucre brut) » | axes |
| rapports | segment orange 2023 ÷ barre 2023 = 228 ÷ 416 = 0,548 · barre 2022 ÷ barre 2013 = 496 ÷ 164 = 3,02 · vert 2023 ÷ vert 2010 = 188 ÷ 124 = 1,52 (+3,3 %/an) |
| titre : « Plus de la moitié du sucre importé n'apparaît pas dans l'alimentation » | titre de la slide |
| panneau (état 3) | « 55 % » · « du sucre disponible classé en « autres usages » (2023) » · « Ce qu'il faut retenir » · « Dans l'assiette : 188 kt, soit 37,5 kg/hab./an ≈ 103 g par jour. » · « L'écart : 25 kt en 2013, 228 kt en 2023. » · « Hypothèses à vérifier : réexportations informelles vers les voisins, usages industriels, stocks. Les données ne permettent pas de trancher. » |
| positions (px du PNG ; ± 3 px dans un rendu à l'échelle) | sommet 2022 : y ≈ 85 · sommet 2023 : y ≈ 223 · limite vert/orange 2023 : y ≈ 616 · axe x : y ≈ 941 · grille 500 : y ≈ 78 · axe y : x ≈ 133 |

## 11. Écarts et ambiguïtés

* **Le titre ne vaut pas pour toutes les années.** La part des autres usages dépasse 50 % seulement en **2019 (51 %), 2020 (61 %), 2022 (59 %) et 2023 (55 %)** ; elle est de **44 % en 2021** et de 15 à 37 % de 2010 à 2018 (moyenne 2019–2023 : 54 %). Le message est exact pour le dernier chiffre (2023) et pour la tendance depuis 2019 : l'orateur doit parler de « 2023 » et de « depuis 2019 ». Option du §8.4 pour le montrer.
* **La note de légende « (écart importations − alimentation, non expliqué) » n'est exacte que quand les stocks sont stables (2020–2023).** La barre est la **disponibilité intérieure** (≈ importations − variation de stocks) ; avant 2020 les variations de stocks de la FAO sont énormes (+159, +203, +89, **+264**, −29, +160 kt en 2014–2019 ; −39 et −79 en 2012–2013) : en 2017 les importations valent 516 kt, la barre 251 kt, les « autres usages » 93 kt, alors que « importations − alimentation » vaudrait 358 kt.
  Le titre (« sucre importé ») est exact en 2023 (importations 416 = disponibilité 416 = 188 + 228). Recommandation : ne pas changer le texte de la figure ; ajouter la ligne importations / stocks à l'info-bulle (§7).
* **FAO ≠ Comtrade.** Le total 2023 de cette slide (416 kt) vient de la FAO en **équivalent sucre brut** ; les slides « importations » (Comtrade, poids net) donnent 379 kt pour 2023 (rapport 1,10 : 1,08 à 1,11 chaque année 2015–2023, compatible avec la conversion en équivalent brut) — **sauf 2018 : 197 kt à la FAO contre 369 kt à Comtrade**. Ne pas rapprocher les deux nombres sans le dire ; ne pas commenter 2018 (écart anormal entre les deux sources).
* **« Valeurs 2023 imputées par la FAO (flag I) »** (source d'origine) : le fichier FAOSTAT brut porte le flag « I » pour **toute la série 2010–2023** (alimentation, autres usages, importations). La phrase d'origine ne cite que 2023 : à signaler à l'auteur (« valeurs imputées par la FAO (flag I) » serait exact) ; ne pas la modifier dans l'état de repos.
* **« Autres usages » n'est pas une mesure** : poste d'équilibrage de la méthode FAO (`Other uses (non-food)`, `Residuals` = 0 partout). Le texte d'origine le dit (« non expliqué » ; hypothèses à vérifier) : ne jamais l'écrire « exportations », « pertes » ni « contrebande ».
* **« L'alimentation progresse régulièrement »** (script oral) : vrai jusqu'en 2022 (124 → 201 kt, +3,3 % par an en moyenne 2010–2023) mais **2023 recule à 188 kt (−6,5 % sur 2022)** ; la barre verte de 2023 est plus basse que celles de 2021 (195) et 2022 (201). Le message de la slide (55 % en 2023) n'est pas affecté.
* **Exportations** : nulles ou non renseignées sur toute la période (champ absent de la figure).
* **Titre « sucre importé » ↔ barre** : le titre parle d'importations, la barre de disponibilité intérieure : équivalents en 2020–2023 (stocks stables), pas avant (voir ci-dessus).
* **Séparateurs** : la figure écrit « 228 kt », « 55 % » avec l'espace ordinaire ; le deck utilise l'espace insécable. Pas de nombre ≥ 1 000 dans la figure.
* **Aucune image PPTX** à comparer : la figure d'origine est la seule référence ; la slide d'origine (`apercu_slides/slide_08.png`) ne montre aucune différence de contenu (mêmes barres, mêmes étiquettes).
* **Cohérence titre ↔ figure** : 228 ÷ 416 = 54,8 % ; « Plus de la moitié » ✓ pour 2023.
