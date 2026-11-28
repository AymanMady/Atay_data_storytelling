/* ATAY — slide « menages » (extra, rang 27) — « Au marché, le kilo de sucre est passé de 25 à 40 MRU et n'a pas baissé avec le cours mondial »
 *
 * Slide NOUVELLE (reprise de la slide 16 de la version d'origine), dessinée en recette HARVEST R1 : carte blanche du graphique à gauche,
 * panneau olive à droite (KPI « +60 % » et points 01 / 02 / 03), navigation « 3e verre », feuille rognée, bloc olive décalé.
 * Graphique D3 : trois courbes en indices base 2019 = 100 (figure d'origine : figures/f14_menages_prix.png).
 * Données : data/menages.js (aucun nombre retapé) ; spécification : tools/reference/chart_specs/menages.md.
 *
 * ÉTAPES (steps: 3) — l'état FINAL (étape 3) est la figure d'origine
 *   0  le cadre (grille, axes, ligne « 100 » = base 2019) se dessine, puis la courbe de l'INFLATION (vert sauge, IPC : 127)
 *   1  le COURS MONDIAL converti en MRU se trace (pointillé gris : 144)
 *   2  le PRIX DE DÉTAIL du sucre (orange, le chiffre à retenir : 160) se trace par-dessus
 *   3  l'annotation « 2024 → 2025 : cours mondial −17 %, prix au marché 0 % (40 MRU/kg) » ; les deux derniers segments pulsent une fois
 *
 * INTERACTIONS
 *   • règle verticale accrochée à l'année + info-bulle (valeur brute et indice de chaque courbe visible) ; ← → Début Fin au clavier ;
 *   • les étiquettes directes sont la LÉGENDE CLIQUABLE : survol = la courbe est mise en avant (les autres s'estompent) + définition ;
 *     clic / Entrée / Espace = masquer ou afficher la courbe (jamais toutes) ; double-clic / Échap = tout réafficher ;
 *   • survol de l'annotation : surlignage des segments 2024 → 2025 et détail des deux variations ;
 *   • points du panneau (épingler) et KPI (le compteur repart) : kit HARVEST.
 * Moteur : step(i) idempotent (l'état dessiné ne dépend que de l'étape demandée) ; ctx.reduced / ?test / ?print = état final immédiat. */
