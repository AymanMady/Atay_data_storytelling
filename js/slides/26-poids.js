/* ATAY — slide « poids » (slide « extra » n° 14 de la version d'origine, style HARVEST R1)
 *   « Depuis 2023, le sucre coûte plus cher au pays que le blé »
 *
 * Graphique D3 : 8 barres horizontales triées (moyenne 2023–2025 des importations alimentaires, millions de dollars US par an).
 * L'état FINAL (étape 2, ?print, vignette) reproduit la figure d'origine figures/f13_poids_alimentaire.png (8 barres aux valeurs entières,
 * étiquettes, grille verticale, sucre en orange, thé en vert foncé) dans la carte du kit HARVEST, avec le panneau olive (KPI 7,3 % + 3 points).
 * Données : data/poids.js (jamais de nombre retapé) ; spécification : tools/reference/chart_specs/poids.md.
 * Kit : ATAY.shared.harvest (recette R1).
 *
 * ÉTAPES (steps: 2)
 *   0  axes et grille se tracent, puis les produits « poussent » du bas vers le haut (compteurs) ; la ligne du haut reste vide (réservée),
 *      la carte est centrée (le panneau n'est pas encore là)
 *   1  le sucre (orange, 292) pousse et dépasse le blé (236) ; un filet pointillé part de la fin de la barre du blé
 *   2  le panneau olive arrive à gauche (la carte glisse vers la droite) : « 7,3 % des importations de marchandises en 2024 » + 3 points
 *
 * INTERACTIONS
 *   • survol / focus d'une ligne : info-bulle (moyenne, valeurs 2023 / 2024 / 2025*, rang) ; les autres lignes s'estompent ;
 *   • clic / Entrée sur une ligne (étape ≥ 1) : comparaison au sucre année par année (clic sur le sucre ou le blé : « sucre contre blé »
 *     2020–2025, qui justifie le « depuis 2023 » du titre) ; second clic, clic dans le vide ou Échap : fermeture ;
 *   • ↑ / ↓ changent de ligne ; survol du KPI : thé + sucre en millions de dollars ; clic sur le KPI : le compteur repart. */
