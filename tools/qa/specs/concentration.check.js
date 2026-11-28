#!/usr/bin/env node
/* Vérification de la slide « concentration » (barres empilées à 100 %, 2016–2025*) — node tools/qa/specs/concentration.check.js
   Relit le DOM (?test, 1920×1080) et compare aux valeurs de tools/reference/chart_specs/concentration.md (§3, §4, §10) :
   40 segments dont les valeurs sont recalculées ICI depuis data_prep/fournisseurs_par_pays.csv (indépendamment de data/concentration.js),
   HHI de resultats.json, couleurs, étiquettes, légende, axes, textes exacts du panneau, état à chaque étape (estompage, orange, annotations, KPI),
   info-bulles, légende cliquable, clavier, predict, aller-retour d'étapes ANIMÉ comparé pixel à pixel, film d'entrée, ?print, prefers-reduced-motion,
   1280×720 et 2560×1440, console propre. Code de sortie ≠ 0 si un test échoue. */
const fs = require('fs'), path = require('path');
const { deck, ok, near, norm, rgb, csv, pixelDiff, finish, ROOT } = require('./_extras-b-lib');

const R = '#slide-concentration';
const OLIVE = rgb('#6E963D'), SAGE = rgb('#AFC49A'), SAND = rgb('#CDBF98'), GREY = rgb('#DEDACB'), ORANGE = rgb('#B9782D'), WHITE = rgb('#FFFFFF');
const SERIES = ['brazil', 'guatemala', 'algeria', 'others'], FILL = { brazil: OLIVE, guatemala: SAGE, algeria: SAND, others: GREY };
const YEARS = [2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025];
const TITLE = 'Après une diversification, le sucre redevient brésilien à 92 % en 2024';

/* ── Valeurs de référence : CSV et JSON d'origine (pas data/concentration.js) ───────────────────────────────────────── */
const GROUP = p => (p === 'Brésil' ? 'brazil' : p === 'Guatemala' ? 'guatemala' : p === 'Algérie' ? 'algeria' : 'others');
const REF = {};
YEARS.forEach(y => { REF[y] = { brazil: 0, guatemala: 0, algeria: 0, others: 0 }; });
csv('fournisseurs_par_pays.csv').filter(r => r.produit === 'sucre' && REF[+r.annee]).forEach(r => { REF[+r.annee][GROUP(r.pays)] += +r.part_quantite_pct_calc; });
const HHI = JSON.parse(fs.readFileSync(path.join(ROOT, 'data_prep', 'resultats.json'), 'utf8')).fournisseurs.sucre.hhi_par_an;
const LABEL = y => Math.round(REF[y].brazil) + ' %';
const fr2 = v => v.toFixed(2).replace('.', ',');

