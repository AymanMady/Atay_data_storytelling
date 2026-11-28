# sucre-importations — Canva 14 — courbe des importations de sucre « en dents de scie »

Spécification pour l'auteur de la slide (reconstruction D3) **et** pour le relecteur indépendant.
Données prêtes à l'emploi : `data/sucre-importations.js` → `const D = ctx.data['sucre-importations']` (généré par `tools/data/build_sucre-importations.py`, qui se termine par des assertions : `resultats.json`, journal de nettoyage, titre et étiquettes du Canva, étiquettes de la figure d'origine, lecture des points sur l'image du PPTX).

**Règle d'or, particulière à cette slide : la vérité visuelle est l'image du PPTX (Canva 14), pas la figure `fc2`.**
Comme pour `the-importations`, l'auteur a redessiné le graphique dans Canva : titre, étiquettes (tonnes exactes + variations en %), traitement de 2015 (anneau et pointillé « estimation FAOSTAT »), moyennes triennales ont changé ou disparu par rapport à `fc2_courbe_importations_sucre.png`. `fc2` reste la source de la logique de tracé et des informations absentes du Canva (§5).

## 1. Message de la slide

* **Titre Canva exact** (`ppt/slides/slide14.xml`, Vidaloka 53,22 pt = 71 px, noir `#000000`, aligné à gauche, interligne 59,61 pt = 79,5 px, 2 lignes — coupure après « scie, ») :
  **« Sucre : des importations en dents de scie, record de 509 000 tonnes en 2024 »**
  (espaces ordinaires, y compris dans « 509 000 » : en HTML, utiliser une espace insécable pour que le nombre ne se coupe pas, rendu identique). Dans `D.meta.title`. Boîte : x 272,8 · y 113,0 · 1 336,0 × 158,7 px.
* Ce que le graphique doit faire comprendre, en deux messages :
  1. **« en dents de scie »** : sur les 10 variations annuelles 2016 → 2025 (−30,0 % · +73,4 % · −22,6 % · +27,7 % · −12,0 % · −24,2 % · +43,5 % · −16,0 % · +34,1 % · −10,7 %, la première étant calculée contre l'estimation 2015), le sens **s'inverse 8 fois sur 9 possibles** ; le Canva n'étiquette que quatre mouvements (+73 %, −23 %, −24 %, +44 %) ;
  2. **« record de 509 000 tonnes en 2024 »** : 508 801,7 t, arrondi au millier dans le titre (« 509 000 ») et affiché **« 508 802 t »** sur le graphique (étiquette orange, point orange). C'est le chiffre à retenir (seule couleur d'accent). 2025\* (454 498 t, **provisoire**) est en retrait de −10,7 %.
