# Spécification du graphique — `menages` (slide « extra », n° 16 de la version d'origine)

> Document de travail pour (1) l'auteur de la slide qui reconstruit le graphique en D3 et (2) le relecteur indépendant qui contrôle sa fidélité.
> Données : `data/menages.js` (généré par `tools/data/build_menages.py`, 136 assertions). Figure d'origine : `figures/f14_menages_prix.png|svg`
> (code : `src/04_graphiques.py::g_menages`). **La figure est la vérité visuelle** ; tout ce qui suit a été relu sur ses pixels, son SVG et son code.

| | |
| --- | --- |
| id / niveau | `menages` · `tier: 'extra'` · pas de slide Canva (`canva: null`) · slide 16 de `livrables/ATAY_presentation.pptx` |
| recette de mise en page | **R1 « Graphique + panneau »** (DESIGN.md) : carte blanche pour le graphique, panneau olive à droite (KPI + points 01 / 02 / 03) |
| section | 3e verre — « Quel est le véritable impact ? » |
| type de graphique | 3 courbes avec marqueurs, indices base 2019 = 100, 2016–2025, étiquettes directes (pas de légende) |

## 1. Message de la slide

**Titre (source : `src/05_presentation.py`, slide « Ménages »)**
« Au marché, le kilo de sucre est passé de 25 à 40 MRU et n'a pas baissé avec le cours mondial »

* **Écart à signaler** : le brief de la mission cite « … n'a pas baissé *comme* le cours mondial ». Cette variante n'existe **nulle part** dans le projet (recherche faite dans le code, la documentation et le texte des PPTX/DOCX de `livrables/` et de `finale_presentation/`) ; `src/05_presentation.py`, `livrables/ATAY_presentation.pptx` et l'aperçu `apercu_slides/slide_16.png` disent tous « *avec* le cours mondial ». **Recommandation : « avec »** (c'est le texte de l'étudiant). Si l'étudiant veut « comme », c'est à lui de le décider.
* Sous-titre d'origine : « Indices base 2019 = 100 : prix de détail du sucre (MRU/kg), prix mondial converti en MRU, indice des prix à la consommation, 2016–2025 » (à garder comme légende du graphique : il donne l'unité et la base).
* Source d'origine : « PAM/WFP (via HDX), prix de détail du sucre, médiane de 6 marchés suivis sans interruption ; Banque mondiale (Pink Sheet, WDI : IPC) ; FAOSTAT (change). Indices calculés par l'auteur. »
* Pastille d'origine « TROISIÈME VERRE · QUEL EST LE VÉRITABLE IMPACT ? » : remplacée par la navigation HARVEST (3e verre actif).
* Formule du rapport d'analyse (résultat 9) : « Au marché, la hausse se transmet, la baisse non » — c'est le message de fond de la slide.
* **Ce que le graphique doit faire comprendre** : (a) le prix du kilo au marché a monté plus vite que l'inflation (indice 160 contre 127) ; (b) il a suivi le cours mondial à la hausse (2021–2023) ; (c) en 2025, quand le cours mondial recule de 17 %, le prix au marché reste à 40 MRU/kg (variation 0 %).

## 2. Images de référence (chemins absolus)

