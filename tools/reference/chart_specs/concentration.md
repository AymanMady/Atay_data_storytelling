# Spécification du graphique « concentration » (slide « extra » n° 10 de la version d'origine ; pas de slide Canva)

> Fichiers liés : `data/concentration.js` (données) · `tools/data/build_concentration.py` (regénère le fichier et rejoue les assertions ;
> `--strict` : erreur si la figure a dérivé) · `tools/data/_outils_matplotlib.py` (relecture de la géométrie de la figure) ·
> figure d'origine `figures/f09_fournisseurs_sucre.png`. Tout ce qui est écrit ici a été relu sur les images ou recalculé ; les nombres
> viennent de `data/concentration.js`.
> **Contrôle de bout en bout fait pour ce document** : une page D3 écrite à partir de ce seul fichier (barres empilées, rectangles orange,
> étiquettes, légende, axes, libellé de l'axe y) a été rendue à 1 848 × 1 001 px et superposée à `f09_fournisseurs_sucre.png` : mêmes
> barres, mêmes segments, mêmes étiquettes, mêmes graduations ; seuls les contours des lettres diffèrent (moteur de rendu du texte).

## 1. Message de la slide

**Titre (exact, `src/05_presentation.py`, slide n° 10 de la version à 21 slides)** : « Après une diversification, le sucre redevient brésilien à 92 % en 2024 »
(titre de slide Vidaloka 71 px d'après DESIGN.md, 2 lignes ; aucune slide Canva : la slide est « extra », reprise de la version d'origine au style HARVEST, recette R1).

Ce que le graphique doit faire comprendre : la part du **Brésil dans les tonnes de sucre importées** est passée de **85 % en 2016 à 20 % en 2019** (point bas :
Guatemala 29,6 %, Thaïlande 24,8 % et Brésil 20,3 %, l'indice de concentration HHI tombe à 0,21), puis remonte jusqu'à **92 % en 2024** (point haut, HHI 0,85) ;
2025\* (provisoire) reste à 83 %. « Diversification » = 2017–2023 ; « redevient brésilien » = retour au niveau de 2016, et au-delà.
Le graphique est en **tonnes** (comparables sur toute la période, contrairement aux valeurs de 2015–2019 : voir la slide « prix-2020 »).

## 2. Images de référence

| Rôle | Chemin | Remarque |
| --- | --- | --- |
| Figure d'origine (vérité visuelle) | `figures/f09_fournisseurs_sucre.png` (+ `.svg`) | 1 848 × 1 001 px, 220 dpi, fond transparent ; code : `src/04_graphiques.py`, fonction `g_composition_sucre()` (régénérée à l'identique : **0 pixel de différence**) |
| Version d'origine (21 slides) | `apercu_slides/slide_10.png` | titre, sous-titre, figure et encadré « 0,85 » (texte exact dans `meta.original`) |
| Slide Canva / image PPTX | — | **n'existe pas** : `canva: null` dans `js/order.js` ; aucune image de ce graphique dans `tools/reference/charts/` |

## 3. Provenance des données

| Fichier | Colonnes / clés | Usage |
| --- | --- | --- |
| `data_prep/fournisseurs_par_pays.csv` (UN Comtrade, déclarant 478, HS 1701) | `produit == 'sucre'`, `annee` 2016–2025, `pays`, `iso3`, `quantite_t`, `part_quantite_pct_calc` | part de chaque groupe = **somme des parts en tonnes** des pays du groupe, chaque année (sommes = 100) |
| `data_prep/resultats.json` | `fournisseurs.sucre.hhi_par_an` (2 décimales), `fournisseurs.sucre.cumul_quantite_2016_2025_parts_pct`, `bresil_part_quantite_sucre` | HHI, part de l'Algérie (13,1 %), part du Brésil (titre : 92,2 %) |
| `src/04_graphiques.py::g_composition_sucre` | regroupement Brésil / Guatemala / Algérie / autres, couleurs, étiquettes, légende | géométrie lue **dans la figure elle-même** |
| `src/05_presentation.py` | titre, sous-titre, source, encadré | `meta.original` |

Chaîne : CSV → `src/03_analyser.py` → `resultats.json` (HHI = Σ des carrés des parts en **tonnes** de TOUS les partenaires, pas seulement des 4 groupes) ; la figure lit directement le CSV.
2015 n'a pas de quantités par partenaire (parts en tonnes non calculables) : la figure commence en **2016**. 2025 est **provisoire**.

| année | Brésil (%) | Guatemala (%) | Algérie (%) | autres pays (%) | étiquette | HHI (resultats.json / recalcul) | 1er fournisseur | fournisseurs | tonnes totales |
| --- | ---: | ---: | ---: | ---: | :---: | ---: | --- | ---: | ---: |
| 2016 | 85,42 | 0,00 | 0,00 | 14,58 | 85 % | 0,74 / 0,7408 | Brésil 85,4 % | 9 | 275 240 |
| 2017 | 48,53 | 5,24 | 24,47 | 21,76 | 49 % | 0,32 / 0,3157 | Brésil 48,5 % | 10 | 477 171 |
| 2018 | 42,83 | 4,26 | 41,27 | 11,64 | 43 % | 0,36 / 0,3637 | Brésil 42,8 % | 11 | 369 474 |
| 2019 | 20,28 | 29,56 | 9,64 | 40,52 | **20 %** (orange) | **0,21** / 0,2077 | Guatemala 29,6 % | 10 | 471 929 |
| 2020 | 43,96 | 12,98 | 21,01 | 22,05 | 44 % | 0,27 / 0,2740 | Brésil 44,0 % | 8 | 415 328 |
| 2021 | 47,57 | 20,16 | 21,27 | 11,00 | 48 % | 0,32 / 0,3200 | Brésil 47,6 % | 9 | 314 995 |
| 2022 | 64,19 | 28,52 | 7,24 | **0,05** | 64 % | 0,50 / 0,4986 | Brésil 64,2 % | 8 | 451 891 |
| 2023 | 65,75 | 7,64 | 8,35 | 18,26 | 66 % | 0,47 / 0,4737 | Brésil 65,7 % | 11 | 379 377 |
| 2024 | 92,23 | 1,57 | 0,82 | 5,38 | **92 %** (orange) | **0,85** / 0,8524 | Brésil 92,2 % | 10 | 508 802 |
| 2025\* | 83,21 | 10,47 | 0,32 | 6,00 | 83 % | 0,71 / 0,7055 | Brésil 83,2 % | 10 | 454 498 |

Écarts constatés : Brésil minimum 20,28 % (2019), maximum 92,23 % (2024) sur 2016–2025 ; HHI minimum 0,21 (2019), maximum 0,85 (2024) ; Algérie 41,3 % en 2018 puis 0,8 % en 2024 et 0,3 % en 2025\*
(13,1 % des tonnes sur 2016–2025). **Contenu de « autres pays »** (3 premiers, `others_top`) : 2016 France 9,1 · Viêt Nam 5,4 ; 2017 France 12,0 · Ukraine 3,5 · Tunisie 3,5 ;
2018 France 8,8 · Eswatini 2,2 ; **2019 Thaïlande 24,8 · Royaume-Uni 6,4 · Hongrie 5,1** ; 2020 Émirats arabes unis 11,6 · Nicaragua 7,4 · France 3,0 ; 2021 Émirats 8,5 · Turquie 2,4 ;
2023 Inde 16,9 ; 2024 France 3,1 · Pologne 2,2 ; 2025\* Maroc 4,2 · Pologne 1,8 (en %).

### Utilisation de `data/concentration.js`

| Clé | Contenu | Usage dans le graphique |
| --- | --- | --- |
| `meta.axes.x` | `domain` [2015,5 ; 2025,5] ; `tickLabels` = 6 objets `{year, text}` (2016, 2018, 2020, 2022, 2024, « 2025* ») ; `barWidth` 0,72 | échelle x, graduations affichées |
| `meta.axes.y` | `domain` [0 ; 100] ; `ticks` 0, 20 … 100 ; `label` « part des tonnes importées (%) » ; `grid` : false | échelle y |
| `meta.series[]` | `id`, `field`, `label`, `color`, `stack_order` : brésil (0, bas) → guatemala → algérie → autres pays (3, haut) | empilement et couleurs |
| `meta.colors`, `meta.orangeYears` | tous les hex (dont `accent` `#B9782D`, `segmentOutline` `#F4F2E8` 0,8 pt, `barLabel` `#FFFFFF`) ; [2019, 2024] | styles |
| `rows[]` | `year`, `provisional`, `brazil_pct`, `guatemala_pct`, `algeria_pct`, `others_pct` (**valeurs brutes à tracer**), `brazil_label` (étiquette de la figure, U+00A0 avant « % »), `accent`, `hhi`, `hhi_exact`, `tonnes{…, total}`, `partners`, `leader`, `others_top[]` | barres, étiquettes, info-bulles |
| `labels.barLabels[]` | étiquette du Brésil de chaque année : `x` (année), `y` (= moitié du segment), couleur, corps, `bboxPt` | positionnement exact |
| `labels.legend[]` | pour chaque groupe : `label`, `color`, `weight`, `marker` (centre en unités de donnée `x`, `y` = 106, et en pt `xyPt`, côté `sidePt` 10,49), `text` (`x`, `xyPt`, `bboxPt`) | légende hors du tracé |
| `figure` | `sizePt` 604,8 × 327,6 (= viewBox, **pt de la figure, y vers le bas**), `axesPt` (cadre du tracé), `scale` (pt par année, par %), `barWidthPt`, `marginsFraction`, `driftCheck` | repère de toutes les coordonnées |
| `details` | HHI par année, seuil 0,25, min/max du Brésil, Algérie 13,1 %, note sur 2019 | info-bulles, panneau « détails » |
| `meta.original` | sous-titre, source, encadré (KPI « 0,85 » + « Méthode / Évolution / Algérie ») | panneau R1 |

Formules : `x_pt = 43,437 + (année − 2015,5) × 55,836` ; `y_pt = 307,807 − pct × 2,825` ; largeur de barre 40,20 pt ; pas entre deux barres 55,84 pt (écart libre 15,63 pt).

## 4. Inventaire exhaustif de la figure

### 4.1 Cadre

* Toile 8,4 × 4,55 pouces à 220 dpi = 1 848 × 1 001 px (604,8 × 327,6 pt ; **1 pt = 3,056 px du PNG** ; « px du PNG » = pixels de ce fichier, pas de la scène 1920 × 1080), **fond transparent**. Police d'origine Liberation Sans ; version web Work Sans (§9).
* Ni titre, ni sous-titre, ni source dans l'image. Cadre du tracé : **x 43,44 → 601,80 pt (132,7 → 1 838,8 px) · y 25,31 → 307,81 pt (77,3 → 940,5 px)** ; marges : gauche 7,2 %, haut 7,7 %, droite 0,5 %, bas 6,0 %.

### 4.2 Axes

| Élément | Valeur |
| --- | --- |
| Axe x | étendue **2015,5 → 2025,5** (10 catégories, une barre par année 2016 → 2025, centre à l'entier) ; libellés **2016, 2018, 2020, 2022, 2024, 2025\*** (une année sur deux à partir de 2016 + l'année provisoire) ; 11,5 pt (35,1 px du PNG), `#5E5B52`, centrés sous les barres, écart 6 pt à l'axe ; **aucun repère** de graduation |
| Axe y | étendue **0 → 100** ; graduations **0, 20, 40, 60, 80, 100** (sans « % ») ; 11,5 pt, `#5E5B52`, alignées à droite, écart 6 pt à l'axe |
| Libellé de l'axe y | « part des tonnes importées (%) », pivoté de 90°, 12 pt (36,7 px du PNG), `#5E5B52`, centré sur le milieu du tracé (x 3,0 → 14,8 pt, y 84,9 → 248,2 pt) |
| Traits d'axe | gauche et bas uniquement, `#A7A396`, 0,8 pt (2,4 px du PNG) ; haut et droite absents |
| Grille | **aucune** (`epurer(ax, None)`) |

### 4.3 Marques

| Marque | Description |
| --- | --- |
| **Barres empilées à 100 %** (10 années × 4 segments = 40 rectangles) | largeur **0,72 an = 40,20 pt (122,8 px)**, centrées sur l'année ; ordre du bas vers le haut : **Brésil `#6E963D`** (olive) · **Guatemala `#AFC49A`** (sauge) · **Algérie `#CDBF98`** (sable) · **autres pays `#DEDACB`** (gris chaud) ; contour **`#F4F2E8` de 0,8 pt (2,4 px du PNG)** sur chaque segment (fins séparateurs clairs) ; pas de hachure, y compris pour 2025\* |
| **2 rectangles orange** | **2019 et 2024** : le segment Brésil est redessiné en **`#B9782D`** (même contour), par-dessus l'olive. Règle : part du Brésil la plus basse (2019 : 20,28 %) et la plus haute (2024 : 92,23 %) de 2016–2025 |
| **Étiquettes du Brésil** | une par barre (10) ; texte `« NN % »` = part arrondie ; **blanc `#FFFFFF`, gras, 10,5 pt (32,1 px du PNG)**, centré (horizontalement et verticalement) au **milieu du segment Brésil** (y = part / 2) ; blanc pour toutes les années (règle du code : blanc si la part dépasse 12 %) ; boîte 23,9 × 9,85 pt (≈ 59 % de la largeur de la barre) |
| **Légende** | rangée au-dessus du tracé, **hors du cadre** (y = 106 en unités de donnée, soit 16,95 pt au-dessus du haut du tracé ; centre à y = 8,36 pt) : 4 carrés pleins de côté 10,49 pt (32 px), centrés à x = 49,02 · 136,68 · 236,07 · 327,64 pt, suivis du texte à 12,3 pt à droite du centre du carré (11 pt, 33,6 px du PNG) : **« Brésil »** gras `#171717` · « Guatemala » · « Algérie » · « autres pays » en normal `#5E5B52`. Couleurs des carrés = celles des segments |

Pas d'étiquette pour Guatemala, Algérie ni « autres pays » ; pas de ligne, de flèche, d'annotation textuelle (le titre porte le message) ; pas de marqueur de moyenne ; pas de hachure ni de motif pour l'année provisoire.

### 4.4 Textes exacts

| texte | rôle | position | couleur | corps | graisse |
| --- | --- | --- | --- | --- | --- |
| `85 %` `49 %` `43 %` `20 %` `44 %` `48 %` `64 %` `66 %` `92 %` `83 %` | parts du Brésil, 2016 → 2025\* | centre du segment Brésil de chaque barre | `#FFFFFF` | 10,5 pt | gras |
| `Brésil` · `Guatemala` · `Algérie` · `autres pays` | légende | à droite du carré correspondant | `#171717` (Brésil) · `#5E5B52` | 11 pt | gras (Brésil) · normal |
| `2016` `2018` `2020` `2022` `2024` `2025*` | libellés de l'axe x | sous la barre | `#5E5B52` | 11,5 pt | normal |
| `0` `20` `40` `60` `80` `100` | graduations y | à gauche de l'axe | `#5E5B52` | 11,5 pt | normal |
| `part des tonnes importées (%)` | libellé de l'axe y | pivoté de 90° | `#5E5B52` | 12 pt | normal |

### 4.5 Ce qui n'existe PAS dans la figure (à ne pas ajouter par défaut)

* Pas de valeur en tonnes, pas de HHI, pas de pourcentage pour les trois autres groupes ; pas de légende de l'orange (l'explication « en orange : part du Brésil au plus bas (2019) et au plus haut (2024) » était dans le **sous-titre** de la slide d'origine).
* Pas de barre pour 2015 ni pour 2013–2014 (existants dans `resultats.json` : Brésil 83,5 % et 93,8 % en tonnes, hors figure) ; pas de note pour l'astérisque de 2025.
* Le titre, le sous-titre, la source et l'encadré « 0,85 » sont absents de l'image (texte exact dans `meta.original`).

### 4.6 Éléments conditionnels

Les années orange se déduisent des données (minimum et maximum du Brésil) ; les étiquettes sont blanches quand la part dépasse 12 % (toujours vrai ici : minimum 20,3 %). 2025\* : seul l'astérisque du libellé x signale le caractère provisoire.

## 5. Mise en page cible (recette R1 ; pas de slide Canva)

Gabarit : DESIGN.md recette R1 « Graphique + panneau » (comme `par-habitant`) — titre Vidaloka 71 px en haut à gauche (x = 272,8 · y = 113 · boîte 1 336 × 159, 2 lignes) ; **carte blanche arrondie** x 165 → 1 245 · y 300 → 1 010 (≈ 1 080 × 710 px) ;
**panneau olive** x 1 285 → 1 800 · y 300 → 1 010 avec le KPI **« 0,85 »** (Vidaloka, orange `#B9782D`) et son libellé « indice de concentration HHI en 2024 (1 = un seul fournisseur) », puis les trois points numérotés
**01 Méthode** · **02 Évolution** · **03 Algérie** (textes de `meta.original.bullets`) ; feuille rognée en coin et bloc olive décalé selon DESIGN.md. Les coordonnées de la carte sont celles proposées pour les autres slides R1 : à valider avec l'auteur des recettes.

Zone du graphique dans la carte (indicative) : x 195 → 1 215 · y 330 → 980 (1 020 × 650 px). Facteur par rapport à la figure : 1 pt = 1,69 px si l'on garde la largeur de la figure ; la hauteur disponible (650 px) permet des barres plus hautes que l'original (rapport 1,85 → 1,57).
Disposition conseillée : rangée de légende en haut (≈ 50 px), tracé x ≈ 285 → 1 215 · y ≈ 385 → 940 (≈ 930 × 555 px ⇒ pas de 93 px par année, **barres de 67 px**), libellés de l'axe x sous le tracé (≈ 40 px), libellé de l'axe y pivoté à gauche (x ≈ 205).
Tailles de texte (px de scène, règle ARCHITECTURE §8) : graduations 22 (« 100 » = 36 px, « 2025\* » = 65 px) ; **étiquettes du Brésil 24 gras** (« 92 % » = 58,5 px dans une barre de 67 px : tient avec 4 px de marge de chaque côté ; descendre à 22 px si la barre fait moins de 64 px) ; légende 24 (« Guatemala » 127 px, « autres pays » 135 px, écarts entre carrés de 148 à 168 px dans la figure à l'échelle 1,69 : tient) ; libellé de l'axe y 24 (358 px de long).
Marques : contour des segments 1,3 px (0,8 pt à l'échelle 1,69) en `#F4F2E8` ; traits d'axe 1,5 px.

## 6. Étapes narratives proposées (`steps: 3`, 4 états)

| État | Ce qui est visible (cumulatif) | Mouvement suggéré | Pourquoi |
| --- | --- | --- | --- |
| **0** (entrée) | axes, légende, libellé de l'axe y ; barre **2016** (Brésil 85 %, autres pays 15 %) avec « 85 % » ; KPI du panneau à « 0,74 » (HHI 2016) | la barre pousse depuis l'axe (segments en cascade de 90 ms, étiquette en compteur) | point de départ : un fournisseur écrasant |
| **1** | + barres **2017 → 2019** ; 2019 en **orange** « 20 % » ; KPI « 0,21 » | barres décalées de 120 ms ; la barre 2019 passe de l'olive à l'orange (400 ms) ; info « Guatemala 29,6 % · Thaïlande 24,8 % » en légende secondaire (données `others_top`) | « une diversification » : le Brésil tombe à 20 %, le HHI à 0,21 |
| **2** | + barres **2020 → 2023** | cascade de 120 ms ; étiquettes 44 % → 48 % → 64 % → 66 % | le retour progressif du Brésil |
| **3** (final = figure + panneau) | + barres **2024** (orange « 92 % ») et **2025\*** (83 %) ; KPI « 0,85 » ; panneau complet | la barre 2024 pousse et passe à l'orange ; compteur 0 → 92 ; le KPI compte de 0,21 à 0,85 | « redevient brésilien à 92 % en 2024 » |

Variante à 2 étapes : états 0 (2016 → 2019) et 1 (tout). Les états sont **réversibles** (retirer une barre = la faire redescendre). `final()` et `?print` = dernier état ; au repos final le KPI est « 0,85 » (HHI 2024).

## 7. Contenu d'info-bulle recommandé (survol ou focus d'une barre ou d'un segment)

```
2019                                                   (2025 : « 2025* — provisoire »)
Brésil          20,3 %  (95 694 t)       ← pastille #6E963D (ou orange pour 2019 et 2024)
Guatemala       29,6 %  (139 500 t)
Algérie          9,6 %  (45 500 t)
Autres pays     40,5 %  dont Thaïlande 24,8 % · Royaume-Uni 6,4 % · Hongrie 5,1 %     (others_top, parts ≥ 1 %)
Total 471 929 t · 10 fournisseurs · HHI 0,21
```

Format : `kit.fr(valeur, 1)` + « % » ; tonnes `kit.fr(valeur, 0)` + « t » ; 0 → « — » (2016 : Guatemala et Algérie absents). Le survol d'un segment met en gras sa ligne. Pourcentages calculés depuis les valeurs brutes (jamais depuis les étiquettes arrondies : 48,53 → « 48,5 % » et « 49 % » sur la barre).

## 8. Interactions recommandées

1. **Survol / focus d'une barre** : info-bulle du §7 ; les autres barres à 55 % d'opacité ; le **KPI du panneau** affiche le HHI de l'année survolée (« 0,21 en 2019 ») et revient à « 0,85 » à la sortie.
2. **Légende cliquable** : clic sur « Brésil », « Guatemala », « Algérie » ou « autres pays » isole ce groupe (les autres à 20 %), second clic = retour ; la barre orange reste orange.
3. **Survol des deux barres orange** : les deux se mettent en valeur avec « 20 % en 2019 → 92 % en 2024 » (écart ×4,5) et l'explication du sous-titre d'origine (« part du Brésil au plus bas (2019) et au plus haut (2024) »).
4. **Clavier** : groupe focusable (`role="img"` + `aria-label` = `meta.alt`), chaque barre `tabindex="0"` avec `aria-label` (« 2019 : Brésil 20 %, Guatemala 30 %, Algérie 10 %, autres pays 41 % ; HHI 0,21 »), ← / → change d'année, Échap quitte.
5. **Libellés d'axe complets au survol** : l'original n'affiche qu'une année sur deux ; le survol d'une barre sans libellé (2017, 2019, 2021, 2023) montre l'année dans l'info-bulle (à l'état de repos, garder les 6 libellés de la figure).

## 9. Pièges de fidélité

1. **Tonnes, pas valeur** : les parts viennent de `part_quantite_pct_calc`. Le Brésil 2024 vaut 92,2 % des tonnes (titre : 92 %) mais 91,9 % de la valeur ; la slide « fournisseurs » parle de valeur (Brésil 69 % sur 2020–2025) : **ne pas mélanger** ces deux chiffres.
2. **Étiquettes = parts arrondies au plus proche** : 48,53 → **49** ; 47,57 → **48** ; 65,75 → **66** ; 85,42 → 85 ; 83,21 → 83 ; 92,23 → 92 ; 20,28 → 20 ; 64,19 → 64 ; 43,96 → 44 ; 42,83 → 43. Seul le Brésil est étiqueté, toujours en blanc gras.
3. **Orange = le segment Brésil de 2019 et de 2024 seulement** (pas toute la barre, pas les autres segments) ; l'étiquette reste blanche. Il n'y a **pas** d'autre accent (« une seule couleur d'accent par graphique »).
4. **« autres pays » = tout sauf Brésil, Guatemala, Algérie**, donc la Thaïlande (24,8 % en 2019), les Émirats (11,6 % en 2020), l'Inde (16,9 % en 2023)… L'encadré d'origine cite la Thaïlande ; la légende ne la nomme pas (info-bulle seulement).
5. **Zéros et quasi-zéros** : en 2016 Guatemala = Algérie = 0 (aucun segment visible) ; en 2022 « autres pays » = **0,05 %** (invisible, la barre est tenue à 100 % par l'Algérie) ; ne pas afficher d'étiquette ni de segment fantôme. Un rectangle de hauteur nulle avec contour se confond avec la limite voisine.
6. **Empilement** : Brésil en bas, puis Guatemala, Algérie, autres pays ; chaque barre fait 100 % (somme vérifiée à 1e-6). Largeur 0,72 ; contour `#F4F2E8` 0,8 pt ; pas d'ombre, pas d'arrondi.
7. **Légende au-dessus du tracé**, hors cadre, dans l'ordre Brésil · Guatemala · Algérie · autres pays, « Brésil » seul en gras noir ; le texte d'un groupe est gris `#5E5B52`. Les carrés ont la couleur du segment, **pas** l'orange.
8. **Axe y de 0 à 100** sans symbole « % » dans les graduations (l'unité est dans le libellé « part des tonnes importées (%) ») ; pas de grille. Axe x : 6 libellés seulement (2016, 2018, 2020, 2022, 2024, 2025\*).
9. **Largeurs avec Work Sans** (Liberation entre parenthèses) : « 92 % » 24 px gras = 58,5 px (54,7) ; « Brésil » gras 24 px = 68,1 (66,7) ; « Guatemala » 126,6 (117,4) ; « autres pays » 135,2 (124,1) ; « part des tonnes importées (%) » 358,2 (321,5, × 1,11) ; « 2025\* » 22 px = 64,7 (57,5). Les étiquettes de barre restent dans la barre tant que celle-ci dépasse 64 px.
10. **HHI** : les valeurs de l'encadré (0,74 · 0,21 · 0,85) sont celles de `resultats.json` (2 décimales) ; recalcul exact 0,7408 · 0,2077 · 0,8524. Ne pas les recalculer depuis les 4 groupes tracés (écart : le HHI utilise tous les partenaires). « Au-delà de 0,25, un marché est très concentré » est le seuil de l'auteur.
11. **2025\*** : année provisoire (statut CSV), mêmes couleurs, pas de hachure ; ne pas ajouter de motif.
12. **Typographie** : « 92 % » avec espace insécable (U+00A0) avant « % » (la figure d'origine a une espace ordinaire) ; « 0,85 » avec virgule ; « 2016–2025 » avec tiret demi-cadratin ; « t » après les tonnes avec espace fine insécable (U+202F) comme séparateur de milliers.

## 10. Vérifications chiffrées pour un relecteur (DOM final, dernier état)

Attributs `data-*` recommandés : `data-year`, `data-series` (`brazil` | `guatemala` | `algeria` | `others`), `data-value` (part en %, 6 décimales), `data-label`, `data-accent` (`1` pour 2019 et 2024).

| Valeur / texte | Où elle doit apparaître |
| --- | --- |
| 10 barres, 40 segments (+ 2 rectangles orange), 10 étiquettes de barre | marques |
| Brésil (%) 85,42 · 48,53 · 42,83 · 20,28 · 43,96 · 47,57 · 64,19 · 65,75 · 92,23 · 83,21 | `data-value` des segments `brazil`, 2016 → 2025 |
| Guatemala (%) 0 · 5,24 · 4,26 · 29,56 · 12,98 · 20,16 · 28,52 · 7,64 · 1,57 · 10,47 ; Algérie (%) 0 · 24,47 · 41,27 · 9,64 · 21,01 · 21,27 · 7,24 · 8,35 · 0,82 · 0,32 ; autres (%) 14,58 · 21,76 · 11,64 · 40,52 · 22,05 · 11,00 · 0,05 · 18,26 · 5,38 · 6,00 | segments empilés (chaque année : somme = 100) |
| « 85 % » · « 49 % » · « 43 % » · « **20 %** » · « 44 % » · « 48 % » · « 64 % » · « 66 % » · « **92 %** » · « 83 % » | étiquettes blanches gras, centrées dans le segment Brésil (y = part / 2) ; 20 % et 92 % sur fond orange |
| segment Brésil de **2019 et 2024** en `#B9782D`, les 8 autres en `#6E963D` | `fill` ; Guatemala `#AFC49A`, Algérie `#CDBF98`, autres `#DEDACB` ; contour `#F4F2E8` 0,8 pt (1,3 px à l'échelle 1,69) |
| hauteur du segment Brésil 2024 / hauteur du tracé = 0,9223 ; 2019 = 0,2028 | proportions (± 0,5 px) |
| largeur d'une barre / pas entre deux barres = 0,72 | géométrie |
| légende : « Brésil » (gras, `#171717`) · « Guatemala » · « Algérie » · « autres pays » (`#5E5B52`), carrés `#6E963D` · `#AFC49A` · `#CDBF98` · `#DEDACB` | rangée au-dessus du tracé, dans cet ordre |
| libellés x : « 2016 », « 2018 », « 2020 », « 2022 », « 2024 », « 2025* » (et aucun autre) ; graduations y : « 0 », « 20 », « 40 », « 60 », « 80 », « 100 » ; libellé « part des tonnes importées (%) » | axes |
| titre : « Après une diversification, le sucre redevient brésilien à 92 % en 2024 » | titre de la slide |
| KPI du panneau : « 0,85 » ; libellé « indice de concentration HHI en 2024 (1 = un seul fournisseur) » ; puces « Méthode : HHI = somme des carrés des parts ; au-delà de 0,25, un marché est très concentré. » · « Évolution : 0,74 en 2016, 0,21 en 2019 (Brésil, Guatemala, Algérie, Thaïlande…), 0,85 en 2024. » · « Algérie : 13 % des tonnes sur 2016–2025, presque absente en 2024–2025. » | panneau R1 |
| info-bulles | 2019 : Guatemala 29,6 % · Thaïlande 24,8 % · Brésil 20,3 % · HHI 0,21 ; 2024 : Brésil 92,2 % (469 279 t sur 508 802 t) · HHI 0,85 ; 2016 : HHI 0,74 |
| sous-titre / source d'origine (si affichés) | « Répartition des tonnes de sucre importées par pays d'origine, 2016–2025 (%) ; en orange : part du Brésil au plus bas (2019) et au plus haut (2024) » · « UN Comtrade, déclarations de la Mauritanie (HS 0902, 1701), consulté le 16/11/2026 ; parts en tonnes (comparables sur toute la période). HHI calculé par l'auteur. » |

## 11. Écarts et ambiguïtés

* **Aucune slide Canva** : ce graphique n'est pas dans `ATAY.pptx` (`canva: null`) ; sa seule référence visuelle est la version d'origine (`apercu_slides/slide_10.png`). La mise en page du §5 est une proposition R1, pas une mesure.
* **Sous-titre = seule explication de l'orange** : sans lui, 2019 et 2024 en orange ne sont pas expliqués ; le conserver (légende, bandeau ou info-bulle) est une reprise du texte d'origine, pas une invention. Même remarque pour le **HHI** : l'encadré d'origine définit la méthode ; la figure seule ne le montre pas.
* **« Après une diversification, … redevient brésilien »** : cohérent avec la figure (85 % en 2016, 20 % en 2019, 92 % en 2024). Nuances à connaître : 2025\* (provisoire) retombe à 83 % ; les années 2013–2014 (83,5 % et 93,8 %, non tracées) montrent que la domination brésilienne est ancienne ; 2015 n'a pas de quantités par partenaire.
* **Astérisque de 2025** sans note (ni sur la figure ni dans le sous-titre) : une petite note « * 2025 provisoire » lèverait l'ambiguïté (à proposer à l'auteur).
* **Étiquette « 2022 »** : « autres pays » vaut 0,05 % : le haut de la barre 2022 est l'Algérie (sable) ; ce n'est pas une erreur d'empilement.
* **Thaïlande 2019** : citée dans l'encadré d'origine (« Brésil, Guatemala, Algérie, Thaïlande… ») mais absente de la légende de la figure (elle est dans « autres pays » : 24,8 %, 2e fournisseur de 2019 en tonnes) ; l'info-bulle comble le manque sans rien inventer (`others_top`).
* **Séparateurs** : la figure d'origine écrit « 85 % » avec une espace ordinaire ; le fichier de données donne U+00A0 (règle de typographie du deck). Aucune étiquette ne contient de milliers.
* **Figure régénérée** : `g_composition_sucre()` redonne un PNG identique à `figures/f09_fournisseurs_sucre.png` (0 pixel de différence, matplotlib 3.11.2) ; la géométrie du §4 est lue sur cette figure, pas mesurée sur le PNG.
