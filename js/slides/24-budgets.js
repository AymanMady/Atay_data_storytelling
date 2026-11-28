/* ATAY — slide « budgets » — Canva 20
 * En 2024, la facture thé + sucre (13,9 milliards MRU) vaut 2,5 fois le budget de la Santé.
 *
 * Mise en page : celle du squelette Canva (feuilles, titre, boîte du graphique). Graphique : barres groupées 2021–2025*, dessinées en D3
 * à la place de l'image d'origine. Données : data/budgets.js (ATAY.data.budgets) ; spécification : tools/reference/chart_specs/budgets.md.
 * Positions = celles du PNG de Canva (spec §5 : tracé x 389,2 → 1 672,2 · y 209,9 → 902,2 ; origine du SVG = coin haut-gauche de l'image).
 *
 * Étapes (steps: 3) — les barres déjà posées ne bougent jamais : le créneau d'une série pas encore révélée reste vide.
 *   0  la facture thé + sucre seule (sucre olive, thé vert foncé à la base) ; les totaux comptent jusqu'à leur étiquette ;
 *   1  + budget Éducation nationale (sable) ;
 *   2  + budget Santé (orange) ; focus sur 2024 (les autres années s'estompent) et accolade « × 2,5 » entre la facture et la Santé ;
 *   3  + budget Agriculture* (gris) ; l'accolade se replie, tout est à pleine opacité = la figure d'origine (impression, vignettes).
 *
 * Interactions : survol / focus d'une année = info-bulle (valeurs en milliards de MRU, rapport facture ÷ budget) + accolade « × » de la paire
 * facture / Santé de cette année ; clic = verrouille l'année ; ← / → d'une année à l'autre ; légende cliquable = isole une série. */
