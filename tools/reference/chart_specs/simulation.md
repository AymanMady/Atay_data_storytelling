# simulation — slide « extra » (version d'origine, slide 19) — trois scénarios 2030 de la facture thé + sucre

Spécification pour l'auteur de la slide (reconstruction D3) **et** pour le relecteur indépendant.
Données prêtes à l'emploi : `data/simulation.js` → `const D = ctx.data['simulation']` (généré par `tools/data/build_simulation.py`, **107 assertions**, dont le **recalcul des trois scénarios au centime** à partir des seuls paramètres du fichier, en Python et en JavaScript).
Cette slide n'existe pas dans Canva : pas d'image PPTX ni de `ref-NN.png`. **La vérité visuelle est `figures/f16_simulation_2030.png`.** Elle se dessine selon la recette **R1 « Graphique + panneau »** (DESIGN.md).

## 1. Message de la slide

* **Titre (version d'origine, `src/05_presentation.py` ligne 447 = diapo 19 de `livrables/ATAY_presentation.pptx`)** — `D.meta.title` :
  **« En 2030, la facture pourrait aller de 239 à 424 M USD selon le seul cours du sucre »**
  (**pas de « mondial » dans le titre** : une paraphrase « … selon le seul cours mondial du sucre » circule dans d'autres notes du projet, mais le texte d'origine — celui du code et du PPTX — s'arrête à « cours du sucre » ; « cours mondial du sucre » est dans le sous-titre et dans le KPI). Vidaloka 71 px, 2 lignes (≈ 2 499 px de texte : coupure après « … 424 M USD » dans une boîte de 1 786 px, ou après « … de 239 à » dans une boîte de 1 336 px).
* Sous-titre d'origine : « Facture thé + sucre en 2030 selon trois niveaux du cours mondial du sucre, à consommation par habitant inchangée (6,1 M d'habitants) ».
* Source d'origine : « SIMULATION de l'auteur : population ONU WPP 2024 (variante moyenne) × importations par habitant 2023–2025 × prix du sucre (Pink Sheet 2015–2025) × ratio import/mondial 2020–2025. USD courants. »
* **Encadré d'origine « Ce qu'il faut retenir »** (`D.meta.texts`), à placer dans le panneau R1 (KPI + points 01 / 02 / 03) :
  * KPI : **« +28 M »**, légende « USD par an pour +10 % sur le cours mondial du sucre » ;
  * 01 — « **Prix :** le cours a varié de 276 à 516 USD/t entre 2018 et 2023. » ;
  * 02 — « **Concentration :** un fournisseur pour 98 % du thé, un pour 92 % du sucre (2024). » ;
  * 03 — « **Mesure :** valeurs douanières fragiles (rupture 2020, écart miroir du thé) : le risque est mal suivi. »
* Texte oral d'origine : « J'ai fait une simulation, pas une prévision : en 2030 nous serons 6,1 millions d'habitants… » (`src/script_oral.py`).

Ce que le graphique doit faire comprendre : si la consommation par habitant ne change pas, la facture thé + sucre de 2030 ne dépend plus que du cours mondial du sucre. Elle serait de **239 M USD** au plus bas cours des onze dernières années (2018 : 276 USD/t), **308 M USD** au cours moyen (365 USD/t) et **424 M USD** au plus haut (2023 : 516 USD/t), à comparer aux **352 M USD observés en 2024**. Le thé pèse **27 M USD** dans les trois cas : seul le sucre varie (212 · 281 · 397 M USD).
**« SIMULATION — pas une prévision »** fait partie de la figure : à ne jamais retirer.

## 2. Images de référence (chemins relatifs à la racine `atay-datastory/`)

| Rôle | Fichier |
| --- | --- |
| Figure d'origine, **vérité visuelle** (1 848 × 1 001 px, fond transparent, 220 dpi) | `figures/f16_simulation_2030.png` et `.svg` (code : `src/04_graphiques.py`, `g_simulation()` ; rejouée : **0 pixel de différence**) |
| Slide d'origine complète (avec encadré, sous-titre, source) | `apercu_slides/slide_19.png` |
| Recette de mise en page R1 | `tools/reference/slides/ref-24.png` (« Brewing the Perfect Cup ») + `DESIGN.md` |

## 3. Provenance des données et recalcul

| Fichier | Colonnes / clés | Usage |
| --- | --- | --- |
| `data_prep/resultats.json` | `simulation_2030.*` ; `fournisseurs.{the,sucre}.premier_par_an['2024']` | valeurs tracées (entiers), hypothèses, sensibilité ; parts du premier fournisseur (encadré) |
| `data_prep/commerce_annuel.csv` (`the`, `sucre`) | `import_kg_hab_calc`, `ratio_valeur_unitaire_sur_prix_mondial_calc`, `valeur_usd`, `quantite_t` | séries annuelles dont les paramètres sont les moyennes ; facture 2024 observée |
| `data_prep/prix_mondiaux_annuels.csv` | `sucre_monde_usd_kg` 2015–2025 | cours bas = minimum (2018), central = moyenne, haut = maximum (2023) |
| `data_brut/wpp2024_population_age5_MRT.csv` | `Time`, `PopTotal` | contrôle de la population 2030 : somme des classes d'âge à ≤ 5 habitants de `resultats.json` |

**Limite de provenance** : la population 2030 (**6 062 528**) vient du fichier ONU `WPP2024_Demographic_Indicators_Medium_MRT.csv` du dépôt externe MauriData, absent du dépôt du projet : on reprend la valeur de `resultats.json`, recoupée par `data_brut` (voir §11).

### Paramètres (pleine précision, dans `D.assumptions`)

| Paramètre | Valeur exacte | Affiché / publié | Fenêtre | Clé |
| --- | ---: | ---: | --- | --- |
| population 2030 | 6 062 528 hab. | « 6,1 M d'habitants » | 1er juillet 2030 | `population_2030.value` |
| sucre importé par habitant | 86,491 138 55 kg (75,536 · 98,426 · 85,511) | 86,5 kg | moyenne 2023–2025 | `sugar_kg_per_capita` |
| thé importé par habitant | 3,563 275 34 kg (3,450 · 3,548 · 3,692) | 3,56 kg | moyenne 2023–2025 | `tea_kg_per_capita` |
| ratio prix d'import ÷ cours mondial (sucre) | 1,464 983 36 (1,397 · 1,354 · 1,614 · 1,540 · 1,448 · 1,437) | 1,46 | moyenne 2020–2025 | `import_price_ratio` |
| valeur unitaire déclarée du thé | 1,241 851 55 USD/kg (Σ valeur ÷ Σ poids) | 1,24 USD/kg | 2020–2025 | `tea_unit_value_usd_kg` |
| cours mondial bas / central / haut | 0,275 614 24 (2018) · 0,365 490 92 (moyenne) · 0,516 468 98 (2023) USD/kg | 276 · 365 · 516 USD/t | 2015–2025 | `world_price_scenarios_usd_kg`, `world_sugar_price[]` |

Cours mondial annuel 2015 → 2025 (USD/t) : 296 · 398 · 353 · **276** · 280 · 283 · 390 · 408 · **516** · 449 · 372 (`world_sugar_price[]`, avec les marques `scenario: "bas" | "haut"`).

### Formule et recalcul (au centime)

`sucre = population 2030 × kg de sucre par habitant × cours mondial × ratio import/mondial` · `thé = population 2030 × kg de thé par habitant × valeur unitaire du thé` · `total = sucre + thé`.

| scénario | sucre (USD) | thé (USD) | total (USD) | affiché |
| --- | ---: | ---: | ---: | --- |
| 2024 observé | 330 394 041,31 | 21 433 734,07 | 351 827 775,39 | « 352 M USD » (330,4 + 21,4) |
| prix bas (2018) | 211 718 945,73 | 26 827 044,21 | 238 545 989,94 | « 239 M USD » (212 + 27) |
| prix central (moyenne) | 280 759 628,95 | 26 827 044,21 | 307 586 673,16 | « 308 M USD » (281 + 27) |
| prix haut (2023) | 396 736 635,27 | 26 827 044,21 | 423 563 679,48 | « 424 M USD » (397 + 27) |

Sensibilité du KPI : +10 % sur le cours central = 28 075 962,89 USD par an → « +28 M ».
Recalcul dans la slide (ou dans un test) — **seules** ces données sont nécessaires :

```js
const D = ctx.data.simulation, A = D.assumptions;
const mean = xs => xs.reduce((u, v) => u + v, 0) / xs.length;
const kgS = mean(A.sugar_kg_per_capita.by_year.map(x => x.kg));           // 86,491 138 55…
const ratio = mean(A.import_price_ratio.by_year.map(x => x.ratio));        // 1,464 983 36…
const cours = D.world_sugar_price.map(x => x.usd_per_kg);                  // 11 années : min = 2018, max = 2023
const sucreUSD = prix => A.population_2030.value * kgS * prix * ratio;     // prix en USD/kg
// sucreUSD(Math.min(...cours)) = 211 718 945,73 · sucreUSD(mean(cours)) = 280 759 628,95 · sucreUSD(Math.max(...cours)) = 396 736 635,27
```

Précision : les anciens champs `exact` arrondis à 6 décimales faisaient dériver le recalcul de **240 USD** (211 718 707 au lieu de 211 718 946) ; ils sont maintenant en pleine précision et accompagnés des séries annuelles. Les paramètres **affichés** (86,5 ; 0,276 ; 1,46) ne redonnent pas 212 mais **211,3** M USD : ne jamais afficher une « chaîne de calcul » à ces valeurs (voir §7 et §9).

### Utilisation de `data/simulation.js`

| Clé | Contenu | Usage |
| --- | --- | --- |
| `meta.axes` | x : `bar_width` 0,62, `domain` [−0,491 ; 3,491] ; y : `domain` [0 ; 480], `ticks` 0, 100 … 400, `label` | échelles, graduations, libellé |
| `meta.badge` | « SIMULATION — pas une prévision » | mention en haut à gauche du tracé |
| `bars[]` (4, de gauche à droite : `observed`, `low`, `central`, `high`) | `value` (hauteur tracée), `value_label` (texte exact), `tick_lines` (2 lignes de la graduation), `style` (remplissage, contour, hachure, couleur d'étiquette), `sugar_musd` + `tea_musd`, `exact` (M USD), **`usd` (dollars au centime)**, `world_price_usd_t`, `world_price_exact_usd_kg`, `price_year`, `role` | marques, étiquettes, info-bulles |
| `assumptions` | paramètres exacts, `by_year`, `world_price_scenarios_usd_kg`, `formula`, `text` | recalcul, info-bulle « hypothèses » |
| `sensitivity` | 10 % → 28 M USD (`usd` au centime) | KPI |
| `world_sugar_price[]` | cours annuel 2015–2025 (pleine précision) | recalcul ; mini-courbe facultative |
| `meta.texts` | titre, sous-titre, source, KPI, points 01–03 | panneau R1 |

## 4. Inventaire exhaustif de la figure d'origine

### 4.1 Cadre et axes

* Toile 8,4 × 4,55 pouces à 220 dpi = **1 848 × 1 001 px**, fond transparent, police Liberation Sans (version web : Work Sans). Ni titre, ni sous-titre, ni légende, ni source dans l'image.
* Boîte du tracé : **x 132,4 → 1 838,8 · y 9,2 → 896,6** (px de la figure). `x_fig(u) = 132,4 + (u + 0,491) × 428,5` ; `y_fig(v) = 896,6 − v × 1,8488`.
* **Axe x** : 4 catégories aux abscisses 0, 1, 2, 3 ; étendue **−0,491 → 3,491** ; aucun trait de graduation ; libellés **sur deux lignes** (retours à la ligne exacts), 11,5 pt = 35,1 px de figure, `#5E5B52`, centrés sous la barre :
  `2024` / `(observé)` · `2030 · prix bas` / `(niveau 2018)` · `2030 · prix` / `central (moy.)` · `2030 · prix haut` / `(niveau 2023)`.
* **Axe y** : étendue **0 → 480** ; graduations **0, 100, 200, 300, 400** (pas de « 500 », pas de « 480 ») ; 11,5 pt, `#5E5B52`, alignées à droite à 6 pt de l'axe ; libellé « facture thé + sucre, millions USD courants », pivoté de 90°, 12 pt = 36,7 px, `#5E5B52`, centré sur l'axe.
* **Traits d'axe** : gauche et bas uniquement, `#A7A396`, 0,8 pt = 2,4 px ; haut et droite absents. **Grille** : horizontale seulement (100 … 400), `#DEDACB`, 0,7 pt = 2,1 px, derrière les barres ; la ligne 0 est confondue avec l'axe.

### 4.2 Marques (4 rectangles de largeur 0,62, centrés en 0, 1, 2, 3)

| Barre | Remplissage | Contour | Hachure | Hauteur (M USD) | Boîte dans la figure (x0, y haut, x1, y bas) |
| --- | --- | --- | --- | ---: | --- |
| **2024 (observé)** | `#086536` plein | aucun | aucune | 352 | 210,0 · 245,8 · 475,7 · 896,6 |
| **2030 · prix bas** | `#F4F2E8` (beige) | `#6E963D`, 1,4 pt = 4,3 px | **« //// »** (traits `#6E963D`) | 239 | 638,5 · 454,7 · 904,2 · 896,6 |
| **2030 · prix central** | `#F4F2E8` | `#6E963D`, 1,4 pt | « //// » (traits `#6E963D`) | 308 | 1 067,1 · 327,2 · 1 332,7 · 896,6 |
| **2030 · prix haut** | `#F4F2E8` | **`#B9782D`**, 1,4 pt | « //// » (traits `#B9782D`) | 424 | 1 495,6 · 112,7 · 1 761,3 · 896,6 |

**Hachure matplotlib `////`** (mesurée sur l'image : 13 à 14 traits par barre sur une ligne horizontale) : traits montants « / » à 45°, **pas horizontal 6,0 pt = 18,3 px de figure** (soit pas perpendiculaire 4,243 pt = **12,96 px**), **épaisseur de trait 1,0 pt = 3,06 px**, couleur = celle du contour ; le fond entre les traits est le beige `#F4F2E8`. Le contour couvre la barre de part et d'autre de son bord (1,4 pt centrés). Avec `charts.hatch(defs, id, couleur, {bg: '#F4F2E8', size: 12.96 * k, width: 2 * 3.06 * k, angle: 45})` (k = pixels de scène par pixel de figure ; `rotate(45)` donne bien « / »). **Piège du kit (vérifié dans Chrome)** : `charts.hatch` trace sa ligne sur le bord gauche de la tuile, donc **seule la moitié de `width` est visible** ; d'où le `2 *` ci-dessus (sans lui, le trait serait deux fois trop fin).

### 4.3 Textes (exacts)

| Texte | Position | Taille | Graisse | Couleur |
| --- | --- | --- | --- | --- |
| `352 M USD` | centré sur la barre 0, ligne de base à **valeur + 9** = 361 | 12 pt = 36,7 px de figure | gras | `#086536` |
| `239 M USD` | barre 1, ligne de base 248 | 12 pt | gras | `#6E963D` |
| `308 M USD` | barre 2, ligne de base 317 | 12 pt | gras | `#6E963D` |
| `424 M USD` | barre 3, ligne de base 433 | 12 pt | gras | **`#B9782D`** |
| `SIMULATION — pas une prévision` | coin haut gauche du tracé (fraction 0,01 / 0,99 des axes), ancré en haut à gauche : boîte 149,5 · 18,0 → 700,0 · 50,1 | 11 pt = 33,6 px de figure | gras | `#B9782D` |

(espace simple avant « M USD » ; tiret cadratin « — » entouré d'espaces.) Autres textes : graduations x (4 × 2 lignes), graduations y (« 0 » … « 400 »), libellé de l'axe y. **5 textes de contenu + 5 libellés d'axe ; rien d'autre.**

### 4.4 Ce que la figure ne contient PAS (à ne pas ajouter à l'état final « fidèle »)

* Aucun cours (« 276 USD/t »…), aucune population, aucune décomposition sucre / thé, aucune flèche ni écart (« + 185 »), aucune ligne de 2024 prolongée, aucune légende : tout cela vit dans les info-bulles, le panneau et les étapes.
* Aucun intervalle d'incertitude : les trois barres sont des **scénarios**, pas une fourchette de confiance.

### 4.5 Couleurs de la figure

Vert foncé `#086536` (observé), olive `#6E963D` (scénarios bas et central), **orange `#B9782D`** (la couleur d'accent : scénario haut et mention « SIMULATION »), beige `#F4F2E8` (fond des barres hachurées), gris `#5E5B52` (graduations), `#A7A396` (axes), `#DEDACB` (grille).

## 5. Mise en page cible (recette R1 ; pas de slide Canva)

* **Version d'origine** (13,333 × 7,5 po → 1 920 × 1 080, 144 px/po) : image en **x 86,4 · y 319,7 · 1 209,6 × 655,2** (échelle 0,6545 : 1 pt de figure = 2,0 px) ; encadré blanc (1 339,2 ; 319,7) 493,9 × 662,4 ; KPI 40 pt (80 px) en (1 375,2 ; 345,6) ; légende du KPI 11,5 pt ; source 8,5 pt en bas.
* **Cible recommandée (R1)**, même gabarit que `par-habitant.md` §5 (à valider avec l'auteur des recettes) : titre Vidaloka 71 px (2 lignes) ; **carte blanche arrondie x 165 → 1 245, y 300 → 1 010** (1 080 × 710) ; **panneau olive `#648B33`** x 1 285 → 1 800, y 300 → 1 010 (KPI « +28 M » puis points 01 / 02 / 03) ; feuille rognée en coin ; bloc olive décalé derrière la carte.
* **Tailles de texte** (ARCHITECTURE §8, à **ne pas** convertir proportionnellement : à l'échelle 0,545 d'une carte de 1 080 px, 11,5 pt ≈ 19 px, sous le minimum) : graduations ≥ 22 px ; libellés d'axe x (2 lignes) 24 px ; libellé d'axe y 24 px ; étiquettes de valeur **26 px gras** ; mention « SIMULATION » 24–26 px gras. Mesures Work Sans : « 352 M USD » gras 26 px = 138,5 px (28 px : 149,2) pour une barre de 144,8 px ; « SIMULATION — pas une prévision » gras 24 px = 394,5 px ; libellés d'axe à 24 px : 106 · 172 · 160 · 184 px ; libellé de l'axe y à 24 px : 501 px (tient dans les 560 px de la hauteur du tracé).
* **Géométrie proposée dans la carte** (px de scène, à régénérer par `d3.scaleLinear`) : boîte du tracé **x 285 → 1 215 · y 345 → 905** ; `x(u) = 285 + (u + 0,491) × 233,55` (barre de 144,8 px, centres 399,7 · 633,2 · 866,8 · 1 100,3) ; `y(v) = 905 − v × 1,1667` (sommets 494,3 · 626,2 · 545,7 · 410,3 ; lignes de base des étiquettes à `y(v + 9)` : 483,8 · 615,7 · 535,2 · 399,8) ; grilles y = 788,3 · 671,7 · 555,0 · 438,3 ; mention « SIMULATION » en (294, 351) ; libellés de graduation x sous y ≈ 920 ; libellé de l'axe y centré en x ≈ 195.
* **Hachures** à cette échelle (k ≈ 0,545) : pas perpendiculaire ≈ 7,1 px, trait visible ≈ 1,7 px (ne pas descendre sous 2 px : le motif doit rester lisible sur écran ; avec `charts.hatch`, passer `width: 4`), contour 2,3 → 2,5 px.
* Contraste : l'orange `#B9782D` sur blanc fait 3,63:1 (acceptable pour du texte ≥ 24 px gras) ; **sur le panneau olive `#648B33` il tombe à 1,1:1 : le KPI « +28 M » ne doit pas être orange sur olive** (blanc 3,98:1 ou beige `#F4F2E8`, en grande taille).

## 6. Étapes narratives proposées (`steps: 3` ⇒ états 0 à 3 ; état final = figure d'origine + panneau)

| État | Ce qui apparaît (cumulatif) | Mouvement | Raison |
| --- | --- | --- | --- |
| **0** (entrée) | titre, carte, axes, grille, libellé d'axe y, **« SIMULATION — pas une prévision »**, barre **2024 (observé)** pleine, vert foncé, « 352 M USD » | barre qui pousse depuis l'axe (800 ms), compteur 0 → 352 ; la mention en fondu dès l'entrée | on part du seul chiffre réel ; **la mention est visible avant toute barre simulée** |
| **1** | + scénarios **bas** (239) et **haut** (424) : barres hachurées, libellés d'axe « 2030 · prix bas (niveau 2018) » et « 2030 · prix haut (niveau 2023) » | hachures qui se remplissent du bas vers le haut (clip, 700 ms), contour qui se trace, compteurs ; les deux bornes arrivent ensemble | la fourchette du titre : « de 239 à 424 » |
| **2** | + scénario **central** (308) « 2030 · prix central (moy.) » | la barre pousse entre les deux (600 ms) | on situe le milieu ; on voit que 308 est **sous** 2024 (352) : le dire à l'orateur (§9) |
| **3** (final) | + **panneau** : KPI « +28 M » (compteur 0 → 28) et sa légende, puis points 01, 02, 03 en cascade (120 ms) | le panneau glisse depuis la droite (500 ms) | l'encadré d'origine arrive en dernier : l'ordre de grandeur de la sensibilité |

`step(i)` idempotent (l'état 3 inclut 0, 1, 2) ; `final()` et `?print` = état 3 ; `reduced` : états finaux instantanés. Aucune étape ne retire la mention « SIMULATION ». Créneaux vides : au passage 0 → 1, l'emplacement du scénario central reste vide (la barre y pousse à l'étape 2) ; ne pas recentrer les autres barres.
**Question « À votre avis ? » suggérée** (`predict`, désactivée par défaut ; réponse = un chiffre du titre) : *« À votre avis, jusqu'où pourrait monter la facture thé + sucre en 2030 si le cours mondial du sucre revenait à son niveau de 2023 ? »* — options : 239 M USD (c'est le scénario au cours le plus bas, 2018) · 308 M USD (c'est le cours moyen 2015–2025) · 352 M USD (c'est la facture observée en 2024) · **424 M USD** (bonne réponse : 397 de sucre + 27 de thé).

## 7. Contenu d'info-bulle recommandé

* **Survol / focus d'une barre de scénario** :

```
2030 · prix bas (niveau 2018)                    SIMULATION — pas une prévision
Cours mondial du sucre : 276 USD/t
Sucre 212 + thé 27 = 239 M USD
```
  puis, sur une 2ᵉ ligne grise (facultatif) : « 6 062 528 hab. × 86,49 kg de sucre × 0,2756 USD/kg × 1,465 ≈ 211,7 M USD » — **4 chiffres significatifs minimum**, sinon le produit ne retombe pas sur 212 (voir §9). Central : « moyenne 2015–2025 : 365 USD/t ». Haut : « niveau 2023 : 516 USD/t ».
* **Survol de la barre 2024** : « 2024 (observé) · sucre 330,4 + thé 21,4 = 351,8 M USD (déclarations douanières, slide « facture ») » ; aucune mention de scénario.
* **Survol du KPI « +28 M »** : « +10 % sur le cours central (365 → 402 USD/t) : +28,1 M USD par an sur le sucre » (28,08 = 280,76 × 10 %) — 402 = 365 × 1,10 est un calcul d'affichage, à écrire « ≈ 402 ».
* **Survol de la mention « SIMULATION »** : texte des hypothèses d'origine (`assumptions.text`) : « Population ONU WPP 2024 (variante moyenne) ; importations par habitant = moyenne 2023–2025 ; prix import du sucre = prix mondial × ratio moyen 2020–2025 ; thé au prix unitaire déclaré moyen 2020–2025 ; dollars courants, taux de change non simulé. »
* Format : `kit.fr(valeur, 0)` + espace insécable + « M USD » (la figure met une espace simple ; U+00A0 recommandé, les tests normalisent) ; milliers en U+202F (« 6 062 528 »).

## 8. Interactions recommandées

1. **Survol / focus** d'une barre ou de son libellé d'axe : info-bulle ci-dessus, les autres barres à 55 % d'opacité ; la mention « SIMULATION » reste pleine.
2. **Clic sur une barre de scénario** : déplie sous le graphique la décomposition « sucre / thé » (deux segments : 212 + 27, 281 + 27, 397 + 27) — un fin trait de séparation dans la barre, **sans** changer les couleurs de la barre (le thé reste 27 dans les trois cas). Second clic = retour.
3. **Curseur « Et si le cours du sucre valait… ? »** (bonus, hors état de repos, repliable) : de 276 à 516 USD/t, il déplace une barre fantôme (pointillés) qui applique la formule du §3 ; il **s'aimante** sur 276 / 365 / 516 et y redonne exactement 239 / 308 / 424. Les valeurs intermédiaires sont des sorties du modèle de l'auteur, non publiées dans la figure : afficher « exploration — simulation, pas une prévision » à côté.
4. **Clavier** : le graphique est focusable (`role="img"` + `aria-label` : « Facture thé + sucre : 352 M USD observés en 2024 ; simulation 2030 : 239 M USD au cours bas (niveau 2018), 308 au cours central, 424 au cours haut (niveau 2023). Simulation, pas une prévision. »), ← / → passe d'une barre à l'autre, Échap ferme l'info-bulle.
5. Chaque barre porte `data-scenario` (`observed` | `bas` | `central` | `haut`), `data-value` (352 · 239 · 308 · 424), `data-exact` (valeur en M USD à 6 décimales).

## 9. Pièges de fidélité

1. **Titre** : « … selon le seul cours du sucre » (sans « mondial »). Le chiffre 239 et le chiffre 424 sont ceux des barres bas et haut, pas du central.
2. **Hachures** : les trois barres 2030 sont hachurées et contourées ; la barre 2024 est pleine et sans contour. Le contour est **olive** pour bas et central, **orange** seulement pour le haut ; la hachure prend la couleur du contour ; le fond entre les traits est `#F4F2E8`, pas blanc.
3. **Couleurs des étiquettes** : 352 vert foncé `#086536`, 239 et 308 olive `#6E963D`, 424 orange `#B9782D` ; **toutes en gras**, « M USD » inclus ; la mention « SIMULATION — pas une prévision » est orange gras.
4. **Retours à la ligne des graduations** exacts : « 2030 · prix » / « central (moy.) » (la coupure du scénario central tombe après « prix », pas après « central »).
5. **Arrondis** : 351,83 → 352 ; 238,55 → 239 ; 307,59 → 308 ; 423,56 → 424 ; et 212 + 27 = 239 · 281 + 27 = 308 · 397 + 27 = 424 (les sommes d'entiers tombent juste). Utiliser `value_label` ; ne jamais recalculer l'étiquette depuis des paramètres arrondis (voir le piège 6).
6. **Chaîne de calcul affichée** : avec les paramètres arrondis de l'encadré (6 062 528 × 86,5 × 0,276 × 1,46) on trouve **211,3 M USD** (au lieu de 211,7 → 212) ; pour le central 279,5 (au lieu de 280,8 → 281) ; pour le haut 395,1 (au lieu de 396,7 → 397). N'afficher que des chaînes à 4 chiffres significatifs, ou aucune.
7. **Le scénario central (308) est inférieur à 2024 (352)** : le cours moyen 2015–2025 (365 USD/t) est inférieur à celui de 2024 (449 USD/t), malgré 6,1 M d'habitants en 2030 contre 5,3 M en 2025. Ce n'est **pas** une prévision de baisse. Et le 2024 « observé » n'est pas un scénario « prix 2024 » : il porte les quantités et la valeur unitaire réellement observées cette année-là (sucre 98,4 kg/hab. en 2024, 86,5 en moyenne) ; la formule appliquée au cours de 2024 donnerait ≈ 371 M USD en 2030 (**calcul de contrôle non publié par l'auteur : ne pas l'afficher**).
8. **L'axe y monte à 480** alors que la dernière graduation est 400 : la place sert à « 424 M USD » et à la mention ; ne pas ramener l'étendue à 440 ni ajouter « 500 ».
9. **Aucun intervalle de confiance** : « de 239 à 424 » est la plage des trois niveaux de cours retenus, pas une probabilité.
10. Mention « SIMULATION » visible dans **tous** les états, y compris la vue d'ensemble et l'impression.
11. **Largeurs en Work Sans** : « 352 M USD » en gras à 26 px = 138,5 px dans une barre de 144,8 px (marge de 3 px de chaque côté) : ne pas dépasser 26 px dans cette géométrie, ou laisser déborder l'étiquette hors de la barre (elle est au-dessus, pas dedans).
12. Vocabulaire : « facture thé + sucre », « USD courants » (pas d'inflation), « M USD » (millions), jamais « Md » ; « Pink Sheet » (source du cours) et « WPP 2024 » tels quels.

## 10. Vérifications chiffrées pour le relecteur (état final, étape 3)

| Valeur attendue | Où dans le DOM | Source |
| --- | --- | --- |
| titre : « En 2030, la facture pourrait aller de 239 à 424 M USD selon le seul cours du sucre » | titre | `meta.title` |
| 4 barres, `data-value` = 352 · 239 · 308 · 424 (`data-scenario` observed · bas · central · haut) | marques, de gauche à droite | `bars[].value` |
| étiquettes « 352 M USD » · « 239 M USD » · « 308 M USD » · « 424 M USD » (gras ; `#086536` · `#6E963D` · `#6E963D` · `#B9782D`) | au-dessus de chaque barre, ligne de base à valeur + 9 | `bars[].value_label` |
| barre 2024 : remplissage `#086536`, aucune hachure ; barres 2030 : remplissage `#F4F2E8`, contour `#6E963D` / `#6E963D` / `#B9782D`, hachure « / » de la couleur du contour | styles calculés | `bars[].style` |
| graduations x (2 lignes) : « 2024 » « (observé) » · « 2030 · prix bas » « (niveau 2018) » · « 2030 · prix » « central (moy.) » · « 2030 · prix haut » « (niveau 2023) » | axe x | `bars[].tick_lines` |
| graduations y « 0 » « 100 » « 200 » « 300 » « 400 » (rien au-dessus) ; libellé « facture thé + sucre, millions USD courants » | axe y | `meta.axes.y` |
| mention « SIMULATION — pas une prévision », orange gras, en haut à gauche du tracé | DOM | `meta.badge` |
| proportions (± 1 %) : 239 / 352 = 0,679 · 308 / 352 = 0,875 · 424 / 352 = 1,205 ; 424 / 239 = 1,774 | hauteurs de barre (de 0 à la valeur) | `bars[].value` |
| **recalcul** : `population × moyenne(kg) × cours × moyenne(ratio)` donne 211 718 945,73 · 280 759 628,95 · 396 736 635,27 USD de sucre (à 0,005 USD) ; thé 26 827 044,21 USD ; totaux 238 545 989,94 · 307 586 673,16 · 423 563 679,48 | exécuter l'extrait JS du §3 dans la page | `assumptions`, `bars[].usd` |
| 212 + 27 = 239 · 281 + 27 = 308 · 397 + 27 = 424 ; 330,4 + 21,4 = 351,8 | info-bulles / décomposition | `sugar_musd`, `tea_musd` |
| cours 276 · 365 · 516 USD/t ; années 2018 et 2023 | info-bulles ; point 01 du panneau (« de 276 à 516 USD/t entre 2018 et 2023 ») | `world_price_usd_t`, `price_year` |
| KPI « +28 M » + légende « USD par an pour +10 % sur le cours mondial du sucre » ; points 01 / 02 / 03 du §1 (98 % du thé, 92 % du sucre) | panneau | `meta.texts` |
| état 0 : 1 barre (352) + mention ; état 1 : 3 barres (+ 239, 424) ; état 2 : 4 barres ; état 3 : + panneau | `ATAY.engine.go('simulation', n)` | §6 |
| exactement 1 couleur d'accent `#B9782D` dans le tracé (barre / contour / hachure / étiquette « 424 » + mention) | styles calculés | §4.5 |

## 11. Écarts et ambiguïtés

* **Deux formulations du titre en circulation** : « … selon le seul cours du sucre » (texte d'origine, code et PPTX) et « … selon le seul cours mondial du sucre » (paraphrase). Les deux disent la même chose (le sous-titre précise « cours mondial ») ; c'est le texte d'origine qui est repris, car « sans changer la qualité de mon travail » vaut pour les mots.
* **276 et 516 USD/t sont des moyennes annuelles** (2018 et 2023). Les extrêmes **mensuels** de la même série sont 225 USD/t (avril 2020) et 580 USD/t (septembre 2023) : l'encadré (« le cours a varié de 276 à 516 ») parle des moyennes annuelles ; ne pas écrire « le cours a varié entre … » sans « en moyenne annuelle » si l'on veut être exact. (Extrêmes mensuels : calcul de contrôle, non publié.)
* **Population 2030** (6 062 528) : fichier source hors dépôt (MauriData) ; valeur reprise de `resultats.json`, recoupée avec la somme des classes d'âge de `data_brut` (écart ≤ 5 habitants). L'incertitude démographique (variante moyenne) n'est pas simulée.
* **Hypothèses fortes** : consommation par habitant **inchangée** (moyenne 2023–2025 : 86,5 kg de sucre, mais 75,5 en 2023 et 98,4 en 2024 — la moyenne est sensible à l'année), **taux de change non simulé** (dollars courants), valeur unitaire du thé **déclarée** (sous-évaluée selon les données miroirs : « celle du thé est sous-évaluée »), 2025 provisoire dans les moyennes.
* **Pas de comparabilité stricte** entre le 2024 observé et les scénarios (voir §9, piège 7).
* **« +28 M »** = 10 % du sucre du scénario central (28,08) : c'est une sensibilité, pas une prévision ; elle ne s'applique pas aux scénarios bas ou haut (+21,2 et +39,7 pour 10 % de leur sucre).
* **Slide absente de Canva** : tout ce qui est écrit ici vient de la version d'origine (21 slides). Les trois points du panneau mélangent prix, concentration (98 % / 92 %) et qualité des mesures : ils reprennent des résultats d'autres slides (fournisseurs, prix-2020, miroir).
* **Reste à valider par l'auteur** : l'emploi (ou non) du curseur du §8, et l'emplacement de « SIMULATION » dans la vue d'ensemble.

## 12. Recoupements effectués (jeu de contrôle reproductible)

* `build_simulation.py` : **107 assertions** — étiquettes calculées = celles lues sur la figure (« 352 M USD », « 239 M USD », « 308 M USD », « 424 M USD ») ; chaque scénario recalculé depuis les CSV = `resultats.json` ; population 2030 recoupée avec `data_brut` ; texte de la diapo 19 d'origine (titre, sous-titre, source, KPI, 3 points) retrouvé mot pour mot ; parts du premier fournisseur 98 % (Chine, thé) et 92 % (Brésil, sucre) ; **rejeu de `g_simulation()`** (4 barres : position, largeur, hauteur, couleur, hachure, contour ; 5 textes : position, couleur, graisse ; graduations ; étendues) ; PNG du dépôt = rendu du code (écart 0).
* **Recalcul des scénarios à partir des seuls paramètres du fichier** (population, moyennes de `by_year`, cours min / moyen / max de `world_sugar_price`, valeur unitaire du thé Σ ÷ Σ) : écart maximal **0,0023 USD** (< 0,005) sur 9 montants, en Python **et** dans `node` (exécution JavaScript du même calcul sur `data/simulation.js`).
* **Lecture pixel indépendante de `f16_simulation_2030.png`** (grilles et axe détectés sur l'image, sommet du contour de chaque barre) : 351,9 · 238,6 · 307,8 · 423,5 M USD contre 352 · 239 · 308 · 424 (écart ≤ 0,5) ; largeurs de barre 266–270 px (0,62 × 428,5 = 265,7 + contour).
* Hachure mesurée sur l'image : pas horizontal 18,33 px (= 6,0 pt), trait 3,06 px (= 1,0 pt).
* **Lecture visuelle** de la figure et de l'aperçu d'origine : les quatre étiquettes, les quatre graduations de 2 lignes et la mention « SIMULATION — pas une prévision » sont identiques aux données.
* Chargement : `data/simulation.js` exécuté dans `node` (`vm`, `window` simulé) : l'objet se charge et se relit en JSON pur.
