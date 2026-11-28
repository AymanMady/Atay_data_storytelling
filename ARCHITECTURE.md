# ATAY — Présentation interactive : architecture et contrat technique

Ce document est la **référence unique** pour toute personne (ou agent) qui écrit du code dans `presentation_web/`.
Il est volontairement précis : le moteur, le kit graphique et chaque slide doivent s'emboîter sans surprise.

## 1. But

Reproduire **fidèlement** ta présentation Canva (`finale_presentation/ATAY.pptx`) en code (HTML / CSS / JavaScript + D3),
comme le fait la prof dans son cours (<https://osidenna.github.io/datastory/>), et la rendre **animée** et **interactive** :

* mode **Présenter** (une slide par écran, flèches du clavier, Échap pour la vue d'ensemble) ;
* **étapes** (« fragments ») : chaque slide peut révéler son contenu en plusieurs temps — le graphique reste en place
  et change d'état, comme les graphiques épinglés du cours (`scrolly`) ;
* mode **Défiler** (scrollytelling) : le même contenu, piloté par la molette / le doigt ;
* **graphiques D3 animés** (courbes qui se dessinent, barres qui poussent, points qui apparaissent, compteurs), avec
  info-bulles au survol ;
* questions **« À votre avis ? »** optionnelles (comme les questions du cours), désactivées par défaut ;
* animations partout : entrées en cascade, feuilles qui bougent, vapeur du verre de thé, transitions entre slides.

**Qualité = ton travail ne change pas** : mêmes titres, mêmes textes, mêmes chiffres, mêmes messages, mêmes couleurs.
On peut améliorer la lisibilité (tailles de police, espacements) mais jamais retirer une information ni en inventer une.
Tous les chiffres viennent de `../data_prep/` (`resultats.json`, `resultats_complements.json`, CSV).

## 2. Contraintes techniques (non négociables)

1. **Aucune étape de build.** Ouvrir `index.html` (double-clic, `file://`) doit fonctionner. Donc :
   scripts **classiques** (`<script src>`), **pas de modules ES**, **pas de `fetch`/XHR** de fichiers locaux.
   Les données sont des fichiers `.js` qui remplissent `window.ATAY.data` (comme `data-cm1.js` dans le cours).
2. **100 % hors-ligne.** Aucune ressource réseau (CDN, polices Google…). D3 v7.9.0, polices et images sont locales.
3. **D3 v7 uniquement** (`vendor/d3.v7.9.0.min.js`) pour les graphiques. Pas d'autre bibliothèque sans l'ajouter à `vendor/`
   et la documenter ici. Animations : CSS + Web Animations API (+ `d3.transition` pour les graphiques).
4. **Accessibilité et confort** : `prefers-reduced-motion` respecté (états finaux instantanés), `:focus-visible` visible,
   boutons et SVG avec `aria-label` en français, contraste suffisant, aucune info portée par la couleur seule.
5. **Performance** : animer `transform` et `opacity` ; pas de `filter: blur()` animé sur de grandes surfaces ; images
   optimisées (`assets/img`) ; pas de relayout en boucle ; 60 fps visés sur un portable standard.
6. **Pas d'erreur console**, pas de 404. `localStorage` toujours dans un `try/catch`.
7. Langue de l'interface, des commentaires de code et des textes : **français** (identifiants de code en anglais).
   Nombres au format français : séparateur de milliers U+202F (espace fine insécable), virgule décimale,
   signe moins typographique « − » (U+2212), « × » (U+00D7), « % » précédé d'une espace insécable.
8. Pas de dépendance à un serveur. Un `README.md` explique comment présenter, exporter en PDF, publier (GitHub Pages).

## 3. Arborescence

```
presentation_web/
  index.html                 point d'entrée (balises <script> générées par tools/build_index.py)
  README.md                  mode d'emploi pour l'utilisateur (français)
  ARCHITECTURE.md            ce document
  DESIGN.md                  charte graphique, recettes de mise en page (style Canva + HARVEST)
  css/
    tokens.css               @font-face, variables (couleurs, polices, tailles, durées, easings)
    base.css                 viewport, scène 1920×1080, calques, slide racine, utilitaires data-anim
    chrome.css               barre de progression, HUD, vue d'ensemble, notes, aide, laser, quiz, info-bulle
    components.css           composants partagés des slides (feuille, bloc olive, verre, cadre, nav HARVEST…)
  js/
    order.js                 ordre / sections / niveaux (core, extra) des slides   ← source unique de l'enchaînement
    core/
      kit.js                 formats fr, DOM, info-bulle, point de scène, utilitaires
      anim.js                animations (data-anim, compteurs, tracés, confettis de feuilles, vapeur, parallaxe)
      charts.js              kit D3 (axes, grilles, annotations, tracés/barres animés, motifs hachurés)
      quiz.js                « À votre avis ? »
      engine.js              registre, navigation, étapes, transitions, modes, HUD, vue d'ensemble, notes, aide
      boot.js                démarrage (attend polices et images, lit l'URL, lance le moteur)
    slides/
      _shared-*.js           code partagé entre plusieurs slides (chargé avant les slides)
      NN-<id>.js             une slide = un fichier (NN = rang indicatif, <id> = identifiant de js/order.js)
  data/
    <id>.js                  données d'une slide  →  ATAY.data['<id>'] = {...}
    notes.js                 notes de l'orateur (script oral) →  ATAY.notes['<id>'] = {...}
  assets/
    fonts/                   woff2 (Vidaloka, Work Sans 400/500/700, Oswald 700)
    img/                     photos, feuilles, verres (WebP/JPEG/PNG optimisés)
    svg/                     tracés décoratifs (tourbillons, vagues)
    thumbs/                  vignettes générées (vue d'ensemble) : <id>.jpg
  vendor/d3.v7.9.0.min.js
  tools/                     développement uniquement (non nécessaire pour présenter)
    build_index.py           régénère les <script> de index.html
    data/                    scripts Python qui produisent data/*.js depuis ../data_prep
    qa/                      outils Playwright (captures, tests, comparaison aux slides Canva)
    reference/               slides Canva de référence (PNG 1920×1080), PPTX dézippé, figures d'origine
```

Ordre de chargement dans `index.html` : D3 → `js/order.js` → `js/core/*` → `data/*.js` → `js/slides/_shared-*.js`
→ `js/slides/NN-*.js` → `js/core/boot.js`. `tools/build_index.py` produit ce bloc entre les marqueurs
`<!-- scripts:start -->` et `<!-- scripts:end -->` (idempotent : il peut être relancé à tout moment par n'importe qui).

## 4. La scène

* Toutes les slides sont dessinées sur une scène **1920 × 1080 px** (les coordonnées du PPTX : 1 px = 9525 EMU, 1 pt = 4/3 px).
  Le moteur met la scène à l'échelle de la fenêtre (`transform: scale`, centrée, bandes sombres si le ratio diffère).
  Tout est exprimé en px de scène : le texte et les SVG restent nets quelle que soit la taille de la fenêtre.
* Calques (z-index) : `0` fond · `10` décor (feuilles, blocs, photos) · `20` contenu (titres, textes) · `30` graphique ·
  `40` annotations/overlay de slide · `90` info-bulle. Le HUD, la vue d'ensemble, les notes sont **hors** de la scène.
* Chaque slide a un élément racine `<section class="slide" id="slide-<id>" data-id="<id>">`, positionné en absolu,
  1920×1080, `overflow: hidden`. **Le CSS de la slide est préfixé par `#slide-<id>`.**

## 5. Contrat d'une slide

```js
ATAY.defineSlide({
  id: 'the-cafe',                         // = identifiant dans js/order.js
  title: 'Le monde boit du café, la Mauritanie du thé : 13 t de thé importées pour 1 t de café', // texte brut (vue d'ensemble, a11y)
  short: 'Thé ou café ?',                 // libellé court (optionnel)
  steps: 1,                               // nombre d'états SUPPLÉMENTAIRES après l'entrée (0 = slide sans étape)
  transition: 'slide',                    // transition d'ENTRÉE : 'fade' | 'slide' | 'zoom' | 'wipe' | 'pour' | 'none'
  duration: 40,                           // secondes prévues (minuteur de l'orateur) — optionnel
  predict: null,                          // question « À votre avis ? » — voir §9 (optionnel)
  css: `#slide-the-cafe .title { … }`,    // CSS propre à la slide, injecté une seule fois
  create(ctx) {                           // appelé UNE fois par instance ; construit le DOM dans ctx.root
    ctx.root.innerHTML = `…`;
    // … graphiques D3, écouteurs, etc.
    return {
      enter(opts) {},                     // la slide devient active (opts: {animate, direction, instant})
      step(i, opts) {},                   // aller à l'état i (0..steps) — opts: {animate, from, direction}
      leave() {},                         // la slide quitte l'écran : stopper minuteurs et boucles
      final() {},                         // état final SANS animation (impression, vignettes) — optionnel
      destroy() {}                        // nettoyage — optionnel
    };
  }
});
```

**Règles d'or**

* `step(i)` est **idempotent et sans mémoire** : on doit pouvoir aller de n'importe quel état à n'importe quel autre
  (clavier → et ←, clic dans la vue d'ensemble, défilement). Écrire `render(state, animate)` plutôt que des « événements ».
  Si `opts.animate === false` ou `ctx.reduced` : passer à l'état final tout de suite, sans transition.
* `enter()` + les attributs `data-anim` (§6) jouent l'**entrée** (état 0). Quand on arrive par la gauche (retour arrière),
  le moteur appelle `enter({animate:false})` puis `step(steps, {animate:false})` : la slide apparaît dans son dernier état.
* Toute animation longue doit être **annulable** (`ctx.timer`, `ctx.raf`, ou transitions D3 interrompues avec `selection.interrupt()`).
* Aucune slide ne touche à `document`, au `<body>` ou aux éléments d'une autre slide.

**`ctx`** fourni par le moteur :

```
ctx.id, ctx.root, ctx.stage = {w:1920, h:1080}
ctx.d3, ctx.data (= ATAY.data), ctx.kit, ctx.anim, ctx.charts, ctx.config
ctx.reduced            true si on doit éviter les animations (prefers-reduced-motion, ?test, ?anim=0)
ctx.step, ctx.steps    état courant / nombre d'étapes (lecture)
ctx.go(idOuRang, step) / ctx.next() / ctx.prev()      navigation programmatique (ex. liens du plan)
ctx.timer(fn, ms)      setTimeout annulé automatiquement à leave()
ctx.raf(fn)            requestAnimationFrame annulé automatiquement à leave()
ctx.tooltip            info-bulle de la slide : {show(html, x, y), move(x, y), hide()} (coordonnées de scène)
ctx.announce(texte)    annonce aria-live
```

## 6. Animations

### 6.1 Langage de mouvement (tokens dans `css/tokens.css` et `ATAY.anim.tokens`)

* Easings : `out = cubic-bezier(.22,.8,.2,1)` (entrées) · `inOut = cubic-bezier(.65,0,.35,1)` (transitions) ·
  `spring = cubic-bezier(.34,1.56,.64,1)` (rebond léger, pastilles et points).
* Durées : `fast 240 ms` · `base 600 ms` · `slow 1000 ms` · `chart 1200 ms`. Décalage de cascade : `stagger 70–120 ms`.
* Principe : **chaque élément visible entre en scène** (jamais d'apparition sèche), dans l'ordre de lecture :
  fond/décor → titre → graphique → annotations → détails. Décor ambiant discret (feuilles qui balancent ±2–3°,
  vapeur sur les verres, légère dérive des blocs), jamais distrayant.

### 6.2 Attributs déclaratifs (gérés par le moteur, sans code)

| Attribut | Effet |
| --- | --- |
| `data-anim="fade\|rise\|drop\|left\|right\|zoom\|pop\|wipe-x\|wipe-y\|blur\|draw\|type"` | animation d'entrée de l'élément |
| `data-delay="300"` / `data-dur="800"` / `data-ease="spring"` | retard, durée (ms), courbe |
| `data-stagger="90"` (sur un parent) | les enfants `[data-anim]` entrent en cascade, 90 ms d'écart |
| `data-from="2"` / `data-to="3"` | visible seulement pour les étapes 2 ≤ étape ≤ 3 (entre/sort avec l'animation de l'élément) |
| `data-loop="sway\|float\|pulse\|spin\|steam"` | animation ambiante en boucle (coupée en `?test` et `reduced`) |
| `data-parallax="0.03"` | décalage selon la souris (profondeur 0–0.1) |
| `data-count="248000"` (+ `data-decimals`, `data-from-value`, `data-suffix`) | compteur animé, format français |
| `data-go="the-cafe"` | clic → navigue vers cette slide |

Les éléments `[data-anim]` sont **cachés avant leur entrée** (pas de flash) et visibles tout de suite si `animate:false`.

### 6.3 `ATAY.anim` (code)

`play(root,{instant})`, `reset(root)`, `stagger(els,{each,start})`, `count(el,to,{from,dur,decimals,suffix,fmt})`,
`draw(pathEl,{dur,delay})`, `grow(els,{axis,dur,stagger})`, `pop(els,{dur,stagger})`, `tween(fn,dur,ease)` (rAF, annulable),
`parallax(root)`, `confetti(host,{leaves:true})`, `steam(host)`, `tokens`, `reduced()`.

### 6.4 Transitions entre slides (moteur)

`fade` (fondu + léger zoom) · `slide` (poussée horizontale avec parallaxe, sens selon la navigation) · `zoom` ·
`wipe` (panneau olive `#648B33` qui balaie l'écran, comme les blocs HARVEST) · `pour` (vague de thé qui monte puis se retire,
réservée aux slides « verre »). Le retour arrière joue la transition inverse. `?test` : aucune transition.

