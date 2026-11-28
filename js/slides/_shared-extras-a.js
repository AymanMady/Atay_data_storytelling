/* ATAY — _shared-extras-a.js : code commun aux slides « extra » par-habitant et bilan-sucre (groupe extras-A, recette HARVEST R1 « wide »).
   Chargé avant les slides (build_index.py : _shared-*.js). Exposé sous ATAY.shared.extrasA — aucune autre globale.

   Les deux slides ont la même mise en page, bâtie sur le kit HARVEST (ATAY.shared.harvest.r1, variante « wide ») :
     titre (Vidaloka 71 px) · sous-titre d'origine · carte blanche du graphique · bande olive (KPI + points 01 / 02 / 03) · source.
   Chorégraphie commune : tant que la bande olive n'est pas là (états 0 et 1), le sous-titre, la carte et le bloc olive décalé sont
   ABAISSÉS de LIFT px pour que la composition reste équilibrée ; à la dernière étape, ils REMONTENT (lift : 0 → 1) pendant que la bande
   olive s'écrit de gauche à droite (data-from, géré par le moteur) : « le panneau olive est mis en avant ».

     wideScene(ctx, o)   fabrique le DOM (via H.r1) et renvoie { root, zone, size, card, sub, block, panel, liftTo(v), zoneOrigin(), panelLive(on) }
     text(sel, o)        style commun d'un <text> de graphique (Work Sans, chiffres tabulaires)
     nb(str)             espaces insécables avant « % », « kg », « kt », « g » et avant « : ; ? ! » (les fichiers de données ont des espaces ordinaires)
     css(id)             CSS commun (sous-titre, source, bande olive, info-bulle, focus) pour #slide-<id>
     measure(str, o)     largeur (px de scène) d'un texte dans la police des graphiques (à appeler après le chargement des polices) */
