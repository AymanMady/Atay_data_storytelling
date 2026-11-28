#!/usr/bin/env node
/* Spec de fidélité de la slide « bilan-sucre » : node tools/qa/specs/bilan-sucre.check.js   (code de sortie 1 si un test échoue)
   Vérifie dans le DOM, contre data/bilan-sucre.js et tools/reference/chart_specs/bilan-sucre.md (§10) :
   titre exact · 14 barres / 28 segments (valeurs, couleurs, empilement, hauteurs linéaires à zéro, largeur 0,7 an) · 14 graduations x · graduations y 0–500 ·
   libellé d'axe · légende directe (3 lignes exactes, couleurs, graisses) · étiquettes de 2023 « 228 kt / 55 % » et « 188 kt / 45 % » centrées sur leur segment ·
   KPI « 55 % » et points 01 / 02 / 03 · états 0 / 1 / 2 · info-bulles (années, étiquettes, KPI, légende) · isolement d'une série (légende, segment, clavier) ·
   bouton « Part des autres usages par année » · aller-retour d'étapes · ?print · mouvement réduit · 1280×720 et 2560×1440 · prédiction · console propre. */
const { deck, loadData, suite, hoverTip, norm, rgb, roundTrip, enterFrames } = require('./_extras-a-lib');
const T = suite('bilan-sucre');
const D = loadData('bilan-sucre');
const ID = 'bilan-sucre', R = '#slide-bilan-sucre';

/** Lit le DOM de la slide (dans la page). */
function grab() {
  const root = document.querySelector('#slide-bilan-sucre');
  const cs = el => getComputedStyle(el);
  const q = s => Array.from(root.querySelectorAll(s));
  const f = (el, a) => parseFloat(el.getAttribute(a));
  const shown = el => cs(el).display !== 'none';
  const rect = el => ({ year: +el.dataset.year, series: el.dataset.series, value: +el.dataset.value, x: f(el, 'x'), w: f(el, 'width'), y: f(el, 'y'), h: f(el, 'height'), fill: cs(el).fill, op: +el.getAttribute('opacity') });
  const card = root.querySelector('.h-chart'), panelEl = root.querySelector('.h-panel');
  const svg = root.querySelector('.chart-zone svg');
  const legGroup = k => root.querySelector('.leg-' + k);
  return {
    title: root.querySelector('.h-title').textContent, subtitle: root.querySelector('.x-sub').textContent, source: root.querySelector('.h-source').textContent,
    food: q('.bar-food').map(rect), other: q('.bar-other').map(rect),
    yBase: f(root.querySelector('.spine-x'), 'y1'), gridY: q('.grid line').map(l => f(l, 'y1')).sort((a, b) => b - a),
    xTicks: q('.ticks-x text').map(t => ({ t: t.textContent, x: f(t, 'x'), size: parseFloat(cs(t).fontSize) })),
    yTicks: q('.ticks-y text').map(t => ({ t: t.textContent, size: parseFloat(cs(t).fontSize) })),
    axisTitle: root.querySelector('.axis-title').textContent, axisTitleSize: parseFloat(cs(root.querySelector('.axis-title')).fontSize),
    legend: q('.legend-line').map(t => ({ key: t.dataset.key, text: t.textContent, fill: cs(t).fill, weight: +cs(t).fontWeight, size: parseFloat(cs(t).fontSize), y: f(t, 'y'), x: f(t, 'x'), op: +t.getAttribute('opacity') })),
    legLive: { food: legGroup('food').getAttribute('tabindex'), other: legGroup('other').getAttribute('tabindex') },
    ends: q('.end-label').map(t => ({ role: t.dataset.role, lines: Array.from(t.querySelectorAll('tspan')).map(s => s.textContent), ys: Array.from(t.querySelectorAll('tspan')).map(s => f(s, 'y')), x: f(t.querySelector('tspan'), 'x'),
      fill: cs(t).fill, weight: +cs(t).fontWeight, size: parseFloat(cs(t).fontSize), shown: shown(t), op: +cs(t).opacity, label: t.dataset.label })),
    pct: q('.pct-label').map(t => ({ year: +t.dataset.year, text: t.textContent, value: +t.dataset.value, fill: cs(t).fill, shown: shown(t), op: +cs(t).opacity })),
    toggle: { shown: shown(root.querySelector('.pct-toggle')), pressed: root.querySelector('.pct-toggle').getAttribute('aria-pressed'), text: root.querySelector('.pct-toggle text').textContent },
    iso: { food: svg.classList.contains('iso-food'), other: svg.classList.contains('iso-other'), opFood: +cs(root.querySelector('.seg-food')).opacity, opOther: +cs(root.querySelector('.seg-other')).opacity,
      pressed: { food: legGroup('food').getAttribute('aria-pressed'), other: legGroup('other').getAttribute('aria-pressed') } },
    cardTop: parseFloat(card.style.top), subTop: parseFloat(root.querySelector('.x-sub').style.top),
    panelIn: panelEl.classList.contains('is-in'),
    kpi: root.querySelector('.h-kpi').textContent, kpiIn: root.querySelector('.h-kpi').classList.contains('is-in'), kpiLabel: root.querySelector('.h-kpi-label').textContent,
    kicker: root.querySelector('.x-kicker').textContent,
    points: q('.h-point').map(p => ({ num: p.querySelector('.h-point-num').textContent, text: p.querySelector('.hv-point-text').textContent, lead: (p.querySelector('.hv-point-text b') || {}).textContent || '', in: p.classList.contains('is-in') })),
    svgLabel: svg.getAttribute('aria-label'), svgBox: svg.getBoundingClientRect().toJSON(), cardBox: card.getBoundingClientRect().toJSON(),
    accent: cs(root.querySelector('.h-acc')).color, accentText: root.querySelector('.h-acc').textContent,
    subRight: (() => { const r = document.createRange(); r.selectNodeContents(root.querySelector('.x-sub')); return r.getBoundingClientRect().right; })()
  };
}

