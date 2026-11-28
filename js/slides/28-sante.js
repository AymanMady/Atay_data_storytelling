/* ATAY — slide « sante » (extra, rang 28) — « Le sucre fournit 13 % de nos calories ; l'obésité adulte a été multipliée par 3,5 depuis 1990 »
 *
 * Slide NOUVELLE (reprise de la slide 17 de la version d'origine), dessinée en recette HARVEST R1 : carte blanche portant DEUX panneaux
 * (obésité, diabète), panneau olive à droite (KPI « 13 % » + points 01 / 02 / 03), navigation « 3e verre », feuille, bloc olive décalé.
 * Graphique D3 : Mauritanie (orange, trait plein) et monde (gris pointillé) avec la zone d'incertitude de l'OMS (Mauritanie seulement),
 * prévalence standardisée sur l'âge. Figure d'origine : figures/f15_sante.png. Données : data/sante.js (aucun nombre retapé) ;
 * spécification : tools/reference/chart_specs/sante.md. Prudence : aucun texte causal — « corrélation n'est pas causalité » (panneau, point 03).
 *
 * ÉTAPES (steps: 2) — l'état FINAL (étape 2) est la figure d'origine + le panneau complet
 *   0  panneau « Obésité » : zone d'incertitude, courbe Mauritanie (6,9 % → 24,1 %) puis monde (16,2 %) ; le panneau « Diabète » attend (cadre atténué) ;
 *      point 01 du panneau olive
 *   1  panneau « Diabète » : mêmes marques (5,7 % → 11,6 %, monde 14,1 %), la note « zone orange » ; point 02 (16 % traités, monde 40 %)
 *   2  le panneau : « 13 % » des calories (seuil OMS : 10 %) et la prudence (point 03)
 *
 * INTERACTIONS
 *   • règle verticale SYNCHRONISÉE sur l'année entre les deux panneaux + info-bulle (valeur, intervalle OMS) ; ← → Début Fin au clavier ;
 *   • étiquettes de fin = légende cliquable : survol = la série est mise en avant dans les deux panneaux ; clic / Entrée / Espace = masquer ou
 *     afficher « Monde » ou « Mauritanie » (jamais les deux) dans les DEUX panneaux ; double-clic / Échap = tout réafficher ;
 *   • note « zone orange » : survol = définition et intervalles de l'OMS ; clic = masquer / afficher les zones d'incertitude ;
 *   • points du panneau (épingler) et KPI (le compteur repart) : kit HARVEST.
 * Moteur : step(i) idempotent ; ctx.reduced / ?test / ?print = état final immédiat. */