(function () {
  'use strict';
  const A = (window.ATAY = window.ATAY || {});
  A.shared = A.shared || {};

  /** Géométrie (px de scène). La carte garde la marge gauche du titre (x = 273) ; la zone du graphique = carte − 24 px de chaque côté. */
  const GEO = {
    card: { left: 273, top: 322, width: 1482, height: 436 },
    panel: { left: 273, top: 796, width: 1482, height: 208 },
    source: { left: 273, top: 1014, width: 1482 },
    subOffset: 38,             // le sous-titre se pose 38 px au-dessus de la carte
    blockOffset: 57,           // le bloc olive décalé dépasse de 57 px au-dessus de la carte (modèle R1 « wide » : 239 − 296 + 14)
    lift: 118,                 // abaissement de la carte dans les états sans bande olive : (738 − 478) / 2 − 12 px, soit le centre de l'espace libre
    inset: 24                  // marge intérieure de la carte (css du kit : .h-chart .chart-zone { inset: 24px })
  };
  GEO.zone = { w: GEO.card.width - 2 * GEO.inset, h: GEO.card.height - 2 * GEO.inset };

  const nb = s => String(s).replace(/ (%|kg|kt|g)(?![A-Za-zÀ-ÿ])/g, A.kit.NBSP + '$1').replace(/ ([:;?!»])/g, A.kit.NBSP + '$1').replace(/« /g, '«' + A.kit.NBSP);   // typographie française

  /** Style commun d'un <text> de graphique : Work Sans, chiffres tabulaires. o : { size, weight, color, anchor }. */
  function text(sel, o) {
    return sel.attr('font-family', "'Work Sans', system-ui, sans-serif").attr('font-size', o.size).attr('font-weight', o.weight || 400)
      .attr('fill', o.color).attr('text-anchor', o.anchor || 'start').style('font-variant-numeric', 'tabular-nums');
  }

  /** Largeur d'un texte (px de scène) dans la police des graphiques. Les slides inactives sont visibility:hidden (pas display:none) : la mesure marche. */
  function measure(svgSel, str, o) {
    const t = text(svgSel.append('text').attr('visibility', 'hidden').text(str), o);
    const w = t.node().getComputedTextLength();
    t.remove();
    return w;
  }

  /** Construit la scène R1 « wide ». Options :
        id, title (HTML), subtitle (texte), source (HTML), chartLabel (aria-label du graphique),
        kpi { value, decimals, prefix, suffix, label }, kicker (texte au-dessus de la bande), points [{ lead, text }], step (étape de la bande olive).
      Le titre n'est pas animé par ce fichier : H.activate le découpe en mots. */
  function wideScene(ctx, o) {
    const H = A.shared.harvest, kit = A.kit, root = ctx.root, step = o.step;
    const esc = kit.esc;
    const geom = {
      chart: { left: GEO.card.left, top: GEO.card.top + GEO.lift, width: GEO.card.width, height: GEO.card.height },
      panel: { left: GEO.panel.left, top: GEO.panel.top, width: GEO.panel.width, height: GEO.panel.height },
      source: { left: GEO.source.left, top: GEO.source.top, width: GEO.source.width }
    };
    root.innerHTML = H.r1({
      id: o.id, layout: 'wide', title: o.title, titleSize: 71,
      chart: { label: o.chartLabel },
      kpi: Object.assign({}, o.kpi, { from: step }),
      points: (o.points || []).map(p => ({ text: (p.lead ? '<b>' + esc(nb(p.lead)) + '</b> ' : '') + esc(nb(p.text)), from: step })),
      source: o.source, geom, leaves: ['tl']
    });
    H.activate(root, ctx);

    const scene = root.querySelector('.h-scene');
    const card = root.querySelector('.h-chart'), panel = root.querySelector('.h-panel'), block = root.querySelector('.h-block--behind');
    const zone = H.chartZone(root);

    // Sous-titre d'origine : posé juste au-dessus de la carte, il la suit dans son mouvement.
    const sub = document.createElement('p');
    sub.className = 'x-sub'; sub.textContent = nb(o.subtitle);
    sub.setAttribute('data-anim', 'fade'); sub.setAttribute('data-delay', '1100');
    scene.appendChild(sub);

    // « Ce qu'il faut retenir » : intitulé d'origine de l'encadré, posé sur le bord haut de la bande olive.
    const kick = document.createElement('p');
    kick.className = 'x-kicker'; kick.textContent = o.kicker;
    kick.setAttribute('data-anim', 'fade'); kick.setAttribute('data-from', String(step)); kick.setAttribute('data-delay', '650');
    scene.appendChild(kick);

    // Bande olive : n'apparaît qu'à la dernière étape (le kit la ferait entrer dès l'état 0). Retards ré-écrits pour l'entrée par étape.
    panel.setAttribute('data-from', String(step)); panel.setAttribute('data-delay', '250');
    const sc = { kpi: 800, label: 950, point: 1150, pointEach: 170 };
    const kpiEl = panel.querySelector('.h-kpi'), labEl = panel.querySelector('.h-kpi-label');
    if (kpiEl) kpiEl.setAttribute('data-delay', String(sc.kpi));
    if (labEl) labEl.setAttribute('data-delay', String(sc.label));
    panel.querySelectorAll('.h-point').forEach((p, i) => {
      p.setAttribute('data-delay', String(sc.point + i * sc.pointEach));
      const n = p.querySelector('.h-point-num');
      if (n) { n.setAttribute('data-from', String(step)); n.setAttribute('data-delay', String(sc.point + i * sc.pointEach + 120)); }
    });
    root.querySelectorAll('.h-source').forEach(s => s.setAttribute('data-delay', '1700'));

    const size = H.chartSize(root);
    const topNow = () => parseFloat(card.style.top) || (GEO.card.top + GEO.lift);

    /** v ∈ [0, 1] : 0 = abaissé (états sans bande olive), 1 = position finale. Pure : ne dépend que de v. */
    function liftTo(v) {
      const k = (1 - v) * GEO.lift;
      card.style.top = (GEO.card.top + k) + 'px';
      sub.style.top = (GEO.card.top - GEO.subOffset + k) + 'px';
      if (block) block.style.top = (GEO.card.top - GEO.blockOffset + k) + 'px';
    }
    liftTo(0);
    // Origine de la zone du graphique en coordonnées de scène (x, y courants : la carte bouge avec lift).
    const zoneOrigin = () => ({ x: GEO.card.left + GEO.inset, y: topNow() + GEO.inset });

    /** La bande olive n'existe pour le clavier et les lecteurs d'écran qu'à partir de son étape : sinon ses points (tabindex 0) seraient focalisables sans être vus. */
    function panelLive(on) {
      panel.setAttribute('aria-hidden', on ? 'false' : 'true');
      panel.querySelectorAll('.h-point').forEach(p => p.setAttribute('tabindex', on ? '0' : '-1'));
    }
    panelLive(false);

    return { H, root, scene, zone, size, card, sub, kick, block, panel, liftTo, zoneOrigin, panelLive };
  }

  /** CSS commun, préfixé #slide-<id>. Les couleurs viennent des variables du moteur (tokens.css). */
  function css(id) {
    const S = '#slide-' + id;
    return `
${S} .x-sub { position: absolute; left: 273px; width: 1215px; margin: 0; z-index: 6; white-space: nowrap; font: 400 22px/1.3 var(--font-text); color: var(--text-soft, #5E5B52); }
${S} .x-kicker { position: absolute; left: 321px; top: ${GEO.panel.top - 32}px; margin: 0; z-index: 6; font: 700 22px/1.2 var(--font-text); color: var(--deep, #05602D); letter-spacing: .01em; }
${S} .h-source { top: ${GEO.source.top}px; font-size: 18px; line-height: 1.3; }
${S} .h-source .x-note { white-space: nowrap; }
${S} .h-panel { padding: 14px 40px 14px 48px; row-gap: 0; }
${S} .h-kpi-label { font-size: 24px; line-height: 1.28; }
${S} .hv-point-text { font-size: 22px; }
${S} .hv-point-text b { font-weight: 700; }
${S} .h-r1--wide .h-point-num { font-size: 40px; }
${S} .h-r1--wide .h-kpi-box { margin: 0; }
${S} .chart-zone svg text { font-family: var(--font-text); font-variant-numeric: tabular-nums; }
${S} .chart-zone [role="button"], ${S} .chart-zone .hit { cursor: pointer; outline: none; }
${S} .chart-zone [role="button"]:focus-visible { outline: 3px solid var(--olive); outline-offset: 2px; border-radius: 8px; }
${S} .chart-zone .band { outline: none; cursor: default; }
${S} .chart-zone .band:focus-visible { outline: 3px solid var(--olive); outline-offset: -3px; border-radius: 10px; }
${S} .atay-tip { padding: 12px 22px 14px; }
${S} .atay-tip .t-head { display: block; font-weight: 700; color: var(--deep); }
${S} .atay-tip .t-row { display: block; margin-top: 3px; }
${S} .atay-tip .t-sub { display: block; margin-top: 3px; font-size: 22px; color: var(--text-soft); }
${S} .atay-tip .t-acc { color: var(--accent); font-weight: 700; }
${S} .atay-tip .sw { display: inline-block; width: 15px; height: 15px; margin-right: 10px; border-radius: 50%; vertical-align: -1px; }
`;
  }

  A.shared.extrasA = { GEO, wideScene, text, measure, nb, css };
})();
