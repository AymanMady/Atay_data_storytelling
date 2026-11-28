#!/usr/bin/env node
/* Vérifie la fidélité chiffrée de la slide « facture » (Canva 18) dans le DOM réel, avec les valeurs de
 * tools/reference/chart_specs/facture.md (§4 inventaire, §10 vérifications) — écrites ici en dur, indépendamment de data/facture.js,
 * puis comparées à ce fichier de données.
 *   node tools/qa/specs/facture.check.js        → code de sortie 0 si tout passe, 1 sinon.
 * Couvre : titre, 11 barres × 2 segments (valeurs brutes, largeur, couleurs, positions à ± 3 px), étiquettes de total (seule « 352 » en gras,
 * aucune avant 2020), textes exacts, ligne de rupture, absence de hachure au repos, état à chaque étape (0 → 2), interactions (info-bulle,
 * mise en retrait, légende cliquable, hachure temporaire, clavier), question « À votre avis ? », aller-retour d'étapes, console propre. */
const path = require('path');
const deck = require(path.resolve(__dirname, '..', 'deck.js'));

const ID = 'facture';
const EXPECT = {
  title: 'La facture thé + sucre a presque doublé entre 2020 et 2024 : 352 M USD',
  years: [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025],
  tea: [15.2, 18.8, 18.6, 18.9, 20.6, 19.5, 24.3, 22.7, 22.4, 21.4, 22.7],
  sugar: [29.3, 33.5, 57.4, 44.7, 58.6, 164.3, 166.2, 297.5, 301.8, 330.4, 242.7],
  labels: { 2020: '184', 2021: '190', 2022: '320', 2023: '324', 2024: '352', 2025: '265' },
  xTicks: ['2015', '2017', '2019', '2021', '2023', '2025*'],
  yTicks: ['0', '50', '100', '150', '200', '250', '300', '350'],
  texts: [   // texte exact (\n = saut de ligne), couleur, graisse
    ['millions de dollars US courants', '#5e5b52', '400'],
    ['rupture de série\nen 2020', '#b9782d', '700'],
    ['valeurs du sucre\nsous-évaluées\n(non comparables)', '#5e5b52', '400'],
    ['sucre', '#ffffff', '700'],
    ['thé', '#086536', '700']
  ],
  tops: [[2024, 1489, 286], [2020, 1056, 592], [2025, 1598, 443]],   // sommet des barres (x centre, y) à ± 3 px — spécification §10
  teaTop2015: 899
};
const xOf = year => 394.2 + (year - 2013.9) * 108.437, yOf = v => 926.7 - v * 1.8213;      // formules §5

let passed = 0, failed = 0;
function check(cond, msg, detail) {
  if (cond) { passed++; console.log('  ✓ ' + msg); } else { failed++; console.log('  ✗ ' + msg + (detail !== undefined ? '  → ' + JSON.stringify(detail) : '')); }
}
const near = (a, b, tol) => Math.abs(a - b) <= tol;
const norm = s => String(s).replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Compare deux captures PNG dans le navigateur : nombre de pixels dont un canal diffère de plus de 24/255, et écart maximal.
    Le bruit d'anticrénelage du moteur de rendu (quelques pixels au bord des disques) est toléré : ≤ NOISE pixels. */
const NOISE = 60;
const pixelDiff = (page, a, b) => page.evaluate(async ([x, y]) => {
  const load = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = 'data:image/png;base64,' + src; });
  const [A, B] = await Promise.all([load(x), load(y)]);
  const cv = document.createElement('canvas'); cv.width = A.width; cv.height = A.height;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  cx.drawImage(A, 0, 0); const da = cx.getImageData(0, 0, A.width, A.height).data;
  cx.clearRect(0, 0, A.width, A.height); cx.drawImage(B, 0, 0); const db = cx.getImageData(0, 0, A.width, A.height).data;
  let n = 0, max = 0;
  for (let i = 0; i < da.length; i += 4) { const m = Math.max(Math.abs(da[i] - db[i]), Math.abs(da[i + 1] - db[i + 1]), Math.abs(da[i + 2] - db[i + 2])); if (m > max) max = m; if (m > 24) n++; }
  return { n, max, w: A.width, h: A.height };
}, [a.toString('base64'), b.toString('base64')]);