(function () {
  'use strict';
  const A = window.ATAY, H = A.shared.harvest, L = A.shared.lignes, XC = A.shared.extrasC;
  const kit = A.kit, N = kit.NBSP;

  /* ── Mise en page (px de scène) ───────────────────────────────────────────────────────────────────────────────── */
  const GEOM = {
    chart: { left: 108, top: 298, width: 1138, height: 692 },
    panel: { left: 1282, top: 298, width: 530, height: 692 },
    source: { left: 108, top: 1006, width: 1704 }
  };
  const PX_PER_PT = 2.6;                    // épaisseur des traits : points matplotlib de la figure d'origine × 2,6
  const PW = 520, GAP = 50;                 // largeur d'un panneau, écart entre les deux
  const AXIS_X = 50;                        // abscisse de l'axe vertical dans un panneau (graduations à gauche)
  const LABEL_COL = 176;                    // colonne des étiquettes de fin (le plus long : « Mauritanie » en gras 26 px ≈ 140 px)
  const MARGIN = { top: 128, right: 0, bottom: 46, left: 0 };   // haut : légende d'origine (2 lignes) puis titre du panneau
  const LAB = { size: 26, lh: 31, gap: 6, dx: 18 };            // étiquettes de fin : corps, interligne, écart minimal entre deux étiquettes, décalage du dernier point
  const STEP_TARGETS = [                    // état i → progression (0…1) : cadre, panneau obésité (a), panneau diabète (b)
    { frame: 1, a: 1, b: 0 },
    { frame: 1, a: 1, b: 1 },
    { frame: 1, a: 1, b: 1 }
  ];
  const ZERO = { frame: 0, a: 0, b: 0 };
  const DIM_B = 0.35;                       // opacité du cadre du panneau « Diabète » tant qu'il attend (état 0)
  const ENTRY_LEAD = 800, FILL_MS = 2800, UNFILL_MS = 700;

  /* ── Question « À votre avis ? » (réponse = le chiffre du titre : × 3,5) ──────────────────────────────────────── */
  function buildPredict() {
    const D = A.data && A.data.sante;
    if (!D) return null;
    const ob = D.panels[0], mau = ob.series.find(s => s.id === 'mauritanie'), mon = ob.series.find(s => s.id === 'monde');
    const dia = D.panels[1].series.find(s => s.id === 'mauritanie');
    const v0 = mau.values[0].value, vN = mau.values[mau.values.length - 1].value, y0 = mau.values[0].year, yN = mau.values[mau.values.length - 1].year;
    const pc = v => kit.fr(v, 1) + N + '%', x = kit.fr(D.facts.obesityRatio1990_2024, 1);
    const why = k => 'Entre ' + y0 + ' et ' + yN + ' l’obésité des adultes passe de ' + pc(v0) + ' à ' + pc(vN) + ' : ' + k;
    return {
      prompt: 'Depuis 1990, par combien l’obésité des adultes a-t-elle été multipliée en Mauritanie' + N + '?',
      options: [
        { t: '× 1,5', ok: false, why: why('bien plus que × 1,5 (' + pc(vN) + ' contre ' + pc(v0) + ').') },
        { t: '× 2', ok: false, why: why('plus que le double (' + pc(vN) + ' contre ' + pc(v0) + ').') },
        { t: '× ' + x, ok: true, why: why('× ' + x + ', au-dessus de la moyenne mondiale (' + pc(mon.endLabel.value) + ').') },
        { t: '× 5', ok: false, why: why('moins que × 5 (le rapport est de × ' + x + ').') }
      ],
      after: 'Le diabète, lui, a ' + (D.facts.diabetesRatio1990_2022 >= 2 ? 'plus que doublé' : 'augmenté') + ' (' + pc(dia.startLabel.value) + ' → ' + pc(dia.endLabel.value) +
        ') mais reste sous la moyenne mondiale. Ces estimations de l’OMS ont une marge d’incertitude, et corrélation n’est pas causalité.'
    };
  }

  ATAY.defineSlide({
    id: 'sante',
    title: (A.data && A.data.sante) ? A.data.sante.meta.title : 'Le sucre fournit 13 % de nos calories ; l’obésité adulte a été multipliée par 3,5 depuis 1990',
    short: 'Obésité et diabète',
    steps: 2,
    transition: 'slide',
    duration: 45,
    predict: buildPredict(),
    css: XC.css('sante') + `
#slide-sante .h-r1 .h-title { left: 273px; top: 113px; width: 1500px; }
#slide-sante .h-source { font-size: 22px; line-height: 1.3; }
#slide-sante .x-panel-title { font-weight: 700; fill: var(--black); }
#slide-sante .x-band { transition: opacity .22s ease; }
#slide-sante .x-band.is-off { opacity: 0; }
#slide-sante .x-guide, #slide-sante .x-cur { pointer-events: none; }
#slide-sante .x-note { cursor: pointer; outline: none; transition: opacity .22s ease; }
#slide-sante .x-note .x-note-bg { fill: var(--accent); fill-opacity: 0; transition: fill-opacity .2s ease; }
#slide-sante .x-note:hover .x-note-bg, #slide-sante .x-note:focus-visible .x-note-bg { fill-opacity: .12; }
#slide-sante .x-note:focus-visible .x-note-bg { stroke: var(--olive); stroke-width: 3; }
#slide-sante .x-note.is-off { opacity: .55; }
#slide-sante .x-note.is-off text { text-decoration: line-through; }
#slide-sante .x-note.is-idle { pointer-events: none; }
`,
    create(ctx) {
      const { d3, charts } = ctx, C = charts.colors;
      const D = ctx.data.sante;
      if (!D) throw new Error('data/sante.js manquant (ATAY.data.sante).');
      const fr = kit.fr, P = D.panelOriginal, F = D.facts;
      const pc = v => fr(v, 1) + N + '%';

      /* ── Données ─────────────────────────────────────────────────────────────────────────────────────────────── */
      const kinds = ['monde', 'mauritanie'];                                     // ordre de dessin : le monde, puis la Mauritanie par-dessus
      const panelsData = D.panels.map(p => {
        const ser = {}; p.series.forEach(s => { ser[s.id] = s; });
        const years = ser.mauritanie.values.map(v => v.year);
        return { def: p, ser, years, n: years.length, y0: years[0], yN: years[years.length - 1], head: p.title.replace(/, %$/, '') };
      });
      const summary = 'Obésité des adultes : Mauritanie de ' + pc(panelsData[0].ser.mauritanie.startLabel.value) + ' en ' + panelsData[0].y0 + ' à ' + pc(panelsData[0].ser.mauritanie.endLabel.value) +
        ' en ' + panelsData[0].yN + ', monde ' + pc(panelsData[0].ser.monde.endLabel.value) + ' ; diabète : Mauritanie de ' + pc(panelsData[1].ser.mauritanie.startLabel.value) + ' à ' +
        pc(panelsData[1].ser.mauritanie.endLabel.value) + ' en ' + panelsData[1].yN + ', monde ' + pc(panelsData[1].ser.monde.endLabel.value) + '. Prévalence standardisée sur l’âge ; zone orange : intervalle d’incertitude de l’OMS.';

      /* ── DOM : recette R1 du kit HARVEST ─────────────────────────────────────────────────────────────────────── */
      const accent = t => '<span class="h-acc">' + t + '</span>';
      let titleHtml = kit.esc(D.meta.title);
      [fr(D.calories.sugarSharePctRounded) + N + '%', fr(F.obesityRatio1990_2024, 1)].forEach(k => { titleHtml = titleHtml.replace(k, accent(k)); });   // « 13 % » (espace insécable dans le titre d'origine) et « 3,5 » en couleur d'accent
      titleHtml = XC.typo(titleHtml);
      const pn = XC.panelFrom(P);
      const points = [pn.points[0], { text: pn.points[1], from: 1 }, { text: pn.points[2], from: 2 }];   // les points suivent le graphique : 01 obésité, 02 diabète, 03 prudence
      ctx.root.innerHTML = H.r1({
        id: 'sante', title: titleHtml, titleSize: 71,
        chart: { label: summary, html: '<p class="x-caption">' + XC.typo(kit.esc(D.meta.subtitleOriginal)) + '</p>' },
        kpi: pn.kpi, points,
        source: XC.typo(kit.esc(D.meta.sourceOriginal)),
        geom: GEOM
      });
      const hv = H.activate(ctx.root, ctx);
      const root = ctx.root;
      root.querySelector('.h-chart').setAttribute('data-no-nav', '');
      root.querySelector('.h-points').insertAdjacentHTML('beforebegin', '<p class="x-kicker" data-anim="fade" data-delay="1500">' + kit.esc(P.heading) + '</p>');

      /* ── Graphique SVG : deux panneaux de même échelle ──────────────────────────────────────────────────────── */
      const zone = H.chartZone(root), size = H.chartSize(root);
      const c = charts.svg(zone, { w: size.w || 1090, h: size.h || 644, margin: MARGIN, label: summary });
      c.svg.attr('class', 'x-chart');
      const ylim = panelsData[0].def.ylim;
      const sy = d3.scaleLinear().domain(ylim).range([c.ih, 0]);
      const plotW = PW - AXIS_X - LABEL_COL;                                      // largeur de tracé pour les 34 ans de l'obésité
      const span = panelsData[0].yN - panelsData[0].y0;                           // même échelle horizontale pour les deux panneaux (1 an = k px)
      const pxYear = plotW / span;
      const sx = p => d3.scaleLinear().domain([p.y0, p.yN]).range([AXIS_X, AXIS_X + (p.yN - p.y0) * pxYear]);

      const ramp = L.ramp;
      const panels = panelsData.map((pd, k) => {
        const def = pd.def, x = sx(pd), ox = k * (PW + GAP);
        const pg = c.g.append('g').attr('class', 'x-panel').attr('data-panel', def.id).attr('transform', 'translate(' + ox + ',0)');
        const P_ = Object.assign(pd, { k, x, ox, pg });
        // cadre : titre, grille, graduations, axes
        const frame = pg.append('g').attr('class', 'x-frame');
        P_.frame = frame;
        P_.title = frame.append('text').attr('class', 'x-panel-title').attr('x', 0).attr('y', -26).attr('font-size', 26).attr('fill', C.ink).text(def.title);
        charts.axisY(frame, sy, { x: AXIS_X, tickValues: def.yTicks, grid: PW - AXIS_X, size: 22, pad: 12, format: charts.fmt(',.0f') });
        P_.gridLines = frame.select('.grid').selectAll('line').attr('stroke-width', 2);
        const xa = charts.axisX(frame, x, { y: c.ih, tickValues: def.xTicks, format: String, size: 22, pad: 14 });
        xa.select('.domain').remove();
        const axisStyle = s => s.attr('stroke', C.axis).attr('stroke-width', 2.4);
        P_.axisL = axisStyle(frame.append('line').attr('class', 'x-axis').attr('x1', AXIS_X).attr('x2', AXIS_X).attr('y1', c.ih).attr('y2', 0));
        P_.axisB = axisStyle(frame.append('line').attr('class', 'x-axis').attr('x1', AXIS_X).attr('x2', PW).attr('y1', c.ih).attr('y2', c.ih));
        P_.tickTexts = frame.selectAll('.axis .tick text');
        // repère vertical (sous les courbes)
        P_.guide = pg.append('line').attr('class', 'x-guide').attr('y1', 0).attr('y2', c.ih).attr('stroke', C.axis).attr('stroke-width', 2.5).attr('stroke-dasharray', '6 6').attr('opacity', 0);
        // marques : un groupe par série (monde en dessous, Mauritanie au-dessus) ; la zone d'incertitude appartient à la Mauritanie
        const clipId = (id) => 'sante-clip-' + def.id + '-' + id;
        const mk = (id) => c.defs.append('clipPath').attr('id', clipId(id)).append('rect').attr('x', AXIS_X - 8).attr('y', -40).attr('height', c.ih + 80).attr('width', 0);
        P_.clip = { monde: mk('monde'), mauritanie: mk('mauritanie') };
        const line = d3.line().x(d => x(d.year)).y(d => sy(d.value)).curve(d3.curveLinear);
        P_.dim = {};
        // zone d'incertitude (Mauritanie seulement) : SOUS les deux courbes (comme la figure), révélée avec la courbe Mauritanie
        P_.band = pg.append('g').attr('class', 'x-band').attr('data-role', 'band').attr('data-panel', def.id).attr('clip-path', 'url(#' + clipId('mauritanie') + ')');
        P_.band.append('path').attr('class', 'x-band-path').attr('data-panel', def.id).attr('fill', def.band.color).attr('fill-opacity', def.band.alpha)
          .attr('d', d3.area().x(d => x(d.year)).y0(d => sy(d.low)).y1(d => sy(d.high)).curve(d3.curveLinear)(pd.ser.mauritanie.values));
        kinds.forEach(id => {
          const s = pd.ser[id], w = s.widthPt * PX_PER_PT;
          const wrap = pg.append('g').attr('class', 'x-dim').attr('data-series', id).attr('data-panel', def.id);
          const gl = wrap.append('g').attr('class', 'x-clip').attr('clip-path', 'url(#' + clipId(id) + ')');
          gl.append('path').attr('class', 'x-line').attr('data-panel', def.id).attr('data-series', id).attr('fill', 'none').attr('stroke', s.color).attr('stroke-width', w)
            .attr('stroke-linejoin', 'round').attr('stroke-linecap', s.dash ? 'butt' : 'round').attr('stroke-dasharray', s.dash ? s.dash.map(m => m * w).join(' ') : null).attr('d', line(s.values));
          // repères invisibles : une marque par année portant année et valeur brute (relues par les tests), jamais dessinées (la figure n'a pas de marqueurs)
          wrap.append('g').attr('class', 'x-pts').attr('aria-hidden', 'true').selectAll('circle').data(s.values).join('circle').attr('class', 'x-pt')
            .attr('data-panel', def.id).attr('data-series', id).attr('data-year', d => d.year).attr('data-value', d => d.value)
            .attr('data-low', d => (d.low === undefined ? null : d.low)).attr('data-high', d => (d.high === undefined ? null : d.high))
            .attr('cx', d => x(d.year)).attr('cy', d => sy(d.value)).attr('r', 3).attr('fill', s.color).attr('opacity', 0).attr('pointer-events', 'none');
          P_.dim[id] = { wrap, gl };
          if (id === 'mauritanie') {
            const sl = s.startLabel;
            P_.start = wrap.append('text').attr('class', 'x-start').attr('data-role', 'start-label').attr('data-panel', def.id)
              .attr('x', x(sl.year) + sl.dxYears * pxYear).attr('y', sy(sl.value + sl.dy)).attr('font-size', LAB.size - 2).attr('font-weight', sl.bold ? 700 : 400).attr('fill', sl.color)
              .attr('stroke', '#fff').attr('stroke-width', 6).attr('stroke-linejoin', 'round').style('paint-order', 'stroke').text(sl.text);
          }
        });
        // curseur : pastilles aux années survolées
        const cur = pg.append('g').attr('class', 'x-cur');
        P_.cur = {};
        kinds.forEach(id => { P_.cur[id] = cur.append('circle').attr('r', 9).attr('fill', pd.ser[id].color).attr('stroke', '#fff').attr('stroke-width', 3).attr('opacity', 0); });
        // zone de survol / clavier : tout le tracé de ce panneau
        const half = pxYear / 2;
        P_.hit = pg.append('rect').attr('class', 'x-hit').attr('x', x(pd.y0) - half).attr('y', 0).attr('width', (pd.yN - pd.y0) * pxYear + pxYear).attr('height', c.ih)
          .attr('tabindex', -1).attr('role', 'img').attr('data-no-nav', '').attr('data-panel', def.id)
          .attr('aria-label', def.title + '. Flèches gauche et droite : parcourir les années.');
        // étiquettes de fin = légende cliquable ; positions écartées pour ne jamais se chevaucher (diabète : 11,6 % et 14,1 % ne sont distants que de 2,5 points)
        const want = kinds.map(id => ({ id, y: sy(pd.ser[id].endLabel.value), h: pd.ser[id].endLabel.lines.length * LAB.lh }));
        want.sort((u, v) => u.y - v.y);
        for (let pass = 0; pass < 3; pass++) for (let i = 1; i < want.length; i++) {
          const need = (want[i - 1].h + want[i].h) / 2 + LAB.gap, got = want[i].y - want[i - 1].y;
          if (got < need) { const d = (need - got) / 2; want[i - 1].y -= d; want[i].y += d; }
        }
        P_.labels = pg.append('g').attr('class', 'x-labels');
        P_.lab = {};
        want.forEach(wl => {
          const s = pd.ser[wl.id], el = s.endLabel, lines = el.lines, lx = x(el.year) + LAB.dx;
          const g = P_.labels.append('g').attr('class', 'x-lab').attr('data-series', wl.id).attr('data-panel', def.id).attr('role', 'button').attr('tabindex', -1).attr('aria-pressed', 'true')
            .attr('data-no-nav', '').attr('aria-label', 'Courbe « ' + (wl.id === 'monde' ? 'Monde' : 'Mauritanie') + ' », ' + def.head + ' : masquer ou afficher dans les deux panneaux').style('--c', s.color);
          const inner = g.append('g').attr('class', 'x-lab-in');
          inner.append('rect').attr('class', 'x-lab-bg').attr('rx', 12);
          const tg = inner.append('g').attr('class', 'x-lab-text');
          lines.forEach((ln, i) => tg.append('text').attr('x', lx).attr('y', wl.y + (i - (lines.length - 1) / 2) * LAB.lh).attr('dominant-baseline', 'central')
            .attr('font-size', LAB.size).attr('font-weight', el.bold ? 700 : 400).attr('fill', el.color)
            .attr('stroke', '#fff').attr('stroke-width', 6).attr('stroke-linejoin', 'round').style('paint-order', 'stroke').text(ln));
          P_.lab[wl.id] = { g, inner, tg };
        });
        return P_;
      });

      // note « zone orange » : dans le panneau de droite, en haut à gauche, hors du cadre atténué (elle explique la zone des DEUX panneaux)
      const NOTE = panelsData[1].def.note, pB = panels[1];
      const noteLines = (function () { const t = NOTE.text.split(' : '); return t.length === 2 ? [t[0] + ' :', t[1]] : [NOTE.text]; })();
      const noteG = pB.pg.append('g').attr('class', 'x-note').attr('role', 'button').attr('tabindex', -1).attr('aria-pressed', 'true').attr('data-no-nav', '')
        .attr('aria-label', NOTE.text + ' : afficher ou masquer les zones');
      const noteIn = noteG.append('g').attr('class', 'x-note-in');
      noteIn.append('rect').attr('class', 'x-note-bg').attr('rx', 10);
      const noteX = pB.x(NOTE.x), noteY = sy(NOTE.y);
      noteIn.append('rect').attr('class', 'x-note-sw').attr('x', noteX).attr('y', noteY - 29).attr('width', 26).attr('height', 16).attr('rx', 3)
        .attr('fill', panelsData[1].def.band.color).attr('fill-opacity', panelsData[1].def.band.alpha).attr('stroke', C.accentLight).attr('stroke-width', 1.5);
      const noteT = noteIn.append('text').attr('class', 'x-note-text').attr('data-role', 'note').attr('font-size', 22).attr('fill', NOTE.color)
        .attr('stroke', '#fff').attr('stroke-width', 6).attr('stroke-linejoin', 'round').style('paint-order', 'stroke');
      noteLines.forEach((t, i) => noteT.append('tspan').attr('x', noteX + 36).attr('y', noteY - 21 + i * 28).attr('dominant-baseline', 'central').text(i < noteLines.length - 1 ? t + ' ' : t));

      /** Mesure les textes (après chargement des polices) : fonds des étiquettes et de la note. */
      function fit() {
        panels.forEach(P_ => kinds.forEach(id => {
          const l = P_.lab[id], b = l.tg.node().getBBox();
          l.inner.select('.x-lab-bg').attr('x', b.x - 12).attr('y', b.y - 8).attr('width', b.width + 24).attr('height', b.height + 16);
        }));
        const b = noteIn.node().getBBox();
        noteIn.select('.x-note-bg').attr('x', noteX - 10).attr('y', noteY - 42).attr('width', b.width + 20 + 8).attr('height', 74);
        paint();
      }

      /* ── paint : dessine tout à partir de l'état S ─────────────────────────────────────────────────────────── */
      const S = Object.assign({}, ZERO);
      const drawn = (sel, len, p) => sel.attr('stroke-dasharray', p >= 1 ? null : len).attr('stroke-dashoffset', p >= 1 ? null : len * (1 - p));
      let readyKey = '';
      function paint() {
        const f = S.frame;
        let key = '';
        panels.forEach(P_ => {
          const prog = P_.k === 0 ? S.a : S.b;
          P_.frame.attr('opacity', P_.k === 0 ? 1 : DIM_B + (1 - DIM_B) * ramp(S.b, 0, 0.25));
          P_.gridLines.attr('opacity', (d, i) => ramp(f, i * 0.05, 0.45 + i * 0.05));
          drawn(P_.axisL, c.ih, ramp(f, 0, 0.6)); drawn(P_.axisB, PW - AXIS_X, ramp(f, 0, 0.7));
          P_.tickTexts.attr('opacity', ramp(f, 0.35, 0.9)); P_.title.attr('opacity', ramp(f, 0.2, 0.7));
          const w = (id, t) => (P_.x(P_.yN) - AXIS_X + 16) * t;                               // largeur du rideau (le dernier point + marge)
          const tM = ramp(prog, 0.04, 0.62), tW = ramp(prog, 0.36, 0.96);
          P_.clip.mauritanie.attr('width', w('mauritanie', tM)); P_.clip.monde.attr('width', w('monde', tW));
          P_.dim.mauritanie.gl.attr('clip-path', tM >= 1 ? null : 'url(#sante-clip-' + P_.def.id + '-mauritanie)');
          P_.dim.monde.gl.attr('clip-path', tW >= 1 ? null : 'url(#sante-clip-' + P_.def.id + '-monde)');
          P_.band.attr('opacity', ramp(prog, 0, 0.3)).attr('clip-path', tM >= 1 ? null : 'url(#sante-clip-' + P_.def.id + '-mauritanie)');
          P_.start.attr('opacity', ramp(prog, 0.12, 0.3));
          const oM = ramp(prog, 0.58, 0.76), oW = ramp(prog, 0.92, 1);
          [['mauritanie', oM], ['monde', oW]].forEach(([id, o]) => {
            const l = P_.lab[id];
            l.inner.attr('opacity', o).attr('transform', o >= 1 ? null : 'translate(' + (-14 * (1 - o)).toFixed(2) + ',0)');
            l.g.classed('is-idle', o < 0.99).attr('tabindex', o >= 0.99 ? 0 : -1);
          });
          P_.hit.attr('tabindex', f >= 0.99 && prog >= 0.99 ? 0 : -1);
          key += (prog >= 0.99 ? '1' : '0');
        });
        noteIn.attr('opacity', ramp(f, 0.5, 1)); noteG.classed('is-idle', f < 0.99).attr('tabindex', f >= 0.99 ? 0 : -1);
        if (key !== readyKey) { readyKey = key; hideCursor(); }
      }

      /* ── Légende cliquable : « Monde », « Mauritanie » (les deux panneaux) et zones d'incertitude ────────────── */
      const off = new Set();                                     // 'monde' | 'mauritanie' | 'band' : état d'interface remis à zéro à chaque entrée
      function applyOff() {
        panels.forEach(P_ => {
          kinds.forEach(id => { P_.dim[id].wrap.classed('is-off', off.has(id)); P_.lab[id].g.classed('is-off', off.has(id)).attr('aria-pressed', off.has(id) ? 'false' : 'true'); });
          P_.band.classed('is-off', off.has('band') || off.has('mauritanie'));
        });
        noteG.classed('is-off', off.has('band')).attr('aria-pressed', off.has('band') ? 'false' : 'true');
      }
      function toggle(id) {
        if (id === 'band') { if (off.has('band')) off.delete('band'); else off.add('band'); }
        else if (off.has(id)) off.delete(id);
        else if (!off.has(id === 'monde' ? 'mauritanie' : 'monde')) off.add(id);               // jamais les deux courbes masquées
        else return;
        applyOff(); hideCursor();
        setFocus(id !== 'band' && !off.has(id) ? id : null);               // une courbe masquée ne met rien en avant
        const hidden = off.has(id);
        ctx.announce(id === 'band' ? 'Zones d’incertitude ' + (hidden ? 'masquées.' : 'affichées.') : 'Courbe « ' + (id === 'monde' ? 'Monde' : 'Mauritanie') + ' » ' + (hidden ? 'masquée.' : 'affichée.'));
      }
      function resetOff() { if (off.size) { off.clear(); applyOff(); ctx.announce('Tout est affiché.'); } }
      function setFocus(id) {
        c.svg.classed('has-focus', !!id);
        panels.forEach(P_ => kinds.forEach(k => { const on = k === id; P_.dim[k].wrap.classed('is-focus', on); P_.lab[k].g.classed('is-focus', on); }));
      }
      const ratioFmt = v => fr(v, 1);
      function labelTip(P_, id) {
        const s = P_.ser[id], a = s.values[0], b = s.values[s.values.length - 1];
        const rat = id === 'mauritanie' ? ' (× ' + ratioFmt(P_.k === 0 ? F.obesityRatio1990_2024 : F.diabetesRatio1990_2022) + ')' : '';
        return '<span class="x-head">' + kit.esc(id === 'monde' ? 'Monde' : 'Mauritanie') + ' · ' + kit.esc(P_.head) + '</span>' +
          a.year + ' → ' + b.year + ' : <b>' + pc(a.value) + ' → ' + pc(b.value) + '</b>' + rat +
          '<span class="x-sub">Cliquer : masquer ou afficher la courbe « ' + (id === 'monde' ? 'Monde' : 'Mauritanie') + ' » dans les deux panneaux</span>';
      }
      panels.forEach(P_ => kinds.forEach(id => {
        const g = P_.lab[id].g;
        const show = (x, y) => { setFocus(id); ctx.tooltip.show(labelTip(P_, id), x, y); };
        g.on('pointerenter', e => { if (e.pointerType === 'mouse') { const p = kit.stagePoint(e); show(p.x, p.y); } })
          .on('pointermove', e => { if (e.pointerType === 'mouse') { const p = kit.stagePoint(e); ctx.tooltip.move(p.x, p.y); } })
          .on('pointerleave', () => { setFocus(null); ctx.tooltip.hide(); })
          .on('focus', function () { if (this.matches(':focus-visible')) { const p = kit.stageCenter(this); show(p.x - 80, p.y + 30); } })
          .on('blur', () => { setFocus(null); ctx.tooltip.hide(); })
          .on('click', () => toggle(id))
          .on('dblclick', () => resetOff())
          .on('keydown', e => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); toggle(id); }
            else if (e.key === 'Escape' && off.size) { e.preventDefault(); resetOff(); }
          });
      }));
      function noteTip() {
        const o = panelsData[0], d = panelsData[1];
        return '<span class="x-head">' + kit.esc(NOTE.text) + '</span>' +
          'Obésité, ' + o.yN + ' : <b>' + fr(F.obesity2024Interval.low, 1) + ' – ' + pc(F.obesity2024Interval.high) + '</b><br>' +
          'Diabète, ' + d.yN + ' : <b>' + fr(F.diabetes2022Interval.low, 1) + ' – ' + pc(F.diabetes2022Interval.high) + '</b>' +
          '<span class="x-sub">Zone dessinée pour la Mauritanie seulement. Cliquer : masquer ou afficher les zones</span>';
      }
      noteG.on('pointerenter', e => { if (e.pointerType === 'mouse') { const p = kit.stagePoint(e); ctx.tooltip.show(noteTip(), p.x, p.y); } })
        .on('pointermove', e => { if (e.pointerType === 'mouse') { const p = kit.stagePoint(e); ctx.tooltip.move(p.x, p.y); } })
        .on('pointerleave', () => ctx.tooltip.hide())
        .on('focus', function () { if (this.matches(':focus-visible')) { const p = kit.stageCenter(this); ctx.tooltip.show(noteTip(), p.x, p.y + 40); } })
        .on('blur', () => ctx.tooltip.hide())
        .on('click', () => toggle('band'))
        .on('dblclick', () => resetOff())
        .on('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); toggle('band'); }
          else if (e.key === 'Escape' && off.size) { e.preventDefault(); resetOff(); }
        });

      /* ── Repère vertical synchronisé et info-bulle ─────────────────────────────────────────────────────────── */
      const progOf = P_ => (P_.k === 0 ? S.a : S.b);
      const isReady = P_ => S.frame >= 0.99 && progOf(P_) >= 0.99;
      function tipHtml(P_, i) {
        const year = P_.years[i];
        let h = '<span class="x-head">' + year + ' · ' + kit.esc(P_.head) + '</span>';
        const m = P_.ser.mauritanie.values[i], w = P_.ser.monde.values[i];
        if (!off.has('mauritanie')) h += XC.row('line', P_.ser.mauritanie.color, 'Mauritanie : <b>' + pc(m.value) + '</b>' + (off.has('band') ? '' : ' (intervalle OMS ' + fr(m.low, 1) + ' – ' + pc(m.high) + ')'));
        if (!off.has('monde')) h += XC.row('dash', P_.ser.monde.color, 'Monde : <b>' + pc(w.value) + '</b>');
        return h + '<span class="x-sub">Prévalence standardisée sur l’âge</span>';
      }
      const plain = html => { const t = document.createElement('div'); t.innerHTML = html.replace(/<br>|<\/span>/g, '. '); return (t.textContent || '').replace(/\s+/g, ' ').trim(); };
      function placeRule(P_, year) {
        const i = P_.years.indexOf(year);
        if (i < 0 || !isReady(P_)) { P_.guide.attr('opacity', 0); kinds.forEach(id => P_.cur[id].attr('opacity', 0)); return; }
        const px = P_.x(year);
        P_.guide.attr('x1', px).attr('x2', px).attr('opacity', 1);
        kinds.forEach(id => P_.cur[id].attr('cx', px).attr('cy', sy(P_.ser[id].values[i].value)).attr('opacity', off.has(id) ? 0 : 1));
      }
      function showCursor(P_, i, via, evt) {
        const year = P_.years[i];
        panels.forEach(Q => placeRule(Q, year));                                       // règle synchronisée : l'autre panneau si l'année y existe
        const html = tipHtml(P_, i), org = XC.origin(zone, root);
        const pt = via === 'pointer' ? kit.stagePoint(evt) : { x: org.x + MARGIN.left + P_.ox + P_.x(year), y: org.y + MARGIN.top + sy(P_.ser.mauritanie.values[i].value) - 120 };
        ctx.tooltip.show(html, pt.x, pt.y);
        if (via === 'key') ctx.announce(plain(html));
      }
      function hideCursor() {
        panels.forEach(P_ => { P_.guide.attr('opacity', 0); kinds.forEach(id => P_.cur[id].attr('opacity', 0)); });
        ctx.tooltip.hide();
      }
      const scrubs = panels.map(P_ => XC.scrub({
        hit: P_.hit, ctx, count: P_.n, ns: 'sante' + P_.k, ready: () => isReady(P_),
        indexAt: evt => {
          const org = XC.origin(zone, root), lx = kit.stagePoint(evt).x - org.x - MARGIN.left - P_.ox;
          const i = Math.round((lx - P_.x(P_.y0)) / pxYear);
          return i < 0 || i > P_.n - 1 ? -1 : i;
        },
        show: (i, via, evt) => showCursor(P_, i, via, evt), hide: hideCursor
      }));

      /* ── Chorégraphie ────────────────────────────────────────────────────────────────────────────────────────── */
      const tl = L.timeline(ctx, S, paint);
      function specsFor(t) {
        const entry = S.frame < 0.5;
        return {
          frame: { dur: 1000 },
          a: { dur: t.a < S.a ? UNFILL_MS : FILL_MS, delay: entry ? ENTRY_LEAD : 0 },
          b: { dur: t.b < S.b ? UNFILL_MS : FILL_MS, delay: 0 }
        };
      }
      const kpi = root.querySelector('.h-kpi[data-count]');
      let curStep = 0;
      /** Étape 2 = le panneau : le compteur « 13 % » repart (signal discret), sans jamais changer la valeur finale. */
      function cueKpi() {
        if (kpi) A.anim.count(kpi, parseFloat(kpi.dataset.count), { decimals: 0, suffix: N + '%', dur: 1100, delay: 250 });
      }
      function render(i, animate) {
        const a = !!animate && !ctx.reduced, t = STEP_TARGETS[i], prev = curStep;
        curStep = i;
        tl.to(t, specsFor(t), a);
        if (a && i >= 2 && prev < 2) cueKpi();
      }

      document.fonts && document.fonts.ready.then(fit);
      fit();
      render(0, false);

      return {
        // enter() : appelée à CHAQUE entrée → remise à zéro puis état 0 (cadre des deux panneaux, puis l'obésité)
        enter(opts) {
          tl.stop(); scrubs.forEach(s => s.hide()); setFocus(null); off.clear(); applyOff();
          Object.assign(S, ZERO); paint();
          render(0, !!opts.animate);
        },
        step(i, opts) { render(i, opts.animate); },
        leave() { tl.settle(); scrubs.forEach(s => s.hide()); setFocus(null); ctx.tooltip.hide(); },
        final() { tl.stop(); off.clear(); applyOff(); render(2, false); },
        destroy() { tl.stop(); scrubs.forEach(s => s.destroy()); hv.destroy(); }
      };
    }
  });
})();
