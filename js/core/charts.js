/* ATAY — charts.js : kit D3 v7 pour les graphiques des slides (ARCHITECTURE §8).
   Palette ATAY, formats de nombres français pour D3, squelette SVG, axes/grilles au style léger des figures d'origine,
   étiquettes directes, motif hachuré, animations réversibles (tracé, barres, points, fondu, compteur), info-bulles.
   Toutes les coordonnées sont des px de SCÈNE (1920×1080) : 1 unité SVG = 1 px de scène.
   Tailles de texte minimales (px de scène) : graduations ≥ 22, étiquettes/annotations ≥ 24, étiquettes directes fortes ≥ 26.
   Les animations renvoient un « handle » {play, reverse, final, reset, cancel, done} :
     play()    rejoue de l'état caché à l'état final     reverse()  retire (final → caché) et reste caché
     final()   saute à l'état final sans animation        reset()   saute à l'état caché
   En mouvement réduit (reduced / ?test) elles sautent directement à l'état final. */
(function () {
  'use strict';
  const A = (window.ATAY = window.ATAY || {});
  const d3 = window.d3;
  const kit = A.kit, anim = A.anim;
  if (!d3) { console.error('[ATAY] charts.js : D3 (vendor/d3.v7.9.0.min.js) doit être chargé avant le moteur.'); }

  /** Palette ATAY (DESIGN.md / figures d'origine). Une seule couleur d'accent (accent) par graphique. */
  const colors = {
    olive: '#648B33', deep: '#05602D',
    tea: '#086536',          // thé = vert foncé
    sugar: '#6E963D',        // sucre = vert olive
    sage: '#AFC49A',         // contexte
    beige: '#F4F2E8',
    accent: '#B9782D',       // orange : « le chiffre à retenir »
    accentLight: '#E9D3B5',
    ink: '#171717', black: '#000000', white: '#FFFFFF',
    axis: '#A7A396', grid: '#DEDACB', text: '#5E5B52',
    sand: '#CDBF98',         // café, Algérie… (figures d'origine)
    leaf: '#6F8A55'          // texte vert doux des figures d'origine
  };

  /* ── Formats de nombres français pour D3 ───────────────────────────────────── */
  const locale = d3 ? d3.formatLocale({ decimal: ',', thousands: ' ', grouping: [3], currency: ['', ' $'], percent: ' %', minus: '−' }) : null;
  /** Formateur D3 au format français : fmt(',.0f')(24000) → « 24 000 » ; fmt('+.0%')(0.4) → « +40 % ».
      @param {string} spec spécificateur d3-format  @returns {(n:number)=>string} */
  function fmt(spec) { return locale.format(spec); }

  /* ── Utilitaires internes ─────────────────────────────────────────────────── */
  /** Élément, sélection D3, sélecteur ou chart ({g}) → sélection D3. */
  function sel(x, root) {
    if (!x) return d3.select(null);
    if (x.g && x.g.node) return x.g;                       // objet retourné par svg()
    if (x.node && x.nodes) return x;                       // déjà une sélection D3
    if (typeof x === 'string') return d3.select((root || document).querySelector(x));
    return d3.select(x);
  }
  const nodesOf = x => anim.toEls(x && x.g && x.g.node ? x.g : x);
  const num = (v, d) => (v === undefined || v === null ? d : v);

  /* ── Squelette SVG ────────────────────────────────────────────────────────── */
  /** Crée un <svg> à l'échelle de la scène dans `host` et renvoie {svg, g, defs, w, h, iw, ih, margin}.
      g est translaté de la marge ; iw/ih = taille intérieure (w − marges). `label` (français) = aria-label du graphique (obligatoire pour l'accessibilité).
      @param {Element|d3.Selection|string} host  @param {{w?:number,h?:number,margin?:{top,right,bottom,left},label?:string,desc?:string}} [o]
      Exemple : const c = charts.svg(ctx.root.querySelector('.chart'), {w: 1500, h: 620, margin: {top: 40, right: 60, bottom: 70, left: 110}, label: 'Importations de thé 2015-2025'}) */
  function svg(host, o) {
    o = o || {};
    const w = o.w || 1200, h = o.h || 700;
    const m = Object.assign({ top: 20, right: 20, bottom: 40, left: 60 }, o.margin || {});
    const s = sel(host).append('svg')
      .attr('viewBox', '0 0 ' + w + ' ' + h).attr('width', w).attr('height', h)
      .attr('role', 'img').attr('aria-label', o.label || null)
      .style('overflow', 'visible').style('display', 'block');
    if (!o.label) console.warn('[ATAY] charts.svg : ajoutez {label} (aria-label en français) pour l’accessibilité.');
    if (o.desc) s.append('desc').text(o.desc);
    const defs = s.append('defs');
    const g = s.append('g').attr('transform', 'translate(' + m.left + ',' + m.top + ')');
    return { svg: s, g, defs, w, h, iw: w - m.left - m.right, ih: h - m.top - m.bottom, margin: m };
  }

  /** Style commun du texte des graphiques (Work Sans, chiffres tabulaires). */
  function styleText(t, size, color, weight) {
    return t.attr('font-family', "'Work Sans', system-ui, sans-serif").attr('font-size', size).attr('fill', color).attr('font-weight', weight || 400)
      .style('font-variant-numeric', 'tabular-nums');
  }

  /* ── Axes ─────────────────────────────────────────────────────────────────── */
  /** Axe horizontal au style léger : pas de graduations, ligne de base grise, libellés ≥ 22 px.
      @param {d3.Selection|{g,ih}} target g de tracé ou objet svg()  @param {Function} scale échelle D3 (linéaire, temps, bande…)
      @param {{y?:number, ticks?:number, tickValues?:any[], format?:Function, size?:number, color?:string, pad?:number, line?:boolean, lineColor?:string, label?:string}} [o]
      y : ordonnée de l'axe (défaut : ih de svg()) ; line : trace la ligne de base (défaut true) ; label : titre d'axe sous les libellés.
      Exemple : charts.axisX(c, x, {tickValues: d3.range(2015, 2026), format: String}) */
  function axisX(target, scale, o) {
    o = o || {};
    const g = sel(target);
    const y = num(o.y, target && target.ih !== undefined ? target.ih : 0);
    const ax = d3.axisBottom(scale).tickSize(0).tickPadding(num(o.pad, 16));
    if (o.tickValues) ax.tickValues(o.tickValues); else if (o.ticks !== undefined) ax.ticks(o.ticks);
    if (o.format) ax.tickFormat(o.format);
    const ag = g.append('g').attr('class', 'axis axis-x').attr('transform', 'translate(0,' + y + ')').call(ax);
    ag.select('.domain').attr('stroke', o.lineColor || colors.axis).attr('stroke-width', 2).attr('display', o.line === false ? 'none' : null);
    styleText(ag.selectAll('text'), num(o.size, 22), o.color || colors.text);
    if (o.label) {
      const w = Math.abs(scale.range()[1] - scale.range()[0]);
      styleText(ag.append('text').attr('x', w / 2).attr('y', 70).attr('text-anchor', 'middle').text(o.label), 24, colors.text, 500);
    }
    return ag;
  }

  /** Axe vertical au style léger : libellés alignés à droite, pas de graduations ni de ligne ; grille optionnelle (grid: true).
      @param {d3.Selection|{g,iw}} target  @param {Function} scale  @param {{x?:number, ticks?:number, tickValues?:any[], format?:Function, size?:number, color?:string, pad?:number, grid?:boolean|number, gridColor?:string, label?:string}} [o]
      grid : true → lignes de grille sur toute la largeur intérieure (ou nombre = longueur).
      Exemple : charts.axisY(c, y, {ticks: 6, format: fmt(',.0f'), grid: true}) */
  function axisY(target, scale, o) {
    o = o || {};
    const g = sel(target);
    const x = num(o.x, 0);
    const ax = d3.axisLeft(scale).tickSize(0).tickPadding(num(o.pad, 16));
    if (o.tickValues) ax.tickValues(o.tickValues); else if (o.ticks !== undefined) ax.ticks(o.ticks);
    if (o.format) ax.tickFormat(o.format);
    if (o.grid) grid(target, scale, { orientation: 'y', length: typeof o.grid === 'number' ? o.grid : undefined, tickValues: o.tickValues, ticks: o.ticks, color: o.gridColor, x });
    const ag = g.append('g').attr('class', 'axis axis-y').attr('transform', 'translate(' + x + ',0)').call(ax);
    ag.select('.domain').remove();
    styleText(ag.selectAll('text'), num(o.size, 22), o.color || colors.text);
    if (o.label) {
      styleText(ag.append('text').attr('transform', 'rotate(-90)').attr('x', -Math.abs(scale.range()[0] - scale.range()[1]) / 2).attr('y', -num(o.labelOffset, 92)).attr('text-anchor', 'middle').text(o.label), 24, colors.text, 500);
    }
    return ag;
  }

  /** Lignes de grille légères (#DEDACB). orientation 'y' (horizontales, défaut) ou 'x' (verticales).
      @param {d3.Selection|{g,iw,ih}} target  @param {Function} scale  @param {{orientation?:'x'|'y', length?:number, ticks?:number, tickValues?:any[], color?:string, width?:number, x?:number, y?:number}} [o]
      @returns {d3.Selection} groupe .grid. Exemple : charts.grid(c, y, {ticks: 6}) */
  function grid(target, scale, o) {
    o = o || {};
    const g = sel(target);
    const horizontal = (o.orientation || 'y') === 'y';
    const ticks = o.tickValues || (scale.ticks ? scale.ticks(num(o.ticks, 6)) : scale.domain());
    const len = num(o.length, horizontal ? (target && target.iw !== undefined ? target.iw : 1000) : (target && target.ih !== undefined ? target.ih : 600));
    const off = scale.bandwidth ? scale.bandwidth() / 2 : 0;
    const gg = g.insert('g', ':first-child').attr('class', 'grid').attr('aria-hidden', 'true');
    gg.selectAll('line').data(ticks).join('line')
      .attr('x1', horizontal ? num(o.x, 0) : d => scale(d) + off).attr('x2', horizontal ? num(o.x, 0) + len : d => scale(d) + off)
      .attr('y1', horizontal ? d => scale(d) + off : num(o.y, 0)).attr('y2', horizontal ? d => scale(d) + off : num(o.y, 0) + len)
      .attr('stroke', o.color || colors.grid).attr('stroke-width', num(o.width, 1.5));
    return gg;
  }

  /* ── Étiquettes directes ──────────────────────────────────────────────────── */
  /** Étiquette directe (annotation placée sur la marque) : {x, y, text, sub?, anchor?, size?, weight?, color?, subColor?, strong?, halo?, dy?, lineHeight?}.
      text : chaîne ou tableau de lignes ; sub : seconde ligne plus petite et grise (« minimum », « record* »).
      strong : texte gras 26 px. halo : contour blanc (lisible sur une courbe, défaut true).
      @returns {d3.Selection} le <text> (classe .label). Exemple : charts.label(c.g, {x: x(2015), y: y(11579) + 36, text: '11 579 t', sub: 'minimum', color: colors.tea, strong: true, anchor: 'middle'}) */
  function label(target, o) {
    o = o || {};
    const strong = !!o.strong;
    const size = num(o.size, strong ? 26 : 24);
    const t = sel(target).append('text').attr('class', 'label').attr('x', num(o.x, 0)).attr('y', num(o.y, 0)).attr('dy', o.dy || null)
      .attr('text-anchor', o.anchor || 'start');
    styleText(t, size, o.color || colors.text, num(o.weight, strong ? 700 : 500));
    if (o.halo !== false) t.attr('stroke', '#fff').attr('stroke-width', num(o.haloWidth, 6)).attr('stroke-linejoin', 'round').style('paint-order', 'stroke');
    const lines = Array.isArray(o.text) ? o.text : [o.text === undefined ? '' : o.text];
    const lh = num(o.lineHeight, 1.18);
    lines.forEach((ln, i) => { t.append('tspan').attr('x', num(o.x, 0)).attr('dy', i === 0 ? null : (lh * size) + 'px').text(ln); });
    if (o.sub !== undefined) {
      t.append('tspan').attr('x', num(o.x, 0)).attr('dy', (lh * size) + 'px').attr('font-weight', 400).attr('font-size', Math.max(22, size - 2)).attr('fill', o.subColor || colors.text).text(o.sub);
    }
    return t;
  }

  /* ── Motif hachuré ────────────────────────────────────────────────────────── */
  /** Motif de hachures diagonales pour les valeurs provisoires / non comparables. Ajoute un <pattern> dans `defs` et renvoie « url(#id) »
      à utiliser comme fill. Les id SVG sont GLOBAUX au document : préfixez-les avec l'id de la slide (ou laissez id vide → identifiant unique).
      @param {d3.Selection|{defs}} defs  @param {string} [id]  @param {string} [color]  @param {{bg?:string, size?:number, width?:number, angle?:number}} [o]
      @returns {string} Exemple : rect.attr('fill', charts.hatch(c.defs, 'the-cafe-hatch', colors.sand)) */
  function hatch(defs, id, color, o) {
    o = o || {};
    const d = defs && defs.defs ? defs.defs : sel(defs);
    id = id || kit.uid('hatch');
    const size = num(o.size, 12);
    d.select('#' + CSS.escape(id)).remove();
    const p = d.append('pattern').attr('id', id).attr('patternUnits', 'userSpaceOnUse').attr('width', size).attr('height', size)
      .attr('patternTransform', 'rotate(' + num(o.angle, 45) + ')');
    p.append('rect').attr('width', size).attr('height', size).attr('fill', o.bg || '#fff').attr('fill-opacity', o.bg === 'none' ? 0 : 1);
    p.append('line').attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', size).attr('stroke', color || colors.axis).attr('stroke-width', num(o.width, 4));
    return 'url(#' + id + ')';
  }

  /* ── Animations (handles réversibles) ─────────────────────────────────────── */
  /** Tracé progressif d'une courbe (path/line/polyline, ou <g> de tracés). Fondu pour un tracé en pointillés.
      @param {*} s élément/sélection D3  @param {{dur?:number, delay?:number, ease?:string, paused?:boolean}} [o] @returns {Handle}
      Exemple : const h = charts.drawLine(line.node(), {dur: 1400}); … h.reverse(); */
  function drawLine(s, o) { return anim.draw(nodesOf(s), o); }
  /** Barres qui poussent depuis leur base. axis 'y' (colonnes) | 'x' (barres horizontales) ; origin 'bottom'|'top'|'left'|'right'|'center'.
      @returns {Handle} Exemple : charts.growBars(bars, {axis: 'y', stagger: 80, delay: 300}) */
  function growBars(s, o) { return anim.grow(nodesOf(s), o); }
  /** Points / pastilles qui apparaissent par rebond. @returns {Handle} Exemple : charts.pop(dots, {stagger: 60}) */
  function pop(s, o) { return anim.pop(nodesOf(s), o); }
  /** Fondu d'éléments (étiquettes, axes, annotations). @returns {Handle} Exemple : charts.fade(labels, {delay: 900}) */
  function fade(s, o) { return anim.fade(nodesOf(s), o); }
  /** Compteur animé dans un <text> ou un élément (format français). Voir anim.count.
      @param {*} s élément ou sélection D3 (1er élément)  @param {number} to  @param {{from?, dur?, delay?, decimals?, suffix?, prefix?, fmt?}} [o]
      Exemple : charts.count(txt, 19625, {suffix: ' t'}) */
  function count(s, to, o) { const n = nodesOf(s)[0]; return n ? anim.count(n, to, o) : { done: Promise.resolve(), cancel() {}, finish() {} }; }
  /** Regroupe plusieurs handles en un seul (play/reverse/final/reset/cancel appliqués à tous). Exemple : charts.group([h1, h2]).final() */
  function group(list) {
    list = list.filter(Boolean);
    const each = name => () => { const r = list.map(h => (h[name] ? h[name]() : null)); return Promise.all(r.map(x => x && x.then ? x : Promise.resolve())); };
    const api = {
      handles: list,
      get done() { return Promise.all(list.map(h => h.done)); },
      play: each('play'), reverse: each('reverse'),
      final() { list.forEach(h => h.final && h.final()); return api; },
      reset() { list.forEach(h => h.reset && h.reset()); return api; },
      cancel() { list.forEach(h => (h.cancel ? h.cancel() : h.final && h.final())); return api; }
    };
    return api;
  }

  /* ── Info-bulle ───────────────────────────────────────────────────────────── */
  /** Branche l'info-bulle sur des marques (survol souris, appui tactile, focus clavier) : lecture accessible via aria-label.
      @param {*} s sélection D3 / éléments  @param {(d:any, i:number, node:Element)=>string|null} htmlFn contenu HTML (null/'' = pas d'info-bulle)
      @param {{show,move,hide}} tip info-bulle de la slide (ctx.tooltip)  @param {{hoverClass?:string}} [o]
      Les marques reçoivent tabindex=0 et la classe .is-hover pendant l'affichage. @returns {()=>void} fonction de débranchement
      Exemple : charts.bindTip(dots, d => '<b>' + d.year + '</b> : ' + kit.fr(d.t) + ' t', ctx.tooltip) */
  function bindTip(s, htmlFn, tip, o) {
    o = o || {};
    const s0 = (s && s.nodes && s.data) ? s : d3.selectAll(nodesOf(s));
    const hoverClass = o.hoverClass || 'is-hover';
    let hideTimer = 0;
    const idx = new WeakMap();                 // marque → rang dans la sélection (2e argument de htmlFn)
    const plain = html => { const d = document.createElement('div'); d.innerHTML = html; return (d.textContent || '').replace(/\s+/g, ' ').trim(); };
    function html(d, node) { return htmlFn(d, idx.get(node), node); }
    function show(event, d) {
      const node = event.currentTarget, h = html(d, node);
      if (!h) { hide.call(node); return; }
      clearTimeout(hideTimer);
      const p = kit.stagePoint(event);
      tip.show(h, p.x, p.y);
      node.classList.add(hoverClass);
      if (event.pointerType === 'touch') hideTimer = setTimeout(() => hide.call(node), 2600);
    }
    function hide() { clearTimeout(hideTimer); tip.hide(); if (this && this.classList) this.classList.remove(hoverClass); }
    s0.each(function (d, i) { idx.set(this, i); });
    s0.each(function (d) {
      const node = this, h = html(d, node);
      if (!node.hasAttribute('tabindex')) node.setAttribute('tabindex', '0');
      if (h && !node.hasAttribute('aria-label')) { node.setAttribute('aria-label', plain(h)); if (!node.hasAttribute('role')) node.setAttribute('role', 'img'); }
    });
    s0.on('pointerenter.tip', show).on('pointermove.tip', function (event, d) {
      if (event.pointerType === 'touch') return;
      const p = kit.stagePoint(event); tip.move(p.x, p.y);
    }).on('pointerleave.tip', function (event) { if (event.pointerType !== 'touch') hide.call(this); })
      .on('focus.tip', function (event, d) {
        const h = html(d, this); if (!h) return;
        const c = kit.stageCenter(this); tip.show(h, c.x, c.y - 10); this.classList.add(hoverClass);
      })
      .on('blur.tip', function () { hide.call(this); });
    return function unbind() { clearTimeout(hideTimer); s0.on('pointerenter.tip pointermove.tip pointerleave.tip focus.tip blur.tip', null); tip.hide(); };
  }

  A.charts = { colors, locale, fmt, svg, axisX, axisY, grid, label, hatch, drawLine, growBars, pop, fade, count, group, bindTip };
})();
