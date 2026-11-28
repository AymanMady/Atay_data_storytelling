/* ATAY — _shared-extras-c.js : outils partagés des slides « menages » et « sante » (recette R1 : graphique à courbes + panneau olive).
   Chargé avant les slides (build_index.py : _shared-*.js). Exposé sous ATAY.shared.extrasC — aucune autre globale.

   Contenu :
     typo(html)              espaces insécables avant « % » et les unités (MRU, kg) dans un texte HTML ; le texte reste identique
     origin(el, root)        coin haut-gauche d'un élément en coordonnées de SCÈNE (px) : somme des offsets, insensible à l'échelle
                             de la fenêtre et aux transformations d'entrée (translate des data-anim)
     panelFrom(P)            { kpi, points } du kit HARVEST R1 à partir de data/<id>.js → panelOriginal (kpiValue, kpiLabel, points)
     scrub(o)                curseur d'années au pointeur, au toucher et au clavier sur une zone transparente (une seule cible, n colonnes
                             virtuelles) : ← → Début Fin parcourent les années, Échap quitte ; aux extrémités la flèche navigue dans le deck
     row(kind, color, html)  ligne d'info-bulle « pastille + libellé » (pastille ronde, trait plein ou pointillé : jamais la couleur seule)
     css(id)                 CSS commun (légende cliquable, info-bulle, légende de carte, anneau de focus) pour #slide-<id> */
