#!/usr/bin/env node
/* Vérification de la slide « miroir » — node tools/qa/specs/miroir.check.js
   Relit le DOM (?test, 1920×1080) et compare aux valeurs de tools/reference/chart_specs/miroir.md (§3, §4, §10) :
   titre et textes exacts, 11 haltères (11 barres grises, 11 points orange, 11 points verts), valeurs brutes, couleurs, 6 étiquettes de valeur,
   graduations, positions sur la scène Canva (± 3 px), état à chaque étape, aller-retour 0→1→2→1→0→2→0 (captures identiques),
   info-bulle (année survolée), verrou au clic, isolement d'une série, clavier, predict, ?print, mouvement réduit, console propre.
   Code de sortie ≠ 0 si un test échoue. */
const crypto = require('crypto');
const deck = require('../deck');

let fails = 0, passes = 0;
function ok(cond, msg, extra) { if (cond) passes++; else { fails++; console.log('  ✗ ' + msg + (extra !== undefined ? ' — ' + JSON.stringify(extra) : '')); } }
const near = (a, b, tol) => Math.abs(a - b) <= tol;
const R = '#slide-miroir';
const NB = '\u00A0';                                  // espace insécable (kit.NBSP) avant l'unité et « % »
const hash = buf => crypto.createHash('md5').update(buf).digest('hex');

// Valeurs attendues (spec §3 et §10) : déclaré par la Mauritanie / par les exportateurs (M USD, 1 décimale)
const DECLARED = [15.2, 18.8, 18.6, 18.9, 20.6, 19.5, 24.3, 22.7, 22.4, 21.4, 22.7];
const MIRROR = [56.5, 61.1, 65.9, 60.8, 64.4, 61.3, 77.1, 57.5, 67.8, 67.1, 85.0];
const YEARS = [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025];
const xScene = year => 387.74 + (year - 2014.5) * 91.496, yScene = v => 904.03 - v * 6.8306;   // formules du §5

/** Centre (coordonnées de scène = de la fenêtre à l'échelle 1) et attributs d'un ensemble de marques. */
const marks = (page, sel) => page.evaluate(s => Array.from(document.querySelectorAll(s)).map(e => {
  const b = e.getBoundingClientRect(), cs = getComputedStyle(e);
  return { year: +e.dataset.year, value: parseFloat(e.dataset.value), label: e.dataset.label, cx: b.left + b.width / 2, cy: b.top + b.height / 2, w: b.width, h: b.height,
    fill: cs.fill, stroke: cs.stroke, sw: parseFloat(cs.strokeWidth), op: parseFloat(cs.opacity), text: e.textContent };
}), sel);
const tipText = page => page.evaluate(sel => { const t = document.querySelector(sel + ' .atay-tip'); return t && t.classList.contains('is-on') ? t.textContent.replace(/[ \t\r\n]+/g, ' ') : null; }, R);

