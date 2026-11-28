/* ATAY — slide « the-kg-hab » — Canva 13 : 3,3 KG DE THÉ PAR AN
 * Lollipops horizontaux triés (figures/f04_the_international.png), redessinés en D3 à partir de data/the-kg-hab.js.
 *   état 0 : le cadre, la ligne pointillée de la médiane mondiale (0,41 kg) qui se trace, puis les 11 autres pays qui poussent du haut vers le bas ;
 *   état 1 : la Mauritanie entre en orange (trait qui pousse, pastille qui voyage, compteur 0 → 3,3, anneau qui pulse une fois) ;
 *   état 2 : mise en relation avec la médiane : pont orange « × 8 » (le « 8 fois » du titre ; ajout dérivé du titre, absent de la figure d'origine).
 * Interactions : survol / focus d'un pays = info-bulle (kg, rang, ratio à la médiane) ; clic, Entrée ou Espace = mise en évidence épinglée ;
 *                ↑ ↓ (focus clavier) passent d'un pays à l'autre ; Échap lève l'épinglage ; survol de la médiane = info-bulle.
 * Dessin : fonctions paint(v) pures + reveal() (js/slides/_shared-cafe-kg.js) → étapes idempotentes et réversibles. */
ATAY.defineSlide({
  id: "the-kg-hab",
  title: "Le Mauritanien dispose de 3,3 kg de thé par an : 8 fois la médiane mondiale",
  short: "Thé par habitant",
  steps: 2,
  transition: "slide",
  duration: 40,
  // « À votre avis ? » : la bonne réponse est le « 3,3 kg » du titre ; explications tirées de data/the-kg-hab.js et du script oral.
  predict: (function () {
    const kit = ATAY.kit, D = ATAY.data['the-kg-hab'], N = kit.NBSP;
    const maur = D.countries.find(c => c.role === 'highlight');
    const med = kit.fr(D.median.value, 2) + N + 'kg', mv = kit.fr(maur.value, 1) + N + 'kg';
    return {
      prompt: 'À votre avis, combien de kilos de thé par habitant et par an&nbsp;?',
      options: [
        { t: '0,4' + N + 'kg', ok: false, why: 'C’est la médiane mondiale (' + med + '), pas le Mauritanien.' },
        { t: mv, ok: true, why: 'Exact : ' + mv + ', soit ' + kit.fr(D.facts.xMedian, 0) + ' fois la médiane mondiale (' + med + '), ' + D.facts.rank + 'e sur ' + D.facts.ofCountries + ' pays selon la FAO.' },
        { t: kit.fr(D.facts.xMedian, 0) + N + 'kg', ok: false, why: 'Non : «&nbsp;' + kit.fr(D.facts.xMedian, 0) + '&nbsp;», c’est le rapport à la médiane mondiale (' + mv + ' ÷ ' + med + ' ≈ ' + kit.fr(D.facts.xMedian, 0) + '), pas des kilos.' }
      ],
      after: 'Disponibilité estimée par la FAO en ' + D.meta.year + ' (pas une quantité importée) : ' + D.facts.rank + 'e rang mondial sur ' + D.facts.ofCountries
        + ' pays ; presque tous les pays devant nous produisent du thé ou du maté.'
    };
  })(),
  css: `
/* Zone du graphique : x 300 → 1640, y 282 → 1052 (le bloc olive et la feuille n'y touchent pas). Seules les marques captent la souris. */
#slide-the-kg-hab .chart-zone { left:300px; top:282px; width:1340px; height:770px; z-index:30; pointer-events:none; }
#slide-the-kg-hab .hit { pointer-events:all; }
#slide-the-kg-hab .row-hit, #slide-the-kg-hab .med-hit rect { fill:transparent; outline:none; }
#slide-the-kg-hab .row-hit { cursor:pointer; }
#slide-the-kg-hab .row-hit:focus-visible, #slide-the-kg-hab .med-hit:focus-visible rect { stroke:var(--olive); stroke-width:4; fill:rgba(100,139,51,.08); }
#slide-the-kg-hab .med-hit { outline:none; }
/* Mise en évidence : le pays survolé ou épinglé reste net, les autres s'estompent (remplissage seulement : l'opacité d'entrée est gérée par le dessin). */
#slide-the-kg-hab .mk { transition:fill-opacity .2s ease, stroke-opacity .2s ease, transform .2s ease; }
#slide-the-kg-hab .chart-zone.has-focus .mk:not(.is-focus) { fill-opacity:.35; stroke-opacity:.35; }
#slide-the-kg-hab .mk.line { transform-box:fill-box; transform-origin:0 50%; }
#slide-the-kg-hab .mk.line.is-focus { transform:scaleY(1.45); }
#slide-the-kg-hab .mk.dot { transform-box:fill-box; transform-origin:50% 50%; }
#slide-the-kg-hab .mk.dot.is-focus { transform:scale(1.25); }
/* Info-bulle */
#slide-the-kg-hab .atay-tip div { margin-top:3px; white-space:nowrap; }
#slide-the-kg-hab .atay-tip .tr { color:var(--accent); font-weight:700; }
#slide-the-kg-hab .atay-tip .note { margin-top:6px; padding-top:6px; border-top:1px solid var(--grid); font-size:22px; color:var(--text-soft); white-space:normal; max-width:480px; }
`,
  create(ctx) {
    const { d3, kit, charts } = ctx, C = charts.colors, K = ATAY.cafeKg, E = K.E, seg = K.seg;
    const D = ctx.data['the-kg-hab'];
    const NB = kit.NBSP, TIMES = kit.TIMES;
    const root = ctx.root;

    root.innerHTML = `
    <div class="block block-olive haut-block-tr" data-anim="drop" data-delay="0" data-dur="800" data-loop="float" data-loop-amp="6"></div>
    <div class="tx title ts-slide-title haut-title" data-anim="rise" data-delay="500" data-dur="800"><p>${kit.esc(D.meta.title)}</p></div>
    <img class="leaf haut-leaf-tl" src="${kit.asset('img/leaf.webp')}" alt="" aria-hidden="true" draggable="false" data-anim="drop" data-delay="250" data-dur="900" data-loop="sway">
    <div class="chart-zone"></div>
`;
    const zone = root.querySelector('.chart-zone');

    /* ── Géométrie : zone 1340 × 770 ; marge haute 62 px pour le pont « × 8 », marge gauche 270 px pour les noms de pays ── */
    const W = 1340, H = 770, M = { top: 62, right: 70, bottom: 108, left: 270 };
    const FS = { tick: 24, name: 26, nameM: 28, value: 26, valueM: 30, median: 24, bridge: 34 };   // px de scène (minimums du kit respectés)
    const LW = 6, LW_M = 8, R_PEER = 11, R_M = 15;                    // épaisseur des traits, rayon des pastilles (Ø 22 / 30)
    const c = charts.svg(zone, {
      w: W, h: H, margin: M,
      label: 'Thé disponible par habitant et par an en ' + D.meta.year + ' : la Mauritanie, ' + kit.fr(D.countries[0].value, 1) + ' kg, devant ' + (D.countries.length - 1)
        + ' pays comparés ; médiane mondiale ' + kit.fr(D.median.value, 2) + ' kg'
    });
    const x = d3.scaleLinear().domain([D.axis.x.min, D.axis.x.max]).range([0, c.iw]);        // kg par habitant → x (à zéro)
    const y = d3.scaleLinear().domain([D.axis.y.min, D.axis.y.max]).range([c.ih, 0]);        // indice de ligne → y (France = 0 en bas)
    const pitch = c.ih / (D.axis.y.max - D.axis.y.min);                                       // hauteur d'une ligne (px)
    const medX = x(D.median.value);

    const rows = D.countries.slice().sort((a, b) => a.order - b.order).map(d => Object.assign({}, d, {
      isM: d.role === 'highlight', yy: y(d.row), xv: x(d.value), rad: d.role === 'highlight' ? R_M : R_PEER, lw: d.role === 'highlight' ? LW_M : LW
    }));
    const maur = rows.find(r => r.isM), peers = rows.filter(r => !r.isM);

    /* ═══ Cadre : grille verticale, axe du bas gradué, titre de l'axe ═══════════════════════════════════════ */
    const frame = c.g.append('g').attr('class', 'frame');
    const ticks = D.axis.x.ticks, tickLabels = D.axis.x.tickLabels;
    charts.grid(frame, x, { orientation: 'x', tickValues: ticks, length: c.ih });
    charts.axisX(frame, x, { y: c.ih, tickValues: ticks, format: v => tickLabels[ticks.indexOf(v)], pad: 14, size: FS.tick, label: D.axis.x.label });

    /* ═══ Marques, de l'arrière vers l'avant : traits < médiane < pastilles < valeurs < noms < zones de survol ══ */
    const gLines = c.g.append('g').attr('class', 'lines');
    const gMed = c.g.append('g').attr('class', 'median');
    const gDots = c.g.append('g').attr('class', 'dots');
    const gVals = c.g.append('g').attr('class', 'values');
    const gNames = c.g.append('g').attr('class', 'names');
    const gBridge = c.g.append('g').attr('class', 'bridge').attr('pointer-events', 'none');
    const gHits = c.g.append('g').attr('class', 'hits');

    // Médiane mondiale : ligne pointillée (se trace de haut en bas) et son étiquette, sous la ligne France.
    const medLine = gMed.append('line').attr('class', 'median-line').attr('x1', medX).attr('x2', medX).attr('y1', 0).attr('y2', c.ih)
      .attr('stroke', C.text).attr('stroke-width', 2).attr('stroke-dasharray', '7 6').attr('data-value', D.median.value);
    const medLab = charts.label(gMed, { x: x(D.median.labelPos.x), y: y(D.median.labelPos.row), dy: '.35em', text: D.median.label, size: FS.median, weight: 400, color: C.text })
      .attr('class', 'label median-label').attr('data-value', D.median.value);

    const mark = (parent, tag, cls, r) => parent.append(tag).attr('class', 'mk ' + cls).attr('data-country', r.name).node();
    rows.forEach(r => {
      const line = d3.select(mark(gLines, 'rect', 'line', r)).attr('x', 0).attr('y', r.yy - r.lw / 2).attr('width', r.xv).attr('height', r.lw).attr('rx', r.lw / 2)
        .attr('fill', r.isM ? C.accent : C.sage).attr('data-value', r.value);
      const dot = d3.select(mark(gDots, 'circle', 'dot', r)).attr('cx', r.xv).attr('cy', r.yy).attr('r', r.rad)
        .attr('fill', r.isM ? C.accent : C.sage).attr('data-value', r.value).attr('data-rank', r.rank);
      const val = K.text(d3.select(mark(gVals, 'text', 'value', r)).attr('y', r.yy).attr('dy', '.35em').attr('data-label', r.label)
        .attr('stroke', '#fff').attr('stroke-width', 6).attr('stroke-linejoin', 'round').style('paint-order', 'stroke').text(r.label),
      { size: r.isM ? FS.valueM : FS.value, weight: r.isM ? 700 : 400, color: r.isM ? C.accent : C.text });
      const name = K.text(d3.select(mark(gNames, 'text', 'name', r)).attr('x', -18).attr('y', r.yy).attr('dy', '.35em').text(r.name),
        { size: r.isM ? FS.nameM : FS.name, weight: r.isM ? 700 : 400, color: r.isM ? C.accent : C.text, anchor: 'end' });
      const hit = gHits.append('rect').attr('class', 'row-hit hit').attr('data-country', r.name).attr('data-value', r.value)
        .attr('x', -(M.left - 10)).attr('width', M.left - 10 + c.iw).attr('y', r.yy - pitch / 2).attr('height', pitch)
        .attr('role', 'button').attr('tabindex', 0).attr('aria-pressed', 'false')
        .attr('aria-label', r.name + ' : ' + r.label + ' kilogrammes de thé par habitant et par an, ' + r.rank + 'e sur ' + D.median.n + ' pays');
      r.el = { line: line.node(), dot: dot.node(), val: val.node(), name: name.node(), hit: hit.node() };
      r.mk = [r.el.line, r.el.dot, r.el.val, r.el.name];
      r.gap = r.rad + 12;                                            // la valeur se lit 12 px après le bord de la pastille
    });
    const ring = gDots.append('circle').attr('class', 'ring').attr('cy', maur.yy).attr('fill', 'none').attr('stroke', C.accent).attr('stroke-width', 4).attr('pointer-events', 'none');

    // Zone de survol de la médiane : fine bande autour de la ligne + son étiquette.
    const MED_STRIP = 12, MED_LABEL_W = 330;
    const medHit = gHits.append('g').attr('class', 'med-hit hit').attr('role', 'img').attr('tabindex', 0)
      .attr('aria-label', 'Médiane mondiale : ' + kit.fr(D.median.value, 2) + ' kilogramme par habitant et par an');
    medHit.append('rect').attr('x', medX - MED_STRIP / 2).attr('width', MED_STRIP).attr('y', 0).attr('height', c.ih);
    medHit.append('rect').attr('x', medX).attr('width', MED_LABEL_W).attr('y', y(D.median.labelPos.row) - pitch / 2).attr('height', pitch);

    // Pont orange « × 8 » entre la médiane et la Mauritanie (état 2) : au-dessus de la ligne Mauritanie, dans la marge haute.
    const yB = maur.yy - 30, TICK_H = 12;
    const bridgeLine = gBridge.append('line').attr('class', 'bridge-line').attr('y1', yB).attr('y2', yB).attr('stroke', C.accent).attr('stroke-width', 4).attr('stroke-linecap', 'round');
    const tickL = gBridge.append('line').attr('class', 'bridge-tick').attr('y1', yB - TICK_H).attr('y2', yB + TICK_H).attr('stroke', C.accent).attr('stroke-width', 4).attr('stroke-linecap', 'round');
    const tickR = gBridge.append('line').attr('class', 'bridge-tick').attr('y1', yB - TICK_H).attr('y2', yB + TICK_H).attr('stroke', C.accent).attr('stroke-width', 4).attr('stroke-linecap', 'round');
    const bridgeTxt = K.text(gBridge.append('text').attr('class', 'bridge-label').attr('data-value', D.facts.xMedian).attr('stroke', '#fff').attr('stroke-width', 8)
      .attr('stroke-linejoin', 'round').style('paint-order', 'stroke'), { size: FS.bridge, weight: 700, color: C.accent, anchor: 'middle' });
    const bridgeLabel = TIMES + NB + kit.fr(D.facts.xMedian, 0);                                // « × 8 »
    const bridgeMid = (medX + maur.xv) / 2, bridgeY = yB - 16;

    /* ═══ Info-bulles, épinglage, clavier ═══════════════════════════════════════════════════════════════════ */
    const tipRow = r => '<b>' + kit.esc(r.name) + '</b><div>' + kit.fr(r.value, 2) + NB + 'kg de thé par habitant et par an</div><div>' + r.rank + 'e sur ' + D.median.n + ' pays</div>'
      + '<div class="tr">≈ ' + kit.fr(r.xMedian, 1) + NB + TIMES + ' la médiane mondiale (' + kit.fr(D.median.value, 2) + NB + 'kg)</div>'
      + (r.isM ? '<div class="note">estimation FAO (flag ' + D.meta.faoFlag + ')</div>' : '');
    const notShown = D.meta.subtitleOriginal.split(' — ')[1] || '';                     // « pays producteurs de thé ou de maté non représentés »
    const tipMed = '<b>Médiane mondiale</b><div>' + kit.fr(D.median.value, 2) + NB + 'kg par habitant et par an</div><div>médiane des ' + D.median.n + ' pays (FAO, ' + D.meta.year + ')</div>'
      + (notShown ? '<div class="note">' + kit.esc(notShown.charAt(0).toUpperCase() + notShown.slice(1)) + '.</div>' : '');
    const tip = ctx.tooltip;
    let hover = null, pinned = null;
    function paintFocus() {
      const on = new Set([hover, pinned].filter(Boolean));
      zone.classList.toggle('has-focus', on.size > 0);
      rows.forEach(r => { const f = on.has(r.name); r.mk.forEach(el => el.classList.toggle('is-focus', f)); r.el.hit.setAttribute('aria-pressed', String(pinned === r.name)); });
    }
    function pin(name) { pinned = pinned === name ? null : name; paintFocus(); ctx.announce(pinned ? pinned + ' mis en évidence' : 'Mise en évidence levée'); }
    const hits = d3.selectAll(rows.map(r => r.el.hit)).data(rows);
    hits.on('pointerenter', (e, r) => { hover = r.name; paintFocus(); const p = kit.stagePoint(e); tip.show(tipRow(r), p.x, p.y); })
      .on('pointermove', e => { const p = kit.stagePoint(e); tip.move(p.x, p.y); })
      .on('pointerleave', () => { hover = null; paintFocus(); tip.hide(); })
      .on('focus', (e, r) => { hover = r.name; paintFocus(); const q = kit.stageCenter(e.currentTarget); tip.show(tipRow(r), q.x, q.y); })
      .on('blur', () => { hover = null; paintFocus(); tip.hide(); })
      .on('click', (e, r) => pin(r.name))
      .on('keydown', (e, r) => {
        const k = e.key;
        if (k === 'Enter' || k === ' ') { e.preventDefault(); e.stopPropagation(); pin(r.name); }
        else if (k === 'Escape' && pinned) { e.preventDefault(); e.stopPropagation(); pinned = null; paintFocus(); }
        else if ((k === 'ArrowDown' || k === 'ArrowUp') && e.currentTarget.matches(':focus-visible')) {      // clavier seulement : un clic de souris ne détourne pas ↑ ↓
          const list = rows.map(q => q.el.hit).filter(h => getComputedStyle(h).visibility !== 'hidden');
          const next = list[list.indexOf(e.currentTarget) + (k === 'ArrowDown' ? 1 : -1)];
          e.preventDefault(); e.stopPropagation(); if (next) next.focus();
        }
      });
    const medTipOn = e => { const p = e.type === 'focus' ? kit.stageCenter(e.currentTarget) : kit.stagePoint(e); tip.show(tipMed, p.x, p.y); };
    medHit.on('pointerenter focus', medTipOn).on('pointermove', e => { const p = kit.stagePoint(e); tip.move(p.x, p.y); }).on('pointerleave blur', () => tip.hide());

    /* ═══ Chorégraphies : une progression v ∈ [0, 1] par groupe de marques ══════════════════════════════════ */
    // Place un pays : p = progression adoucie du trait (0 → 1), raw = progression brute ; la pastille voyage au bout du trait, la valeur la suit en comptant.
    function placeRow(r, p, raw) {
      const w = r.xv * p;
      r.el.line.setAttribute('width', w);
      r.el.dot.setAttribute('cx', w); r.el.dot.style.opacity = K.clamp01(raw * 8);
      r.el.val.setAttribute('x', w + r.gap); r.el.val.style.opacity = K.clamp01(raw * 4);
      r.el.val.textContent = raw >= 1 ? r.label : kit.fr(r.value * p, 1);
      r.el.hit.style.visibility = raw > 0 ? 'inherit' : 'hidden';                     // 'inherit' (jamais 'visible' : une slide inactive est visibility:hidden) ; pas de survol d'un pays pas encore tracé
    }
    // Base : la médiane se trace de haut en bas pendant que les 11 pays poussent du haut vers le bas (80 ms d'écart).
    const PEER_STEP = 80, PEER_MS = 700, MED_MS = 900, MED_LABEL_AT = 800, MED_LABEL_MS = 300, NAME_MS = 300;
    const DUR_BASE = (peers.length - 1) * PEER_STEP + PEER_MS;
    function paintBase(v) {
      const t = v * DUR_BASE;
      medLine.attr('y2', c.ih * E.inOut(seg(t, 0, MED_MS)));
      medLab.style('opacity', seg(t, MED_LABEL_AT, MED_LABEL_MS));
      medHit.style('visibility', v > 0 ? 'inherit' : 'hidden');
      peers.forEach((r, j) => {
        const raw = seg(t, j * PEER_STEP, PEER_MS);
        placeRow(r, E.out(raw), raw);
        r.el.name.style.opacity = seg(t, j * PEER_STEP, NAME_MS);
      });
    }
    // Mauritanie : le nom entre, le trait orange pousse (1 200 ms), la pastille voyage, la valeur compte jusqu'à 3,3, un anneau pulse une fois.
    const M_LINE_AT = 200, M_LINE_MS = 1200, RING_AT = 1350, RING_MS = 330;
    const DUR_MAUR = RING_AT + RING_MS;
    function paintMaur(v) {
      const t = v * DUR_MAUR, raw = seg(t, M_LINE_AT, M_LINE_MS);
      placeRow(maur, E.out(raw), raw);
      maur.el.name.style.opacity = seg(t, 0, NAME_MS);
      const rr = seg(t, RING_AT, RING_MS);
      ring.attr('cx', maur.xv).attr('r', R_M + 24 * rr).style('opacity', rr > 0 && rr < 1 ? 0.7 * (1 - rr) : 0);
    }
    // Pont : le trait orange s'étire de la médiane à la Mauritanie, « × 8 » compte de 0 à 8 en rebondissant.
    const BR_LINE_MS = 650, BR_TXT_AT = 450, BR_TXT_MS = 500;
    const DUR_BRIDGE = BR_TXT_AT + BR_TXT_MS;
    function paintBridge(v) {
      const t = v * DUR_BRIDGE, p = E.out(seg(t, 0, BR_LINE_MS)), q = seg(t, BR_TXT_AT, BR_TXT_MS), xe = medX + (maur.xv - medX) * p;
      bridgeLine.attr('x1', medX).attr('x2', xe);
      tickL.attr('x1', medX).attr('x2', medX).style('opacity', K.clamp01(seg(t, 0, 150) * 2));
      tickR.attr('x1', xe).attr('x2', xe).style('opacity', K.clamp01(seg(t, 0, 150) * 2));
      bridgeTxt.attr('x', bridgeMid).attr('y', bridgeY).style('opacity', K.clamp01(q * 3))
        .attr('transform', 'translate(' + bridgeMid + ' ' + (bridgeY - FS.bridge * 0.35) + ') scale(' + (0.4 + 0.6 * E.spring(q)).toFixed(3) + ') translate(' + -bridgeMid + ' ' + -(bridgeY - FS.bridge * 0.35) + ')')
        .text(q >= 1 ? bridgeLabel : TIMES + NB + Math.round(D.facts.xMedian * E.out(q)));
      gBridge.style('visibility', v > 0 ? 'inherit' : 'hidden');
    }
    const paintFrame = v => frame.style('opacity', v).attr('transform', 'translate(0 ' + ((1 - v) * 14).toFixed(2) + ')');

    const parts = {
      frame: K.reveal(ctx, paintFrame, 500),
      base: K.reveal(ctx, paintBase, DUR_BASE),
      maur: K.reveal(ctx, paintMaur, DUR_MAUR),
      bridge: K.reveal(ctx, paintBridge, DUR_BRIDGE)
    };
    const all = Object.keys(parts).map(k => parts[k]);

    /* render(i, animate, d) : dessine l'état i (0 = pays + médiane, 1 = + Mauritanie, 2 = + pont « × 8 »), sans mémoire.
       d = retard (ms) ajouté aux animations (l'entrée attend le titre). */
    const ENTRY_DELAY = 800;
    function render(i, animate, d) {
      parts.frame.set(true, animate, d);
      parts.base.set(true, animate, d + 300);
      parts.maur.set(i >= 1, animate, 0);
      parts.bridge.set(i >= 2, animate, 0);
    }
    function clearFocus() { hover = null; pinned = null; paintFocus(); tip.hide(); }
    render(2, false, 0);                                  // état par défaut = état final (enter() repart de l'état caché)

    return {
      // enter() : appelée à CHAQUE entrée → on repart de l'état caché puis on joue l'état 0.
      enter(opts) {
        all.forEach(p => p.reset());
        clearFocus();
        render(0, opts.animate !== false && !opts.instant, ENTRY_DELAY);
      },
      step(i, opts) { render(i, opts.animate !== false && !opts.instant, 0); },
      leave() { all.forEach(p => p.finish()); tip.hide(); },       // on quitte dans l'état visé (pas de dessin à moitié fait pendant la transition)
      final() { render(2, false, 0); },
      destroy() { all.forEach(p => p.cancel()); tip.hide(); }
    };
  }
});
