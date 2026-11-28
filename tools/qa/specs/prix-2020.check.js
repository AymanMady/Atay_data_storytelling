#!/usr/bin/env node
/* Vérifie la fidélité chiffrée de la slide « prix-2020 » (Canva 17) dans le DOM réel, avec les valeurs de
 * tools/reference/chart_specs/prix-2020.md (§4 inventaire, §10 vérifications) — écrites ici en dur, indépendamment de data/prix-2020.js,
 * puis comparées à ce fichier de données.
 *   node tools/qa/specs/prix-2020.check.js        → code de sortie 0 si tout passe, 1 sinon.
 * Couvre : titre, 10 + 10 points (valeurs, années, positions à ± 3 px), textes exacts et couleurs, séries (pointillé, épaisseurs, ordre),
 * absences (2015, zone, hachure), état à chaque étape (0 → 3), interactions (repère + info-bulle, clavier, mise en avant d'une courbe,
 * halo d'une période), question « À votre avis ? », aller-retour d'étapes (pixels identiques), console propre. */
const path = require('path');
const deck = require(path.resolve(__dirname, '..', 'deck.js'));

const ID = 'prix-2020', S = '#slide-' + ID;
const EXPECT = {
  title: 'Avant 2020, le sucre était déclaré 2,6 fois moins cher que le cours mondial',
  years: [2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025],
  declared: [122, 120, 121, 124, 395, 528, 658, 796, 649, 534],
  world: [398, 353, 276, 280, 283, 390, 408, 516, 449, 372],
  ratios: [0.3054, 0.3406, 0.4392, 0.4438, 1.3968, 1.3543, 1.6142, 1.5403, 1.4475, 1.4367],
  xTicks: ['2016', '2018', '2020', '2022', '2024', '2025*'],
  yTicks: ['0', '100', '200', '300', '400', '500', '600', '700', '800', '900'],
  texts: [   // texte exact (\n = saut de ligne), couleur, graisse
    ['dollars US par tonne', '#5e5b52', '400'],
    ['prix mondial\ndu sucre brut', '#5e5b52', '400'],
    ["prix unitaire déclaré\nà l'import (Mauritanie)", '#6e963d', '700'],
    ['2016–2019 : prix déclaré\n= 0,38 × prix mondial', '#b9782d', '700'],
    ['2020–2025 : 1,46 × prix mondial\n(sucre raffiné + fret + assurance)', '#5e5b52', '400'],
    ['124', '#6e963d', null], ['796', '#6e963d', null]
  ],
  // (x, y) de scène à ± 3 px : spécification §10
  anchors: [['declared', 2023, 1150, 323], ['declared', 2019, 730, 833], ['world', 2016, 415, 625]]
};
const xOf = year => 373.4 + (year - 2015.6) * 104.893, yOf = v => 926.6 - v * 0.7583;      // formules §5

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

/** Lit dans le DOM : points, textes, séries, états d'opacité effective (produit des opacités jusqu'à la racine du svg). */
const readDom = () => {
  const root = document.querySelector('#slide-prix-2020');
  const eff = el => { let o = 1; for (let n = el; n && n !== root; n = n.parentElement) { const cs = getComputedStyle(n); o *= parseFloat(cs.opacity); if (cs.visibility === 'hidden') return 0; } return o; };
  const ctr = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const pts = [...root.querySelectorAll('circle.pt')].map(c => ({ series: c.dataset.series, year: +c.dataset.year, value: +c.dataset.value, raw: +c.dataset.raw, c: ctr(c), o: eff(c), r: +c.getAttribute('r'), fill: c.getAttribute('fill') }));
  const texts = [...root.querySelectorAll('svg text')].map(t => ({
    text: t.querySelector('tspan') ? [...t.querySelectorAll('tspan')].map(s => s.textContent).join('\n') : t.textContent, fill: t.getAttribute('fill').toLowerCase(), weight: t.getAttribute('font-weight'),
    size: +t.getAttribute('font-size'), cls: t.getAttribute('class'), o: eff(t)
  }));
  const path = id => { const p = root.querySelector('.series-' + id + ' path.line'); return { stroke: p.getAttribute('stroke').toLowerCase(), width: +p.getAttribute('stroke-width'), dash: p.getAttribute('stroke-dasharray') }; };
  const groups = [...root.querySelectorAll('.series')].map(g => g.dataset.series);
  const tip = document.querySelector('#slide-prix-2020 .atay-tip');
  return {
    title: root.querySelector('.duo-title').textContent.trim(), pts, texts, line: { world: path('world'), declared: path('declared') }, order: groups,
    axisX: [...root.querySelectorAll('.axis-x text')].map(t => t.textContent), axisY: [...root.querySelectorAll('.axis-y text')].map(t => t.textContent),
    o: {
      annBefore: eff(root.querySelector('.annot-before')), annAfter: eff(root.querySelector('.annot-after')),
      lblDeclared: eff(root.querySelector('.lbl-declared')), lblWorld: eff(root.querySelector('.lbl-world')),
      zoneBefore: parseFloat(getComputedStyle(root.querySelector('.zone-before')).opacity), zoneAfter: parseFloat(getComputedStyle(root.querySelector('.zone-after')).opacity)
    },
    patterns: root.querySelectorAll('pattern').length, hatches: root.querySelectorAll('[fill^="url(#"]').length,
    tip: tip ? { on: tip.classList.contains('is-on'), text: tip.textContent, box: (() => { const r = tip.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; })() } : null,
    cursor: eff(root.querySelector('.cursor')), cursorX: ctr(root.querySelector('.cursor line'))[0],
    focus: root.querySelector('.prix-chart').dataset.focus || '', pressed: [...root.querySelectorAll('.series-label')].map(l => l.getAttribute('aria-pressed'))
  };
};

