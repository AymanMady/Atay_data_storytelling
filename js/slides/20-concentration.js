/* ATAY — slide « concentration » (slide « extra » n° 10 de la version d'origine, style HARVEST R1)
 *   « Après une diversification, le sucre redevient brésilien à 92 % en 2024 »
 *
 * Graphique D3 : barres empilées à 100 % (Brésil / Guatemala / Algérie / autres pays), une par année 2016–2025*, en TONNES.
 * L'état FINAL (étape 2, ?print, vignette) reproduit la figure d'origine figures/f09_fournisseurs_sucre.png (segments, étiquettes
 * blanches du Brésil, segments orange de 2019 et 2024, légende, axes) dans la carte du kit HARVEST, avec le panneau olive (KPI HHI + 3 points).
 * Données : data/concentration.js (jamais de nombre retapé) ; spécification : tools/reference/chart_specs/concentration.md.
 * Kit : ATAY.shared.harvest (recette R1) ; interaction par colonne : ATAY.mb.columns (js/slides/_shared-miroir-budgets.js).
 *
 * ÉTAPES (steps: 2)
 *   0  toutes les années : axes, légende, puis les 10 barres poussent (cascade) ; étiquettes du Brésil ; KPI = HHI de 2016 (0,74)
 *   1  « le Brésil se détache » : les autres pays s'estompent, le segment Brésil de 2019 vire à l'orange (« 20 % », « au plus bas ») ;
 *      le KPI glisse vers le HHI de 2019 (0,21)
 *   2  état final : tout revient à pleine couleur, le segment Brésil de 2024 vire à l'orange (« 92 % », « au plus haut ») ;
 *      le KPI monte à 0,85 (HHI de 2024), libellé « … en 2024 … »
 *
 * INTERACTIONS
 *   • survol / focus d'une barre : info-bulle (parts, tonnes, autres pays détaillés, total, HHI) ; les autres barres s'estompent ;
 *     le KPI affiche le HHI de l'année survolée ; clic / Entrée = verrouille l'année ; ← → changent d'année, Échap quitte ;
 *   • légende cliquable : isole un groupe de pays (les autres à 20 %), second clic = retour ;
 *   • clic sur le KPI : l'indice « rejoue » son évolution (2016 → année de l'étape) en parcourant les barres ;
 *   • points du panneau : survol / clic (kit HARVEST). */
