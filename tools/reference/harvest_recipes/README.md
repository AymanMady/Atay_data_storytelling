# Recettes HARVEST — modèles de design pour les slides nouvelles

Les slides **23 à 28** du PPTX de Béchir (`finale_presentation/ATAY.pptx`) ne font pas partie du deck : ce sont des **modèles de design**
« HARVEST » fournis par Canva. Les slides nouvelles du deck (`canva: null` dans `js/order.js` : problématique, méthode, graphiques
« extra », synthèse, conclusion, sources, merci…) s'en inspirent, pour garder **la même identité** que les slides 1 à 22
(blanc, olive `#648B33`, vert profond `#05602D`, Vidaloka + Work Sans, feuilles).

| Recette | Modèle Canva | Page | Usage prévu (DESIGN.md) |
| --- | --- | --- | --- |
| **R1** Graphique + panneau | 24 « Brewing the Perfect Cup » | [`h24.html`](h24.html) | slides « extra » avec graphique (par-habitant, bilan-sucre, concentration, poids, menages, sante, simulation) |
| **R2** Grille encadrée | 25 = 26 « A Journey in Aroma » | [`h25.html`](h25.html) | `synthese` (trois verres, trois réponses), `methode` (sources) |
| **R3** Collage photos | 27 « Moments Shared Over Tea » | [`h27.html`](h27.html) | `problematique` |
| **R4** Plein cadre photo + carte | 23 « Benefits of Tea » | [`h23.html`](h23.html) | `conclusion` |
| **R5** Plein olive + cadre | 28 « THANK YOU » | [`h28.html`](h28.html) | `merci` |

(Canva 26 est **identique** à 25 — fichiers XML identiques — : une seule recette.) Un catalogue des **composants génériques** `.hv-*` de
`css/components.css` qui reconstruisent ces cinq recettes se trouve dans [`components.html`](components.html) (`?scene=R1` … `R5`).

## Comment les utiliser

* Chaque `hNN.html` est une page **autonome** 1920 × 1080 (double-clic, `file://`) : polices et photos en chemin relatif vers `assets/`,
  CSS en ligne, aucun réseau. Elle se met à l'échelle de la fenêtre (`?raw=1` : sans mise à l'échelle).
* Les textes factices du modèle (« Lorem ipsum… », « Journey 1 », « HARVEST / About Us / Contact Us ») sont remplacés par des **libellés de rôle**
  (« Titre de la slide », « Texte neutre à remplacer… », « MARQUE », « Lien 1 »). `?orig=1` restitue le texte d'origine du modèle
  (c'est avec lui qu'on compare à `tools/reference/slides/ref-NN.png`).
* Les recettes sont **générées** par `tools/convert/harvest.py` (même convertisseur que les squelettes des slides 1 à 22 : `ooxml_model.py`
  + `html_emit.py`) à partir du XML du PPTX : ne pas les éditer à la main. Les tables de géométrie ci-dessous sont **calculées** (entre
  les marqueurs `<!-- geom:… -->`) ; le reste du README est écrit à la main. Régénérer + vérifier : `bash tools/convert/harvest_qa.sh`.
* Les attributs `data-anim` / `data-delay` / `data-dur` / `data-loop` des recettes sont ceux que le moteur jouerait ; ils sont **inertes**
  dans la page autonome. Ordre de lecture conseillé : décor (blocs, feuille, photo) → titre → contenu → détails.

## Éléments communs aux cinq recettes (coordonnées de la scène, px)