## 7. Moteur (`ATAY.engine`)

**Navigation** : `→ ↓ Espace Entrée PageDown` suivant (étape puis slide) · `← ↑ Retour PageUp` précédent · `Début/Fin` ·
clic/tap bord droit/gauche · balayage tactile · bouton du HUD. Molette : désactivée en mode Présenter (évite les sauts), active en mode Défiler.
**Raccourcis** : `F` plein écran · `G`/`Échap` vue d'ensemble · `N` notes de l'orateur + minuteur · `H`/`?` aide ·
`L` laser · `B` écran noir · `Q` questions « À votre avis ? » · `M` mode Présenter/Défiler · `V` version complète/courte.
**Adresse** : `#/<id>` ou `#/<id>/<étape>` (rang numérique accepté : `#/12`). Rechargement = même position.
**Paramètres d'URL** : `?mode=scroll` · `?version=courte|complete` · `?print` (toutes les slides en état final, une par page 1920×1080,
prêt pour « Enregistrer en PDF ») · `?embed` (une seule slide, sans HUD) · `?test` (déterministe : pas de transition, pas
de boucle ambiante, animations instantanées, `body[data-ready="1"]`) · `?quiz=1` · `?anim=0` · `?speed=0.5…3` (échelle de temps).

**Versions** : `tier:'core'` = version courte (ta présentation Canva + conclusion) ; `tier:'extra'` = slides de ta version d'origine
redessinées. Par défaut : **version complète**. Le HUD propose un interrupteur visible « Version complète · N slides / courte · M slides ».

**Modes**
* *Présenter* : une slide visible, transitions, étapes au clavier.
* *Défiler* : la scène reste fixe ; un espaceur de hauteur ≈ Σ(1+étapes)×70 vh pilote la position : le défilement fait avancer
  l'étape/la slide courante (seuils, avec transitions) — équivalent des `scrolly` du cours. Rail de points à droite.
  Passer d'un mode à l'autre conserve la position.