/** Relevé du DOM de la slide à l'état courant (coordonnées de fenêtre = coordonnées de scène à 1920×1080). */
function snapshot(page) {
  return page.evaluate(sel => {
    const norm = s => String(s || '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
    const root = document.querySelector(sel);
    const cs = e => getComputedStyle(e), op = e => parseFloat(cs(e).opacity);
    const box = e => { const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height, r: b.right, b: b.bottom }; };
    const segs = Array.from(root.querySelectorAll('.con-seg')).map(e => ({ year: +e.dataset.year, series: e.dataset.series, value: +e.dataset.value, fill: cs(e).fill, op: op(e), box: box(e), display: cs(e).display, accent: e.dataset.accent || null }));
    const labs = Array.from(root.querySelectorAll('.con-lab')).map(e => ({ year: +e.dataset.year, text: e.textContent, label: e.dataset.label, fill: cs(e).fill, weight: cs(e).fontWeight, size: parseFloat(cs(e).fontSize), op: op(e), box: box(e) }));
    const anns = Array.from(root.querySelectorAll('.con-ann')).map(e => ({ year: +e.dataset.year, text: norm(e.textContent), op: op(e), fill: cs(e).fill, box: box(e) }));
    const tip = root.querySelector('.atay-tip');
    const svg = root.querySelector('.con-svg'), panel = root.querySelector('.h-panel');
    const kpi = root.querySelector('.h-kpi'), klab = root.querySelector('.h-kpi-label');
    return {
      h1: norm(root.querySelector('.h-title').textContent), cap: norm(root.querySelector('.con-cap').textContent), source: norm(root.querySelector('.h-source').textContent),
      segs, labs, anns, bars: Array.from(root.querySelectorAll('.con-bar')).map(e => ({ year: +e.dataset.year, op: op(e), cursor: e.classList.contains('is-cursor') })),
      yTicks: Array.from(root.querySelectorAll('.axis-y .tick text')).map(e => e.textContent), xTicks: Array.from(root.querySelectorAll('.axis-x .tick text')).map(e => e.textContent),
      yLabel: norm(root.querySelector('.con-ylabel').textContent), axisY: box(root.querySelector('.con-axis-y')), axisX: box(root.querySelector('.con-axis-x')),
      legend: Array.from(root.querySelectorAll('.con-leg')).map(e => ({ id: e.dataset.series, text: norm(e.textContent), sw: cs(e.querySelector('.con-sw')).backgroundColor, weight: cs(e).fontWeight, pressed: e.getAttribute('aria-pressed'), op: op(e) })),
      kpi: { text: norm(kpi.textContent), year: norm(root.querySelector('.con-kpi-year').textContent), label: norm(klab.textContent), op: op(kpi), color: cs(kpi).color },
      points: Array.from(root.querySelectorAll('.h-point')).map(e => norm(e.querySelector('.hv-point-text').textContent)), nums: Array.from(root.querySelectorAll('.h-point-num')).map(e => norm(e.textContent)),
      panel: { sh: panel.scrollHeight, ch: panel.clientHeight, box: box(panel), op: op(panel) }, card: box(root.querySelector('.h-chart')),
      iso: svg.getAttribute('data-iso'), lead: svg.getAttribute('data-lead'), hot: svg.classList.contains('is-hot'), busy: svg.classList.contains('is-busy'),
      hits: Array.from(root.querySelectorAll('.con-hit')).map(e => ({ year: +e.__data__.year, tab: e.getAttribute('tabindex'), pressed: e.getAttribute('aria-pressed'), label: e.getAttribute('aria-label'), box: box(e) })),
      tip: tip && tip.classList.contains('is-on') ? norm(tip.innerText) : null, tipBox: tip && tip.classList.contains('is-on') ? box(tip) : null,
      text: norm(root.textContent)
    };
  }, R);
}