| Élément | Valeur |
| --- | --- |
| Marque « HARVEST » | boîte x 865,55 · y 42,56 · 188,89 × 38,40 ; Work Sans **Bold 28 px**, interligne 39,2 px, centrée ; vert profond `#05602D` (R1, R2, R3) ou blanc (R4, R5) |
| Lien 1 « About Us » | boîte x 1439,55 · y 42,57 · 173,05 × 38,39 ; Work Sans Bold 28 px, centré ; noir (R1-R3) ou blanc (R4, R5) |
| Lien 2 « Contact Us » | boîte x 1612,61 · y 42,57 · 199,39 × 38,39 ; Work Sans Bold 28 px, **aligné à droite** (bord droit à x = 1812) ; mêmes couleurs |
| Marges | 108 px à gauche et à droite du cadre (R5 : cadre x 108 → 1812) ; contenu aligné à x ≈ 194 (R1-R3) |
| Couleurs | olive `#648B33` · vert profond `#05602D` · noir `#000000` · blanc ; voile photo = olive à 0 / 91 / 100 % d'opacité |
| Polices | **Vidaloka 400** (titres, mot-clé) · **Work Sans** 400 (textes), 500 « Medium » (titres de cellule), 700 « Bold » (nav, numéros) |
| Rayons | blocs et photos : 10,65 à 37,07 px selon l'élément (voir les tables) ; carte vert profond 30 px ; cadres 16,47 px (olive) et 7,99 px (blanc) |
| Filets / traits | **4 px** partout (cadre olive R2, filets de cellule R2, cadre blanc R5) |
| Texte courant du modèle | Work Sans 400 **16 px**, interligne 22,39 px (illisible une fois projeté : les slides ATAY passent à **22 px** minimum, `.hv-text`) |

Dans le modèle, les textes en `margin-top` (voir les règles CSS des pages) compensent la façon dont Canva place la ligne de base
(`ligne de base = haut de boîte + interligne − descendante`) : ne pas les retirer si l'on reprend les coordonnées de boîte du modèle.

---

## R4 — « Benefits of Tea » (Canva 23) · `h23.html`

**Photo plein cadre + voile olive + carte vert profond.** Pour la slide **conclusion**.

Ordre d'empilement (DOM, du fond vers l'avant) :
`.bg-photo` (div `.cover`, `harvest-camomile-cup.jpg` recadrée `-9,222 % / 118,444 %`) → `.veil-olive` (div `.overlay`, dégradé horizontal) →
`.card-deep` (div `.card`, vert profond, rayon 30) → `.nav-brand`, `.nav-link-1`, `.nav-link-2` → `.card-text-1`, `.card-text-2`, `.card-title`.

