#!/usr/bin/env node
/* Spec de fidélité de la slide « the-cafe » : node tools/qa/specs/the-cafe.check.js   (code de sortie 1 si un test échoue)
   Vérifie dans le DOM, contre data/the-cafe.js et tools/reference/chart_specs/the-cafe.md (§11) :
   titre exact · 11 + 11 barres (valeurs, rapports de hauteur, couleurs, largeur, contiguïté) · étiquettes ×N · textes du panneau gauche · légende ·
   état 0 = panneau droit absent ; état 1 = panneau FAO (valeurs, graduations, bulles orange) et glissement · aucune hachure ·
   info-bulles (survol d'une paire, d'une barre FAO, d'une bulle) · légende cliquable (souris et clavier) · aller-retour d'étapes pixel pour pixel ·
   ?print · mouvement réduit · 1280×720 et 2560×1440 · prédiction · console propre. */
const { deck, loadData, suite, hoverTip, diffCount } = require('./_cafe-kg-lib');
const T = suite('the-cafe');
const D = loadData('the-cafe');
const NB = ' ', TIMES = '×';

/** Lit le DOM de la slide (dans la page). */
function grab() {
  const root = document.querySelector('#slide-the-cafe');
  const cs = el => getComputedStyle(el);
  const q = s => Array.from(root.querySelectorAll(s));
  const texts = s => q(s).map(e => e.textContent);
  const bar = r => ({ year: +r.dataset.year, series: r.dataset.series, group: r.dataset.group || null, value: +r.dataset.value, x: +r.getAttribute('x'), w: +r.getAttribute('width'),
    y: +r.getAttribute('y'), h: +r.getAttribute('height'), fill: cs(r).fill });
  return {
    title: root.querySelector('.title p').textContent,
    tea: q('.pair .bar-tea').map(bar), cafe: q('.pair .bar-coffee').map(bar),
    ratios: q('.ratio').map(t => ({ year: +t.dataset.year, text: t.textContent, label: t.dataset.label, fill: cs(t).fill })),
    gridL: q('.frame-l .grid line').map(l => +l.getAttribute('y1')),
    yTicksL: texts('.frame-l .axis-y text'), xTicksL: texts('.frame-l .axis-x text'), labelsL: texts('.frame-l text.label'),
    legend: q('.legend-item').map(g => ({ text: g.querySelector('text').textContent, sw: cs(g.querySelector('.legend-sw')).fill, color: cs(g.querySelector('text')).fill, series: g.dataset.series })),
    noteFill: cs(q('.frame-l text.label').pop()).fill,
    shift: root.querySelector('.shift').getAttribute('transform'),
    frameRHidden: cs(root.querySelector('.frame-r')).visibility === 'hidden', barsRHidden: cs(root.querySelector('.bars-r')).visibility === 'hidden',
    bandsHidden: cs(root.querySelector('.band')).visibility === 'hidden',
    barsR: q('.bar-r').map(bar), valsR: q('.val').map(t => ({ text: t.textContent, group: t.dataset.group, series: t.dataset.series, fill: cs(t).fill })),
    callouts: q('.callout').map(g => ({ lines: Array.from(g.querySelectorAll('tspan')).map(t => t.textContent), fill: cs(g.querySelector('text')).fill, group: g.dataset.group })),
    gridR: q('.frame-r .grid line').map(l => +l.getAttribute('y1')), yTicksR: texts('.frame-r .axis-y text'), labelsR: texts('.frame-r text.label'),
    patterns: q('pattern').length, svgLabel: root.querySelector('svg').getAttribute('aria-label'),
    nonOrangeOrange: q('text').filter(t => cs(t).fill === 'rgb(185, 120, 45)').map(t => t.getAttribute('class') || (t.closest('.callout') ? 'callout' : t.closest('.frame-l') ? 'note' : '?'))
  };
}

