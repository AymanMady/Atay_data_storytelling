#!/usr/bin/env node
/* Spec de fidélité de la slide « par-habitant » : node tools/qa/specs/par-habitant.check.js   (code de sortie 1 si un test échoue)
   Vérifie dans le DOM, contre data/par-habitant.js et tools/reference/chart_specs/par-habitant.md (§10) :
   titre exact · 2 panneaux (titres, 11 points chacun : année, valeur, couleur) · graduations (0–5 pas 1 ; 0–120 pas 20) · années une sur deux + « 2025* » ·
   moyennes (traits orange à 3,655 / 3,563 / 93,26 / 86,49, x de 2014,7 → 2017,3 et 2022,7 → 2025,3, filets à 2016 et 2024, étiquettes exactes) ·
   KPI « +26 % » (pas 27) et points 01 / 02 / 03 · états 0 / 1 / 2 · info-bulles (année, moyenne, KPI) · rappel du calcul · réticule partagé ·
   clavier · aller-retour d'étapes pixel pour pixel · ?print · mouvement réduit · 1280×720 et 2560×1440 · prédiction · console propre. */
const { deck, loadData, suite, hoverTip, norm, rgb, roundTrip, enterFrames } = require('./_extras-a-lib');
const T = suite('par-habitant');
const D = loadData('par-habitant');
const ID = 'par-habitant', R = '#slide-par-habitant';

