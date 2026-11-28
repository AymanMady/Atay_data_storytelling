/* ATAY — slide « the-importations » — Canva 10 + 11 fusionnées (étape 1 = ajout de la courbe du café).
 * Mise en page issue du squelette fidèle du convertisseur (titre, bloc olive, feuille) ; graphique D3 à la place des deux PNG.
 * Données : data/the-importations.js (jamais de chiffre retapé) ; spécification : tools/reference/chart_specs/the-importations.md.
 * Code partagé avec la slide sucre-importations : js/slides/_shared-lignes.js (ATAY.shared.lignes).
 *
 *   état 0 : axes en fondu → la courbe du thé se dessine de gauche à droite, les points « poppent » et les étiquettes
 *            (11 579 t minimum · +40 % · −15 % · +18 %) arrivent quand le tracé les atteint → segment pointillé 2025*,
 *            anneau et « 19 625 t record* » (compteur) en dernier.
 *   état 1 : l'échelle verticale s'adapte (comme sur Canva 11) pendant que la courbe du café se dessine, grise, près de l'axe ;
 *            étiquettes « café : 486 t » et « 1 608 t ».
 *   interactions : survol (ou ← →) d'une année = guide vertical + info-bulle ; clic / Entrée sur la courbe ou les étiquettes
 *            du café = mise en évidence (valeurs des 11 années), second clic = retour.
 */
