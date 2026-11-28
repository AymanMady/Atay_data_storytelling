#!/usr/bin/env node
/* Spec de fidélité de la slide « the-kg-hab » : node tools/qa/specs/the-kg-hab.check.js   (code de sortie 1 si un test échoue)
   Vérifie dans le DOM, contre data/the-kg-hab.js et tools/reference/chart_specs/the-kg-hab.md (§11) :
   titre exact · 12 lignes dans l'ordre (valeurs, étiquettes, rangs, positions linéaires à zéro) · médiane à 0,41 · graduations françaises · titre d'axe ·
   couleurs (un seul orange) · aucun « Mali » · états 0 / 1 / 2 (11 pays, + Mauritanie, + « × 8 ») · info-bulles (kg, rang, ratio à la médiane) ·
   mise en évidence par clic / clavier · aller-retour d'étapes pixel pour pixel · ?print · mouvement réduit · 1280×720 et 2560×1440 · prédiction · console propre. */
const { deck, loadData, suite, hoverTip, diffCount } = require('./_cafe-kg-lib');
const T = suite('the-kg-hab');
const D = loadData('the-kg-hab');
const NB = ' ';

/** Lit le DOM de la slide (dans la page). */
function grab() {
  const root = document.querySelector('#slide-the-kg-hab');
  const cs = el => getComputedStyle(el);
  const q = s => Array.from(root.querySelectorAll(s));
  const f = (el, a) => parseFloat(el.getAttribute(a));
  const br = root.querySelector('.bridge-label');
  return {
    title: root.querySelector('.title p').textContent,
    dots: q('.dot').map(d => ({ name: d.dataset.country, value: +d.dataset.value, rank: +d.dataset.rank, cx: f(d, 'cx'), cy: f(d, 'cy'), r: f(d, 'r'), fill: cs(d).fill, op: +cs(d).opacity })),
    lines: q('.line').map(l => ({ name: l.dataset.country, w: f(l, 'width'), h: f(l, 'height'), fill: cs(l).fill })),
    vals: q('.value').map(t => ({ name: t.dataset.country, text: t.textContent, label: t.dataset.label, fill: cs(t).fill, op: +cs(t).opacity, weight: cs(t).fontWeight, size: parseFloat(cs(t).fontSize) })),
    names: q('.name').map(t => ({ name: t.dataset.country, text: t.textContent, fill: cs(t).fill, op: +cs(t).opacity, weight: cs(t).fontWeight, size: parseFloat(cs(t).fontSize) })),
    gridX: q('.frame .grid line').map(l => f(l, 'x1')).sort((a, b) => a - b),
    ticks: q('.frame .axis-x g.tick text').map(t => t.textContent), axisTitle: (q('.frame .axis-x > text').pop() || {}).textContent,
    medX: f(root.querySelector('.median-line'), 'x1'), medY2: f(root.querySelector('.median-line'), 'y2'), medDash: root.querySelector('.median-line').getAttribute('stroke-dasharray'),
    medLabel: root.querySelector('.median-label').textContent, medLabelOp: +cs(root.querySelector('.median-label')).opacity, medLabelSize: parseFloat(cs(root.querySelector('.median-label')).fontSize),
    ih: f(root.querySelector('.frame .axis-x'), 'transform') || +(/translate\([^,]+,([\d.]+)\)/.exec(root.querySelector('.frame .axis-x').getAttribute('transform')) || [0, 0])[1],
    bridge: { hidden: cs(root.querySelector('.bridge')).visibility === 'hidden', text: br.textContent, op: +cs(br).opacity, value: br.dataset.value },
    ringOp: +cs(root.querySelector('.ring')).opacity, hitsHidden: q('.row-hit').map(h => cs(h).visibility === 'hidden'),
    svgLabel: root.querySelector('svg').getAttribute('aria-label'),
    zoneFocus: root.querySelector('.chart-zone').classList.contains('has-focus'), focused: q('.mk.is-focus').map(e => e.dataset.country).filter((v, i, a) => a.indexOf(v) === i),
    pressed: q('.row-hit').filter(h => h.getAttribute('aria-pressed') === 'true').map(h => h.dataset.country),
    allText: root.querySelector('svg').textContent
  };
}

