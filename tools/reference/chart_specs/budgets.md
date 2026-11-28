# Spécification du graphique « budgets » (Canva 20)

> Fichiers liés : `data/budgets.js` (données) · `tools/data/build_budgets.py` (regénère le fichier et rejoue 116 assertions, dont le rejeu de `g_budgets()`) ·
> figure d'origine `figures/f18_budgets_ministeres.png`. Tout ce qui est écrit ici a été relu sur les images (figure, image du PPTX, `ref-20.png`, aperçu de la
> version d'origine), mesuré par rejeu du code matplotlib (positions exactes de chaque barre et de chaque texte) ou recalculé ; les nombres viennent de `data/budgets.js`.

## 1. Message de la slide

**Titre Canva (exact, `ppt/slides/slide20.xml`)** : « En 2024, la facture thé + sucre (13,9 milliards MRU) vaut 2,5 fois le budget de la Santé »
(Vidaloka 53,22 pt = 71 px, noir `#000000`, centré, 2 lignes — coupure naturelle après « vaut » —, interligne 59,61 pt = 79,5 px, boîte x 77,4 · y 31,2 · 1 785,9 × 158,7 px).
Le titre est la seule parole de la slide Canva : ni sous-titre, ni source, ni encadré (ils existent dans la version d'origine, voir §11).

Ce que le graphique doit faire comprendre : en 2024, ce que le pays dépense pour importer du thé et du sucre — **13,94 milliards de MRU** (0,85 de thé + 13,09 de sucre) —
représente **2,5 fois le budget voté du ministère de la Santé (5,69)**, et 1,6 fois celui de l'Éducation nationale (8,69). Chaque année, 4 barres accolées : la facture (empilée : thé vert foncé
à la base, sucre olive au-dessus) puis trois budgets de ministères. La facture dépasse le budget de l'Éducation chaque année depuis 2022 ; en 2021 c'est l'inverse (6,87 contre 7,14).
Aucune barre n'est mise en valeur dans la figure : **la mise en évidence de 2024 vient du titre** (et, dans la version web, d'une étape d'animation).

## 2. Images de référence

| Rôle | Chemin | Remarque |
| --- | --- | --- |
| Figure d'origine (vérité visuelle) | `figures/f18_budgets_ministeres.png` (+ `.svg`) | 1 848 × 1 001 px, 220 dpi, fond transparent ; code : `src/04_graphiques.py`, `g_budgets()` (rejouée : **0 pixel de différence** avec le PNG du dépôt) |
| Image du PPTX | `tools/reference/charts/canva_slide20_chart_image23.png` | 1 664 × 901 px : **la même figure redimensionnée** (écart moyen mesuré 0,37 / 255 sur fond blanc, 2 pixels > 60 ; aucun texte, nombre ni couleur différent) |
| Rendu de la slide Canva | `tools/reference/slides/ref-20.png` | 1 920 × 1 080 px, polices exactes |
| XML de la slide | `tools/reference/pptx_unzipped/ppt/slides/slide20.xml` | position de l'image, du titre et des deux feuilles |
| Version d'origine (21 slides) | `apercu_slides/slide_15.png` | montre le sous-titre, la source et l'encadré « Ce qu'il faut retenir » d'origine ; **attention : ancienne image, la barre 2025\* y est hachurée** (voir §9 et §11) |

## 3. Provenance des données

| Fichier | Colonnes / clés | Usage |
| --- | --- | --- |
| `data_prep/commerce_annuel.csv` (produits `the` et `sucre`, 2021–2025) | `valeur_usd`, `taux_change_mru_usd`, `valeur_mru_calc` | facture = valeur déclarée UN Comtrade (HS 0902 thé, HS 1701 sucre) × taux de change annuel FAOSTAT (MRU par USD) |
| `data_prep/budgets_ministeres.csv` | `annee`, `titre`, `ministere`, `libelle_lf`, `budget_mru` | budgets **votés** (Lois de finances initiales 2021–2025), total du titre : 53 Santé · 25 Éducation nationale · 22 Agriculture |
| `data_prep/resultats_complements.json` | `budgets.{the,sucre,facture}_mds_mru`, `budgets_mds_mru`, `ratio_facture_*`, `cumul_*` | **valeurs réellement tracées** (milliards de MRU arrondis à 2 décimales) et rapports |
| `data_prep/resultats.json` | `annee_reference['2024'\|'2025']`, `simulation_2030.total_2024_musd` | recoupements (352 M USD en 2024 = slide « facture ») |

Chaîne : CSV → `src/03b_complements.py` → `resultats_complements.json` ; la figure lit ce JSON (valeurs arrondies à 2 décimales) et arrondit les étiquettes à 1 décimale.