(function () {
  'use strict';
  const A = window.ATAY, H = A.shared && A.shared.harvest;
  const D0 = A.data && A.data.poids;

  /* ── Question « À votre avis ? » : construite à partir des données (réponse = 2023, le chiffre du titre) ──────────────── */
  function buildPredict() {
    if (!D0) return null;
    const kit = A.kit, N = kit.NBSP;
    const sw = D0.sugar_vs_wheat, by = y => sw.find(r => r.year === y);
    const first = sw[0], r2022 = by(2022), r2023 = by(2023), r2025 = by(2025);
    const f1 = v => kit.fr(v, 1);
    return {
      prompt: 'À votre avis, depuis quelle année le sucre coûte-t-il plus cher au pays que le blé' + N + '?',
      options: [
        { t: '2015', ok: false,
          why: 'Trop tôt : sur la période comparable (' + first.year + '–' + sw[sw.length - 1].year + '), le blé reste devant jusqu’en ' + r2022.year + ' (' + f1(r2022.wheat_musd) + ' contre ' + f1(r2022.sugar_musd) + N + 'M' + N + 'USD).' },
        { t: String(first.year), ok: false,
          why: 'C’est l’année de la rupture de série du sucre, et le blé reste devant : ' + f1(first.wheat_musd) + ' contre ' + f1(first.sugar_musd) + N + 'M' + N + 'USD.' },
        { t: String(r2023.year), ok: true,
          why: 'Dès ' + r2023.year + ', le sucre passe devant : ' + f1(r2023.sugar_musd) + ' contre ' + f1(r2023.wheat_musd) + N + 'M' + N + 'USD, et il y reste en 2024 et 2025 (provisoire).' },
        { t: String(r2025.year), ok: false,
          why: 'Trop tard : le sucre est déjà devant dès ' + r2023.year + ' ; en ' + r2025.year + ' (provisoire), l’écart est faible (' + f1(r2025.sugar_musd) + ' contre ' + f1(r2025.wheat_musd) + N + 'M' + N + 'USD).' }
      ],
      after: 'En moyenne 2023–2025 : ' + kit.fr(D0.products[0].value) + ' contre ' + kit.fr(D0.products[1].value) + N + 'M' + N + 'USD par an pour le sucre et le blé.'
    };
  }

  A.defineSlide({
    id: 'poids',
    title: D0 ? D0.meta.title : 'Depuis 2023, le sucre coûte plus cher au pays que le blé',
    short: 'Poids du sucre',
    steps: 2,
    transition: 'wipe',
    duration: 40,
    predict: buildPredict(),
    css: `
/* Carte du graphique : un peu plus haute que le défaut du kit (sous-titre d'origine en tête) ; centrée tant que le panneau n'est pas là */
#slide-poids .h-chart { transition: left calc(900ms * var(--tm)) var(--ease-in-out), box-shadow .35s ease; }
#slide-poids .h-block--behind { transition: left calc(900ms * var(--tm)) var(--ease-in-out); }
#slide-poids.is-solo .h-chart { left: 480px; }
#slide-poids.is-solo .h-block--behind { left: 1180px; }
#slide-poids .h-chart .chart-zone { inset: 20px 24px 16px 24px; display: flex; flex-direction: column; }
#slide-poids .po-cap { flex: none; margin: 0 0 6px; font: 400 22px/1.32 var(--font-text); color: var(--text-soft); }
#slide-poids .po-plot { position: relative; flex: 1 1 auto; min-height: 0; }
#slide-poids .po-plot > svg { display: block; width: 100%; height: 100%; overflow: visible; }

/* Marques */
#slide-poids .po-row { transition: opacity .25s ease; }
#slide-poids .po-svg.is-hot:not(.has-cmp) .po-row:not(.is-cursor) { opacity: .55; }
#slide-poids .po-svg.has-cmp .po-row:not(.is-cmp) { opacity: .35; }
#slide-poids .po-row.is-cursor .po-cat { font-weight: 700; }
#slide-poids .po-in { pointer-events: none; }
#slide-poids .po-hit { fill: transparent; cursor: default; outline: none; }
#slide-poids .po-svg.is-live .po-hit.is-on { cursor: pointer; }
#slide-poids .po-hit:focus-visible { stroke: var(--olive); stroke-width: 4; }
#slide-poids .po-pop { pointer-events: none; }
#slide-poids .po-guide { pointer-events: none; }

/* Panneau : un peu plus dense que le défaut du kit */
#slide-poids .h-panel { --hv-kpi-size: 88px; padding: 40px 40px 28px 46px; }
#slide-poids .h-kpi-label { font-size: 24px; }
#slide-poids .h-point-text b { font-weight: 700; }
#slide-poids .h-kpi:focus-visible { outline: 3px solid #fff; outline-offset: 6px; border-radius: 8px; }
#slide-poids .h-source { font-size: 22px; }

/* Info-bulle */
#slide-poids .atay-tip { width: 600px; max-width: none; padding: 14px 20px; font-size: 24px; }
#slide-poids .po-tip-h { display: block; margin-bottom: 4px; font: 700 28px/1.2 var(--font-text); color: var(--deep); }
#slide-poids .po-tip-h.is-sugar { color: var(--accent); }
#slide-poids .po-tip-sub { color: var(--text-soft); font-size: 22px; line-height: 1.3; }
#slide-poids .po-tip-hint { margin-top: 6px; padding-top: 6px; border-top: 2px solid var(--grid); color: var(--text-soft); font-size: 22px; }
`,
    create(ctx) {
      const { d3, kit, charts, anim } = ctx, C = charts.colors;
      const D = ctx.data.poids;
      if (!D) throw new Error('data/poids.js manquant (ATAY.data.poids).');
      if (!H) throw new Error('js/slides/_shared-harvest.js manquant (ATAY.shared.harvest).');

      /* ── Données ─────────────────────────────────────────────────────────────────────────────────────────────── */
      const prods = D.products;                                                        // dans l'ordre d'affichage (de haut en bas)
      const byId = {}; prods.forEach(p => { byId[p.id] = p; });
      const SUGAR = 'sugar', WHEAT = 'wheat', TEA = 'tea';
      const N = kit.NBSP, texts = D.meta.texts, ax = D.meta.axes;
      const provYear = Math.max.apply(null, D.meta.average_years);                     // 2025 : provisoire (« publication récente, révisable »)
      const yr = y => y + (y === provYear ? '*' : '');
      const f1 = v => kit.fr(v, 1);
      const T0 = H.T.r1.chart + 400;                                                    // le graphique démarre une fois la carte en place (kit, B.5)

      /* ── DOM : recette R1 + éléments propres à la slide ────────────────────────────────────────────────────────── */
      const lead = pt => '<b>' + kit.esc(pt.lead) + '</b> ' + kit.esc(pt.text).replace(/(\d) M USD/g, '$1' + kit.NBSP + 'M' + kit.NBSP + 'USD');   // « M USD » insécable
      const titleHtml = kit.esc(D.meta.title).replace(/(2023)/, '<span class="h-acc h-acc--orange">$1</span>');
      ctx.root.innerHTML = H.r1({
        id: 'poids',
        title: titleHtml,
        chart: { label: 'Importations alimentaires moyennes 2023–2025, en millions de dollars US par an : ' + prods.map(p => p.label.toLowerCase() + ' ' + p.value_label).join(', '),
          html: `<p class="po-cap" data-anim="fade" data-delay="${T0 - 300}">${kit.esc(texts.subtitle)}</p><div class="po-plot"></div>` },
        kpi: { value: D.kpi.share_of_goods_imports_2024_pct, decimals: 1, suffix: ' %', label: kit.esc(texts.kpi.label), from: 2 },
        points: texts.points.map(pt => ({ text: lead(pt), from: 2 })),
        source: kit.esc(texts.source),
        geom: { chart: { top: 300, height: 690 }, panel: { top: 300, height: 690 }, source: { top: 1006 } }
      });
      H.activate(ctx.root, ctx);
      const $ = s => ctx.root.querySelector(s);
      // Le panneau n'arrive qu'à l'étape 2 : tous ses éléments animés portent data-from="2" et un retard de cascade propre à l'étape
      const panel = $('.h-panel');
      panel.querySelectorAll('[data-anim]').forEach(e => { e.dataset.from = '2'; });
      panel.dataset.from = '2'; panel.dataset.delay = '0';
      $('.h-kpi').dataset.delay = '450'; $('.h-kpi-label').dataset.delay = '600';
      panel.querySelectorAll('.h-point').forEach((e, i) => { e.dataset.delay = String(800 + i * 190); e.querySelector('.h-point-num').dataset.delay = String(920 + i * 190); });
      const pts = Array.from(panel.querySelectorAll('.h-point')), kpiEl = $('.h-kpi');

      /* ── Géométrie du graphique (px de scène) ─────────────────────────────────────────────────────────────────── */
      const plot = $('.po-plot'), PW = plot.clientWidth, PH = plot.clientHeight;
      const M = { top: 8, right: 8, bottom: 84, left: 240 };                          // colonne des libellés : « Huile de tournesol » (24 px) = 217 px
      const c = charts.svg(plot, { w: PW, h: PH, margin: M, label: D.meta.unit + ' : ' + prods.map(p => p.label + ' ' + p.value_label).join(', ') });
      c.svg.attr('class', 'po-svg');
      const X = d3.scaleLinear().domain(ax.x.domain).range([0, c.iw]);
      const Yb = d3.scaleBand().domain(prods.map(p => p.id)).range([0, c.ih]).paddingInner(1 - ax.y.bar_height).paddingOuter(0.3825);   // 0,65 de la bande ; marges de la figure
      const bh = Yb.bandwidth(), stepY = Yb.step(), OFF = X(D.meta.value_label_offset);
      const rowC = id => Yb(id) + bh / 2;

      // Grille verticale (derrière), axe du bas, graduations, libellé de l'axe x
      const grid = charts.grid(c, X, { orientation: 'x', tickValues: ax.x.ticks, length: c.ih, color: C.grid, width: 2 });
      const xAxis = charts.axisX(c, X, { tickValues: ax.x.ticks, format: charts.fmt(',.0f'), size: 22, pad: 12 });
      xAxis.select('.domain').remove();
      const axisBottom = c.g.append('line').attr('class', 'po-axis').attr('x1', 0).attr('x2', X(ax.x.domain[1])).attr('y1', c.ih).attr('y2', c.ih)
        .attr('stroke', C.axis).attr('stroke-width', 2);
      const xLabel = c.g.append('text').attr('class', 'po-xlabel').attr('x', c.iw / 2).attr('y', c.ih + 68).attr('text-anchor', 'middle')
        .attr('font-family', "'Work Sans', system-ui, sans-serif").attr('font-size', 24).attr('fill', C.text).text(ax.x.label);
      const tickTexts = c.g.selectAll('.axis-x .tick text');

      // Lignes : une par produit (libellé, barre, valeur) ; l'opacité de .po-in suit l'avancement p de la ligne (0 = absente, 1 = posée)
      const rowSel = c.g.append('g').attr('class', 'po-rows').selectAll('g').data(prods).join('g').attr('class', 'po-row').attr('data-product', p => p.id);
      const inSel = rowSel.append('g').attr('class', 'po-in').style('opacity', 0);
      const catSel = inSel.append('text').attr('class', 'po-cat').attr('data-cat', p => p.id).attr('x', -14).attr('y', p => rowC(p.id)).attr('dy', '.35em').attr('text-anchor', 'end')
        .attr('font-size', p => (p.tick_bold ? 26 : 24)).attr('font-weight', p => (p.tick_bold ? 700 : 400)).attr('fill', p => p.tick_color).text(p => p.label);
      const barSel = inSel.append('rect').attr('class', 'po-bar').attr('data-product', p => p.id).attr('data-value', p => p.value)
        .attr('x', 0).attr('y', p => Yb(p.id)).attr('height', bh).attr('width', 0).attr('fill', p => p.bar_color);
      const valSel = inSel.append('text').attr('class', 'po-val').attr('data-label', p => p.value_label).attr('y', p => rowC(p.id)).attr('dy', '.35em')
        .attr('font-size', p => (p.value_bold ? 26 : 24)).attr('font-weight', p => (p.value_bold ? 700 : 400)).attr('fill', p => p.value_color)
        .style('font-variant-numeric', 'tabular-nums');
      c.g.selectAll('.po-cat, .po-val').attr('font-family', "'Work Sans', system-ui, sans-serif");

      // Filet pointillé de l'étape 1 : de la fin de la barre du blé jusqu'au-dessus de la barre du sucre (il se prolonge « au-delà » du blé)
      const guide = c.g.append('line').attr('class', 'po-guide').attr('x1', X(byId[WHEAT].value)).attr('x2', X(byId[WHEAT].value))
        .attr('y1', Yb(WHEAT)).attr('y2', Yb(SUGAR) - 6).attr('stroke', C.text).attr('stroke-width', 3).attr('stroke-dasharray', '3 9').attr('stroke-linecap', 'round');

      // Zones de survol (une par ligne, libellé compris) ; calque de la comparaison
      const hitSel = c.g.append('g').attr('class', 'po-hits').selectAll('rect').data(prods).join('rect').attr('class', 'po-hit').attr('data-product', p => p.id)
        .attr('x', -M.left).attr('width', M.left + c.iw).attr('y', p => Yb(p.id) - (stepY - bh) / 2).attr('height', stepY).attr('role', 'button')
        .attr('aria-pressed', 'false').attr('tabindex', -1).attr('pointer-events', 'none');
      const popLayer = c.g.append('g').attr('class', 'po-pop-layer');
      const svgSel = d3.select(c.svg.node());

      /* ── Avancement des lignes : setRow(id, p) dessine la ligne à l'avancement p (0 → 1) ; tout est recalculé de p ────── */
      const prog = {};
      prods.forEach(p => { prog[p.id] = 0; });
      const rowNode = {}; rowSel.each(function (p) { rowNode[p.id] = d3.select(this); });
      function setRow(id, p) {
        const d = byId[id], r = rowNode[id];
        prog[id] = p;
        r.select('.po-in').style('opacity', Math.min(1, p * 6));
        r.select('.po-bar').attr('width', X(d.value) * p);
        r.select('.po-val').attr('x', X(d.value * p + D.meta.value_label_offset)).text(p >= 1 ? d.value_label : kit.fr(Math.round(d.value * p)));
        hitSel.filter(h => h.id === id).classed('is-on', p >= 0.999).attr('pointer-events', p >= 0.999 ? 'all' : 'none').attr('tabindex', p >= 0.999 ? 0 : -1);
      }
      let rowTw = null;
      /** Va vers l'avancement cible de chaque ligne ({id: 0|1}) : tout de suite, ou en cascade (retards et durées nominales). */
      function goRows(target, animate, plan) {
        if (rowTw) { rowTw.cancel(); rowTw = null; }
        const items = Object.keys(target).filter(id => prog[id] !== target[id]).map((id, k) => ({ id, a: prog[id], b: target[id], delay: plan.delay(id, k), dur: plan.dur(id, target[id]) }));
        if (!animate || ctx.reduced || !items.length) { items.forEach(i => setRow(i.id, i.b)); return Promise.resolve(); }
        const total = Math.max.apply(null, items.map(i => i.delay + i.dur));
        const tw = rowTw = anim.tween(t => {
          const tt = t * total;
          items.forEach(i => setRow(i.id, i.a + (i.b - i.a) * d3.easeCubicOut(kit.clamp((tt - i.delay) / i.dur, 0, 1))));
        }, total, 'linear');
        return tw.done.then(() => { if (rowTw === tw) rowTw = null; });
      }
      const targetFor = i => { const t = {}; prods.forEach(p => { t[p.id] = p.id === SUGAR ? (i >= 1 ? 1 : 0) : 1; }); return t; };
      // Entrée : les produits poussent du BAS vers le HAUT (cascade de 95 ms) ; le sucre, lui, arrive à l'étape 1
      const bottomUp = id => prods.length - 1 - prods.findIndex(p => p.id === id);

      /* ── Animations réversibles : axes, grille, graduations, libellé, filet ───────────────────────────────────── */
      const hGrid = charts.fade(grid.selectAll('line').nodes(), { dur: 600, delay: T0 - 250, stagger: 60, paused: true });
      const hAxis = charts.drawLine(axisBottom.node(), { dur: 900, delay: T0 - 200, paused: true });
      const hTicks = charts.fade(tickTexts.nodes().concat(xLabel.node()), { dur: 600, delay: T0, stagger: 40, paused: true });
      const hGuide = charts.fade(guide.node(), { dur: 500, paused: true });
      const base = [hGrid, hAxis, hTicks];
      const shown = new Map();                       // handle → visible ? ; absent = caché
      function show(h, on, animate) {
        const known = shown.has(h);
        if (known && shown.get(h) === on) return;
        shown.set(h, on);
        if (on) { if (animate) h.play(); else h.final(); }
        else if (animate && known) h.reverse();
        else h.reset();
      }

      /* ── Info-bulle ──────────────────────────────────────────────────────────────────────────────────────────── */
      const rankTxt = p => (p.rank === 1 ? '1er' : p.rank + 'ᵉ') + ' des ' + prods.length + ' produits sélectionnés';
      function tipHtml(p) {
        const sugarOn = curStep >= 1;
        let h = '<span class="po-tip-h' + (p.id === SUGAR ? ' is-sugar' : '') + '">' + kit.esc(p.label) + ' — ' + p.value_label + ' M' + N + 'USD</span>' +
          '<div>par an en moyenne (' + D.meta.average_years[0] + '–' + D.meta.average_years[D.meta.average_years.length - 1] + ')</div>' +
          '<div class="po-tip-sub">' + p.annual.map(a => yr(a.year) + ' : ' + f1(a.musd)).join(' · ') + ' (M' + N + 'USD)</div>' +
          '<div class="po-tip-sub">' + rankTxt(p) + '</div>';
        if (sugarOn) h += '<div class="po-tip-hint">Cliquer : comparer ' + (p.id === SUGAR ? 'au blé' : p.id === WHEAT ? 'au sucre, année par année' : 'au sucre') + '</div>';
        return h;
      }
      const plain = html => { const t = document.createElement('div'); t.innerHTML = html.replace(/<\/(div|span)>/g, '$& '); return (t.textContent || '').replace(/\s+/g, ' ').trim(); };
      const rowLabel = p => p.label + ' : ' + p.value_label + ' millions de dollars US par an en moyenne ' + D.meta.average_years[0] + '–' + D.meta.average_years[D.meta.average_years.length - 1] + ', ' + rankTxt(p);

      /* ── Comparaison au sucre (clic) : « dumbbell » année par année dans l'espace libre du tracé ─────────────────── */
      let cmp = null, curStep = 0, hover = null;
      const cmpAllowed = id => (curStep >= 1 ? (id === SUGAR ? WHEAT : id) : null);
      function pairs(id) {
        if (id === WHEAT) return D.sugar_vs_wheat.map(r => ({ year: r.year, a: r.sugar_musd, b: r.wheat_musd }));       // 2020–2025 : justifie « depuis 2023 »
        const s = byId[SUGAR].annual, o = byId[id].annual;
        return s.map((x, i) => ({ year: x.year, a: x.musd, b: o[i].musd }));                                            // 2023–2025
      }
      const POP = { w: 420, pad: 18, rowH: 30, head: 88, foot: 36 };
      function drawPop(id) {
        popLayer.selectAll('*').interrupt().remove();
        if (!id) return;
        const p = byId[id], s = byId[SUGAR], data = pairs(id), n = data.length;
        const w = POP.w, h = POP.head + n * POP.rowH + POP.foot;
        const x0 = X(110), y0 = Yb(prods[3].id) - (stepY - bh) / 2;                  // sous la ligne du 3e produit : à droite des barres courtes
        const g = popLayer.append('g').attr('class', 'po-pop').attr('data-product', id).attr('transform', 'translate(' + x0 + ',' + y0 + ')').style('opacity', 0);
        const T = (x, y, txt, o) => g.append('text').attr('x', x).attr('y', y).attr('font-family', "'Work Sans', system-ui, sans-serif").attr('font-size', (o && o.size) || 22)
          .attr('font-weight', (o && o.weight) || 400).attr('fill', (o && o.fill) || C.text).attr('text-anchor', (o && o.anchor) || 'start').text(txt);
        g.append('rect').attr('width', w).attr('height', h).attr('rx', 16).attr('fill', '#fff').attr('fill-opacity', .97).attr('stroke', C.olive).attr('stroke-width', 2);
        T(POP.pad, 34, 'Sucre contre ' + p.label.toLowerCase(), { size: 24, weight: 700, fill: C.ink });
        if (id !== WHEAT) T(w - POP.pad, 34, '× ' + kit.fr(s.value / p.value, 1), { size: 24, weight: 700, fill: C.accent, anchor: 'end' }).attr('data-ratio', (s.value / p.value).toFixed(3));
        const legY = 64;
        g.append('circle').attr('cx', POP.pad + 8).attr('cy', legY - 7).attr('r', 8).attr('fill', s.bar_color);
        T(POP.pad + 24, legY, 'sucre', { fill: C.accent, weight: 700 });
        g.append('circle').attr('cx', POP.pad + 112).attr('cy', legY - 7).attr('r', 8).attr('fill', p.bar_color).attr('stroke', d3.color(p.bar_color).darker(.7)).attr('stroke-width', 1.5);
        T(POP.pad + 128, legY, p.label.toLowerCase(), { weight: 700 });
        T(w - POP.pad, legY, 'M' + N + 'USD', { anchor: 'end' });
        const tx0 = 84, tx1 = 252, maxV = d3.max(data, d => Math.max(d.a, d.b)) * 1.06, T1 = d3.scaleLinear().domain([0, maxV]).range([tx0, tx1]);
        data.forEach((d, k) => {
          const y = POP.head + k * POP.rowH + POP.rowH / 2, above = d.a > d.b;
          const row = g.append('g').attr('class', 'po-pair').attr('data-year', d.year).attr('data-sugar', d.a.toFixed(3)).attr('data-other', d.b.toFixed(3)).attr('data-above', above ? 1 : 0);
          if (above) row.append('rect').attr('x', 8).attr('y', y - POP.rowH / 2 + 1).attr('width', w - 16).attr('height', POP.rowH - 2).attr('rx', 8).attr('fill', C.accentLight).attr('fill-opacity', .45);
          row.append('text').attr('x', POP.pad).attr('y', y).attr('dy', '.35em').attr('font-family', "'Work Sans', system-ui, sans-serif").attr('font-size', 22).attr('fill', C.text).text(yr(d.year));
          row.append('line').attr('x1', T1(0)).attr('x2', T1(maxV)).attr('y1', y).attr('y2', y).attr('stroke', C.grid).attr('stroke-width', 2);
          row.append('line').attr('x1', T1(Math.min(d.a, d.b))).attr('x2', T1(Math.max(d.a, d.b))).attr('y1', y).attr('y2', y).attr('stroke', above ? C.accent : C.axis).attr('stroke-width', above ? 5 : 3);
          row.append('circle').attr('cx', T1(d.b)).attr('cy', y).attr('r', 8).attr('fill', p.bar_color).attr('stroke', d3.color(p.bar_color).darker(.7)).attr('stroke-width', 1.5);
          row.append('circle').attr('cx', T1(d.a)).attr('cy', y).attr('r', 9).attr('fill', s.bar_color).attr('stroke', '#fff').attr('stroke-width', 2);
          const v = row.append('text').attr('x', tx1 + 18).attr('y', y).attr('dy', '.35em').attr('font-family', "'Work Sans', system-ui, sans-serif").attr('font-size', 22).attr('fill', C.text);
          v.append('tspan').attr('fill', C.accent).attr('font-weight', 700).text(f1(d.a));
          v.append('tspan').text(' · ' + f1(d.b));
        });
        T(POP.pad, h - 12, '* ' + provYear + ' : provisoire', { fill: C.text });
        if (ctx.reduced) g.style('opacity', 1); else g.transition().duration(anim.ms(260)).style('opacity', 1);
      }
      function setCmp(id, announce) {
        const next = id && cmpAllowed(id);
        cmp = next || null;
        svgSel.classed('has-cmp', !!cmp);
        rowSel.classed('is-cmp', p => !!cmp && (p.id === SUGAR || p.id === cmp));
        hitSel.attr('aria-pressed', p => String(!!cmp && (p.id === cmp || (cmp === WHEAT && p.id === SUGAR))));
        drawPop(cmp);
        if (announce && cmp) ctx.announce('Comparaison : sucre contre ' + byId[cmp].label.toLowerCase() + ', année par année.');
      }

      /* ── Interactions sur les lignes ──────────────────────────────────────────────────────────────────────────── */
      function setHover(p, pt) {
        hover = p ? p.id : null;
        svgSel.classed('is-hot', !!p);
        rowSel.classed('is-cursor', q => !!p && q.id === p.id);
        if (!p) { ctx.tooltip.hide(); return; }
        ctx.tooltip.show(tipHtml(p), pt.x, pt.y);
      }
      hitSel.on('pointerenter.po', (e, p) => { if (prog[p.id] >= 0.999) setHover(p, kit.stagePoint(e)); })
        .on('pointermove.po', e => { if (hover !== null && e.pointerType !== 'touch') { const q = kit.stagePoint(e); ctx.tooltip.move(q.x, q.y); } })
        .on('pointerleave.po', () => setHover(null))
        .on('focus.po', function (e, p) { const q = kit.stageCenter(this); setHover(p, { x: q.x, y: q.y - 20 }); ctx.announce(plain(tipHtml(p))); })
        .on('blur.po', () => setHover(null))
        .on('click.po', (e, p) => { if (curStep < 1) return; setCmp(cmp === cmpAllowed(p.id) ? null : p.id, true); })
        .on('keydown.po', function (e, p) {
          const live = prods.filter(q => prog[q.id] >= 0.999), i = live.findIndex(q => q.id === p.id);
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); if (curStep >= 1) setCmp(cmp === cmpAllowed(p.id) ? null : p.id, true); return; }
          if (e.key === 'Escape') { e.preventDefault(); if (cmp) setCmp(null); else this.blur(); return; }
          let j = i;
          if (e.key === 'ArrowDown') j = i + 1; else if (e.key === 'ArrowUp') j = i - 1; else if (e.key === 'Home') j = 0; else if (e.key === 'End') j = live.length - 1; else return;
          if (j < 0 || j >= live.length) return;                                     // extrémité : la touche revient au moteur (étape précédente / suivante)
          e.preventDefault(); e.stopPropagation();
          hitSel.filter(q => q.id === live[j].id).node().focus();
        });
      c.svg.on('click.po', e => { if (cmp && !e.target.closest('.po-hit')) setCmp(null); });            // clic dans le vide : fermeture
      hitSel.attr('aria-label', p => rowLabel(p));

      // KPI : survol = thé + sucre en millions de dollars (valeurs 2024 de data/poids.js) ; clic = le compteur repart (kit)
      const kpi24 = () => { const i = byId[SUGAR].annual.findIndex(a => a.year === 2024); return { tea: byId[TEA].annual[i].musd, sugar: byId[SUGAR].annual[i].musd }; };
      function kpiTip() {
        const k = kpi24();
        return '<span class="po-tip-h">' + kit.esc(texts.kpi.value) + '</span><div>thé + sucre = ' + f1(k.tea + k.sugar) + ' M' + N + 'USD en 2024</div>' +
          '<div class="po-tip-sub">' + f1(k.tea) + ' (thé) + ' + f1(k.sugar) + ' (sucre) ; ' + kit.pct(D.kpi.share_of_gdp_2024_pct, 1) + ' du PIB</div>';
      }
      kpiEl.setAttribute('role', 'button'); kpiEl.setAttribute('tabindex', '-1'); kpiEl.setAttribute('aria-label', plain(kpiTip()) + ' Cliquer : rejouer le compteur.');
      kpiEl.addEventListener('pointerenter', e => { const q = kit.stagePoint(e); ctx.tooltip.show(kpiTip(), q.x, q.y); });
      kpiEl.addEventListener('pointermove', e => { const q = kit.stagePoint(e); ctx.tooltip.move(q.x, q.y); });
      kpiEl.addEventListener('pointerleave', () => ctx.tooltip.hide());
      kpiEl.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') e.stopPropagation(); });

      /** Rendu de l'état i — IDEMPOTENT, sans mémoire. animate=false (ou reduced) : état final tout de suite. */
      function render(i, animate, entering) {
        const a = !!animate && !ctx.reduced;
        curStep = i;
        ctx.root.classList.toggle('is-solo', i < 2);                               // carte centrée tant que le panneau n'est pas arrivé
        base.forEach(h => show(h, true, a));
        show(hGuide, i === 1, a);
        goRows(targetFor(i), a, entering
          ? { delay: id => T0 + 250 + bottomUp(id) * 95, dur: () => 700 }
          : { delay: () => (i >= 1 ? 120 : 0), dur: (id, to) => (to ? 900 : 450) });
        if (i < 1 && cmp) setCmp(null);
        svgSel.classed('is-live', true);
        pts.forEach(e => { e.tabIndex = i >= 2 ? 0 : -1; });
        kpiEl.tabIndex = i >= 2 ? 0 : -1;
        if (i === 1) ctx.announce('Le sucre dépasse le blé : ' + byId[SUGAR].value_label + ' contre ' + byId[WHEAT].value_label + ' millions de dollars US par an.');
        if (i === 2) ctx.announce(texts.kpi.value.replace(/ /g, ' ') + ' ' + texts.kpi.label);
      }
      function cancelAll() { if (rowTw) { rowTw.cancel(); rowTw = null; } setHover(null); }

      render(0, false);                                      // état de départ cohérent dès create() (jamais affiché avant enter())
      return {
        // enter() est appelée à CHAQUE entrée : retour à l'état caché, puis état 0 (poussée en cascade si l'on arrive en avançant)
        enter(opts) {
          cancelAll(); setCmp(null);
          shown.clear(); base.concat([hGuide]).forEach(h => h.reset());
          prods.forEach(p => setRow(p.id, 0));
          render(0, !!opts.animate, true);
        },
        step(i, opts) { render(i, opts.animate, false); },
        leave() { cancelAll(); setCmp(null); ctx.tooltip.hide(); },
        final() { cancelAll(); setCmp(null); render(2, false); },
        destroy() { cancelAll(); hitSel.on('.po', null); c.svg.on('click.po', null); }
      };
    }
  });
})();
