/* ATAY — slide « miroir » — Canva 19
 * La Chine déclare 3 fois plus de thé vendu que la Mauritanie n'en déclare acheté.
 *
 * Mise en page : celle du squelette Canva (feuilles, titre, boîte du graphique), validée contre canva_slide19_export.pdf.
 * Graphique : haltères par année, dessinés en D3 à la place de l'image d'origine. Données : data/miroir.js (ATAY.data.miroir) ;
 * spécification : tools/reference/chart_specs/miroir.md. Positions = celles du PNG de Canva (formules de meta.canvaPlotBox).
 *
 * Étapes (steps: 2) :
 *   0  les points VERTS (déclaré par la Mauritanie) poussent, de gauche à droite ;
 *   1  les points ORANGE (déclaré par les exportateurs) arrivent depuis le haut, les barres grises de l'écart se tendent ;
 *   2  mise en évidence de 2025* (85 contre 23) et du texte « Écart moyen 2015–2025 : valeur × 3,2 » (le « 3,2 » compte depuis 1,0).
 * L'état 2 = la figure d'origine (+ un halo discret sur 2025*) : c'est celui de l'impression et des vignettes.
 *
 * Interactions : survol d'une année = info-bulle (déclaré par la Mauritanie, par les exportateurs, rapport) ; clic = verrouille
 * l'année ; ← / → d'une année à l'autre, Entrée = verrou ; clic sur un libellé de série = isole la série ; survol de l'annotation
 * « valeur × 3,2 » = barres grises épaissies + rapport annuel et cumuls. */
