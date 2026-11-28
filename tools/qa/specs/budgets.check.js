#!/usr/bin/env node
/* Vérification de la slide « budgets » — node tools/qa/specs/budgets.check.js
   Relit le DOM (?test, 1920×1080) et compare aux valeurs de tools/reference/chart_specs/budgets.md (§3, §4, §5, §10) :
   titre et textes exacts, 25 rectangles (thé, sucre, Éducation, Santé, Agriculture × 5 ans), valeurs tracées, couleurs, largeur 50,3 px,
   20 étiquettes de valeur (texte exact, jamais recalculé), légende et note, graduations, positions sur la scène Canva (± 3 px),
   état à chaque étape (0 à 3), accolade « × 2,5 » à l'étape 2, aller-retour 0→1→2→3→2→1→0→3→0 (captures identiques),
   info-bulle (valeurs, rapports), verrou, légende cliquable, clavier, predict, ?print, mouvement réduit, console propre.
   Code de sortie ≠ 0 si un test échoue. */
const crypto = require('crypto');
const deck = require('../deck');

let fails = 0, passes = 0;
function ok(cond, msg, extra) { if (cond) passes++; else { fails++; console.log('  ✗ ' + msg + (extra !== undefined ? ' — ' + JSON.stringify(extra) : '')); } }
const near = (a, b, tol) => Math.abs(a - b) <= tol;
const R = '#slide-budgets';
const NBSP = ' ';                                  // espace insécable (kit.NBSP) : « × 2,5 », « 5,69 milliards de MRU »
const hash = buf => crypto.createHash('md5').update(buf).digest('hex');

// Valeurs attendues (spec §3 et §10)
const YEARS = [2021, 2022, 2023, 2024, 2025];
const TEA = [0.88, 0.84, 0.82, 0.85, 0.90];
const SUGAR = [5.99, 10.99, 11.01, 13.09, 9.65];
const TOTAL = [6.87, 11.83, 11.83, 13.94, 10.55];
const EDU = [7.14, 7.35, 7.57, 8.69, 9.54];
const HEALTH = [4.07, 5.01, 5.53, 5.69, 6.21];
const AGRI = [2.52, 2.83, 4.12, 4.04, 4.59];
const LABELS = {
  bill: ['6,9', '11,8', '11,8', '13,9', '10,6'], education: ['7,1', '7,3', '7,6', '8,7', '9,5'],
  health: ['4,1', '5,0', '5,5', '5,7', '6,2'], agriculture: ['2,5', '2,8', '4,1', '4,0', '4,6']
};
const COLORS = { tea: 'rgb(8, 101, 54)', sugar: 'rgb(110, 150, 61)', education: 'rgb(205, 191, 152)', health: 'rgb(185, 120, 45)', agriculture: 'rgb(167, 163, 150)' };
const SERIES_STEP = { bill: 0, education: 1, health: 2, agriculture: 3 };
// y de scène : y = 902,2 − v × 39,56 (spec §5) ; x du centre du groupe i : 527,6 + 251,57 × i
const yScene = v => 902.2 - v * 39.56, xGroup = i => 527.6 + 251.57 * i;
const OFFSET = { bill: -0.3, education: -0.1, health: 0.1, agriculture: 0.3 };

