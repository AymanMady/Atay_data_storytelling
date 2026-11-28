# Spécification du graphique « fournisseurs » (Canva 16) — la carte

> Fichiers liés : `data/fournisseurs.js` (flux, géométrie, projection) · `data/world.js` (fond de carte Natural Earth 110m) ·
> `tools/data/build_fournisseurs.py` (regénère les deux fichiers et rejoue les assertions ; `--strict` : erreur si la figure a dérivé) ·
> figure d'origine `figures/f08_carte_fournisseurs.png`. Tout ce qui est écrit ici a été relu sur les images (figure, image du PPTX,
> rendu `ref-16.png`) ou recalculé ; les nombres viennent de `data/fournisseurs.js`.
> **Contrôle de bout en bout fait pour ce document** : une page D3 écrite à partir de ces seuls deux fichiers (fond, pays, flux, points,
> étiquettes, note) a été rendue à 1 848 × 1 001 px et comparée (1) à `f08_carte_fournisseurs.png` — polygones, flux et points
> superposés (écarts limités au crénelage des bords et aux contours des lettres, dus au moteur de rendu du texte ; les 7 étiquettes noires
> retrouvent leur place à 1–2 px près sur le PNG à 220 dpi, soit ≤ 0,7 pt, avec `x` et `baselines` du fichier de données) — et (2) à l'image Canva
> (même carte, fond compris) : mêmes terres, mêmes couleurs (`#AFC49A` mesuré 175 / 196 / 154), mêmes flux et mêmes étiquettes ;
> (3) posée aux coordonnées de la slide Canva du §5 (image à x 293,25 · y 266,27, 2,3259 px/pt, rognage haut 42,78 pt), elle se superpose à
> `ref-16.png` : flux, points et étiquettes aux mêmes endroits (écart de position ≤ 2,3 px ; le fond de l'image Canva est seulement plus flou).

## 1. Message de la slide

**Titre Canva (exact, `ppt/slides/slide16.xml`)** : « Deux fournisseurs dominent : la Chine pour le thé, le Brésil pour le sucre »
(Vidaloka 53,22 pt = 71 px, noir `#000000`, centré, 2 lignes — « Deux fournisseurs dominent : la Chine pour le » / « thé, le Brésil pour le sucre » —,
interligne 79,5 px, boîte x 198,1 · y 43,35 · 1 523,8 × 158,7 px). La slide Canva ne contient **que** le titre, l'image de la carte et deux feuilles.

Ce que la carte doit faire comprendre : sur **2020–2025** (valeur importée cumulée, déclarations de la Mauritanie), la **Chine fournit 98,1 % du thé**
(130,5 des 133,1 M USD) et le **Brésil 69,3 % du sucre** (1 040,8 des 1 502,9 M USD). Le Guatemala (12,3 %) et l'Algérie (8,3 %) suivent pour le
sucre ; les cinq autres flux de sucre affichés pèsent chacun 3 % ou moins. Tout le reste (16 pays pour le thé, 15 pour le sucre) pèse moins de 2 % et n'est pas dessiné.
L'épaisseur du trait croît avec la **valeur** : `0,8 + 9 × valeur / valeur max` pt, donc **pas strictement proportionnelle** (le décalage de 0,8 pt gonfle
les petits flux) : le sucre du Brésil (1 041 M USD) a une valeur 8,0 fois celle du thé de Chine (131 M USD) mais un trait seulement 5,1 fois plus épais (9,8 contre 1,93 pt).
Titre et figure sont **cohérents** (Chine = 1er fournisseur de thé, Brésil = 1er fournisseur de sucre : `productRank` = 1 pour les deux).

## 2. Images de référence

