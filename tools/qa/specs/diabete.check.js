#!/usr/bin/env node
/* Vérification de la slide « diabete » (barres 1990–2022) — node tools/qa/specs/diabete.check.js
   Relit le DOM (?test, 1920×1080) et compare aux valeurs de tools/reference/chart_specs/diabete.md (§3, §4, §10) :
   33 barres (valeurs EXACTES relues dans data_prep/diabete_nombre.csv, indépendamment de data/diabete.js), couleurs, repères,
   graduations, annotations, état à chaque étape, absence de nombres réservés (248 328, 5,98) au repos, intervalle OMS
   désactivé par défaut, info-bulles (règle qui « scrubbe » les 33 années), clavier, aller-retour d'étapes ANIMÉ comparé
   pixel à pixel, ?print, prefers-reduced-motion, 1280×720 et 2560×1440, predict, fuites, console propre.
   Code de sortie ≠ 0 si un test échoue. */
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const deck = require('../deck');

const PY = '/home/mady/Documents/cours/datastory-telling/project/.venv/bin/python';
const ROOT = path.resolve(deck.WEB, '..');
const R = '#slide-diabete';
let fails = 0, passes = 0;
function ok(cond, msg, extra) { if (cond) passes++; else { fails++; console.log('  ✗ ' + msg + (extra !== undefined ? ' — ' + JSON.stringify(extra) : '')); } }
const near = (a, b, tol) => Math.abs(a - b) <= tol;
const norm = s => String(s || '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const rgb = hex => { const n = parseInt(hex.slice(1), 16); return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`; };
const SAGE = rgb('#AFC49A'), ORANGE = rgb('#B9782D'), GRAY = rgb('#5E5B52');

/* ── Valeurs de référence : CSV d'origine (pas data/diabete.js) ───────────────────────────────────────────────── */
const lines = fs.readFileSync(path.join(ROOT, 'data_prep', 'diabete_nombre.csv'), 'utf8').trim().split('\n');
const head = lines[0].split(',');
const ROWS = lines.slice(1).map(l => { const c = l.split(','), o = {}; head.forEach((h, i) => { o[h] = +c[i]; }); return { year: o.annee, count: o.diabetiques_18_plus_calc, prev: o.prevalence_brute_18_pct, pop: o.population_18_plus, low: o.diabetiques_bas_calc, high: o.diabetiques_haut_calc }; });
const X = y => 411.71 + (y - 1989.2) * 37.268;              // spec §3 : x centre
const Y = v => 927.03 - v * 1.44286;                        // spec §3 : y sommet (v en milliers)

/** Écart entre deux captures PNG (part de pixels différents, écart maximal) ; null si Pillow est indisponible. */
function pixelDiff(a, b, resizeTo) {
  if (!fs.existsSync(PY)) return null;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atay-diff-'));
  fs.writeFileSync(path.join(dir, 'a.png'), a); fs.writeFileSync(path.join(dir, 'b.png'), b);
  const code = 'import sys,json\nfrom PIL import Image, ImageChops\nA=Image.open(sys.argv[1]).convert("RGB");B=Image.open(sys.argv[2]).convert("RGB")\n' +
    'if B.size!=A.size: B=B.resize(A.size, Image.LANCZOS)\nD=ImageChops.difference(A,B).convert("L")\nh=D.histogram();n=A.size[0]*A.size[1]\n' +
    'print(json.dumps({"share":(n-h[0])/n,"mean":sum(i*c for i,c in enumerate(h))/n,"max":max([i for i,c in enumerate(h) if c] or [0])}))';
  const r = spawnSync(PY, ['-I', '-c', code, path.join(dir, 'a.png'), path.join(dir, 'b.png')], { encoding: 'utf8' });
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) { /* ignoré */ }
  return r.status === 0 ? JSON.parse(r.stdout) : null;
}