const rects = (page, sel) => page.evaluate(s => Array.from(document.querySelectorAll(s)).map(e => {
  const b = e.getBoundingClientRect(), cs = getComputedStyle(e);
  return { year: +e.dataset.year, series: e.dataset.series, value: parseFloat(e.dataset.value), x: b.left, y: b.top, w: b.width, h: b.height, cx: b.left + b.width / 2, fill: cs.fill, op: parseFloat(cs.opacity), text: e.textContent, label: e.dataset.label };
}), sel);
const tipText = page => page.evaluate(sel => { const t = document.querySelector(sel + ' .atay-tip'); return t && t.classList.contains('is-on') ? t.textContent.replace(/[ \t\r\n]+/g, ' ') : null; }, R);
/** Ce qui est visible à l'étape courante : hauteur des barres par série, opacité des étiquettes, légende, accolade. */
const probe = page => page.evaluate(sel => {
  const q = s => Array.from(document.querySelectorAll(sel + ' ' + s));
  const heightOf = id => q('.bar[data-series="' + id + '"]').map(e => +e.getAttribute('height'));
  const op = id => q('text.val[data-series="' + id + '"]').map(e => parseFloat(e.style.opacity === '' ? '1' : e.style.opacity));
  const brk = document.querySelector(sel + ' .brk');
  return {
    tea: heightOf('tea'), sugar: heightOf('sugar'), education: heightOf('education'), health: heightOf('health'), agriculture: heightOf('agriculture'),
    vBill: op('bill'), vEdu: op('education'), vHealth: op('health'), vAgri: op('agriculture'),
    legend: q('.legin').map(e => parseFloat(e.style.opacity === '' ? '1' : e.style.opacity)),
    brk: parseFloat(brk.style.opacity === '' ? '1' : brk.style.opacity), brkText: brk.querySelector('text').textContent,
    focus: document.querySelector(sel + ' svg.chart').classList.contains('has-focus'),
    focusYear: (q('.yr.is-focus')[0] || { dataset: {} }).dataset.year || null,
    hint: document.querySelector(sel + ' .hint').classList.contains('is-in')
  };
}, R);

