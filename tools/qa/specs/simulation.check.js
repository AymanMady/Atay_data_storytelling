#!/usr/bin/env node
/* Spec de fidélité de la slide « simulation » : node tools/qa/specs/simulation.check.js   (code de sortie 1 si un test échoue)
   Vérifie dans le DOM, contre data/simulation.js et tools/reference/chart_specs/simulation.md (§10) :
   titre exact · 4 barres (352 · 239 · 308 · 424, ordre, proportions, positions linéaires à zéro) · étiquettes (texte, gras, couleurs) · styles (plein / hachuré,
   contours olive-olive-orange, fond beige) · graduations x (2 lignes) et y (0 … 400) · mention « SIMULATION — pas une prévision » · RECALCUL des trois scénarios
   à partir des seuls paramètres du fichier (au centime) et du curseur (aimant : 239 · 308 · 424 exacts) · KPI « +28 M » et points 01-03 · états 0 / 1 / 2 ·
   info-bulles · mise en évidence · épinglage · clavier · aller-retour d'étapes pixel pour pixel · ?print · mouvement réduit · 1280×720 et 2560×1440 · predict · console propre. */
const { deck, loadData, suite, hoverTip, diffCount } = require('./_cafe-kg-lib');
const T = suite('simulation');
const D = loadData('simulation');
const NB = ' ';
const norm = t => String(t).replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
/** Format français indépendant de la slide (milliers U+202F, virgule décimale), arrondi « classique » (suffisant ici : pas d'égalité exacte). */
const fr = (v, d = 0) => { const s = Number(v).toFixed(d); const [i, f] = s.split('.'); return i.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + (f ? ',' + f : ''); };

/* ── Recalcul INDÉPENDANT de la slide, à partir des seuls paramètres du fichier (spec §3) ── */
const A = D.assumptions;
const mean = xs => xs.reduce((u, v) => u + v, 0) / xs.length;
const POP = A.population_2030.value, KGS = mean(A.sugar_kg_per_capita.by_year.map(x => x.kg)), RATIO = mean(A.import_price_ratio.by_year.map(x => x.ratio));
const KGT = mean(A.tea_kg_per_capita.by_year.map(x => x.kg));
const TEAU = A.tea_unit_value_usd_kg.by_year.reduce((u, x) => u + x.value_usd, 0) / (A.tea_unit_value_usd_kg.by_year.reduce((u, x) => u + x.quantity_t, 0) * 1000);
const cours = D.world_sugar_price.map(x => x.usd_per_kg);
const sucre = p => POP * KGS * p * RATIO, the = POP * KGT * TEAU;
const bill = p => ({ sugar: sucre(p), tea: the, total: sucre(p) + the });