const readDom = () => {
  const root = document.querySelector('#slide-facture');
  const eff = el => { let o = 1; for (let n = el; n && n !== root; n = n.parentElement) { const cs = getComputedStyle(n); o *= parseFloat(cs.opacity); if (cs.visibility === 'hidden') return 0; } return o; };
  const box = el => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, r: r.right, b: r.bottom }; };
  const segs = [...root.querySelectorAll('rect.seg')].map(r => ({ series: r.dataset.series, year: +r.dataset.year, value: +r.dataset.value, fill: r.getAttribute('fill').toLowerCase(), w: +r.getAttribute('width'), box: box(r), o: eff(r) }));
  const texts = [...root.querySelectorAll('svg text')].map(t => ({
    text: t.querySelector('tspan') ? [...t.querySelectorAll('tspan')].map(s => s.textContent).join('\n') : t.textContent, fill: t.getAttribute('fill').toLowerCase(), weight: t.getAttribute('font-weight'),
    size: +t.getAttribute('font-size'), cls: t.getAttribute('class') || '', year: t.dataset.year ? +t.dataset.year : null, o: eff(t), box: box(t)
  }));
  const line = root.querySelector('.break-line'), tip = root.querySelector('.atay-tip');
  const clipH = +document.querySelector('#facture-clip-break rect').getAttribute('height');
  return {
    title: root.querySelector('.duo-title').textContent.trim(), segs, texts, axisX: [...root.querySelectorAll('.axis-x text')].map(t => t.textContent), axisY: [...root.querySelectorAll('.axis-y text')].map(t => t.textContent),
    line: { stroke: line.getAttribute('stroke').toLowerCase(), dash: line.getAttribute('stroke-dasharray'), width: +line.getAttribute('stroke-width'), x: +line.getAttribute('x1') + 394.2, y1: +line.getAttribute('y1') + 234.6, y2: +line.getAttribute('y2') + 234.6, h: clipH },
    bars: [...root.querySelectorAll('g.bar')].map(b => ({ year: +b.dataset.year, o: parseFloat(getComputedStyle(b).opacity), on: b.classList.contains('is-on') })),
    hatch: { pre: [...root.querySelectorAll('.hatch-pre')].map(h => parseFloat(getComputedStyle(h).opacity)), prov: [...root.querySelectorAll('.hatch-prov')].map(h => parseFloat(getComputedStyle(h).opacity)), n: root.querySelectorAll('.hatch').length, patterns: root.querySelectorAll('pattern').length },
    breakLabelO: eff(root.querySelector('.break-label')), caveatO: eff(root.querySelector('.caveat')),
    segO: { tea: parseFloat(getComputedStyle(root.querySelector('.seg-tea')).opacity), sugar: parseFloat(getComputedStyle(root.querySelector('.seg-sugar')).opacity) },
    tip: tip ? { on: tip.classList.contains('is-on'), text: tip.textContent, box: (() => { const r = tip.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; })() } : null,
    iso: root.querySelector('.facture-chart').dataset.iso || '', hatchAttr: root.querySelector('.facture-chart').dataset.hatch || '',
    pressed: [...root.querySelectorAll('.legend')].map(l => l.getAttribute('aria-pressed')),
    active: document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.year || document.activeElement.getAttribute('class') : null
  };
};