ATAY.defineSlide({
  id: 'the-importations',
  title: "Thé : un bond en 2016, puis une hausse lente jusqu'au record provisoire de 2025",
  short: 'Importations de thé',
  steps: 1,
  transition: 'slide',
  duration: 25,
  // Question « À votre avis ? » (touche Q) : la réponse est le chiffre « +40 % » du graphique (2015 → 2016).
  predict: (function () {
    const D = ATAY.data['the-importations'], fr = ATAY.kit.fr, a = D.tea[0], b = D.tea[1];
    const pct = ATAY.kit.signed(b.varPct, 1), N = '&nbsp;';
    return {
      prompt: 'À votre avis, de combien les importations de thé ont-elles augmenté entre 2015 et 2016' + N + '?',
      options: [
        { t: '+4' + N + '%', ok: false, why: 'Beaucoup trop faible : de ' + fr(a.tonnes) + N + 't en 2015 à ' + fr(b.tonnes) + N + 't en 2016, il y a ' + fr(b.tonnes - a.tonnes) + N + 't de plus.' },
        { t: '+14' + N + '%', ok: false, why: 'Encore trop faible : ' + fr(b.tonnes - a.tonnes) + N + 't de plus sur ' + fr(a.tonnes) + N + 't, c’est bien plus que +14' + N + '%.' },
        { t: '+40' + N + '%', ok: true, why: 'De ' + fr(a.tonnes) + N + 't (2015) à ' + fr(b.tonnes) + N + 't (2016)' + N + ': ' + pct.replace(' ', N) + '. C’est le « bond en 2016 »' + N + ': la plus forte hausse de la période.' },
        { t: '+140' + N + '%', ok: false, why: 'Trop élevé : les importations n’ont pas été multipliées par 2,4. Le bond est de ' + pct.replace(' ', N) + '.' }
      ],
      after: 'Après ce bond, la hausse est lente : le record provisoire de 2025 est de ' + fr(D.tea[10].tonnes) + N + 't.'
    };
  })(),
  css: `
#slide-the-importations .courbe-title { left:253.24px; top:113px; width:1517.15px; margin-top:-2.56px; }
${ATAY.shared.lignes.css('the-importations')}
#slide-the-importations .cafe-btn { pointer-events: auto; }
`,
  create(ctx) {
    const { d3, kit, charts } = ctx, L = ATAY.shared.lignes;
    const C = charts.colors;
    const D = ctx.data['the-importations'], M = D.meta, col = M.colors, st = M.style;
    const NB = kit.NBSP;
    const tea = D.tea, cafe = D.coffee, n = D.years.length, last = n - 1;       // last = index de 2025*

    /* ── Géométrie (px de scène) ─ mesurée sur ref-10 (état 0) et ref-11 (état 1) ─────────────────────────────
       x : grille de 354 à 1700 (Canva 10 : 354 → 1741). On ramène le bord droit à 1700 pour que « 19 625 t / record* » et
           l'anneau 2025 restent entièrement à gauche de la feuille (sur le Canva l'étiquette mord sur la feuille : illisible).
       y : l'échelle verticale s'adapte à l'étape 1 comme sur Canva 11 : 0 passe de y = 874,5 à 901,5, 24 000 de 344,5 à 332,0. */
    const GEO = { x0: 354, x1: 1700, base: [874.5, 901.5], top: [344.5, 332.0] };
    const bw = (GEO.x1 - GEO.x0) / n;
    const xOf = i => GEO.x0 + (i + 0.5) * bw;                // centre de la bande de l'année i
    const ymin = M.axis.y.min, ymax = M.axis.y.max;
    const yFor = k => {                                       // k = 0 (Canva 10) → 1 (Canva 11)
      const y0 = kit.lerp(GEO.base[0], GEO.base[1], k), yt = kit.lerp(GEO.top[0], GEO.top[1], k);
      return v => y0 - ((v - ymin) / (ymax - ymin)) * (y0 - yt);
    };
    const TEA_DRAW = 0.86;      // part de la progression S.tea consacrée au tracé 2015 → 2024 (le reste laisse finir les rebonds)
    const CAFE = { line: 4, dot: 11 / 2, lineHi: 6, dotHi: 8, labelDy: -31 };   // café : trait 4 px, disques Ø 11 (spec §4.2) ; étiquettes à −31 px

    /* ── DOM ─────────────────────────────────────────────────────────────────────────────────────────────── */
    ctx.root.innerHTML = `
    <div class="block block-olive courbe-block-l" data-anim="left" data-delay="0" data-dur="800"></div>
    <img class="leaf courbe-leaf-r" src="${kit.asset('img/leaf.webp')}" alt="" aria-hidden="true" draggable="false" data-anim="drop" data-delay="250" data-dur="900" data-loop="sway">
    <div class="chart-zone"></div>
    <div class="tx title ts-slide-title courbe-title" data-anim="rise" data-delay="500" data-dur="800"><p>Thé : un bond en 2016, puis une hausse lente jusqu'au record provisoire de 2025</p></div>`;

    const aria = 'Importations de thé de 2015 à 2025 : ' + kit.fr(tea[0].tonnes) + ' tonnes en 2015, bond de ' + kit.fr(Math.round(tea[1].varPct)) +
      ' % en 2016, record provisoire de ' + kit.fr(tea[last].tonnes) + ' tonnes en 2025. Un second tracé, en gris, montre le café (' +
      kit.fr(cafe[0].tonnes) + ' tonnes en 2015, ' + kit.fr(cafe[last].tonnes) + ' en 2025) sur la même échelle.';
    const c = charts.svg(ctx.root.querySelector('.chart-zone'), { w: 1920, h: 1080, margin: { top: 0, right: 0, bottom: 0, left: 0 }, label: aria });
    c.svg.attr('role', 'group');                                // contient des éléments focalisables : « group », pas « img »
    const g = c.g;
    const clipId = k => 'the-importations-clip-' + k;
    const clips = {};
    ['tea', 'tail', 'cafe'].forEach(k => { clips[k] = c.defs.append('clipPath').attr('id', clipId(k)).append('rect').attr('y', 0).attr('height', 1080); });

    const ax = L.axes(g, { x0: GEO.x0, x1: GEO.x1, ticks: M.axis.y.ticks, tickLabels: M.axis.y.tickLabels, n, xOf,
      yearLabel: i => M.axis.x.tickLabels[D.years[i]], tickX: GEO.x0 - 9, tickDy: 4, yearDy: 26 });

    const gGuide = g.append('g').attr('class', 'guide-layer').attr('pointer-events', 'none');   // guide du survol : sous les courbes et les étiquettes

    // Café (dessous) puis thé : une polyligne, ses disques, ses étiquettes. Chaque marque porte data-year / data-value / data-series.
    const gCafe = g.append('g').attr('class', 'series series-coffee').attr('display', 'none');
    const cafeLine = gCafe.append('path').attr('class', 'line line-coffee').attr('fill', 'none').attr('stroke', col.coffee)
      .attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round').attr('clip-path', 'url(#' + clipId('cafe') + ')');
    const cafeDots = gCafe.selectAll('circle.dot').data(cafe).join('circle').attr('class', 'dot').attr('r', CAFE.dot).attr('fill', col.coffee)
      .attr('data-series', 'coffee').attr('data-year', d => d.year).attr('data-value', d => d.tonnes);
    const cafeVals = gCafe.selectAll('text.cafe-val').data(cafe.slice(1, last)).join('text').attr('class', 'cafe-val').attr('text-anchor', 'middle')
      .attr('dominant-baseline', 'central').attr('font-size', st.fontPx.caption).attr('fill', col.text).attr('stroke', '#fff').attr('stroke-width', 6)
      .attr('stroke-linejoin', 'round').style('paint-order', 'stroke').attr('display', 'none').attr('data-series', 'coffee')
      .attr('data-year', d => d.year).text(d => d.label);

    const gTea = g.append('g').attr('class', 'series series-tea');
    const teaLine = gTea.append('path').attr('class', 'line line-tea').attr('fill', 'none').attr('stroke', col.tea).attr('stroke-width', st.lineWidth)
      .attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round').attr('clip-path', 'url(#' + clipId('tea') + ')').attr('data-series', 'tea');
    const tailLine = gTea.append('path').attr('class', 'line line-tail').attr('fill', 'none').attr('stroke', col.tea).attr('stroke-width', st.lineWidth)
      .attr('stroke-dasharray', st.dash.join(' ')).attr('clip-path', 'url(#' + clipId('tail') + ')').attr('data-series', 'tea').attr('data-provisional', 'true');
    const teaDots = gTea.selectAll('circle.dot').data(tea.slice(0, last)).join('circle').attr('class', 'dot').attr('r', st.dotDiameter / 2).attr('fill', col.tea)
      .attr('data-series', 'tea').attr('data-year', d => d.year).attr('data-value', d => d.tonnes);
    const ring = gTea.append('circle').attr('class', 'dot ring').attr('r', (st.ringDiameterTea2025 - st.ringStroke) / 2).attr('fill', col.white)
      .attr('stroke', col.accent).attr('stroke-width', st.ringStroke).attr('data-series', 'tea').attr('data-year', tea[last].year)
      .attr('data-value', tea[last].tonnes).attr('data-provisional', 'true');

    // Étiquettes directes (textes exacts du Canva, issus de D.annotations). Celles du café sont à −31 px (Canva 11).
    const gLab = g.append('g').attr('class', 'labels');
    const cafeStyle = Object.assign({}, st, { labelOffsetPx: Object.assign({}, st.labelOffsetPx, { above1: CAFE.labelDy }) });
    const labs = {};
    D.annotations.forEach(a => { labs[a.id] = L.annotation(gLab, a, col, a.series === 'coffee' ? cafeStyle : st); });
    const idx = year => D.years.indexOf(year);

    /* ── Interaction : zones annuelles + bouton « café » ───────────────────────────────────────────────────── */
    const S = { axes: 0, tea: 0, tail: 0, rec: 0, k: 0, cafe: 0, cafeLab: 0, hi: 0, hover: -1 };
    let hiOn = false;                                           // mise en évidence du café demandée par l'utilisateur
    let stepNow = 0;

    function tipHtml(i) {
      const d = tea[i], cf = cafe[i], prev = i > 0 ? tea[i - 1] : null;
      const head = d.provisional ? d.year + '* — provisoire (publication récente, révisable)' : String(d.year);
      let h = '<span class="t-head">' + kit.esc(head) + '</span>';
      h += '<span class="t-row"><i class="sw" style="background:' + col.tea + '"></i>Thé : <b>' + d.label + '</b></span>';
      if (d.year === D.facts.min.year) h += '<span class="t-sub">minimum de la période</span>';
      if (d.year === D.facts.max.year) h += '<span class="t-sub">record de la période' + (d.provisional ? ' (provisoire)' : '') + '</span>';
      if (prev && d.varLabel) h += '<span class="t-row">' + d.varLabel + ' par rapport à ' + prev.year + '</span>';
      if (S.cafe >= 1) h += '<span class="t-row"><i class="sw" style="background:' + col.coffee + '"></i>Café : <b>' + cf.label + '</b></span>';
      return h;
    }
    function ariaFor(i) {
      const d = tea[i], prev = i > 0 ? tea[i - 1] : null;
      let s = d.year + (d.provisional ? '*' : '') + ' : ' + kit.fr(d.tonnes) + ' tonnes de thé importées';
      if (d.provisional) s += ' (provisoire)';
      if (prev && d.varLabel) s += ', ' + d.varLabel + ' par rapport à ' + prev.year;
      if (d.year === D.facts.min.year) s += ', minimum de la période';
      if (d.year === D.facts.max.year) s += ', record de la période';
      if (stepNow >= 1) s += ' ; café : ' + kit.fr(cafe[i].tonnes) + ' tonnes';
      return s;
    }
    const bands = L.hoverBands(ctx, {
      parent: g, guideParent: gGuide, n, years: D.years, left: GEO.x0, bw, top: 318, bottom: 950, xOf,
      anchor: i => ({ x: xOf(i), y: yFor(S.k)(tea[i].tonnes) }),
      label: ariaFor, html: tipHtml, onHover: i => { S.hover = i; paint(); }
    });

    // Bouton « café » : courbe + deux étiquettes (zones transparentes au-dessus des zones annuelles). Clic ou Entrée = bascule.
    const btn = bands.g.append('g').attr('class', 'cafe-btn').attr('role', 'button').attr('tabindex', -1).attr('aria-pressed', 'false')
      .attr('aria-label', 'Café : mettre en évidence la courbe et les valeurs des onze années').attr('data-no-nav', '');
    const btnPath = btn.append('path').attr('fill', 'none').attr('stroke', 'transparent').attr('stroke-width', 36).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
    const btnLab = [btn.append('rect').attr('fill', 'transparent'), btn.append('rect').attr('fill', 'transparent')];
    function toggleHi() {
      hiOn = !hiOn;
      btn.attr('aria-pressed', hiOn ? 'true' : 'false');
      ctx.announce(hiOn ? 'Courbe du café mise en évidence : les valeurs des onze années sont affichées.' : 'Mise en évidence du café retirée.');
      tl.to({ hi: hiOn ? 1 : 0 }, { hi: { dur: 350, ease: 'out' } }, true);
    }
    btn.on('click', toggleHi).on('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleHi(); } });

    /* ── Dessin : TOUT l'aspect du graphique est une fonction de S ──────────────────────────────────────────── */
    const line = d3.line().x(p => p[0]).y(p => p[1]);
    const dotT = (p, i, count) => L.ramp(p, (i / (count - 1)) * TEA_DRAW, (i / (count - 1)) * TEA_DRAW + 0.14);   // « pop » quand le tracé arrive
    const labT = (p, i, count) => L.ramp(p, (i / (count - 1)) * TEA_DRAW + 0.04, (i / (count - 1)) * TEA_DRAW + 0.16);
    function mark(sel, x, y, t, hv, dim, extra) {               // disque : échelle (pop × survol), opacité
      const s = L.popScale(t) * hv * (extra || 1);
      sel.attr('transform', 'translate(' + x + ',' + y + ') scale(' + s + ')').attr('opacity', Math.min(1, t * 2.5) * dim).attr('display', t > 0.001 ? null : 'none');
    }
    function paint() {
      const y = yFor(S.k), hov = S.hover;
      const hvOf = i => (hov === i ? 1.3 : 1), dimOf = i => (hov >= 0 && hov !== i ? 0.55 : 1);
      ax.update(y); ax.g.attr('opacity', S.axes).attr('display', S.axes > 0.001 ? null : 'none');

      // — thé : courbe 2015 → 2024 révélée par un volet qui avance de gauche à droite
      const q = L.ramp(S.tea, 0, TEA_DRAW);
      const tp = tea.slice(0, last).map((d, i) => [xOf(i), y(d.tonnes)]);
      teaLine.attr('d', line(tp)).attr('display', q > 0 ? null : 'none');
      clips.tea.attr('x', xOf(0) - 30).attr('width', (xOf(0) + q * (xOf(last - 1) - xOf(0)) + 8 * q) - (xOf(0) - 30));
      teaDots.each(function (d, i) { mark(d3.select(this), tp[i][0], tp[i][1], dotT(S.tea, i, last), hvOf(i), dimOf(i)); });
      // — segment pointillé 2024 → 2025*, anneau (statut provisoire) puis « 19 625 t / record* »
      const tq = L.ramp(S.tail, 0, 0.7), p24 = tp[last - 1], p25 = [xOf(last), y(tea[last].tonnes)];
      tailLine.attr('d', line([p24, p25])).attr('display', tq > 0 ? null : 'none');
      clips.tail.attr('x', p24[0] - 10).attr('width', 10 + (p25[0] - p24[0]) * tq);
      mark(ring, p25[0], p25[1], L.ramp(S.tail, 0.55, 1), hvOf(last), dimOf(last));

      // — étiquettes du thé : arrivent quand le tracé atteint leur point ; « +40 % » rebondit (c'est « le bond »)
      ['min', 'var-2016', 'var-2020', 'var-2021'].forEach(id => {
        const l = labs[id], i = idx(l.ann.year), t = labT(S.tea, i, last);
        l.set(xOf(i), y(tea[i].tonnes), { opacity: t, shift: (1 - t) * 10, scale: id === 'var-2016' ? 0.7 + 0.3 * L.popScale(t) : 1 });
      });
      const rec = labs.record, rt = L.ramp(S.rec, 0, 0.25), e = L.ramp(S.rec, 0, 0.8);
      rec.set(p25[0], p25[1], { opacity: rt, shift: (1 - rt) * 10 });
      rec.texts[0].text(S.rec > 0 && S.rec < 1 ? kit.fr(Math.round(tea[last].tonnes * e)) + NB + 't' : rec.ann.lines[0].text);   // compteur 0 → 19 625 t
      rec.texts[1].attr('opacity', L.ramp(S.rec, 0.65, 1));

      // — café : courbe grise sur la même échelle, étiquettes « café : 486 t » et « 1 608 t »
      gCafe.attr('display', S.cafe > 0 ? null : 'none');
      const cp = cafe.map((d, i) => [xOf(i), y(d.tonnes)]), cq = L.ramp(S.cafe, 0, TEA_DRAW);
      const cw = kit.lerp(CAFE.line, CAFE.lineHi, S.hi);
      cafeLine.attr('d', line(cp)).attr('stroke-width', cw);
      clips.cafe.attr('x', xOf(0) - 30).attr('width', (xOf(0) + cq * (xOf(last) - xOf(0)) + 8 * cq) - (xOf(0) - 30));
      cafeDots.attr('r', kit.lerp(CAFE.dot, CAFE.dotHi, S.hi)).each(function (d, i) { mark(d3.select(this), cp[i][0], cp[i][1], dotT(S.cafe, i, n), hvOf(i), dimOf(i)); });
      const cl = S.cafeLab;
      labs['cafe-2015'].set(cp[0][0], cp[0][1], { opacity: cl, shift: (1 - cl) * 8 });
      labs['cafe-2025'].set(cp[last][0], cp[last][1], { opacity: cl, shift: (1 - cl) * 8 });
      cafeVals.each(function (d, j) {                           // valeurs des années intermédiaires : seulement quand le café est mis en évidence
        const i = j + 1, op = S.hi * (S.cafe >= 1 ? 1 : 0);
        d3.select(this).attr('x', cp[i][0]).attr('y', cp[i][1] + CAFE.labelDy).attr('opacity', op).attr('display', op > 0.001 ? null : 'none');
      });

      // — zones interactives : actives quand le tracé est terminé ; bouton café actif quand le café est tracé
      bands.setEnabled(S.tea >= 1 && S.tail >= 1);
      const cafeReady = S.cafe >= 1 && S.cafeLab >= 0.99;
      btn.style('pointer-events', cafeReady ? null : 'none').attr('tabindex', cafeReady ? 0 : -1).attr('aria-hidden', cafeReady ? null : 'true');
      btnPath.attr('d', line(cp));
      btnLab[0].attr('x', cp[0][0] - 90).attr('y', cp[0][1] + CAFE.labelDy - 20).attr('width', 180).attr('height', 40);
      btnLab[1].attr('x', cp[last][0] - 60).attr('y', cp[last][1] + CAFE.labelDy - 20).attr('width', 120).attr('height', 40);
    }

    /* ── Chorégraphie (durées nominales en ms ; le moteur les met à l'échelle de ?speed) ─────────────────────── */
    const tl = L.timeline(ctx, S, paint);
    const TARGET = [
      { axes: 1, tea: 1, tail: 1, rec: 1, k: 0, cafe: 0, cafeLab: 0, hi: 0 },                  // état 0 = Canva 10
      { axes: 1, tea: 1, tail: 1, rec: 1, k: 1, cafe: 1, cafeLab: 1, hi: 0 }                   // état 1 = Canva 11 (+ hi si demandé)
    ];
    const T_DRAW = 900, D_DRAW = 1700;                           // le tracé démarre à 900 ms (après le titre) et dure 1,7 s
    const ENTER = {
      axes: { dur: 600, delay: 650, ease: 'out' },
      tea: { dur: D_DRAW, delay: T_DRAW, ease: 'inOut' },
      tail: { dur: 800, delay: T_DRAW + D_DRAW - 150, ease: 'inOut' },
      rec: { dur: 1000, delay: T_DRAW + D_DRAW + 250, ease: 'out' }
    };
    const FWD = { k: { dur: 1000, ease: 'inOut' }, cafe: { dur: 1400, delay: 450, ease: 'inOut' }, cafeLab: { dur: 600, delay: 1650, ease: 'out' }, hi: { dur: 350 } };
    const BACK = { cafeLab: { dur: 250, ease: 'out' }, cafe: { dur: 700, delay: 100, ease: 'inOut' }, k: { dur: 800, delay: 350, ease: 'inOut' }, hi: { dur: 250 } };
    function targetFor(i) { const t = Object.assign({}, TARGET[Math.min(i, 1)]); t.hi = i >= 1 && hiOn ? 1 : 0; return t; }
    function render(i, animate) {
      if (i < 1 && hiOn) { hiOn = false; btn.attr('aria-pressed', 'false'); }
      stepNow = i;
      const t = targetFor(i);
      bands.rects.attr('aria-label', ariaFor);
      bands.refresh();
      return tl.to(t, t.k >= S.k && t.cafe >= S.cafe ? FWD : BACK, !!animate && !ctx.reduced);
    }

    paint();                                                    // état initial caché (aucun flash avant enter())
    return {
      enter(opts) {
        ctx.tooltip.hide(); bands.hide(); tl.stop();
        hiOn = false; btn.attr('aria-pressed', 'false'); stepNow = 0;
        Object.assign(S, { axes: 0, tea: 0, tail: 0, rec: 0, k: 0, cafe: 0, cafeLab: 0, hi: 0, hover: -1 });
        paint();
        tl.to(targetFor(0), ENTER, !!opts.animate && !ctx.reduced);
      },
      step(i, opts) { render(i, opts && opts.animate !== false); },
      leave() { tl.settle(); bands.hide(); ctx.tooltip.hide(); },
      final() { tl.stop(); render(1, false); },
      destroy() { tl.stop(); }
    };
  }
});