/** Lit le DOM de la slide (dans la page). */
function grab() {
  const root = document.querySelector('#slide-simulation');
  const cs = el => getComputedStyle(el);
  const q = s => Array.from(root.querySelectorAll(s));
  const f = (el, a) => parseFloat(el.getAttribute(a));
  const pat = id => { const p = document.getElementById(id); return p ? { bg: cs(p.querySelector('rect')).fill, line: cs(p.querySelector('line')).stroke, size: f(p, 'width'), lineW: f(p.querySelector('line'), 'stroke-width') } : null; };
  const cols = q('.col').map(g => {
    const r = g.querySelector('.bar-rect'), v = g.querySelector('.bar-value'), t = g.querySelector('.x-tick'), fillAttr = r.getAttribute('fill');
    return { scen: g.dataset.scenario, value: +g.dataset.value, exact: +g.dataset.exact, x: f(r, 'x'), w: f(r, 'width'), y: f(r, 'y'), h: f(r, 'height'), vis: cs(r).visibility,
      fill: cs(r).fill, fillAttr, hatch: /^url\(#/.test(fillAttr) ? pat(fillAttr.slice(5, -1)) : null, stroke: cs(r).stroke, strokeW: parseFloat(cs(r).strokeWidth),
      label: v.textContent, labelColor: cs(v).fill, labelWeight: cs(v).fontWeight, labelSize: parseFloat(cs(v).fontSize), labelOp: +cs(v).opacity, labelY: f(v, 'y'),
      tick: Array.from(t.querySelectorAll('tspan')).map(s => s.textContent), tickOp: +cs(t).opacity, tickSize: parseFloat(cs(t).fontSize), tickColor: cs(t).fill,
      opacity: +cs(g).opacity, focus: g.classList.contains('is-focus'), splitShown: cs(g.querySelector('.split')).display !== 'none', splitText: Array.from(g.querySelectorAll('.split text')).map(x => x.textContent) };
  });
  const grid = q('.grid-line').map(l => ({ v: +l.dataset.value, y: f(l, 'y1'), x2: f(l, 'x2'), color: cs(l).stroke }));
  const axes = q('.axis-line').map(l => ({ x1: f(l, 'x1'), x2: f(l, 'x2'), y1: f(l, 'y1'), y2: f(l, 'y2'), color: cs(l).stroke }));
  const badge = root.querySelector('.badge-text'), band = root.querySelector('.badge-bg');
  const panel = root.querySelector('.h-panel'), card = root.querySelector('.h-chart'), strip = root.querySelector('.sim-strip'), range = root.querySelector('.sim-range');
  const kpi = root.querySelector('.h-kpi'), ghost = root.querySelector('.ghost');
  const svg = root.querySelector('.chart-zone svg').getBoundingClientRect();
  return {
    title: root.querySelector('.h-title').textContent, sub: root.querySelector('.sim-sub').textContent, source: root.querySelector('.h-source').textContent,
    cols, grid, axes,
    yTicks: q('.y-tick').map(t => ({ text: t.textContent, y: f(t, 'y'), size: parseFloat(cs(t).fontSize), op: +cs(t).opacity })), yTitle: root.querySelector('.y-title').textContent,
    yTitleSize: parseFloat(cs(root.querySelector('.y-title')).fontSize),
    badge: { text: badge.textContent, color: cs(badge).fill, weight: cs(badge).fontWeight, size: parseFloat(cs(badge).fontSize), bandOp: +cs(band).fillOpacity, x: badge.getBoundingClientRect().left - svg.left },
    panel: { inn: panel.classList.contains('is-in'), op: +cs(panel).opacity, scrollOk: panel.scrollHeight <= panel.clientHeight + 1, box: panel.getBoundingClientRect().toJSON() },
    kpi: { text: kpi.textContent, label: root.querySelector('.h-kpi-label').textContent, color: cs(kpi).color },
    retenir: (root.querySelector('.sim-retenir') || {}).textContent,
    points: q('.h-point').map(p => ({ num: p.querySelector('.h-point-num').textContent, text: p.querySelector('.hv-point-text').textContent, lead: p.querySelector('.hv-point-text strong').textContent })),
    card: { w: card.offsetWidth, h: card.offsetHeight, box: card.getBoundingClientRect().toJSON() },
    strip: { vis: cs(strip).visibility, op: +cs(strip).opacity, box: strip.getBoundingClientRect().toJSON(), total: root.querySelector('.sim-total').textContent, detail: root.querySelector('.sim-detail').textContent,
      cur: root.querySelector('.sim-cur').textContent, curOp: +cs(root.querySelector('.sim-cur')).opacity, touched: strip.classList.contains('is-touched'), range: +range.value, min: +range.min, max: +range.max,
      valuetext: range.getAttribute('aria-valuetext'), marks: Array.from(root.querySelectorAll('.sim-mark')).map(m => ({ t: m.textContent, hidden: m.classList.contains('is-hidden') })),
      q: root.querySelector('.sim-q').textContent, flag: root.querySelector('.sim-flag').textContent },
    ghost: { on: ghost.classList.contains('is-on'), y: f(ghost.querySelector('line'), 'y1'), x2: f(ghost.querySelector('line'), 'x2'), tag: ghost.querySelector('.ghost-tag').textContent },
    zoneFocus: root.querySelector('.chart-zone').classList.contains('has-focus'),
    svgBox: { l: svg.left, r: svg.right, t: svg.top, b: svg.bottom }, svgLabel: root.querySelector('.chart-zone svg').getAttribute('aria-label'),
    pressed: q('.col-hit').filter(h => h.getAttribute('aria-pressed') === 'true').map(h => h.dataset.scenario),
    hitsHidden: q('.col-hit').map(h => cs(h).visibility === 'hidden'),
    ih: f(root.querySelector('.axis-line:nth-of-type(2)') || root.querySelectorAll('.axis-line')[1], 'y1')
  };
}

(async () => {
  const { browser, page } = await deck.open({ query: 'test=1' });
  const g = grab;
  const rgb = hex => 'rgb(' + [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(', ') + ')';
  const GREEN = rgb('#086536'), OLIVE = rgb('#6E963D'), ORANGE = rgb('#B9782D'), BEIGE = rgb('#F4F2E8'), TEXT = rgb('#5E5B52');
  const B = D.bars, SC = ['observed', 'bas', 'central', 'haut'];

  /* ═══ Modèle de calcul : trois scénarios retrouvés AU CENTIME depuis les seuls paramètres du fichier ═══ */
  T.section('recalcul des scénarios (indépendant de la slide)');
  const pBas = Math.min(...cours), pMoy = mean(cours), pHaut = Math.max(...cours);
  [['bas', pBas, 1], ['central', pMoy, 2], ['haut', pHaut, 3]].forEach(([n, p, i]) => {
    const r = bill(p);
    T.near('sucre ' + n + ' (USD) = bars[].usd.sugar à 0,005 près', r.sugar, B[i].usd.sugar, 0.005);
    T.near('thé ' + n + ' (USD)', r.tea, B[i].usd.tea, 0.005);
    T.near('total ' + n + ' (USD)', r.total, B[i].usd.total, 0.005);
    T.eq('arrondi affiché ' + n, fr(r.total / 1e6, 0) + NB + 'M' + NB + 'USD', B[i].value_label.replace(' M USD', NB + 'M' + NB + 'USD').replace(/ /g, NB));
  });
  T.eq('min / moyenne / max du cours = 276 · 365 · 516 USD/t ; années 2018 et 2023', [Math.round(pBas * 1000), Math.round(pMoy * 1000), Math.round(pHaut * 1000), D.world_sugar_price.find(x => x.scenario === 'bas').year, D.world_sugar_price.find(x => x.scenario === 'haut').year], [276, 365, 516, 2018, 2023]);
  T.near('sensibilité +10 % du cours central = 28 075 962,89 USD', sucre(pMoy * 1.1) - sucre(pMoy), D.sensitivity.usd, 0.005);
  T.eq('212 + 27 = 239 · 281 + 27 = 308 · 397 + 27 = 424', [1, 2, 3].map(i => B[i].sugar_musd + B[i].tea_musd), [239, 308, 424]);
  /* ═══ État final (2) : figure d'origine + panneau + curseur ═══ */
  T.section('état 2 (final)');
  await deck.go(page, 'simulation', 2);
  // le même modèle, tel que la slide l'exécute dans le navigateur
  const inPage = await page.evaluate(() => { const s = ATAY.engine.get('simulation'); return s && s.instance && s.instance.sim ? { snaps: s.instance.sim.SNAP_U, tot: s.instance.sim.SNAP_U.map(u => s.instance.sim.bill(s.instance.sim.priceOf(u)).total), mid: s.instance.sim.bill(0.45).total } : null; });
  T.ok('la slide expose son modèle de calcul', !!inPage);
  if (inPage) {
    T.eq('aimants du curseur : 276 · 365 · 516', inPage.snaps, [276, 365, 516]);
    [1, 2, 3].forEach((i, k) => T.near('modèle de la slide, scénario ' + SC[i] + ' : total = fichier (0,005 USD)', inPage.tot[k], B[i].usd.total, 0.005));
    T.near('modèle de la slide à 450 USD/t = formule indépendante', inPage.mid, bill(0.45).total, 0.005);
  }

  let s = await page.evaluate(g);
  T.eq('titre exact (aux espaces insécables près)', norm(s.title), D.meta.title);
  T.eq('sous-titre d\'origine', norm(s.sub), norm(D.meta.texts.subtitle));
  T.eq('source d\'origine', norm(s.source), norm(D.meta.texts.source));
  T.eq('4 barres, de gauche à droite : observed · bas · central · haut', s.cols.map(c => c.scen), SC);
  T.eq('data-value : 352 · 239 · 308 · 424', s.cols.map(c => c.value), [352, 239, 308, 424]);
  T.eq('data-exact (M USD) = fichier', s.cols.map(c => +c.exact.toFixed(6)), B.map(b => +b.exact.total.toFixed(6)));
  T.eq('étiquettes : 352 · 239 · 308 · 424 M USD', s.cols.map(c => norm(c.label)), B.map(b => b.value_label));
  T.ok('étiquettes en gras, ≥ 26 px, pleinement visibles', s.cols.every(c => c.labelWeight >= 700 && c.labelSize >= 26 && c.labelOp === 1), JSON.stringify(s.cols.map(c => [c.labelWeight, c.labelSize, c.labelOp])));
  T.eq('couleurs des étiquettes : vert foncé · olive · olive · orange', s.cols.map(c => c.labelColor), [GREEN, OLIVE, OLIVE, ORANGE]);
  T.eq('graduations x (2 lignes exactes)', s.cols.map(c => c.tick), [['2024', '(observé)'], ['2030 · prix bas', '(niveau 2018)'], ['2030 · prix', 'central (moy.)'], ['2030 · prix haut', '(niveau 2023)']]);
  T.ok('graduations x ≥ 22 px, grises #5E5B52', s.cols.every(c => c.tickSize >= 22 && c.tickColor === TEXT && c.tickOp === 1));
  // styles : observé plein sans contour ; scénarios hachurés beige, contour olive / olive / orange, hachure de la couleur du contour
  T.ok('barre 2024 : remplissage #086536, aucun contour, aucune hachure', s.cols[0].fill === GREEN && s.cols[0].hatch === null && (s.cols[0].stroke === 'none' || s.cols[0].strokeW === 0));
  T.ok('barres 2030 : remplissage = motif hachuré, fond beige #F4F2E8', s.cols.slice(1).every(c => c.hatch && c.hatch.bg === BEIGE), JSON.stringify(s.cols.slice(1).map(c => c.hatch)));
  T.eq('contours des barres 2030 : olive · olive · orange', s.cols.slice(1).map(c => c.stroke), [OLIVE, OLIVE, ORANGE]);
  T.eq('hachures : même couleur que le contour', s.cols.slice(1).map(c => c.hatch.line), [OLIVE, OLIVE, ORANGE]);
  T.ok('hachure lisible : trait visible ≥ 2 px, pas ≥ 8 px', s.cols.slice(1).every(c => c.hatch.lineW / 2 >= 2 && c.hatch.size >= 8 && c.hatch.size <= 14), JSON.stringify(s.cols.slice(1).map(c => [c.hatch.size, c.hatch.lineW])));
  T.ok('contours ≥ 2,3 px', s.cols.slice(1).every(c => c.strokeW >= 2.3));
  T.eq('exactement 1 couleur d\'accent orange dans le tracé : barre haute + sa hachure + son étiquette + la mention', [s.cols.filter(c => c.stroke === ORANGE).map(c => c.scen), s.cols.filter(c => c.labelColor === ORANGE).map(c => c.scen), s.badge.color], [['haut'], ['haut'], ORANGE]);
  // géométrie : proportions et échelle linéaire à zéro
  const gy = Object.fromEntries(s.grid.map(l => [l.v, l.y])), perM = (gy[100] - gy[400]) / 300, y0 = gy[100] + 100 * perM;
  T.eq('lignes de grille : 100 · 200 · 300 · 400 (horizontales, #DEDACB)', [s.grid.map(l => l.v), s.grid.every(l => l.color === rgb('#DEDACB'))], [[100, 200, 300, 400], true]);
  s.cols.forEach(c => T.near('hauteur linéaire à zéro : ' + c.scen + ' (M USD)', c.h / perM, c.value, 0.05));
  s.cols.forEach(c => T.near('base de la barre ' + c.scen + ' sur l\'axe (±0,5 px)', c.y + c.h, y0, 0.5));
  [[1, 0, 0.679], [2, 0, 0.875], [3, 0, 1.205]].forEach(([i, j, r]) => T.near('proportion ' + SC[i] + ' / 2024 ≈ ' + r + ' (±1 %)', s.cols[i].h / s.cols[0].h, r, 0.012));
  T.near('proportion haut / bas = 1,774 (±1 %)', s.cols[3].h / s.cols[1].h, 1.774, 0.02);
  T.ok('l\'axe monte à 480 : le tracé laisse la place de « 424 M USD » et de la mention (grille 400 à moins de 90 % du haut)', (y0 - gy[400]) / (y0 - (y0 - 480 * perM)) > 0.8);
  s.cols.forEach(c => T.near('étiquette de ' + c.scen + ' : ligne de base à valeur + 9 unités', c.y - c.labelY, 9 * perM, 0.6));
  const bw = s.cols[0].w, centers = s.cols.map(c => c.x + c.w / 2);
  T.ok('largeur de barre = 0,62 × pas (pas régulier)', centers.every((x, i) => i === 0 || Math.abs((x - centers[i - 1]) - (centers[1] - centers[0])) < 0.5) && Math.abs(bw / (centers[1] - centers[0]) - 0.62) < 0.005);
  T.eq('graduations y : 0 · 100 · 200 · 300 · 400 (pas de 500 ni de 480)', s.yTicks.map(t => t.text), ['0', '100', '200', '300', '400']);
  T.ok('graduations y ≥ 22 px, alignées sur la grille', s.yTicks.every((t, i) => t.size >= 22 && Math.abs(t.y - (y0 - i * 100 * perM)) < 0.6 && t.op === 1));
  T.eq('libellé de l\'axe y', s.yTitle, D.meta.axes.y.label);
  T.ok('axes : gauche et bas seulement (#A7A396)', s.axes.length === 2 && s.axes.every(a => a.color === rgb('#A7A396')));
  // mention
  T.eq('mention « SIMULATION — pas une prévision »', s.badge.text, D.meta.badge);
  T.ok('mention : orange, gras, ≥ 24 px, en haut à gauche du tracé, bandeau visible à l\'étape 2', s.badge.color === ORANGE && s.badge.weight >= 700 && s.badge.size >= 24 && s.badge.x - 100 < 60 && s.badge.x > 100 && s.badge.bandOp > 0.4, JSON.stringify(s.badge));
  T.eq('aria-label du graphique (spec §8.4)', s.svgLabel, 'Facture thé + sucre : 352 M USD observés en 2024 ; simulation 2030 : 239 M USD au cours bas (niveau 2018), 308 au cours central, 424 au cours haut (niveau 2023). Simulation, pas une prévision.');
  // panneau
  T.ok('panneau olive visible, sans rognage du texte', s.panel.inn && s.panel.op === 1 && s.panel.scrollOk);
  T.eq('KPI « +28 M » + légende d\'origine', [norm(s.kpi.text), norm(s.kpi.label)], [D.meta.texts.kpi.value, norm(D.meta.texts.kpi.label)]);
  T.eq('KPI blanc sur olive (l\'orange ne contraste pas : spec §5)', s.kpi.color, 'rgb(255, 255, 255)');
  T.eq('« Ce qu\'il faut retenir » (encadré d\'origine)', norm(s.retenir), 'Ce qu’il faut retenir');
  T.eq('points 01 · 02 · 03 : numéros', s.points.map(p => p.num), ['01', '02', '03']);
  T.eq('points 01 · 02 · 03 : textes d\'origine', s.points.map(p => norm(p.lead + ' ' + p.text.slice(p.lead.length))), D.meta.texts.points.map(p => norm(p.lead + ' ' + p.text)));
  T.ok('points : 276 à 516 USD/t · 98 % · 92 % (2024)', /276 à 516 USD\/t entre 2018 et 2023/.test(norm(s.points[0].text)) && /98 % du thé, un pour 92 % du sucre \(2024\)/.test(norm(s.points[1].text)));
  // carte resserrée + curseur
  T.ok('carte resserrée à 960 px, curseur visible dans la carte', s.card.w === 960 && s.strip.vis !== 'hidden' && s.strip.op === 1 && s.strip.box.left >= s.card.box.left && s.strip.box.right <= s.card.box.right + 0.5 && s.strip.box.bottom <= s.card.box.bottom);
  T.ok('graphique dans la carte, sans toucher la feuille ni le panneau', s.svgBox.l >= s.card.box.left && s.svgBox.r <= s.card.box.right + 0.5 && s.card.box.right < s.panel.box.left);
  T.eq('curseur au repos : de 276 à 516, sur 365, aucune ligne fantôme, invitation', [s.strip.min, s.strip.max, s.strip.range, s.ghost.on, s.strip.touched, norm(s.strip.detail)], [276, 516, 365, false, false, 'Faites glisser le curseur : la facture 2030 se recalcule.']);
  T.eq('curseur : question et mention d\'exploration', [norm(s.strip.q), norm(s.strip.flag)], ['Et si le cours du sucre valait… ?', 'exploration — simulation, pas une prévision']);
  T.eq('repères fixes : 276 · 365 · 516', s.strip.marks.map(m => m.t), ['276', '365', '516']);
  T.ok('aucune ligne fantôme hors exploration (état imprimé = figure d\'origine + panneau)', !s.ghost.on && s.cols.every(c => !c.focus && !c.splitShown));

  /* ═══ États 0 et 1 ═══ */
  T.section('états 0 et 1');
  await deck.go(page, 'simulation', 1);
  s = await page.evaluate(g);
  T.ok('état 1 : 4 barres, mention visible, panneau et curseur absents, carte large', s.cols.every(c => c.h > 0 && c.labelOp === 1) && !s.panel.inn && s.strip.vis === 'hidden' && s.card.w === 1539 && s.badge.bandOp === 0 && s.badge.text === D.meta.badge);
  T.eq('état 1 : valeurs 352 · 239 · 308 · 424', s.cols.map(c => norm(c.label)), B.map(b => b.value_label));
  await deck.go(page, 'simulation', 0);
  s = await page.evaluate(g);
  T.ok('état 0 : seule la barre 2024 (352 M USD), pleine, vert foncé ; les scénarios ne sont pas encore tracés', s.cols[0].h > 0 && s.cols[0].label.startsWith('352') && s.cols.slice(1).every(c => c.h === 0 && c.labelOp === 0 && c.tickOp === 0));
  T.ok('état 0 : la mention « SIMULATION — pas une prévision » est déjà là (avant toute barre simulée)', s.badge.text === D.meta.badge && s.badge.color === ORANGE);
  T.ok('état 0 : graduations, grille, libellé d\'axe présents ; panneau et curseur absents', s.grid.length === 4 && s.yTicks.every(t => t.op === 1) && !s.panel.inn && s.strip.vis === 'hidden');
  T.ok('état 0 : les barres non tracées ne sont pas survolables', s.hitsHidden.join() === 'false,true,true,true', s.hitsHidden.join());
  T.eq('état 0 : mise en page stable (mêmes abscisses de barres qu\'à l\'état 1, carte large)', s.cols.map(c => Math.round(c.x)), (await (async () => { await deck.go(page, 'simulation', 1); return (await page.evaluate(g)).cols.map(c => Math.round(c.x)); })()));

  /* ═══ Interactions : barres ═══ */
  T.section('interactions : barres, épinglage, clavier');
  await deck.go(page, 'simulation', 2);
  const hit = sc => '#slide-simulation .col-hit[data-scenario="' + sc + '"]';
  let tip = await hoverTip(page, hit('bas'), 0.5, 0.5);
  T.ok('survol 2030 · prix bas : 276 USD/t, niveau 2018, sucre 212 + thé 27 = 239 M USD, SIMULATION — pas une prévision', tip && /2030 · prix bas \(niveau 2018\)/.test(norm(tip.text)) && /276 USD\/t \(niveau 2018\)/.test(norm(tip.text)) && /Sucre 212 \+ thé 27 = 239 M USD/.test(norm(tip.text)) && /SIMULATION — pas une prévision/.test(tip.text), tip && norm(tip.text));
  T.ok('survol : chaîne de calcul à 4 chiffres significatifs (211,7 M USD de sucre)', tip && /6 062 528 hab\. × 86,49 kg × 0,2756 USD\/kg × 1,465 ≈ 211,7 M USD de sucre/.test(norm(tip.text)), tip && norm(tip.text));
  T.ok('l\'info-bulle reste dans la scène', tip && tip.box.left >= 0 && tip.box.right <= 1920 && tip.box.top >= 0 && tip.box.bottom <= 1080, JSON.stringify(tip && tip.box));
  s = await page.evaluate(g);
  T.ok('survol : la barre survolée reste nette, les autres s\'estompent (opacité 0,42), la mention reste pleine', s.zoneFocus && s.cols[1].focus && s.cols.filter(c => c.scen !== 'bas').every(c => !c.focus && Math.abs(c.opacity - 0.42) < 0.03) && s.badge.bandOp > 0.4, JSON.stringify(s.cols.map(c => c.opacity)));
  tip = await hoverTip(page, hit('central'));
  T.ok('survol 2030 · prix central : moyenne 2015–2025, 365 USD/t, 281 + 27 = 308', tip && /365 USD\/t \(moyenne 2015–2025\)/.test(norm(tip.text)) && /Sucre 281 \+ thé 27 = 308 M USD/.test(norm(tip.text)), tip && norm(tip.text));
  tip = await hoverTip(page, hit('haut'));
  T.ok('survol 2030 · prix haut : niveau 2023, 516 USD/t, 397 + 27 = 424', tip && /516 USD\/t \(niveau 2023\)/.test(norm(tip.text)) && /Sucre 397 \+ thé 27 = 424 M USD/.test(norm(tip.text)), tip && norm(tip.text));
  tip = await hoverTip(page, hit('observed'));
  T.ok('survol 2024 (observé) : 330,4 + 21,4 = 351,8 M USD, pas un scénario', tip && /Sucre 330,4 \+ thé 21,4 = 351,8 M USD/.test(norm(tip.text)) && /pas un scénario/.test(tip.text) && !/SIMULATION/.test(tip.text), tip && norm(tip.text));
  tip = await hoverTip(page, '#slide-simulation .hit.is-badge');
  T.ok('survol de la mention : hypothèses d\'origine', tip && norm(tip.text).includes(norm(A.text)), tip && norm(tip.text));
  await page.mouse.move(5, 5); await page.waitForTimeout(350);
  s = await page.evaluate(g);
  T.ok('hors des marques : plus de mise en évidence ni d\'info-bulle', !s.zoneFocus && s.cols.every(c => Math.abs(c.opacity - 1) < 0.01) && !(await page.evaluate(() => document.querySelector('#slide-simulation .atay-tip.is-on'))));
  // épinglage / décomposition
  let bb = await page.locator(hit('central')).boundingBox();
  await page.mouse.click(bb.x + bb.width / 2, bb.y + 200); await page.mouse.move(5, 5); await page.waitForTimeout(350);
  s = await page.evaluate(g);
  T.ok('clic sur la barre centrale : épinglée, décomposition « sucre 281 » / « thé 27 », épinglage conservé souris partie', s.pressed.join() === 'central' && s.cols[2].splitShown && s.cols[2].splitText.map(norm).join('|') === 'sucre 281|thé 27' && s.cols[2].focus && s.zoneFocus, JSON.stringify([s.pressed, s.cols[2].splitText]));
  T.eq('le clic ne change pas de slide', (await deck.state(page)).id, 'simulation');
  await page.locator(hit('central')).click(); await page.mouse.move(5, 5); await page.waitForTimeout(300);
  s = await page.evaluate(g);
  T.ok('second clic : épinglage levé', s.pressed.length === 0 && !s.cols[2].splitShown && !s.zoneFocus);
  await page.locator(hit('observed')).click(); await page.mouse.move(5, 5); await page.waitForTimeout(250);
  s = await page.evaluate(g);
  T.ok('barre 2024 épinglée : « sucre 330,4 » · « thé 21,4 »', s.cols[0].splitShown && s.cols[0].splitText.map(norm).join('|') === 'sucre 330,4|thé 21,4', JSON.stringify(s.cols[0].splitText));
  await page.locator(hit('observed')).click(); await page.mouse.move(5, 5);
  // clavier
  await page.keyboard.press('Shift');
  await page.locator(hit('observed')).focus();
  await page.keyboard.press('ArrowRight');
  T.eq('clavier : → passe de 2024 à « prix bas »', await page.evaluate(() => document.activeElement.dataset.scenario), 'bas');
  T.eq('clavier : → ne change pas de slide', (await deck.state(page)).id, 'simulation');
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight');
  T.eq('clavier : → en bout de liste reste sur « prix haut »', [await page.evaluate(() => document.activeElement.dataset.scenario), (await deck.state(page)).id], ['haut', 'simulation']);
  await page.keyboard.press('Enter');
  s = await page.evaluate(g);
  T.ok('clavier : Entrée épingle « prix haut » sans avancer (étape toujours 2)', s.pressed.join() === 'haut' && (await deck.state(page)).step === 2 && s.cols[3].splitText.map(norm).join('|') === 'sucre 397|thé 27', JSON.stringify(s.pressed));
  await page.keyboard.press('Escape');
  s = await page.evaluate(g);
  T.ok('clavier : Échap lève l\'épinglage', s.pressed.length === 0);
  await page.evaluate(() => document.activeElement.blur());

  /* ═══ Curseur « Et si le cours du sucre valait… ? » ═══ */
  T.section('curseur : recalcul exact, aimant, ligne fantôme, KPI');
  await deck.go(page, 'simulation', 2);
  const range = page.locator('#slide-simulation .sim-range');
  await range.focus();
  await page.keyboard.press('End'); await page.waitForTimeout(150);
  s = await page.evaluate(g);
  T.ok('Fin : 516 USD/t → « 424 M USD », sucre 397 + thé 27, ligne fantôme sur le sommet de la barre haute', s.strip.range === 516 && norm(s.strip.total) === '424 M USD' && norm(s.strip.detail) === 'sucre 397 + thé 27' && s.ghost.on && Math.abs(s.ghost.y - s.cols[3].y) < 0.6 && s.ghost.tag === '424', JSON.stringify([s.strip.total, s.strip.detail, s.ghost, s.cols[3].y]));
  T.ok('curseur : mention d\'exploration + valeur mobile « 516 USD/t » + barre haute mise en évidence', norm(s.strip.cur) === '516 USD/t' && s.strip.curOp === 1 && s.cols[3].focus && s.zoneFocus && s.strip.touched);
  await page.keyboard.press('Home'); await page.waitForTimeout(150);
  s = await page.evaluate(g);
  T.ok('Début : 276 USD/t → « 239 M USD », sucre 212 + thé 27, ligne fantôme sur la barre basse', s.strip.range === 276 && norm(s.strip.total) === '239 M USD' && norm(s.strip.detail) === 'sucre 212 + thé 27' && Math.abs(s.ghost.y - s.cols[1].y) < 0.6 && s.cols[1].focus, JSON.stringify([s.strip.total, s.strip.detail, s.ghost.y, s.cols[1].y]));
  // 365 : la barre centrale exacte
  await range.evaluate(el => { el.value = 365; el.dispatchEvent(new Event('input', { bubbles: true })); }); await page.waitForTimeout(150);
  s = await page.evaluate(g);
  T.ok('365 USD/t → « 308 M USD », sucre 281 + thé 27 (cours exact de la moyenne), ligne sur la barre centrale', norm(s.strip.total) === '308 M USD' && norm(s.strip.detail) === 'sucre 281 + thé 27' && Math.abs(s.ghost.y - s.cols[2].y) < 0.6 && s.cols[2].focus);
  // valeurs intermédiaires = formule indépendante
  for (const u of [300, 349, 366, 402, 450, 500]) {
    await range.evaluate((el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }, u); await page.waitForTimeout(80);
    s = await page.evaluate(g);
    const r = bill(u / 1000);
    T.ok(u + ' USD/t : « ' + fr(r.total / 1e6, 0) + ' M USD », sucre ' + fr(r.sugar / 1e6, 1) + ' + thé ' + fr(r.tea / 1e6, 1) + ' (formule indépendante)', norm(s.strip.total) === fr(r.total / 1e6, 0) + ' M USD' && norm(s.strip.detail) === 'sucre ' + fr(r.sugar / 1e6, 1) + ' + thé ' + fr(r.tea / 1e6, 1),
      JSON.stringify([s.strip.total, s.strip.detail]));
    T.ok('  … la ligne fantôme est à la bonne hauteur (' + fr(r.total / 1e6, 1) + ' M USD, ±0,6 px)', Math.abs((y0 - s.ghost.y) / perM - r.total / 1e6) < 0.7 / perM && s.ghost.tag === fr(r.total / 1e6, 0), (y0 - s.ghost.y) / perM + ' vs ' + r.total / 1e6);
  }
  T.ok('le repère fixe voisin s\'efface sous la valeur mobile (500 → « 516 » visible, « 365 » visible)', (() => { const m = Object.fromEntries(s.strip.marks.map(x => [x.t, x.hidden])); return m['365'] === false && m['276'] === false; })(), JSON.stringify(s.strip.marks));
  T.ok('aria-valuetext du curseur', /500 dollars par tonne/.test(s.strip.valuetext) && /millions de dollars/.test(s.strip.valuetext), s.strip.valuetext);
  // souris : aimant à ±4 USD/t des trois scénarios
  const rb = await range.boundingBox();
  const xOf = u => rb.x + 16 + (u - 276) / (516 - 276) * (rb.width - 32), yR = rb.y + rb.height / 2;
  await page.mouse.move(xOf(300), yR); await page.mouse.down(); await page.mouse.move(xOf(367), yR, { steps: 6 }); await page.waitForTimeout(120);
  s = await page.evaluate(g);
  T.ok('souris : glissé à 367 → aimanté sur 365 (« 308 M USD » exact, ligne sur la barre centrale)', s.strip.range === 365 && norm(s.strip.total) === '308 M USD' && Math.abs(s.ghost.y - s.cols[2].y) < 0.6, JSON.stringify([s.strip.range, s.strip.total]));
  await page.mouse.move(xOf(380), yR, { steps: 4 }); await page.waitForTimeout(120);
  s = await page.evaluate(g);
  T.ok('souris : glissé à 380 → plus d\'aimant (380 USD/t)', s.strip.range >= 378 && s.strip.range <= 382 && s.strip.range !== 365, String(s.strip.range));
  await page.mouse.move(xOf(517), yR, { steps: 6 }); await page.waitForTimeout(120);
  s = await page.evaluate(g);
  T.ok('souris : glissé jusqu\'au bout → 516 (« 424 M USD » exact)', s.strip.range === 516 && norm(s.strip.total) === '424 M USD');
  await page.mouse.up(); await page.waitForTimeout(150);
  T.ok('souris relâchée : le curseur rend le clavier à la navigation (focus quitté)', await page.evaluate(() => document.activeElement.tagName !== 'INPUT'));
  T.eq('le glissé ne change pas de slide', (await deck.state(page)).id, 'simulation');
  await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(150);
  T.ok('flèche gauche après le curseur : on revient à l\'étape précédente (navigation rendue)', (await deck.state(page)).step === 1 || (await deck.state(page)).id !== 'simulation', JSON.stringify(await deck.state(page)));
  await deck.go(page, 'simulation', 2);
  // clavier : Échap = repos ; 1 USD/t par flèche, sans aimant
  await range.focus(); await page.keyboard.press('Home'); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(100);
  s = await page.evaluate(g);
  T.ok('clavier : → depuis 276 = 277 USD/t (pas de 1, sans aimant)', s.strip.range === 277 && norm(s.strip.total) === fr(bill(0.277).total / 1e6, 0) + ' M USD');
  await page.keyboard.press('Escape'); await page.waitForTimeout(100);
  s = await page.evaluate(g);
  T.ok('Échap : retour au repos (curseur sur 365, aucune ligne fantôme)', s.strip.range === 365 && !s.ghost.on && !s.strip.touched && (await deck.state(page)).id === 'simulation');
  // KPI
  let k = await page.locator('#slide-simulation .h-kpi').boundingBox();
  await page.mouse.move(k.x + 60, k.y + 40); await page.waitForTimeout(250);
  tip = await page.evaluate(() => { const t = document.querySelector('.slide.is-active .atay-tip.is-on'); return t ? { text: t.textContent, box: t.getBoundingClientRect().toJSON() } : null; });
  T.ok('survol du KPI : +28 M USD par an, +10 % du cours central (365 → ≈ 402 USD/t), +28,1 M USD par an sur le sucre', tip && /\+28 M USD par an/.test(norm(tip.text)) && /365 → ≈ 402 USD\/t/.test(norm(tip.text)) && /\+28,1 M USD par an sur le sucre/.test(norm(tip.text)), tip && norm(tip.text));
  await page.mouse.click(k.x + 60, k.y + 40); await page.mouse.move(5, 5); await page.waitForTimeout(250);
  s = await page.evaluate(g);
  const rPlus = bill(0.402);
  T.ok('clic sur le KPI : le curseur se place à +10 % du cours central (402 USD/t) → ' + fr(rPlus.total / 1e6, 0) + ' M USD, soit +28 M USD au-dessus du central', s.strip.range === 402 && norm(s.strip.total) === fr(rPlus.total / 1e6, 0) + ' M USD' && Math.abs(rPlus.total - bill(pMoy).total - D.sensitivity.usd) < 0.2e6 && s.ghost.on, JSON.stringify([s.strip.range, s.strip.total]));
  await deck.go(page, 'simulation', 1);
  s = await page.evaluate(g);
  T.ok('retour à l\'étape 1 : l\'exploration est remise à zéro (aucune ligne fantôme, curseur au repos)', !s.ghost.on && !s.strip.touched && s.strip.range === 365);
  await deck.go(page, 'simulation', 2);
  T.eq('console propre pendant les interactions', deck.errors(page), []);

  /* ═══ Aller-retour d'étapes : états identiques (tolérance anticrénelage 12/255) (animations jouées pour de bon) ═══ */
  T.section('aller-retour 0→1→2→1→0→2→0 (animations réelles, vitesse ×4)');
  await browser.close();
  const rt = await deck.open({ query: 'embed&speed=4', hash: '#/simulation' });   // ?embed : sans HUD (l'interface fondrait pendant les captures)
  const clip = { x: 260, y: 270, width: 1640, height: 740 };
  // l'ambiance (feuilles qui balancent, bloc qui dérive, halo du curseur) bouge à toute heure : on la fige avant chaque capture
  await rt.page.addStyleTag({ content: '#slide-simulation .sim-range::-webkit-slider-thumb{animation:none!important}' });
  const settle = async () => { await rt.page.evaluate(() => ATAY.engine.settled(20000)); await rt.page.mouse.move(5, 5); await rt.page.waitForTimeout(260);
    await rt.page.evaluate(() => document.getAnimations().forEach(a => { if (a.id === 'atay:loop') a.cancel(); })); await rt.page.waitForTimeout(60); };
  await rt.page.mouse.move(5, 5); await rt.page.waitForTimeout(1200);          // la parallaxe (blocs, feuilles) suit la souris : on la laisse se poser avant la 1re capture
  await rt.page.evaluate(() => ATAY.engine.go('simulation', 0, { animate: true })); await settle();
  const shots = [];
  for (const st of [0, 1, 2, 1, 0, 2, 0, 1, 2]) {
    await rt.page.evaluate(n => ATAY.engine.go('simulation', n, { animate: true }), st); await settle();
    shots.push({ st, buf: await rt.page.screenshot({ clip }) });
  }
  const ref = {};
  shots.forEach(sh => { if (!ref[sh.st]) ref[sh.st] = sh.buf; });
  for (const [kk, sh] of shots.entries()) T.ok('étape ' + sh.st + ' (rang ' + kk + ' de la séquence) identique à sa première occurrence', (await diffCount(rt.page, ref[sh.st], sh.buf)) === 0);
  T.ok('les trois états sont tous différents', (await diffCount(rt.page, ref[0], ref[1])) > 100 && (await diffCount(rt.page, ref[1], ref[2])) > 100 && (await diffCount(rt.page, ref[0], ref[2])) > 100);
  await rt.page.evaluate(() => { ATAY.engine.go('simulation', 2, { animate: true }); }); await rt.page.waitForTimeout(350);
  await rt.page.evaluate(() => { ATAY.engine.go('simulation', 0, { animate: true }); }); await settle();
  T.ok('2 → 0 interrompu en cours de route : état 0 exact', (await diffCount(rt.page, await rt.page.screenshot({ clip }), ref[0])) === 0);
  await rt.page.evaluate(() => { ATAY.engine.go('simulation', 1, { animate: true }); }); await rt.page.waitForTimeout(250);
  await rt.page.evaluate(() => { ATAY.engine.go('simulation', 2, { animate: true }); }); await rt.page.waitForTimeout(200);
  await rt.page.evaluate(() => { ATAY.engine.go('simulation', 1, { animate: true }); }); await rt.page.waitForTimeout(120);
  await rt.page.evaluate(() => { ATAY.engine.go('simulation', 2, { animate: true }); }); await settle();
  T.ok('0 → 1 → 2 → 1 → 2 enchaînés vite : état 2 exact', (await diffCount(rt.page, await rt.page.screenshot({ clip }), ref[2])) === 0);
  T.eq('console propre pendant les animations', deck.errors(rt.page), []);
  await rt.browser.close();

  /* ═══ ?print, mouvement réduit, tailles ═══ */
  T.section('?print · mouvement réduit · 1280×720 · 2560×1440');
  const pr = await deck.open({ query: 'print' });
  await pr.page.waitForSelector('body[data-ready="1"]');
  const printed = await pr.page.evaluate(g);
  T.ok('?print : état final complet (4 barres, mention, panneau, curseur au repos sans ligne fantôme)', printed.cols.map(c => c.value).join() === '352,239,308,424' && printed.cols.every(c => c.labelOp === 1 && c.h > 0) && printed.panel.inn && printed.strip.vis !== 'hidden' && !printed.ghost.on && printed.card.w === 960);
  await pr.browser.close();
  const rm = await deck.open({ query: '', reducedMotion: true });
  await rm.page.evaluate(() => ATAY.engine.go('simulation', 0, { animate: true })); await rm.page.evaluate(() => ATAY.engine.settled(5000));
  const red0 = await rm.page.evaluate(g);
  T.ok('mouvement réduit : état 0 complet tout de suite (2024 seule)', red0.cols[0].h > 0 && red0.cols.slice(1).every(c => c.h === 0) && red0.card.w === 1539);
  await rm.page.evaluate(() => ATAY.engine.go('simulation', 2, { animate: true })); await rm.page.evaluate(() => ATAY.engine.settled(5000));
  const red2 = await rm.page.evaluate(g);
  T.ok('mouvement réduit : état 2 complet tout de suite', red2.cols.every(c => c.h > 0 && c.labelOp === 1) && red2.panel.inn && red2.card.w === 960 && red2.strip.op === 1);
  T.eq('mouvement réduit : aucune animation en cours (halo du curseur coupé)', await rm.page.evaluate(() => document.querySelector('#slide-simulation .sim-range').getAnimations().length), 0);
  await rm.browser.close();
  const ref1920 = await (async () => { const o = await deck.open({ query: 'test=1' }); await deck.go(o.page, 'simulation', 2); const m = await o.page.evaluate(g); await o.browser.close(); return m; })();
  T.ok('1920×1080 : carte (273 → 1233) et panneau (1273 → 1812) dans la scène, texte du panneau non rogné', Math.abs(ref1920.card.box.left - 273) < 1 && Math.abs(ref1920.card.box.right - 1233) < 1 && Math.abs(ref1920.panel.box.left - 1273) < 1 && Math.abs(ref1920.panel.box.right - 1812) < 1 && ref1920.panel.scrollOk && ref1920.card.box.bottom <= 1000 && ref1920.panel.box.bottom <= 1000);
  for (const [w, h] of [[1280, 720], [2560, 1440]]) {
    const sz = await deck.open({ query: 'test=1', w, h });
    await deck.go(sz.page, 'simulation', 2);
    const m = await sz.page.evaluate(() => { const st = document.querySelector('#stage').getBoundingClientRect(), b = document.querySelector('#slide-simulation .chart-zone svg').getBoundingClientRect(), p = document.querySelector('#slide-simulation .h-panel').getBoundingClientRect(); return { sw: st.width, l: (b.left - st.left) / st.width * 1920, r: (b.right - st.left) / st.width * 1920, pl: (p.left - st.left) / st.width * 1920 }; });
    T.ok(w + '×' + h + ' : scène mise à l\'échelle, graphique et panneau au même endroit (x ' + Math.round(m.l) + ' → ' + Math.round(m.r) + ')', Math.abs(m.sw - Math.min(w, h * 16 / 9)) < 2 && Math.abs(m.l - ref1920.svgBox.l) < 2 && Math.abs(m.r - ref1920.svgBox.r) < 2 && Math.abs(m.pl - ref1920.panel.box.left) < 2, JSON.stringify(m));
    await sz.browser.close();
  }

  /* ═══ Prédiction et définition ═══ */
  T.section('prédiction · définition');
  const { browser: b2, page: p2 } = await deck.open({ query: 'test=1' });
  const def = await p2.evaluate(() => { const d = ATAY.engine.get('simulation').def; return { steps: d.steps, title: d.title, predict: d.predict }; });
  T.eq('steps : 2', def.steps, 2);
  T.eq('titre de la définition = titre d\'origine', def.title, D.meta.title);
  T.ok('predict : « jusqu\'où pourrait monter la facture… niveau de 2023 », 4 options (239 · 308 · 352 · 424), bonne réponse 424 M USD',
    def.predict && /jusqu’où pourrait monter la facture thé \+ sucre en 2030 si le cours mondial du sucre revenait à son niveau de 2023/.test(def.predict.prompt) && def.predict.options.length === 4
    && def.predict.options.filter(o => o.ok).length === 1 && norm(def.predict.options.find(o => o.ok).t) === '424 M USD' && def.predict.options.map(o => norm(o.t)).join() === '239 M USD,308 M USD,352 M USD,424 M USD', JSON.stringify(def.predict));
  T.ok('predict : explications factuelles (2018 = 276 USD/t, moyenne 365, observé 2024, 397 + 27)', def.predict && /276/.test(def.predict.options[0].why) && /365/.test(def.predict.options[1].why) && /2024/.test(def.predict.options[2].why) && /397/.test(def.predict.options[3].why) && /27/.test(def.predict.options[3].why));
  T.ok('predict : « simulation, pas une prévision » et +28 M USD dans la conclusion', def.predict && /pas une prévision/.test(def.predict.after) && /28/.test(def.predict.after));
  T.eq('console propre', deck.errors(p2), []);
  await T.done(b2);
})().catch(e => { console.error(e); process.exit(2); });