(async () => {
  const { browser, page } = await deck.open({ query: 'test=1', w: 1920, h: 1080 });
  const dom = () => page.evaluate(readDom);
  const stage = await page.evaluate(() => { const r = document.getElementById('stage').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; });
  const r1 = v => Math.round(v * 10) / 10;

  console.log('— État final (étape 2)');
  await deck.go(page, ID, 2);
  let d = await dom();
  check(d.title === EXPECT.title, 'titre exact', d.title);
  const tea = d.segs.filter(s => s.series === 'tea'), sug = d.segs.filter(s => s.series === 'sugar');
  check(d.segs.length === 22 && tea.length === 11 && sug.length === 11, '11 barres, 22 segments');
  check(same(tea.map(s => s.year), EXPECT.years), 'années 2015 → 2025 dans l’ordre', tea.map(s => s.year));
  check(same(tea.map(s => r1(s.value)), EXPECT.tea), 'thé (M USD) 15,2 · 18,8 … 21,4 · 22,7', tea.map(s => r1(s.value)));
  check(same(sug.map(s => r1(s.value)), EXPECT.sugar), 'sucre (M USD) 29,3 · 33,5 … 330,4 · 242,7', sug.map(s => r1(s.value)));
  check(d.segs.every(s => near(s.w, 75.9, 0.2) && near(s.box.w, 75.9, 0.5)), 'largeur des barres 75,9 px');
  check(tea.every(s => s.fill === '#086536') && sug.every(s => s.fill === '#6e963d'), 'couleurs : thé #086536, sucre #6E963D, mêmes pour toutes les années (2015–2019 et 2025* compris)');
  check(d.segs.every(s => s.o === 1) && d.hatch.pre.concat(d.hatch.prov).every(o => o === 0), 'aucune hachure visible dans l’état de repos (la figure d’origine n’en a pas)', d.hatch);
  for (const [yr, ex, ey] of EXPECT.tops) {
    const s = sug.find(q => q.year === yr);
    check(near(s.box.x + s.box.w / 2, ex, 3) && near(s.box.y, ey, 3), `sommet de la barre ${yr} en (${ex} ; ${ey}) ± 3 px`, [Math.round(s.box.x + s.box.w / 2), Math.round(s.box.y)]);
  }
  check(near(tea.find(s => s.year === 2015).box.y, EXPECT.teaTop2015, 3), 'sommet du segment thé 2015 : y ≈ 899');
  check(d.segs.every(s => near(s.box.x + s.box.w / 2, xOf(s.year), 1.5)), 'chaque barre centrée sur x = 394,2 + (année − 2013,9) × 108,437');
  check(sug.every(s => near(s.box.y, yOf(tea.find(t => t.year === s.year).value + s.value), 1.5)), 'sommets = hauteur thé + sucre (valeurs brutes, sans arrondi)');
  const labels = d.texts.filter(t => t.cls.includes('total'));
  check(same(labels.map(t => [t.year, t.text]), Object.entries(EXPECT.labels).map(([y, t]) => [+y, t])), 'étiquettes de total : 184 · 190 · 320 · 324 · 352 · 265 (2020 → 2025*), aucune avant 2020', labels.map(t => t.text));
  check(labels.every(t => (t.weight === '700') === (t.text === '352') && t.fill === '#171717' && t.size >= 23.9), 'seule « 352 » est en gras ; noir #171717 ; ≥ 24 px');
  check(labels.every(t => { const s = sug.find(q => q.year === t.year); return near(t.box.x + t.box.w / 2, s.box.x + s.box.w / 2, 2) && t.box.b <= s.box.y + 2 && t.box.b >= s.box.y - 12; }), 'chaque étiquette est centrée au-dessus de sa barre (ligne de base ≈ total + 6)');
  check(near(d.line.x, 1001.4, 1.5) && d.line.stroke === '#b9782d' && d.line.dash === '13.6 10.2' && near(d.line.width, 3.4, 0.01) && near(d.line.y1, 234.6, 1) && near(d.line.y2, 926.7, 1) && d.line.h >= 692, 'ligne pointillée orange #B9782D à x ≈ 1001 sur toute la hauteur du tracé (234,6 → 926,7)', d.line);
  check(same(d.axisX, EXPECT.xTicks), 'axe x : 2015, 2017, 2019, 2021, 2023, 2025* (et aucune autre)', d.axisX);
  check(same(d.axisY, EXPECT.yTicks), 'axe y : 0, 50 … 350 (pas de 400)', d.axisY);
  for (const [t, fill, weight] of EXPECT.texts) {
    const f = d.texts.find(x => x.text === t);
    check(!!f && f.fill === fill && f.weight === weight && f.size >= 24 && f.o === 1, `texte « ${t.replace(/\n/g, ' / ')} » (${fill}, ${weight}, ≥ 24 px, visible)`, f && [f.fill, f.weight, f.size, f.o]);
  }
  const bar2022 = sug.find(s => s.year === 2022), sucre = d.texts.find(t => t.text === 'sucre'), the = d.texts.find(t => t.text === 'thé');
  check(near(sucre.box.x + sucre.box.w / 2, bar2022.box.x + bar2022.box.w / 2, 2) && near(sucre.box.b, 623, 4), '« sucre » (blanc) centré dans la barre 2022, ligne de base ≈ y 623');
  check(near(the.box.r, 459, 4) && the.box.r < tea.find(s => s.year === 2015).box.x && near(the.box.y + the.box.h / 2, 913, 6), '« thé » (vert foncé gras) à gauche de la 1re barre : x ≈ 420 → 459, y ≈ 913');
  check(near(d.texts.find(t => t.text.startsWith('valeurs')).box.x + d.texts.find(t => t.text.startsWith('valeurs')).box.w / 2, 730, 3), 'avertissement gris centré sur x ≈ 730 (au-dessus des barres 2015–2019)');
  const expectedTexts = [...EXPECT.xTicks, ...EXPECT.yTicks, ...Object.values(EXPECT.labels), ...EXPECT.texts.map(t => t[0])].sort();
  check(same(d.texts.map(t => t.text).sort(), expectedTexts), 'inventaire complet des textes : rien d’ajouté, rien d’oublié (' + expectedTexts.length + ' textes)', d.texts.length);
  const data = await page.evaluate(() => ATAY.data['facture']);
  check(data.rows.every((r, i) => near(r.tea_musd, EXPECT.tea[i], 0.05) && near(r.sugar_musd, EXPECT.sugar[i], 0.05) && near(r.total_musd, r.tea_musd + r.sugar_musd, 1e-6)), 'data/facture.js = valeurs de la spécification ; total = thé + sucre (valeurs brutes)');
  check(data.rows.every(r => (r.total_label === null) === (r.year < 2020) && (r.total_label === null || r.total_label === String(Math.round(r.total_musd)))), 'étiquettes de total = arrondi du total brut (351,83 → 352), nulles avant 2020');
  check(near(data.details.growth_2020_2024.ratio, 1.9149, 0.0001) && near(data.details.growth_2020_2024.increase_pct, 91.487, 0.001), '× 1,915 et +91,487 % entre 2020 et 2024 (« presque doublé »)');

  console.log('— États par étape');
  const st = {};
  for (let k = 0; k <= 2; k++) { await deck.go(page, ID, k); st[k] = await dom(); }
  const heights = (s, f) => s.segs.filter(f).map(x => x.box.h);
  const pre = x => x.year < 2020, mid = x => x.year >= 2020 && x.year <= 2024, prov = x => x.year === 2025;
  const labelO = (s, f) => s.texts.filter(t => t.cls.includes('total') && f(t)).map(t => t.o);
  check(heights(st[0], pre).every(h => h > 5) && heights(st[0], x => !pre(x)).every(h => h < 1), 'étape 0 : seules les barres 2015–2019 sont dressées', null);
  check(st[0].line.h >= 692 && st[0].breakLabelO === 1 && st[0].caveatO === 1, 'étape 0 : ligne de rupture tracée, « rupture de série en 2020 » et avertissement visibles');
  check(labelO(st[0], () => true).every(o => o === 0) && st[0].texts.find(t => t.text === 'sucre').o === 0, 'étape 0 : aucune étiquette de total, pas de libellé « sucre »');
  check(heights(st[1], pre).every(h => h > 5) && heights(st[1], mid).every(h => h > 5) && heights(st[1], prov).every(h => h < 1), 'étape 1 : barres 2020–2024 dressées, 2025* pas encore');
  check(labelO(st[1], mid).every(o => o === 1) && labelO(st[1], prov).every(o => o === 0) && st[1].texts.find(t => t.text === 'sucre').o === 1, 'étape 1 : totaux 184 → 352 et libellé « sucre » visibles, pas le 265');
  check(heights(st[2], () => true).every(h => h > 5) && labelO(st[2], () => true).every(o => o === 1), 'étape 2 : barre 2025* et son total 265 (= figure d’origine)');

  console.log('— Interactions');
  await deck.go(page, ID, 2);
  const T = s => norm(s);
  await page.mouse.move(1489, 500); d = await dom();
  let t = T(d.tip.text);
  check(d.tip.on && /^2024/.test(t) && t.includes('Thé : 21,4 M USD') && t.includes('Sucre : 330,4 M USD') && t.includes('Total : 351,8 M USD') && t.includes('Part du sucre : 94 %'), 'survol de la barre 2024 : thé 21,4 · sucre 330,4 · total 351,8 M USD · part du sucre 94 %', t);
  check(t.includes('Par rapport à 2020 : +91 %') && t.includes('2020 : 184 M USD → 2024 : 352 M USD (× 1,9)'), 'info-bulle 2024 : +91 % par rapport à 2020 ; « 2020 : 184 M USD → 2024 : 352 M USD (× 1,9) »', t);
  check(d.bars.filter(b => b.on).map(b => b.year).join() === '2020,2024' && d.bars.filter(b => !b.on).every(b => near(b.o, 0.55, 0.02)) && d.bars.filter(b => b.on).every(b => b.o === 1), '2020 et 2024 se mettent en valeur, les autres barres passent à 55 %', d.bars.map(b => [b.year, b.o]));
  check(d.tip.box[0] >= stage[0] && d.tip.box[1] >= stage[1] && d.tip.box[2] <= stage[2] && d.tip.box[3] <= stage[3], 'l’info-bulle reste dans la scène');
  await page.mouse.move(730, 880); d = await dom(); t = T(d.tip.text);
  check(/^2017/.test(t) && t.includes('Sucre : 57,4 M USD') && t.includes('valeurs du sucre sous-évaluées (non comparables)'), 'survol de 2017 : sucre 57,4 M USD, « valeurs du sucre sous-évaluées (non comparables) »', t);
  check(d.hatchAttr === 'pre' && d.hatch.pre.length === 5 && d.hatch.pre.every(o => o === 1) && d.hatch.prov.every(o => o === 0), 'survol d’une barre d’avant 2020 : hachure temporaire sur les 5 segments de sucre non comparables');
  await page.mouse.move(1598, 700); d = await dom(); t = T(d.tip.text);
  check(/^2025\* — provisoire/.test(t) && t.includes('Total : 265,5 M USD') && d.hatchAttr === 'prov' && d.hatch.prov.every(o => o === 1), 'survol de 2025* : « provisoire », total 265,5 M USD, hachure temporaire', t);
  check(d.tip.box[2] <= stage[2], 'info-bulle près du bord : toujours dans la scène');
  await page.mouse.move(1001, 450); d = await dom(); t = T(d.tip.text);
  check(/rupture de série en 2020/.test(t) && t.includes('sous-évaluées') && t.includes('0,38') && d.hatchAttr === 'pre', 'survol de la ligne de rupture : message d’avertissement (≈ 0,38 × le cours mondial) + hachure', t);
  await page.mouse.move(100, 100); d = await dom();
  check(!d.tip.on && d.hatchAttr === '' && d.hatch.pre.every(o => o === 0) && d.bars.every(b => b.o === 1), 'hors du graphique : info-bulle, hachure et mise en retrait disparaissent');
  await page.mouse.click(437, 912); d = await dom();
  check(d.iso === 'tea' && d.segO.sugar < 0.3 && d.segO.tea === 1 && d.pressed.includes('true'), 'clic sur « thé » : le thé est isolé (sucre à 22 %)', [d.iso, d.segO]);
  await page.mouse.click(437, 912); d = await dom();
  check(d.iso === '' && d.segO.sugar === 1 && d.segO.tea === 1, 'second clic : retour');
  await page.mouse.click(1272, 800); d = await dom();
  check(d.iso === 'sugar' && d.segO.tea < 0.3 && d.segO.sugar === 1, 'clic sur un segment de sucre (barre 2022) : le sucre est isolé');
  await page.mouse.click(1272, 905); d = await dom();
  check(d.iso === 'tea', 'clic sur le segment thé : bascule sur le thé');
  await page.mouse.click(1272, 905); await page.mouse.move(100, 100);
  await page.evaluate(() => document.querySelector('#slide-facture .legend-sugar').focus());
  await page.keyboard.press('Enter'); d = await dom();
  check(d.iso === 'sugar' && (await deck.state(page)).id === ID && (await deck.state(page)).step === 2, 'clavier : Entrée sur « sucre » isole le sucre (sans avancer la slide)');
  await page.keyboard.press('Enter');
  await page.evaluate(() => document.querySelector('#slide-facture .hit:not(.is-off)').focus());
  d = await dom(); check(d.active === '2015' && /^2015/.test(T(d.tip.text)), 'clavier : Tab/focus sur une barre affiche son info-bulle', d.active);
  await page.keyboard.press('ArrowRight'); d = await dom();
  check(d.active === '2016' && /^2016/.test(T(d.tip.text)) && (await deck.state(page)).step === 2, 'clavier : → passe à la barre suivante (sans changer d’étape)', d.active);
  await page.keyboard.press('Escape'); d = await dom();
  check(!d.tip.on && (await deck.state(page)).id === ID, 'Échap : quitte le graphique (pas la slide)');
  await deck.go(page, ID, 0);
  await page.mouse.move(1489, 500); d = await dom();
  check(!d.tip.on || !T(d.tip.text).startsWith('2024'), 'étape 0 : la barre 2024 (pas encore dressée) ne répond pas au survol');
  await page.mouse.move(5, 5);

  console.log('— Question « À votre avis ? »');
  const pred = await page.evaluate(() => { const p = ATAY.engine.get('facture').def.predict; return p && { prompt: p.prompt, options: p.options.map(o => [o.t.replace(/&nbsp;/g, ' '), !!o.ok, !!o.why]), after: p.after }; });
  check(pred && /de combien a augmenté la facture thé \+ sucre entre 2020 et 2024/.test(pred.prompt.replace(/&nbsp;/g, ' ')), 'predict : question posée', pred && pred.prompt);
  check(pred && pred.options.filter(o => o[1]).length === 1 && norm(pred.options.find(o => o[1])[0]) === '+91 %' && pred.options.every(o => o[2]), 'predict : une seule bonne réponse « +91 % » (184 → 352 M USD, calculée depuis les données), chaque option explique', pred && pred.options);
  check(pred && pred.after.includes('78') && pred.after.includes('23') && pred.after.includes('64'), 'predict : phrase finale issue de la décomposition volume/prix (23 %, 64 %, 78 %)');

  console.log('— Aller-retour d’étapes (états identiques, pixels)');
  const shots = {}, seq = [0, 1, 2, 1, 0, 2, 0, 1, 2];
  await page.mouse.move(5, 5); await page.evaluate(() => { const a = document.activeElement; if (a && a.blur) a.blur(); });
  await deck.go(page, 'plan', 0);
  await deck.go(page, ID, 0);
  for (const k of seq) { await deck.go(page, ID, k); const b = await page.screenshot(); (shots[k] = shots[k] || []).push(b); }
  for (const k of Object.keys(shots)) {
    const diffs = []; for (const b of shots[k].slice(1)) diffs.push((await pixelDiff(page, shots[k][0], b)).n);
    check(diffs.every(n => n <= NOISE), `étape ${k} : ${shots[k].length} visite(s), captures identiques (≤ ${NOISE} px de bruit)`, diffs);
  }
  const e = deck.errors(page);
  check(e.length === 0, 'console propre (aucune erreur, aucun avertissement)', e);
  await browser.close();

  console.log('— Animation réelle (speed=3, embed) : l’état atteint en animant = l’état statique');
  const clip = { x: 340, y: 232, width: 1324, height: 745 };           // zone du graphique (sans les feuilles, qui se balancent)
  const stat = await deck.open({ query: 'test=1', w: 1920, h: 1080 });
  const anim = await deck.open({ query: 'speed=3&embed=1', w: 1920, h: 1080, hash: '#/' + ID });
  await anim.page.evaluate(() => ATAY.engine.settled(15000));
  for (const k of [0, 1, 2, 1, 0, 2]) {
    await deck.go(stat.page, ID, k);
    await anim.page.evaluate(([t, s]) => ATAY.engine.go(t, s, { animate: true }), [ID, k]);
    await anim.page.evaluate(() => ATAY.engine.settled(15000)); await anim.page.waitForTimeout(700);
    const a = await stat.page.screenshot({ clip }), b = await anim.page.screenshot({ clip });
    const df = await pixelDiff(stat.page, a, b);
    check(df.n <= NOISE, `étape ${k} atteinte en animant : identique à la capture statique (≤ ${NOISE} px de bruit)`, df);
  }
  check(anim.page._atayErrors.length === 0, 'console propre en mode animé', anim.page._atayErrors);
  await stat.browser.close(); await anim.browser.close();

  console.log(`\n${passed} vérification(s) réussie(s), ${failed} échec(s).`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