* `/home/mady/Documents/cours/datastory-telling/project/atay-datastory/figures/f14_menages_prix.png` (1848 × 1001 px, 220 dpi, fond transparent) et `.svg`
* `/home/mady/Documents/cours/datastory-telling/project/atay-datastory/apercu_slides/slide_16.png` (la slide d'origine complète, avec encadré) et `apercu_slides/planche.png`
* Aucune image dans `tools/reference/charts/` pour ce graphique (il n'est pas dans le PPTX Canva).
* Code de la figure : `src/04_graphiques.py` lignes 370–391 (`g_menages`).

## 3. Provenance des données

Chaîne : PAM/WFP (HDX) + Banque mondiale (Pink Sheet, WDI) + FAOSTAT (change) → `src/02_preparer.py` → `data_prep/*.csv` → `src/03_analyser.py` → `data_prep/resultats.json` (`menages.indices_base_2019`) → figure.

| Élément | Fichier / colonne | Transformation |
| --- | --- | --- |
| **Valeurs tracées** (30 entiers) | `resultats.json` → `menages.indices_base_2019.{detail, monde_mru, ipc}` | `indice = round(100 × valeur / valeur 2019, 0)` ; **c'est cet entier que la figure trace** |
| Prix de détail (orange) | `prix_detail_sucre_annuel.csv` → `sucre_detail_mru_kg_mediane` | médiane annuelle de **6 marchés PAM** suivis sans interruption 2016–2026 : Barkéol, Mbagne, Ndiago, Ouadane, Ould Yenge, Twil (MRU/kg) |
| Cours mondial (gris pointillé) | `prix_mondiaux_annuels.csv` → `sucre_monde_mru_kg_calc` | sucre brut « Sugar, world » (Pink Sheet, USD/kg, moyenne annuelle des 12 mois) × change annuel MRU/USD (FAOSTAT) |
| Inflation (vert sauge) | `macro.csv` → `ipc_2010_100` | IPC Banque mondiale (WDI, base 2010 = 100) |
| Variations 2024→2025 | `resultats.json` → `menages.monde_var_2024_2025_pct` (−17,0), `detail_var_2024_2025_pct` (0,0) | `100 × (valeur 2025 / valeur 2024 − 1)` sur les niveaux bruts, arrondi à l'entier |
| « 40 MRU/kg » | `resultats.json` → `menages.detail_2025` | **écrit en dur dans le texte de la figure** ; vaut bien 40,0 |

`data/menages.js` contient, pour chaque série, `values[] = {year, index, raw}` : `index` = entier tracé, `raw` = niveau d'origine (MRU/kg ; IPC) **réservé aux info-bulles**. Ne pas recalculer l'indice depuis `raw` (écart jusqu'à 0,5 point : 110,6 → 111, 183,4 → 183…).

Valeurs tracées (tout le jeu de données de la figure) :

| Année | 2016 | 2017 | 2018 | 2019 | 2020 | 2021 | 2022 | 2023 | 2024 | 2025 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Prix de détail** (orange) | 111 | 120 | 100 | 100 | 100 | 117 | **160** | 156 | 160 | **160** |
| *MRU/kg (raw)* | 27,65 | 30,0 | 25,0 | 25,0 | 25,0 | 29,165 | 39,89 | 38,89 | 40,0 | 40,0 |
| **Cours mondial en MRU** (gris pointillé) | 137 | 123 | 96 | 100 | 102 | 137 | 147 | **183** | 173 | **144** |
| *MRU/kg (raw)* | 14,03 | 12,64 | 9,83 | 10,27 | 10,53 | 14,05 | 15,06 | 18,85 | 17,77 | 14,77 |
| **Inflation IPC** (vert sauge) | 93 | 95 | 98 | 100 | 102 | 106 | 116 | 122 | 125 | **127** |
| *IPC (2010 = 100)* | 125,2 | 128,1 | 132,0 | 135,0 | 138,2 | 143,2 | 156,8 | 164,6 | 168,7 | 171,3 |

Relecture croisée faite : 27 des 30 marques ont été **lues sur les pixels de f14** (détection des marqueurs par couleur, calibrage sur les lignes de grille) et comparées à `data/menages.js` : écart maximal 0,52 point d'indice (< 4 px), écart typique 0,1. Les 3 marques non lisibles (monde 2019 et 2020, IPC 2019) sont masquées par les marqueurs orange qui les recouvrent exactement (valeurs 100 / 102 / 100).

## 4. Inventaire exhaustif de la figure

### 4.1 Format et zone de tracé

* Image 1848 × 1001 px = 8,4 × 4,55 pouces à 220 dpi ; fond transparent ; police Liberation Sans (équivalent Arial). **1 pt = 3,056 px de figure.**
* Zone de tracé (axes), en pixels de figure puis en fraction de l'image : x 131,4 → 1838,8 · y 22,0 → 940,5 (gauche 0,0711 · droite 0,9950 · haut 0,0219 · bas 0,9396). Mesurée sur le PNG (spine gauche aux colonnes 130–131, bas aux lignes 940–941).
* Seuls les axes **gauche et bas** sont tracés (haut et droite masqués). Aucun titre dans l'image (le titre est celui de la slide). Aucune légende (étiquettes directes).

### 4.2 Axes, grille, graduations

| Élément | Valeur exacte |
| --- | --- |
| Axe y | 60 → 200, graduations tous les 20 : 60, 80, 100, 120, 140, 160, 180, 200 ; sans trait de graduation (longueur 0) ; étiquettes 11,5 pt `#5E5B52` à gauche de l'axe |
| Libellé d'axe y | « indice, 2019 = 100 » (vertical, 12 pt, `#5E5B52`, centré sur l'axe, x ≈ 9–44 px de figure) |
| Axe x | domaine 2015,6 → 2028,4 (la droite est « vide » : elle loge les étiquettes directes) ; 10 positions de graduation (2016…2025) mais **étiquettes seulement sur 2016, 2018, 2020, 2022, 2024** (11,5 pt `#5E5B52`) ; **2025 n'a pas d'étiquette** ; pas de libellé d'axe x |
| Grille | horizontale uniquement, une ligne par graduation y, `#DEDACB`, 0,7 pt (≈ 2,1 px), **sous** les courbes, sur toute la largeur de l'axe (elle traverse aussi la colonne des étiquettes) |
| Ligne de référence « 100 » | `axhline(100)` `#A7A396`, 0,8 pt, sur toute la largeur ; plus foncée que la grille (c'est la base 2019 = 100) |
| Axes (spines) | gauche et bas `#A7A396` (0,8 pt) |

### 4.3 Séries (ordre de dessin = ordre du tableau ; la dernière est au-dessus)

| # | Série (`id`) | Couleur du trait | Épaisseur | Style | Marqueurs | z |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | **Cours mondial du sucre converti en MRU** (`monde`) | `#5E5B52` (gris foncé) | 2,0 pt | **pointillé** : trait 8 pt, vide 4 pt (= 4 × et 2 × l'épaisseur), extrémités plates | cercles pleins, diamètre 4 pt + bordure 1 pt ≈ 5 pt (15 px) | 2 |
| 2 | **Inflation (IPC)** (`ipc`) | `#AFC49A` (sauge) | 2,4 pt | plein | cercles pleins ≈ 5 pt | 2 |
| 3 | **Prix de détail du sucre (marchés PAM)** (`detail`) | `#B9782D` (orange = le chiffre à retenir) | **3,2 pt** (la plus épaisse) | plein | cercles pleins, 6 pt + bordure 1 pt ≈ 7 pt (21 px), **les plus gros** | 2 |

Jointures arrondies. Les marqueurs ont la couleur de la courbe (pas de contour contrasté) : en 2018, 2019 et 2020 les trois séries sont quasi confondues autour de 100 et le marqueur orange (dessiné en dernier) recouvre les deux autres.

### 4.4 Étiquettes et annotations (texte EXACT de la figure)

Toutes en 10,5 pt (≈ 32 px de figure), ancrage dans les **unités des données**.

| Texte exact (retour à la ligne = `\n`) | Ancrage (x, y) | Alignement | Couleur | Graisse |
| --- | --- | --- | --- | --- |
| `prix au détail du sucre\n(marchés PAM) : 160` | (2025,2 ; 160 + 10 = **170**) | gauche, centré vertical | `#B9782D` | **gras** |
| `prix mondial du sucre\n(converti en MRU) : 144` | (2025,2 ; 144 − 2 = **142**) | gauche, centré vertical | `#5E5B52` | normal |
| `inflation (IPC) : 127` | (2025,2 ; 127 − 6 = **121**) | gauche, centré vertical | **`#6F8A55`** (vert plus foncé que la courbe `#AFC49A`) | normal |
| `2024 → 2025 : cours mondial -17 %, prix au marché 0 % (40 MRU/kg)` | (2020,5 ; **72**) | **centré** horizontalement, ligne de base | `#B9782D` | **gras** |

* Les nombres des étiquettes (160, 144, 127) sont la dernière valeur de chaque série (2025). L'annotation reprend `−17 %` et `0 %` de `resultats.json` (`menages.monde_var_2024_2025_pct`, `detail_var_2024_2025_pct`) et « 40 MRU/kg » en dur.
* Les décalages verticaux (+10, −2, −6) sont exprimés **en unités de l'axe y** : ils évitent que les trois étiquettes se chevauchent (leurs cadres font 183–255, 367–438 et 525–555 px de figure : aucun contact).
* **Piège typographique** : la figure écrit « -17 % » avec un **trait d'union ASCII** (la fonction `nb()` de `04_graphiques.py` ne gère pas le signe) et un espace ordinaire avant « % ». **Recommandation : version française cohérente « −17 % »** (U+2212, espace insécable avant %) : `data/menages.js` fournit `annotation.text` (recommandé) et `annotation.figureText` (exact).

### 4.5 Éléments absents ou conditionnels

* Aucune hachure, aucune estimation, **aucun astérisque « 2025 provisoire »** dans cette figure (contrairement aux graphiques de commerce) : ne pas en ajouter.
* Aucune annotation sur 2019 ni sur le pic de 2023 (183) : ces valeurs ne sont lisibles que sur l'axe et dans l'info-bulle.
* Pas de titre, pas de légende, pas de source dans l'image (la source est dans la slide).

## 5. Mise en page cible

* **Pas de slide Canva** pour ce graphique. Version d'origine (21 slides, 13,333 × 7,5 po) : image placée en (0,6 po ; 2,22 po), 8,4 × 4,55 po ⇒ en px de scène 1920 × 1080 (144 px/po) : **x 86,4 · y 319,7 · l 1209,6 · h 655,2**. L'encadré blanc d'origine : (1339,2 ; 319,7) 493,9 × 662,4.
* **Cible recommandée (recette R1)** : titre Vidaloka 71 px en haut (2 lignes), carte blanche arrondie à gauche (≈ 1170 × 800 px, graphique ≥ **1100 × 640 px** à l'intérieur), panneau olive `#648B33` à droite (KPI + points 01 / 02 / 03), feuille rognée en coin, bloc olive décalé derrière la carte. Les proportions de la figure (rapport 1,85) peuvent être abandonnées (≥ 1,4) **à condition de garder les positions relatives** : étiquettes à droite du dernier point, annotation en bas à gauche, ligne 100 plus marquée.
* **Tailles de texte** : ne **pas** convertir proportionnellement (à 1209,6 px de large, 10,5 pt ≈ 21 px < minimum). Appliquer le contrat ARCHITECTURE §8 : graduations ≥ 22 px, étiquettes/annotation ≥ 24 px, étiquettes directes fortes (orange gras) ≥ 26 px. Cela demande une colonne d'étiquettes d'environ 350 px (le texte le plus long, « (converti en MRU) : 144 », fait ≈ 300 px à 24 px) : domaine de données 2015,6 → ~2025,2 + colonne d'étiquettes, plutôt que d'étirer l'axe à 2028,4.
* **Conserver** : la grille et la ligne 100 sur toute la largeur de la zone (y compris sous les étiquettes), la graduation x aux années paires, y de 60 à 200.
* Amélioration de lisibilité autorisée (aucune information nouvelle) : ajouter la graduation « 2025 » sous le dernier point (l'annotation parle de 2025).
* **Contraste** : l'orange `#B9782D` sur blanc fait 3,63:1 (acceptable pour du texte ≥ 24 px ou gras) ; **sur le panneau olive `#648B33` il tombe à 1,1:1 : le KPI « +60 % » ne doit pas être orange sur olive** (blanc 3,98:1 ou beige `#F4F2E8` 3,54:1, en grande taille). La courbe sauge `#AFC49A` (1,88:1 sur blanc) est conservée pour la fidélité ; elle est étiquetée directement (aucune info par la couleur seule).

## 6. Séquence d'étapes narratives proposée (`steps: 3`, soit 4 états 0…3)

L'état final (3) doit être **identique à la figure d'origine**. Chaque état est idempotent (ARCHITECTURE §5) ; un retour en arrière enlève les éléments de l'état supérieur.

| État | Ce qui apparaît | Pourquoi |
| --- | --- | --- |
| **0 (entrée)** | Cadre : grille, axes, libellé « indice, 2019 = 100 », ligne 100 qui se trace de gauche à droite. Puis la courbe **orange** « prix au détail » se dessine de 2016 à 2025 (≈ 1,2 s), marqueurs en cascade, puis son étiquette « prix au détail du sucre (marchés PAM) : 160 ». Panneau olive : KPI « +60 % » (compteur 0 → 60). | Le message commence par le fait central : le prix du kilo au marché (25 → 40 MRU). L'orange est la seule couleur d'accent. |
| **1** | La courbe **vert sauge** « inflation » se trace ; étiquette « inflation (IPC) : 127 ». Le KPI affiche son libellé « (inflation : +25 %) ». | Étalon de comparaison : le prix a monté plus que l'inflation (160 contre 127 ; +60 % contre +25 % entre 2019 et 2024). |
| **2** | La courbe **grise en pointillé** « cours mondial » se trace ; étiquette « prix mondial du sucre (converti en MRU) : 144 ». Point 01 du panneau (« Transmission : corrélation r = 0,88 … à la hausse, pas à la baisse »). Le pic de 2023 (183) peut pulser une fois. | Montre la cause : le prix de détail suit le cours mondial à la hausse (2021–2023). |
| **3** | L'annotation « 2024 → 2025 : cours mondial −17 %, prix au marché 0 % (40 MRU/kg) » apparaît ; les derniers segments 2024 → 2025 des deux séries pulsent (halo transitoire, pas d'élément permanent). Points 02 (« Marge : 64 % … 53 % ») et 03 (« Budget : ≈ 1 499 MRU … ») du panneau. | Conclusion de la slide : asymétrie — le cours mondial baisse de 17 %, le prix au marché reste à 40 MRU/kg. |

Correspondance avec le script oral (`src/script_oral.py`, entrée 14, 40 s) : « +60 % contre +25 % » = états 0–1 ; « suit le cours mondial avec environ 5 mois de retard (r = 0,88) » = état 2 ; « en 2025 le cours mondial a baissé de 17 % et le prix au marché n'a pas bougé » = état 3.

Facultatif (à ne faire que si l'auteur le souhaite, données issues du titre) : à l'état 0, deux repères discrets sur la courbe orange « 25 MRU/kg » (2019) et « 40 MRU/kg » (2024), qui illustrent « de 25 à 40 MRU ». Par défaut : ces valeurs vivent dans l'info-bulle.

## 7. Contenu d'info-bulle recommandé

Survol d'une année (colonne verticale centrée sur l'année, zone de survol large d'au moins une année) :

```
2022
● Prix de détail (PAM) : 39,9 MRU/kg · indice 160
● Cours mondial du sucre : 15,1 MRU/kg · indice 147
● Inflation (IPC, base 2010 = 100) : 156,8 · indice 116
```

* Un chiffre après la virgule pour les MRU/kg et l'IPC (comme `resultats.json`) ; l'indice en entier (comme tracé). Pastille de la couleur de la série + libellé direct (jamais la couleur seule).
* Pour 2024 et 2025, ajouter la ligne « Variation 2024 → 2025 : cours mondial −17 %, prix au marché 0 % » ; pour 2019, rappeler « base 100 ».
* Survol de l'étiquette ou de la courbe d'une série : nom complet de la série (`series[].name`), définition courte (« médiane de 6 marchés PAM » ; « sucre brut Pink Sheet × change MRU/USD » ; « IPC Banque mondiale »).

## 8. Interactions recommandées

1. **Repère vertical (crosshair) accroché à l'année** + info-bulle ci-dessus ; les trois marques de l'année s'agrandissent légèrement.
2. **Survol d'une étiquette directe ou d'une courbe** : la série est mise en avant, les deux autres passent à 30–35 % d'opacité ; le retour est instantané.
3. **Clic sur une étiquette** : masque/affiche la série (jamais toutes masquées) ; double-clic = réinitialiser.
4. **Survol de l'annotation 2024 → 2025** : met en évidence les deux derniers segments des séries `monde` et `detail`.
5. Accessibilité : `aria-label` du SVG (« Graphique en courbes, indices base 2019 = 100, de 2016 à 2025 : prix de détail du sucre 160 en 2025, cours mondial converti en MRU 144, inflation 127 ; entre 2024 et 2025 le cours mondial baisse de 17 % et le prix au marché reste à 40 MRU/kg ») ; marques focalisables au clavier (Tab) avec info-bulle à la prise de focus ; **ne pas capturer ← →** (réservées à la navigation du deck).

## 9. Pièges de fidélité

1. **Titre** : « avec le cours mondial » (source), pas « comme » (brief) — voir §1.
2. **Valeurs entières** : tracer `values[].index` (entiers de `resultats.json`), jamais `raw` rebasé.
3. **Ordre de dessin** : gris pointillé, puis sauge, puis orange au-dessus ; le marqueur orange plus gros masque les autres en 2018–2020.
4. **Couleur de l'étiquette IPC** : `#6F8A55`, pas la couleur de la courbe `#AFC49A`.
5. **Axe x** : étiquettes aux années paires seulement, pas de « 2025 » (sauf amélioration facultative) ; domaine étiré à droite pour les étiquettes.
6. **Ligne 100** plus foncée que la grille et sur toute la largeur ; grille sous les courbes, y compris sous les étiquettes.
7. **Pointillé** : proportionnel à l'épaisseur (trait 4 ×, vide 2 × l'épaisseur du trait) ; en SVG, `stroke-dasharray = "{4·w} {2·w}"` avec `w` = épaisseur en px.
8. **Signe moins** : « -17 % » (figure) ⇒ « −17 % » recommandé.
9. **« 40 MRU/kg »** est écrit en dur dans la figure ; il doit rester égal à `facts.retailMruKg2025` (40).
10. Pas d'astérisque « provisoire » sur 2025 (la figure n'en a pas), pas de zone d'incertitude, pas de légende encadrée.
11. **Ambiguïté du texte du panneau** (à ne pas « corriger » sans l'étudiant) : « décalé de 5 mois (119 mois) » — « 119 mois » est le nombre de mois utilisés pour la corrélation (`nb_mois_correlation`) ; la formulation prête à confusion (« sur 119 mois » serait plus claire). Repris tel quel dans `panelOriginal.points[0]`.
12. **Panel de marchés** : le « prix au marché » est une médiane de 6 marchés (liste dans `facts.panelMarkets`), pas un prix national ; le cours mondial est un prix de référence, pas le prix payé par la Mauritanie (journal de nettoyage) : à mentionner dans les notes si on parle de « transmission ».

## 10. Vérifications chiffrées pour le relecteur (DOM final)

Convention recommandée pour les marques (à confirmer avec l'auteur) : `data-series` (`detail` | `monde` | `ipc`), `data-year`, `data-value` (= `index`).

| Valeur | Où elle doit apparaître | Test |
| --- | --- | --- |
| **160** | texte « prix au détail du sucre (marchés PAM) : 160 » ; marques `detail` 2022, 2024, 2025 (`data-value="160"`) | ces trois marques sont centrées sur la ligne de grille graduée « 160 » (± 1 px) |
| **144** | texte « (converti en MRU) : 144 » ; marque `monde` 2025 | centre à 144 (entre les lignes 140 et 160, à 20 % de la première) |
| **127** | texte « inflation (IPC) : 127 » ; marque `ipc` 2025 | |
| **100** | ligne de référence ; marques `detail` 2018, 2019, 2020 ; les 3 séries en 2019 | marques sur la ligne 100 |
| **183** | marque `monde` 2023 = maximum de toute la figure | au-dessus de la ligne 180 |
| **96** | marque `monde` 2018 = minimum du cours mondial | sous la ligne 100 |
| **−17 %**, **0 %**, **40 MRU/kg** | annotation « 2024 → 2025 : cours mondial −17 %, prix au marché 0 % (40 MRU/kg) » | texte exact (au signe moins près) |
| 2016, 2018, 2020, 2022, 2024 | graduations x (et rien aux années impaires, ni 2025 sauf amélioration) | |
| 60, 80, …, 200 | graduations y ; libellé « indice, 2019 = 100 » | 8 graduations |
| 30 marques | 3 séries × 10 années (2016–2025) | `[data-series][data-year]` = 30 |
| Orange la plus épaisse | `detail` : `#B9782D`, plus épais que `ipc` (2,4) et `monde` (2,0 pointillé) | rapport d'épaisseurs 3,2 : 2,4 : 2,0 |
| Pointillé | seule la série `monde` a un `stroke-dasharray` | |
| +60 % / +25 % | panneau : KPI « +60 % », libellé « (inflation : +25 %) » | = `indice 2024 − 100` (160 − 100 ; 125 − 100) |
| 0,88 · 5 · 119 · 64 % · 53 % · 1 499 · 37,5 | points du panneau (`panelOriginal`) | recoupés par le script de génération |

Étendue de lecture visuelle (relecture croisée) : toute marque `data-value = v` doit se trouver à `y(v) = y(60) − (v − 60)/140 × hauteur de l'axe` (± 1 px) ; c'est ce test qui a été appliqué à la figure d'origine (27 points, écart max 0,52 point).

## 11. Question « À votre avis ? » suggérée (`predict`, désactivée par défaut)

« En 2025, le cours mondial du sucre a baissé de 17 %. De combien le prix du kilo au marché a-t-il baissé ? » — options : −17 % (non : « ce serait une répercussion immédiate et complète ») · −8 % · −3 % · **0 % : il reste à 40 MRU/kg** (oui). Retour : « Le prix suit le cours mondial à la hausse (r = 0,88, environ 5 mois de retard), pas à la baisse. »