| année | thé | sucre | facture (tracée) | étiquette | facture exacte | Éducation | Santé | Agriculture | MRU / USD |
| --- | ---: | ---: | ---: | :---: | ---: | ---: | ---: | ---: | ---: |
| 2021 | 0,88 | 5,99 | 6,87 | « 6,9 » | 6,869 | 7,14 (« 7,1 ») | 4,07 (« 4,1 ») | 2,52 (« 2,5 ») | 36,063 |
| 2022 | 0,84 | 10,99 | 11,83 | « 11,8 » | 11,828 | 7,35 (« 7,3 ») | 5,01 (« 5,0 ») | 2,83 (« 2,8 ») | 36,935 |
| 2023 | 0,82 | 11,01 | 11,83 | « 11,8 » | 11,831 | 7,57 (« 7,6 ») | 5,53 (« 5,5 ») | 4,12 (« 4,1 ») | 36,489 |
| 2024 | 0,85 | 13,09 | 13,94 | « 13,9 » | 13,935 | 8,69 (« 8,7 ») | 5,69 (« 5,7 ») | 4,04 (« 4,0 ») | 39,609 |
| 2025\* | 0,90 | 9,65 | 10,55 | « 10,6 » | 10,549 | 9,54 (« 9,5 ») | 6,21 (« 6,2 ») | 4,59 (« 4,6 ») | 39,740 |

Rapports (facture ÷ budget) tels que publiés dans `resultats_complements.json` (1 décimale) et sur valeurs exactes :

| année | ÷ Santé | exact | ÷ Éducation | exact | ÷ Agriculture | exact |
| --- | :---: | ---: | :---: | ---: | :---: | ---: |
| 2021 | × 1,7 | 1,687 | × 1,0 | **0,962** | × 2,7 | 2,722 |
| 2022 | × 2,4 | 2,363 | × 1,6 | 1,609 | × 4,2 | 4,186 |
| 2023 | × 2,1 | 2,138 | × 1,6 | 1,562 | × 2,9 | 2,871 |
| **2024** | **× 2,5** | **2,451** | × 1,6 | 1,603 | × 3,4 | 3,448 |
| 2025\* | × 1,7 | 1,698 | × 1,1 | 1,106 | × 2,3 | 2,299 |

Cumul 2021–2025 (encadré d'origine) : facture 55,0 · Santé 26,5 · Éducation 40,3 milliards de MRU.

### Utilisation de `data/budgets.js`

| Clé | Contenu | Usage dans le graphique |
| --- | --- | --- |
| `meta.axes.x` | `domain` [−0,55 ; 4,55] ; `bar_width` 0,2 ; `bar_centers` [−0,3 ; −0,1 ; 0,1 ; 0,3] (facture, Éducation, Santé, Agriculture autour de la graduation) ; `tick_labels` (« 2021 » … « 2025\* ») | échelle x, position des 4 barres de chaque groupe, graduations |
| `meta.axes.y` | `domain` [0 ; 17,5] ; `ticks` 0, 2 … 16 ; `label` | échelle y, grille |
| `series[]` | `id`, `label` (texte exact de la légende), `color`, `legend_bold`, `legend_color`, `value_color`, `value_bold` ; `parts` de la facture (thé / sucre) | couleurs, styles de légende et d'étiquettes |
| `rows[]` | par année : `bill.{tea_value, sugar_value, total_value, total_label, total_exact, tea_usd, sugar_usd}`, `education / health / agriculture.{value, label, mru, lf_label}`, `ratio`, `ratio_exact`, `fx_mru_per_usd`, `provisional` | **tracer `value`** ; **écrire `label`** (jamais recalculé) ; info-bulles |
| `meta.legend_note` | « dont thé (bas de la barre, vert foncé) » | note sous la légende |
| `highlights` | 2024 : `bill_value` 13,94 · `health_value` 5,69 · `ratio_health` 2,5 (`ratio_health_exact` 2,4511) · `ratio_education` 1,6 · `bill_above_education_since` 2022 · `cumul_2021_2025` | bracket « × 2,5 », info-bulles |
| `meta.texts` | titre, sous-titre, source, KPI, points 01–03 de la version d'origine (`present_in_canva: ["title"]`) | facultatif (panneau « Détails ») : absent de la slide Canva |
| `meta.asterisks` | sens de « 2025\* » et de « budget Agriculture\* » | notes de bas de graphique (optionnelles) |

## 4. Inventaire exhaustif de la figure

### 4.1 Cadre

* Toile 8,4 × 4,55 pouces à 220 dpi = 1 848 × 1 001 px, **fond transparent** (fond blanc sur la slide). Police d'origine : Liberation Sans ; version web : Work Sans (§9).
* Ni titre, ni sous-titre, ni source, ni cadre dans l'image. Conversion typographique de la slide Canva : 1 pt de la figure = **2,2713 px de scène** (image posée à l'échelle 0,7433).

### 4.2 Axes

