# Spécification du graphique « facture » (Canva 18)

> Fichiers liés : `data/facture.js` (données) · `tools/data/build_facture.py` (regénère le fichier et rejoue les assertions) ·
> figure d'origine `figures/f10_facture.png`. Tout ce qui est écrit ici a été relu sur les images (figure, image du PPTX,
> rendu `ref-18.png`) ou recalculé ; les nombres viennent de `data/facture.js`.

## 1. Message de la slide

**Titre Canva (exact, `ppt/slides/slide18.xml`)** : « La facture thé + sucre a presque doublé entre 2020 et 2024 : 352 M USD »
(Vidaloka 53,22 pt = 71 px, noir `#000000`, centré, 2 lignes, interligne 79,5 px, boîte x 198,1 · y 43,3 · 1 523,8 × 158,7 px).

Ce que le graphique doit faire comprendre : la valeur importée de thé et de sucre est passée de **183,7 M USD en 2020 à 351,8 M USD en 2024**
(× 1,91, soit +91,5 % : « presque doublé »), sur des années **comparables**. Avant 2020, les valeurs du sucre sont
sous-évaluées (rupture de série, expliquée par la slide « prix-2020 » qui précède) : ces barres ne se comparent pas à celles d'après.
Le sucre fait l'essentiel de la facture ; le thé reste une mince base verte (≈ 20 M USD).

## 2. Images de référence

| Rôle | Chemin | Remarque |
| --- | --- | --- |
| Figure d'origine (vérité visuelle) | `figures/f10_facture.png` (+ `.svg`) | 1 848 × 1 001 px, 220 dpi, fond transparent ; code : `src/04_graphiques.py`, fonction `g_facture()` (régénérée à l'identique : 0 pixel de différence) |
| Image du PPTX | `tools/reference/charts/canva_slide18_chart_image21.png` | 1 664 × 901 px : **la même figure redimensionnée** (écart moyen mesuré 0,38 / 255 ; aucun texte, nombre ni couleur différent) |
| Rendu de la slide Canva | `tools/reference/slides/ref-18.png` | 1 920 × 1 080 px, polices exactes |
| XML de la slide | `tools/reference/pptx_unzipped/ppt/slides/slide18.xml` | position de l'image et du titre |

## 3. Provenance des données

| Fichier | Colonnes / clés | Usage |
| --- | --- | --- |
| `data_prep/commerce_annuel.csv` (produits `the` et `sucre`, 2015–2025) | `valeur_usd` (÷ 10⁶ = M USD), `comparabilite_valeur`, `statut_annee` | hauteur de chaque segment (**tracée sans aucun arrondi**), drapeau « non comparable », statut de 2025 |
| `data_prep/resultats.json` | `facture.the_musd`, `facture.sucre_musd` (1 décimale), `facture.sucre_cumul_2020_2025_musd`, `.the_cumul_2020_2025_musd`, `.sucre_x_the_2020_2025`, `decomposition_sucre_2020_2024.*`, `annee_reference['2024']` | recoupement des valeurs, chiffres de l'encadré d'origine (clé `details`) |

Chaîne : CSV → `src/03_analyser.py` → `resultats.json` ; la figure lit directement le CSV. Seules les **étiquettes de total** sont arrondies (entier).

| année | thé (M USD) | sucre (M USD) | total (M USD) | étiquette | sucre comparable | x centre barre | y sommet thé | y sommet total |
| --- | ---: | ---: | ---: | :---: | :---: | ---: | ---: | ---: |
| 2015 | 15,2 | 29,3 | 44,48 | — | **non** | 513,5 | 899,0 | 845,7 |
| 2016 | 18,8 | 33,5 | 52,30 | — | **non** | 621,9 | 892,4 | 831,4 |
| 2017 | 18,6 | 57,4 | 76,03 | — | **non** | 730,4 | 892,7 | 788,2 |
| 2018 | 18,9 | 44,7 | 63,60 | — | **non** | 838,8 | 892,3 | 810,9 |
| 2019 | 20,6 | 58,6 | 79,23 | — | **non** | 947,2 | 889,2 | 782,4 |
| 2020 | 19,5 | 164,3 | 183,73 | 184 | oui | 1 055,7 | 891,2 | 592,1 |
| 2021 | 24,3 | 166,2 | 190,48 | 190 | oui | 1 164,1 | 882,5 | 579,8 |
| 2022 | 22,7 | 297,5 | 320,24 | 320 | oui | 1 272,5 | 885,3 | 343,4 |
| 2023 | 22,4 | 301,8 | 324,23 | 324 | oui | 1 381,0 | 885,9 | 336,2 |
| 2024 | 21,4 | 330,4 | 351,83 | 352 | oui | 1 489,4 | 887,7 | 285,9 |
| 2025* | 22,7 | 242,7 | 265,45 | 265 | oui | 1 597,8 | 885,3 | 443,2 |

