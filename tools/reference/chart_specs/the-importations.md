# the-importations — Canva 10 + 11 — courbe des importations de thé, puis ajout du café

Spécification pour l'auteur de la slide (reconstruction D3) **et** pour le relecteur indépendant.
Données prêtes à l'emploi : `data/the-importations.js` → `const D = ctx.data['the-importations']` (généré par `tools/data/build_the-importations.py`, qui se termine par des assertions : valeurs recoupées avec `resultats*.json`, titre et étiquettes du Canva, étiquettes de la figure d'origine, lecture des points sur les deux images du PPTX).

**Règle d'or, particulière à cette slide : la vérité visuelle est ici l'image du PPTX (Canva 10 puis Canva 11), pas la figure `fc1`.**
L'auteur a redessiné ce graphique dans Canva : titre, étiquettes (tonnes exactes + variations en %), moyennes triennales et phrase sur la population ont changé ou disparu par rapport à `fc1_courbe_importations_the.png`.
`fc1` reste la source de la logique (tracé en pointillé de 2025, extrêmes, bandes) et des informations **absentes** du Canva (§5). Les deux slides Canva 10 et 11 sont fusionnées en une seule slide web : **état 0 = Canva 10, état 1 = Canva 11** (ajout de la courbe du café).

## 1. Message de la slide

* **Titre Canva exact** (`ppt/slides/slide10.xml` = `slide11.xml`, Vidaloka 53,22 pt = 71 px, noir `#000000`, aligné à gauche, interligne 59,61 pt = 79,5 px, 2 lignes — coupure après « lente ») :
  **« Thé : un bond en 2016, puis une hausse lente jusqu'au record provisoire de 2025 »**
  (espaces ordinaires, apostrophe droite `'`). Dans `D.meta.title`. Boîte : x 253,2 · y 113,0 · 1 517,1 × 158,7 px.
* Ce que le graphique doit faire comprendre, en trois temps qui suivent le titre :
  1. **« un bond en 2016 »** : 11 579 t (2015, minimum) → 16 164 t (2016) = **+39,6 %**, soit +4 585 t en un an : la plus forte hausse de la période ;
  2. **« une hausse lente »** : de 2016 à 2024, 16 164 → 18 339 t (+13,5 % en 8 ans, soit ≈ +1,6 % par an), avec un recul en 2020 (−14,9 %, 15 806 t) et un rebond en 2021 (+18,1 %, 18 659 t) ;
  3. **« le record provisoire de 2025 »** : 19 625 t (+7,0 % sur 2024), le plus haut niveau de la période mais **provisoire** (publication récente, révisable). Avant 2025, le maximum était 2021 (18 659 t).
* **État 1 (Canva 11)** : on ajoute la courbe du **café** (486 t en 2015, 1 608 t en 2025) sur la **même échelle** : elle rampe près de l'axe, le thé pèse 11 à 24 fois plus selon l'année (×24 en 2015, ×11 en 2024). Aucun texte ni chiffre de plus que sur le Canva 11 (« café : 486 t », « 1 608 t ») : le « 13 pour 1 » est le sujet de la slide suivante (`the-cafe`).
* Pas de sous-titre, de source, de légende ni d'encadré sur Canva 10/11 : seulement le titre et le graphique (plus le bloc olive à gauche et la feuille à droite, éléments de décor).
* Durée prévue : 25 s (`data/notes.js`, à signaler : voir §10, point 9). Pas de phrase de transition dans les notes.

## 2. Images de référence (chemins relatifs à la racine du projet `atay-datastory/`)

| Rôle | Fichier |
| --- | --- |
| **Graphique Canva 10 = état 0** (2039 × 841 px, RGBA, fond transparent) | `presentation_web/tools/reference/charts/canva_slide10_chart_image14.png` |
| **Graphique Canva 11 = état 1** (851 × 351 px seulement, RGBA, basse résolution, agrandie ×1,95 sur le Canva ; voir §5) | `presentation_web/tools/reference/charts/canva_slide11_chart_image15.png` |
| Rendu Canva 1920 × 1080 (polices exactes) | `presentation_web/tools/reference/slides/ref-10.png` et `ref-11.png` |
| Figure d'origine (autre mise en forme ; 2420 × 1364 px, 220 dpi, fond transparent) | `figures/fc1_courbe_importations_the.png` et `.svg` ; code : `src/04_graphiques.py`, `_courbe_importations` + `g_courbes_importations` |
| XML des slides | `presentation_web/tools/reference/pptx_unzipped/ppt/slides/slide10.xml` et `slide11.xml` |

## 3. Provenance des données

