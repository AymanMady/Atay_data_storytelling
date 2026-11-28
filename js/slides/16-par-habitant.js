/* ATAY — slide « par-habitant » — slide NOUVELLE (version d'origine, slide 6), recette HARVEST R1 « wide » (js/slides/_shared-extras-a.js).
 * Deux panneaux côte à côte (thé / sucre), une courbe « kg importés par habitant » chacun, redessinés en D3 d'après figures/f06_par_habitant.png.
 * Données : data/par-habitant.js (aucun chiffre retapé) ; spécification : tools/reference/chart_specs/par-habitant.md.
 *
 *   état 0   : axes en fondu, la courbe du thé se dessine (marqueurs qui « popent » à son passage), puis celle du sucre ;
 *   étape 1  : les moyennes 2015–17 puis 2023–25 (halo sur les 3 points, trait orange épais qui balaie, filet pointillé qui descend, étiquette) ;
 *   étape 2  : la carte remonte, la bande olive s'écrit : « +26 % » (compteur), « Ce qu'il faut retenir », points 01 / 02 / 03.
 * Interactions : survol (ou ← →) d'une année = réticule partagé entre les deux panneaux + info-bulle ; survol d'une moyenne = halo + info-bulle ;
 *                clic / Entrée sur une moyenne = rappel du calcul à la place de l'étiquette (second clic = retour) ; clic sur « +26 % » = le compteur repart.
 * Dessin : tout l'aspect du graphique est une fonction de l'état S (voir _shared-lignes.js) → étapes idempotentes et réversibles. */
