/* ATAY — slide « bilan-sucre » — slide NOUVELLE (version d'origine, slide 8), recette HARVEST R1 « wide » (js/slides/_shared-extras-a.js).
 * Barres empilées 2010–2023 (alimentation humaine en vert olive, « autres usages non alimentaires » en orange), redessinées en D3
 * d'après figures/f07_bilan_sucre.png. Données : data/bilan-sucre.js (aucun chiffre retapé) ; spec : tools/reference/chart_specs/bilan-sucre.md.
 *
 *   état 0   : axes en fondu, les barres vertes (alimentation) poussent année par année (60 ms d'écart) ; légende verte ;
 *   étape 1  : les segments orange (autres usages) s'empilent année par année ; légende orange ;
 *   étape 2  : étiquettes de 2023 « 228 kt / 55 % » et « 188 kt / 45 % » (compteurs) ; la carte remonte, la bande olive s'écrit (« 55 % »).
 * Interactions : survol (ou ← →) d'une année = info-bulle et barres voisines estompées ; clic sur une ligne de légende ou sur un segment = isole la
 *                série (second clic = retour) ; bouton « Part des autres usages par année » (ajout calculé, éteint par défaut) ; survol des
 *                étiquettes de 2023 ou du « 55 % » = le calcul 228 ÷ 416.
 * Dessin : tout l'aspect du graphique est une fonction de l'état S (voir _shared-lignes.js) → étapes idempotentes et réversibles.
 * Écarts de mise en page assumés (la carte R1 « wide » est plus basse que la figure d'origine) : le libellé de l'axe y est HORIZONTAL, en haut à gauche ;
 * les interlignes de la légende directe sont en pixels (31 px) et non en kt. */