/** Lit le DOM de la slide (dans la page). */
function grab() {
  const root = document.querySelector('#slide-par-habitant');
  const cs = el => getComputedStyle(el);
  const q = (s, r) => Array.from((r || root).querySelectorAll(s));
  const f = (el, a) => parseFloat(el.getAttribute(a));
  const tr = el => { const m = /translate\(([-\d.e]+)[ ,]+([-\d.e]+)\)\s*(?:scale\(([-\d.e]+)\))?/.exec(el.getAttribute('transform') || ''); return m ? { x: +m[1], y: +m[2], s: m[3] === undefined ? 1 : +m[3] } : null; };
  const shown = el => cs(el).display !== 'none';
  const panel = k => root.querySelector('.panel-' + k);
  const pdata = k => {
    const p = panel(k);
    return {
      title: p.querySelector('.panel-title').textContent, titleFill: cs(p.querySelector('.panel-title')).fill, titleSize: parseFloat(cs(p.querySelector('.panel-title')).fontSize),
      dots: q('.dot', p).map(d => ({ year: +d.dataset.year, value: d.dataset.value, r: f(d, 'r'), fill: cs(d).fill, stroke: cs(d).stroke, tr: tr(d), shown: shown(d), op: +d.getAttribute('opacity'), prov: d.dataset.provisional || null })),
      curve: { stroke: cs(p.querySelector('.curve')).stroke, w: parseFloat(cs(p.querySelector('.curve')).strokeWidth), shown: shown(p.querySelector('.curve')), off: f(p.querySelector('.curve'), 'stroke-dashoffset'), len: f(p.querySelector('.curve'), 'stroke-dasharray') },
      gridY: q('.grid line', p).map(l => f(l, 'y1')).sort((a, b) => a - b),
      yTicks: q('.ticks-y text', p).map(t => ({ t: t.textContent, y: f(t, 'y'), size: parseFloat(cs(t).fontSize), fill: cs(t).fill })),
      xTicks: q('.ticks-x text', p).map(t => ({ t: t.textContent, x: f(t, 'x'), size: parseFloat(cs(t).fontSize) })),
      means: q('.mean', p).map(m => ({
        period: m.dataset.period, value: m.dataset.value, pressed: m.getAttribute('aria-pressed'), tab: m.getAttribute('tabindex'),
        seg: { x1: f(m.querySelector('.mean-seg'), 'x1'), x2: f(m.querySelector('.mean-seg'), 'x2'), y: f(m.querySelector('.mean-seg'), 'y1'), stroke: cs(m.querySelector('.mean-seg')).stroke, w: parseFloat(cs(m.querySelector('.mean-seg')).strokeWidth), shown: shown(m.querySelector('.mean-seg')), x0d: m.querySelector('.mean-seg').dataset.x0, x1d: m.querySelector('.mean-seg').dataset.x1 },
        guide: { x: f(m.querySelector('.mean-guide'), 'x1'), y1: f(m.querySelector('.mean-guide'), 'y1'), y2: f(m.querySelector('.mean-guide'), 'y2'), dash: m.querySelector('.mean-guide').getAttribute('stroke-dasharray'), stroke: cs(m.querySelector('.mean-guide')).stroke, shown: shown(m.querySelector('.mean-guide')) },
        label: q('.mean-label tspan', m).map(t => t.textContent), labelFill: cs(m.querySelector('.mean-label')).fill, labelSize: parseFloat(cs(m.querySelector('.mean-label')).fontSize),
        labelWeight: cs(m.querySelector('.mean-label')).fontWeight, labelOp: +cs(m.querySelector('.mean-label')).opacity, labelShown: shown(m.querySelector('.mean-label'))
      })),
      halos: q('.halo', p).map(h => ({ year: +h.dataset.year, shown: shown(h) })),
      guides: q('.guide-layer line', p).map(l => +l.getAttribute('opacity'))
    };
  };
  const card = root.querySelector('.h-chart'), panelEl = root.querySelector('.h-panel');
  return {
    title: root.querySelector('.h-title').textContent, subtitle: root.querySelector('.x-sub').textContent, source: root.querySelector('.h-source').textContent,
    the: pdata('the'), sucre: pdata('sucre'),
    cardTop: parseFloat(card.style.top), subTop: parseFloat(root.querySelector('.x-sub').style.top), blockTop: parseFloat(root.querySelector('.h-block--behind').style.top),
    panelIn: panelEl.classList.contains('is-in'), panelOp: +cs(panelEl).opacity,
    kpi: root.querySelector('.h-kpi').textContent, kpiIn: root.querySelector('.h-kpi').classList.contains('is-in'), kpiLabel: root.querySelector('.h-kpi-label').textContent,
    kicker: root.querySelector('.x-kicker').textContent, kickerIn: root.querySelector('.x-kicker').classList.contains('is-in'),
    points: q('.h-point').map(p => ({ num: p.querySelector('.h-point-num').textContent, text: p.querySelector('.hv-point-text').textContent, lead: (p.querySelector('.hv-point-text b') || {}).textContent || '', in: p.classList.contains('is-in') })),
    svgLabel: root.querySelector('.chart-zone svg').getAttribute('aria-label'),
    svgBox: root.querySelector('.chart-zone svg').getBoundingClientRect().toJSON(), cardBox: card.getBoundingClientRect().toJSON(),
    accent: cs(root.querySelector('.h-acc')).color, accentText: root.querySelector('.h-acc').textContent
  };
}

