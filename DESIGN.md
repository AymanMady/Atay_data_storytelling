# ATAY — Charte graphique et recettes de mise en page

Deux familles de slides cohabitent, avec **la même identité** (blanc, olive, vert profond, feuilles, verres de thé, Vidaloka + Work Sans) :

1. **Slides Canva** (`canva: N` dans `js/order.js`) : reproduction **fidèle** de ta présentation (positions, polices, tailles, textes).
   Le rendu de référence est `tools/reference/slides/ref-NN.png` (NN = numéro Canva ; rendu LibreOffice avec les polices exactes du PPTX).
2. **Slides nouvelles** (`canva: null` : conclusion, remerciements… et les slides « extra » de ta version d'origine) : dessinées dans le
   **style HARVEST** — les 6 slides modèles à la fin du PPTX (Canva 23 → 28), à adapter au sujet — avec le même soin d'animation.
   Les recettes HARVEST en HTML/CSS sont dans `tools/reference/harvest_recipes/`.

## Tokens

| Rôle | Valeur |
| --- | --- |
| Olive (blocs, cadres, dégradés) | `#648B33` |
| Vert profond (cartes foncées, marque, thé) | `#05602D` — graphiques : `#086536` |
| Noir (titres, textes) | `#000000` (graphiques : `#171717`) |
| Blanc | `#FFFFFF` |
| Sucre (graphiques) | `#6E963D` · sauge `#AFC49A` · beige `#F4F2E8` |
| Orange = « le chiffre à retenir » (une seule couleur d'accent par graphique) | `#B9782D` · clair `#E9D3B5` |
| Gris graphiques | axes `#A7A396` · grille `#DEDACB` · texte `#5E5B52` |
| Fond d'écran autour de la scène (bandes) | `#0E1A12` |

Polices (déjà dans `assets/fonts/`, issues du PPTX) : **Vidaloka 400** (tous les titres, mots-clés des cartes), **Work Sans** 400 / 500 / 700
(textes, étiquettes, graphiques), **Oswald 700** (le mot « PLAN » seulement).

Échelle de texte sur la scène 1920×1080 (valeurs du PPTX : pt × 4/3 = px) :
héros « ATAY » 289 px · titre de verre 116 px · question de verre 100 px · **titre de slide 71 px** · texte courant 39 px (cartes histoire) ·
étiquettes/graphique ≥ 22 px · petits textes 16 px. Interlignes : suivre `spcPts` du PPTX (le convertisseur les reprend).

## Éléments récurrents (réutiliser, ne pas redessiner)

* **Feuille** `assets/img/leaf.*` : PNG détouré avec ombre portée douce, posé en coin (souvent rogné par le bord), rotation 15–45°. Animation : balancement ±2–3° (6–9 s, phases différentes), entrée par dérive + rotation.
* **Bloc olive** : rectangle `#648B33`, un coin très arrondi (≈ 36–60 px), collé à un bord de la slide. Animation : glisse depuis le bord.
* **Verre de thé** `assets/img/glass.*` : détouré, mousse + thé. Animation : remplissage de bas en haut (`clip-path`), vapeur douce au-dessus.
* **Cadre** (slides de verre, HARVEST « A Journey in Aroma ») : bordure olive 3–5 px, rayon ≈ 18–26 px, fond blanc.
* **Photos arrondies** (HARVEST) : rayon ≈ 20 px, souvent adossées à un bloc olive décalé. Animation : révélation par masque + léger zoom.
* **Tourbillons / vagues** `assets/svg/*` (slide plan) : traits verts fins. Animation : tracé progressif (`stroke-dashoffset`).
* **Trois verres** : motif de progression du récit (section 1/2/3) ; réutilisé par le HUD et la slide Plan.

## Recettes HARVEST pour les slides nouvelles

Navigation du modèle (« HARVEST · About Us · Contact Us ») → **adaptée en vraie navigation ATAY** : marque « ATAY » à gauche, liens
« 1er verre · 2e verre · 3e verre » à droite (Work Sans Bold 28 px) ; le verre de la section courante est en vert profond + soulignement olive
qui se dessine ; un clic navigue vers la slide-verre correspondante (`data-go`). Hauteur de barre ≈ 130 px, baseline y ≈ 66.

| Recette | Modèle Canva | Anatomie | Usage prévu |
| --- | --- | --- | --- |
| **R1 Graphique + panneau** | « Brewing the Perfect Cup » (24) | titre Vidaloka 71–80 px en haut à gauche ; zone graphique dans une carte blanche arrondie ; **panneau olive** (rayon 12–24 px) à droite avec KPI en Vidaloka (couleur accent) puis points numérotés **01 / 02 / 03** (Work Sans Bold 64 px blanc + texte 20–22 px) ; feuille rognée en coin ; bloc olive décalé derrière le graphique | slides « extra » avec graphique (par-habitant, bilan-sucre, concentration, poids, menages, sante, simulation) |
| **R2 Grille encadrée** | « A Journey in Aroma » (25/26) | titre Vidaloka à gauche ; photo arrondie + gros bloc olive qui déborde du coin bas-gauche ; **cadre olive** à droite divisé en 2×2 (ou 3 colonnes) par des filets olive ; titres Work Sans Bold + paragraphes centrés | `synthese` (trois verres, trois réponses) |
| **R3 Collage photos** | « Moments Shared Over Tea » (27) | 2–3 photos arrondies en mosaïque, blocs olive décalés (coin haut-gauche, coin bas-droit), titre Vidaloka aligné à droite | `problematique` |
| **R4 Plein cadre photo + carte** | « Benefits of Tea » (23) | photo plein cadre recouverte d'un voile olive ~85 % ; carte vert profond `#05602D` arrondie (rayon 28 px) avec titre Vidaloka blanc centré + paragraphes | `conclusion` |
| **R5 Plein olive + cadre** | « THANK YOU » (28) | fond olive uni ; cadre blanc fin arrondi ; mot-clé Vidaloka blanc géant centré ; barre de navigation en blanc | `merci` |

Les recettes se **combinent** avec les éléments Canva (feuille, verre, bloc olive) pour garder l'unité avec les slides 1–22.

## Images

`assets/img/` (noms de fichiers stables, voir `assets/img/README.md` produit par le convertisseur) : `leaf`, `glass`, `plate-pour` (couverture),
`hist-*` (photos de l'histoire du thé), `harvest-*` (photos du modèle : tasses, théières, feuilles de thé), `swirl-*`/`wave-*` (SVG).
Les photos du modèle HARVEST peuvent servir de décor aux slides nouvelles. Les photos de l'histoire (`hist-*`) servent au récit mauritanien.

## Ton et typographie

Titres = **messages** (une conclusion, pas un thème), exactement ceux de ta présentation. Nombres : format français (U+202F, virgule, « − », « × »).
Mots-clés mis en valeur par la couleur d'accent (orange `#B9782D` dans les graphiques, olive/vert profond ailleurs), jamais par du gras partout.