Écarts constatés : thé 2015–2025 entre 15,2 et 24,3 M USD ; sucre 29,3 → 330,4 M USD ; 2024 est le maximum (351,83 M USD) ; 2025\* (provisoire) retombe à 265,45.
Par rapport à 2020 (total) : 2021 : +4 % · 2022 : +74 % · 2023 : +76 % · 2024 : +91 % · 2025 : +44 % (calculé depuis `total_musd`, non affiché par la figure).

### Utilisation de `data/facture.js`

| Clé | Contenu | Usage dans le graphique |
| --- | --- | --- |
| `meta.axes.x` | `domain` [2013,9 ; 2025,6] ; `tick_labels` = 6 objets `{year, text}` (2015, 2017, 2019, 2021, 2023, « 2025* ») ; `bar_width` 0,7 | échelle x et graduations affichées |
| `meta.axes.y` | `domain` [0 ; 380] ; `ticks` 0, 50 … 350 | échelle y, grille |
| `meta.series_break_x` | 2019,5 | position de la ligne orange pointillée |
| `rows[]` | `year`, `tea_musd`, `sugar_musd`, `total_musd` (**valeurs brutes à tracer**), `total_label` (étiquette de la figure, `null` avant 2020), `total_label_bold` (2024), `sugar_comparable`, `provisional`, `status` | barres empilées, étiquettes, info-bulles |
| `labels` | `break`, `caveat`, `tea`, `sugar`, `y_axis` : textes exacts (`\n` = saut de ligne) | à afficher tels quels |
| `details` | `growth_2020_2024` (ratio 1,9149, +91,487 %), `decomposition_sucre_2020_2024` (effet prix 129,2 sur 166,1 M USD = 78 %), `mru_2024_mds`, `cumul_2020_2025` | info-bulles / panneau « détails » facultatif |
| `original` | sous-titre, source et encadré « Ce qu'il faut retenir » de la slide d'origine | facultatif : absent de la slide Canva |

## 4. Inventaire exhaustif de la figure

### 4.1 Cadre