| Rôle | Chemin | Remarque |
| --- | --- | --- |
| Figure d'origine (vérité du code) | `figures/f08_carte_fournisseurs.png` (+ `.svg`) | 1 848 × 1 001 px, 220 dpi, fond transparent ; code : `src/04_graphiques.py`, fonction `g_carte()` (régénérée à l'identique : **0 pixel de différence**). **Sans fond de carte** : seuls les 9 pays fournisseurs (sauge) et la Mauritanie (orange) sont dessinés |
| Image du PPTX (ce que voit l'auteur) | `tools/reference/charts/canva_slide16_chart_image19.png` | 728 × 343 px, RGBA : **la même figure avec le fond de carte monde** (terres `#DEDACB`, contours clairs), réduite à 728 px de large et rognée en haut. Textes et valeurs identiques à la figure |
| Rendu de la slide Canva | `tools/reference/slides/ref-16.png` | 1 920 × 1 080 px, polices exactes |
| XML de la slide | `tools/reference/pptx_unzipped/ppt/slides/slide16.xml` | position de l'image, du titre et des deux feuilles |
| Version d'origine (21 slides) | `apercu_slides/slide_09.png` | même carte avec fond, plus encadré « 98 % » et source (voir `original` dans le fichier de données) |

## 3. Provenance des données

| Fichier | Colonnes / clés | Usage |
| --- | --- | --- |
| `data_prep/fournisseurs_par_pays.csv` (déclarant 478 = Mauritanie, UN Comtrade, HS 0902 thé et 1701 sucre) | `annee` 2020–2025, `produit`, `pays`, `iso3`, `valeur_usd` ; cumul groupé par (produit, pays, iso3) ; seuil **> 10 M USD** (strict) | valeur de chaque flux, part = valeur / total du produit **tous fournisseurs** |
| `data_prep/resultats.json` | `fournisseurs.{the,sucre}.cumul_2020_2025_musd` et `…_parts_pct`, `fournisseurs.the.cumul_2015_2025_parts_pct`, `facture.{the,sucre}_cumul_2020_2025_musd` | recoupement (assertions) ; chiffres de l'encadré d'origine |
| `src/04_graphiques.py::g_carte` | `pts` (points d'ancrage lon/lat), `lab` (étiquettes, décalages), courbes `arc3`, épaisseurs, `xlim`/`ylim` | géométrie : lue **dans la figure elle-même** (le script rejoue `g_carte` et interroge les objets matplotlib) |
| `data_brut/ne_110m_pays.geojson` | `ADM0_A3`, `NAME_FR` | `data/world.js` (176 pays, Antarctique exclu comme dans `g_carte`) |

Chaîne : CSV → `src/03_analyser.py` → `resultats.json` ; la figure lit directement le CSV. Valeurs en **USD courants, valeur CAF déclarée par la Mauritanie** ;
2025 est **provisoire** (inclus dans le cumul). Les étiquettes arrondissent : `131` = 130,53 ; `1 041` = 1 040,83 ; `69 %` = 69,26 %.

| rang | pays (iso3) | produit | valeur 2020–2025 (M USD) | part du produit | étiquette de la figure (⏎ = saut de ligne) | trait (pt) | rang dans le produit |
| --- | --- | --- | ---: | ---: | --- | ---: | ---: |
| 1 | Brésil (BRA) | sucre | 1 040,830 | 69,26 % | `Brésil — sucre ⏎ 1 041 M USD · 69 %` | 9,800 | 1 |
| 2 | Guatemala (GTM) | sucre | 185,116 | 12,32 % | `Guatemala — sucre ⏎ 185 M USD · 12 %` | 2,401 | 2 |
| 3 | Chine (CHN) | thé | 130,534 | 98,07 % | `Chine — thé ⏎ 131 M USD · 98 %` | 1,929 | 1 |
| 4 | Algérie (DZA) | sucre | 125,186 | 8,33 % | `Algérie 8 %` | 1,882 | 3 |
| 5 | Inde (IND) | sucre | 42,915 | 2,86 % | `Inde 3 %` | 1,171 | 4 |
| 6 | France (FRA) | sucre | 34,609 | 2,30 % | `France 2 %` | 1,099 | 5 |
| 7 | Émirats arabes unis (ARE) | sucre | 32,949 | 2,19 % | `É.A.U. 2 %` | 1,085 | 6 |
| 8 | Nicaragua (NIC) | sucre | 11,809 | 0,79 % | **aucune étiquette** | 0,902 | 7 |
| 9 | Pologne (POL) | sucre | 11,643 | 0,77 % | `Pologne 1 %` | 0,901 | 8 |

Totaux 2020–2025 (dénominateurs des parts) : **thé 133,101 M USD**, **sucre 1 502,860 M USD** (tous fournisseurs). Hors carte (sous 10 M USD chacun) :
thé 16 pays = 2,568 M USD (1,93 %) — Sri Lanka 1,17 ; Sénégal 1,05 ; Kenya 0,12 — ; sucre 15 pays = 17,804 M USD (1,18 %) — Maroc 9,94 (juste sous le seuil) ; Turquie 4,77 ; Jordanie 1,06.
Somme des 8 flux de sucre = 1 485,06 M USD (98,8 %). Les 3 premiers fournisseurs de sucre font **89,90 %** (69,26 + 12,32 + 8,33) : « 90 % » dans l'encadré d'origine, mais **89** si on additionne les entiers affichés (69 + 12 + 8).

### Utilisation de `data/fournisseurs.js` et `data/world.js`

| Clé | Contenu | Usage dans le graphique |
| --- | --- | --- |
| `meta` | `title`, `unit`, `thresholdMusd`, `colors` (tous les hex), `drawOrder`, `variants` (figure sans fond / image Canva avec fond), `alt` (texte alternatif complet), `original` (sous-titre, source, encadré de la version d'origine) | styles, `aria-label`, panneau « détails » facultatif |
| `figure` | `sizePt` 604,8 × 327,6 (= viewBox `0 0 604.8 327.6`, **pt de la figure, y vers le bas**), `axesPt` (cadre cartographique : écrêtage des polygones, flux et points ; **pas** des étiquettes ni de la note), `curves` (comment lire `curve.d`, `curve.rad`, `curve.nominalControl`), `driftCheck` | repère unique de toutes les coordonnées ci-dessous |
| `projection` | `d3` : `scale` 131,3131 et `translate` [282,3174 ; 187,5558] pour `d3.geoEqualEarth()` ; `maxErrorPt` 0,43 ; `frameMeters` (emprise de la figure en EPSG:8857) | `d3.geoPath(d3.geoEqualEarth().scale(s).translate(t))` appliqué aux entités de `world.js` |
| `flows[]` | par flux : `iso3`, `country`, `product` (`tea` / `sugar`), `valueMusd`, `sharePct`, `productRank`, `xy` (point d'origine, **exact**), `curve.d` (chemin SVG exact dessiné par matplotlib, `M … Q …`), `curve.rad` (±0,25), `curve.nominalControl`, `stroke` (`widthPt`, `alpha`, `cap`, `color`), `dot`, `label` (`lines`, `x`, `baselines`, `anchor`, `fontPt`, `weight`, `color`, `offsetPt`, `bboxPt`), `yearlyUsd` (2020 → 2025) | marques, étiquettes, info-bulles |
| `mauritania` | `xy` (point d'arrivée des flux), `color`, `label` « Mauritanie » | polygone orange + étiquette |
| `note` | 2 lignes exactes, ancre, lignes de base | note de pied de carte |
| `totals`, `others` | totaux par produit ; fournisseurs sous le seuil (nombre, valeur, part, 3 plus gros) | info-bulle de la Mauritanie ou du fond de carte |
| `canva` | `title` (boîte, corps, interligne), `picture` (boîte de l'image, `pxPerPt` 2,3259, `cropTopPt` 42,78, `viewBoxPt`) | placement sur la scène 1920 × 1080 |
| `world.features[]` | GeoJSON `Feature` par pays : `id` = code `ADM0_A3` (= `iso3` des flux), `properties.name` (nom français ; « Chine » et non « République populaire de Chine »), géométrie `Polygon` / `MultiPolygon` en [lon, lat], 2 décimales, anneaux extérieurs **horaires** (convention d3-geo) | `d3.geoPath` ; remplissage selon l'`id` : fournisseur / Mauritanie / reste du monde |

Rendu type (SVG dans l'espace `0 0 604.8 327.6`, `x = point.x`, `y = baselines[i]` pour chaque ligne, `text-anchor = anchor`) :
`clipPath` = `axesPt` ; terres `world` ; fournisseurs `#AFC49A` ; Mauritanie `#B9782D` ; `<path d=curve.d>` en `fill:none` ; puis étiquettes ; puis points.
Pour la scène : `x_scène = 293,25 + 2,3259·x_pt` ; `y_scène = 266,27 + 2,3259·(y_pt − 42,78)` (précision ≈ 1,5 px, écart max 2,3 px mesuré sur `ref-16.png` au niveau des 7 points d'origine visibles).

## 4. Inventaire exhaustif de la figure

### 4.1 Cadre

* Toile 8,4 × 4,55 pouces, 220 dpi = 1 848 × 1 001 px, **fond transparent**, mise en page `constrained`. Police d'origine : Liberation Sans ; version web : Work Sans (voir §9).
* **Pas d'axes** (`set_axis_off`), pas de grille, pas de graticule, pas de légende ni de titre dans l'image. Aucune échelle cartographique, aucune flèche.
* Projection **Equal Earth** (EPSG:8857, Greenwich), aspect égal. Emprise : x de −12 200 000 à 15 500 000 m, y de −4 600 000 à 6 900 000 m, soit environ de −127° à +162° de longitude (à l'équateur) et de −37° à +60° de latitude : l'Amérique du Sud est coupée au sud du Brésil, l'Europe du Nord et la Sibérie au nord, le Pacifique à l'est du Japon. Cadre en pt de la figure : x 30,83 → 601,80 · y 45,28 → 282,32.
* Facteur de conversion pour la slide Canva : 1 pt de la figure = **2,3259 px de scène**.

### 4.2 Marques (de l'arrière vers l'avant, ordre réel de matplotlib)

| # | Marque | Description |
| --- | --- | --- |
| 1 | **Terres du monde** (image Canva seulement) | tous les pays sauf les fournisseurs et la Mauritanie ; remplissage `#DEDACB`, contour `#F4F2E8` 0,4 pt (0,9 px de scène). Antarctique absent. Écrêté au cadre |
| 2 | **9 pays fournisseurs** | CHN, BRA, GTM, DZA, IND, FRA, ARE, NIC, POL ; remplissage `#AFC49A` (sauge), contour `#F4F2E8` 0,4 pt. La France est un `MultiPolygon` de 3 morceaux (métropole, Corse, Guyane : tous sauge) ; la Chine de 2 (continent, Hainan) |
| 3 | **Mauritanie** | remplissage `#B9782D` (orange, « le résultat à retenir »), contour `#F4F2E8` 0,4 pt |
| 4 | **9 flux** (courbes) | un trait par fournisseur de l'origine (`pts`) vers la Mauritanie (−10,5 °E ; 20,3 °N) ; **courbe de Bézier quadratique `arc3`**, `rad = +0,25` si l'origine est à l'est de la Mauritanie, `−0,25` sinon (Brésil, Guatemala, Nicaragua : `−0,25` ; les six autres : `+0,25`) ; épaisseur **0,8 + 9 × valeur / valeur max** pt (max = Brésil → 9,80 pt = 22,8 px de scène) ; couleur : thé `#086536` (vert foncé), sucre `#6E963D` (olive) ; **opacité 0,85**, bouts **ronds**, raccourcis de 2 pt à chaque extrémité (déjà pris en compte dans `curve.d`) ; dessinés du plus grand au plus petit |
| 5 | **Étiquettes** | 8 étiquettes de pays + « Mauritanie » (§4.3) ; non écrêtées (« Guatemala — sucre » commence à x = 3 pt, hors du cadre) |
| 6 | **Note de pied** | 2 lignes grises (§4.3) |
| 7 | **9 points d'origine** | disque de rayon plein 2,5 pt + contour 1 pt de la même couleur (rayon visible 3 pt = 7 px), couleur du flux ; **au-dessus** des flux et des étiquettes (zorder 4) |

Le point du Brésil est presque entièrement noyé dans le trait épais (22,8 px de large, diamètre du point 14 px) ; celui du Nicaragua est à 27 px de celui du Guatemala.
Pas de hachure, pas de dégradé, pas d'ombre, pas de marqueur de pays « autres ».

### 4.3 Textes (exacts ; `⏎` = saut de ligne ; espace insécable avant « % », espace fine insécable U+202F dans « 1 041 »)

| texte exact | rôle | position | couleur | corps (pt → px de scène) | graisse | boîte sur la scène Canva (px) |
| --- | --- | --- | --- | --- | --- | --- |
| `Brésil — sucre ⏎ 1 041 M USD · 69 %` | étiquette du flux 1 | centrée sur le point du Brésil, décalée de 26 pt **vers le bas** ; bloc centré verticalement | `#171717` | 10,5 → 24,4 | gras | x 611 → 833 · y 704 → 758 (lignes de base 724,2 et 750,8) |
| `Guatemala — sucre ⏎ 185 M USD · 12 %` | étiquette du flux 2 | alignée à **droite** à 6 pt à gauche du point, 10 pt **au-dessus** | `#171717` | 10,5 → 24,4 | gras | x 299 → 528 · y 458 → 511 (477,8 et 504,3) |
| `Chine — thé ⏎ 131 M USD · 98 %` | étiquette du flux 3 | centrée, 14 pt **au-dessus** du point de la Chine ; **posée sur le pays et sur le flux** | **`#086536`** | 10,5 → 24,4 | gras | x 1 289 → 1 493 · y 346 → 400 (366,1 et 392,7) |
| `Algérie 8 %` | flux 4 | début du texte à 6 pt à droite du point, 8 pt au-dessus | `#171717` | 9,5 → 22,1 | normal | x 977 → 1 089 · y 402 → 423 (418,5) |
| `Inde 3 %` | flux 5 | centrée, 18 pt **sous** le point | `#171717` | 9,5 → 22,1 | normal | x 1 257 → 1 344 · y 501 → 521 (516,6) |
| `France 2 %` | flux 6 | centrée, 8 pt au-dessus du point | `#171717` | 9,5 → 22,1 | normal | x 902 → 1 016 · y 304 → 324 (319,8) |
| `É.A.U. 2 %` | flux 7 | début à 6 pt à droite du point, 12 pt sous le point | `#171717` | 9,5 → 22,1 | normal | x 1 203 → 1 310 · y 473 → 497 (492,3) |
| `Pologne 1 %` | flux 9 | début à 6 pt à droite du point, 6 pt au-dessus | `#171717` | 9,5 → 22,1 | normal | x 1 036 → 1 160 · y 282 → 303 (298,1) |
| `Mauritanie` | étiquette du polygone | début à 8 pt à droite et 24 pt **sous** le point d'arrivée | **`#B9782D`** | 11 → 25,6 | gras | x 922 → 1 050 · y 516 → 540 (535,0) |
| `Épaisseur du trait proportionnelle à la valeur importée 2020–2025 (fournisseurs > 10 M USD)` ⏎ `vert foncé = thé · vert olive = sucre` | note de pied (légende de l'épaisseur et des couleurs) | début à 30 % de la largeur du cadre (x_pt 202,12), la 2e ligne à la base du cadre | `#5E5B52` | 9,5 → 22,1 | normal | x 763 → 1 668 · y 778 → 830 (798,7 et 823,4) |

Aucun autre texte : **pas de valeur sur les flux, pas de nom pour le Nicaragua**, pas de titre, pas de source dans l'image (la source était dans le pied de la slide d'origine : « UN Comtrade, déclarations de la Mauritanie (HS 0902, 1701), consulté le 16/11/2026 ; valeurs cumulées 2020–2025 (période comparable). Fond de carte : Natural Earth. Parts calculées par l'auteur. »).

### 4.4 Ce qui n'existe PAS dans la figure (à ne pas ajouter par défaut)

* Pas de graduation, pas d'échelle de valeurs, pas de légende graphique (la note de pied en tient lieu), pas de flèches, pas de nom d'océan ni de continent.
* **Pas de fond de carte dans le PNG de `figures/`** : il n'existe que dans l'image Canva (voir §11).
* Aucun des autres fournisseurs (< 10 M USD), aucun total, aucune étiquette de valeur pour l'Algérie, l'Inde, la France, les Émirats, la Pologne (pourcentage seulement).
* Le sous-titre, la source et l'encadré « 98 % » de la version d'origine sont **absents de la slide Canva** (texte exact dans `meta.original`).

### 4.5 Éléments conditionnels

Seuil : un pays est affiché si sa valeur cumulée dépasse strictement 10 M USD (le Maroc, 9,94 M USD de sucre, est exclu ; Nicaragua 11,81 et Pologne 11,64 sont retenus). Étiquette détaillée (nom — produit, valeur, part) pour les trois premiers flux (Chine, Brésil, Guatemala) seulement ; les autres n'ont que « nom part % ».

## 5. Mise en page cible sur la slide Canva

* Image : x **293,25** · y **266,27** · largeur **1 406,73** · hauteur **563,07** px de scène (EMU 2 793 245 / 2 536 216 / 13 399 090 / 5 363 232). L'image (728 × 343) est affichée avec un dépassement de 17,709 % en bas (`fillRect b = −17 709`) : on n'en voit que les 84,95 % supérieurs ; le bas est vide.
* Partie visible de la figure : de y = 42,78 pt à 284,86 pt (cadre cartographique complet + 2,5 pt de marge en haut et en bas) ; largeur entière (0 → 604,8 pt).
* **Cadre cartographique sur la scène** : x **365,0 → 1 693,0** · y **272,1 → 823,4** (1 328,0 × 551,3 px). Point d'arrivée des flux (Mauritanie) : **(903 ; 479)**.
* Points d'origine (scène) : Brésil (722 ; 670) · Guatemala (542 ; 508) · Nicaragua (564 ; 524) · Chine (1 391 ; 405) · Algérie (963 ; 431) · Inde (1 300 ; 469) · France (959 ; 333) · Émirats (1 189 ; 457) · Pologne (1 022 ; 306).
* Courbes (scène, départ · contrôle · arrivée) : Brésil (724,666) (766,531) (899,481) ; Guatemala (546,506) (716,405) (899,477) ; Chine (1386,404) (1129,322) (907,476) ; Inde (1296,467) (1099,377) (907,477).
* Titre : boîte x 198,1 · y 43,35 ; feuilles décoratives en bas à gauche (boîte avant rotation de 23,65° : x −93 → 248, y 771 → 1 218) et à droite (x 1 674 → 1 790, y 552 → 704), sous l'image dans l'ordre d'empilement.
* La carte laisse **vide** toute la zone y > 830 (≈ 250 px) : le graphique peut y gagner de la hauteur si l'auteur le souhaite, mais l'état de repos doit rester celui de la slide Canva.

## 6. Étapes narratives proposées (`steps: 3`, 4 états)

| État | Ce qui est visible (cumulatif) | Mouvement suggéré | Pourquoi |
| --- | --- | --- | --- |
| **0** (entrée) | fond de carte (variante Canva), 9 pays fournisseurs en sauge, Mauritanie en orange avec « Mauritanie » ; note de pied ; **aucun flux** | terres qui apparaissent en fondu (900 ms), Mauritanie qui « pulse » une fois | on pose la destination et les pays dont on va parler |
| **1** | + flux du **thé** : Chine → Mauritanie (vert foncé, 1,9 pt) et son point ; étiquette `Chine — thé ⏎ 131 M USD · 98 %` | la courbe se trace de la Chine vers la Mauritanie (`stroke-dasharray`, 1 100 ms) ; compteurs 0 → 131 et 0 → 98 | première moitié du titre : « la Chine pour le thé » |
| **2** | + flux du **sucre du Brésil** (olive, 9,8 pt) et son étiquette `Brésil — sucre ⏎ 1 041 M USD · 69 %` | le trait épais se trace en grossissant (largeur 0 → 9,8 pt) ; compteurs 0 → 1 041 et 0 → 69 | seconde moitié du titre : « le Brésil pour le sucre » ; on voit l'écart d'épaisseur |
| **3** (final = figure) | + les 7 autres flux de sucre, du plus grand au plus petit (Guatemala, Algérie, Inde, France, É.A.U., Nicaragua, Pologne) avec leurs points et étiquettes | cascade de 120 ms, chaque courbe se trace en 700 ms ; le Guatemala (étiquette détaillée) en premier | on lit ensuite la longue traîne : après le Brésil (69 %), aucun fournisseur de sucre ne dépasse 12,3 % (Guatemala) |

Variante à 2 étapes (3 états) : fusionner les états 2 et 3. `final()` et `?print` = dernier état (tous les flux). Les états doivent être **réversibles** : retirer un flux = le « détracer » vers l'origine.

## 7. Contenu d'info-bulle recommandé (survol ou focus d'un flux, d'un point, d'une étiquette ou du pays)

```
Brésil — sucre                                     (pastille couleur du flux)
1 040,8 M USD cumulés sur 2020–2025               (kit.fr(valueMusd, 1) ; la figure arrondit à « 1 041 »)
69,3 % du sucre importé                            (kit.fr(sharePct, 1))
1er fournisseur de sucre                           (productRank : « 1er », « 2e », « 3e »…)
2020 72,5 · 2021 76,0 · 2022 191,2 · 2023 195,9 · 2024 303,6 · 2025* 201,7   (M USD, yearlyUsd ; 0 → « — »)
```

* Thé : « 98,1 % du thé importé — mais le thé ne pèse que 133,1 M USD contre 1 502,9 M USD pour le sucre » (évite de croire que le trait fin de la Chine est un flux négligeable).
* Mauritanie : « Importé 2020–2025 : thé 133,1 M USD · sucre 1 502,9 M USD (valeur CAF déclarée) ; les 9 flux dessinés couvrent 98,1 % du thé et 98,8 % du sucre ».
* Terre sans flux (fond de carte) : pas d'info-bulle, ou « Autres fournisseurs : thé 16 pays, 2,6 M USD (1,9 %) ; sucre 15 pays, 17,8 M USD (1,2 %) — chacun sous 10 M USD » (champ `others`).
* Le nom complet « Émirats arabes unis » s'écrit dans l'info-bulle (l'étiquette garde « É.A.U. »). Format : `kit.fr`, « M USD », pourcentages calculés depuis `valueUsd` (jamais depuis des arrondis).

## 8. Interactions recommandées

1. **Survol / focus d'un flux, d'un point ou d'une étiquette** : le flux et son pays passent à 100 %, tout le reste à 25 % d'opacité ; info-bulle du §7. Le survol d'un pays sauge (polygone) fait la même chose.
2. **Légende cliquable** (les mots « thé » et « sucre » de la note de pied, ou deux pastilles ajoutées) : isole le thé ou le sucre (l'autre à 15 %) ; second clic = retour. Les couleurs de la note (vert foncé / olive) sont celles des flux.
3. **Survol de la Mauritanie** : fait « respirer » tous les flux et affiche les totaux (§7).
4. **Clavier** : la carte est un groupe focusable (`role="img"` + `aria-label` = `meta.alt`) ; chaque flux a `tabindex="0"` et un `aria-label` (« Brésil, sucre : 1 041 millions de dollars, 69 % du sucre importé ») ; ← / → passe d'un flux au suivant dans l'ordre décroissant de valeur ; Échap quitte.
5. **Zoom léger** (facultatif) : double-clic sur l'Amérique ou l'Asie recadre la projection ; ne jamais changer l'état de repos.

## 9. Pièges de fidélité

1. **Fond de carte** : la figure `f08` n'en a pas, l'image Canva oui. Reproduire la slide Canva = **avec** fond (`#DEDACB`, contour `#F4F2E8`). Les 9 pays sauge et la Mauritanie orange sont identiques dans les deux versions.
2. **Parts = parts du total du produit** (tous fournisseurs), pas des 9 flux affichés : Chine 98,07 % (≈ 98), Brésil 69,26 % (≈ 69). Les 7 pourcentages de sucre affichés (69, 12, 8, 3, 2, 2, 1) font 97 : il manque le Nicaragua (0,8 %, sans étiquette) et 1,2 % de petits fournisseurs non dessinés.
3. **Arrondis qui piègent** : 130,53 → `131` (et pas `130,5`) ; 0,77 % → `1 %` ; 2,86 % → `3 %` ; 2,19 % → `2 %` ; « 3 pays = 90 % » (exact 89,90) alors que 69 + 12 + 8 = 89.
4. **Chine = thé, tous les autres = sucre** : l'étiquette de la Chine est la seule en vert foncé `#086536` ; les autres étiquettes sont noires `#171717` (pas olive). « Mauritanie » est orange `#B9782D`, gras, **sous** le point d'arrivée (décalage 24 pt vers le bas), pas dans le polygone.
5. **Épaisseur = 0,8 + 9 × valeur / valeur max (pt), thé et sucre sur la même échelle** : le trait de la Chine est fin (1,93 pt = 4,5 px) parce que le thé pèse 11 fois moins que le sucre (133,1 contre 1 502,9 M USD), pas parce que la Chine compte peu. Ne pas normaliser le thé séparément, et **ne pas corriger l'offset de 0,8 pt** (la note de pied dit « proportionnelle », la formule du code a un décalage : on suit la figure, on le signale ici).
6. **Courbes** : `rad` = **+0,25** pour les origines à l'est de la Mauritanie, **−0,25** pour celles à l'ouest ; utiliser `curve.d` (chemin exact, extrémités raccourcies de 2 pt) ou la formule `milieu + (−rad·dy, +rad·dx)` en pt (y vers le bas) avec `curve.nominalControl` ; bouts ronds, opacité 0,85 ; les flux se **superposent** près de la Mauritanie (c'est voulu, la superposition est dans la figure).
7. **Points au-dessus de tout** (zorder 4), étiquettes au-dessus des flux. L'étiquette de la Chine chevauche le pays et le flux : ajouter un halo clair (`paint-order: stroke`, contour blanc 4 px à 85 %) améliore la lecture sans changer le texte.
8. **Largeurs en Work Sans** (corps de la figure, 2,3259 px/pt ; Liberation entre parenthèses) : « Guatemala — sucre » 235,5 px (227,9) ; « Mauritanie » 136,6 (127,9) ; « Algérie 8 % » 121,0 (112,9) ; « France 2 % » 119,4 (112,9) ; « 1 041 M USD · 69 % » 222,8 (221,9) ; **la 1re ligne de la note 1 003,5 px (908,8, × 1,10)** : à x = 763 elle finirait à 1 766 et **dépasserait le cadre de la carte (1 693) de 73 px** → l'aligner à droite sur x ≈ 1 668 (ancre `end`) ou la réduire à 21 px. Vérifier les paires serrées : `France 2 %` (finit à x ≈ 1 019) / `Pologne 1 %` (commence à 1 036, 22 px plus haut) ; `É.A.U. 2 %` (base 492,3) / `Inde 3 %` (base 516,6, soit 24,3 px d'écart seulement, et les deux se chevauchent horizontalement entre x 1 253 et 1 311) ; `Chine — thé` / flux de la Chine.
9. **Tailles minimales du kit** : annotations ≥ 24 px, étiquettes fortes ≥ 26 px. Dans la figure, les 5 petites étiquettes font 22,1 px (9,5 pt) et les 3 fortes 24,4 px : passer à 24 px / 26 px **déplace les collisions du point 8** ; si l'auteur veut garder la mise en page de la slide Canva, garder 22,1 / 24,4 (écarts documentés).
10. **Antimeridien et Guyane** : les polygones de `world.js` sont des anneaux horaires pour d3 ; ne jamais les inverser. La France compte 3 morceaux (la Guyane est sauge) mais **l'ancre du flux est la France métropolitaine** (2,4 °E ; 46,6 °N).
11. **Noms** : « Chine » (pas « République populaire de Chine »), « É.A.U. » sur la carte, « Émirats arabes unis » dans l'info-bulle ; « Jordan » dans le CSV est traduit « Jordanie » dans `others`.
12. **Tirets** : « — » (tiret cadratin) dans « Chine — thé », « Brésil — sucre », « Guatemala — sucre » ; « · » (point médian) entre « M USD » et le pourcentage ; « 2020–2025 » avec tiret demi-cadratin.

## 10. Vérifications chiffrées pour un relecteur (DOM final, dernier état)

Attributs `data-*` recommandés : `data-iso3`, `data-product` (`tea` | `sugar`), `data-value` (valeur brute en M USD, 6 décimales), `data-share` (part en %, 3 décimales), `data-width` (pt).

| Valeur / texte | Où elle doit apparaître |
| --- | --- |
| 9 flux (`path`) et 9 points (`circle`) ; 1 flux `tea` (CHN), 8 flux `sugar` | marques |
| valeurs (M USD) 1 040,830 · 185,116 · 130,534 · 125,186 · 42,915 · 34,609 · 32,949 · 11,809 · 11,643 | `data-value` des flux BRA, GTM, CHN, DZA, IND, FRA, ARE, NIC, POL |
| parts (%) 69,26 · 12,32 · 98,07 · 8,33 · 2,86 · 2,30 · 2,19 · 0,79 · 0,77 | `data-share` |
| épaisseurs (pt) 9,80 · 2,40 · 1,93 · 1,88 · 1,17 · 1,10 · 1,09 · 0,90 · 0,90 ; sur la scène Canva 22,8 · 5,6 · 4,5 · 4,4 · 2,7 · 2,6 · 2,5 · 2,1 · 2,1 px | `stroke-width` (× 2,3259 si l'espace est celui de la scène) |
| `Brésil — sucre` / `1 041 M USD · 69 %` | étiquette 1, gras, `#171717`, centrée sur x ≈ 722 (scène), lignes de base ≈ 724 et 751 |
| `Guatemala — sucre` / `185 M USD · 12 %` | étiquette 2, gras, `#171717`, alignée à droite sur x ≈ 528 |
| `Chine — thé` / `131 M USD · 98 %` | étiquette 3, gras, **`#086536`**, centrée sur x ≈ 1 391 |
| `Algérie 8 %` · `Inde 3 %` · `France 2 %` · `É.A.U. 2 %` · `Pologne 1 %` | 5 étiquettes normales 22,1 px `#171717` ; **aucune** pour le Nicaragua |
| `Mauritanie` | gras, `#B9782D`, 25,6 px, à droite et sous le point (903 ; 479) |
| note : `Épaisseur du trait proportionnelle à la valeur importée 2020–2025 (fournisseurs > 10 M USD)` / `vert foncé = thé · vert olive = sucre` | 2 lignes, `#5E5B52`, 22,1 px, sous la carte |
| couleurs : flux thé `#086536`, sucre `#6E963D` ; pays sauge `#AFC49A` ; Mauritanie `#B9782D` ; terres `#DEDACB` ; contours `#F4F2E8` | `fill` / `stroke` des marques |
| opacité 0,85 et bouts ronds sur les flux ; points r = 3 pt (rayon plein 2,5 + contour 1) | attributs des marques |
| titre : « Deux fournisseurs dominent : la Chine pour le thé, le Brésil pour le sucre » | titre de la slide (2 lignes : coupure après « pour le ») |
| positions (± 3 px sur la scène Canva) | point du Brésil (722 ; 670) · de la Chine (1 391 ; 405) · du Guatemala (542 ; 508) · arrivée (903 ; 479) · sommet de l'étiquette « Chine » y ≈ 346 |
| cadre cartographique (± 2 px) | x 365 → 1 693 · y 272 → 823 |
| info-bulles | thé 133,1 et sucre 1 502,9 M USD (totaux) ; Chine 98,1 % ; Brésil 69,3 % ; Guatemala 12,3 % ; Algérie 8,3 % |
| si le panneau « détails » est affiché | encadré d'origine : « 98 % » (98,2 % sur 2015–2025) · « 3 pays = 90 % de la facture » · « la Chine est le premier fournisseur chaque année depuis 2013 » |

## 11. Écarts et ambiguïtés

* **Deux cartes différentes** : le code actuel de `g_carte` (et donc `figures/f08_carte_fournisseurs.png`) ne dessine **pas** le fond de carte ; l'image Canva (`canva_slide16_chart_image19.png`) et la version d'origine (`apercu_slides/slide_09.png`) l'ont (couleur `#DEDACB` mesurée à 221-222 / 218 / 203 ; contour `#F4F2E8`). La figure a donc probablement été régénérée après la création de l'image Canva (fichier PNG du 25/11 à 14:39 contre 13:31 pour les autres figures ; hypothèse, aucune trace du changement dans le dépôt). Le script ne peut pas reconstruire ce fond depuis le code ; `data/world.js` le fournit, avec le même style, et le rendu D3 est identique à l'image Canva (comparaison faite). **Recommandation : suivre la slide Canva (avec fond).**
* **Résolution** : l'image Canva ne fait que 728 px de large, agrandie ×1,93 sur la slide : texte et traits sont flous ; la version web (vectorielle) sera plus nette sans rien changer au contenu.
* **Sous-titre, source et encadré** de la slide d'origine absents de la slide Canva (décision de l'auteur) : texte dans `meta.original` ; à n'afficher que sur demande (bouton « Détails »), jamais dans l'état final de repos. Ce sont aussi les seules sources écrites de « Chine premier fournisseur chaque année depuis 2013 » (vérifié : `premier_par_an` de `resultats.json` = Chine de 2013 à 2025) et de « moins de 2 % pour tous les autres pays sur 2015–2025 » (100 − 98,2 = 1,8 %).
* **Périodes différentes pour un même « 98 % »** : la carte donne 98,07 % (2020–2025), l'encadré d'origine 98,2 % (2015–2025) ; les deux s'arrondissent à 98 %. Pour le sucre, Brésil = 69,3 % (2020–2025) mais 67,0 % sur 2015–2025 et 59,2 % en tonnes sur 2016–2025 : **ne pas mélanger** ces trois chiffres.
* **2025 provisoire** compris dans le cumul sans astérisque ni mention sur la carte ; une petite note « 2025 provisoire » lèverait l'ambiguïté sans rien inventer (à proposer à l'auteur, pas à imposer).
* **Valeurs CAF déclarées par la Mauritanie** (importations) : à ne pas confondre avec les exportations déclarées par les partenaires (miroir, voir la slide « miroir », écarts importants pour la Chine).
* **« Deux fournisseurs dominent »** : vrai en parts (98 % du thé, 69 % du sucre). À savoir en cas de question : le Guatemala, 2e fournisseur de sucre (185 M USD), pèse à lui seul plus en valeur que toute la facture de thé chinois (131 M USD) ; l'encadré d'origine assume d'ailleurs « 3 pays = 90 % de la facture » de sucre. Rien à corriger.
* **Figure régénérée** : `g_carte()` redonne un PNG identique à `figures/f08_carte_fournisseurs.png` (0 pixel de différence, matplotlib 3.11.2). Les positions de la slide Canva viennent d'un recalage sur `ref-16.png` (écart max 2,3 px sur 7 points).