/** Relevé du DOM de la slide à l'état courant (coordonnées de fenêtre = coordonnées de scène à 1920×1080). */
function snapshot(page) {
  return page.evaluate(sel => {
    const norm = s => String(s || '').replace(/[\u202F\u00A0]/g, ' ').replace(/\s+/g, ' ').trim();
    const root = document.querySelector(sel);
    const op = e => parseFloat(getComputedStyle(e).opacity);
    const vis = e => !!e && op(e) > 0.99 && getComputedStyle(e).display !== 'none';
    const box = e => { const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height, r: b.right, b: b.bottom }; };
    const bars = Array.from(root.querySelectorAll('.dia-bar')).map(e => ({ year: +e.dataset.year, value: +e.dataset.value, fill: getComputedStyle(e).fill, box: box(e) }));
    const markers = Array.from(root.querySelectorAll('[data-role="marker-label"]')).map(e => ({ year: +e.dataset.year, label: e.dataset.label, text: e.textContent, vis: vis(e), fill: getComputedStyle(e).fill, weight: getComputedStyle(e).fontWeight, box: box(e) }));
    const stepped = e => !!e && e.classList.contains('is-in') && op(e) > 0.99;
    const head = root.querySelector('.dia-head'), l1 = root.querySelector('.dia-line-1'), l2 = root.querySelector('.dia-line-2'), ctr = root.querySelector('.dia-counter'), btn = root.querySelector('.dia-ci');
    const clip = document.querySelector('#diabete-ci-clip rect');
    const tip = root.querySelector('.atay-tip');
    const clone = root.cloneNode(true); clone.querySelectorAll('.atay-tip, script, style').forEach(n => n.remove());
    return {
      title: root.querySelector('.title').textContent, bars, markers,
      xTicks: Array.from(root.querySelectorAll('.axis-x .tick text')).map(e => e.textContent),
      yTicks: Array.from(root.querySelectorAll('.axis-y .tick text')).map(e => e.textContent),
      yLabel: root.querySelector('.dia-ylabel').textContent, ticksVisible: Array.from(root.querySelectorAll('.axis .tick text')).every(vis),
      axisY: +root.querySelector('.dia-axis-y').getAttribute('x1'), axisX: +root.querySelector('.dia-axis-x').getAttribute('y1'),
      grid: Array.from(root.querySelectorAll('.grid line')).map(e => +e.getAttribute('y1')), gridVisible: Array.from(root.querySelectorAll('.grid line')).every(vis),
      head: { text: head.textContent, vis: stepped(head), color: getComputedStyle(head).color, weight: getComputedStyle(head).fontWeight, box: box(head) },
      detail: { l1: l1.textContent, l2: l2.textContent, vis1: stepped(l1), vis2: stepped(l2), color: getComputedStyle(l1).color, box1: box(l1), box2: box(l2) },
      counter: { vis: stepped(ctr), num: ctr.querySelector('.dia-counter-num').textContent, year: ctr.querySelector('.dia-counter-year').textContent },
      btn: { vis: stepped(btn), display: getComputedStyle(btn).display, pressed: btn.getAttribute('aria-pressed'), tab: btn.tabIndex },
      ciWidth: clip ? +clip.getAttribute('width') : -1, ciPath: !!root.querySelector('.dia-ci-band'),
      allText: norm(clone.textContent), tip: tip && tip.classList.contains('is-on') ? norm(tip.textContent) : null,
      tipBox: tip && tip.classList.contains('is-on') ? box(tip) : null, scrub: root.querySelector('.dia-chart').classList.contains('is-scrub'),
      link: root.querySelector('.dia-chart').classList.contains('is-link'),
      cursorBars: Array.from(root.querySelectorAll('.dia-bar.is-cursor')).map(e => +e.dataset.year),
      dimmed: Array.from(root.querySelectorAll('.dia-bar:not(.is-cursor)')).filter(e => op(e) < 0.7).length
    };
  }, R);
}

