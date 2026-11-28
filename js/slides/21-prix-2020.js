/* ATAY — slide « prix-2020 » — Canva 17
 * Mise en page : squelette FIDÈLE du convertisseur (feuilles, titre) ; le graphique d'origine (PNG) est remplacé par un graphique D3.
 * Données : data/prix-2020.js (relues, jamais retapées) ; spécification : tools/reference/chart_specs/prix-2020.md.
 *
 * Étapes (steps: 3) — le graphique reste en place et change d'état :
 *   0  axes + grille, puis la courbe POINTILLÉE grise du cours mondial se dessine
 *   1  la courbe VERTE du prix unitaire déclaré se dessine (« 124 » en 2019, « 796 » en 2023, étiquette de fin)
 *   2  la zone 2016–2019 se teinte en orange + « 2016–2019 : prix déclaré = 0,38 × prix mondial »
 *   3  « 2020–2025 : 1,46 × prix mondial (sucre raffiné + fret + assurance) » (la teinte s'efface : l'état final = la figure d'origine)
 * Interactions : repère vertical qui suit la souris (ou ← / →) + info-bulle (année, prix déclaré, prix mondial, rapport) ;
 *                survol d'une annotation = halo de la période ; clic sur une étiquette de courbe = met la courbe en avant.
 *
 * Géométrie : le SVG couvre toute la scène (1 unité = 1 px de scène) ; la boîte du tracé et les échelles viennent de la
 * spécification (§5 : x 373,4 → 1 632,1 · y 244,1 (900) → 926,6 (0)).
 */
