/* ATAY — slide « facture » — Canva 18
 * Mise en page : squelette FIDÈLE du convertisseur (feuilles, titre) ; le graphique d'origine (PNG) est remplacé par un graphique D3.
 * Données : data/facture.js (valeurs brutes relues, jamais retapées) ; spécification : tools/reference/chart_specs/facture.md.
 * Code commun avec « prix-2020 » (actes, chorégraphies) : js/slides/_shared-prix-facture.js.
 *
 * Étapes (steps: 2) — barres empilées thé (bas) / sucre (haut), 2015–2025* :
 *   0  les barres 2015–2019 poussent une à une (le sucre se pose sur le thé), « valeurs du sucre sous-évaluées (non comparables) »,
 *      puis la ligne pointillée « rupture de série en 2020 » se trace de haut en bas
 *   1  les barres 2020–2024 poussent, étiquettes en compteur : 184 → 190 → 320 → 324 → 352 (le 352 rebondit), libellé « sucre »
 *   2  la barre 2025* (provisoire) et son total 265
 * Interactions : survol/focus d'une barre = info-bulle (thé, sucre, total, part du sucre, écart à 2020) et mise en retrait des autres ;
 *                clic sur « thé » / « sucre » (libellés ou segments) = isole la série ; survol de la ligne de rupture, de son libellé
 *                ou des barres d'avant 2020 / de 2025* = hachure temporaire du sucre non comparable / provisoire (jamais dans l'état de repos :
 *                la figure d'origine n'a aucune hachure).
 *
 * Géométrie : le SVG couvre toute la scène (1 unité = 1 px de scène) ; boîte du tracé et échelles issues de la spécification (§5 :
 * x 394,2 → 1 662,9 · y 234,6 (380) → 926,7 (0)).
 */