(function () {
  'use strict';
  const A = window.ATAY, H = A.shared && A.shared.harvest;
  const D0 = A.data && A.data.concentration;

  /* ── Question « À votre avis ? » : construite à partir des données (réponse = 92 %, le chiffre du titre) ─────────────── */
  function buildPredict() {
    if (!D0) return null;
    const kit = A.kit, N = kit.NBSP;
    const by = y => D0.rows.find(r => r.year === y);
    const r19 = by(D0.meta.orangeYears[0]), r23 = by(2023), r24 = by(D0.meta.orangeYears[1]);
    const p0 = v => kit.fr(v, 0) + N + '%', p1 = v => kit.fr(v, 1) + N + '%';
    return {
      prompt: 'À votre avis, quelle part des tonnes de sucre importées vient du Brésil en ' + r24.year + N + '?',
      options: [
        { t: '≈' + N + p0(r19.brazil_pct), ok: false,
          why: 'C’était le point bas de ' + r19.year + ' (' + p1(r19.brazil_pct) + ') : depuis, le Brésil est revenu en force.' },
        { t: '≈' + N + p0(r23.brazil_pct), ok: false,
          why: 'C’était déjà ' + p1(r23.brazil_pct) + ' en ' + r23.year + ' : en ' + r24.year + ', la part du Brésil a encore monté.' },
        { t: '≈' + N + p0(r24.brazil_pct), ok: true,
          why: 'Le Brésil fournit ' + p1(r24.brazil_pct) + ' des tonnes de sucre importées en ' + r24.year + ' (' + kit.fr(r24.tonnes.brazil) + ' t sur ' +
            kit.fr(r24.tonnes.total) + ' t), contre ' + p1(r19.brazil_pct) + ' en ' + r19.year + '.' },
        { t: '≈' + N + '100' + N + '%', ok: false,
          why: 'Presque, mais pas tout à fait : il reste ' + p1(100 - r24.brazil_pct) + ' pour le Guatemala, l’Algérie et les autres pays.' }
      ],
      after: 'L’indice de concentration HHI passe de ' + kit.fr(r19.hhi, 2) + ' en ' + r19.year + ' à ' + kit.fr(r24.hhi, 2) + ' en ' + r24.year + ' (1' + N + '=' + N + 'un seul fournisseur).'
    };
  }

  A.defineSlide({
    id: 'concentration',
    title: D0 ? D0.meta.title : 'Après une diversification, le sucre redevient brésilien à 92 % en 2024',
    short: 'Concentration',
    steps: 2,
    transition: 'slide',
    duration: 40,
    predict: buildPredict(),
    css: `
/* Carte du graphique : un peu plus haute que le défaut du kit (le sous-titre d'origine et la légende y logent) ; contenu en colonne */
#slide-concentration .h-chart .chart-zone { inset: 20px 24px 16px 24px; display: flex; flex-direction: column; }
#slide-concentration .con-cap { flex: none; margin: 0 0 6px; font: 400 22px/1.32 var(--font-text); color: var(--text-soft); }
#slide-concentration .con-cap b { font-weight: 700; color: var(--accent); white-space: nowrap; }
#slide-concentration .con-legend { flex: none; display: flex; align-items: center; gap: 4px; height: 44px; padding-left: 66px; }
#slide-concentration .con-leg { display: inline-flex; align-items: center; gap: 10px; margin: 0; padding: 3px 14px 3px 10px; border: 2px solid transparent; border-radius: 999px; background: none;
  font: 400 24px/1.2 var(--font-text); color: var(--text-soft); cursor: pointer; transition: background-color .25s ease, border-color .25s ease; }
#slide-concentration .con-leg[data-series="brazil"] { font-weight: 700; color: var(--ink-chart); }
#slide-concentration .con-leg:hover { background: rgba(100, 139, 51, .1); }
#slide-concentration .con-leg[aria-pressed="true"] { border-color: var(--olive); background: rgba(100, 139, 51, .12); }
#slide-concentration .con-leg:focus-visible { outline: 3px solid var(--olive); outline-offset: 2px; }
#slide-concentration .con-sw { display: block; flex: none; width: 22px; height: 22px; border-radius: 4px; }
#slide-concentration .con-plot { position: relative; flex: 1 1 auto; min-height: 0; }
#slide-concentration .con-plot > svg { display: block; width: 100%; height: 100%; overflow: visible; }

/* Marques : l'estompage (étape 1, légende isolée, survol) est piloté par des attributs / classes sur le <svg> */
#slide-concentration .con-seg { transition: opacity .3s ease; }
#slide-concentration .con-bar { transition: opacity .25s ease; }
#slide-concentration .con-lab, #slide-concentration .con-ann { pointer-events: none; transition: opacity .3s ease; }
#slide-concentration .con-svg[data-lead="1"] .con-seg:not([data-series="brazil"]) { opacity: .28; }
#slide-concentration .con-svg[data-iso] .con-seg { opacity: .2; }
#slide-concentration .con-svg[data-iso="brazil"] .con-seg[data-series="brazil"],
#slide-concentration .con-svg[data-iso="guatemala"] .con-seg[data-series="guatemala"],
#slide-concentration .con-svg[data-iso="algeria"] .con-seg[data-series="algeria"],
#slide-concentration .con-svg[data-iso="others"] .con-seg[data-series="others"] { opacity: 1; }
#slide-concentration .con-svg[data-iso]:not([data-iso="brazil"]) .con-lab { opacity: .22; }
#slide-concentration .con-svg.is-hot .con-bar:not(.is-cursor), #slide-concentration .con-svg.is-hot .con-lab:not(.is-cursor) { opacity: .5; }
#slide-concentration .con-hit { fill: transparent; cursor: crosshair; outline: none; }
#slide-concentration .con-hit:focus-visible { stroke: var(--olive); stroke-width: 4; }
#slide-concentration .con-svg.is-busy .con-hit { pointer-events: none; }

/* Panneau : plus dense que le défaut du kit (trois points de 3 à 4 lignes) */
#slide-concentration .h-panel { --hv-kpi-size: 80px; --hv-num-col: 88px; padding: 38px 40px 28px 44px; }
#slide-concentration .h-kpi-box { margin-bottom: 14px; }
#slide-concentration .h-kpi-label { font-size: 23px; margin-top: 4px; }
#slide-concentration .h-point { padding: 18px 0; }
#slide-concentration .h-point-num { font-size: 50px; }
#slide-concentration .h-point-text b { font-weight: 700; }
#slide-concentration .h-kpi:focus-visible { outline: 3px solid #fff; outline-offset: 6px; border-radius: 8px; }
#slide-concentration .con-kpi-year { font-variant-numeric: tabular-nums; }
#slide-concentration .h-source { font-size: 22px; }

/* Info-bulle : une ligne par groupe (pastille, nom, part, tonnes) */
#slide-concentration .atay-tip { width: 560px; max-width: none; padding: 14px 20px 14px; font-size: 24px; }
#slide-concentration .con-tip-year { display: block; margin-bottom: 6px; font: 700 30px/1.15 var(--font-text); color: var(--deep); }
#slide-concentration .con-tip-prov { font-weight: 500; font-size: 24px; color: var(--text-soft); }
#slide-concentration .con-tl { display: flex; align-items: center; gap: 10px; line-height: 1.5; }
#slide-concentration .con-tl .con-sw { width: 18px; height: 18px; border-radius: 3px; }
#slide-concentration .con-tn { flex: 1 1 auto; color: var(--text-soft); }
#slide-concentration .con-tv { flex: none; min-width: 84px; text-align: right; font-weight: 500; color: var(--black); font-variant-numeric: tabular-nums; }
#slide-concentration .con-tt { flex: none; min-width: 112px; text-align: right; color: var(--text-soft); font-variant-numeric: tabular-nums; }
#slide-concentration .con-tl.is-brazil .con-tn, #slide-concentration .con-tl.is-brazil .con-tv { font-weight: 700; color: var(--ink-chart); }
#slide-concentration .con-tsub { margin: 0 0 3px 28px; font-size: 22px; line-height: 1.3; color: var(--text-soft); }
#slide-concentration .con-ttot { margin-top: 6px; padding-top: 6px; border-top: 2px solid var(--grid); font-size: 22px; color: var(--text-soft); }
#slide-concentration .con-tnote { margin-top: 6px; font-weight: 700; font-size: 22px; color: var(--accent); }
`,
    create(ctx) {
      const { d3, kit, charts, anim } = ctx, C = charts.colors;
      const D = ctx.data.concentration;
      if (!D) throw new Error('data/concentration.js manquant (ATAY.data.concentration).');
      if (!H) throw new Error('js/slides/_shared-harvest.js manquant (ATAY.shared.harvest).');
      const mb = A.mb;
      if (!mb || !mb.columns) throw new Error('js/slides/_shared-miroir-budgets.js manquant (ATAY.mb.columns).');

      /* ── Données ─────────────────────────────────────────────────────────────────────────────────────────────── */
      const rows = D.rows, n = rows.length, N = kit.NBSP;
      const SER = D.meta.series.slice().sort((a, b) => a.stack_order - b.stack_order);       // bas → haut : Brésil, Guatemala, Algérie, autres pays
      const COL = D.meta.colors, ACC = COL.accent, ORANGE_YEARS = D.meta.orangeYears;      // [2019, 2024] : part du Brésil la plus basse / la plus haute
      const BAR_RATIO = 0.78;           // largeur de barre / pas annuel (0,72 dans la figure) : un peu plus large pour que « 92 % » (24 px gras) tienne dans la barre
      const STEP_YEAR = [rows[0].year, ORANGE_YEARS[0], ORANGE_YEARS[1]];                    // année dont le HHI est affiché à l'étape 0, 1, 2
      const rowOf = y => rows.find(r => r.year === y);
      const hhiTxt = v => kit.fr(v, 2);

      const T0 = H.T.r1.chart + 400;                                                          // le graphique démarre une fois la carte en place (kit, B.5)

      /* ── DOM : recette R1 du kit HARVEST + éléments propres à la slide ─────────────────────────────────────────── */
      const orig = D.meta.original, bullets = orig.bullets;
      const nb = s => s.replace(/ :/g, N + ':');                                              // espace insécable avant « : »
      const capHtml = kit.esc(orig.subtitle).replace('en orange', '<b>en orange</b>');
      const kpiLabel = kit.esc(orig.kpi.label).replace(/ en (\d{4})/, ' en <span class="con-kpi-year">$1</span>').replace(/\(1 = un/, '(1' + N + '=' + N + 'un');
      const legendHtml = SER.map((s, i) =>
        `<button type="button" class="con-leg" data-series="${s.id}" aria-pressed="false" aria-label="${kit.esc(s.label)} : isoler ce groupe de pays" data-anim="fade" data-delay="${T0 - 100 + i * 110}">` +
        `<i class="con-sw" style="background:${s.color}"></i><span>${kit.esc(s.label)}</span></button>`).join('');
      const titleHtml = kit.esc(D.meta.title).replace(/(92 %)/, '<span class="h-acc h-acc--orange">$1</span>');
      ctx.root.innerHTML = H.r1({
        id: 'concentration',
        title: titleHtml,
        chart: { label: D.meta.alt, html: `<p class="con-cap" data-anim="fade" data-delay="${T0 - 300}">${capHtml}</p><div class="con-legend" role="group" aria-label="Légende : isoler un groupe de pays">${legendHtml}</div><div class="con-plot"></div>` },
        kpi: { text: hhiTxt(rowOf(STEP_YEAR[0]).hhi), label: kpiLabel },
        points: bullets.map(b => `<b>${kit.esc(nb(b.title))}</b> ${kit.esc(b.text)}`),
        source: kit.esc(orig.source),
        geom: { chart: { top: 300, height: 690 }, panel: { top: 300, height: 690 }, source: { top: 1006, width: 1539 } }
      });
      H.activate(ctx.root, ctx);
      const $ = s => ctx.root.querySelector(s);
      const plot = $('.con-plot'), kpiEl = $('.h-kpi'), yearEl = $('.con-kpi-year');
      kpiEl.setAttribute('role', 'button'); kpiEl.setAttribute('tabindex', '0');
      kpiEl.setAttribute('aria-label', 'Indice de concentration HHI : rejouer son évolution');
      kpiEl.setAttribute('title', 'Cliquer pour rejouer l’évolution de l’indice');
      const legBtns = Array.from(ctx.root.querySelectorAll('.con-leg'));

      /* ── Géométrie du graphique (px de scène) ─────────────────────────────────────────────────────────────────── */
      const PW = plot.clientWidth, PH = plot.clientHeight;
      const M = { top: 40, right: 6, bottom: 46, left: 84 };                                  // haut : rangée des annotations « au plus bas / au plus haut »
      const c = charts.svg(plot, { w: PW, h: PH, margin: M, label: D.meta.alt });
      c.svg.attr('class', 'con-svg is-busy');
      const X = d3.scaleLinear().domain(D.meta.axes.x.domain).range([0, c.iw]);               // 2015,5 → 2025,5 : un pas par année, centre à l'entier
      const Y = d3.scaleLinear().domain(D.meta.axes.y.domain).range([c.ih, 0]);
      const step = X(1) - X(0), barW = BAR_RATIO * step;
      const xTicks = D.meta.axes.x.tickLabels;                                                // 2016, 2018, 2020, 2022, 2024, « 2025* »

      /* Axes : graduations de l'axe y (0–100, sans « % »), libellés de l'axe x, traits gauche et bas, libellé de l'axe y */
      charts.axisY(c, Y, { tickValues: D.meta.axes.y.ticks, format: charts.fmt(',.0f'), size: 22, pad: 12 });
      const xAxis = charts.axisX(c, X, { tickValues: xTicks.map(t => t.year), format: v => xTicks.find(t => t.year === v).text, size: 22, pad: 12 });
      xAxis.select('.domain').remove();
      const axisStyle = s => s.attr('stroke', COL.axis).attr('stroke-width', 2).attr('stroke-linecap', 'butt');
      const axisLeft = axisStyle(c.g.append('line').attr('class', 'con-axis con-axis-y').attr('x1', 0).attr('x2', 0).attr('y1', c.ih).attr('y2', 0));
      const axisBottom = axisStyle(c.g.append('line').attr('class', 'con-axis con-axis-x').attr('x1', 0).attr('x2', c.iw).attr('y1', c.ih).attr('y2', c.ih));
      const yLabel = c.g.append('text').attr('class', 'con-ylabel').attr('transform', 'translate(' + (-M.left + 22) + ',' + c.ih / 2 + ') rotate(-90)')
        .attr('text-anchor', 'middle').attr('font-family', "'Work Sans', system-ui, sans-serif").attr('font-size', 24).attr('fill', COL.text).text(D.meta.axes.y.label);
      const tickTexts = c.g.selectAll('.axis-y .tick text, .axis-x .tick text');

      /* Barres : un <g> par année, 4 segments empilés (attributs data-* relus par les tests) */
      const segsOf = r => { let cum = 0; return SER.map(s => { const v = r[s.field], d = { year: r.year, series: s.id, v, y0: cum, y1: cum + v, color: s.color }; cum += v; return d; }); };
      const accentOn = (year, st) => (year === ORANGE_YEARS[0] ? st >= 1 : year === ORANGE_YEARS[1] ? st >= 2 : false);
      const barsG = c.g.append('g').attr('class', 'con-bars');
      const barSel = barsG.selectAll('g.con-bar').data(rows).join('g').attr('class', 'con-bar').attr('data-year', r => r.year);
      const segSel = barSel.selectAll('rect').data(r => segsOf(r)).join('rect').attr('class', 'con-seg')
        .attr('data-year', d => d.year).attr('data-series', d => d.series).attr('data-value', d => d.v.toFixed(6))
        .attr('x', d => X(d.year) - barW / 2).attr('width', barW).attr('y', d => Y(d.y1)).attr('height', d => Y(d.y0) - Y(d.y1))
        .attr('fill', d => d.color).attr('stroke', d => (d.v > 0 ? COL.segmentOutline : 'none')).attr('stroke-width', 1.3)
        .attr('display', d => (d.v > 0 ? null : 'none'))                                      // 2016 : Guatemala et Algérie = 0 (aucun segment fantôme)
        .attr('data-accent', d => (d.series === 'brazil' && ORANGE_YEARS.includes(d.year) ? 1 : null));
      const brazilSegs = segSel.filter(d => d.series === 'brazil');

      /* Étiquettes du Brésil : blanc, gras, 24 px, au milieu du segment (texte exact de data.labels.barLabels) */
      const labSel = c.g.append('g').attr('class', 'con-labs').selectAll('text').data(D.labels.barLabels).join('text').attr('class', 'con-lab')
        .attr('data-year', d => d.year).attr('data-label', d => d.text).attr('x', d => X(d.year)).attr('y', d => Y(d.y)).attr('dy', '.35em').attr('text-anchor', 'middle')
        .attr('font-size', 24).attr('font-weight', 700).attr('fill', COL.barLabel).style('font-variant-numeric', 'tabular-nums').text(d => d.text);

      /* Annotations de l'orange (reprise des mots du sous-titre d'origine : « au plus bas (2019) et au plus haut (2024) ») */
      const annoEl = (year, text) => charts.label(c.g, { x: X(year), y: -12, text, anchor: 'middle', size: 24, weight: 700, color: ACC, halo: false })
        .attr('class', 'con-ann').attr('data-year', year).attr('data-text', text);
      const ann19 = annoEl(ORANGE_YEARS[0], 'au plus bas'), ann24 = annoEl(ORANGE_YEARS[1], 'au plus haut');

      /* Colonnes de survol (une par année, sur toute la hauteur du tracé) */
      const hits = c.g.append('g').attr('class', 'con-hits').selectAll('rect').data(rows).join('rect').attr('class', 'con-hit')
        .attr('x', r => X(r.year) - step / 2).attr('width', step).attr('y', 0).attr('height', c.ih).attr('role', 'button');
      const svgSel = d3.select(c.svg.node());

      /* ── Info-bulle ──────────────────────────────────────────────────────────────────────────────────────────── */
      const orangeNote = r => (r.year === D.details.brazil.min.year ? 'Part du Brésil la plus basse de ' + rows[0].year + '–' + rows[n - 1].year
        : r.year === D.details.brazil.max.year ? 'Part du Brésil la plus haute de ' + rows[0].year + '–' + rows[n - 1].year : '');
      function tipHtml(year) {
        const r = rowOf(year);
        let h = '<span class="con-tip-year">' + r.year + (r.provisional ? '*<span class="con-tip-prov"> — provisoire</span>' : '') + '</span>';
        SER.slice().sort((a, b) => a.stack_order - b.stack_order).forEach(s => {
          const v = r[s.field], t = r.tonnes[s.id], accent = s.id === 'brazil' && ORANGE_YEARS.includes(r.year);
          h += '<div class="con-tl' + (s.id === 'brazil' ? ' is-brazil' : '') + '"><i class="con-sw" style="background:' + (accent ? ACC : s.color) + '"></i><span class="con-tn">' + kit.esc(s.label) +
            '</span><b class="con-tv">' + (v > 0 ? kit.pct(v, 1) : '—') + '</b><span class="con-tt">' + (t > 0 ? kit.fr(t) + N + 't' : '') + '</span></div>';
          if (s.id === 'others') {
            const top = r.others_top.filter(o => o.pct >= 1).map(o => kit.esc(o.country) + ' ' + kit.pct(o.pct, 1));
            if (top.length) h += '<div class="con-tsub">dont ' + top.join(' · ') + '</div>';
          }
        });
        h += '<div class="con-ttot">Total ' + kit.fr(r.tonnes.total) + N + 't · ' + r.partners + ' fournisseurs · HHI ' + hhiTxt(r.hhi) + '</div>';
        const note = orangeNote(r);
        return h + (note ? '<div class="con-tnote">' + note + '</div>' : '');
      }
      const plain = html => { const t = document.createElement('div'); t.innerHTML = html.replace(/<\/(div|span)>/g, '$& '); return (t.textContent || '').replace(/\s+/g, ' ').trim(); };
      const barLabel = r => r.year + (r.provisional ? '*' : '') + ' : ' + SER.map(s => s.label + ' ' + kit.fr(r[s.field], 0) + N + '%').join(', ') + ' ; HHI ' + hhiTxt(r.hhi);

      /* ── Animations réversibles : créées « cachées » ; l'état naturel est l'état final ──────────────────────── */
      const hAxes = charts.drawLine([axisBottom.node(), axisLeft.node()], { dur: 900, delay: T0 - 200, paused: true });
      const hTicks = charts.fade(tickTexts.nodes().concat(yLabel.node()), { dur: 600, delay: T0, stagger: 40, paused: true });
      const hBars = charts.growBars(barSel.nodes(), { axis: 'y', origin: 'bottom', stagger: 90, dur: 800, delay: T0 + 150, paused: true });
      const hLabs = charts.pop(labSel.nodes(), { delay: T0 + 900, stagger: 70, paused: true });
      const hAnn19 = charts.pop(ann19.node(), { dur: 600, paused: true });
      const hAnn24 = charts.pop(ann24.node(), { dur: 600, paused: true });
      const base = [hAxes, hTicks, hBars, hLabs];
      const everything = base.concat([hAnn19, hAnn24]);
      const shown = new Map();                       // handle → visible ? ; absent = caché
      function show(h, on, animate) {
        const known = shown.has(h);
        if (known && shown.get(h) === on) return;
        shown.set(h, on);
        if (on) { if (animate) h.play(); else h.final(); }
        else if (animate && known) h.reverse();
        else h.reset();
      }

      /* ── État de la slide (jamais de « mémoire d'étape » : render(i) redessine tout) ─────────────────────────────── */
      let curStep = 0, iso = null, ready = false, filmTok = 0;
      const kpiNow = { v: rowOf(STEP_YEAR[0]).hhi, y: STEP_YEAR[0] };                        // valeur et année AFFICHÉES (interpolées pendant un compteur)
      let kpiTw = null, replayTw = null;
      let cols = null;                                                                        // interaction par colonne (créée plus bas : paint() est appelée dès sa création)
      const activeYear = () => (cols && cols.active !== null ? cols.active : STEP_YEAR[curStep]);

      function writeKpi() { kpiEl.textContent = hhiTxt(kpiNow.v); yearEl.textContent = String(Math.round(kpiNow.y)); }
      function cancelKpi() { if (kpiTw) { kpiTw.cancel(); kpiTw = null; } if (replayTw) { replayTw.cancel(); replayTw = null; } }
      /** Le KPI (HHI et année du libellé) rejoint l'année active, avec un compteur si `animate`. */
      function syncKpi(animate) {
        cancelKpi();
        const to = rowOf(activeYear()), from = { v: kpiNow.v, y: kpiNow.y };
        if (!animate || ctx.reduced) { kpiNow.v = to.hhi; kpiNow.y = to.year; writeKpi(); return; }
        kpiTw = anim.tween(t => { kpiNow.v = from.v + (to.hhi - from.v) * t; kpiNow.y = from.y + (to.year - from.y) * t; writeKpi(); }, 800, 'out');
      }
      /** Clic sur le KPI : rejoue l'évolution 2016 → année de l'étape, en parcourant les barres. */
      function replay() {
        const target = rows.findIndex(r => r.year === STEP_YEAR[curStep]);
        if (target <= 0 || ctx.reduced) return;
        cancelKpi();
        replayTw = anim.tween(t => {
          const f = t * target, i0 = Math.floor(f), i1 = Math.min(target, i0 + 1), k = f - i0;
          kpiNow.v = rows[i0].hhi + (rows[i1].hhi - rows[i0].hhi) * k; kpiNow.y = rows[i0].year + (rows[i1].year - rows[i0].year) * k;
          writeKpi();
          const cur = rows[Math.round(f)].year;
          svgSel.classed('is-hot', true); barSel.classed('is-cursor', r => r.year === cur); labSel.classed('is-cursor', d => d.year === cur);
        }, 2600, 'inOut');
        replayTw.done.then(() => { replayTw = null; cols.refresh(); syncKpi(false); });
      }
      kpiEl.addEventListener('click', replay);
      kpiEl.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); replay(); } });

      cols = mb.columns({
        hits, tip: ctx.tooltip, html: tipHtml, label: year => barLabel(rowOf(year)),
        paint(active) {                                                                       // année active (survol, focus ou verrou) : estompage + KPI
          svgSel.classed('is-hot', active !== null);
          barSel.classed('is-cursor', r => r.year === active);
          labSel.classed('is-cursor', d => d.year === active);
          syncKpi(true);
        }
      });

      /** Orange des segments Brésil de 2019 (étape ≥ 1) et 2024 (étape ≥ 2) : fondu de l'olive vers l'orange. */
      function setFills(animate) {
        brazilSegs.interrupt();
        const fill = d => (accentOn(d.year, curStep) ? ACC : d.color);
        if (animate && !ctx.reduced) brazilSegs.transition().duration(anim.ms(700)).ease(d3.easeCubicOut).attr('fill', fill);
        else brazilSegs.attr('fill', fill);
      }
      /** Légende : un clic isole un groupe de pays (data-iso sur le <svg>), un second clic revient. */
      function setIso(id) {
        iso = id;
        if (id) svgSel.attr('data-iso', id); else svgSel.attr('data-iso', null);
        legBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.series === id)));
      }
      legBtns.forEach(b => {
        b.addEventListener('click', () => { setIso(iso === b.dataset.series ? null : b.dataset.series); ctx.announce(iso ? SER.find(s => s.id === iso).label + ' isolé.' : 'Tous les groupes affichés.'); });
        b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') e.stopPropagation(); });   // activation native du bouton, sans avancer dans la présentation
      });

      /** Rendu de l'état i — IDEMPOTENT, sans mémoire. animate=false (ou reduced) : état final tout de suite. */
      function render(i, animate) {
        const a = !!animate && !ctx.reduced;
        curStep = i;
        filmTok++;
        base.forEach(h => show(h, true, a));
        show(hAnn19, i >= 1, a); show(hAnn24, i >= 2, a);
        svgSel.attr('data-lead', i === 1 ? '1' : null);
        setFills(a);
        syncKpi(a);
        ready = false; svgSel.classed('is-busy', true);
        const tok = filmTok, open = () => { if (tok === filmTok) { ready = true; svgSel.classed('is-busy', false); } };
        if (!a) open(); else Promise.all([hBars.done, hLabs.done]).then(open);
        if (i === 1) ctx.announce('En ' + ORANGE_YEARS[0] + ', le Brésil ne fournit plus que ' + kit.fr(rowOf(ORANGE_YEARS[0]).brazil_pct, 0) + N + '% des tonnes ; indice HHI ' + hhiTxt(rowOf(ORANGE_YEARS[0]).hhi) + '.');
        if (i === 2) ctx.announce('En ' + ORANGE_YEARS[1] + ', le Brésil fournit ' + kit.fr(rowOf(ORANGE_YEARS[1]).brazil_pct, 0) + N + '% des tonnes ; indice HHI ' + hhiTxt(rowOf(ORANGE_YEARS[1]).hhi) + '.');
      }
      function cancelAll() {
        filmTok++; cancelKpi(); brazilSegs.interrupt();
      }

      render(0, false);                                      // état de départ cohérent dès create() (jamais affiché avant enter())
      return {
        // enter() est appelée à CHAQUE entrée : retour à l'état caché puis état 0 (film seulement si on arrive en avançant)
        enter(opts) {
          cancelAll(); cols.reset(); setIso(null);
          shown.clear(); everything.forEach(h => h.reset());
          kpiNow.v = rowOf(STEP_YEAR[0]).hhi; kpiNow.y = STEP_YEAR[0]; writeKpi();
          render(0, !!opts.animate);
        },
        step(i, opts) { render(i, opts.animate); },
        leave() { cancelAll(); ctx.tooltip.hide(); },
        final() { cancelAll(); render(2, false); },
        destroy() { cancelAll(); cols.destroy(); }
      };
    }
  });
})();