(function () {
  'use strict';
  const A = window.ATAY, H = A.shared.harvest, L = A.shared.lignes, XC = A.shared.extrasC;
  const kit = A.kit, N = kit.NBSP;

  /* ── Mise en page (px de scène) ───────────────────────────────────────────────────────────────────────────────── */
  const GEOM = {
    chart: { left: 108, top: 298, width: 1138, height: 692 },     // carte blanche (zone du graphique = carte − 24 px de chaque côté)
    panel: { left: 1282, top: 298, width: 530, height: 692 },     // panneau olive
    source: { left: 108, top: 1006, width: 1704 }
  };
  const PX_PER_PT = 3;                      // épaisseur / diamètre des marques : points matplotlib de la figure d'origine × 3 (lisible en projection)
  const LABEL_COL = 322;                    // colonne des étiquettes directes, à droite du dernier point (le plus long : « (converti en MRU) : 144 »)
  const MARGIN = { top: 88, right: 0, bottom: 50, left: 104 };   // haut : légende d'origine sur 2 lignes ; gauche : graduations + libellé d'axe
  const STEP_TARGETS = [                    // état i → progression (0…1) de chaque élément ; l'état 3 est la figure d'origine
    { frame: 1, ipc: 1, monde: 0, detail: 0, ann: 0 },
    { frame: 1, ipc: 1, monde: 1, detail: 0, ann: 0 },
    { frame: 1, ipc: 1, monde: 1, detail: 1, ann: 0 },
    { frame: 1, ipc: 1, monde: 1, detail: 1, ann: 1 }
  ];
  const ZERO = { frame: 0, ipc: 0, monde: 0, detail: 0, ann: 0, halo: 0 };
  const ENTRY_LEAD = 800;                   // ms nominales : la 1re courbe attend la fin du cadre
  const DRAW_MS = 1500, UNDRAW_MS = 600;    // tracé d'une courbe / retrait (étape précédente)

  /* ── Question « À votre avis ? » (réponse = le message du titre : le prix au marché n'a pas baissé) ───────────────── */
  function buildPredict() {
    const D = A.data && A.data.menages;
    if (!D) return null;
    const f = D.facts, an = D.annotation, kg = N + 'MRU/kg';
    const down = Math.abs(an.worldChangePct);
    return {
      prompt: 'En 2025, le cours mondial du sucre a baissé de ' + down + N + '%. De combien le prix du kilo au marché a-t-il baissé' + N + '?',
      options: [
        { t: kit.signed(an.worldChangePct), ok: false,
          why: 'Ce serait une répercussion immédiate et complète. Or le prix au marché est resté à ' + f.retailMruKg2025 + kg + ', comme en 2024.' },
        { t: '−8' + N + '%', ok: false,
          why: 'Même une demi-répercussion n’a pas eu lieu : le prix de détail vaut ' + f.retailMruKg2024 + kg + ' en 2024 et ' + f.retailMruKg2025 + kg + ' en 2025.' },
        { t: '−3' + N + '%', ok: false,
          why: 'Pas la moindre baisse, même légère : le kilo est resté à ' + f.retailMruKg2025 + kg + '.' },
        { t: kit.fr(an.retailChangePct) + N + '%', ok: true,
          why: 'Le prix reste à ' + f.retailMruKg2025 + kg + ' (variation ' + kit.fr(an.retailChangePct) + N + '%) alors que le cours mondial recule de ' + down + N + '%.' }
      ],
      after: 'Le prix suit le cours mondial à la hausse (r = ' + kit.fr(f.correlationR, 2) + ', environ ' + f.correlationLagMonths + ' mois de retard), pas à la baisse.'
    };
  }

  ATAY.defineSlide({
    id: 'menages',
    title: (A.data && A.data.menages) ? A.data.menages.meta.title : 'Au marché, le kilo de sucre est passé de 25 à 40 MRU et n’a pas baissé avec le cours mondial',
    short: 'Prix au marché',
    steps: 3,
    transition: 'slide',
    duration: 40,
    predict: buildPredict(),
    css: XC.css('menages') + `
#slide-menages .h-r1 .h-title { left: 273px; top: 113px; width: 1500px; }
#slide-menages .h-source { font-size: 22px; line-height: 1.3; }
#slide-menages .x-guide { pointer-events: none; }
#slide-menages .x-cur { pointer-events: none; }
#slide-menages .x-ann { cursor: help; outline: none; }
#slide-menages .x-ann .x-ann-bg { fill: var(--accent); fill-opacity: 0; transition: fill-opacity .2s ease; }
#slide-menages .x-ann:hover .x-ann-bg, #slide-menages .x-ann:focus-visible .x-ann-bg { fill-opacity: .12; }
#slide-menages .x-ann:focus-visible .x-ann-bg { stroke: var(--olive); stroke-width: 3; }
#slide-menages .x-hint { font-size: 22px; fill: var(--text-soft); pointer-events: none; stroke: #fff; stroke-width: 6px; stroke-linejoin: round; paint-order: stroke; }
html.is-print #slide-menages .x-hint { display: none; }
`,
    create(ctx) {
      const { d3, charts } = ctx, C = charts.colors;
      const D = ctx.data.menages;
      if (!D) throw new Error('data/menages.js manquant (ATAY.data.menages).');
      const fr = kit.fr;

      /* ── Données ─────────────────────────────────────────────────────────────────────────────────────────────── */
      const series = D.series.slice().sort((a, b) => a.order - b.order);        // ordre de dessin : monde, ipc, detail (la dernière au-dessus)
      const byId = {}; series.forEach(s => { byId[s.id] = s; });
      const years = series[0].values.map(v => v.year), n = years.length, firstYear = years[0], lastYear = years[n - 1];
      const F = D.facts, ANN = D.annotation, P = D.panelOriginal;
      const rawOf = (s, year) => s.values.find(v => v.year === year);
      const defs = {                                                              // définitions courtes (info-bulle des étiquettes) : textes de data/menages.js
        detail: 'Médiane annuelle de ' + F.panelMarkets.length + ' marchés suivis sans interruption par le PAM (' + F.panelMarkets.join(', ') + ').',
        monde: 'Sucre brut (Pink Sheet, Banque mondiale) multiplié par le taux de change MRU/USD (FAOSTAT).',
        ipc: 'Indice des prix à la consommation (Banque mondiale, base 2010 = 100).'
      };
      const rawFmt = (s, v) => (s.id === 'ipc' ? fr(v.raw, 1) + ' (base 2010 = 100)' : fr(v.raw, 1) + N + 'MRU/kg');
      const summary = 'Graphique en courbes, indices base ' + D.meta.baseYear + ' = 100, de ' + firstYear + ' à ' + lastYear + ' : prix de détail du sucre ' +
        byId.detail.last.index + ', cours mondial converti en MRU ' + byId.monde.last.index + ', inflation ' + byId.ipc.last.index + ' ; entre ' + ANN.from + ' et ' + ANN.to +
        ' le cours mondial baisse de ' + Math.abs(ANN.worldChangePct) + ' % et le prix au marché reste à ' + ANN.retailMruKg2025 + ' MRU/kg.';

      /* ── DOM : recette R1 du kit HARVEST (titre, carte, panneau, navigation, feuille, bloc) ───────────────────────── */
      const key = kit.esc(F.retailMruKg2019 + ' à ' + F.retailMruKg2024 + ' MRU');          // « 25 à 40 MRU » : mot-clé en couleur d'accent
      const titleHtml = XC.typo(kit.esc(D.meta.title).replace(key, '<span class="h-acc">' + key + '</span>'));
      const pn = XC.panelFrom(P, { prefix: '+' });
      ctx.root.innerHTML = H.r1({
        id: 'menages', title: titleHtml, titleSize: 71,
        chart: { label: summary, html: '<p class="x-caption">' + XC.typo(kit.esc(D.meta.subtitleOriginal)) + '</p>' },
        kpi: pn.kpi, points: pn.points,
        source: XC.typo(kit.esc(D.meta.sourceOriginal)),
        geom: GEOM
      });
      const hv = H.activate(ctx.root, ctx);
      const root = ctx.root;
      root.querySelector('.h-chart').setAttribute('data-no-nav', '');
      root.querySelector('.h-points').insertAdjacentHTML('beforebegin',
        '<p class="x-kicker" data-anim="fade" data-delay="1500">' + kit.esc(P.heading) + '</p>');

      /* ── Graphique SVG (px de scène, 1 unité = 1 px) ─────────────────────────────────────────────────────────── */
      const zone = H.chartZone(root), size = H.chartSize(root);
      const c = charts.svg(zone, { w: size.w || 1090, h: size.h || 644, margin: MARGIN, label: summary });
      c.svg.attr('class', 'x-chart');
      const x0 = 36, x1 = c.iw - LABEL_COL, stepPx = (x1 - x0) / (n - 1);
      const sx = d3.scaleLinear().domain([firstYear, lastYear]).range([x0, x1]);
      const sy = d3.scaleLinear().domain([D.axis.y.min, D.axis.y.max]).range([c.ih, 0]);

      // grille (sous les courbes, sur toute la largeur, y compris sous les étiquettes), graduations, ligne de base 100, axes gauche et bas
      charts.axisY(c, sy, { tickValues: D.axis.y.ticks, grid: c.iw, x: 0, size: 22, pad: 16, format: charts.fmt(',.0f') });
      const gridLines = c.g.select('.grid').selectAll('line').attr('stroke-width', 2);
      const xTickYears = D.axis.x.ticks.filter((y, i) => D.axis.x.tickLabels[i] !== '').concat([lastYear]);   // années paires + 2025 (amélioration de lisibilité)
      const xAxis = charts.axisX(c, sx, { y: c.ih, tickValues: xTickYears, format: String, size: 22, pad: 14 });
      xAxis.select('.domain').remove();
      const rule = s => s.attr('stroke', C.axis).attr('stroke-width', 2.4).attr('stroke-linecap', 'butt');
      const base100 = rule(c.g.append('line').attr('class', 'x-base').attr('x1', 0).attr('x2', c.iw).attr('y1', sy(D.baseline.value)).attr('y2', sy(D.baseline.value)));
      const axisL = rule(c.g.append('line').attr('class', 'x-axis').attr('x1', 0).attr('x2', 0).attr('y1', c.ih).attr('y2', 0));
      const axisB = rule(c.g.append('line').attr('class', 'x-axis').attr('x1', 0).attr('x2', c.iw).attr('y1', c.ih).attr('y2', c.ih));
      const yLabel = c.g.append('text').attr('class', 'x-ylabel').attr('transform', 'translate(-80,' + c.ih / 2 + ') rotate(-90)')
        .attr('text-anchor', 'middle').attr('font-size', 24).attr('fill', C.text).text(D.axis.y.label);
      const tickTexts = c.g.selectAll('.axis .tick text');

      // repère vertical et halos (sous les courbes)
      const guide = c.g.append('line').attr('class', 'x-guide').attr('y1', 0).attr('y2', c.ih).attr('stroke', C.axis).attr('stroke-width', 2.5)
        .attr('stroke-dasharray', '6 6').attr('opacity', 0);
      const segment = s => d3.line()([[sx(ANN.from), sy(rawIndex(s, ANN.from))], [sx(ANN.to), sy(rawIndex(s, ANN.to))]]);
      function rawIndex(s, year) { return rawOf(s, year).index; }
      const halos = [byId.monde, byId.detail].map(s => c.g.append('path').attr('class', 'x-halo').attr('data-series', s.id).attr('d', segment(s)).attr('fill', 'none')
        .attr('stroke', s.color).attr('stroke-width', 36).attr('stroke-linecap', 'round').attr('opacity', 0).attr('pointer-events', 'none'));

      // courbes : un groupe par série (courbe révélée de gauche à droite par un rideau + marqueurs qui « pop » à son passage)
      const line = d3.line().x(d => sx(d.year)).y(d => sy(d.index)).curve(d3.curveLinear);
      const layer = c.g.append('g').attr('class', 'x-series');
      const parts = {};
      series.forEach(s => {
        const w = s.widthPt * PX_PER_PT, r0 = (s.markerPt + 1) * PX_PER_PT / 2;
        const wrap = layer.append('g').attr('class', 'x-dim').attr('data-series', s.id);
        const clip = c.defs.append('clipPath').attr('id', 'menages-clip-' + s.id).append('rect').attr('x', x0 - 14).attr('y', -40).attr('height', c.ih + 80).attr('width', 0);
        const gl = wrap.append('g').attr('class', 'x-clip').attr('clip-path', 'url(#menages-clip-' + s.id + ')');
        gl.append('path').attr('class', 'x-line').attr('data-series', s.id).attr('fill', 'none').attr('stroke', s.color).attr('stroke-width', w)
          .attr('stroke-linejoin', 'round').attr('stroke-linecap', s.dash ? 'butt' : 'round')
          .attr('stroke-dasharray', s.dash ? s.dash.map(k => k * w).join(' ') : null).attr('d', line(s.values));
        const dots = wrap.append('g').attr('class', 'x-dots').selectAll('circle').data(s.values).join('circle')
          .attr('class', 'x-dot').attr('data-series', s.id).attr('data-year', d => d.year).attr('data-value', d => d.index).attr('data-raw', d => d.raw.toFixed(3))
          .attr('cx', d => sx(d.year)).attr('cy', d => sy(d.index)).attr('r', r0).attr('fill', s.color).attr('aria-hidden', 'true');
        parts[s.id] = { s, wrap, clip, gl, dots, r0, w };
      });

      // curseur : pastilles agrandies des séries visibles à l'année survolée
      const cursorG = c.g.append('g').attr('class', 'x-cur');
      const cursorDots = {};
      series.forEach(s => { cursorDots[s.id] = cursorG.append('circle').attr('class', 'x-cur-dot').attr('data-series', s.id).attr('r', parts[s.id].r0 + 4)
        .attr('fill', s.color).attr('stroke', '#fff').attr('stroke-width', 3).attr('opacity', 0); });

      // zone de survol / clavier : tout le tracé (une cible, n colonnes virtuelles) ; les étiquettes et l'annotation sont au-dessus
      const hit = c.g.append('rect').attr('class', 'x-hit').attr('x', x0 - stepPx / 2).attr('y', 0).attr('width', x1 - x0 + stepPx).attr('height', c.ih)
        .attr('tabindex', -1).attr('role', 'img').attr('data-no-nav', '').attr('aria-label', summary + ' Flèches gauche et droite : parcourir les années.');

      // étiquettes directes = légende cliquable (le texte exact de la figure : data/menages.js → labelLines)
      const labels = c.g.append('g').attr('class', 'x-labels');
      series.forEach(s => {
        const p = parts[s.id], size = s.labelBold ? 26 : 24, lh = size * 1.22, lines = s.labelLines;
        const lx = sx(lastYear) + p.r0 + 20, ly = sy(s.last.index + s.labelDy);
        const g = labels.append('g').attr('class', 'x-lab').attr('data-series', s.id).attr('role', 'button').attr('tabindex', -1).attr('aria-pressed', 'true')
          .attr('data-no-nav', '').attr('aria-label', 'Courbe « ' + lines.join(' ') + ' » : masquer ou afficher').style('--c', s.color);
        const inner = g.append('g').attr('class', 'x-lab-in');
        inner.append('rect').attr('class', 'x-lab-bg').attr('rx', 12);
        const tg = inner.append('g').attr('class', 'x-lab-text');
        lines.forEach((ln, k) => tg.append('text').attr('x', lx).attr('y', ly + (k - (lines.length - 1) / 2) * lh).attr('dominant-baseline', 'central')
          .attr('font-size', size).attr('font-weight', s.labelBold ? 700 : 400).attr('fill', s.labelColor)
          .attr('stroke', '#fff').attr('stroke-width', 6).attr('stroke-linejoin', 'round').style('paint-order', 'stroke').text(ln));
        p.lab = g; p.labIn = inner; p.labText = tg;
      });
      const labelX = sx(lastYear) + 34;
      const hint = c.g.append('text').attr('class', 'x-hint').attr('aria-hidden', 'true');
      ['Cliquez sur une', 'étiquette pour masquer', 'ou afficher la courbe'].forEach((t, k) => hint.append('tspan').attr('x', sx(lastYear) + 22).attr('y', sy(72) + (k - 1) * 28).text(t));

      // annotation (état 3) : texte exact de la figure, sur deux lignes (coupées à la virgule) dans le bas du tracé ; révélée par un rideau (clipPath)
      const annCx = x0 + 330, annY = sy(70), annParts = ANN.text.split(', ');
      const ann = c.g.append('g').attr('class', 'x-ann').attr('role', 'img').attr('tabindex', -1).attr('data-no-nav', '').attr('aria-label', ANN.text);
      const annBg = ann.append('rect').attr('class', 'x-ann-bg').attr('rx', 12);
      const annClip = c.defs.append('clipPath').attr('id', 'menages-clip-ann').append('rect').attr('y', annY - 40).attr('height', 80).attr('width', 0);
      const annText = ann.append('text').attr('class', 'x-ann-text').attr('data-role', 'annotation').attr('text-anchor', 'middle')
        .attr('font-size', 24).attr('font-weight', ANN.bold ? 700 : 400).attr('fill', ANN.color)
        .attr('stroke', '#fff').attr('stroke-width', 6).attr('stroke-linejoin', 'round').style('paint-order', 'stroke').attr('clip-path', 'url(#menages-clip-ann)');
      annParts.forEach((t, k) => annText.append('tspan').attr('x', annCx).attr('y', annY + (k - 0.5) * 30).attr('dominant-baseline', 'central')
        .text(k < annParts.length - 1 ? t + ', ' : t));
      let annBox = { x: annCx - 240, w: 480 };

      /** Mesure les textes (après chargement des polices) : fonds des étiquettes, largeur de l'annotation. */
      function fit() {
        series.forEach(s => {
          const p = parts[s.id], b = p.labText.node().getBBox();
          p.labIn.select('.x-lab-bg').attr('x', b.x - 12).attr('y', b.y - 8).attr('width', b.width + 24).attr('height', b.height + 16);
        });
        const b = annText.node().getBBox();
        annBox = { x: b.x, w: b.width };
        annBg.attr('x', b.x - 14).attr('y', b.y - 8).attr('width', b.width + 28).attr('height', b.height + 16);
        annClip.attr('x', b.x - 4);
        paint();
      }

      /* ── paint : dessine tout à partir de l'état S (progression 0…1 de chaque élément) ─────────────────────────── */
      const S = Object.assign({}, ZERO);
      const ramp = L.ramp;
      const drawn = (sel, len, p) => sel.attr('stroke-dasharray', p >= 1 ? null : len).attr('stroke-dashoffset', p >= 1 ? null : len * (1 - p));
      let labelState = '';
      function paint() {
        const f = S.frame;
        gridLines.attr('opacity', (d, i) => ramp(f, i * 0.05, 0.45 + i * 0.05));
        drawn(base100, c.iw, ramp(f, 0.1, 0.8)); drawn(axisL, c.ih, ramp(f, 0, 0.6)); drawn(axisB, c.iw, ramp(f, 0, 0.7));
        tickTexts.attr('opacity', ramp(f, 0.35, 0.9)); yLabel.attr('opacity', ramp(f, 0.35, 0.9)); hint.attr('opacity', ramp(f, 0.8, 1) * 0.9);
        let state = '';
        series.forEach(s => {
          const p = S[s.id], st = parts[s.id];
          st.gl.attr('clip-path', p >= 1 ? null : 'url(#menages-clip-' + s.id + ')');
          st.clip.attr('width', (x1 - x0 + 28) * p);
          st.dots.each(function (d) {
            const at = (sx(d.year) - x0) / (x1 - x0) * 0.86, t = ramp(p, at, at + 0.16);
            this.setAttribute('r', t >= 1 ? st.r0 : st.r0 * L.popScale(t));
            this.setAttribute('opacity', t >= 1 ? 1 : ramp(t, 0, 0.3));
          });
          const o = ramp(p, 0.8, 1);
          st.labIn.attr('opacity', o).attr('transform', o >= 1 ? null : 'translate(' + (-14 * (1 - o)).toFixed(2) + ',0)');
          st.lab.classed('is-idle', p < 0.99).attr('tabindex', p >= 0.99 ? 0 : -1);
          state += p >= 0.99 ? '1' : '0';
        });
        annClip.attr('width', annBox.w * S.ann + 8);
        ann.attr('opacity', S.ann > 0 ? 1 : 0).style('pointer-events', S.ann >= 0.99 ? null : 'none').attr('tabindex', S.ann >= 0.99 ? 0 : -1);
        halos.forEach(h => h.attr('opacity', 0.3 * S.halo));
        hit.attr('tabindex', f >= 0.99 ? 0 : -1);
        if (state !== labelState) { labelState = state; hideCursor(); }
      }

      /* ── Légende cliquable : masquer / afficher une courbe (jamais toutes), mise en avant au survol ───────────── */
      const off = new Set();                                      // courbes masquées par l'utilisateur (état d'interface, remis à zéro à chaque entrée)
      const stepVisible = i => series.filter(s => STEP_TARGETS[i][s.id] > 0);
      function applyOff() {
        series.forEach(s => {
          const o = off.has(s.id);
          parts[s.id].wrap.classed('is-off', o);
          parts[s.id].lab.classed('is-off', o).attr('aria-pressed', o ? 'false' : 'true');
        });
      }
      function toggle(id) {
        if (off.has(id)) off.delete(id);
        else if (stepVisible(curStep).filter(s => !off.has(s.id)).length > 1) off.add(id);     // au moins une courbe reste affichée
        else return;
        applyOff(); hideCursor();
        setFocus(off.has(id) ? null : id);                               // une courbe masquée ne met rien en avant
        ctx.announce('Courbe « ' + byId[id].labelText + ' » ' + (off.has(id) ? 'masquée.' : 'affichée.'));
      }
      function resetOff() { if (off.size) { off.clear(); applyOff(); ctx.announce('Toutes les courbes sont affichées.'); } }
      function setFocus(id) {
        c.svg.classed('has-focus', !!id);
        series.forEach(s => { const on = s.id === id; parts[s.id].wrap.classed('is-focus', on); parts[s.id].lab.classed('is-focus', on); });
      }
      function labelTip(s) {
        const v = rawOf(s, lastYear);
        return '<span class="x-head">' + kit.esc(s.name) + '</span>' + kit.esc(defs[s.id]) +
          '<span class="x-sub">' + lastYear + ' : ' + rawFmt(s, v) + ' · indice ' + v.index + '<br>Cliquer : masquer ou afficher la courbe</span>';
      }
      series.forEach(s => {
        const g = parts[s.id].lab;
        const showTip = (x, y) => { setFocus(s.id); ctx.tooltip.show(labelTip(s), x, y); };
        g.on('pointerenter', e => { if (e.pointerType === 'mouse') { const p = kit.stagePoint(e); showTip(p.x, p.y); } })
          .on('pointermove', e => { if (e.pointerType === 'mouse') { const p = kit.stagePoint(e); ctx.tooltip.move(p.x, p.y); } })
          .on('pointerleave', () => { setFocus(null); ctx.tooltip.hide(); })
          .on('focus', function () { if (this.matches(':focus-visible')) { const p = kit.stageCenter(this); showTip(p.x - 60, p.y + 24); } })
          .on('blur', () => { setFocus(null); ctx.tooltip.hide(); })
          .on('click', () => toggle(s.id))
          .on('dblclick', () => resetOff())
          .on('keydown', e => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); toggle(s.id); }
            else if (e.key === 'Escape' && off.size) { e.preventDefault(); resetOff(); }
          });
      });

      /* ── Repère vertical et info-bulle des années ──────────────────────────────────────────────────────────── */
      const visibleSeries = () => series.filter(s => S[s.id] >= 0.99 && !off.has(s.id));
      function tipHtml(i) {
        const year = years[i];
        let h = '<span class="x-head">' + year + '</span>';
        visibleSeries().slice().reverse().forEach(s => {                       // détail, ipc, monde : l'ordre de lecture de l'encadré d'origine
          const v = s.values[i];
          h += XC.row(s.dash ? 'dash' : 'line', s.color, kit.esc(s.name) + ' : <b>' + rawFmt(s, v) + '</b> · indice ' + v.index);
        });
        if (year === D.meta.baseYear) h += '<span class="x-sub">Base 100 : toutes les séries valent 100 en ' + year + '.</span>';
        if ((year === ANN.from || year === ANN.to) && S.monde >= 0.99 && S.detail >= 0.99) {
          h += '<span class="x-sub">Variation ' + ANN.from + ' → ' + ANN.to + ' : cours mondial ' + kit.signed(ANN.worldChangePct) + ', prix au marché ' + kit.signed(ANN.retailChangePct) + '</span>';
        }
        return h;
      }
      const plain = html => { const t = document.createElement('div'); t.innerHTML = html.replace(/<br>|<\/span>/g, '. '); return (t.textContent || '').replace(/\s+/g, ' ').trim(); };
      function showCursor(i, via, evt) {
        const px = sx(years[i]);
        guide.attr('x1', px).attr('x2', px).attr('opacity', 1);
        const vis = visibleSeries();
        series.forEach(s => cursorDots[s.id].attr('cx', px).attr('cy', sy(s.values[i].index)).attr('opacity', vis.indexOf(s) >= 0 ? 1 : 0));
        const html = tipHtml(i), org = XC.origin(zone, root);
        const pt = via === 'pointer' ? kit.stagePoint(evt) : { x: org.x + MARGIN.left + px, y: org.y + MARGIN.top + sy(vis.length ? vis[vis.length - 1].values[i].index : 100) - 150 };
        ctx.tooltip.show(html, pt.x, pt.y);
        if (via === 'key') ctx.announce(plain(html));
      }
      function hideCursor() {
        guide.attr('opacity', 0);
        series.forEach(s => cursorDots[s.id].attr('opacity', 0));
        ctx.tooltip.hide();
      }
      const indexAt = evt => {
        const org = XC.origin(zone, root), lx = kit.stagePoint(evt).x - org.x - MARGIN.left;
        const i = Math.round((lx - x0) / stepPx);
        return i < 0 || i > n - 1 ? -1 : i;
      };
      const scrub = XC.scrub({ hit, ctx, count: n, indexAt, show: showCursor, hide: hideCursor, ready: () => S.frame >= 0.99, ns: 'menages' });

      /* ── Annotation : survol / focus = les deux derniers segments sont mis en évidence + détail des variations ──── */
      let pulseTok = 0;
      function annTip() {
        const m = byId.monde, d = byId.detail, a = (s, y) => rawOf(s, y).raw;
        return '<span class="x-head">' + ANN.from + ' → ' + ANN.to + '</span>' +
          XC.row('dash', m.color, 'Cours mondial : ' + fr(a(m, ANN.from), 1) + ' → ' + fr(a(m, ANN.to), 1) + N + 'MRU/kg (<b>' + kit.signed(ANN.worldChangePct) + '</b>)') +
          XC.row('line', d.color, 'Prix au marché : ' + fr(a(d, ANN.from), 1) + ' → ' + fr(a(d, ANN.to), 1) + N + 'MRU/kg (<b>' + kit.signed(ANN.retailChangePct) + '</b>)');
      }
      const annOn = (x, y) => { pulseTok++; tl.to({ halo: 1 }, { halo: { dur: 250 } }, true); ctx.tooltip.show(annTip(), x, y); };
      const annOff = () => { pulseTok++; tl.to({ halo: 0 }, { halo: { dur: 350 } }, true); ctx.tooltip.hide(); };
      ann.on('pointerenter', e => { if (e.pointerType === 'mouse' && S.ann >= 0.99) { const p = kit.stagePoint(e); annOn(p.x, p.y); } })
        .on('pointermove', e => { if (e.pointerType === 'mouse') { const p = kit.stagePoint(e); ctx.tooltip.move(p.x, p.y); } })
        .on('pointerleave', annOff)
        .on('focus', function () { if (this.matches(':focus-visible')) { const p = kit.stageCenter(this); annOn(p.x, p.y - 150); } })
        .on('blur', annOff);

      /* ── Chorégraphie : les étapes visent des valeurs de S (idempotent), le tracé se fait par tweens annulables ─── */
      const tl = L.timeline(ctx, S, paint);
      let curStep = 0;
      function specsFor(t) {
        const entry = S.frame < 0.5, sp = { frame: { dur: 1000 } };
        ['ipc', 'monde', 'detail'].forEach(id => { sp[id] = { dur: t[id] < S[id] ? UNDRAW_MS : DRAW_MS, delay: entry && id === 'ipc' ? ENTRY_LEAD : 0 }; });
        sp.ann = { dur: t.ann < S.ann ? 400 : 800, delay: t.ann > S.ann ? 350 : 0 };
        return sp;
      }
      /** Annotation révélée : les derniers segments pulsent une fois (halo transitoire, jamais permanent). */
      function pulse() {
        const tok = ++pulseTok;
        tl.to({ halo: 1 }, { halo: { dur: 700, delay: 1000 } }, true).then(() => {
          if (tok === pulseTok) tl.to({ halo: 0 }, { halo: { dur: 1100, delay: 250 } }, true);
        });
      }
      function render(i, animate) {
        const a = !!animate && !ctx.reduced, wasAnn = S.ann;
        curStep = i;
        series.forEach(s => { if (STEP_TARGETS[i][s.id] > 0 && S[s.id] < 0.5 && off.has(s.id)) off.delete(s.id); });   // une courbe qui entre en scène est affichée
        if (!stepVisible(i).some(s => !off.has(s.id))) { off.clear(); }
        applyOff();
        const t = STEP_TARGETS[i];
        tl.to(t, specsFor(t), a);
        if (i >= 3 && a && wasAnn < 0.5) pulse();
        else if (i < 3) { pulseTok++; tl.to({ halo: 0 }, { halo: { dur: 200 } }, a); }
      }

      document.fonts && document.fonts.ready.then(fit);
      fit();
      render(0, false);

      return {
        // enter() : appelée à CHAQUE entrée → tout est remis à zéro, puis l'état 0 (cadre puis courbe de l'inflation)
        enter(opts) {
          tl.stop(); pulseTok++; scrub.hide(); setFocus(null); off.clear();
          Object.assign(S, ZERO); paint();
          render(0, !!opts.animate);
        },
        step(i, opts) { render(i, opts.animate); },
        leave() { tl.settle(); pulseTok++; S.halo = 0; paint(); scrub.hide(); setFocus(null); ctx.tooltip.hide(); },
        final() { tl.stop(); pulseTok++; off.clear(); S.halo = 0; render(3, false); },
        destroy() { tl.stop(); scrub.destroy(); hv.destroy(); }
      };
    }
  });
})();