(async () => {
  const { browser, page } = await deck.open({ query: 'test=1' });
  const OLIVE = rgb('#6E963D'), ORANGE = rgb('#B9782D'), GREY = rgb('#5E5B52');
  const bars = D.bars, F = D.facts, years = bars.map(b => b.year);

  /* ═══ État final (2) : figure d'origine + bande olive ═══ */
  T.section('état 2 (final)');
  await deck.go(page, ID, 2);
  let s = await page.evaluate(grab);
  T.eq('titre exact', norm(s.title), D.meta.title);
  T.eq('« Plus de la moitié » en mot-clé (olive)', [s.accentText, s.accent], ['Plus de la moitié', rgb('#648B33')]);
  T.eq('sous-titre d\'origine', norm(s.subtitle), D.meta.subtitleOriginal);
  T.ok('le sous-titre tient sur une ligne avant le bloc olive (x < 1496)', s.subRight < 1496, String(s.subRight));
  T.eq('source d\'origine', norm(s.source), D.meta.sourceOriginal);
  T.eq('14 barres, 2010 → 2023', s.food.map(b => b.year), years);
  T.eq('28 segments : 14 verts (alimentation) + 14 orange (autres usages)', [s.food.length, s.other.length], [14, 14]);
  T.eq('alimentation : 124, 129, 134, 139, 145, 150, 153, 158, 162, 171, 178, 195, 201, 188 kt', s.food.map(b => b.value), [124, 129, 134, 139, 145, 150, 153, 158, 162, 171, 178, 195, 201, 188]);
  T.eq('autres usages : 65, 66, 41, 25, 64, 74, 56, 93, 63, 180, 276, 155, 295, 228 kt', s.other.map(b => b.value), [65, 66, 41, 25, 64, 74, 56, 93, 63, 180, 276, 155, 295, 228]);
  T.eq('data-value = fichier de données', [s.food.map(b => b.value), s.other.map(b => b.value)], [bars.map(b => b.foodKt), bars.map(b => b.otherKt)]);
  T.ok('couleurs : alimentation #6E963D (olive, pas le vert du thé), autres usages #B9782D', s.food.every(b => b.fill === OLIVE) && s.other.every(b => b.fill === ORANGE));
  // échelle y relue sur la grille (linéaire, à zéro) : 100 → 500 kt
  const perKt = (s.yBase - s.gridY[s.gridY.length - 1]) / 500;
  T.eq('grille horizontale : 100, 200, 300, 400, 500 (5 traits, pas de grille verticale)', [s.gridY.length], [5]);
  T.ok('grille régulière (100 kt par graduation)', s.gridY.every((g, i) => Math.abs(s.yBase - g - (i + 1) * 100 * perKt) < 0.5));
  s.food.forEach((b, i) => {
    const o = s.other[i];
    T.near('hauteur du vert ' + b.year + ' = ' + b.value + ' kt (linéaire, à zéro)', b.h / perKt, b.value, 0.05);
    T.near('segment orange ' + b.year + ' = ' + o.value + ' kt, posé sur le vert', o.h / perKt, o.value, 0.05);
    T.near('empilement ' + b.year + ' : le orange commence où finit le vert', (o.y + o.h) - b.y, 0, 0.01);
    T.near('le vert ' + b.year + ' repose sur l\'axe', (b.y + b.h) - s.yBase, 0, 0.01);
  });
  T.eq('hauteurs de pile : 189, 195, 175, 164, 209, 224, 209, 251, 225, 351, 454, 350, 496, 416 kt', s.food.map((b, i) => Math.round((b.h + s.other[i].h) / perKt)), [189, 195, 175, 164, 209, 224, 209, 251, 225, 351, 454, 350, 496, 416]);
  const pitch = s.food[1].x - s.food[0].x;
  T.ok('pas annuel constant, barre = 0,7 an', s.food.every((b, i) => Math.abs(b.x - s.food[0].x - i * pitch) < 0.01) && s.food.every(b => Math.abs(b.w - 0.7 * pitch) < 0.01) && s.other.every((b, i) => b.x === s.food[i].x && b.w === s.food[i].w));
  T.eq('14 graduations x : 2010, 11 … 22, 2023 (toutes étiquetées)', s.xTicks.map(t => t.t), D.axis.x.tickLabels);
  T.ok('graduations ≥ 22 px, centrées sous la barre', s.xTicks.every((t, i) => t.size >= 22 && Math.abs(t.x - (s.food[i].x + s.food[i].w / 2)) < 0.01) && s.yTicks.every(t => t.size >= 22));
  T.eq('graduations y : 0, 100 … 500 (pas de 540)', s.yTicks.map(t => t.t), ['0', '100', '200', '300', '400', '500']);
  T.eq('libellé d\'axe (horizontal, en haut à gauche)', s.axisTitle, D.axis.y.label);
  T.ok('libellé d\'axe 24 px', s.axisTitleSize >= 24);
  T.eq('légende directe : 3 lignes dans l\'ordre, textes exacts', s.legend.map(l => norm(l.text)), D.annotations.legend.map(l => l.text));
  T.ok('légende : orange gras / orange normal / vert olive gras, ≥ 24 px', s.legend[0].fill === ORANGE && s.legend[1].fill === ORANGE && s.legend[2].fill === OLIVE && s.legend[0].weight >= 700 && s.legend[1].weight === 400 && s.legend[2].weight >= 700 && s.legend.every(l => l.size >= 24 && l.op === 1));
  T.ok('légende : lignes de haut en bas à interligne 31 px, alignées à gauche', s.legend.every((l, i) => i === 0 || (Math.abs(l.y - s.legend[i - 1].y - 31) < 0.01 && l.x === s.legend[0].x)));
  T.ok('légende au-dessus de toutes les barres qu\'elle survole (2010 → 2018) : pas de chevauchement', (() => { const lowest = s.legend[2].y + 8; const top2018 = s.food[8].y + 0 - s.other[8].h; return lowest < top2018; })());
  const e = Object.fromEntries(s.ends.map(x => [x.role, x]));
  T.eq('étiquette de fin orange : « 228 kt » / « 55 % »', e.other.lines.map(norm), ['228 kt', '55 %']);
  T.eq('étiquette de fin vert olive : « 188 kt » / « 45 % »', e.food.lines.map(norm), ['188 kt', '45 %']);
  T.ok('étiquettes : gras 26 px, orange et vert olive', e.other.fill === ORANGE && e.food.fill === OLIVE && e.other.weight >= 700 && e.food.weight >= 700 && e.other.size >= 26 && e.food.size >= 26);
  const mid = en => (en.ys[0] + en.ys[1]) / 2 - 8.5;                  // centre du bloc de 2 lignes (lignes de base − demi-hauteur des chiffres)
  T.near('« 228 kt / 55 % » centrée sur le segment orange 2023 (188 + 228 ÷ 2 = 302 kt)', (s.yBase - mid(e.other)) / perKt, 302, 1.2);
  T.near('« 188 kt / 45 % » centrée sur le segment vert 2023 (188 ÷ 2 = 94 kt)', (s.yBase - mid(e.food)) / perKt, 94, 1.2);
  T.ok('étiquettes à droite de la barre 2023 (≥ 12 px)', e.other.x - (s.food[13].x + s.food[13].w) >= 12 && e.food.x === e.other.x, JSON.stringify([e.other.x, s.food[13].x + s.food[13].w]));
  T.ok('aucune autre étiquette de valeur sur les barres (parts masquées par défaut)', s.pct.every(p => !p.shown) && s.toggle.pressed === 'false');
  T.eq('KPI « 55 % »', norm(s.kpi), D.panelOriginal.kpi);
  T.eq('KPI : légende d\'origine', norm(s.kpiLabel), D.panelOriginal.kpiLabel);
  T.eq('intitulé d\'origine « Ce qu\'il faut retenir »', s.kicker, D.panelOriginal.heading);
  T.eq('points 01 / 02 / 03', s.points.map(p => p.num), ['01', '02', '03']);
  T.eq('points : textes d\'origine', s.points.map(p => norm(p.text)), D.panelOriginal.points.map(p => norm(p.lead + ' ' + p.text)));
  T.eq('points : intitulés en gras', s.points.map(p => norm(p.lead)), D.panelOriginal.points.map(p => p.lead));
  T.ok('état final : carte en haut (322), bande olive visible, bouton des parts visible', s.cardTop === 322 && s.panelIn && s.kpiIn && s.points.every(p => p.in) && s.toggle.shown);
  T.ok('aria-label du graphique : 188 kt, 228 kt, 55 %', /188 kt/.test(s.svgLabel) && /228 kt/.test(s.svgLabel) && /55 %/.test(s.svgLabel), s.svgLabel);
  T.ok('le graphique tient dans sa carte', s.svgBox.left >= s.cardBox.left && s.svgBox.right <= s.cardBox.right + 1 && s.svgBox.bottom <= s.cardBox.bottom + 1);

  /* ═══ États 0 et 1 ═══ */
  T.section('états 0 et 1');
  await deck.go(page, ID, 1);
  s = await page.evaluate(grab);
  T.ok('état 1 : barres vertes + segments orange complets, légende complète, étiquettes de 2023 et bande olive cachées, carte abaissée',
    s.food.every((b, i) => b.h > 0) && s.other.every(b => b.h > 0) && s.legend.every(l => l.op === 1) && s.ends.every(x => !x.shown) && !s.panelIn && !s.kpiIn && s.cardTop === 322 + 118 && !s.toggle.shown, JSON.stringify([s.cardTop, s.panelIn, s.ends.map(x => x.shown)]));
  await deck.go(page, ID, 0);
  s = await page.evaluate(grab);
  T.ok('état 0 : 14 barres vertes, aucun segment orange', s.food.every(b => b.h > 0) && s.other.every(b => b.h === 0));
  T.ok('état 0 : seule la légende verte, étiquettes de 2023 cachées', s.legend[2].op === 1 && s.legend[0].op === 0 && s.legend[1].op === 0 && s.ends.every(x => !x.shown));
  T.ok('état 0 : mise en page stable (mêmes abscisses et mêmes bases que l\'état final)', s.food.every((b, i) => Math.abs(b.x - s.food[0].x - i * pitch) < 0.01) && Math.abs(s.food[0].y + s.food[0].h - s.yBase) < 0.01);
  T.ok('état 0 : légendes non focalisables tant que la série n\'est pas là', s.legLive.other === '-1' && s.legLive.food === '0');

  /* ═══ Interactions ═══ */
  T.section('interactions');
  await deck.go(page, ID, 2);
  const band = y => R + ' .band[data-year="' + y + '"]';
  let tip = await hoverTip(page, band(2017), 0.5, 0.9);
  T.ok('survol 2017 : alimentation 158 kt (63 %) · autres usages 93 kt (37 %) · disponibilité 251 kt · importations 516 kt · stocks +264 kt (en hausse)',
    tip && ['2017', '158 kt (63 %)', '93 kt (37 %)', '251 kt', '516 kt', '+264 kt', 'stocks en hausse'].every(t => norm(tip.text).includes(t)), tip && norm(tip.text));
  T.ok('l\'info-bulle reste dans la scène', tip && tip.box.left >= 0 && tip.box.right <= 1920 && tip.box.top >= 0 && tip.box.bottom <= 1080, JSON.stringify(tip && tip.box));
  s = await page.evaluate(grab);
  T.ok('survol : la barre 2017 reste nette, les autres à 60 %', s.food[7].op === 1 && s.other[7].op === 1 && s.food[3].op === 0.6 && s.other[12].op === 0.6, JSON.stringify([s.food[7].op, s.food[3].op]));
  tip = await hoverTip(page, band(2023), 0.5, 0.9);
  T.ok('survol 2023 : 188 kt (45 %) · 228 kt (55 %) · 416 kt · variation de stocks +1 kt (sans « en hausse »)', tip && ['188 kt (45 %)', '228 kt (55 %)', '416 kt', '+1 kt'].every(t => norm(tip.text).includes(t)) && !/stocks en/.test(norm(tip.text)), tip && norm(tip.text));
  tip = await hoverTip(page, band(2013), 0.5, 0.9);
  T.ok('survol 2013 : 139 kt (85 %) · 25 kt (15 %) · 164 kt · stocks −79 kt (en baisse)', tip && ['139 kt (85 %)', '25 kt (15 %)', '164 kt', '−79 kt', 'stocks en baisse'].every(t => norm(tip.text).includes(t)), tip && norm(tip.text));
  tip = await hoverTip(page, band(2020), 0.5, 0.9);
  T.ok('survol 2020 : 61 % (autres usages), stocks 0 kt', tip && ['178 kt (39 %)', '276 kt (61 %)', '455 kt', 'stocks : 0 kt'].every(t => norm(tip.text).includes(t)), tip && norm(tip.text));
  await page.mouse.move(5, 5); await page.waitForTimeout(100);
  s = await page.evaluate(grab);
  T.ok('plus d\'estompage ni d\'info-bulle hors du graphique', s.food.every(b => b.op === 1) && !(await page.evaluate(() => document.querySelector('#slide-bilan-sucre .atay-tip.is-on'))));
  tip = await hoverTip(page, R + ' .end-hit[data-role="other"]');
  T.ok('survol de « 228 kt / 55 % » : 228 ÷ 416 = 54,8 % → 55 % et 188 ÷ 416 = 45,2 % → 45 %', tip && ['228 ÷ 416 = 54,8 % → 55 %', '188 ÷ 416 = 45,2 % → 45 %'].every(t => norm(tip.text).includes(t)), tip && norm(tip.text));
  tip = await hoverTip(page, R + ' .h-kpi');
  T.ok('survol de « 55 % » (KPI) : le même calcul', tip && norm(tip.text).includes('228 ÷ 416 = 54,8 % → 55 %'), tip && norm(tip.text));
  tip = await hoverTip(page, R + ' .leg-other .hit');
  T.ok('survol de la légende orange : poste d\'équilibrage, hypothèses à vérifier', tip && ['poste d\'équilibrage de la méthode FAO, pas une mesure', 'Hypothèses à vérifier', 'réexportations informelles'].every(t => norm(tip.text).replace(/’/g, '\'').includes(t)), tip && norm(tip.text));
  tip = await hoverTip(page, R + ' .leg-food .hit');
  T.ok('survol de la légende verte : 124 kt → 201 kt, 188 kt en 2023, +3,3 % par an', tip && ['124 kt', '201 kt', '188 kt', '+3,3 % par an'].every(t => norm(tip.text).includes(t)), tip && norm(tip.text));
  await page.mouse.move(5, 5);
  // Isolement d'une série : légende, segment, clavier.
  await page.locator(R + ' .leg-food').first().click();
  s = await page.evaluate(grab);
  T.ok('clic sur la légende verte : l\'alimentation est isolée (autres usages à 20 %), aria-pressed', s.iso.food && !s.iso.other && s.iso.opOther === 0.2 && s.iso.opFood === 1 && s.iso.pressed.food === 'true' && s.iso.pressed.other === 'false', JSON.stringify(s.iso));
  T.eq('le clic ne change pas de slide', (await deck.state(page)).id, ID);
  await page.mouse.move(5, 5);
  await page.locator(R + ' .leg-food').first().click();
  s = await page.evaluate(grab);
  T.ok('second clic : retour aux deux séries', !s.iso.food && !s.iso.other && s.iso.opOther === 1 && s.iso.opFood === 1 && s.iso.pressed.food === 'false');
  await page.mouse.move(5, 5);
  await page.locator(R + ' .leg-other').first().click();
  s = await page.evaluate(grab);
  T.ok('clic sur la légende orange : les autres usages sont isolés (alimentation à 20 %)', s.iso.other && s.iso.opFood === 0.2 && s.iso.opOther === 1 && s.iso.pressed.other === 'true');
  await page.locator(R + ' .leg-other').first().click();
  const seg = async (series, year) => page.evaluate(([se, y]) => { const r = document.querySelector('#slide-bilan-sucre .bar-' + se + '[data-year="' + y + '"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, [series, year]);
  let pt = await seg('other', 2020);
  await page.mouse.click(pt.x, pt.y);
  s = await page.evaluate(grab);
  T.ok('clic sur un segment orange (2020) : les autres usages sont isolés', s.iso.other && !s.iso.food);
  pt = await seg('food', 2015);
  await page.mouse.click(pt.x, pt.y);
  s = await page.evaluate(grab);
  T.ok('clic sur un segment vert (2015) : bascule sur l\'alimentation', s.iso.food && !s.iso.other);
  await page.mouse.click(pt.x, pt.y);
  s = await page.evaluate(grab);
  T.ok('second clic sur le même segment : retour', !s.iso.food && !s.iso.other);
  await page.mouse.move(5, 5);
  await page.evaluate(sel => document.querySelector(sel).focus(), R + ' .leg-food');
  await page.keyboard.press('Enter');
  s = await page.evaluate(grab);
  T.ok('clavier : Entrée sur la légende verte isole la série, sans avancer', s.iso.food && (await deck.state(page)).step === 2);
  await page.keyboard.press('Escape');
  s = await page.evaluate(grab);
  T.ok('clavier : Échap lève l\'isolement', !s.iso.food && !s.iso.other);
  await page.evaluate(() => document.activeElement.blur());
  await page.evaluate(sel => document.querySelector(sel).focus(), R + ' .band[tabindex="0"]');
  const k0 = await page.evaluate(() => document.activeElement.dataset.year);
  await page.keyboard.press('ArrowRight');
  const k1 = await page.evaluate(() => document.activeElement.dataset.year);
  T.ok('clavier : → passe à l\'année suivante (info-bulle), sans changer de slide', +k1 === +k0 + 1 && (await deck.state(page)).step === 2 && (await page.evaluate(() => !!document.querySelector('#slide-bilan-sucre .atay-tip.is-on'))), k0 + ' → ' + k1);
  await page.keyboard.press('Escape'); await page.evaluate(() => document.activeElement.blur());
  // Bouton des parts.
  await page.locator(R + ' .pct-toggle').first().click();
  s = await page.evaluate(grab);
  T.eq('bouton « Part des autres usages par année » : 34, 34, 24, 15, 31, 33, 27, 37, 28, 51, 61, 44, 59, 55 %', s.pct.map(p => p.value), [34, 34, 24, 15, 31, 33, 27, 37, 28, 51, 61, 44, 59, 55]);
  T.ok('parts affichées au-dessus des barres, « plus de la moitié » en orange (2019, 2020, 2022, 2023)', s.pct.every(p => p.shown && p.op === 1) && s.pct.every(p => (F.yearsOtherAbove50.includes(p.year)) === (p.fill === ORANGE)) && s.toggle.pressed === 'true', JSON.stringify(s.pct.filter(p => p.fill === ORANGE).map(p => p.year)));
  T.eq('parts : texte « 34 % » avec espace insécable', s.pct.map(p => norm(p.text)), s.pct.map(p => p.value + ' %'));
  await page.mouse.move(5, 5);
  await page.locator(R + ' .pct-toggle').first().click();
  s = await page.evaluate(grab);
  T.ok('second clic : parts masquées', s.pct.every(p => !p.shown) && s.toggle.pressed === 'false');

  /* ═══ Aller-retour, entrée, ?print, mouvement réduit, tailles ═══ */
  await browser.close();
  await roundTrip(T, ID, { x: 270, y: 290, width: 1220, height: 730 });
  await enterFrames(T, ID);

  T.section('?print · mouvement réduit · 1280×720 · 2560×1440');
  const pr = await deck.open({ query: 'print' });
  await pr.page.waitForSelector('body[data-ready="1"]');
  const printed = await pr.page.evaluate(grab);
  T.ok('?print : état final complet (28 segments, étiquettes de 2023, KPI « 55 % », 3 points, carte en haut)', printed.other.every(b => b.h > 0) && printed.ends.every(x => x.shown && x.op === 1 && norm(x.lines[0]) !== '0 kt') && norm(printed.kpi) === '55 %'
    && printed.points.length === 3 && printed.cardTop === 322, JSON.stringify([printed.kpi, printed.cardTop]));
  T.eq('?print : étiquettes finales exactes', printed.ends.map(x => x.lines.map(norm)), [['228 kt', '55 %'], ['188 kt', '45 %']]);
  await pr.browser.close();
  const rm = await deck.open({ query: '', reducedMotion: true });
  await rm.page.evaluate(() => ATAY.engine.go('bilan-sucre', 0, { animate: true })); await rm.page.evaluate(() => ATAY.engine.settled(5000));
  const red0 = await rm.page.evaluate(grab);
  T.ok('mouvement réduit : état 0 complet tout de suite (barres vertes, pas d\'orange)', red0.food.every(b => b.h > 0) && red0.other.every(b => b.h === 0));
  await rm.page.evaluate(() => ATAY.engine.go('bilan-sucre', 2, { animate: true })); await rm.page.evaluate(() => ATAY.engine.settled(5000));
  const red2 = await rm.page.evaluate(grab);
  T.ok('mouvement réduit : état 2 complet tout de suite (segments orange, étiquettes, bande olive, carte en haut)', red2.other.every(b => b.h > 0) && red2.ends.every(x => x.shown && norm(x.lines[0]) !== '0 kt') && red2.panelIn && red2.cardTop === 322);
  await rm.browser.close();
  const box = async o => o.page.evaluate(() => { const st = document.querySelector('#stage').getBoundingClientRect(), b = document.querySelector('#slide-bilan-sucre .chart-zone svg').getBoundingClientRect(), c = document.querySelector('#slide-bilan-sucre .h-chart').getBoundingClientRect(); return { sw: st.width, l: (b.left - st.left) / st.width * 1920, r: (b.right - st.left) / st.width * 1920, cl: (c.left - st.left) / st.width * 1920, cr: (c.right - st.left) / st.width * 1920 }; });
  const o19 = await deck.open({ query: 'test=1' }); await deck.go(o19.page, ID, 2); const ref1920 = await box(o19); await o19.browser.close();
  T.ok('1920×1080 : le graphique tient dans sa carte (x 273 → 1755)', ref1920.cl >= 272 && ref1920.cr <= 1756 && ref1920.l >= ref1920.cl && ref1920.r <= ref1920.cr + 1, JSON.stringify(ref1920));
  for (const [w, h] of [[1280, 720], [2560, 1440]]) {
    const sz = await deck.open({ query: 'test=1', w, h }); await deck.go(sz.page, ID, 2);
    const m = await box(sz);
    T.ok(w + '×' + h + ' : scène mise à l\'échelle, graphique au même endroit (x ' + Math.round(m.l) + ' → ' + Math.round(m.r) + ')', Math.abs(m.sw - Math.min(w, h * 16 / 9)) < 2 && Math.abs(m.l - ref1920.l) < 2 && Math.abs(m.r - ref1920.r) < 2, JSON.stringify(m));
    await sz.browser.close();
  }

  /* ═══ Prédiction et définition ═══ */
  T.section('prédiction · définition');
  const { browser: b2, page: p2 } = await deck.open({ query: 'test=1' });
  const def = await p2.evaluate(() => { const d = ATAY.engine.get('bilan-sucre').def; return { steps: d.steps, predict: d.predict, title: d.title }; });
  T.eq('steps : 2', def.steps, 2);
  T.eq('titre de la définition = fichier de données', def.title, D.meta.title);
  const dp = def.predict && JSON.parse(JSON.stringify(def.predict).replace(/&nbsp;/g, ' '));
  T.ok('predict : 4 options (15 %, 25 %, 55 %, 85 %), bonne réponse 55 %', dp && dp.options.map(o => norm(o.t)).join('|') === '15 %|25 %|55 %|85 %' && dp.options.filter(o => o.ok).length === 1 && norm(dp.options.find(o => o.ok).t) === '55 %', JSON.stringify(dp));
  T.ok('predict : explication de la bonne réponse = 228 ÷ 416 (kt), après = poste d\'équilibrage', dp.options.find(o => o.ok).why.includes('228 kt sur 416 kt') && /équilibrage/.test(dp.after));
  T.eq('console propre', deck.errors(p2), []);
  await T.done(b2);
})().catch(e => { console.error(e); process.exit(2); });
