/* ATAY — _shared-harvest.js : KIT HARVEST, composants partagés des slides NOUVELLES (canva: null).
 *
 * Les slides problématique, méthode, par-habitant, bilan-sucre, concentration, poids, ménages, santé, simulation, synthèse,
 * conclusion, sources et merci sont dessinées dans le style des modèles HARVEST (Canva 23 → 28 ; recettes R1 à R5 de
 * tools/reference/harvest_recipes/). Ce fichier fabrique leur HTML et leur donne vie ; l'apparence (géométrie, rayons, couleurs,
 * polices) est dans le bloc « HARVEST KIT » à la fin de css/components.css (classes .h-*, qui s'appuient sur les .hv-* existants).
 *
 *     const H = ATAY.shared.harvest;
 *     create(ctx) {
 *       ctx.root.innerHTML = H.r1({ id: 'par-habitant', title: '…', kpi: {…}, points: ['…', '…'] });
 *       H.activate(ctx.root, ctx);                       // une fois, dans create()
 *       // … le graphique D3 se monte dans H.chartZone(ctx.root)
 *     }
 *
 *   H.nav(opts)    navigation ATAY : marque « ATAY » + « 1er verre · 2e verre · 3e verre » (verre courant souligné, clic = navigation)
 *   H.r1(opts)     R1 · graphique dans une carte blanche + panneau olive (KPI en Vidaloka, points 01 / 02 / 03)
 *   H.r2(opts)     R2 · grille encadrée (2 × 2 ou 1 à 4 colonnes) + photo arrondie + gros bloc olive d'angle
 *   H.r3(opts)     R3 · collage de trois photos arrondies, blocs olive décalés, titre aligné à droite
 *   H.r4(opts)     R4 · photo plein cadre + voile olive + carte vert profond (titre + paragraphes)
 *   H.r5(opts)     R5 · plein olive + cadre blanc qui se dessine + mot géant (lettres)
 *   H.activate(root, ctx) → { destroy() }   câble titres (mot à mot), lettres, navigation, survols, effets d'entrée
 *   H.photo(clé)   photo du catalogue (harvest-* et hist-*) → { src, alt, pos }
 *   H.chartZone(root) / H.chartSize(root)   conteneur du graphique de R1 et sa taille en px de scène
 *   H.css          réservé (chaîne vide) : tout le CSS du kit est dans css/components.css
 *
 * ── Chorégraphie d'entrée (ms nominales ; ordre : décor → navigation → titre → contenu) ───────────────────────────────────
 *   Chaque r* pose des attributs data-anim / data-delay déjà ordonnés (voir les tables T* plus bas) : le moteur joue l'entrée tout
 *   seul. Pour les effets que data-anim ne sait pas faire (bloc olive qui glisse depuis son bord, photo révélée par masque + zoom,
 *   feuille qui dérive en tournoyant, lettres du mot géant, soulignement de la nav), l'élément porte data-fx="…" : activate() installe
 *   un MutationObserver qui, quand le moteur fait ENTRER l'élément AVEC animation (une animation « atay:entry » existe), rejoue l'effet
 *   avec le même retard. Entrée instantanée (retour arrière, ?test, ?print, mouvement réduit, vignettes) : aucun effet, l'état naturel
 *   du CSS est l'état final. Aucune action de l'auteur de la slide n'est nécessaire dans enter()/step()/leave().
 * ── Ambiance : feuilles qui balancent (data-loop="sway"), blocs qui dérivent (float), parallaxe souris (data-parallax).
 * ── Interactions : nav (survol : le trait se dessine du côté d'où arrive la souris ; clic : navigation), points du panneau
 *   (survol : les autres s'estompent ; clic : épingler), KPI (clic : le compteur repart), photos (survol : zoom + déplacement
 *   inverse du pointeur), cellules de R2 (survol ; clic si data-go), photos de R3 (survol : la photo se soulève), mot géant de R5
 *   (survol : lettres qui se soulèvent ; clic : gerbe de feuilles).
 *
 * Aucune ressource réseau, aucune variable globale hors window.ATAY.shared.harvest. */