async function main() {
  /* ═══ A. Contenu fidèle, étape par étape (?test, 1920×1080) ═══════════════════════════════════════════════════ */
  console.log('A. contenu et étapes');
  const { browser, page } = await deck.open({ query: 'test=1' });
  ok(await page.evaluate(() => ATAY.engine.scale === 1), 'échelle 1 à 1920×1080');
  const def = await page.evaluate(() => { const d = ATAY.engine.get('diabete').def; return { steps: d.steps, title: d.title, short: d.short }; });
  ok(def.steps === 2, '2 étapes', def);
  const S = {};
  for (const s of [0, 1, 2]) { await deck.go(page, 'diabete', s); S[s] = await snapshot(page); }

  const TITLE = "Environ 248 000 adultes vivent avec le diabète, 6 fois plus qu'en 1990";
  for (const s of [0, 1, 2]) {
    const t = S[s];
    ok(norm(t.title) === TITLE, `titre exact (étape ${s})`, t.title);
    // 33 barres, 1990 → 2022, valeurs exactes du CSV, géométrie de la slide Canva (spec §3, §4.3)
    ok(t.bars.length === 33, `33 barres (étape ${s})`, t.bars.length);
    let bad = [];
    t.bars.forEach((b, i) => {
      const r = ROWS[i], cx = b.box.x + b.box.w / 2;
      if (b.year !== r.year || !near(b.value, r.count, 0.06)) bad.push(['valeur', b.year, b.value, r.count]);
      if (!near(cx, X(r.year), 1) || !near(b.box.w, 26.8, 0.6)) bad.push(['x/largeur', b.year, cx, b.box.w]);
      if (!near(b.box.y, Y(r.count / 1000), 1) || !near(b.box.b, 927.03, 1)) bad.push(['y', b.year, b.box.y, b.box.b]);
    });
    ok(!bad.length, `barres : valeurs, x, largeur, hauteur (étape ${s})`, bad.slice(0, 3));
    ok(t.bars.every((b, i) => i === 0 || b.value > t.bars[i - 1].value), `33 barres strictement croissantes (étape ${s})`);
    // couleurs : 2022 sauge à l'étape 0, orange ensuite ; jamais de contour ni de hachure
    const nSage = t.bars.filter(b => b.fill === SAGE).length, nOr = t.bars.filter(b => b.fill === ORANGE).length;
    ok(s === 0 ? (nSage === 33 && nOr === 0) : (nSage === 32 && nOr === 1 && t.bars[32].fill === ORANGE), `couleurs des barres (étape ${s})`, { nSage, nOr });
    // axes et grille (spec §4.2)
    ok(JSON.stringify(t.xTicks) === JSON.stringify(['1990', '1995', '2000', '2005', '2010', '2015', '2022']), `graduations x exactes (étape ${s})`, t.xTicks);
    ok(JSON.stringify(t.yTicks) === JSON.stringify(['0', '100', '200', '300', '400']), `graduations y exactes (étape ${s})`, t.yTicks);
    ok(norm(t.yLabel) === "milliers d'adultes diabétiques (18 ans +)", `libellé de l'axe y (étape ${s})`, t.yLabel);
    ok(near(t.axisY, 411.7, 0.6) && near(t.axisX, 927, 0.6), `axes aux bonnes positions (étape ${s})`, [t.axisY, t.axisX]);
    ok(t.grid.length === 5 && [0, 100, 200, 300, 400].every((v, i) => near(t.grid[i], Y(v), 1)), `grille horizontale 0–400 (étape ${s})`, t.grid);
    ok(t.ticksVisible && t.gridVisible, `axes et grille visibles (étape ${s})`);
    // nombres réservés à l'info-bulle : jamais au repos
    ok(!/248 328|5,98|5\.98|41 547/.test(t.allText), `ni 248 328 ni 5,98 au repos (étape ${s})`);
    ok(t.ciWidth === 0 && t.ciPath, `intervalle OMS désactivé par défaut (étape ${s})`, t.ciWidth);
    ok(t.tip === null && !t.scrub && !t.link, `aucune info-bulle au repos (étape ${s})`);
  }

  // repères : 42 000 · 67 000 · 112 000 (gris, normal) · 248 000 (orange, gras) — à partir de l'étape 1 (état 0 : aucun)
  const MARK = { 1990: '42 000', 2000: '67 000', 2010: '112 000', 2022: '248 000' };
  ok(S[0].markers.length === 4 && S[0].markers.every(m => !m.vis), 'étape 0 : 4 repères présents mais cachés', S[0].markers.map(m => m.vis));
  for (const s of [1, 2]) {
    const t = S[s];
    ok(t.markers.length === 4 && t.markers.every(m => m.vis), `étape ${s} : 4 repères visibles`, t.markers.map(m => m.vis));
    t.markers.forEach(m => {
      ok(norm(m.text) === MARK[m.year] && norm(m.label) === MARK[m.year], `repère ${m.year} : texte « ${MARK[m.year]} »`, m.text);
      const gold = m.year === 2022;
      ok(m.fill === (gold ? ORANGE : GRAY), `repère ${m.year} : couleur ${gold ? 'orange' : 'grise'}`, m.fill);
      ok(+m.weight === (gold ? 700 : 400), `repère ${m.year} : graisse ${gold ? 'gras' : 'normale'}`, m.weight);
      const bar = t.bars.find(b => b.year === m.year);
      ok(m.box.b <= bar.box.y - 2 && m.box.b >= bar.box.y - 28, `repère ${m.year} : juste au-dessus de sa barre`, { b: m.box.b, top: bar.box.y });
    });
  }
  // annotations de l'étape 2 (spec §4.4) : « × 6 en 32 ans » (orange, gras) puis le détail (gris, 2 lignes)
  ok(!S[0].head.vis && !S[1].head.vis && !S[0].detail.vis1 && !S[1].detail.vis1, 'annotations absentes aux étapes 0 et 1');
  const t2 = S[2];
  ok(norm(t2.head.text) === '× 6 en 32 ans' && t2.head.vis && t2.head.color === ORANGE && +t2.head.weight === 700, 'étape 2 : « × 6 en 32 ans » orange gras', t2.head);
  ok(norm(t2.detail.l1) === 'population adulte × 2,6 × prévalence brute × 2,3' && t2.detail.vis1, 'étape 2 : détail ligne 1', t2.detail.l1);
  ok(norm(t2.detail.l2) === '(4,4 % → 10,1 % des 18 ans et plus)' && t2.detail.vis2, 'étape 2 : détail ligne 2', t2.detail.l2);
  ok(t2.detail.color === GRAY, 'détail en gris #5E5B52', t2.detail.color);
  ok(near(t2.head.box.x, 466, 4) && near(t2.head.box.y + 31.7, 321, 3), 'annotation : x ≈ 465 et ligne de base ≈ 321', t2.head.box);
  ok(near(t2.detail.box1.x, 466, 4) && t2.detail.box2.y > t2.detail.box1.y + 28 && t2.detail.box2.b < Y(300), 'détail sous l\'annotation et au-dessus des barres', [t2.detail.box1, t2.detail.box2]);
  // compteur du film : état 0 seulement (jamais dans l'état final)
  ok(S[0].counter.vis && norm(S[0].counter.num) === '248 000' && S[0].counter.year === '2022', 'étape 0 : compteur à 248 000 / 2022 en fin de film', S[0].counter);
  ok(!S[1].counter.vis && !S[2].counter.vis, 'compteur absent aux étapes 1 et 2');
  // bouton d'intervalle : étape 2 seulement ; désactivé ; hors de la tabulation avant
  ok(!S[0].btn.vis && !S[1].btn.vis && S[0].btn.tab === -1 && S[1].btn.tab === -1, 'bouton « Intervalle OMS » absent et hors tabulation aux étapes 0 et 1');
  ok(S[2].btn.vis && S[2].btn.pressed === 'false' && S[2].btn.tab === 0, 'étape 2 : bouton visible, non pressé', S[2].btn);
  // position des marques (spec §10, ± 3 px)
  const b2022 = S[2].bars[32].box, b1990 = S[2].bars[0].box, b2010 = S[2].bars[20].box;
  ok(near(b2022.y, 569, 3) && near(b2022.x + b2022.w / 2, 1634, 3), 'sommet 2022 ≈ (1634 ; 569)', b2022);
  ok(near(b1990.y, 867, 3) && near(b2010.y, 765, 3), 'sommets 1990 ≈ 867 et 2010 ≈ 765');

  /* ═══ B. Intervalle OMS : bouton, bande, retour d'étape ═════════════════════════════════════════════════════════ */
  console.log('B. intervalle d\'incertitude OMS');
  await deck.go(page, 'diabete', 2);
  await page.click(R + ' .dia-ci');
  await deck.settle(page);
  let b = await snapshot(page);
  ok(b.btn.pressed === 'true' && b.ciWidth > 1200, 'clic : bande affichée (rideau ouvert)', [b.btn.pressed, b.ciWidth]);
  const band = await page.evaluate(sel => { const p = document.querySelector(sel + ' .dia-ci-band'); const r = p.getBoundingClientRect(); return { fill: p.getAttribute('fill'), x: r.left, r: r.right, y: r.top, b: r.bottom }; }, R);
  ok(band.fill === '#E9D3B5' && near(band.x, X(1990), 2) && near(band.r, X(2022), 2) && near(band.y, Y(471.302), 3), 'bande OMS : couleur #E9D3B5, 1990 → 2022, borne haute 471 k', band);
  await page.click(R + ' .dia-ci'); await deck.settle(page);
  b = await snapshot(page);
  ok(b.btn.pressed === 'false' && b.ciWidth === 0, 'second clic : bande masquée', [b.btn.pressed, b.ciWidth]);
  await page.click(R + ' .dia-ci'); await deck.go(page, 'diabete', 1); b = await snapshot(page);
  ok(b.ciWidth === 0 && b.btn.pressed === 'false', 'retour à l\'étape 1 : intervalle éteint', [b.ciWidth, b.btn.pressed]);
  await deck.go(page, 'diabete', 2); b = await snapshot(page);
  ok(b.ciWidth === 0 && b.btn.pressed === 'false', 'étape 2 de nouveau : intervalle toujours éteint (état fonction de l\'étape)');

  /* ═══ C. Survol : règle qui scrubbe les 33 années + info-bulles ════════════════════════════════════════════════ */
  console.log('C. survol, règle et info-bulles');
  await deck.go(page, 'diabete', 2);
  await page.mouse.move(X(2015), 800); await page.waitForTimeout(100);
  let h = await snapshot(page);
  ok(h.scrub && h.cursorBars.join() === '2015' && h.dimmed === 32, 'survol 2015 : une barre active, 32 estompées', [h.cursorBars, h.dimmed]);
  const r15 = ROWS.find(r => r.year === 2015);
  ok(/2015/.test(h.tip) && /≈ 155 000 adultes diabétiques de 18 ans et plus/.test(h.tip) && /Prévalence brute : 7,9 % de 1 966 000 adultes/.test(h.tip) &&
     /Intervalle d’incertitude OMS : 86 000 – 245 000/.test(h.tip) && /Par rapport à 1990 : × 3,7/.test(h.tip), 'info-bulle 2015 (spec §7)', h.tip);
  ok(h.tipBox && h.tipBox.x >= 0 && h.tipBox.y >= 0 && h.tipBox.r <= 1920 && h.tipBox.b <= 1080, 'info-bulle dans la scène');
  await page.mouse.move(X(2022) + 4, 700); await page.waitForTimeout(100); h = await snapshot(page);
  ok(h.cursorBars.join() === '2022' && /≈ 248 000 adultes/.test(h.tip) && /10,1 % de 2 449 000 adultes/.test(h.tip) && /102 000 – 471 000/.test(h.tip) && /Par rapport à 1990 : × 6(?!,)/.test(h.tip), 'info-bulle 2022 : 248 000 · 10,1 % de 2 449 000 · 102 000 – 471 000 · × 6', h.tip);
  ok(h.tipBox && h.tipBox.r <= 1920 && h.tipBox.b <= 1080, 'info-bulle 2022 ne déborde pas à droite');
  await page.mouse.move(X(1990), 880); await page.waitForTimeout(100); h = await snapshot(page);
  ok(h.cursorBars.join() === '1990' && /≈ 42 000/.test(h.tip) && /4,4 % de 938 000/.test(h.tip) && /20 000 – 73 000/.test(h.tip) && !/Par rapport/.test(h.tip), 'info-bulle 1990 : sans rapport à 1990', h.tip);
  let scrubOk = 0, tipInScene = 0;
  for (const r of ROWS) {      // glissement : chaque année est atteinte, avec sa propre info-bulle
    await page.mouse.move(X(r.year) + (r.year % 2 ? 7 : -7), 760);
    const s = await snapshot(page);
    if (s.cursorBars.join() === String(r.year) && s.tip && s.tip.startsWith(String(r.year))) scrubOk++;
    if (s.tipBox && s.tipBox.x >= 0 && s.tipBox.r <= 1920 && s.tipBox.y >= 0 && s.tipBox.b <= 1080) tipInScene++;
  }
  ok(scrubOk === 33, 'glissement : les 33 années sont atteintes (règle + info-bulle)', scrubOk);
  ok(tipInScene === 33, 'info-bulle toujours dans la scène (33 années)', tipInScene);
  await page.mouse.move(100, 500); await page.waitForTimeout(100); h = await snapshot(page);
  ok(h.tip === null && !h.scrub && !h.cursorBars.length && h.dimmed === 0, 'sortie du graphique : info-bulle et règle retirées');
  // annotations : trait 1990 → 2022 et décomposition
  await page.mouse.move(520, 309); await page.waitForTimeout(100); h = await snapshot(page);
  ok(h.link && /× 6 en 32 ans/.test(h.tip) && /41 547 → 248 328 : × 5,98, arrondi à × 6/.test(h.tip), 'survol de « × 6 en 32 ans » : trait pointillé + 41 547 → 248 328 (× 5,98)', h.tip);
  await page.mouse.move(100, 500); await page.waitForTimeout(50); h = await snapshot(page);
  ok(!h.link && h.tip === null, 'le trait disparaît à la sortie');
  await page.mouse.move(560, 385); await page.waitForTimeout(100); h = await snapshot(page);
  ok(/population adulte/.test(h.tip) && /937 913 → 2 449 323 adultes \(× 2,61\)/.test(h.tip) && /2,61 × 2,29 = 5,98/.test(h.tip), 'survol du facteur « population adulte × 2,6 »', h.tip);
  await page.mouse.move(900, 385); await page.waitForTimeout(100); h = await snapshot(page);
  ok(/prévalence brute/.test(h.tip) && /4,43 % → 10,14 % \(× 2,29\)/.test(h.tip), 'survol du facteur « prévalence brute × 2,3 »', h.tip);
  await page.mouse.move(100, 500);

  /* ═══ D. Clavier ═════════════════════════════════════════════════════════════════════════════════════════════════ */
  console.log('D. clavier');
  await page.evaluate(sel => { if (document.activeElement) document.activeElement.blur(); document.querySelector(sel).focus(); }, R);
  await page.keyboard.press('Tab'); await page.waitForTimeout(80);
  let k = await snapshot(page);
  ok(await page.evaluate(() => document.activeElement.classList.contains('dia-hit') && document.activeElement.matches(':focus-visible')), 'Tab : le graphique reçoit le focus visible');
  ok(k.cursorBars.join() === '1990' && /^1990/.test(k.tip), 'focus : règle sur 1990 + info-bulle', k.tip);
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
  k = await snapshot(page);
  ok(k.cursorBars.join() === '1993' && /^1993/.test(k.tip) && (await deck.state(page)).id === 'diabete', 'ArrowRight ×3 : 1993, la slide ne bouge pas', k.tip);
  await page.keyboard.press('ArrowLeft'); k = await snapshot(page);
  ok(k.cursorBars.join() === '1992', 'ArrowLeft : 1992');
  await page.keyboard.press('End'); k = await snapshot(page);
  ok(k.cursorBars.join() === '2022' && k.tipBox.r <= 1920, 'End : 2022');
  await page.keyboard.press('Home'); k = await snapshot(page);
  ok(k.cursorBars.join() === '1990', 'Home : 1990');
  await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(150);
  ok((await deck.state(page)).step === 1, 'ArrowLeft sur 1990 : la présentation recule d\'une étape (extrémité)');
  await deck.go(page, 'diabete', 2);
  let f1 = '';
  for (let i = 0; i < 3 && !/dia-head/.test(f1); i++) { await page.keyboard.press('Tab'); f1 = await page.evaluate(() => document.activeElement.className); }   // graphique → « × 6 en 32 ans »
  ok(/dia-head/.test(f1) && (await snapshot(page)).link, 'Tab : « × 6 en 32 ans » focalisable, trait affiché', f1);
  await page.evaluate(() => document.activeElement.blur());

  /* ═══ E. predict ═════════════════════════════════════════════════════════════════════════════════════════════════ */
  console.log('E. predict');
  const pr = await page.evaluate(() => { const p = ATAY.engine.get('diabete').def.predict; return p && { prompt: p.prompt, opts: p.options.map(o => ({ t: o.t, ok: !!o.ok, why: o.why })), after: p.after }; });
  ok(pr && /combien d’adultes vivent avec le diabète en Mauritanie/.test(pr.prompt), 'predict : question', pr && pr.prompt);
  ok(pr && pr.opts.length === 4 && pr.opts.filter(o => o.ok).length === 1 && norm(pr.opts.find(o => o.ok).t) === '≈ 248 000', 'predict : 4 options, bonne réponse ≈ 248 000', pr && pr.opts.map(o => o.t));
  ok(pr && pr.opts.every(o => o.why && o.why.length > 20) && /102 000 à 471 000/.test(norm(pr.opts.find(o => o.ok).why)) && /2,6/.test(pr.after) && /2,3/.test(pr.after), 'predict : explications factuelles (OMS 102 000–471 000, ×2,6, ×2,3)');

  /* ═══ F. fidélité à ref-22 (état final) ═════════════════════════════════════════════════════════════════════════ */
  console.log('F. comparaison à ref-22.png');
  await deck.go(page, 'diabete', 'last'); await page.mouse.move(5, 5);
  const shotFinal = await page.screenshot();
  const refPng = fs.readFileSync(path.join(deck.WEB, 'tools', 'reference', 'slides', 'ref-22.png'));
  const dRef = pixelDiff(shotFinal, refPng);
  ok(dRef && dRef.mean < 9, 'écart moyen à ref-22 < 9/255 (polices Work Sans, feuilles et bouton hors comparaison)', dRef);
  const errsA = deck.errors(page).slice();
  await browser.close();

  /* ═══ G. Aller-retour d'étapes ANIMÉ : états identiques (pixel) ═══════════════════════════════════════════════ */
  console.log('G. aller-retour animé 0→1→2→1→0→2→0');
  {
    const { browser: b2, page: p2 } = await deck.open({ query: 'speed=6' });
    await deck.go(p2, 'verre-3', 0);
    const clip = { x: 300, y: 200, width: 1420, height: 790 };           // le graphique ; les feuilles (balancement ambiant) sont masquées
    const noLeaves = { content: R + ' .leaf { visibility: hidden !important; } #chrome { display: none !important; }' };   // + interface (HUD) hors du comparatif
    await p2.addStyleTag(noLeaves);
    await p2.mouse.move(5, 5);
    const goAnim = async (s) => { await p2.evaluate(s => ATAY.engine.go('diabete', s, { animate: true }), s); await deck.settle(p2, 15000); await p2.waitForTimeout(150); return p2.screenshot({ clip }); };
    const shots = {};
    const seq = [0, 1, 2, 1, 0, 2, 0];
    const got = [];
    for (const s of seq) got.push([s, await goAnim(s)]);
    const first = {}; got.forEach(([s, img], i) => { if (!(s in first)) first[s] = img; else { const d = pixelDiff(first[s], img); ok(d && d.share === 0, `état ${s} identique après aller-retour (séquence, rang ${i})`, d); } });
    // chaque état animé = l'état statique (?test) de la même étape
    const { browser: b3, page: p3 } = await deck.open({ query: 'test=1' });
    await p3.addStyleTag(noLeaves);
    for (const s of [0, 1, 2]) { await deck.go(p3, 'diabete', s); const st = await p3.screenshot({ clip }); const d = pixelDiff(st, first[s]); ok(d && d.share < 0.0005, `étape ${s} animée = état statique ?test`, d); }
    await b3.close();
    // fuites : à l'arrêt, plus aucun rAF actif ni minuteur en attente
    await p2.evaluate(() => ATAY.engine.go('diabete', 0, { animate: true }));
    await p2.waitForTimeout(300);
    await p2.evaluate(() => ATAY.engine.go('verre-3', 0, { animate: true }));         // on quitte en plein film
    await deck.settle(p2, 15000); await p2.waitForTimeout(300);
    const busy = await p2.evaluate(() => ATAY.anim.busy());
    ok(busy === 0, 'aucune animation rAF résiduelle après sortie en plein film', busy);
    const tip = await p2.evaluate(sel => { const t = document.querySelector(sel + ' .atay-tip'); return !t || !t.classList.contains('is-on'); }, R);
    ok(tip, 'info-bulle masquée à la sortie');
    errsA.push(...deck.errors(p2));
    await b2.close();
  }

  /* ═══ H. Film d'entrée animé : le compteur monte de 42 000 à 248 000, les barres poussent de gauche à droite ═════ */
  console.log('H. film d\'entrée');
  {
    const { browser: b4, page: p4 } = await deck.open({ query: 'speed=1' });
    await deck.go(p4, 'verre-3', 0); await p4.waitForTimeout(300);
    await p4.evaluate(() => ATAY.engine.go('diabete', 0, { animate: true, transition: 'none' }));
    const samples = [];
    const t0 = Date.now();
    while (Date.now() - t0 < 4600) {
      samples.push(await p4.evaluate(sel => {
        const r = document.querySelector(sel);
        const grown = Array.from(r.querySelectorAll('.dia-bar')).filter(e => e.getBoundingClientRect().height > 1).length;
        return { n: grown, num: r.querySelector('.dia-counter-num').textContent.replace(/\s/g, ''), op: parseFloat(getComputedStyle(r.querySelector('.dia-counter')).opacity) };
      }, R));
      await p4.waitForTimeout(120);
    }
    const counts = samples.map(s => s.n), nums = samples.map(s => +s.num || 0);
    const mono = a => a.every((v, i) => i === 0 || v >= a[i - 1]);
    ok(counts[0] === 0 && counts[counts.length - 1] === 33, 'film : 0 barre au départ, 33 à la fin', [counts[0], counts[counts.length - 1]]);
    ok(mono(counts) && mono(nums.filter(v => v > 0)), 'film : barres et compteur croissants (aucun saut en arrière)');
    ok(new Set(counts).size > 8, 'film : les barres poussent progressivement (≥ 9 états intermédiaires)', new Set(counts).size);
    ok(nums.filter(v => v > 0)[0] <= 60000 && nums[nums.length - 1] === 248000, 'film : compteur de ≈ 42 000 à 248 000', [nums.filter(v => v > 0)[0], nums[nums.length - 1]]);
    errsA.push(...deck.errors(p4));
    await b4.close();
  }

  /* ═══ I. ?print et prefers-reduced-motion : état final complet, sans mouvement ═══════════════════════════════════ */
  console.log('I. ?print et mouvement réduit');
  {
    const { browser: b5, page: p5 } = await deck.open({ query: 'print' });
    await p5.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 15000 });
    const pr5 = await snapshot(p5);
    ok(pr5.bars.length === 33 && pr5.bars.every(b => b.box.h > 1) && pr5.bars[32].fill === ORANGE, '?print : 33 barres, 2022 orange');
    ok(pr5.markers.every(m => m.vis) && pr5.head.vis && pr5.detail.vis1 && pr5.detail.vis2 && !pr5.counter.vis, '?print : repères et annotations visibles, pas de compteur');
    ok(pr5.btn.display === 'none' && pr5.ciWidth === 0, '?print : bouton d\'intervalle masqué, bande absente', pr5.btn);
    errsA.push(...deck.errors(p5));
    await b5.close();
    const { browser: b6, page: p6 } = await deck.open({ query: '', reducedMotion: true });
    await p6.evaluate(() => ATAY.engine.go('diabete', 0, { animate: true }));
    await deck.settle(p6, 8000);
    const r0 = await snapshot(p6);
    ok(r0.bars.length === 33 && r0.bars.every(b => b.box.h > 1) && r0.markers.every(m => !m.vis) && r0.counter.vis, 'reduced, étape 0 : 33 barres posées d\'un coup, repères cachés, compteur final');
    await p6.evaluate(() => ATAY.engine.go('diabete', 2, { animate: true })); await deck.settle(p6, 8000);
    const r2 = await snapshot(p6);
    ok(r2.markers.every(m => m.vis) && r2.head.vis && r2.detail.vis2 && r2.bars[32].fill === ORANGE, 'reduced, étape 2 : état final immédiat');
    const loops = await p6.evaluate(sel => document.querySelector(sel).getAnimations({ subtree: true }).filter(a => a.iterations === Infinity).length, R);
    ok(loops === 0, 'reduced : aucune boucle ambiante', loops);
    errsA.push(...deck.errors(p6));
    await b6.close();
  }

  /* ═══ J. 1280×720 et 2560×1440 : même mise en page ═══════════════════════════════════════════════════════════════ */
  console.log('J. échelles de fenêtre');
  {
    const ref = await (async () => { const o = await deck.open({ query: 'test=1' }); await deck.go(o.page, 'diabete', 'last'); const img = await o.page.screenshot(); await o.browser.close(); return img; })();
    for (const [w, hh] of [[1280, 720], [2560, 1440]]) {
      const o = await deck.open({ query: 'test=1', w, h: hh });
      await deck.go(o.page, 'diabete', 'last');
      const sc = await o.page.evaluate(() => ATAY.engine.scale);
      const img = await o.page.screenshot();
      const d = pixelDiff(ref, img);
      const cx = await o.page.evaluate(sel => { const r = document.querySelector(sel + ' .dia-bar[data-year="2022"]').getBoundingClientRect(); return (r.left + r.right) / 2 / ATAY.engine.scale; }, R);
      ok(near(sc, w / 1920, 0.001) && near(cx, 1634, 2), `${w}×${hh} : échelle ${w / 1920} et barre 2022 au même endroit de la scène`, [sc, cx]);
      ok(d && d.mean < 2, `${w}×${hh} : rendu identique à 1920×1080 (écart moyen < 2/255)`, d);
      errsA.push(...deck.errors(o.page));
      await o.browser.close();
    }
  }

  ok(errsA.length === 0, 'console propre (aucune erreur, aucun avertissement, aucun 404)', errsA.slice(0, 4));
  console.log(`\n${fails ? '✗ ' + fails + ' échec(s)' : '✓ tout passe'} — ${passes} vérifications réussies`);
  process.exit(fails ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