* Toile 8,4 × 4,55 pouces à 220 dpi = 1 848 × 1 001 px, **fond transparent** (fond blanc sur la slide). Police d'origine : Liberation Sans ; version web : Work Sans (voir §9).
* Ni titre, ni sous-titre, ni légende, ni source, ni cadre dans l'image.
* Conversion typographique : 1 pt de la figure = **2,2713 px de scène** (image posée à l'échelle 0,7433).

### 4.2 Axes

| Élément | Valeur |
| --- | --- |
| Axe x | étendue **2013,9 → 2025,6** (le vide à gauche de la 1re barre loge le libellé « thé ») ; une graduation par année 2015…2025 (sans repère visible) ; étiquettes affichées : **2015, 2017, 2019, 2021, 2023, 2025\*** ; 11,5 pt = 26,1 px, `#5E5B52`, centre à y ≈ 953 |
| Axe y | étendue **0 → 380** ; graduations **0, 50, 100, …, 350** (pas de « 400 » ; la barre la plus haute, 352, reste sous le sommet de l'axe) ; 11,5 pt = 26,1 px, `#5E5B52`, alignées à droite |
| Libellé de l'axe y | « millions de dollars US courants », pivoté de 90°, 12 pt = 27,3 px, `#5E5B52`, centre à x ≈ 316 |
| Traits d'axe | gauche et bas uniquement, `#A7A396`, 0,8 pt = 1,8 px ; haut et droite absents ; aucune graduation visible ; écart texte/axe 6 pt = 13,6 px |
| Grille | horizontale seulement, `#DEDACB`, 0,7 pt = 1,6 px, derrière les barres ; la ligne y = 0 est confondue avec l'axe du bas |

### 4.2 bis Marques

| Marque | Description |
| --- | --- |
| **Barres empilées** (11 années × 2 segments = 22 rectangles) | largeur **0,7 an = 75,9 px**, centrées sur l'année, sans bordure, **sans hachure** ; segment **thé** `#086536` de 0 à `tea_musd` ; segment **sucre** `#6E963D` de `tea_musd` à `total_musd` ; mêmes couleurs pour toutes les années, y compris 2015–2019 et 2025\* |
| **Ligne verticale pointillée** | x = **2019,5** (entre les barres 2019 et 2020, x scène = 1 001,4) ; `#B9782D` ; 1,5 pt = 3,4 px ; motif 6 pt / 4,5 pt = 13,6 px / 10,2 px (`stroke-dasharray="13.6 10.2"`) ; sur toute la hauteur du tracé (y 234,6 → 926,7) |

### 4.3 Textes (exacts, tous présents dans l'image du PPTX)

| texte exact (\n = saut de ligne) | rôle | ancre en coordonnées de donnée | couleur | taille | graisse | boîte sur la scène (px) |
| --- | --- | --- | --- | --- | --- | --- |
| `184` | étiquette de total 2020 | (2020 ; total + 6), centré, ligne de base | #171717 | 10,5 pt → 23,9 px | normal | x 1 036→1 076 · y 564→586 |
| `190` | étiquette de total 2021 | (2021 ; total + 6), centré, ligne de base | #171717 | 10,5 pt → 23,9 px | normal | x 1 144→1 184 · y 551→574 |
| `320` | étiquette de total 2022 | (2022 ; total + 6), centré, ligne de base | #171717 | 10,5 pt → 23,9 px | normal | x 1 252→1 293 · y 315→337 |
| `324` | étiquette de total 2023 | (2023 ; total + 6), centré, ligne de base | #171717 | 10,5 pt → 23,9 px | normal | x 1 361→1 401 · y 308→330 |
| `352` | étiquette de total 2024 — **en gras** | (2024 ; total + 6), centré, ligne de base | #171717 | 10,5 pt → 23,9 px | gras | x 1 469→1 510 · y 257→280 |
| `265` | étiquette de total 2025* | (2025 ; total + 6), centré, ligne de base | #171717 | 10,5 pt → 23,9 px | normal | x 1 578→1 618 · y 415→437 |
| `rupture de série\nen 2020` | libellé de la ligne orange | (2019,4 ; 300), aligné à droite ; la ligne de base de la 2e ligne est à y = 300 | #B9782D | 11,0 pt → 25,0 px | gras | x 800→991 · y 333→387 |
| `valeurs du sucre\nsous-évaluées\n(non comparables)` | avertissement sur les barres d'avant 2020 | (2017 ; 115), centré ; la ligne de base de la 3e ligne est à y = 115 | #5E5B52 | 10,5 pt → 23,9 px | normal | x 630→831 · y 646→724 |
| `sucre` | libellé blanc dans la barre 2022 | (2022 ; 170), centré, ligne de base | #FFFFFF | 12,0 pt → 27,3 px | gras | x 1 235→1 310 · y 597→623 |
| `thé` | libellé à gauche de la 1re barre | centre vertical du segment thé 2015 (y = 7,6), décalé de 24 pt = 54,5 px vers la gauche du centre de la barre, aligné à droite | #086536 | 11,5 pt → 26,1 px | gras | x 420→459 · y 901→925 |

Autres textes : étiquettes d'axe ci-dessus et libellé « millions de dollars US courants ». Les étiquettes de total sont des **entiers sans unité** ; seule celle de 2024 (« 352 ») est en gras. Aucune étiquette pour 2015–2019.

### 4.4 Ce qui n'existe PAS dans la figure (à ne pas ajouter par défaut)

* **Aucune hachure** ni sur les barres d'avant 2020, ni sur 2025\* (le code de la figure dit : « sucre : toujours même couleur, sans hachures »). Le script oral et la consigne de la mission parlent de barres hachurées : voir §11.
* Aucune légende, aucune étiquette de valeur sur les segments, aucune zone colorée, aucun total pour 2015–2019, aucune unité (« M USD ») dans les étiquettes.
* Sous-titre, source et encadré « Ce qu'il faut retenir » de la slide d'origine : absents de la slide Canva (texte exact dans `data/facture.js`, clé `original`).

### 4.5 Éléments conditionnels

« **2025\*** » : l'astérisque marque l'année provisoire (statut CSV : « provisoire (publication récente, révisable) »), sans note sur la slide Canva (la note était dans le sous-titre d'origine : « 2025\* provisoire »). Étiquette « 352 » en gras = l'année du titre.

## 5. Mise en page cible sur la slide Canva

* Image du graphique : x **296,2** · y **227,6** · largeur **1 373,7** · hauteur **744,4** px de scène (EMU 2 821 070 / 2 168 283 / 13 084 230 / 7 090 017) ; feuilles décoratives (boîtes avant rotation de 23,65°) en bas à gauche (x −93 → 248) et à droite (x 1 674 → 1 790, y 552 → 704).
* Boîte du tracé (axes) sur la scène : **x 394,2 → 1 662,9 · y 234,6 (y = 380) → 926,7 (y = 0)** (précision ± 1,5 px, validée sur `ref-18.png`, écart max 2,3 px).
* Formules : `x_scène(année) = 394,2 + (année − 2013,9) × 108,437` ; `y_scène(v) = 926,7 − v × 1,8213` (v en M USD). Largeur de barre 75,9 px ; pas entre deux barres 108,4 px (écart libre 32,5 px, où passe la ligne orange).
* Étiquettes de l'axe x centrées sous la graduation (centre à y ≈ 953) ; étiquettes de l'axe y à 13,6 px à gauche de l'axe.
* Le libellé « thé » est **à gauche** de la première barre (x 420 → 459), pas dans la barre ; « sucre » est **dans** la barre 2022 (x 1 235 → 1 310 pour une barre de 1 235 → 1 311).

## 6. Étapes narratives proposées (`steps: 1`)

| État | Ce qui est visible (cumulatif) | Mouvement suggéré | Pourquoi |
| --- | --- | --- | --- |
| **0** (entrée) | axes, grille, « millions de dollars US courants » ; barres **2015 → 2019** (thé puis sucre) ; libellé « thé » ; avertissement gris « valeurs du sucre sous-évaluées (non comparables) » | barres qui poussent depuis l'axe, décalées de 90 ms (le segment sucre se pose sur le thé) ; avertissement en fondu | on lit le temps de gauche à droite et on pose d'abord ce qui n'est pas comparable |
| **1** (final = figure) | + ligne orange pointillée « rupture de série en 2020 » ; barres **2020 → 2025\*** ; étiquettes 184, 190, 320, 324, **352**, 265 ; libellé blanc « sucre » | la ligne se trace de haut en bas (600 ms) ; barres en cascade (90 ms) ; étiquettes en compteur (0 → valeur, `kit.fr`) ; l'étiquette « 352 » termine par un léger rebond | c'est le message du titre : la facture comparable passe de 184 à 352 ; 2025\* (265) arrive en dernier car provisoire |

Variante à 2 étapes (3 états) : état 1 = ligne + barres 2020 → 2024 ; état 2 = barre 2025\* seule (provisoire). `final()` et `?print` = dernier état.

## 7. Contenu d'info-bulle recommandé (survol ou focus d'une barre)

```
2024                                          (2025 : « 2025* — provisoire »)
Thé : 21,4 M USD              (pastille vert foncé)
Sucre : 330,4 M USD           (pastille olive ; avant 2020 : « Sucre : 29,3 M USD — non comparable (sous-évalué) »)
Total : 351,8 M USD
Par rapport à 2020 : +91 %    (2021 → 2025 seulement, calculé depuis total_musd)
```

Format : `kit.fr(valeur, 1)` + « M USD » ; pourcentage calculé depuis `total_musd` (jamais depuis une valeur déjà arrondie : +91,487 % → « +91 % »).

## 8. Interactions recommandées

1. **Survol / focus d'une barre** : info-bulle ci-dessus, les autres barres passent à 55 % d'opacité.
2. **Survol de la ligne orange ou de son libellé** : les segments sucre de 2015–2019 se couvrent **temporairement** d'une hachure fine (`charts.hatch`) et l'info-bulle dit « Rupture de série : avant 2020 les valeurs déclarées du sucre sont sous-évaluées (≈ 0,38 × le cours mondial, voir la slide précédente) ; ne pas les comparer à celles d'après. » La hachure n'est **pas** dans la figure : elle ne vit que pendant l'interaction et reprend l'idée du script oral sans changer l'état de repos.
3. **Clic sur « thé » ou « sucre »** (libellés directs) : isole le segment (l'autre à 25 %) ; second clic = retour.
4. **Survol de la barre 2020 ou 2024** : les deux barres se mettent en valeur ; info-bulle « 2020 : 184 M USD → 2024 : 352 M USD (× 1,9) ».
5. **Clavier** : groupe focusable (`role="img"` + `aria-label`), ← / → change de barre, Échap quitte ; chaque barre a un `aria-label` (« 2024 : thé 21,4 M USD, sucre 330,4 M USD, total 351,8 M USD »).

## 9. Pièges de fidélité

1. **Pas de hachure** dans la figure (reste du script oral). Pas de couleur ni de motif différent pour 2025\*.
2. Les **étiquettes de total** n'existent que pour 2020–2025, en noir `#171717`, entiers, centrées à `total + 6` M USD (ligne de base) ; **seule « 352 » est en gras**.
3. Valeurs : toujours tracer `tea_musd` / `sugar_musd` / `total_musd` bruts ; calculer les étiquettes depuis `total_musd` (351,83 → « 352 »). Ne jamais additionner des valeurs déjà arrondies à 1 décimale.
4. Pourcentage 2020 → 2024 : +91,487 % → « +91 % » ; ne pas partir de « 91,5 » (donnerait 92). Le titre dit seulement « presque doublé » et « 352 M USD ».
5. **« sucre » (blanc, gras, 27,3 px)** tient juste dans la barre : Work Sans Bold fait 74,2 px pour une barre de 75,9 px (Liberation : 72,7 px). Ne pas agrandir ; écrire le libellé dans le calque de la barre (ou le découper à la barre) pour ne jamais le laisser sortir en blanc sur blanc.
6. « thé » est à **gauche** de la barre 2015, aligné à droite sur x = 459, centré sur le segment thé (y 901 → 925) ; Work Sans Bold le fait un peu plus large (≈ 43 px au lieu de 39) : il commence alors vers x = 416, toujours à gauche de la barre (x 476).
7. Largeurs avec Work Sans (même taille) : « rupture de série / en 2020 » 198 px (Liberation 189, × 1,05) ; « valeurs du sucre / sous-évaluées / (non comparables) » 217 px (199, × 1,09) ; « millions de dollars US courants » 419 px (374, × 1,12). L'avertissement gris reste centré sur x = 730 et doit rester **au-dessus** des barres 2015–2019 (sommets entre y 782 et 888 ; texte jusqu'à y 724).
8. L'axe y s'arrête à 380 mais la dernière graduation est **350** ; la ligne orange monte jusqu'au sommet de l'axe (y 235).
9. Ordre d'empilement : thé en bas (vert foncé), sucre au-dessus (olive) ; le libellé « thé » est vert foncé gras, le libellé « sucre » blanc gras.
10. Apostrophe/accents : « rupture de série », « sous-évaluées », « non comparables » (pluriel), « thé » avec accent aigu ; aucune unité dans les étiquettes.

## 10. Vérifications chiffrées pour un relecteur (DOM final, dernier état)

Attributs `data-*` recommandés : `data-year`, `data-series` (`tea` | `sugar` | `total`), `data-value` (valeur brute en M USD, 6 décimales), `data-label` (texte de l'étiquette).

| Valeur / texte | Où elle doit apparaître |
| --- | --- |
| « 184 » · « 190 » · « 320 » · « 324 » · « **352** » · « 265 » | étiquettes au-dessus des barres 2020, 2021, 2022, 2023, 2024, 2025\* ; seule « 352 » en gras ; aucune étiquette sur 2015–2019 |
| thé (M USD) 15,2 · 18,8 · 18,6 · 18,9 · 20,6 · 19,5 · 24,3 · 22,7 · 22,4 · 21,4 · 22,7 | segments `tea`, années 2015 → 2025 (valeurs brutes à 1 décimale) |
| sucre (M USD) 29,3 · 33,5 · 57,4 · 44,7 · 58,6 · 164,3 · 166,2 · 297,5 · 301,8 · 330,4 · 242,7 | segments `sugar`, années 2015 → 2025 |
| 11 barres, 22 segments, largeur 75,9 px, couleurs `#086536` (thé) et `#6E963D` (sucre) | pas de hachure, pas de motif |
| ligne pointillée `#B9782D` à x ≈ 1 001 sur toute la hauteur du tracé | entre les barres 2019 et 2020 |
| « rupture de série » / « en 2020 » | libellé orange `#B9782D` gras, 2 lignes, aligné à droite contre la ligne (x 800 → 991) |
| « valeurs du sucre » / « sous-évaluées » / « (non comparables) » | texte gris `#5E5B52`, 3 lignes, centré sur x ≈ 730, y 646 → 724 |
| « sucre » | blanc, gras, dans la barre 2022 (y ≈ 597 → 623) |
| « thé » | vert foncé gras, à gauche de la barre 2015 (x 420 → 459, y 901 → 925) |
| « 2015 », « 2017 », « 2019 », « 2021 », « 2023 », « 2025* » | étiquettes de l'axe x (et aucune autre) |
| « 0 », « 50 », …, « 350 » (pas de 50) | étiquettes de l'axe y ; libellé « millions de dollars US courants » |
| titre : « La facture thé + sucre a presque doublé entre 2020 et 2024 : 352 M USD » | titre de la slide |
| positions (± 3 px) | sommet de la barre 2024 : y ≈ 286 (x centre 1 489) · sommet 2020 : y ≈ 592 · sommet 2025\* : y ≈ 443 · sommet thé 2015 : y ≈ 899 |
| si le panneau « détails » est affiché | 78 % · +23 % · +64 % · +129 M USD sur +166 · 13,9 milliards de MRU dont 330 M USD · sucre 1 503 M USD (U+202F) = 11 × le thé |

## 11. Écarts et ambiguïtés

* **Hachures** : la consigne de la mission et le script oral (« Avant la ligne orange de 2020, le sucre est hachuré ») décrivent une version antérieure. La figure d'origine **et** l'image Canva n'ont **aucune** hachure ; `build_facture.py` échoue si `g_facture()` en contient un jour. Recommandation : fidélité à la figure ; la hachure interactive du §8 (survol) rend à l'orateur son geste sans modifier l'état de repos. À signaler au rédacteur des notes.
* **Ordre des slides** : dans le PPTX Canva, « prix-2020 » (17) précède « facture » (18) ; le script oral suivait l'ordre inverse (facture, puis artefact) : ses phrases de transition (« Et pourquoi ces barres hachurées avant 2020 ? ») ne collent plus.
* **Sous-titre, source, encadré** de la slide d'origine absents de la slide Canva (décision de l'auteur) : texte dans `original` ; à n'afficher que sur demande (bouton « Détails »), jamais dans l'état final de repos.
* **Astérisque de 2025** sans note sur la slide Canva : une petite note « * 2025 provisoire » lèverait l'ambiguïté sans rien inventer.
* **Titre et figure** : cohérents (352 = 330,4 + 21,4 ; 351,83 / 183,73 = 1,915 → « presque doublé »).
* **Figure régénérée** : `g_facture()` donne un PNG identique à `figures/f10_facture.png` ; seul le calcul de l'étalonnage de ce document repose sur des mesures du PNG (validées sur `ref-18.png`).
