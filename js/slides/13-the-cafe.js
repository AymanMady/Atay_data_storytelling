/* ATAY — slide « the-cafe » — Canva 12 : THÉ OU CAFÉ ?
 * Deux panneaux d'une même figure (figures/f17_the_cafe.png), redessinés en D3 à partir de data/the-cafe.js :
 *   état 0 (= slide Canva 12) : « Importations, 2015–2025 » — barres appariées thé / café, rapports « ×N » en orange ;
 *   état 1 (bonus de l'auteur, hors Canva) : le groupe glisse vers la gauche et le panneau « Disponibilité (FAO), 2023 » entre
 *                                           (Mauritanie vs médiane mondiale, « 8 × plus de thé », « 7 × plus de café »).
 * Interactions : survol / focus d'une paire (info-bulle thé, café, rapport) · légende cliquable (isole thé ou café) ·
 *                survol d'une barre FAO ou d'une bulle orange (info-bulle). Tout est utilisable au clavier.
 * Dessin : fonctions paint(v) pures + reveal() (js/slides/_shared-cafe-kg.js) → étapes idempotentes et réversibles. */
ATAY.defineSlide({
  id: "the-cafe",
  title: "Le monde boit du café, la Mauritanie du thé : 13 t de thé importées pour 1 t de café",
  short: "Thé ou café ?",
  steps: 1,
  transition: "slide",
  duration: 35,
  // « À votre avis ? » : la bonne réponse est le « 13 » du titre (rapport des moyennes 2023–2025) ; tout vient de data/the-cafe.js.
  predict: (function () {
    const kit = ATAY.kit, F = ATAY.data['the-cafe'].titleFacts, N = kit.NBSP;
    const tea = kit.fr(F.ratioMeans2023_2025.teaTMean) + N + 't', cafe = kit.fr(F.ratioMeans2023_2025.cafeTMean) + N + 't';
    const first = F.ratioMeans2015_2017.label, last = F.ratioMeans2023_2025.label;
    return {
      prompt: 'À votre avis, pour 1' + N + 'tonne de café importée, combien de tonnes de thé&nbsp;?',
      options: [
        { t: '3' + N + 't', ok: false, why: 'Beaucoup trop peu : en moyenne sur 2023–2025, la Mauritanie importe ' + tea + ' de thé pour ' + cafe + ' de café.' },
        { t: '50' + N + 't', ok: false, why: 'Beaucoup trop : même en 2015, le rapport n’était que de ×24 ; il est de ×12 en 2025*.' },
        { t: last + N + 't', ok: true, why: 'Exact : ' + tea + ' de thé pour ' + cafe + ' de café en moyenne sur 2023–2025, soit ' + last + N + 't de thé pour 1' + N + 't de café.' }
      ],
      after: 'Le rapport baisse (de ' + first + ' à ' + last + ' tonnes de thé pour 1 tonne de café entre 2015–2017 et 2023–2025) : le café progresse, mais il part de très bas.'
    };
  })(),
  css: `
#slide-the-cafe .courbe-title { left:253.24px; top:82.32px; width:1517.15px; margin-top:-2.56px; }
/* La figure occupe toute la scène : ses coordonnées sont celles de la slide Canva (px de scène). Seules les marques captent la souris. */
#slide-the-cafe .chart-zone { left:0; top:0; width:1920px; height:1080px; z-index:30; pointer-events:none; }
#slide-the-cafe .hit { pointer-events:all; }
#slide-the-cafe .band, #slide-the-cafe .bar-r, #slide-the-cafe .callout { cursor:default; outline:none; }
#slide-the-cafe .band { fill:transparent; }
#slide-the-cafe .band:focus-visible { fill:rgba(100,139,51,.10); stroke:var(--olive); stroke-width:4; }
#slide-the-cafe .bar-r:focus-visible { stroke:var(--olive); stroke-width:4; }
#slide-the-cafe .callout:focus-visible { outline:4px solid var(--olive); outline-offset:6px; }
/* Légende cliquable */
#slide-the-cafe .legend-item { cursor:pointer; outline:none; }
#slide-the-cafe .legend-item .legend-hit { fill:transparent; stroke:transparent; stroke-width:4; rx:10; }
#slide-the-cafe .legend-item:hover .legend-hit { fill:rgba(100,139,51,.08); }
#slide-the-cafe .legend-item:focus-visible .legend-hit { stroke:var(--olive); }
#slide-the-cafe .legend-item .legend-ul { opacity:0; transition:opacity .2s ease; }
#slide-the-cafe .legend-item:hover .legend-ul, #slide-the-cafe .legend-item[aria-pressed="true"] .legend-ul { opacity:1; }
/* Mise en évidence : la paire (ou le groupe) survolée reste nette, les autres s'estompent ; la légende isole une série. */
#slide-the-cafe .pair, #slide-the-cafe .grp { transition:opacity .22s ease; }
#slide-the-cafe .chart-zone.has-pair .pair:not(.is-on), #slide-the-cafe .chart-zone.has-grp .grp:not(.is-on) { opacity:.5; }
#slide-the-cafe .bar-tea, #slide-the-cafe .bar-coffee { transition:opacity .25s ease; }
#slide-the-cafe .val-tea, #slide-the-cafe .val-coffee { transition:fill-opacity .25s ease; }
#slide-the-cafe .chart-zone[data-iso="tea"] .bar-coffee { opacity:.2; }
#slide-the-cafe .chart-zone[data-iso="coffee"] .bar-tea { opacity:.2; }
#slide-the-cafe .chart-zone[data-iso="tea"] .val-coffee, #slide-the-cafe .chart-zone[data-iso="coffee"] .val-tea { fill-opacity:.2; }
/* Info-bulle */
#slide-the-cafe .atay-tip .tl { display:flex; align-items:center; gap:10px; margin-top:4px; white-space:nowrap; }
#slide-the-cafe .atay-tip .sw { flex:none; width:18px; height:18px; border-radius:3px; }
#slide-the-cafe .atay-tip small { font-size:22px; color:var(--text-soft); }
#slide-the-cafe .atay-tip .tr { color:var(--accent); font-weight:700; white-space:normal; }
#slide-the-cafe .atay-tip .note { margin-top:6px; padding-top:6px; border-top:1px solid var(--grid); font-size:22px; color:var(--text-soft); white-space:normal; }
`,
  create(ctx) {
    const { d3, kit, charts } = ctx, C = charts.colors, K = ATAY.cafeKg, E = K.E, seg = K.seg;
    const D = ctx.data['the-cafe'], COL = D.meta.colors, PL = D.panels.left, PR = D.panels.right;
    const NB = kit.NBSP, TIMES = kit.TIMES;
    const root = ctx.root;

    root.innerHTML = `
    <div class="block block-olive courbe-block-l" data-anim="left" data-delay="0" data-dur="800" data-loop="float" data-loop-amp="6"></div>
    <img class="leaf courbe-leaf-r" src="${kit.asset('img/leaf.webp')}" alt="" aria-hidden="true" draggable="false" data-anim="drop" data-delay="250" data-dur="900" data-loop="sway">
    <div class="chart-zone"></div>
    <div class="tx title ts-slide-title courbe-title" data-anim="rise" data-delay="500" data-dur="800"><p>${kit.esc(D.meta.title)}</p></div>
`;
    const zone = root.querySelector('.chart-zone');

    /* ── Géométrie (px de scène) ───────────────────────────────────────────────────────────────────────────────
       Panneau de gauche = celui de la slide Canva 12, mesuré sur la figure d'origine puis vérifié sur ref-12.png (spec §6) ;
       panneau de droite = sa position « hors slide » (la figure entière est posée à l'échelle 0,7433 de la slide Canva). */
    const L = { axisX: 632.2, base: 920.1, perKt: 23.87, perYear: 67.27, x2015: 672.3, endX: 1385.5 };
    const R = { axisX: 1484.0, perKg: 137.84, endX: 1915.5, centers: [1589.1, 1809.2], barW: 83.2, barOff: 44.0 };
    const SHIFT = 267.8;                                   // glissement du groupe à l'état 1 (la figure entière tient entre le bloc et la feuille)
    const BAR_W = 0.38 * L.perYear;                        // largeur d'une barre de la paire : 0,38 an
    const LABEL_LIFT_KT = 0.7;                             // « ×N » : ligne de base à (barre de thé + 0,7 millier de tonnes)
    const FS = { tick: 26, panel: 27, legend: 25, annot: 24, group: 26 };   // tailles de texte (px de scène ; minimums du kit respectés)

    const axL = PL.axis.x, ayL = PL.axis.y, ayR = PR.axis.y;
    const xL = d3.scaleLinear().domain([axL.min, axL.max])
      .range([L.x2015 + (axL.min - 2015) * L.perYear, L.x2015 + (axL.max - 2015) * L.perYear]);       // année → x du centre de la paire
    const yL = d3.scaleLinear().domain([ayL.min, ayL.max]).range([L.base, L.base - ayL.max * L.perKt]);   // milliers de tonnes → y
    const yR = d3.scaleLinear().domain([ayR.min, ayR.max]).range([L.base, L.base - ayR.max * R.perKg]);   // kg par habitant → y
    const yTop = yL(ayL.max), yTopR = yR(ayR.max);

    const c = charts.svg(zone, {
      w: ctx.stage.w, h: ctx.stage.h, margin: { top: 0, right: 0, bottom: 0, left: 0 },
      label: 'Importations de thé et de café de 2015 à 2025 : environ ' + D.titleFacts.ratioMeans2023_2025.label + ' tonnes de thé pour 1 tonne de café en moyenne 2023–2025, de '
        + D.imports[0].ratioLabel + ' en 2015 à ' + D.imports[D.imports.length - 1].ratioLabel + ' en 2025 ; en ' + PR.groups.length + ' catégories pour 2023, la Mauritanie dispose de '
        + kit.fr(PR.groups[0].teaKg, 1) + ' kg de thé et ' + kit.fr(PR.groups[0].coffeeKg, 1) + ' kg de café par habitant, contre ' + kit.fr(PR.groups[1].teaKg, 2)
        + ' kg de thé et ' + kit.fr(PR.groups[1].coffeeKg, 2) + ' kg de café pour la médiane mondiale'
    });
    const shift = c.g.append('g').attr('class', 'shift');           // tout le dessin : le glissement de l'état 1 déplace ce groupe

    /* ── Utilitaires de dessin ──────────────────────────────────────────────────────────────────────────────── */
    const txt = (g, o) => K.text(g.append('text'), o);
    const label = (g, o) => charts.label(g, Object.assign({ halo: false }, o));
    const kg = v => (v >= 1 && Number.isInteger(Math.round(v * 100) / 10) ? kit.fr(v, 1) : kit.fr(v, 2));   // « 3,3 » · « 0,40 » · « 0,41 » · « 2,75 »
    const rankTxt = n => n + 'e';
    const tonnes = v => kit.fr(v, 0) + NB + 't';

    /* ═══ Panneau de gauche : cadre (titre, grille, axes, légende, note) ════════════════════════════════════ */
    const frameL = shift.append('g').attr('class', 'frame frame-l');
    const yTicksL = ayL.ticks, yLabelsL = ayL.tickLabels;
    charts.axisY(frameL, yL, {
      x: L.axisX, tickValues: yTicksL, format: v => yLabelsL[yTicksL.indexOf(v)], pad: 14, size: FS.tick, grid: L.endX - L.axisX
    });
    frameL.append('line').attr('class', 'spine').attr('x1', L.axisX).attr('x2', L.axisX).attr('y1', yTop).attr('y2', L.base)
      .attr('stroke', C.axis).attr('stroke-width', 2);                                              // trait d'axe gauche
    const xTickYears = Object.keys(axL.tickLabels).filter(k => axL.tickLabels[k]).map(Number);       // 2015, 2017, … 2025 (une année sur deux)
    charts.axisX(frameL, xL, { y: L.base, tickValues: xTickYears, format: v => axL.tickLabels[v], pad: 15, size: FS.tick });
    label(frameL, { x: L.axisX, y: 281.5, text: PL.title, size: FS.panel, weight: 700, color: C.ink });
    label(frameL, { x: L.axisX - 66, y: (yTop + L.base) / 2, text: PL.yLabel, size: FS.tick, color: C.text, anchor: 'middle', dy: '.35em' })
      .attr('transform', 'rotate(-90 ' + (L.axisX - 66) + ' ' + (yTop + L.base) / 2 + ')');
    label(frameL, { x: xL(2014.6), y: yL(22.4), text: PL.note, size: FS.annot, color: COL.accent, weight: 400 });   // note orange, non grasse (spec §4.2)

    /* Légende cliquable : isole une série (l'autre à 20 %). Positions de la figure d'origine (unités de données). */
    const legendData = PL.legend.map((l, i) => ({ key: l.label === 'thé' ? 'tea' : 'coffee', text: l.label, color: COL[l.label === 'thé' ? 'tea' : 'coffee'],
      sw: xL(i ? 2016.1 : 2014.75), tx: xL(i ? 2016.35 : 2015), w: i ? 104 : 86 }));
    const SW = 23, legY = yL(24.6);
    const legend = shift.append('g').attr('class', 'legend');
    const legendItems = legend.selectAll('g').data(legendData).join('g').attr('class', 'legend-item hit')
      .attr('role', 'button').attr('tabindex', 0).attr('aria-pressed', 'false')
      .attr('aria-label', d => 'Isoler la série ' + d.text + ' (cliquer de nouveau pour tout réafficher)').attr('data-series', d => d.key);
    legendItems.append('rect').attr('class', 'legend-hit').attr('x', d => d.sw - SW / 2 - 8).attr('y', legY - 22).attr('width', d => d.w).attr('height', 44);
    legendItems.append('rect').attr('class', 'legend-sw').attr('x', d => d.sw - SW / 2).attr('y', legY - SW / 2).attr('width', SW).attr('height', SW).attr('fill', d => d.color);
    legendItems.each(function (d) { K.text(d3.select(this).append('text').attr('x', d.tx).attr('y', legY + 8.5).text(d.text), { size: FS.legend, weight: 700, color: d.color }); });
    legendItems.append('line').attr('class', 'legend-ul').attr('x1', d => d.tx).attr('x2', d => d.tx + (d.key === 'tea' ? 42 : 62)).attr('y1', legY + 16).attr('y2', legY + 16)
      .attr('stroke', d => d.color).attr('stroke-width', 3).attr('stroke-linecap', 'round');

    /* ═══ Panneau de gauche : barres appariées, rapports « ×N », zones de survol ════════════════════════════ */
    const pairsG = shift.append('g').attr('class', 'pairs');
    const pairs = pairsG.selectAll('g').data(D.imports).join('g').attr('class', 'pair').attr('data-year', d => d.year);
    const barTea = pairs.append('rect').attr('class', 'bar bar-tea').attr('fill', COL.tea).attr('x', d => xL(d.year) - BAR_W).attr('width', BAR_W)
      .attr('data-year', d => d.year).attr('data-series', 'tea').attr('data-value', d => d.teaT);
    const barCafe = pairs.append('rect').attr('class', 'bar bar-coffee').attr('fill', COL.coffee).attr('x', d => xL(d.year)).attr('width', BAR_W)
      .attr('data-year', d => d.year).attr('data-series', 'coffee').attr('data-value', d => d.cafeT);
    const ratioY = d => yL(d.teaT / 1000 + LABEL_LIFT_KT);
    const ratios = pairs.append('text').attr('class', 'ratio').attr('data-year', d => d.year).attr('data-label', d => d.ratioLabel).attr('data-value', d => d.ratio)
      .attr('x', d => xL(d.year)).attr('y', ratioY).attr('stroke', '#fff').attr('stroke-width', 6).attr('stroke-linejoin', 'round').style('paint-order', 'stroke')
      .text(d => d.ratioLabel);
    K.text(ratios, { size: FS.annot, weight: 700, color: COL.accent, anchor: 'middle' });
    const bandsG = shift.append('g').attr('class', 'bands');
    const bands = bandsG.selectAll('rect').data(D.imports).join('rect').attr('class', 'band hit').attr('data-year', d => d.year)
      .attr('x', d => xL(d.year) - L.perYear / 2).attr('width', L.perYear).attr('y', yTop).attr('height', L.base - yTop)
      .attr('aria-label', d => d.year + (d.provisional ? '*' : '') + ' : ' + kit.fr(d.teaT, 0) + ' tonnes de thé et ' + kit.fr(d.cafeT, 0) + ' tonnes de café importées, '
        + Math.round(d.ratio) + ' tonnes de thé pour 1 tonne de café');

    legend.raise();                                         // la légende passe AU-DESSUS des zones de survol (sinon une zone intercepterait son clic)

    /* ═══ Panneau de droite (état 1) : cadre, barres, valeurs, bulles orange ════════════════════════════════ */
    const frameR = shift.append('g').attr('class', 'frame frame-r');
    const yTicksR = ayR.ticks, yLabelsR = ayR.tickLabels;
    charts.axisY(frameR, yR, { x: R.axisX, tickValues: yTicksR, format: v => yLabelsR[yTicksR.indexOf(v)], pad: 14, size: FS.tick, grid: R.endX - R.axisX });
    frameR.append('line').attr('class', 'spine').attr('x1', R.axisX).attr('x2', R.axisX).attr('y1', yTopR).attr('y2', L.base).attr('stroke', C.axis).attr('stroke-width', 2);
    frameR.append('line').attr('class', 'spine').attr('x1', R.axisX).attr('x2', R.endX).attr('y1', L.base).attr('y2', L.base).attr('stroke', C.axis).attr('stroke-width', 2);
    label(frameR, { x: R.axisX, y: 281.5, text: PR.title, size: FS.panel, weight: 700, color: C.ink });
    label(frameR, { x: R.axisX - 74, y: (yTopR + L.base) / 2, text: PR.yLabel, size: FS.tick, color: C.text, anchor: 'middle', dy: '.35em' })
      .attr('transform', 'rotate(-90 ' + (R.axisX - 74) + ' ' + (yTopR + L.base) / 2 + ')');
    PR.groups.forEach((g, i) => label(frameR, { x: R.centers[i], y: L.base + 34.5, text: g.labelLines, size: FS.group, color: C.text, anchor: 'middle', lineHeight: 1.15 }));

    const barsRG = shift.append('g').attr('class', 'bars-r');
    const grps = barsRG.selectAll('g').data(PR.groups).join('g').attr('class', 'grp').attr('data-group', d => d.id);
    const fao = PR.groups.flatMap((g, gi) => [
      { g, gi, key: 'tea', kg: g.teaKg, text: g.teaLabel, color: COL.tea, cx: R.centers[gi] - R.barOff },
      { g, gi, key: 'coffee', kg: g.coffeeKg, text: g.coffeeLabel, color: COL.coffee, cx: R.centers[gi] + R.barOff }
    ]);
    const barsR = grps.selectAll('rect').data(d => fao.filter(f => f.g === d)).join('rect').attr('class', d => 'bar bar-r hit bar-' + d.key)
      .attr('fill', d => d.color).attr('x', d => d.cx - R.barW / 2).attr('width', R.barW)
      .attr('data-group', d => d.g.id).attr('data-series', d => d.key).attr('data-value', d => d.kg);
    const valsR = grps.selectAll('text.val').data(d => fao.filter(f => f.g === d)).join('text').attr('class', d => 'val val-' + d.key)
      .attr('data-group', d => d.g.id).attr('data-series', d => d.key).attr('data-label', d => d.text)
      .attr('stroke', '#fff').attr('stroke-width', 6).attr('stroke-linejoin', 'round').style('paint-order', 'stroke')
      .attr('x', d => d.cx).attr('y', d => yR(d.kg + 0.06)).text(d => d.text);          // étiquette à 0,06 kg au-dessus de la barre
    K.text(valsR, { size: FS.annot, weight: 700, anchor: 'middle', color: COL.tea }).attr('fill', d => d.color);
    const calloutLH = 1.15;
    const callouts = grps.append('g').attr('class', 'callout hit').attr('data-group', d => d.id).attr('tabindex', 0).attr('role', 'img')
      .attr('aria-label', d => d.callout.lines.join(' '));
    callouts.each(function (d, gi) {
      const g = d3.select(this), cx = R.centers[gi];
      g.append('rect').attr('x', cx - 110).attr('y', yR(3.75) - calloutLH * FS.annot - 30).attr('width', 220).attr('height', 2 * calloutLH * FS.annot + 24).attr('fill', 'transparent');
      label(g, { x: cx, y: yR(3.75) - calloutLH * FS.annot, text: d.callout.lines, size: FS.annot, weight: 700, color: COL.accent, anchor: 'middle', lineHeight: calloutLH, halo: true });
      g.select('text').attr('data-label', d.callout.lines.join(' '));
    });

    /* ═══ Info-bulles et interactions ═══════════════════════════════════════════════════════════════════════ */
    const MEAN_YEARS = [2023, 2024, 2025];                  // le « 13 » du titre = rapport des moyennes 2023–2025 (data.titleFacts)
    const TF = D.titleFacts.ratioMeans2023_2025;
    const swatch = col => '<i class="sw" style="background:' + col + '"></i>';
    function pairTip(d) {
      const head = d.provisional ? '<b>' + d.year + '*</b> — provisoire <small>(publication récente, révisable)</small>' : '<b>' + d.year + '</b>';
      return head
        + '<div class="tl">' + swatch(COL.tea) + 'Thé : ' + d.teaLabel + '</div>'
        + '<div class="tl">' + swatch(COL.coffee) + 'Café : ' + d.cafeLabel + ' <small>(grains ' + tonnes(d.cafeGrainsT) + ' + soluble ' + tonnes(d.cafeSolubleT) + ')</small></div>'
        + '<div class="tl tr">' + d.ratioLabel + ' : ' + d.ratioText + NB + 't de thé pour 1' + NB + 't de café</div>'
        + (MEAN_YEARS.indexOf(d.year) >= 0
          ? '<div class="note">Le «&nbsp;' + TF.label + '&nbsp;» du titre est le rapport des moyennes 2023–2025 : ' + tonnes(TF.teaTMean) + ' ÷ ' + tonnes(TF.cafeTMean) + ' = ' + kit.fr(TF.ratio, 1) + '.</div>' : '');
    }
    function faoTip(d) {
      const g = d.g, isM = g.id === 'mauritanie', cat = d.key === 'tea' ? 'thé' : 'café';
      const n = PR.countries[d.key];
      const where = isM ? rankTxt(d.key === 'tea' ? PR.teaRankMauritania : PR.coffeeRankMauritania) + ' sur ' + n + ' pays · estimation FAO' : 'médiane des ' + n + ' pays';
      return '<b>' + kit.esc(g.label) + '</b> — ' + cat + '<div class="tl">' + swatch(d.color) + kg(d.kg) + NB + 'kg par habitant et par an</div><div class="note">' + where + '</div>';
    }
    function calloutTip(d) {
      const a = d.callout.kind === 'tea' ? d.teaKg : d.coffeeKg, b = d.callout.kind === 'tea' ? d.coffeeKg : d.teaKg, r = Math.round(d.callout.ratio);
      const who = d.id === 'mauritanie' ? 'un Mauritanien dispose de' : 'la médiane mondiale dispose de', plus = d.callout.kind === 'tea' ? 'thé que de café' : 'café que de thé';
      return kg(a) + NB + 'kg ÷ ' + kg(b) + NB + 'kg ≈ <b>' + r + '</b> : ' + who + ' ' + r + NB + 'fois plus de ' + plus;
    }
    const unbind = [
      charts.bindTip(bands, pairTip, ctx.tooltip),
      charts.bindTip(barsR, faoTip, ctx.tooltip),
      charts.bindTip(callouts, calloutTip, ctx.tooltip)
    ];

    // Mise en évidence d'une paire (survol ou focus) / d'un groupe FAO : les autres s'estompent (CSS : .has-pair, .has-grp).
    function setPair(year) { zone.classList.toggle('has-pair', year != null); pairs.classed('is-on', d => d.year === year); }
    function setGrp(id) { zone.classList.toggle('has-grp', id != null); grps.classed('is-on', d => d.id === id); }
    bands.on('pointerenter.pair focus.pair', (e, d) => setPair(d.year)).on('pointerleave.pair blur.pair', () => setPair(null));
    const grpIn = (e, d) => setGrp(d.g ? d.g.id : d.id), grpOut = () => setGrp(null);
    barsR.on('pointerenter.grp focus.grp', grpIn).on('pointerleave.grp blur.grp', grpOut);
    callouts.on('pointerenter.grp focus.grp', grpIn).on('pointerleave.grp blur.grp', grpOut);

    // Légende : isoler la série thé ou café (l'axe ne change jamais) ; second clic = tout réafficher.
    let iso = null;
    function setIso(key, quiet) {
      iso = key;
      if (key) zone.dataset.iso = key; else delete zone.dataset.iso;
      legendItems.attr('aria-pressed', d => String(d.key === key));
      if (!quiet) ctx.announce(key ? 'Série ' + (key === 'tea' ? 'thé' : 'café') + ' isolée' : 'Les deux séries sont affichées');
    }
    legendItems.on('click', (e, d) => setIso(iso === d.key ? null : d.key))
      .on('keydown', (e, d) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); setIso(iso === d.key ? null : d.key); } });

    /* ═══ Chorégraphies : une progression v ∈ [0, 1] par groupe de marques ══════════════════════════════════ */
    const years = D.imports.length;
    // Panneau gauche : année après année, le thé puis (45 ms après) le café poussent depuis la base ; chaque « ×N » pop et compte quand sa barre arrive.
    const YEAR_STEP = 80, COFFEE_LAG = 45, BAR_MS = 700, RATIO_AT = 450, RATIO_MS = 520;
    const DUR_BARS_L = (years - 1) * YEAR_STEP + Math.max(COFFEE_LAG + BAR_MS, RATIO_AT + RATIO_MS);
    const growBar = (sel, v, startFn) => sel.each(function (d, i) {
      const p = E.out(seg(v * DUR_BARS_L, startFn(i), BAR_MS)), val = this.getAttribute('data-value') / 1000;
      const h = (L.base - yL(val)) * p;
      this.setAttribute('y', L.base - h); this.setAttribute('height', h);
    });
    function paintBarsL(v) {
      growBar(barTea, v, i => i * YEAR_STEP);
      growBar(barCafe, v, i => i * YEAR_STEP + COFFEE_LAG);
      ratios.each(function (d, i) {
        const q = seg(v * DUR_BARS_L, i * YEAR_STEP + RATIO_AT, RATIO_MS);
        const cx = xL(d.year), cy = ratioY(d) - FS.annot * 0.35;
        this.style.opacity = K.clamp01(q * 3);
        this.setAttribute('transform', 'translate(' + cx + ' ' + cy + ') scale(' + (0.3 + 0.7 * E.spring(q)).toFixed(3) + ') translate(' + -cx + ' ' + -cy + ')');
        this.textContent = q >= 1 ? d.ratioLabel : TIMES + Math.round(d.ratio * E.out(q));
      });
      bands.style('visibility', v > 0 ? 'inherit' : 'hidden');              // pas de survol avant que les barres existent
    }
    // Cadre : fondu + légère montée.
    const paintFrame = (g, hide) => v => { g.style('opacity', v).attr('transform', 'translate(0 ' + ((1 - v) * 14).toFixed(2) + ')'); if (hide) g.style('visibility', v > 0 ? 'inherit' : 'hidden'); };
    const paintFrameL = v => {
      paintFrame(frameL)(v);
      legend.style('opacity', v).style('visibility', v > 0 ? 'inherit' : 'hidden').attr('transform', 'translate(0 ' + ((1 - v) * 14).toFixed(2) + ')');
    };
    // Glissement du groupe : le panneau de gauche retrouve exactement sa place Canva à l'état 0.
    const paintShift = v => shift.attr('transform', 'translate(' + (-SHIFT * v).toFixed(2) + ' 0)');
    // Panneau droit : Mauritanie (thé puis café), puis médiane mondiale ; valeurs qui comptent ; bulles orange qui pop.
    const FAO_STARTS = [0, 120, 450, 570], FAO_BAR_MS = 800, FAO_VAL_AT = 450, FAO_VAL_MS = 600, CALL_AT = [1100, 1350], CALL_MS = 500;
    const DUR_BARS_R = CALL_AT[1] + CALL_MS;
    function paintBarsR(v) {
      const t = v * DUR_BARS_R;
      barsR.each(function (d) {
        const p = E.out(seg(t, FAO_STARTS[fao.indexOf(d)], FAO_BAR_MS)), h = (L.base - yR(d.kg)) * p;
        this.setAttribute('y', L.base - h); this.setAttribute('height', h);
      });
      valsR.each(function (d) {
        const q = seg(t, FAO_STARTS[fao.indexOf(d)] + FAO_VAL_AT, FAO_VAL_MS);
        this.style.opacity = K.clamp01(q * 3);
        this.setAttribute('y', yR(d.kg + 0.06) - (1 - E.out(q)) * 10);
        const dec = (d.text.split(',')[1] || '').length;
        this.textContent = q >= 1 ? d.text : kit.fr(d.kg * E.out(q), dec);
      });
      callouts.each(function (d, gi) {
        const q = seg(t, CALL_AT[gi], CALL_MS), cx = R.centers[gi], cy = yR(3.75) - 12;
        this.style.opacity = K.clamp01(q * 3);
        this.setAttribute('transform', 'translate(' + cx + ' ' + cy + ') scale(' + (0.3 + 0.7 * E.spring(q)).toFixed(3) + ') translate(' + -cx + ' ' + -cy + ')');
      });
      barsRG.style('visibility', v > 0 ? 'inherit' : 'hidden');
    }
    const paintFrameR = v => { paintFrame(frameR)(v); frameR.style('visibility', v > 0 ? 'inherit' : 'hidden'); };

    const parts = {
      frameL: K.reveal(ctx, paintFrameL, 600),
      barsL: K.reveal(ctx, paintBarsL, DUR_BARS_L),
      shift: K.reveal(ctx, paintShift, 750, { ease: 'inOut', back: 0.8 }),
      frameR: K.reveal(ctx, paintFrameR, 600),
      barsR: K.reveal(ctx, paintBarsR, DUR_BARS_R)
    };
    const all = Object.keys(parts).map(k => parts[k]);

    /* render(i, animate, d) : dessine l'état i (0 = panneau de gauche seul, 1 = + panneau FAO), sans mémoire.
       d = retard (ms) ajouté aux animations (l'entrée attend le titre). */
    const ENTRY_DELAY = 900;
    function render(i, animate, d) {
      const second = i >= 1;
      parts.frameL.set(true, animate, d);
      parts.barsL.set(true, animate, d + 350);
      parts.shift.set(second, animate, second ? 0 : 500);                 // aller : glisse puis le panneau entre ; retour : les barres rentrent, le cadre part, le groupe revient
      parts.frameR.set(second, animate, second ? 450 : 650);
      parts.barsR.set(second, animate, second ? 850 : 0);
      zone.classList.toggle('is-second', second);
      bands.attr('tabindex', 0);
      barsR.attr('tabindex', second ? 0 : -1); callouts.attr('tabindex', second ? 0 : -1);
    }
    function clearFocus() { setPair(null); setGrp(null); setIso(null, true); ctx.tooltip.hide(); }
    render(1, false, 0);                                  // état par défaut = état final (enter() repart de l'état caché)

    return {
      // enter() : appelée à CHAQUE entrée → on repart de l'état caché puis on joue l'état 0 (le titre, le bloc et la feuille entrent par data-anim).
      enter(opts) {
        all.forEach(p => p.reset());
        clearFocus();
        render(0, opts.animate !== false && !opts.instant, ENTRY_DELAY);
      },
      step(i, opts) { render(i, opts.animate !== false && !opts.instant, 0); },
      leave() { all.forEach(p => p.finish()); ctx.tooltip.hide(); },        // on quitte dans l'état visé (pas de dessin à moitié fait pendant la transition)
      final() { render(1, false, 0); },
      destroy() { all.forEach(p => p.cancel()); unbind.forEach(f => f()); }
    };
  }
});