ATAY.defineSlide({
  id: 'prix-2020',
  title: 'Avant 2020, le sucre était déclaré 2,6 fois moins cher que le cours mondial',
  short: 'Prix du sucre',
  steps: 3,
  transition: 'slide',
  duration: 45,
  // Question « À votre avis ? » : réponse = le chiffre du titre (2,6). Les explications viennent de data/prix-2020.js et du script oral.
  predict: (function () {
    const kit = ATAY.kit, D = ATAY.data && ATAY.data['prix-2020'];
    if (!D) return null;
    const before = D.periods.find(p => p.id === 'before');
    const first = D.rows[0], r2019 = D.rows.find(r => r.year === 2019);
    const x = (v, d) => kit.fr(v, d === undefined ? 2 : d);
    return {
      prompt: 'Avant 2020, le sucre était déclaré combien de fois moins cher que le cours mondial&nbsp;?',
      options: [
        { t: '1,5 fois', ok: false, why: 'Trop peu&nbsp;: sur 2016–2019, le prix déclaré valait en moyenne ' + x(before.ratio) + '&nbsp;× le cours mondial, soit moins de la moitié.' },
        { t: '2,6 fois', ok: true, why: 'Le prix déclaré valait en moyenne ' + x(before.ratio) + '&nbsp;× le cours mondial (1&nbsp;÷&nbsp;' + x(before.ratio) + ' ≈ 2,6)&nbsp;: en 2019, ' +
          x(r2019.declared_usd_t, 0) + '&nbsp;USD/t déclarés pour un cours mondial de ' + x(r2019.world_usd_t, 0) + '&nbsp;USD/t.' },
        { t: '5 fois', ok: false, why: 'Trop&nbsp;: même en ' + first.year + ', l’année la plus écartée, le prix déclaré valait encore ' + x(first.ratio) + '&nbsp;× le cours mondial (environ ' + x(1 / first.ratio, 1) + ' fois moins cher).' },
        { t: '10 fois', ok: false, why: 'Beaucoup trop&nbsp;: aucune année de 2016 à 2019 ne tombe sous ' + x(first.ratio) + '&nbsp;× le cours mondial.' }
      ],
      after: 'Une partie de la «&nbsp;flambée&nbsp;» de la facture du sucre est donc un changement de mesure, pas seulement une hausse réelle.'
    };
  })(),
  css: `
#slide-prix-2020 .duo-title { left:198.1px; top:43.35px; width:1523.8px; margin-top:-2.56px; }
/* Le graphique couvre toute la scène (coordonnées de scène) ; seuls ses éléments interactifs captent la souris. */
#slide-prix-2020 .prix-chart { left:0; top:0; width:1920px; height:1080px; z-index:30; pointer-events:none; }
#slide-prix-2020 .prix-chart svg text { user-select:none; }
#slide-prix-2020 .hit { fill:transparent; pointer-events:all; cursor:crosshair; }
#slide-prix-2020 .hit:focus-visible { outline:3px solid var(--olive); outline-offset:-3px; border-radius:0; }
#slide-prix-2020 .cursor { pointer-events:none; transition:transform .16s var(--ease-out), opacity .2s; }
#slide-prix-2020 .zone { pointer-events:none; transition:opacity .45s ease; }
#slide-prix-2020 .series, #slide-prix-2020 .series-label { transition:opacity .35s ease; }
#slide-prix-2020 .series, #slide-prix-2020 .annot { pointer-events:none; }
#slide-prix-2020 .annot.is-live { pointer-events:all; cursor:help; }
#slide-prix-2020 .pt { transform-box:fill-box; transform-origin:50% 50%; transition:r .16s var(--ease-out); }
#slide-prix-2020 .series-label { cursor:pointer; pointer-events:all; }
#slide-prix-2020 .series-label.is-off { pointer-events:none; }
#slide-prix-2020 .series-label .box { fill:transparent; }
#slide-prix-2020 .series-label:focus-visible { outline:3px solid var(--olive); outline-offset:2px; border-radius:6px; }
#slide-prix-2020 .prix-chart[data-focus="declared"] .series-world,
#slide-prix-2020 .prix-chart[data-focus="declared"] .lbl-world { opacity:.28; }
#slide-prix-2020 .prix-chart[data-focus="world"] .series-declared,
#slide-prix-2020 .prix-chart[data-focus="world"] .lbl-declared { opacity:.28; }
#slide-prix-2020 .tip-row { display:block; white-space:nowrap; }
#slide-prix-2020 .tip-dot { display:inline-block; width:16px; height:16px; margin-right:10px; border-radius:50%; vertical-align:-1px; }
#slide-prix-2020 .tip-sub { display:block; margin-top:6px; padding-top:6px; border-top:2px solid var(--grid); color:var(--text-soft); font-size:24px; }
`,
  create(ctx) {
    const { d3, kit, charts, anim } = ctx, C = charts.colors;
    const D = ctx.data['prix-2020'];
    const rows = D.rows, n = rows.length, years = rows.map(r => r.year);
    const fr = kit.fr, TIMES = kit.TIMES, NB = kit.NBSP;
    const byId = id => D.meta.series.find(s => s.id === id);
    const lines = s => s.split('\n');
    const SIZE = { tick: 26, label: 25, annot: 26, value: 24, title: 27 };      // px de scène (spécification §4.4)
    const LH = 1.12;                                                              // interligne des étiquettes (≈ 28 px, comme la figure)

    ctx.root.innerHTML = `
    <img class="leaf duo-leaf-bl" src="assets/img/leaf.webp" alt="" aria-hidden="true" draggable="false" data-anim="drop" data-delay="250" data-dur="900" data-loop="sway">
    <img class="leaf duo-leaf-r" src="assets/img/leaf.webp" alt="" aria-hidden="true" draggable="false" data-anim="drop" data-delay="400" data-dur="900" data-loop="sway">
    <div class="chart-zone prix-chart"></div>
    <div class="tx title ts-slide-title-2 duo-title" data-anim="rise" data-delay="500" data-dur="800"><p>Avant 2020, le sucre était déclaré 2,6 fois moins cher que le cours mondial</p></div>`;

    /* ── Échelles : boîte du tracé en coordonnées de scène (spécification §5) ─────────────────── */
    const PLOT = { left: 373.4, top: 244.1, right: 1632.1, bottom: 926.6 };
    const c = charts.svg(ctx.root.querySelector('.prix-chart'), {
      w: ctx.stage.w, h: ctx.stage.h,
      margin: { top: PLOT.top, left: PLOT.left, right: ctx.stage.w - PLOT.right, bottom: ctx.stage.h - PLOT.bottom },
      label: 'Prix unitaire déclaré à l’import du sucre en Mauritanie et prix mondial du sucre brut, de 2016 à 2025, en dollars US par tonne'
    });
    c.svg.attr('role', 'group');
    const g = c.g, iw = c.iw, ih = c.ih;
    const x = d3.scaleLinear().domain(D.meta.axes.x.domain).range([0, iw]);
    const y = d3.scaleLinear().domain(D.meta.axes.y.domain).range([ih, 0]);
    const yTicks = D.meta.axes.y.ticks;
    const xText = new Map(D.meta.axes.x.tick_labels.map(t => [t.year, t.text]));

    /* ── Grille, axes, libellé de l'axe (fondu à l'entrée) ───────────────────────────────────── */
    const grid = charts.grid(c, y, { tickValues: yTicks, length: iw }).attr('data-anim', 'fade').attr('data-delay', 700).attr('data-dur', 500);
    const axisY = charts.axisY(c, y, { tickValues: yTicks, format: charts.fmt(',.0f'), size: SIZE.tick, pad: 13.6 }).attr('data-anim', 'fade').attr('data-delay', 800);
    const axisX = charts.axisX(c, x, { y: ih, tickValues: Array.from(xText.keys()), format: d => xText.get(d), size: SIZE.tick, pad: 13.6 }).attr('data-anim', 'fade').attr('data-delay', 800);
    const axisLine = g.append('line').attr('class', 'axis-line').attr('x1', 0).attr('x2', 0).attr('y1', 0).attr('y2', ih)
      .attr('stroke', C.axis).attr('stroke-width', 2).attr('data-anim', 'fade').attr('data-delay', 800);
    // libellé « dollars US par tonne » : pivoté, centré à x ≈ 295 (la ligne de base est ~9 px plus à droite que le centre du texte)
    const yTitle = charts.label(g, { x: 0, y: 0, text: D.labels.y_axis, size: SIZE.title, weight: 400, anchor: 'middle', color: C.text, halo: false })
      .attr('transform', 'translate(-68.5,' + (ih / 2) + ') rotate(-90)').attr('data-anim', 'fade').attr('data-delay', 900);

    /* ── Zones des deux périodes (teinte : étape 2 pour 2016–2019, halo au survol des annotations) ─ */
    const per = id => D.periods.find(p => p.id === id);
    const xCut = x((per('before').to + per('after').from) / 2);                 // 2019,5 : entre les deux périodes
    const xEnd = x(per('after').to + 0.5);
    const zones = g.insert('g', ':first-child').attr('class', 'zones').attr('aria-hidden', 'true');
    const zoneBefore = zones.append('rect').attr('class', 'zone zone-before').attr('x', 0).attr('y', 0).attr('width', xCut).attr('height', ih).attr('fill', C.accentLight).style('opacity', 0);
    const zoneAfter = zones.append('rect').attr('class', 'zone zone-after').attr('x', xCut).attr('y', 0).attr('width', xEnd - xCut).attr('height', ih).attr('fill', C.grid).style('opacity', 0);
    const ZONE_OPACITY = { before: 0.5, after: 0.4 };

    /* ── Zone de survol (pleine hauteur) : repère vertical + info-bulle ──────────────────────── */
    const hit = g.append('rect').attr('class', 'hit').attr('x', 0).attr('y', 0).attr('width', x(years[n - 1] + 0.5)).attr('height', ih)
      .attr('tabindex', 0).attr('role', 'group')
      .attr('aria-label', 'Prix déclaré et prix mondial du sucre, de ' + years[0] + ' à ' + years[n - 1] + '. Flèches gauche et droite : changer d’année. Échap : quitter.');
    const cursor = g.append('g').attr('class', 'cursor').attr('aria-hidden', 'true').style('opacity', 0);
    cursor.append('line').attr('x1', 0).attr('x2', 0).attr('y1', 0).attr('y2', ih).attr('stroke', C.axis).attr('stroke-width', 1.8);

    /* ── Courbes : pointillée grise (cours mondial) sous la verte (prix déclaré) ─────────────── */
    const DASH = '18.2 9.1';                                                    // motif de la figure (8 pt / 4 pt)
    const SPEC = {
      world:    { color: C.text,  width: 4.5, r: 5.7,  dash: DASH },
      declared: { color: C.sugar, width: 5.9, r: 7.95, dash: null }
    };
    const point = (r, id) => [x(r.year), y(r[byId(id).field])];
    function buildSeries(id) {
      const s = SPEC[id], field = byId(id).field;
      const grp = g.append('g').attr('class', 'series series-' + id).attr('data-series', id);
      const clipId = 'prix-2020-clip-' + id;
      const clipRect = c.defs.append('clipPath').attr('id', clipId).append('rect').attr('y', -ih).attr('height', ih * 3);
      const path = grp.append('path').attr('class', 'line').attr('fill', 'none').attr('stroke', s.color).attr('stroke-width', s.width)
        .attr('stroke-linejoin', 'round').attr('stroke-linecap', s.dash ? 'butt' : 'round').attr('stroke-dasharray', s.dash)
        .attr('d', d3.line()(rows.map(r => point(r, id)))).attr('clip-path', 'url(#' + clipId + ')');
      const pts = grp.selectAll('circle').data(rows).join('circle').attr('class', 'pt')
        .attr('cx', r => x(r.year)).attr('cy', r => y(r[field])).attr('r', s.r).attr('fill', s.color)
        .attr('data-series', id).attr('data-year', r => r.year).attr('data-value', r => r[field]).attr('data-raw', r => r[field + '_raw']);
      return { id, grp, path, pts, clipRect, x0: x(years[0]) - 14, x1: x(years[n - 1]) + 14 };
    }
    const world = buildSeries('world'), declared = buildSeries('declared');
    declared.pts.attr('role', 'img').attr('aria-label', r => r.year + ' : prix déclaré ' + fr(r.declared_usd_t, 0) + ' USD/t, cours mondial ' + fr(r.world_usd_t, 0) + ' USD/t');

    // valeurs « 124 » (sous le point 2019) et « 796 » (au-dessus du point 2023) : appartiennent à la courbe verte
    const valueLabels = D.value_labels.map(v => {
      const r = rows.find(rr => rr.year === v.year), val = r[byId(v.series).field];
      const below = v.year === 2019;                                          // spec §4.4 : 124 − 55 (sous), 796 + 30 (au-dessus)
      const el = charts.label(declared.grp, { x: x(v.year), y: y(val + (below ? -55 : 30)), text: v.text, size: SIZE.value, weight: 500, anchor: 'middle', color: C.sugar, halo: false })
        .attr('data-series', v.series).attr('data-year', v.year).attr('class', 'label value-label');
      return { el, year: v.year, px: x(v.year) };
    });

    /* ── Étiquettes de fin de courbe (boutons : clic = mettre la courbe en avant) ────────────── */
    function endLabel(id, color, weight) {
      const r = rows[n - 1], text = lines(D.labels['series_' + id]);
      const cy = y(r[byId(id).field]), ax = x(2025.15);
      const grp = g.append('g').attr('class', 'series-label lbl-' + id).attr('data-series', id)
        .attr('role', 'button').attr('tabindex', -1).attr('aria-pressed', 'false')
        .attr('aria-label', 'Mettre en avant la courbe : ' + text.join(' ') + '. Cliquer de nouveau pour revenir.');
      grp.append('rect').attr('class', 'box').attr('x', ax - 10).attr('y', cy - 38).attr('width', 300).attr('height', 76).attr('rx', 8);
      charts.label(grp, { x: ax, y: cy - 6.5, text, size: SIZE.label, weight, anchor: 'start', color, halo: false, lineHeight: LH }).attr('pointer-events', 'none');
      return grp;
    }
    const lblWorld = endLabel('world', C.text, 400), lblDeclared = endLabel('declared', C.sugar, 700);

    /* ── Annotations des deux périodes (entrées déclaratives par étape) ──────────────────────── */
    function annotation(period, step, color, weight, size) {
      const p = per(period), text = lines(D.labels['period_' + period]);
      const mid = x(period === 'before' ? 2017.55 : 2022.5);                  // abscisse de donnée du centre du texte (spec §4.4)
      const base2 = y(period === 'before' ? 610 : 120);                       // ligne de base de la 2e ligne
      const grp = g.append('g').attr('class', 'annot annot-' + period).attr('data-period', period)
        .attr('data-anim', 'rise').attr('data-from', step).attr('data-dur', 750).attr('data-delay', 350);
      grp.append('rect').attr('class', 'box').attr('x', mid - 220).attr('y', base2 - size * LH - size).attr('width', 440).attr('height', size * LH + size * 1.7).attr('fill', 'transparent');
      charts.label(grp, { x: mid, y: base2 - size * LH, text, size, weight, anchor: 'middle', color, halo: false, lineHeight: LH }).attr('pointer-events', 'none');
      return grp.attr('data-ratio', p.ratio);
    }
    const annBefore = annotation('before', 2, C.accent, 700, SIZE.annot);
    const annAfter = annotation('after', 3, C.text, 400, SIZE.label);

    /* ── Animations pilotées par une progression p ∈ [0, 1] (idempotentes, réversibles, annulables) ── */
    const PF = ATAY.prixFacture, back = PF.ease.back;                           // actes et rebond : voir _shared-prix-facture.js
    const POP_PX = 70;                                                          // distance du front de tracé sur laquelle un point « pop »
    /** Applique la progression p à une courbe : tracé (clip) jusqu'au front, points et valeurs qui poussent à son passage. */
    function applySeries(s, p) {
      const front = s.x0 + p * (s.x1 - s.x0);
      s.clipRect.attr('x', s.x0).attr('width', Math.max(0, front - s.x0));
      const full = p >= 1, none = p <= 0;
      const pop = (el, px) => {
        const q = kit.clamp((front - px + 8) / POP_PX, 0, 1);
        el.style.opacity = full ? '' : String(none ? 0 : Math.min(1, q * 3));
        el.style.scale = full ? '' : String(0.3 + 0.7 * back(q));
      };
      s.pts.each(function (r) { pop(this, x(r.year)); });
      if (s.id === 'declared') valueLabels.forEach(v => pop(v.el.node(), v.px));
    }
    const rWorld = PF.makeReveal(p => {
      applySeries(world, p);
      lblWorld.style('opacity', p >= 1 ? null : kit.clamp((p - 0.85) / 0.15, 0, 1));
    });
    const rDeclared = PF.makeReveal(p => {
      applySeries(declared, p);
      lblDeclared.style('opacity', p >= 1 ? null : kit.clamp((p - 0.85) / 0.15, 0, 1));
    });
    const reveals = [rWorld, rDeclared];

    /* ── Teintes des zones ───────────────────────────────────────────────────────────────────── */
    let step = 0, hover = '', flash = false, flashTimer = 0;
    function syncZones() {
      zoneBefore.style('opacity', (step === 2 || hover === 'before') ? ZONE_OPACITY.before : 0);
      zoneAfter.style('opacity', (flash || hover === 'after') ? ZONE_OPACITY.after : 0);
    }
    function setHover(period) { hover = period; syncZones(); }
    [[annBefore, 'before'], [annAfter, 'after']].forEach(([a, period]) => {
      a.on('pointerenter', () => setHover(period)).on('pointerleave', () => setHover(''))
        .on('focus', () => setHover(period)).on('blur', () => setHover(''));
    });

    /* ── Mise en avant d'une courbe (clic sur son étiquette) ─────────────────────────────────── */
    let focusSeries = '';
    function setFocusSeries(id) {
      focusSeries = id;
      c.svg.node().parentNode.dataset.focus = id;
      [lblWorld, lblDeclared].forEach(l => l.attr('aria-pressed', l.attr('data-series') === id ? 'true' : 'false'));
    }
    [lblWorld, lblDeclared].forEach(l => {
      const id = l.attr('data-series');
      const toggle = () => setFocusSeries(focusSeries === id ? '' : id);
      l.on('click', toggle).on('keydown', ev => {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); toggle(); }
      });
    });

    /* ── Repère vertical + info-bulle ────────────────────────────────────────────────────────── */
    let cur = -1, curPoint = null;
    const meanText = r => {
      const id = r.year <= per('before').to ? 'before' : 'after', p = per(id);
      const shown = id === 'before' ? step >= 2 : step >= 3;                 // la moyenne n'est citée qu'une fois son annotation à l'écran
      return shown ? '<span class="tip-sub">Moyenne ' + p.from + '–' + p.to + '&nbsp;: ' + TIMES + NB + fr(p.ratio, 2) + '</span>' : '';
    };
    function tipHtml(i) {
      const r = rows[i], showDecl = step >= 1;
      const dot = col => '<i class="tip-dot" style="background:' + col + '"></i>';
      let h = '<b>' + (r.provisional ? r.year + '*' + NB + '— provisoire' : r.year) + '</b>';
      if (showDecl) h += '<span class="tip-row">' + dot(C.sugar) + 'Prix déclaré à l’import&nbsp;: <b>' + fr(r.declared_usd_t, 0) + NB + 'USD/t</b></span>';
      h += '<span class="tip-row">' + dot(C.text) + 'Prix mondial du sucre brut&nbsp;: <b>' + fr(r.world_usd_t, 0) + NB + 'USD/t</b></span>';
      if (showDecl) h += '<span class="tip-row">Déclaré ÷ mondial&nbsp;: <b>' + TIMES + NB + fr(r.ratio, 2) + '</b></span>' + meanText(r);
      return h;
    }
    function showAt(i, pt) {
      cur = i; curPoint = pt;
      cursor.style('transform', 'translate(' + x(years[i]) + 'px,0)').style('opacity', 1);
      world.pts.attr('r', (r, k) => SPEC.world.r * (k === i ? 1.25 : 1));
      declared.pts.attr('r', (r, k) => SPEC.declared.r * (k === i ? 1.25 : 1));
      ctx.tooltip.show(tipHtml(i), pt.x, pt.y);
    }
    function hideCursor() {
      cur = -1; curPoint = null;
      cursor.style('opacity', 0);
      world.pts.attr('r', SPEC.world.r); declared.pts.attr('r', SPEC.declared.r);
      ctx.tooltip.hide();
    }
    const nearest = ev => { const p = kit.stagePoint(ev); return { i: kit.clamp(Math.round(x.invert(p.x - PLOT.left)) - years[0], 0, n - 1), pt: p }; };
    const onPointer = ev => { if (ev.pointerType === 'touch' && ev.type === 'pointermove') return; const o = nearest(ev); showAt(o.i, o.pt); };
    [hit, lblWorld, lblDeclared, annBefore, annAfter].forEach(e => e.on('mousedown', ev => ev.preventDefault()));   // pas de cadre de focus au clic souris
    hit.on('pointerenter', onPointer).on('pointermove', onPointer).on('pointerdown', onPointer)
      .on('pointerleave', ev => { if (ev.pointerType !== 'touch') hideCursor(); })
      .on('focus', () => {
        if (cur < 0) showAt(0, kit.stageCenter((step >= 1 ? declared : world).pts.nodes()[0]));
      })
      .on('blur', hideCursor)
      .on('keydown', ev => {
        const k = ev.key; let i = cur < 0 ? 0 : cur;
        if (k === 'ArrowRight') i = Math.min(n - 1, i + 1); else if (k === 'ArrowLeft') i = Math.max(0, i - 1);
        else if (k === 'Home') i = 0; else if (k === 'End') i = n - 1;
        else if (k === 'Escape') { ev.preventDefault(); ev.stopPropagation(); hideCursor(); hit.node().blur(); return; }
        else return;
        ev.preventDefault(); ev.stopPropagation();                             // ← / → changent d'année, pas de slide
        const c0 = kit.stageCenter((step >= 1 ? declared : world).pts.nodes()[i]);
        showAt(i, c0);
      });

    /* ── État d'étape : render(i, animer) — idempotent et sans mémoire ──────────────────────── */
    function render(i, animate, entering) {
      const a = !!animate && !ctx.reduced;
      step = i;
      rWorld.to(1, a, { dur: 1400, delay: entering ? 1100 : 0, ease: 'inOut' });            // le cours mondial est le repère : présent dès l'état 0
      rDeclared.to(i >= 1 ? 1 : 0, a, { dur: 2000, delay: 150, ease: 'inOut' });
      // halo « flash » de la période 2020–2025 à l'arrivée à l'étape 3 (jamais dans l'état de repos)
      ctx.clearTimer(flashTimer); flash = false;
      if (i === 3 && a) { flash = true; flashTimer = ctx.timer(() => { flash = false; syncZones(); }, 1900); }
      syncZones();
      // éléments interactifs : seulement quand ils sont à l'écran
      lblWorld.classed('is-off', false).attr('tabindex', 0);
      lblDeclared.classed('is-off', i < 1).attr('tabindex', i >= 1 ? 0 : -1);
      if (i < 1 && focusSeries === 'declared') setFocusSeries('');
      annBefore.classed('is-live', i >= 2).attr('tabindex', i >= 2 ? 0 : null);
      annAfter.classed('is-live', i >= 3).attr('tabindex', i >= 3 ? 0 : null);
      if (cur >= 0 && curPoint) showAt(cur, curPoint);                         // met l'info-bulle à jour (contenu selon l'étape)
    }

    reveals.forEach(r => r.reset());                                           // avant la 1re entrée : tout caché (aucun flash pendant la transition)
    return {
      // enter() est appelée à CHAQUE entrée : on repart de l'état caché (étape 0) puis on joue l'état 0.
      enter(opts) {
        hideCursor(); setFocusSeries(''); hover = '';
        reveals.forEach(r => r.reset());
        render(0, opts.animate, true);
      },
      step(i, opts) { render(i, opts.animate, false); },
      leave() { reveals.forEach(r => r.cancel()); hideCursor(); },
      final() { render(ctx.steps, false, false); },
      destroy() { reveals.forEach(r => r.cancel()); }
    };
  }
});
