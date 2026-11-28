/* ATAY — slide « sucre-importations » — Canva 14.
 * Mise en page issue du squelette fidèle du convertisseur (titre, bloc olive, feuille) ; graphique D3 à la place du PNG.
 * Données : data/sucre-importations.js (jamais de chiffre retapé) ; spécification : tools/reference/chart_specs/sucre-importations.md.
 * Code partagé avec la slide the-importations : js/slides/_shared-lignes.js (ATAY.shared.lignes).
 *
 *   état 0 : axes en fondu → estimation FAOSTAT 2015 (anneau + pointillé sauge) → la courbe olive se dessine de 2016 à 2024,
 *            points et étiquettes à son passage → pointillé 2025*, anneau et « 454 498 t ».
 *   étape 1 : les variations « +73 % », « −23 % », « −24 % », « +44 % » arrivent en cascade (les « dents de scie »).
 *   étape 2 : le record 2024 devient orange (« 508 802 t / maximum », compteur) et le minimum 2016 est étiqueté (« 275 240 t / minimum »).
 *   interactions : survol (ou ← →) d'une année = guide + info-bulle ; clic / Entrée sur une année = écart au record, second clic = retour.
 * Les étapes 0/1/2 réorganisent l'apparition des étiquettes de D.annotations (le champ « step » du fichier de données n'est pas utilisé).
 */