ATAY.defineSlide({
  id: 'facture',
  title: 'La facture thé + sucre a presque doublé entre 2020 et 2024 : 352 M USD',
  short: 'Facture',
  steps: 2,
  transition: 'slide',
  duration: 45,
  // Question « À votre avis ? » : réponse = la hausse 2020 → 2024 (+91 %, « presque doublé »), calculée depuis data/facture.js.
  predict: (function () {
    const kit = ATAY.kit, D = ATAY.data && ATAY.data['facture'];
    if (!D) return null;
    const g = D.details.growth_2020_2024, dec = D.details.decomposition_sucre_2020_2024;
    const r2020 = D.rows.find(r => r.year === g.from_year), r2024 = D.rows.find(r => r.year === g.to_year);
    const pct = kit.signed(g.increase_pct, 0), ratio = kit.fr(g.ratio, 1);
    const span = r2020.total_label + '&nbsp;M&nbsp;USD en ' + g.from_year + ' à ' + r2024.total_label + '&nbsp;M&nbsp;USD en ' + g.to_year;
    return {
      prompt: 'À votre avis, de combien a augmenté la facture thé + sucre entre ' + g.from_year + ' et ' + g.to_year + '&nbsp;?',
      options: [
        { t: '+20&nbsp;%', ok: false, why: 'Beaucoup trop faible&nbsp;: la facture passe de ' + span + ', soit ×&nbsp;' + ratio + '.' },
        { t: '+50&nbsp;%', ok: false, why: 'Trop faible&nbsp;: de ' + span + ', la facture est multipliée par ' + ratio + '.' },
        { t: pct.replace(/\s/g, '&nbsp;'), ok: true, why: 'Presque le double&nbsp;: de ' + span + ' (×&nbsp;' + ratio + '), sur des années comparables, après la rupture de série de ' + D.meta.series_break_year + '.' },
        { t: '+200&nbsp;%', ok: false, why: 'Trop élevé&nbsp;: la facture n’a pas triplé, elle a presque doublé (×&nbsp;' + ratio + ').' }
      ],
      after: 'Pour le sucre, les tonnes n’ont augmenté que de ' + kit.fr(dec.volume_change_pct, 0) + '&nbsp;% et le prix unitaire de ' + kit.fr(dec.unit_price_change_pct, 0) +
        '&nbsp;%&nbsp;: ' + kit.fr(dec.price_share_pct, 0) + '&nbsp;% de la hausse vient des prix.'
    };
  })(),
  css: `
#slide-facture .duo-title { left:198.1px; top:43.35px; width:1523.8px; margin-top:-2.56px; }
/* Le graphique couvre toute la scène (coordonnées de scène) ; seuls ses éléments interactifs captent la souris. */
#slide-facture .facture-chart { left:0; top:0; width:1920px; height:1080px; z-index:30; pointer-events:none; }
#slide-facture .facture-chart svg text { user-select:none; }
#slide-facture .seg { transform-box:fill-box; transform-origin:50% 100%; transition:opacity .3s ease; }
#slide-facture .total { transform-box:fill-box; transform-origin:50% 50%; }
#slide-facture .bar { transition:opacity .25s ease; pointer-events:none; }
#slide-facture .hit { fill:transparent; pointer-events:all; cursor:pointer; }
#slide-facture .hit.is-off, #slide-facture .break-hit.is-off { pointer-events:none; }
#slide-facture .hit:focus-visible, #slide-facture .break-hit:focus-visible { outline:3px solid var(--olive); outline-offset:-3px; border-radius:0; }
#slide-facture .facture-chart.is-hovering .bar:not(.is-on) { opacity:.55; }
#slide-facture .facture-chart[data-iso="tea"] .seg-sugar { opacity:.22; }
#slide-facture .facture-chart[data-iso="sugar"] .seg-tea { opacity:.22; }
#slide-facture .hatch { pointer-events:none; opacity:0; transition:opacity .35s ease; }
#slide-facture .facture-chart[data-hatch="pre"] .hatch-pre, #slide-facture .facture-chart[data-hatch="prov"] .hatch-prov { opacity:1; }
#slide-facture .legend { cursor:pointer; pointer-events:all; }
#slide-facture .legend.is-off { pointer-events:none; }
#slide-facture .legend .box { fill:transparent; }
#slide-facture .legend:focus-visible { outline:3px solid var(--olive); outline-offset:2px; border-radius:6px; }
#slide-facture .break-hit { fill:transparent; pointer-events:all; cursor:help; }
#slide-facture .break-label, #slide-facture .caveat { pointer-events:all; cursor:help; }
#slide-facture .break-label.is-off, #slide-facture .caveat.is-off { pointer-events:none; }
#slide-facture .tip-row { display:block; white-space:nowrap; }
#slide-facture .tip-dot { display:inline-block; width:16px; height:16px; margin-right:10px; border-radius:50%; vertical-align:-1px; }
#slide-facture .tip-sub { display:block; margin-top:6px; padding-top:6px; border-top:2px solid var(--grid); color:var(--text-soft); font-size:24px; }
#slide-facture .tip-warn { color:var(--accent); font-weight:500; white-space:normal; }
#slide-facture .tip-sub.tip-nowrap { white-space:nowrap; }
#slide-facture .tip-text { display:block; white-space:normal; width:520px; }
`,
  create(ctx) {
    const { d3, kit, charts } = ctx, C = charts.colors;
    const PF = ATAY.prixFacture, ease = PF.ease;
    const D = ctx.data['facture'];
    const rows = D.rows, n = rows.length, years = rows.map(r => r.year);
    const fr = kit.fr, NB = kit.NBSP, TIMES = kit.TIMES;
    const lines = s => s.split('\n');
    const BREAK = D.meta.series_break_year, BREAK_X = D.meta.series_break_x;       // 2020 ; 2019,5
    const SIZE = { tick: 26, total: 24, label: 25, caveat: 24, legend: 27, title: 27 };   // px de scène (spécification §4.3)
    const LH = 1.1;
    const preYears = rows.filter(r => !r.sugar_comparable).map(r => r.year);       // 2015–2019 : valeurs du sucre non comparables
    const stepOf = r => (r.year < BREAK ? 0 : r.provisional ? 2 : 1);               // étape à laquelle la barre apparaît

    ctx.root.innerHTML = `
    <img class="leaf duo-leaf-bl" src="assets/img/leaf.webp" alt="" aria-hidden="true" draggable="false" data-anim="drop" data-delay="250" data-dur="900" data-loop="sway">
    <img class="leaf duo-leaf-r" src="assets/img/leaf.webp" alt="" aria-hidden="true" draggable="false" data-anim="drop" data-delay="400" data-dur="900" data-loop="sway">
    <div class="chart-zone facture-chart"></div>
    <div class="tx title ts-slide-title-2 duo-title" data-anim="rise" data-delay="500" data-dur="800"><p>La facture thé + sucre a presque doublé entre 2020 et 2024 : 352 M USD</p></div>`;
    const host = ctx.root.querySelector('.facture-chart');

    /* ── Échelles : boîte du tracé en coordonnées de scène (spécification §5) ─────────────────── */
    const PLOT = { left: 394.2, top: 234.6, right: 1662.9, bottom: 926.7 };
    const c = charts.svg(host, {
      w: ctx.stage.w, h: ctx.stage.h,
      margin: { top: PLOT.top, left: PLOT.left, right: ctx.stage.w - PLOT.right, bottom: ctx.stage.h - PLOT.bottom },
      label: 'Valeur des importations de thé et de sucre de la Mauritanie de 2015 à 2025, en millions de dollars US courants : barres empilées thé et sucre'
    });
    c.svg.attr('role', 'group');
    const g = c.g, iw = c.iw, ih = c.ih;
    const x = d3.scaleLinear().domain(D.meta.axes.x.domain).range([0, iw]);
    const y = d3.scaleLinear().domain(D.meta.axes.y.domain).range([ih, 0]);
    const pitch = x(2015) - x(2014);                                                 // pas entre deux barres (108,4 px)
    const barW = D.meta.axes.x.bar_width * pitch;                                    // largeur d'une barre (75,9 px)
    const yTicks = D.meta.axes.y.ticks;
    const xText = new Map(D.meta.axes.x.tick_labels.map(t => [t.year, t.text]));
    const musd = (v, d) => fr(v, d === undefined ? 1 : d) + NB + 'M' + NB + 'USD';

    /* ── Grille, axes, libellé de l'axe (fondu à l'entrée) ───────────────────────────────────── */
    charts.grid(c, y, { tickValues: yTicks, length: iw }).attr('data-anim', 'fade').attr('data-delay', 700).attr('data-dur', 500);
    charts.axisY(c, y, { tickValues: yTicks, format: charts.fmt(',.0f'), size: SIZE.tick, pad: 13.6 }).attr('data-anim', 'fade').attr('data-delay', 800);
    charts.axisX(c, x, { y: ih, tickValues: Array.from(xText.keys()), format: d => xText.get(d), size: SIZE.tick, pad: 13.6 }).attr('data-anim', 'fade').attr('data-delay', 800);
    g.append('line').attr('class', 'axis-line').attr('x1', 0).attr('x2', 0).attr('y1', 0).attr('y2', ih)
      .attr('stroke', C.axis).attr('stroke-width', 2).attr('data-anim', 'fade').attr('data-delay', 800);
    // libellé de l'axe : pivoté, centré à x ≈ 316 (la ligne de base est ~9 px plus à droite que le centre du texte)
    charts.label(g, { x: 0, y: 0, text: D.labels.y_axis, size: SIZE.title, weight: 400, anchor: 'middle', color: C.text, halo: false })
      .attr('transform', 'translate(-68.7,' + (ih / 2) + ') rotate(-90)').attr('data-anim', 'fade').attr('data-delay', 900);

    /* ── Barres empilées : thé en bas, sucre au-dessus (valeurs brutes, jamais arrondies) ─────── */
    const bars = g.append('g').attr('class', 'bars');
    const barG = bars.selectAll('g').data(rows).join('g').attr('class', 'bar').attr('data-year', r => r.year);
    const tea = barG.append('rect').attr('class', 'seg seg-tea').attr('fill', C.tea)
      .attr('x', r => x(r.year) - barW / 2).attr('width', barW).attr('y', r => y(r.tea_musd)).attr('height', r => ih - y(r.tea_musd))
      .attr('data-series', 'tea').attr('data-year', r => r.year).attr('data-value', r => r.tea_musd.toFixed(6));
    const sugar = barG.append('rect').attr('class', 'seg seg-sugar').attr('fill', C.sugar)
      .attr('x', r => x(r.year) - barW / 2).attr('width', barW).attr('y', r => y(r.total_musd)).attr('height', r => y(r.tea_musd) - y(r.total_musd))
      .attr('data-series', 'sugar').attr('data-year', r => r.year).attr('data-value', r => r.sugar_musd.toFixed(6));
    // étiquettes de total (2020–2025*) : entiers sans unité, au-dessus de la barre ; seule celle de 2024 est en gras
    barG.filter(r => r.total_label !== null).each(function (r) {
      charts.label(d3.select(this), { x: x(r.year), y: y(r.total_musd + 6), text: r.total_label, size: SIZE.total, weight: r.total_label_bold ? 700 : 400, anchor: 'middle', color: C.ink, halo: false })
        .attr('class', 'label total').attr('data-year', r.year).attr('data-series', 'total').attr('data-label', r.total_label).attr('data-value', r.total_musd.toFixed(6));
    });
    const totals = barG.selectAll('text.total');
    const teaNode = new Map(rows.map((r, i) => [r.year, tea.nodes()[i]]));
    const sugarNode = new Map(rows.map((r, i) => [r.year, sugar.nodes()[i]]));
    const totalNode = new Map(totals.nodes().map(nd => [+nd.getAttribute('data-year'), nd]));

    /* ── Hachures TEMPORAIRES (au survol) : sucre non comparable (avant 2020) et provisoire (2025*) ─ */
    const hatchFill = charts.hatch(c.defs, 'facture-hatch', 'rgba(255,255,255,.8)', { bg: 'none', size: 14, width: 4 });
    const hatches = g.append('g').attr('class', 'hatches').attr('aria-hidden', 'true');
    rows.filter(r => !r.sugar_comparable || r.provisional).forEach(r => {
      const s = sugarNode.get(r.year);
      hatches.append('rect').attr('class', 'hatch ' + (r.provisional ? 'hatch-prov' : 'hatch-pre')).attr('fill', hatchFill)
        .attr('x', s.getAttribute('x')).attr('y', s.getAttribute('y')).attr('width', barW).attr('height', s.getAttribute('height')).attr('data-year', r.year);
    });

    /* ── Ligne de rupture de série (pointillés orange), son libellé et l'avertissement gris ───── */
    const xBreak = x(BREAK_X);
    const clipBreak = c.defs.append('clipPath').attr('id', 'facture-clip-break').append('rect').attr('x', xBreak - 10).attr('width', 20).attr('y', 0).attr('height', 0);
    const breakLine = g.append('line').attr('class', 'break-line').attr('x1', xBreak).attr('x2', xBreak).attr('y1', 0).attr('y2', ih)
      .attr('stroke', C.accent).attr('stroke-width', 3.4).attr('stroke-dasharray', '13.6 10.2').attr('clip-path', 'url(#facture-clip-break)').attr('data-x', BREAK_X);
    const breakLabel = g.append('g').attr('class', 'break-label').attr('data-role', 'break');
    breakLabel.append('rect').attr('x', xBreak - 230).attr('y', y(300) - SIZE.label * LH - SIZE.label * 1.1).attr('width', 220).attr('height', SIZE.label * LH + SIZE.label * 1.9).attr('fill', 'transparent');
    charts.label(breakLabel, { x: x(2019.4), y: y(300) - SIZE.label * LH, text: lines(D.labels.break), size: SIZE.label, weight: 700, anchor: 'end', color: C.accent, halo: false, lineHeight: LH }).attr('pointer-events', 'none');
    const caveat = g.append('g').attr('class', 'caveat').attr('data-role', 'break');
    const cvLines = lines(D.labels.caveat), cvBase = y(115) - (cvLines.length - 1) * SIZE.caveat * LH;
    caveat.append('rect').attr('x', x(2017) - 120).attr('y', cvBase - SIZE.caveat * 1.1).attr('width', 240).attr('height', cvLines.length * SIZE.caveat * LH + SIZE.caveat * 0.8).attr('fill', 'transparent');
    charts.label(caveat, { x: x(2017), y: cvBase, text: cvLines, size: SIZE.caveat, weight: 400, anchor: 'middle', color: C.text, halo: false, lineHeight: LH }).attr('pointer-events', 'none');
    // zone de survol étroite de la ligne (le trait ne fait que 3,4 px)
    const breakHit = g.append('rect').attr('class', 'break-hit').attr('data-role', 'break').attr('x', xBreak - 22).attr('width', 44).attr('y', 0).attr('height', ih);

    /* ── Libellés directs « thé » (à gauche de la 1re barre) et « sucre » (dans la barre 2022) = légende cliquable ── */
    const legend = (id, text, color, cx, base, anchor, clip) => {
      const grp = g.append('g').attr('class', 'legend legend-' + id).attr('data-series', id).attr('role', 'button').attr('tabindex', -1).attr('aria-pressed', 'false')
        .attr('aria-label', 'Isoler la série ' + text + '. Cliquer de nouveau pour tout réafficher.');
      if (clip) grp.attr('clip-path', 'url(#' + clip + ')');
      grp.append('rect').attr('class', 'box').attr('x', anchor === 'end' ? cx - 90 : cx - barW / 2).attr('y', base - 36).attr('width', anchor === 'end' ? 100 : barW).attr('height', 52);
      charts.label(grp, { x: cx, y: base, text, size: SIZE.legend, weight: 700, anchor: anchor === 'end' ? 'end' : 'middle', color, halo: false }).attr('pointer-events', 'none');
      return grp;
    };
    const r2015 = rows[0], r2022 = rows.find(r => r.year === 2022);
    const clipSugarId = 'facture-clip-sucre';                                         // « sucre » blanc : rogné à la barre (jamais blanc sur blanc)
    c.defs.append('clipPath').attr('id', clipSugarId).append('rect').attr('x', x(2022) - barW / 2).attr('y', y(r2022.total_musd)).attr('width', barW).attr('height', y(r2022.tea_musd) - y(r2022.total_musd));
    const THE_GAP = 54.5;                                                           // 24 pt de la figure : écart entre « thé » et le centre de la 1re barre
    const legTea = legend('tea', D.labels.tea, C.tea, x(r2015.year) - THE_GAP, y(r2015.tea_musd / 2) + 9, 'end');
    const legSugar = legend('sugar', D.labels.sugar, '#FFFFFF', x(2022), y(170), 'middle', clipSugarId);

    /* ── Zones de survol des barres (info-bulle) ─────────────────────────────────────────────── */
    const hits = g.append('g').attr('class', 'hits').selectAll('rect').data(rows).join('rect').attr('class', 'hit')
      .attr('x', r => x(r.year) - pitch / 2).attr('width', pitch).attr('y', r => y(r.total_musd) - 40).attr('height', r => ih - y(r.total_musd) + 40)
      .attr('data-year', r => r.year);
    g.node().appendChild(breakHit.node());                                            // la ligne reste au-dessus des zones de barres
    [breakLabel, caveat, legTea, legSugar].forEach(e => g.node().appendChild(e.node()));

    /* ── Contenu des info-bulles ─────────────────────────────────────────────────────────────── */
    const base = rows.find(r => r.year === D.details.growth_2020_2024.from_year);
    const growth = D.details.growth_2020_2024;
    const dot = col => '<i class="tip-dot" style="background:' + col + '"></i>';
    function barTip(r) {
      const share = r.sugar_musd / r.total_musd * 100;
      let h = '<b>' + (r.provisional ? r.year + '*' + NB + '— provisoire' : r.year) + '</b>';
      h += '<span class="tip-row">' + dot(C.tea) + D.labels.tea.charAt(0).toUpperCase() + D.labels.tea.slice(1) + '&nbsp;: <b>' + musd(r.tea_musd) + '</b></span>';
      h += '<span class="tip-row">' + dot(C.sugar) + 'Sucre&nbsp;: <b>' + musd(r.sugar_musd) + '</b></span>';
      h += '<span class="tip-row">Total&nbsp;: <b>' + musd(r.total_musd) + '</b></span>';
      h += '<span class="tip-row">Part du sucre&nbsp;: <b>' + kit.pct(share, 0) + '</b></span>';
      if (!r.sugar_comparable) h += '<span class="tip-sub tip-warn">' + lines(D.labels.caveat).join(' ') + '</span>';
      else if (r.year > base.year) h += '<span class="tip-sub">Par rapport à ' + base.year + '&nbsp;: <b>' + kit.signed((r.total_musd / base.total_musd - 1) * 100, 0) + '</b></span>';
      if (r.year === growth.from_year || r.year === growth.to_year) {
        const last = rows.find(rr => rr.year === growth.to_year);
        h += '<span class="tip-sub tip-nowrap">' + base.year + '&nbsp;: <b>' + base.total_label + NB + 'M' + NB + 'USD</b> → ' + last.year + '&nbsp;: <b>' + last.total_label + NB + 'M' + NB + 'USD</b> (' + TIMES + NB + fr(growth.ratio, 1) + ')</span>';
      }
      return h;
    }
    // message de la rupture de série : le rapport 0,38 vient de data/prix-2020.js (slide précédente)
    const pData = ctx.data['prix-2020'], before = pData && pData.periods.find(p => p.id === 'before');
    const breakTip = '<b>' + lines(D.labels.break).join(' ') + '</b><span class="tip-text">Avant ' + BREAK + ', les valeurs déclarées du sucre sont sous-évaluées' +
      (before ? ' (≈&nbsp;' + fr(before.ratio, 2) + '&nbsp;' + TIMES + ' le cours mondial, voir la slide précédente)' : '') + '&nbsp;: ne pas les comparer à celles d’après.</span>';

    /* ── Chorégraphies (actes) : progression p → état de la scène, calculé par apply(p) ─────── */
    const clearStyle = el => { el.style.scale = ''; el.style.opacity = ''; el.style.translate = ''; };
    /** Segment qui pousse depuis sa base : q 0 → 1 (scale en Y). */
    const growItem = (el, start, dur) => ({ start, dur, run: (q, st) => { if (st.full) clearStyle(el); else { el.style.scale = '1 ' + ease.out(q); el.style.opacity = ''; } } });
    /** Élément qui entre en fondu en montant de 14 px. */
    const riseItem = (el, start, dur) => ({ start, dur, run: (q, st) => {
      el.style.pointerEvents = q >= 1 ? '' : 'none';                                   // ni survol ni clic tant que l'élément n'est pas entré
      if (st.full) clearStyle(el); else { el.style.opacity = String(ease.out(q)); el.style.translate = '0 ' + (1 - ease.out(q)) * 14 + 'px'; }
    } });
    /** Étiquette de total : elle « chevauche » le sommet de sa barre pendant qu'elle pousse, son compteur monte de 0 à la valeur du
        total (entier), puis le total du titre rebondit (bump). tTea / tSugar = débuts de pousse des deux segments. */
    const GROW = { dur: 600, countDur: 900, bump: 450 };
    const labelItem = (r, tTea, tSugar, withBump) => {
      const nd = totalNode.get(r.year), sel = d3.select(nd), value = +r.total_label;
      const hTea = ih - y(r.tea_musd), hSugar = y(r.tea_musd) - y(r.total_musd);
      return {
        start: tTea, dur: tSugar - tTea + GROW.countDur + (withBump ? GROW.bump : 0), run: (q, st, t) => {
          const k = kit.clamp((t - tSugar) / GROW.countDur, 0, 1);
          PF.setText(sel, fr(Math.round(value * ease.out(k)), 0));
          if (st.full) { clearStyle(nd); return; }
          const qt = ease.out(kit.clamp((t - tTea) / GROW.dur, 0, 1)), qs = ease.out(kit.clamp((t - tSugar) / GROW.dur, 0, 1));
          nd.style.opacity = String(Math.min(1, qs * 8));
          nd.style.translate = '0 ' + (ih - hTea * qt - hSugar * qs - y(r.total_musd)) + 'px';              // suit le sommet de la barre
          nd.style.scale = withBump ? String(1 + 0.22 * Math.sin(Math.PI * kit.clamp((t - tSugar - GROW.countDur) / GROW.bump, 0, 1))) : '';
        }
      };
    };
    const segItems = (list, t0, each, lag) => list.flatMap((r, i) => [growItem(teaNode.get(r.year), t0 + i * each, GROW.dur), growItem(sugarNode.get(r.year), t0 + i * each + lag, GROW.dur)]);
    const totalItems = (list, t0, each, lag, bumpYear) => list.filter(r => r.total_label !== null).map((r, i) =>
      labelItem(r, t0 + i * each, t0 + i * each + lag, r.year === bumpYear));

    const g0 = rows.filter(r => stepOf(r) === 0), g1 = rows.filter(r => stepOf(r) === 1), g2 = rows.filter(r => stepOf(r) === 2);
    const bumpYear = growth.to_year;                                                  // 2024 : le total du titre rebondit
    const EACH0 = 170, EACH1 = 200;
    const t0Break = (g0.length - 1) * EACH0 + 250 + 600 - 120;                         // la ligne se trace quand les barres sont posées
    const act0 = PF.timeline([
      ...segItems(g0, 0, EACH0, 250),
      riseItem(legTea.node(), 150, 450),
      riseItem(caveat.node(), t0Break - 700, 600),
      { start: t0Break, dur: 650, run: (q, st) => clipBreak.attr('height', st.full ? ih : ih * ease.inOut(q)).attr('y', 0) },
      riseItem(breakLabel.node(), t0Break + 500, 450)
    ], t0Break + 500 + 450);
    const act1 = PF.timeline([
      ...segItems(g1, 0, EACH1, 250),
      ...totalItems(g1, 0, EACH1, 250, bumpYear),
      riseItem(legSugar.node(), 2 * EACH1 + 250 + 500, 400)
    ], (g1.length - 1) * EACH1 + 250 + GROW.countDur + GROW.bump);
    const act2 = PF.timeline([
      ...segItems(g2, 0, 0, 250),
      ...totalItems(g2, 0, 0, 250, null)
    ], 250 + GROW.countDur);
    const D0 = t0Break + 950, D1 = (g1.length - 1) * EACH1 + 250 + GROW.countDur + GROW.bump, D2 = 250 + GROW.countDur;
    const r0 = PF.makeReveal(act0), r1 = PF.makeReveal(act1), r2 = PF.makeReveal(act2);
    const acts = [r0, r1, r2];
    acts.forEach(r => r.reset());                                                      // avant la 1re entrée : tout caché (aucun flash pendant la transition)

    /* ── Interactions ────────────────────────────────────────────────────────────────────────── */
    let step = 0, iso = '';
    const setAttrHost = (k, v) => { if (v) host.dataset[k] = v; else delete host.dataset[k]; };
    const clearHighlight = () => { host.classList.remove('is-hovering'); barG.classed('is-on', false); setAttrHost('hatch', ''); };
    function highlight(r) {
      host.classList.add('is-hovering');
      const on = new Set([r.year]);
      if (r.year === growth.from_year || r.year === growth.to_year) { on.add(growth.from_year); on.add(growth.to_year); }   // 2020 et 2024 se répondent
      barG.classed('is-on', d => on.has(d.year));
      setAttrHost('hatch', !r.sugar_comparable ? 'pre' : r.provisional ? 'prov' : '');
    }
    const unbind = [
      charts.bindTip(hits, r => barTip(r), ctx.tooltip),
      charts.bindTip(g.selectAll('.break-label, .caveat, .break-hit'), () => breakTip, ctx.tooltip)
    ];
    hits.on('pointerenter.hl focus.hl', (ev, r) => highlight(r)).on('pointerleave.hl blur.hl', clearHighlight);
    g.selectAll('.break-label, .caveat, .break-hit').on('pointerenter.hl focus.hl', () => setAttrHost('hatch', 'pre')).on('pointerleave.hl blur.hl', () => setAttrHost('hatch', ''));
    [hits, legTea, legSugar, g.selectAll('.break-label, .caveat, .break-hit')].forEach(e => e.on('mousedown', ev => ev.preventDefault()));   // pas de cadre de focus au clic souris
    function setIso(id) {
      iso = id; setAttrHost('iso', id);
      [legTea, legSugar].forEach(l => l.attr('aria-pressed', l.attr('data-series') === id ? 'true' : 'false'));
    }
    const toggleIso = id => setIso(iso === id ? '' : id);
    [legTea, legSugar].forEach(l => l.on('click', () => toggleIso(l.attr('data-series'))).on('keydown', ev => {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); toggleIso(l.attr('data-series')); }
    }));
    // clic sur un segment (via la zone de la barre) : isole le segment visé (thé en bas, sucre au-dessus)
    hits.on('click', (ev, r) => {
      const py = kit.stagePoint(ev).y - PLOT.top;
      if (py >= y(r.tea_musd)) toggleIso('tea'); else if (py >= y(r.total_musd)) toggleIso('sugar');
    }).on('keydown', ev => {
      const k = ev.key;
      if (k === 'Enter' || k === ' ') { ev.preventDefault(); ev.stopPropagation(); }                     // Entrée/Espace ne font pas avancer la slide
      else if (k === 'ArrowRight' || k === 'ArrowLeft') {                                                // ← / → : barre voisine (aux extrémités, la navigation reprend)
        const list = hits.nodes().filter(nd => !nd.classList.contains('is-off')), nxt = list[list.indexOf(ev.currentTarget) + (k === 'ArrowRight' ? 1 : -1)];
        if (nxt) { ev.preventDefault(); ev.stopPropagation(); nxt.focus(); }
      } else if (k === 'Escape') { ev.preventDefault(); ev.stopPropagation(); ev.currentTarget.blur(); }
    });

    /* ── État d'étape : render(i, animer) — idempotent et sans mémoire ──────────────────────── */
    function render(i, animate, entering) {
      const a = !!animate && !ctx.reduced;
      step = i;
      const r1Goal = r1.goal;
      r0.to(1, a, { dur: D0, delay: entering ? 800 : 0 });                             // l'état 0 est toujours présent
      r1.to(i >= 1 ? 1 : 0, a, { dur: D1, delay: 150 });
      r2.to(i >= 2 ? 1 : 0, a, { dur: D2, delay: r1Goal === 1 ? 150 : D1 * 0.8 });      // saut direct à l'étape 2 : la barre 2025* arrive en dernier
      // éléments interactifs : seulement ce qui est à l'écran
      hits.classed('is-off', r => stepOf(r) > i).attr('tabindex', r => (stepOf(r) > i ? -1 : 0));
      legSugar.classed('is-off', i < 1).attr('tabindex', i >= 1 ? 0 : -1);
      legTea.classed('is-off', false).attr('tabindex', 0);
      if (!a) ctx.tooltip.hide();
    }

    return {
      // enter() est appelée à CHAQUE entrée : on repart de l'état caché (étape 0) puis on joue l'état 0.
      enter(opts) {
        ctx.tooltip.hide(); clearHighlight(); setIso('');
        acts.forEach(r => r.reset());
        render(0, opts.animate, true);
      },
      step(i, opts) { render(i, opts.animate, false); },
      leave() { acts.forEach(r => r.cancel()); ctx.tooltip.hide(); clearHighlight(); },
      final() { render(ctx.steps, false, false); },
      destroy() { acts.forEach(r => r.cancel()); unbind.forEach(f => f()); }
    };
  }
});