ATAY.defineSlide({
  id: 'bilan-sucre',
  title: "Plus de la moitié du sucre importé n'apparaît pas dans l'alimentation",
  short: 'Bilan du sucre',
  steps: 2,
  transition: 'slide',
  duration: 45,
  // « À votre avis ? » : le titre dit « plus de la moitié » ; la bonne réponse est le 55 % de 2023 (228 kt sur 416 kt), explications issues de data/bilan-sucre.js.
  predict: (function () {
    const D = ATAY.data['bilan-sucre'], fr = ATAY.kit.fr, N = '&nbsp;', f = D.facts;
    const b13 = D.bars.find(b => b.year === 2013), p13 = Math.round(b13.otherSharePct);
    return {
      prompt: 'À votre avis, en 2023, quelle part du sucre disponible en Mauritanie n’est pas comptée comme alimentation humaine par la FAO' + N + '?',
      options: [
        { t: p13 + N + '%', ok: false, why: 'C’était la part de 2013 (' + fr(b13.otherKt) + N + 'kt sur ' + fr(b13.stackKt) + N + 'kt), avant l’envolée des « autres usages ».' },
        { t: fr(f.otherKt2013) + N + '%', ok: false, why: fr(f.otherKt2013) + ', c’est l’écart de 2013 en milliers de tonnes (' + fr(f.otherKt2013) + N + 'kt), pas un pourcentage.' },
        { t: fr(f.otherPct) + N + '%', ok: true, why: 'Exact : ' + fr(f.otherKt) + N + 'kt sur ' + fr(f.supplyKt) + N + 'kt sont classés en « autres usages », soit ' + fr(f.otherKt / f.supplyKt * 100, 1) + N + '% → ' + fr(f.otherPct) + N + '%.' },
        { t: '85' + N + '%', ok: false, why: 'Beaucoup trop : l’alimentation humaine compte pour ' + fr(f.foodPct) + N + '% (' + fr(f.foodKt) + N + 'kt sur ' + fr(f.supplyKt) + N + 'kt).' }
      ],
      after: fr(f.otherKt) + N + 'kt sur ' + fr(f.supplyKt) + N + 'kt classés en autres usages : un poste d’équilibrage de la méthode FAO, pas une mesure.'
    };
  })(),
  css: `${ATAY.shared.extrasA.css('bilan-sucre')}
#slide-bilan-sucre .h-r1--wide .h-panel { grid-template-columns: 430px 1fr; column-gap: 20px; }
#slide-bilan-sucre .h-r1--wide .h-points { grid-template-columns: .8fr .75fr 1.65fr; grid-auto-flow: row; }
#slide-bilan-sucre .h-kpi { cursor: pointer; }
#slide-bilan-sucre .x-sub { font-size: 20px; }                      /* sous-titre d'origine long : une seule ligne, avant le bloc olive (x = 1496) */
/* Isolement d'une série : l'autre passe à 20 % (transition douce, classe posée sur le <svg>). */
#slide-bilan-sucre .seg-food, #slide-bilan-sucre .seg-other, #slide-bilan-sucre .leg { transition: opacity .25s ease; }
#slide-bilan-sucre svg.iso-food .seg-other, #slide-bilan-sucre svg.iso-food .leg-other { opacity: .2; }
#slide-bilan-sucre svg.iso-other .seg-food, #slide-bilan-sucre svg.iso-other .leg-food { opacity: .2; }
#slide-bilan-sucre .leg text { transition: fill-opacity .2s ease; }
#slide-bilan-sucre .leg:hover text, #slide-bilan-sucre .leg:focus-visible text { text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 4px; }
#slide-bilan-sucre .pct-toggle .pt-bg { transition: fill .2s ease; }
`,
  create(ctx) {
    const { d3, kit, charts } = ctx, C = charts.colors, X = ATAY.shared.extrasA, L = ATAY.shared.lignes;
    const D = ctx.data['bilan-sucre'], M = D.meta, F = D.facts, NB = kit.NBSP, fr = kit.fr;
    const bars = D.bars, n = bars.length, years = bars.map(b => b.year);
    const endLabels = D.annotations.endLabels, legend = D.annotations.legend;
    const E = { out: ATAY.anim.jsEase('out') };

    /* ── Mise en page R1 « wide » ───────────────────────────────────────────────────────────────────────── */
    const aria = 'Disponibilité de sucre 2010–2023, en milliers de tonnes : alimentation humaine et autres usages ; en 2023, ' + fr(F.foodKt) + ' kt d’alimentation et '
      + fr(F.otherKt) + ' kt d’autres usages, soit ' + fr(F.otherPct) + ' %.';
    const sc = X.wideScene(ctx, {
      id: 'bilan-sucre', step: 2,
      title: kit.esc(M.title).replace('Plus de la moitié', '<span class="h-acc">Plus de la moitié</span>'),
      subtitle: M.subtitleOriginal,
      source: kit.esc(X.nb(M.sourceOriginal)),
      chartLabel: aria,
      kpi: { value: F.otherPct, decimals: 0, suffix: NB + '%', label: kit.esc(X.nb(D.panelOriginal.kpiLabel)) },
      kicker: D.panelOriginal.heading, points: D.panelOriginal.points
    });

    /* ── Géométrie du graphique (px de scène) : zone 1434 × 388 ─────────────────────────────────────────── */
    const W = sc.size.w, HT = sc.size.h;
    const MG = { left: 118, right: 100, top: 36, bottom: 52 };         // gauche : graduations ; haut : libellé de l'axe y ; droite : étiquettes de 2023
    const iw = W - MG.left - MG.right, ih = HT - MG.top - MG.bottom;
    const FS = { tick: 22, axis: 24, legend: 24, legendNote: 24, end: 26, pct: 22 };
    const END_GAP = 14;                                                // écart minimal barre 2023 → étiquettes de fin (px)
    const LEG_STEP = 31;                                               // interligne de la légende directe (px)
    const x = d3.scaleLinear().domain([D.axis.x.min, D.axis.x.max]).range([0, iw]);   // 2009,4 → 2024,4 : le centre d'une barre = x(année)
    const pitch = iw / (D.axis.x.max - D.axis.x.min), bw = D.axis.x.barWidth * pitch;
    const y = d3.scaleLinear().domain([D.axis.y.min, D.axis.y.max]).range([ih, 0]);
    const c = charts.svg(sc.zone, { w: W, h: HT, margin: { top: 0, right: 0, bottom: 0, left: 0 }, label: aria });
    c.svg.attr('role', 'group');
    const txt = (sel, o) => X.text(sel, o);
    const svgNode = c.svg;

    // Cadre (derrière les marques) : libellé de l'axe y, grille, axes, graduations.
    const axes = c.g.append('g').attr('class', 'axes').attr('aria-hidden', 'true').attr('transform', 'translate(' + MG.left + ',' + MG.top + ')');
    txt(axes.append('text').attr('class', 'axis-title').attr('x', -MG.left + 12).attr('y', -12).text(D.axis.y.label), { size: FS.axis, color: C.text });
    axes.append('g').attr('class', 'grid').selectAll('line').data(D.axis.y.ticks.filter(t => t > 0)).join('line')
      .attr('x1', 0).attr('x2', iw).attr('y1', t => y(t)).attr('y2', t => y(t)).attr('stroke', C.grid).attr('stroke-width', 1.5);
    axes.append('line').attr('class', 'spine-y').attr('x1', 0).attr('x2', 0).attr('y1', y(D.axis.y.max)).attr('y2', ih).attr('stroke', C.axis).attr('stroke-width', 2);
    axes.append('line').attr('class', 'spine-x').attr('x1', 0).attr('x2', iw).attr('y1', ih).attr('y2', ih).attr('stroke', C.axis).attr('stroke-width', 2);
    txt(axes.append('g').attr('class', 'ticks-y').selectAll('text').data(D.axis.y.ticks).join('text').attr('class', 'tick').attr('x', -14).attr('y', t => y(t) + 0.33 * FS.tick)
      .text(t => fr(t)), { size: FS.tick, color: C.text, anchor: 'end' });
    txt(axes.append('g').attr('class', 'ticks-x').selectAll('text').data(bars).join('text').attr('class', 'tick').attr('x', b => x(b.year)).attr('y', ih + 14 + 0.66 * FS.tick)
      .text(b => b.tickLabel), { size: FS.tick, color: C.text, anchor: 'middle' });

    const g = c.g.append('g').attr('class', 'plot').attr('transform', 'translate(' + MG.left + ',' + MG.top + ')');
    const gFood = g.append('g').attr('class', 'seg-food'), gOther = g.append('g').attr('class', 'seg-other');
    const mkRect = (parent, cls, series, b, val, col) => parent.append('rect').attr('class', cls).attr('data-year', b.year).attr('data-series', series).attr('data-value', val)
      .attr('x', x(b.year) - bw / 2).attr('width', bw).attr('fill', col).attr('height', 0).attr('y', ih);
    const rF = bars.map(b => mkRect(gFood, 'bar bar-food', 'food', b, b.foodKt, C.sugar));
    const rO = bars.map(b => mkRect(gOther, 'bar bar-other', 'other', b, b.otherKt, C.accent));

    // Pourcentages par année (ajout calculé : éteint par défaut) : au-dessus de chaque barre.
    const share = b => Math.round(b.otherSharePct);
    const gPct = g.append('g').attr('class', 'pct-labels').attr('pointer-events', 'none');
    const pctT = bars.map(b => txt(gPct.append('text').attr('class', 'pct-label').attr('data-year', b.year).attr('data-value', share(b)).attr('x', x(b.year)).attr('y', y(b.stackKt) - 9)
      .attr('stroke', '#fff').attr('stroke-width', 6).attr('stroke-linejoin', 'round').style('paint-order', 'stroke').text(share(b) + NB + '%'),
      { size: FS.pct, weight: 700, color: share(b) > 50 ? C.accent : C.text, anchor: 'middle' }));

    // Légende directe (3 lignes, textes exacts du fichier) : l'orange = 2 lignes, le vert = 1 ligne ; chaque groupe isole sa série.
    const legX = x(legend[0].x), legY0 = y(legend[0].y);
    const gLeg = g.append('g').attr('class', 'legend');
    const legGroups = { other: gLeg.append('g').attr('class', 'leg leg-other').attr('data-series', 'other'), food: gLeg.append('g').attr('class', 'leg leg-food').attr('data-series', 'food') };
    const legText = legend.map((l, i) => {
      const grp = legGroups[l.role];
      return txt(grp.append('text').attr('class', 'legend-line').attr('data-key', l.key).attr('x', legX).attr('y', legY0 + i * LEG_STEP).text(X.nb(l.text))
        .attr('stroke', '#fff').attr('stroke-width', 6).attr('stroke-linejoin', 'round').style('paint-order', 'stroke'),
        { size: l.weight === 'bold' ? FS.legend : FS.legendNote, weight: l.weight === 'bold' ? 700 : 400, color: l.role === 'food' ? C.sugar : C.accent });
    });
    Object.keys(legGroups).forEach(k => {
      const grp = legGroups[k], tn = legText.filter((t, i) => legend[i].role === k).map(t => t.node());
      const x0 = d3.min(tn, t => t.getBBox().x) - 8, x1 = d3.max(tn, t => t.getBBox().x + t.getBBox().width) + 8;
      const y0 = d3.min(tn, t => t.getBBox().y) - 4, y1 = d3.max(tn, t => t.getBBox().y + t.getBBox().height) + 4;
      grp.insert('rect', ':first-child').attr('class', 'hit').attr('x', x0).attr('y', y0).attr('width', x1 - x0).attr('height', y1 - y0).attr('fill', 'transparent');
      grp.attr('role', 'button').attr('tabindex', -1).attr('aria-pressed', 'false').attr('data-no-nav', '')
        .attr('aria-label', (k === 'food' ? 'Alimentation humaine' : 'Autres usages non alimentaires') + ' : isoler cette série');
    });

    // Étiquettes de fin (2023), centrées sur leur segment : « 228 kt / 55 % » (orange) et « 188 kt / 45 % » (vert olive).
    const gEnd = g.append('g').attr('class', 'end-labels');
    const END = { other: { val: F.otherKt, pct: F.otherPct, yc: y(F.foodKt + F.otherKt / 2), col: C.accent }, food: { val: F.foodKt, pct: F.foodPct, yc: y(F.foodKt / 2), col: C.sugar } };
    const ends = endLabels.map(e => {
      const E1 = END[e.role], lab = X.nb(e.lines[0]), lab2 = X.nb(e.lines[1]);
      const t = txt(gEnd.append('text').attr('class', 'end-label').attr('data-role', e.role).attr('data-label', e.lines.join(' / ')).attr('stroke', '#fff').attr('stroke-width', 6)
        .attr('stroke-linejoin', 'round').style('paint-order', 'stroke'), { size: FS.end, weight: 700, color: E1.col });
      const ex = Math.max(x(e.x), x(years[n - 1]) + bw / 2 + END_GAP), b1 = E1.yc - 7, b2 = E1.yc + 24;   // jamais à moins de 12 px de la barre (spec §9.5)
      const t1 = t.append('tspan').attr('x', ex).attr('y', b1).text(lab), t2 = t.append('tspan').attr('x', ex).attr('y', b2).text(lab2);
      const hit = gEnd.append('rect').attr('class', 'hit end-hit').attr('data-role', e.role).attr('x', ex - 6).attr('y', E1.yc - 36).attr('width', 100).attr('height', 72).attr('fill', 'transparent')
        .attr('role', 'img').attr('tabindex', -1).attr('data-no-nav', '').attr('aria-label', e.lines.join(', ') + ' en 2023');
      return { e, E1, t, t1, t2, hit, lab, lab2 };
    });

    // Bouton « Part des autres usages par année » : en haut à droite de la zone, visible à la dernière étape.
    const PT_LABEL = 'Part des autres usages par année';
    const ptW = X.measure(c.g, PT_LABEL, { size: 22, weight: 500 }) + 36, ptH = 30;
    const gTog = g.append('g').attr('class', 'pct-toggle').attr('role', 'button').attr('tabindex', -1).attr('aria-pressed', 'false').attr('data-no-nav', '')
      .attr('aria-label', PT_LABEL + ' : afficher ou masquer').attr('transform', 'translate(' + (iw + MG.right - 6 - ptW) + ',' + (-MG.top - 2) + ')');
    const tgBg = gTog.append('rect').attr('class', 'pt-bg hit').attr('width', ptW).attr('height', ptH).attr('rx', ptH / 2).attr('fill', '#fff').attr('stroke', C.accent).attr('stroke-width', 2.5);
    const tgTx = txt(gTog.append('text').attr('x', ptW / 2).attr('y', ptH / 2 + 0.33 * 22).text(PT_LABEL), { size: 22, weight: 500, color: C.accent, anchor: 'middle' });

    // Zones de survol des années (barres) ; le clic sur un segment isole la série.
    const sceneX0 = () => sc.zoneOrigin().x + MG.left;
    const stackOf = i => bars[i];
    const bands = L.hoverBands(ctx, {
      parent: g, n, years, left: sceneX0() + x(years[0]) - pitch / 2, bw: pitch, top: 0, bottom: ih, xOf: i => x(years[i]), role: 'img', guideColor: 'transparent',
      anchor: i => ({ x: sceneX0() + x(years[i]), y: sc.zoneOrigin().y + MG.top + y(stackOf(i).stackKt) }),
      label: i => years[i] + ' : alimentation ' + fr(bars[i].foodKt) + ' kt, autres usages ' + fr(bars[i].otherKt) + ' kt',
      html: i => tipBar(i), onHover: i => { S.hover = i; paint(); }
    });
    // Les zones de survol et les boutons passent au-dessus des marques : on remonte légende, étiquettes et bouton au-dessus des bandes.
    [gLeg, gEnd, gTog].forEach(gr => gr.raise());

    /* ── Info-bulles ─────────────────────────────────────────────────────────────────────────────────────── */
    const tip = ctx.tooltip;
    const sgn = v => (v > 0 ? '+' : v < 0 ? kit.MINUS : '') + fr(Math.abs(v));
    function tipBar(i) {
      const b = bars[i], po = share(b), pf = 100 - po;
      const STOCK_NOTE = 10;                                            // |variation de stocks| ≥ 10 kt : on précise « en hausse / en baisse » (en dessous : « stables »)
      const stock = Math.abs(b.stockVarKt) >= STOCK_NOTE ? ' (stocks en ' + (b.stockVarKt > 0 ? 'hausse' : 'baisse') + ')' : '';
      return '<span class="t-head">' + b.year + '</span>'
        + '<span class="t-row"><i class="sw" style="background:' + C.sugar + '"></i>Alimentation humaine : <b>' + fr(b.foodKt) + NB + 'kt</b> (' + pf + NB + '%)</span>'
        + '<span class="t-row"><i class="sw" style="background:' + C.accent + '"></i>Autres usages : <b>' + fr(b.otherKt) + NB + 'kt</b> (' + po + NB + '%)</span>'
        + '<span class="t-row">Disponibilité intérieure : ' + fr(b.supplyKt) + NB + 'kt</span>'
        + '<span class="t-sub">Importations : ' + fr(b.importsKt) + NB + 'kt · variation de stocks : ' + sgn(b.stockVarKt) + NB + 'kt' + stock + '</span>';
    }
    const calc = (v, tot) => fr(v) + ' ÷ ' + fr(tot) + ' = ' + fr(v / tot * 100, 1) + NB + '% → ' + fr(Math.round(v / tot * 100)) + NB + '%';
    const tipCalc = '<span class="t-head">2023 : ' + fr(F.supplyKt) + NB + 'kt disponibles</span>'
      + '<span class="t-row"><i class="sw" style="background:' + C.accent + '"></i>' + calc(F.otherKt, F.supplyKt) + '</span>'
      + '<span class="t-row"><i class="sw" style="background:' + C.sugar + '"></i>' + calc(F.foodKt, F.supplyKt) + '</span>';
    const defSentence = (/« Autres usages » est un poste[^.]*\./.exec(M.definition) || [M.definition])[0];
    const hyp = D.panelOriginal.points[2];
    const tipLeg = {
      other: '<span class="t-head">Autres usages non alimentaires</span><span class="t-row">' + kit.esc(defSentence) + '</span><span class="t-sub">' + kit.esc(X.nb(hyp.lead + ' ' + hyp.text)) + '</span><span class="t-sub">Clic : isoler la série</span>',
      food: '<span class="t-head">Alimentation humaine</span><span class="t-row"><b>' + fr(bars[0].foodKt) + NB + 'kt</b> en ' + years[0] + ' → <b>' + fr(bars[n - 2].foodKt) + NB + 'kt</b> en ' + years[n - 2]
        + ', ' + fr(F.foodKt) + NB + 'kt en ' + F.year + '</span><span class="t-sub">+' + fr(F.foodCagr2010_2023Pct, 1) + NB + '% par an en moyenne (2010–2023)</span><span class="t-sub">Clic : isoler la série</span>'
    };
    const showTip = (html, e) => { const p = e.type === 'focus' ? kit.stageCenter(e.currentTarget) : kit.stagePoint(e); tip.show(html, p.x, p.y); };

    /* ── État et dessin : TOUT l'aspect du graphique est une fonction de S ─────────────────────────────────── */
    const S = { axes: 0, food: 0, other: 0, labels: 0, lift: 0, pct: 0, hover: -1 };
    let iso = null;                                                      // série isolée : 'food' | 'other' | null (état d'interaction, pas d'étape)
    const BAR_STEP = 60, BAR_MS = 700, BARS_MS = (n - 1) * BAR_STEP + BAR_MS;   // 60 ms d'écart, 700 ms par barre (spec §6)
    const dim = i => (S.hover >= 0 && S.hover !== i ? 0.6 : 1);

    function paint() {
      sc.liftTo(S.lift);
      axes.attr('opacity', S.axes).attr('display', S.axes > 0.001 ? null : 'none');
      bars.forEach((b, j) => {
        const tf = E.out(L.ramp(S.food * BARS_MS, j * BAR_STEP, j * BAR_STEP + BAR_MS));
        const to = E.out(L.ramp(S.other * BARS_MS, j * BAR_STEP, j * BAR_STEP + BAR_MS));
        const hf = (y(0) - y(b.foodKt)) * tf, ho = (y(b.foodKt) - y(b.stackKt)) * to;
        rF[j].attr('height', hf).attr('y', ih - hf).attr('opacity', dim(j));
        rO[j].attr('height', ho).attr('y', y(b.foodKt) - ho).attr('opacity', dim(j));
        const pv = S.pct * L.ramp(S.labels, 0.5, 1);
        pctT[j].attr('opacity', pv).attr('display', pv > 0.001 ? null : 'none');
      });
      legGroups.food.attr('opacity', null).selectAll('text').attr('opacity', L.ramp(S.food, 0, 0.25));
      legGroups.other.selectAll('text').attr('opacity', L.ramp(S.other, 0, 0.25));
      const live = {
        food: S.food >= 1, other: S.other >= 1
      };
      Object.keys(legGroups).forEach(k => legGroups[k].style('pointer-events', live[k] ? null : 'none').attr('tabindex', live[k] ? 0 : -1).attr('aria-hidden', live[k] ? null : 'true'));
      const lt = S.labels;
      ends.forEach(en => {
        const q = L.ramp(lt, 0, 0.25), e = E.out(L.ramp(lt, 0.05, 1));
        en.t.attr('display', q > 0 ? null : 'none').attr('opacity', q).attr('transform', 'translate(' + ((1 - q) * -10) + ',0)');
        en.t1.text(lt >= 1 ? en.lab : fr(Math.round(en.E1.val * e)) + NB + 'kt');                    // compteurs 0 → 228, 0 → 188
        en.t2.text(lt >= 1 ? en.lab2 : fr(Math.round(en.E1.pct * e)) + NB + '%');                    // 0 → 55, 0 → 45
        en.hit.style('pointer-events', lt >= 1 ? null : 'none').attr('tabindex', lt >= 1 ? 0 : -1);
      });
      const tg = L.ramp(lt, 0.7, 1);
      gTog.attr('opacity', tg).attr('display', tg > 0 ? null : 'none').style('pointer-events', lt >= 1 ? null : 'none').attr('tabindex', lt >= 1 ? 0 : -1);
      const on = S.pct > 0.5;
      tgBg.attr('fill', on ? C.accent : '#fff'); tgTx.attr('fill', on ? '#fff' : C.accent);
      bands.setEnabled(S.food >= 1 && S.other >= 1);
    }

    /* ── Interactions : isolement d'une série, bouton des parts, étiquettes de 2023, KPI ─────────────────────── */
    function setIso(k) {
      iso = iso === k ? null : k;
      svgNode.classed('iso-food', iso === 'food').classed('iso-other', iso === 'other');
      Object.keys(legGroups).forEach(s => legGroups[s].attr('aria-pressed', iso === s ? 'true' : 'false'));
      ctx.announce(iso ? (iso === 'food' ? 'Alimentation humaine isolée' : 'Autres usages isolés') : 'Les deux séries sont affichées');
    }
    Object.keys(legGroups).forEach(k => {
      legGroups[k].on('click', () => setIso(k))
        .on('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); setIso(k); } else if (e.key === 'Escape' && iso) { e.preventDefault(); e.stopPropagation(); setIso(iso); } })
        .on('pointerenter', e => showTip(tipLeg[k], e)).on('pointermove', e => { const p = kit.stagePoint(e); tip.move(p.x, p.y); }).on('pointerleave', () => tip.hide())
        .on('focus', e => showTip(tipLeg[k], e)).on('blur', () => tip.hide());
    });
    // Clic sur un segment (les bandes de survol sont au-dessus) : le côté du trait vert / orange décide de la série.
    bands.rects.on('click.iso', (e, i) => {
      const py = kit.stagePoint(e).y - (sc.zoneOrigin().y + MG.top), b = bars[i];
      if (py >= y(b.foodKt) && py <= ih) setIso('food'); else if (py >= y(b.stackKt) && py < y(b.foodKt)) setIso('other');
    });
    function togglePct() {
      const on = S.pct < 0.5;
      gTog.attr('aria-pressed', on ? 'true' : 'false');
      ctx.announce(on ? 'Part des autres usages affichée au-dessus de chaque barre' : 'Parts masquées');
      tl.to({ pct: on ? 1 : 0 }, { pct: { dur: 350, ease: 'out' } }, true);
    }
    gTog.on('click', togglePct).on('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); togglePct(); } });
    ends.forEach(en => {
      en.hit.on('pointerenter', e => showTip(tipCalc, e)).on('pointermove', e => { const p = kit.stagePoint(e); tip.move(p.x, p.y); }).on('pointerleave', () => tip.hide())
        .on('focus', e => showTip(tipCalc, e)).on('blur', () => tip.hide());
    });
    const kpiEl = sc.panel.querySelector('.h-kpi');
    if (kpiEl) {
      kpiEl.addEventListener('pointerenter', e => showTip(tipCalc, e));
      kpiEl.addEventListener('pointermove', e => { const p = kit.stagePoint(e); tip.move(p.x, p.y); });
      kpiEl.addEventListener('pointerleave', () => tip.hide());
    }

    /* ── Chorégraphie (durées nominales en ms ; le moteur les met à l'échelle de ?speed) ────────────────────── */
    const tl = L.timeline(ctx, S, paint);
    const TARGET = [
      { axes: 1, food: 1, other: 0, labels: 0, lift: 0 },                 // état 0 : l'alimentation
      { axes: 1, food: 1, other: 1, labels: 0, lift: 0 },                 // étape 1 : + les autres usages
      { axes: 1, food: 1, other: 1, labels: 1, lift: 1 }                  // étape 2 : + 228 kt / 55 % et 188 kt / 45 %, bande olive
    ];
    const ENTER = { axes: { dur: 600, delay: 800, ease: 'out' }, food: { dur: BARS_MS, delay: 1000, ease: 'linear' } };
    const FWD = { other: { dur: BARS_MS, ease: 'linear' }, labels: { dur: 1300, delay: 250, ease: 'linear' }, lift: { dur: 1000, ease: 'inOut' } };
    const BACK = { other: { dur: 800, ease: 'inOut' }, labels: { dur: 600, ease: 'inOut' }, lift: { dur: 700, ease: 'inOut' } };
    function render(i, animate) {
      const t = TARGET[Math.min(i, 2)];
      sc.panelLive(i >= 2);
      bands.hide(); tip.hide();
      const fwd = t.other >= S.other && t.labels >= S.labels && t.lift >= S.lift;
      return tl.to(t, fwd ? FWD : BACK, !!animate && !ctx.reduced);
    }
    function resetUi() {
      iso = null; svgNode.classed('iso-food', false).classed('iso-other', false);
      Object.keys(legGroups).forEach(s => legGroups[s].attr('aria-pressed', 'false'));
      gTog.attr('aria-pressed', 'false');
    }

    paint();                                                              // état initial caché (aucun flash avant enter())
    return {
      // enter() : appelée à CHAQUE entrée → on repart de l'état 0 caché, puis on joue l'état 0.
      enter(opts) {
        tip.hide(); bands.hide(); tl.stop(); resetUi(); sc.panelLive(false);
        Object.assign(S, { axes: 0, food: 0, other: 0, labels: 0, lift: 0, pct: 0, hover: -1 });
        paint();
        tl.to(TARGET[0], ENTER, !!opts.animate && !ctx.reduced);
      },
      step(i, opts) { render(i, opts && opts.animate !== false && !opts.instant); },
      leave() { tl.settle(); bands.hide(); tip.hide(); },
      final() { tl.stop(); render(2, false); },
      destroy() { tl.stop(); tip.hide(); }
    };
  }
});
