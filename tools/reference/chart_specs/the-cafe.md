# the-cafe — Canva 12 — barres appariées thé / café (importations 2015–2025) + disponibilité FAO 2023

Spécification pour l'auteur de la slide (reconstruction D3) **et** pour le relecteur indépendant.
Données prêtes à l'emploi : `data/the-cafe.js` → `const D = ctx.data['the-cafe']` (généré par `tools/data/build_the-cafe.py`, qui se termine par des assertions : `resultats_complements.json`, recalcul des valeurs FAO depuis les fichiers bruts, titre Canva, étiquettes de la figure, recadrage Canva, lecture des barres sur l'image du PPTX).
Règle d'or : **la figure d'origine `f17_the_cafe` est la vérité visuelle** ; ici l'image du PPTX en est **la même figure redimensionnée** (§5), mais **rognée par la forme** : le panneau de droite n'est pas visible sur la slide Canva 12.

## 1. Message de la slide

* **Titre Canva exact** (`ppt/slides/slide12.xml`, Vidaloka 53,22 pt = 71 px, noir `#000000`, aligné à gauche, interligne 59,61 pt = 79,5 px, 2 lignes — coupure après « 13 t ») :
  **« Le monde boit du café, la Mauritanie du thé : 13 t de thé importées pour 1 t de café »**
  (espaces ordinaires, pas d'apostrophe). Dans `D.meta.title`. Boîte : x 253,2 · **y 82,3** (plus haut que sur les slides 10, 11 et 14 : y 113,0) · 1 517,1 × 158,7 px.
* Le titre dit **deux choses**, que la figure d'origine porte dans **ses deux panneaux** :
  1. **« Le monde boit du café, la Mauritanie du thé »** → **panneau de droite** (FAO 2023, kg par habitant et par an) : médiane mondiale **2,75 kg de café** pour 0,41 kg de thé ; Mauritanie **3,3 kg de thé** pour 0,4 kg de café ;
  2. **« 13 t de thé importées pour 1 t de café »** → **panneau de gauche** (importations 2015–2025, tonnes) : 13 est le rapport des **moyennes 2023–2025** (18 430 t ÷ 1 384 t = 13,3) ; le rapport annuel baisse de ×24 (2015) à ×12 (2025\*).
* **⚠ Sur la slide Canva 12, seul le panneau de GAUCHE est visible** : l'image est recadrée par sa forme (`fillRect r = −62383` → 61,6 % de la largeur visible). Le panneau FAO, qui porte la première moitié du titre, est **dans le PPTX mais hors de la slide**. De plus, **le « 13 » n'est écrit nulle part sur le graphique** (les étiquettes des dernières années sont ×19, ×11, ×12). Voir §7 (étapes) et §10 (pièges).
* Pas de sous-titre, de source, de légende hors figure ni d'encadré sur Canva 12 : le titre et le graphique (plus le bloc olive à gauche et la feuille à droite). L'encadré « Ce qu'il faut retenir » (× 13, miroir du monde, le café progresse, mais…) de la slide d'origine est dans `D.panelOriginal`.
* Durée prévue : 35 s (`data/notes.js`). La phrase de transition des notes (« Revenons au sucre… ») ne correspond **plus** à l'ordre Canva (voir §10, point 12).

## 2. Images de référence (chemins relatifs à la racine du projet `atay-datastory/`)

| Rôle | Fichier |
| --- | --- |
| **Figure d'origine, vérité visuelle** (1848 × 1001 px, 220 dpi, fond transparent, 2 panneaux) | `figures/f17_the_cafe.png` et `.svg` ; code : `src/04_graphiques.py`, fonction `g_the_cafe()` |
| Image placée dans le PPTX (1664 × 901 px, RGBA) | `presentation_web/tools/reference/charts/canva_slide12_chart_image16.png` — **même figure, réduite ×0,9004** (écart moyen mesuré 0,56 / 255 ; aucun texte, nombre ni couleur différent) |
| Rendu Canva 1920 × 1080 (polices exactes) | `presentation_web/tools/reference/slides/ref-12.png` (panneau de gauche seul) |
| XML de la slide | `presentation_web/tools/reference/pptx_unzipped/ppt/slides/slide12.xml` |
| **Ancienne version de la slide** (avec encadré « × 13 » ; café scindé grains / soluble, 2025\* hachuré) | `apercu_slides/slide_07.png` ; texte de l'encadré : `src/05_presentation.py`, lignes 252–265 |

## 3. Provenance des données

| Donnée | Source exacte |
| --- | --- |
| thé : tonnes importées par an | `data_prep/the_cafe_annuel.csv` (= `commerce_annuel.csv`), colonne `the_t` (UN Comtrade, SH 0902) |
| café : tonnes importées par an | même fichier, `cafe_t` = café en grains `cafe_grains_t` (SH 0901) + soluble `cafe_soluble_t` (SH 210111 + 210112), tonnes brutes ; Comtrade, consulté le 22/11/2026 |
| rapport thé / café (étiquettes ×N) | colonne `ratio_the_sur_cafe_t_calc` ; étiquette = `f"×{ratio:.0f}"` (`src/04_graphiques.py`) |
| **13** du titre | `resultats_complements.json → the_cafe.ratio_the_cafe_moy_2023_2025` = 13,0 = 18 430 t ÷ 1 384 t (moyennes 2023–2025 : `the_t_moy_2023_2025` 18 430, `cafe_t_moy_2023_2025` 1 384) ; 21 en 2015–2017 (706 t de café) |
| panneau droit : kg/hab/an, FAO 2023 | `resultats_complements.json → the_cafe.fao_2023`, **recalculé** par le build depuis `data_prep/comparaison_internationale_2023.csv` (thé, `the_kg_hab_an`, 175 pays) et `data_brut/fao_fbs_extrait_cafe.csv` (café, élément « Food supply quantity (kg/capita/yr) », 2023, 177 pays, produit « Coffee and products ») : Mauritanie thé **3,3** (17e sur 175) · café **0,4** (flag **E** = estimation FAO, 147e sur 177) ; médiane mondiale thé **0,41** · café **2,75** |
| rapports du panneau droit | 3,3 ÷ 0,4 = **8,25** (`resultats_complements.json` : 8,2) ; 2,75 ÷ 0,41 = **6,71** (6,7) → « 8 × plus de thé », « 7 × plus de café » |
| titre | `ppt/slides/slide12.xml` (Vidaloka) |

Chaîne : Comtrade / FAOSTAT FBS → `src/02_preparer.py`, `src/03b_complements.py` → `the_cafe_annuel.csv`, `resultats_complements.json` → `src/04_graphiques.py::g_the_cafe` → `figures/f17_the_cafe.png`.

Clés de `D` : `meta` (id, `canva: 12`, titre, `steps: 1`, `states` (état 0 = panneau gauche = Canva 12 ; état 1 = + panneau FAO, **bonus**), année provisoire, `series.tea|coffee`, `source`, `colors`, `canvaImage` (position, recadrage `visibleX` 0,6158), `style` (largeur de barre, tailles de texte)) · `years` ·
`imports[]` (`year`, `teaT`, `cafeT`, `ratio` brut, **`ratioLabel`** = étiquette exacte « ×24 », **`teaLabel`** / **`cafeLabel`** = « 17 327 t » / « 934 t » et **`ratioText`** = « 18,55 » (2 décimales) pour l'info-bulle, `cafeGrainsT`, `cafeSolubleT`, `provisional`) ·
`panels.left` (titre « Importations, 2015–2025 », `yLabel`, `axis.y` : 0 → 26, graduations 0, 5, … 25 ; `axis.x` : 2014,4 → 2025,6, `tickLabels` = une année sur deux + « 2025* », `tickLabelsAll` ; `legend`, `note`) ·
`panels.right` (titre « Disponibilité (FAO), 2023 », `yLabel`, `axis.y` : 0 → 4,5, graduations **françaises** « 0,0 … 4,5 » ; `groups[]` = Mauritanie, Médiane mondiale : `teaKg`, `coffeeKg`, **`teaLabel`, `coffeeLabel`** (« 3,3 », « 0,40 », « 0,41 », « 2,8 »), `callout.lines`, `labelLines` ; nombres de pays, flag, rang du café `coffeeRankMauritania` 147 et **rang du thé `teaRankMauritania` 17**) ·
`titleFacts` (d'où vient le « 13 ») · **`crossCheckPerCapita2023`** (Comtrade par habitant ≠ FAO : voir §10, point 3) · `panelOriginal` (encadré d'origine : absent du Canva).

## 4. Inventaire exhaustif de la figure d'origine `f17`

### 4.1 Cadre

* Figure matplotlib 8,4 × 4,55 in, mise en page contrainte, **2 panneaux** de largeurs 1,75 : 1, PNG 220 dpi = 1848 × 1001 px, fond transparent. Pas de titre global, pas de légende globale : chaque panneau a son titre.
* Facteur f17 → scène (image du PPTX posée à (547,8 ; 253,7), 1 373,6 px de large, **échelle 0,7433**) : 1 pt de la figure = **2,2713 px de scène**. Police de la figure : Liberation Sans ; **police du deck : Work Sans**.

### 4.2 Panneau gauche — « Importations, 2015–2025 » (visible sur Canva 12)

| Élément | Valeur |
| --- | --- |
| Titre du panneau | « **Importations, 2015–2025** » (tiret demi-cadratin), **gras 12 pt = 27 px**, `#171717`, aligné à gauche sur l'axe Y (x ≈ 632, centre y ≈ 272 sur `ref-12.png`) |
| Axe Y | linéaire, à zéro, **0 → 26** (milliers de tonnes) ; graduations **0 · 5 · 10 · 15 · 20 · 25** (pas de « 26 »), 11,5 pt = 26 px, `#5E5B52`, alignées à droite ; libellé « **milliers de tonnes importées** » pivoté 90°, 12 pt, `#5E5B52`, x ≈ 566 |
| Axe X | étendue **2014,4 → 2025,6** ; une graduation par année mais **libellés seulement 2015 · 2017 · 2019 · 2021 · 2023 · 2025\*** (une année sur deux + 2025\*), 26 px, `#5E5B52`, centrés sous la **paire** de barres de l'année (centre y ≈ 944) |
| Traits d'axe | gauche et bas, `#A7A396`, 0,8 pt ; haut et droite absents ; aucune graduation visible |
| Grille | horizontale seulement, `#DEDACB`, 0,7 pt, derrière les barres |
| **Barres appariées** | 11 années × 2 barres : **thé `#086536`** à x = année − 0,19, **café `#5E5B52`** à x = année + 0,19, **largeur 0,38 an = 25,6 px**, collées (pas d'écart au sein de la paire), sans bordure, **sans hachure** (2025\* compris) ; hauteur = `teaT / 1000` et `cafeT / 1000` (milliers de tonnes) |
| **Étiquettes de rapport « ×N »** | texte `×24 · ×20 · ×20 · ×14 · ×18 · ×15 · ×12 · ×22 · ×19 · ×11 · ×12` (2015 → 2025), **orange `#B9782D` gras 9,5 pt = 22 px**, centré sur l'année (donc entre les deux barres, au-dessus du côté droit de la barre de thé), **ligne de base à (thé en kt + 0,7)** |
| Légende | dans le tracé, en haut à gauche, à la hauteur 24,6 : carré plein (marqueur `s`, ≈ 20 px) **thé `#086536`** puis texte « **thé** » (gras 11 pt = 25 px, vert) ; carré **café `#5E5B52`** puis « **café** » (gras, gris) ; positions : carré « thé » à x = 2014,75, texte à x + 0,25 ; carré « café » à 2016,1, texte à 2016,35 |
| Note orange | « **en orange : tonnes de thé pour 1 tonne de café** » en (2014,6 ; 22,4), `#B9782D`, 9,5 pt = 22 px, **non gras** |

### 4.3 Panneau droit — « Disponibilité (FAO), 2023 » (**absent de la slide Canva 12**)

| Élément | Valeur |
| --- | --- |
| Titre du panneau | « **Disponibilité (FAO), 2023** », gras 12 pt = 27 px, `#171717`, aligné à gauche sur l'axe Y du panneau |
| Axe Y | linéaire, à zéro, **0 → 4,5** kg ; graduations tous les 0,5 (**0,0 · 0,5 · … · 4,5**, 10 libellés ; la figure écrit « 0.0 », « 0.5 »…) ; libellé « **kg par habitant et par an (2023)** » pivoté 90° |
| Axe X | deux catégories : « **Mauritanie** » et « **Médiane** / **mondiale** » (deux lignes), 26 px, `#5E5B52`, centrées sous chaque groupe ; trait d'axe **gauche** (vertical, `#A7A396`, à x = 1 259,5 sur la figure) et **bas** ; haut et droite absents ; aucune graduation visible |
| Barres | par groupe, **thé `#086536`** (x = groupe − 0,2) puis **café `#5E5B52`** (x = groupe + 0,2), **largeur 0,38**, collées ; Mauritanie : thé **3,3**, café **0,4** ; médiane : thé **0,41**, café **2,75** |
| Étiquettes de valeur | au-dessus de chaque barre (+0,06 kg), **gras 10,5 pt = 24 px**, couleur de la barre ; texte **« 3,3 » · « 0,40 » · « 0,41 » · « 2,8 »** (règle : **1 décimale si la valeur ≥ 1, sinon 2 décimales** ; 2,75 s'affiche « 2,8 ») |
| **Bulles orange** | au-dessus de chaque groupe, centrées, **orange `#B9782D` gras 10,5 pt = 24 px**, 2 lignes, la ligne de base de la seconde à 3,75 kg : « **8 × plus** / **de thé** » (Mauritanie) et « **7 × plus** / **de café** » (médiane) ; l'espace entre « 8 » et « × » est une espace **ordinaire** dans le code de la figure (`U+0020`) ; `data/the-cafe.js` la rend **insécable** (`U+00A0`) pour éviter une coupure de ligne, rendu identique |
| Grille | idem panneau gauche |

### 4.4 Couleurs et styles

| Élément | Couleur / style |
| --- | --- |
| Thé : barres, légende, étiquettes de valeur | `#086536` |
| Café : barres, légende, étiquettes de valeur | `#5E5B52` (gris chaud ; la variable `CAFE_SOL` = `#CDBF98` du code **n'est pas utilisée** : pas de café soluble séparé) |
| **Accent unique** | orange `#B9782D` : étiquettes ×N, note, bulles « 8 × plus de thé » / « 7 × plus de café » |
| Titres de panneau | `#171717` (gras) |
| Graduations, libellés d'axes, noms de groupes | `#5E5B52` |
| Axes / grille | `#A7A396` / `#DEDACB` |

### 4.5 Ce que la figure ne contient PAS

Pas de hachure ni de marque pour 2025\* (l'astérisque seul) ; pas d'étiquette de valeur sur les barres de gauche (ni 11 579 ni 486…) ; pas de café soluble distingué (barre grise unique) ; pas de « 13 » ; pas de rang ni de nombre de pays (175, 177) ; pas de flag « E » ; pas de ligne de médiane ; pas de source dans l'image.

### 4.6 Éléments conditionnels

* « **2025\*** » : l'astérisque est expliqué dans `D.meta.provisionalNote` (« 2025\* provisoire (publication récente, révisable) ») et dans le sous-titre de la slide d'origine (« 2025\* provisoire »), **pas** sur le Canva.
* Le café du panneau droit est une **estimation FAO** (flag E) ; le thé est aussi estimé par la FAO (flag E sur les 176 lignes, voir la spec `the-kg-hab`).

## 5. Figure d'origine ≈ image du PPTX (mesuré) — ce qui change réellement

| Point | Figure d'origine `f17` | Image du PPTX / slide Canva 12 | Recommandation |
| --- | --- | --- | --- |
| Contenu | 2 panneaux | même image **recadrée à gauche** (61,6 % visibles) | panneau gauche à l'état 0, panneau droit à l'état 1 |
| Résolution | 1848 × 1001 | 1664 × 901 (×0,9004), écart moyen 0,56 / 255 | redessiner en D3 (net) |
| Nombres, textes, couleurs | — | **identiques** (×24 … ×12 ; 3,3 · 0,40 · 0,41 · 2,8 ; « 8 × plus de thé » ; « 7 × plus de café ») | `D` |
| Séparateurs des graduations du panneau droit | « 0.0 », « 0.5 », … (point) | idem | virgule française « 0,0 » … « 4,5 » (`D.panels.right.axis.y.tickLabels`) |
| Valeurs de barres décimales | virgule (« 3,3 », « 0,40 ») | idem | déjà françaises |
| Taille sur la scène | 1848 px natifs | image posée à l'échelle 0,7433 (1 373,6 × 744,4 px) | garder l'échelle 0,7433 (§6) |
| **Ancienne version** (`apercu_slides/slide_07.png`, rendu le 25/11 à 13:31, avant la régénération de `f17` à 14:08) | légende « thé · café en grains · café soluble » ; barres de café **empilées** grains (gris) + soluble (beige `#CDBF98`) ; barre de thé 2025\* **hachurée** | la figure actuelle (`f17`, régénérée le 25/11 à 14:08) et le Canva : **une seule barre grise** pour le café, **aucune hachure** | état de repos = Canva ; grains / soluble en **détail optionnel** (§9, point 3) |

Il n'y a **pas** de divergence de données entre la figure et l'image du PPTX ; la seule divergence est le recadrage.

## 6. Mise en page cible dans la slide Canva 12 (scène 1920 × 1080 ; 1 px = 9 525 EMU)

| Élément (XML) | x | y | largeur | hauteur |
| --- | --- | --- | --- | --- |
| Titre (TextBox 7), Vidaloka 71 px, 2 lignes | 253,2 | **82,3** | 1 517,1 | 158,7 |
| **Forme de l'image** (Freeform 6) = zone visible | **547,8** | **253,7** | **845,9** | **744,4** |
| Image entière (étirée hors de la forme) | 547,8 | 253,7 | 1 373,6 | 744,4 (échelle 0,7433) |
| Feuille (Freeform 5), pivotée 23,65° | 1 683,4 | 279,8 | 341,2 | 447,5 |
| Bloc olive `#648B33` (groupe 2) | −101,6 | 337,2 | 324,0 | 324,0 (visible : x 0 → 222) |

Ordre des calques Canva : bloc olive, feuille, graphique, titre.

**Repères du panneau gauche mesurés sur `f17` puis vérifiés sur `ref-12.png`** (px de scène, géométrie Canva) : axe Y en **x = 632,2** ; ligne de base **y = 920,1** ; graduation 25 **y = 323,2** ; **23,87 px par millier de tonnes** ; **67,27 px par année** ; centre de la paire 2015 en **x = 672,3** ; fin de l'axe X **x = 1 385,5** ; largeur de barre **25,6 px** ; thé en x(année) − 12,8, café en x(année) + 12,8.
`x(année) = 672,3 + (année − 2015) × 67,27` · `y(v) = 920,1 − v × 23,87` (v en milliers de tonnes). Valeurs :

| année | 2015 | 2016 | 2017 | 2018 | 2019 | 2020 | 2021 | 2022 | 2023 | 2024 | 2025 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| x de la paire | 672,3 | 739,6 | 806,8 | 874,1 | 941,4 | 1 008,6 | 1 075,9 | 1 143,2 | 1 210,4 | 1 277,7 | 1 345,0 |
| haut de la barre thé (y) | 643,6 | 534,1 | 509,0 | 503,4 | 476,5 | 542,7 | 474,6 | 504,1 | 506,4 | 482,2 | 451,5 |
| haut de la barre café (y) | 908,5 | 901,2 | 899,9 | 891,3 | 895,9 | 895,3 | 881,4 | 901,5 | 897,8 | 881,6 | 881,7 |
| ligne de base de « ×N » (y) | 626,9 | 517,4 | 492,3 | 486,7 | 459,8 | 526,0 | 457,9 | 487,4 | 489,7 | 465,5 | 434,8 |

(ex. lus sur `ref-12.png` : sommet de la barre de thé 2015 à y ≈ 644 ; sommet de 2025\* à y ≈ 451 ; « ×24 » centré à y ≈ 619.)
**Repères du panneau droit** (même échelle ; **hors slide Canva** : en géométrie Canva il serait à droite, x 1 484 → 1 915) : axe Y en x = **1 484,0** ; graduation 4,5 en y = **299,8** ; **137,84 px par kg** ; centres de groupe en **x = 1 589,1** (Mauritanie) et **1 809,2** (médiane) ; largeur de barre **83,2 px** ; thé en groupe − 44,0, café en groupe + 44,0 ; sommets : Mauritanie thé y = 465,2, café y = 864,9 ; médiane thé y = 863,5, café y = 541,0 ; ligne de base de la 2e ligne des bulles y = 403,2.

**Mise en page recommandée : une seule géométrie, un seul décalage.** Poser la **figure entière** (les deux panneaux, 1 373,6 × 744,4 px, **échelle 0,7433**, identique au Canva) dans un seul SVG ; à l'**état 0** le groupe est **translaté de +267,8 px** pour que le panneau gauche retrouve exactement sa place Canva (axe Y en x = 632,2) et le panneau droit est invisible ; à l'**état 1** la translation revient à 0 (la figure occupe x **280,5 → 1 654,1**, y 253,7 → 998,1 : à gauche de la feuille, à droite du bloc olive) et le panneau droit entre. Tailles de texte (px de scène, minimums de l'ARCHITECTURE) : graduations **26** · titres de panneau **27 gras** · légende **25 gras** · « ×N », note orange et étiquettes de valeur **24** (les 22 px de la figure d'origine passent à 24 : minimum des annotations) · libellés de groupe **26**. Ancrage D3 :

```js
const D = ctx.data['the-cafe'];
const S = 0.7433;                                       // f17 → scène ; 1 pt = 2,2713 px
const x = d3.scaleLinear().domain([2014.4, 2025.6]).range([113.5 * S, 1127 * S]);          // à l'intérieur du groupe (origine = coin haut-gauche de la figure)
const y = d3.scaleLinear().domain([0, 26]).range([896.5 * S, 63 * S]);                      // milliers de tonnes (axe de 0 à 25 affiché, 26 en réserve)
// paire de l'année a : thé x(a − 0,19), café x(a + 0,19), largeur 0,38 × 67,27 px ; étiquette « ×N » : x(a), y(thé/1000 + 0,7)
// panneau droit : axe à x = 1259,5 × S, y(kg) = (896,5 − kg × 185,4) × S ; centres de groupe 1401 × S et 1697 × S
```

## 7. Étapes narratives proposées (`steps: 1` ⇒ états 0 et 1 ; décision de l'auteur pour l'état 1)

| État | Ce qui apparaît | Mouvement suggéré | Raison |
| --- | --- | --- | --- |
| **0** (entrée = Canva 12) | Titre ; cadre du panneau gauche : titre « Importations, 2015–2025 », grille, graduations, libellé « milliers de tonnes importées », légende « thé / café », note orange (fondu 300 ms). Puis **les barres poussent de la base, année par année, de gauche à droite** (décalage 90 ms ; thé, puis café 60 ms après) ; chaque « ×N » entre quand sa barre de thé arrive en haut (compteur de 0 à N). *Option « ajout dérivé du titre » (à valider par l'auteur)* : en dernier, une **accolade fine orange** au-dessus de 2023–2025\* portant « × 13 » (+ « moy. 2023–2025 » en petit), texte d'origine de l'encadré (`D.panelOriginal.kpi`, `kpiLabel`) | `charts.growBars`, `charts.count`, `charts.fade` | on voit l'écart thé / café (les barres grises sont minuscules) et le rapport qui baisse de ×24 à ×12 ; l'accolade relie la figure au « 13 » du titre |
| **1** (bonus, hors Canva 12) | Le groupe se **décale de 267,8 px vers la gauche** (700 ms, easing `inOut`) ; le **panneau FAO entre** : titre, grille, graduations (« 0,0 » … « 4,5 »), libellé, noms de groupes ; barres de la **Mauritanie** (thé 3,3 puis café 0,4), puis de la **médiane mondiale** (thé 0,41 puis café 2,75), étiquettes qui comptent (« 3,3 », « 0,40 », « 0,41 », « 2,8 »), enfin les deux bulles orange **« 8 × plus de thé »** et **« 7 × plus de café »**. Le panneau gauche **reste** | `charts.growBars`, `charts.count`, `charts.fade` | première moitié du titre : « le monde boit du café, la Mauritanie du thé » : c'est le **miroir** (la Mauritanie est à l'inverse de la médiane mondiale) |

`step(i)` idempotent : l'état 1 inclut tout l'état 0 (y compris l'accolade si retenue). `final()` = état 1 sans animation ; `?print` = état 1 ; `reduced` : états finaux instantanés. **Si l'auteur ne veut pas du panneau FAO**, utiliser `steps: 0` (comme le squelette généré par le convertisseur) : la slide est alors exactement le Canva 12, mais **le « monde boit du café » n'est plus démontré** (§10, point 1). Retour en arrière : le panneau FAO sort par la droite et le groupe revient à la position Canva.

Question « À votre avis ? » (optionnelle ; réponse = le chiffre du titre) : *« À votre avis, combien de tonnes de thé la Mauritanie importe-t-elle pour une tonne de café ? »* — options : 1 t · 3 t · **13 t** (bonne réponse : 18 430 t de thé pour 1 384 t de café, moyennes 2023–2025) · 50 t.

## 8. Contenu d'info-bulle recommandé

* **Panneau gauche, survol d'une paire (bande annuelle d'≈ 67 px, toute la hauteur)** :
  ```
  2023
  Thé : 17 327 t                       (pastille verte)
  Café : 934 t                          (pastille grise ; grains 819 t + soluble 115 t)
  ×19 : 18,55 t de thé pour 1 t de café (2 décimales : 1 décimale donnerait « 20,5 » à côté de ×20 en 2016)
  ```
  2025 : « 2025\* — provisoire (publication récente, révisable) ». Format : `kit.fr(tonnes, 0)` ; rapport à **2 décimales** (`ratioText`, ex. « 18,55 ») pour ne pas afficher « 20,5 » à côté de « ×20 » (2016) ni « 14,5 » à côté de « ×14 » (2018) : 20,49 et 14,48 sont bien arrondis à 20 et 14 ; toujours depuis les valeurs **brutes** de `D` (17 327,1504 → « 17 327 t »).
* **Survol du « ×N » ou de l'accolade** : « Rapport annuel thé / café (tonnes) ; le « 13 » du titre est le rapport des moyennes 2023–2025 : 18 430 t ÷ 1 384 t = 13,3 ».
* **Panneau droit, survol d'une barre** : « Mauritanie — thé : 3,30 kg par habitant et par an (17e sur 175 pays) » ; « Mauritanie — café : 0,40 kg (147e sur 177 pays ; estimation FAO) » ; « Médiane mondiale — thé : 0,41 kg (175 pays) » ; « Médiane mondiale — café : 2,75 kg (177 pays) » (**2 décimales** : l'étiquette « 2,8 » arrondit 2,75).
* **Survol d'une bulle orange** : « 3,3 kg ÷ 0,4 kg ≈ 8 : un Mauritanien dispose de 8 fois plus de thé que de café » / « 2,75 kg ÷ 0,41 kg ≈ 7 : la médiane mondiale dispose de 7 fois plus de café que de thé ».
* **Survol de la barre de café** (option) : mention « soluble non converti en équivalent grain : le poids du café est plutôt sous-estimé » (note du script oral d'origine).

## 9. Interactions recommandées

1. **Survol / focus d'une paire** : les autres paires à 55 % ; info-bulle ci-dessus ; clavier ← / → (roving tabindex), Échap ; `aria-label` de chaque paire : « 2023 : 17 327 tonnes de thé et 934 tonnes de café importées, 19 tonnes de thé pour 1 tonne de café ».
2. **Légende cliquable « thé » / « café »** (les deux libellés existent dans la figure) : isole une série (l'autre à 25 %) ; second clic = retour ; l'axe ne change pas (jamais de réechelonnage).
3. **Détails (bouton discret, désactivé par défaut)** : scinde chaque barre de café en **grains** (gris `#5E5B52`) et **soluble** (sable `#CDBF98`, `charts.colors.sand`, couleur du « café soluble » du script oral d'origine) : le soluble passe de 3 % (2015–2022) à **76 % du café en 2025\*** (`D.panelOriginal.points[1]`). Information de l'auteur, absente de la figure.
4. **État 1 : survol d'un groupe** : l'autre groupe à 55 % ; la bulle orange de ce groupe s'épaissit.
5. `aria-label` du SVG : « Importations de thé et de café de 2015 à 2025 : environ 13 tonnes de thé pour 1 tonne de café en moyenne 2023–2025, de ×24 en 2015 à ×12 en 2025 ; en 2023, la Mauritanie dispose de 3,3 kg de thé et 0,4 kg de café par habitant, contre 0,41 kg de thé et 2,75 kg de café pour la médiane mondiale ».
6. Pas de tri ; pas de zoom.

## 10. Pièges de fidélité

1. **Le panneau FAO est rogné sur le Canva 12** (décision probable de l'auteur, pour la place) : sans lui, **rien sur la slide ne montre que « le monde boit du café »**. Conserver l'état 0 = Canva fidèle ; l'état 1 (FAO) est un **bonus à valider**.
2. **Le « 13 » n'est pas une étiquette du graphique.** Il vient des **moyennes** 2023–2025 (13,3) ; les étiquettes de ces années sont ×19, ×11, ×12 (moyenne arithmétique des trois rapports : 14,0). Ne pas écrire « ×13 » sur une barre ; si l'accolade « × 13 » est ajoutée, c'est un **ajout dérivé du titre** (texte de l'encadré d'origine).
3. **Deux « rapports » pour la Mauritanie en 2023, deux mesures** : ×19 (tonnes importées, Comtrade) et « 8 × plus de thé » (disponibilité FAO, kg par habitant). Ils ne se recoupent pas : le café FAO (0,40 kg, estimation) vaut **≈ 2,2 fois** le café importé par habitant d'après Comtrade (0,19 kg en 2023 ; pour le thé : 3,45 kg importés contre 3,3 kg FAO, écart faible). Les deux panneaux ne sont pas interchangeables ; la FAO exprime « Coffee and products » en disponibilité alimentaire, Comtrade compte les **tonnes brutes** (soluble non converti).
4. **Arrondis des « ×N »** : `f"×{ratio:.0f}"` ; rapports bruts : 23,85 · 20,49 · 20,41 · 14,48 · 18,33 · 15,24 · 11,53 · 22,41 · 18,55 · 11,40 · 12,20 — aucun n'est sur un 0,5 : l'arrondi usuel donne les mêmes entiers (×24 ×20 ×20 ×14 ×18 ×15 ×12 ×22 ×19 ×11 ×12). Utiliser `ratioLabel`.
5. **Étiquettes du panneau droit** : « 3,3 » (1 décimale), « 0,40 » (2 décimales, **zéro final conservé**), « 0,41 », « 2,8 » (2,75 arrondi) ; ne pas afficher « 2,75 » ni « 0,4 » dans les étiquettes (les 2 décimales sont réservées à l'info-bulle).
6. **Graduations X** : seules 2015, 2017, 2019, 2021, 2023, 2025\* sont écrites ; ne pas ajouter les années paires dans l'état de repos (`tickLabelsAll` sert à l'info-bulle).
7. **Pas de hachure pour 2025\*** ; les deux barres de 2025\* ont les mêmes couleurs que les autres.
8. **Orange unique** : ×N, note, bulles. Le thé reste vert, le café gris : ne pas colorer le café en orange ni en sable à l'état de repos (le sable `#CDBF98` n'existe que dans le détail optionnel).
9. **Légende** : carrés (pas des ronds), « thé » vert gras puis « café » gris gras ; la note orange est **non gras** et passe sous la légende.
10. **Médiane « mondiale »** = médiane des **177 pays** (café) / **175 pays** (thé), chaque pays comptant pour un : ce n'est pas la consommation moyenne de la population mondiale.
11. **Titre plus haut** (y 82,3) que sur les autres slides du premier verre : la figure démarre à y = 253,7, juste sous le titre.
12. **Notes de l'orateur à corriger** (`data/notes.js`, produit par `tools/data/build_notes.py` depuis `src/script_oral.py`) : (a) `graphique` décrit « gris = café en grains, **beige = café soluble** » et l'aperçu antérieur `apercu_slides/slide_07.png` était bien ainsi, mais la figure actuelle et le Canva n'ont **qu'une barre grise** (la variable `CAFE_SOL` est inutilisée) ; (b) la transition « Revenons au sucre : 86 kg importés par habitant, est-ce vraiment ce que nous mangeons ? » vient de l'ancien ordre ; dans le Canva, la slide suivante est « Le Mauritanien dispose de 3,3 kg de thé par an… » (`the-kg-hab`). À signaler à l'auteur des notes.
13. **Doublon avec la slide suivante** : le chiffre « 3,3 kg de thé » du panneau FAO est aussi celui de `the-kg-hab` (Canva 13) ; les deux slides racontent la même source (FAO FBS 2023, flag E) : cohérent, à ne pas présenter comme deux mesures différentes.
14. Apostrophes droites, espaces ordinaires dans le titre, comme dans le PPTX.

## 11. Vérifications chiffrées pour le relecteur (DOM final)

Convention proposée : chaque barre porte `data-year`, `data-series` (`tea` | `coffee`), `data-value` (tonnes brutes ou kg) ; chaque étiquette `data-label` ; adaptez les sélecteurs, pas les valeurs.

| Valeur / texte attendu | Où dans le DOM | Source |
| --- | --- | --- |
| titre « Le monde boit du café, la Mauritanie du thé : 13 t de thé importées pour 1 t de café » | titre de la slide | Canva 12 |
| titre de panneau « Importations, 2015–2025 » ; libellé « milliers de tonnes importées » ; graduations Y « 0 · 5 · 10 · 15 · 20 · 25 » ; graduations X « 2015 · 2017 · 2019 · 2021 · 2023 · 2025\* » | état 0 | `panels.left` |
| 11 barres de thé (t) : 11579.346 · 16164.46 · 17218.443 · 17452.688 · 18579.591 · 15805.6285 · 18659.337 · 17424.0784 · 17327.1504 · 18338.8645 · 19624.79164 | `[data-series=tea]`, années 2015 → 2025 | CSV `the_t` |
| 11 barres de café (t) : 485.554 · 788.853 · 843.618 · 1205.3124 · 1013.644 · 1037.346 · 1617.9605 · 777.686 · 934.0505 · 1609.156 · 1608.373437 | `[data-series=coffee]` | CSV `cafe_t` |
| étiquettes ×N : « ×24 · ×20 · ×20 · ×14 · ×18 · ×15 · ×12 · ×22 · ×19 · ×11 · ×12 » | au-dessus des paires 2015 → 2025 | `imports[].ratioLabel` |
| légende « thé » (vert) et « café » (gris) ; note « en orange : tonnes de thé pour 1 tonne de café » (orange, non gras) | panneau gauche | `panels.left` |
| rapports de hauteur (indépendants de l'échelle) : (y₀ − y(v)) / (y₀ − y(25)) = v / 25 ± 0,005 ; ex. thé 2025 : 0,785 ; thé 2015 : 0,463 ; café 2024 : 0,064 | sommets des barres | échelle linéaire à zéro |
| largeur de barre ≈ 25,6 px (échelle 0,7433), thé à gauche, café à droite, collées | barres d'une paire | §4.2 |
| état 0 : panneau FAO **absent** ou invisible ; état 1 : présent | `ATAY.engine.go('the-cafe', n)` | §7 |
| état 1 : « Disponibilité (FAO), 2023 » ; « kg par habitant et par an (2023) » ; graduations « 0,0 · 0,5 · … · 4,5 » ; groupes « Mauritanie » et « Médiane / mondiale » | panneau droit | `panels.right` |
| état 1 : barres 3.3 · 0.4 · 0.41 · 2.75 (kg) ; étiquettes « 3,3 » · « 0,40 » · « 0,41 » · « 2,8 » ; bulles « 8 × plus » / « de thé » et « 7 × plus » / « de café » | panneau droit | `groups[]` |
| rapports de hauteur du panneau droit : (y₀ − y(v)) / (y₀ − y(4,5)) = v / 4,5 ± 0,005 ; ex. Mauritanie thé 0,733 ; médiane café 0,611 | sommets des barres | échelle linéaire à zéro |
| couleurs : thé `#086536`, café `#5E5B52`, orange `#B9782D` (×N, note, bulles, rien d'autre) | styles | §4.4 |
| aucune hachure ; aucun « 13 » sur une barre ; absence de pays autres que la Mauritanie et la médiane | DOM | §4.5 |
| info-bulle 2023 : « 17 327 t », « 934 t », « 18,55 » ; 2025 : « provisoire » ; Mauritanie café : « 0,40 » et « 147e » ; médiane café : « 2,75 » | survol | `teaT`, `cafeT`, `ratio`, rang |

## 12. Recoupements effectués

* **Build** (`python tools/data/build_the-cafe.py -v`) : **36 assertions** — titre Canva ; `teaLabel` / `cafeLabel` / `ratioText` (2 décimales) ; aucun rapport annuel sur un 0,5 (l'arrondi de Python = celui de JavaScript) ; rang du thé 17e sur 175 ; recoupement par habitant (Comtrade 3,45 / 0,19 kg ; FAO café = 2,2 × Comtrade) ; repères du §6 retrouvés sur l'image (axe Y x = 632,2 ; ligne de base y = 920,4 ; graduation 25 y = 323,4 ; 67,31 px par année, à ±2,5 px) ; 13 = 18 430 ÷ 1 384 = 13,3 (`resultats_complements.json`) ; moyennes 2023–2025 (18 430 t, 1 384 t) et 2015–2017 (×21, 706 t) ; même formule de titre dans `05_presentation.py` ; 11 années sans valeur manquante ; thé : `the_cafe_annuel.csv` = `commerce_annuel.csv` ; café = grains + soluble ; `ratio` = colonne du CSV ; étiquettes ×N ; tonnes arrondies = Canva 10/11 ; graduations X ; textes du panneau gauche retrouvés dans `04_graphiques.py` ; **FAO 2023 recalculé depuis les fichiers bruts** : Mauritanie thé 3,3, café 0,4 ; médianes thé 0,41, café 2,75 = `resultats_complements.json` ; 175 pays (thé), 177 (café), 147e en café, flag E ; étiquettes 3,3 / 0,40 / 0,41 / 2,8 ; bulles « 8 × plus de thé » / « 7 × plus de café » ; rapports 8,25 et 6,71 ; graduations Y françaises ; textes du panneau droit retrouvés dans `04_graphiques.py` ; encadré d'origine (× 13, +96 %, +23 %, 76 %, 0,7 / 22,2 M USD) ; recadrage Canva (548 · 254 · 846 × 744 ; `visibleX` 0,616).
* **Lecture des barres sur l'image du PPTX** (dans le build) : 22 barres du panneau gauche lues à **±0,030 millier de t** de `D` ; 4 barres du panneau droit à **±0,005 kg** ; panneau droit hors de la zone visible (dès x = 1 158 px de l'image contre 1 025 px visibles).
* **Lecture visuelle croisée** (images regardées une à une) : `f17` et `canva_slide12_chart_image16.png` — 11 étiquettes ×N (×24 ×20 ×20 ×14 ×18 ×15 ×12 ×22 ×19 ×11 ×12) = `imports[].ratioLabel` ; titres « Importations, 2015–2025 » et « Disponibilité (FAO), 2023 » ; légende « thé / café » ; note orange ; graduations X (2015 … 2025\*) ; graduations Y du panneau droit (0.0 … 4.5, points) ; étiquettes 3,3 · 0,40 · 0,41 · 2,8 ; bulles « 8 × plus de thé » et « 7 × plus de café » ; `ref-12.png` : seul le panneau gauche est visible.
* **Recalculé pour ce document** : FAO 2023 café Mauritanie 0,40 kg (flag E, 147e sur 177), médiane 2,75 kg ; thé Mauritanie 3,30 kg (17e sur 175), médiane 0,41 kg (`resultats.json → international_2023`) ; géométrie de `f17` mesurée sur le PNG (axe Y x = 113,5 ; ligne de base y = 896,5 ; 32,12 px par millier de tonnes ; 90,5 px par année ; 185,4 px par kg ; barres du panneau droit 1286–1397, 1404–1516, 1582–1693, 1700–1812) puis convertie en scène (×0,7433) et retrouvée sur `ref-12.png` à ±1 px ; barres de `f17` relues : thé 2015 → 11,57 kt, thé 2025 → 19,63 kt, café 2015 → 0,48 kt, café 2025 → 1,60 kt.
* **Chargement** : `data/the-cafe.js` exécuté dans `node` (`vm`, `window` simulé) : l'objet se charge et se relit en JSON pur.