(function () {
  'use strict';
  const A = (window.ATAY = window.ATAY || {});
  const D0 = A.data && A.data.budgets;
  const kit = A.kit;
  const fr = kit.fr, TIMES = kit.TIMES + kit.NBSP;                 // « × » + espace insécable

  /* « À votre avis ? » : la réponse est le chiffre du titre (× 2,5) ; les explications viennent de data/budgets.js. */
  const predict = D0 ? (function (H) {
    const r24 = D0.rows.find(r => r.year === H.year);
    const mds = v => fr(v, 2) + kit.NBSP + 'milliards de MRU';
    return {
      prompt: 'À votre avis, en ' + H.year + ', la facture thé + sucre représente combien de fois le budget de la Santé&nbsp;?',
      options: [
        { t: 'À peu près la même chose (' + TIMES + '1)', ok: false,
          why: 'Non&nbsp;: la facture de ' + H.year + ' est de ' + mds(H.bill_value) + ' (' + fr(r24.bill.tea_value, 2) + ' de thé + ' + fr(r24.bill.sugar_value, 2) + ' de sucre), le budget voté de la Santé de ' + mds(H.health_value) + '.' },
        { t: TIMES + fr(H.ratio_education, 1), ok: false,
          why: 'C’est le rapport avec le budget de l’Éducation nationale (' + mds(r24.education.value) + '), pas avec celui de la Santé.' },
        { t: TIMES + fr(H.ratio_health, 1), ok: true,
          why: 'Oui&nbsp;: ' + mds(H.bill_value) + ' de facture contre ' + mds(H.health_value) + ' pour la Santé, soit ' + TIMES + fr(H.ratio_health, 1) + '.' },
        { t: TIMES + '5', ok: false,
          why: 'Trop haut&nbsp;: même face au plus petit des trois budgets, l’Agriculture (' + mds(r24.agriculture.value) + '), la facture ne vaut que ' + TIMES + fr(r24.ratio.agriculture, 1) + '.' }
      ],
      after: 'Attention à la comparaison&nbsp;: la facture est payée par les importateurs et les ménages, pas par le budget de l’État. C’est un ordre de grandeur pour se représenter la somme.'
    };
  })(D0.highlights) : null;

  A.defineSlide({
    id: 'budgets',
    title: 'En 2024, la facture thé + sucre (13,9 milliards MRU) vaut 2,5 fois le budget de la Santé',
    short: 'Budgets',
    steps: 3,
    transition: 'slide',
    duration: 40,
    predict,
    css: `
#slide-budgets .duo-chart-zone { left:305.38px; top:203.1px; width:1373.67px; height:744.36px; z-index:30; }
#slide-budgets .duo-title { left:77.37px; top:31.16px; width:1785.88px; margin-top:-2.56px; }
#slide-budgets .hint { position:absolute; left:389px; top:984px; margin:0; font:500 24px/1.3 var(--font-text); color:var(--text-soft); }

/* — Interactions : estompage d'année, série isolée, année verrouillée — */
#slide-budgets .yr, #slide-budgets .ser { transition: opacity .28s var(--ease-out); }
#slide-budgets .chart.has-focus .yr:not(.is-focus) { opacity: .45; }
#slide-budgets .chart[data-iso] .ser { opacity: .25; }
#slide-budgets .chart[data-iso="bill"] .ser[data-ser="bill"], #slide-budgets .chart[data-iso="education"] .ser[data-ser="education"],
#slide-budgets .chart[data-iso="health"] .ser[data-ser="health"], #slide-budgets .chart[data-iso="agriculture"] .ser[data-ser="agriculture"] { opacity: 1; }
#slide-budgets .col-bg { fill: rgba(100,139,51,.09); opacity: 0; transition: opacity .2s; }
#slide-budgets .yr.is-focus.is-hover .col-bg { opacity: 1; }
#slide-budgets .yr.is-locked .col-bg { fill: rgba(100,139,51,.17); stroke: #648B33; stroke-width: 3; opacity: 1; }
#slide-budgets .hit { fill: transparent; cursor: pointer; outline-offset: -4px; }
#slide-budgets .leg { cursor: pointer; }
#slide-budgets .leg:focus-visible { outline: 3px solid var(--olive); outline-offset: 3px; }
#slide-budgets :is(.hit, .leg):not(:focus-visible) { outline: none; }   /* pas d'anneau « auto » du navigateur après un clic souris */
#slide-budgets .brk-label { paint-order: stroke; stroke: #fff; stroke-width: 8px; stroke-linejoin: round; }

/* — Info-bulle de la slide — */
#slide-budgets .atay-tip { max-width: 800px; }
#slide-budgets .atay-tip .tr { display: grid; grid-template-columns: 20px 1fr; column-gap: 12px; margin-top: 8px; }
#slide-budgets .atay-tip .sw { width: 18px; height: 18px; margin-top: 7px; border-radius: 4px; }
#slide-budgets .atay-tip small { display: block; font-size: 22px; line-height: 1.3; color: var(--text-soft); }
#slide-budgets .atay-tip .head small { display: inline; }
@media (prefers-reduced-motion: reduce) {
  #slide-budgets .yr, #slide-budgets .ser, #slide-budgets .col-bg { transition: none; }
}
`,
    create(ctx) {
      const { d3, charts, kit: K } = ctx, C = charts.colors, mb = A.mb;
      const D = ctx.data.budgets, M = D.meta, H = D.highlights;

      ctx.root.innerHTML = `
    <img class="leaf duo-leaf-bl" src="${K.asset('img/leaf.webp')}" alt="" aria-hidden="true" draggable="false" data-anim="drop" data-delay="250" data-dur="900" data-loop="sway">
    <img class="leaf duo-leaf-r" src="${K.asset('img/leaf.webp')}" alt="" aria-hidden="true" draggable="false" data-anim="drop" data-delay="400" data-dur="900" data-loop="sway">
    <div class="chart-zone duo-chart-zone"></div>
    <div class="tx title ts-slide-title-2 duo-title" role="heading" aria-level="2" data-anim="rise" data-delay="500" data-dur="800"><p>En 2024, la facture thé + sucre (13,9 milliards MRU) vaut 2,5 fois le budget de la Santé</p></div>
    <p class="hint" data-anim="fade" data-delay="3600" data-to="2">Survolez une année pour comparer les budgets&nbsp;; cliquez sur la légende pour isoler une série.</p>
`;

      /* ── Repère : origine = coin haut-gauche de l'image Canva (305,38 · 203,1) ; tracé = spec §5 ── */
      const W = 1373.67, H_ = 744.36;
      const X0 = 389.2 - 305.38, X1 = 1672.2 - 305.38, YT = 209.9 - 203.1, YB = 902.2 - 203.1;
      const xs = d3.scaleLinear().domain(M.axes.x.domain).range([X0, X1]);   // u (0…4 = années, ± 0,3 = barres) → x
      const ys = d3.scaleLinear().domain(M.axes.y.domain).range([YB, YT]);   // milliards de MRU → y
      const BAR_W = xs(0.2) - xs(0), BAND = xs(1) - xs(0);                  // 50,3 px ; 251,6 px par année
      const rows = D.rows.map((r, idx) => Object.assign({ idx }, r));
      const N = rows.length;
      const byYear = new Map(rows.map(r => [r.year, r]));
      const SER = D.series;                                                 // bill, education, health, agriculture (+ couleurs, styles)
      const serBy = new Map(SER.map(s => [s.id, s]));
      const OFFSET = M.axes.x.bar_centers;                                  // −0,3 −0,1 +0,1 +0,3 : facture, Éducation, Santé, Agriculture
      const centerOf = (r, id) => r.idx + OFFSET[M.bar_order.indexOf(id)];  // centre de la barre en unités d'axe
      const barX = (r, id) => xs(centerOf(r, id) - 0.1);                    // bord gauche
      const value = (r, id) => (id === 'bill' ? r.bill.total_value : r[id].value);
      const label = (r, id) => (id === 'bill' ? r.bill.total_label : r[id].label);   // texte EXACT de la figure (« 10,6 », « 5,0 »), jamais recalculé

      const c = charts.svg(ctx.root.querySelector('.duo-chart-zone'), {
        w: W, h: H_, margin: { top: 0, right: 0, bottom: 0, left: 0 },
        label: 'Facture thé + sucre importée et budgets de l’Éducation nationale, de la Santé et de l’Agriculture, 2021–2025 : en 2024, la facture vaut ' + fr(H.ratio_health, 1) + ' fois le budget de la Santé'
      });
      c.svg.attr('role', 'group').attr('class', 'chart');
      const g = c.g;
      const txt = (parent, o) => parent.append('text').attr('x', o.x).attr('y', o.y).attr('dy', o.dy || null).attr('text-anchor', o.anchor || 'start')
        .attr('font-size', o.size).attr('font-weight', o.weight || 400).attr('fill', o.color).text(o.text);

      /* ── 1. Cadre : grille, axes, graduations (apparaissent à l'entrée) ── */
      const frame = g.append('g').attr('class', 'frame');
      const gridVals = M.axes.y.ticks.filter(v => v > 0);
      const grid = frame.append('g').attr('class', 'grid').attr('aria-hidden', 'true').selectAll('line').data(gridVals).join('line')
        .attr('x1', X0).attr('x2', X0).attr('y1', v => ys(v)).attr('y2', v => ys(v)).attr('stroke', C.grid).attr('stroke-width', 1.6);
      const axisB = frame.append('line').attr('x1', X0).attr('x2', X0).attr('y1', YB).attr('y2', YB).attr('stroke', C.axis).attr('stroke-width', 1.8);
      const axisL = frame.append('line').attr('x1', X0).attr('x2', X0).attr('y1', YB).attr('y2', YB).attr('stroke', C.axis).attr('stroke-width', 1.8);
      const ticks = frame.append('g').attr('class', 'ticks').attr('aria-hidden', 'true');
      M.axes.y.ticks.forEach(v => txt(ticks, { x: X0 - 13.6, y: ys(v), dy: '.35em', anchor: 'end', size: 26, color: C.text, text: fr(v, 0) }).attr('data-tick', v));
      M.axes.x.tick_labels.forEach(t => txt(ticks, { x: xs(M.years.indexOf(t.year)), y: YB + 34, anchor: 'middle', size: 26, color: C.text, text: t.text }).attr('data-year', t.year));
      txt(ticks, { x: 0, y: 0, anchor: 'middle', size: 27, color: C.text, text: M.axes.y.label }).attr('transform', 'translate(26,' + ((YT + YB) / 2) + ') rotate(-90)');
      const frameTexts = ticks.selectAll('text');

      /* ── 2. Une colonne par année : fond, puis une « série » par barre (facture = thé + sucre empilés, + étiquette de valeur) ── */
      const yr = g.append('g').attr('class', 'years').selectAll('g').data(rows).join('g').attr('class', 'yr').attr('data-year', d => d.year);
      yr.append('rect').attr('class', 'col-bg').attr('x', d => xs(d.idx - 0.46)).attr('width', xs(0.92) - xs(0)).attr('y', YT).attr('height', YB - YT).attr('rx', 14);
      const ser = {};                                                        // id → groupes <g class="ser"> (un par année)
      SER.forEach(s => { ser[s.id] = yr.append('g').attr('class', 'ser').attr('data-ser', s.id); });
      const bar = (sel, series, fill, valueOf) => sel.append('rect').attr('class', 'bar').attr('data-series', series).attr('data-year', d => d.year)
        .attr('data-value', d => valueOf(d).toFixed(2)).attr('fill', fill);
      const teaR = bar(ser.bill, 'tea', C.tea, d => d.bill.tea_value);
      const sugarR = bar(ser.bill, 'sugar', SER[0].color, d => d.bill.sugar_value);
      const rects = { bill: [teaR, sugarR] };
      ['education', 'health', 'agriculture'].forEach(id => { rects[id] = [bar(ser[id], id, serBy.get(id).color, d => d[id].value)]; });
      const vals = {};
      SER.forEach(s => {
        const size = s.id === 'bill' ? 26 : 24;
        vals[s.id] = ser[s.id].append('text').attr('class', 'val').attr('data-series', s.id).attr('data-year', d => d.year).attr('data-label', d => label(d, s.id))
          .attr('x', d => xs(centerOf(d, s.id))).attr('text-anchor', 'middle').attr('font-size', size).attr('font-weight', s.value_bold ? 700 : 400)
          .attr('fill', s.value_color).style('opacity', 0).text(d => label(d, s.id));
      });
      // état caché (pas de flash avant l'entrée) : barres de hauteur nulle posées sur l'axe, étiquettes invisibles
      function place(id, on) {
        const rs = rects[id];
        if (id === 'bill') {
          rs[0].attr('x', d => barX(d, id)).attr('width', BAR_W).attr('y', d => (on ? ys(d.bill.tea_value) : YB)).attr('height', d => (on ? YB - ys(d.bill.tea_value) : 0));
          rs[1].attr('x', d => barX(d, id)).attr('width', BAR_W).attr('y', d => (on ? ys(d.bill.total_value) : ys(d.bill.tea_value))).attr('height', d => (on ? ys(d.bill.tea_value) - ys(d.bill.total_value) : 0));
        } else {
          rs[0].attr('x', d => barX(d, id)).attr('width', BAR_W).attr('y', d => (on ? ys(value(d, id)) : YB)).attr('height', d => (on ? YB - ys(value(d, id)) : 0));
        }
        vals[id].attr('y', d => ys((on ? value(d, id) : 0) + 0.25));
      }
      SER.forEach(s => place(s.id, false));

      /* ── 3. Zones sensibles : une par année, AU-DESSUS des barres (survol, clavier, verrou) ── */
      const hits = g.append('g').attr('class', 'hits').selectAll('rect').data(rows).join('rect').attr('class', 'hit').attr('role', 'button')
        .attr('data-year', d => d.year).attr('x', d => xs(d.idx - 0.5)).attr('width', BAND).attr('y', YT).attr('height', YB - YT);

      /* ── 4. Légende directe cliquable (la position de chaque carré vient de la largeur MESURÉE du libellé précédent) ── */
      const SQ = 21.5, LEG_Y = ys(16.4), LEG_GAP = 28;
      const FALLBACK_W = { bill: 338.5, education: 323, health: 158, agriculture: 229.9 };   // largeurs Work Sans 24 px mesurées (spec §9, piège 6)
      const legWrap = g.append('g').attr('class', 'legend').selectAll('g').data(SER).join('g').attr('class', 'ser legw').attr('data-ser', d => d.id);
      const legIn = legWrap.append('g').attr('class', 'legin').style('opacity', 0);
      const legBtn = legIn.append('g').attr('class', 'leg').attr('role', 'button').attr('tabindex', -1).attr('data-series', d => d.id)
        .attr('aria-label', d => 'Isoler la série « ' + d.label + ' »');
      legBtn.append('rect').attr('class', 'leg-hit').attr('x', -8).attr('y', LEG_Y - 20).attr('height', 40).attr('rx', 8).attr('fill', 'transparent');
      legBtn.append('rect').attr('class', 'swatch').attr('x', 0).attr('y', LEG_Y - SQ / 2).attr('width', SQ).attr('height', SQ).attr('fill', d => d.color);
      const legText = legBtn.append('text').attr('x', SQ + 8).attr('y', LEG_Y).attr('dy', '.35em').attr('font-size', 24)
        .attr('font-weight', d => (d.legend_bold ? 700 : 400)).attr('fill', d => d.legend_color).text(d => d.label);
      // note « dont thé (bas de la barre, vert foncé) » : sous la légende, rattachée à la facture
      legWrap.filter(d => d.id === 'bill').select('.legin').append('text').attr('class', 'leg-note').attr('x', xs(-0.45)).attr('y', ys(15.2)).attr('font-size', 24)
        .attr('fill', C.tea).text(M.legend_note);
      function layoutLegend() {
        let x = xs(-0.45) - SQ / 2;                                          // le centre du 1er carré est en u = −0,45
        legWrap.each(function (d) {
          const w = (legText.filter(t => t.id === d.id).node().getComputedTextLength() || FALLBACK_W[d.id]);
          d3.select(this).attr('transform', 'translate(' + x + ',0)');
          d3.select(this).select('.leg-hit').attr('width', SQ + 8 + w + 16);
          if (d.id === 'bill') d3.select(this).select('.leg-note').attr('transform', 'translate(' + (-x) + ',0)');   // la note reste ancrée à u = −0,45
          x += SQ + 8 + w + LEG_GAP;
        });
      }
      layoutLegend();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(layoutLegend);   // largeurs définitives une fois Work Sans chargée

      /* ── 5. Accolade « × r » entre le sommet de la facture et celui de la Santé (étape 2 : 2024 ; au survol : l'année survolée) ── */
      const brk = g.append('g').attr('class', 'brk').attr('aria-hidden', 'true').style('opacity', 0).style('pointer-events', 'none');
      const brkRef = brk.append('path').attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 2.5).attr('stroke-dasharray', '3 8').attr('stroke-linecap', 'round');
      const brkArrow = brk.append('path').attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 3.5).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
      const brkLabel = brk.append('text').attr('class', 'brk-label').attr('font-size', 40).attr('font-weight', 700).attr('fill', C.accent);
      const ratioText = r => TIMES + fr(r.ratio.health, 1);                  // rapport PUBLIÉ (jamais recalculé : 13,94 ÷ 5,69 donnerait 2,4)
      function bracketGeom(r) {
        const xr = barX(r, 'bill') + BAR_W, xc = barX(r, 'health') + BAR_W / 2;   // bord droit de la facture → milieu de la barre Santé
        const yF = ys(r.bill.total_value), yS = ys(r.health.value + 0.25) - 28;   // la flèche s'arrête AU-DESSUS de l'étiquette de la Santé
        return {
          ref: 'M' + xr + ',' + yF + ' H' + xc,
          arrow: 'M' + xc + ',' + yF + ' V' + yS + ' M' + (xc - 11) + ',' + (yS - 17) + ' L' + xc + ',' + yS + ' L' + (xc + 11) + ',' + (yS - 17),
          lx: xc + 20, ly: (yF + yS) / 2 + 16
        };
      }
      let brkShown = false;                                                   // l'accolade est-elle visible ? (mémoire de l'AFFICHAGE, comme une couche)
      function setBracket(year, animate, count) {
        if (year === null) {
          if (brkShown) mb.move(brk, { style: { opacity: 0 } }, { animate, dur: 300 });
          brkShown = false; return;
        }
        const r = byYear.get(year), geo = bracketGeom(r), first = !brkShown;
        brkShown = true;
        // 1re apparition : la géométrie est posée d'un coup puis l'accolade se trace ; ensuite elle glisse d'une année à l'autre
        mb.move(brkRef, { attr: { d: geo.ref } }, { animate: animate && !first, dur: 350, ease: 'inOut' });
        mb.move(brkArrow, { attr: { d: geo.arrow } }, { animate: animate && !first, dur: 350, ease: 'inOut' });
        mb.move(brkLabel, { attr: { x: geo.lx, y: geo.ly } }, { animate: animate && !first, dur: 350, ease: 'inOut' });
        brkArrow.attr('stroke-dasharray', null).attr('stroke-dashoffset', null);
        if (first && animate && !ctx.reduced) {
          const len = brkArrow.node().getTotalLength();
          brkArrow.attr('stroke-dasharray', len + ' ' + len).attr('stroke-dashoffset', len);
          brkArrow.transition().duration(A.anim.ms(500)).ease(A.anim.jsEase('out')).attr('stroke-dashoffset', 0)
            .on('end', function () { d3.select(this).attr('stroke-dasharray', null).attr('stroke-dashoffset', null); });
        }
        mb.move(brk, { style: { opacity: 1 } }, { animate, dur: 300 });
        const to = ratioText(r);
        if (count && first) mb.move(brkLabel, {}, { animate, dur: 800, delay: 250, count: () => ({ from: 1, to: r.ratio.health, fmt: v => TIMES + fr(v, 1), end: to }) });
        else brkLabel.text(to);
      }

      /* ── 6. Couches d'état : une par série (idempotent, réversible) ── */
      const legOf = id => legIn.filter(d => d.id === id);
      const legBtnOf = id => legBtn.filter(d => d.id === id);
      const L_ = {
        // cadre : grille et axes se tracent, graduations en fondu (entrée seulement)
        frame: mb.layer((on, animate, o) => {
          const base = o.entry ? 800 : 0;
          mb.move(grid, { attr: { x2: on ? X1 : X0 } }, { animate, dur: 800, delay: (d, i) => base + i * 60 });
          mb.move(axisB, { attr: { x2: on ? X1 : X0 } }, { animate, dur: 900, delay: base });
          mb.move(axisL, { attr: { y2: on ? YT : YB } }, { animate, dur: 900, delay: base });
          mb.move(frameTexts, { style: { opacity: on ? 1 : 0 } }, { animate, dur: 600, delay: base + 250 });
        }),
        // étape 0 : la facture. Le thé pousse, le sucre se pose dessus, le total compte jusqu'à son étiquette
        bill: mb.layer((on, animate, o) => {
          const base = o.entry ? 1300 : 0, each = 120;
          mb.move(teaR, { attr: { y: d => (on ? ys(d.bill.tea_value) : YB), height: d => (on ? YB - ys(d.bill.tea_value) : 0) } },
            { animate, dur: 450, delay: d => (on ? base + d.idx * each : 300 + (N - 1 - d.idx) * 50) });
          mb.move(sugarR, { attr: { y: d => (on ? ys(d.bill.total_value) : ys(d.bill.tea_value)), height: d => (on ? ys(d.bill.tea_value) - ys(d.bill.total_value) : 0) } },
            { animate, dur: 700, delay: d => (on ? base + d.idx * each + 250 : (N - 1 - d.idx) * 50) });
          mb.move(vals.bill, { attr: { y: d => ys((on ? d.bill.total_value : 0) + 0.25) }, style: { opacity: on ? 1 : 0 } },
            Object.assign({ animate, dur: 700, delay: d => (on ? base + d.idx * each + 250 : (N - 1 - d.idx) * 50) },
              on ? { count: d => ({ from: 0, to: d.bill.total_value, fmt: v => fr(v, 1), end: d.bill.total_label }) } : {}));
          mb.move(legOf('bill'), { attr: { transform: on ? 'translate(0,0)' : 'translate(0,-14)' }, style: { opacity: on ? 1 : 0 } }, { animate, dur: 600, delay: on ? base + 400 : 0 });
          legBtnOf('bill').attr('tabindex', on ? 0 : -1);
        }),
        // étapes 1 à 3 : une série de budget qui pousse depuis l'axe (barres décalées de 80 ms, étiquette portée par le sommet)
        education: budgetLayer('education'),
        health: budgetLayer('health'),
        agriculture: budgetLayer('agriculture')
      };
      function budgetLayer(id) {
        return mb.layer((on, animate) => {
          mb.move(rects[id][0], { attr: { y: d => (on ? ys(d[id].value) : YB), height: d => (on ? YB - ys(d[id].value) : 0) } },
            { animate, dur: 600, delay: d => (on ? d.idx * 80 : (N - 1 - d.idx) * 40) });
          mb.move(vals[id], { attr: { y: d => ys((on ? d[id].value : 0) + 0.25) }, style: { opacity: on ? 1 : 0 } },
            { animate, dur: 600, delay: d => (on ? d.idx * 80 : (N - 1 - d.idx) * 40) });
          mb.move(legOf(id), { attr: { transform: on ? 'translate(0,0)' : 'translate(0,-14)' }, style: { opacity: on ? 1 : 0 } }, { animate, dur: 500, delay: on ? 250 : 0 });
          legBtnOf(id).attr('tabindex', on ? 0 : -1);
        });
      }
      const STEP_OF = { bill: 0, education: 1, health: 2, agriculture: 3 };

      /* ── 7. Info-bulles, survol, verrou, clavier (année), légende cliquable ── */
      const tip = ctx.tooltip;
      let cur = 0;                                                            // étape affichée (séries visibles, focus 2024)
      let renderOpts = null;                                                  // options du render en cours (animation de l'accolade)
      const fr2 = v => fr(v, 2);
      const caps = s => s.charAt(0).toUpperCase() + s.slice(1);
      function tipHtml(year) {
        const r = byYear.get(year), prov = r.provisional;
        const row = (id, html, small) => '<div class="tr"><i class="sw" style="background:' + serBy.get(id).color + '"></i><span>' + html + (small ? '<small>' + small + '</small>' : '') + '</span></div>';
        const ratioLine = id => {
          if (r.ratio_exact[id] < 1) return 'facture ≈ budget (' + TIMES + fr(r.ratio_exact[id], 2) + ') : le budget est légèrement au-dessus';
          return 'facture ÷ budget : ' + TIMES + fr(r.ratio[id], 1);
        };
        let html = '<div class="head"><b>' + year + (prov ? '*' : '') + '</b>' + (prov ? ' — provisoire' : '') + '</div>';
        html += row('bill', 'Facture thé + sucre : <b>' + fr2(r.bill.total_value) + '</b>&nbsp;milliards de MRU', 'dont thé ' + fr2(r.bill.tea_value) + ' · sucre ' + fr2(r.bill.sugar_value));
        ['education', 'health', 'agriculture'].forEach(id => {
          if (cur >= STEP_OF[id]) html += row(id, caps(serBy.get(id).label) + ' : <b>' + fr2(r[id].value) + '</b>&nbsp;milliards de MRU', ratioLine(id));
        });
        return html;
      }
      const plain = html => { const t = document.createElement('div'); t.innerHTML = html; return t.textContent.replace(/\s+/g, ' ').trim(); };
      const cols = mb.columns({
        hits, tip,
        html: tipHtml,
        label: (year, locked) => plain(tipHtml(year)) + (locked ? ' (année verrouillée)' : ''),
        paint: (active, st) => {
          // année mise en avant : survolée / focalisée, sinon verrouillée, sinon (étape 2 seulement) 2024 = le message du titre
          const fy = active !== null ? active : (cur === 2 ? H.year : null);
          c.svg.classed('has-focus', fy !== null);
          yr.classed('is-focus', d => d.year === fy).classed('is-hover', d => d.year === st.hover).classed('is-locked', d => d.year === st.locked);
          // accolade : seulement quand la Santé est affichée (étape ≥ 2)
          setBracket(cur >= 2 ? fy : null, renderOpts ? renderOpts.animate : true, !!(renderOpts && renderOpts.count));
        }
      });
      const iso = mb.isolate(legBtn, c.svg);
      const LEG_TIP = { bill: 'facture thé + sucre importés (valeur déclarée UN Comtrade × taux de change annuel)', education: 'budget voté (loi de finances initiale), total du titre', health: 'budget voté (loi de finances initiale), total du titre', agriculture: 'budget voté ; en 2021 : « Développement rural »' };
      legBtn.on('pointerenter.tip', (e, d) => { const p = K.stagePoint(e); tip.show('<div class="head"><b>' + caps(d.label) + '</b></div><div class="tr" style="grid-template-columns:1fr"><span>' + LEG_TIP[d.id] + '.<small>Cliquez pour isoler cette série.</small></span></div>', p.x, p.y); })
        .on('pointermove.tip', e => { const p = K.stagePoint(e); tip.move(p.x, p.y); })
        .on('pointerleave.tip', () => { tip.hide(); cols.refresh(); });

      /* ── 8. Rendu d'un état : idempotent, sans mémoire de l'état précédent (seules les couches savent ce qui est affiché) ── */
      function render(i, animate, o) {
        cur = i;
        L_.frame.set(true, animate, o);
        Object.keys(STEP_OF).forEach(id => L_[id].set(i >= STEP_OF[id], animate, o));
        renderOpts = { animate, count: animate && i === 2 };
        cols.refresh();                                                       // repeint focus, accolade et info-bulle
        renderOpts = null;
      }
      const reset = () => {
        tip.hide(); cols.reset(); iso.reset(); cur = 0;
        Object.keys(L_).forEach(k => L_[k].force(false, false, {}));
        brkShown = false; brk.style('opacity', 0);
      };
      reset();                                                                // DOM de départ = tout caché (aucun flash)

      return {
        // enter() est rappelée à CHAQUE entrée (retours compris) : on repart de zéro puis on joue l'état 0
        enter(opts) { reset(); render(0, !!opts.animate, { entry: true }); },
        step(i, opts) { render(i, !!opts.animate, {}); },
        leave() { tip.hide(); c.svg.selectAll('*').interrupt(); },
        final() { render(3, false, {}); },
        destroy() { cols.destroy(); iso.destroy(); }
      };
    }
  });
})();
