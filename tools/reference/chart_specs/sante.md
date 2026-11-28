# Spécification du graphique — `sante` (slide « extra », n° 17 de la version d'origine)

> Document de travail pour (1) l'auteur de la slide qui reconstruit le graphique en D3 et (2) le relecteur indépendant qui contrôle sa fidélité.
> Données : `data/sante.js` (généré par `tools/data/build_sante.py`, 247 assertions). Figure d'origine : `figures/f15_sante.png|svg`
> (code : `src/04_graphiques.py::g_sante`). **La figure est la vérité visuelle** ; tout ce qui suit a été relu sur ses pixels, son SVG et son code.

| | |
| --- | --- |
| id / niveau | `sante` · `tier: 'extra'` · pas de slide Canva (`canva: null`) · slide 17 de `livrables/ATAY_presentation.pptx` |
| recette de mise en page | **R1 « Graphique + panneau »** (DESIGN.md) : carte blanche pour les deux panneaux, panneau olive à droite (KPI « 13 % » + points 01 / 02 / 03) |
| section | 3e verre — « Quel est le véritable impact ? » |
| type de graphique | **2 graphiques en courbes côte à côte** (petits multiples) : obésité (gauche), diabète (droite) ; Mauritanie orange + zone d'incertitude OMS, monde en pointillé gris |

## 1. Message de la slide

**Titre (source : `src/05_presentation.py`, slide « Santé »)**
« Le sucre fournit 13 % de nos calories ; l'obésité adulte a été multipliée par 3,5 depuis 1990 »

* Sous-titre d'origine : « Prévalence chez les adultes (%), standardisée sur l'âge, Mauritanie et monde ; zone orange : intervalle d'incertitude de l'OMS » — **à conserver comme légende du graphique** : « standardisée sur l'âge » distingue ces valeurs de la prévalence *brute* de la slide `diabete` (voir §9).
* Source d'origine : « OMS, Global Health Observatory (API GHO), estimations standardisées sur l'âge, 1990–2024 ; traitement du diabète : 30 ans et plus. FAOSTAT FBS 2023 (calories). Calculs de l'auteur. »
* Pastille d'origine « TROISIÈME VERRE · QUEL EST LE VÉRITABLE IMPACT ? » : remplacée par la navigation HARVEST.
* **Le titre a deux moitiés, dont une seule est dans le graphique.** « 13 % de nos calories » (FAOSTAT 2023) **n'est pas tracé** : il doit être porté par le panneau (KPI « 13 % », « des calories disponibles viennent du sucre (seuil OMS : 10 %) »). « Multipliée par 3,5 » = rapport des estimations centrales (24,085 / 6,869 = 3,507 ; avec les valeurs affichées 24,1 / 6,9 on obtient 3,49 : arrondi 3,5 dans les deux cas) ; il n'est pas écrit sur le graphique, on le lit entre l'étiquette « 6,9 % » et l'étiquette « 24,1 % ».
* **Ce que le graphique doit faire comprendre** : l'obésité des adultes mauritaniens a été multipliée par 3,5 en 34 ans et dépasse désormais la moyenne mondiale (24,1 % contre 16,2 %) ; le diabète a doublé (5,7 % → 11,6 %) mais reste *sous* la moyenne mondiale (14,1 %). Les zones d'incertitude sont larges, surtout pour le diabète.

## 2. Images de référence (chemins absolus)

