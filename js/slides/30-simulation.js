/* ATAY — slide « simulation » (slide « extra », n° 19 de la version d'origine) :
 * « En 2030, la facture pourrait aller de 239 à 424 M USD selon le seul cours du sucre »
 *
 * Recette HARVEST R1 (graphique + panneau olive, kit js/slides/_shared-harvest.js). Le graphique D3 reprend la figure d'origine
 * figures/f16_simulation_2030.png ; données : data/simulation.js (jamais un nombre retapé) ; spécification :
 * tools/reference/chart_specs/simulation.md.
 *
 * ÉTAPES (steps: 2)
 *   0  le cadre (grille, axes, mention « SIMULATION — pas une prévision ») se dessine, puis la barre 2024 OBSERVÉE (352 M USD,
 *      vert profond, pleine) pousse en comptant — on part du seul chiffre réel ; la carte du graphique occupe toute la largeur ;
 *   1  les trois scénarios 2030 HACHURÉS poussent l'un après l'autre (239 · 308 · 424 M USD) ;
 *   2  « mode exploration » : la carte se resserre (le graphique se re-dessine), la mention devient un bandeau, le panneau olive
 *      entre (KPI « +28 M » puis points 01 / 02 / 03) et le curseur « Et si le cours du sucre valait… ? » apparaît sous le graphique.
 *
 * INTERACTIONS
 *   • survol / focus d'une barre : info-bulle (cours, sucre + thé, chaîne de calcul), les autres barres s'estompent ; ← → passent
 *     d'une barre à l'autre ; clic, Entrée ou Espace = barre épinglée avec sa décomposition sucre / thé ; Échap lève l'épinglage ;
 *   • curseur (étape 2) : le cours mondial du sucre glisse de 276 à 516 USD/t ; la facture 2030 est RECALCULÉE avec les hypothèses
 *     documentées (population 2030 × kg de sucre par habitant × cours × ratio import/mondial + thé) ; une ligne pointillée la montre
 *     dans le graphique ; le curseur s'aimante sur les trois scénarios officiels (276 · 365 · 516) où il redonne EXACTEMENT 239 · 308 · 424 ;
 *   • KPI « +28 M » : survol = explication, clic = le curseur se place à +10 % du cours central ; mention « SIMULATION » : hypothèses.
 *
 * Dessin : fonctions pures de l'état S (draw) + reveal() (js/slides/_shared-cafe-kg.js) → étapes idempotentes et réversibles. */