(async () => {
  const { browser, page } = await deck.open({ query: 'test=1' });
  await deck.go(page, 'miroir', 2);

  /* ── 1. Textes exacts ── */
  const title = await page.evaluate(sel => document.querySelector(sel + ' .title').textContent.trim(), R);
  ok(title === "La Chine déclare 3 fois plus de thé vendu que la Mauritanie n'en déclare acheté", 'titre exact', title);
  const defTitle = await page.evaluate(() => ATAY.engine.flow().find(s => s.id === 'miroir').title);
  ok(defTitle === title, 'titre de la définition = titre affiché', defTitle);
  const svgTexts = await page.evaluate(sel => Array.from(document.querySelectorAll(sel + ' svg text')).map(t => t.textContent), R);
  ok(svgTexts.includes('Écart moyen 2015–2025 : valeur × 3,2'), 'annotation exacte (tiret demi-cadratin, « × », virgule)', svgTexts.filter(t => t.startsWith('Écart')));
  const serLabels = await page.evaluate(sel => Array.from(document.querySelectorAll(sel + ' .lbl')).map(g => Array.from(g.querySelectorAll('tspan')).map(t => t.textContent)), R);
  ok(JSON.stringify(serLabels) === JSON.stringify([['déclaré par les', 'exportateurs (Chine…)'], ['déclaré par la', 'Mauritanie']]), 'libellés des deux séries', serLabels);
  ok(svgTexts.includes('millions de dollars US courants'), 'libellé de l’axe y');
  const xTicks = await page.evaluate(sel => Array.from(document.querySelectorAll(sel + ' .ticks text[data-year]')).map(t => t.textContent), R);
  ok(JSON.stringify(xTicks) === JSON.stringify(['2015', '2017', '2019', '2021', '2023', '2025*']), 'graduations x : une année sur deux + 2025*', xTicks);
  const yTicks = await page.evaluate(sel => Array.from(document.querySelectorAll(sel + ' .ticks text[data-tick]')).map(t => t.textContent), R);
  ok(JSON.stringify(yTicks) === JSON.stringify(['0', '20', '40', '60', '80', '100']), 'graduations y', yTicks);

  /* ── 2. Marques à l'état final ── */
  const gaps = await marks(page, R + ' .gap'), dM = await marks(page, R + ' .dot[data-series="mirror"]'), dD = await marks(page, R + ' .dot[data-series="declared"]');
  ok(gaps.length === 11 && dM.length === 11 && dD.length === 11, '11 barres grises, 11 points orange, 11 points verts', [gaps.length, dM.length, dD.length]);
  ok(dD.every((m, i) => m.year === YEARS[i] && near(m.value, DECLARED[i], 0.051)), 'valeurs vertes (M USD, 1 décimale)', dD.map(m => m.value));
  ok(dM.every((m, i) => m.year === YEARS[i] && near(m.value, MIRROR[i], 0.051)), 'valeurs orange (M USD, 1 décimale)', dM.map(m => m.value));
  ok(dM.every((m, i) => m.value > dD[i].value && near(m.value / dD[i].value, [3.72, 3.24, 3.54, 3.22, 3.13, 3.15, 3.18, 2.53, 3.02, 3.13, 3.74][i], 0.02)), 'rapports annuels (2,5 à 3,7) et orange toujours au-dessus du vert');
  ok(dM.every((m, i) => near(m.cx, xScene(m.year), 3) && near(m.cy, yScene(m.value), 3)), 'points orange à leur position Canva (± 3 px)', dM.slice(-1));
  ok(dD.every((m, i) => near(m.cx, xScene(m.year), 3) && near(m.cy, yScene(m.value), 3)), 'points verts à leur position Canva (± 3 px)', dD.slice(0, 1));
  ok(near(dM[10].cx, 1348, 3) && near(dM[10].cy, 323, 3) && near(dD[10].cy, 749, 3) && near(dM[6].cy, 377, 3) && near(dD[0].cy, 800, 3), 'repères : orange 2025 (1 348 ; 323), vert 2025 (749), orange 2021 (377), vert 2015 (800)');
  ok(dM.every(m => m.fill === 'rgb(185, 120, 45)' && m.op === 1) && dD.every(m => m.fill === 'rgb(8, 101, 54)' && m.op === 1), 'couleurs #B9782D (orange) et #086536 (vert), opaques');
  ok(dM.every(m => near(m.w, 23.8, 1.2)), 'diamètre des points ≈ 23,8 px', dM[0].w);
  ok(gaps.every(m => m.stroke === 'rgb(222, 218, 203)' && near(m.sw, 13.6, 0.1)), 'barres grises #DEDACB, 13,6 px', gaps[0]);
  ok(gaps.every((m, i) => near(m.cy, (yScene(MIRROR[i]) + yScene(DECLARED[i])) / 2, 3) && near(m.h, yScene(DECLARED[i]) - yScene(MIRROR[i]), 3)), 'barres grises entre les centres des deux points');
  const vals = await marks(page, R + ' text.val');
  const vM = await page.evaluate(sel => Array.from(document.querySelectorAll(sel + ' text.val[data-series="mirror"]')).map(t => [+t.dataset.year, t.textContent]), R);
  const vD = await page.evaluate(sel => Array.from(document.querySelectorAll(sel + ' text.val[data-series="declared"]')).map(t => [+t.dataset.year, t.textContent]), R);
  ok(JSON.stringify(vM) === JSON.stringify([[2015, '56'], [2020, '61'], [2025, '85']]), 'étiquettes orange 56 · 61 · 85 (2015, 2020, 2025 seulement)', vM);
  ok(JSON.stringify(vD) === JSON.stringify([[2015, '15'], [2020, '19'], [2025, '23']]), 'étiquettes vertes 15 · 19 · 23 (2015, 2020, 2025 seulement)', vD);
  ok(vals.length === 6, 'six étiquettes de valeur au total', vals.length);
  const rings = await marks(page, R + ' .ring');
  ok(rings.length === 2 && rings.every(r => r.op === 1), 'étape 2 : halo sur les deux points de 2025*', rings.length);
  const annotOn = await page.evaluate(sel => { const r = document.querySelector(sel + ' #miroir-annot-clip rect'); return +r.getAttribute('width'); }, R);
  ok(annotOn > 400, 'étape 2 : annotation révélée (clip)', annotOn);
  const ratioTxt = await page.evaluate(sel => document.querySelector(sel + ' .annot .ratio').textContent, R);
  ok(ratioTxt === '3,2', 'le compteur s’arrête sur « 3,2 »', ratioTxt);
  const aBox = await page.evaluate(sel => { const b = document.querySelector(sel + ' .annot text').getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; }, R);
  ok(near(aBox.x, 407.5, 4) && aBox.y > 230 && aBox.y < 250 && aBox.w < 560, 'annotation à sa place (x ≈ 407, y ≈ 237–268)', aBox);
  const lblBox = await page.evaluate(sel => Array.from(document.querySelectorAll(sel + ' .lbl text')).map(t => { const b = t.getBoundingClientRect(); return { x: b.left, y: b.top + b.height / 2, r: b.right }; }), R);
  ok(near(lblBox[0].x, 1381, 4) && near(lblBox[0].y, 323, 8) && near(lblBox[1].x, 1381, 4) && near(lblBox[1].y, 749, 8), 'libellés directs à droite de la colonne 2025, centrés sur leur point', lblBox);
  ok(lblBox[0].r < 1700, 'le libellé orange ne déborde pas', lblBox[0].r);
  const axis = await page.evaluate(sel => { const l = Array.from(document.querySelectorAll(sel + ' .frame > line')).map(e => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; }); const g = Array.from(document.querySelectorAll(sel + ' .grid line')).map(e => e.getBoundingClientRect().top); return { l, g }; }, R);
  ok(near(axis.l[1][0], 388, 3) && near(axis.l[0][1], 904, 3), 'axes : y à x ≈ 388, x à y ≈ 904', axis.l);
  ok(near(axis.g[axis.g.length - 1], 221, 3), 'grille 100 à y ≈ 221', axis.g);
  ok(axis.g.length === 5, '5 traits de grille horizontaux (20 … 100)', axis.g.length);

  /* ── 3. État à chaque étape ── */
  const probe = () => page.evaluate(sel => {
    const op = s => Array.from(document.querySelectorAll(sel + ' ' + s)).map(e => parseFloat(e.style.opacity === '' ? '1' : e.style.opacity));
    return {
      dD: Array.from(document.querySelectorAll(sel + ' .dot[data-series="declared"]')).map(e => +e.getAttribute('r')),
      dM: op('.dot[data-series="mirror"]'), gapLen: Array.from(document.querySelectorAll(sel + ' .gap')).map(e => Math.abs(e.getAttribute('y2') - e.getAttribute('y1'))),
      vM: op('text.val[data-series="mirror"]'), vD: op('text.val[data-series="declared"]'),
      annot: +document.querySelector(sel + ' #miroir-annot-clip rect').getAttribute('width'), ring: op('.ring'), hint: document.querySelector(sel + ' .hint').classList.contains('is-in')
    };
  }, R);
  await deck.go(page, 'miroir', 0);
  let p = await probe();
  ok(p.dD.every(r => near(r, 11.9, 0.01)), 'étape 0 : points verts posés');
  ok(p.dM.every(o => o === 0) && p.gapLen.every(l => l < 0.01) && p.vM.every(o => o === 0), 'étape 0 : ni point orange, ni barre grise, ni étiquette orange', p);
  ok(p.annot === 0 && p.ring.every(o => o === 0), 'étape 0 : ni annotation ni halo');
  ok(p.vD.every(o => o === 1), 'étape 0 : étiquettes vertes visibles');
  await deck.go(page, 'miroir', 1);
  p = await probe();
  ok(p.dM.every(o => o === 1) && p.gapLen.every(l => l > 100) && p.vM.every(o => o === 1), 'étape 1 : points orange, barres grises et étiquettes orange visibles', p);
  ok(p.annot === 0 && p.ring.every(o => o === 0), 'étape 1 : pas encore d’annotation ni de halo');
  await deck.go(page, 'miroir', 2);
  p = await probe();
  ok(p.annot > 400 && p.ring.every(o => o === 1), 'étape 2 : annotation et halo');

  /* ── 4. Aller-retour d'étapes : états identiques (captures animées terminées) ── */
  const seen = {};
  const seq = [0, 1, 2, 1, 0, 2, 0, 1, 2];
  for (const s of seq) {
    await page.evaluate(st => ATAY.engine.go('miroir', st, { animate: true }), s);
    await page.evaluate(() => ATAY.engine.settled(15000));
    const shot = hash(await page.screenshot());
    if (seen[s] === undefined) seen[s] = shot; else ok(seen[s] === shot, 'aller-retour : l’étape ' + s + ' revisitée est identique (captures)');
  }
  ok(new Set(Object.values(seen)).size === 3, 'les trois étapes sont visuellement distinctes');

  /* ── 5. Info-bulle, verrou, isolement, clavier ── */
  await deck.go(page, 'miroir', 2);
  await page.mouse.move(891, 600); await page.waitForTimeout(250);
  const tip = await tipText(page);
  ok(tip && tip.includes('2020') && tip.includes('19,5' + NB + 'M USD') && tip.includes('61,3' + NB + 'M USD') && tip.includes('41,9' + NB + 'M USD') && tip.includes('×' + NB + '3,1'), 'survol 2020 : 19,5 · 61,3 · 41,9 M USD et × 3,1', tip);
  ok(tip && tip.includes('98' + NB + '%'), 'survol 2020 : part de la Chine (98 %)', tip);
  const tipBox = await page.evaluate(sel => { const b = document.querySelector(sel + ' .atay-tip').getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; }, R);
  ok(tipBox[0] >= 0 && tipBox[1] >= 0 && tipBox[2] <= 1920 && tipBox[3] <= 1080, 'l’info-bulle reste dans la scène', tipBox);
  const dim = await page.evaluate(sel => Array.from(document.querySelectorAll(sel + ' .yr')).map(y => ({ y: +y.dataset.year, op: parseFloat(getComputedStyle(y).opacity), act: y.classList.contains('is-active') })), R);
  ok(dim.filter(d => d.act).length === 1 && dim.find(d => d.act).y === 2020 && dim.filter(d => !d.act).every(d => near(d.op, 0.45, 0.02)), 'survol : les autres années passent à 45 %', dim.map(d => d.op));
  await page.mouse.move(1349, 640); await page.waitForTimeout(250);
  const tip25 = await tipText(page);
  ok(tip25 && tip25.includes('2025*') && tip25.includes('provisoire') && tip25.includes('85,0' + NB + 'M USD') && tip25.includes('×' + NB + '3,7'), 'survol 2025* : provisoire, 85,0 M USD, × 3,7', tip25);
  const tipBox2 = await page.evaluate(sel => { const b = document.querySelector(sel + ' .atay-tip').getBoundingClientRect(); return [b.left, b.right]; }, R);
  ok(tipBox2[1] <= 1920, 'info-bulle de 2025* dans la scène (bascule à gauche)', tipBox2);
  await page.mouse.move(520, 640); await page.waitForTimeout(150);
  const tip16 = await tipText(page);
  ok(tip16 && tip16.includes('aberrante') && !tip16.includes('16,63'), 'survol 2016 : quantité aberrante signalée, 16,63 USD/kg non affiché', tip16);
  await page.mouse.click(891, 600); await page.mouse.move(1100, 160); await page.waitForTimeout(250);
  const pressed = await page.evaluate(sel => Array.from(document.querySelectorAll(sel + ' .hit')).filter(h => h.getAttribute('aria-pressed') === 'true').map(h => h.dataset.year), R);
  ok(JSON.stringify(pressed) === '["2020"]', 'clic : l’année 2020 est verrouillée (aria-pressed)', pressed);
  ok((await tipText(page)) !== null, 'l’info-bulle de l’année verrouillée reste affichée après le survol');
  await page.mouse.click(891, 600); await page.mouse.move(1100, 160); await page.waitForTimeout(150);
  ok((await tipText(page)) === null, 'second clic : déverrouillage, plus d’info-bulle');
  // annotation (barres grises épaissies + rapport annuel et cumuls)
  await page.mouse.move(600, 252); await page.waitForTimeout(250);
  const ta = await tipText(page), thick = await page.evaluate(sel => parseFloat(getComputedStyle(document.querySelector(sel + ' .gap')).strokeWidth), R);
  ok(ta && ta.includes('2,5') && ta.includes('3,7') && ta.includes('225' + NB + 'M USD') && ta.includes('725' + NB + 'M USD') && ta.includes('499' + NB + 'M USD'), 'annotation : rapport 2,5 à 3,7, cumuls 225 / 725 / 499 M USD', ta);
  ok(near(thick, 18, 0.5), 'annotation : barres grises épaissies à 18 px', thick);
  await page.mouse.move(1000, 1030);
  // isolement d'une série par clic sur son libellé
  await page.mouse.click(1450, 322); await page.mouse.move(1000, 1030); await page.waitForTimeout(350);
  const iso = await page.evaluate(sel => ({ iso: document.querySelector(sel + ' svg.chart').dataset.iso, d: parseFloat(getComputedStyle(document.querySelector(sel + ' g.ser[data-ser="declared"]')).opacity), m: parseFloat(getComputedStyle(document.querySelector(sel + ' g.ser[data-ser="mirror"]')).opacity) }), R);
  ok(iso.iso === 'mirror' && near(iso.d, 0.25, 0.03) && iso.m === 1, 'clic sur le libellé orange : la série verte passe à 25 %', iso);
  await page.mouse.click(1450, 322); await page.mouse.move(1000, 1030); await page.waitForTimeout(350);
  ok(await page.evaluate(sel => document.querySelector(sel + ' svg.chart').dataset.iso === undefined, R), 'second clic : retour');
  // clavier
  await deck.go(page, 'plan', 0); await deck.go(page, 'miroir', 1);                // nouvelle entrée : retour à l'état de repos (année tabulable = 2015)
  await page.evaluate(() => document.querySelector('#slide-miroir').focus());      // point de départ du clavier : la slide
  await page.keyboard.press('Tab');
  let focus = await page.evaluate(() => document.activeElement.dataset.year);
  ok(focus === '2015', 'Tab : le focus arrive sur la 1re année', focus);
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight');
  focus = await page.evaluate(() => document.activeElement.dataset.year);
  ok(focus === '2017' && (await deck.state(page)).step === 1, '→ → : le focus passe à 2017 sans changer d’étape', focus);
  const kt = await tipText(page);
  ok(kt && kt.includes('2017'), 'le focus clavier affiche l’info-bulle de 2017', kt);
  ok(kt && kt.includes('Écart'), 'étape 1 : l’info-bulle contient l’écart');
  await page.keyboard.press('Enter');
  ok(await page.evaluate(() => document.activeElement.getAttribute('aria-pressed')) === 'true', 'Entrée : verrouille l’année');
  await page.keyboard.press('Escape');
  ok(await page.evaluate(() => document.activeElement.getAttribute('aria-pressed')) === 'false', 'Échap : déverrouille');
  await deck.go(page, 'miroir', 0);
  await page.mouse.move(891, 600); await page.waitForTimeout(200);
  const t0 = await tipText(page);
  ok(t0 && t0.includes('19,5' + NB + 'M USD') && !t0.includes('61,3'), 'étape 0 : l’info-bulle ne dévoile pas encore les valeurs des exportateurs', t0);
  await page.mouse.move(1000, 1030);

  /* ── 6. predict, étapes, aria ── */
  const def = await page.evaluate(() => { const s = ATAY.engine.get('miroir').def; return { steps: s.steps, predict: s.predict, transition: s.transition }; });
  ok(def.steps === 2, 'steps = 2', def.steps);
  ok(def.predict && def.predict.options.length === 4 && def.predict.options.filter(o => o.ok).length === 1 && def.predict.options.find(o => o.ok).t.includes('3,2'), 'predict : 4 options, une seule juste (× 3,2)', def.predict && def.predict.options.map(o => [o.t, o.ok]));
  ok(def.predict && def.predict.options.every(o => o.why && o.why.length > 20), 'predict : chaque option a son explication');
  const aria = await page.evaluate(sel => ({ role: document.querySelector(sel + ' svg.chart').getAttribute('role'), label: document.querySelector(sel + ' svg.chart').getAttribute('aria-label'), hits: document.querySelectorAll(sel + ' .hit[aria-label]').length, tab: document.querySelectorAll(sel + ' .hit[tabindex="0"]').length }), R);
  ok(aria.label && aria.label.includes('3,2') && aria.hits === 11 && aria.tab === 1, 'aria : libellé du graphique, 11 années nommées, tabindex itinérant', aria);

  /* ── 7. Console propre ── */
  ok(deck.errors(page).length === 0, 'console propre (mode test)', deck.errors(page));
  await browser.close();

  /* ── 8. ?print : état final complet ── */
  {
    const { browser: b2, page: p2 } = await deck.open({ query: 'print' });
    await p2.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 20000 }).catch(() => {});
    const pr = await p2.evaluate(sel => { const r = document.querySelector(sel); if (!r) return null; const w = +r.querySelector('#miroir-annot-clip rect').getAttribute('width');
      return { annot: w, mirror: Array.from(r.querySelectorAll('.dot[data-series="mirror"]')).every(e => e.style.opacity === '1'), gap: Array.from(r.querySelectorAll('.gap')).every(e => Math.abs(e.getAttribute('y2') - e.getAttribute('y1')) > 100), ring: r.querySelectorAll('.ring').length }; }, R);
    ok(pr && pr.annot > 400 && pr.mirror && pr.gap && pr.ring === 2, '?print : état final complet (étape 2)', pr);
    ok(p2._atayErrors.length === 0, '?print : console propre', p2._atayErrors);
    await b2.close();
  }
  /* ── 9. Mouvement réduit : états finaux immédiats ── */
  {
    const { browser: b3, page: p3 } = await deck.open({ query: '', reducedMotion: true });
    await p3.evaluate(() => ATAY.engine.go('miroir', 0, { animate: true }));
    await p3.waitForTimeout(300);
    const st0 = await p3.evaluate(sel => Array.from(document.querySelectorAll(sel + ' .dot[data-series="declared"]')).every(e => +e.getAttribute('r') > 11), R);
    ok(st0, 'mouvement réduit : points verts posés tout de suite');
    await p3.evaluate(() => ATAY.engine.go('miroir', 2, { animate: true }));
    await p3.waitForTimeout(150);
    const st2 = await p3.evaluate(sel => ({ gap: Array.from(document.querySelectorAll(sel + ' .gap')).every(e => Math.abs(e.getAttribute('y2') - e.getAttribute('y1')) > 100), t: document.querySelector(sel + ' .annot .ratio').textContent, busy: ATAY.anim.busy() }), R);
    ok(st2.gap && st2.t === '3,2' && st2.busy === 0, 'mouvement réduit : étape 2 immédiate, aucune animation en cours', st2);
    ok(p3._atayErrors.length === 0, 'mouvement réduit : console propre', p3._atayErrors);
    await b3.close();
  }

  console.log(fails ? `\n✗ miroir : ${fails} échec(s), ${passes} test(s) réussis` : `✓ miroir : ${passes} tests réussis`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