**HUD** (capsule discrète, masquée après ~2,5 s d'inactivité sauf focus) : précédent · `n / N` · suivant · vue d'ensemble · notes ·
version · mode · questions · aide · plein écran ; indicateur des **trois verres** (le verre de la section courante se remplit,
les précédents sont pleins) ; fine **barre de progression** verte en haut de la fenêtre.

**Vue d'ensemble** : grille de cartes (vignette `assets/thumbs/<id>.jpg` si présente, sinon carte titre), groupées par section,
badge « bonus » pour `extra` en version courte ; navigation clavier (flèches, Entrée) et clic.

**Notes** : panneau repliable avec `ATAY.notes[id]` = `{duree, a_dire, graphique, interpretation, transition}` + minuteur
(temps écoulé / temps prévu cumulé par slide).

**Laser** (`L`) : pastille olive qui suit la souris. **Écran noir** (`B`).

**API de test** (utilisée par les outils QA) :
`ATAY.engine.ready` (Promise) · `go(cible, step, {animate, transition})` → Promise · `next()` · `prev()` · `state()` →
`{index, id, step, steps, total, mode, version}` · `flow()` → liste des slides actives · `settled()` (Promise : plus rien
n'est animé) · `setMode()` · `setVersion()` · `scale` · `get(id)` → `{def, instance, root}`.
En `?test`, `document.body.dataset.state = "<id>:<étape>"` est mis à jour après chaque changement.

**Slide absente** : écran « Slide en construction » (titre issu de `order.js`), pour que le deck soit toujours complet.

## 8. Kit graphique (`ATAY.charts`, `ATAY.kit`)

* `kit.fr(x, d=0)` (« 12 345,6 », U+202F), `kit.pct(x,d)`, `kit.signed(x,d)` (« +40 % », « −15 % »), `kit.stagePoint(evt)`,
  `kit.el(html)`, `kit.esc`, `kit.tooltip(root)`.
* `charts.colors` (palette ATAY, §DESIGN) · `charts.svg(host,{w,h,margin,label})` → `{svg,g,w,h,iw,ih}` ·
  `charts.axisX/axisY/grid` (style léger comme les figures matplotlib d'origine) · `charts.label(g,{…})` (étiquette directe) ·
  `charts.hatch(defs,id,color)` (motif hachuré des valeurs provisoires/non comparables) ·
  `charts.drawLine/growBars/pop/fade/count` (animations réversibles) · `charts.bindTip(sel, htmlFn, tip)`.
* **Taille de texte dans les graphiques (px de scène) : graduations ≥ 22, étiquettes/annotations ≥ 24, étiquettes directes
  fortes ≥ 26.** La police est Work Sans (comme le reste du deck).
* **Fidélité des données** : chaque graphique reprend exactement les séries, étiquettes, annotations, couleurs et messages de la
  figure d'origine (`../figures/`, `tools/reference/charts/`, `../src/04_graphiques.py`). Chaque marque porte `data-*` (année,
  valeur) pour que les tests puissent la relire.

## 9. Questions « À votre avis ? » (`predict`)

Optionnelles (`Q` ou `?quiz=1`), désactivées par défaut. Forme :
`predict: { prompt:'À votre avis, combien de kilos de thé… ?', options:[{t:'0,4 kg', ok:false, why:'…'}, {t:'3,3 kg', ok:true, why:'…'}, …], after:'…' }`.
Le moteur affiche une carte (style cours : choix → vérifier → retour, feuilles en confettis si juste) **avant** l'entrée de la slide ;
la slide est jouée ensuite normalement. Réponse toujours = chiffre du titre de la slide ; explications tirées des notes / de `resultats.json`.

## 10. Données et notes

* `ATAY.data['<id>']` : fichier `data/<id>.js` écrit par un script `tools/data/build_<id>.py` (reproductible, lit `../data_prep`
  ou `../data_brut`). L'en-tête du fichier cite fichier source et colonnes. Jamais de recopie manuelle de chiffres.
* `ATAY.notes['<id>']` : `data/notes.js`, produit par `tools/data/build_notes.py` à partir de `../src/script_oral.py` (ton script oral).

## 11. Outils QA (`tools/qa/`)

`deck.js` (bibliothèque Playwright, Chrome système `/usr/bin/google-chrome`) : `open({query,w,h})`, `go(page,id,step)`, `shot(page,out)`,
`state(page)`, `frames(page,id,{at:[0,300,900,1800]})` (captures animées), `errors(page)` (console/404).
CLI : `node tools/qa/shot.js <id> <step> <out.png>` · `node tools/qa/shot-all.js <dossier>` · `python3 tools/qa/diff.py a.png b.png out.png`
(écart moyen + carte de différences) · `node tools/qa/check.js` (toutes les slides × étapes : erreurs console, 404, débordements).
Références : `tools/reference/slides/ref-NN.png` (slides Canva, NN = numéro Canva), `tools/reference/charts/*` (graphiques d'origine).

## 12. Qui possède quoi

Chaque agent/personne **n'édite que les fichiers de sa mission**. Le cœur (`css/*`, `js/core/*`, `js/order.js`, `index.html`) est figé
une fois la fondation validée : une slide qui a besoin d'un changement du cœur le **demande dans son rapport** (ne le modifie pas).
Le CSS propre à une slide va dans sa propriété `css`, jamais dans `css/components.css`.

## 13. Critères d'acceptation (par slide)

1. **Fidélité** : à l'état final, la slide reprend la mise en page de la slide Canva (`tools/reference/slides/ref-NN.png`) — positions,
   polices, tailles, couleurs, textes — à quelques pixels près ; les graphiques reprennent les données et annotations d'origine.
2. **Animation** : entrée orchestrée, étapes fluides dans les deux sens, aucun clignotement ni saut de mise en page, boucles ambiantes douces.
3. **Interactivité** : au moins une interaction utile par slide de graphique (info-bulle au survol, survol/clic qui met en évidence,
   légende cliquable…) ; liens de navigation là où c'est naturel (plan, verres).
4. **Robustesse** : zéro erreur console, fonctionne à 1280×720, 1920×1080 et 2560×1440, états identiques en avant et en arrière,
   `?print` donne l'état final complet, `reduced` donne des états finaux sans mouvement.
5. **Code** : lisible, commenté en français, pas de duplication évitable, CSS préfixé, pas de variable globale hors `window.ATAY`.


---

## Annexe A — API réelle du cœur

> Écrite par E1 (moteur) à partir du code livré. **En cas d'écart avec les §5–§9, c'est cette annexe qui fait foi** (les §5–§9 décrivent
> l'intention ; l'annexe décrit ce que `js/core/*.js` expose réellement). E2 la complète pour l'interface (chrome, vue d'ensemble, notes,
> défilement, impression). Les exemples exécutables sont dans `tools/dev/demo-slides.js` ; les tests dans `tools/dev/engine-test.js`.

### A.1 Fichiers du cœur, ordre de chargement, où vit chaque style

| Fichier | Rôle |
| --- | --- |
| `css/tokens.css` | `@font-face` (+ micro-police « ATAY Space » pour l'espace fine U+202F), variables `--olive`, `--deep`, `--accent`… `--ease-*`, `--dur-*`, `--z-*`, `--ui-*` |
| `css/base.css` | scène 1920×1080, `.slide`, états des `[data-anim]`, utilitaires, impression ET **le style de tout ce que le cœur génère** : transitions (`.tr-*`), info-bulle (`.atay-tip`), confettis (`.atay-confetti/.atay-leaf`), vapeur (`.atay-steam/.atay-wisp`), écrans `.slide-error` / `.slide-warn` / `.slide-ph`, carte de question `.quiz*` / `.qbtn*`. `chrome.css` peut les surcharger, pas besoin de les redéfinir. |
| `js/core/kit.js` → `anim.js` → `charts.js` → `icons.js` → `transitions.js` → `quiz.js` → `engine.js` | dans cet ordre (chaque fichier lit les précédents au chargement) |
| fichiers d'interface (E2) | après `engine.js`, avant `data/*.js` (`chrome`, `overview`, `notes`, `scroll`, `print`, puis tout autre `js/core/*.js` non reconnu : `build_index.py` les ajoute tout seul) |
| `js/core/boot.js` | dernier script : attend les 5 polices (`document.fonts.load`), appelle `engine.prepare()` (init + `create()` de la slide de départ hors écran), attend le décodage de ses images (3 s au total), puis `engine.start()` |

`python3 tools/build_index.py` régénère les blocs `<!-- styles:start/end -->` et `<!-- scripts:start/end -->` de `index.html` (idempotent ; `--check` pour vérifier sans écrire).
Aucune variable globale hors `window.ATAY` (`ATAY.engine`, `.anim`, `.charts`, `.kit`, `.quiz`, `.icons`, `.transitions`, `.order`, `.sections`, `.data`, `.notes`, `.config`, `.defineSlide`).

### A.2 Contrat d'une slide — précisions

```js
ATAY.defineSlide({ id, title, short?, steps?=0, transition?='fade', duration?, predict?, css?, create(ctx) })
```

* `id` doit figurer dans `js/order.js` (sinon la slide est ignorée avec un avertissement). `title` : texte brut (a11y, vue d'ensemble) ; à défaut le titre de `order.js`, puis `humanize(id)`.
* `transition` = transition **d'entrée** de la slide quand on avance ; en reculant le moteur joue la transition de la slide que l'on quitte, **à l'envers**. Noms : `fade slide zoom wipe pour none` (inconnu → `fade` + avertissement). Sous `prefers-reduced-motion`, `?test` et `?anim=0` : aucune transition.
* `create(ctx)` est appelée **une seule fois** (au premier besoin, ou ~1 s avant, pendant un moment calme pour la slide suivante). Le CSS `def.css` est injecté **avant** `create`. Elle peut ne rien renvoyer ; toute méthode absente est ignorée.
* Chaque méthode est appelée dans un `try/catch` : une exception est journalisée (`[ATAY] Slide « id » : erreur dans <phase>() — …`), ajoutée à `ATAY.engine.errors`, émise (`'error'`) et affichée : **écran d'erreur** plein pour `create()`, **pastille** pour les autres phases. Le reste du deck continue.

**Séquences d'appels** (le moteur ajoute les `data-*` : `anim.play` juste avant `enter`, `anim.setStep` juste avant `step`) :

| Situation | Appels |
| --- | --- |
| arrivée par la droite (`next()`, clic, `go()` en avançant), étape de départ 0 | `enter({animate:true, direction:1, step:0, …})` |
| arrivée par la **gauche** (`prev()`, `go()` en reculant) | `enter({animate:false, direction:-1, step:steps})` puis, si `steps>0`, `step(steps, {animate:false, from:0, direction:1})` : la slide apparaît dans son **dernier état** |
| arrivée à une étape n>0 (hash `#/id/2`, `go(id, 2)`, lien `data-step`) | `enter({animate:false, step:n})` puis `step(n, {animate:false, from:0})` |
| étape suivante / précédente / saut d'étape | `step(n, {animate:true\|false, from, direction, source})` — **idempotent et sans mémoire** |
| la slide quitte l'écran (début de la transition) | `leave()` ; `ctx.timer`/`ctx.raf` annulés ; info-bulle masquée ; parallaxe arrêtée. Le contenu reste visible jusqu'à la fin de la transition, puis éléments `data-anim` cachés et boucles `data-loop` stoppées |
| `engine.renderFinal(id)` (impression, vignettes) | `enter({animate:false, final:true, step:steps})`, `step(steps, …)`, `final()` |
| `engine.dispose(id)` | `destroy()` puis racine et CSS retirés (la slide sera recréée au besoin) |

* `enter(opts)` : `{animate, instant (= !animate), reduced, direction (1|-1|0), step, from (id de la slide précédente|null), quiz ({correct, revealed, skipped, tries, choice}|null), source, final?}`. **Elle est appelée à chaque entrée, y compris les retours : elle doit remettre la slide à l'état 0** (graphique caché, compteurs, etc.) puis jouer l'état 0.
* `step(i, opts)` : `{animate, instant, from, direction, source, final?}`. Si `opts.animate === false` ou `ctx.reduced` : état final tout de suite.
* `opts.source` : `'key' 'click' 'swipe' 'link' 'hash' 'version' 'start' 'final'` ou ce que passe l'appelant (E2 : `'scroll'`, `'overview'`…).

**`ctx`** (objet créé par slide) : `id, root, stage {w:1920,h:1080}, d3, kit, anim, charts, icons, config` ;
getters vivants `data` (= `ATAY.data`), `notes` (= `ATAY.notes[id]`), `reduced` (= `anim.reduced()`), `step`, `steps` ;
`go(cible, step?, opts?)`, `next(opts?)`, `prev(opts?)` (→ `engine.go/next/prev`) ;
`timer(fn, ms)` → id (setTimeout ; `ms` nominales divisées par `?speed` ; annulé à `leave()`), `raf(fn)` → id (annulé à `leave()`), `clearTimer(id)`, `cancelRaf(id)` ;
`tooltip` = `kit.tooltip(root)` ; `announce(texte)`.

### A.3 `ATAY.engine`

| Membre | Signature → retour | Notes |
| --- | --- | --- |
| `ready` | `Promise<state>` | résolue quand la 1re slide est affichée (en `?test` : et `settled`) ; `body[data-ready="1"]` posé au même moment |
| `go` | `go(cible, step?, {animate?, transition?, direction?, quiz?, source?}) → Promise<boolean>` | `cible` = id, **rang 1-based** (nombre ou chaîne numérique : celui de « n / N »), ou objet `{id}`. `step` = nombre (borné à `[0, steps]`) ou `'last'`. `animate:false` : ni transition ni animation d'entrée. `transition` : nom imposé. `quiz:false` : pas de question. Résolue quand la transition est finie et l'entrée lancée ; `false` si la cible est inconnue ou si une autre navigation l'a devancée. Même slide → simple changement d'étape. Cible « bonus » en version courte → repasse en complète. |
| `next`, `prev` | `(opts?) → Promise<boolean>` | étape puis slide ; `prev()` arrive dans le **dernier état**. `false` aux extrémités |
| `first`, `last` | `(opts?) → Promise<boolean>` | `last` arrive au dernier état de la dernière slide |
| `state` | `() → {index (0-based), rank (1-based), id, step, steps, total, mode, version, section, title, moving, locked, quiz}` | `moving` = transition en cours ; `locked` = `lockNav` actif |
| `flow` | `() → [{id, index, rank, title, short, section, sectionLabel, tier, kind, canva, steps, transition, duration, placeholder, predict, built, error}]` | slides de la version courante |
| `settled` | `(timeoutMs=20000) → Promise<boolean>` | plus de transition, d'`Animation` finie en cours **dans `#stage`** (WAAPI + transitions CSS ; l'interface hors scène ne compte pas), de compteur/tween, de transition D3 active (`node.__transition`), de `ctx.timer` < 3 s. Les boucles infinies sont ignorées. 2 images calmes consécutives. |
| `setVersion` | `(v, {animate?}) → Promise<'complete'\|'courte'>` | accepte `complete/complète/full`, `courte/court/short/core`. Position conservée ; si la slide courante n'existe pas dans la nouvelle version : la plus proche dans l'ordre complet (à égalité, la précédente). Mémorisée (hors `?test/?embed/?print`) ; une bascule **automatique** vers « complète » (lien `#/id` ou `go(id)` vers une slide bonus) ne l'écrase pas |
| `setMode` | `(m) → Promise<'present'\|'scroll'>` | pose `body[data-mode]` + `html.mode-scroll`, émet `modechange`. Le défilement lui-même est à la charge d'E2 |
| `scale`, `mode`, `version`, `started`, `navLocked`, `dom` | getters | `dom = {viewport, stage, chrome, scroller, announcer}` |
| `get` | `(id) → {id, def, instance, root, ctx, built, placeholder, error, step, active} \| null` | ne crée rien |
| `build` | `(id) → get(id)` | exécute `create()` sans afficher (vignettes, impression) |
| `renderFinal` | `(id) → boolean` | état final sans animation, sans toucher à la navigation |
| `dispose` | `(id) → boolean` | détruit l'instance (refuse la slide courante) |
| `counts` | `() → {complete, courte}` | pour « Version complète · N slides / courte · M slides » |
| `use` | `(nom, initFn(engine, {chrome, stage, viewport, scroller}))` | module d'interface, appelé **avant** la 1re slide (ou tout de suite si le moteur est déjà initialisé). Même nom = remplacement. Exception isolée. |
| `onPrint` | `(fn(engine) → Promise?)` | crochet d'impression (?print) : `fn` est appelée après `renderFinal` de toutes les slides et **avant** `body[data-ready=1]` (attendre images, polices…). Erreur journalisée, jamais bloquante. Ajouté par E2 (utilisé par `print.js`) |
| `on/off/emit` | `on(nom, fn) → off()` ; `off(nom, fn?)` ; `emit(nom, data)` | voir événements |
| `keys` | `bind(combo\|[combos], handler(e), {label, group, nav, preventDefault}) → unbind()` ; `unbind(combo)` ; `list() → [{combos, label, group, nav}]` ; `pretty(combo)` ; `canon(combo)` | **le dernier qui lie un raccourci gagne** (E2 peut donc remplacer `f`, `m`, `v`, `q`). `combo` : `'f'`, `'?'`, `'Ctrl+k'`, `'Shift+Space'`, `'ArrowRight'`… (lettres/symboles : la touche produite, donc OK en AZERTY ; Maj implicite pour un caractère). `nav:true` = désactivé tant qu'un verrou existe. Le gestionnaire reçoit l'événement ; `preventDefault` est appelé sauf `preventDefault:false`. Ignoré si le focus est dans un champ de saisie ou si la carte de question est ouverte. |
| `lockNav / unlockNav` | `(raison)` | verrous nommés (vue d'ensemble, aide, notes, écran noir…). Bloquent **les entrées utilisateur** de navigation (touches `nav:true`, clic bords, balayage), **pas** `go()/next()/prev()` appelés par le code. Émet `navlock` |
| `announce`, `toggleFullscreen`, `resize` | | annonce aria-live ; plein écran (F) ; recalcul de l'échelle |
| `init`, `prepare`, `start` | | appelés par `boot.js` (ne pas appeler ailleurs) |
| `config`, `errors`, `defineSlide` | | `config` = `{test, embed, print, debug, animOff, speed, prefs, mode, version, quiz}` (= `ATAY.config`, = `ctx.config`) ; `errors` = `[{id, phase, message}]` |

**Événements** (`engine.on(nom, fn)`), émis **après** la mise à jour de l'état :

| Nom | Charge utile |
| --- | --- |
| `ready` | `state()` |
| `slidechange` | `{id, index, step, steps, total, from (id ou null), direction (1 ou -1), source}` — émis au **début** de la navigation (la transition peut durer encore ; `state().moving`) |
| `stepchange` | `{id, index, step, steps, from (étape précédente), direction, source}` |
| `modechange` | `{mode}` |
| `versionchange` | `{version, total, counts}` — émis **avant** le `slidechange` éventuel (si la slide courante n'existe pas dans la nouvelle version, le moteur va à la plus proche) ; `flow()` est déjà à jour |
| `quiz` | `true\|false` (questions activées) |
| `resize` | `{scale, width, height, x, y}` |
| `navlock` | `{locked, reasons[]}` |
| `error` | `{id, phase, message}` |

**Paramètres d'URL** : `?test` (déterministe) · `?embed` (une seule slide : celle de `#/id[/n]` ou `?slide=id&step=n`, interface masquée, hash non modifié) · `?print` · `?version=courte|complete` · `?mode=scroll|present` · `?quiz=1|0` · `?anim=0` (mouvement réduit) · `?speed=0.3…3` (échelle de temps) · `?debug` (chaque événement du moteur est écrit dans la console, niveau « debug »). L'URL l'emporte sur les préférences `localStorage` (`atay.version`, `atay.mode`, `atay.quiz`, toujours dans un `try/catch`) ; en `?test`, `?embed` et `?print`, **aucune préférence n'est lue ni écrite**.

**Adresse** : `#/<id>`, `#/<id>/<étape>`, `#/<rang>`, `#/<rang>/<étape>`. Écrite avec `history.replaceState` (aucune entrée d'historique par étape) ; `hashchange` (lien manuel) navigue. Id inconnu : avertissement, ignoré. Étape hors bornes : bornée.

**Accroches DOM / CSS posées par le moteur** : classes de `<html>` `is-started` `is-test` `is-embed` `is-print` `mode-scroll` `is-fullscreen` ; `html[data-version]` ; `body[data-state="<id>:<étape>"]` `[data-slide]` `[data-section]` `[data-mode]` `[data-version]` `[data-ready="1"]` ; variables `--stage-s`, `--stage-x`, `--stage-y` (échelle et décalage de la scène, sur `<html>`), `--tm` (= 1/`?speed`), `--print-zoom` ; `#viewport[data-edge="prev|next"]` (curseur sur les bords) ; `#announcer` (aria-live) ; `.slide.is-active` (visible) / `.is-leaving`.

**Entrées utilisateur (mode Présenter)** : `→ ↓ PageDown Espace Entrée` suivant · `← ↑ PageUp Retour Maj+Espace` précédent · `Début Fin` · `F` plein écran · `M` mode · `V` version · `Q` questions. Clic sur les 12 % gauche/droite de la scène (ou dans les bandes sombres) = précédent/suivant, sauf sur un élément interactif (`a, button, input, [role=button|link|radio], [tabindex≥0], [data-no-nav]`, `#chrome`) ou après un glissement. Balayage horizontal (≥ 50 px, 800 ms max). Molette : **aucun effet** en mode Présenter. Touche maintenue : cadence limitée (380 ms). `Entrée/Espace` sur un bouton ou un lien : activation native (n'avance pas). `[data-go]` : `data-go="id|rang|next|prev"` + `data-step` — clic **ou** Entrée/Espace (le moteur ajoute `tabindex=0` et `role=link` si l'élément n'est ni `<a>` ni `<button>`).

**Questions « À votre avis ? »** : si `quiz.isEnabled()` et que la slide cible a `predict`, qu'on **avance** (jamais en reculant), à l'étape 0, et que la slide n'a pas déjà été interrogée : `lockNav('quiz')`, `quiz.ask(predict, {id})`, puis la transition. La slide courante reste affichée pendant la question. Une autre navigation ferme la carte (« passer »). Jamais pour la 1re slide, ni en `?embed`/`?print`. Le résultat est transmis à `enter(opts.quiz)`.

**Mouvement** : `anim.reduced()` est vrai si `prefers-reduced-motion`, `?anim=0` ou `?test` (relu à chaque appel : `ctx.reduced` suit un changement en direct). Alors : aucune transition, aucun `data-loop`, parallaxe, confetti ni vapeur ; états finaux immédiats ; `go()` instantané.

### A.4 `ATAY.anim` (anim.js)

Un **handle** (`draw/grow/pop/fade`) : `{els, done: Promise, play(), reverse(), final(), reset(), cancel()}` — `play()` : caché → final ; `reverse()` : final → caché (et reste caché) ; `final()` : final sans animation ; `reset()` : caché sans animation ; l'état naturel (CSS/attributs) **est** l'état final. Options communes : `{dur, delay, stagger, ease, paused}` (`paused:true` = créé à l'état caché).

| Fonction | Signature |
| --- | --- |
| `play(root, {instant?, step?}) → Promise` | fait entrer tous les `[data-anim]/[data-from]/[data-to]` visibles à `step` (le moteur l'appelle) |
| `setStep(root, step, {animate?}) → Promise` | fait entrer/sortir les éléments à `data-from/data-to` (idempotent ; le moteur l'appelle) |
| `reset(root)` | remet tout à l'état caché, stoppe boucles et compteurs |
| `stagger(els, {each=90, start=0, anim?}) → Element[]` | pose des `data-delay` en cascade |
| `count(el, to, {from=0, dur=1200, delay, decimals, suffix, prefix, fmt, ease, instant}) → {done, cancel, finish}` | compteur au format français (espace initiale du `suffix` rendue insécable) |
| `draw(els, o) → Handle` | tracé progressif (`stroke-dashoffset`) ; `<g>` = tous ses tracés ; pointillés = fondu ; remplissage = apparaît en 2e moitié |
| `grow(els, {axis='y'\|'x'\|'xy', origin='bottom'\|'top'\|'left'\|'right'\|'center'\|fn, …}) → Handle` | barres qui poussent |
| `pop(els, o)`, `fade(els, o) → Handle` | rebond (échelle 0,3→1, ressort) ; fondu |
| `tween(fn(t), dur=600, ease='out', {delay, instant}) → {done, cancel(), finish()}` | interpolation rAF ; `fn(1)` immédiat si réduit |
| `after(msReel, fn) → cancel()` | minuteur sur la ligne de temps du document (`ms` **réelles** : passer par `anim.ms()`) |
| `parallax(root) → {stop()}`, `confetti(host, {count, x, y, spread, power, size, colors}) → {cancel, done}`, `steam(host, {count, width, height, rise, color}) → {stop, el}` | (le moteur gère la parallaxe) ; confetti et vapeur : rien en mouvement réduit |
| `startLoops(root)`, `stopLoops(root)`, `busy() → n`, `toEls(x, root)` | boucles `data-loop` ; nombre de tweens rAF actifs ; élément / sélection D3 / NodeList / sélecteur → tableau |
| `reduced()`, `setReduced(b)`, `speed`, `setSpeed(s)`, `ms(x)`, `easing(nom)`, `jsEase(nom)`, `tokens`, `init({speed, reduced})` | `tokens = {ease:{out,inOut,spring,in,linear}, dur:{fast:240,base:600,slow:1000,chart:1200}, stagger:90}` |

### A.5 Attributs déclaratifs (gérés par le moteur)

`data-anim="fade|rise|drop|left|right|zoom|pop|wipe-x|wipe-y|blur|draw|type"` · `data-delay` (ms) · `data-dur` (ms) · `data-ease` (`out|inOut|spring|in|linear` ou courbe CSS) ·
`data-stagger="90"` sur un **parent** (ses enfants animés entrent à la suite ; sinon cascade automatique de 90 ms, plafonnée à 8 rangs) ·
`data-from="n"` / `data-to="m"` (visible de l'étape n à m, entre/sort avec son animation ; sans `data-anim` = fondu) ·
`data-count="3.3"` + `data-decimals`, `data-suffix`, `data-prefix`, `data-from-value` (compteur ; `data-dur` = durée si pas de `data-anim`) ·
`data-loop="sway|float|pulse|spin|steam"` + `data-loop-amp`, `data-loop-dur`, `data-loop-phase` ·
`data-parallax="0.04"` (0–0,1) · `data-go` / `data-step` (liens) · `data-no-nav` (pas de navigation au clic sur les bords).
Classes : `.is-in` (posée par le moteur sur les éléments entrés), `.atay-ch` (caractères du mode `type`), `.sr-only`, `.nowrap`.

### A.6 `ATAY.charts` (charts.js, D3 v7)

`colors` {olive, deep, tea, sugar, sage, beige, accent, accentLight, ink, black, white, axis, grid, text, sand, leaf} · `locale`, `fmt(spec)` (d3-format français : `fmt(',.0f')(24000)` → « 24 000 ») ·
`svg(host, {w=1200,h=700,margin,label,desc}) → {svg, g, defs, w, h, iw, ih, margin}` (`label` obligatoire : aria-label) ·
`axisX(c, scale, {y, ticks, tickValues, format, size=22, color, pad, line, lineColor, label})`, `axisY(c, scale, {x, ticks, tickValues, format, size, color, pad, grid, gridColor, label})`, `grid(c, scale, {orientation, length, ticks, tickValues, color, width, x, y})` ·
`label(g, {x, y, text|[lignes], sub, anchor, size, weight, color, subColor, strong, halo, dy, lineHeight})` → `<text>` ·
`hatch(defs, id?, color, {bg, size, width, angle}) → 'url(#id)'` (les id SVG sont **globaux** : préfixer par l'id de la slide) ·
`drawLine`, `growBars`, `pop`, `fade` (→ handles, voir A.4), `count(el, to, opts)`, `group([handles])` ·
`bindTip(sel, (d, i, node) => html|null, ctx.tooltip, {hoverClass}) → unbind()` (survol, tactile, focus clavier ; pose `tabindex=0`, `aria-label` dérivé du HTML, classe `.is-hover`).
Tailles de texte minimales (px de scène) : graduations 22, étiquettes 24, étiquettes fortes 26.

### A.7 `ATAY.kit` (kit.js)

Constantes `NNBSP` (U+202F), `NBSP`, `MINUS` (U+2212), `TIMES`, `ROOT` ·
`fr(x, d=0)` (« 12 345,6 » ; négatif « −3,2 » ; arrondi « Python » : moitié vers le pair sur égalité exacte ; non fini → « – »), `pct(x, d)` (« 40 % », x déjà en %), `signed(x, d=0, unit='%')` (« +40 % », « −15 % », zéro sans signe), `val(x, d, unit)` (« 11 579 t »), `mmss(sec)`, `seconds('1 min 10 s'|'0:45'|45)` ·
`esc`, `el(html)`, `humanize(id)`, `uid(prefix)`, `clamp`, `lerp`, `once`, `rafThrottle(fn)` (`.cancel()`), `debounce(fn, ms)` ·
`params`, `flag(nom)` (`?x`, `?x=1` → vrai ; `?x=0|false|non|off` → faux), `param(nom, défaut)`, `store.get/set/remove(clé)` (localStorage protégé, clés préfixées `atay.`) ·
`url(chemin)`, `asset('img/leaf.webp')` (URL absolue depuis la racine du projet : marche depuis `index.html` et `tools/dev/`) ·
`stagePoint(evt) → {x, y}` (coordonnées de **scène** d'un événement souris/tactile, quelle que soit l'échelle), `stageCenter(node)`, `tooltip(root) → {show(html, x, y), move(x, y), hide(), el}` (coordonnées de scène ; ne déborde jamais de la scène).

### A.8 `ATAY.quiz` (quiz.js)

`init(hostChrome)` (appelé par le moteur) · `isEnabled()`, `setEnabled(b)` (émet `quiz`) · `isOpen()`, `close()` · `ask(predict, {id}) → Promise<{correct, revealed, skipped, tries, choice}>` · `forget()` · `wasAsked(id)` · `answered`.
`predict = {prompt, options:[{t, ok, why}], after}` : **champs en HTML déjà échappé** (utiliser `&nbsp;`, `&amp;`…). Clavier : `A/B/C` ou `↑↓` choisissent, `Entrée` vérifie/continue, `Échap` passe. Fausse réponse : explication propre au choix, on peut réessayer ; juste : confettis de feuilles ; « Voir la réponse » révèle.

### A.9 `ATAY.icons` (icons.js) et `ATAY.transitions`

`ATAY.icons.<nom>` = chaîne `<svg>` (24×24, trait 1,75, `currentColor`, taille `1em`, `aria-hidden`) : `prev next up down first last grid notes fullscreen fullscreenExit help keyboard laser layers scroll present question blackout menu print close check cross info plus minus play pause clock refresh leaf glasses cup` (+ alias `overview version mode exit ok error tea`). `icons.html(nom, {size, cls, label})` (taille/classe/aria-label) ; `icons.names`.
`ATAY.transitions.run(nom, {stage, from, to, dir}) → {dur, enterAt, done, cancel()}` ; `SPEC` ; `names` (le moteur est le seul appelant normal).

### A.10 Pièges (à lire avant d'écrire une slide)

1. **`data-from` / `data-to` sont réservés aux étapes** (le CSS cache tout élément qui les porte jusqu'à son entrée). Pour un lien source→destination dans un graphique (flux), utiliser `data-source` / `data-target`.
2. `enter()` est rappelée à chaque entrée : remettre l'état 0 (cf. `demo-chart`). `step()` ne doit dépendre d'aucune variable « état précédent » : se fonder sur l'état demandé (cf. `show()` de `demo-chart`).
3. N'écrire `transform` que pour du mouvement ; les rotations/miroirs **statiques** vont dans `rotate:` / `scale:` / `translate:` (les animations du moteur se composent avec eux). Ne jamais mettre `will-change` sur `#stage` ni de `filter: blur()` animé sur de grandes surfaces.
4. Les slides inactives sont `visibility:hidden` (pas `display:none`) : `getBBox`, `getTotalLength`, mesures de texte fonctionnent dès `create()`. Attendre les polices est fait par `boot.js` pour la 1re slide ; les suivantes sont créées après.
5. Les id SVG (`<pattern>`, `<clipPath>`, `<linearGradient>`) sont globaux au document : les préfixer (`'the-cafe-hatch'`) ou utiliser `kit.uid()`.
6. `ctx.timer` n'est pas fait pour une **boucle périodique** (un minuteur < 3 s toujours en attente empêche `settled()`) : pour de l'ambiant, utiliser `data-loop` ou une animation WAAPI infinie (ignorées par `settled`). Pas de boucle `ctx.raf` permanente sans nécessité (le test « pas de fuite » exige zéro rAF au repos).
7. Déterminisme `?test` : pas de `Math.random()`, `Date.now()` ni d'ordre dépendant du temps dans le rendu d'état final ; les `d3.transition` doivent passer par `ctx.reduced` (durée 0) ; rien ne doit se mettre à bouger tout seul.
8. `data-parallax` pose la propriété `translate` (`var(--px) var(--py)`) : ne pas lui donner un `translate` plus spécifique, ni l'employer sur un élément qui a déjà un `translate` statique.
9. Une slide ne touche ni `document`, ni `<body>`, ni la racine d'une autre slide ; pas de `go()` dans `create()`. Les écouteurs globaux (`window`, `document`) sont ajoutés dans `enter()` et retirés dans `leave()`.
10. Rang vs index : `go(3)` = **3e slide** (1-based, comme `#/3`) ; `state().index` = 0-based (index dans `flow()`), `state().rank` = 1-based.
11. `engine.go()` renvoie une Promise résolue **à la fin de la transition** ; pour attendre aussi la fin des animations d'entrée : `await engine.go(…); await engine.settled();`. Dans un test déterministe, passer `{animate:false}` ou ouvrir `?test`.
12. `predict` : les textes sont du HTML, la réponse juste est le chiffre du titre de la slide.
13. Boutons dans une slide : de vrais `<button type="button">` avec `aria-label` en français ; `data-go` pour naviguer.
14. Ne jamais écrire `visibility:visible` sur un enfant d'une slide : il percerait la slide inactive (`visibility:hidden`) ; utiliser `visibility:inherit`.

### A.11 Pour E2 (interface) — ce que le cœur fournit et attend

* **Brancher l'interface** : `ATAY.engine.use('hud', (engine, dom) => {…})` ; `dom.chrome` (`#chrome`, vide, hors scène : l'interface y vit, en px d'écran) ; ne rien écrire dans `#stage`. Lire `engine.state()` au démarrage puis `engine.on('slidechange' | 'stepchange' | 'versionchange' | 'modechange' | 'quiz' | 'resize' | 'navlock')`.
* **Sections et « trois verres »** : `ATAY.sections` (`{n, label, q}`) ; `state().section`, `flow()[i].section`, `flow()[i].kind` (`divider` = slide-verre).
* **Raccourcis** : `engine.keys.bind(...)` avec `label` et `group` (l'aide `H`/`?` lit `engine.keys.list()` et `engine.keys.pretty(combo)`) ; le cœur lie déjà `→ ↓ PgDn Espace Entrée`, `← ↑ PgUp Retour Maj+Espace`, `Début`, `Fin`, `F`, `M`, `V`, `Q`. Pour une touche qui ouvre un overlay : `engine.lockNav('overview')` à l'ouverture, `unlockNav('overview')` à la fermeture ; les touches non `nav` (Échap, G…) restent actives pendant le verrou.
* **Navigation** : toujours `engine.go(id|rang, step, {source:'overview'})`, `next()`, `prev()` ; jamais d'accès direct aux racines. Pour un changement sans animation (défilement continu) : `{animate:false}` ou `{transition:'none'}`.
* **Mode Défiler** : le cœur ne fait que `setMode('scroll')` (→ `html.mode-scroll`, `body[data-mode]`, `modechange`). `#scroller` (déjà dans `index.html`) est un espaceur dont E2 pose la hauteur ; E2 traduit `scrollTop` ↔ `(index, step)` en appelant `engine.go(…, {source:'scroll'})` et en ignorant les `slidechange/stepchange` dont `source === 'scroll'` (pas de boucle). Les touches de navigation du cœur restent actives en mode Défiler (elles appellent `go()` : E2 resynchronise le défilement sur l'événement).
* **Impression `?print`** : le moteur construit toujours toutes les slides en état final (`startPrint` : `renderFinal`, `html.is-print`, `--print-zoom`, `body[data-ready=1]`). Un module peut s'y accrocher avec `engine.onPrint(fn)` (c'est ce que fait `print.js`, voir A.13) ; `engine.use('print', …)` ne désactive plus le repli (modification E2).
* **Vignettes** : `engine.build(id)` puis `engine.renderFinal(id)` sont possibles mais modifient la vraie slide ; préférer `assets/thumbs/<id>.jpg` produit par `tools/qa/make-thumbs.js`.
* **Mode test** : `html.is-test` ⇒ aucune animation CSS/WAAPI ni transition ; le HUD ne doit pas apparaître (ou rester masqué) pour que les captures de la scène soient stables. `html.is-embed` et `html.is-print` masquent déjà `#chrome` (CSS du cœur).
* **Écran noir (B)**, **laser (L)**, **notes (N)** : overlays dans `#chrome` ; le laser suit `pointermove` sur `document` (le moteur n'intercepte pas le pointeur sauf `click` sur `#viewport` et l'indicateur de bord).
* **Focus** : le moteur place le focus sur la racine de la slide (`tabindex=-1`, sans contour) à chaque changement de slide si rien d'autre n'est focalisé ; il ne vole pas le focus d'un bouton du HUD.
* **Annonces** : `engine.announce(texte)` (zone `#announcer`). Le moteur annonce déjà « Slide n sur N : titre » et « Étape i sur n ».
* **Questions** : `ATAY.quiz.setEnabled(bool)` (bouton du HUD) ; le style de la carte est dans `base.css`.
* **Boutons** : réutiliser `ATAY.icons.*` (`font-size` du bouton = taille de l'icône).

### A.12 Outils de développement du cœur

* **Démo isolée** : `tools/dev/demo.html` (8 slides + 1 absente) — paramètres `?test` `?fail` (une slide plante dans `create()`) `?quiz=1` `?speed=0.3` `?version=courte` `#/demo-chart/2` `?embed` `?print`. C'est l'exemple canonique du contrat (`tools/dev/demo-slides.js`).
* **Tests du cœur** : `node tools/dev/engine-test.js` (Chrome système, `file://`, ~1 min ; `--only <mot>` pour une suite) : démarrage propre (deck réel + démo) · navigation avant/arrière (étapes, clavier, clic bords, balayage, molette, `data-go`) · hash et rechargement · versions · `?test` déterministe (captures identiques) · `?embed` · `prefers-reduced-motion` · échelle (1280×720 → 2560×1440, portrait) · erreur isolée (create, enter, step) · fuites de minuteurs · questions · info-bulle · événements, raccourcis, verrou, modes, annonces aria-live · transitions · parcours complet du deck réel (avant, arrière, version courte) · marche aléatoire de 300 actions (invariants d'état) · slide définie tardivement / détruite · briques `kit` / `charts` / `anim` · aucune variable globale hors `ATAY` et `d3` · police lente (boot ≤ 3 s) · `?print` (une page PDF par slide). Code de sortie 0 si tout passe.
* **`tools/build_index.py`** : régénère les `<link>`/`<script>` de `index.html` (voir A.1).


---

## Annexe B — Kit HARVEST (`ATAY.shared.harvest`) : mode d'emploi pour les slides nouvelles

> Écrite par l'agent K. Fichiers : `js/slides/_shared-harvest.js` (HTML + comportements) · bloc `/* === HARVEST KIT === */` à la fin de `css/components.css`
> (géométrie, ambiance, survols ; il s'appuie sur les `.hv-*` de la partie 4) · démo dans le vrai moteur : `tools/dev/harvest-demo.html` (+ `.js`),
> captures : `node tools/qa/harvest-shots.js [--frames]` → `tools/qa/out/harvest/`. Les cinq recettes reprennent la géométrie des modèles
> Canva 23 → 28 (`tools/reference/harvest_recipes/README.md`) ; la comparaison aux `ref-23…28.png` est dans `tools/qa/out/harvest/compare-ref.png`.

### B.1 Principe en cinq lignes

```js
const H = ATAY.shared.harvest;                                              // chargé avant les slides (nom _shared-…)
create(ctx) {
  ctx.root.innerHTML = H.r1({ id: 'par-habitant', title: '…', kpi: { value: 3.3, decimals: 1, suffix: ' kg', label: '…' }, points: ['…', '…'] });
  H.activate(ctx.root, ctx);                                                // UNE fois : titres mot à mot, nav, survols, effets d'entrée
  const zone = H.chartZone(ctx.root), { w, h } = H.chartSize(ctx.root);     // graphique D3 : charts.svg(zone, { w, h, label: '…' })
  return { enter() { /* graphique : voir B.5 pour le retard d'entrée */ }, step() {}, leave() {}, final() {} };
}
```

`r1 … r5` et `nav` renvoient une **chaîne HTML** (tout est déjà posé : `data-anim`, `data-delay`, `data-fx`, `data-loop`, `data-parallax`, `data-go`) ; `activate` n'a **rien à
voir** avec `enter()/step()/leave()` : l'entrée est jouée par le moteur, les effets du kit par un `MutationObserver` (B.5). Chaque recette est une
`<div class="h-scene h-rN">` plein cadre (1920 × 1080) : une slide peut ajouter ses propres éléments avant/après (`H.r1({…}) + '<div class="mon-annot">…</div>'`).
Les titres, textes et chiffres viennent de ta présentation / de `data_prep` : **le kit n'en invente jamais** (les libellés de la démo sont des libellés de rôle).

### B.2 Signatures

| Fonction | Rôle |
| --- | --- |
| `H.nav({ id?, current?, tone?, brand?, delay?, label? })` → `string` | Navigation ATAY : marque « ATAY » (centre ; `brand:'left'` = x 108) + « 1er verre · 2e verre · 3e verre » (Work Sans Bold 28 px, bord droit x = 1812). `current` : `0` (aucun : intro, conclusion), `1`/`2`/`3`, ou `'auto'` (défaut) : déduit de `id` (section de `js/order.js`), sinon de `ctx.id` par `activate`. `tone:'light'` = texte blanc (fond olive/photo). Le verre courant est vert profond + trait olive qui **se dessine à l'entrée** ; survol/focus : le trait se dessine du côté d'où arrive la souris, le lien se soulève ; **clic / Entrée = navigation** (`data-go="verre-N"`, la marque mène à `title`). |
| `H.r1(o)` → `string` | **R1** graphique + panneau olive. |
| `H.r2(o)` → `string` | **R2** grille encadrée + photo + bloc d'angle. |
| `H.r3(o)` → `string` | **R3** collage de trois photos. |
| `H.r4(o)` → `string` | **R4** photo plein cadre + voile + carte vert profond. |
| `H.r5(o)` → `string` | **R5** plein olive + cadre blanc + mot géant. |
| `H.activate(root, ctx)` → `{ destroy() }` | À appeler une fois dans `create()` après `root.innerHTML = …` (idempotent). Découpe les titres en mots, ajuste leur taille (B.4), met la nav à jour, branche survols/clics et le `MutationObserver` des effets. `destroy()` est facultatif (le moteur détruit la racine). |
| `H.chartZone(root)` → `Element` | Conteneur du graphique de R1 (`.h-chart .chart-zone`, sans rognage, `svg` à 100 %). |
| `H.chartSize(root)` → `{w, h}` | Taille utile du graphique en px de scène (R1 `side` : **911 × 620** ; `wide` : **1434 × 408**) — à passer à `charts.svg(zone, { w, h, … })`. |
| `H.photo(clé)` → `{src, alt, pos}` ; `H.photos` | Catalogue : `tea-pour`, `cup-biscuits`, `cookies-cup`, `glass-tray`, `tea-tray`, `saucer-light`, `camomile-cup`, `hist-intro`, `hist-chine`, `hist-caravane`, `hist-luxe`, `hist-diffusion`, `hist-tradition` (texte alternatif français et cadrage conseillés). Partout où une photo est attendue : une clé, un nom de fichier de `assets/img/` ou `{ src, alt, pos }` (`pos` = `object-position`). |
| `H.T` | Chorégraphies (ms nominales) : `H.T.r1.chart`, `H.T.r1.panel`… (pour caler une animation de graphique, B.5). |
| `H.css` | Réservé (chaîne vide) : tout le CSS du kit est dans `css/components.css`, rien à injecter dans `def.css`. |

Options communes à `r1…r5` : `id` (id de la slide : sert à la nav), `nav` (`false` = pas de navigation ; objet = options de `H.nav`), `delay` (ms ajoutées à toute la
chorégraphie, utile derrière une transition longue), `geom` (surcharge de position en px : `{ title:{left,top,width,height}, … }`, clés par recette ci-dessous), `titleSize`,
`titleFit`. Textes (`title`, `text`, `label`, `source`, `points`…) = **HTML déjà échappé** (`&nbsp;`, `&amp;`) ; utiliser U+202F / U+00A0 pour les nombres (`ATAY.kit.fr`).
Mots-clés d'un titre : `<span class="h-acc">…</span>` (olive), `h-acc--deep`, `h-acc--orange` (orange « chiffre à retenir », fonds clairs seulement).

### B.3 Les cinq recettes

| | Options propres | Zones (classes à cibler dans `#slide-<id> …`) | Géométrie (px de scène) |
| --- | --- | --- | --- |
| **R1** `H.r1` | `layout:'side'` (défaut) ou `'wide'` · `title` (71 px) · `chart:{label, html}` · `kpi:{value, decimals, prefix, suffix, text, label, accent, size, from, to}` · `points:[ 'texte' \| {text, from, to} ]` (01, 02, 03…) · `source` · `block:'behind'\|false` · `leaves:['tl']` (`tl tr bl br`) · `geom:{title, chart, panel, source}` | `.h-title` `.h-panel` (`.h-kpi-box` > `.h-kpi` `.h-kpi-label` ; `.h-points` > `.h-point` > `.h-point-num` `.hv-point-text`) `.h-chart` (> `.chart-zone`) `.h-block--behind` `.h-leaf` `.h-source` | **side** : titre x 273 y 113 l 1390 · panneau olive x 273 y 322 540 × 668 · carte graphique x 853 y 322 959 × 668 (zone intérieure 24 px de marge) · bloc olive 324 × 324 décalé derrière la carte (x 1553 y 265) · source y 1012. **wide** : carte x 273 y 296 1482 × 456 · bande olive y 784 1482 × 216 (KPI à gauche, points en colonnes) |
| **R2** `H.r2` | `title` (80 px) · `cells:[{title, text, kicker, big, html, go, step, from, to}]` · `cols` (déduit : 4 cellules → 2 × 2 ; 1 à 3 → une ligne ; 5-6 → 3 colonnes) · `photo` (défaut `'cookies-cup'`, `false` = sans) · `block:false` · `leaves` · `geom:{title, photo, grid}` | `.h-title` `.h-block--corner` `.h-photo--main` `.h-grid` (`.h-frame-svg` cadre dessiné, `.h-cells` > `.h-cell` > `.hv-item-title` `.hv-text` `.h-cell-kicker` `.h-cell-big`, `.h-rule`) | titre x 194 y 196 l 700 (l 520 si ≥ 3 colonnes) · photo x 194 y 488 511 × 375 · bloc d'angle x −54 y 675 · grille x 928 y 256 830 × 601 (3 colonnes : x 756, l 1056) ; `go:'verre-3'` rend la cellule cliquable |
| **R3** `H.r3` | `title` (80 px, aligné à droite) · `photos:[hautGauche, basGauche, basDroite]` (défaut `saucer-light`, `glass-tray`, `tea-tray`) · `blocks:{tl, br}` (HTML court dans les blocs olive : légende, chiffre) · `geom:{title, tl, bl, br, blockTl, blockBr}` | `.h-title` `.h-photo--tl/bl/br` `.h-block--tl/br` `.h-block-text` | modèle Canva 27 : photos x 198/194/817, rayon unique 20 px ; titre x 694 y 198 l 1018 |
| **R4** `H.r4` | `photo` (défaut `'camomile-cup'`) · `title` (80 px, blanc) · `paras:[HTML…]` · `textSize` (26) · `geom:{card, veil}` | `.h-bg` `.h-veil` `.h-card` (> `.h-title`, `.h-para`) | modèle Canva 23 : carte x 1056 y 160 680 × 760 (contenu centré, flex), voile dégradé olive x 108 ; nav blanche |
| **R5** `H.r5` | `word` (mot géant, 208,7 px) · `size` · `sub` (ligne dessous) · `leaves` (petites feuilles dans le cadre) · `label` | `.h-frame` (cadre blanc dessiné) `.h-hero` `.h-sub` `.h-leaf` | modèle Canva 28 : cadre x 106 y 106 1708 × 868 · mot centré (x 201, l 1519) ; nav blanche |

Surcharge dans une slide : `#slide-x .h-title { left: 220px; }` l'emporte (spécificité d'un `#id`). Les blocs olive se déplacent via `geom` ou CSS ; ne jamais redessiner un bloc olive,
un cadre ou une photo « à la main » : réutiliser `.h-block`, `.h-frame-svg`, `.hv-photo`.

### B.4 Titres : mot à mot et ajustement automatique

`activate` découpe chaque titre en mots (`<span class="h-w">` avec `data-anim="rise"`, cascade de 64 ms, 640 ms au plus) sans changer le texte ni les retours à la ligne.
Un titre plus haut que la place disponible (R1 : 212 px, R2 : 276 px avec photo / 440 sans, R3 : 270 px) est **réduit de 4 px en 4 px** (plancher 44 px) : en pratique R1 accepte ~90 caractères
en 2 lignes à 71 px ; R2 à 80 px accepte ~55 caractères (3 lignes de 700 px) avant réduction. `titleFit:false` désactive, `titleFit: <px>` change la limite, `titleSize` change la taille de départ.

### B.5 Entrées, effets, étapes

* **Ordre** (ms nominales, `H.T`) — R1 `side` : blocs/feuille 0–120 · nav 150 · titre 380 · panneau 560 (balayage) · carte du graphique 880 · KPI 950 (compteur) · points 1350 + 190 × n · source 2300.
  R1 `wide` : carte 560, bande 880. R2 : bloc 0 · titre 380 · photo 640 · cadre se dessine 700 · filets 1250 · cellules 1500 + 200 × n. R3 : blocs 0/200 · photos 330/540/750 · titre 520.
  R4 : photo 0 · voile 250 · carte 700 · titre 1000 · paragraphes 1500 + 240 × n. R5 : cadre 100 · nav 350 · lettres 650 + 95 × n · sous-titre 1650.
* **Graphique D3** : crée-le dans `create()` (zone mesurée par `H.chartSize`) et joue ses animations dans `enter()` avec un retard **après** la carte (`H.T.r1.chart` + ~400 ms, `ctx.anim.draw(path, { delay })`), en
  respectant `ctx.reduced` / `opts.animate === false` (cf. `tools/dev/demo-slides.js`).
* **Effets `data-fx`** (`glide` bloc olive qui arrive de son bord, `reveal` photo révélée par masque + zoom, `leaf` feuille qui dérive en tournant, `veil`, `bgzoom`, `letter`, `underline`) : jouées **seulement** si le
  moteur fait entrer l'élément AVEC animation (une animation `atay:entry` existe) ; retour arrière, `?test`, `?print`, mouvement réduit, vignettes : état final immédiat, aucune animation.
  Pour tes propres éléments : `data-anim` / `data-delay` comme partout (B.1).
* **Étapes** : `from` / `to` (nombres) sur `kpi`, `points[i]`, `cells[i]` posent `data-from` / `data-to` ; la slide déclare `steps: n` et n'a rien d'autre à faire (`demo-r1w` : un point n'apparaît qu'à l'étape 1).
* **Ambiance** : feuilles `data-loop="sway"`, blocs olive `float`, parallaxe souris (`data-parallax`) — coupées en `?test` et en mouvement réduit par le moteur.

### B.6 Interactions fournies (sans code de slide)

Nav : survol/focus (trait qui se dessine du côté d'entrée), clic = `go()` ; marque = couverture. Points du panneau R1 : survol (les autres s'estompent), clic/Entrée/Espace = épingler (`aria-pressed`). KPI : clic = le compteur repart.
Photos (`.hv-photo`, fond R4) : survol = zoom 1,07 et déplacement inverse du pointeur. Carte du graphique : ombre au survol. Cellules R2 : survol (teinte, léger soulèvement), `go` = lien avec flèche.
R3 : la photo survolée se soulève, les autres se désaturent. R5 : survol = les lettres se soulèvent, clic sur le mot = gerbe de feuilles + vague.

### B.7 Pièges

1. **`activate()` est obligatoire** (sans lui : titres d'un bloc, nav sans verre courant, aucun effet `data-fx`, rien d'interactif) et se fait **après** `innerHTML`, jamais dans `enter()`.
2. Les `data-anim` du kit sont déjà ordonnés : ne pas ajouter de `data-delay` aux éléments du kit ; pour ajouter un élément à la slide, caler son retard sur `H.T`.
3. `data-from` / `data-to` restent réservés aux étapes (A.10) ; `translate` / `scale` / `rotate` statiques sur un élément du kit sont déconseillés (les effets et la parallaxe s'en servent) : passer par `geom` ou le CSS de position (`left/top`).
4. Le titre de R1/R2/R3 n'est pas un `.tx` : sa position est `.h-title` ; son texte est du **HTML** (ne pas injecter de contenu non échappé).
5. Contraste : le KPI est blanc sur olive (`kpi.accent` = orange, réservé aux fonds clairs, p. ex. une cellule de R2 : `h-acc--orange`) ; la nav `tone:'light'` pour tout fond olive ou photo (R4, R5).
6. R1 : ne pas fixer la taille du graphique en dur ; lire `H.chartSize(root)`. Le bloc olive de R1 dépasse de 65 px à droite et de 57 px au-dessus de la carte (modèle) : ne rien y poser.
7. Le `<h1>` de R5 est découpé en lettres par `ATAY.intro.splitLetters` (`_shared-intro.js`, chargé avant `create`) ; un mot de plus de ~10 lettres : réduire `size` (le mot ne passe pas à la ligne).
8. Les photos viennent de la banque d'images de Canva (voir `assets/img/README.md`) : licence à vérifier avant publication.
9. Le kit ne modifie ni `index.html` ni `js/order.js` : `python3 tools/build_index.py` ajoute les squelettes `NN-<id>.js` (déjà créés pour les 13 slides nouvelles : ils ne définissent rien tant qu'ils ne sont pas remplis, l'écran « en construction » reste affiché).


### A.13 Interface et modes (E2) : `chrome.js`, `overview.js`, `notes.js`, `scroll.js`, `print.js`, `css/chrome.css`

Tout vit dans `#chrome` (hors scène, px d'écran, `font-size` = `--ui-fs` ≈ 14 px à 1280×720, 17,6 px à 1920×1080, 21 px à 2560×1440 ; tout en `em`).
Chaque fichier se branche par `ATAY.engine.use('<nom>', init)` ; en `?embed` et `?print` rien n'est construit (sauf `print.js`). En `?test` le HUD, la barre de
progression, les toasts et le rail sont **masqués** (`html:not(.ui-on) …`) pour des captures stables : ajouter `?ui` pour les voir (les tests le font). Les panneaux ouverts
volontairement (vue d'ensemble, notes, aide…) restent visibles. Classes CSS d'interface préfixées (`ui-*`, `hud-*`, `hseg-*`, `hg-*`, `ov-*`, `nt-*`, `pb-*`) : aucune collision
possible avec le CSS des slides (`.glass`, `.seg`… y sont déjà utilisés).

**Registre `ATAY.ui`** (défini par `chrome.js`, disponible dès son chargement) :
`register(nom, {open, close, isOpen, toggle?})` · `panel(nom)` · `open/close/toggle(nom)` · `isOpen(nom)` (noms : `overview`, `notes`, `help`, `laser`, `blackout`) · `modalOpen()` ·
`makeOverlay({name, el, lock=true, modal=true, focus, onOpen, onClose})` (animation `is-open`, classe `html.ov-<name>`, verrou de navigation, `inert` sur scène + HUD, piège de tabulation, retour du focus) ·
`toast(texte, {icon, sub, ms})` · `timeline()` → `{list:[{index, step, id, section}], first[], total, flow}` (un **arrêt** = une slide × chacune de ses étapes ; sert à la progression, aux verres et au défilement) ·
`currentStop()` · `glasses()` · `onChange(fn)` / `changed()` · `wake()` (réveille le HUD) · `state()` · `timer` `{start, pause, toggle, reset, elapsed(), running()}` · `scroll` `{active(), unit(), pos(), stop(), goStop(k), sync(), busy()}` · `blackoutOn`, `visible`.

**HUD** (deux capsules blanches translucides, bordure olive fine, rayons généreux, ombre douce, Work Sans, icônes `ATAY.icons`) : *navigation* — précédent · `n / N` (ouvre la vue d'ensemble) · suivant ·
**trois verres** (verre de la section courante rempli selon l'arrêt courant, précédents pleins, libellé de la section ; clic = slide-verre) · vue d'ensemble · notes (point orange si le minuteur tourne) · questions · aide · plein écran ;
*affichage* — interrupteur **« Version complète · N slides » / « courte · M slides »** (`engine.counts()`) et **Présenter / Défiler**. Masqué après 2,5 s d'inactivité (`html.hud-idle`) sauf survol, focus clavier (`:focus-visible`), panneau modal ou question ouverte ;
réaffiché par tout mouvement de souris / toucher / touche / molette. Fine **barre de progression** verte en haut (arrêts = slides × étapes, traits blancs au début de chaque verre). **Toasts** : changement de version, de mode, des questions, laser, minuteur.
Tooltips « libellé (raccourci) » au survol / focus. Fenêtres étroites : libellés raccourcis (≤ 760 px), HUD sur deux rangées si besoin ; tailles minimales ≥ 24 px de cible.

**Vue d'ensemble** (`G`, `Échap`, bouton `n / N` ou grille) : toutes les slides de `js/order.js` groupées par section (en-tête : verre, question, nombre de slides) ; vignette `assets/thumbs/<id>.jpg` si l'identifiant figure dans
`ATAY.thumbs` (tableau d'ids ou objet id → chemin, à produire dans `data/thumbs.js` avec `tools/qa/make-thumbs.js` ; **sans manifeste aucune image n'est demandée** : pas de 404 en `file://`), sinon carte-titre aux couleurs d'ATAY (beige / olive / vert profond selon `kind`).
Badges « En cours », « bonus » (slides `extra` en version courte : un clic repasse en version complète) et « n étapes ». Clavier : `← → ↑ ↓` `Début` `Fin` `Pg↑/Pg↓` déplacent le focus (grille irrégulière : la rangée la plus proche), `Entrée` ouvre, `Échap` ferme sans naviguer. Verrouille la navigation et rend la scène inerte ; la grille se reconstruit si la version change.

**Notes** (`N`) : `ATAY.notes[id] = {duree, a_dire, graphique, interpretation, transition, origine}` ; seuls les champs renseignés s'affichent (« À dire » mis en avant ; le 1er paragraphe d'un `a_dire` multiligne = titre en gras), puces verre / durée prévue / « Étape i sur n », pied « Ensuite : … » et « Source : script oral / texte de la slide… ».
Panneau **non modal** à droite (en bas si portrait ou < 860 px) qui **réduit la scène** (`html.ov-notes` → `--dock-r` / `--dock-b` lus par `#viewport`, un `ResizeObserver` relance `engine.resize()`) ; la navigation reste active. `A−` / `A+` (7 tailles, `atay.notesScale`).
**Minuteur** (`T`, ou bouton) : temps écoulé comparé au temps **prévu cumulé** (Σ des `duree`, à défaut `def.duration`, de la version courante) avec barre, fenêtre « slide courante » et verdict « en avance de m:ss / dans les temps / en retard de m:ss » ; il continue panneau fermé. Démarrer / Pause / Réinitialiser.

**Aide** (`H`, `?`) : lit `engine.keys.list()` (groupes Navigation / Affichage / Présentation) + section Souris et doigt. **Laser** (`L`) : pastille olive qui suit le pointeur, pose **`html.is-laser`** (+ `laser-on`) — les slides peuvent s'en servir. **Écran noir** (`B`) : une touche ou un clic le ferme **sans** autre effet. **Plein écran** (`F`) : `engine.toggleFullscreen`, bouton synchronisé (`is-fullscreen`).
`Échap` : ferme le panneau du dessus (écran noir → aide → vue d'ensemble), sinon ouvre la vue d'ensemble.

**Mode Défiler** (`scroll.js`) : voir l'en-tête du fichier. Longueur de l'espaceur `#scroller` = `innerHeight + (arrêts − 1) × 0,7 × innerHeight` (≈ Σ(1+étapes)×70 vh) ; **seuils** à ½ arrêt (+ 0,08 d'hystérésis) → `engine.go(id, étape, {source:'scroll', animate: déplacement ≤ 1 slide})` (transitions du moteur ; au-delà : saut instantané sans question) ;
**aimantation douce** 140 ms après le dernier défilement ; sens inverse (clavier, HUD, vue d'ensemble, adresse, version, redimensionnement) : la page est replacée **instantanément** sur l'arrêt courant — états idempotents, **aucune boucle** scroll ↔ état ; pendant une navigation verrouillée (question, vue d'ensemble, aide, écran noir) le défilement est ignoré puis la page est replacée.
`history.scrollRestoration = 'manual'`. Rail de points à droite (`.ui-rail`, un point par slide, séparé par verre, pastille du point courant remplie selon l'étape, infobulle « n · titre court », clic = slide) et invite « Faites défiler ». Bascule de mode : l'état du moteur est la seule source de vérité (position conservée dans les deux sens).

**Impression** (`print.js`, `?print`, `?print&version=courte`) : toutes les slides de la version en état final (une page 1920×1080, `@page` et sauts de page dans `base.css`), sans interface ; le module attend le décodage des images (`loading=eager`) et des polices **avant** `body[data-ready=1]`, nomme le document (nom du PDF) et affiche à l'écran seulement (masqué à l'impression) un bandeau « Mode impression · N slides » + bouton « Imprimer / PDF » + réglages conseillés. Vérifié par `page.pdf()` : une page par slide.

**Raccourcis** (tous lisibles dans l'aide ; un seul gestionnaire par touche, test de collision dans `ui-test.js`) :

| Groupe | Touches |
| --- | --- |
| Navigation | `→ ↓ Pg↓ Espace Entrée` suivant · `← ↑ Pg↑ Retour Maj+Espace` précédent · `Début` `Fin` · `G` vue d'ensemble · `Échap` ferme le panneau du dessus / ouvre la vue d'ensemble |
| Affichage | `F` plein écran · `M` Présenter / Défiler · `V` version complète / courte · `Q` questions · `H` `?` aide |
| Présentation | `N` notes · `T` minuteur · `L` laser · `B` écran noir |

**Événements** : l'interface n'ajoute aucun événement au moteur ; elle écoute `ready slidechange stepchange versionchange modechange quiz navlock resize`. Les navigations qu'elle déclenche portent `source` = `'hud'`, `'overview'`, `'scroll'`. Verrous posés : `overview`, `help`, `blackout` (jamais `notes`). Classes sur `<html>` : `ui-on`, `ui-reduced`, `hud-idle`, `ov-overview|help|notes|blackout`, `laser-on`, `is-laser`, `dock-anim`.

**Tests** : `node tools/dev/ui-test.js [--only mot]` (HUD, vue d'ensemble, notes + minuteur, aide / laser / écran noir / plein écran simulé, questions, versions, modes, défilement molette / clavier / tactile / transitions réelles / questions, `?print` PDF, raccourcis, mouvement réduit, 1280×720 → 2560×1440) ; à lancer avec `node tools/dev/engine-test.js` après tout changement du cœur.