(function () {
  'use strict';
  const A = (window.ATAY = window.ATAY || {});
  A.shared = A.shared || {};

  /* ══ 1. Constantes ═══════════════════════════════════════════════════════════════════════════════════════════ */

  /** Chorégraphies (ms nominales, relatives au début de l'entrée ; `delay` des options s'y ajoute). */
  const T = {
    nav:   { start: 150, each: 70, dur: 650 },
    word:  { each: 64, cap: 640, dur: 720 },               // titre : un mot toutes les 64 ms (640 ms au plus pour tout le titre)
    r1:    { block: 0, leaf: 120, title: 380, panel: 560, chart: 880, kpi: 950, label: 1120, point: 1350, pointEach: 190, source: 2300 },
    r2:    { block: 0, leaf: 120, title: 380, photo: 640, frame: 700, rule: 1250, cell: 1500, cellEach: 200 },
    r3:    { blockTl: 0, blockBr: 200, photo: 330, photoEach: 210, title: 520, blockText: 1250 },
    r4:    { bg: 0, veil: 250, card: 700, title: 1000, para: 1500, paraEach: 240 },
    r5:    { frame: 100, nav: 350, letters: 650, letterEach: 95, sub: 1650, leaf: 900 }
  };

  /** Catalogue des photos (assets/img) : clé courte → fichier, texte alternatif (français) et cadrage conseillé (object-position). */
  const PHOTOS = {
    'palmeraie':     { file: 'tea-palmeraie.jpg',          alt: 'Un service à thé rouge et trois verres d’atay devant une palmeraie', pos: '50% 78%' },
    'tea-pour':      { file: 'harvest-tea-pour.jpg',       alt: 'Du thé versé dans un verre, entouré d’infuseurs et de fleurs séchées', pos: '50% 50%' },
    'cup-biscuits':  { file: 'harvest-cup-biscuits.jpg',   alt: 'Une tasse blanche posée sur sa soucoupe, avec des biscuits', pos: '50% 50%' },
    'cookies-cup':   { file: 'harvest-cookies-cup.jpg',    alt: 'Une tasse en porcelaine ancienne et une assiette de biscuits', pos: '50% 50%' },
    'atay-menthe':   { file: 'atay-verres-menthe.jpg',      alt: 'Deux verres d’atay mousseux et de la menthe fraîche sur un plateau', pos: '50% 86%' },
    'glass-tray':    { file: 'harvest-glass-tray.jpg',     alt: 'Un verre de thé sur un plateau en bois', pos: '50% 88%' },
    'tea-tray':      { file: 'harvest-tea-tray.jpg',       alt: 'Un service à thé vu du dessus : tasses et feuilles de thé', pos: '50% 50%' },
    'saucer-light':  { file: 'harvest-saucer-light.jpg',   alt: 'Une tasse de thé sur sa soucoupe, en contre-jour', pos: '50% 38%' },
    'camomile-cup':  { file: 'harvest-camomile-cup.jpg',   alt: 'Deux mains tiennent une tasse de thé ornée d’une fleur de camomille', pos: '50% 50%' },
    'hist-intro':    { file: 'hist-intro.jpg',             alt: 'Un homme verse le thé sous une tente', pos: '50% 50%' },
    'hist-chine':    { file: 'hist-chine.jpg',             alt: 'Gravure ancienne d’une maison de thé chinoise', pos: '50% 50%' },
    'hist-caravane': { file: 'hist-caravane.jpg',          alt: 'Une caravane de chameaux, photographie en noir et blanc', pos: '50% 50%' },
    'hist-luxe':     { file: 'hist-luxe.jpg',              alt: 'Photographie d’archive en noir et blanc', pos: '50% 50%' },
    'hist-diffusion':{ file: 'hist-diffusion.jpg',         alt: 'Le thé partagé sur un tapis devant une case en paille', pos: '50% 50%' },
    'hist-tradition':{ file: 'hist-tradition.jpg',         alt: 'Une femme sert le thé dans une case', pos: '50% 50%' }
  };

  /** Sections « verre » de la navigation : numéro de section (js/order.js) → libellé et identifiant de la slide-verre. */
  const VERRES = [
    { n: 1, label: '1er verre', id: 'verre-1' },
    { n: 2, label: '2e verre', id: 'verre-2' },
    { n: 3, label: '3e verre', id: 'verre-3' }
  ];

  /* ══ 2. Petits outils ════════════════════════════════════════════════════════════════════════════════════════ */

  const kit = () => A.kit;
  const esc = s => kit().esc(s === undefined || s === null ? '' : s);
  const num = v => Math.round(Number(v) || 0);
  const px = v => (typeof v === 'number' ? v + 'px' : String(v));

  /** Attributs d'entrée déclaratifs : anim('rise', 600, {dur, ease, from, to, fx, fxFrom}). */
  function anim(kind, delay, o) {
    o = o || {};
    let s = `data-anim="${kind}" data-delay="${num(delay)}"`;
    if (o.dur) s += ` data-dur="${num(o.dur)}"`;
    if (o.ease) s += ` data-ease="${o.ease}"`;
    if (o.fx) s += ` data-fx="${o.fx}"`;
    if (o.fxFrom) s += ` data-fx-from="${o.fxFrom}"`;
    if (o.fxDist) s += ` data-fx-dist="${o.fxDist}"`;
    s += stepAttrs(o);
    return s;
  }
  /** « Porte » d'entrée : le moteur lève le masque après `delay`, l'effet data-fx fait le reste (data-dur="1" : pas de fondu propre). */
  const gate = (delay, o) => anim('fade', delay, Object.assign({}, o, { dur: 1 }));
  /** Étapes : data-from / data-to (o.from, o.to) — l'élément n'apparaît qu'à l'étape voulue. */
  function stepAttrs(o) {
    let s = '';
    if (o && o.from !== undefined && o.from !== null) s += ` data-from="${num(o.from)}"`;
    if (o && o.to !== undefined && o.to !== null) s += ` data-to="${num(o.to)}"`;
    return s;
  }
  /** Style en ligne de géométrie : geometry({left, top, width, height}) → ' style="left:…px;…"'. */
  function geomStyle(g, extra) {
    let s = '';
    if (g) ['left', 'top', 'width', 'height'].forEach(k => { if (g[k] !== undefined && g[k] !== null) s += k + ':' + px(g[k]) + ';'; });
    if (extra) s += extra;
    return s ? ` style="${s}"` : '';
  }
  const asset = p => kit().asset(p);
  const imgUrl = file => (/[\/]/.test(file) ? file : asset('img/' + file));

  /** Nombre de mots d'un texte HTML (pour répartir la cascade du titre). */
  function wordCount(html) { return String(html).replace(/<[^>]*>/g, ' ').split(/[ \t\r\n]+/).filter(Boolean).length; }
  /** Durée totale de la révélation d'un titre (ms) : sert à placer la suite après le titre. */
  function titleSpan(html) { const n = Math.max(1, wordCount(html)); return Math.min(T.word.cap, n * T.word.each) + T.word.dur * 0.5; }

  /** Titre : le moteur n'anime pas le <h1> lui-même ; activate() le découpe en mots (data-anim posé mot par mot).
      fitH (px) : hauteur disponible ; si le titre est plus haut, activate() réduit sa taille par pas de 4 px (plancher 44 px). false = pas d'ajustement. */
  function titleHtml(html, delay, size, extraCls, fitH) {
    const st = size ? ` style="--hv-title-size:${px(size)}"` : '';
    const fit = fitH ? ` data-h-fit="${num(fitH)}"` : '';
    return `<h1 class="hv-title h-title${extraCls ? ' ' + extraCls : ''}" data-h-words data-h-delay="${num(delay)}"${fit}${st}>${html}</h1>`;
  }

  /** Photo du catalogue (clé courte, nom de fichier ou objet {src, alt, pos}) → { src (URL), alt, pos }. */
  function photoOf(p, fallbackAlt) {
    if (!p) return null;
    if (typeof p === 'string') {
      const c = PHOTOS[p] || PHOTOS[p.replace(/^harvest-/, '').replace(/\.(jpe?g|webp|png)$/, '')];
      if (c) return { src: imgUrl(c.file), alt: c.alt, pos: c.pos };
      return { src: imgUrl(p), alt: fallbackAlt || '', pos: '50% 50%' };
    }
    const c = (p.key && PHOTOS[p.key]) || null;
    const file = p.src || (c && c.file);
    return { src: imgUrl(file || ''), alt: p.alt !== undefined ? p.alt : (c ? c.alt : (fallbackAlt || '')), pos: p.pos || (c ? c.pos : '50% 50%') };
  }
  /** <div class="hv-photo h-photo"> : photo arrondie révélée par masque + zoom (fx « reveal »). */
  function photoHtml(cls, p, delay, o) {
    o = o || {};
    const ph = photoOf(p);
    if (!ph) return '';
    const alt = esc(ph.alt);
    const gm = o.geom ? ['left', 'top', 'width', 'height'].map(k => (o.geom[k] !== undefined ? k + ':' + px(o.geom[k]) + ';' : '')).join('') : '';
    return `<div class="hv-photo h-photo ${cls}" style="--hv-pos:${esc(ph.pos)};${o.radius ? '--hv-r:' + px(o.radius) + ';' : ''}${gm}" data-h-tilt ${gate(delay, { fx: 'reveal', fxFrom: o.from || 'b' })}${o.parallax === false ? '' : ' data-parallax="0.012"'}>` +
      `<img src="${esc(ph.src)}" alt="${alt}" draggable="false"></div>`;
  }
  /** Bloc olive décoratif : glisse depuis son bord (fx « glide ») puis dérive doucement (float). */
  function blockHtml(cls, delay, from, o) {
    o = o || {};
    return `<div class="block block-olive h-block ${cls}" aria-hidden="true" ${gate(delay, { fx: 'glide', fxFrom: from, fxDist: o.dist })} data-loop="float" data-loop-amp="${o.amp || 7}" data-parallax="0.02">${o.html || ''}</div>`;
  }
  /** Feuille rognée en coin (tl, tr, bl, br) : dérive en tournoyant puis balance ; petite = sm. */
  function leafHtml(pos, delay, o) {
    o = o || {};
    return `<div class="h-leaf h-leaf--${pos}${o.small ? ' h-leaf--sm' : ''}" aria-hidden="true" ${gate(delay, { fx: 'leaf', fxFrom: pos })} data-loop="sway" data-loop-amp="${o.amp || 2.6}" data-parallax="0.045">` +
      `<img src="${asset('img/leaf.webp')}" alt="" draggable="false"></div>`;
  }
  function leavesHtml(list, delay, o) { return (list || []).map((p, i) => leafHtml(p, delay + i * 160, o)).join(''); }

  /** Cadre dessiné en SVG (le trait se trace : data-anim="draw"). Taille = 100 % de la boîte (la CSS du kit la fixe). */
  function frameSvg(cls, delay, dur, o) {
    o = o || {};
    const w = o.stroke || 4, r = o.radius === undefined ? 18.5 : o.radius;
    return `<svg class="h-frame-svg ${cls || ''}" aria-hidden="true" focusable="false"><rect class="h-frame-rect" x="${w / 2}" y="${w / 2}" rx="${r}" ry="${r}" fill="none" stroke="${o.color || '#648B33'}" stroke-width="${w}" ` +
      `style="width:calc(100% - ${w}px);height:calc(100% - ${w}px)" ${anim('draw', delay, { dur })}/></svg>`;
  }

  /* ══ 3. Navigation ═══════════════════════════════════════════════════════════════════════════════════════════ */

  /** Section d'une slide (js/order.js) ; -1 si inconnue. */
  function sectionOf(id) {
    const o = (A.order || []).find(x => x.id === id);
    return o ? o.section : -1;
  }

  /** Navigation ATAY. Options : { id, current (0|1|2|3|'auto'), tone ('dark'|'light'), brand ('center'|'left'), delay (ms), label }.
      current : verre de la section courante (0 = aucun : introduction, conclusion) ; 'auto' (défaut) = déduit de `id` si fourni, sinon
      de ctx.id par H.activate(). tone 'light' = texte blanc (fond olive ou photo). */
  function nav(opts) {
    opts = opts || {};
    const d = opts.delay || 0;
    let cur = opts.current === undefined ? 'auto' : opts.current;
    if (cur === 'auto' && opts.id) { const s = sectionOf(opts.id); cur = s >= 1 && s <= 3 ? s : 0; }
    const cls = 'hv-nav h-nav' + (opts.tone === 'light' ? ' hv-nav--light' : '') + (opts.brand === 'left' ? ' hv-nav--brand-left' : '');
    const links = VERRES.map((v, i) =>
      `<button type="button" class="hv-nav-link${cur === v.n ? ' is-current' : ''}" data-go="${v.id}" data-verre="${v.n}"${cur === v.n ? ' aria-current="location"' : ''} ` +
      `aria-label="${v.label} : aller à la slide d’ouverture" ${anim('drop', d + T.nav.start + (i + 1) * T.nav.each, { dur: T.nav.dur, fx: 'underline' })}>${v.label}</button>`).join('');
    return `<nav class="${cls}" aria-label="${esc(opts.label || 'Navigation de la présentation')}" data-current="${cur}">` +
      `<button type="button" class="hv-nav-brand" data-go="title" aria-label="ATAY : retour à la couverture" ${anim('drop', d + T.nav.start, { dur: T.nav.dur })}>ATAY</button>` +
      `<span class="hv-nav-links">${links}</span></nav>`;
  }
  /** Fragment de navigation d'une recette : nav: false = absente ; objet = options fusionnées ; tone par défaut selon la recette. */
  function navFor(o, tone, d0) {
    if (o.nav === false) return '';
    return nav(Object.assign({ id: o.id, tone, delay: d0 }, o.nav && typeof o.nav === 'object' ? o.nav : {}));
  }

  /* ══ 4. Recettes ═════════════════════════════════════════════════════════════════════════════════════════════ */

  /** KPI du panneau R1 : { value, decimals, prefix, suffix, text, label, accent, size, from, to }.
      value (nombre) : compteur animé au format français ; text : texte fixe (pas de compteur). Jamais de chiffre inventé : la slide fournit tout. */
  function kpiHtml(k, d0, tr) {
    if (!k) return '';
    const dec = k.decimals || 0, isNum = typeof k.value === 'number' && isFinite(k.value);
    const suffix = String(k.suffix || ''), prefix = String(k.prefix || '');
    const text = isNum ? prefix + kit().fr(k.value, dec) + suffix.replace(/^ /, ' ') : (k.text !== undefined ? k.text : '');
    const cnt = isNum ? ` data-count="${k.value}" data-decimals="${dec}"${prefix ? ` data-prefix="${esc(prefix)}"` : ''}${suffix ? ` data-suffix="${esc(suffix)}"` : ''}` : '';
    const st = k.size ? ` style="--hv-kpi-size:${px(k.size)}"` : '';
    return `<div class="h-kpi-box">` +
      `<p class="hv-kpi h-kpi${k.accent ? ' hv-kpi--accent' : ''}"${st}${cnt} ${anim('rise', d0 + tr.kpi, { dur: 800, from: k.from, to: k.to })}>${isNum ? esc(text) : text}</p>` +
      (k.label ? `<p class="hv-kpi-label h-kpi-label" ${anim('fade', d0 + tr.label, { from: k.from, to: k.to })}>${k.label}</p>` : '') + `</div>`;
  }
  /** Points numérotés 01 / 02 / 03 : chaîne ou { text, from, to }. */
  function pointsHtml(points, d0, tr) {
    if (!points || !points.length) return '';
    const items = points.map((p, i) => {
      const o = typeof p === 'string' ? { text: p } : p;
      const n = String(i + 1).padStart(2, '0');
      const delay = d0 + tr.point + i * tr.pointEach;
      return `<div class="hv-point h-point" tabindex="0" role="button" aria-pressed="false" ${anim('rise', delay, { dur: 700, from: o.from, to: o.to })}>` +
        `<span class="hv-point-num h-point-num" aria-hidden="true" ${anim('pop', delay + 120)}>${n}</span><p class="hv-point-text">${o.text}</p></div>`;
    }).join('');
    return `<div class="hv-points h-points">${items}</div>`;
  }

  /** R1 · Graphique + panneau olive (modèle « Brewing the Perfect Cup », Canva 24).
      Options : { id, title, titleSize (71), titleFit (212 px de haut au plus ; false = aucun), layout ('side'|'wide'), chart {label, html}, kpi {…}, points [], source, block ('behind'|false),
                  leaves (['tl']), nav (true|false|{…}), delay (ms), geom {title, chart, panel, source, block} }.
      'side' : titre en haut, panneau olive à gauche (540 × 668), carte du graphique à droite (959 × 668) — comme le modèle (photo à droite).
      'wide' : carte large (1482 × 456) et panneau olive en bande horizontale dessous (KPI à gauche, points en colonnes). */
  function r1(o) {
    o = o || {};
    const d0 = o.delay || 0, t = T.r1, layout = o.layout === 'wide' ? 'wide' : 'side', g = o.geom || {};
    const titleDelay = d0 + t.title;
    const chartLabel = o.chart && o.chart.label ? ` role="group" aria-label="${esc(o.chart.label)}"` : '';
    const blockCls = o.block === false ? '' : blockHtml('h-block--behind', d0 + t.block, 'tr', { dist: 240 });
    const leaves = leavesHtml(o.leaves === undefined ? ['tl'] : o.leaves, d0 + t.leaf);
    const chart = `<div class="hv-chart-card h-chart"${chartLabel}${geomStyle(g.chart)} ${anim('rise', d0 + (layout === 'wide' ? t.panel : t.chart), { dur: 850 })}><div class="chart-zone">${(o.chart && o.chart.html) || ''}</div></div>`;
    const panel = `<div class="hv-panel hv-panel--round h-panel"${geomStyle(g.panel)} ${anim('wipe-x', d0 + (layout === 'wide' ? t.chart : t.panel), { dur: 950 })}>` + kpiHtml(o.kpi, d0, t) + pointsHtml(o.points, d0, t) + `</div>`;
    return `<div class="h-scene h-r1 h-r1--${layout}" data-h="r1">` +
      blockCls + leaves + navFor(o, 'dark', d0) +
      titleHtml(o.title || '', titleDelay, o.titleSize, '', o.titleFit === false ? 0 : (o.titleFit || 212)) +
      (layout === 'side' ? panel + chart : chart + panel) +
      (o.source ? `<p class="h-source"${geomStyle(g.source)} ${anim('fade', d0 + t.source)}>${o.source}</p>` : '') +
      `</div>`;
  }

  /** R2 · Grille encadrée (modèle « A Journey in Aroma », Canva 25).
      Options : { id, title, titleSize (80), cells [{title, text, kicker, big, html, go, step, from, to}], cols (déduit), photo (clé | {src,alt,pos} ; défaut 'cookies-cup' ; false = sans photo),
                  block (true|false), leaves ([]), nav, delay, geom {title, photo, grid, block} }.
      cells.length = 4 → 2 × 2 ; 1 à 3 → une ligne ; 5 ou 6 → 3 colonnes ; `cols` force le nombre de colonnes (1 à 4).
      3 colonnes ou plus : grille élargie (modifier h-r2--wide), titre plus étroit. cell.go (identifiant de slide) : la cellule devient un lien. */
  function r2(o) {
    o = o || {};
    const d0 = o.delay || 0, t = T.r2, g = o.geom || {}, cells = o.cells || [];
    const n = cells.length;
    const cols = Math.max(1, Math.min(4, o.cols || (n === 4 ? 2 : n >= 5 ? 3 : Math.max(1, n))));
    const rows = Math.max(1, Math.ceil(n / cols));
    const wide = cols >= 3;
    const photo = o.photo === undefined ? 'cookies-cup' : o.photo;
    const rules = [];
    for (let k = 1; k < cols; k++) rules.push(`<i class="hv-rule h-rule h-rule--v" style="left:calc(${(100 * k / cols).toFixed(3)}% - 2px)" aria-hidden="true" ${anim('wipe-y', d0 + t.rule + k * 120, { dur: 800 })}></i>`);
    for (let k = 1; k < rows; k++) rules.push(`<i class="hv-rule h-rule h-rule--h" style="top:calc(${(100 * k / rows).toFixed(3)}% - 2px)" aria-hidden="true" ${anim('wipe-x', d0 + t.rule + 150, { dur: 800 })}></i>`);
    const cellHtml = cells.map((c, i) => {
      const body = c.html !== undefined ? c.html :
        (c.kicker ? `<p class="h-cell-kicker">${c.kicker}</p>` : '') +
        (c.big ? `<p class="h-cell-big">${c.big}</p>` : '') +
        (c.title ? `<h2 class="hv-item-title">${c.title}</h2>` : '') +
        (c.text ? `<p class="hv-text">${c.text}</p>` : '');
      const link = c.go ? ` data-go="${esc(c.go)}"${c.step ? ` data-step="${num(c.step)}"` : ''}` : '';
      const tag = c.go ? ' role="link"' : '';
      return `<div class="hv-cell h-cell${c.go ? ' is-link' : ''}"${link}${tag} ${anim('rise', d0 + t.cell + i * t.cellEach, { dur: 750, from: c.from, to: c.to })}>${body}</div>`;
    }).join('');
    return `<div class="h-scene h-r2 h-r2--c${cols}${wide ? ' h-r2--wide' : ''}${photo === false || photo === null ? ' h-r2--nophoto' : ''}" data-h="r2">` +
      (o.block === false ? '' : blockHtml('h-block--corner', d0 + t.block, 'bl', { dist: 260, html: '' })) +
      leavesHtml(o.leaves, d0 + t.leaf) + navFor(o, 'dark', d0) +
      titleHtml(o.title || '', d0 + t.title, o.titleSize || 80, '', o.titleFit === false ? 0 : (o.titleFit || (photo ? 276 : 440))) +
      (photo ? photoHtml('h-photo--main', photo, d0 + t.photo, { from: 'b', geom: g.photo }) : '') +
      `<div class="hv-grid h-grid" role="group"${geomStyle(g.grid)}>` +
        frameSvg('h-grid-frame', d0 + t.frame, 1300, { radius: 18.5 }) +
        `<div class="hv-grid-cells h-cells" style="--cols:${cols};--rows:${rows}">${cellHtml}${rules.join('')}</div></div>` +
      `</div>`;
  }

  /** R3 · Collage de photos (modèle « Moments Shared Over Tea », Canva 27).
      Options : { id, title, titleSize (80), photos [haut-gauche, bas-gauche, bas-droite] (clés | {src,alt,pos}),
                  blocks {tl, br} (HTML court dans les blocs olive : légende ou chiffre), nav, delay, geom {title, tl, bl, br, blockTl, blockBr} }.
      Les trois photos par défaut : saucer-light, glass-tray, tea-tray. */
  function r3(o) {
    o = o || {};
    const d0 = o.delay || 0, t = T.r3, g = o.geom || {}, b = o.blocks || {};
    const p = o.photos || ['saucer-light', 'glass-tray', 'tea-tray'];
    const txt = h => (h ? `<p class="h-block-text" ${anim('fade', d0 + t.blockText)}>${h}</p>` : '');
    const gs = k => geomStyle(g[k]);
    return `<div class="h-scene h-r3" data-h="r3">` +
      `<div class="block block-olive h-block h-block--tl" aria-hidden="false"${gs('blockTl')} ${gate(d0 + t.blockTl, { fx: 'glide', fxFrom: 'l', fxDist: 300 })} data-loop="float" data-loop-amp="6" data-parallax="0.02">${txt(b.tl)}</div>` +
      photoHtml('h-photo--tl', p[0], d0 + t.photo, { from: 'b', geom: g.tl }) +
      photoHtml('h-photo--bl', p[1], d0 + t.photo + t.photoEach, { from: 'l', geom: g.bl }) +
      photoHtml('h-photo--br', p[2], d0 + t.photo + 2 * t.photoEach, { from: 'r', geom: g.br }) +
      `<div class="block block-olive h-block h-block--br"${gs('blockBr')} ${gate(d0 + t.blockBr, { fx: 'glide', fxFrom: 'br', fxDist: 280 })} data-loop="float" data-loop-amp="7" data-parallax="0.025">${txt(b.br)}</div>` +
      navFor(o, 'dark', d0) +
      titleHtml(o.title || '', d0 + t.title, o.titleSize || 80, 'h-title--right', o.titleFit === false ? 0 : (o.titleFit || 270)) +
      `</div>`;
  }

  /** R4 · Photo plein cadre + voile olive + carte vert profond (modèle « Benefits of Tea », Canva 23).
      Options : { id, photo (défaut 'camomile-cup'), title, titleSize (80), paras [HTML…], textSize (26), nav, delay, geom {card, veil} }.
      La navigation est blanche (tone 'light'). Les paragraphes entrent l'un après l'autre. */
  function r4(o) {
    o = o || {};
    const d0 = o.delay || 0, t = T.r4, g = o.geom || {};
    const ph = photoOf(o.photo || 'camomile-cup');
    const paras = (o.paras || []).map((h, i) => `<p class="hv-text h-para" ${anim('rise', d0 + t.para + i * t.paraEach, { dur: 700 })}>${h}</p>`).join('');
    const st = o.textSize ? ` style="--h-text:${px(o.textSize)}"` : '';
    return `<div class="h-scene h-r4" data-h="r4">` +
      `<div class="hv-bg-photo h-bg" data-h-tilt style="--hv-pos:${esc(ph.pos)}" ${gate(d0 + t.bg, { fx: 'bgzoom' })}><img src="${esc(ph.src)}" alt="${esc(ph.alt)}" draggable="false"></div>` +
      `<div class="hv-veil h-veil"${geomStyle(g.veil)} aria-hidden="true" ${gate(d0 + t.veil, { fx: 'veil' })}></div>` +
      navFor(o, 'light', d0) +
      `<div class="hv-card h-card"${geomStyle(g.card)}${st} ${anim('rise', d0 + t.card, { dur: 900, ease: 'spring' })}>` +
        titleHtml(o.title || '', d0 + t.title, o.titleSize || 80, 'h-title--card', o.titleFit || 0) + paras + `</div>` +
      `</div>`;
  }

  /** R5 · Plein olive + cadre blanc + mot géant (modèle « THANK YOU », Canva 28).
      Options : { id, word, sub (ligne sous le mot), size (208,73 px), leaves ([]), nav, delay, label (nom accessible du mot) }.
      Le cadre se dessine, les lettres du mot montent une à une (ATAY.intro.splitLetters conserve le crénage) ; survol : les lettres se soulèvent ;
      clic : gerbe de feuilles. */
  function r5(o) {
    o = o || {};
    const d0 = o.delay || 0, t = T.r5;
    const st = o.size ? ` style="--h-hero-size:${px(o.size)}"` : '';
    return `<div class="h-scene h-r5${o.sub ? ' h-r5--sub' : ''}" data-h="r5">` +
      `<div class="h-frame h-frame--white" aria-hidden="true">${frameSvg('h-frame-svg--white', d0 + t.frame, 1500, { radius: 9.99, color: '#fff' })}</div>` +
      navFor(o, 'light', d0 + t.nav - T.nav.start) +
      leavesHtml(o.leaves, d0 + t.leaf, { small: true }) +
      `<h1 class="hv-hero h-hero" data-h-letters data-h-delay="${num(d0 + t.letters)}"${st} aria-label="${esc(o.label || String(o.word || '').replace(/<[^>]*>/g, ''))}">${esc(o.word || '')}</h1>` +
      (o.sub ? `<p class="h-sub" ${anim('rise', d0 + t.sub, { dur: 800 })}>${o.sub}</p>` : '') +
      `</div>`;
  }

  /* ══ 5. Effets d'entrée (data-fx) ════════════════════════════════════════════════════════════════════════════ */

  const EASE = { out: 'cubic-bezier(.22,.8,.2,1)', inOut: 'cubic-bezier(.65,0,.35,1)', spring: 'cubic-bezier(.34,1.56,.64,1)' };
  const DIRS = { l: [-1, 0], r: [1, 0], t: [0, -1], b: [0, 1], tl: [-1, -1], tr: [1, -1], bl: [-1, 1], br: [1, 1] };
  const live = new WeakMap();        // élément → animations d'effet en cours (annulées à la sortie / à la ré-entrée)

  function track(el, a) { if (!a) return a; const l = live.get(el) || []; l.push(a); live.set(el, l); return a; }
  function cancelFx(el) {
    const l = live.get(el);
    if (l) { l.forEach(a => { try { a.cancel(); } catch (e) { /* ignoré */ } }); live.delete(el); }
    el.querySelectorAll && el.querySelectorAll('img, svg').forEach(c => { const m = live.get(c); if (m) { m.forEach(a => { try { a.cancel(); } catch (e) { /* ignoré */ } }); live.delete(c); } });
  }
  const ms = x => A.anim.ms(x);
  function run(el, kf, o, target) {
    const node = target || el;
    if (!node.animate) return null;
    const a = node.animate(kf, Object.assign({ fill: 'backwards', easing: EASE.out }, o, { duration: Math.max(1, ms(o.duration)) }));
    track(el, a);
    return a;
  }

  /** Les effets : chacun reçoit (élément, retard réel en ms — celui de l'animation d'entrée du moteur). */
  const FX = {
    /** Bloc olive : arrive depuis son bord, en diagonale pour un coin (la dérive float prend le relais). */
    glide(el, delay) {
      const d = DIRS[el.dataset.fxFrom || 'l'] || DIRS.l, dist = Number(el.dataset.fxDist) || 260;
      run(el, [{ translate: `${d[0] * dist}px ${d[1] * dist}px`, opacity: 0 }, { translate: '0px 0px', opacity: 1 }], { duration: 1100, delay });
    },
    /** Photo : masque qui s'ouvre depuis un bord (coins arrondis conservés) + zoom arrière de l'image. */
    reveal(el, delay) {
      const from = el.dataset.fxFrom || 'b';
      const inset = { b: '100% 0 0 0', t: '0 0 100% 0', l: '0 100% 0 0', r: '0 0 0 100%' }[from] || '100% 0 0 0';
      const r = getComputedStyle(el).borderTopLeftRadius || '0px';
      run(el, [{ clipPath: `inset(${inset} round ${r})` }, { clipPath: `inset(0 0 0 0 round ${r})` }], { duration: 1000, delay, easing: EASE.inOut });
      const img = el.querySelector('img');
      if (img) run(el, [{ scale: '1.3' }, { scale: '1' }], { duration: 1700, delay }, img);
    },
    /** Photo de fond (R4) : zoom arrière lent à l'arrivée. */
    bgzoom(el, delay) {
      const img = el.querySelector('img');
      run(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay });
      if (img) run(el, [{ scale: '1.16' }, { scale: '1' }], { duration: 2600, delay }, img);
    },
    /** Voile olive (R4) : balaie la photo de droite à gauche, comme son dégradé. */
    veil(el, delay) { run(el, [{ clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 1300, delay, easing: EASE.inOut }); },
    /** Feuille : dérive depuis son coin en tournant, puis le balancement (data-loop) prend le relais. */
    leaf(el, delay) {
      const d = DIRS[el.dataset.fxFrom || 'tl'] || DIRS.tl;
      const img = el.querySelector('img');
      if (img) run(el, [{ translate: `${d[0] * 300}px ${d[1] * 240}px`, rotate: `${d[0] * 70 + 20}deg`, opacity: 0 }, { translate: '0px 0px', rotate: '0deg', opacity: 1 }], { duration: 1500, delay }, img);
    },
    /** Lettre du mot géant (R5) : monte en pivotant avec un petit rebond. */
    letter(el, delay) { run(el, [{ translate: '0 .55em', rotate: '7deg', opacity: 0 }, { translate: '0 0', rotate: '0deg', opacity: 1 }], { duration: 950, delay, easing: EASE.spring }); }
  };
  // Le soulignement est le pseudo-élément ::after : l'animation doit le viser explicitement.
  FX.underline = function (el, delay) {
    if (!el.classList.contains('is-current') || !el.animate) return;
    try {
      const a = el.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { pseudoElement: '::after', duration: Math.max(1, ms(800)), delay: delay + ms(420), easing: EASE.out, fill: 'backwards' });
      track(el, a);
    } catch (e) { /* navigateur sans pseudoElement : le trait apparaît sans se dessiner */ }
  };

  /** Observe les entrées d'éléments [data-fx] : si le moteur les fait entrer AVEC animation, rejoue l'effet avec le même retard. */
  function watchFx(root) {
    const mo = new MutationObserver(records => {
      records.forEach(r => {
        const el = r.target;
        if (!el.dataset || !el.dataset.fx) return;
        const wasIn = /(^|\s)is-in(\s|$)/.test(r.oldValue || '');
        const isIn = el.classList.contains('is-in');
        if (!isIn) { cancelFx(el); return; }
        if (wasIn) return;
        cancelFx(el);
        const entry = el.getAnimations ? el.getAnimations().find(a => a.id === 'atay:entry') : null;
        if (!entry || !FX[el.dataset.fx]) return;            // entrée instantanée : l'état naturel du CSS est l'état final
        FX[el.dataset.fx](el, Number(entry.effect.getTiming().delay) || 0);
      });
    });
    mo.observe(root, { subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });
    return mo;
  }

  /* ══ 6. Activation : titres, lettres, navigation, interactions ═══════════════════════════════════════════════ */

  /** Ajuste la taille d'un titre à la hauteur disponible (data-h-fit) : −4 px à la fois jusqu'à ce qu'il tienne (plancher 44 px). */
  function fitTitle(host) {
    const max = Number(host.dataset.hFit);
    if (!(max > 0) || host.dataset.hFitted) return;
    host.dataset.hFitted = '1';
    let size = parseFloat(getComputedStyle(host).fontSize) || 0;
    for (let i = 0; i < 16 && size > 44 && host.offsetHeight > max + 1; i++) { size -= 4; host.style.setProperty('--hv-title-size', size + 'px'); }
  }

  /** Découpe les nœuds texte d'un titre en mots <span class="h-w" data-anim="rise"> (cascade). Le texte et ses retours à la ligne sont inchangés. */
  function splitWords(host) {
    if (host.dataset.hSplit) return;
    host.dataset.hSplit = '1';
    const base = Number(host.dataset.hDelay) || 0;
    const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
    const nodes = []; let n;
    while ((n = walker.nextNode())) nodes.push(n);
    const total = nodes.reduce((s, x) => s + x.nodeValue.split(/[ \t\r\n]+/).filter(Boolean).length, 0);
    const each = Math.min(T.word.each, T.word.cap / Math.max(1, total));
    let k = 0;
    nodes.forEach(node => {
      const frag = document.createDocumentFragment();
      node.nodeValue.split(/([ \t\r\n]+)/).forEach(part => {
        if (!part) return;
        if (/^[ \t\r\n]+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
        const w = document.createElement('span');
        w.className = 'h-w';
        w.dataset.anim = 'rise'; w.dataset.dur = String(T.word.dur); w.dataset.delay = String(Math.round(base + k++ * each));
        w.textContent = part;
        frag.appendChild(w);
      });
      node.parentNode.replaceChild(frag, node);
    });
  }

  /** Mot géant : lettres animables (ATAY.intro.splitLetters conserve le crénage) ; sans lui, le mot entre d'un bloc. */
  function splitHero(host) {
    if (host.dataset.hSplit) return [];
    host.dataset.hSplit = '1';
    const text = host.textContent, base = Number(host.dataset.hDelay) || 0;
    if (!A.intro || !A.intro.splitLetters) { host.dataset.anim = 'rise'; host.dataset.delay = String(base); return []; }
    const label = host.getAttribute('aria-label');
    const sp = A.intro.splitLetters(host, text);
    if (label) host.removeAttribute('aria-label');
    sp.spans.forEach((s, i) => {
      s.dataset.anim = 'fade'; s.dataset.dur = '1'; s.dataset.delay = String(Math.round(base + i * T.r5.letterEach)); s.dataset.fx = 'letter';
      s.classList.add('h-ch');
    });
    return sp.spans;
  }

  /** Navigation : verre courant (ctx.id → section), traits qui se dessinent du côté d'où arrive la souris. */
  function wireNav(root, ctx) {
    const sec = sectionOf(ctx.id);
    root.querySelectorAll('.h-nav').forEach(navEl => {
      if (navEl.dataset.current === 'auto') {
        const cur = sec >= 1 && sec <= 3 ? sec : 0;
        navEl.querySelectorAll('.hv-nav-link').forEach(l => {
          const on = Number(l.dataset.verre) === cur;
          l.classList.toggle('is-current', on);
          if (on) l.setAttribute('aria-current', 'location'); else l.removeAttribute('aria-current');
        });
      }
      navEl.querySelectorAll('.hv-nav-link').forEach(l => {
        const side = e => { const r = l.getBoundingClientRect(); return (e.clientX - r.left) < r.width / 2 ? '0 50%' : '100% 50%'; };
        l.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') l.style.setProperty('--ul-o', side(e)); });
        l.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') l.style.setProperty('--ul-o', side(e)); });
      });
    });
  }

  /** Photos : survol → zoom léger, l'image suit le pointeur en sens inverse (profondeur). */
  function wirePhotos(root, ctx) {
    root.querySelectorAll('[data-h-tilt]').forEach(el => {
      const img = el.querySelector('img');
      if (!img) return;
      const move = A.kit.rafThrottle(e => {
        if (ctx.reduced) return;
        const r = el.getBoundingClientRect();
        if (!(r.width > 0)) return;
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        img.style.setProperty('--hx', (-x * 30).toFixed(1) + 'px');
        img.style.setProperty('--hy', (-y * 22).toFixed(1) + 'px');
      });
      el.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') move(e); });
      el.addEventListener('pointerleave', () => { move.cancel && move.cancel(); img.style.removeProperty('--hx'); img.style.removeProperty('--hy'); });
    });
  }

  /** Points du panneau : clic / Entrée / Espace = épingler (les autres s'estompent) ; clic sur le KPI = le compteur repart. */
  function wirePanel(root, ctx) {
    root.querySelectorAll('.h-points').forEach(box => {
      const pts = Array.from(box.querySelectorAll('.h-point'));
      const toggle = p => {
        const on = !p.classList.contains('is-pinned');
        pts.forEach(q => { q.classList.remove('is-pinned'); q.setAttribute('aria-pressed', 'false'); });
        if (on) { p.classList.add('is-pinned'); p.setAttribute('aria-pressed', 'true'); }
        box.classList.toggle('has-pinned', on);
      };
      pts.forEach(p => {
        p.addEventListener('click', () => toggle(p));
        p.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); toggle(p); } });
      });
    });
    root.querySelectorAll('.h-kpi[data-count]').forEach(k => {
      k.addEventListener('click', () => {
        if (ctx.reduced) return;
        const d = k.dataset;
        A.anim.count(k, parseFloat(d.count), { decimals: d.decimals ? parseInt(d.decimals, 10) : 0, prefix: d.prefix || '', suffix: d.suffix || '', dur: 1100 });
      });
    });
  }

  /** Mot géant (R5) : clic = gerbe de feuilles + vague de lettres. */
  function wireHero(root, ctx) {
    root.querySelectorAll('.h-hero').forEach(h => {
      h.addEventListener('click', e => {
        if (ctx.reduced) return;
        const p = A.kit.stagePoint(e);
        A.anim.confetti(root, { x: p.x, y: p.y, count: 34, spread: 110, size: 30 });
        h.querySelectorAll('.ia-ch').forEach((c, i) => {
          if (c.animate) c.animate([{ translate: '0 0' }, { translate: '0 -.16em' }, { translate: '0 0' }], { duration: Math.max(1, ms(700)), delay: ms(i * 70), easing: EASE.out });
        });
      });
    });
  }

  /** Câble tout ce que le kit fournit : à appeler UNE fois, dans create(ctx), après root.innerHTML = …
      @param {Element} root ctx.root  @param {object} ctx contexte de la slide  @returns {{destroy():void}} */
  function activate(root, ctx) {
    if (!root || !ctx) throw new Error('ATAY.shared.harvest.activate(root, ctx) : root et ctx sont obligatoires.');
    if (activated.has(root)) return activated.get(root);
    root.querySelectorAll('[data-h-words]').forEach(h => { fitTitle(h); splitWords(h); });
    root.querySelectorAll('[data-h-letters]').forEach(splitHero);
    wireNav(root, ctx); wirePhotos(root, ctx); wirePanel(root, ctx); wireHero(root, ctx);
    const mo = watchFx(root);
    const handle = { destroy() { mo.disconnect(); root.querySelectorAll('[data-fx]').forEach(cancelFx); activated.delete(root); } };
    activated.set(root, handle);
    return handle;
  }
  const activated = new WeakMap();

  /* ══ 7. Utilitaires publics ══════════════════════════════════════════════════════════════════════════════════ */

  /** Conteneur du graphique de R1 (le SVG D3 s'y monte : charts.svg(H.chartZone(root), {w, h, …})). */
  function chartZone(root) { return root.querySelector('.h-chart .chart-zone'); }
  /** Taille utile du graphique de R1 en px de scène : { w, h } (carte moins ses marges de 24 px). */
  function chartSize(root) { const z = chartZone(root); return z ? { w: z.clientWidth, h: z.clientHeight } : { w: 0, h: 0 }; }

  A.shared.harvest = {
    nav, r1, r2, r3, r4, r5, activate,
    photo: key => photoOf(key),
    photos: Object.keys(PHOTOS),
    chartZone, chartSize,
    css: '',
    T
  };
})();
