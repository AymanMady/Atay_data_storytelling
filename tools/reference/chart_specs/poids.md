# poids — slide « extra » (version d'origine, slide 14) — huit produits alimentaires importés, moyenne 2023–2025

Spécification pour l'auteur de la slide (reconstruction D3) **et** pour le relecteur indépendant.
Données prêtes à l'emploi : `data/poids.js` → `const D = ctx.data['poids']` (généré par `tools/data/build_poids.py`, **57 assertions**, dont le rejeu de `g_poids()`).
Cette slide n'existe pas dans Canva : pas d'image PPTX ni de `ref-NN.png`. **La vérité visuelle est `figures/f13_poids_alimentaire.png`.** Elle se dessine selon la recette **R1 « Graphique + panneau »** (DESIGN.md).

## 1. Message de la slide

* **Titre (version d'origine, `src/05_presentation.py`, diapo 14)** — `D.meta.title` : **« Depuis 2023, le sucre coûte plus cher au pays que le blé »** (Vidaloka 71 px ; 1 688 px de texte : une ligne dans une boîte de 1 786 px, deux lignes dans une boîte de 1 336 px).
* Sous-titre d'origine : « Valeur annuelle moyenne 2023–2025 des principaux produits alimentaires importés, millions USD courants (sélection de 8 produits) ».
* Source d'origine : « UN Comtrade, déclarations de la Mauritanie (HS 0902, 1701), consulté le 16/11/2026 et HS 1001, 1006, 0402, 1507, 1511, 1512 ; importations totales et PIB : Comtrade et Banque mondiale (WDI). Calculs de l'auteur. »
* **Encadré d'origine « Ce qu'il faut retenir »** (`D.meta.texts`), à placer dans le panneau R1 (KPI + points 01 / 02 / 03) :
  * KPI : **« 7,3 % »**, légende « des importations de marchandises en 2024 (thé + sucre) » ;
  * 01 — « **Sucre vs blé :** 292 contre 236 M USD par an en moyenne (2023–2025). » ;
  * 02 — « **Poids macro :** 3,2 % du PIB en 2024, soit 68 USD (≈ 2 696 MRU) par habitant. » ;
  * 03 — « **Part moyenne 2020–2025 :** 6,1 % des importations totales. »
* Texte oral d'origine (script) : « huit grands produits alimentaires, après 2020 (valeurs comparables) : un ordre de grandeur robuste, pas un classement exhaustif ».

Ce que le graphique doit faire comprendre : parmi huit produits alimentaires importés, le **sucre arrive en tête avec 292 M USD par an** (moyenne 2023–2025), devant le **blé (236)** et l'huile de palme (192). Le thé, sujet de toute la présentation, ne pèse que **22 M USD** (7ᵉ rang sur 8) : le poids du sucre est le vrai sujet. « Depuis 2023 » se justifie année par année (sucre > blé en 2023, 2024 et 2025 ; en 2020–2022 le blé était devant) : **la figure ne montre que les moyennes**, la preuve par année est dans `D.sugar_vs_wheat` (§3).

## 2. Images de référence (chemins relatifs à la racine `atay-datastory/`)

| Rôle | Fichier |
| --- | --- |
| Figure d'origine, **vérité visuelle** (1 848 × 1 001 px, fond transparent, 220 dpi) | `figures/f13_poids_alimentaire.png` et `.svg` (code : `src/04_graphiques.py`, `g_poids()` ; rejouée : **0 pixel de différence**) |
| Slide d'origine complète (avec sous-titre, encadré, source) | `apercu_slides/slide_14.png` |
| Recette de mise en page R1 | `tools/reference/slides/ref-24.png` (« Brewing the Perfect Cup ») + `DESIGN.md` |

## 3. Provenance des données

| Fichier | Colonnes / clés | Usage |
| --- | --- | --- |
| `data_prep/importations_alimentaires_usd.csv` (index `annee`) | `Sucre`, `Blé`, `Huile de palme`, `Huile de soja`, `Lait et crème concentrés (poudre)`, `Riz`, `Thé`, `Huile de tournesol`, `Farine de blé` (USD) | moyenne 2023–2025 ÷ 10⁶ ; valeurs annuelles pour les info-bulles |
| `data_prep/resultats.json` | `poids.alim_moy_2023_2025_musd` (**valeurs tracées, entiers**), `poids.sucre_sup_ble_annees` [2023, 2024, 2025], `poids.part_importations_pct`, `poids.part_moy_2020_2025_pct`, `annee_reference['2024']` | barres, « depuis 2023 », encadré |
| `data_prep/commerce_annuel.csv` + `macro.csv` | `valeur_usd`, `valeur_mru_calc`, `importations_totales_usd`, `pib_usd`, `population` | recalcul des chiffres de l'encadré (7,3 % · 3,2 % · 68 USD · 2 696 MRU) |

Chaîne : CSV → `src/03_analyser.py` (`r(v / 1e6, 0)`) → `resultats.json` ; **la figure trace les entiers de `resultats.json`** (barres et étiquettes), pas les moyennes exactes.

| rang | produit (libellé de la figure) | colonne CSV | barre / étiquette | moyenne exacte | 2023 | 2024 | 2025\* | couleur de la barre |
| ---: | --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| 1 | Sucre | Sucre | **292** | 291,640 | 301,8 | 330,4 | 242,7 | `#B9782D` |
| 2 | Blé | Blé | 236 | 236,342 | 223,6 | 251,4 | 234,0 | `#AFC49A` |
| 3 | Huile de palme | Huile de palme | 192 | 191,859 | 155,4 | 155,9 | 264,3 | `#AFC49A` |
| 4 | Huile de soja | Huile de soja | 74 | 73,881 | 178,4 | 21,2 | 22,0 | `#AFC49A` |
| 5 | Lait en poudre | Lait et crème concentrés (poudre) | 65 | 64,931 | 52,5 | 69,8 | 72,4 | `#AFC49A` |
| 6 | Riz | Riz | 27 | 27,387 | 18,5 | 19,8 | 43,9 | `#AFC49A` |
| 7 | **Thé** | Thé | 22 | 22,198 | 22,4 | 21,4 | 22,7 | **`#086536`** |
| 8 | Huile de tournesol | Huile de tournesol | 7 | 6,846 | 1,8 | 6,7 | 12,0 | `#AFC49A` |

M USD courants. **Absente de la figure** : « Farine de blé » (moyenne 0,014 M USD, 0 une fois arrondie ; exclue en dur par `.drop("Farine de blé")` dans `g_poids()` : le code ne donne pas la raison, la valeur négligeable est la seule explication, et le code HS de la farine n'est pas cité dans la source d'origine).

« Depuis 2023 » année par année (`D.sugar_vs_wheat`, M USD) :

| année | sucre | blé | sucre > blé ? |
| --- | ---: | ---: | :---: |
| 2020 | 164,3 | 175,6 | non |
| 2021 | 166,2 | 219,7 | non |
| 2022 | 297,5 | 322,5 | non |
| **2023** | **301,8** | 223,6 | **oui** |
| 2024 | 330,4 | 251,4 | oui |
| 2025\* | 242,7 | 234,0 | oui (écart faible : +8,7) |

Chiffres de l'encadré (`D.kpi`) : 7,3 % des importations de marchandises en 2024 (thé + sucre ÷ importations totales) ; 3,2 % du PIB ; 68 USD ≈ 2 696 MRU par habitant ; moyenne 2020–2025 : 6,1 % (2020 : 6,7 · 2021 : 4,9 · 2022 : 6,3 · 2023 : 6,7 · 2024 : 7,3 · 2025 : 4,4).

### Utilisation de `data/poids.js`

| Clé | Contenu | Usage dans le graphique |
| --- | --- | --- |
| `meta.axes` | x : `domain` [0 ; 330], `ticks` 0, 50 … 300, `label` ; y : catégories, `bar_height` 0,65 ; `meta.value_label_offset` 4 | échelles, graduations, libellé |
| `products[]` (8, **dans l'ordre d'affichage de haut en bas**) | `label` (texte exact), `value` (longueur tracée), `value_label`, `exact`, `bar_color`, `value_color`, `value_bold`, `tick_color`, `tick_bold`, `role` (`accent` sucre · `subject` thé · `context`), `annual[]` (2023–2025) | barres, étiquettes, info-bulles |
| `sugar_vs_wheat[]` | 2020–2025 : `sugar_musd`, `wheat_musd`, `sugar_above` | popover « depuis 2023 » (facultatif) |
| `excluded[]` | « Farine de blé », 0 | note éventuelle (« sélection de 8 produits ») |
| `kpi` | 7,3 · 3,2 · 68 · 2 696 · 6,1 | panneau |
| `meta.texts` | titre, sous-titre, source, KPI, points 01–03 | panneau R1, sous-titre |

## 4. Inventaire exhaustif de la figure d'origine

### 4.1 Cadre et axes

* Toile 8,4 × 4,55 pouces à 220 dpi = **1 848 × 1 001 px**, fond transparent, police Liberation Sans (version web : Work Sans). Ni titre, ni sous-titre, ni légende, ni source, ni unité dans les étiquettes.
* Boîte du tracé : **x 307,5 → 1 838,8 · y 9,2 → 893,3** (px de la figure). `x_fig(v) = 307,5 + v × 4,6404` (v en M USD) ; bande *i* (0 = « Huile de tournesol » en bas … 7 = « Sucre » en haut) : centre `y_fig = 893,3 − (i + 0,7075) × 105,06`.
* **Axe x** : étendue **0 → 330** ; graduations **0, 50, 100, 150, 200, 250, 300** (pas de « 350 » ni de « 330 ») ; 11,5 pt = 35,1 px de figure, `#5E5B52`, centrées sous la graduation, sans trait ; libellé **« millions de dollars US par an (moyenne 2023–2025) »**, 12 pt = 36,7 px, `#5E5B52`, centré sous l'axe (x ≈ 1 073).
* **Axe y** : catégories (8) ; **aucun trait d'axe à gauche** (le filet vertical visible à x = 0 est la ligne de grille 0) ; libellés alignés à droite à 6 pt (18,3 px de figure) du début des barres (x = 289,2), 11,5 pt, `#5E5B52` — **« Sucre » en gras `#B9782D`**. Étendue y −0,7075 → 7,7075 (bandes de pas 1 ; marge extérieure 0,3825 de chaque côté ; barres de hauteur 0,65, soit `paddingInner 0,35` et `paddingOuter 0,3825` en `d3.scaleBand`).
* **Trait d'axe du bas** : `#A7A396`, 0,8 pt = 2,4 px (de x = 0 à 330) ; haut, droite et gauche absents. **Grille** : **verticale seulement** (x = 0, 50 … 300), `#DEDACB`, 0,7 pt = 2,1 px, derrière les barres, sur toute la hauteur du tracé ; pas de grille horizontale.

### 4.2 Marques (8 barres horizontales, hauteur 0,65 de la bande, sans contour, sans hachure)

| Rang | Barre | Longueur | Boîte dans la figure (x0, y haut, x1, y bas) | Couleur |
| ---: | --- | ---: | --- | --- |
| 1 | Sucre | 292 | 307,5 · 49,4 · 1 662,5 · 117,6 | **`#B9782D`** |
| 2 | Blé | 236 | 307,5 · 154,4 · 1 402,6 · 222,7 | `#AFC49A` |
| 3 | Huile de palme | 192 | 307,5 · 259,5 · 1 198,5 · 327,8 | `#AFC49A` |
| 4 | Huile de soja | 74 | 307,5 · 364,6 · 650,9 · 432,8 | `#AFC49A` |
| 5 | Lait en poudre | 65 | 307,5 · 469,6 · 609,1 · 537,9 | `#AFC49A` |
| 6 | Riz | 27 | 307,5 · 574,7 · 432,8 · 643,0 | `#AFC49A` |
| 7 | Thé | 22 | 307,5 · 679,8 · 409,6 · 748,0 | **`#086536`** |
| 8 | Huile de tournesol | 7 | 307,5 · 784,8 · 340,0 · 853,1 | `#AFC49A` |

Les barres sont tracées à la **valeur entière** (292, 236…), pas à la moyenne exacte. **Ordre de haut en bas : décroissant** (`sort_values()` croissant + `barh` = bas → haut). Sucre = couleur d'accent (orange), thé = vert foncé (le sujet), les six autres = sauge.

### 4.3 Textes (exacts)

**Étiquettes de valeur** : entier **sans unité**, à droite de la barre à `valeur + 4` (alignées à gauche, centrées verticalement sur la barre), 11,5 pt = 35,1 px de figure :

| Étiquette | Position (x gauche, fig. px) | Graisse | Couleur |
| --- | ---: | --- | --- |
| `292` | 1 681,1 | **gras** | `#B9782D` |
| `236` | 1 421,2 | normal | `#5E5B52` |
| `192` | 1 217,0 | normal | `#5E5B52` |
| `74` | 669,5 | normal | `#5E5B52` |
| `65` | 627,7 | normal | `#5E5B52` |
| `27` | 451,4 | normal | `#5E5B52` |
| `22` | 428,2 | normal | `#5E5B52` |
| `7` | 358,5 | normal | `#5E5B52` |

**Libellés de catégorie** (de haut en bas) : `Sucre` (gras, `#B9782D`) · `Blé` · `Huile de palme` · `Huile de soja` · `Lait en poudre` · `Riz` · `Thé` · `Huile de tournesol` (normal, `#5E5B52`). Autres textes : graduations « 0 » … « 300 », libellé de l'axe x. **8 étiquettes de valeur + 8 libellés + 7 graduations + 1 libellé d'axe ; rien d'autre.**

### 4.4 Ce que la figure ne contient PAS (à ne pas ajouter à l'état final « fidèle »)

* Ni « M USD » dans les étiquettes, ni mention « moyenne », ni rang, ni écart sucre − blé (« + 56 »), ni flèche, ni légende, ni titre d'axe y.
* Aucun détail annuel : « depuis 2023 » n'est **pas** visible dans l'image (voir §11).
* Pas de « Farine de blé » : 8 barres exactement.

## 5. Mise en page cible (recette R1 ; pas de slide Canva)

* **Version d'origine** (13,333 × 7,5 po → 1 920 × 1 080, 144 px/po) : image en **x 86,4 · y 319,7 · 1 209,6 × 655,2** (échelle 0,6545 : 1 pt de figure = 2,0 px) ; encadré blanc (1 339,2 ; 319,7) 493,9 × 662,4 ; KPI 40 pt (80 px) en (1 375,2 ; 345,6) ; sous-titre 12,5 pt en (86,4 ; 259,2) ; source 8,5 pt en bas.
* **Cible recommandée (R1)**, même gabarit que `par-habitant.md` §5 (à valider avec l'auteur des recettes) : titre Vidaloka 71 px ; **carte blanche arrondie x 165 → 1 245, y 300 → 1 010** (1 080 × 710) ; **panneau olive `#648B33`** x 1 285 → 1 800, y 300 → 1 010 (KPI « 7,3 % » puis points 01 / 02 / 03) ; feuille rognée en coin ; bloc olive décalé derrière la carte. Le **sous-titre d'origine** (unité « courants », « sélection de 8 produits ») gagne à rester en petit au-dessus du tracé : il n'est pas dans la figure.
* **Tailles de texte** (ARCHITECTURE §8, **pas** de conversion proportionnelle : à l'échelle de la carte, 11,5 pt ≈ 19 px) : graduations ≥ 22 px ; libellés de catégorie et étiquettes de valeur **24 px** (« Sucre » et « 292 » : 26 px gras) ; libellé de l'axe x 24 px. Mesures Work Sans : « Huile de tournesol » 24 px = **216,7 px** (le plus long libellé) ; « Sucre » gras 26 px = 73,6 px ; « 292 » gras 26 px = 47,0 px ; « millions de dollars US par an (moyenne 2023–2025) » à 24 px = 608 px.
* **Géométrie proposée dans la carte** (px de scène, à régénérer par `d3.scaleLinear` / `scaleBand`) : libellés de catégorie alignés à droite en **x = 430** (colonne de ≈ 235 px) ; axe vertical en **x = 448**, fin du tracé en **x = 1 215** (`x(v) = 448 + v × 2,324`, 0 → 330) ; tracé de **y = 330 à 900** (`pas de bande 67,74 px`, barres de 44,0 px). Centres de bande de haut en bas : 377,9 · 445,7 · 513,4 · 581,1 · 648,9 · 716,6 · 784,3 · 852,1 ; fins de barre : 1 126,7 · 996,5 · 894,3 · 620,0 · 599,1 · 510,8 · 499,1 · 464,3 ; étiquettes à `x(v + 4)` : 1 136,0 · 1 005,8 · 903,6 · 629,3 · 608,4 · 520,1 · 508,4 · 473,6 ; grille x = 448,0 · 564,2 · 680,4 · 796,6 · 912,8 · 1 029,1 · 1 145,3. L'étiquette « 292 » (fin à ≈ 1 183) tient dans la carte (1 245 − padding).
* **Espace libre** en bas à droite du tracé (x ≈ 700 → 1 215, y ≈ 540 → 880, à droite des barres courtes) : c'est là que se loge sans rien déplacer un éventuel popover (§8).
* Contraste : l'orange `#B9782D` sur blanc fait 3,63:1 (acceptable pour du texte ≥ 24 px gras) ; **sur le panneau olive `#648B33` il tombe à 1,1:1 : le KPI « 7,3 % » ne doit pas être orange sur olive** (blanc 3,98:1 ou beige `#F4F2E8`, en grande taille). La sauge `#AFC49A` (1,88:1 sur blanc) est conservée pour la fidélité : les barres sont étiquetées directement (aucune information portée par la couleur seule).

## 6. Étapes narratives proposées (`steps: 2` ⇒ états 0, 1, 2 ; état final = figure d'origine + panneau)

| État | Ce qui apparaît (cumulatif) | Mouvement | Raison |
| --- | --- | --- | --- |
| **0** (entrée) | titre, sous-titre, carte, axes, grille, libellé d'axe ; **les 7 barres hors sucre** (blé 236 en tête, … tournesol 7), la barre « Thé » en vert foncé, avec leurs étiquettes ; **la ligne du haut est réservée (vide)** | barres qui poussent de gauche à droite depuis l'axe (700 ms), de bas en haut (cascade 90 ms) ; valeurs en compteur (0 → valeur, entier) | on pose le décor : ce que le pays importe en aliments, dont le thé, minuscule |
| **1** | + **barre Sucre** (orange) qui pousse jusqu'à 292 et **dépasse la fin de la barre Blé** ; libellé « Sucre » et valeur « 292 » en gras orange ; un filet pointillé discret au niveau de la fin du Blé (x = 236) se prolonge jusqu'à la barre du sucre (disparaît en fin d'état) | la barre arrive en 900 ms (ease out) avec un léger dépassement final ; compteur 0 → 292 ; le filet se trace (400 ms) | c'est le titre : « le sucre coûte plus cher que le blé » (292 contre 236) |
| **2** (final) | + **panneau** : KPI « 7,3 % » (compteur 0 → 7,3 ; format français) et sa légende, puis points 01, 02, 03 en cascade (120 ms) | le panneau glisse depuis la droite (500 ms) | l'encadré d'origine arrive en dernier |

`step(i)` idempotent (l'état 2 inclut 0 et 1) ; `final()` et `?print` = état 2 ; `reduced` : états finaux instantanés. **Attention à l'état 0** : il montre volontairement un classement sans le sucre (le blé en tête) pour mieux faire surgir la réponse ; la ligne du haut doit rester visiblement **réservée** (grille et place vides) et le libellé « Sucre » absent, pour qu'un lecteur qui s'arrêterait là ne croie pas que le blé est premier (en mode « Défiler », l'état 0 peut durer longtemps).
**Question « À votre avis ? » suggérée** (`predict`, désactivée par défaut ; réponse = le chiffre du titre) : *« À votre avis, depuis quelle année le sucre coûte-t-il plus cher au pays que le blé ? »* — options : 2015 · 2020 (c'est l'année de la rupture de série du sucre : le blé reste devant, 175,6 contre 164,3) · **2023** (bonne réponse : 301,8 contre 223,6 M USD) · 2025.

## 7. Contenu d'info-bulle recommandé (survol ou focus d'une barre)

```
Sucre — 292 M USD par an en moyenne (2023–2025)
2023 : 301,8 · 2024 : 330,4 · 2025* : 242,7  (M USD)
1er des 8 produits sélectionnés
```

* Format : valeur tracée (entier) puis `annual` à 1 décimale (`kit.fr(x, 1)`), « 2025\* » avec l'astérisque (provisoire : « publication récente, révisable »). Rang = `rank` (« 7ᵉ des 8 » pour le thé). Pour les produits à forte variation, l'info-bulle est **le** moyen de montrer ce que la moyenne cache : huile de soja « 2023 : 178,4 · 2024 : 21,2 · 2025\* : 22,0 » ; huile de palme « 155,4 · 155,9 · 264,3 » ; riz « 18,5 · 19,8 · 43,9 ».
* Survol de **Sucre** ou **Blé** : ajouter « sucre contre blé, année par année » avec les 6 paires de `sugar_vs_wheat` (2020 : 164,3 contre 175,6 … 2023 : 301,8 contre 223,6 …) ; surligner les années où le sucre est devant (2023, 2024, 2025\*).
* Survol du **KPI « 7,3 % »** : « thé + sucre = 351,8 M USD en 2024, soit 7,3 % des importations de marchandises (3,2 % du PIB) » — la valeur 351,8 est celle de la slide « facture ».
* Survol de l'étiquette d'axe : « moyenne des valeurs annuelles 2023, 2024 et 2025 (2025 provisoire) ».

## 8. Interactions recommandées

1. **Survol / focus d'une barre ou de son libellé** : info-bulle ci-dessus ; les autres barres à 55 % d'opacité ; le libellé de la ligne se met en gras.
2. **Clic (ou Entrée) sur « Sucre » ou « Blé »** : popover dans l'espace libre du tracé (§5) avec une mini-courbe 2020–2025 de `sugar_vs_wheat` (deux lignes : sucre `#B9782D`, blé `#AFC49A` / `#5E5B52`) où **le croisement de 2023** est marqué ; légende directe, pas de couleur seule ; clic ailleurs ou Échap = fermeture. **Ajout interactif** (la figure n'a que les moyennes) : il explique le « depuis 2023 » du titre avec les chiffres de l'auteur, sans toucher à l'état de repos.
3. **Variante facultative** : sélecteur « moyenne 2023–2025 | 2023 | 2024 | 2025\* » qui recalcule les 8 barres à partir de `annual` (les barres se réordonnent par valeur ; la mention « moyenne » du libellé d'axe devient « année 2023 »…). À ne proposer que si l'auteur le veut : cela change la lecture du titre.
4. **Clavier** : le graphique est focusable (`role="img"` + `aria-label` : « Importations alimentaires moyennes 2023-2025, millions de dollars US par an : sucre 292, blé 236, huile de palme 192, huile de soja 74, lait en poudre 65, riz 27, thé 22, huile de tournesol 7 »), ↑ / ↓ passe d'une ligne à l'autre, Échap ferme l'info-bulle.
5. Chaque barre porte `data-product` (`sugar`, `wheat`, `palm_oil`, `soy_oil`, `milk_powder`, `rice`, `tea`, `sunflower_oil`) et `data-value` (292, 236…), chaque étiquette `data-label`.

## 9. Pièges de fidélité

1. **8 barres, pas 9** : « Farine de blé » est dans le CSV et dans `resultats.json` (0) mais pas dans la figure. Ne rien ajouter.
2. **Longueurs = entiers** (292, 236, 192, 74, 65, 27, 22, 7) : tracer `value`, pas `exact` (291,64 donnerait la même étiquette mais pas la même longueur au pixel). Étiquettes = `value_label` (entier, **sans « M USD »**, sans séparateur, valeurs < 1 000).
3. **« Lait en poudre »** est le libellé de la figure (la colonne s'appelle « Lait et crème concentrés (poudre) ») ; **« Huile de tournesol »** est le libellé le plus long (216,7 px à 24 px en Work Sans) : prévoir la colonne de libellés pour lui.
4. **Couleurs** : sucre orange `#B9782D` (barre **+ valeur + libellé en gras**) ; thé vert foncé `#086536` (**la barre seulement** : son libellé et sa valeur restent gris `#5E5B52`, normaux) ; six barres sauge `#AFC49A` ; étiquettes grises `#5E5B52`. Exactement **une** couleur d'accent.
5. **Ordre** : décroissant de haut en bas (Sucre, Blé, Huile de palme, Huile de soja, Lait en poudre, Riz, Thé, Huile de tournesol) ; piège de tri : `barh` trace de bas en haut. Le thé est **7ᵉ**, pas dernier (le tournesol est plus petit).
6. **Axe** : 0 → 330 avec la dernière graduation à 300 (la place sert à l'étiquette « 292 ») ; pas de trait d'axe à gauche mais **la ligne de grille 0 est visible** ; grille verticale uniquement ; unité dans le libellé de l'axe x seul.
7. **« Depuis 2023 » ≠ la figure** : les barres sont des **moyennes 2023–2025** ; l'argument « depuis 2023 » est année par année (sucre > blé en 2023, 2024, 2025 ; blé devant en 2020–2022). L'écart de 2025\* est faible (+8,7 M USD, année provisoire). Ne pas écrire « en 2023 le sucre valait 292 ».
8. **La moyenne masque de forts écarts annuels** : huile de soja 178 (2023) puis 21 et 22 ; huile de palme 155, 156 puis 264 ; riz 18, 20 puis 44 — l'info-bulle donne l'année, la barre reste la moyenne.
9. **Le KPI « 7,3 % » n'est pas celui des barres** : c'est la part de **thé + sucre** dans les importations de marchandises **en 2024** ; les barres sont la moyenne 2023–2025 de huit produits alimentaires. Ne pas les relier visuellement (pas de flèche du KPI vers une barre).
10. **Thé 22 ≠ 21,4** : 22 est la moyenne 2023–2025 (22,4 · 21,4 · 22,7) ; 21,4 est la valeur 2024 de la slide « facture ». Même remarque pour le sucre : 292 (moyenne) contre 330,4 (2024).
11. Séparateurs de nombres : aucun nombre de la figure n'atteint 1 000 ; dans le panneau, « 2 696 MRU » prend une espace fine insécable (U+202F) ; « 7,3 % » prend une espace insécable (U+00A0).
12. Apostrophes droites `'` et accents comme dans le PPTX : « Blé », « Thé », « Huile de tournesol ».

## 10. Vérifications chiffrées pour le relecteur (état final, étape 2)

Convention proposée : `data-product` et `data-value` sur chaque barre ; `data-label` sur chaque étiquette de valeur (ARCHITECTURE §8) ; adaptez les sélecteurs, pas les valeurs.

| Valeur attendue | Où dans le DOM | Source |
| --- | --- | --- |
| titre : « Depuis 2023, le sucre coûte plus cher au pays que le blé » | titre | `meta.title` |
| 8 barres de haut en bas : Sucre, Blé, Huile de palme, Huile de soja, Lait en poudre, Riz, Thé, Huile de tournesol | libellés de catégorie (ordre vertical) | `products[].label` |
| `data-value` = 292 · 236 · 192 · 74 · 65 · 27 · 22 · 7 | barres, dans cet ordre | `products[].value` |
| étiquettes « 292 » (gras, `#B9782D`) · « 236 » · « 192 » · « 74 » · « 65 » · « 27 » · « 22 » · « 7 » (normales, `#5E5B52`), sans unité | à `valeur + 4` à droite de la barre | `products[].value_label` |
| couleurs : sucre `#B9782D` ; thé `#086536` ; les 6 autres `#AFC49A` | remplissage des barres | `products[].bar_color` |
| libellé « Sucre » gras `#B9782D` ; les 7 autres normaux `#5E5B52` (dont « Thé ») | libellés de catégorie | `tick_bold`, `tick_color` |
| graduations « 0 » « 50 » « 100 » « 150 » « 200 » « 250 » « 300 » (7, rien d'autre) ; libellé « millions de dollars US par an (moyenne 2023–2025) » | axe x | `meta.axes.x` |
| grille verticale `#DEDACB` à x = 0, 50 … 300 ; trait d'axe `#A7A396` en bas seulement | DOM | §4.1 |
| rapports de longueur (± 1 px sur 1 000) : blé / sucre = 236 / 292 = 0,808 ; thé / sucre = 22 / 292 = 0,0753 ; tournesol / sucre = 7 / 292 = 0,024 | largeurs des barres | `products[].value` |
| positions (± 3 px, géométrie §5) : fin de la barre Sucre x ≈ 1 126,7 · fin du Blé x ≈ 996,5 · centre de la bande Sucre y ≈ 377,9 · axe vertical x ≈ 448 | si la géométrie proposée est reprise | §5 |
| info-bulle Sucre : « 292 » et « 2023 : 301,8 · 2024 : 330,4 · 2025* : 242,7 » ; Blé : « 236 » et « 2023 : 223,6 · 2024 : 251,4 · 2025* : 234,0 » ; huile de soja : « 178,4 » « 21,2 » « 22,0 » | survol | `annual[]` |
| popover : 6 années 2020–2025 ; sucre > blé exactement en 2023, 2024, 2025 | clic sur Sucre / Blé | `sugar_vs_wheat[].sugar_above` |
| panneau : KPI « 7,3 % » ; « 292 contre 236 M USD par an en moyenne (2023–2025) » ; « 3,2 % du PIB en 2024, soit 68 USD (≈ 2 696 MRU) par habitant » ; « 6,1 % des importations totales » | panneau | `meta.texts` |
| état 0 : 7 barres (pas de sucre) ; état 1 : 8 barres ; état 2 : + panneau | `ATAY.engine.go('poids', n)` | §6 |
| absence de « Farine de blé » et de toute 9ᵉ barre | DOM | §4.4 |

## 11. Écarts et ambiguïtés

* **Titre et figure** : cohérents (292 > 236). Mais **le titre parle d'une date (« depuis 2023 ») que la figure ne montre pas** (elle trace des moyennes 2023–2025) : la preuve est dans `sugar_vs_wheat` et n'apparaît dans aucune slide d'origine. Recommandation : le popover du §8 (ajout interactif, étiqueté comme tel) plutôt qu'un changement de la figure. Si l'auteur préfère rester strict, on ne montre que les barres et on le dit à l'oral.
* **« Farine de blé »** : exclusion codée en dur dans `g_poids()` sans commentaire ; la raison la plus plausible (0 M USD) est une déduction. À confirmer avec l'auteur si le point est soulevé.
* **Moyenne 2023–2025 incluant 2025 provisoire** : toutes les valeurs de 2025 sont « publication récente, révisable ». Le sous-titre d'origine ne le dit pas ; l'info-bulle le fait (« 2025\* »).
* **Sous-titre, source, encadré** absents de la figure (slide « extra » : seuls la figure et ses étiquettes sont tracées) : texte exact dans `meta.texts` pour le panneau R1.
* **KPI du panneau ≠ données du graphique** (voir §9, piège 9) : choix de l'auteur, à reprendre tel quel, sans relier le KPI à une barre.
* **Pas de comparaison avec la facture « thé + sucre »** : le thé (22) et le sucre (292) de cette slide sont des moyennes 2023–2025, la slide « facture » donne 21,4 et 330,4 (2024).
* **Reste à valider par l'auteur** : l'état 0 « sans sucre » (§6) ; l'emploi du popover ; l'emplacement du sous-titre.

## 12. Recoupements effectués (jeu de contrôle reproductible)

* `build_poids.py` : **57 assertions** (huit moyennes recalculées depuis le CSV = `resultats.json` ; étiquettes calculées = celles lues sur la figure ; sucre 330,4 / 242,7 et thé 21,4 = `annee_reference` ; années « sucre > blé » = [2023, 2024, 2025] ; 7,3 % · 3,2 % · 68 USD · 2 696 MRU · 6,1 % recalculés depuis `macro.csv` ; texte de la diapo 14 d'origine retrouvé mot pour mot ; **rejeu de `g_poids()`** : 8 barres (position, longueur, couleur), 8 étiquettes (texte, couleur, graisse), libellés d'axe, étendues ; PNG du dépôt = rendu du code, écart 0).
* **Lecture pixel indépendante de `f13_poids_alimentaire.png`** (grille verticale détectée sur l'image, fin de chaque barre) : 291,8 · 236,0 · 191,8 · 73,8 · 64,8 · 26,8 · 21,9 · 6,8 contre 292 · 236 · 192 · 74 · 65 · 27 · 22 · 7 (écart ≤ 0,23 M USD) ; couleurs relevées : `#B9782D` (sucre), `#086536` (thé), `#AFC49A` (six autres).
* **Lecture visuelle** de la figure et de l'aperçu d'origine : 8 libellés, 8 étiquettes, 7 graduations et le libellé d'axe identiques aux données.
* Position des textes mesurée par rejeu matplotlib (boîtes en px de la figure, §4) ; centres de bande vérifiés contre les graduations : pas de 105,06 px.
* Chargement : `data/poids.js` exécuté dans `node` (`vm`, `window` simulé) : l'objet se charge et se relit en JSON pur.