(async () => {
  const { browser, page } = await deck.open({ query: 'test=1' });
  const P = { the: D.panels[0], sucre: D.panels[1] };
  const TEA = rgb('#086536'), SUGAR = rgb('#6E963D'), ORANGE = rgb('#B9782D');
  const dec = { the: 3, sucre: 2 };

  /* ═══ État final (2) : figure d'origine + bande olive ═══ */
  T.section('état 2 (final)');
  await deck.go(page, ID, 2);
  let s = await page.evaluate(grab);
  T.eq('titre exact', norm(s.title), D.meta.title);
  T.eq('« rien ne bouge » en mot-clé (couleur olive)', [s.accentText, s.accent], ['rien ne bouge', rgb('#648B33')]);
  T.eq('sous-titre d\'origine', norm(s.subtitle), D.meta.subtitleOriginal);
  T.ok('source d\'origine (+ note « 2025 provisoire »)', norm(s.source).startsWith(D.meta.sourceOriginal) && /2025/.test(norm(s.source).slice(D.meta.sourceOriginal.length)), s.source);
  for (const k of ['the', 'sucre']) {
    const p = P[k], g = s[k], col = k === 'the' ? TEA : SUGAR;
    T.eq('panneau « ' + p.title + ' » : titre', g.title, p.title);
    T.ok(k + ' : titre en ' + (k === 'the' ? '#086536' : '#6E963D') + ', gras 28 px', g.titleFill === col && g.titleSize === 28);
    T.eq(k + ' : 11 points, 2015 → 2025', g.dots.map(d => d.year), [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]);
    T.eq(k + ' : data-value = fichier de données (' + dec[k] + ' décimales)', g.dots.map(d => d.value), p.points.map(d => d.value.toFixed(dec[k])));
    T.ok(k + ' : courbe ' + (k === 'the' ? '#086536' : '#6E963D') + ' de 5 px, marqueurs Ø 15 de même couleur', g.curve.stroke === col && g.curve.w === 5 && g.dots.every(d => d.r === 7.5 && d.stroke === col));
    T.ok(k + ' : 10 marqueurs pleins, 2025 creux (blanc) et signalé provisoire', g.dots.slice(0, 10).every(d => d.fill === col && !d.prov) && g.dots[10].fill === 'rgb(255, 255, 255)' && g.dots[10].prov === 'true');
    T.ok(k + ' : courbe entièrement tracée (état final)', g.curve.off === 0 && g.dots.every(d => d.shown && d.op === 1));
    const ticks = p.yAxis.ticks;
    T.eq(k + ' : graduations y ' + ticks.join(', '), g.yTicks.map(t => t.t), ticks.map(t => String(t)));
    T.ok(k + ' : graduations ≥ 22 px, grise #5E5B52', g.yTicks.every(t => t.size >= 22 && t.fill === rgb('#5E5B52')) && g.xTicks.every(t => t.size >= 22));
    T.eq(k + ' : années une sur deux, « 2025* » à la fin', g.xTicks.map(t => t.t), ['2015', '2017', '2019', '2021', '2023', '2025*']);
    T.eq(k + ' : grille horizontale aux graduations (sans zéro)', g.gridY.length, ticks.length - 1);
    // échelle y : relue sur les graduations (linéaire, à zéro) ; échelle x : relue sur les marqueurs
    const yPer = (g.yTicks[0].y - g.yTicks[g.yTicks.length - 1].y) / (ticks[ticks.length - 1] - ticks[0]);
    const yAt = v => g.yTicks[0].y - 0.33 * 22 - (v - ticks[0]) * yPer;     // y du marqueur = ordonnée de la graduation (texte décalé de 0,33 × 22)
    g.dots.forEach((d, i) => T.near(k + ' : position verticale ' + d.year, (d.tr.y - yAt(p.points[i].value)), 0, 0.6));
    const xPer = (g.dots[10].tr.x - g.dots[0].tr.x) / 10;
    T.ok(k + ' : pas annuel constant', g.dots.every((d, i) => Math.abs(d.tr.x - g.dots[0].tr.x - i * xPer) < 0.01));
    const xAt = yr => g.dots[0].tr.x + (yr - 2015) * xPer;
    p.averages.forEach((a, j) => {
      const m = g.means[j];
      T.eq(k + ' : moyenne ' + a.from + '–' + a.to + ' : étiquette exacte', m.label.map(norm), [a.title, a.valueLabel]);
      T.ok(k + ' : trait épais orange #B9782D de 8 px, étiquette orange gras 24 px', m.seg.stroke === ORANGE && m.seg.w === 8 && m.guide.stroke === ORANGE && m.labelFill === ORANGE && m.labelSize === 24 && +m.labelWeight >= 700);
      T.near(k + ' : trait à y = ' + a.value.toFixed(3) + ' (data-value)', +m.value, a.value, 0.0006);
      T.near(k + ' : trait ' + a.from + '–' + a.to + ' à la bonne hauteur', m.seg.y - yAt(a.value), 0, 0.6);
      T.near(k + ' : début du trait = x(' + a.segment.x0 + ')', m.seg.x1 - xAt(a.segment.x0), 0, 0.6);
      T.near(k + ' : fin du trait = x(' + a.segment.x1 + ')', m.seg.x2 - xAt(a.segment.x1), 0, 0.6);
      T.near(k + ' : filet pointillé à x = ' + a.guide.x, m.guide.x - xAt(a.guide.x), 0, 0.6);
      T.ok(k + ' : filet pointillé de la moyenne (' + a.guide.y1.toFixed(2) + ') à ' + a.guide.y0, /\d/.test(m.guide.dash) && Math.abs(m.guide.y2 - yAt(a.guide.y0)) < 0.7 && Math.abs(m.guide.y1 - yAt(a.value)) < 0.7, JSON.stringify(m.guide));
      T.eq(k + ' : 3 halos sur les points de la période', g.halos.filter(h => h.year >= a.from && h.year <= a.to && h.shown).length, 3);
    });
  }
  T.eq('moyennes : valeurs lues (3,65 → 3,56 kg thé ; 93 → 86 kg sucre)', [s.the.means, s.sucre.means].map(ms => ms.map(m => norm(m.label[1]))), [['3,65 kg/hab.', '3,56 kg/hab.'], ['93 kg/hab.', '86 kg/hab.']]);
  // Les deux échelles y sont INDÉPENDANTES (0–5 et 0–120/130) : le plafond du sucre est 130 (pas de graduation « 130 »).
  T.ok('pas d\'étiquette de valeur sur les points, pas de légende', !(await page.evaluate(() => /kg\/hab\.\s*\d|légende/i.test(document.querySelector('#slide-par-habitant .dots').textContent))));
  T.ok('aria-label du graphique : 3,65 → 3,56 kg ; 93 → 86 kg', /3,65 à 3,56 kg/.test(s.svgLabel) && /93 à 86 kg/.test(s.svgLabel), s.svgLabel);
  T.eq('KPI « +26 % » (et pas 27)', norm(s.kpi), D.panelOriginal.kpi);
  T.eq('KPI : légende d\'origine', norm(s.kpiLabel), D.panelOriginal.kpiLabel);
  T.eq('intitulé d\'origine « Ce qu\'il faut retenir »', s.kicker, D.panelOriginal.heading);
  T.eq('points 01 / 02 / 03 : numéros', s.points.map(p => p.num), ['01', '02', '03']);
  T.eq('points : textes d\'origine (lead en gras + texte)', s.points.map(p => norm(p.text)), D.panelOriginal.points.map(p => norm((p.lead ? p.lead + ' ' : '') + p.text)));
  T.eq('points : « Volumes : » et « Par habitant : » en gras, le 3e sans intitulé', s.points.map(p => norm(p.lead)), ['Volumes :', 'Par habitant :', '']);
  T.ok('état final : carte en haut (322), bande olive et points visibles', s.cardTop === 322 && s.panelIn && s.kpiIn && s.kickerIn && s.points.every(p => p.in), JSON.stringify([s.cardTop, s.panelIn]));
  T.ok('la carte et ses éléments sont dans la scène', s.cardBox.left >= 0 && s.cardBox.right <= 1920 && s.svgBox.left >= s.cardBox.left && s.svgBox.right <= s.cardBox.right + 1 && s.svgBox.bottom <= s.cardBox.bottom + 1);

  /* ═══ États 0 et 1 ═══ */
  T.section('états 0 et 1');
  await deck.go(page, ID, 1);
  s = await page.evaluate(grab);
  T.ok('état 1 : moyennes complètes (4 traits, 4 filets, 4 étiquettes), carte abaissée, bande olive cachée',
    [s.the, s.sucre].every(g => g.means.every(m => m.seg.shown && m.guide.shown && m.labelShown && m.labelOp === 1)) && s.cardTop === 322 + 118 && !s.panelIn && !s.kpiIn && s.points.every(p => !p.in), JSON.stringify([s.cardTop, s.panelIn]));
  T.ok('état 1 : sous-titre et bloc olive suivent la carte', s.subTop === 322 - 38 + 118 && s.blockTop === 322 - 57 + 118, JSON.stringify([s.subTop, s.blockTop]));
  await deck.go(page, ID, 0);
  s = await page.evaluate(grab);
  T.ok('état 0 : les deux courbes entières, aucune moyenne', [s.the, s.sucre].every(g => g.curve.off === 0 && g.dots.every(d => d.shown) && g.means.every(m => !m.seg.shown && !m.guide.shown && !m.labelShown)) && s.the.halos.every(h => !h.shown));
  T.ok('état 0 : titres de panneau et axes présents', s.the.title === P.the.title && s.sucre.title === P.sucre.title && s.the.xTicks.length === 6);
  T.ok('état 0 : moyennes non focalisables (tabindex -1)', [s.the, s.sucre].every(g => g.means.every(m => m.tab === '-1')));

  /* ═══ Interactions ═══ */
  T.section('interactions');
  await deck.go(page, ID, 2);
  const band = (k, y) => R + ' .panel-' + k + ' .band[data-year="' + y + '"]';
  let tip = await hoverTip(page, band('the', 2019));
  T.ok('survol 2019 (thé) : 4,16 kg/hab. · 18 580 t ÷ 4 467 708 hab. · sucre 105,6 kg/hab. · 471 929 t', tip && ['2019', '4,16 kg/hab.', '18 580 t ÷ 4 467 708 hab.', '105,6 kg/hab.', '471 929 t'].every(t => norm(tip.text).includes(t)), tip && norm(tip.text));
  T.ok('l\'info-bulle reste dans la scène', tip && tip.box.left >= 0 && tip.box.right <= 1920 && tip.box.top >= 0 && tip.box.bottom <= 1080, JSON.stringify(tip && tip.box));
  s = await page.evaluate(grab);
  T.ok('réticule partagé : le guide apparaît dans les deux panneaux, au même x', s.the.guides.every(o => o === 1) && s.sucre.guides.every(o => o === 1));
  const dimmed = await page.evaluate(() => ({ other: +document.querySelector('#slide-par-habitant .panel-sucre .dot[data-year="2018"]').getAttribute('opacity'), same: +document.querySelector('#slide-par-habitant .panel-sucre .dot[data-year="2019"]').getAttribute('opacity') }));
  T.ok('survol : les autres années s\'estompent (0,55), l\'année survolée reste nette', dimmed.other === 0.55 && dimmed.same === 1, JSON.stringify(dimmed));
  tip = await hoverTip(page, band('sucre', 2025));
  T.ok('survol 2025 (sucre) : provisoire', tip && /provisoire/.test(norm(tip.text)) && /3,69/.test(norm(tip.text)) && /85,5/.test(norm(tip.text)), tip && norm(tip.text));
  tip = await hoverTip(page, band('the', 2015));
  T.ok('survol 2015 : sucre = quantité FAOSTAT', tip && /FAOSTAT/.test(norm(tip.text)) && /2,92/.test(norm(tip.text)) && /99,1 kg/.test(norm(tip.text)), tip && norm(tip.text));
  await page.mouse.move(5, 5); await page.waitForTimeout(100);
  s = await page.evaluate(grab);
  T.ok('plus de réticule ni d\'info-bulle hors du graphique', s.the.guides.every(o => o === 0) && s.sucre.guides.every(o => o === 0) && !(await page.evaluate(() => document.querySelector('#slide-par-habitant .atay-tip.is-on'))));
  const mean = (k, per) => R + ' .panel-' + k + ' .mean[data-period="' + per + '"] rect.hit';
  tip = await hoverTip(page, mean('the', '2015-2017'));
  T.ok('survol de la moyenne 2015–2017 (thé) : 3,65 kg/hab. par an (2,92 · 3,96 · 4,09)', tip && ['Moyenne 2015–2017', '3,65 kg/hab.', '2,92 · 3,96 · 4,09'].every(t => norm(tip.text).includes(t)), tip && norm(tip.text));
  tip = await hoverTip(page, mean('sucre', '2023-2025'));
  T.ok('survol de la moyenne 2023–2025 (sucre) : 86 kg/hab. (75,5 · 98,4 · 85,5)', tip && ['Moyenne 2023–2025', '86 kg/hab.', '75,5 · 98,4 · 85,5'].every(t => norm(tip.text).includes(t)), tip && norm(tip.text));
  T.ok('survol d\'une moyenne : halos des 3 points et trait épaissi', await page.evaluate(() => document.querySelectorAll('#slide-par-habitant .panel-sucre .halo.is-hover').length === 3 && document.querySelector('#slide-par-habitant .panel-sucre .mean.is-hover') !== null));
  await page.mouse.move(5, 5);
  await page.locator(mean('the', '2015-2017')).first().click();
  s = await page.evaluate(grab);
  T.eq('clic sur la moyenne 2015–2017 : rappel du calcul', s.the.means[0].label.map(norm), ['(2,92 + 3,96 + 4,09) ÷ 3', '≈ 3,65 kg/hab.']);
  T.ok('clic : aria-pressed, les autres moyennes inchangées, pas de changement de slide', s.the.means[0].pressed === 'true' && s.the.means[1].label.map(norm).join() === ['moyenne 2023–25', '3,56 kg/hab.'].join() && (await deck.state(page)).id === ID);
  await page.mouse.move(5, 5);
  await page.locator(mean('the', '2015-2017')).first().click();
  s = await page.evaluate(grab);
  T.eq('second clic : étiquette rétablie', s.the.means[0].label.map(norm), ['moyenne 2015–17', '3,65 kg/hab.']);
  await page.evaluate(sel => document.querySelector(sel).focus(), R + ' .panel-sucre .mean[data-period="2015-2017"]');
  await page.keyboard.press('Enter');
  s = await page.evaluate(grab);
  T.eq('clavier : Entrée sur la moyenne 2015–2017 (sucre) affiche le calcul', s.sucre.means[0].label.map(norm), ['(99,1 + 67,4 + 113,3) ÷ 3', '≈ 93 kg/hab.']);
  T.eq('clavier : Entrée n\'avance pas', (await deck.state(page)).step, 2);
  await page.keyboard.press('Escape');
  s = await page.evaluate(grab);
  T.ok('clavier : Échap rétablit l\'étiquette', s.sucre.means[0].label.map(norm).join() === ['moyenne 2015–17', '93 kg/hab.'].join());
  await page.evaluate(() => document.activeElement.blur());
  // Clavier sur les années : ← → déplacent le réticule.
  await page.evaluate(sel => document.querySelector(sel).focus(), R + ' .panel-the .band[tabindex="0"]');
  const k0 = await page.evaluate(() => document.activeElement.dataset.year);
  await page.keyboard.press('ArrowRight');
  const k1 = await page.evaluate(() => document.activeElement.dataset.year);
  T.ok('clavier : → passe à l\'année suivante (info-bulle de l\'année)', +k1 === +k0 + 1 && (await deck.state(page)).step === 2 && (await page.evaluate(() => !!document.querySelector('#slide-par-habitant .atay-tip.is-on'))), k0 + ' → ' + k1);
  await page.keyboard.press('Escape');
  await page.evaluate(() => document.activeElement.blur());
  tip = await hoverTip(page, R + ' .h-kpi');
  T.ok('survol de « +26 % » : 4 087 739 → 5 168 967 hab., +26,45 %, ≈ 3 % par an', tip && ['4 087 739', '5 168 967', '+26,45 %', '3 % par an'].every(t => norm(tip.text).includes(t)), tip && norm(tip.text));
  await page.mouse.move(5, 5);
  const before = await page.evaluate(() => document.querySelector('#slide-par-habitant .h-kpi').textContent);
  await page.locator(R + ' .h-kpi').first().click();
  await page.waitForTimeout(150);
  T.eq('clic sur le KPI : le compteur repart (et reste à +26 %)', norm(await page.evaluate(() => document.querySelector('#slide-par-habitant .h-kpi').textContent)), norm(before));
  await page.locator(R + ' .h-point').nth(1).click();
  T.ok('clic sur un point du panneau : épinglé (aria-pressed)', await page.evaluate(() => document.querySelectorAll('#slide-par-habitant .h-point[aria-pressed="true"]').length === 1));
  await page.locator(R + ' .h-point').nth(1).click();
  T.eq('le clic ne change pas de slide', (await deck.state(page)).id, ID);

  /* ═══ Aller-retour, ?print, mouvement réduit, tailles ═══ */
  await browser.close();
  await roundTrip(T, ID, { x: 270, y: 290, width: 1220, height: 730 });
  await enterFrames(T, ID);

  T.section('?print · mouvement réduit · 1280×720 · 2560×1440');
  const pr = await deck.open({ query: 'print' });
  await pr.page.waitForSelector('body[data-ready="1"]');
  const printed = await pr.page.evaluate(grab);
  T.ok('?print : état final complet (courbes, 4 moyennes, KPI « +26 % », 3 points, carte en haut)', printed.the.curve.off === 0 && printed.sucre.means.every(m => m.labelShown && m.seg.shown) && norm(printed.kpi) === '+26 %'
    && printed.points.length === 3 && printed.cardTop === 322, JSON.stringify([printed.the.curve.off, printed.kpi, printed.cardTop]));
  await pr.browser.close();
  const rm = await deck.open({ query: '', reducedMotion: true });
  await rm.page.evaluate(() => ATAY.engine.go('par-habitant', 0, { animate: true })); await rm.page.evaluate(() => ATAY.engine.settled(5000));
  const red0 = await rm.page.evaluate(grab);
  T.ok('mouvement réduit : état 0 complet tout de suite (courbes entières, pas de moyenne)', red0.the.curve.off === 0 && red0.sucre.dots.every(d => d.shown) && red0.the.means.every(m => !m.seg.shown));
  await rm.page.evaluate(() => ATAY.engine.go('par-habitant', 2, { animate: true })); await rm.page.evaluate(() => ATAY.engine.settled(5000));
  const red2 = await rm.page.evaluate(grab);
  T.ok('mouvement réduit : état 2 complet tout de suite (moyennes, bande olive, carte en haut)', red2.sucre.means.every(m => m.labelShown) && red2.panelIn && red2.cardTop === 322 && norm(red2.kpi) === '+26 %');
  await rm.browser.close();
  const box = async o => o.page.evaluate(() => { const st = document.querySelector('#stage').getBoundingClientRect(), b = document.querySelector('#slide-par-habitant .chart-zone svg').getBoundingClientRect(), c = document.querySelector('#slide-par-habitant .h-chart').getBoundingClientRect(); return { sw: st.width, l: (b.left - st.left) / st.width * 1920, r: (b.right - st.left) / st.width * 1920, cl: (c.left - st.left) / st.width * 1920, cr: (c.right - st.left) / st.width * 1920 }; });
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
  const def = await p2.evaluate(() => { const d = ATAY.engine.get('par-habitant').def; return { steps: d.steps, predict: d.predict, title: d.title }; });
  T.eq('steps : 2', def.steps, 2);
  T.eq('titre de la définition = fichier de données', def.title, D.meta.title);
  const dp = def.predict && JSON.parse(JSON.stringify(def.predict).replace(/&nbsp;/g, ' '));     // champs en HTML : &nbsp; → espace
  T.ok('predict : 3 options, une seule bonne (« Non : c\'est stable (3,65 → 3,56 kg) »)', dp && dp.options.length === 3 && dp.options.filter(o => o.ok).length === 1
    && /Non/.test(dp.options.find(o => o.ok).t) && norm(dp.options.find(o => o.ok).t).includes('3,65 → 3,56 kg'), JSON.stringify(dp));
  T.ok('predict : +26 % et +23 % expliqués (population / volume de thé), après = ~3 % par an', dp.options.some(o => norm(o.why).includes('+26 %')) && dp.options.some(o => norm(o.why).includes('+23 %')) && /3 % par an/.test(norm(dp.after)));
  T.eq('console propre', deck.errors(p2), []);
  await T.done(b2);
})().catch(e => { console.error(e); process.exit(2); });