(async () => {
  const { browser, page } = await deck.open({ query: 'test=1', w: 1920, h: 1080 });
  const dom = () => page.evaluate(readDom);
  const stage = await page.evaluate(() => { const r = document.getElementById('stage').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; });

  console.log('— État final (étape 3)');
  await deck.go(page, ID, 3);
  let d = await dom();
  check(d.title === EXPECT.title, 'titre exact', d.title);
  const decl = d.pts.filter(p => p.series === 'declared'), world = d.pts.filter(p => p.series === 'world');
  check(decl.length === 10 && world.length === 10, '10 points « declared » + 10 points « world »', [decl.length, world.length]);
  check(same(decl.map(p => p.year), EXPECT.years) && same(world.map(p => p.year), EXPECT.years), 'années 2016 → 2025, dans l’ordre, aucun point 2015');
  check(same(decl.map(p => p.value), EXPECT.declared), 'valeurs déclarées 122 … 796 … 534', decl.map(p => p.value));
  check(same(world.map(p => p.value), EXPECT.world), 'valeurs du cours mondial 398 … 516 … 372', world.map(p => p.value));
  check(d.pts.every(p => near(p.c[0], xOf(p.year), 2) && near(p.c[1], yOf(p.value), 2)), 'chaque point à ± 2 px de x = 373,4 + (année − 2015,6) × 104,893 et y = 926,6 − v × 0,7583');
  for (const [s, yr, ex, ey] of EXPECT.anchors) {
    const p = d.pts.find(q => q.series === s && q.year === yr);
    check(near(p.c[0], ex, 3) && near(p.c[1], ey, 3), `point ${s} ${yr} en (${ex} ; ${ey}) ± 3 px`, p.c.map(Math.round));
  }
  check(d.pts.filter(p => p.series === 'declared').every(p => near(p.raw, p.value, 0.5)) && d.pts.filter(p => p.series === 'world').every(p => near(p.raw, p.value, 0.5)), 'valeurs brutes (data-raw) à ≤ 0,5 USD/t des valeurs tracées');
  check(d.pts.every(p => p.o === 1), 'tous les points visibles à l’état final');
  check(d.line.world.stroke === '#5e5b52' && d.line.world.dash === '18.2 9.1' && d.line.world.width === 4.5, 'courbe du cours mondial : #5E5B52, pointillé 18,2 / 9,1, 4,5 px', d.line.world);
  check(d.line.declared.stroke === '#6e963d' && !d.line.declared.dash && d.line.declared.width === 5.9, 'courbe déclarée : #6E963D, trait plein, 5,9 px', d.line.declared);
  check(same(d.order, ['world', 'declared']), 'ordre de superposition : la courbe verte est au-dessus de la grise', d.order);
  check(d.pts.find(p => p.series === 'world').r === 5.7 && d.pts.find(p => p.series === 'declared').r === 7.95, 'rayons des marqueurs 5,7 et 7,95 px (Ø 11,4 et 15,9)');
  check(same(d.axisX, EXPECT.xTicks), 'graduations de l’axe x : 2016, 2018, 2020, 2022, 2024, 2025* (et aucune autre)', d.axisX);
  check(same(d.axisY, EXPECT.yTicks), 'graduations de l’axe y : 0, 100 … 900', d.axisY);
  for (const [t, fill, weight] of EXPECT.texts) {
    const f = d.texts.find(x => x.text === t);
    check(!!f && f.fill === fill && (weight === null || f.weight === weight) && f.size >= 24 && f.o === 1, `texte « ${t.replace('\n', ' / ')} » (${fill}${weight ? ', ' + weight : ''}, ≥ 24 px, visible)`, f);
  }
  const expectedTexts = [...EXPECT.xTicks, ...EXPECT.yTicks, ...EXPECT.texts.map(t => t[0])].sort();
  check(same(d.texts.map(t => t.text).sort(), expectedTexts), 'inventaire complet des textes : rien d’ajouté, rien d’oublié (23 textes)', d.texts.length);
  check(d.patterns === 0 && d.hatches === 0, 'aucune hachure ni motif dans l’état de repos');
  check(d.o.zoneBefore === 0 && d.o.zoneAfter === 0, 'aucune zone colorée dans l’état final (la teinte de l’étape 2 est retirée)', [d.o.zoneBefore, d.o.zoneAfter]);
  check(d.o.annBefore === 1 && d.o.annAfter === 1 && d.o.lblDeclared === 1 && d.o.lblWorld === 1, 'annotations et étiquettes de fin visibles');
  const data = await page.evaluate(() => ATAY.data['prix-2020']);
  check(same(data.rows.map(r => r.declared_usd_t), EXPECT.declared) && same(data.rows.map(r => r.world_usd_t), EXPECT.world), 'data/prix-2020.js = valeurs de la spécification');
  check(same(data.rows.map(r => +r.ratio.toFixed(4)), EXPECT.ratios), 'rapports annuels déclaré / mondial = spécification');
  const meanB = data.periods[0].ratio, meanA = data.periods[1].ratio;
  check(meanB === 0.38 && meanA === 1.46 && Math.round(10 / meanB) / 10 === 2.6, 'moyennes 0,38 et 1,46 ; 1 ÷ 0,38 ≈ 2,6 (titre)');

  console.log('— États par étape');
  const states = {};
  for (let k = 0; k <= 3; k++) { await deck.go(page, ID, k); states[k] = await dom(); }
  check(states[0].pts.filter(p => p.series === 'world').every(p => p.o === 1) && states[0].pts.filter(p => p.series === 'declared').every(p => p.o === 0), 'étape 0 : seul le cours mondial (pointillé gris) est tracé', null);
  check(states[0].o.lblWorld === 1 && states[0].o.lblDeclared === 0 && states[0].o.annBefore === 0 && states[0].o.annAfter === 0, 'étape 0 : étiquette du cours mondial seule, aucune annotation');
  check(states[1].pts.every(p => p.o === 1) && states[1].o.lblDeclared === 1 && states[1].texts.find(t => t.text === '124').o === 1, 'étape 1 : courbe verte complète, « 124 » et « 796 », étiquette de fin');
  check(states[1].o.annBefore === 0 && states[1].o.annAfter === 0 && states[1].o.zoneBefore === 0, 'étape 1 : pas encore d’annotation ni de teinte');
  check(states[2].o.annBefore === 1 && states[2].o.annAfter === 0 && states[2].o.zoneBefore > 0.3 && states[2].o.zoneAfter === 0, 'étape 2 : annotation orange « 0,38 × » + zone 2016–2019 teintée', states[2].o);
  check(states[3].o.annBefore === 1 && states[3].o.annAfter === 1 && states[3].o.zoneBefore === 0 && states[3].o.zoneAfter === 0, 'étape 3 : annotation « 1,46 × », plus de teinte (= figure d’origine)', states[3].o);

  console.log('— Interactions');
  await deck.go(page, ID, 3);
  const norm1 = s => norm(s);
  await page.mouse.move(730, 600);
  d = await dom();
  check(d.tip && d.tip.on, 'survol : l’info-bulle s’affiche');
  const t19 = norm1(d.tip.text);
  check(/^2019/.test(t19) && t19.includes('124 USD/t') && t19.includes('280 USD/t') && t19.includes('× 0,44') && t19.includes('Moyenne 2016–2019 : × 0,38'), 'info-bulle 2019 : année, déclaré 124, mondial 280, rapport × 0,44, moyenne × 0,38', t19);
  check(d.cursor === 1 && near(d.cursorX, 730, 2), 'le repère vertical se place sur l’année survolée (x = 730)', d.cursorX);
  check(d.tip.box[0] >= stage[0] && d.tip.box[1] >= stage[1] && d.tip.box[2] <= stage[2] && d.tip.box[3] <= stage[3], 'l’info-bulle reste dans la scène');
  await page.mouse.move(1360, 300); d = await dom();
  check(/^2025\* — provisoire/.test(norm1(d.tip.text)) && norm1(d.tip.text).includes('Moyenne 2020–2025 : × 1,46') && norm1(d.tip.text).includes('534 USD/t'), 'info-bulle 2025* : « provisoire » et moyenne × 1,46');
  check(d.tip.box[2] <= stage[2] && d.tip.box[3] <= stage[3], 'info-bulle près du bord : toujours dans la scène');
  await page.mouse.move(100, 100); d = await dom();
  check(!d.tip.on && d.cursor === 0, 'hors du graphique : info-bulle et repère disparaissent');
  await deck.go(page, ID, 0); await page.mouse.move(730, 600); d = await dom();
  check(!norm1(d.tip.text).includes('Prix déclaré') && norm1(d.tip.text).includes('280 USD/t'), 'étape 0 : l’info-bulle ne montre que le cours mondial', norm1(d.tip.text));
  await page.mouse.move(100, 100);
  await deck.go(page, ID, 3);
  await page.evaluate(() => document.querySelector('#slide-prix-2020 .hit').focus());
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight');
  d = await dom();
  check(/^2018/.test(norm1(d.tip.text)) && (await deck.state(page)).step === 3, 'clavier : ← / → changent d’année sans changer de slide ni d’étape', norm1(d.tip.text));
  await page.keyboard.press('Escape'); d = await dom();
  check(!d.tip.on && (await deck.state(page)).id === ID, 'Échap : quitte le graphique (pas la slide)');
  await page.mouse.move(600, 450); d = await dom();   // survol de l'annotation orange : halo de la période
  check(d.o.zoneBefore > 0.3 && d.o.zoneAfter === 0, 'survol de l’annotation 2016–2019 : halo de la période', d.o);
  await page.mouse.move(1100, 815); d = await dom();
  check(d.o.zoneAfter > 0.3 && d.o.zoneBefore === 0, 'survol de l’annotation 2020–2025 : halo de la période', d.o);
  await page.mouse.move(100, 100);
  await page.mouse.click(1450, 640); d = await dom();
  check(d.focus === 'world' && d.pressed.includes('true'), 'clic sur l’étiquette du cours mondial : la courbe est mise en avant', [d.focus, d.pressed]);
  await page.mouse.click(1450, 640); d = await dom();
  check(d.focus === '' && !d.pressed.includes('true'), 'second clic : retour à l’affichage normal');
  await page.evaluate(() => document.querySelector('#slide-prix-2020 .lbl-declared').focus());
  await page.keyboard.press('Enter'); d = await dom();
  check(d.focus === 'declared' && (await deck.state(page)).id === ID, 'clavier : Entrée sur l’étiquette met la courbe en avant (sans changer de slide)');
  await page.keyboard.press('Enter');

  console.log('— Question « À votre avis ? »');
  const pred = await page.evaluate(() => { const p = ATAY.engine.get('prix-2020').def.predict; return p && { prompt: p.prompt, options: p.options.map(o => [o.t, !!o.ok, !!o.why]), after: !!p.after }; });
  check(pred && /combien de fois moins cher que le cours mondial/.test(pred.prompt.replace(/&nbsp;/g, ' ')), 'predict : question posée', pred && pred.prompt);
  check(pred && pred.options.filter(o => o[1]).length === 1 && pred.options.find(o => o[1])[0] === '2,6 fois' && pred.options.every(o => o[2]), 'predict : une seule bonne réponse « 2,6 fois » (= titre), chaque option explique', pred && pred.options);

  console.log('— Aller-retour d’étapes (états identiques, pixels)');
  const shots = {}, seq = [0, 1, 2, 1, 0, 2, 0, 3, 1, 3];
  await page.mouse.move(5, 5); await page.evaluate(() => { const a = document.activeElement; if (a && a.blur) a.blur(); });   // plus de survol ni de focus résiduels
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
  for (const k of [0, 1, 2, 3, 1, 0, 3]) {
    await deck.go(stat.page, ID, k);
    await anim.page.evaluate(([t, s]) => ATAY.engine.go(t, s, { animate: true }), [ID, k]);
    await anim.page.evaluate(() => ATAY.engine.settled(15000)); await anim.page.waitForTimeout(700);   // 700 ms : fin du fondu des teintes
    const a = await stat.page.screenshot({ clip }), b = await anim.page.screenshot({ clip });
    const df = await pixelDiff(stat.page, a, b);
    check(df.n <= NOISE, `étape ${k} atteinte en animant : identique à la capture statique (≤ ${NOISE} px de bruit)`, df);
  }
  check(anim.page._atayErrors.length === 0, 'console propre en mode animé', anim.page._atayErrors);
  await stat.browser.close(); await anim.browser.close();

  console.log(`\n${passed} vérification(s) réussie(s), ${failed} échec(s).`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