| Élément | Valeur |
| --- | --- |
| Axe x | catégories 0…4, étendue **−0,55 → 4,55** ; **les 5 graduations sont étiquetées** : « 2021 », « 2022 », « 2023 », « 2024 », « 2025\* » (pas de saut d'une année sur deux, contrairement aux autres figures) ; 11,5 pt = 26,1 px, `#5E5B52`, centrées sous le milieu du groupe ; aucun trait de graduation |
| Axe y | étendue **0 → 17,5** ; graduations **0, 2, 4, … 16** (pas de « 18 » ni de « 17,5 ») ; 11,5 pt = 26,1 px, `#5E5B52`, alignées à droite à 13,6 px de l'axe |
| Libellé de l'axe y | « milliards de MRU (ouguiyas) », pivoté de 90°, 12 pt = 27,3 px, `#5E5B52`, centré sur la hauteur de l'axe |
| Traits d'axe | gauche (de y = 0 à 17,5) et bas uniquement, `#A7A396`, 0,8 pt = 1,8 px ; haut et droite absents |
| Grille | horizontale seulement (y = 2, 4 … 16), `#DEDACB`, 0,7 pt = 1,6 px, **derrière** les barres ; la ligne y = 0 est confondue avec l'axe du bas |

### 4.3 Marques

| Marque | Description |
| --- | --- |
| **25 rectangles** = 5 années × 5 (thé, sucre, Éducation, Santé, Agriculture) | largeur **0,2 unité = 50,3 px** de scène ; **accolées** (aucun écart dans un groupe ; 0,2 unité = 50,3 px entre deux groupes) ; sans bordure, sans ombre, sans coin arrondi, sans hachure |
| Groupe de l'année *i* | facture centrée à *i* − 0,3 ; Éducation à *i* − 0,1 ; Santé à *i* + 0,1 ; Agriculture à *i* + 0,3 (le groupe occupe de *i* − 0,4 à *i* + 0,4) |
| Facture (empilée) | **thé** `#086536` de 0 à `tea_value` ; **sucre** `#6E963D` de `tea_value` à `tea_value + sugar_value` (= `total_value`) |
| Éducation nationale | `#CDBF98` (sable) |
| Santé | `#B9782D` (orange : la couleur d'accent de la slide) |
| Agriculture | `#A7A396` (gris chaud) |
| **Carrés de légende** (4) | marqueurs carrés pleins, aire 90 pt² (côté 9,5 pt = 21,5 px) ; couleurs dans l'ordre : `#6E963D` (facture : l'olive du sucre, **pas** le vert foncé), `#CDBF98`, `#B9782D`, `#A7A396` ; centrés sur y = 16,4 ; x = −0,45 puis x suivant calculé par le script d'origine (voir §5) |

Aucune étiquette sur le segment de thé. Aucune mise en évidence de 2024 (toutes les années ont la même opacité et les mêmes styles).

### 4.4 Textes (exacts, tous présents dans l'image du PPTX)

**Étiquettes de valeur** (centrées sur la barre, ligne de base à **valeur + 0,25** milliard ; décimale = virgule, **un zéro final conservé**) :

| série | années 2021 → 2025\* | taille | graisse | couleur |
| --- | --- | --- | --- | --- |
| total facture (au-dessus du sucre) | `6,9` · `11,8` · `11,8` · `13,9` · `10,6` | 10 pt → 22,7 px | **gras** | `#086536` |
| Éducation nationale | `7,1` · `7,3` · `7,6` · `8,7` · `9,5` | 9 pt → 20,4 px | normal | `#5E5B52` |
| Santé | `4,1` · `5,0` · `5,5` · `5,7` · `6,2` | 9 pt → 20,4 px | **gras** | `#B9782D` |
| Agriculture | `2,5` · `2,8` · `4,1` · `4,0` · `4,6` | 9 pt → 20,4 px | normal | `#5E5B52` |

**Légende directe** (texte à droite de chaque carré, centré verticalement sur y = 16,4, aligné à gauche, début à 0,07 unité du carré) :

| texte exact | taille | graisse | couleur |
| --- | --- | --- | --- |
| `facture thé + sucre (import.)` | 10,5 pt → 23,8 px | **gras** | `#171717` |
| `budget Éducation nationale` | 10,5 pt → 23,8 px | normal | `#5E5B52` |
| `budget Santé` | 10,5 pt → 23,8 px | **gras** | `#171717` |
| `budget Agriculture*` | 10,5 pt → 23,8 px | normal | `#5E5B52` |
| `dont thé (bas de la barre, vert foncé)` (note sous la légende, ancrée à x = −0,45, ligne de base à y = 15,2) | 9,5 pt → 21,6 px | normal | `#086536` |

Autres textes : graduations de l'axe x (« 2021 » … « 2025\* ») et de l'axe y (« 0 » … « 16 »), libellé « milliards de MRU (ouguiyas) ». **Il y a 20 étiquettes de valeur + 4 libellés de légende + 1 note ; rien d'autre.**

### 4.5 Ce qui n'existe PAS dans la figure (à ne pas ajouter à l'état final « fidèle »)

* Aucun « × 2,5 », aucun rapport, aucune flèche : le message est dans le titre. Aucune hachure (même pas pour 2025\*, voir §11).
* Aucune étiquette de thé, aucune unité (« Md MRU ») dans les étiquettes, aucune source, aucun sous-titre, aucune note d'astérisque.
* Aucune conversion en USD : les budgets sont **votés en MRU**.

### 4.6 Éléments conditionnels

« **2025\*** » : l'astérisque marque l'année provisoire du **commerce** (statut CSV : « provisoire (publication récente, révisable) ») ; la **loi de finances 2025** est, elle, un budget voté. « **budget Agriculture\*** » : l'astérisque renvoie, dans la version d'origine, à « \*2021 : Développement rural » (titre budgétaire de 2021). Ni l'une ni l'autre note n'apparaît dans Canva.

## 5. Mise en page cible sur la slide Canva

* Image du graphique : x **305,4** · y **203,1** · largeur **1 373,7** · hauteur **744,4** px de scène (EMU 2 908 744 / 1 934 575 / 13 084 230 / 7 090 017 ; aucun recadrage ; écart d'échelle x/y 0,04 %).
  Titre : x 77,4 · y 31,2 · 1 785,9 × 158,7. Deux feuilles décoratives (même image `leaf`, rotation 23,65° ; celle du bas gauche est en miroir horizontal, celle de droite non) : boîte avant rotation x −93,2 · y 770,9 · 341,2 × 447,5 (bas gauche) et x 1 674,2 · y 551,9 · 116,2 × 152,4 (droite) — mêmes feuilles que les slides 17 et 18.
* Boîte du tracé (axes) sur la scène : **x 389,2 → 1 672,2 · y 209,9 (y = 17,5) → 902,2 (y = 0)** (précision ± 2 px, validée sur `ref-20.png` : bord gauche 389, axe bas 903–904, sommet de la facture 2024 à 352).
* Formules : `x_scène(u) = 389,2 + (u + 0,55) × 251,57` ; `y_scène(v) = 902,2 − v × 39,56` (v en milliards de MRU). Barre : 50,3 px de large ; centre du groupe *i* : 527,6 + 251,57 × *i* (527,6 · 779,1 · 1 030,7 · 1 282,3 · 1 533,8).
* Positions des sommets de barre (y scène) :

| année | thé (sommet) | facture (sommet) | Éducation | Santé | Agriculture |
| --- | ---: | ---: | ---: | ---: | ---: |
| 2021 | 867,4 | 630,4 | 619,7 | 741,2 | 802,5 |
| 2022 | 869,0 | 434,2 | 611,4 | 704,0 | 790,2 |
| 2023 | 869,8 | 434,2 | 602,7 | 683,4 | 739,2 |
| **2024** | 868,6 | **350,7** | 558,4 | **677,1** | 742,4 |
| 2025\* | 866,6 | 484,8 | 524,8 | 656,5 | 720,6 |

  x des barres du groupe 2021 (gauche → droite, bord gauche) : facture 426,9 · Éducation 477,2 · Santé 527,6 · Agriculture 577,9 (largeur 50,3 ; +251,57 par année).
* Étiquettes de valeur : ligne de base à `y_scène(v + 0,25)` (ex. « 13,9 » : y ≈ 340,8 ; « 5,7 » : y ≈ 667,2), centrées sur la barre.
* Légende (carrés à y ≈ 253,4) : carrés centrés à x = 414,4 · 804,0 · 1 158,3 · 1 349,0 ; textes alignés à gauche à x = 432,0 · 821,5 · 1 176,0 · 1 366,7 ; note « dont thé… » : x 414,4, ligne de base y ≈ 300,9. **Ces x viennent de la largeur Liberation ; en Work Sans (≥ 24 px) le 2ᵉ et le 3ᵉ libellé n'ont plus de marge (voir §9, piège 6) : recalculer l'espacement.**
* Gabarit des autres slides Canva à graphique (13, 17, 18) : le titre y est plus étroit ; ici le titre est large (1 785,9 px) et le graphique démarre plus haut (y 203) : respecter ces valeurs, ne pas « harmoniser ».
* Squelette existant : `js/slides/24-budgets.js` (généré par le convertisseur) pose déjà l'image provisoire `assets/img/_charts_original/budgets.png` dans `.duo-chart-slot` (left 305,38 · top 203,1 · 1 373,67 × 744,36 px) : les mêmes valeurs que ci-dessus. La reconstruction D3 remplace l'`<img>` par un SVG de **même boîte** (viewBox 1 373,67 × 744,36, origine = coin haut gauche de l'image) ; les coordonnées de ce paragraphe se convertissent en retranchant 305,4 (x) et 203,1 (y) : dans le repère du SVG, la boîte du tracé est **x 83,8 → 1 366,8 · y 6,8 → 699,1** (`x(u) = 83,8 + (u + 0,55) × 251,57` ; `y(v) = 699,1 − v × 39,56`).

## 6. Étapes narratives proposées (`steps: 2`, soit 3 états)

| État | Ce qui est visible (cumulatif) | Mouvement suggéré | Pourquoi |
| --- | --- | --- | --- |
| **0** (entrée) | axes, grille, libellé « milliards de MRU (ouguiyas) » ; légende réduite à **« facture thé + sucre (import.) »** + note « dont thé (bas de la barre, vert foncé) » ; **barres de la facture 2021 → 2025\*** (thé, puis sucre qui se pose dessus) et leurs totaux | barres qui poussent depuis l'axe, 700 ms, décalées de 120 ms ; chaque total en compteur (0 → valeur, une décimale, `kit.fr`) qui s'arrête exactement sur l'étiquette `total_label` | on pose d'abord ce que coûtent le thé et le sucre : 6,9 → 11,8 → 11,8 → **13,9** → 10,6 |
| **1** | + **budget Santé** (barres orange `#B9782D` + étiquettes « 4,1 » … « 6,2 ») et sa légende ; **focus sur 2024** : les autres années passent à 45 % d'opacité ; **bracket « × 2,5 »** entre le sommet de la facture 2024 (y 350,7) et celui de la Santé (y 677,1) | barres Santé qui poussent (500 ms, 80 ms d'écart) ; opacité 45 % en 300 ms ; accolade qui se trace (500 ms) puis « × 2,5 » (compteur de 1 à 2,5) | c'est le message du titre : 13,9 contre 5,7. Le « 2,5 » n'est **pas** dans la figure mais dans le titre et dans le KPI d'origine : c'est une reprise, pas une invention |
| **2** (final = figure) | + **Éducation nationale** (sable) et **Agriculture\*** (gris) avec leurs étiquettes ; légende complète ; toutes les années à pleine opacité ; bracket « × 2,5 » **retiré** | les deux séries entrent ensemble (500 ms) ; bracket qui se replie | on situe la facture par rapport aux autres postes : elle dépasse l'Éducation depuis 2022 (ne pas l'écrire sur la slide, le dire) |

`step(i)` idempotent ; `final()` et `?print` = état 2 = **la figure d'origine, sans ajout** ; `reduced` : états finaux immédiats. Entre l'état 1 et l'état 2, le créneau « Éducation » (à gauche de la Santé) est vide dans l'état 1 : c'est voulu (la barre y pousse ensuite), il ne faut pas déplacer la Santé.
Variante à 3 étapes si l'orateur veut isoler le thé : état 1 = faire clignoter une fois le segment vert foncé (« dont thé », 0,85) avant d'ajouter la Santé.

## 7. Contenu d'info-bulle recommandé (survol ou focus d'un groupe ou d'une barre)

```
2024                                                         (2025 : « 2025* — provisoire »)
■ Facture thé + sucre : 13,94 milliards MRU                  (pastille olive)
     dont thé 0,85 · sucre 13,09                             (≈ 351,8 M USD au taux de 39,61 MRU/USD — facultatif)
■ Budget Éducation nationale : 8,69 milliards MRU            (facture ÷ budget : × 1,6)
■ Budget Santé : 5,69 milliards MRU                          (facture ÷ budget : × 2,5)
■ Budget Agriculture : 4,04 milliards MRU                    (facture ÷ budget : × 3,4)
```

* Format : `kit.fr(valeur, 2)` (les 2 décimales **tracées**) + « milliards MRU » ; les rapports viennent de `rows[].ratio` (1 décimale, publiés) ; jamais recalculés depuis des valeurs arrondies.
* **Cas 2021, Éducation** : `ratio.education` vaut « 1,0 » mais `ratio_exact` vaut 0,962 : écrire « facture ≈ budget (× 0,96) — l'Éducation est légèrement au-dessus » et non « × 1,0 ».
* Survol d'une barre de ministère : ajouter le montant exact voté (`mru`, ex. « 5 685 439 232 MRU » avec U+202F) et « Loi de finances initiale 2024, titre 53 » ; survol du segment de thé : « dont thé : 0,85 milliard MRU » (rien d'autre).
* Au survol de « 13,9 » : « 13,94 milliards MRU, soit 351,8 M USD (slide « facture » : 352) » — facultatif ; 351,8 = `(tea_usd + sugar_usd) / 1e6` du fichier de données.