(async () => {
  const { browser, page } = await deck.open({ query: 'test=1' });
  await deck.go(page, 'budgets', 3);

  /* ── 1. Textes exacts ── */
  const title = await page.evaluate(sel => document.querySelector(sel + ' .title').textContent.trim(), R);
  ok(title === 'En 2024, la facture thé + sucre (13,9 milliards MRU) vaut 2,5 fois le budget de la Santé', 'titre exact', title);
  const defTitle = await page.evaluate(() => ATAY.engine.flow().find(s => s.id === 'budgets').title);
  ok(defTitle === title, 'titre de la définition = titre affiché', defTitle);
  const legend = await page.evaluate(sel => Array.from(document.querySelectorAll(sel + ' .leg text')).map(t => t.textContent), R);
  ok(JSON.stringify(legend) === JSON.stringify(['facture thé + sucre (import.)', 'budget Éducation nationale', 'budget Santé', 'budget Agriculture*']), 'légende : 4 libellés exacts', legend);
  const note = await page.evaluate(sel => document.querySelector(sel + ' .leg-note').textContent, R);
  ok(note === 'dont thé (bas de la barre, vert foncé)', 'note « dont thé (bas de la barre, vert foncé) »', note);
  const xTicks = await page.evaluate(sel => Array.from(document.querySelectorAll(sel + ' .ticks text[data-year]')).map(t => t.textContent), R);
  ok(JSON.stringify(xTicks) === JSON.stringify(['2021', '2022', '2023', '2024', '2025*']), 'graduations x : 5 années, 2025* avec astérisque', xTicks);
  const yTicks = await page.evaluate(sel => Array.from(document.querySelectorAll(sel + ' .ticks text[data-tick]')).map(t => t.textContent), R);
  ok(JSON.stringify(yTicks) === JSON.stringify(['0', '2', '4', '6', '8', '10', '12', '14', '16']), 'graduations y : 0 … 16 (pas de 2)', yTicks);
  const yLabel = await page.evaluate(sel => Array.from(document.querySelectorAll(sel + ' .ticks text')).map(t => t.textContent).includes('milliards de MRU (ouguiyas)'), R);
  ok(yLabel, 'libellé de l’axe y « milliards de MRU (ouguiyas) »');

  /* ── 2. Barres à l'état final (étape 3 = la figure d'origine) ── */
  const bars = await rects(page, R + ' .bar');
  ok(bars.length === 25, '25 rectangles (5 années × 5 séries)', bars.length);
  const by = (s) => bars.filter(b => b.series === s).sort((a, b) => a.year - b.year);
  const expect = { tea: TEA, sugar: SUGAR, education: EDU, health: HEALTH, agriculture: AGRI };
  Object.keys(expect).forEach(s => ok(by(s).length === 5 && by(s).every((b, i) => b.year === YEARS[i] && near(b.value, expect[s][i], 0.0051)), 'valeurs tracées « ' + s + ' »', by(s).map(b => b.value)));
  ok(Object.keys(COLORS).every(s => by(s).every(b => b.fill === COLORS[s] && b.op === 1)), 'couleurs #086536 · #6E963D · #CDBF98 · #B9782D · #A7A396, opaques');
  ok(bars.every(b => near(b.w, 50.3, 1)), 'largeur des barres 50,3 px (± 1)', bars.map(b => b.w).slice(0, 3));
  // positions (sommets en y, bord gauche en x) : écart ≤ 3 px
  const tops = { bill: TOTAL, education: EDU, health: HEALTH, agriculture: AGRI };
  const posOk = Object.keys(tops).every(id => {
    const list = id === 'bill' ? by('sugar') : by(id);
    return list.every((b, i) => near(b.y, yScene(tops[id][i]), 3) && near(b.cx, xGroup(i) + OFFSET[id] * 251.57, 3));
  });
  ok(posOk, 'sommets et positions x des 20 barres (spec §5, ± 3 px)');
  ok(near(by('sugar')[3].y, 351, 3) && near(by('health')[3].y, 677, 3) && near(by('education')[3].y, 558, 3) && near(by('sugar')[0].y, 630, 3), 'repères : facture 2024 y ≈ 351, Santé 2024 ≈ 677, Éducation 2024 ≈ 558, facture 2021 ≈ 630');
  ok(by('tea').every((b, i) => near(b.y + b.h, 902.2, 2) && near(b.y, yScene(TEA[i]), 3)), 'le thé occupe la base de la barre (vert foncé)');
  ok(by('sugar').every((b, i) => near(b.y + b.h, by('tea')[i].y, 1.5)), 'le sucre est empilé sur le thé');
  const strokes = await page.evaluate(sel => Array.from(document.querySelectorAll(sel + ' .bar')).every(e => getComputedStyle(e).stroke === 'none' && !String(getComputedStyle(e).fill).startsWith('url')), R);
  ok(strokes, 'aucune bordure, aucune hachure (la barre 2025* est pleine)');
  // étiquettes : texte exact de la figure
  const vals = await page.evaluate(sel => Array.from(document.querySelectorAll(sel + ' text.val')).map(t => ({ s: t.dataset.series, y: +t.dataset.year, t: t.textContent, op: parseFloat(t.style.opacity === '' ? '1' : t.style.opacity), cx: t.getBoundingClientRect().left + t.getBoundingClientRect().width / 2, base: t.getBoundingClientRect().bottom })), R);
  ok(vals.length === 20 && vals.every(v => v.op === 1), '20 étiquettes de valeur visibles (aucune sur le thé)', vals.length);
  Object.keys(LABELS).forEach(s => ok(JSON.stringify(vals.filter(v => v.s === s).sort((a, b) => a.y - b.y).map(v => v.t)) === JSON.stringify(LABELS[s]), 'étiquettes « ' + s + ' » : ' + LABELS[s].join(' · '), vals.filter(v => v.s === s).map(v => v.t)));
  const l2024 = vals.find(v => v.s === 'bill' && v.y === 2024);
  ok(l2024 && near(l2024.cx, 1206.8, 4), 'étiquette « 13,9 » centrée sur la barre de la facture 2024', l2024);
  const labStyle = await page.evaluate(sel => ['bill', 'education', 'health', 'agriculture'].map(s => { const e = document.querySelector(sel + ' text.val[data-series="' + s + '"]'); const cs = getComputedStyle(e); return [cs.fill, cs.fontWeight, parseFloat(cs.fontSize)]; }), R);
  ok(labStyle[0][0] === 'rgb(8, 101, 54)' && labStyle[0][1] === '700' && labStyle[2][0] === 'rgb(185, 120, 45)' && labStyle[2][1] === '700' && labStyle[1][0] === 'rgb(94, 91, 82)' && labStyle[1][1] === '400' && labStyle[3][1] === '400', 'styles des étiquettes : facture et Santé en gras coloré, les autres en gris normal', labStyle);
  ok(labStyle.every(l => l[2] >= 24), 'étiquettes ≥ 24 px de scène', labStyle.map(l => l[2]));
  // légende : carrés, ordre, pas de chevauchement
  const legBox = await page.evaluate(sel => Array.from(document.querySelectorAll(sel + ' .leg')).map(g => { const sw = g.querySelector('.swatch').getBoundingClientRect(), t = g.querySelector('text').getBoundingClientRect(); return { sw: getComputedStyle(g.querySelector('.swatch')).fill, x0: sw.left, y: sw.top + sw.height / 2, tx: t.left, tr: t.right, size: parseFloat(getComputedStyle(g.querySelector('text')).fontSize), w: getComputedStyle(g.querySelector('text')).fontWeight }; }), R);
  ok(legBox.map(l => l.sw).join('|') === ['rgb(110, 150, 61)', 'rgb(205, 191, 152)', 'rgb(185, 120, 45)', 'rgb(167, 163, 150)'].join('|'), 'carrés de légende : olive (facture, pas le vert foncé), sable, orange, gris', legBox.map(l => l.sw));
  ok(near(legBox[0].x0 + 10.75, 414.4, 3) && legBox.every(l => near(l.y, 253.4, 3)), 'légende : 1er carré centré à x ≈ 414, y ≈ 253', legBox[0]);
  ok(legBox.every((l, i) => i === legBox.length - 1 || legBox[i + 1].x0 - l.tr >= 20), 'légende : au moins 20 px entre un libellé et le carré suivant (largeurs Work Sans mesurées)', legBox.map((l, i) => i ? legBox[i].x0 - legBox[i - 1].tr : null));
  ok(legBox[legBox.length - 1].tr < 1672, 'la légende ne déborde pas du tracé', legBox[3].tr);
  ok(legBox.every(l => l.size >= 24) && legBox[0].w === '700' && legBox[1].w === '400' && legBox[2].w === '700' && legBox[3].w === '400', 'légende : 24 px, gras pour la facture et la Santé', legBox.map(l => [l.size, l.w]));
  const axis = await page.evaluate(sel => { const l = Array.from(document.querySelectorAll(sel + ' .frame > line')).map(e => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; }); return l; }, R);
  ok(near(axis[1][0], 389, 3) && near(axis[0][1], 903, 3), 'axes : y à x ≈ 389, x à y ≈ 902–904', axis);
  const p3 = await probe(page);
  ok(p3.brk === 0 && !p3.focus, 'étape 3 : pas d’accolade, aucune année estompée (= la figure)', p3);

  /* ── 3. État à chaque étape ── */
  for (const step of [0, 1, 2, 3]) {
    await deck.go(page, 'budgets', step);
    const p = await probe(page);
    const visible = id => step >= SERIES_STEP[id];
    ok(p.tea.every(h => h > 0) && p.sugar.every(h => h > 0) && p.vBill.every(o => o === 1) && p.legend[0] === 1, 'étape ' + step + ' : la facture (thé + sucre, totaux, légende) est visible');
    ok(['education', 'health', 'agriculture'].every(id => p[id].every(h => (h > 0) === visible(id))), 'étape ' + step + ' : séries de budget visibles = ' + ['Éducation', 'Santé', 'Agriculture'].filter((n, i) => step >= i + 1).join(', ') || 'aucune', p);
    ok(p.vEdu.every(o => o === (visible('education') ? 1 : 0)) && p.vHealth.every(o => o === (visible('health') ? 1 : 0)) && p.vAgri.every(o => o === (visible('agriculture') ? 1 : 0)), 'étape ' + step + ' : étiquettes des séries visibles seulement');
    ok(JSON.stringify(p.legend) === JSON.stringify([1, 1, 1, 1].map((o, i) => (step >= i ? 1 : 0))), 'étape ' + step + ' : légende réduite aux séries affichées', p.legend);
    if (step === 2) ok(p.brk === 1 && p.brkText === '×' + NBSP + '2,5' && p.focus && p.focusYear === '2024', 'étape 2 : accolade « × 2,5 » et focus sur 2024', [p.brk, p.brkText, p.focusYear]);
    else ok(p.brk === 0 && !p.focus, 'étape ' + step + ' : ni accolade ni focus');
    ok(p.hint === (step <= 2), 'étape ' + step + ' : l’indice d’interaction est visible seulement avant l’état final');
  }
  const geo = await page.evaluate(sel => { const b = document.querySelector(sel + ' .brk path:nth-child(2)').getBoundingClientRect(), l = document.querySelector(sel + ' .brk text').getBoundingClientRect(); return { top: b.top, bottom: b.bottom, x: b.left, lx: l.left }; }, R);
  await deck.go(page, 'budgets', 2);
  const geo2 = await page.evaluate(sel => { const b = document.querySelector(sel + ' .brk path:nth-child(2)').getBoundingClientRect(); return { top: b.top, bottom: b.bottom, x: b.left }; }, R);
  ok(near(geo2.top, 351, 3) && geo2.bottom < 677 && geo2.bottom > 600 && near(geo2.x, 1307.5, 14), 'accolade 2024 : du sommet de la facture (y ≈ 351) jusqu’au-dessus de l’étiquette Santé', geo2);

  /* ── 4. Aller-retour d'étapes : états identiques (captures animées terminées) ── */
  const seen = {};
  for (const s of [0, 1, 2, 3, 2, 1, 0, 3, 0, 2, 3, 1]) {
    await page.evaluate(st => ATAY.engine.go('budgets', st, { animate: true }), s);
    await page.evaluate(() => ATAY.engine.settled(15000));
    const shot = hash(await page.screenshot());
    if (seen[s] === undefined) seen[s] = shot; else ok(seen[s] === shot, 'aller-retour : l’étape ' + s + ' revisitée est identique (captures)');
  }
  ok(new Set(Object.values(seen)).size === 4, 'les quatre étapes sont visuellement distinctes');

  /* ── 5. Info-bulle, accolade au survol, verrou, légende cliquable, clavier ── */
  await deck.go(page, 'budgets', 3);
  await page.mouse.move(1282, 760); await page.waitForTimeout(300);
  const tip = await tipText(page);
  ok(tip && tip.includes('2024') && tip.includes('13,94' + NBSP + 'milliards de MRU') && tip.includes('dont thé 0,85 · sucre 13,09') && tip.includes('8,69') && tip.includes('5,69') && tip.includes('4,04'), 'survol 2024 : facture 13,94 (thé 0,85 · sucre 13,09), Éducation 8,69, Santé 5,69, Agriculture 4,04', tip);
  ok(tip && tip.includes('×' + NBSP + '1,6') && tip.includes('×' + NBSP + '2,5') && tip.includes('×' + NBSP + '3,4'), 'survol 2024 : rapports publiés × 1,6 · × 2,5 · × 3,4', tip);
  const tb = await page.evaluate(sel => { const b = document.querySelector(sel + ' .atay-tip').getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; }, R);
  ok(tb[0] >= 0 && tb[1] >= 0 && tb[2] <= 1920 && tb[3] <= 1080, 'l’info-bulle reste dans la scène', tb);
  const hov = await probe(page);
  ok(hov.focus && hov.focusYear === '2024' && hov.brk === 1 && hov.brkText === '×' + NBSP + '2,5', 'survol 2024 : les autres années passent à 45 % et l’accolade facture / Santé s’affiche', [hov.focusYear, hov.brk, hov.brkText]);
  const dim = await page.evaluate(sel => Array.from(document.querySelectorAll(sel + ' .yr')).map(y => parseFloat(getComputedStyle(y).opacity)), R);
  ok(dim.filter(o => near(o, 0.45, 0.02)).length === 4 && dim.filter(o => o === 1).length === 1, 'survol : 4 années à 45 %, une à 100 %', dim);
  await page.mouse.move(528, 760); await page.waitForTimeout(300);
  const t21 = await tipText(page), h21 = await probe(page);
  ok(t21 && t21.includes('2021') && t21.includes('6,87') && t21.includes('7,14') && t21.includes('×' + NBSP + '0,96') && !t21.includes('×' + NBSP + '1,0'), 'survol 2021 : Éducation au-dessus de la facture (× 0,96 et non × 1,0)', t21);
  ok(h21.brkText === '×' + NBSP + '1,7', 'survol 2021 : accolade × 1,7', h21.brkText);
  await page.mouse.move(1534, 760); await page.waitForTimeout(300);
  const t25 = await tipText(page);
  ok(t25 && t25.includes('2025*') && t25.includes('provisoire') && t25.includes('10,55'), 'survol 2025* : provisoire, 10,55', t25);
  await page.mouse.click(780, 760); await page.mouse.move(1000, 1040); await page.waitForTimeout(300);
  const locked = await page.evaluate(sel => Array.from(document.querySelectorAll(sel + ' .hit')).filter(h => h.getAttribute('aria-pressed') === 'true').map(h => h.dataset.year), R);
  ok(JSON.stringify(locked) === '["2022"]', 'clic : l’année 2022 est verrouillée', locked);
  const hl = await probe(page);
  ok(hl.brkText === '×' + NBSP + '2,4' && (await tipText(page)) !== null, 'année verrouillée : accolade × 2,4 et info-bulle maintenues', hl.brkText);
  await page.mouse.click(780, 760); await page.mouse.move(1000, 1040); await page.waitForTimeout(300);
  const unl = await probe(page);
  ok(unl.brk === 0 && !unl.focus && (await tipText(page)) === null, 'second clic : retour à l’état de la figure');
  // légende cliquable
  await page.mouse.click(1300, 254); await page.mouse.move(1000, 1040); await page.waitForTimeout(350);
  const iso = await page.evaluate(sel => ({ iso: document.querySelector(sel + ' svg.chart').getAttribute('data-iso'), health: parseFloat(getComputedStyle(document.querySelector(sel + ' .yr .ser[data-ser="health"]')).opacity), bill: parseFloat(getComputedStyle(document.querySelector(sel + ' .yr .ser[data-ser="bill"]')).opacity), pressed: document.querySelector(sel + ' .leg[data-series="health"]').getAttribute('aria-pressed') }), R);
  ok(iso.iso === 'health' && iso.health === 1 && near(iso.bill, 0.25, 0.03) && iso.pressed === 'true', 'légende : clic sur « budget Santé » isole la série (les autres à 25 %)', iso);
  await page.mouse.click(1300, 254); await page.mouse.move(1000, 1040); await page.waitForTimeout(350);
  ok(await page.evaluate(sel => document.querySelector(sel + ' svg.chart').getAttribute('data-iso') === null, R), 'légende : second clic = retour');
  // clavier
  await deck.go(page, 'plan', 0); await deck.go(page, 'budgets', 2);                  // nouvelle entrée : retour à l'état de repos
  await page.evaluate(() => document.querySelector('#slide-budgets').focus());
  await page.keyboard.press('Tab');
  let focus = await page.evaluate(() => document.activeElement.dataset.year);
  ok(focus === '2021', 'Tab : le focus arrive sur la 1re année', focus);
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight');
  focus = await page.evaluate(() => document.activeElement.dataset.year);
  ok(focus === '2024' && (await deck.state(page)).step === 2, '→ → → : le focus passe à 2024 sans changer d’étape', focus);
  const kt = await tipText(page);
  ok(kt && kt.includes('2024') && kt.includes('5,69') && !kt.includes('4,04'), 'étape 2 : l’info-bulle ne liste que les séries affichées (pas encore l’Agriculture)', kt);
  await page.keyboard.press('Enter');
  ok(await page.evaluate(() => document.activeElement.getAttribute('aria-pressed')) === 'true', 'Entrée : verrouille l’année');
  await page.keyboard.press('Escape');
  ok(await page.evaluate(() => document.activeElement.getAttribute('aria-pressed')) === 'false', 'Échap : déverrouille');
  await deck.go(page, 'budgets', 0);
  await page.mouse.move(1282, 760); await page.waitForTimeout(250);
  const t0 = await tipText(page);
  ok(t0 && t0.includes('13,94') && !t0.includes('5,69') && !t0.includes('8,69'), 'étape 0 : l’info-bulle ne dévoile pas encore les budgets', t0);
  await page.mouse.move(1000, 1040);

  /* ── 6. predict, étapes, aria ── */
  const def = await page.evaluate(() => { const s = ATAY.engine.get('budgets').def; return { steps: s.steps, predict: s.predict }; });
  ok(def.steps === 3, 'steps = 3', def.steps);
  ok(def.predict && def.predict.options.length === 4 && def.predict.options.filter(o => o.ok).length === 1 && def.predict.options.find(o => o.ok).t.includes('2,5'), 'predict : 4 options, une seule juste (× 2,5)', def.predict && def.predict.options.map(o => [o.t, o.ok]));
  ok(def.predict && def.predict.options.every(o => o.why && o.why.length > 20), 'predict : chaque option a son explication');
  const aria = await page.evaluate(sel => ({ role: document.querySelector(sel + ' svg.chart').getAttribute('role'), label: document.querySelector(sel + ' svg.chart').getAttribute('aria-label'), hits: document.querySelectorAll(sel + ' .hit[aria-label]').length, tab: document.querySelectorAll(sel + ' .hit[tabindex="0"]').length, leg: document.querySelectorAll(sel + ' .leg[aria-pressed]').length }), R);
  ok(aria.label && aria.label.includes('2,5') && aria.hits === 5 && aria.tab === 1 && aria.leg === 4, 'aria : libellé du graphique, 5 années nommées, tabindex itinérant, 4 boutons de légende', aria);

  /* ── 7. Console propre ── */
  ok(deck.errors(page).length === 0, 'console propre (mode test)', deck.errors(page));
  await browser.close();

  /* ── 8. ?print : état final complet ── */
  {
    const { browser: b2, page: p2 } = await deck.open({ query: 'print' });
    await p2.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 20000 }).catch(() => {});
    const pr = await p2.evaluate(sel => { const r = document.querySelector(sel); if (!r) return null;
      return { bars: Array.from(r.querySelectorAll('.bar')).every(e => +e.getAttribute('height') > 0), n: r.querySelectorAll('.bar').length, brk: parseFloat(r.querySelector('.brk').style.opacity || '1'), legend: Array.from(r.querySelectorAll('.legin')).every(e => (e.style.opacity || '1') === '1'), vals: Array.from(r.querySelectorAll('text.val')).map(e => e.textContent).join(' ') }; }, R);
    ok(pr && pr.n === 25 && pr.bars && pr.brk === 0 && pr.legend && pr.vals.includes('13,9') && pr.vals.includes('10,6'), '?print : état final complet (étape 3 = la figure)', pr);
    ok(p2._atayErrors.length === 0, '?print : console propre', p2._atayErrors);
    await b2.close();
  }
  /* ── 9. Mouvement réduit : états finaux immédiats ── */
  {
    const { browser: b3, page: p3 } = await deck.open({ query: '', reducedMotion: true });
    await p3.evaluate(() => ATAY.engine.go('budgets', 0, { animate: true }));
    await p3.waitForTimeout(300);
    const s0 = await probe(p3);
    ok(s0.tea.every(h => h > 0) && s0.vBill.every(o => o === 1) && s0.education.every(h => h === 0), 'mouvement réduit : facture posée tout de suite, rien d’autre', s0);
    await p3.evaluate(() => ATAY.engine.go('budgets', 2, { animate: true }));
    await p3.waitForTimeout(150);
    const s2 = await probe(p3), busy = await p3.evaluate(() => ATAY.anim.busy());
    ok(s2.health.every(h => h > 0) && s2.brk === 1 && s2.brkText === '×' + NBSP + '2,5' && busy === 0, 'mouvement réduit : étape 2 immédiate (accolade × 2,5), aucune animation en cours', [s2.brk, s2.brkText, busy]);
    await p3.evaluate(() => ATAY.engine.go('budgets', 3, { animate: true }));
    await p3.waitForTimeout(150);
    const s3 = await probe(p3);
    ok(s3.agriculture.every(h => h > 0) && s3.brk === 0, 'mouvement réduit : étape 3 immédiate', s3);
    ok(p3._atayErrors.length === 0, 'mouvement réduit : console propre', p3._atayErrors);
    await b3.close();
  }

  console.log(fails ? `\n✗ budgets : ${fails} échec(s), ${passes} test(s) réussis` : `✓ budgets : ${passes} tests réussis`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