(function () {
  'use strict';

  /* ── Question « À votre avis ? » : construite à partir des données (aucun chiffre du titre retapé) ─────────────────────── */
  function buildPredict() {
    const A = window.ATAY, D = A.data && A.data.simulation;
    if (!D) return null;
    const kit = A.kit, N = kit.NBSP;
    const by = id => D.bars.find(b => b.id === id);
    const musd = v => kit.fr(v, 0) + N + 'M' + N + 'USD';
    const low = by('low'), mid = by('central'), high = by('high'), obs = by('observed');
    return {
      prompt: 'À votre avis, jusqu’où pourrait monter la facture thé + sucre en 2030 si le cours mondial du sucre revenait à son niveau de ' + high.price_year + N + '?',
      options: [
        { t: musd(low.value), ok: false, why: 'Non : ' + musd(low.value) + ', c’est le scénario au cours le plus bas (niveau ' + low.price_year + ', ' + kit.fr(low.world_price_usd_t) + N + 'USD/t).' },
        { t: musd(mid.value), ok: false, why: 'Non : ' + musd(mid.value) + ' correspond au cours moyen 2015–2025 (' + kit.fr(mid.world_price_usd_t) + N + 'USD/t), pas au niveau de ' + high.price_year + '.' },
        { t: musd(obs.value), ok: false, why: 'Non : ' + musd(obs.value) + ', c’est la facture observée en ' + obs.year + ', pas une simulation 2030.' },
        { t: musd(high.value), ok: true, why: 'Exact : au cours de ' + high.price_year + ' (' + kit.fr(high.world_price_usd_t) + N + 'USD/t), le sucre coûterait ' + kit.fr(high.sugar_musd) + N + 'M' + N + 'USD et le thé ' +
            kit.fr(high.tea_musd) + N + 'M' + N + 'USD, soit ' + musd(high.value) + '.' }
      ],
      after: 'Simulation, pas une prévision : ' + kit.fr(D.assumptions.population_2030.value / 1e6, 1) + N + 'M d’habitants en 2030, consommation par habitant inchangée. ' +
        'Chaque hausse de ' + D.sensitivity.pct + N + '% du cours coûte environ ' + kit.fr(D.sensitivity.musd) + N + 'M' + N + 'USD par an.'
    };
  }

  /* ── Géométrie (px de scène) ──────────────────────────────────────────────────────────────────────────────────────────── */
  const CARD = { left: 273, top: 350, h: 648, w: [1539, 960], pad: 24 };           // carte du graphique : [large (étapes 0-1), resserrée (étape 2)]
  const ZONE_H = CARD.h - 2 * CARD.pad;                                              // hauteur utile de la carte (600)
  const ZONE_W = [CARD.w[0] - 2 * CARD.pad, CARD.w[1] - 2 * CARD.pad];               // largeur utile : [1491, 912]
  const STRIP_H = 108, STRIP_GAP = 8;                                                // bandeau du curseur (étape 2) et espace au-dessus
  const CHART_H = [ZONE_H, ZONE_H - STRIP_H - STRIP_GAP];                            // hauteur du graphique : [600, 484]
  const M = { top: 18, right: 16, bottom: 74, left: 100 };                           // marges du tracé (graduations, libellé d'axe)
  const FS = { tick: 22, axis: 22, xlab: 24, value: 26, badge: 26, pin: 22 };       // tailles de texte (px de scène ; minimums du kit respectés)
  const LABEL_GAP = 9;                                                               // l'étiquette se pose à « valeur + 9 » (unités de données), comme la figure
  const AXIS_MAX = 480;                                                              // l'axe monte à 480 (place de « 424 M USD » et de la mention)

  ATAY.defineSlide({
    id: 'simulation',
    title: 'En 2030, la facture pourrait aller de 239 à 424 M USD selon le seul cours du sucre',
    short: 'Simulation 2030',
    steps: 2,
    transition: 'slide',
    duration: 40,
    predict: buildPredict(),
    css: `
/* ── Mise en page R1 (le kit pose la géométrie par défaut ; l'id l'emporte) ───────────────────────────────────────────────────── */
#slide-simulation .h-title { width: 1560px; }
#slide-simulation .sim-sub { position: absolute; left: 273px; top: 281px; width: 1240px; margin: 0; z-index: 6;
  font: 400 22px/1.25 var(--font-text); color: var(--text-soft, #5E5B52); }
#slide-simulation .h-chart { left: ${CARD.left}px; top: ${CARD.top}px; width: ${CARD.w[0]}px; height: ${CARD.h}px; }
#slide-simulation .h-chart .chart-zone { inset: ${CARD.pad}px; }
#slide-simulation .h-panel { left: 1273px; top: ${CARD.top}px; width: 539px; height: ${CARD.h}px; padding: 36px 40px 28px 44px; --hv-kpi-size: 84px; --hv-num-col: 100px; }
#slide-simulation .h-kpi-box { margin-bottom: 14px; }
#slide-simulation .h-kpi-label { font-size: 24px; margin-top: 4px; }
#slide-simulation .h-points { align-content: start; }
#slide-simulation .h-point { padding: 11px 0 11px; }
#slide-simulation .hv-point-text strong { font-weight: 700; }
#slide-simulation .sim-retenir { margin: 0 0 4px; font: 700 22px/1.2 var(--font-text); letter-spacing: .02em; color: #fff; }
#slide-simulation .h-source { left: 273px; top: 1010px; width: 1539px; font-size: 20px; line-height: 1.3; }

/* ── Graphique ───────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
#slide-simulation .chart-zone > svg { overflow: visible; }
#slide-simulation .hit { pointer-events: all; fill: transparent; outline: none; cursor: pointer; }
#slide-simulation .hit.is-badge { cursor: help; }
#slide-simulation .hit:focus-visible { stroke: var(--olive); stroke-width: 4; fill: rgba(100, 139, 51, .08); }
#slide-simulation .col { transition: opacity .22s ease; }
#slide-simulation .chart-zone.has-focus .col:not(.is-focus) { opacity: .42; }
#slide-simulation .bar-rect { transition: stroke-width .2s ease; }
#slide-simulation .col.is-focus .bar-rect { stroke-width: 5; }
#slide-simulation .col.is-focus .bar-rect.is-solid { filter: brightness(1.12); }
#slide-simulation .ghost { opacity: 0; transition: opacity .25s ease; pointer-events: none; }
#slide-simulation .ghost.is-on { opacity: 1; }
#slide-simulation .atay-tip div { margin-top: 3px; }
#slide-simulation .atay-tip .tr { color: var(--accent); font-weight: 700; }
#slide-simulation .atay-tip .note { margin-top: 6px; padding-top: 6px; border-top: 1px solid var(--grid); font-size: 22px; color: var(--text-soft); max-width: 500px; }

/* ── Bandeau du curseur « Et si le cours du sucre valait… ? » (étape 2) ─────────────────────────────────────────────────────── */
#slide-simulation .sim-strip { position: absolute; left: ${CARD.pad}px; right: ${CARD.pad}px; bottom: 14px; height: ${STRIP_H}px; box-sizing: border-box;
  padding-top: 10px; border-top: 2px solid var(--grid, #DEDACB); display: flex; flex-direction: column; justify-content: space-between; visibility: hidden; opacity: 0; }
#slide-simulation .sim-head { display: flex; align-items: baseline; gap: 14px; font: 500 22px/1.25 var(--font-text); color: var(--ink, #171717); white-space: nowrap; }
#slide-simulation .sim-flag { margin-left: auto; font-weight: 700; color: var(--accent); }
#slide-simulation .sim-body { display: grid; grid-template-columns: 1fr 318px; column-gap: 28px; align-items: center; }
#slide-simulation .sim-rail { position: relative; height: 58px; }
#slide-simulation .sim-range { --fill: 50%; display: block; width: 100%; height: 34px; margin: 0; padding: 0; background: transparent; cursor: pointer;
  -webkit-appearance: none; appearance: none; }
#slide-simulation .sim-range::-webkit-slider-runnable-track { height: 10px; border-radius: 5px;
  background: linear-gradient(to right, var(--olive) 0 var(--fill), #DEDACB var(--fill) 100%); }
#slide-simulation .sim-range::-moz-range-track { height: 10px; border-radius: 5px; background: #DEDACB; }
#slide-simulation .sim-range::-moz-range-progress { height: 10px; border-radius: 5px; background: var(--olive); }
#slide-simulation .sim-range::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 32px; height: 32px; margin-top: -11px; border-radius: 50%;
  background: var(--olive); border: 4px solid #fff; box-shadow: 0 2px 8px rgba(5, 40, 20, .4); transition: transform .2s var(--ease-spring, ease); }
#slide-simulation .sim-range::-moz-range-thumb { width: 24px; height: 24px; border-radius: 50%; background: var(--olive); border: 4px solid #fff; box-shadow: 0 2px 8px rgba(5, 40, 20, .4); }
#slide-simulation .sim-range:hover::-webkit-slider-thumb, #slide-simulation .sim-range:active::-webkit-slider-thumb { transform: scale(1.15); }
#slide-simulation .sim-range:focus-visible { outline: 3px solid var(--olive); outline-offset: 6px; border-radius: 8px; }
#slide-simulation .sim-strip:not(.is-touched) .sim-range::-webkit-slider-thumb { animation: sim-halo 2.2s ease-in-out infinite; }
@keyframes sim-halo { 0%, 100% { box-shadow: 0 2px 8px rgba(5, 40, 20, .4), 0 0 0 0 rgba(100, 139, 51, .5); } 55% { box-shadow: 0 2px 8px rgba(5, 40, 20, .4), 0 0 0 11px rgba(100, 139, 51, 0); } }
#slide-simulation .sim-marks { position: absolute; left: 0; right: 0; top: 36px; height: 22px; pointer-events: none; }
#slide-simulation .sim-mark { position: absolute; top: 0; left: calc(16px + (100% - 32px) * var(--f)); translate: -50% 0; font: 400 22px/1 var(--font-text); font-style: normal;
  color: var(--text-soft, #5E5B52); font-variant-numeric: tabular-nums; white-space: nowrap; transition: color .2s ease; }
#slide-simulation .sim-mark.is-hidden { opacity: 0; }
#slide-simulation .sim-cur { position: absolute; top: 0; left: clamp(52px, calc(16px + (100% - 32px) * var(--f)), calc(100% - 52px)); translate: -50% 0; opacity: 0;
  font: 700 22px/1 var(--font-text); color: var(--deep); font-variant-numeric: tabular-nums; white-space: nowrap; pointer-events: none; transition: opacity .2s ease; }
#slide-simulation .sim-strip.is-touched .sim-cur { opacity: 1; }
#slide-simulation .sim-out { min-height: 62px; display: flex; flex-direction: column; justify-content: center; font: 400 22px/1.25 var(--font-text); color: var(--text-soft, #5E5B52); }
#slide-simulation .sim-total { font: 700 34px/1.1 var(--font-text); color: var(--deep); font-variant-numeric: tabular-nums; }
#slide-simulation .sim-detail { font-variant-numeric: tabular-nums; }
#slide-simulation .sim-hint { font-weight: 500; }
@media (prefers-reduced-motion: reduce) { #slide-simulation .sim-range::-webkit-slider-thumb { animation: none !important; } }
`,
    create(ctx) {
      const { d3, kit, charts } = ctx, C = charts.colors, K = ATAY.cafeKg, E = K.E, seg = K.seg, H = ATAY.shared.harvest;
      const D = ctx.data.simulation, T = D.meta.texts, NB = kit.NBSP, root = ctx.root;
      const fr = kit.fr;

      /* ═══ 0. Modèle de calcul : EXACTEMENT les hypothèses documentées de resultats.json (spec §3), pleine précision ═══════════ */
      const AS = D.assumptions;
      const mean = xs => xs.reduce((u, v) => u + v, 0) / xs.length;
      const POP = AS.population_2030.value;
      const KG_SUGAR = mean(AS.sugar_kg_per_capita.by_year.map(x => x.kg));                                  // moyenne 2023–2025
      const KG_TEA = mean(AS.tea_kg_per_capita.by_year.map(x => x.kg));
      const RATIO = mean(AS.import_price_ratio.by_year.map(x => x.ratio));                                    // moyenne 2020–2025
      const TEA_UNIT = AS.tea_unit_value_usd_kg.by_year.reduce((u, x) => u + x.value_usd, 0) /
        (AS.tea_unit_value_usd_kg.by_year.reduce((u, x) => u + x.quantity_t, 0) * 1000);                      // Σ valeur ÷ Σ poids (USD/kg)
      const TEA_USD = POP * KG_TEA * TEA_UNIT;
      /** Facture 2030 (USD, pleine précision) pour un cours mondial du sucre (USD/kg). */
      const bill = priceKg => { const sugar = POP * KG_SUGAR * priceKg * RATIO; return { sugar, tea: TEA_USD, total: sugar + TEA_USD }; };

      const bars = D.bars;                                                                                    // observed, low, central, high (de gauche à droite)
      const scen = bars.filter(b => b.kind === 'scenario');                                                   // low, central, high
      const PRICE_EXACT = scen.map(b => b.world_price_exact_usd_kg);
      const SNAP_U = scen.map(b => Math.round(b.world_price_exact_usd_kg * 1000));                            // 276 · 365 · 516 (USD/t)
      const U_MIN = SNAP_U[0], U_MAX = SNAP_U[2];
      const priceOf = u => { const k = SNAP_U.indexOf(u); return k >= 0 ? PRICE_EXACT[k] : u / 1000; };     // aux trois scénarios : cours exact (donc au centime)
      const isInt = v => Math.abs(v - Math.round(v)) < 1e-9;
      const nbBar = b => ({ value: b.value, label: b.value_label.replace(' M USD', NB + 'M' + NB + 'USD') });

      /* ═══ 1. HTML : recette R1 du kit + sous-titre ; le panneau n'entre qu'à l'étape 2 ═════════════════════════════════════════ */
      const title = kit.esc(D.meta.title).replace('de 239 à 424 M USD', 'de' + NB + '239' + NB + 'à' + NB + '424' + NB + 'M' + NB + 'USD');   // « 239 à 424 M USD » reste d'un bloc
      const glue = t => t.replace(/(\d) à (\d)/g, '$1' + NB + 'à' + NB + '$2').replace(/(\d) (USD\/t|M USD)/g, '$1' + NB + '$2');   // « 276 à 516 USD/t » ne se coupe pas
      const pt = T.points.map(p => ({ text: '<strong>' + kit.esc(p.lead) + '</strong> ' + glue(kit.esc(p.text)) }));
      const kpiNum = D.sensitivity.musd;                                                                       // 28 (valeur du KPI « +28 M »)
      root.innerHTML = H.r1({
        id: 'simulation',
        title,
        chart: { label: 'Facture thé + sucre : ' + bars[0].value_label + ' observés en ' + bars[0].year + ' ; simulation 2030 : ' + bars[1].value_label + ' au cours bas (niveau ' + bars[1].price_year +
          '), ' + fr(bars[2].value) + ' au cours central, ' + fr(bars[3].value) + ' au cours haut (niveau ' + bars[3].price_year + '). Simulation, pas une prévision.' },
        kpi: { value: kpiNum, prefix: '+', suffix: NB + 'M', label: kit.esc(T.kpi.label), from: 2 },
        points: pt.map(p => Object.assign(p, { from: 2 })),
        source: kit.esc(T.source)
      });
      const scene = root.querySelector('.h-scene');
      scene.insertAdjacentHTML('beforeend', `<p class="sim-sub" data-anim="fade" data-delay="1100" data-dur="800">${kit.esc(T.subtitle)}</p>`);
      // Le panneau n'existe qu'à partir de l'étape 2 : il entre APRÈS le resserrement de la carte (retards propres, relatifs au début de l'étape).
      const panel = root.querySelector('.h-panel');
      panel.dataset.from = '2'; panel.dataset.delay = '420'; panel.dataset.dur = '900';
      root.querySelector('.h-kpi').dataset.delay = '900';
      root.querySelector('.h-kpi-label').dataset.delay = '1100';
      root.querySelectorAll('.h-point').forEach((p, i) => { p.dataset.delay = String(1250 + i * 170); p.querySelector('.h-point-num').dataset.delay = String(1370 + i * 170); });
      const pointsBox = root.querySelector('.h-points');
      pointsBox.insertAdjacentHTML('beforebegin', `<p class="sim-retenir" data-anim="fade" data-from="2" data-delay="1150">Ce qu’il faut retenir</p>`);
      H.activate(root, ctx);

      const card = root.querySelector('.h-chart'), zone = H.chartZone(root);
      const SID = 'simulation';

      /* ═══ 2. Graphique SVG ════════════════════════════════════════════════════════════════════════════════════════════════════ */
      const c = charts.svg(zone, { w: ZONE_W[0], h: ZONE_H, margin: M, label: root.querySelector('.h-chart').getAttribute('aria-label') });
      c.svg.attr('preserveAspectRatio', 'xMinYMin meet');
      const defs = c.defs;
      // Trois motifs hachurés « / » (un par barre : ancrés sur la barre, ils ne « glissent » pas quand la carte se resserre).
      const hatchOf = (i, color) => charts.hatch(defs, SID + '-hatch-' + i, color, { bg: C.beige, size: 10, width: 5, angle: 45 });
      const fills = scen.map((b, i) => hatchOf(i, b.style.stroke));
      const patterns = scen.map((b, i) => defs.select('#' + SID + '-hatch-' + i));

      const gGrid = c.g.append('g').attr('class', 'frame-grid').attr('aria-hidden', 'true');
      const gAxis = c.g.append('g').attr('class', 'frame-axis');
      const gBars = c.g.append('g').attr('class', 'cols');
      const gGhost = c.g.append('g').attr('class', 'ghost').attr('aria-hidden', 'true');
      const gBadge = c.g.append('g').attr('class', 'badge');
      const gHits = c.g.append('g').attr('class', 'hits');
      const ticks = D.meta.axes.y.ticks;

      const gridLines = ticks.filter(v => v > 0).map(v => gGrid.append('line').attr('class', 'grid-line').attr('data-value', v).attr('stroke', C.grid).attr('stroke-width', 2));
      const axisLeft = gAxis.append('line').attr('class', 'axis-line').attr('stroke', C.axis).attr('stroke-width', 2.4).attr('stroke-linecap', 'square');
      const axisBottom = gAxis.append('line').attr('class', 'axis-line').attr('stroke', C.axis).attr('stroke-width', 2.4).attr('stroke-linecap', 'square');
      const yTick = ticks.map(v => K.text(gAxis.append('text').attr('class', 'y-tick').attr('data-value', v).attr('dy', '.35em').text(fr(v)), { size: FS.tick, color: C.text, anchor: 'end' }));
      const yTitle = K.text(gAxis.append('text').attr('class', 'y-title').attr('transform', 'rotate(-90)').text(D.meta.axes.y.label), { size: FS.axis, weight: 400, color: C.text, anchor: 'middle' });

      // Colonnes : barre + étiquette de valeur + libellé d'axe sur deux lignes + décomposition sucre / thé (barre épinglée).
      const cols = bars.map((b, i) => {
        const g = gBars.append('g').attr('class', 'col').attr('data-scenario', b.kind === 'observed' ? 'observed' : b.scenario).attr('data-value', b.value).attr('data-exact', b.exact.total);
        const rect = g.append('rect').attr('class', 'bar-rect' + (b.kind === 'observed' ? ' is-solid' : ' is-hatched'))
          .attr('fill', b.kind === 'observed' ? b.style.fill : fills[i - 1]).attr('data-value', b.value).attr('data-scenario', b.kind === 'observed' ? 'observed' : b.scenario);
        if (b.style.stroke) rect.attr('stroke', b.style.stroke).attr('stroke-width', 3.4).attr('stroke-linejoin', 'miter');
        const val = K.text(g.append('text').attr('class', 'bar-value').attr('data-label', b.value_label).attr('stroke', '#fff').attr('stroke-width', 6).attr('stroke-linejoin', 'round').style('paint-order', 'stroke'),
          { size: FS.value, weight: 700, color: b.style.value_color, anchor: 'middle' });
        const tick = K.text(g.append('text').attr('class', 'x-tick').attr('data-scenario', b.kind === 'observed' ? 'observed' : b.scenario), { size: FS.xlab, color: C.text, anchor: 'middle' });
        b.tick_lines.forEach(t => tick.append('tspan').attr('class', 'x-line').text(t));
        const split = g.append('g').attr('class', 'split').style('display', 'none');
        const splitLine = split.append('line').attr('stroke', '#fff').attr('stroke-width', 4);
        const mk = txt => K.text(split.append('text').attr('stroke', '#fff').attr('stroke-width', 6).attr('stroke-linejoin', 'round').style('paint-order', 'stroke').text(txt),
          { size: FS.pin, weight: 700, color: C.ink, anchor: 'middle' });
        const dec = v => fr(v, isInt(v) ? 0 : 1);
        const sSugar = mk('sucre' + NB + dec(b.sugar_musd)), sTea = mk('thé' + NB + dec(b.tea_musd));
        return { b, g, rect, val, tick, split, splitLine, sSugar, sTea, hit: null, el: g.node() };
      });

      // Mention « SIMULATION — pas une prévision » : texte orange gras ; devient un bandeau à l'étape 2.
      const badgeBg = gBadge.append('rect').attr('class', 'badge-bg').attr('rx', 10).attr('fill', C.accentLight).attr('fill-opacity', 0).attr('stroke', C.accent).attr('stroke-width', 2.5).attr('stroke-dasharray', '9 6').attr('stroke-opacity', 0);
      const badgeTxt = K.text(gBadge.append('text').attr('class', 'badge-text').attr('x', 14).attr('y', 27).text(D.meta.badge), { size: FS.badge, weight: 700, color: C.accent });
      const TITLE_HALF = (yTitle.node().getComputedTextLength() || 460) / 2;           // demi-longueur du libellé de l'axe y (pivoté)
      const BADGE_W = (badgeTxt.node().getComputedTextLength() || 400) + 28;
      badgeBg.attr('x', 0).attr('y', 0).attr('width', BADGE_W).attr('height', 40);
      const badgeHit = gHits.append('rect').attr('class', 'hit is-badge').attr('x', 0).attr('y', 0).attr('width', BADGE_W).attr('height', 40)
        .attr('role', 'img').attr('tabindex', 0).attr('aria-label', D.meta.badge + '. ' + AS.text);

      // Ligne fantôme (étape 2, curseur) : niveau de la facture 2030 recalculée + étiquette sur l'axe.
      const ghostLine = gGhost.append('line').attr('stroke', C.deep).attr('stroke-width', 3.5).attr('stroke-dasharray', '3 9').attr('stroke-linecap', 'round');
      const ghostTagBg = gGhost.append('rect').attr('rx', 9).attr('fill', C.deep).attr('width', 58).attr('height', 32).attr('x', -68).attr('y', -16);
      const ghostTagTxt = K.text(gGhost.append('text').attr('class', 'ghost-tag').attr('x', -39).attr('dy', '.35em'), { size: 22, weight: 700, color: '#fff', anchor: 'middle' });

      cols.forEach(col => {
        col.hit = gHits.append('rect').attr('class', 'hit col-hit').attr('data-scenario', col.b.kind === 'observed' ? 'observed' : col.b.scenario).attr('data-value', col.b.value)
          .attr('role', 'button').attr('tabindex', 0).attr('aria-pressed', 'false');
      });

      badgeHit.raise();                                            // la mention reste survolable (les zones de colonne couvrent toute la hauteur)

      /* ═══ 3. État dessiné et fonction draw() : TOUT le dessin est une fonction pure de S ════════════════════════════════════ */
      const S = { frame: 0, obs: 0, sc: [0, 0, 0], lay: 0, explore: null };
      let hover = null, pinned = null;
      const stripRef = { el: null };                                // bandeau du curseur (créé plus bas) ; draw() le pilote quand il existe

      function layout() {
        const e = E.inOut(S.lay);
        const W = kit.lerp(ZONE_W[0], ZONE_W[1], e), Hh = kit.lerp(CHART_H[0], CHART_H[1], e);
        const iw = W - M.left - M.right, ih = Hh - M.top - M.bottom;
        const ux = iw / (D.meta.axes.x.domain[1] - D.meta.axes.x.domain[0]);           // 1 unité d'abscisse en px
        const sy = ih / AXIS_MAX;                                                       // 1 M USD en px
        return { e, W, Hh, iw, ih, ux, sy, bw: D.meta.axes.x.bar_width * ux, xc: k => (k - D.meta.axes.x.domain[0]) * ux, y: v => ih - v * sy };
      }

      function draw() {
        const L = layout(), { W, Hh, iw, ih, sy, ux, bw, xc, y } = L;
        card.style.width = (W + 2 * CARD.pad) + 'px';
        c.svg.attr('viewBox', '0 0 ' + W + ' ' + Hh).attr('width', W).attr('height', Hh).style('width', W + 'px').style('height', Hh + 'px');

        // cadre : grille qui se trace de gauche à droite, axes, graduations, libellé d'axe
        const f = S.frame, fe = E.out(f);
        gridLines.forEach((ln, i) => ln.attr('x1', 0).attr('x2', iw * E.out(seg(f, i * 0.08, 0.6))).attr('y1', y(ticks.filter(v => v > 0)[i])).attr('y2', y(ticks.filter(v => v > 0)[i])));
        axisLeft.attr('x1', 0).attr('x2', 0).attr('y1', ih).attr('y2', ih - ih * fe).style('opacity', f > 0 ? 1 : 0);
        axisBottom.attr('x1', 0).attr('x2', iw * fe).attr('y1', ih).attr('y2', ih).style('opacity', f > 0 ? 1 : 0);
        yTick.forEach((t, i) => t.attr('x', -14).attr('y', y(ticks[i])).style('opacity', seg(f, 0.15 + i * 0.06, 0.45)));
        const cyPlot = kit.clamp(ih / 2, TITLE_HALF - M.top, Hh - M.top - TITLE_HALF);                         // centre du libellé : il tient toujours dans le graphique
        yTitle.attr('x', -cyPlot).attr('y', -(M.left - 22)).style('opacity', seg(f, 0.2, 0.5));

        // barres
        cols.forEach((col, i) => {
          const b = col.b, p = i === 0 ? S.obs : S.sc[i - 1], hp = E.out(p), cx = xc(i), x0 = cx - bw / 2;
          const h = b.value * sy * hp, top = ih - h;
          col.rect.attr('x', x0).attr('width', bw).attr('y', top).attr('height', h).style('visibility', p > 0 ? 'inherit' : 'hidden');
          col.val.attr('x', cx).attr('y', top - LABEL_GAP * sy).style('opacity', K.clamp01(p * 4))
            .text(p >= 1 ? nbBar(b).label : fr(b.value * hp, 0) + NB + 'M' + NB + 'USD');
          col.tick.attr('x', cx).attr('y', ih + 34).style('opacity', K.clamp01(p * 3));
          col.tick.selectAll('tspan').attr('x', cx).attr('dy', (d, j) => (j === 0 ? 0 : 29));
          if (i > 0) patterns[i - 1].attr('patternTransform', 'translate(' + x0 + ' ' + ih + ') rotate(45)');
          // décomposition (barre épinglée) : trait à la hauteur du thé, étiquettes dans la barre
          const on = pinned === i && p >= 1;
          col.split.style('display', on ? null : 'none');
          if (on) {
            const yTea = ih - b.exact.tea * sy;
            col.splitLine.attr('x1', x0 + 3).attr('x2', x0 + bw - 3).attr('y1', yTea).attr('y2', yTea);
            col.sSugar.attr('x', cx).attr('y', (top + yTea) / 2).attr('dy', '.35em').attr('fill', i === 0 ? '#fff' : C.ink).attr('stroke', i === 0 ? C.tea : '#fff');
            col.sTea.attr('x', cx).attr('y', yTea + b.exact.tea * sy / 2).attr('dy', '.35em').attr('fill', i === 0 ? '#fff' : C.ink).attr('stroke', i === 0 ? C.tea : '#fff');
          }
          col.hit.attr('x', cx - ux * 0.5).attr('width', ux).attr('y', 0).attr('height', ih + 72).style('visibility', p > 0 ? 'inherit' : 'hidden');
        });

        // mention → bandeau (étape 2)
        const band = seg(S.lay, 0.45, 0.55);
        badgeBg.attr('fill-opacity', 0.55 * band).attr('stroke-opacity', band);
        gBadge.attr('transform', 'translate(8 2)');
        badgeHit.attr('transform', 'translate(8 2)');

        // ligne fantôme du curseur
        const ex = S.explore;
        gGhost.classed('is-on', !!ex && S.lay >= 1);
        if (ex) {
          const gy = y(Math.min(ex.total / 1e6, AXIS_MAX));
          ghostLine.attr('x1', 0).attr('x2', iw).attr('y1', gy).attr('y2', gy);
          ghostTagBg.attr('y', gy - 16); ghostTagTxt.attr('y', gy).text(fr(ex.total / 1e6, 0));
        }

        // barre mise en évidence : survolée, épinglée ou alignée par le curseur
        const snapped = ex && ex.snap !== null ? ex.snap + 1 : null;
        const on = new Set([hover, pinned, snapped].filter(v => v !== null));
        zone.classList.toggle('has-focus', on.size > 0);
        cols.forEach((col, i) => { col.g.classed('is-focus', on.has(i)); col.hit.attr('aria-pressed', String(pinned === i)); });

        // bandeau du curseur : apparaît pendant la 2e moitié du resserrement
        const st = stripRef.el;
        if (st) {
          const q = E.out(seg(S.lay, 0.5, 0.5));
          st.style.opacity = String(q);
          st.style.translate = '0 ' + ((1 - q) * 22).toFixed(1) + 'px';
          st.style.visibility = q > 0.001 ? 'inherit' : 'hidden';
        }
      }

      /* ═══ 4. Bandeau du curseur ══════════════════════════════════════════════════════════════════════════════════════════════ */
      const Q_TEXT = 'Et si le cours du sucre valait…' + NB + '?';
      zone.parentElement.insertAdjacentHTML('beforeend',
        `<div class="sim-strip" data-no-nav>` +
          `<div class="sim-head"><label class="sim-q" for="sim-range-${SID}">${Q_TEXT}</label><span class="sim-flag">exploration — simulation, pas une prévision</span></div>` +
          `<div class="sim-body"><div class="sim-rail">` +
            `<input id="sim-range-${SID}" class="sim-range" type="range" min="${U_MIN}" max="${U_MAX}" step="1" value="${SNAP_U[1]}" aria-label="Cours mondial du sucre, en dollars par tonne, de ${U_MIN} à ${U_MAX}" aria-describedby="sim-out-${SID}">` +
            `<div class="sim-marks" aria-hidden="true">${SNAP_U.map((u, i) => `<i class="sim-mark" data-scenario="${scen[i].scenario}" data-u="${u}" style="--f:${((u - U_MIN) / (U_MAX - U_MIN)).toFixed(4)}">${u}</i>`).join('')}<i class="sim-cur"></i></div></div>` +
          `<div class="sim-out" id="sim-out-${SID}" aria-live="polite"><span class="sim-total"></span><span class="sim-detail"></span></div></div>` +
        `</div>`);
      const st = card.querySelector('.sim-strip'), range = st.querySelector('.sim-range'), cur = st.querySelector('.sim-cur'), rail = st.querySelector('.sim-rail');
      const totalEl = st.querySelector('.sim-total'), detailEl = st.querySelector('.sim-detail'), marks = Array.from(st.querySelectorAll('.sim-mark'));
      stripRef.el = st;
      const USDT = NB + 'USD/t';

      /** Explore le cours u (USD/t entier) ; u = null → état de repos (aucune ligne fantôme, texte d'invitation). */
      function setExplore(u, announce) {
        if (u === null) {
          S.explore = null;
          st.classList.remove('is-touched');
          totalEl.textContent = ''; detailEl.innerHTML = '<span class="sim-hint">Faites glisser le curseur : la facture 2030 se recalcule.</span>';
          range.value = SNAP_U[1]; range.style.setProperty('--fill', ((SNAP_U[1] - U_MIN) / (U_MAX - U_MIN) * 100).toFixed(2) + '%');
          marks.forEach(m => m.classList.remove('is-hidden'));
          range.setAttribute('aria-valuetext', 'Cours du sucre : ' + SNAP_U[1] + ' dollars par tonne');
          draw(); return;
        }
        const k = SNAP_U.indexOf(u), r = bill(priceOf(u));
        S.explore = { u, price: priceOf(u), sugar: r.sugar, tea: r.tea, total: r.total, snap: k >= 0 ? k : null };
        st.classList.add('is-touched');
        range.value = u; range.style.setProperty('--fill', ((u - U_MIN) / (U_MAX - U_MIN) * 100).toFixed(2) + '%');
        // trois scénarios : libellés officiels (entiers, « 212 + 27 = 239 ») ; entre les deux : une décimale
        const official = k >= 0 ? scen[k] : null;
        const sug = official ? fr(official.sugar_musd, 0) : fr(r.sugar / 1e6, 1), tea = official ? fr(official.tea_musd, 0) : fr(r.tea / 1e6, 1);
        const f = (u - U_MIN) / (U_MAX - U_MIN);
        cur.style.setProperty('--f', f.toFixed(4)); cur.textContent = fr(u) + USDT;
        // le repère fixe voisin du curseur mobile s'efface (pas de chevauchement)
        const rw = rail.offsetWidth || 560;
        marks.forEach(m => m.classList.toggle('is-hidden', Math.abs(parseFloat(m.style.getPropertyValue('--f')) - f) * (rw - 32) < 72));
        totalEl.textContent = (official ? official.value_label : fr(r.total / 1e6, 0) + ' M USD').replace(/ /g, NB);
        detailEl.textContent = 'sucre' + NB + sug + ' + thé' + NB + tea;
        const txt = 'Cours du sucre : ' + fr(u) + ' dollars par tonne ; facture 2030 : ' + fr(r.total / 1e6, 0) + ' millions de dollars';
        range.setAttribute('aria-valuetext', txt);
        draw();
        if (announce) ctx.announce(txt);
      }

      // Souris / doigt : le curseur s'aimante sur les trois scénarios ; clavier : pas de 1 USD/t sans aimant (pour pouvoir traverser 365).
      const MAGNET = 4;
      let dragging = false;
      range.addEventListener('pointerdown', () => { dragging = true; });
      const endDrag = e => { if (!dragging) return; dragging = false; if (e && e.pointerType && e.pointerType !== 'mouse') return; range.blur(); };   // la souris rend le clavier aux flèches de navigation
      range.addEventListener('pointerup', endDrag);
      range.addEventListener('pointercancel', () => { dragging = false; });
      range.addEventListener('input', () => {
        let u = Math.round(+range.value);
        if (dragging) { const near = SNAP_U.find(s => Math.abs(u - s) <= MAGNET); if (near !== undefined) u = near; }
        setExplore(u, false);
      });
      range.addEventListener('change', () => ctx.announce(range.getAttribute('aria-valuetext')));
      range.addEventListener('keydown', e => {
        if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); setExplore(null); }
        else if (e.key === 'Home') { e.preventDefault(); setExplore(U_MIN, true); }
        else if (e.key === 'End') { e.preventDefault(); setExplore(U_MAX, true); }
      });

      /* ═══ 5. Info-bulles, mise en évidence, épinglage, clavier ═══════════════════════════════════════════════════════════════ */
      const tip = ctx.tooltip;
      const dec1 = v => fr(v, isInt(v) ? 0 : 1);
      function tipBar(i) {
        const b = bars[i];
        if (b.kind === 'observed')
          return '<b>' + kit.esc(b.tick_lines.join(' ')) + '</b><div>Sucre ' + dec1(b.sugar_musd) + ' + thé ' + dec1(b.tea_musd) + ' = <b>' + fr(b.exact.total, 1) + NB + 'M' + NB + 'USD</b></div>' +
            '<div class="note">Valeurs douanières déclarées (UN Comtrade) : ce n’est pas un scénario.</div>';
        const rule = b.price_year ? 'niveau ' + b.price_year : 'moyenne ' + AS.world_price_window[0] + '–' + AS.world_price_window[1];
        const pe = b.world_price_exact_usd_kg;
        return '<b>' + kit.esc(b.tick_lines.join(' ')) + '</b><div>Cours mondial du sucre : ' + fr(b.world_price_usd_t) + NB + 'USD/t (' + rule + ')</div>' +
          '<div>Sucre ' + fr(b.sugar_musd) + ' + thé ' + fr(b.tea_musd) + ' = <b>' + fr(b.value) + NB + 'M' + NB + 'USD</b></div>' +
          '<div class="note">' + fr(POP) + ' hab. × ' + fr(KG_SUGAR, 2) + NB + 'kg × ' + fr(pe, 4) + NB + 'USD/kg × ' + fr(RATIO, 3) + ' ≈ ' + fr(b.exact.sugar, 1) + NB + 'M' + NB + 'USD de sucre</div>' +
          '<div class="tr">SIMULATION — pas une prévision</div>';
      }
      const tipBadge = '<b>Hypothèses</b><div>' + kit.esc(AS.text) + '</div>';
      cols.forEach((col, i) => col.hit.attr('aria-label', bars[i].tick_lines.join(' ') + ' : ' + bars[i].value_label + (bars[i].kind === 'observed' ? ', observé' : ', simulation, pas une prévision')));

      function pin(i) { pinned = pinned === i ? null : i; draw(); ctx.announce(pinned === null ? 'Décomposition masquée' : bars[i].tick_lines.join(' ') + ' : sucre ' + dec1(bars[i].sugar_musd) + ', thé ' + dec1(bars[i].tea_musd)); }
      const hitSel = d3.selectAll(cols.map(col => col.hit.node())).data(cols.map((col, i) => i));
      hitSel.on('pointerenter', (e, i) => { hover = i; draw(); const p = kit.stagePoint(e); tip.show(tipBar(i), p.x, p.y); })
        .on('pointermove', e => { const p = kit.stagePoint(e); tip.move(p.x, p.y); })
        .on('pointerleave', () => { hover = null; draw(); tip.hide(); })
        .on('focus', (e, i) => { hover = i; draw(); const q = kit.stageCenter(e.currentTarget); tip.show(tipBar(i), q.x, q.y - 40); })
        .on('blur', () => { hover = null; draw(); tip.hide(); })
        .on('click', (e, i) => pin(i))
        .on('keydown', (e, i) => {
          const k = e.key;
          if (k === 'Enter' || k === ' ') { e.preventDefault(); e.stopPropagation(); pin(i); }
          else if (k === 'Escape' && (pinned !== null || hover !== null)) { e.preventDefault(); e.stopPropagation(); pinned = null; hover = null; draw(); tip.hide(); }
          else if ((k === 'ArrowRight' || k === 'ArrowLeft') && e.currentTarget.matches(':focus-visible')) {      // clavier seulement : un clic de souris ne détourne pas ← →
            const list = cols.map(col => col.hit.node()).filter(h => getComputedStyle(h).visibility !== 'hidden');
            const next = list[list.indexOf(e.currentTarget) + (k === 'ArrowRight' ? 1 : -1)];
            e.preventDefault(); e.stopPropagation(); if (next) next.focus();
          }
        });
      badgeHit.on('pointerenter', e => { const p = kit.stagePoint(e); tip.show(tipBadge, p.x, p.y); })
        .on('pointermove', e => { const p = kit.stagePoint(e); tip.move(p.x, p.y); }).on('pointerleave blur', () => tip.hide())
        .on('focus', e => { const q = kit.stageCenter(e.currentTarget); tip.show(tipBadge, q.x, q.y + 30); });

      // KPI « +28 M » : survol = explication ; clic = le curseur se place à +10 % du cours central.
      const kpi = root.querySelector('.h-kpi');
      const uPlus = Math.round(PRICE_EXACT[1] * (1 + D.sensitivity.pct / 100) * 1000);
      const tipKpi = '<b>' + kit.esc(T.kpi.value) + NB + 'USD par an</b><div>+' + D.sensitivity.pct + NB + '% sur le cours central (' + fr(SNAP_U[1]) + ' → ≈' + NB + fr(uPlus) + USDT + ') : +' +
        fr(D.sensitivity.exact, 1) + NB + 'M' + NB + 'USD par an sur le sucre.</div><div class="note">Cliquer : placer le curseur à ce cours.</div>';
      kpi.setAttribute('tabindex', '0'); kpi.setAttribute('role', 'button'); kpi.setAttribute('aria-label', T.kpi.value + ' ' + T.kpi.label + ' — placer le curseur à ce cours');
      kpi.addEventListener('pointerenter', e => { const p = kit.stagePoint(e); tip.show(tipKpi, p.x, p.y); });
      kpi.addEventListener('pointermove', e => { const p = kit.stagePoint(e); tip.move(p.x, p.y); });
      kpi.addEventListener('pointerleave', () => tip.hide());
      const kpiGo = () => { if (ctx.step >= 2) setExplore(uPlus, true); };
      kpi.addEventListener('click', kpiGo);
      kpi.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); kpiGo(); } });

      /* ═══ 6. Chorégraphies ═══════════════════════════════════════════════════════════════════════════════════════════════════ */
      const DUR_SC = 2 * 170 + 760;                                                // trois barres, 170 ms d'écart, 760 ms chacune
      const parts = {
        frame: K.reveal(ctx, v => { S.frame = v; draw(); }, 800),
        obs: K.reveal(ctx, v => { S.obs = v; draw(); }, 950),
        scen: K.reveal(ctx, v => { const t = v * DUR_SC; S.sc = [seg(t, 0, 760), seg(t, 170, 760), seg(t, 340, 760)]; draw(); }, DUR_SC),
        lay: K.reveal(ctx, v => { S.lay = v; draw(); }, 900)
      };
      const all = Object.keys(parts).map(k => parts[k]);
      const ENTRY_DELAY = 1000;                                                    // le titre et la carte entrent d'abord

      // Éléments du panneau : invisibles (et donc hors de l'ordre de tabulation) avant l'étape 2.
      const panelFocus = [kpi].concat(Array.from(root.querySelectorAll('.h-point')));
      function render(i, animate, d) {
        panelFocus.forEach(el => el.setAttribute('tabindex', i >= 2 ? '0' : '-1'));
        parts.frame.set(true, animate, d);
        parts.obs.set(true, animate, d + 350);
        parts.scen.set(i >= 1, animate, 0);
        parts.lay.set(i >= 2, animate, i >= 2 && parts.scen.p < 1 ? 700 : 0);
        if (i < 2) { if (S.explore) setExplore(null); }
      }
      function clearUi() { hover = null; pinned = null; tip.hide(); setExplore(null); }
      setExplore(null);
      parts.frame.final(); parts.obs.final(); parts.scen.final(); parts.lay.final();        // état par défaut = état final (enter() repart de l'état caché)

      return {
        enter(opts) {
          all.forEach(p => p.reset());
          clearUi();
          render(0, opts.animate !== false && !opts.instant, ENTRY_DELAY);
        },
        step(i, opts) { render(i, opts.animate !== false && !opts.instant, 0); },
        leave() { all.forEach(p => p.finish()); tip.hide(); },
        final() { all.forEach(p => p.final()); clearUi(); },
        destroy() { all.forEach(p => p.cancel()); tip.hide(); },
        // pour les tests : le modèle de calcul exact et l'état de l'exploration
        sim: { bill, priceOf, SNAP_U, U_MIN, U_MAX, setExplore, state: () => S }
      };
    }
  });
})();
