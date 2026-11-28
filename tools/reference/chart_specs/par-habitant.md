# par-habitant — slide « extra » (version d'origine, slide 6) — deux courbes « kg importés par habitant »

Spécification pour l'auteur de la slide (reconstruction D3) **et** pour le relecteur indépendant.
Données prêtes à l'emploi : `data/par-habitant.js` → `const D = ctx.data['par-habitant']` (généré par `tools/data/build_par-habitant.py`, 27 assertions).
Cette slide n'existe pas dans Canva : pas d'image PPTX ni de `ref-NN.png`. **La vérité visuelle est `figures/f06_par_habitant.png`.**
Elle se dessine selon la recette **R1 « Graphique + panneau »** (DESIGN.md), avec le même soin d'animation que les slides Canva.

## 1. Message de la slide

* **Titre (version d'origine, `src/05_presentation.py`, slide 6)** — `D.meta.title` :
  **« Par habitant, rien ne bouge : c'est la démographie qui fait grimper les volumes »**
  (apostrophe droite `'`, comme dans tout le PPTX ; Vidaloka 71 px, 2 lignes).
* Sous-titre d'origine : « Importations par habitant (kg/hab./an), 2015–2025 ; traits orange : moyennes 2015–2017 et 2023–2025 ».
* Source d'origine : « UN Comtrade, déclarations de la Mauritanie (HS 0902, 1701), consulté le 16/11/2026 ; population : Banque mondiale (WDI, SP.POP.TOTL). Moyennes triennales calculées par l'auteur. »
* **Encadré d'origine « Ce qu'il faut retenir »** (`D.panelOriginal`), à placer dans le panneau de la recette R1 (KPI + points 01 / 02 / 03) :
  * KPI : **« +26 % »**, légende « population (moy. 2023–25 vs 2015–17) » ;
  * 01 — « **Volumes :** thé +23 %, sucre +17 % sur la même période. » ;
  * 02 — « **Par habitant :** thé 3,65 → 3,56 kg ; sucre 93 → 86 kg. » ;
  * 03 — « Le besoin est structurel : il grandit avec la population (~3 % par an). »
* Durée prévue (script oral) : 40 s. Transition orale : « Le thé, c'est notre boisson. Mais le reste du monde, lui, boit quoi ? ».
* Texte oral : « Non. Par habitant, le thé passe de 3,65 à 3,56 kg importés, le sucre de 93 à 86 kg. Pendant ce temps la population a augmenté de 26 %. C'est donc la démographie qui fait grimper les volumes. »

## 2. Images de référence (chemins relatifs à la racine `atay-datastory/`)

| Rôle | Fichier |
| --- | --- |
| Figure d'origine, **vérité visuelle** (1848 × 1001 px, fond transparent) | `figures/f06_par_habitant.png` et `.svg` |
| Slide d'origine complète (avec encadré) | `apercu_slides/slide_06.png` |
| Planche des 21 slides d'origine | `apercu_slides/planche.png` |
| Recette de mise en page R1 | `presentation_web/tools/reference/slides/ref-24.png` (« Brewing the Perfect Cup ») + `DESIGN.md` |

## 3. Provenance des données

Chaîne : UN Comtrade (importations déclarées par la Mauritanie, HS 0902 thé, HS 1701 sucre) + Banque mondiale (SP.POP.TOTL) → `src/02_preparer.py` → `data_prep/commerce_annuel.csv` → `src/04_graphiques.py::g_par_habitant`.

| Donnée | Source exacte |
| --- | --- |
| kg par habitant (valeur tracée) | `commerce_annuel.csv`, colonne `import_kg_hab_calc` = `quantite_t × 1000 ÷ population` (vérifié : écart nul) |
| tonnes / population de chaque année | `commerce_annuel.csv`, colonnes `quantite_t`, `population` (= `macro.csv`, vérifié) |
| 2025 provisoire ; sucre 2015 FAOSTAT | colonnes `statut_annee` (« provisoire … ») et `source_quantite` (« FAOSTAT TCL (flags X) » pour sucre 2015 ; Comtrade partout ailleurs) |
| moyennes 2015–17 et 2023–25 | moyenne simple des 3 valeurs annuelles de `import_kg_hab_calc` ; recoupées avec `resultats.json` → `croissance_volumes.*.kg_hab_*` |
| +26 % population, +23 % thé, +17 % sucre, ~3 %/an | `resultats.json` → `croissance_volumes` ; **valeurs exactes** dans `D.context` (voir piège n° 1) |

Clés de `D` : `meta` (titre, textes d'origine, `xTickLabels`, `xDomain`, `geometryNote`), `panels[]` (`key` the|sucre, `title`, `colorRole`, `yAxis` {min,max,ticks},
`points[]` {year, value, tonnes, population, provisional, source}, `averages[]` {from, to, value, decimals, title, valueLabel, segment, guide, labelAnchor}),
`context` (population / volumes / par habitant), `panelOriginal`.

### Valeurs (identiques à `D.panels[].points`)

| Année | Thé kg/hab. | Thé t | Sucre kg/hab. | Sucre t | Population |
| --- | --- | --- | --- | --- | --- |
| 2015 | 2,920 | 11 579,3 | 99,11 (quantité FAOSTAT) | 393 055,5 | 3 965 959 |
| 2016 | 3,955 | 16 164,5 | 67,35 | 275 240,5 | 4 086 657 |
| 2017 | 4,089 | 17 218,4 | 113,33 | 477 171,2 | 4 210 600 |
| 2018 | 4,024 | 17 452,7 | 85,18 | 369 474,3 | 4 337 685 |
| 2019 | 4,159 | 18 579,6 | 105,63 | 471 928,7 | 4 467 708 |
| 2020 | 3,436 | 15 805,6 | 90,29 | 415 327,6 | 4 600 131 |
| 2021 | 3,941 | 18 659,3 | 66,53 | 314 994,9 | 4 734 874 |
| 2022 | 3,574 | 17 424,1 | 92,68 | 451 890,7 | 4 875 637 |
| 2023 | 3,450 | 17 327,2 | 75,54 | 379 376,5 | 5 022 441 |
| 2024 | 3,548 | 18 338,9 | 98,43 | 508 801,7 | 5 169 395 |
| 2025* (provisoire) | 3,692 | 19 624,8 | 85,51 | 454 498,5 | 5 315 065 |

Moyennes (traits orange) : thé 3,6548 (2015–17) et 3,5633 (2023–25) → étiquettes « 3,65 kg/hab. » et « 3,56 kg/hab. » ; sucre 93,2615 et 86,4911 → « 93 kg/hab. » et « 86 kg/hab. » (**0 décimale**).

## 4. Inventaire exhaustif de la figure d'origine

### 4.1 Cadre et axes

* Figure matplotlib 8,4 × 4,55 in, 220 dpi = 1848 × 1001 px, **deux panneaux côte à côte** (thé à gauche, sucre à droite), chacun **quasi carré** (≈ 838 × 870 px), **échelles y indépendantes**, sans légende.
  Panneau thé : x de 46,5 à 885 px ; panneau sucre : x de 989,5 à 1828 px ; axe du bas à y = 940,5 px ; haut des axes à y ≈ 70 px.
* **Titre de panneau**, aligné à gauche de l'axe, gras 13 pt, décalage 10 pt au-dessus :
  « **Thé — kg importés par habitant** » en `#086536` ; « **Sucre — kg importés par habitant** » en `#6E963D` (tiret cadratin « — » U+2014).
* Axe y **à zéro**, sans titre d'axe : thé 0 → **5**, graduations 0, 1, 2, 3, 4, 5 ; sucre 0 → **130**, graduations 0, 20, 40, 60, 80, 100, 120 (pas de graduation à 130). Texte `#5E5B52`, 11,5 pt, entiers sans décimale.
* Axe x : une graduation par année 2015 … 2025 (sans marque), libellés **une année sur deux** : « 2015 », « 2017 », « 2019 », « 2021 », « 2023 » et « **2025\*** » (les années paires n'ont pas de libellé). `D.meta.xTickLabels`.
  Domaine x (autoscale matplotlib = traits orange 2014,7 → 2025,3 + 5 % de marge) : **[2014,17 ; 2025,83]** (mesuré : [2014,178 ; 2025,839]) ; pas annuel 71,86 px.
* Grille : **horizontale uniquement**, `#DEDACB`, 0,7 pt, aux graduations y. Axes gauche et bas en `#A7A396` ; pas de contour haut/droite.

### 4.2 Marques

* **Courbe** par panneau : ligne `#086536` (thé) / `#6E963D` (sucre), épaisseur 2,2 pt (≈ 6,7 px), **marqueurs ronds** pleins de même couleur, 5 pt (≈ 15,3 px). 11 points, **aucune étiquette de valeur sur les points** ; la ligne ne change pas de style pour 2025.
* **Moyennes** (par panneau, deux périodes 2015–2017 et 2023–2025), tout en `#B9782D` :
  * **trait horizontal épais** (3,2 pt ≈ 9,8 px, **au-dessus** de la courbe) à y = la moyenne, de x = a0 − 0,3 à a1 + 0,3 : **2014,7 → 2017,3** et **2022,7 → 2025,3** (`averages[].segment`) ;
  * **filet vertical pointillé** (0,8 pt, `:`) à x = 2016 (resp. 2024), de **0,3 × ymax** (1,5 pour le thé ; 39 pour le sucre) jusqu'à la moyenne (`averages[].guide`) ;
  * **étiquette** centrée sur x = 2016 (resp. 2024), **2 lignes, gras, 10,5 pt**, dont la ligne du bas a sa base à **0,2 × ymax** (1,0 pour le thé ; 26 pour le sucre) (`averages[].labelAnchor`) :
    « **moyenne 2015–17** » / « **3,65 kg/hab.** » ; « **moyenne 2023–25** » / « **3,56 kg/hab.** » (thé) ;
    « **moyenne 2015–17** » / « **93 kg/hab.** » ; « **moyenne 2023–25** » / « **86 kg/hab.** » (sucre). Tiret demi-cadratin « – » U+2013 dans « 2015–17 ».
  * Dans la figure, ces étiquettes débordent légèrement des axes (à gauche pour 2015–17, à droite pour 2023–25).

### 4.3 Couleurs et styles

| Élément | Couleur / style |
| --- | --- |
| Thé : titre de panneau, courbe, marqueurs | `#086536` |
| Sucre : titre de panneau, courbe, marqueurs | `#6E963D` |
| Moyennes : trait épais, filet pointillé, étiquettes | `#B9782D` (étiquettes en gras) — **seule couleur d'accent** |
| Grille horizontale | `#DEDACB`, 0,7 pt |
| Axes gauche et bas | `#A7A396` |
| Graduations | `#5E5B52` |
| Fond | transparent |

### 4.4 Éléments conditionnels et absences

* **« 2025\* »** : l'astérisque n'est que sur la graduation ; la figure **n'explique pas** l'astérisque et ne change pas le style du point (le sous-titre de la slide 5 d'origine dit « 2025* provisoire, hachuré » et la slide « Données et méthode » précise « 2025 provisoire : données publiées récemment, révisables, signalées par un astérisque * »). Recommandation : même graduation « 2025* », point 2025 creux (fond `#F4F2E8`, contour de la couleur de la série) **et** note « * 2025 provisoire » — clarification d'une information déjà présente, signalée comme ajout.
* **Sucre 2015** : quantité FAOSTAT (non renseignée dans Comtrade) ; **non annotée** dans cette figure. Recommandation : mention dans l'info-bulle (« quantité FAOSTAT »), pas dans le graphique.
* Absents à ne pas ajouter : légende, titre d'axe y, valeurs sur les points, grille verticale, hachures, axe secondaire, courbe de population.

## 5. Mise en page cible (recette R1 ; pas de slide Canva)

Référence de gabarit : Canva 13 (autres slides de graphique) — titre Vidaloka 71 px à x = 272,8, y = 113 (2 lignes, boîte 1336 × 159) ; image de graphique ≈ 1058 × 705 px en y = 272.

Zone recommandée pour R1 (à valider avec l'auteur des recettes) : **carte blanche arrondie** x = 165 → 1245, y = 300 → 1010 (≈ 1080 × 710 px) contenant les deux panneaux (≈ 490 px de large chacun, ≈ 560 px de haut utile, donc proches du carré d'origine) ;
**panneau olive** (KPI + 01/02/03) x = 1285 → 1800, y = 300 → 1010 ; feuille rognée en coin et bloc olive décalé derrière la carte selon DESIGN.md.
Tailles de texte (px de scène) : titres de panneau 28 gras ; graduations 22 ; étiquettes de moyenne 24 gras (2 lignes) ; « 2025* » 22.
Marques : courbe 5 px, marqueurs Ø 14 (point 2025 creux), trait de moyenne 8 px, filet 2 px pointillé.
Les étiquettes « moyenne 2015–17 » (≈ 200 px à 24 px gras) débordent de la zone du panneau (≈ 81 px entre x = 2016 et le bord) : garder le centrage sur le filet tant que le texte ne touche pas les graduations ; sinon **décaler le texte** (jamais le filet) en conservant le même contenu.

```js
const D = ctx.data['par-habitant'];
const [d0, d1] = D.meta.xDomain;                      // [2014,17 ; 2025,83]
const x = d3.scaleLinear().domain([d0, d1]).range([0, iw]);   // iw ≈ 490 − marges
const y = d3.scaleLinear().domain([p.yAxis.min, p.yAxis.max]).range([ih, 0]);   // un y par panneau p
// moyenne a : trait x(a.segment.x0)→x(a.segment.x1) à y(a.value) ; filet x(a.guide.x), y(a.guide.y0)→y(a.guide.y1) ; étiquette x(a.labelAnchor.x), y(a.labelAnchor.y)
```

## 6. Étapes narratives proposées (`steps: 3` ⇒ états 0 à 3 ; état final = figure d'origine + panneau)

| État | Ce qui apparaît | Raison |
| --- | --- | --- |
| **0** (entrée) | Titre, cadre de la carte, titres de panneaux, axes, grilles. La **courbe du thé se dessine** de gauche à droite (1 400 ms, `stroke-dashoffset`), chaque marqueur « pop » à son passage ; **puis la courbe du sucre** (retard 300 ms). | Montrer d'abord ce que l'on mesure : les importations par habitant, année par année (la courbe du sucre est très heurtée : de 66,5 à 113,3 kg). |
| **1** | **Moyennes 2015–17** dans les deux panneaux : halo sur les 3 points de la période, trait orange épais qui balaie de gauche à droite (500 ms), filet pointillé qui descend (400 ms), étiquette « moyenne 2015–17 / 3,65 kg/hab. » (thé) et « … 93 kg/hab. » (sucre) en fondu. | Donner un niveau de départ lisible, malgré le bruit annuel. |
| **2** | **Moyennes 2023–25** (même animation) : « moyenne 2023–25 / 3,56 kg/hab. » et « … 86 kg/hab. ». Facultatif : repère très pâle (pointillé, 40 %) au niveau de la 1re moyenne, entre 2017,3 et 2022,7 (aucun chiffre nouveau). | C'est le cœur du message : les deux traits orange sont presque au même niveau, donc « rien ne bouge » par habitant. |
| **3** | **Panneau de droite** : KPI « +26 % » (compteur de 0 à 26, format français), légende « population (moy. 2023–25 vs 2015–17) », puis points 01 « Volumes… », 02 « Par habitant… », 03 « Le besoin est structurel… » en cascade (120 ms). | Expliquer pourquoi les volumes grimpent : la démographie (+26 %) ; l'encadré d'origine arrive en dernier. |

`step(i)` idempotent (l'état 3 inclut 0, 1, 2). `final()` = état 3 sans animation ; `?print` = état 3 ; `reduced` : états finaux instantanés.
Question « À votre avis ? » (optionnelle ; **le titre ne contient pas de chiffre**, la réponse est le KPI de l'encadré) : *« De combien la population a-t-elle augmenté entre 2015–17 et 2023–25 ? »* — options : +3 % (le rythme annuel), +17 % (le volume de sucre), +23 % (le volume de thé), **+26 %** (bonne réponse).

## 7. Contenu d'info-bulle recommandé

* Survol d'un panneau, **info-bulle synchronisée sur l'année** (réticule vertical sur les deux panneaux) :
  « **2019** · Thé : 4,16 kg/hab. (18 580 t ÷ 4 467 708 hab.) · Sucre : 105,6 kg/hab. (471 929 t) ».
  Thé à 2 décimales, sucre à 1 décimale (choix d'info-bulle, plus précis que la figure) ; milliers avec espace fine insécable U+202F.
  2025 : « 2025* · provisoire (publication récente, révisable) » ; sucre 2015 : « quantité FAOSTAT (non renseignée dans Comtrade) ».
* Survol d'un trait orange ou de son étiquette : « Moyenne 2015–2017 : 3,65 kg/hab./an (2,92 · 3,96 · 4,09) » ; « Moyenne 2023–2025 : 3,56 kg/hab./an (3,45 · 3,55 · 3,69) » ; sucre « 93 kg/hab./an (99,1 · 67,4 · 113,3) » et « 86 kg/hab./an (75,5 · 98,4 · 85,5) ».
* Survol de « +26 % » : « population : 4 087 739 → 5 168 967 hab. (moyennes triennales), +26,45 % ; ≈ 3 % par an ».

## 8. Interactions recommandées

* Réticule d'année partagé entre les deux panneaux ; clic = épingle l'info-bulle sur l'année (tactile) ; `Échap` la ferme ; flèches ← → déplacent l'année au clavier (focus sur le graphique).
* Survol d'une étiquette de moyenne : halo sur les 3 points de la période et épaississement du trait.
* `aria-label` du SVG : « Importations par habitant, 2015-2025 : le thé passe de 3,65 à 3,56 kg (moyennes 2015-17 et 2023-25), le sucre de 93 à 86 kg ». Chaque point : `data-year`, `data-value`, `data-panel`.

## 9. Pièges de fidélité

1. **« +26 % » et non « +27 % ».** La valeur exacte est **26,4505 %** (`D.context.population.changePct`) ; `resultats.json` l'arrondit à 26,5. En JavaScript `Math.round(26.5)` et `(26.5).toFixed(0)` donnent **27**, alors que la slide d'origine affiche « +26 % » (Python arrondit 26,5 à 26, et 26,45 donne 26 dans tous les cas). Toujours afficher `D.context.population.display` ou arrondir la valeur **exacte**. Même précaution pour +23 % (22,97) et +17 % (17,22).
2. **Sucre : 0 décimale** (« 93 », « 86 ») ; **thé : 2 décimales** (« 3,65 », « 3,56 »). Ne pas afficher 93,26 / 86,49.
3. **Deux échelles y indépendantes** (0–5 et 0–130) : ne pas les harmoniser, ne pas ajouter d'axe commun.
4. **Axe à zéro** et graduations : thé 0…5 pas 1 ; sucre 0…120 pas 20, plafond 130.
5. **Libellés d'axe** : une année sur deux, « 2025* » au bout. Le sucre 2015 (99,1 kg) vient de FAOSTAT.
6. Le trait épais passe **au-dessus** de la courbe : il recouvre en partie les marqueurs thé 2024 (3,548 vs moyenne 3,563) et sucre 2025 (85,5 vs 86,5) — c'est voulu, ne pas décaler.
7. **« Rien ne bouge » est un message sur les moyennes triennales** : thé −2,5 % (3,65 → 3,56) et sucre −7,3 % (93 → 86) par habitant, alors que la population augmente de 26 % ; les valeurs annuelles, elles, oscillent beaucoup (sucre de 66,5 kg en 2021 à 113,3 kg en 2017). Ne pas modifier le titre ; ne pas dessiner une tendance linéaire qui n'existe pas dans la figure.
8. **Importations ≠ disponibilité FAO** : 3,56 kg importés par habitant (Comtrade ÷ population) ne sont pas les 3,3 kg de disponibilité alimentaire de la slide `the-kg-hab`.
9. L'encadré d'origine dit « thé +23 %, sucre +17 % » (volumes **moyens**, 2023–25 vs 2015–17) ; ne pas le confondre avec la croissance brute 2015 → 2025 (+69,5 % et +15,6 %), qui est dans `resultats.json` mais pas dans cette slide.

## 10. Vérifications chiffrées pour le relecteur (état final, étape 3)

Convention proposée : points `data-panel="the|sucre"`, `data-year`, `data-value` (kg/hab., **point décimal dans l'attribut**, p. ex. `3.955` ; les tableaux ci-dessous écrivent la virgule française) ; adaptez les sélecteurs, pas les valeurs.

| Valeur attendue | Où dans le DOM | Source |
| --- | --- | --- |
| titre « Par habitant, rien ne bouge : c'est la démographie qui fait grimper les volumes » | titre de la slide | `meta.title` |
| panneaux « Thé — kg importés par habitant » et « Sucre — kg importés par habitant » | titres de panneau | `panels[].title` |
| 11 points par panneau, années 2015 → 2025 ; `data-value` thé : 2,920 · 3,955 · 4,089 · 4,024 · 4,159 · 3,436 · 3,941 · 3,574 · 3,450 · 3,548 · 3,692 | marqueurs du thé (3 décimales) | `import_kg_hab_calc` |
| `data-value` sucre : 99,11 · 67,35 · 113,33 · 85,18 · 105,63 · 90,29 · 66,53 · 92,68 · 75,54 · 98,43 · 85,51 | marqueurs du sucre (2 décimales) | idem |
| libellés d'axe : 2015, 2017, 2019, 2021, 2023, 2025* (une année sur deux) | axe x de chaque panneau | `meta.xTickLabels` |
| graduations y : 0–5 (pas 1) et 0–120 (pas 20) ; plafonds 5 et 130 | axes y | `panels[].yAxis` |
| étiquettes orange : « moyenne 2015–17 » + « 3,65 kg/hab. » ; « moyenne 2023–25 » + « 3,56 kg/hab. » (thé) ; « 93 kg/hab. » ; « 86 kg/hab. » (sucre) | 4 étiquettes à 2 lignes | `averages[].title / valueLabel` |
| position des traits épais : y = 3,655 et 3,563 (thé) ; 93,26 et 86,49 (sucre) ; x de 2014,7 → 2017,3 et 2022,7 → 2025,3 | `<line>` orange | `averages[].segment / value` |
| filets pointillés : x = 2016 et 2024 ; de 1,5 (thé) / 39 (sucre) jusqu'à la moyenne | `<line>` pointillées | `averages[].guide` |
| KPI « +26 % » (**pas 27**), « population (moy. 2023–25 vs 2015–17) » | panneau, état 3 | `context.population.display` |
| « thé +23 %, sucre +17 % sur la même période. » ; « thé 3,65 → 3,56 kg ; sucre 93 → 86 kg. » ; « Le besoin est structurel : il grandit avec la population (~3 % par an). » | points 01/02/03, état 3 | `panelOriginal.points` |
| couleur d'accent `#B9782D` uniquement pour les moyennes ; thé `#086536`, sucre `#6E963D` | styles calculés | §4.3 |
| état 0 : courbes seules ; état 1 : moyennes 2015–17 ; état 2 : + 2023–25 ; état 3 : + panneau | `ATAY.engine.go('par-habitant', n)` | §6 |
| info-bulle 2019 : « 4,16 » et « 105,6 » ; 2025 : « provisoire » ; sucre 2015 : « FAOSTAT » | survol | `points[]` |

## 11. Recoupements effectués (jeu de contrôle reproductible)

* Build : 27 assertions (11 années ; kg/hab = tonnes × 1000 ÷ population ; population = `macro.csv` ; moyennes 3,65 → 3,56 et 93,26 → 86,49 = `resultats.json` ; étiquettes = celles lues sur la figure ; ancrages 1,0 / 26 et 1,5 / 39 ; traits 2014,7–2017,3 et 2022,7–2025,3 ; 2024 = 3,55 et 98,4 ; 2025 = 3,69 et 85,5 = `annee_reference` ; seul 2025 provisoire ; sucre 2015 FAOSTAT ; croissances +26,5 / +23,0 / +17,2 ; piège 26 vs 27 ; ~3 % par an = 2,98 % ; titre = `05_presentation.py`).
* Chargement : `data/par-habitant.js` exécuté dans `node` (`vm`) : forme demandée, JSON pur, moyennes recalculées en JS identiques aux étiquettes ; `(26,45).toFixed(0)` = « 26 », mais `(26.5).toFixed(0)` = « 27 » (piège n° 1).
* **Lecture pixel de `f06_par_habitant.png`** (centres des marqueurs, graduations y détectées sur la grille, traits orange épais) comparée au fichier : thé 10 points sur 11 (écart ≤ 0,005 kg ; le marqueur 2024 est recouvert par le trait orange) + 2 moyennes (≤ 0,001) ; sucre 9 points (écart ≤ 0,21 kg, soit ≤ 1,4 px) + 2 moyennes (≤ 0,08) — le point 2016 est traversé par le filet pointillé et le point 2025 est partiellement masqué par le trait épais. Domaine x mesuré [2014,178 ; 2025,839].
* Relecture visuelle : pics et creux de la figure = 2017 (113,3) et 2016 / 2021 (67,4 / 66,5) pour le sucre ; 2015 (2,92) pour le thé.