(function () {
  'use strict';
  const A = (window.ATAY = window.ATAY || {});
  A.shared = A.shared || {};
  const kit = A.kit;

  /** Espace insécable (U+00A0) entre un nombre et « % » / MRU / kg dans un texte HTML ; ne touche ni aux balises ni au texte lui-même. */
  function typo(html) {
    return String(html).replace(/(\d) (%|MRU|kg|t)(?![\p{L}])/gu, '$1' + kit.NBSP + '$2').replace(/ (%)/g, kit.NBSP + '$1')
      .replace(/ = /g, kit.NBSP + '=' + kit.NBSP);          // « r = 0,88 » ne se coupe pas
  }

  /** Coin haut-gauche de `el` dans la scène (px) : somme des offsetLeft/offsetTop jusqu'à `root` (la racine de la slide, en (0, 0)). */
  function origin(el, root) {
    let x = 0, y = 0;
    for (let e = el; e && e !== root; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; }
    return { x, y };
  }

  /** Panneau olive de la recette R1 : KPI (compteur « +60 % ») et points « Libellé : texte » (le libellé en gras).
      @param {{kpiValue:number, kpiLabel:string, kpiPrefix?:string, points:{lead:string,text:string}[]}} P  @param {{prefix?:string}} [o] */
  function panelFrom(P, o) {
    o = o || {};
    const esc = kit.esc;
    return {
      kpi: { value: P.kpiValue, prefix: o.prefix || '', suffix: kit.NBSP + '%', label: typo(esc(P.kpiLabel)) },
      points: P.points.map(p => '<b>' + esc(p.lead) + '</b> ' + typo(esc(p.text)))
    };
  }

  /** Curseur d'années sur une zone `hit` (sélection D3 d'un <rect> transparent, focalisable).
      @param {{hit:d3.Selection, ctx:object, count:number, indexAt:(evt)=>number, show:(i:number, via:'pointer'|'key', evt?:Event)=>void,
        hide:()=>void, ready:()=>boolean, ns?:string}} o
      indexAt(evt) : indice d'année sous le pointeur, ou −1 hors données. Renvoie {current(), set(i), hide(), destroy()}. */
  function scrub(o) {
    const ns = '.' + (o.ns || 'scrub');
    let cur = -1, touchTimer = null;
    function hide() { if (touchTimer) { o.ctx.clearTimer(touchTimer); touchTimer = null; } if (cur !== -1) { cur = -1; } o.hide(); }
    function set(i, via, evt) { cur = i; o.show(i, via, evt); }
    o.hit
      .on('pointerenter' + ns + ' pointermove' + ns + ' pointerdown' + ns, function (evt) {
        if (!o.ready()) return;
        const i = o.indexAt(evt);
        if (i < 0) { if (cur >= 0) hide(); return; }
        set(i, 'pointer', evt);
      })
      .on('pointerleave' + ns, function (evt) { if (evt.pointerType !== 'touch') hide(); })
      .on('pointerup' + ns, function (evt) {
        if (evt.pointerType !== 'touch') return;
        if (touchTimer) o.ctx.clearTimer(touchTimer);
        touchTimer = o.ctx.timer(hide, 2600);                       // au toucher, l'info-bulle reste un instant puis disparaît
      })
      .on('focus' + ns, function () { if (o.ready() && this.matches(':focus-visible')) set(cur < 0 ? 0 : cur, 'key'); })
      .on('blur' + ns, hide)
      .on('keydown' + ns, function (e) {
        if (!o.ready() || cur < 0) return;
        let j = cur;
        if (e.key === 'ArrowRight') { if (cur >= o.count - 1) return; j = cur + 1; }         // aux extrémités : la flèche navigue dans la présentation
        else if (e.key === 'ArrowLeft') { if (cur <= 0) return; j = cur - 1; }
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = o.count - 1;
        else if (e.key === 'Escape') { e.preventDefault(); this.blur(); return; }
        else return;
        e.preventDefault();
        set(j, 'key');
      });
    return { current: () => cur, set, hide, destroy() { hide(); o.hit.on(ns, null); } };
  }

  /** Ligne d'info-bulle : pastille (kind : 'dot' | 'line' | 'dash') de la couleur de la série + contenu HTML. */
  function row(kind, color, html) {
    return '<span class="x-row"><i class="x-sw x-sw--' + kind + '" style="--c:' + color + '"></i><span>' + html + '</span></span>';
  }

  /** CSS commun des deux slides (préfixé #slide-<id>). */
  function css(id) {
    const S = '#slide-' + id;
    return `
/* Carte du graphique : légende d'origine en tête, textes SVG en Work Sans, marques prêtes pour le clavier */
${S} .h-chart .chart-zone > svg { overflow: visible; }
${S} .x-caption { position: absolute; left: 0; top: -2px; z-index: 2; width: 100%; margin: 0; font: 400 22px/1.3 var(--font-text); color: var(--text-soft); pointer-events: none; }
${S} .chart-zone svg text { font-family: var(--font-text); font-variant-numeric: tabular-nums; }
${S} .x-hit { cursor: crosshair; touch-action: pan-y; fill: transparent; }
${S} .x-hit:focus-visible { outline: 4px solid var(--olive); outline-offset: -4px; }

/* Étiquettes directes = légende cliquable (bouton) : survol et focus ombrent une pastille, l'état masqué grise l'étiquette */
${S} .x-lab { cursor: pointer; outline: none; transition: opacity .22s ease; }
${S} .x-lab .x-lab-bg { fill: var(--c); fill-opacity: 0; transition: fill-opacity .2s ease; }
${S} .x-lab:hover .x-lab-bg, ${S} .x-lab:focus-visible .x-lab-bg { fill-opacity: .12; }
${S} .x-lab:focus-visible .x-lab-bg { stroke: var(--olive); stroke-width: 3; }
${S} .x-lab.is-off { opacity: .45; }
${S} .x-lab.is-off text { text-decoration: line-through; }
${S} .x-lab.is-idle { pointer-events: none; }
${S} .x-dim { transition: opacity .22s ease; }
${S} .x-dim.is-off { opacity: 0; pointer-events: none; }
${S} .x-chart.has-focus .x-dim:not(.is-focus), ${S} .x-chart.has-focus .x-lab:not(.is-focus):not(.is-off) { opacity: .3; }

/* Info-bulle : titre en tête, une ligne par série avec sa pastille */
${S} .atay-tip { max-width: 720px; padding: 12px 22px 14px; }
${S} .atay-tip .x-head { display: block; margin-bottom: 4px; font: 700 28px/1.2 var(--font-text); color: var(--deep); }
${S} .atay-tip .x-row { display: flex; align-items: baseline; gap: 12px; margin-top: 3px; }
${S} .atay-tip .x-sw { flex: none; display: inline-block; position: relative; top: 1px; }
${S} .atay-tip .x-sw--dot { width: 15px; height: 15px; border-radius: 50%; background: var(--c); }
${S} .atay-tip .x-sw--line { width: 28px; height: 0; border-top: 6px solid var(--c); border-radius: 3px; top: -4px; }
${S} .atay-tip .x-sw--dash { width: 28px; height: 0; border-top: 5px dashed var(--c); top: -4px; }
${S} .atay-tip .x-sub { display: block; margin-top: 5px; font-size: 22px; color: var(--text-soft); }

/* Panneau olive : légende « Ce qu'il faut retenir » et points plus serrés (textes de 22 px, colonne de numéros étroite) */
${S} .h-panel { --hv-num-col: 84px; --hv-kpi-size: 84px; padding: 34px 36px 26px 40px; }
${S} .h-panel .hv-point-num { font-size: 52px; }
${S} .h-panel .h-point { padding: 15px 0; }
${S} .h-kpi-box { margin-bottom: 20px; }
${S} .h-kpi-label { font-size: 24px; }
${S} .x-kicker { margin: 0 0 4px; padding-top: 14px; border-top: 2px solid rgba(255, 255, 255, .3); font: 700 22px/1.2 var(--font-text); letter-spacing: .08em; text-transform: uppercase; color: #fff; }
`;
  }

  A.shared.extrasC = { typo, origin, panelFrom, scrub, row, css };
})();