* Le point **2015** (393 055 t) n'est **pas une valeur UN Comtrade** : c'est une **estimation FAOSTAT** (voir §3), signalée sur le Canva par un anneau clair et un trait pointillé clair. Le titre n'en parle pas ; le graphique le dit (« estimation FAOSTAT »).
* Pas de sous-titre, de source, de légende ni d'encadré sur Canva 14 : le titre, le graphique, la feuille (haut gauche) et le bloc olive (haut droite). Les zones de texte blanches « Lorem ipsum… » et « 02 » placées au bas de la slide Canva sont des **restes du modèle** (texte blanc sur fond blanc) : ne pas les reproduire.
* Durée prévue : 15 s (`data/notes.js`). Phrase de transition (script oral d'origine) : « Si les volumes montent, est-ce que chacun de nous consomme plus ? ».

## 2. Images de référence (chemins relatifs à la racine du projet `atay-datastory/`)

| Rôle | Fichier |
| --- | --- |
| **Graphique Canva 14** (1784 × 736 px, RGBA, fond transparent) | `presentation_web/tools/reference/charts/canva_slide14_chart_image18.png` |
| Rendu Canva 1920 × 1080 (polices exactes) | `presentation_web/tools/reference/slides/ref-14.png` |
| Figure d'origine (autre mise en forme ; 2420 × 1364 px, 220 dpi, fond transparent) | `figures/fc2_courbe_importations_sucre.png` et `.svg` ; code : `src/04_graphiques.py`, `_courbe_importations` + `g_courbes_importations` (avec `note_2015`) |
| XML de la slide | `presentation_web/tools/reference/pptx_unzipped/ppt/slides/slide14.xml` |

## 3. Provenance des données

| Donnée | Source exacte |
| --- | --- |
| sucre : tonnes importées par an, 2016–2025 | `data_prep/commerce_annuel.csv`, `produit == 'sucre'`, colonne `quantite_t` (UN Comtrade, déclarations de la Mauritanie, SH 1701 « sucre de canne ou de betterave », consulté le 16/11/2026) ; `source_quantite` = « UN Comtrade (déclaration MRT) » |
| **sucre 2015 : 393 055,48 t = estimation FAOSTAT** | même fichier : `source_quantite` = « FAOSTAT TCL (flags X) » ; construite par `src/02_preparer.py` (l. 93–102) : FAOSTAT TCL « Import quantity » 2015, produits **162 (sucre brut) + 164 (sucre raffiné)** |
| pourquoi une estimation | UN Comtrade 2015 : poids net **0** et unité de quantité **−1** (« non renseignée ») pour le sucre importé (`data_brut/comtrade/mrt_world_2015.json`, enregistrement `cmdCode 1701`, `flowCode M`, `primaryValue` 29 290 825 USD) : valeur manquante, **pas un vrai zéro** (`data_prep/journal_nettoyage.csv`, « UN Comtrade sucre 2015 ») |
| recoupement de l'estimation | déclarations **miroirs** des partenaires (`data_brut/comtrade/miroir_2015.json`, 10 lignes SH 1701) : **393 050,16 t** (Brésil 345 355 t, Guatemala 47 150 t…), soit 5 t d'écart (0,001 %) ; colonne `miroir_quantite_t` du CSV |
| prix unitaire 2015 non calculé | valeur Comtrade 29,3 M USD ÷ 393 055 t ≈ **75 USD/t** : incohérent ; le journal de nettoyage le dit (la valeur miroir 142,0 M USD donne ≈ 361 USD/t, ordre de grandeur plausible) |
| variation annuelle (étiquettes +73 %, −23 %, −24 %, +44 %) | colonne `var_quantite_pct_calc` ; `resultats.json → variations_annuelles_quantite.sucre` (arrondies à 0,1 % : 73,4 · −22,6 · −24,2 · **43,5**) |
| minimum 275 240 t (2016) et maximum 508 802 t (2024) | `resultats.json → descriptif_volumes_2015_2025.sucre` |
| statut 2025 | `statut_annee` = « provisoire (publication récente, révisable) » ; 2015–2024 « définitif » |
| moyennes sur 3 ans (figure d'origine, absentes du Canva) | `resultats.json → croissance_volumes.sucre` : 381 822 t (2015–17), 447 559 t (2023–25), +17,2 % |
| titre | `ppt/slides/slide14.xml` (Vidaloka) |

Remarques sur la provenance de 2015 :
* le fichier FAOSTAT TCL lui-même (`…/MauriData/data/trade/faostat-trade-crops-livestock/faostat_tcl_mauritania.csv`, hors du dépôt) **n'a pas pu être relu** ici : la valeur 393 055,48 t est retrouvée dans `commerce_annuel.csv`, dans le journal de nettoyage (« 393,055 ») et — à 5 t près — dans les déclarations miroirs brutes (recalculées pour ce document : 393 050,16 t) ;
* le journal de nettoyage précise que, pour les autres années, FAOSTAT TCL reprend les déclarations Comtrade de la Mauritanie : le recoupement FAOSTAT ↔ Comtrade n'est **pas** indépendant ; celui avec les miroirs est cohérent mais l'origine exacte du chiffre FAOSTAT 2015 n'est pas documentée dans les fichiers.

Clés de `D` : `meta` (id, `canva: 14`, titre, `steps: 1`, `states`, unité, année provisoire, `series.sugar`, **`estimate2015`** (`tonnes`, `source`, `method`, `why`, `comtrade2015`, `mirrorTonnes2015`, `unitPriceNotComputed`), `axis.y` : 0, 600 000, pas 100 000, `ticks`, `tickLabels` français ; `axis.x.tickLabels` (« 2025* »), `colors`, `style`, `canvaImage[]`) ·
`years` · `sugar[]` (`year`, `tonnes`, **`label`** = « 477 171 t » prêt pour l'info-bulle, `varPct`, **`varLabel`** = « +73,4 % » à 1 décimale — `null` en 2015 —, `provisional`, **`estimated`**, `qtySource`, `varUsesEstimate`, `mark` = `ring-estimate` | `dot` | `dot-record` | `ring-provisional`) ·
`segments[]` (3 tracés : `estimate` sauge pointillé 2015→2016, `solid` olive 2016→2024, `provisional` olive pointillé 2024→2025) ·
`annotations[]` (`id`, `year`, `step` 0 ou 1, `kind`, `placement`, `lines[]` = `{text, role, weight, color}` : **textes exacts du Canva** ; `exactText` quand l'arrondi exact diffère) ·
`facts` (min, max + « 509 000 », dernière valeur, années étiquetées, **`doubleRounding`**) · `originalFigure` (titre, sous-titre, source, étiquettes en kt, moyennes de `fc2` : absents du Canva).

## 4. Inventaire exhaustif (Canva 14, vérité visuelle)

### 4.1 Cadre et axes

* Image du PPTX : 1784 × 736 px posée à (235,1 ; 322,5), taille 1 439,2 × 593,1 (échelle 0,8067), **non rognée**. Aucun titre de graphique, aucune légende, aucune source. Fond transparent.
* **Axe Y** : linéaire, **à zéro**, **0 à 600 000 t**, 7 graduations **0 · 100 000 · 200 000 · 300 000 · 400 000 · 500 000 · 600 000** (séparateur français) ; libellés alignés à droite (fin à x ≈ 364), 24 px, gris `#6B6B63` mesuré (jeton `#5E5B52`) ; ni trait vertical, ni repère ; pas de titre d'axe (l'unité « t » est dans les étiquettes).
* **Axe X** : une graduation par année centrée dans 11 bandes égales ; libellés **2015, 2016, …, 2024, 2025\***, 24 px, même gris ; ligne de base = ligne de grille 0.
* **Grille** : horizontale seulement, à chaque graduation (0 compris), sauge `#AFC49A` (aspect `#C7D6B7`), ≈ 1,5 px, sous la courbe.
* Police : l'image utilise un gras géométrique (valeurs) et une humaniste (graduations, légendes) ; **police du deck : Work Sans**.

### 4.2 Marques

| Marque | Description |
| --- | --- |
| **Segment 2015 → 2016** (`style: "estimate"`) | **pointillé sauge** `#AFC49A`, 6 px, motif **27 / 10 px** (`dash`) ; part du **centre de l'anneau 2015** vers le disque 2016 |
| **Marque 2015** (`mark: "ring-estimate"`) | **anneau creux** Ø 18 px, contour **sauge `#AFC49A` 3 px**, intérieur blanc |
| **Courbe 2016 → 2024** (`style: "solid"`) | polyligne **trait plein 6 px, olive `#6E963D`**, joints arrondis ; **disques pleins Ø 19 px** `#6E963D` en 2016, 2017, …, 2023 (8 disques) |
| **Marque 2024** (`mark: "dot-record"`) | **disque plein orange `#B9782D`, Ø 24 px** (plus gros que les autres) |
| **Segment 2024 → 2025** (`style: "provisional"`) | **pointillé olive** `#6E963D`, 6 px, motif **27 / 10 px** |
| **Marque 2025** (`mark: "ring-provisional"`) | **anneau creux** Ø 18 px, contour **olive `#6E963D` 3 px**, intérieur blanc |

Deux statuts sont donc codés par le **pointillé** : *estimation* (sauge, 2015) et *provisoire* (olive, 2025). Aucune hachure, aucune bande, aucun marqueur d'extrême pour le minimum (disque olive ordinaire).

### 4.3 Étiquettes (textes **exacts** ; `U+202F` milliers, `U+00A0` avant « t » et « % », `U+2212` pour le moins)

| Texte exact | Ancre (donnée) | Côté | Couleur / graisse | Taille |
| --- | --- | --- | --- | --- |
| `393 055 t` puis, ligne dessous, `estimation FAOSTAT` | 2015 (anneau, 393 055,48 t) | **au-dessus** | « 393 055 t » : gris `#5E5B52` (mesuré `#6E6E66`) **gras** · « estimation FAOSTAT » : gris normal | 27 / 24 px |
| `275 240 t` puis `minimum` | 2016 (275 240,47 t) | **sous** | « 275 240 t » : `#6E963D` **gras** · « minimum » : gris normal | 27 / 24 px |
| `+73 %` | 2017 | au-dessus | `#6E963D` gras | 27 px |
| `−23 %` | 2018 | sous | `#6E963D` gras | 27 px |
| `−24 %` | 2021 | sous | `#6E963D` gras | 27 px |
| `+44 %` | 2022 | au-dessus | `#6E963D` gras (voir §10, point 1 : arrondi) | 27 px |
| `508 802 t` puis `maximum` | 2024 (508 801,7 t) | **au-dessus** | « 508 802 t » : **orange `#B9782D` gras** · « maximum » : gris normal | 27 / 24 px |
| `454 498 t` | 2025\* (454 498,5 t) | **sous** | `#6E963D` gras | 27 px |

Décalages mesurés sur `ref-14.png` (px de scène, centre du texte par rapport au centre de la marque) : **une ligne au-dessus −27 · une ligne dessous +24 · deux lignes au-dessus −51 puis −23 · deux lignes dessous +23 puis +51** (`D.meta.style.labelOffsetPx`) ; étiquettes centrées sur l'année.

Règle des quatre étiquettes de variation : **les deux plus fortes hausses** (2017 : +73,4 % ; 2022 : +43,5 %) et **les deux plus fortes baisses hors 2016** (2021 : −24,2 % ; 2018 : −22,6 %). La variation de 2016 (−30,0 % : c'est la plus forte baisse de `resultats.json`) **n'est pas étiquetée** : elle est calculée contre l'estimation 2015. Les autres variations (+27,7 % 2019 · −12,0 % 2020 · −16,0 % 2023 · +34,1 % 2024 · −10,7 % 2025) ne sont pas étiquetées.

### 4.4 Couleurs et styles

| Élément | Couleur / style |
| --- | --- |
| Courbe, disques, étiquettes de variation et de valeurs (2016, 2025) | olive `#6E963D` |
| **Accent unique** : disque 2024, « 508 802 t » | `#B9782D` |
| Estimation 2015 : anneau et pointillé | sauge `#AFC49A` |
| Légendes (« minimum », « maximum », « estimation FAOSTAT »), « 393 055 t », graduations | gris `#5E5B52` (mesuré `#6B6B63`) |
| Grille | sauge `#AFC49A` fin |
| Intérieur des anneaux | blanc |

### 4.5 Ce que le Canva ne contient PAS (à ne pas afficher à l'état de repos)

Pas de valeurs en milliers de tonnes (« 477 », « 369 »… de `fc2`) ; pas de « 393 (FAOSTAT) » ; pas de bandes ni de « moyenne 2015–17 : 382 » / « 2023–25 : 448 » ; pas d'étiquette sur 2019, 2020, 2023 ; pas de variation sur 2016 ni 2024 ni 2025 ; pas de ligne de source ni de note « 2025 provisoire » ; pas de légende (la signification des pointillés est portée par l'étiquette « estimation FAOSTAT » et par l'astérisque).

### 4.6 Éléments conditionnels

* **« 2025\* »** : l'astérisque renvoie à une note qui n'existe pas sur Canva (« \* 2025 provisoire (pointillé) » est dans la source de `fc2`). Une note « \* 2025 provisoire (publication récente, révisable) » (`D.meta.provisionalNote`) lèverait l'ambiguïté.
* Le pointillé sauge de 2015 est expliqué **uniquement** par « estimation FAOSTAT » : une note « 2015 : quantité FAOSTAT (non renseignée dans Comtrade) » est dans la source de `fc2` (information d'origine, rien d'inventé).

## 5. Figure d'origine `fc2` ≠ Canva 14 (mesuré)

| Point | `fc2` (figure d'origine) | Canva 14 | Recommandation |
| --- | --- | --- | --- |
| Titre | « Les importations de sucre oscillent fortement, de 275 000 à 509 000 t par an » (dans l'image) | « Sucre : des importations en dents de scie, record de 509 000 tonnes en 2024 » | titre **Canva** |
| Étiquettes | kt, une par année : « 393 (FAOSTAT) », « 275 », « 477 », « 369 », « 472 », « 415 », « 315 », « 452 », « 379 », « 509 », « 454 » | **tonnes exactes** sur 4 points + **variations** sur 4 points | étiquettes **Canva** ; les 11 valeurs seulement dans l'info-bulle (en tonnes) |
| 2015 | disque plein, trait plein vers 2016, étiquette « 393 (FAOSTAT) » (olive) | **anneau sauge + pointillé sauge + « 393 055 t / estimation FAOSTAT »** | **Canva** (le Canva a ajouté la convention visuelle de l'estimation) |
| Minimum 2016 | disque beige `#E9D3B5` cerclé orange, « 275 » **orange gras**, « minimum » orange | disque **olive** ordinaire, « 275 240 t » olive gras, « minimum » gris | **Canva** |
| Maximum 2024 | disque orange (s = 120 pt²), « 509 » orange gras, « maximum » orange | disque orange Ø 24, « 508 802 t » orange gras, « maximum » **gris** | **Canva** |
| 2025 | anneau beige cerclé de vert, segment pointillé (3-2) ; étiquette « 454 » | anneau blanc cerclé d'olive, pointillé 27/10 ; « 454 498 t » **sous** le point | **Canva** |
| Bandes 3 ans | 2 bandes sauge (381 822 t sur 2015–17 ; 447 559 t sur 2023–25), pointillés verticaux, « moyenne 2015–17 382 » / « moyenne 2023–25 448 » | absentes | option « Détails » (§9, 4) |
| Axe Y | 0 → ≈ 621 ; graduations 0, 100, …, 600 ; titre « milliers de tonnes importées » | 0 → **600 000** ; graduations 0, 100 000, … ; pas de titre | **Canva** |
| Sous-titre, source | oui (`D.originalFigure`) ; dont « Tendance de fond modeste (+17 % entre les moyennes) : les à-coups reflètent cargaisons et stocks. » | non | non, sauf bouton « Détails » |
| Police | Liberation Sans | gras géométrique + humaniste | Work Sans |

Les **nombres** (tonnes, variations) sont identiques d'une image à l'autre : seuls la mise en forme, l'unité et le niveau de détail changent.

## 6. Mise en page cible dans la slide Canva 14 (scène 1920 × 1080 ; 1 px = 9 525 EMU)

| Élément (XML) | x | y | largeur | hauteur |
| --- | --- | --- | --- | --- |
| Titre (TextBox 5), Vidaloka 71 px, 2 lignes | 272,8 | 113,0 | 1 336,0 | 158,7 |
| **Image du graphique** (Freeform 7) | **235,1** | **322,5** | **1 439,2** | **593,1** |
| Feuille (Freeform 6), pivotée 23,65°, **miroir horizontal** | −100,5 | −1,9 | 341,2 | 447,5 |
| Bloc olive `#648B33` (groupe 2, coin arrondi visible en bas à gauche) | 1 672,5 | −114,4 | 324,0 | 324,0 (visible : x 1 672 → 1 920, y 0 → 210) |

(Stray du modèle, **à ignorer** : « Lorem ipsum… » blanc en (350,6 ; 800,2) 810,4 × 65,8 ; « 02 » blanc Work Sans Bold 71 px en (235,1 ; 782,6) 215,2 × 96,9.)

**Repères mesurés sur `ref-14.png`** : grille x **372 → 1 647** ; y(600 000) = **358,0** ; y(0) = **851,0** ; **0,0008217 px par tonne** ; 11 bandes de **115,91 px** ; libellés de l'axe Y finissent à x ≈ 364 ; libellés de l'axe X centrés à y ≈ 875.
`x(année) = 372 + (année − 2014,5) × 115,91` · `y(v) = 851,0 − v × 0,0008217` (v en tonnes). Positions des marques :

| année | 2015 | 2016 | 2017 | 2018 | 2019 | 2020 | 2021 | 2022 | 2023 | 2024 | 2025 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| x | 430,0 | 545,9 | 661,8 | 777,7 | 893,6 | 1 009,5 | 1 125,4 | 1 241,3 | 1 357,2 | 1 473,1 | 1 589,0 |
| y | 528,0 | 624,8 | 458,9 | 547,4 | 463,2 | 509,7 | 592,2 | 479,7 | 539,3 | 432,9 | 477,6 |

(ex. lus sur `ref-14.png` : anneau 2015 en (430 ; 529) · disque 2016 en (546 ; 625) · disque 2024 en (1 473 ; 433) · anneau 2025 en (1 589 ; 478)).

**Zone recommandée pour le graphique D3** : x **232 → 1 690**, y **300 → 1 030** (≈ 1 458 × 730 px, soit ≈ 23 % de hauteur de plus que l'image Canva) ; elle ne touche ni la feuille (en haut à gauche, hors de la zone pour y > 470) ni le bloc olive (y < 210). Marges conseillées : gauche ≈ 128 (« 600 000 » en 24 px + écart), droite ≈ 40, haut ≈ 40 (étiquette à deux lignes au-dessus du record), bas ≈ 76 (années). Tailles de texte : graduations **24** · valeurs en gras **27** · légendes **24**. Marques : trait 6 px, disque Ø 19 (record Ø 24), anneau Ø 18 / contour 3, pointillé 27 / 10. Ancrage D3 :

```js
const D = ctx.data['sucre-importations'];
const c = charts.svg(host, {w: 1458, h: 730, margin: {top: 40, right: 40, bottom: 76, left: 128}, label: '…'});
const x = d3.scaleLinear().domain([2014.5, 2025.5]).range([0, c.iw]);          // centre de la bande de l'année = x(année)
const y = d3.scaleLinear().domain([D.meta.axis.y.min, D.meta.axis.y.max]).range([c.ih, 0]);   // 0 → 600 000 t
// segments : D.segments (estimate = sauge pointillé 27 10 ; solid = olive ; provisional = olive pointillé 27 10)
// étiquettes : décalages de D.meta.style.labelOffsetPx ; textes exacts de D.annotations[].lines
```

## 7. Étapes narratives proposées (`steps: 1` ⇒ états 0 et 1 ; état final = Canva 14)

| État | Ce qui apparaît | Mouvement suggéré | Raison |
| --- | --- | --- | --- |
| **0** (entrée) | Titre ; cadre : grille, graduations, années (fondu 300 ms). Puis, dans l'ordre de lecture : **l'estimation 2015** (anneau sauge, « 393 055 t / estimation FAOSTAT »), le **pointillé sauge** vers 2016, puis la **courbe olive qui se dessine** de 2016 à 2024 (≈ 2 000 ms), disques et étiquettes entrant quand le tracé les atteint : « 275 240 t / minimum » (2016), « +73 % » (2017), « −23 % » (2018), « −24 % » (2021), « +44 % » (2022) — chaque étiquette arrive en alternance au-dessus / au-dessous, ce qui **fait lire les dents de scie** ; enfin le **pointillé olive**, l'**anneau 2025\*** et « 454 498 t ». Le disque 2024 est présent, **olive ordinaire**, sans étiquette. | `charts.drawLine`, `charts.pop`, `charts.fade` | premier message du titre : la courbe en dents de scie, avec la nuance de l'estimation 2015 |
| **1** (= Canva 14) | Les éléments de l'état 0 **restent**. Le **disque 2024 grossit (Ø 19 → 24) et passe à l'orange** (ressort), « 508 802 t » compte de 0 à 508 802 (`kit.fr`, couleur orange), puis « maximum » en fondu. | `charts.pop`, `charts.count`, `charts.fade` | second message du titre : le record. Retour en arrière : le point redevient olive, l'étiquette disparaît |

`step(i)` idempotent : l'état 1 inclut tout l'état 0. `final()` = état 1 sans animation ; `?print` = état 1 ; `reduced` : états finaux instantanés. Si l'auteur préfère `steps: 0` (comme le squelette `js/slides/15-sucre-importations.js` généré par le convertisseur), tout apparaît à l'entrée dans cet ordre, le record en dernier.

Question « À votre avis ? » (optionnelle ; réponse = le chiffre du titre) : *« À votre avis, quel est le record annuel d'importations de sucre de la Mauritanie ? »* — options : 275 000 t · 393 000 t · **509 000 t** (bonne réponse : 508 802 t en 2024) · 1 000 000 t.

## 8. Contenu d'info-bulle recommandé

Au survol (ou focus clavier) d'une **bande annuelle** (zone de capture = toute la hauteur de la bande, ≈ 116 px de large) :

```
2017
Sucre : 477 171 t                     (pastille olive ; unité en U+00A0 + « t »)
+73,4 % par rapport à 2016            (variation à 1 décimale, signe typographique)
```

* **2015** : « Sucre : 393 055 t — **estimation FAOSTAT** » ; ligne 2 : « UN Comtrade n'a pas renseigné la quantité 2015 (poids net 0, unité non renseignée). Quantité FAOSTAT : sucre brut + raffiné. Déclarations miroirs des partenaires : 393 050 t. » ; **pas de variation** affichée (la variation 2015/2014, +17,7 %, repose sur l'estimation et sort de la période).
* **2016** : « 275 240 t — minimum de la période » ; variation « −30,0 % par rapport à l'estimation 2015 » (valeur de `resultats.json` et du script oral, absente du graphique : à présenter avec cette réserve).
* **2022** : « +43,5 % par rapport à 2021 » (1 décimale : cohérent avec l'étiquette « +44 % », voir §10, point 1).
* **2024** : « 508 802 t — maximum de la période » ; « +34,1 % par rapport à 2023 ».
* **2025** : « 2025\* — provisoire (publication récente, révisable) » ; « 454 498 t » ; « −10,7 % par rapport à 2024 ».
* Format : `kit.fr(tonnes, 0)` ; pourcentage `kit.signed(varPct, 1)` ; toujours depuis les valeurs **brutes** de `D` (508 801,702 → « 508 802 t » ; 454 498,454 → « 454 498 t »).

## 9. Interactions recommandées

1. **Survol / focus d'une année** : guide vertical fin sauge, disque ×1,3, info-bulle ci-dessus ; les autres disques à 60 %.
2. **Clavier** : le graphique est un groupe `role="img"` avec `aria-label` ; ← / → passe d'une année à l'autre (roving tabindex), Échap ferme l'info-bulle ; `aria-label` de chaque point : « 2017 : 477 171 tonnes de sucre importées, +73,4 % par rapport à 2016 » ; pour 2015 : « 2015 : 393 055 tonnes, estimation FAOSTAT ». `aria-label` du SVG : « Importations de sucre de 2015 à 2025 en dents de scie : minimum 275 240 tonnes en 2016, record 508 802 tonnes en 2024 ; 2015 est une estimation FAOSTAT, 2025 est provisoire ».
3. **Survol de l'anneau 2015 ou de « estimation FAOSTAT »** : info-bulle de provenance (§8). Le contraste du sauge sur blanc est faible (≈ 1,9 : 1) : l'**étiquette** porte l'information, jamais la couleur seule.
4. **Bouton discret « Détails »** (désactivé par défaut) : superpose les deux bandes sauge de `fc2` — « moyenne 2015–17 : 381 822 t » et « moyenne 2023–25 : 447 559 t » — avec la phrase d'origine « Tendance de fond modeste (+17 % entre les moyennes) : les à-coups reflètent cargaisons et stocks ». Information de l'auteur, absente du Canva ; **en tonnes**, pas en milliers.
5. **Survol d'une étiquette de variation** : le segment correspondant (ex. 2016 → 2017 pour « +73 % ») s'épaissit (+2 px) pour rendre visible le « bond » d'une année à l'autre.
6. Pas de légende cliquable (aucune légende sur le Canva) ; pas de tri ; pas de zoom.

## 10. Pièges de fidélité

1. **« +44 % » ≠ arrondi exact.** Le Canva arrondit la variation de resultats.json **déjà arrondie à 0,1 %** (43,5) à l'entier : 43,46 → 43,5 → **44**. L'arrondi exact de 43,4597 % est **+43 %**. `D.annotations[var-2022].lines[0]` contient `text: "+44 %"` (Canva, par défaut) et `exactText: "+43 %"`. Les trois autres étiquettes (+73 %, −23 %, −24 %) sont identiques dans les deux arrondis. **Décision laissée à l'auteur** : garder « +44 % » (fidélité) ou corriger en « +43 % » ; à signaler. L'info-bulle montre « +43,5 % », cohérent avec « +44 % » par arrondi usuel.
2. **2015 n'est pas une donnée Comtrade.** Ne pas tracer 2015 comme les autres années : anneau creux **sauge**, pointillé **sauge** vers 2016, étiquette « estimation FAOSTAT ». Ne pas afficher « −30 % » sur le graphique.
3. **« 509 000 » (titre) vs « 508 802 t » (étiquette)** : même valeur (508 801,702 t), arrondie au millier dans le titre. Ne pas « corriger » l'un en l'autre.
4. **Record en 2024, pas en 2025** : 2025\* (454 498 t) est provisoire et inférieur. L'anneau de 2025 est olive (statut provisoire), **pas orange**.
5. **Deux pointillés, deux sens** : sauge = estimation (2015), olive = provisoire (2025). Ne pas les unifier.
6. **Minimum en olive** : pas d'orange sur 2016 (contrairement à `fc2`). L'orange = le record seul.
7. **Format français** : « 600 000 », « −23 % » avec `U+2212` et `U+00A0`, « 508 802 t » avec `U+202F` et `U+00A0` ; apostrophes droites.
8. **Axe à zéro, 0 → 600 000, pas de 100 000** : ne pas tronquer (la tendance de fond est modeste : +17,2 % entre les moyennes triennales ; le record n'est que 6,6 % au-dessus de 2017 : 477 171 t).
9. **Ordre de grandeur** : le sucre importé (≈ 410 000 t par an en moyenne 2015–2025) pèse ≈ 24 fois le thé en moyenne 2023–2025 (447 559 t ÷ 18 430 t ; « 24 kilos de sucre pour un kilo de thé », script oral) : ce rapport n'est **pas** sur la slide.
10. **Notes de l'orateur à corriger** (`data/notes.js`, produit par `tools/data/build_notes.py` depuis `src/script_oral.py`) : pour cet id, le champ `graphique` décrit l'**ancienne** slide « Volumes » (« Les barres orange signalent la plus forte hausse et la plus forte baisse ; 2025 est hachurée ») : il n'y a ni barres, ni hachures (voir `apercu_slides/slide_05.png`, où « −30 % » était étiqueté sur la barre 2016 et « FAO » écrit dans la barre 2015) ; et le texte oral parle de « de −30 % à +73 % », or le **−30 % n'est pas sur le graphique** (la plus forte baisse étiquetée est −24 %). À signaler à l'auteur des notes.
11. Le « 02 » et le « Lorem ipsum » blancs du modèle : ne pas reproduire.
12. Apostrophes droites `'`, espaces ordinaires dans le titre, comme dans le PPTX.

## 11. Vérifications chiffrées pour le relecteur (DOM final, état 1)

Convention proposée : chaque marque porte `data-year`, `data-value` (tonnes, valeur brute) et `data-estimated` / `data-provisional` ; adaptez les sélecteurs, pas les valeurs.

| Valeur / texte attendu | Où dans le DOM | Source |
| --- | --- | --- |
| titre « Sucre : des importations en dents de scie, record de 509 000 tonnes en 2024 » (espaces insécables acceptées) | titre de la slide | Canva 14 |
| 11 marques : 393055.48 (2015, **estimation**) · 275240.47 · 477171.198 · 369474.292 · 471928.72 · 415327.572 · 314994.91 · 451890.65876 · 379376.503479 · 508801.702 · 454498.454016 (2025, **provisoire**) | `[data-year]` | CSV `quantite_t` |
| « 393 055 t » + « estimation FAOSTAT » ; « 275 240 t » + « minimum » ; « +73 % » ; « −23 % » ; « −24 % » ; « +44 % » ; « 508 802 t » + « maximum » ; « 454 498 t » | étiquettes sur les années 2015, 2016, 2017, 2018, 2021, 2022, 2024, 2025 | `annotations[]` |
| état 0 : « 508 802 t » / « maximum » **absents** et disque 2024 olive Ø 19 ; état 1 : présents, disque orange `#B9782D` Ø 24 | `ATAY.engine.go('sucre-importations', n)` | `annotations[max].step` |
| graduations Y « 0 · 100 000 · 200 000 · 300 000 · 400 000 · 500 000 · 600 000 » ; X « 2015 … 2024 · 2025\* » | axes | `meta.axis` |
| rapports de position (indépendants de l'échelle) : (y₀ − y(v)) / (y₀ − y(600 000)) = v / 600 000 ± 0,004 ; ex. 2015 : 0,6551 ; 2016 : 0,4587 ; 2024 : 0,8480 ; 2025 : 0,7575 | centres des marques | échelle linéaire à zéro |
| segment 2015→2016 pointillé sauge `#AFC49A` ; 2016→2024 plein olive `#6E963D` ; 2024→2025 pointillé olive | 3 `<path>` | `segments[]` |
| anneaux (fond blanc, contour 3 px) : 2015 sauge, 2025 olive ; disque 2024 orange | marques | §4.2 |
| exactement 1 couleur d'accent orange : disque 2024 + « 508 802 t » | DOM | §4.4 |
| absence de « 393 (FAOSTAT) », de « moyenne », de « −30 % » à l'état de repos ; aucune étiquette sur 2019, 2020, 2023 | DOM | §4.5 |
| info-bulle 2015 contient « estimation FAOSTAT » et « 393 055 t » ; 2022 contient « +43,5 % » ; 2024 contient « 508 802 t » et « +34,1 % » ; 2025 contient « provisoire » | survol | `tonnes`, `varPct` |

## 12. Recoupements effectués

* **Build** (`python tools/data/build_sucre-importations.py -v`) : **39 assertions** — titre Canva ; `label` / `varLabel` des points (393 055 t … 454 498 t ; −30,0 % … −10,7 %, +43,5 % en 2022) ; repères de grille du §6 retrouvés sur l'image (x 371 → 1645, y 357,5 / 849,9, à ±2,5 px) ; 508 801,7 t → « 509 000 tonnes » ; 11 années sans valeur manquante ; seule 2025 provisoire ; marqueurs ; minimum 275 240 t (2016) et maximum 508 802 t (2024) = `resultats.json` ; `annee_reference` 2024 / 2025 ; seule 2015 provient de FAOSTAT (`source_quantite`) ; Comtrade 2015 : poids net 0 et unité −1 dans le JSON brut ; journal de nettoyage (« 393,055 t », FAOSTAT TCL) ; `src/02_preparer.py` (FAOSTAT TCL, produits 162 + 164, « Import quantity ») ; miroir 2015 = 393 050 t (écart 5 t) ; prix unitaire 2015 non calculé (≈ 74,5 USD/t) ; variations à 0,1 % = `resultats.json` ; plus fortes hausses 2017 puis 2022, plus fortes baisses hors 2016 : 2021 puis 2018 ; −30 % de 2016 non étiqueté ; étiquettes du Canva ; double arrondi de +44 % ; graduations Y ; moyennes triennales 381 822 / 447 559 t, +17,2 % ; étiquettes de `fc2` en kt ; géométrie XML (235 · 322 · 1 439 × 593).
* **Lecture des points sur l'image du PPTX** (dans le build) : 9 points (2016–2024, dont le record orange) lus à **±898 t** de `D` (tolérance 2 400 t = 0,4 % de l'axe).
* **Lecture visuelle croisée** (images regardées une à une) : `fc2` — les 11 étiquettes en kt (393 (FAOSTAT) · 275 · 477 · 369 · 472 · 415 · 315 · 452 · 379 · 509 · 454) = `D.sugar[].tonnes / 1000` arrondies ; « moyenne 2015–17 : 382 » et « 2023–25 : 448 » = 381 822 et 447 559 t ; Canva 14 — « 393 055 t / estimation FAOSTAT », « 275 240 t / minimum », « +73 % », « −23 % », « −24 % », « +44 % », « 508 802 t / maximum », « 454 498 t », graduations 0 → 600 000 ; positions des marques calculées par la formule du §6 retrouvées sur `ref-14.png` à ±1 px (2015, 2016, 2017, 2024, 2025).
* **Recoupement miroir recalculé pour ce document** : somme des `netWgt` SH 1701 de `data_brut/comtrade/miroir_2015.json` = **393 050,16 t** (10 lignes) ; valeur miroir 142,0 M USD (≈ 361 USD/t).
* **Chargement** : `data/sucre-importations.js` exécuté dans `node` (`vm`, `window` simulé) : l'objet se charge et se relit en JSON pur.
* Calculés pour ce document depuis le CSV : 8 changements de sens sur 9 transitions ; 4 hausses (2017, 2019, 2022, 2024) et 6 baisses (2016, 2018, 2020, 2021, 2023, 2025) ; 2024 / 2015 = ×1,29 ; record / 2017 = +6,6 %.
