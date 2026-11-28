# the-kg-hab — Canva 13 — lollipops « thé disponible par habitant, 2023 »

Spécification pour l'auteur de la slide (reconstruction D3) **et** pour le relecteur indépendant.
Données prêtes à l'emploi : `data/the-kg-hab.js` → `const D = ctx.data['the-kg-hab']` (généré par `tools/data/build_the-kg-hab.py`, qui se termine par 26 assertions).
Règle d'or : **la figure d'origine est la vérité visuelle** ; l'image du PPTX n'est qu'une illustration (voir §5).

## 1. Message de la slide

* **Titre Canva exact** (`ppt/slides/slide13.xml`, Vidaloka 53,22 pt = 71 px, noir `#000000`, interligne 59,61 pt = 79,5 px) :
  **« Le Mauritanien dispose de 3,3 kg de thé par an : 8 fois la médiane mondiale »**
  (identique au titre de la slide 4 de la version d'origine, `src/05_presentation.py`). Dans `D.meta.title`.
* Canva 13 ne contient **que** le titre et le graphique : ni sous-titre, ni source, ni encadré.
* Texte de la version d'origine, absent de Canva 13 (dans `D.meta.subtitleOriginal`, `D.meta.sourceOriginal`, `D.panelOriginal`) — à reprendre
  seulement en petit (note de bas de graphique ou info-bulle), jamais à la place du titre :
  * sous-titre : « Thé disponible pour l'alimentation, kg par habitant et par an, 2023 — pays producteurs de thé ou de maté non représentés » ;
  * source : « FAOSTAT, bilans alimentaires (FBS), 2023, 175 pays ; « thé » inclut le maté (convention FAO) ; valeurs estimées par la FAO (flag E). Calculs de l'auteur. » ;
  * encadré : KPI « 17e / 175 » (« rang mondial du thé disponible par habitant (2023) ») ; « Devant nous : presque uniquement des pays producteurs (Sri Lanka, Kenya, Chine, Turquie…). » ;
    « Thé : 2,0 × le Maroc, 2,7 × le Royaume-Uni. » ; « Sucre : 37,5 kg/hab., 21e sur 176, 1,5 × la médiane mondiale. »
* Durée prévue (script oral) : 40 s. Phrase de transition : « Ce niveau exceptionnel, comment évolue-t-il dans le temps ? ».

## 2. Images de référence (chemins relatifs à la racine du projet `atay-datastory/`)

| Rôle | Fichier |
| --- | --- |
| Figure d'origine, **vérité visuelle** (1848 × 1001 px, fond transparent) | `figures/f04_the_international.png` et `.svg` |
| Image placée dans le PPTX (1229 × 820 px, RGBA) | `presentation_web/tools/reference/charts/canva_slide13_chart_image17.png` |
| Rendu Canva 1920 × 1080 (polices exactes) | `presentation_web/tools/reference/slides/ref-13.png` |
| Slide de la version d'origine (avec encadré) | `apercu_slides/slide_04.png` |
| XML de la slide Canva | `presentation_web/tools/reference/pptx_unzipped/ppt/slides/slide13.xml` |

## 3. Provenance des données

Chaîne : FAOSTAT FBS 2023, élément « Food supply quantity (kg/capita/yr) », produit « Tea (including mate) » (flag **E** = estimation FAO, sur les 176 lignes du fichier)
→ `data_brut/fao_fbs_extrait_the_sucre.csv` → `src/02_preparer.py` → `data_prep/comparaison_internationale_2023.csv` (176 zones, 175 avec une valeur de thé : la Jamaïque n'en a pas)
→ `src/04_graphiques.py::g_international` → `figures/f04_the_international.png`.

| Donnée | Source exacte |
| --- | --- |
| valeur de chaque pays | `comparaison_internationale_2023.csv`, colonne `the_kg_hab_an` (2 décimales) |
| rang mondial de chaque pays | même fichier, colonne `rang_the` (méthode « min », sur 175) |
| médiane mondiale 0,41 | `resultats.json` → `international_2023.the_mediane` (= médiane recalculée des 175 valeurs) |
| sélection des pays + traduction française | dictionnaire `sel` de `g_international` (lu par `ast` dans le build, **aucune recopie**) |
| 17e / 175, × Maroc 2,0, × Royaume-Uni 2,7, × Sénégal 6,0 | `resultats.json` → `international_2023` |
| Maroc 1,62 · Sénégal 0,55 · France 0,21 · médiane 0,41 (recoupement) | `resultats_complements.json` → `the_cafe.fao_2023` |

Clés de `D` : `meta` (titre, textes d'origine, unité, drapeau FAO, notes), `median` (`value`, `label`, `n`, `labelPos`), `axis` (`x`: min, max, ticks, tickLabels français, label ;
`y`: min, max en indices de ligne), `countries[]` (`name`, `sourceName`, `value`, `label`, `order` 0 = haut, `row` 0 = bas, `role` highlight|peer, `rank`, `xMedian`),
`facts` (chiffres de l'encadré d'origine), `panelOriginal` (textes de l'encadré d'origine).
`label` est l'étiquette **exacte** de la figure : utilisez-la telle quelle (ne reformatez pas `value`).

## 4. Inventaire exhaustif de la figure d'origine

### 4.1 Cadre et axes

* Figure matplotlib 8,4 × 4,55 in, mise en page contrainte, PNG 220 dpi = 1848 × 1001 px. **Un seul graphique** (pas de titre de graphique, pas de légende : titre porté par la slide, annotations directes).
* Axe x : linéaire, **à zéro**, de 0 à **3,9** kg/hab/an. Graduations 0, 0,5, 1, 1,5, 2, 2,5, 3, 3,5 (pas de graduation à 3,9 : l'espace 3,5 → 3,9 sert à l'étiquette « 3,3 »).
  Mesuré sur la figure : x(0) = 269,0 px, x(3,5) = 1677,5 px, soit 402,46 px par kg ; l'axe du bas s'étend de x = 268 à 1839 px (y = 891,5 px).
  La figure écrit les graduations avec un point (« 0.0 … 3.5 ») : **recommandation : virgule française « 0,0 0,5 1,0 1,5 2,0 2,5 3,0 3,5 »** (`D.axis.x.tickLabels`).
* Titre de l'axe x, centré sous l'axe, gris `#5E5B52`, 12 pt : « Thé disponible pour l'alimentation, kg par habitant et par an (2023) ».
* Axe y : catégories (noms de pays) **alignées à droite** contre l'axe, sans trait d'axe (la ligne verticale de gauche est masquée), sans graduation ni marque.
  Coordonnée y = indice de ligne : France = 0 (bas) … Mauritanie = 11 (haut) ; bornes **−1,1 → 11,5** (marge basse 1,1 ligne pour l'étiquette de la médiane, marge haute 0,5 ligne).
  Pas entre lignes mesuré : 70,08 px (centres : Mauritanie y = 43,6 px … France y = 814,5 px).
* Grille : **verticale uniquement**, aux graduations (x = 0 compris), `#DEDACB`, 0,7 pt ; aucune grille horizontale. Ligne de bas d'axe : `#A7A396`. Pas de contour haut/droite.
* Graduations : longueur 0 (aucune marque), décalage 6 pt, texte `#5E5B52`, 11,5 pt.

### 4.2 Marques (12 lignes, du haut vers le bas)

Chaque ligne = un trait horizontal de x = 0 à x = valeur (3 pt) + une pastille ronde (s = 70 pt², Ø ≈ 25,6 px sur la PNG, au-dessus du trait, sans contour) de **même couleur** que le trait,
+ une étiquette de valeur à **x = valeur + 0,07**, centrée verticalement, alignée à gauche, 11,5 pt, **arrondie à 1 décimale** (virgule), + le nom du pays à gauche.

| Ligne | Pays (affiché) | Nom FAO (CSV) | Valeur | Étiquette | Rang mondial | × médiane (dérivé) | Couleur trait/pastille |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 (haut) | **Mauritanie** | Mauritania | 3,30 | « 3,3 » | 17e / 175 | 8,0 | `#B9782D` |
| 2 | Libye | Libya | 2,45 | « 2,5 » | 21e / 175 | 6,0 | `#AFC49A` |
| 3 | Irak | Iraq | 2,07 | « 2,1 » | 24e / 175 | 5,0 | `#AFC49A` |
| 4 | Maroc | Morocco | 1,62 | « 1,6 » | 27e / 175 | 4,0 | `#AFC49A` |
| 5 | Irlande | Ireland | 1,46 | « 1,5 » | 33e / 175 | 3,6 | `#AFC49A` |
| 6 | Royaume-Uni | United Kingdom of Great Britain and Northern Ireland | 1,23 | « 1,2 » | 40e / 175 | 3,0 | `#AFC49A` |
| 7 | Arabie saoudite | Saudi Arabia | 1,01 | « 1,0 » | 45e / 175 | 2,5 | `#AFC49A` |
| 8 | Égypte | Egypt | 0,76 | « 0,8 » | 57e / 175 | 1,9 | `#AFC49A` |
| 9 | Sénégal | Senegal | 0,55 | « 0,6 » | 69e / 175 | 1,3 | `#AFC49A` |
| 10 | Tunisie | Tunisia | 0,50 | « 0,5 » | 73e / 175 | 1,2 | `#AFC49A` |
| 11 | Algérie | Algeria | 0,46 | « 0,5 » | 81e / 175 | 1,1 | `#AFC49A` |
| 12 (bas) | France | France | 0,21 | « 0,2 » | 119e / 175 | 0,5 | `#AFC49A` |

Ordre = valeur décroissante (les lignes sont triées par valeur, **pas** par ordre alphabétique). « × médiane » = valeur ÷ 0,41, arrondi à 1 décimale : champ **dérivé**, non affiché dans la figure (réservé aux info-bulles).

### 4.3 Annotation de la médiane

* Ligne verticale **pointillée** à x = **0,41**, sur toute la hauteur de l'axe (de −1,1 à 11,5), `#5E5B52`, 1 pt, motif 3-3 (trait de 3 unités, vide de 3 unités). Elle passe **au-dessus des traits, sous les pastilles**.
  Mesurée sur la figure : x = 0,409 kg (±0,002).
* Texte « **médiane mondiale : 0,41 kg** », `#5E5B52`, 10,5 pt, non gras, aligné à gauche, ancré à (x = 0,46 ; ligne −0,75), donc **sous la ligne France, à droite de la ligne pointillée, au-dessus de l'axe** (`D.median.labelPos`).

### 4.4 Couleurs et styles

| Élément | Couleur / style |
| --- | --- |
| Mauritanie : trait, pastille, étiquette de valeur « 3,3 », nom de ligne | `#B9782D` ; textes en **gras** |
| 11 autres pays : trait, pastille | `#AFC49A` (sauge), même couleur trait/pastille |
| Étiquettes de valeur et noms des 11 autres pays | `#5E5B52`, normal |
| Ligne pointillée et texte de la médiane | `#5E5B52` |
| Grille verticale | `#DEDACB`, 0,7 pt |
| Axe du bas | `#A7A396` |
| Graduations et titre d'axe | `#5E5B52` |
| Fond | transparent (blanc de la slide) |

Une seule couleur d'accent (orange `#B9782D`) : c'est le « chiffre à retenir ». Police de la figure : Liberation Sans ; **police du deck : Work Sans**.

### 4.5 Ce que la figure ne contient PAS (à ne pas ajouter à l'état final « fidèle »)

Pas de légende ; pas de grille horizontale ; pas de contour sur les pastilles ; pas de décimale supplémentaire sur les étiquettes ; pas de rang ni de « × 8 » dans le graphique ;
pas de hachures ; pas de pays producteurs (Sri Lanka, Kenya, Argentine…) ; pas de « Mali ».

### 4.6 Éléments conditionnels

* **« Mali »** est dans la liste du script d'origine mais **absent des données FAO** : le filtre `[k for k in sel if k in comp.index]` l'écarte en silence. La figure a donc **12 pays, pas 13**. N'ajoutez ni Mali ni aucun autre pays.
* Aucune marque graphique d'estimation : le « flag E » (estimation FAO, valable pour tous les pays) n'apparaît que dans la source de la version d'origine.

## 5. Figure d'origine ≠ image du PPTX (mesuré) — recommandation : reconstruire depuis les données

L'image du PPTX est une **réillustration** (cartouches crème `#FDF7EA`, ombres douces) et **non** une figure exacte :

| Point | Figure d'origine | Image PPTX | Recommandation |
| --- | --- | --- | --- |
| Échelle x | linéaire, 402,46 px/kg | **non linéaire** : graduations 0,0 → 3,5 à x = 220,5 ; 353,5 ; 485,5 ; 614,5 ; 751,5 ; 891,5 ; 1030,5 ; 1172,5 px (écarts 133, 132, 129, 137, 140, 139, 142) | échelle linéaire de `D.axis.x` |
| Médiane | ligne à **0,41** | ligne tracée **sur la graduation 0,5** (x = 353 px) | ligne à **0,41**, donc **légèrement à gauche** de la grille 0,5 (c'est correct) |
| Positions des pastilles (lues sur l'axe de l'image) | exactes (écart ≤ 0,001 kg) | Libye ≈ 2,53 (vrai 2,45), Irak ≈ 2,22 (2,07), Maroc ≈ 1,81 (1,62), Irlande ≈ 1,60 (1,46), Royaume-Uni ≈ 1,34 (1,23), Arabie saoudite ≈ 1,12 (1,01), Égypte ≈ 0,84 (0,76), Sénégal ≈ 0,68 (0,55), Tunisie et Algérie toutes deux ≈ 0,55 (0,50 / 0,46), France ≈ 0,25 (0,21) | positions issues des **données** |
| Étiquettes de valeur | 3,3 · 2,5 · 2,1 · 1,6 · 1,5 · 1,2 · 1,0 · 0,8 · 0,6 · 0,5 · 0,5 · 0,2 | **identiques** | `D.countries[].label` |
| Séparateur des graduations | « 0.0 » (point) | « 0.0 » (point) | virgule française « 0,0 » |
| Plage de l'axe | 0 → 3,9 (graduations jusqu'à 3,5) | 0 → 3,5 (axe coupé à la dernière graduation ; le cartouche « 3,3 » dépasse) | 0 → 3,9 |
| Couleurs | Mauritanie `#B9782D` ; autres `#AFC49A` (trait = pastille) | Mauritanie pastille `#B3610A`, trait `#B76812` ; autres : pastille `#8BA865`, trait `#A7BE87` | jetons de la charte (`#B9782D`, `#AFC49A`). Option défendable : pastilles des 11 pays en `#8BA865` (teinte déjà dans le Canva) si le contraste sur blanc paraît insuffisant |
| Habillage des textes | texte nu | étiquettes dans des cartouches crème arrondis | cartouche discret (`#FDF7EA`, rayon 8–10 px) facultatif : il améliore la lisibilité sur la grille |

Les nombres affichés et l'ordre des lignes sont identiques dans les deux images ; seule la **géométrie** de l'image PPTX est approximative.

## 6. Mise en page cible dans la slide Canva 13 (scène 1920 × 1080 ; 1 px = 9525 EMU)

| Élément (XML) | x | y | largeur | hauteur |
| --- | --- | --- | --- | --- |
| Titre (TextBox 5), Vidaloka 71 px, 2 lignes, alignement gauche | 272,8 | 113,0 | 1336,0 | 158,7 |
| **Image du graphique** (Freeform 7) | **380,5** | **271,7** | **1057,8** | **705,2** (ratio 3:2 ; image 1229 × 820 × 0,861) |
| Feuille (Freeform 6), pivotée 23,65°, miroir horizontal | −100,5 | −1,9 | 341,2 | 447,5 |
| Bloc olive `#648B33` (groupe 2, carré arrondi, coin visible) | 1672,6 | −114,5 | 324,0 | 324,0 |

Repères mesurés sur `ref-13.png` : axe du bas y ≈ 886 ; ligne Mauritanie y ≈ 334 ; ligne France y ≈ 836 (pas ≈ 45,6 px) ; « 0,0 » à x ≈ 570 ; « 3,5 » à x ≈ 1390.

**Zone recommandée pour le graphique D3** : x 300 → 1620, y 290 → 1040 (≈ 1320 × 750 px, soit ≈ 25 % plus grand que l'image Canva ; ne touche ni la feuille ni le bloc olive).
Marges conseillées : gauche ≈ 260 px (noms de pays ; « Arabie saoudite » ≈ 215 px à 26 px), droite ≥ 60, haut ≈ 10, bas ≈ 110 (graduations + titre d'axe). Pas de ligne ≈ 50 px (12,6 unités de hauteur : 750 − 120 = 630 px).
Tailles de texte (px de scène, minimums de l'ARCHITECTURE) : graduations 22 · noms de pays 26 (Mauritanie 28 gras) · étiquettes de valeur 26 (Mauritanie 30 gras) · « médiane mondiale : 0,41 kg » 24 · titre d'axe 24.
Marques : traits 6 px (Mauritanie 8), pastilles Ø 22 (Mauritanie Ø 30). Ancrage D3 (géométrie identique à la figure) :

```js
const D = ctx.data['the-kg-hab'];
const x = d3.scaleLinear().domain([D.axis.x.min, D.axis.x.max]).range([0, iw]);   // 0 → 3,9 kg
const y = d3.scaleLinear().domain([D.axis.y.min, D.axis.y.max]).range([ih, 0]);   // y(c.row) = centre de la ligne (−1,1 → 11,5)
// étiquette de valeur : x(c.value + 0.07) ; texte de la médiane : x(D.median.labelPos.x), y(D.median.labelPos.row)
```

## 7. Étapes narratives proposées (`steps: 2` ⇒ états 0, 1, 2 ; état final = figure d'origine + « × 8 »)

| État | Ce qui apparaît | Raison |
| --- | --- | --- |
| **0** (entrée) | Titre ; cadre : grille, graduations, titre d'axe (fondu 300 ms). La ligne pointillée de la médiane **se dessine de haut en bas** (900 ms) puis son texte. Les **11 autres pays** poussent de gauche à droite, **du bas vers le haut** (France → Libye), décalage 80 ms, 700 ms par trait (easing `out`), pastille et étiquette en fin de course. La **ligne Mauritanie est réservée** (mise en page stable, rien n'est dessiné). | Poser d'abord l'échelle « ordinaire » : où se situent la médiane et les pays voisins ou comparables. |
| **1** | **Mauritanie** : le trait orange pousse de 0 à 3,3 (1 200 ms), la pastille voyage au bout, l'étiquette compte de « 0,0 » à « 3,3 » (format 1 décimale) et le nom de ligne apparaît en gras orange ; un anneau discret pulse une fois autour de la pastille. Les autres lignes ne bougent pas. | Révéler le chiffre à retenir en dernier : l'écart avec la médiane et avec tous les pays comparés devient visible d'un coup. |
| **2** | Accolade fine orange **entre la ligne pointillée (0,41) et la pastille (3,3)**, au-dessus de la ligne Mauritanie, avec le texte « × 8 » (mot du titre : « 8 fois la médiane mondiale »). | Ancrer la formule du titre dans le graphique. **Ajout dérivé du titre** (absent de la figure d'origine) : à valider par l'auteur ; sans lui, `steps: 1`. |

`step(i)` doit être idempotent : l'état 2 inclut tout l'état 1. `final()` = état 2 sans animation ; `?print` = état 2. `reduced` : états finaux instantanés.

Question « À votre avis ? » (optionnelle, réponse = chiffre du titre) : *« À votre avis, combien de kilos de thé un Mauritanien a-t-il à sa disposition par an ? »* — options : 0,4 kg (la médiane mondiale, 0,41), 1,2 kg (le Royaume-Uni, 1,23), **3,3 kg** (bonne réponse : 8 fois la médiane, 17e sur 175), 8 kg (« 8 », c'est le rapport à la médiane, pas des kilos).

## 8. Contenu d'info-bulle recommandé

Au survol (ou focus clavier) d'une ligne — zone de capture = toute la ligne, ≈ 50 px de haut :

* **Libye** (gras) · « 2,45 kg de thé par habitant et par an » · « 21e sur 175 pays » · « ≈ 6,0 × la médiane mondiale (0,41 kg) ».
* Mauritanie : « 3,30 kg … 17e sur 175 pays · 8,0 × la médiane » + mention « estimation FAO (flag E) ».
* Ligne pointillée : « Médiane des 175 pays : 0,41 kg par habitant et par an (FAO, 2023) ».
* Les deux lignes affichées « 0,5 » doivent donner 0,50 (Tunisie) et 0,46 (Algérie) : l'info-bulle porte les **2 décimales**.

## 9. Interactions recommandées

* Survol d'une ligne : trait épaissi (+2 px), pastille ×1,25, les autres lignes à 60 % d'opacité (la médiane reste intacte) ; info-bulle ci-dessus. Clic/toucher : épingle l'info-bulle ; `Échap` la ferme.
* Lignes focalisables au clavier (`tabindex="0"`, flèches ↑↓ pour passer d'une ligne à l'autre) avec `aria-label` français, p. ex. « Libye : 2,5 kilogrammes de thé par habitant et par an, 21e sur 175 pays ».
* `aria-label` du SVG : « Thé disponible par habitant et par an en 2023 : la Mauritanie, 3,3 kg, devant 11 pays comparés ; médiane mondiale 0,41 kg ».
* Pas de légende cliquable (aucune légende dans la figure). Pas de tri interactif : l'ordre par valeur **est** le message.

## 10. Pièges de fidélité

1. **12 pays, pas 13.** « Mali » est dans le code mais pas dans les données. Ne rien ajouter.
2. **Arrondis** : 2,45 → « 2,5 » et 0,55 → « 0,6 » (le binaire flottant place 2,45 et 0,55 légèrement au-dessus) ; Tunisie (0,50) et Algérie (0,46) affichent **toutes deux « 0,5 »**. Utiliser `label`, jamais `toFixed` sur une valeur déjà arrondie. (Contrôle fait : `toFixed(1)` donne ici les mêmes 12 étiquettes, mais cela ne vaut que pour ces valeurs.)
3. **La médiane est à 0,41**, pas à 0,5 : l'image du PPTX la trace à tort sur la graduation 0,5. Rapport visuel Mauritanie / médiane = 3,30 / 0,41 = 8,05 (« 8 fois »).
4. **Mesure FAO ≠ importations** : 3,3 kg est une *disponibilité alimentaire estimée* (flag E), pas une quantité importée. La slide `par-habitant` (version complète, un peu plus loin dans le premier verre) parle d'importations par habitant : 3,65 → 3,56 kg. Deux grandeurs voisines, **non interchangeables**.
5. **Sélection** : les 12 pays sont des non-producteurs ; les 16 pays « devant nous » (Sri Lanka 51,69 ; Kenya 34,78 ; Argentine ; Paraguay ; Turquie 19,98 ; Chine 10,82…) ne figurent pas. Le sous-titre d'origine le dit ; Canva 13 l'a retiré : une note courte « pays producteurs de thé ou de maté non représentés » est recommandée (information d'origine, rien d'inventé).
6. **Ordre** : Mauritanie en haut, tri décroissant. Axe à zéro, 0 → 3,9 (garder la place de l'étiquette « 3,3 »).
7. Les textes « × 8 », « 17e / 175 », « × Maroc… » n'existent pas dans le graphique d'origine : s'ils sont ajoutés, ce sont des ajouts signalés (étape 2, info-bulle).
8. Apostrophes droites `'` dans les textes (comme dans tout le PPTX) ; « médiane mondiale : 0,41 kg » avec espace avant « : » comme dans la figure.

## 11. Vérifications chiffrées pour le relecteur (état final, étape 2)

Convention proposée : chaque ligne porte `data-country` et `data-value` (ARCHITECTURE §8) ; adaptez les sélecteurs, pas les valeurs.

| Valeur attendue | Où dans le DOM | Source |
| --- | --- | --- |
| titre : « Le Mauritanien dispose de 3,3 kg de thé par an : 8 fois la médiane mondiale » | titre de la slide | Canva 13 |
| 12 lignes, de haut en bas : Mauritanie, Libye, Irak, Maroc, Irlande, Royaume-Uni, Arabie saoudite, Égypte, Sénégal, Tunisie, Algérie, France | noms de ligne (ordre vertical = tri décroissant) | `countries[].name` |
| `data-value` = 3.3 · 2.45 · 2.07 · 1.62 · 1.46 · 1.23 · 1.01 · 0.76 · 0.55 · 0.5 · 0.46 · 0.21 | marques, dans cet ordre | CSV `the_kg_hab_an` |
| étiquettes « 3,3 » · « 2,5 » · « 2,1 » · « 1,6 » · « 1,5 » · « 1,2 » · « 1,0 » · « 0,8 » · « 0,6 » · « 0,5 » · « 0,5 » · « 0,2 » | texte à droite de chaque pastille | `countries[].label` |
| « médiane mondiale : 0,41 kg » | texte sous la ligne France, à droite de la ligne pointillée | `median.label` |
| ligne pointillée à x = 0,41 (±1 px d'écart avec x(0,41)) ; ratio de position Mauritanie / médiane = 8,05 ± 0,1 | `<line>` de la médiane ; pastille Mauritanie | `median.value` |
| graduations « 0,0 » … « 3,5 » (8 valeurs, pas 0,5) | axe du bas | `axis.x.tickLabels` |
| titre d'axe « Thé disponible pour l'alimentation, kg par habitant et par an (2023) » | sous l'axe | `axis.x.label` |
| exactement 1 couleur d'accent `#B9782D` (Mauritanie : trait, pastille, étiquette, nom) ; les 11 autres en `#AFC49A` / `#5E5B52` | styles calculés | §4.4 |
| absence de « Mali » et d'un 13e pays | DOM | §4.6 |
| état 0 : 11 lignes tracées + ligne Mauritanie vide ; état 1 : 12 ; état 2 : « × 8 » visible | `ATAY.engine.go('the-kg-hab', n)` | §7 |
| info-bulle Mauritanie contient « 3,30 » et « 17e sur 175 » ; Libye contient « 2,45 » et « 21e sur 175 » ; Tunisie « 0,50 » ; Algérie « 0,46 » | survol | `value`, `rank` |
| marque Mauritanie : `data-value="3.3"` ; son étiquette = « 3,3 » = le « 3,3 » du titre | DOM | `facts` |

## 12. Recoupements effectués (jeu de contrôle reproductible)

* Build : 26 assertions (titre Canva = titre reconstruit depuis `05_presentation.py` ; 3,3 = `resultats.json` = `resultats_complements.json` ; médiane 0,41 recalculée sur 175 pays ; rang 17 recalculé ; 8,05 → « 8 » ; × Maroc 2,0 ; × Royaume-Uni 2,7 ; × Sénégal 6,0 ; Maroc 1,62 / Sénégal 0,55 / France 0,21 ; étiquettes = celles lues sur la figure ; géométrie conforme au code d'origine).
* Chargement : `data/the-kg-hab.js` exécuté dans `node` (`vm`) avec `window` simulé : l'objet se charge, coexiste avec les deux autres fichiers et se relit en JSON pur.
* **Lecture pixel de `f04_the_international.png`** (centres des 12 pastilles, graduations détectées sur la grille) comparée aux valeurs du fichier : écart maximal **0,001 kg** sur 12 valeurs (Mauritanie 3,300 ; Libye 2,450 ; Irak 2,070 ; Maroc 1,620 ; Irlande 1,459 ; Royaume-Uni 1,230 ; Arabie saoudite 1,009 ; Égypte 0,759 ; Sénégal 0,549 ; Tunisie 0,500 ; Algérie 0,460 ; France 0,209) ; ligne de la médiane lue à 0,409.
* Lecture visuelle des étiquettes de la figure : identiques aux 12 `label`.