* `/home/mady/Documents/cours/datastory-telling/project/atay-datastory/figures/f15_sante.png` (1848 × 1001 px, 220 dpi, fond transparent) et `.svg`
* `/home/mady/Documents/cours/datastory-telling/project/atay-datastory/apercu_slides/slide_17.png` (slide d'origine complète avec encadré) et `apercu_slides/planche.png`
* Aucune image dans `tools/reference/charts/` (graphique absent du PPTX Canva).
* Code de la figure : `src/04_graphiques.py` lignes 397–417 (`g_sante`).

## 3. Provenance des données

Chaîne : OMS GHO (API, fichiers `data_brut/oms_NCD_BMI_30A.json`, `oms_NCD_DIABETES_PREVALENCE_AGESTD.json`, `oms_NCD_DIABETES_TREATMENT_AGESTD.json`) → `src/02_preparer.py` → `data_prep/sante_oms.csv` → figure ; FAOSTAT FBS → `bilans_alimentaires_fao.csv` → `resultats.json`.

| Élément | Fichier / colonnes | Sélection / transformation |
| --- | --- | --- |
| Panneau gauche « Obésité » | `sante_oms.csv` : `indicateur = obesite_adultes_pct`, `zone ∈ {Mauritanie, Monde}`, `tranche_age = 18+`, `annee ≥ 1990`, colonnes `valeur`, `borne_basse`, `borne_haute` | 35 points 1990–2024 par zone (le CSV remonte à 1980 : **la figure coupe à 1990**) ; IMC ≥ 30, deux sexes |
| Panneau droit « Diabète » | `indicateur = diabete_prevalence_pct`, mêmes colonnes | 33 points 1990–**2022** par zone ; prévalence **standardisée sur l'âge**, 18 ans et plus |
| Zone orange | `borne_basse` / `borne_haute` de la **Mauritanie seulement** | intervalle d'incertitude OMS (le monde a aussi des bornes dans le CSV, **non dessinées**) |
| Étiquettes de fin et de départ | dernière / première valeur de chaque zone | arrondies à 1 décimale à l'affichage seulement |
| « 13 % » (titre, KPI) | `bilans_alimentaires_fao.csv` : `produit = sucre`, `annee = 2023`, `part_calories_pct_calc = 12,9715` ; `resultats.json` → `bilan_fao_2023.sucre_part_calories_pct = 13` | 377,39 kcal / 2 909,38 kcal par habitant et par jour (disponibilité, pas ingestion) |
| « ×3,5 » (titre) | `resultats.json` → `sante.obesite_x_1990_2024 = 3,5` | 24,085264 / 6,8685554 = 3,5066 |
| Panneau : 16 % / 40 % traités | `sante_oms.csv` : `diabete_traitement_pct`, 2022, 30 ans et plus : 15,64 % (Mauritanie) et 39,73 % (monde) | **absents de la figure** ; utilisés dans l'encadré d'origine |

`data/sante.js` : `panels[0]` (obésité) et `panels[1]` (diabète) ; chaque panneau a `series[]` dans l'**ordre de dessin** (`monde` puis `mauritanie`), `values[] = {year, value[, low, high]}` en valeurs OMS **brutes** (jamais arrondies), `endLabel`, `startLabel` (Mauritanie), `band`, `note` (panneau droit seulement). Les chaînes des étiquettes existent en version exacte (`figureLines`, `figureText`) et typographique (`lines`, `text`).

Valeurs de référence (`%`, valeurs brutes arrondies à 2 décimales ; Mauritanie [bas – haut] / Monde) :

| Année | Obésité Mauritanie | Obésité Monde | Diabète Mauritanie | Diabète Monde |
| --- | --- | --- | --- | --- |
| **1990** | **6,87** [5,04 – 8,96] → « 6,9 % » | 6,67 | **5,66** [2,79 – 9,63] → « 5,7 % » | 6,85 |
| 2000 | 11,40 [9,69 – 13,31] | 8,74 | 6,62 [3,82 – 10,25] | 8,24 |
| 2010 | 16,53 [14,51 – 18,85] | 11,49 | 8,07 [5,06 – 12,00] | 10,13 |
| 2020 | 21,56 [18,70 – 24,82] | 14,64 | 10,84 [5,25 – 18,70] | 13,24 |
| **2022** | 22,82 [19,52 – 26,40] | 15,37 | **11,61** [5,06 – 21,24] → « 11,6 % » | **14,15** → « 14,1 % » |
| **2024** | **24,09** [20,32 – 28,21] → « 24,1 % » | **16,17** → « 16,2 % » | *(pas de point)* | *(pas de point)* |

Relecture croisée faite : 28 lectures (courbes Mauritanie et Monde en 1990, 2000, 2010 et dernière année ; bornes de la zone orange en 2000, 2010 et avant-dernière année, dans les deux panneaux) **faites sur les pixels de f15** et comparées à `data/sante.js` : écart maximal 0,08 point de pourcentage (2 px).

## 4. Inventaire exhaustif de la figure

### 4.1 Format et zones de tracé

* Image 1848 × 1001 px, 220 dpi, fond transparent, Liberation Sans. **1 pt = 3,056 px de figure.**
* Deux zones de tracé identiques (en pixels de figure ; fraction de l'image) :
  * **gauche** : x 65,5 → 914,8 (0,0354 → 0,4950) ; y 68,7 → 940,5 (haut 0,0687 · bas 0,9396)
  * **droite** : x 989,6 → 1838,8 (0,5355 → 0,9950) ; mêmes y ; espace entre les deux ≈ 75 px.
* Mesure sur le PNG : spines gauches aux colonnes 65–66 et 989–990, bas aux lignes 940–941.
* Titres de panneau **dans l'image** (alignés à gauche sur le bord gauche de chaque zone, y 9 → 46 px) ; pas de légende encadrée ; pas de titre général.

### 4.2 Axes, grille, graduations (identiques dans les deux panneaux sauf mention)

| Élément | Valeur exacte |
| --- | --- |
| Titre du panneau gauche | « Obésité des adultes (IMC ≥ 30), % » — 12,5 pt, **gras**, `#171717`, aligné à gauche |
| Titre du panneau droit | « Diabète des adultes (18 ans +), % » — mêmes attributs |
| Axe y | 0 → 32 ; graduations 0, 5, 10, 15, 20, 25, 30 (pas de « 35 » : hors limite) ; **dessinées dans les deux panneaux** (échelles identiques, non partagées dans le code) ; étiquettes 11,5 pt `#5E5B52` ; pas de libellé d'axe (l'unité est dans le titre) |
| Axe x | domaine **1989 → 2036** (la droite loge les étiquettes de fin) ; graduations **1990, 2000, 2010, 2024** à gauche et **1990, 2000, 2010, 2022** à droite ; sans trait ; 11,5 pt `#5E5B52` |
| Grille | horizontale, une ligne par graduation y, `#DEDACB`, 0,7 pt, sous la zone orange et les courbes |
| Axes (spines) | gauche et bas, `#A7A396` ; haut et droite masqués |

### 4.3 Marques (ordre de dessin : grille → zone orange → courbes Monde puis Mauritanie → textes)

| Marque | Panneaux | Style exact |
| --- | --- | --- |
| **Zone d'incertitude** (`band`) | gauche : 1990–2024 ; droite : 1990–2022 | remplissage `#E9D3B5` à **60 % d'opacité** (≈ `#F2E5D3` sur blanc), sans contour ; entre `borne_basse` et `borne_haute` de la **Mauritanie** ; coupée verticalement à la dernière année ; **sous** les deux courbes |
| **Courbe Monde** (`monde`) | les deux | `#5E5B52`, **1,8 pt**, **pointillé** : trait 7,2 pt / vide 3,6 pt (4 × et 2 × l'épaisseur), extrémités plates ; **aucun marqueur** |
| **Courbe Mauritanie** (`mauritanie`) | les deux | `#B9782D`, **2,8 pt**, trait plein, **aucun marqueur**, jointures arrondies, dessinée en dernier (au-dessus) |

### 4.4 Étiquettes et annotations (texte EXACT de la figure)

Toutes en 10,5 pt (≈ 32 px de figure) sauf mention ; ancrage dans les unités des données.

| Panneau | Texte exact | Ancrage (x, y) | Alignement | Couleur | Graisse |
| --- | --- | --- | --- | --- | --- |
| gauche | `Mauritanie\n24,1 %` | (2024,8 ; 24,09) | gauche, centré vertical | `#B9782D` | **gras** |
| gauche | `Monde\n16,2 %` | (2024,8 ; 16,17) | gauche, centré vertical | `#5E5B52` | normal |
| gauche | `6,9 %` | (1990,5 ; **4,47** = 6,87 − 2,4) | gauche, ligne de base | `#B9782D` | normal |
| droite | `Mauritanie\n11,6 %` | (2022,8 ; 11,61) | gauche, centré vertical | `#B9782D` | **gras** |
| droite | `Monde\n14,1 %` | (2022,8 ; 14,15) | gauche, centré vertical | `#5E5B52` | normal |
| droite | `5,7 %` | (1990,5 ; **3,26** = 5,66 − 2,4) | gauche, ligne de base | `#B9782D` | normal |
| droite | `zone orange : intervalle d'incertitude OMS` | (1991 ; 28,5) | gauche, ligne de base | `#5E5B52` | normal, **9,5 pt** |

* Les nombres sont `valeur` arrondie à **1 décimale, virgule française**, suivie de « % » (espace ordinaire dans la figure ; **espace insécable recommandée**).
* L'étiquette de départ (« 6,9 % », « 5,7 % ») existe **pour la Mauritanie seulement** (pas pour le monde) et se place **sous** le début de la courbe.
* **Dans le panneau droit, les deux étiquettes de fin se touchent** (cadres 520–590 et 589–659 px de figure : 1 px d'écart, car 11,61 et 14,15 ne sont distants que de 2,5 points). À tailles de police agrandies, il faut décaler verticalement sans changer l'ordre (Monde au-dessus, Mauritanie en dessous) ni la valeur.
* La note « zone orange : … » n'est dessinée **que dans le panneau droit** mais explique la zone des **deux** panneaux.

### 4.5 Éléments absents ou conditionnels

* Aucune hachure, aucun astérisque « provisoire », aucune légende encadrée. Les valeurs OMS sont des **estimations modélisées** (la zone orange est leur incertitude).
* Pas de valeur au-delà de **2024** (obésité) ni de **2022** (diabète) : ne pas prolonger le panneau droit jusqu'en 2024.
* La bande du monde n'est pas dessinée ; aucune ligne de seuil (le « seuil OMS 10 % » concerne les calories, pas ces courbes).

## 5. Mise en page cible

* **Pas de slide Canva.** Version d'origine (13,333 × 7,5 po) : image en (0,6 po ; 2,22 po), 8,4 × 4,55 po ⇒ **x 86,4 · y 319,7 · l 1209,6 · h 655,2** px de scène ; encadré blanc d'origine (1339,2 ; 319,7), 493,9 × 662,4.
* **Cible recommandée (R1)** : titre Vidaloka 71 px (2 lignes) ; carte blanche arrondie contenant les **deux panneaux côte à côte** ; panneau olive `#648B33` à droite (KPI « 13 % » puis 01 Obésité / 02 Diabète / 03 Prudence) ; feuille en coin.
* **Dimensions minimales** : zone des deux graphiques ≥ **1150 × 620 px**. À 26 px, « Mauritanie » en gras mesure ≈ 155 px : prévoir une **colonne d'étiquettes de ≈ 165 px** à droite de chaque panneau (au lieu des 12 années vides de 1989–2036) ; chaque panneau garde ≥ 300 px de tracé. Si le panneau olive (≈ 560 px) rend la carte trop étroite, le réduire (≈ 480 px) ou le passer sous le graphique : **ne pas écraser les courbes**.
* **Tailles de texte** (ARCHITECTURE §8) : graduations ≥ 22 px, étiquettes/annotations ≥ 24 px, étiquettes de fin de la Mauritanie ≥ 26 px ; **ne pas convertir proportionnellement** (à 1209,6 px, 10,5 pt ≈ 21 px et la note 9,5 pt ≈ 19 px, sous le minimum). Titres de panneau ≥ 26 px gras.
* **Conserver** : les deux panneaux de même échelle y (0–32) et de même largeur ; la grille sur toute la largeur de chaque panneau ; les graduations x propres à chaque panneau (…2024 / …2022).
* **Contraste** : orange `#B9782D` sur blanc 3,63:1 (texte ≥ 24 px ou gras seulement) ; sur la zone orange (`#F2E5D3`) 2,92:1 — l'étiquette « 6,9 % » frôle la zone : lui donner un léger halo blanc plutôt que changer sa couleur. **Le KPI « 13 % » ne doit pas être orange sur le panneau olive** (1,1:1) : blanc (3,98:1) ou beige en grande taille. La couleur n'est jamais seule : étiquettes directes + pointillé pour le monde.

## 6. Séquence d'étapes narratives proposée (`steps: 2`, soit 3 états 0…2)

L'état final (2) doit être **identique à la figure d'origine**. (Alternative à 2 états si l'auteur préfère : fusionner 0 et 1.)

| État | Ce qui apparaît | Pourquoi |
| --- | --- | --- |
| **0 (entrée)** | Cadre des deux panneaux (titres, axes, grille) ; le panneau droit est atténué (≈ 35 %). Panneau gauche : la **zone orange** se déploie (fondu + ouverture verticale) puis la courbe **Mauritanie** se dessine de 1990 à 2024 ; étiquettes « 6,9 % » (départ) puis « Mauritanie 24,1 % » (arrivée). La note « zone orange : intervalle d'incertitude OMS » reste lisible à pleine opacité (elle explique cette zone). Panneau olive : KPI « 13 % » (compteur 0 → 13) avec « seuil OMS : 10 % ». | La première moitié du titre (13 % des calories) vit dans le panneau ; le graphique démarre par l'obésité : « multipliée par 3,5 ». |
| **1** | La courbe **Monde** en pointillé gris se dessine dans le panneau gauche ; étiquette « Monde 16,2 % ». Point 01 du panneau (« Obésité : 6,9 % → 24,1 % (1990–2024), au-dessus du monde (16,2 %) »). | La comparaison qui donne le sens : la Mauritanie est **au-dessus** du monde pour l'obésité. |
| **2** | Le panneau droit passe à pleine opacité : zone orange, courbe **Mauritanie** (5,7 % → 11,6 %), étiquettes « 5,7 % » et « Mauritanie 11,6 % », puis courbe **Monde** et « Monde 14,1 % ». Point 02 (« Diabète : … encore sous le monde (14,1 %), mais 16 % seulement des diabétiques traités (monde 40 %) ») puis 03 (« Prudence : … »). | Le contraste : pour le diabète, la Mauritanie reste **sous** le monde mais progresse vite ; la prudence (corrélation ≠ causalité) clôt la slide. |

Correspondance avec le script oral (`src/script_oral.py`, entrée 15, 45 s) : « 13 % des calories… seuil de 10 % » = état 0 ; « l'obésité est passée de 6,9 % à 24,1 % depuis 1990, au-dessus de la moyenne mondiale » = états 0–1 ; « le diabète a doublé, de 5,7 à 11,6 %, sous la moyenne mondiale, seuls 16 % des diabétiques sont traités » = état 2.

Facultatif (valeur déjà dans le titre) : badge « × 3,5 » entre « 6,9 % » et « 24,1 % » à l'état 0 ; par défaut non affiché.

## 7. Contenu d'info-bulle recommandé

Survol d'une année dans un panneau (repère vertical accroché à l'année, **synchronisé dans l'autre panneau** si l'année y existe) :

```
2010 · Obésité des adultes (IMC ≥ 30)
● Mauritanie : 16,5 %   (intervalle OMS 14,5 – 18,9 %)
● Monde : 11,5 %
```

```
2010 · Diabète des adultes (18 ans +, standardisé sur l'âge)
● Mauritanie : 8,1 %   (intervalle OMS 5,1 – 12,0 %)
● Monde : 10,1 %
```

* 1 décimale, virgule française ; l'intervalle seulement pour la Mauritanie (le monde n'en dessine pas). Survol de la zone orange : « Intervalle d'incertitude de l'OMS : 20,3 – 28,2 % (2024) ».
* Au-delà de 2022, le panneau droit n'a pas de survol (pas de donnée) ; en 2023 et 2024, l'info-bulle ne concerne que l'obésité.

## 8. Interactions recommandées

1. **Repère vertical synchronisé** sur l'année entre les deux panneaux (bornes 1990–2024 / 1990–2022) + info-bulle ci-dessus.
2. **Survol d'une étiquette de fin** (Mauritanie ou Monde) : met en avant la courbe et sa zone, atténue l'autre série.
3. **Clic sur « Monde »** : masque/affiche les courbes pointillées des deux panneaux.
4. **Survol de la zone orange** : tooltip de l'intervalle ; la note « zone orange : … » se souligne.
5. Accessibilité : `aria-label` du SVG en français résumant les 4 chiffres clés (« Obésité des adultes : Mauritanie de 6,9 % en 1990 à 24,1 % en 2024, monde 16,2 % ; diabète : Mauritanie de 5,7 % à 11,6 % en 2022, monde 14,1 % ») ; marques focalisables au clavier ; **ne pas capturer ← →**.

## 9. Pièges de fidélité

1. **Années de fin différentes** : obésité 1990–**2024**, diabète 1990–**2022** (graduations « 2024 » à gauche, « 2022 » à droite). Une échelle commune à 2024 est une erreur.
2. **Valeurs OMS brutes** tracées (6,8685554…) ; arrondi à 1 décimale **à l'affichage seulement** (« 6,9 % », « 24,1 % »…).
3. **Zone orange = Mauritanie seulement**, jamais le monde ; elle passe **sous** les deux courbes.
4. **Pointillé pour le monde** (4 ×/2 × l'épaisseur), trait plein pour la Mauritanie ; pas de marqueurs.
5. **Étiquette de départ pour la Mauritanie uniquement**, placée **sous** le début de la courbe (valeur − 2,4), non grasse.
6. **« Monde » est AU-DESSUS de la Mauritanie pour le diabète** (14,1 % contre 11,6 %) et **EN DESSOUS pour l'obésité** (16,2 % contre 24,1 %) : ne pas « redresser » les courbes ni les étiquettes.
7. **Deux mesures du diabète dans le deck** : cette slide montre la prévalence **standardisée sur l'âge** (5,7 % → 11,6 %), la slide `diabete` (Canva 22) la prévalence **brute** (4,4 % → 10,1 %). Les deux sont justes et différentes (cf. script oral : « elle diffère de la prévalence standardisée de la slide précédente (11,6 %) »). Garder « standardisée sur l'âge » dans la légende de cette slide.
8. **Deux mesures du traitement** : « 16 % seulement des diabétiques traités » ici (standardisé sur l'âge, 30 ans et plus, 15,6 %) et « 14 % traités » dans l'encadré d'origine de la slide `diabete` (brut, 30 ans et plus). À ne pas confondre.
9. « 13 % de nos calories » est une **disponibilité FAO** (flag I), pas une ingestion mesurée (le panneau l'écrit : « Prudence »). Le seuil de 10 % est celui de l'OMS pour les sucres libres.
10. « Multipliée par 3,5 » est un rapport de **valeurs centrales** ; les intervalles de l'obésité ne se chevauchent pas (1990 : 5,0–9,0 ; 2024 : 20,3–28,2) mais sont très larges pour le diabète (2022 : 5,1–21,2) : ne pas écrire que le diabète est « sous le monde » avec certitude (l'intervalle recouvre le monde). Le texte d'origine dit seulement « encore sous le monde ».
11. Zone orange pâle (`#F2E5D3` sur blanc) : ne pas la remplacer par une couleur saturée ; rester à 60 % d'opacité.
12. La note « zone orange : … » doit rester **dans le panneau droit, en haut à gauche** (x 1991, y 28,5).

## 10. Vérifications chiffrées pour le relecteur (DOM final)

Convention recommandée (à confirmer avec l'auteur) : marques `data-panel` (`obesity` | `diabetes`), `data-series` (`mauritanie` | `monde`), `data-year`, `data-value` ; zone : `data-low` / `data-high`.

| Valeur | Où elle doit apparaître | Test |
| --- | --- | --- |
| **24,1 %** | étiquette « Mauritanie 24,1 % » (panneau gauche) ; point 2024 (`24.085264`) | au bout de la courbe orange, juste à droite |
| **16,2 %** | étiquette « Monde 16,2 % » ; point 2024 du monde (`16.166909`) | sous la Mauritanie |
| **6,9 %** | étiquette de départ (gauche) ; point 1990 (`6.8685554`) | sous le début de la courbe |
| **11,6 %** · **14,1 %** · **5,7 %** | panneau droit : « Mauritanie 11,6 % », « Monde 14,1 % », « 5,7 % » ; points 2022 / 2022 / 1990 | « Monde » **au-dessus** de « Mauritanie » |
| **3,5** | titre : « multipliée par 3,5 » | ratio des valeurs brutes 24,085 / 6,869 = 3,507 (3,49 avec 24,1 / 6,9) |
| **13 %** | titre et KPI du panneau olive | compteur final = 13 |
| 35 · 33 | nombre de points par série : obésité 35, diabète 33 | `[data-panel][data-series]` |
| 28,2 / 20,3 · 21,2 / 5,1 | zone orange 2024 (obésité) : haut 28,2, bas 20,3 ; zone 2022 (diabète) : haut 21,2, bas 5,1 | sommets du polygone |
| 1990, 2000, 2010, **2024** · 1990, 2000, 2010, **2022** | graduations x gauche / droite | pas de « 2024 » à droite |
| 0, 5, …, 30 | graduations y de **chaque** panneau | pas de « 35 » |
| « Obésité des adultes (IMC ≥ 30), % » · « Diabète des adultes (18 ans +), % » | titres de panneau, gras | texte exact |
| « zone orange : intervalle d'incertitude OMS » | **une seule** occurrence, panneau droit | |
| Pointillé | seules les 2 courbes `monde` ont un `stroke-dasharray` | |
| Épaisseurs | Mauritanie 2,8 pt > Monde 1,8 pt (rapport 1,56) | |
| Zone | opacité 0,6, couleur `#E9D3B5`, sous les courbes | ordre du DOM / z-index |
| 6,9 % → 24,1 % · 5,7 % → 11,6 % · 16 % · 40 % · 10 % | panneau olive (`panelOriginal`) | recoupés par le script de génération |

Test de position : toute marque `data-value = v` doit être à `y(v) = y(0) − v/32 × hauteur de l'axe` (± 1 px) ; test appliqué à la figure d'origine (28 lectures, écart max 0,08 point).

## 11. Question « À votre avis ? » suggérée (`predict`, désactivée par défaut)

« Depuis 1990, par combien l'obésité des adultes a-t-elle été multipliée en Mauritanie ? » — options : × 1,5 · × 2 · **× 3,5** (oui) · × 5. Retour : « De 6,9 % à 24,1 % entre 1990 et 2024, au-dessus de la moyenne mondiale (16,2 %). »