async function main() {
  /* ═══ A. Contenu fidèle, étape par étape (?test, 1920×1080) ═══════════════════════════════════════════════════ */
  console.log('A. contenu et étapes');
  const { browser, page } = await deck.open({ query: 'test=1' });
  ok(await page.evaluate(() => ATAY.engine.scale === 1), 'échelle 1 à 1920×1080');
  const def = await page.evaluate(() => { const d = ATAY.engine.get('concentration').def; return { steps: d.steps, title: d.title }; });
  ok(def.steps === 2 && norm(def.title) === TITLE, '2 étapes, titre de la définition', def);
  const S = {};
  for (const s of [0, 1, 2]) { await deck.go(page, 'concentration', s); S[s] = await snapshot(page); }

  for (const s of [0, 1, 2]) {
    const t = S[s];
    ok(t.h1 === TITLE, `titre exact (étape ${s})`, t.h1);
    ok(t.cap === "Répartition des tonnes de sucre importées par pays d'origine, 2016–2025 (%) ; en orange : part du Brésil au plus bas (2019) et au plus haut (2024)", `sous-titre d'origine (étape ${s})`, t.cap);
    ok(t.source === "UN Comtrade, déclarations de la Mauritanie (HS 0902, 1701), consulté le 16/11/2026 ; parts en tonnes (comparables sur toute la période). HHI calculé par l'auteur.", `source d'origine (étape ${s})`, t.source);
    // 40 segments : valeurs recalculées depuis le CSV, somme = 100 par année, empilement bas → haut dans l'ordre Brésil, Guatemala, Algérie, autres pays
    ok(t.segs.length === 40 && t.bars.length === 10, `10 barres, 40 segments (étape ${s})`, [t.bars.length, t.segs.length]);
    let bad = [];
    YEARS.forEach(y => {
      let sum = 0, prevTop = null;
      SERIES.forEach(sr => {
        const g = t.segs.find(x => x.year === y && x.series === sr);
        if (!g || !near(g.value, REF[y][sr], 1e-5)) bad.push(['valeur', y, sr, g && g.value, REF[y][sr]]);
        sum += g ? g.value : 0;
        if (g && g.value > 0) { if (prevTop !== null && !near(g.box.b, prevTop, 1.6)) bad.push(['empilement', y, sr, g.box.b, prevTop]); prevTop = g.box.y; }
      });
      if (!near(sum, 100, 1e-4)) bad.push(['somme', y, sum]);
    });
    ok(!bad.length, `segments : valeurs du CSV, somme 100, empilement (étape ${s})`, bad.slice(0, 3));
    // géométrie : hauteur du segment Brésil / hauteur du tracé ; largeur de barre / pas
    const plotH = t.axisY.h, g24 = t.segs.find(x => x.year === 2024 && x.series === 'brazil'), g19 = t.segs.find(x => x.year === 2019 && x.series === 'brazil');
    ok(near((g24.box.h) / plotH, REF[2024].brazil / 100, 0.006) && near(g19.box.h / plotH, REF[2019].brazil / 100, 0.006), `proportions : Brésil 2024 = 0,9223 et 2019 = 0,2028 du tracé (étape ${s})`, [g24.box.h / plotH, g19.box.h / plotH]);
    const b16 = t.segs.find(x => x.year === 2016 && x.series === 'brazil'), b17 = t.segs.find(x => x.year === 2017 && x.series === 'brazil');
    ok(near(b16.box.w / (b17.box.x - b16.box.x), 0.78, 0.015), `largeur de barre / pas = 0,78 (étape ${s})`, b16.box.w / (b17.box.x - b16.box.x));
    ok(t.segs.every(g => g.display === 'none' ? g.value === 0 : g.value > 0), `seuls les segments nuls sont masqués (étape ${s})`);
    ok(t.segs.filter(g => g.display === 'none').length === 2, `2016 : Guatemala et Algérie absents, aucun autre segment nul (étape ${s})`);
    // couleurs : jamais d'orange sur un autre groupe que le Brésil ; orange seulement 2019 (étape ≥ 1) et 2024 (étape 2)
    const orange = t.segs.filter(g => g.fill === ORANGE).map(g => g.year + g.series[0]);
    const expect = s === 0 ? [] : s === 1 ? ['2019b'] : ['2019b', '2024b'];
    ok(JSON.stringify(orange.sort()) === JSON.stringify(expect.sort()), `segments orange (étape ${s})`, orange);
    ok(t.segs.every(g => g.fill === ORANGE || g.fill === FILL[g.series]), `couleurs des groupes (étape ${s})`);
    // étiquettes du Brésil : texte exact, blanc, gras, ≥ 24 px, au milieu du segment, dans la barre
    ok(t.labs.length === 10 && t.labs.every((l, i) => l.text.replace(/[ ]/g, ' ') === LABEL(YEARS[i]) && l.label === l.text), `10 étiquettes « 85 % … 83 % » (étape ${s})`, t.labs.map(l => l.text));
    ok(t.labs.every(l => l.fill === WHITE && +l.weight === 700 && l.size >= 24 && l.op > 0.99), `étiquettes : blanc, gras, ≥ 24 px, visibles (étape ${s})`);
    bad = [];
    t.labs.forEach(l => { const g = t.segs.find(x => x.year === l.year && x.series === 'brazil'); if (!near(l.box.x + l.box.w / 2, g.box.x + g.box.w / 2, 1.5) || !near(l.box.y + l.box.h / 2, g.box.y + g.box.h / 2, 6) || l.box.w > g.box.w - 2) bad.push([l.year, l.box, g.box]); });
    ok(!bad.length, `étiquettes centrées dans leur segment et dans la barre (étape ${s})`, bad.slice(0, 2));
    // axes, légende
    ok(JSON.stringify(t.yTicks) === JSON.stringify(['0', '20', '40', '60', '80', '100']), `graduations y 0–100 sans « % » (étape ${s})`, t.yTicks);
    ok(JSON.stringify(t.xTicks) === JSON.stringify(['2016', '2018', '2020', '2022', '2024', '2025*']), `libellés x exacts (étape ${s})`, t.xTicks);
    ok(t.yLabel === 'part des tonnes importées (%)', `libellé de l'axe y (étape ${s})`, t.yLabel);
    ok(JSON.stringify(t.legend.map(l => l.text)) === JSON.stringify(['Brésil', 'Guatemala', 'Algérie', 'autres pays']) && t.legend.every((l, i) => l.sw === FILL[SERIES[i]] && l.pressed === 'false'), `légende : 4 groupes dans l'ordre, pastilles aux couleurs des segments, non pressés (étape ${s})`, t.legend);
    ok(+t.legend[0].weight === 700 && t.legend.slice(1).every(l => +l.weight === 400), `légende : « Brésil » seul en gras (étape ${s})`);
    // panneau : textes exacts, KPI, pas de débordement
    ok(JSON.stringify(t.points) === JSON.stringify([
      'Méthode : HHI = somme des carrés des parts ; au-delà de 0,25, un marché est très concentré.',
      'Évolution : 0,74 en 2016, 0,21 en 2019 (Brésil, Guatemala, Algérie, Thaïlande…), 0,85 en 2024.',
      'Algérie : 13 % des tonnes sur 2016–2025, presque absente en 2024–2025.']), `3 points exacts du panneau (étape ${s})`, t.points);
    ok(JSON.stringify(t.nums) === JSON.stringify(['01', '02', '03']), `numéros 01 / 02 / 03 (étape ${s})`);
    ok(t.panel.sh <= t.panel.ch + 1, `le contenu du panneau tient dans le panneau (étape ${s})`, [t.panel.sh, t.panel.ch]);
    ok(t.kpi.color === WHITE, `KPI blanc sur olive (étape ${s})`, t.kpi.color);
    ok(t.card.x > t.panel.box.r && t.card.r <= 1920 && t.card.b <= 1080 && t.panel.box.x >= 0, `carte à droite du panneau, dans la scène (étape ${s})`);
    ok(t.tip === null && !t.hot && t.iso === null, `aucune info-bulle ni estompage au repos (étape ${s})`);
  }
  // KPI : HHI de l'année de l'étape (resultats.json) ; libellé final exact
  [[0, 2016], [1, 2019], [2, 2024]].forEach(([s, y]) => {
    ok(S[s].kpi.text === fr2(HHI[y]) && S[s].kpi.year === String(y), `étape ${s} : KPI ${fr2(HHI[y])} en ${y}`, S[s].kpi);
  });
  ok(S[2].kpi.label === 'indice de concentration HHI en 2024 (1 = un seul fournisseur)', 'libellé final du KPI exact', S[2].kpi.label);
  // orange et annotations selon l'étape ; estompage de l'étape 1 seulement
  ok(S[0].anns.every(a => a.op < 0.01) && S[1].anns.find(a => a.year === 2019).op > 0.99 && S[1].anns.find(a => a.year === 2024).op < 0.01 && S[2].anns.every(a => a.op > 0.99), 'annotations « au plus bas » (étape ≥ 1) et « au plus haut » (étape 2)', S[1].anns.map(a => a.op));
  ok(norm(S[2].anns.find(a => a.year === 2019).text) === 'au plus bas' && norm(S[2].anns.find(a => a.year === 2024).text) === 'au plus haut' && S[2].anns.every(a => a.fill === ORANGE), 'annotations : textes exacts, orange');
  ok(S[1].lead === '1' && S[0].lead === null && S[2].lead === null, 'attribut data-lead seulement à l\'étape 1');
  ok(S[1].segs.filter(g => g.series !== 'brazil').every(g => near(g.op, 0.28, 0.02)) && S[1].segs.filter(g => g.series === 'brazil').every(g => g.op > 0.99), 'étape 1 : les autres pays à 28 %, le Brésil à 100 %');
  ok([0, 2].every(s => S[s].segs.every(g => g.op > 0.99)), 'étapes 0 et 2 : tous les segments à pleine opacité');
  ok(S[2].hits.length === 10 && S[2].hits.filter(h => h.tab === '0').length === 1, 'tabulation itinérante : une seule colonne tabulable');
  ok(S[2].hits.every(h => /^\d{4}\*? : Brésil \d+ %, Guatemala \d+ %, Algérie \d+ %, autres pays \d+ % ; HHI 0,\d\d$/.test(norm(h.label))), 'aria-label de chaque colonne (parts et HHI)', S[2].hits[3].label);

  /* ═══ B. Survol, info-bulles, KPI, légende ═══════════════════════════════════════════════════════════════════ */
  console.log('B. survol, info-bulles, légende');
  await deck.go(page, 'concentration', 2);
  const hitC = async y => page.evaluate(([sel, yr]) => { const e = Array.from(document.querySelectorAll(sel + ' .con-hit')).find(n => n.__data__.year === yr); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height * 0.4]; }, [R, y]);
  let p = await hitC(2019); await page.mouse.move(p[0], p[1]); await page.waitForTimeout(80);
  let h = await snapshot(page);
  ok(h.tip && /^2019/.test(h.tip) && /Brésil 20,3 % 95 694 t/.test(h.tip) && /Guatemala 29,6 % 139 500 t/.test(h.tip) && /Algérie 9,6 % 45 500 t/.test(h.tip) && /autres pays 40,5 % 191 234 t/.test(h.tip), 'info-bulle 2019 : parts et tonnes des 4 groupes (spec §7)', h.tip);
  ok(/Thaïlande 24,8 %/.test(h.tip) && /Royaume-Uni 6,4 %/.test(h.tip) && /Hongrie 5,1 %/.test(h.tip) && /Total 471 929 t · 10 fournisseurs · HHI 0,21/.test(h.tip) && /Part du Brésil la plus basse de 2016–2025/.test(h.tip), 'info-bulle 2019 : Thaïlande 24,8 %, Total 471 929 t, HHI 0,21, « la plus basse »', h.tip);
  ok(h.tipBox && h.tipBox.x >= 0 && h.tipBox.y >= 0 && h.tipBox.r <= 1920 && h.tipBox.b <= 1080, 'info-bulle dans la scène');
  ok(h.hot && h.bars.filter(b => b.cursor).map(b => b.year).join() === '2019' && h.bars.filter(b => !b.cursor).every(b => b.op < 0.6), 'survol : barre 2019 active, les 9 autres estompées');
  ok(h.kpi.text === '0,21' && h.kpi.year === '2019', 'survol 2019 : le KPI affiche 0,21 en 2019', h.kpi);
  await page.mouse.move(5, 5); await page.waitForTimeout(80); h = await snapshot(page);
  ok(h.tip === null && !h.hot && h.kpi.text === '0,85' && h.kpi.year === '2024' && h.bars.every(b => b.op > 0.99), 'sortie : info-bulle retirée, KPI revenu à 0,85 en 2024');
  p = await hitC(2016); await page.mouse.move(p[0], p[1]); await page.waitForTimeout(80); h = await snapshot(page);
  ok(/Guatemala — /.test(h.tip) && /Algérie — /.test(h.tip) && /HHI 0,74/.test(h.tip) && /Brésil 85,4 % 235 116 t/.test(h.tip), 'info-bulle 2016 : Guatemala et Algérie « — », HHI 0,74', h.tip);
  p = await hitC(2025); await page.mouse.move(p[0], p[1]); await page.waitForTimeout(80); h = await snapshot(page);
  ok(/^2025\* — provisoire/.test(h.tip) && /HHI 0,71/.test(h.tip) && h.tipBox.r <= 1920, 'info-bulle 2025* : « provisoire », HHI 0,71, dans la scène', h.tip);
  p = await hitC(2024); await page.mouse.move(p[0], p[1]); await page.waitForTimeout(80); h = await snapshot(page);
  ok(/Brésil 92,2 % 469 279 t/.test(h.tip) && /la plus haute/.test(h.tip) && h.kpi.text === '0,85', 'info-bulle 2024 : 92,2 % (469 279 t), « la plus haute »', h.tip);
  let sweepOk = 0, inScene = 0;
  for (const y of YEARS) { p = await hitC(y); await page.mouse.move(p[0], p[1]); const s = await snapshot(page); if (s.tip && s.tip.startsWith(String(y))) sweepOk++; if (s.tipBox && s.tipBox.r <= 1920 && s.tipBox.b <= 1080 && s.tipBox.x >= 0 && s.tipBox.y >= 0) inScene++; }
  ok(sweepOk === 10 && inScene === 10, 'glissement : les 10 années ont leur info-bulle, toujours dans la scène', [sweepOk, inScene]);
  await page.mouse.move(5, 5);
  // légende cliquable : isole un groupe (autres à 20 %), second clic = retour ; orange inchangé
  for (const sr of ['guatemala', 'brazil', 'others']) {
    await page.click(`${R} .con-leg[data-series="${sr}"]`); await page.mouse.move(5, 5);
    h = await snapshot(page);
    ok(h.iso === sr && h.legend.find(l => l.id === sr).pressed === 'true' && h.legend.filter(l => l.id !== sr).every(l => l.pressed === 'false'), `légende : clic « ${sr} » isole le groupe`, h.iso);
    ok(h.segs.filter(g => g.series === sr).every(g => g.op > 0.99) && h.segs.filter(g => g.series !== sr).every(g => near(g.op, 0.2, 0.02)), `légende « ${sr} » : groupe à 100 %, les autres à 20 %`);
    ok(h.segs.filter(g => g.fill === ORANGE).length === 2, `légende « ${sr} » : les deux segments orange restent orange`);
    await page.click(`${R} .con-leg[data-series="${sr}"]`); await page.mouse.move(5, 5);
    h = await snapshot(page);
    ok(h.iso === null && h.segs.every(g => g.op > 0.99) && h.legend.every(l => l.pressed === 'false'), `légende : second clic « ${sr} » = retour`);
  }
  await page.click(`${R} .con-leg[data-series="algeria"]`); await deck.go(page, 'concentration', 0); h = await snapshot(page);
  ok(h.iso === 'algeria', 'changement d\'étape : l\'isolement choisi par l\'utilisateur est conservé', h.iso);
  await deck.go(page, 'verre-2', 0); await deck.go(page, 'concentration', 0); h = await snapshot(page);
  ok(h.iso === null && h.legend.every(l => l.pressed === 'false'), 'sortie puis retour sur la slide : l\'isolement est remis à zéro (enter)', h.iso);
  await page.mouse.move(5, 5);

  /* ═══ C. Clavier ═════════════════════════════════════════════════════════════════════════════════════════════════ */
  console.log('C. clavier');
  await deck.go(page, 'concentration', 2);
  await page.evaluate(sel => { if (document.activeElement) document.activeElement.blur(); document.querySelector(sel + ' .con-hit').focus(); }, R);
  let k = await snapshot(page);
  ok(k.tip && /^2016/.test(k.tip) && k.kpi.text === '0,74', 'focus sur la 1re colonne : info-bulle 2016 et KPI 0,74', [k.tip && k.tip.slice(0, 12), k.kpi.text]);
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
  k = await snapshot(page);
  ok(/^2019/.test(k.tip) && k.kpi.text === '0,21' && (await deck.state(page)).id === 'concentration' && (await deck.state(page)).step === 2, 'ArrowRight ×3 : 2019, la présentation ne bouge pas', k.tip && k.tip.slice(0, 12));
  await page.keyboard.press('Enter'); k = await snapshot(page);
  ok(k.hits.find(x => x.year === 2019).pressed === 'true', 'Entrée : l\'année 2019 est verrouillée (aria-pressed)');
  await page.keyboard.press('End'); k = await snapshot(page);
  ok(/^2025/.test(k.tip), 'Fin : 2025*');
  await page.keyboard.press('Home'); await page.keyboard.press('Escape'); k = await snapshot(page);
  ok(k.hits.find(x => x.year === 2019).pressed === 'false', 'Échap : le verrou est levé');
  await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(150);
  ok((await deck.state(page)).step === 1, 'ArrowLeft sur la 1re année : la présentation recule d\'une étape (extrémité)');
  await page.evaluate(() => document.activeElement && document.activeElement.blur());

  /* ═══ D. predict ═════════════════════════════════════════════════════════════════════════════════════════════════ */
  console.log('D. predict');
  const pr = await page.evaluate(() => { const q = ATAY.engine.get('concentration').def.predict; return q && { prompt: q.prompt, opts: q.options.map(o => ({ t: o.t, ok: !!o.ok, why: o.why })), after: q.after }; });
  ok(pr && /quelle part des tonnes de sucre importées vient du Brésil en 2024/.test(norm(pr.prompt)), 'predict : question', pr && pr.prompt);
  ok(pr && pr.opts.length === 4 && pr.opts.filter(o => o.ok).length === 1 && norm(pr.opts.find(o => o.ok).t) === '≈ 92 %', 'predict : 4 options, bonne réponse ≈ 92 %', pr && pr.opts.map(o => o.t));
  ok(pr && pr.opts.every(o => o.why && o.why.length > 30) && /92,2 %/.test(norm(pr.opts.find(o => o.ok).why)) && /469 279 t sur 508 802 t/.test(norm(pr.opts.find(o => o.ok).why)) && /0,21/.test(pr.after) && /0,85/.test(pr.after), 'predict : explications factuelles (92,2 %, 469 279 t sur 508 802 t, HHI 0,21 → 0,85)');
  const errsA = deck.errors(page).slice();
  await browser.close();

  /* ═══ E. Aller-retour d'étapes ANIMÉ : états identiques (pixel) ═══════════════════════════════════════════════ */
  console.log('E. aller-retour animé 0→1→2→1→0→2→0');
  {
    const { browser: b2, page: p2 } = await deck.open({ query: 'speed=6' });
    await deck.go(p2, 'verre-2', 0);
    const clip = { x: 260, y: 280, width: 1560, height: 730 };
    await p2.addStyleTag({ content: `${R} .h-leaf, ${R} .h-block { visibility: hidden !important; } #chrome { display: none !important; }` });
    await p2.mouse.move(5, 5);
    const goAnim = async s => { await p2.evaluate(s => ATAY.engine.go('concentration', s, { animate: true }), s); await deck.settle(p2, 15000); await p2.waitForTimeout(200); return p2.screenshot({ clip }); };
    const first = {}, got = [];
    for (const s of [0, 1, 2, 1, 0, 2, 0]) got.push([s, await goAnim(s)]);
    got.forEach(([s, img], i) => { if (!(s in first)) first[s] = img; else { const d = pixelDiff(first[s], img); ok(d && d.share < 0.00002, `état ${s} identique après aller-retour (séquence, rang ${i} ; tolérance : coins arrondis de la carte)`, d); } });
    const { browser: b3, page: p3 } = await deck.open({ query: 'test=1' });
    await p3.addStyleTag({ content: `${R} .h-leaf, ${R} .h-block { visibility: hidden !important; } #chrome { display: none !important; }` });
    for (const s of [0, 1, 2]) { await deck.go(p3, 'concentration', s); await p3.mouse.move(5, 5); const st = await p3.screenshot({ clip }); const d = pixelDiff(st, first[s]); ok(d && d.share < 0.0008, `étape ${s} animée = état statique ?test`, d); }
    await b3.close();
    // sortie en plein film : aucune animation rAF résiduelle, info-bulle masquée
    await p2.evaluate(() => ATAY.engine.go('concentration', 0, { animate: true }));
    await p2.waitForTimeout(400);
    await p2.evaluate(() => ATAY.engine.go('verre-2', 0, { animate: true }));
    await deck.settle(p2, 15000); await p2.waitForTimeout(300);
    ok(await p2.evaluate(() => ATAY.anim.busy()) === 0, 'aucune animation rAF résiduelle après sortie en plein film');
    ok(await p2.evaluate(sel => { const t = document.querySelector(sel + ' .atay-tip'); return !t || !t.classList.contains('is-on'); }, R), 'info-bulle masquée à la sortie');
    errsA.push(...deck.errors(p2));
    await b2.close();
  }

  /* ═══ F. Film d'entrée : les barres poussent une à une, KPI rejouable ══════════════════════════════════════════ */
  console.log('F. film d\'entrée et KPI');
  {
    const { browser: b4, page: p4 } = await deck.open({ query: 'speed=1' });
    await deck.go(p4, 'verre-2', 0); await p4.waitForTimeout(300);
    await p4.evaluate(() => ATAY.engine.go('concentration', 0, { animate: true, transition: 'none' }));
    const samples = []; const t0 = Date.now();
    while (Date.now() - t0 < 4800) {
      samples.push(await p4.evaluate(sel => { const r = document.querySelector(sel); return Array.from(r.querySelectorAll('.con-seg[data-series="brazil"]')).filter(e => e.getBoundingClientRect().height > 2).length; }, R));
      await p4.waitForTimeout(110);
    }
    const mono = a => a.every((v, i) => i === 0 || v >= a[i - 1]);
    ok(samples[0] === 0 && samples[samples.length - 1] === 10, 'film : 0 barre au départ, 10 à la fin', [samples[0], samples[samples.length - 1]]);
    ok(mono(samples) && new Set(samples).size >= 6, 'film : les barres poussent une à une (≥ 6 états intermédiaires, jamais de recul)', [...new Set(samples)]);
    await p4.waitForTimeout(600);
    // clic sur le KPI : l'indice rejoue 2016 → 2024 puis revient à 0,85 (étape 2)
    await p4.evaluate(() => ATAY.engine.go('concentration', 2, { animate: false })); await deck.settle(p4);
    await p4.click(`${R} .h-kpi`); const seen = new Set();
    for (let i = 0; i < 40; i++) { seen.add(await p4.evaluate(sel => document.querySelector(sel + ' .h-kpi').textContent, R)); await p4.waitForTimeout(100); }
    await p4.waitForTimeout(1200);
    const end = await p4.evaluate(sel => document.querySelector(sel + ' .h-kpi').textContent + '|' + document.querySelector(sel + ' .con-kpi-year').textContent, R);
    ok(seen.size >= 8 && [...seen].some(v => /^0,2\d$/.test(v)), 'clic sur le KPI : le compteur rejoue l\'évolution du HHI', [...seen].slice(0, 12));
    ok(end === '0,85|2024', 'après le rejeu, le KPI revient à 0,85 en 2024', end);
    errsA.push(...deck.errors(p4));
    await b4.close();
  }

  /* ═══ G. ?print et prefers-reduced-motion : état final complet, sans mouvement ═══════════════════════════════════ */
  console.log('G. ?print et mouvement réduit');
  {
    const { browser: b5, page: p5 } = await deck.open({ query: 'print' });
    await p5.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 15000 });
    const pr5 = await snapshot(p5);
    ok(pr5.segs.length === 40 && pr5.segs.filter(g => g.fill === ORANGE).length === 2 && pr5.labs.every(l => l.op > 0.99) && pr5.anns.every(a => a.op > 0.99) && pr5.kpi.text === '0,85' && pr5.kpi.op > 0.99, '?print : barres, deux segments orange, étiquettes, annotations, KPI 0,85');
    ok(pr5.points.length === 3 && pr5.legend.every(l => l.op > 0.99) && pr5.iso === null && pr5.lead === null, '?print : points et légende visibles, aucun estompage');
    errsA.push(...deck.errors(p5));
    await b5.close();
    const { browser: b6, page: p6 } = await deck.open({ query: '', reducedMotion: true });
    await p6.evaluate(() => ATAY.engine.go('concentration', 0, { animate: true })); await deck.settle(p6, 8000);
    const r0 = await snapshot(p6);
    ok(r0.segs.every(g => g.box.h > 1 || g.display === 'none' || g.value < 0.1) && r0.labs.every(l => l.op > 0.99) && r0.kpi.text === '0,74', 'reduced, étape 0 : barres et étiquettes posées d\'un coup, KPI 0,74');
    await p6.evaluate(() => ATAY.engine.go('concentration', 2, { animate: true })); await deck.settle(p6, 8000);
    const r2 = await snapshot(p6);
    ok(r2.segs.filter(g => g.fill === ORANGE).length === 2 && r2.anns.every(a => a.op > 0.99) && r2.kpi.text === '0,85', 'reduced, étape 2 : état final immédiat');
    const loops = await p6.evaluate(sel => document.querySelector(sel).getAnimations({ subtree: true }).filter(a => a.iterations === Infinity).length, R);
    ok(loops === 0, 'reduced : aucune boucle ambiante', loops);
    errsA.push(...deck.errors(p6));
    await b6.close();
  }

  /* ═══ H. 1280×720 et 2560×1440 : même mise en page ═══════════════════════════════════════════════════════════════ */
  console.log('H. échelles de fenêtre');
  {
    const o1 = await deck.open({ query: 'test=1' }); await deck.go(o1.page, 'concentration', 'last'); await o1.page.mouse.move(5, 5);
    const ref = await o1.page.screenshot(); await o1.browser.close();
    for (const [w, hh] of [[1280, 720], [2560, 1440]]) {
      const o = await deck.open({ query: 'test=1', w, h: hh });
      await deck.go(o.page, 'concentration', 'last'); await o.page.mouse.move(2, 2);
      const sc = await o.page.evaluate(() => ATAY.engine.scale), img = await o.page.screenshot();
      const d = pixelDiff(ref, img);
      const cx = await o.page.evaluate(sel => { const r = document.querySelector(sel + ' .con-seg[data-year="2024"][data-series="brazil"]').getBoundingClientRect(); return (r.left + r.right) / 2 / ATAY.engine.scale; }, R);
      ok(near(sc, w / 1920, 0.001) && near(cx, S[2].segs.find(g => g.year === 2024 && g.series === 'brazil').box.x + S[2].segs.find(g => g.year === 2024 && g.series === 'brazil').box.w / 2, 2), `${w}×${hh} : échelle ${w / 1920} et barre 2024 au même endroit de la scène`, [sc, cx]);
      ok(d && d.mean < (w < 1920 ? 3.5 : 2), `${w}×${hh} : rendu identique à 1920×1080 (écart moyen < ${w < 1920 ? 3.5 : 2}/255 ; le texte rééchantillonné compte)`, d);
      errsA.push(...deck.errors(o.page));
      await o.browser.close();
    }
  }

  ok(errsA.length === 0, 'console propre (aucune erreur, aucun avertissement, aucun 404)', errsA.slice(0, 4));
  finish();
}
main().catch(e => { console.error(e); process.exit(1); });