| Donnée | Source exacte |
| --- | --- |
| thé : tonnes importées par an, 2015–2025 | `data_prep/commerce_annuel.csv`, `produit == 'the'`, colonne `quantite_t` (UN Comtrade, déclarations de la Mauritanie, SH 0902, consulté le 16/11/2026) |
| variation annuelle (étiquettes +40 %, −15 %, +18 %) | colonne `var_quantite_pct_calc` du même fichier ; `resultats.json → variations_annuelles_quantite.the` (les mêmes à 0,1 % près : 39,6 · −14,9 · 18,1) |
| café : tonnes importées par an | `data_prep/the_cafe_annuel.csv`, colonne `cafe_t` = café en grains (SH 0901) + café soluble (SH 210111 + 210112) ; Comtrade, consulté le 22/11/2026 |
| statut 2025 | `commerce_annuel.csv`, `statut_annee` = « provisoire (publication récente, révisable) » (les autres années : « définitif ») |
| minimum 2015 (11 579 t) et maximum 2025 (19 625 t) | `resultats.json → descriptif_volumes_2015_2025.the` |
| moyennes sur 3 ans (figure d'origine, absentes du Canva) | `resultats.json → croissance_volumes.the` : 14 987 t (2015–17), 18 430 t (2023–25), +23,0 % |
| titre | `ppt/slides/slide10.xml` (Vidaloka) |

Chaîne : Comtrade → `src/02_preparer.py` → `commerce_annuel.csv` / `the_cafe_annuel.csv` → `src/03_analyser.py` → `resultats.json` ; les valeurs de `D` sont les **valeurs brutes des CSV** (6 décimales maximum), jamais des valeurs arrondies.

Clés de `D` : `meta` (id, `canva: [10, 11]`, titre, `steps: 1`, `states`, unité, année provisoire, `series.tea|coffee`, `axis.y` : 0, 24 000, pas 4 000, `ticks`, `tickLabels` français ; `axis.x.tickLabels` (« 2025* »), `colors`, `style` (épaisseurs, diamètres, pointillés, tailles de texte, décalages d'étiquettes), `canvaImage[]` (position de l'image sur chaque slide ; **`differencesFromCanva10`** pour le Canva 11)) ·
`years` · `tea[]` (`year`, `tonnes`, **`label`** = « 16 164 t » prêt pour l'info-bulle, `varPct`, **`varLabel`** = « +39,6 % » à 1 décimale — `null` en 2015 —, `provisional`, `mark` = `dot` | `ring-provisional`) · `coffee[]` (`year`, `tonnes`, **`label`**, `grainsT`, `solubleT`, `provisional`, `mark`) ·
`annotations[]` (`id`, `series`, `year`, `step` 0 ou 1, `kind`, `placement` above|below, `lines[]` = `{text, role, weight, color}` : **textes exacts du Canva**, à afficher tels quels) ·
`facts` (min, max, maximum avant 2025, plus forte hausse/baisse) · `originalFigure` (titre, sous-titre, source, étiquettes en kt, moyennes triennales de `fc1` : éléments **absents** du Canva).

## 4. Inventaire exhaustif

### 4.1 Cadre et axes (Canva 10 ; ce qui change sur Canva 11 est en §5)

* Aucun titre de graphique, aucune légende, aucune source dans l'image. Fond transparent (blanc de la slide).
* **Axe Y** : linéaire, **à zéro**, de **0 à 24 000 t** ; 7 graduations **0 · 4 000 · 8 000 · 12 000 · 16 000 · 20 000 · 24 000** (séparateur français : `D.meta.axis.y.tickLabels`) ; libellés alignés à droite, 24 px, gris `#6B6B63` mesuré (jeton ATAY `#5E5B52`) ; ni trait d'axe vertical, ni repère ; **pas de titre d'axe** (l'unité « t » est portée par les étiquettes).
* **Axe X** : une graduation par année, centrée dans 11 bandes égales (`D.meta.axis.x.kind`) ; libellés **2015, 2016, …, 2024, 2025\*** (astérisque sur 2025 seulement), 24 px, même gris ; ligne de base = la ligne de grille 0.
* **Grille** : horizontale seulement, une ligne à chaque graduation (la ligne 0 comprise), sauge `#AFC49A` (aspect `#C9D7BB` à l'écran), ≈ 1,5 px, sous la courbe. Pas de grille verticale.
* Polices : l'image du PPTX utilise une sans-serif géométrique pour les valeurs en gras et une sans-serif humaniste pour les graduations/légendes ; **police du deck : Work Sans** (ARCHITECTURE §8).

### 4.2 Marques

| Marque | Description |
| --- | --- |
| **Courbe du thé 2015 → 2024** | polyligne, trait **plein 6 px**, `#086536`, joints arrondis ; **disque plein Ø 19 px** `#086536` à chaque année 2015…2024 (10 disques) |
| **Segment 2024 → 2025** | **pointillé** : même vert `#086536`, 6 px, motif **24 / 15 px** (`D.meta.style.dash`) ; il part du centre du disque 2024 et s'arrête sous l'anneau |
| **Marque 2025** (`mark: "ring-provisional"`) | **anneau creux** : Ø extérieur 26 px, contour **orange `#B9782D` 3 px**, intérieur **blanc** (la grille ne le traverse pas) ; c'est la seule marque de la courbe qui n'est pas un disque vert et la seule en orange avec le texte « 19 625 t » |
| **Courbe du café (état 1)** | polyligne **trait plein ≈ 4 px**, gris `#6B6B63` mesuré (jeton ATAY `#5E5B52`), avec petits **disques pleins Ø ≈ 11 px** de même gris à chaque année 2015…2025 ; l'image Canva 11 est en basse résolution, d'où des valeurs approchées |

Aucune bande, aucun marqueur d'extrême coloré (le minimum est un disque **vert** ordinaire, contrairement à `fc1`), aucune ligne de repère verticale sur le Canva.

### 4.3 Étiquettes (textes **exacts** ; `U+202F` milliers, `U+00A0` avant « t » et « % », `U+2212` pour le moins)

| Texte exact | Ancre (donnée) | Côté | Couleur / graisse | Taille |
| --- | --- | --- | --- | --- |
| `11 579 t` puis, ligne dessous, `minimum` | 2015 (11 579,3 t) | **sous** le disque | « 11 579 t » : `#086536` **gras** · « minimum » : gris `#5E5B52` normal | 27 / 24 px |
| `+40 %` | 2016 | **au-dessus** | `#086536` gras | 27 px |
| `−15 %` | 2020 | **sous** | `#086536` gras | 27 px |
| `+18 %` | 2021 | **au-dessus** | `#086536` gras | 27 px |
| `19 625 t` puis, ligne dessous, `record*` | 2025* (anneau) | **au-dessus** | « 19 625 t » : **orange `#B9782D` gras** · « record\* » : gris `#5E5B52` normal | 27 / 24 px |
| `café : 486 t` (**état 1**) | café 2015 (485,6 t) | au-dessus | gris `#5E5B52` normal | 24 px |
| `1 608 t` (**état 1**) | café 2025 (1 608,4 t) | au-dessus | gris `#5E5B52` normal | 24 px |

Décalages mesurés sur `ref-10.png` (px de scène, centre du texte par rapport au centre de la marque) : **une ligne au-dessus −28 · une ligne dessous +25 · deux lignes au-dessus −54 puis −27 · deux lignes dessous +25 puis +55** (`D.meta.style.labelOffsetPx`) ; étiquettes centrées sur l'année. Sur Canva 11 les deux étiquettes du café sont à −31 px.

Règle des trois étiquettes de variation : ce sont, en valeur absolue, **les trois plus grands mouvements annuels** (39,6 · 14,9 · 18,1 ; les suivants ne dépassent pas 7,0). Les 7 autres variations ne sont pas étiquetées (+6,5 % · +1,4 % · +6,5 % · −6,6 % · −0,6 % · +5,8 % · +7,0 %).

### 4.4 Couleurs et styles

| Élément | Couleur / style |
| --- | --- |
| Courbe, disques, étiquettes du thé (valeurs et variations) | `#086536` |
| **Accent unique** : anneau 2025, texte « 19 625 t » | `#B9782D` |
| Légendes d'étiquettes (« minimum », « record\* »), graduations, texte du café | gris `#5E5B52` (mesuré `#6B6B63`) |
| Courbe du café et ses disques (état 1) | gris `#5E5B52` (mesuré `#6B6B63`) |
| Grille | `#AFC49A` fin |
| Intérieur de l'anneau | blanc `#FFFFFF` |

Une seule couleur d'accent (orange) : le chiffre à retenir = le record provisoire.

### 4.5 Ce que le Canva ne contient PAS (à ne pas afficher à l'état de repos)

Pas de valeurs en milliers de tonnes (« 11,6 », « 16,2 »…, qui sont celles de `fc1`) ; pas de bandes vertes ni d'étiquettes « moyenne 2015–17 / 2023–25 » ; pas de « maximum (provisoire) » ; pas de phrase sur la population ; pas de ligne de source ni de note « 2025 provisoire » ; pas de légende thé/café ; pas d'étiquette sur les variations autres que 2016, 2020, 2021 ; pas d'étiquette sur les points du café autres que 2015 et 2025.

### 4.6 Éléments conditionnels

* **« 2025\* »** et **« record\* »** : l'astérisque renvoie à une note qui n'existe pas sur Canva (la note « \* 2025 provisoire (pointillé) » est dans la source de `fc1`). Une petite note « \* 2025 provisoire (publication récente, révisable) » (`D.meta.provisionalNote`) lèverait l'ambiguïté sans rien inventer.
* Avant l'entrée de la courbe du café, l'état 0 ne montre aucun élément du café.

## 5. Trois rendus différents : figure d'origine `fc1` ≠ Canva 10 ≠ Canva 11 (mesuré)

| Point | `fc1` (figure d'origine) | Canva 10 (état 0) | Canva 11 (état 1) | Recommandation |
| --- | --- | --- | --- | --- |
| Titre | « Les importations de thé ont progressé de 23 % en dix ans, jusqu'à un record en 2025\* » (dans l'image) | « Thé : un bond en 2016, puis une hausse lente jusqu'au record provisoire de 2025 » (sur la slide) | idem Canva 10 | titre **Canva** |
| Unité des étiquettes | milliers de tonnes : « 11,6 », « 16,2 », « 17,2 », « 17,5 », « 18,6 », « 15,8 », « 18,7 », « 17,4 », « 17,3 », « 18,3 », « 19,6 » (une par année) | **tonnes exactes** sur 2 points (« 11 579 t », « 19 625 t ») + **variations** sur 3 points | idem, en gris normal | étiquettes **Canva** ; les 11 valeurs de `fc1` seulement dans l'info-bulle (en tonnes) |
| Extrêmes | minimum **orange** (« 11,6 » gras orange, « minimum » orange, disque beige `#E9D3B5` cerclé orange) ; maximum « 19,6 » orange + « maximum (provisoire) » | minimum **vert** + « minimum » gris ; record **orange** + « record\* » gris | idem Canva 10 mais tout en gris | **Canva 10** |
| 2025 | disque orange plein `#B9782D` (s = 120 pt², contour orange 1,5 pt) qui recouvre l'anneau beige cerclé de vert (s = 60) ; segment 2024 → 2025 pointillé (3-2) | **anneau creux** à contour orange, segment pointillé 24/15 | **disque vert plein, trait continu, plus gros** (le statut provisoire n'apparaît plus) | **Canva 10 à l'état 0 ET à l'état 1** (cohérence : le statut provisoire est une information) |
| Bandes 3 ans | 2 bandes sauge épaisses (14 987 t sur 2015–17 ; 18 430 t sur 2023–25) + pointillés verticaux + « moyenne 2015–17 15,0 » / « moyenne 2023–25 18,4 » | absentes | absentes | option « Détails » (§9, 5) |
| Axe Y | 0 → ≈ 23,9 (ylim = max × 1,22) ; graduations 0, 5, 10, 15, 20 ; titre « milliers de tonnes importées » | 0 → **24 000** ; graduations tous les 4 000 ; pas de titre | idem mais **« 24,000 »** (séparateur anglais) | **Canva 10**, séparateur **français** |
| Axe X | 2015…2024, « 2025\* » | idem | **années absentes** (rognées par la forme : `fillRect b = −9771` → 91,1 % de la hauteur visible) | afficher les années aux deux états |
| Géométrie du tracé (scène) | — | grille x **354 → 1 741**, y **344,5 → 874,5** | grille x **362 → 1 848**, y **332,0 → 901,5** (tracé plus large et plus haut, dépasse sous la feuille) | **une seule géométrie** pour les deux états (§6) |
| Résolution | vectorielle | 2039 × 841 px (nette) | **851 × 351 px agrandie ×1,95** (floue) | redessiner en D3 (net) |
| Sous-titre, source | oui (voir `D.originalFigure`) | non | non | non, sauf bouton « Détails » |
| Police | Liberation Sans | gras géométrique + humaniste | idem, basse résolution | Work Sans |

Les **nombres** (tonnes, variations, étiquettes de points) sont identiques d'une image à l'autre ; seuls la mise en forme et le niveau de détail changent. Valeurs lues sur les images : voir §12.

## 6. Mise en page cible dans les slides Canva 10 / 11 (scène 1920 × 1080 ; 1 px = 9 525 EMU)

| Élément (XML) | x | y | largeur | hauteur |
| --- | --- | --- | --- | --- |
| Titre (TextBox 7), Vidaloka 71 px, 2 lignes | 253,2 | 113,0 | 1 517,1 | 158,7 |
| **Image du graphique Canva 10** (Freeform 6) | **222,4** | **306,9** | **1 548,0** | **637,9** |
| Image du graphique Canva 11 (Freeform 6) | 222,4 | 291,9 | 1 661,3 | 624,2 (rognée en bas : image entière 685,2 de haut) |
| Feuille (Freeform 5), pivotée 23,65° | 1 683,4 | 279,8 | 341,2 | 447,5 |
| Bloc olive `#648B33` (groupe 2, coin arrondi visible à droite) | −101,6 | 337,2 | 324,0 | 324,0 (visible : x 0 → 222) |

Ordre des calques Canva : bloc olive, feuille, graphique, titre (le graphique est **au-dessus** de la feuille).

**Repères mesurés sur `ref-10.png` (Canva 10)** : grille x 354 → 1 741 ; y(24 000) = 344,5 ; y(0) = 874,5 ; **0,022083 px par tonne** ; 11 bandes de 126,09 px ; libellés de l'axe Y finissent à x ≈ 345 ; libellés de l'axe X centrés à y ≈ 901.
`x(année) = 354 + (année − 2014,5) × 126,09` · `y(v) = 874,5 − v × 0,022083` (v en tonnes). Positions des disques du thé :

| année | 2015 | 2016 | 2017 | 2018 | 2019 | 2020 | 2021 | 2022 | 2023 | 2024 | 2025 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| x | 417,0 | 543,1 | 669,2 | 795,3 | 921,4 | 1 047,5 | 1 173,6 | 1 299,7 | 1 425,8 | 1 551,9 | 1 678,0 |
| y | 618,8 | 517,5 | 494,3 | 489,1 | 464,2 | 525,5 | 462,4 | 489,7 | 491,9 | 469,5 | 441,1 |

(ex. : disque 2016 lu sur `ref-10.png` à (543, 518) ; anneau 2025 à (1 677, 441)).
**Repères Canva 11 (`ref-11.png`)**, pour mémoire : grille x 362 → 1 848, y(24 000) = 332,0 ; y(0) = 901,5 ; 0,023729 px/t ; bandes de 135,09 px ; café 2015 en (429,5 ; 890,0), café 2025 en (1 780,5 ; 863,3) ; étiquettes « café : 486 t » centrée en (430 ; 859) et « 1 608 t » en (1 780 ; 832).

**Piège de mise en page : la feuille et l'étiquette « 19 625 t / record\* »**. Sur Canva 10 l'étiquette chevauche le bord de la feuille (le « t » final et l'astérisque sont à moitié sur le vert, orange et gris sur vert : peu lisible) ; sur Canva 11 le point 2025 et son étiquette sont **entièrement sur la feuille** (texte gris clair illisible). À ne pas reproduire.

**Zone recommandée pour le graphique D3** : x **240 → 1 690**, y **296 → 1 030** (≈ 1 450 × 734 px, soit ≈ 20 % de hauteur de plus que l'image Canva 10) ; elle ne touche ni le bloc olive (x < 222) ni la feuille (bord gauche mesuré sur `ref-10.png` : x ≈ 1 745 à y = 330, ≈ 1 713 à y = 430, ≈ 1 698 à y = 441 ; l'ombre portée, simple dégradé gris, descend vers x ≈ 1 650 pour y > 520) ; le point 2025 se trouve alors vers x ≈ 1 590 et son étiquette finit vers x ≈ 1 650, **à gauche de la feuille**.
Marges conseillées : gauche ≈ 128 px (libellés « 24 000 » en 24 px + écart), droite ≈ 40, haut ≈ 24, bas ≈ 76 (années). Tailles de texte (px de scène, minimums de l'ARCHITECTURE) : graduations **24** · valeurs en gras **27** · légendes d'étiquettes (« minimum », « record\* », « café : 486 t ») **24**. Marques : trait 6 px (café 4), disque Ø 19 (café Ø 11), anneau Ø 26 / contour 3, pointillé 24 / 15. Ancrage D3 :

```js
const D = ctx.data['the-importations'];
const c = charts.svg(host, {w: 1450, h: 734, margin: {top: 24, right: 40, bottom: 76, left: 128}, label: '…'});
const x = d3.scaleLinear().domain([2014.5, 2025.5]).range([0, c.iw]);          // centre de la bande de l'année = x(année)
const y = d3.scaleLinear().domain([D.meta.axis.y.min, D.meta.axis.y.max]).range([c.ih, 0]);   // 0 → 24 000 t
// étiquette à une ligne : y(valeur) − 28 (dessus) ou + 25 (dessous) ; à deux lignes : −54 / −27 ou +25 / +55 (D.meta.style.labelOffsetPx)
// segment pointillé : stroke-dasharray "24 15" de x(2024) à x(2025) ; anneau : r = 13, stroke #B9782D 3 px, fill #FFF
```

## 7. Étapes narratives proposées (`steps: 1` ⇒ états 0 et 1 ; état final = Canva 11)

| État | Ce qui apparaît | Mouvement suggéré | Raison |
| --- | --- | --- | --- |
| **0** (entrée = Canva 10) | Titre ; cadre : grille, graduations, années (fondu 300 ms). Puis la **courbe du thé se dessine de gauche à droite** (2015 → 2024, ≈ 1 800 ms, easing `inOut`), chaque disque et chaque étiquette **entrant quand le tracé l'atteint** : « 11 579 t / minimum » (2015), **« +40 % »** (2016, avec un léger rebond : c'est « le bond »), « −15 % » (2020), « +18 % » (2021). En dernier : le **segment pointillé** (fondu), l'**anneau** 2025 (ressort), « 19 625 t » (compteur 0 → 19 625, `kit.fr`) puis « record\* ». | `charts.drawLine`, `charts.pop`, `charts.fade`, `charts.count` | on lit le titre dans l'ordre : le bond, la hausse lente, le record provisoire |
| **1** (= Canva 11) | La courbe du thé et ses étiquettes **restent**. La **courbe du café** se dessine de 2015 à 2025 (≈ 1 200 ms), disques en cascade ; puis « café : 486 t » et « 1 608 t » en fondu. Les années restent affichées. | idem ; retour en arrière : la courbe du café se rétracte (400 ms) | l'écart d'échelle se voit sans commentaire : le café reste collé à l'axe |

`step(i)` idempotent : l'état 1 inclut tout l'état 0. `final()` = état 1 sans animation ; `?print` = état 1 ; `reduced` : états finaux instantanés. Arrivée par la gauche (retour arrière) : `enter({animate:false})` puis `step(1, {animate:false})`.

Question « À votre avis ? » (optionnelle ; réponse = le chiffre visible de la slide) : *« À votre avis, de combien les importations de thé ont-elles augmenté entre 2015 et 2016 ? »* — options : +4 % · +14 % · **+40 %** (bonne réponse : 11 579 → 16 164 t, +39,6 %) · +140 %.

## 8. Contenu d'info-bulle recommandé

Au survol (ou focus clavier) d'une **bande annuelle** (zone de capture = toute la hauteur de la bande, 116–126 px de large, pas seulement le disque) :

```
2016                                  (2025 : « 2025* — provisoire (publication récente, révisable) »)
Thé : 16 164 t                        (pastille vert foncé ; unité en U+00A0 + « t »)
+39,6 % par rapport à 2015            (variation à 1 décimale, signe typographique ; absente pour 2015)
Café : 789 t                          (état 1 seulement ; pastille grise)
```

* 2015 : « Thé : 11 579 t — minimum de la période » ; **ne pas afficher** la variation 2015/2014 (−25,4 %, `varPct` de 2015) : 2014 n'est pas sur le graphique.
* 2025 : « Thé : 19 625 t — record de la période (provisoire) » + « +7,0 % par rapport à 2024 ».
* Café, détail optionnel (survol de la courbe du café) : « Café : 1 609 t (grains 783 t + soluble 826 t) » ; mention « soluble non converti en équivalent grain : le poids du café est plutôt sous-estimé » (note du script oral d'origine).
* Format : `kit.fr(tonnes, 0)` ; pourcentage `kit.signed(varPct, 1)` ; toujours depuis les valeurs **brutes** de `D` (15 805,6285 → « 15 806 t »).

## 9. Interactions recommandées

1. **Survol / focus d'une année** : guide vertical fin sauge, disque ×1,3, info-bulle ci-dessus ; les autres disques à 60 %.
2. **Clavier** : le graphique est un groupe `role="img"` avec `aria-label` ; ← / → passe d'une année à l'autre (roving tabindex), Échap ferme l'info-bulle ; `aria-label` de chaque point : « 2016 : 16 164 tonnes de thé importées, +39,6 % par rapport à 2015 ». `aria-label` du SVG : « Importations de thé de 2015 à 2025 : 11 579 tonnes en 2015, bond de 40 % en 2016, record provisoire de 19 625 tonnes en 2025 ».
3. **Survol de l'anneau 2025** ou de « record\* » : info-bulle sur le statut provisoire (publication récente, révisable ; avant 2025 le maximum était 18 659 t en 2021).
4. **État 1 — clic sur « café : 486 t » ou sur la courbe du café** : la courbe passe à 6 px, les 11 valeurs du café apparaissent (en tonnes, 24 px) ; second clic = retour. Détail à la demande, absent à l'état de repos.
5. **Bouton discret « Détails »** (désactivé par défaut) : superpose les deux bandes sauge de `fc1` — « moyenne 2015–17 : 14 987 t » et « moyenne 2023–25 : 18 430 t » — avec « +23 % entre les moyennes ». Information de l'auteur, absente du Canva ; **en tonnes**, pas en milliers.
6. Pas de légende cliquable (aucune légende sur le Canva) ; pas de tri ; pas de zoom.

## 10. Pièges de fidélité

1. **Ne pas mélanger `fc1` et le Canva** : pas de « 11,6 », pas de bandes, pas de « maximum (provisoire) », minimum en **vert** (en orange dans `fc1`).
2. **2025 provisoire** : anneau creux orange 26 px + segment pointillé 24/15 + « record\* » + « 2025\* » ; le Canva 11 a perdu ce marquage (disque plein, trait continu) : **ne pas le reproduire**, garder l'anneau à l'état 1. Décision laissée à l'auteur : marquer aussi le dernier segment du café en pointillé (le café 2025 est tout aussi provisoire) ; par défaut, café en trait plein comme sur Canva 11.
3. **Format français partout** : « 24 000 » et non « 24,000 » (Canva 11) ; « −15 % » avec `U+2212` et `U+00A0` ; « 11 579 t » avec `U+202F` et `U+00A0`.
4. **Années à afficher à l'état 1** même si le Canva 11 les rogne.
5. **Axe à zéro, 0 → 24 000, pas de 4 000** : ne pas tronquer (la hausse de 69 % depuis 2015 paraîtrait explosive ; le propos du titre est la hausse *lente*).
6. **Arrondis** : 39,597 % → « +40 % » ; −14,930 % → « −15 % » ; 18,055 % → « +18 % » : exacts (aucun double arrondi ici, contrairement à `sucre-importations`). 15 805,6285 t s'affiche « 15 806 t » dans l'info-bulle (pas « 15 805 »).
7. **Café = grains + soluble** (SH 0901 + 210111 + 210112), tonnes brutes. La part du soluble monte à 76 % en 2025 ; **2024 (1 609 t) et 2025 (1 608 t) sont presque égaux** : la courbe est plate à la fin alors que la composition change (soluble 826 → 1 215 t, grains 783 → 393 t) ; ne pas y lire une stagnation du café en général. Maximum du café : 2021 (1 618 t), non étiqueté.
8. **Feuille / étiquette « 19 625 t record\* »** : voir §6 ; garder l'étiquette entière et lisible (halo blanc de `charts.label`, ou zone du graphique à gauche de la feuille).
9. **Notes de l'orateur à corriger** (`data/notes.js`, produit par `tools/data/build_notes.py` depuis `src/script_oral.py`) : pour cet id, le champ `graphique` décrit l'**ancienne** slide « Volumes » (« À gauche le thé, à droite le sucre… barres orange… 2025 est hachurée ») ; `apercu_slides/slide_05.png` montre cette ancienne slide (deux diagrammes en barres thé et sucre, extrêmes en orange, 2025\* hachuré, « × 24 ») ; le champ ne correspond ni au Canva 10 (courbe du thé seule, anneau et pointillé) ni au Canva 11. À signaler à l'auteur des notes.
10. Apostrophes droites `'` (« jusqu'au »), espaces ordinaires dans le titre, comme dans le PPTX.
11. Les notions « bond en 2016 » et « hausse lente » sont des **lectures** des données : +39,6 % en 2016 est le plus fort mouvement de la période ; la croissance moyenne 2016 → 2025 est de +2,2 % par an (+21,4 % en 9 ans), soit moins que la population (≈ +3 % par an, sujet des slides suivantes).

## 11. Vérifications chiffrées pour le relecteur (DOM final, état 1)

Convention proposée : chaque marque porte `data-year`, `data-series` (`tea` | `coffee`), `data-value` (tonnes, valeur brute) ; adaptez les sélecteurs, pas les valeurs.

| Valeur / texte attendu | Où dans le DOM | Source |
| --- | --- | --- |
| titre « Thé : un bond en 2016, puis une hausse lente jusqu'au record provisoire de 2025 » | titre de la slide | Canva 10 / 11 |
| 11 disques/anneau du thé : 11579.346 · 16164.46 · 17218.443 · 17452.688 · 18579.591 · 15805.6285 · 18659.337 · 17424.0784 · 17327.1504 · 18338.8645 · 19624.79164 (2015 → 2025) | `[data-series=tea]` | CSV `quantite_t` |
| 11 points du café (état 1) : 485.554 · 788.853 · 843.618 · 1205.3124 · 1013.644 · 1037.346 · 1617.9605 · 777.686 · 934.0505 · 1609.156 · 1608.373437 | `[data-series=coffee]` | CSV `cafe_t` |
| « 11 579 t » + « minimum » ; « +40 % » ; « −15 % » ; « +18 % » ; « 19 625 t » + « record\* » | étiquettes sous/sur les années 2015, 2016, 2020, 2021, 2025 | `annotations[]` |
| état 1 : « café : 486 t » (2015) et « 1 608 t » (2025) ; état 0 : ces deux étiquettes et la courbe du café **absentes** | `ATAY.engine.go('the-importations', n)` | `annotations[].step` |
| graduations Y « 0 · 4 000 · 8 000 · 12 000 · 16 000 · 20 000 · 24 000 » ; graduations X « 2015 … 2024 · 2025\* » | axes | `meta.axis` |
| rapports de position (indépendants de l'échelle) : (y₀ − y(v)) / (y₀ − y(24 000)) = v / 24 000 ± 0,004 ; ex. 2025 : 0,8177 ; 2015 : 0,4825 ; 2016 : 0,6735 | centres des marques | échelle linéaire à zéro |
| couleurs calculées : courbe et disques du thé `#086536` ; anneau et « 19 625 t » `#B9782D` ; « 11 579 t », « +40 % », « −15 % », « +18 % » `#086536` ; légendes et café gris `#5E5B52` | styles | §4.4 |
| segment 2024 → 2025 pointillé (`stroke-dasharray` ≈ « 24 15 ») ; reste de la courbe plein | `<path>` | §4.2 |
| exactement 1 couleur d'accent orange : anneau 2025 + « 19 625 t » | DOM | §4.4 |
| absence de « 11,6 », de « moyenne », de « maximum (provisoire) » à l'état de repos | DOM | §4.5 |
| info-bulle 2016 : « 16 164 t » et « +39,6 % » ; 2020 : « 15 806 t » et « −14,9 % » ; 2025 : « 19 625 t », « provisoire » | survol | `tonnes`, `varPct` |

## 12. Recoupements effectués

* **Build** (`python tools/data/build_the-importations.py -v`) : **39 assertions** — titre Canva 10 = 11 ; `label` / `varLabel` des points (11 579 t … 19 625 t ; +39,6 % … +7,0 %) ; repères de grille du §6 retrouvés sur les deux images (Canva 10 : x 354 → 1739, y 345,3 / 874,9 ; Canva 11 : x 363 → 1846, y 333,0 / 901,0, à ±2,5 px) ; 11 années sans valeur manquante ; seule 2025 provisoire ; tonnes de thé : `commerce_annuel.csv` = `the_cafe_annuel.csv` ; café = grains + soluble ; minimum 11 579 t (2015) et record 19 625 t (2025) = `resultats.json` ; maximum avant 2025 = 2021 (18 659 t) ; variations à 0,1 % = `resultats.json` ; plus forte hausse 2016, plus forte baisse 2020, 2e hausse 2021 ; étiquettes du Canva (« 11 579 t », « +40 % », « −15 % », « +18 % », « 19 625 t », « café : 486 t », « 1 608 t ») ; graduations Y ; moyennes 2023–25 café 1 384 t / thé 18 430 t et 2015–17 café 706 t = `resultats_complements.json` ; moyennes triennales du thé 14 987 / 18 430 t, +23,0 % ; étiquettes de `fc1` en kt ; géométrie XML (222 · 307 · 1 548 × 638 ; 222 · 292 · 1 661 × 624, `visibleY` 0,911).
* **Lecture des points sur les images du PPTX** (dans le build) : Canva 10, 10 points du thé lus à **±29 t** de `D` (graduations détectées sur la grille) ; Canva 11, 11 points du thé à **±59 t** et 11 points du café à **±43 t** (image en basse résolution).
* **Lecture visuelle croisée** (images regardées une à une) : `fc1` — les 11 étiquettes en kt (11,6 · 16,2 · 17,2 · 17,5 · 18,6 · 15,8 · 18,7 · 17,4 · 17,3 · 18,3 · 19,6) = `D.tea[].tonnes / 1000` arrondies à 0,1 ; moyennes « 15,0 » et « 18,4 » = 14 987 t et 18 430 t ; Canva 10 — « 11 579 t », « minimum », « +40 % », « −15 % », « +18 % », « 19 625 t », « record\* », graduations 0 → 24 000 ; Canva 11 — « café : 486 t », « 1 608 t », « 24,000 » (anglais), années absentes.
* **Chargement** : `data/the-importations.js` exécuté dans `node` (`vm`, `window` simulé) : l'objet se charge et se relit en JSON pur.
* Hors figure, calculés pour ce document depuis le CSV : +39,597 % (2016) ; +21,41 % de 2016 à 2025 (+2,18 % par an) ; +13,45 % de 2016 à 2024 ; +69,5 % de 2015 à 2025 (`resultats.json → croissance_volumes.the.brute_2015_2025_pct`).