(async () => {
  const { browser, page } = await deck.open({ query: 'test=1' });
  const g = grab;
  const imp = D.imports, PL = D.panels.left, PR = D.panels.right;
  const rgb = hex => 'rgb(' + [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(', ') + ')';

  /* ═══ État 0 = slide Canva 12 : panneau de gauche seul ═══ */
  T.section('état 0 (panneau de gauche)');
  await deck.go(page, 'the-cafe', 0);
  let s = await page.evaluate(g);
  T.eq('titre exact', s.title, D.meta.title);
  T.eq('11 barres de thé : années', s.tea.map(b => b.year), D.years);
  T.eq('11 barres de thé : tonnes brutes (data-value)', s.tea.map(b => b.value), imp.map(r => r.teaT));
  T.eq('11 barres de café : tonnes brutes (data-value)', s.cafe.map(b => b.value), imp.map(r => r.cafeT));
  T.eq('étiquettes ×N', s.ratios.map(r => r.text), ['×24', '×20', '×20', '×14', '×18', '×15', '×12', '×22', '×19', '×11', '×12']);
  T.eq('étiquettes ×N = ratioLabel des données', s.ratios.map(r => r.text), imp.map(r => r.ratioLabel));
  T.ok('aucun « 13 » écrit sur une barre', !s.ratios.some(r => /13/.test(r.text)));
  T.eq('graduations Y : 0 · 5 · 10 · 15 · 20 · 25', s.yTicksL, ['0', '5', '10', '15', '20', '25']);
  T.eq('graduations X : 2015 · 2017 · … · 2025*', s.xTicksL, ['2015', '2017', '2019', '2021', '2023', '2025*']);
  T.ok('titre du panneau, libellé d\'axe et note orange', s.labelsL.includes(PL.title) && s.labelsL.includes(PL.yLabel) && s.labelsL.includes(PL.note), JSON.stringify(s.labelsL));
  T.eq('légende : « thé » puis « café »', s.legend.map(l => l.text), ['thé', 'café']);
  T.eq('légende : couleurs thé / café', s.legend.map(l => [l.sw, l.color]), [[rgb('#086536'), rgb('#086536')], [rgb('#5E5B52'), rgb('#5E5B52')]]);
  T.ok('thé en #086536, café en #5E5B52', s.tea.every(b => b.fill === rgb('#086536')) && s.cafe.every(b => b.fill === rgb('#5E5B52')));
  T.ok('étiquettes ×N en orange #B9782D', s.ratios.every(r => r.fill === rgb('#B9782D')) && s.noteFill === rgb('#B9782D'));
  T.eq('11 étiquettes ×N en orange', s.nonOrangeOrange.filter(c => c === 'ratio').length, 11);
  T.eq('aucune hachure (pas de <pattern>)', s.patterns, 0);
  const base = Math.max(...s.gridL), top25 = Math.min(...s.gridL);
  T.eq('6 lignes de grille horizontales', s.gridL.length, 6);
  s.tea.forEach((b, i) => T.near('rapport de hauteur thé ' + b.year, b.h / (base - top25), imp[i].teaT / 25000, 0.005));
  s.cafe.forEach((b, i) => T.near('rapport de hauteur café ' + b.year, b.h / (base - top25), imp[i].cafeT / 25000, 0.005));
  T.near('thé 2025 : 0,785 de la hauteur 25', s.tea[10].h / (base - top25), 0.785, 0.005);
  T.near('largeur de barre ≈ 25,6 px', s.tea[0].w, 25.6, 0.4);
  T.ok('barres de la paire collées (thé à gauche, café à droite)', s.tea.every((b, i) => Math.abs(b.x + b.w - s.cafe[i].x) < 0.01));
  T.ok('sommets alignés sur la base', s.tea.every(b => Math.abs(b.y + b.h - base) < 0.01));
  T.near('pas de 67,27 px par année', s.tea[1].x - s.tea[0].x, 67.27, 0.05);
  T.eq('glissement nul à l\'état 0', s.shift, 'translate(0.00 0)');
  T.ok('panneau FAO absent (caché) à l\'état 0', s.frameRHidden && s.barsRHidden);
  T.ok('aria-label du graphique cite le « 13 » et les valeurs FAO', /13 tonnes de thé pour 1 tonne de café/.test(s.svgLabel) && /3,3 kg de thé/.test(s.svgLabel) && /0,41 kg de thé/.test(s.svgLabel) && /2,75 kg de café/.test(s.svgLabel), s.svgLabel);

  /* ═══ Interactions de l'état 0 ═══ */
  T.section('interactions (état 0)');
  let tip = await hoverTip(page, '#slide-the-cafe .band[data-year="2023"]', 0.5, 0.6);
  T.ok('survol 2023 : info-bulle thé / café / rapport', tip && tip.text.includes('2023') && tip.text.includes('17 327') && tip.text.includes('934') && tip.text.includes('×19') && tip.text.includes('18,55'), tip && tip.text);
  T.ok('survol 2023 : café = grains 819 t + soluble 115 t', tip && tip.text.includes('819') && tip.text.includes('115'), tip && tip.text);
  T.ok('survol 2023 : rappel du « 13 » du titre (moyennes 2023–2025)', tip && /13/.test(tip.text) && tip.text.includes('18 430') && tip.text.includes('1 384') && tip.text.includes('13,3'), tip && tip.text);
  T.ok('l\'info-bulle reste dans la scène', tip && tip.box.left >= 0 && tip.box.right <= 1920 && tip.box.top >= 0 && tip.box.bottom <= 1080, JSON.stringify(tip && tip.box));
  const dim = await page.evaluate(() => Array.from(document.querySelectorAll('#slide-the-cafe .pair')).map(p => getComputedStyle(p).opacity));
  T.eq('survol : seule la paire 2023 reste nette (les autres à 50 %)', dim.map(o => +o), imp.map(r => (r.year === 2023 ? 1 : 0.5)));
  tip = await hoverTip(page, '#slide-the-cafe .band[data-year="2015"]', 0.5, 0.9);
  T.ok('survol 2015 : 11 579 t / 486 t / ×24 / 23,85', tip && tip.text.includes('11 579') && tip.text.includes('486') && tip.text.includes('×24') && tip.text.includes('23,85') && !/13,3/.test(tip.text), tip && tip.text);
  tip = await hoverTip(page, '#slide-the-cafe .band[data-year="2025"]', 0.5, 0.5);
  T.ok('survol 2025* : mention « provisoire »', tip && /provisoire/.test(tip.text) && tip.text.includes('2025*'), tip && tip.text);
  tip = await hoverTip(page, '#slide-the-cafe .band[data-year="2016"]', 0.5, 0.5);
  T.ok('survol 2016 : « 20,49 » (et non 20,5 à côté de ×20)', tip && tip.text.includes('×20') && tip.text.includes('20,49'), tip && tip.text);
  await page.mouse.move(5, 5); await page.waitForTimeout(120);
  T.ok('plus d\'info-bulle hors des marques', !(await page.evaluate(() => document.querySelector('#slide-the-cafe .atay-tip.is-on'))));
  const iso = async () => page.evaluate(() => ({ iso: document.querySelector('#slide-the-cafe .chart-zone').dataset.iso || null, tea: getComputedStyle(document.querySelector('#slide-the-cafe .bar-tea')).opacity,
    cafe: getComputedStyle(document.querySelector('#slide-the-cafe .bar-coffee')).opacity, pressed: Array.from(document.querySelectorAll('#slide-the-cafe .legend-item')).map(g => g.getAttribute('aria-pressed')) }));
  await page.locator('#slide-the-cafe .legend-item[data-series="coffee"]').click();
  let i = await iso();
  T.ok('légende : clic sur « café » isole le café (thé à 20 %)', i.iso === 'coffee' && +i.tea === 0.2 && +i.cafe === 1 && i.pressed.join() === 'false,true', JSON.stringify(i));
  T.eq('le clic sur la légende ne change pas de slide', (await deck.state(page)).id, 'the-cafe');
  await page.locator('#slide-the-cafe .legend-item[data-series="coffee"]').click();
  i = await iso();
  T.ok('second clic : retour aux deux séries', i.iso === null && +i.tea === 1 && +i.cafe === 1, JSON.stringify(i));
  await page.locator('#slide-the-cafe .legend-item[data-series="tea"]').focus();
  await page.keyboard.press('Enter');
  i = await iso();
  T.ok('légende au clavier (Entrée) : isole le thé, sans avancer d\'étape', i.iso === 'tea' && +i.cafe === 0.2 && (await deck.state(page)).step === 0, JSON.stringify(i));
  await page.keyboard.press(' ');
  T.eq('légende au clavier (Espace) : bascule', (await iso()).iso, null);
  await page.locator('#slide-the-cafe .band[data-year="2019"]').focus();
  await page.waitForTimeout(120);
  tip = await page.evaluate(() => { const t = document.querySelector('#slide-the-cafe .atay-tip.is-on'); return t && t.textContent; });
  T.ok('focus clavier d\'une paire : info-bulle de 2019', tip && tip.includes('2019') && tip.includes('18 580'), tip);
  await page.evaluate(() => document.activeElement.blur());

  /* ═══ État 1 : + panneau FAO 2023 ═══ */
  T.section('état 1 (+ panneau FAO)');
  await deck.go(page, 'the-cafe', 1);
  s = await page.evaluate(g);
  T.eq('glissement de 267,8 px à l\'état 1', s.shift, 'translate(-267.80 0)');
  T.ok('panneau FAO visible', !s.frameRHidden && !s.barsRHidden);
  T.eq('le panneau de gauche reste : 11 + 11 barres', [s.tea.length, s.cafe.length], [11, 11]);
  T.ok('textes du panneau droit : titre, libellé d\'axe, groupes', s.labelsR.includes(PR.title) && s.labelsR.includes(PR.yLabel) && s.labelsR.includes('Mauritanie') && s.labelsR.includes('Médianemondiale') /* deux lignes (tspans) */, JSON.stringify(s.labelsR));
  T.eq('graduations FAO françaises 0,0 … 4,5', s.yTicksR, ['0,0', '0,5', '1,0', '1,5', '2,0', '2,5', '3,0', '3,5', '4,0', '4,5']);
  T.eq('barres FAO (kg) : Mauritanie thé/café, médiane thé/café', s.barsR.map(b => b.value), [3.3, 0.4, 0.41, 2.75]);
  T.eq('barres FAO : groupes et séries', s.barsR.map(b => b.group + ':' + b.series), ['mauritanie:tea', 'mauritanie:coffee', 'mediane:tea', 'mediane:coffee']);
  T.eq('étiquettes de valeur FAO', s.valsR.map(v => v.text), ['3,3', '0,40', '0,41', '2,8']);
  T.eq('bulles orange', s.callouts.map(c => c.lines), [['8' + NB + '× plus', 'de thé'], ['7' + NB + '× plus', 'de café']]);
  T.ok('bulles en orange #B9782D', s.callouts.every(c => c.fill === rgb('#B9782D')));
  T.ok('barres FAO : thé #086536 / café #5E5B52 ; valeurs de la couleur de leur barre', s.barsR.every(b => b.fill === rgb(b.series === 'tea' ? '#086536' : '#5E5B52')) && s.valsR.every(v => v.fill === rgb(v.series === 'tea' ? '#086536' : '#5E5B52')));
  const baseR = Math.max(...s.gridR), top45 = Math.min(...s.gridR);
  T.eq('10 lignes de grille FAO', s.gridR.length, 10);
  s.barsR.forEach(b => T.near('rapport de hauteur FAO ' + b.group + ' ' + b.series, b.h / (baseR - top45), b.value / 4.5, 0.005));
  T.near('Mauritanie thé : 0,733 de la hauteur 4,5', s.barsR[0].h / (baseR - top45), 0.733, 0.005);
  T.near('médiane café : 0,611 de la hauteur 4,5', s.barsR[3].h / (baseR - top45), 0.611, 0.005);
  T.near('largeur de barre FAO ≈ 83,2 px', s.barsR[0].w, 83.2, 0.4);
  T.eq('orange à l\'état 1 : ×N (11) + note (1) + bulles (2)', s.nonOrangeOrange.length, 14);
  const bb = await page.evaluate(() => { const b = document.querySelector('#slide-the-cafe .shift').getBoundingClientRect(); return b.toJSON(); });
  T.ok('la figure tient entre le bloc olive et la feuille (x 222 → 1680)', bb.left > 222 && bb.right < 1680, JSON.stringify(bb));
  tip = await hoverTip(page, '#slide-the-cafe .bar-r[data-group="mauritanie"][data-series="coffee"]', 0.5, 0.5);
  T.ok('survol Mauritanie café : 0,40 kg, 147e sur 177, estimation FAO', tip && tip.text.includes('0,40') && tip.text.includes('147e sur 177') && /estimation FAO/.test(tip.text), tip && tip.text);
  tip = await hoverTip(page, '#slide-the-cafe .bar-r[data-group="mauritanie"][data-series="tea"]', 0.5, 0.5);
  T.ok('survol Mauritanie thé : 3,3 kg, 17e sur 175', tip && tip.text.includes('3,3') && tip.text.includes('17e sur 175'), tip && tip.text);
  tip = await hoverTip(page, '#slide-the-cafe .bar-r[data-group="mediane"][data-series="coffee"]', 0.5, 0.5);
  T.ok('survol médiane café : 2,75 kg (2 décimales), 177 pays', tip && tip.text.includes('2,75') && tip.text.includes('177'), tip && tip.text);
  const dimR = await page.evaluate(() => Array.from(document.querySelectorAll('#slide-the-cafe .grp')).map(p => getComputedStyle(p).opacity));
  T.eq('survol d\'une barre FAO : l\'autre groupe à 50 %', dimR.map(o => +o), [0.5, 1]);
  tip = await hoverTip(page, '#slide-the-cafe .callout[data-group="mauritanie"]', 0.5, 0.5);
  T.ok('survol de la bulle « 8 × plus de thé » : 3,3 kg ÷ 0,40 kg ≈ 8', tip && tip.text.includes('3,3') && tip.text.includes('0,40') && /≈\s*8/.test(tip.text), tip && tip.text);
  tip = await hoverTip(page, '#slide-the-cafe .callout[data-group="mediane"]', 0.5, 0.5);
  T.ok('survol de la bulle « 7 × plus de café » : 2,75 kg ÷ 0,41 kg ≈ 7', tip && tip.text.includes('2,75') && tip.text.includes('0,41') && /≈\s*7/.test(tip.text), tip && tip.text);
  await page.mouse.move(5, 5);
  tip = await hoverTip(page, '#slide-the-cafe .band[data-year="2023"]', 0.5, 0.6);
  T.ok('l\'info-bulle d\'une paire fonctionne aussi à l\'état 1 (panneau gauche décalé)', tip && tip.text.includes('17 327'), tip && tip.text);
  await page.mouse.move(5, 5);

  /* ═══ Aller-retour d'étapes : états identiques (tolérance anticrénelage 12/255) (animations jouées pour de bon) ═══ */
  T.section('aller-retour 0→1→0→1→0 (animations réelles, vitesse ×4)');
  await browser.close();
  const rt = await deck.open({ query: 'embed&speed=4', hash: '#/the-cafe' });   // ?embed : sans HUD (l'interface fondrait pendant les captures)
  const clip = { x: 250, y: 240, width: 1400, height: 790 };
  const states = {};
  const settle = async () => { await rt.page.evaluate(() => ATAY.engine.settled(15000)); await rt.page.mouse.move(5, 5); };
  await rt.page.evaluate(() => ATAY.engine.go('the-cafe', 0, { animate: true })); await settle();
  const seq = [0, 1, 2 /* borné à 1 */, 1, 0, 1, 0];
  const shots = [];
  for (const st of seq) {
    await rt.page.evaluate(n => ATAY.engine.go('the-cafe', n, { animate: true }), st); await settle();
    shots.push({ st: Math.min(st, 1), buf: await rt.page.screenshot({ clip }) });
  }
  const ref = {};
  shots.forEach(sh => { if (!ref[sh.st]) ref[sh.st] = sh.buf; });
  for (const [k, sh] of shots.entries()) T.ok('étape ' + sh.st + ' (rang ' + k + ' de la séquence) identique à sa première occurrence', (await diffCount(rt.page, ref[sh.st], sh.buf)) === 0);
  T.ok('les états 0 et 1 diffèrent', (await diffCount(rt.page, ref[0], ref[1])) > 100);
  // Retour d'étape en pleine animation : état final exact quand même
  await rt.page.evaluate(() => { ATAY.engine.go('the-cafe', 1, { animate: true }); });
  await rt.page.waitForTimeout(150);
  await rt.page.evaluate(() => { ATAY.engine.go('the-cafe', 0, { animate: true }); }); await settle();
  T.ok('1 → 0 interrompu en cours de route : état 0 exact', (await diffCount(rt.page, await rt.page.screenshot({ clip }), ref[0])) === 0);
  await rt.page.evaluate(() => { ATAY.engine.go('the-cafe', 0, { animate: true }); }); await settle();
  await rt.page.evaluate(() => { ATAY.engine.go('the-cafe', 1, { animate: true }); });
  await rt.page.waitForTimeout(200);
  await rt.page.evaluate(() => { ATAY.engine.go('the-cafe', 0, { animate: true }); });
  await rt.page.waitForTimeout(100);
  await rt.page.evaluate(() => { ATAY.engine.go('the-cafe', 1, { animate: true }); }); await settle();
  T.ok('0 → 1 → 0 → 1 enchaînés vite : état 1 exact', (await diffCount(rt.page, await rt.page.screenshot({ clip }), ref[1])) === 0);
  const errs0 = deck.errors(rt.page);
  T.eq('console propre pendant les animations', errs0, []);
  await rt.browser.close();

  /* ═══ ?print, mouvement réduit, tailles ═══ */
  T.section('?print · mouvement réduit · 1280×720 · 2560×1440');
  const pr = await deck.open({ query: 'print' });
  await pr.page.waitForSelector('body[data-ready="1"]');
  const printed = await pr.page.evaluate(() => { const r = document.querySelector('#slide-the-cafe'); return { shift: r.querySelector('.shift').getAttribute('transform'), frameR: getComputedStyle(r.querySelector('.frame-r')).visibility,
    bars: Array.from(r.querySelectorAll('.bar-r')).map(b => +b.getAttribute('height') > 0), ratio: r.querySelector('.ratio').textContent, calloutOp: getComputedStyle(r.querySelector('.callout')).opacity }; });
  T.ok('?print : état final complet (panneau FAO, valeurs, bulles)', printed.shift === 'translate(-267.80 0)' && printed.frameR !== 'hidden' && printed.bars.every(Boolean) && printed.ratio === '×24' && +printed.calloutOp === 1, JSON.stringify(printed));
  await pr.browser.close();
  const rm = await deck.open({ query: '', reducedMotion: true });
  await rm.page.evaluate(() => ATAY.engine.go('the-cafe', 0, { animate: true })); await rm.page.evaluate(() => ATAY.engine.settled(5000));
  const red0 = await rm.page.evaluate(g);
  T.ok('mouvement réduit : état 0 complet tout de suite (11 barres pleines, ×N écrits, FAO caché)', red0.tea.every((b, i) => Math.abs(b.h - 23.87 * imp[i].teaT / 1000) < 0.05) && red0.ratios.every((r, i) => r.text === imp[i].ratioLabel) && red0.frameRHidden && red0.shift === 'translate(0.00 0)');
  await rm.page.evaluate(() => ATAY.engine.go('the-cafe', 1, { animate: true })); await rm.page.evaluate(() => ATAY.engine.settled(5000));
  const red1 = await rm.page.evaluate(g);
  T.ok('mouvement réduit : état 1 complet tout de suite', red1.shift === 'translate(-267.80 0)' && !red1.frameRHidden && red1.valsR.map(v => v.text).join() === '3,3,0,40,0,41,2,8');
  await rm.browser.close();
  for (const [w, h] of [[1280, 720], [2560, 1440]]) {
    const sz = await deck.open({ query: 'test=1', w, h });
    await deck.go(sz.page, 'the-cafe', 1);
    const m = await sz.page.evaluate(() => { const st = document.querySelector('#stage').getBoundingClientRect(), b = document.querySelector('#slide-the-cafe .shift').getBoundingClientRect(); return { sw: st.width, bl: (b.left - st.left) / st.width * 1920, br: (b.right - st.left) / st.width * 1920 }; });
    T.ok(w + '×' + h + ' : scène mise à l\'échelle, figure au même endroit (x ' + Math.round(m.bl) + ' → ' + Math.round(m.br) + ')', Math.abs(m.sw - Math.min(w, h * 16 / 9)) < 2 && Math.abs(m.bl - bb.left) < 3 && Math.abs(m.br - bb.right) < 3, JSON.stringify(m));
    await sz.browser.close();
  }

  /* ═══ Prédiction et définition ═══ */
  T.section('prédiction · définition');
  const { browser: b2, page: p2 } = await deck.open({ query: 'test=1' });
  const def = await p2.evaluate(() => { const d = ATAY.engine.get('the-cafe').def; return { steps: d.steps, predict: d.predict }; });
  T.eq('steps : 1', def.steps, 1);
  T.ok('predict : question sur le rapport thé / café, 3 options, une seule bonne = 13 t', def.predict && /1.tonne de café.*combien de tonnes de thé/.test(def.predict.prompt) && def.predict.options.length === 3
    && def.predict.options.filter(o => o.ok).length === 1 && def.predict.options.find(o => o.ok).t.startsWith(D.titleFacts.ratioMeans2023_2025.label), JSON.stringify(def.predict));
  T.ok('predict : les explications citent les moyennes 2023–2025 (18 430 t / 1 384 t)', def.predict && def.predict.options.some(o => o.why.includes('18 430') && o.why.includes('1 384')));
  T.eq('console propre', deck.errors(p2), []);
  await T.done(b2);
})().catch(e => { console.error(e); process.exit(2); });