(async () => {
  const { browser, page } = await deck.open({ query: 'test=1' });
  const g = grab;
  const rows = D.countries.slice().sort((a, b) => a.order - b.order);
  const rgb = hex => 'rgb(' + [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(', ') + ')';
  const names = rows.map(r => r.name);
  const ORANGE = rgb('#B9782D'), SAGE = rgb('#AFC49A'), TEXT = rgb('#5E5B52');

  /* ═══ État final (2) : figure d'origine + « × 8 » ═══ */
  T.section('état 2 (final)');
  await deck.go(page, 'the-kg-hab', 2);
  let s = await page.evaluate(g);
  T.eq('titre exact', s.title, D.meta.title);
  const byY = s.dots.slice().sort((a, b) => a.cy - b.cy);
  T.eq('12 lignes, de haut en bas : Mauritanie, Libye, Irak, … France', byY.map(d => d.name), ['Mauritanie', 'Libye', 'Irak', 'Maroc', 'Irlande', 'Royaume-Uni', 'Arabie saoudite', 'Égypte', 'Sénégal', 'Tunisie', 'Algérie', 'France']);
  T.eq('data-value : 3.3 · 2.45 · 2.07 · 1.62 · 1.46 · 1.23 · 1.01 · 0.76 · 0.55 · 0.5 · 0.46 · 0.21', byY.map(d => d.value), [3.3, 2.45, 2.07, 1.62, 1.46, 1.23, 1.01, 0.76, 0.55, 0.5, 0.46, 0.21]);
  T.eq('data-value = fichier de données', byY.map(d => d.value), rows.map(r => r.value));
  T.eq('rangs mondiaux (data-rank)', byY.map(d => d.rank), rows.map(r => r.rank));
  const valByName = Object.fromEntries(s.vals.map(v => [v.name, v]));
  T.eq('étiquettes : 3,3 · 2,5 · 2,1 · 1,6 · 1,5 · 1,2 · 1,0 · 0,8 · 0,6 · 0,5 · 0,5 · 0,2', byY.map(d => valByName[d.name].text), ['3,3', '2,5', '2,1', '1,6', '1,5', '1,2', '1,0', '0,8', '0,6', '0,5', '0,5', '0,2']);
  T.eq('noms des pays à gauche', byY.map(d => s.names.find(n => n.name === d.name).text), names);
  T.ok('pas de « Mali » ni de 13e pays', !/Mali/.test(s.allText) && s.dots.length === 12);
  T.eq('graduations : 0,0 … 3,5 (8 valeurs, pas 0,5)', s.ticks, ['0,0', '0,5', '1,0', '1,5', '2,0', '2,5', '3,0', '3,5']);
  T.eq('titre d\'axe', s.axisTitle, D.axis.x.label);
  T.eq('« médiane mondiale : 0,41 kg »', s.medLabel, 'médiane mondiale : 0,41 kg');
  const x0 = s.gridX[0], x35 = s.gridX[7], perKg = (x35 - x0) / 3.5;
  T.eq('8 lignes de grille verticales (0 → 3,5)', s.gridX.length, 8);
  byY.forEach(d => T.near('position linéaire à zéro : ' + d.name, (d.cx - x0) / perKg, d.value, 0.002));
  T.near('ligne de la médiane à x = 0,41 (±1 px)', (s.medX - x0) / perKg, 0.41, 1 / perKg);
  T.ok('médiane légèrement à gauche de la grille 0,5', s.medX < s.gridX[1] - 10);
  T.near('rapport de position Mauritanie / médiane = 8,05 ± 0,1', (byY[0].cx - x0) / (s.medX - x0), 8.05, 0.1);
  T.ok('ligne médiane pointillée, sur toute la hauteur', /\d/.test(s.medDash) && Math.abs(s.medY2 - s.ih) < 0.5, s.medDash + ' / ' + s.medY2 + ' / ' + s.ih);
  const pitch = byY[1].cy - byY[0].cy;
  T.ok('lignes équidistantes', byY.every((d, i) => i === 0 || Math.abs(d.cy - byY[i - 1].cy - pitch) < 0.01));
  T.ok('Mauritanie : trait, pastille, valeur et nom en orange #B9782D, en gras', s.lines.find(l => l.name === 'Mauritanie').fill === ORANGE && byY[0].fill === ORANGE
    && valByName.Mauritanie.fill === ORANGE && valByName.Mauritanie.weight >= 700 && s.names.find(n => n.name === 'Mauritanie').fill === ORANGE && s.names.find(n => n.name === 'Mauritanie').weight >= 700);
  T.ok('11 autres pays : trait et pastille #AFC49A, textes #5E5B52', s.dots.filter(d => d.name !== 'Mauritanie').every(d => d.fill === SAGE) && s.lines.filter(l => l.name !== 'Mauritanie').every(l => l.fill === SAGE)
    && s.vals.filter(v => v.name !== 'Mauritanie').every(v => v.fill === TEXT) && s.names.filter(n => n.name !== 'Mauritanie').every(n => n.fill === TEXT));
  T.ok('tailles de texte : noms 26, valeurs 26, médiane 24 (Mauritanie 28 / 30)', s.names.filter(n => n.name !== 'Mauritanie').every(n => n.size >= 26) && s.vals.filter(v => v.name !== 'Mauritanie').every(v => v.size >= 26)
    && s.medLabelSize >= 24 && valByName.Mauritanie.size >= 30);
  T.ok('traits de 6 px (Mauritanie 8) et pastilles Ø 22 (30)', s.lines.every(l => l.h === (l.name === 'Mauritanie' ? 8 : 6)) && s.dots.every(d => d.r === (d.name === 'Mauritanie' ? 15 : 11)));
  T.ok('traits : longueur = position de la pastille', s.dots.every(d => Math.abs(s.lines.find(l => l.name === d.name).w - d.cx) < 0.01));
  T.ok('pont « × 8 » visible à l\'état 2 : texte du titre (8 fois)', !s.bridge.hidden && s.bridge.text === '×' + NB + '8' && s.bridge.op === 1 && +s.bridge.value === 8, JSON.stringify(s.bridge));
  T.ok('aria-label du graphique', /3,3 kg/.test(s.svgLabel) && /11 pays/.test(s.svgLabel) && /0,41 kg/.test(s.svgLabel), s.svgLabel);

  /* ═══ États 0 et 1 ═══ */
  T.section('états 0 et 1');
  await deck.go(page, 'the-kg-hab', 1);
  s = await page.evaluate(g);
  T.ok('état 1 : 12 lignes tracées, pont caché', s.lines.every(l => l.w > 0) && s.bridge.hidden && s.dots.every(d => d.op === 1) && s.vals.every(v => v.op === 1));
  T.eq('état 1 : valeur de la Mauritanie = « 3,3 »', s.vals.find(v => v.name === 'Mauritanie').text, '3,3');
  await deck.go(page, 'the-kg-hab', 0);
  s = await page.evaluate(g);
  const peers = s.dots.filter(d => d.name !== 'Mauritanie');
  T.ok('état 0 : 11 pays tracés, ligne Mauritanie réservée (rien dessiné)', s.lines.filter(l => l.name !== 'Mauritanie').every(l => l.w > 0) && peers.length === 11 && peers.every(d => d.op === 1)
    && s.lines.find(l => l.name === 'Mauritanie').w === 0 && s.dots.find(d => d.name === 'Mauritanie').op === 0 && s.vals.find(v => v.name === 'Mauritanie').op === 0 && s.names.find(n => n.name === 'Mauritanie').op === 0 && s.ringOp === 0);
  T.ok('état 0 : médiane tracée et étiquetée, pont caché, ligne Mauritanie non survolable', s.medY2 > 0 && s.medLabelOp === 1 && s.bridge.hidden && s.hitsHidden[0] === true && s.hitsHidden.slice(1).every(h => !h));
  T.eq('état 0 : mise en page stable (les 12 lignes aux mêmes ordonnées)', s.dots.map(d => d.cy), byY.map(d => d.cy));

  /* ═══ Interactions ═══ */
  T.section('interactions');
  await deck.go(page, 'the-kg-hab', 2);
  const row = n => '#slide-the-kg-hab .row-hit[data-country="' + n + '"]';
  let tip = await hoverTip(page, row('Libye'));
  T.ok('survol Libye : 2,45 kg · 21e sur 175 · ≈ 6,0 × la médiane (0,41 kg)', tip && tip.text.includes('Libye') && tip.text.includes('2,45') && tip.text.includes('21e sur 175') && tip.text.includes('6,0') && tip.text.includes('0,41'), tip && tip.text);
  T.ok('l\'info-bulle reste dans la scène', tip && tip.box.left >= 0 && tip.box.right <= 1920 && tip.box.top >= 0 && tip.box.bottom <= 1080, JSON.stringify(tip && tip.box));
  s = await page.evaluate(g);
  T.ok('survol : Libye nette, les autres s\'estompent', s.zoneFocus && s.focused.join() === 'Libye', JSON.stringify(s.focused));
  const dimmed = await page.evaluate(() => ({ other: getComputedStyle(document.querySelector('#slide-the-kg-hab .dot[data-country="Irak"]')).fillOpacity, libye: getComputedStyle(document.querySelector('#slide-the-kg-hab .dot[data-country="Libye"]')).fillOpacity }));
  T.ok('survol : opacité de remplissage 0,35 pour les autres', +dimmed.other === 0.35 && +dimmed.libye === 1, JSON.stringify(dimmed));
  tip = await hoverTip(page, row('Mauritanie'));
  T.ok('survol Mauritanie : 3,30 kg · 17e sur 175 · 8,0 × · estimation FAO', tip && tip.text.includes('3,30') && tip.text.includes('17e sur 175') && tip.text.includes('8,0') && /estimation FAO/.test(tip.text), tip && tip.text);
  tip = await hoverTip(page, row('Tunisie'));
  T.ok('survol Tunisie : 0,50 (et non 0,5)', tip && tip.text.includes('0,50') && tip.text.includes('73e sur 175'), tip && tip.text);
  tip = await hoverTip(page, row('Algérie'));
  T.ok('survol Algérie : 0,46', tip && tip.text.includes('0,46') && tip.text.includes('81e sur 175'), tip && tip.text);
  tip = await hoverTip(page, row('France'));
  T.ok('survol France : 0,21 · 119e sur 175', tip && tip.text.includes('0,21') && tip.text.includes('119e sur 175'), tip && tip.text);
  tip = await hoverTip(page, '#slide-the-kg-hab .med-hit rect:nth-child(2)', 0.3, 0.5);
  T.ok('survol de la médiane : 0,41 kg, médiane des 175 pays, pays producteurs non représentés', tip && tip.text.includes('0,41') && tip.text.includes('175') && /producteurs de thé ou de maté non représentés/.test(tip.text), tip && tip.text);
  await page.mouse.move(5, 5); await page.waitForTimeout(100);
  s = await page.evaluate(g);
  T.ok('plus de mise en évidence ni d\'info-bulle hors des marques', !s.zoneFocus && !(await page.evaluate(() => document.querySelector('#slide-the-kg-hab .atay-tip.is-on'))));
  await page.locator(row('Maroc')).click();
  s = await page.evaluate(g);
  T.ok('clic sur Maroc : mise en évidence épinglée (reste après avoir quitté la ligne)', s.zoneFocus && s.focused.join() === 'Maroc' && s.pressed.join() === 'Maroc', JSON.stringify(s));
  T.eq('le clic ne change pas de slide', (await deck.state(page)).id, 'the-kg-hab');
  await page.mouse.move(5, 5); await page.waitForTimeout(100);
  s = await page.evaluate(g);
  T.ok('épinglage conservé souris partie', s.focused.join() === 'Maroc');
  await page.locator(row('Maroc')).click(); await page.mouse.move(5, 5);
  s = await page.evaluate(g);
  T.ok('second clic : mise en évidence levée', !s.zoneFocus && s.pressed.length === 0);
  await page.keyboard.press('Shift');
  await page.locator(row('Libye')).focus();
  await page.keyboard.press('ArrowDown');
  T.eq('clavier : ↓ passe de Libye à Irak', await page.evaluate(() => document.activeElement.dataset.country), 'Irak');
  T.eq('clavier : ↓ ne change pas de slide', (await deck.state(page)).id, 'the-kg-hab');
  await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowUp');
  T.eq('clavier : ↑ ↑ remonte à la Mauritanie', await page.evaluate(() => document.activeElement.dataset.country), 'Mauritanie');
  await page.keyboard.press('ArrowUp');
  T.eq('clavier : ↑ en haut de liste reste sur la Mauritanie (pas de changement de slide)', [await page.evaluate(() => document.activeElement.dataset.country), (await deck.state(page)).id], ['Mauritanie', 'the-kg-hab']);
  await page.keyboard.press('Enter');
  s = await page.evaluate(g);
  T.ok('clavier : Entrée épingle la Mauritanie sans avancer', s.pressed.join() === 'Mauritanie' && (await deck.state(page)).step === 2, JSON.stringify(s.pressed));
  await page.keyboard.press('Escape');
  s = await page.evaluate(g);
  T.ok('clavier : Échap lève l\'épinglage (la ligne focalisée reste soulignée)', s.pressed.length === 0 && s.focused.join() === 'Mauritanie');
  await page.evaluate(() => document.activeElement.blur());

  /* ═══ Aller-retour d'étapes : états identiques (tolérance anticrénelage 12/255) (animations jouées pour de bon) ═══ */
  T.section('aller-retour 0→1→2→1→0→2→0 (animations réelles, vitesse ×4)');
  await browser.close();
  const rt = await deck.open({ query: 'embed&speed=4', hash: '#/the-kg-hab' });   // ?embed : sans HUD (l'interface fondrait pendant les captures)
  const clip = { x: 280, y: 270, width: 1380, height: 790 };
  const settle = async () => { await rt.page.evaluate(() => ATAY.engine.settled(15000)); await rt.page.mouse.move(5, 5); };
  await rt.page.evaluate(() => ATAY.engine.go('the-kg-hab', 0, { animate: true })); await settle();
  const shots = [];
  for (const st of [0, 1, 2, 1, 0, 2, 0, 1, 2]) {
    await rt.page.evaluate(n => ATAY.engine.go('the-kg-hab', n, { animate: true }), st); await settle();
    shots.push({ st, buf: await rt.page.screenshot({ clip }) });
  }
  const ref = {};
  shots.forEach(sh => { if (!ref[sh.st]) ref[sh.st] = sh.buf; });
  for (const [k, sh] of shots.entries()) T.ok('étape ' + sh.st + ' (rang ' + k + ' de la séquence) identique à sa première occurrence', (await diffCount(rt.page, ref[sh.st], sh.buf)) === 0);
  T.ok('les trois états sont tous différents', (await diffCount(rt.page, ref[0], ref[1])) > 100 && (await diffCount(rt.page, ref[1], ref[2])) > 100 && (await diffCount(rt.page, ref[0], ref[2])) > 100);
  await rt.page.evaluate(() => { ATAY.engine.go('the-kg-hab', 1, { animate: true }); }); await rt.page.waitForTimeout(250);
  await rt.page.evaluate(() => { ATAY.engine.go('the-kg-hab', 0, { animate: true }); }); await settle();
  T.ok('1 → 0 interrompu en cours de route : état 0 exact', (await diffCount(rt.page, await rt.page.screenshot({ clip }), ref[0])) === 0);
  await rt.page.evaluate(() => { ATAY.engine.go('the-kg-hab', 2, { animate: true }); }); await rt.page.waitForTimeout(300);
  await rt.page.evaluate(() => { ATAY.engine.go('the-kg-hab', 1, { animate: true }); }); await rt.page.waitForTimeout(150);
  await rt.page.evaluate(() => { ATAY.engine.go('the-kg-hab', 2, { animate: true }); }); await settle();
  T.ok('0 → 2 → 1 → 2 enchaînés vite : état 2 exact', (await diffCount(rt.page, await rt.page.screenshot({ clip }), ref[2])) === 0);
  T.eq('console propre pendant les animations', deck.errors(rt.page), []);
  await rt.browser.close();

  /* ═══ ?print, mouvement réduit, tailles ═══ */
  T.section('?print · mouvement réduit · 1280×720 · 2560×1440');
  const pr = await deck.open({ query: 'print' });
  await pr.page.waitForSelector('body[data-ready="1"]');
  const printed = await pr.page.evaluate(g);
  T.ok('?print : état final complet (12 lignes, valeur 3,3, pont « × 8 »)', printed.lines.every(l => l.w > 0) && printed.vals.find(v => v.name === 'Mauritanie').text === '3,3' && !printed.bridge.hidden && printed.bridge.text === '×' + NB + '8');
  await pr.browser.close();
  const rm = await deck.open({ query: '', reducedMotion: true });
  await rm.page.evaluate(() => ATAY.engine.go('the-kg-hab', 0, { animate: true })); await rm.page.evaluate(() => ATAY.engine.settled(5000));
  const red0 = await rm.page.evaluate(g);
  T.ok('mouvement réduit : état 0 complet tout de suite', red0.lines.filter(l => l.name !== 'Mauritanie').every(l => l.w > 0) && red0.lines.find(l => l.name === 'Mauritanie').w === 0 && red0.medY2 > 0);
  await rm.page.evaluate(() => ATAY.engine.go('the-kg-hab', 2, { animate: true })); await rm.page.evaluate(() => ATAY.engine.settled(5000));
  const red2 = await rm.page.evaluate(g);
  T.ok('mouvement réduit : état 2 complet tout de suite', red2.lines.every(l => l.w > 0) && !red2.bridge.hidden && red2.bridge.text === '×' + NB + '8' && red2.ringOp === 0);
  await rm.browser.close();
  const ref1920 = await (async () => { const o = await deck.open({ query: 'test=1' }); await deck.go(o.page, 'the-kg-hab', 2); const m = await o.page.evaluate(() => { const b = document.querySelector('#slide-the-kg-hab .chart-zone svg').getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom }; }); await o.browser.close(); return m; })();
  T.ok('1920×1080 : le graphique tient dans la scène sans toucher la feuille ni le bloc (x 300 → 1640, y 282 → 1052)', ref1920.l >= 299 && ref1920.r <= 1641 && ref1920.t >= 281 && ref1920.b <= 1053, JSON.stringify(ref1920));
  for (const [w, h] of [[1280, 720], [2560, 1440]]) {
    const sz = await deck.open({ query: 'test=1', w, h });
    await deck.go(sz.page, 'the-kg-hab', 2);
    const m = await sz.page.evaluate(() => { const st = document.querySelector('#stage').getBoundingClientRect(), b = document.querySelector('#slide-the-kg-hab .chart-zone svg').getBoundingClientRect(); return { sw: st.width, l: (b.left - st.left) / st.width * 1920, r: (b.right - st.left) / st.width * 1920 }; });
    T.ok(w + '×' + h + ' : scène mise à l\'échelle, graphique au même endroit (x ' + Math.round(m.l) + ' → ' + Math.round(m.r) + ')', Math.abs(m.sw - Math.min(w, h * 16 / 9)) < 2 && Math.abs(m.l - ref1920.l) < 2 && Math.abs(m.r - ref1920.r) < 2, JSON.stringify(m));
    await sz.browser.close();
  }

  /* ═══ Prédiction et définition ═══ */
  T.section('prédiction · définition');
  const { browser: b2, page: p2 } = await deck.open({ query: 'test=1' });
  const def = await p2.evaluate(() => { const d = ATAY.engine.get('the-kg-hab').def; return { steps: d.steps, predict: d.predict }; });
  T.eq('steps : 2', def.steps, 2);
  T.ok('predict : « combien de kilos de thé par habitant et par an », 3 options, bonne réponse 3,3 kg', def.predict && /combien de kilos de thé par habitant et par an/.test(def.predict.prompt) && def.predict.options.length === 3
    && def.predict.options.filter(o => o.ok).length === 1 && def.predict.options.find(o => o.ok).t === '3,3' + NB + 'kg', JSON.stringify(def.predict));
  T.ok('predict : la médiane (0,41 kg) figure dans les explications', def.predict && def.predict.options.some(o => o.why.includes('0,41')));
  T.eq('console propre', deck.errors(p2), []);
  await T.done(b2);
})().catch(e => { console.error(e); process.exit(2); });