ATAY.defineSlide({
  id: 'sucre-importations',
  title: 'Sucre : des importations en dents de scie, record de 509 000 tonnes en 2024',
  short: 'Importations de sucre',
  steps: 2,
  transition: 'slide',
  duration: 15,
  // Question « À votre avis ? » (touche Q) : la réponse est le chiffre du titre (509 000 t, soit 508 802 t en 2024).
  predict: (function () {
    const D = ATAY.data['sucre-importations'], fr = ATAY.kit.fr, N = '&nbsp;';
    const t = year => D.sugar[D.years.indexOf(year)].tonnes;
    return {
      prompt: 'À votre avis, quel est le record annuel d’importations de sucre de la Mauritanie' + N + '?',
      options: [
        { t: '275' + N + '000' + N + 't', ok: false, why: 'C’est le plus bas niveau de la période (' + fr(t(2016)) + N + 't en 2016), pas le record.' },
        { t: '393' + N + '000' + N + 't', ok: false, why: 'C’est l’estimation FAOSTAT de 2015 (' + fr(t(2015)) + N + 't) : un point de départ, pas le record.' },
        { t: '509' + N + '000' + N + 't', ok: true, why: 'Le record est de ' + fr(D.facts.max.tonnes) + N + 't en ' + D.facts.max.year + ', soit environ 509' + N + '000' + N + 'tonnes.' },
        { t: '1' + N + '000' + N + '000' + N + 't', ok: false, why: 'Beaucoup trop : aucune année ne dépasse ' + fr(D.facts.max.tonnes) + N + 't (' + D.facts.max.year + ').' }
      ],
      after: 'Entre 2016 et 2025, le sens de la courbe s’inverse presque chaque année : des importations « en dents de scie ».'
    };
  })(),
  css: `
#slide-sucre-importations .haut-title { left:272.81px; top:113px; width:1336.04px; margin-top:-2.56px; }
${ATAY.shared.lignes.css('sucre-importations')}
`,
  create(ctx) {
    const { d3, kit, charts } = ctx, L = ATAY.shared.lignes;
    const C = charts.colors;
    const D = ctx.data['sucre-importations'], M = D.meta, col = M.colors, st = M.style, E = M.estimate2015;
    const NB = kit.NBSP;
    const sug = D.sugar, n = D.years.length, last = n - 1;                    // last = index de 2025*
    const iMax = D.years.indexOf(D.facts.max.year), iMin = D.years.indexOf(D.facts.min.year);   // 2024 et 2016
    const REC = D.facts.max.tonnes;

    /* ── Géométrie (px de scène) ─ mesurée sur ref-14 : grille x 372 → 1647, y(0) = 851, y(600 000) = 358 ───── */
    const GEO = { x0: 372, x1: 1647, base: 851, top: 358 };
    const bw = (GEO.x1 - GEO.x0) / n;
    const xOf = i => GEO.x0 + (i + 0.5) * bw;
    const ymin = M.axis.y.min, ymax = M.axis.y.max;
    const y = v => GEO.base - ((v - ymin) / (ymax - ymin)) * (GEO.base - GEO.top);
    const GAP_BOX_AT = 150000;                                 // la pastille « écart au record » est centrée à cette valeur (zone libre sous la courbe)
    const DRAW = 0.86;                                         // part de la progression consacrée au tracé (le reste laisse finir les rebonds)
    const R_DOT = st.dotDiameter / 2, R_REC = st.recordDotDiameter / 2;       // disque ordinaire Ø 19, record Ø 24
    const R_RING = (st.ringDiameter - st.ringStroke) / 2;       // anneau Ø 18 (contour de 3 px compris)

    /* ── DOM ─────────────────────────────────────────────────────────────────────────────────────────────── */
    ctx.root.innerHTML = `
    <div class="block block-olive haut-block-tr" data-anim="drop" data-delay="0" data-dur="800"></div>
    <div class="tx title ts-slide-title haut-title" data-anim="rise" data-delay="500" data-dur="800"><p>Sucre : des importations en dents de scie, record de 509${NB}000 tonnes en 2024</p></div>
    <img class="leaf haut-leaf-tl" src="${kit.asset('img/leaf.webp')}" alt="" aria-hidden="true" draggable="false" data-anim="drop" data-delay="250" data-dur="900" data-loop="sway">
    <div class="chart-zone"></div>`;

    const aria = 'Importations de sucre de 2015 à 2025, en dents de scie : minimum ' + kit.fr(sug[iMin].tonnes) + ' tonnes en ' + D.years[iMin] +
      ', record ' + kit.fr(REC) + ' tonnes en ' + D.years[iMax] + ' ; 2015 est une estimation FAOSTAT, 2025 est provisoire.';
    const c = charts.svg(ctx.root.querySelector('.chart-zone'), { w: 1920, h: 1080, margin: { top: 0, right: 0, bottom: 0, left: 0 }, label: aria });
    c.svg.attr('role', 'group');
    const g = c.g;
    const clips = {};
    ['est', 'line', 'tail'].forEach(k => { clips[k] = c.defs.append('clipPath').attr('id', 'sucre-importations-clip-' + k).append('rect').attr('y', 0).attr('height', 1080); });
    const clipRef = k => 'url(#sucre-importations-clip-' + k + ')';

    const ax = L.axes(g, { x0: GEO.x0, x1: GEO.x1, ticks: M.axis.y.ticks, tickLabels: M.axis.y.tickLabels, n, xOf,
      yearLabel: i => M.axis.x.tickLabels[D.years[i]], tickX: GEO.x0 - 8, tickDy: 3, yearDy: 24 });

    const gGuide = g.append('g').attr('class', 'guide-layer').attr('pointer-events', 'none');   // guide du survol : sous les courbes et les étiquettes

    // Segments (D.segments : estimation sauge pointillée · courbe olive pleine · provisoire olive pointillée), puis marques.
    const seg = {};
    D.segments.forEach(s => { seg[s.style] = s; });
    const gS = g.append('g').attr('class', 'series series-sugar');
    function path(s, clip, cls) {
      const p = gS.append('path').attr('class', 'line line-' + cls).attr('fill', 'none').attr('stroke', col[s.color]).attr('stroke-width', st.lineWidth)
        .attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round').attr('clip-path', clipRef(clip)).attr('data-style', s.style);
      if (s.dash) p.attr('stroke-dasharray', s.dash.join(' ')).attr('stroke-linecap', 'butt');
      return p;
    }
    const estLine = path(seg.estimate, 'est', 'estimate'), mainLine = path(seg.solid, 'line', 'solid'), tailLine = path(seg.provisional, 'tail', 'provisional');
    const mainPts = sug.slice(iMin, iMax + 1);                  // 2016 … 2024 (9 points : 8 disques ordinaires + le record)
    const dots = gS.selectAll('circle.dot').data(mainPts).join('circle').attr('class', d => 'dot' + (d.year === D.facts.max.year ? ' dot-record' : ''))
      .attr('r', R_DOT).attr('fill', col.sugar).attr('data-series', 'sugar').attr('data-year', d => d.year).attr('data-value', d => d.tonnes);
    const ringEst = gS.append('circle').attr('class', 'dot ring ring-estimate').attr('r', R_RING).attr('fill', col.white).attr('stroke', col.sage)
      .attr('stroke-width', st.ringStroke).attr('data-series', 'sugar').attr('data-year', sug[0].year).attr('data-value', sug[0].tonnes).attr('data-estimated', 'true');
    const ringProv = gS.append('circle').attr('class', 'dot ring ring-provisional').attr('r', R_RING).attr('fill', col.white).attr('stroke', col.sugar)
      .attr('stroke-width', st.ringStroke).attr('data-series', 'sugar').attr('data-year', sug[last].year).attr('data-value', sug[last].tonnes).attr('data-provisional', 'true');

    // Écart au record (clic sur une année) : repère pointillé à la hauteur du record, liaison verticale orange (la marque → le record),
    // pastille de texte dans la zone libre sous la courbe, centrée sous l'année.
    const gGap = g.append('g').attr('class', 'gap').attr('display', 'none').attr('pointer-events', 'none');
    const gapH = gGap.append('line').attr('stroke', col.accent).attr('stroke-width', 2.5).attr('stroke-dasharray', '10 8').attr('stroke-linecap', 'round');
    const gapV = gGap.append('line').attr('stroke', col.accent).attr('stroke-width', 4).attr('stroke-linecap', 'round');
    const gapBox = gGap.append('rect').attr('rx', 16).attr('fill', '#fff').attr('fill-opacity', 0.96).attr('stroke', col.accent).attr('stroke-width', 3);
    const gapT = gGap.append('text').attr('text-anchor', 'middle').attr('dominant-baseline', 'central').attr('fill', col.text);
    const gapTxt = [gapT.append('tspan').attr('font-size', st.fontPx.value).attr('font-weight', 700),
                    gapT.append('tspan').attr('font-size', st.fontPx.caption).attr('font-weight', 400)];

    // Étiquettes directes (textes exacts du Canva, issus de D.annotations)
    const gLab = g.append('g').attr('class', 'labels');
    const labs = {};
    D.annotations.forEach(a => { labs[a.id] = L.annotation(gLab, a, col, st); });
    const VARS = ['var-2017', 'var-2018', 'var-2021', 'var-2022'];      // « les dents de scie » : ordre de lecture
    const idx = year => D.years.indexOf(year);

    /* ── État, interactions ──────────────────────────────────────────────────────────────────────────────── */
    const S = { axes: 0, est: 0, line: 0, tail: 0, vars: 0, rec: 0, minl: 0, gap: 0, hover: -1 };
    let gapYear = -1;                                           // année dont l'écart au record est demandé (-1 = aucun)
    let gapDraw = -1;                                           // année dessinée (reste le temps du fondu de sortie)
    const fr0 = v => kit.fr(v) + NB + 't';

    function gapInfo(i) {                                       // écart d'une année au record : tonnes et %
      const d = sug[i], diff = REC - d.tonnes;
      return { diff, pct: (d.tonnes - REC) / REC * 100 };
    }
    function tipHtml(i) {
      const d = sug[i], prev = i > 0 ? sug[i - 1] : null;
      let head = String(d.year);
      if (d.estimated) head += ' — ' + E.label;
      if (d.provisional) head += '* — provisoire (publication récente, révisable)';
      let h = '<span class="t-head">' + kit.esc(head) + '</span>';
      h += '<span class="t-row"><i class="sw" style="background:' + (d.estimated ? col.sage : col.sugar) + '"></i>Sucre : <b>' + d.label + '</b></span>';
      if (d.estimated) {
        h += '<span class="t-sub">UN Comtrade n’a pas renseigné la quantité 2015 (poids net 0, unité non renseignée). Quantité FAOSTAT : sucre brut + raffiné. ' +
          'Déclarations miroirs des partenaires : ' + fr0(E.mirrorTonnes2015) + '.</span>';
      } else if (prev && d.varLabel) {
        h += '<span class="t-row">' + d.varLabel + ' par rapport à ' + (prev.estimated ? 'l’estimation ' : '') + prev.year + '</span>';
      }
      if (d.year === D.facts.min.year) h += '<span class="t-sub">minimum de la période</span>';
      if (d.year === D.facts.max.year) h += '<span class="t-sub">maximum de la période</span>';
      else h += '<span class="t-sub">Clic : écart au record</span>';
      return h;
    }
    function ariaFor(i) {
      const d = sug[i], prev = i > 0 ? sug[i - 1] : null;
      let s = d.year + (d.provisional ? '*' : '') + ' : ' + kit.fr(d.tonnes) + ' tonnes de sucre importées';
      if (d.estimated) s += ', estimation FAOSTAT';
      else if (prev && d.varLabel) s += ', ' + d.varLabel + ' par rapport à ' + (prev.estimated ? 'l’estimation ' : '') + prev.year;
      if (d.provisional) s += ' (provisoire)';
      if (d.year === D.facts.min.year) s += ', minimum de la période';
      if (d.year === D.facts.max.year) s += ', record de la période';
      return s + (d.year === D.facts.max.year ? '' : '. Activer pour afficher l’écart au record.');
    }
    const bands = L.hoverBands(ctx, {
      parent: g, guideParent: gGuide, n, years: D.years, left: GEO.x0, bw, top: 330, bottom: 925, xOf, role: 'button',
      anchor: i => ({ x: xOf(i), y: y(sug[i].tonnes) }),
      label: ariaFor, html: tipHtml, onHover: i => { S.hover = i; paint(); },
      onPick: i => setGap(i === gapYear ? -1 : i)
    });
    bands.rects.attr('aria-pressed', 'false');
    function setGap(i) {
      gapYear = i;
      if (i >= 0) gapDraw = i;
      bands.rects.attr('aria-pressed', d => (d === i ? 'true' : 'false'));
      if (i >= 0) {
        const { diff } = gapInfo(i);
        ctx.announce(i === iMax ? 'Record de la période : ' + fr0(REC) + '.' : fr0(diff) + ' sous le record de ' + D.years[iMax] + '.');
        S.gap = 0;                                              // la liaison se redessine à chaque nouvelle année choisie
        tl.to({ gap: 1 }, { gap: { dur: 450, ease: 'out' } }, true);
      } else tl.to({ gap: 0 }, { gap: { dur: 250, ease: 'out' } }, true).then(() => { if (gapYear < 0) { gapDraw = -1; paint(); } });
    }

    /* ── Dessin : TOUT l'aspect du graphique est une fonction de S ──────────────────────────────────────────── */
    const line = d3.line().x(p => p[0]).y(p => p[1]);
    const pop = (p, a) => L.ramp(p, a, a + 0.14);               // « pop » d'un point sur la fenêtre [a, a + 0,14]
    function mark(sel, x, yy, t, k) {                           // disque : échelle (pop × k), opacité
      sel.attr('transform', 'translate(' + x + ',' + yy + ') scale(' + (L.popScale(t) * k) + ')').attr('opacity', Math.min(1, t * 2.5)).attr('display', t > 0.001 ? null : 'none');
    }
    const orange = d3.interpolateRgb(col.sugar, col.accent);
    function paint() {
      const hov = S.hover;
      const hv = i => (hov === i ? 1.3 : 1), dim = i => (hov >= 0 && hov !== i ? 0.55 : 1);
      ax.update(y); ax.g.attr('opacity', S.axes).attr('display', S.axes > 0.001 ? null : 'none');
      const P = sug.map((d, i) => [xOf(i), y(d.tonnes)]);

      // — estimation 2015 : anneau sauge, pointillé vers 2016, puis « 393 055 t / estimation FAOSTAT »
      const eq = L.ramp(S.est, 0.15, 0.8);
      estLine.attr('d', line([P[0], P[iMin]])).attr('display', eq > 0 ? null : 'none');
      clips.est.attr('x', P[0][0] - 10).attr('width', 10 + (P[iMin][0] - P[0][0]) * eq);
      mark(ringEst, P[0][0], P[0][1], L.ramp(S.est, 0, 0.4), hv(0)); ringEst.attr('opacity', Math.min(1, L.ramp(S.est, 0, 0.4) * 2.5) * dim(0));
      const et = L.ramp(S.est, 0.6, 1);
      // « estimation FAOSTAT » (Work Sans, plus large que la police du Canva) est décalée de 75 px vers la droite : sinon elle mord sur la graduation « 400 000 »
      labs['estimate-2015'].set(P[0][0], P[0][1], { opacity: et, shift: (1 - et) * 10, dx: 75 });

      // — courbe olive 2016 → 2024 : volet de gauche à droite ; chaque disque pope quand le tracé l'atteint
      const m = iMax - iMin, q = L.ramp(S.line, 0, DRAW);
      mainLine.attr('d', line(P.slice(iMin, iMax + 1))).attr('display', q > 0 ? null : 'none');
      clips.line.attr('x', P[iMin][0] - 30).attr('width', (P[iMin][0] + q * (P[iMax][0] - P[iMin][0]) + 8 * q) - (P[iMin][0] - 30));
      const rt = L.ramp(S.rec, 0, 0.5);                         // record : grossit (Ø 19 → 24) et passe à l'orange
      dots.each(function (d, j) {
        const i = iMin + j, isRec = i === iMax;
        const t = pop(S.line, (j / m) * DRAW), k = isRec ? 1 + (R_REC / R_DOT - 1) * L.spring(rt) : 1;
        mark(d3.select(this), P[i][0], P[i][1], t, k * hv(i));
        d3.select(this).attr('opacity', Math.min(1, t * 2.5) * dim(i)).attr('fill', isRec ? orange(L.ramp(S.rec, 0, 0.35)) : col.sugar);
      });
      // — 2025* : pointillé olive, anneau (provisoire), « 454 498 t »
      const tq = L.ramp(S.tail, 0, 0.7);
      tailLine.attr('d', line([P[iMax], P[last]])).attr('display', tq > 0 ? null : 'none');
      clips.tail.attr('x', P[iMax][0] - 10).attr('width', 10 + (P[last][0] - P[iMax][0]) * tq);
      const rpt = L.ramp(S.tail, 0.55, 1);
      mark(ringProv, P[last][0], P[last][1], rpt, hv(last)); ringProv.attr('opacity', Math.min(1, rpt * 2.5) * dim(last));
      const lt = L.ramp(S.tail, 0.7, 1);
      labs.last.set(P[last][0], P[last][1], { opacity: lt, shift: (1 - lt) * 10 });

      // — étape 1 : variations en cascade, alternance dessus / dessous (les dents de scie)
      VARS.forEach((id, j) => {
        const t = L.ramp(S.vars, j * 0.22, j * 0.22 + 0.34), i = idx(labs[id].ann.year);
        labs[id].set(P[i][0], P[i][1], { opacity: t, shift: (1 - t) * 14, scale: 0.75 + 0.25 * L.popScale(t) });
      });
      // — étape 2 : minimum étiqueté, record « 508 802 t / maximum » (compteur)
      const mt = L.ramp(S.minl, 0, 0.5);
      labs.min.set(P[iMin][0], P[iMin][1], { opacity: mt, shift: (1 - mt) * 10 });
      const mx = labs.max, ot = L.ramp(S.rec, 0.15, 0.4), e = L.ramp(S.rec, 0.15, 0.85);
      mx.set(P[iMax][0], P[iMax][1], { opacity: ot, shift: (1 - ot) * 10 });
      mx.texts[0].text(S.rec > 0 && S.rec < 1 ? kit.fr(Math.round(REC * e)) + NB + 't' : mx.ann.lines[0].text);           // compteur 0 → 508 802 t
      mx.texts[1].attr('opacity', L.ramp(S.rec, 0.7, 1));

      // — écart au record : repère à la hauteur du record, liaison verticale, texte (sens de lecture : de la marque vers le record)
      const gi = gapDraw, show = gi >= 0 && S.gap > 0.001;
      gGap.attr('display', show ? null : 'none').attr('opacity', Math.min(1, S.gap * 1.5));
      if (gi >= 0) {
        const yr = y(REC), yi = P[gi][1], xi = P[gi][0], info = gapInfo(gi), isRec = gi === iMax, p = L.ramp(S.gap, 0, 1);
        gapH.attr('display', isRec ? 'none' : null).attr('x1', xi).attr('x2', xi + (P[iMax][0] - xi) * p).attr('y1', yr).attr('y2', yr);
        gapV.attr('display', isRec ? 'none' : null).attr('x1', xi).attr('x2', xi).attr('y1', yi).attr('y2', yi + (yr - yi) * p);
        gapTxt[0].attr('x', 0).attr('dy', '-0.7em').text(isRec ? 'C’est le record' : fr0(info.diff) + ' sous le record');
        gapTxt[1].attr('x', 0).attr('dy', '1.45em').text(isRec ? fr0(REC) : kit.signed(info.pct, 1) + ' par rapport à ' + D.years[iMax]);
        const w = Math.max(gapTxt[0].node().getComputedTextLength(), gapTxt[1].node().getComputedTextLength()) + 44, h = 88;
        const cx = kit.clamp(xi, GEO.x0 + w / 2, GEO.x1 - w / 2), cy = y(GAP_BOX_AT);
        gapT.attr('transform', 'translate(' + cx + ',' + cy + ')');
        gapBox.attr('x', cx - w / 2).attr('y', cy - h / 2).attr('width', w).attr('height', h);
      }
      // — zones interactives : actives quand le tracé est terminé
      bands.setEnabled(S.line >= 1 && S.tail >= 1);
    }

    /* ── Chorégraphie (durées nominales en ms ; le moteur les met à l'échelle de ?speed) ─────────────────────── */
    const tl = L.timeline(ctx, S, paint);
    const TARGET = [
      { axes: 1, est: 1, line: 1, tail: 1, vars: 0, rec: 0, minl: 0 },                 // état 0
      { axes: 1, est: 1, line: 1, tail: 1, vars: 1, rec: 0, minl: 0 },                 // étape 1 : dents de scie
      { axes: 1, est: 1, line: 1, tail: 1, vars: 1, rec: 1, minl: 1 }                  // étape 2 = Canva 14
    ];
    const T_EST = 850, D_EST = 900, T_LINE = T_EST + D_EST - 150, D_LINE = 1900;
    const ENTER = {
      axes: { dur: 600, delay: 650, ease: 'out' },
      est: { dur: D_EST, delay: T_EST, ease: 'inOut' },
      line: { dur: D_LINE, delay: T_LINE, ease: 'inOut' },
      tail: { dur: 800, delay: T_LINE + D_LINE - 150, ease: 'inOut' }
    };
    const FWD = { vars: { dur: 1500, ease: 'inOut' }, rec: { dur: 1300, delay: 150, ease: 'out' }, minl: { dur: 700, delay: 750, ease: 'out' } };
    const BACK = { vars: { dur: 700, ease: 'inOut' }, rec: { dur: 600, ease: 'inOut' }, minl: { dur: 400, ease: 'inOut' } };
    function render(i, animate) {
      const t = TARGET[Math.min(i, 2)];
      bands.refresh();
      const fwd = t.vars >= S.vars && t.rec >= S.rec && t.minl >= S.minl;
      return tl.to(t, fwd ? FWD : BACK, !!animate && !ctx.reduced);
    }

    paint();                                                    // état initial caché (aucun flash avant enter())
    return {
      enter(opts) {
        ctx.tooltip.hide(); bands.hide(); tl.stop();
        gapYear = -1; gapDraw = -1; bands.rects.attr('aria-pressed', 'false');
        Object.assign(S, { axes: 0, est: 0, line: 0, tail: 0, vars: 0, rec: 0, minl: 0, gap: 0, hover: -1 });
        paint();
        tl.to(TARGET[0], ENTER, !!opts.animate && !ctx.reduced);
      },
      step(i, opts) { render(i, opts && opts.animate !== false); },
      leave() { tl.settle(); bands.hide(); ctx.tooltip.hide(); },
      final() { tl.stop(); render(2, false); },
      destroy() { tl.stop(); }
    };
  }
});