<!-- geom:h23:start -->
| Élément (classe) | Rôle | x | y | largeur | hauteur | rayon | remplissage | trait | rotation |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- | --- | --- |
| `.bg-photo` | photo plein cadre | 0 | 0 | 1920 | 1080 | — | image `harvest-camomile-cup.jpg` (fillRect 0/-9.2/0/-9.2 %) | — | — |
| `.veil-olive` | voile (dégradé olive) | 108 | 3.22 | 1812 | 1080 | — | dégradé(90deg, rgba(100,139,51,0) 0%, rgba(100,139,51,0.91) 50%, #648B33 100%) | — | — |
| `.card-deep` | carte vert profond | 1055.66 | 160.07 | 680.42 | 759.87 | 30 px | #05602D | — | — |

| Texte (classe) | x | y | largeur | hauteur boîte | police | graisse | taille | interligne | couleur | alignement |
| --- | ---: | ---: | ---: | ---: | --- | ---: | ---: | ---: | --- | --- |
| `.nav-brand` | 865.55 | 42.56 | 188.89 | 38.4 | Work Sans | 700 | 28 px | 39.2 px | #FFFFFF | centré |
| `.nav-link-1` | 1439.55 | 42.57 | 173.05 | 38.39 | Work Sans | 700 | 28 px | 39.2 px | #FFFFFF | centré |
| `.nav-link-2` | 1612.61 | 42.57 | 199.39 | 38.39 | Work Sans | 700 | 28 px | 39.2 px | #FFFFFF | à droite |
| `.card-text-1` | 1187.22 | 525.98 | 417.29 | 87.77 | Work Sans | 400 | 16 px | 22.39 px | #FFFFFF | centré |
| `.card-text-2` | 1187.22 | 659.56 | 417.29 | 153.75 | Work Sans | 400 | 16 px | 22.39 px | #FFFFFF | centré |
| `.card-title` | 1135.69 | 217.87 | 523.39 | 262.3 | Vidaloka | 400 | 116.29 px | 130.25 px | #FFFFFF | centré |
<!-- geom:h23:end -->

* Le voile commence à x = 108 et à y = 3,22 : une **bande de 3 px de photo non voilée** reste visible en haut de la slide — c'est le modèle.
* Dégradé : `linear-gradient(90deg, rgba(100,139,51,0) 0%, rgba(100,139,51,.91) 50%, #648B33 100%)` — transparent à gauche (la photo y est
  naturelle), olive plein à droite, là où se trouve la carte.
* Texte de la carte : centré, blanc ; titre Vidaloka 116,29 px / 130,25 px sur 2 lignes ; paragraphes Work Sans 16 px / 22,39 px, **ils doivent revenir
  à la ligne** (`white-space: pre-wrap` : le texte du modèle se termine par une espace, `pre` le laisserait sur une ligne).
* **Adaptation ATAY (conclusion)** : même photo (ou `hist-*`), même voile ; le titre devient le **message de conclusion** (80 px au lieu de 116 px s'il
  est long) ; les deux paragraphes deviennent les 2-3 réponses (une par verre) à 24-26 px ; navigation « ATAY · 1er / 2e / 3e verre » en blanc
  (`.hv-nav--light`). Composants : `.hv-bg-photo` + `.hv-veil` + `.hv-card` + `.hv-title` + `.hv-text`.

## R1 — « Brewing the Perfect Cup » (Canva 24) · `h24.html`

**Titre + photos arrondies sur blocs olive + panneau olive numéroté.** Pour les slides **extra avec graphique**.

Ordre d'empilement : `.nav-*` → `.block-photo` (bloc olive décalé derrière la photo) → `.photo-main` (div `.photo`, `harvest-tea-pour.jpg`) → `.main-title` →
`.panel-olive` (bloc olive large) → `.photo-side` (`harvest-cup-biscuits.jpg`) → `.point-1-text`, `.point-1-num`, `.point-2-text`, `.point-2-num` → `.leaf`
(feuille **au-dessus** du titre : elle rogne volontairement la lettre « B »).

<!-- geom:h24:start -->
| Élément (classe) | Rôle | x | y | largeur | hauteur | rayon | remplissage | trait | rotation |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- | --- | --- |
| `.block-photo` | bloc olive | 1416.34 | 108 | 324 | 324 | 35 px | #648B33 | — | — |
| `.photo-main` | photo arrondie | 1011.99 | 165.32 | 663.15 | 374.68 | 19.1 px | image `harvest-tea-pour.jpg` (fillRect 0/-9/0/-9 %) | — | — |
| `.panel-olive` | bloc olive | 165.44 | 567 | 1065.12 | 405 | 10.65 px | #648B33 | — | — |
| `.photo-side` | photo arrondie | 1267.28 | 567 | 517.61 | 374.68 | 24.47 px | image `harvest-cup-biscuits.jpg` (fillRect -5.9/0/-5.9/0 %) | — | — |
| `.leaf` | feuille | -100.46 | -1.89 | 341.23 | 447.52 | — | image `leaf.webp` (fillRect 0/0/0/0 %) | — | 23.65° + miroir H |

| Texte (classe) | x | y | largeur | hauteur boîte | police | graisse | taille | interligne | couleur | alignement |
| --- | ---: | ---: | ---: | ---: | --- | ---: | ---: | ---: | --- | --- |
| `.nav-brand` | 865.55 | 42.56 | 188.89 | 38.4 | Work Sans | 700 | 28 px | 39.2 px | #05602D | centré |
| `.nav-link-1` | 1439.55 | 42.57 | 173.05 | 38.39 | Work Sans | 700 | 28 px | 39.2 px | #000000 | centré |
| `.nav-link-2` | 1612.61 | 42.57 | 199.39 | 38.39 | Work Sans | 700 | 28 px | 39.2 px | #000000 | à droite |
| `.main-title` | 193.3 | 201.21 | 841.31 | 262.3 | Vidaloka | 400 | 116.29 px | 130.25 px | #000000 | à gauche |
| `.point-1-text` | 350.58 | 664.99 | 810.36 | 65.78 | Work Sans | 400 | 16 px | 22.39 px | #FFFFFF | à gauche |
| `.point-1-num` | 235.06 | 647.47 | 215.15 | 96.89 | Work Sans | 700 | 71.15 px | 99.61 px | #FFFFFF | à gauche |
| `.point-2-text` | 350.58 | 800.16 | 810.36 | 65.78 | Work Sans | 400 | 16 px | 22.39 px | #FFFFFF | à gauche |
| `.point-2-num` | 235.06 | 782.64 | 215.15 | 96.89 | Work Sans | 700 | 71.15 px | 99.61 px | #FFFFFF | à gauche |
<!-- geom:h24:end -->

* Le bloc `.block-photo` dépasse la photo de 65,2 px à droite et de 57,3 px en haut : c'est l'effet « photo adossée à un bloc olive décalé ».
* La feuille est `rotate: 23,65deg` **et** `scale: -1 1` (miroir horizontal), 341 × 448 px, découpée par le bord gauche de la slide.
* Numéros « 01 » / « 02 » : Work Sans **Bold 71,15 px**, blanc, interligne 99,61 px, colonne x 235 ; texte x 350,58 (décalage 115,5 px).
* **Adaptation ATAY** : la **carte graphique** `.hv-chart-card` (blanche, rayon 24, ombre douce) prend la place de `.photo-main`, avec le bloc olive
  décalé derrière ; le panneau olive `.hv-panel` porte le **KPI** (Vidaloka `.hv-kpi`, blanc : l'orange `#B9782D` ne contraste pas assez sur l'olive,
  1,1 : 1 — il reste réservé aux fonds clairs, `.hv-kpi--accent`) puis les points **01 / 02 / 03** (`.hv-point`, texte 22 px) ; `.photo-side`
  devient un second graphique, un KPI ou disparaît ; la feuille et la navigation « ATAY · verres » (verre courant `.is-current`) sont conservées.
  Le titre est le **message** de la slide (71 à 80 px, `.ts-slide-title` ou `.hv-title`).

## R2 — « A Journey in Aroma » (Canva 25 = 26) · `h25.html`

**Titre à gauche, photo arrondie + gros bloc olive qui déborde du coin bas-gauche, cadre olive divisé en 2 × 2.** Pour **synthese** et **methode**.

Ordre d'empilement : `.nav-*` → `.main-title` → `.grid-frame` (div `.frame`) → `.block-corner` (bloc olive) → `.photo` (div `.photo`, `harvest-cookies-cup.jpg`) →
`.cell-2-text`, `.cell-2-title`, `.cell-1-text`, `.cell-1-title`, `.cell-4-text`, `.cell-4-title`, `.cell-3-text`, `.cell-3-title` → `.rule-h` → `.rule-v` (filets).

<!-- geom:h25:start -->
| Élément (classe) | Rôle | x | y | largeur | hauteur | rayon | remplissage | trait | rotation |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- | --- | --- |
| `.grid-frame` | cadre | 930.15 | 258.05 | 826.13 | 596.6 | 18.47 px | — | 4 px #648B33 | — |
| `.block-corner` | bloc olive | -54 | 675.31 | 432.33 | 493.72 | 26.23 px | #648B33 | — | — |
| `.photo` | photo arrondie | 194.49 | 487.97 | 511.49 | 374.68 | 24.77 px | image `harvest-cookies-cup.jpg` (fillRect -4.9/0/-4.9/0 %) | — | — |
| `.rule-h` | filet | 1010.29 | 546.63 | 681.6 | 0 | — | — | 4 px #648B33 | — |
| `.rule-v` | filet | 1343.21 | 323.76 | 0 | 456 | — | — | 4 px #648B33 | — |

| Texte (classe) | x | y | largeur | hauteur boîte | police | graisse | taille | interligne | couleur | alignement |
| --- | ---: | ---: | ---: | ---: | --- | ---: | ---: | ---: | --- | --- |
| `.nav-brand` | 865.55 | 42.56 | 188.89 | 38.4 | Work Sans | 700 | 28 px | 39.2 px | #05602D | centré |
| `.nav-link-1` | 1439.55 | 42.57 | 173.05 | 38.39 | Work Sans | 700 | 28 px | 39.2 px | #000000 | centré |
| `.nav-link-2` | 1612.61 | 42.57 | 199.39 | 38.39 | Work Sans | 700 | 28 px | 39.2 px | #000000 | à droite |
| `.main-title` | 194.49 | 196.11 | 913.54 | 262.3 | Vidaloka | 400 | 116.29 px | 130.25 px | #000000 | à gauche |
| `.cell-2-text` | 1382.95 | 400.17 | 292.34 | 87.8 | Work Sans | 400 | 16 px | 22.39 px | #000000 | centré |
| `.cell-2-title` | 1366.35 | 341.93 | 325.54 | 41.08 | Work Sans | 500 | 29.57 px | 41.41 px | #000000 | centré |
| `.cell-1-text` | 1011.14 | 400.17 | 292.34 | 87.8 | Work Sans | 400 | 16 px | 22.39 px | #000000 | centré |
| `.cell-1-title` | 994.54 | 341.93 | 325.54 | 41.08 | Work Sans | 500 | 29.57 px | 41.41 px | #000000 | centré |
| `.cell-4-text` | 1382.95 | 657.54 | 292.34 | 87.8 | Work Sans | 400 | 16 px | 22.39 px | #000000 | centré |
| `.cell-4-title` | 1366.35 | 599.29 | 325.54 | 41.08 | Work Sans | 500 | 29.57 px | 41.41 px | #000000 | centré |
| `.cell-3-text` | 1012.01 | 657.54 | 292.34 | 87.8 | Work Sans | 400 | 16 px | 22.39 px | #000000 | centré |
| `.cell-3-title` | 994.54 | 599.29 | 325.54 | 41.08 | Work Sans | 500 | 29.57 px | 41.41 px | #000000 | centré |
<!-- geom:h25:end -->

* Le bloc olive `.block-corner` **déborde** de la slide (x = −54, il dépasse en bas à 1 169 > 1 080) : il est rogné par le bord ; seule sa partie visible
  (x 0 → 378, y 675 → 1 080) compte, avec **un seul coin arrondi visible** (haut-droit, rayon 26,23).
* La photo (x 194,49, y 487,97) **chevauche** le bloc : son bord bas (y = 862,65) est à 217 px au-dessus du bas de la slide.
* Les filets (`.rule-h` de x 1 010,29 à 1 691,89 à y 546,63 ; `.rule-v` à x 1 343,21 de y 323,76 à 779,76) **ne touchent pas le cadre** : ≈ 80 px de
  marge à gauche, ≈ 64 px à droite, ≈ 66 px en haut, ≈ 75 px en bas (par rapport au tracé du cadre) ; épaisseur 4 px, olive.
* Chaque cellule : titre Work Sans **Medium 29,57 px** centré + paragraphe Work Sans 16 px / 22,39 px centré, noir (cellule de 292 px de large).
* **Adaptation ATAY** : `synthese` = **trois** colonnes (un verre chacune : `.hv-grid--3`, une question, une réponse) ; `methode` = 2 × 2 ou 3 colonnes
  de sources. La photo peut devenir une feuille / un verre (`glass.webp`) ou rester une photo HARVEST. Composants : `.hv-grid` > `.hv-grid-cells` >
  `.hv-cell` (titre `.hv-item-title`, texte `.hv-text` 22 px), `.block` + `.hv-photo`.

## R3 — « Moments Shared Over Tea » (Canva 27) · `h27.html`

**Collage de trois photos arrondies + deux blocs olive décalés + titre aligné à droite.** Pour **problematique**.

Ordre d'empilement : `.nav-*` → `.main-title` → `.photo-bl` (`harvest-glass-tray.jpg`) → `.photo-br` (`harvest-tea-tray.jpg`) → `.block-tl` (bloc olive haut-gauche) →
`.photo-tl` (`harvest-saucer-light.jpg`) → `.block-br` (bloc olive bas-droit, **au-dessus** de la photo `.photo-br`).

<!-- geom:h27:start -->
| Élément (classe) | Rôle | x | y | largeur | hauteur | rayon | remplissage | trait | rotation |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- | --- | --- |
| `.photo-bl` | photo arrondie | 194.49 | 487.97 | 587.32 | 374.68 | 21.57 px | image `harvest-glass-tray.jpg` (fillRect 0/-120.5/0/-14.4 %) | — | — |
| `.photo-br` | photo arrondie | 817.29 | 487.97 | 895.01 | 374.68 | 14.15 px | image `harvest-tea-tray.jpg` (fillRect 0/-29.6/0/-29.6 %) | — | — |
| `.block-tl` | bloc olive | 112.11 | 93.94 | 612.88 | 230.11 | 18.5 px | #648B33 | — | — |
| `.photo-tl` | photo arrondie | 198.1 | 190.6 | 583.71 | 273.57 | 21.7 px | image `harvest-saucer-light.jpg` (fillRect 0/-109.9/0/-109.9 %) | — | — |
| `.block-br` | bloc olive | 1529.19 | 720.2 | 305.94 | 230.11 | 37.07 px | #648B33 | — | — |

| Texte (classe) | x | y | largeur | hauteur boîte | police | graisse | taille | interligne | couleur | alignement |
| --- | ---: | ---: | ---: | ---: | --- | ---: | ---: | ---: | --- | --- |
| `.nav-brand` | 865.55 | 42.56 | 188.89 | 38.4 | Work Sans | 700 | 28 px | 39.2 px | #05602D | centré |
| `.nav-link-1` | 1439.55 | 42.57 | 173.05 | 38.39 | Work Sans | 700 | 28 px | 39.2 px | #000000 | centré |
| `.nav-link-2` | 1612.61 | 42.57 | 199.39 | 38.39 | Work Sans | 700 | 28 px | 39.2 px | #000000 | à droite |
| `.main-title` | 694.05 | 197.6 | 1018.26 | 262.3 | Vidaloka | 400 | 116.29 px | 130.25 px | #000000 | à droite |
<!-- geom:h27:end -->

* Mosaïque : colonne gauche x 194,49 → 781,81 (deux photos de 374,68 ou 273,57 px de haut), colonne droite x 817,29 → 1 712,30 ; **gouttière de 35,5 px**
  entre colonnes et de 24 px entre rangées (190,6 + 273,57 = 464,17 → 487,97).
* Rayons différents d'une photo à l'autre (14,15 à 21,70 px) : le modèle n'est pas rigoureux ; **utiliser un seul rayon (20 px)** pour les slides ATAY.
* Les recadrages des photos (`fillRect`) varient beaucoup (jusqu'à −120 % pour `.photo-bl`) : en CSS générique, `object-fit: cover` + `--hv-pos`.
* **Adaptation ATAY (problématique)** : photos **hist-*** ou HARVEST ; le titre est la **question** de la problématique (aligné à droite, Vidaloka 116 px ou 80 px) ; les
  blocs olive peuvent porter un chiffre ou une courte légende (Work Sans 24 px blanc). Composants : `.hv-photo` + `.block` + `.hv-title--xl`.

## R5 — « THANK YOU » (Canva 28) · `h28.html`

**Plein olive + cadre blanc + mot-clé géant.** Pour **merci**.

Ordre d'empilement : fond de slide olive → `.nav-brand` → `.frame-white` (div `.frame`) → `.nav-link-1`, `.nav-link-2` → `.hero`.

<!-- geom:h28:start -->
| Élément (classe) | Rôle | x | y | largeur | hauteur | rayon | remplissage | trait | rotation |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- | --- | --- |
| `.slide` (fond) | fond | 0 | 0 | 1920 | 1080 | — | #648B33 | — | — |
| `.frame-white` | cadre | 108 | 108 | 1704 | 864 | 9.99 px | — | 4 px #FFFFFF | — |

| Texte (classe) | x | y | largeur | hauteur boîte | police | graisse | taille | interligne | couleur | alignement |
| --- | ---: | ---: | ---: | ---: | --- | ---: | ---: | ---: | --- | --- |
| `.nav-brand` | 865.55 | 42.56 | 188.89 | 38.4 | Work Sans | 700 | 28 px | 39.2 px | #FFFFFF | centré |
| `.nav-link-1` | 1439.55 | 42.57 | 173.05 | 38.39 | Work Sans | 700 | 28 px | 39.2 px | #FFFFFF | centré |
| `.nav-link-2` | 1612.61 | 42.57 | 199.39 | 38.39 | Work Sans | 700 | 28 px | 39.2 px | #FFFFFF | à droite |
| `.hero` | 200.66 | 427.15 | 1518.68 | 237.7 | Vidaloka | 400 | 208.73 px | 233.79 px | #FFFFFF | centré |

> Fond de slide : dégradé OOXML 648B33 alpha 0 -> 91 -> 100 % (p:bg). Le rendu de référence (LibreOffice) l'affiche en olive uni #648B33, c'est la recette « plein olive » : repris tel quel.
<!-- geom:h28:end -->

* **Fond** : dans le PPTX, le fond de la slide est un dégradé olive (`648B33`, alpha 0 → 91 → 100 → 100 % à 0 / 33 / 67 / 100 %). Le rendu de référence
  (LibreOffice) le montre en **olive uni `#648B33`** ; la recette suit la référence (recette « plein olive », `.slide.hv-olive-bg`). Si Canva fait bien
  apparaître le fondu côté gauche, la différence ne concerne que le tiers gauche du fond (à vérifier dans Canva).
* Cadre : trait blanc **4 px**, bouts arrondis, rayon 7,99 px (côté CSS : bordure 4 px, boîte agrandie de 2 px de chaque côté = x 106 → 1814), x 108 → 1812, y 108 → 972.
* Mot-clé : Vidaloka **208,73 px**, interligne 233,79 px, blanc, centré sur 1 518,68 px de large (x 200,66).
* **Adaptation ATAY (merci)** : le mot-clé devient « Merci » ; le cadre est repris tel quel ; la navigation est blanche (`.hv-nav--light`). On peut y ajouter une feuille
  (`leaf.webp`) en coin du cadre, un verre `glass.webp` plein, et la ligne « questions ? ». Composants : `.slide.hv-olive-bg` + `.frame.hv-frame--white` + `.hv-hero`.

---

## Navigation HARVEST adaptée à ATAY

Le modèle a trois libellés (« HARVEST », « About Us », « Contact Us »). Dans le deck : marque **« ATAY »** (au centre, comme le modèle) et trois liens
**« 1er verre · 2e verre · 3e verre »** alignés à droite (Work Sans Bold 28 px, écart de 72 px entre liens, bord droit à x = 1812). Le verre de la section courante
est en vert profond avec un soulignement olive de 4 px qui se dessine (`transform: scaleX`) ; chaque lien porte `data-go="verre-N"` (navigation moteur).
Composant : `.hv-nav` (voir `components.html`). *Écart avec DESIGN.md* : DESIGN.md dit « marque à gauche » ; le modèle la place **au centre** (x 960) et, dans R1, la
feuille occupe le coin haut-gauche : le défaut du composant est donc celui du modèle, et `.hv-nav--brand-left` place la marque à x = 108 si on la veut à gauche.

## Fidélité des recettes au modèle (mesurée)

Mesure : écart absolu moyen par pixel et par canal (sur 255) entre la recette rendue avec le **texte d'origine** (`?orig=1`) et `ref-NN.png`
(rendu LibreOffice du PPTX de Béchir avec les polices exactes). Le rendu de référence n'est pas la vérité de Canva : il place les textes à interligne exact ~0,07 em
plus bas et étire les bitmaps tournés ; ces deux défauts sont reproduits en mode « émulé » (`harvest_lo.css`, décalage mesuré par corrélation croisée), ce qui isole
l'erreur de mise en page elle-même. Détails et méthode : `tools/convert/compare_harvest.py`, planches dans `tools/convert/diff_harvest/`.

<!-- scores:start -->
| Recette | Référence | Écart livré (tout) | Écart livré (cœur : hors feuille) | Écart émulé LibreOffice (toute l'image) | Après flou 1,2 px (émulé) |
| --- | --- | ---: | ---: | ---: | ---: |
| R4 (`h23.html`) | `ref-23.png` | 2.93 | 2.93 | 1.52 | 1.12 |
| R1 (`h24.html`) | `ref-24.png` | 6.92 | 4.09 | 1.81 | 1.03 |
| R2 (`h25.html`) | `ref-25.png` | 3.25 | 3.25 | 1.19 | 0.65 |
| R3 (`h27.html`) | `ref-27.png` | 4.21 | 4.21 | 1.78 | 1.16 |
| R5 (`h28.html`) | `ref-28.png` | 2.40 | 2.40 | 0.24 | 0.23 |

Lecture : l'écart « livré » inclut les défauts connus du rendu de référence (texte plus bas de 0,07 em, feuille de R1 étirée) ; l'écart « émulé » les reproduit et
mesure ce qui reste : le crénelage des contours de texte et le rééchantillonnage des photos (écart moyen ≤ 1,8 / 255, invisible à l'œil ; aucune forme, couleur ni rayon décalé).
<!-- scores:end -->

## Limites

* Les textes d'origine sont en anglais et factices : seule la **mise en page** est reprise ; aucun texte HARVEST ne doit apparaître dans le deck.
* Les photos HARVEST viennent de la banque d'images de Canva : vérifier leur licence avant toute publication publique du site (GitHub Pages).
* Les recettes sont des pages statiques : les animations sont à écrire dans les slides (attributs `data-anim`, ARCHITECTURE.md §6).
* Les composants génériques `.hv-*` reproduisent l'apparence, pas les coordonnées au pixel près : les coordonnées exactes sont dans les tables ci-dessus.