## 8. Interactions recommandées

1. **Survol / focus d'un groupe** : info-bulle ci-dessus ; les autres groupes passent à 55 % d'opacité ; réticule vertical discret sur la graduation de l'année.
2. **Légende cliquable** (4 boutons `aria-pressed`) : un clic isole la série (les autres à 25 %), un second clic revient à l'état normal ; la note « dont thé » reste attachée à la facture. N'agit pas sur les étiquettes de valeur (elles suivent leur barre).
3. **Survol de la paire facture / Santé d'une année** : accolade « × » avec le rapport publié de cette année (1,7 · 2,4 · 2,1 · 2,5 · 1,7), pour comparer toutes les années, pas seulement 2024.
4. **Clavier** : le graphique est focusable (`role="img"` + `aria-label` global), ← / → passe d'un groupe à l'autre, Échap ferme l'info-bulle ; chaque barre porte un `aria-label` (« 2024, facture thé + sucre : 13,94 milliards de MRU, dont thé 0,85 et sucre 13,09 », « 2024, budget Santé : 5,69 milliards de MRU »).
5. **Bouton « Détails »** (facultatif, jamais dans l'état de repos) : sous-titre, source, KPI « × 2,5 » et points 01 / 02 / 03 de la version d'origine (`meta.texts`).
6. Pas de conversion MRU ↔ USD interactive : le budget n'est donné qu'en MRU.

## 9. Pièges de fidélité

1. **Étiquettes = texte de la figure, jamais recalculé.** `label` et `total_label` sont les chaînes exactes : « 7,3 » (7,35 : le binaire place 7,35 à 7,3499… ; `toFixed(1)` et `kit.fr` donnent « 7,3 », mais `Math.round(x*10)/10` ou `Intl.NumberFormat` donneraient « 7,4 »), « 5,0 » et « 4,0 » (zéro final conservé), et surtout **« 10,6 » pour la facture 2025** : double arrondi (9,65 + 0,90 = 10,55 → 10,6) alors que la valeur exacte (10,549) donnerait 10,5.
2. **« × 2,5 » : ne jamais le recalculer depuis les valeurs affichées.** 13,9 ÷ 5,7 = 2,44 et 13,94 ÷ 5,69 = 2,4499 → « 2,4 » ; seule la valeur exacte (13,935 476 ÷ 5,685 439 = **2,4511**) donne 2,5. C'est juste, mais à 0,001 de la frontière 2,45 : utiliser `highlights.ratio_health` (2,5) et `rows[].ratio`, et si l'on affiche un rapport décimal plus fin, écrire « 2,45 ».
3. **La facture en 2025\* est pleine** (barre olive uniforme, thé vert foncé à la base) dans la figure actuelle et dans Canva. `apercu_slides/slide_15.png` (version d'origine) la montre **hachurée** : ancienne image, à ignorer. Seul l'astérisque de « 2025\* » signale le provisoire.
4. **Le carré de légende de la facture est olive `#6E963D`**, pas vert foncé ; le vert foncé n'apparaît que dans la base de chaque barre, expliquée par la note « dont thé (bas de la barre, vert foncé) » en vert foncé 9,5 pt. Ne pas teinter toute la barre.
5. **Texte de légende** : « facture thé + sucre (import.) » (avec l'abréviation et le point) ; « budget Éducation nationale » ; « budget Santé » ; « budget Agriculture\* » (astérisque collé). Gras + `#171717` pour la facture et la Santé ; normal + `#5E5B52` pour les deux autres.
6. **Largeur de la légende en Work Sans** : à 24 px, les 4 libellés font 338,5 · 323,0 · 158,0 · 229,9 px (Work Sans Regular/Bold, mesurés) contre 316,1 · 289,1 · 151,0 · 201,5 px en Liberation à 23,8 px. L'espace d'origine entre le début d'un libellé et le carré suivant est de 361 · 325 · 162 px : le 2ᵉ (323 px) et le 3ᵉ (158 px) frôlent le carré suivant (marge de 2 et 4 px). **Calculer la position de chaque carré à partir de la largeur mesurée du libellé précédent + 28 px**, au lieu de reprendre les x d'origine. Même précaution pour « dont thé (bas de la barre, vert foncé) » : 434 px à 24 px.
7. **Tailles minimales** (ARCHITECTURE §8) : les étiquettes d'origine font 20,4 px (Éducation, Santé, Agriculture) et 22,7 px (facture) sur la slide Canva, la note 21,6 px. Les passer à **24 px** (facture : 26 px gras) est autorisé ; vérifier les largeurs en Work Sans : « 13,9 » gras 26 px = 50,2 px pour une barre de 50,3 px (juste), « 10,6 » = 51,1 px (déborde de 0,8 px, sans conséquence). **Aucun chevauchement** à 24–26 px (mesuré) : l'écart horizontal minimal entre l'étiquette de la facture et celle de l'Éducation voisine est de 7,3 px (« 10,6 » / « 9,5 » en 2025\*, lignes de base à 40 px d'écart) ; en 2021, « 6,9 » et « 7,1 » sont presque à la même hauteur (10,6 px) mais séparées de 18 à 20 px.
8. **Ordre et accolement** : facture, Éducation, Santé, Agriculture de gauche à droite ; pas d'espace dans le groupe ; Éducation = la barre claire entre la facture et la Santé orange.
9. **L'axe y s'arrête à 17,5** mais la dernière graduation est **16** (la légende vit dans la bande 16 → 17,5, au-dessus de la barre la plus haute 13,94 + son étiquette).
10. Les budgets ne sont pas strictement le même ministère d'une année à l'autre (`lf_label`) : Éducation renommé en 2022 et en 2025 ; « Agriculture » = « Développement rural » en 2021 et « Agriculture et Souveraineté alimentaire » en 2025. La légende dit « Agriculture\* » pour cette raison.
11. Apostrophes droites (`'`) et espaces comme dans le PPTX : « (13,9 milliards MRU) » (pas de « de » devant MRU dans le titre, alors que l'axe dit « milliards de MRU (ouguiyas) »).

## 10. Vérifications chiffrées pour un relecteur (DOM final, état 2)

Attributs `data-*` recommandés : `data-year`, `data-series` (`tea` | `sugar` | `education` | `health` | `agriculture`), `data-value` (valeur tracée, 2 décimales : 0.88…), `data-label` (texte de l'étiquette).

| Valeur / texte | Où elle doit apparaître |
| --- | --- |
| titre : « En 2024, la facture thé + sucre (13,9 milliards MRU) vaut 2,5 fois le budget de la Santé » | titre de la slide (2 lignes, Vidaloka 71 px) |
| 25 rectangles ; couleurs `#086536` (thé) · `#6E963D` (sucre) · `#CDBF98` · `#B9782D` · `#A7A396` ; largeur 50,3 px (± 1) ; aucune bordure, aucune hachure | barres |
| thé 0,88 · 0,84 · 0,82 · 0,85 · 0,90 | segments `tea`, années 2021 → 2025\* |
| sucre 5,99 · 10,99 · 11,01 · 13,09 · 9,65 (sommets = thé + sucre : 6,87 · 11,83 · 11,83 · 13,94 · 10,55) | segments `sugar` |
| Éducation 7,14 · 7,35 · 7,57 · 8,69 · 9,54 | `education` |
| Santé 4,07 · 5,01 · 5,53 · 5,69 · 6,21 | `health` |
| Agriculture 2,52 · 2,83 · 4,12 · 4,04 · 4,59 | `agriculture` |
| étiquettes facture « 6,9 » · « 11,8 » · « 11,8 » · « 13,9 » · « 10,6 » (gras, `#086536`) | au-dessus de chaque barre de facture |
| étiquettes Éducation « 7,1 » · « 7,3 » · « 7,6 » · « 8,7 » · « 9,5 » ; Santé « 4,1 » · « 5,0 » · « 5,5 » · « 5,7 » · « 6,2 » (gras, `#B9782D`) ; Agriculture « 2,5 » · « 2,8 » · « 4,1 » · « 4,0 » · « 4,6 » | au-dessus des barres correspondantes ; **aucune étiquette sur le thé** |
| légende : « facture thé + sucre (import.) » · « budget Éducation nationale » · « budget Santé » · « budget Agriculture\* » + note « dont thé (bas de la barre, vert foncé) » | bande haute du tracé (y 241 → 306), carrés `#6E963D` · `#CDBF98` · `#B9782D` · `#A7A396` |
| graduations x « 2021 » · « 2022 » · « 2023 » · « 2024 » · « 2025\* » (5, toutes) ; graduations y « 0 » … « 16 » (pas de 2) | axes |
| libellé « milliards de MRU (ouguiyas) » | vertical, à gauche de l'axe y |
| positions (± 3 px) | sommet de la facture 2024 : y ≈ 351 (x centre 1 207) · sommet Santé 2024 : y ≈ 677 · sommet Éducation 2024 : y ≈ 558 · sommet de la facture 2021 : y ≈ 630 · axe du bas : y ≈ 902 |
| rapport publié 2024 : facture ÷ Santé = 2,5 ; ÷ Éducation = 1,6 ; ÷ Agriculture = 3,4 | info-bulle du groupe 2024 |
| 13,935 ÷ 5,685 = 2,4511 (arrondi « 2,5 ») ; 13,94 ÷ 5,69 = 2,4499 (piège « 2,4 ») | cohérence du titre |
| état 0 : 5 barres de facture, aucune barre de budget ; état 1 : + Santé, bracket « × 2,5 » ; état 2 : 25 rectangles, pas de bracket | `ATAY.engine.go('budgets', n)` |
| si le panneau « Détails » est affiché | « × 2,5 » · « 55 milliards MRU … contre 26,5 pour la Santé » · « depuis 2022 (× 1,6 en 2024) » |

## 11. Écarts et ambiguïtés

* **Titre et figure** : cohérents. 13,9 est bien la facture 2024 (0,85 + 13,09 = 13,94). Le rapport 2,5 repose sur les valeurs exactes (voir piège 2) : un spectateur qui divise les étiquettes (13,9 ÷ 5,7) trouve 2,44 — le dire à l'orateur (« à peu près 2,5 fois ») plutôt que corriger.
* **Version d'origine ≠ Canva** : l'aperçu `apercu_slides/slide_15.png` hachure la facture 2025\* ; la figure du dépôt, l'image Canva et `ref-20.png` ont une barre pleine. Fidélité à Canva.
* **Sous-titre, source, encadré** absents de Canva (décision de l'auteur) : texte exact dans `meta.texts`. Un détail utile à ne pas perdre : « **la facture est payée par les importateurs et les ménages, pas par l'État ; celle du thé est sous-évaluée (données miroirs)** » — c'est ce qui empêche de lire « 2,5 fois le budget » comme un coût pour l'État (le script oral le dit aussi : `src/script_oral.py`, clé « budget », champ « interpretation »). Recommandation : une phrase discrète en bas du graphique (« Comparaison d'ordre de grandeur : la facture est payée par les importateurs et les ménages, pas par l'État ») ou le bouton « Détails », jamais dans l'état de repos fidèle.
* **Astérisques sans note** : « 2025\* » (provisoire) et « budget Agriculture\* » (« \*2021 : Développement rural ») n'ont aucune note dans Canva ; les deux notes existent dans la version d'origine : les remettre en petit (≥ 20 px) lèverait l'ambiguïté sans rien inventer.
* **Budget voté ≠ dépensé** : ce sont des Lois de finances **initiales** (total du titre, fonctionnement + investissement sur ressources nationales), pas des exécutions. La facture 2025\* est une donnée de commerce provisoire, le budget 2025 est voté : leur comparaison reste un ordre de grandeur.
* **2021** : l'Éducation (7,14) dépasse la facture (6,87) ; `ratio.education` y vaut « 1,0 » (0,962 en réalité). « Depuis 2022 » (texte d'origine) est exact.
* **Aucun écart de format de nombre** entre la figure d'origine et l'image Canva (valeurs < 100, virgule décimale) ; la figure d'origine est déjà en français.
* **Reste à valider par l'auteur** : l'emplacement de la note de provenance (aucune dans Canva) et l'usage de l'accolade « × 2,5 » (reprise du titre).

## 12. Recoupements effectués (jeu de contrôle reproductible)

* `build_budgets.py` : **116 assertions** (titre Canva = titre reconstruit depuis `05_presentation.py` ; thé / sucre / budgets recalculés depuis les CSV et comparés à `resultats_complements.json` ; rapports 2,5 / 1,6 ; cumuls 55,0 / 26,5 / 40,3 ; 352 M USD en 2024 ; 20 étiquettes = celles lues sur la figure ; 25 rectangles, 25 textes, graduations, légende et carrés **rejoués** dans matplotlib ; PNG du dépôt = rendu du code, écart 0).
* **Lecture pixel indépendante de `f18_budgets_ministeres.png`** (grilles et axes détectés sur l'image, puis sommet de chaque barre) : 20 barres (facture totale, Éducation, Santé, Agriculture × 5 ans) à **0,017 milliard MRU** au plus des valeurs du fichier (ex. facture 2024 lue 13,94 ; Santé 2024 lue 5,69 ; Éducation 2021 lue 7,14) ; segments de thé lus 0,883 · 0,846 · 0,827 · 0,864 · 0,902 (fichier : 0,88 · 0,84 · 0,82 · 0,85 · 0,90).
* **Lecture visuelle des 20 étiquettes** de la figure : identiques aux `label` (y compris « 7,3 » pour 7,35, « 5,0 », « 4,0 », « 10,6 »).
* **Image du PPTX = figure** (redimensionnée) : écart moyen 0,37 / 255, 2 pixels > 60.
* **Position sur la scène** : sommets lus sur `ref-20.png` (facture 2024 : y = 352 ; base du sucre : 868 ; Éducation 2024 : 560 ; Santé 2024 : 679 ; axe gauche : x = 389 ; axe bas : y = 903–904) contre les valeurs calculées (350,7 · 868,6 · 558,4 · 677,1 · 389,2 · 902,2) : écart ≤ 2 px (décalage constant du rendu LibreOffice).
* Chargement : `data/budgets.js` exécuté dans `node` (`vm`, `window` simulé) : l'objet se charge, se relit en JSON pur et correspond exactement aux données calculées.