(function () {
  'use strict';
  const A = (window.ATAY = window.ATAY || {});
  const D0 = A.data && A.data.miroir;
  const kit = A.kit;
  const fr = kit.fr, TIMES = kit.TIMES + kit.NBSP;                 // « × » + espace insécable
  const musd = v => kit.val(v, 1, 'M USD');                         // « 19,5 M USD »
  const musd0 = v => kit.val(v, 0, 'M USD');                        // « 725 M USD » (cumuls arrondis à l'entier, comme resultats.json)

  /* « À votre avis ? » : la réponse est le chiffre du titre (3 fois ≈ × 3,2) ; les explications viennent de data/miroir.js. */
  const predict = D0 ? (function (S) {
    const yearOf = y => y + (D0.meta.provisional_year === y ? '*' : '');
    return {
      prompt: 'À votre avis, combien de fois plus de valeur les exportateurs déclarent-ils avoir vendue à la Mauritanie que celle qu’elle déclare avoir achetée&nbsp;?',
      options: [
        { t: TIMES + '1 (les deux déclarations concordent)', ok: false,
          why: 'Non&nbsp;: sur 2015–2025, la Mauritanie déclare ' + musd0(S.cumulative_declared_musd) + ' d’importations de thé, ses exportateurs ' + musd0(S.cumulative_mirror_musd) + '. Seules les tonnes concordent à peu près.' },
        { t: TIMES + fr(1.5, 1), ok: false,
          why: 'Trop bas&nbsp;: même l’année la plus basse (' + yearOf(S.ratio_min_year) + ') donne ' + TIMES + fr(S.ratio_min, 1) + '.' },
        { t: TIMES + fr(S.ratio_mean_2015_2025, 1), ok: true,
          why: 'Oui&nbsp;: en moyenne ' + TIMES + fr(S.ratio_mean_2015_2025, 1) + ' sur 2015–2025 (de ' + TIMES + fr(S.ratio_min, 1) + ' en ' + yearOf(S.ratio_min_year) + ' à ' + TIMES + fr(S.ratio_max, 1) + ' en ' + yearOf(S.ratio_max_year) + '), soit les «&nbsp;3 fois&nbsp;» du titre.' },
        { t: TIMES + '10', ok: false,
          why: 'Beaucoup trop haut&nbsp;: le rapport annuel ne dépasse jamais ' + TIMES + fr(S.ratio_max, 1) + '.' }
      ],
      after: 'Les tonnes concordent à peu près des deux côtés&nbsp;: c’est la valeur qui diverge. Écart cumulé 2015–2025&nbsp;: ' + musd0(S.cumulative_gap_musd) + '.'
    };
  })(D0.summary) : null;

  A.defineSlide({
    id: 'miroir',
    title: "La Chine déclare 3 fois plus de thé vendu que la Mauritanie n'en déclare acheté",
    short: 'Miroir',
    steps: 2,
    transition: 'slide',
    duration: 40,
    predict,
    css: `
#slide-miroir .duo-chart-zone { left:290.04px; top:204.64px; width:1373.67px; height:744.36px; z-index:30; }
#slide-miroir .duo-title { left:224.6px; top:31.16px; width:1523.8px; margin-top:-2.56px; }
#slide-miroir .hint { position:absolute; left:396px; top:984px; margin:0; font:500 24px/1.3 var(--font-text); color:var(--text-soft); }

/* — Interactions : estompage, année verrouillée, point survolé, barres épaissies — */
#slide-miroir .yr, #slide-miroir .ser { transition: opacity .28s var(--ease-out); }
#slide-miroir .chart.has-active .yr:not(.is-active) { opacity: .45; }
#slide-miroir .chart[data-iso="mirror"] .ser[data-ser="declared"],
#slide-miroir .chart[data-iso="declared"] .ser[data-ser="mirror"] { opacity: .25; }
#slide-miroir .col-bg { fill: rgba(100,139,51,.09); opacity: 0; transition: opacity .2s; }
#slide-miroir .yr.is-active .col-bg { opacity: 1; }
#slide-miroir .yr.is-locked .col-bg { fill: rgba(100,139,51,.17); stroke: #648B33; stroke-width: 3; opacity: 1; }
#slide-miroir .dot { transform-box: fill-box; transform-origin: center; transition: scale .2s var(--ease-spring); }
#slide-miroir .yr.is-active .dot { scale: 1.12; }
#slide-miroir .gap { transition: stroke-width .25s var(--ease-out); }
#slide-miroir .chart.is-annot .gap { stroke-width: 18px; }
#slide-miroir .hit { fill: transparent; cursor: pointer; outline-offset: -4px; }
#slide-miroir .lbl, #slide-miroir .annot { cursor: pointer; }
#slide-miroir .lbl:focus-visible, #slide-miroir .annot:focus-visible { outline: 3px solid var(--olive); outline-offset: 3px; }
#slide-miroir :is(.hit, .lbl, .annot):not(:focus-visible) { outline: none; }   /* pas d'anneau « auto » du navigateur après un clic souris */

/* — Info-bulle de la slide — */
#slide-miroir .atay-tip { max-width: 660px; }
#slide-miroir .atay-tip .tr { display: grid; grid-template-columns: 20px 1fr; column-gap: 12px; margin-top: 8px; }
#slide-miroir .atay-tip .sw { width: 18px; height: 18px; margin-top: 7px; border-radius: 50%; }
#slide-miroir .atay-tip .sw-d { background: #086536; }
#slide-miroir .atay-tip .sw-m { background: #B9782D; }
#slide-miroir .atay-tip .sw-g { background: #DEDACB; border-radius: 3px; }
#slide-miroir .atay-tip small { display: block; font-size: 22px; line-height: 1.3; color: var(--text-soft); }
#slide-miroir .atay-tip .head small { display: inline; }
@media (prefers-reduced-motion: reduce) {
  #slide-miroir .yr, #slide-miroir .ser, #slide-miroir .col-bg, #slide-miroir .dot, #slide-miroir .gap { transition: none; }
}
`,
    create(ctx) {
      const { d3, charts, kit: K } = ctx, C = charts.colors, mb = A.mb;
      const D = ctx.data.miroir, S = D.summary, M = D.meta;
      const L = D.labels;

      ctx.root.innerHTML = `
    <img class="leaf duo-leaf-bl" src="${K.asset('img/leaf.webp')}" alt="" aria-hidden="true" draggable="false" data-anim="drop" data-delay="250" data-dur="900" data-loop="sway">
    <img class="leaf duo-leaf-r" src="${K.asset('img/leaf.webp')}" alt="" aria-hidden="true" draggable="false" data-anim="drop" data-delay="400" data-dur="900" data-loop="sway">
    <div class="chart-zone duo-chart-zone"></div>
    <div class="tx title ts-slide-title-2 duo-title" role="heading" aria-level="2" data-anim="rise" data-delay="500" data-dur="800"><p>La Chine déclare 3 fois plus de thé vendu que la Mauritanie n'en déclare acheté</p></div>
    <p class="hint" data-anim="fade" data-delay="3800" data-to="1">Survolez une année pour lire les deux déclarations&nbsp;; cliquez pour la verrouiller.</p>
`;

      /* ── Repère : coordonnées de la boîte du graphique (origine = coin haut-gauche de l'image Canva) ── */
      const BOX = M.canvaChartBox, PLOT = M.canvaPlotBox;
      const X0 = PLOT.x0 - BOX.x, X1 = PLOT.x1 - BOX.x, YT = PLOT.yTop - BOX.y, YB = PLOT.yBottom - BOX.y;
      const x = d3.scaleLinear().domain(M.axes.x.domain).range([X0, X1]);     // année → x du CENTRE de la colonne
      const y = d3.scaleLinear().domain(M.axes.y.domain).range([YB, YT]);     // M USD → y
      const R = 11.9;                                                         // rayon d'un point (Ø 23,8 px = 90 pt² + contour)
      const BAR_W = 13.6;                                                     // barre grise : 6 pt
      const COL_W = x(2016) - x(2015);                                        // largeur d'une colonne d'année (91,5 px)
      const rows = D.rows.map((r, idx) => Object.assign({ idx }, r));
      const last = rows[rows.length - 1];
      const byYear = new Map(rows.map(r => [r.year, r]));
      const tickText = new Map(M.axes.x.tick_labels.map(t => [t.year, t.text]));

      const c = charts.svg(ctx.root.querySelector('.duo-chart-zone'), {
        w: BOX.w, h: BOX.h, margin: { top: 0, right: 0, bottom: 0, left: 0 },
        label: 'Valeur du thé déclarée par la Mauritanie et par ses exportateurs, 2015–2025 : en moyenne ' + fr(S.ratio_mean_2015_2025, 1) + ' fois plus côté exportateurs'
      });
      c.svg.attr('role', 'group').attr('class', 'chart');                     // « group » : les marques interactives restent accessibles
      const g = c.g;
      const txt = (parent, o) => parent.append('text').attr('x', o.x).attr('y', o.y).attr('dy', o.dy || null).attr('text-anchor', o.anchor || 'start')
        .attr('font-size', o.size).attr('font-weight', o.weight || 400).attr('fill', o.color).text(o.text);

      /* ── 1. Cadre : grille, axes, graduations (apparaissent à l'entrée) ── */
      const frame = g.append('g').attr('class', 'frame');
      const gridVals = M.axes.y.ticks.filter(v => v > 0);                      // 0 est confondu avec l'axe du bas
      const grid = frame.append('g').attr('class', 'grid').attr('aria-hidden', 'true').selectAll('line').data(gridVals).join('line')
        .attr('x1', X0).attr('x2', X0).attr('y1', v => y(v)).attr('y2', v => y(v)).attr('stroke', C.grid).attr('stroke-width', 1.6);
      const axisB = frame.append('line').attr('x1', X0).attr('x2', X0).attr('y1', YB).attr('y2', YB).attr('stroke', C.axis).attr('stroke-width', 1.8);
      const axisL = frame.append('line').attr('x1', X0).attr('x2', X0).attr('y1', YB).attr('y2', YB).attr('stroke', C.axis).attr('stroke-width', 1.8);
      const ticks = frame.append('g').attr('class', 'ticks').attr('aria-hidden', 'true');
      M.axes.y.ticks.forEach(v => txt(ticks, { x: X0 - 13.7, y: y(v), dy: '.35em', anchor: 'end', size: 26, color: C.text, text: fr(v, 0) }).attr('data-tick', v));
      M.axes.x.tick_labels.forEach(t => txt(ticks, { x: x(t.year), y: YB + 33, anchor: 'middle', size: 26, color: C.text, text: t.text }).attr('data-year', t.year));
      txt(ticks, { x: 0, y: 0, anchor: 'middle', size: 27, color: C.text, text: L.y_axis }).attr('transform', 'translate(27.5,' + ((YT + YB) / 2) + ') rotate(-90)');
      const frameTexts = ticks.selectAll('text');

      /* ── 2. Une colonne par année : fond, barre grise (écart), point orange, point vert, étiquettes de valeur ── */
      const yr = g.append('g').attr('class', 'years').selectAll('g').data(rows).join('g').attr('class', 'yr').attr('data-year', d => d.year);
      yr.append('rect').attr('class', 'col-bg').attr('x', d => x(d.year) - COL_W / 2 + 3).attr('width', COL_W - 6).attr('y', YT).attr('height', YB - YT).attr('rx', 14);
      const gaps = yr.append('line').attr('class', 'gap').attr('data-series', 'gap').attr('data-value', d => d.gap_musd.toFixed(6))
        .attr('x1', d => x(d.year)).attr('x2', d => x(d.year)).attr('y1', d => y(d.declared_musd)).attr('y2', d => y(d.declared_musd))
        .attr('stroke', C.grid).attr('stroke-width', BAR_W);                   // extrémités plates (linecap butt) : comme la figure
      const serM = yr.append('g').attr('class', 'ser').attr('data-ser', 'mirror');
      const serD = yr.append('g').attr('class', 'ser').attr('data-ser', 'declared');
      const dotsM = serM.append('circle').attr('class', 'dot').attr('data-series', 'mirror').attr('data-year', d => d.year)
        .attr('data-value', d => d.mirror_musd.toFixed(6)).attr('cx', d => x(d.year)).attr('cy', YT).attr('r', R).attr('fill', C.accent).style('opacity', 0);
      const dotsD = serD.append('circle').attr('class', 'dot').attr('data-series', 'declared').attr('data-year', d => d.year)
        .attr('data-value', d => d.declared_musd.toFixed(6)).attr('cx', d => x(d.year)).attr('cy', d => y(d.declared_musd)).attr('r', 0).attr('fill', C.tea);
      // étiquettes de valeur : 2015, 2020, 2025 seulement ; orange AU-DESSUS du point orange (valeur + 4), vert AU-DESSOUS du point vert (valeur − 7)
      const valsM = serM.filter(d => d.mirror_label !== null).append('text').attr('class', 'val').attr('data-series', 'mirror').attr('data-year', d => d.year)
        .attr('data-label', d => d.mirror_label).attr('x', d => x(d.year)).attr('y', d => y(d.mirror_musd + 4)).attr('text-anchor', 'middle')
        .attr('font-size', 24).attr('fill', C.accent).style('opacity', 0).attr('transform', 'translate(0,-16)').text(d => d.mirror_label);
      const valsD = serD.filter(d => d.declared_label !== null).append('text').attr('class', 'val').attr('data-series', 'declared').attr('data-year', d => d.year)
        .attr('data-label', d => d.declared_label).attr('x', d => x(d.year)).attr('y', d => y(d.declared_musd - 7)).attr('text-anchor', 'middle')
        .attr('font-size', 24).attr('fill', C.tea).style('opacity', 0).attr('transform', 'translate(0,16)').text(d => d.declared_label);
      // halo de la mise en évidence (étape 2) autour des deux points de 2025*
      const rings = yr.filter(d => d.year === last.year).selectAll('g.ser').append('circle').attr('class', 'ring').attr('aria-hidden', 'true')
        .attr('cx', x(last.year)).attr('cy', function () { return y(this.parentNode.dataset.ser === 'mirror' ? last.mirror_musd : last.declared_musd); })
        .attr('r', R + 30).attr('fill', 'none').attr('stroke', function () { return this.parentNode.dataset.ser === 'mirror' ? C.accent : C.tea; })
        .attr('stroke-width', 2.5).style('opacity', 0);
      const valsLast = g.selectAll('text.val').filter(d => d.year === last.year);

      /* ── 3. Zones sensibles : une par année, AU-DESSUS des marques (survol, clavier, verrou) ── */
      const hits = g.append('g').attr('class', 'hits').selectAll('rect').data(rows).join('rect').attr('class', 'hit').attr('role', 'button')
        .attr('data-year', d => d.year).attr('x', d => x(d.year) - COL_W / 2).attr('width', COL_W).attr('y', YT).attr('height', YB - YT);

      /* ── 4. Libellés directs des séries (cliquables : isolent la série) ── */
      const lblData = [
        { id: 'mirror', lines: L.series_mirror.split('\n'), color: C.accent, py: y(last.mirror_musd), name: 'déclaré par les exportateurs' },
        { id: 'declared', lines: L.series_declared.split('\n'), color: C.tea, py: y(last.declared_musd), name: 'déclaré par la Mauritanie' }
      ];
      const LBL_X = 1380.5 - BOX.x;                                            // début du texte, à droite de la colonne 2025
      const lbls = g.append('g').attr('class', 'serlabels').selectAll('g.ser').data(lblData).join('g').attr('class', 'ser').attr('data-ser', d => d.id)
        .append('g').attr('class', 'lbl').attr('role', 'button').attr('tabindex', -1).attr('data-series', d => d.id)
        .attr('aria-label', d => 'Isoler la série « ' + d.name + ' »').style('opacity', 0).style('pointer-events', 'none');
      lbls.append('rect').attr('x', LBL_X - 8).attr('y', d => d.py - 38).attr('width', 300).attr('height', 72).attr('rx', 10).attr('fill', 'transparent');
      lbls.append('text').attr('font-size', 25).attr('font-weight', 700).attr('fill', d => d.color).each(function (d) {
        // 2 lignes centrées sur le point : lignes de base à −7,5 et +20 px du centre (mesures de la figure)
        d3.select(this).selectAll('tspan').data(d.lines).join('tspan').attr('x', LBL_X).attr('y', (t, i) => d.py + (i ? 20 : -7.5)).text(t => t);
      });
      const lblM = lbls.filter(d => d.id === 'mirror'), lblD = lbls.filter(d => d.id === 'declared');
      const lblMotion = on => ({ attr: { transform: on ? 'translate(0,0)' : 'translate(34,0)' }, style: { opacity: on ? 1 : 0 } });

      /* ── 5. Annotation « Écart moyen 2015–2025 : valeur × 3,2 » (le « 3,2 » compte depuis 1,0 à l'étape 2) ── */
      const m = /^(.*\s)(\S+)$/.exec(L.gap);                                    // texte exact de la figure, jamais retapé
      const ANN_X = 407.5 - BOX.x, ANN_Y = 262 - BOX.y;
      g.append('clipPath').attr('id', 'miroir-annot-clip').append('rect').attr('x', ANN_X - 6).attr('y', ANN_Y - 38).attr('height', 56).attr('width', 0);
      const annot = g.append('g').attr('class', 'annot').attr('tabindex', -1).attr('role', 'img').attr('clip-path', 'url(#miroir-annot-clip)')
        .attr('aria-label', L.gap).style('pointer-events', 'none');
      annot.append('rect').attr('x', ANN_X - 6).attr('y', ANN_Y - 38).attr('width', 560).attr('height', 56).attr('fill', 'transparent');
      const annotText = txt(annot, { x: ANN_X, y: ANN_Y, size: 27.3, weight: 700, color: C.ink, text: '' });
      annotText.append('tspan').text(m[1]);
      const ratioSpan = annotText.append('tspan').attr('class', 'ratio').text(m[2]);
      const clipRect = g.select('#miroir-annot-clip rect');

      /* ── 6. Couches d'état : chacune sait entrer / sortir (idempotent, réversible) ── */
      const N = rows.length;
      const L_ = {
        // cadre : la grille et les axes se tracent, les graduations apparaissent (entrée seulement)
        frame: mb.layer((on, animate, o) => {
          const base = o.entry ? 800 : 0;
          mb.move(grid, { attr: { x2: on ? X1 : X0 } }, { animate, dur: 800, delay: (d, i) => base + i * 70 });
          mb.move(axisB, { attr: { x2: on ? X1 : X0 } }, { animate, dur: 900, delay: base });
          mb.move(axisL, { attr: { y2: on ? YT : YB } }, { animate, dur: 900, delay: base });
          mb.move(frameTexts, { style: { opacity: on ? 1 : 0 } }, { animate, dur: 600, delay: base + 250 });
        }),
        // étape 0 : les points verts poussent de gauche à droite (rebond), puis leurs étiquettes et leur libellé
        declared: mb.layer((on, animate, o) => {
          const base = o.entry ? 1350 : 0;
          mb.move(dotsD, { attr: { r: on ? R : 0 } }, { animate, dur: 520, ease: 'spring', delay: d => (on ? base + d.idx * 70 : (N - 1 - d.idx) * 35) });
          mb.move(valsD, { attr: { transform: on ? 'translate(0,0)' : 'translate(0,16)' }, style: { opacity: on ? 1 : 0 } }, { animate, dur: 500, delay: on ? base + 750 : 0 });
          mb.move(lblD, lblMotion(on), { animate, dur: 600, delay: on ? base + 1000 : 0 });
          lblD.style('pointer-events', on ? null : 'none').attr('tabindex', on ? 0 : -1);
        }),
        // étape 1 : les points orange arrivent depuis le haut, les barres grises se tendent entre les deux points
        mirror: mb.layer((on, animate) => {
          mb.move(dotsM, { attr: { cy: d => (on ? y(d.mirror_musd) : YT) }, style: { opacity: on ? 1 : 0 } },
            { animate, dur: 800, delay: d => (on ? d.idx * 70 : (N - 1 - d.idx) * 40) });
          mb.move(gaps, { attr: { y2: d => (on ? y(d.mirror_musd) : y(d.declared_musd)) } },
            { animate, dur: 800, delay: d => (on ? d.idx * 70 : (N - 1 - d.idx) * 40) });
          mb.move(valsM, { attr: { transform: on ? 'translate(0,0)' : 'translate(0,-16)' }, style: { opacity: on ? 1 : 0 } }, { animate, dur: 500, delay: on ? 850 : 0 });
          mb.move(lblM, lblMotion(on), { animate, dur: 600, delay: on ? 1100 : 0 });
          lblM.style('pointer-events', on ? null : 'none').attr('tabindex', on ? 0 : -1);
        }),
        // étape 2 : l'annotation se révèle de gauche à droite (le « 3,2 » compte) ; 2025* est entouré (85 contre 23)
        emphasis: mb.layer((on, animate) => {
          mb.move(clipRect, { attr: { width: on ? 560 : 0 } }, { animate, dur: 700, delay: on ? 100 : 0, ease: 'inOut' });
          if (on) {
            mb.move(ratioSpan, {}, { animate, dur: 900, delay: 250, count: () => ({ from: 1, to: S.ratio_mean_2015_2025, fmt: v => fr(v, 1), end: m[2] }) });
          }
          mb.move(rings, { attr: { r: on ? R + 7 : R + 30 }, style: { opacity: on ? 1 : 0 } }, { animate, dur: 800, delay: on ? 650 : 0, ease: 'spring' });
          mb.move(valsLast, { attr: { 'font-size': on ? 28 : 24 } }, { animate, dur: 500, delay: on ? 650 : 0 });
          annot.style('pointer-events', on ? null : 'none').attr('tabindex', on ? 0 : -1);
        })
      };

      /* ── 7. Info-bulles, survol, verrou, clavier (année) ── */
      const tip = ctx.tooltip;
      let cur = 0;                                                              // étape affichée (contenu de l'info-bulle)
      const ratioTxt = r => TIMES + fr(r.ratio, 1);
      function tipHtml(year) {
        const r = byYear.get(year), prov = r.provisional;
        const head = '<div class="head"><b>' + year + (prov ? '*' : '') + '</b>' + (prov ? ' — provisoire' : '') + '</div>';
        const rowD = '<div class="tr"><i class="sw sw-d"></i><span>Déclaré par la Mauritanie : <b>' + musd(r.declared_musd) + '</b>'
          + '<small>' + kit.val(r.declared_t, 0, 't') + ' · ' + kit.val(r.declared_usd_kg, 2, 'USD/kg') + '</small></span></div>';
        if (cur < 1) return head + rowD;                                        // les points orange ne sont pas encore révélés
        const detailM = r.note ? kit.val(r.mirror_t, 0, 't') + ' (quantité aberrante : valeur unitaire non significative)'
          : kit.val(r.mirror_t, 0, 't') + ' · ' + kit.val(r.mirror_usd_kg, 2, 'USD/kg');
        const rowM = '<div class="tr"><i class="sw sw-m"></i><span>Déclaré par les exportateurs : <b>' + musd(r.mirror_musd) + '</b><small>' + detailM + '</small></span></div>';
        const rowG = '<div class="tr"><i class="sw sw-g"></i><span>Écart : <b>' + musd(r.gap_musd) + '</b> — valeur <b>' + ratioTxt(r) + '</b>'
          + '<small>dont Chine&nbsp;: ' + kit.pct(r.china_share_pct, 0) + ' de la valeur côté exportateurs</small></span></div>';
        return head + rowD + rowM + rowG;
      }
      const plain = html => { const t = document.createElement('div'); t.innerHTML = html; return t.textContent.replace(/\s+/g, ' ').trim(); };
      const cols = mb.columns({
        hits, tip,
        html: tipHtml,
        label: (year, locked) => plain(tipHtml(year)) + (locked ? ' (année verrouillée)' : ''),
        paint: (active, st) => {
          c.svg.classed('has-active', active !== null);
          yr.classed('is-active', d => d.year === active).classed('is-locked', d => d.year === st.locked);
        }
      });
      const iso = mb.isolate(lbls, c.svg);

      // annotation : barres grises épaissies + rapport annuel et cumuls (aucun nombre nouveau dessiné dans le graphique)
      const yLabel = y => y + (byYear.get(y) && byYear.get(y).provisional ? '*' : '');
      const annotHtml = '<div class="head"><b>' + L.gap + '</b></div><div class="tr" style="grid-template-columns:1fr">'
        + '<span>Rapport annuel&nbsp;: de <b>' + TIMES + fr(S.ratio_min, 1) + '</b> (' + yLabel(S.ratio_min_year) + ') à <b>' + TIMES + fr(S.ratio_max, 1) + '</b> (' + yLabel(S.ratio_max_year) + ').'
        + '<small>Cumul 2015–2025&nbsp;: ' + musd0(S.cumulative_declared_musd) + ' déclarés par la Mauritanie contre ' + musd0(S.cumulative_mirror_musd)
        + ' côté exportateurs, soit ' + musd0(S.cumulative_gap_musd) + ' d’écart.</small></span></div>';
      const annotOn = () => { c.svg.classed('is-annot', true); const p = K.stageCenter(annot.node()); tip.show(annotHtml, p.x, p.y + 20); };
      const annotOff = () => { c.svg.classed('is-annot', false); tip.hide(); cols.refresh(); };
      annot.attr('aria-label', plain(annotHtml))
        .on('pointerenter', e => { c.svg.classed('is-annot', true); const p = K.stagePoint(e); tip.show(annotHtml, p.x, p.y); })
        .on('pointermove', e => { const p = K.stagePoint(e); tip.move(p.x, p.y); })
        .on('pointerleave', annotOff).on('focus', annotOn).on('blur', annotOff);
      // libellés : survol = rappel de la nature des chiffres (CAF / FOB), comme dans la spécification (§7)
      const lblTips = {
        declared: '<div class="head"><b>Déclaré par la Mauritanie</b></div><div class="tr" style="grid-template-columns:1fr"><span>Importations de thé (valeur CAF, UN Comtrade).<small>Cliquez pour isoler cette série.</small></span></div>',
        mirror: '<div class="head"><b>Déclaré par les exportateurs</b></div><div class="tr" style="grid-template-columns:1fr"><span>Exportations de thé vers la Mauritanie (valeur FOB, «&nbsp;données miroirs&nbsp;») ; la Chine pèse ' + kit.pct(S.china_cumulative_share_pct, 0) + ' de ce total.<small>Cliquez pour isoler cette série.</small></span></div>'
      };
      lbls.on('pointerenter.tip', (e, d) => { const p = K.stagePoint(e); tip.show(lblTips[d.id], p.x, p.y); })
        .on('pointermove.tip', e => { const p = K.stagePoint(e); tip.move(p.x, p.y); })
        .on('pointerleave.tip', () => { tip.hide(); cols.refresh(); });

      /* ── 8. Rendu d'un état : idempotent, sans mémoire de l'état précédent (seules les couches savent ce qui est affiché) ── */
      function render(i, animate, o) {
        cur = i;
        L_.frame.set(true, animate, o);
        L_.declared.set(true, animate, o);
        L_.mirror.set(i >= 1, animate, o);
        L_.emphasis.set(i >= 2, animate, o);
        cols.refresh();
      }
      const reset = () => { tip.hide(); cols.reset(); iso.reset(); c.svg.classed('is-annot', false); Object.keys(L_).forEach(k => L_[k].force(false, false, {})); };
      reset();                                                                 // le DOM de départ est l'état « tout caché » (aucun flash)

      return {
        // enter() est rappelée à CHAQUE entrée (retours compris) : on repart de zéro puis on joue l'état 0
        enter(opts) { reset(); cur = 0; render(0, !!opts.animate, { entry: true }); },
        step(i, opts) { render(i, !!opts.animate, {}); },
        leave() { tip.hide(); c.svg.selectAll('*').interrupt(); },
        final() { render(2, false, {}); },
        destroy() { cols.destroy(); iso.destroy(); }
      };
    }
  });
})();