ATAY.defineSlide({
  id: 'par-habitant',
  title: "Par habitant, rien ne bouge : c'est la démographie qui fait grimper les volumes",
  short: 'Par habitant',
  steps: 2,
  transition: 'slide',
  duration: 40,
  // « À votre avis ? » : le titre ne contient pas de chiffre ; la bonne réponse est « non, c'est stable » (3,65 → 3,56 kg), explications issues de data/par-habitant.js.
  predict: (function () {
    const D = ATAY.data['par-habitant'], N = '&nbsp;', pc = D.context, th = pc.perCapita.the, su = pc.perCapita.sucre;
    const pct = s => String(s).replace(' %', N + '%');                   // « +26 % » : espace insécable avant « % »
    return {
      prompt: 'À votre avis, entre 2015–2017 et 2023–2025, les importations de thé par habitant ont-elles augmenté' + N + '?',
      options: [
        { t: 'Oui, d’environ ' + pct(pc.population.display), ok: false, why: pct(pc.population.display) + ', c’est la hausse de la population, pas celle des importations par habitant.' },
        { t: 'Oui, d’environ ' + pct(pc.volumes.the.display), ok: false, why: pct(pc.volumes.the.display) + ', c’est la hausse du volume de thé importé (en tonnes) : elle suit la population.' },
        { t: 'Non : c’est stable (' + th.from + ' → ' + th.to + N + 'kg)', ok: true,
          why: 'Exact : ' + th.from + ' → ' + th.to + N + 'kg de thé par habitant (sucre ' + su.from + ' → ' + su.to + N + 'kg). Les volumes montent (thé ' + pct(pc.volumes.the.display)
            + ', sucre ' + pct(pc.volumes.sucre.display) + ') parce que la population augmente de ' + pct(pc.population.display.replace('+', '')) + '.' }
      ],
      after: 'Le besoin est structurel : il grandit avec la population (' + pct(pc.population.annualDisplay) + ').'
    };
  })(),
  css: `${ATAY.shared.extrasA.css('par-habitant')}
#slide-par-habitant .mean { cursor: pointer; }
#slide-par-habitant .mean .mean-seg { transition: stroke-width .2s ease; }
#slide-par-habitant .mean.is-hover .mean-seg, #slide-par-habitant .mean:focus-visible .mean-seg { stroke-width: 12px; }
#slide-par-habitant .halo { transition: fill-opacity .2s ease; }
#slide-par-habitant .halo.is-hover { fill-opacity: 1; }
#slide-par-habitant .h-kpi { cursor: pointer; }
`,
  create(ctx) {
    const { d3, kit, charts } = ctx, C = charts.colors, X = ATAY.shared.extrasA, L = ATAY.shared.lignes;
    const D = ctx.data['par-habitant'], M = D.meta, NB = kit.NBSP, fr = kit.fr;

    /* ── Mise en page R1 « wide » : titre, sous-titre, carte, bande olive (KPI + points), source ─────────────── */
    const pop = D.context.population;
    const aria = 'Importations par habitant, 2015-2025 : le thé passe de ' + D.context.perCapita.the.from + ' à ' + D.context.perCapita.the.to
      + ' kg (moyennes 2015-17 et 2023-25), le sucre de ' + D.context.perCapita.sucre.from + ' à ' + D.context.perCapita.sucre.to + ' kg.';
    const sc = X.wideScene(ctx, {
      id: 'par-habitant', step: 2,
      title: kit.esc(M.title).replace('rien ne bouge', '<span class="h-acc">rien ne bouge</span>'),
      subtitle: M.subtitleOriginal,
      source: kit.esc(X.nb(M.sourceOriginal)) + ' <span class="x-note">* 2025 : valeur provisoire (publication récente, révisable).</span>',
      chartLabel: aria,
      // « +26 % » : on arrondit la valeur EXACTE (26,45) — jamais le 26,5 de resultats.json (piège n° 1 de la spec).
      kpi: { value: Math.round(pop.changePct), decimals: 0, prefix: '+', suffix: NB + '%', label: kit.esc(X.nb(D.panelOriginal.kpiLabel)) },
      kicker: D.panelOriginal.heading, points: D.panelOriginal.points
    });

    /* ── Géométrie du graphique (px de scène) : zone 1434 × 388, deux panneaux de 687 px séparés de 60 px ───────── */
    const W = sc.size.w, HT = sc.size.h, PW = 687, GAP = 60;
    const MG = { left: 58, right: 6, top: 58, bottom: 44 };          // gauche : graduations (22 px) ; haut : titre du panneau (28 px) ; bas : années
    const iw = PW - MG.left - MG.right, ih = HT - MG.top - MG.bottom;
    const FS = { tick: 22, title: 28, mean: 24 };                    // px de scène (minimums du kit respectés)
    const LW = 5, R_DOT = 7.5, LW_MEAN = 8, R_HALO = 15, DRAW = 0.88; // courbe 5 px, marqueurs Ø 15, trait de moyenne 8 px, halo Ø 30, part du temps consacrée au tracé
    const years = D.panels[0].points.map(p => p.year), n = years.length;
    const x = d3.scaleLinear().domain(M.xDomain).range([0, iw]);
    const bw = iw / (M.xDomain[1] - M.xDomain[0]);                   // largeur d'une année
    const c = charts.svg(sc.zone, { w: W, h: HT, margin: { top: 0, right: 0, bottom: 0, left: 0 }, label: aria });
    c.svg.attr('role', 'group');
    const txt = (sel, o) => X.text(sel, o);
    const line = d3.line().x(d => x(d.year)).y(d => d.py);
    const dec = key => (key === 'the' ? 2 : 1);                      // info-bulle : thé à 2 décimales, sucre à 1 (la figure n'étiquette aucun point)
    const colOf = key => (key === 'the' ? C.tea : C.sugar);

    const panels = D.panels.map((p, pi) => {
      const ox = pi * (PW + GAP);
      const y = d3.scaleLinear().domain([p.yAxis.min, p.yAxis.max]).range([ih, 0]);
      const col = colOf(p.key);
      const root = c.g.append('g').attr('class', 'panel panel-' + p.key).attr('data-panel', p.key).attr('transform', 'translate(' + ox + ',0)');
      const g = root.append('g').attr('transform', 'translate(' + MG.left + ',' + MG.top + ')');
      // Cadre : titre du panneau, grille horizontale, axe gauche et axe du bas, graduations (une année sur deux, « 2025* »).
      const axes = root.insert('g', ':first-child').attr('class', 'axes').attr('aria-hidden', 'true');
      txt(axes.append('text').attr('class', 'panel-title').attr('x', MG.left).attr('y', 30).text(p.title), { size: FS.title, weight: 700, color: col });
      const ag = axes.append('g').attr('transform', 'translate(' + MG.left + ',' + MG.top + ')');
      ag.append('g').attr('class', 'grid').selectAll('line').data(p.yAxis.ticks.filter(t => t > p.yAxis.min)).join('line')
        .attr('x1', 0).attr('x2', iw).attr('y1', t => y(t)).attr('y2', t => y(t)).attr('stroke', C.grid).attr('stroke-width', 1.5);
      ag.append('line').attr('class', 'spine-y').attr('x1', 0).attr('x2', 0).attr('y1', y(p.yAxis.max)).attr('y2', ih).attr('stroke', C.axis).attr('stroke-width', 2);
      ag.append('line').attr('class', 'spine-x').attr('x1', 0).attr('x2', iw).attr('y1', ih).attr('y2', ih).attr('stroke', C.axis).attr('stroke-width', 2);
      txt(ag.append('g').attr('class', 'ticks-y').selectAll('text').data(p.yAxis.ticks).join('text').attr('class', 'tick').attr('x', -12).attr('y', t => y(t) + 0.33 * FS.tick)
        .text(t => fr(t)), { size: FS.tick, color: C.text, anchor: 'end' });
      txt(ag.append('g').attr('class', 'ticks-x').selectAll('text').data(years.map((yr, i) => ({ yr, label: M.xTickLabels[i] })).filter(d => d.label)).join('text')
        .attr('class', 'tick').attr('x', d => x(d.yr)).attr('y', ih + 14 + 0.66 * FS.tick).text(d => d.label), { size: FS.tick, color: C.text, anchor: 'middle' });
      // Marques, de l'arrière vers l'avant : réticule < halos < courbe < marqueurs < moyennes < zones de survol.
      const gGuide = g.append('g').attr('class', 'guide-layer').attr('pointer-events', 'none');
      const gHalo = g.append('g').attr('class', 'halos').attr('pointer-events', 'none');
      const pts = p.points.map(d => Object.assign({}, d, { py: y(d.value) }));
      const path = g.append('path').attr('class', 'curve').attr('data-panel', p.key).datum(pts).attr('d', line).attr('fill', 'none').attr('stroke', col)
        .attr('stroke-width', LW).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
      const len = path.node().getTotalLength();
      path.attr('stroke-dasharray', len);
      const dots = g.append('g').attr('class', 'dots').selectAll('circle').data(pts).join('circle').attr('class', 'dot').attr('data-panel', p.key)
        .attr('data-year', d => d.year).attr('data-value', d => d.value.toFixed(dec2(p.key))).attr('r', R_DOT).attr('stroke', col).attr('stroke-width', 4)
        .attr('fill', d => (d.provisional ? '#fff' : col)).attr('data-provisional', d => (d.provisional ? 'true' : null));
      const gMeans = g.append('g').attr('class', 'means');
      return { p, pi, ox, y, col, key: p.key, root, g, axes, gGuide, gHalo, gMeans, pts, path, len, dots, prog: p.key === 'the' ? 'tea' : 'sugar' };
    });
    function dec2(key) { return key === 'the' ? 3 : 2; }             // data-value : thé 3 décimales, sucre 2 (convention de la spec §10)

    /* ── Moyennes (traits orange) : halo des 3 points, trait épais, filet pointillé, étiquette à 2 lignes ──────── */
    const tip = ctx.tooltip, EN = '–';
    const means = [];
    panels.forEach(P => P.p.averages.forEach((a, k) => {
      const id = P.key + '-' + a.from + '-' + a.to;
      const inPeriod = P.pts.filter(d => d.year >= a.from && d.year <= a.to);
      const lines = [a.title, X.nb(a.valueLabel)];
      const calc = ['(' + inPeriod.map(d => fr(d.value, dec(P.key))).join(' + ') + ') ÷ ' + inPeriod.length, '≈ ' + X.nb(a.valueLabel)];
      const w = Math.max.apply(null, lines.concat(calc).map(s => X.measure(c.g, s, { size: FS.mean, weight: 700 })));
      const xa = x(a.segment.x0), xb = x(a.segment.x1), yM = P.y(a.value), y0 = P.y(a.guide.y0), xg = x(a.guide.x);
      const lx = Math.min(Math.max(xg, w / 2 + 2), iw + MG.right - 2 - w / 2);   // étiquette centrée sur le filet, sans toucher les graduations
      const by = y0 + 36;                                                // 1re ligne sous le bout du filet ; 2e ligne 29 px plus bas
      const g = P.gMeans.append('g').attr('class', 'mean').attr('data-panel', P.key).attr('data-period', a.from + '-' + a.to).attr('data-value', a.value.toFixed(3))
        .attr('role', 'button').attr('tabindex', -1).attr('aria-pressed', 'false').attr('data-no-nav', '');
      const guide = g.append('line').attr('class', 'mean-guide').attr('data-x', a.guide.x).attr('data-y0', a.guide.y0).attr('data-y1', a.guide.y1.toFixed(3))
        .attr('x1', xg).attr('x2', xg).attr('stroke', C.accent).attr('stroke-width', 2).attr('stroke-dasharray', '2 5').attr('stroke-linecap', 'round');
      const seg = g.append('line').attr('class', 'mean-seg').attr('data-x0', a.segment.x0).attr('data-x1', a.segment.x1).attr('data-value', a.value.toFixed(3))
        .attr('y1', yM).attr('y2', yM).attr('stroke', C.accent).attr('stroke-width', LW_MEAN).attr('stroke-linecap', 'butt');
      const lab = txt(g.append('text').attr('class', 'mean-label').attr('stroke', '#fff').attr('stroke-width', 8).attr('stroke-linejoin', 'round').style('paint-order', 'stroke'),
        { size: FS.mean, weight: 700, color: C.accent, anchor: 'middle' });
      const t1 = lab.append('tspan').attr('x', lx).attr('y', by).text(lines[0]), t2 = lab.append('tspan').attr('x', lx).attr('y', by + 29).text(lines[1]);
      // Zones de survol : le trait, le filet et l'étiquette (pas le rectangle entier : les années voisines restent survolables).
      const lh = by + 29 + 10;
      g.append('rect').attr('class', 'hit').attr('x', xa - 4).attr('width', xb - xa + 8).attr('y', yM - 16).attr('height', 32).attr('fill', 'transparent');
      g.append('rect').attr('class', 'hit').attr('x', xg - 10).attr('width', 20).attr('y', yM).attr('height', Math.max(0, y0 - yM)).attr('fill', 'transparent');
      g.append('rect').attr('class', 'hit').attr('x', lx - w / 2 - 4).attr('width', w + 8).attr('y', by - 24).attr('height', lh - by + 24).attr('fill', 'transparent');
      const halos = inPeriod.map(d => P.gHalo.append('circle').attr('class', 'halo').attr('data-panel', P.key).attr('data-year', d.year)
        .attr('r', R_HALO).attr('cx', x(d.year)).attr('cy', d.py).attr('fill', C.accentLight).attr('fill-opacity', 0.75));
      const m = { id, P, a, k, g, guide, seg, lab, t1, t2, halos, lines, calc, xa, xb, yM, y0, xg, calcOn: false, pts: inPeriod,
        title: 'Moyenne ' + a.from + EN + a.to };
      m.aria = m.title + ' : ' + a.valueLabel.replace('kg/hab.', 'kilogrammes par habitant') + ' par an. Activer pour afficher le calcul.';
      g.attr('aria-label', m.aria);
      means.push(m);
    }));

    /* ── Info-bulles ─────────────────────────────────────────────────────────────────────────────────────── */
    const tipYear = i => {
      const [pt, ps] = panels.map(P => P.pts[i]), yr = years[i];
      let head = String(yr);
      if (pt.provisional) head += '* — provisoire (publication récente, révisable)';
      let h = '<span class="t-head">' + kit.esc(head) + '</span>';
      h += '<span class="t-row"><i class="sw" style="background:' + C.tea + '"></i>Thé : <b>' + fr(pt.value, dec('the')) + NB + 'kg/hab.</b></span>';
      h += '<span class="t-sub">' + fr(pt.tonnes) + NB + 't ÷ ' + fr(pt.population) + NB + 'hab.</span>';
      h += '<span class="t-row"><i class="sw" style="background:' + C.sugar + '"></i>Sucre : <b>' + fr(ps.value, dec('sucre')) + NB + 'kg/hab.</b></span>';
      h += '<span class="t-sub">' + fr(ps.tonnes) + NB + 't' + (/FAOSTAT/.test(ps.source) ? ' — quantité FAOSTAT (non renseignée dans Comtrade)' : '') + '</span>';
      return h;
    };
    const tipMean = m => '<span class="t-head">' + m.title + '</span><span class="t-row"><span class="t-acc">' + kit.esc(X.nb(m.a.valueLabel)) + '</span> par an</span>'
      + '<span class="t-sub">' + m.pts.map(d => fr(d.value, dec(m.P.key))).join(' · ') + '</span><span class="t-sub">Clic : rappel du calcul</span>';
    const tipKpi = '<span class="t-head">Population</span><span class="t-row">' + fr(pop.meanFrom) + ' → ' + fr(pop.meanTo) + NB + 'hab.</span>'
      + '<span class="t-sub">moyennes triennales 2015–17 et 2023–25 : ' + kit.signed(pop.changePct, 2) + ' ; ' + X.nb(pop.annualDisplay) + '</span>';

    /* ── État et dessin : TOUT l'aspect du graphique est une fonction de S ─────────────────────────────────── */
    const S = { axes: 0, tea: 0, sugar: 0, means: 0, lift: 0, hover: -1 };
    means.forEach(m => { S['c_' + m.id] = 0; });                         // c_<id> : 0 = étiquette normale, 1 = rappel du calcul
    const hv = i => (S.hover === i ? 1.35 : 1), dim = i => (S.hover >= 0 && S.hover !== i ? 0.55 : 1);

    function paint() {
      sc.liftTo(S.lift);
      panels.forEach(P => {
        P.axes.attr('opacity', S.axes).attr('display', S.axes > 0.001 ? null : 'none');
        const q = L.ramp(S[P.prog], 0, DRAW);
        P.path.attr('display', q > 0 ? null : 'none').attr('stroke-dashoffset', P.len * (1 - q));
        P.dots.each(function (d, j) {                                    // chaque marqueur « pope » quand le tracé l'atteint
          const f = (j / (n - 1)) * DRAW, t = L.ramp(S[P.prog], f, f + 0.12);
          d3.select(this).attr('display', t > 0.001 ? null : 'none').attr('opacity', Math.min(1, t * 2.5) * dim(j))
            .attr('transform', 'translate(' + x(d.year) + ',' + d.py + ') scale(' + (L.popScale(t) * hv(j)) + ')');
        });
      });
      means.forEach(m => {
        const u = L.ramp(S.means, m.k * 0.45, m.k * 0.45 + 0.55);       // 2015–17 d'abord, 2023–25 ensuite (recouvrement 10 %)
        const sw = L.ramp(u, 0.1, 0.5), gd = L.ramp(u, 0.45, 0.75), lt = L.ramp(u, 0.65, 1);
        m.halos.forEach((h, j) => {
          const t = L.ramp(u, 0.04 * j, 0.04 * j + 0.2);
          h.attr('display', t > 0.001 ? null : 'none').attr('opacity', Math.min(1, t * 2))
            .attr('transform', 'translate(' + x(m.pts[j].year) + ',' + m.pts[j].py + ') scale(' + L.popScale(t) + ') translate(' + -x(m.pts[j].year) + ',' + -m.pts[j].py + ')');
        });
        m.seg.attr('display', sw > 0 ? null : 'none').attr('x1', m.xa).attr('x2', m.xa + (m.xb - m.xa) * sw);
        m.guide.attr('display', gd > 0 ? null : 'none').attr('y1', m.yM).attr('y2', m.yM + (m.y0 - m.yM) * gd);
        const cs = S['c_' + m.id], showCalc = cs >= 0.5;                 // fondu croisé « étiquette » ↔ « calcul »
        const txts = showCalc ? m.calc : m.lines;
        m.t1.text(txts[0]); m.t2.text(txts[1]);
        m.lab.attr('display', lt > 0 ? null : 'none').attr('opacity', lt * (showCalc ? 2 * cs - 1 : 1 - 2 * cs))
          .attr('transform', 'translate(0,' + ((1 - lt) * 10) + ')');
        const live = lt >= 0.999;                                        // zones actives quand l'étiquette est là
        m.g.style('pointer-events', live ? null : 'none').attr('tabindex', live ? 0 : -1).attr('aria-hidden', live ? null : 'true');
      });
      bands.forEach(b => b.setEnabled(S.tea >= 1 && S.sugar >= 1));
    }

    /* ── Survol des années (réticule partagé), survol / clic des moyennes ───────────────────────────────────── */
    const sceneLeft = P => sc.zoneOrigin().x + P.ox + MG.left;
    const bands = panels.map((P, pi) => {
      const b = L.hoverBands(ctx, {
        parent: P.g, guideParent: P.gGuide, n, years, left: sceneLeft(P) + x(years[0]) - bw / 2, bw, top: 0, bottom: ih,
        xOf: i => x(years[i]), role: 'img',
        anchor: i => ({ x: sceneLeft(P) + x(years[i]), y: sc.zoneOrigin().y + MG.top + P.pts[i].py }),
        label: i => years[i] + (P.pts[i].provisional ? '*' : '') + ' : thé ' + fr(panels[0].pts[i].value, dec('the')) + ' kilogrammes par habitant, sucre '
          + fr(panels[1].pts[i].value, dec('sucre')) + ' kilogrammes par habitant' + (P.pts[i].provisional ? ' (provisoire)' : ''),
        html: tipYear,
        onHover: i => {
          S.hover = i;
          const og = bands[1 - pi].guide;                                // le réticule apparaît aussi dans l'autre panneau
          og.attr('opacity', i >= 0 ? 1 : 0);
          if (i >= 0) og.attr('x1', x(years[i])).attr('x2', x(years[i]));
          paint();
        }
      });
      b.guide.attr('stroke', C.sage);
      return b;
    });

    panels.forEach(P => P.gMeans.raise());                              // les moyennes (survol, clic) passent au-dessus des zones d'année

    function hoverMean(m, on) {
      m.g.classed('is-hover', on); m.halos.forEach(h => h.classed('is-hover', on));
    }
    function toggleCalc(m) {
      m.calcOn = !m.calcOn;
      m.g.attr('aria-pressed', m.calcOn ? 'true' : 'false');
      ctx.announce(m.calcOn ? m.title + ' : ' + m.calc[0] + ' ' + m.calc[1] : 'Étiquette de ' + m.title.toLowerCase() + ' rétablie');
      tl.to({ ['c_' + m.id]: m.calcOn ? 1 : 0 }, { ['c_' + m.id]: { dur: 380, ease: 'out' } }, true);
    }
    means.forEach(m => {
      m.g.on('pointerenter', e => { hoverMean(m, true); const p = kit.stagePoint(e); tip.show(tipMean(m), p.x, p.y); })
        .on('pointermove', e => { const p = kit.stagePoint(e); tip.move(p.x, p.y); })
        .on('pointerleave', () => { hoverMean(m, false); tip.hide(); })
        .on('focus', e => { hoverMean(m, true); const q = kit.stageCenter(e.currentTarget); tip.show(tipMean(m), q.x, q.y); })
        .on('blur', () => { hoverMean(m, false); tip.hide(); })
        .on('click', () => toggleCalc(m))
        .on('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); toggleCalc(m); }
          else if (e.key === 'Escape' && m.calcOn) { e.preventDefault(); e.stopPropagation(); toggleCalc(m); }
        });
    });
    // Survol de « +26 % » : d'où vient le chiffre (le clic qui relance le compteur est géré par le kit).
    const kpiEl = sc.panel.querySelector('.h-kpi');
    if (kpiEl) {
      kpiEl.addEventListener('pointerenter', e => { const p = kit.stagePoint(e); tip.show(tipKpi, p.x, p.y); });
      kpiEl.addEventListener('pointermove', e => { const p = kit.stagePoint(e); tip.move(p.x, p.y); });
      kpiEl.addEventListener('pointerleave', () => tip.hide());
    }

    /* ── Chorégraphie (durées nominales en ms ; le moteur les met à l'échelle de ?speed) ────────────────────── */
    const tl = L.timeline(ctx, S, paint);
    const TARGET = [
      { axes: 1, tea: 1, sugar: 1, means: 0, lift: 0 },                  // état 0 : les deux courbes
      { axes: 1, tea: 1, sugar: 1, means: 1, lift: 0 },                  // étape 1 : les moyennes
      { axes: 1, tea: 1, sugar: 1, means: 1, lift: 1 }                   // étape 2 : la carte remonte, la bande olive s'écrit
    ];
    const ENTER = {
      axes: { dur: 600, delay: 800, ease: 'out' },
      tea: { dur: 1500, delay: 1000, ease: 'inOut' },
      sugar: { dur: 1500, delay: 1350, ease: 'inOut' }
    };
    const FWD = { means: { dur: 1900, ease: 'inOut' }, lift: { dur: 1000, ease: 'inOut' } };
    const BACK = { means: { dur: 800, ease: 'inOut' }, lift: { dur: 700, ease: 'inOut' } };
    function render(i, animate) {
      const t = TARGET[Math.min(i, 2)];
      sc.panelLive(i >= 2);
      bands.forEach(b => b.hide());
      tip.hide();
      const fwd = t.means >= S.means && t.lift >= S.lift;
      return tl.to(t, fwd ? FWD : BACK, !!animate && !ctx.reduced);
    }
    function resetCalc() { means.forEach(m => { m.calcOn = false; m.g.attr('aria-pressed', 'false'); S['c_' + m.id] = 0; hoverMean(m, false); }); }

    paint();                                                              // état initial caché (aucun flash avant enter())
    return {
      // enter() : appelée à CHAQUE entrée → on repart de l'état 0 caché, puis on joue l'état 0.
      enter(opts) {
        tip.hide(); bands.forEach(b => b.hide()); tl.stop(); resetCalc(); sc.panelLive(false);
        Object.assign(S, { axes: 0, tea: 0, sugar: 0, means: 0, lift: 0, hover: -1 });
        paint();
        tl.to(TARGET[0], ENTER, !!opts.animate && !ctx.reduced);
      },
      step(i, opts) { render(i, opts && opts.animate !== false && !opts.instant); },
      leave() { tl.settle(); bands.forEach(b => b.hide()); tip.hide(); },
      final() { tl.stop(); render(2, false); },
      destroy() { tl.stop(); tip.hide(); }
    };
  }
});
