#!/usr/bin/env node
/* Vérification de la slide « poids » (8 barres horizontales, moyenne 2023–2025) — node tools/qa/specs/poids.check.js
   Relit le DOM (?test, 1920×1080) et compare aux valeurs de tools/reference/chart_specs/poids.md (§3, §4, §10) :
   valeurs tracées (resultats.json), valeurs annuelles (data_prep/importations_alimentaires_usd.csv, relues ICI indépendamment de data/poids.js),
   ordre, couleurs, étiquettes, graduations, grille, état à chaque étape (ligne du sucre réservée, filet pointillé, carte centrée, panneau),
   textes exacts du panneau, info-bulles, comparaison au sucre (clic), clavier, predict, aller-retour d'étapes ANIMÉ comparé pixel à pixel,
   entrée en cascade du bas vers le haut, ?print, prefers-reduced-motion, 1280×720 et 2560×1440, console propre. Code de sortie ≠ 0 si un test échoue. */
const fs = require('fs'), path = require('path');
const { deck, ok, near, norm, rgb, csv, pixelDiff, finish, ROOT } = require('./_extras-b-lib');

const R = '#slide-poids';
const ORANGE = rgb('#B9782D'), SAGE = rgb('#AFC49A'), TEA = rgb('#086536'), GRAY = rgb('#5E5B52');
const TITLE = 'Depuis 2023, le sucre coûte plus cher au pays que le blé';
const f1 = v => (Math.round(v * 10) / 10).toFixed(1).replace('.', ',');

/* ── Valeurs de référence : CSV et JSON d'origine (pas data/poids.js) ───────────────────────────────────────────────── */
const MOY = JSON.parse(fs.readFileSync(path.join(ROOT, 'data_prep', 'resultats.json'), 'utf8')).poids.alim_moy_2023_2025_musd;
const CSVROWS = csv('importations_alimentaires_usd.csv');
const annual = (col, y) => +CSVROWS.find(r => +r.annee === y)[col] / 1e6;
// (identifiant, libellé de la figure, colonne du CSV) dans l'ordre décroissant des valeurs
const PRODUCTS = [['sugar', 'Sucre', 'Sucre'], ['wheat', 'Blé', 'Blé'], ['palm_oil', 'Huile de palme', 'Huile de palme'], ['soy_oil', 'Huile de soja', 'Huile de soja'],
  ['milk_powder', 'Lait en poudre', 'Lait et crème concentrés (poudre)'], ['rice', 'Riz', 'Riz'], ['tea', 'Thé', 'Thé'], ['sunflower_oil', 'Huile de tournesol', 'Huile de tournesol']]
  .map(([id, label, col]) => ({ id, label, col, value: MOY[col] }));

/** Relevé du DOM de la slide à l'état courant (coordonnées de fenêtre = coordonnées de scène à 1920×1080). */
function snapshot(page) {
  return page.evaluate(sel => {
    const norm = s => String(s || '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
    const root = document.querySelector(sel);
    const cs = e => getComputedStyle(e), op = e => parseFloat(cs(e).opacity);
    const box = e => { const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height, r: b.right, b: b.bottom }; };
    const rows = Array.from(root.querySelectorAll('.po-row')).map(e => {
      const bar = e.querySelector('.po-bar'), cat = e.querySelector('.po-cat'), val = e.querySelector('.po-val'), inn = e.querySelector('.po-in'), hit = root.querySelector('.po-hit[data-product="' + e.dataset.product + '"]');
      return { id: e.dataset.product, inOp: op(inn), rowOp: op(e), bar: { value: +bar.dataset.value, fill: cs(bar).fill, box: box(bar) }, cat: { text: cat.textContent, weight: cs(cat).fontWeight, fill: cs(cat).fill, size: parseFloat(cs(cat).fontSize), box: box(cat) },
        val: { text: val.textContent, label: val.dataset.label, weight: cs(val).fontWeight, fill: cs(val).fill, size: parseFloat(cs(val).fontSize), box: box(val) },
        hit: { tab: hit.getAttribute('tabindex'), pe: cs(hit).pointerEvents, pressed: hit.getAttribute('aria-pressed'), label: hit.getAttribute('aria-label'), box: box(hit) }, cursor: e.classList.contains('is-cursor'), cmp: e.classList.contains('is-cmp') };
    });
    const tip = root.querySelector('.atay-tip'), svg = root.querySelector('.po-svg'), panel = root.querySelector('.h-panel');
    const kpi = root.querySelector('.h-kpi'), pop = root.querySelector('.po-pop');
    return {
      h1: norm(root.querySelector('.h-title').textContent), cap: norm(root.querySelector('.po-cap').textContent), source: norm(root.querySelector('.h-source').textContent),
      rows, xTicks: Array.from(root.querySelectorAll('.axis-x .tick text')).map(e => e.textContent), xLabel: norm(root.querySelector('.po-xlabel').textContent),
      grid: Array.from(root.querySelectorAll('.grid line')).map(e => ({ x: e.getBoundingClientRect().left, stroke: cs(e).stroke })), axis: box(root.querySelector('.po-axis')), axisStroke: cs(root.querySelector('.po-axis')).stroke,
      guide: { op: op(root.querySelector('.po-guide')), box: box(root.querySelector('.po-guide')) },
      card: box(root.querySelector('.h-chart')), panel: { op: op(panel), box: box(panel), sh: panel.scrollHeight, ch: panel.clientHeight },
      kpi: { text: norm(kpi.textContent), label: norm(root.querySelector('.h-kpi-label').textContent), op: op(kpi), color: cs(kpi).color },
      points: Array.from(root.querySelectorAll('.h-point')).map(e => norm(e.querySelector('.hv-point-text').textContent)), pointsOp: Array.from(root.querySelectorAll('.h-point')).map(e => op(e)),
      pointTabs: Array.from(root.querySelectorAll('.h-point')).map(e => e.getAttribute('tabindex')),
      hot: svg.classList.contains('is-hot'), hasCmp: svg.classList.contains('has-cmp'),
      tip: tip && tip.classList.contains('is-on') ? norm(tip.innerText) : null, tipBox: tip && tip.classList.contains('is-on') ? box(tip) : null,
      pop: pop ? { product: pop.dataset.product, op: op(pop), box: box(pop), text: norm(pop.textContent),
        pairs: Array.from(pop.querySelectorAll('.po-pair')).map(e => ({ year: norm(e.querySelector('text').textContent), sugar: +e.dataset.sugar, other: +e.dataset.other, above: e.dataset.above })), ratio: (pop.querySelector('[data-ratio]') || {}).textContent || null,
        ratioVal: pop.querySelector('[data-ratio]') ? +pop.querySelector('[data-ratio]').dataset.ratio : null } : null,
      allText: norm(root.textContent)
    };
  }, R);
}

async function main() {
  /* ═══ A. Contenu fidèle, étape par étape (?test, 1920×1080) ═══════════════════════════════════════════════════ */
  console.log('A. contenu et étapes');
  const { browser, page } = await deck.open({ query: 'test=1' });
  ok(await page.evaluate(() => ATAY.engine.scale === 1), 'échelle 1 à 1920×1080');
  const def = await page.evaluate(() => { const d = ATAY.engine.get('poids').def; return { steps: d.steps, title: d.title }; });
  ok(def.steps === 2 && norm(def.title) === TITLE, '2 étapes, titre de la définition', def);
  const S = {};
  for (const s of [0, 1, 2]) { await deck.go(page, 'poids', s); S[s] = await snapshot(page); }

  for (const s of [0, 1, 2]) {
    const t = S[s], visible = t.rows.filter(r => r.inOp > 0.99);
    ok(t.h1 === TITLE, `titre exact (étape ${s})`, t.h1);
    ok(t.cap === 'Valeur annuelle moyenne 2023–2025 des principaux produits alimentaires importés, millions USD courants (sélection de 8 produits)', `sous-titre d'origine (étape ${s})`, t.cap);
    ok(t.source === "UN Comtrade, déclarations de la Mauritanie (HS 0902, 1701), consulté le 16/11/2026 et HS 1001, 1006, 0402, 1507, 1511, 1512 ; importations totales et PIB : Comtrade et Banque mondiale (WDI). Calculs de l'auteur.", `source d'origine (étape ${s})`, t.source);
    // 8 lignes dans l'ordre décroissant ; valeurs entières (resultats.json) ; jamais de « Farine de blé »
    ok(t.rows.length === 8 && t.rows.map(r => r.id).join() === PRODUCTS.map(p => p.id).join(), `8 lignes dans l'ordre Sucre … Huile de tournesol (étape ${s})`, t.rows.map(r => r.id));
    ok(t.rows.every((r, i) => r.bar.value === PRODUCTS[i].value && r.val.label === String(PRODUCTS[i].value) && r.cat.text === PRODUCTS[i].label), `valeurs tracées 292 · 236 · 192 · 74 · 65 · 27 · 22 · 7 et libellés (étape ${s})`, t.rows.map(r => r.bar.value));
    ok(!/Farine/.test(t.allText) && t.rows.length === 8, `ni « Farine de blé » ni 9e barre (étape ${s})`);
    ok(t.rows.slice(1).every((r, i) => r.bar.box.y > t.rows[i].bar.box.y), `tri vertical décroissant : sucre en haut (étape ${s})`);
    // axes : graduations, libellé, grille verticale seule, trait du bas
    ok(JSON.stringify(t.xTicks) === JSON.stringify(['0', '50', '100', '150', '200', '250', '300']), `graduations 0 … 300 (étape ${s})`, t.xTicks);
    ok(t.xLabel === 'millions de dollars US par an (moyenne 2023–2025)', `libellé de l'axe x (étape ${s})`, t.xLabel);
    const x0 = t.axis.x, unit = t.axis.w / 330;
    ok(t.grid.length === 7 && t.grid.every((g, i) => near(g.x, x0 + 50 * i * unit, 1.2) && g.stroke === rgb('#DEDACB')), `grille verticale #DEDACB à 0, 50 … 300 (étape ${s})`, t.grid.map(g => Math.round(g.x)));
    ok(t.axisStroke === rgb('#A7A396') && near(t.axis.w, 330 * unit, 0.5), `trait d'axe du bas #A7A396, de 0 à 330 (étape ${s})`);
    ok(t.rows.every(r => near(r.bar.box.x, x0, 1)), `toutes les barres partent de l'axe (étape ${s})`);
    // lignes visibles : le sucre n'est là qu'à partir de l'étape 1
    const expectVisible = s === 0 ? 7 : 8;
    ok(visible.length === expectVisible && (s === 0 ? t.rows[0].inOp < 0.01 : t.rows[0].inOp > 0.99), `étape ${s} : ${expectVisible} lignes visibles${s === 0 ? ' (la ligne du sucre est réservée, vide)' : ''}`, t.rows.map(r => r.inOp));
    visible.forEach(r => {
      const p = PRODUCTS.find(q => q.id === r.id);
      ok(near(r.bar.box.w / unit, p.value, 0.6), `barre ${p.label} : longueur ${p.value} (étape ${s})`, r.bar.box.w / unit);
      ok(r.bar.fill === (p.id === 'sugar' ? ORANGE : p.id === 'tea' ? TEA : SAGE), `barre ${p.label} : couleur (étape ${s})`, r.bar.fill);
      ok(r.val.text === String(p.value) && near(r.val.box.x, x0 + (p.value + 4) * unit, 3.5), `étiquette « ${p.value} » à valeur + 4 (étape ${s})`, [r.val.text, r.val.box.x]);
      const strong = p.id === 'sugar';
      ok(+r.val.weight === (strong ? 700 : 400) && r.val.fill === (strong ? ORANGE : GRAY) && r.val.size >= (strong ? 26 : 24), `étiquette ${p.label} : ${strong ? 'gras orange 26 px' : 'normale grise ≥ 24 px'} (étape ${s})`, [r.val.weight, r.val.fill, r.val.size]);
      ok(+r.cat.weight === (strong ? 700 : 400) && r.cat.fill === (strong ? ORANGE : GRAY) && r.cat.size >= 24, `libellé ${p.label} : ${strong ? 'gras orange' : 'normal gris (le thé aussi)'} (étape ${s})`, [r.cat.weight, r.cat.fill]);
      ok(near(r.bar.box.h / (visible[1] ? visible[1].bar.box.h : r.bar.box.h), 1, 0.01), `barres de même épaisseur (étape ${s})`);
    });
    // étapes : filet pointillé (étape 1 seulement), carte centrée puis à droite, panneau (étape 2)
    ok(s === 1 ? t.guide.op > 0.99 : t.guide.op < 0.01, `filet pointillé visible à l'étape 1 seulement (étape ${s})`, t.guide.op);
    ok(near(t.card.x, s < 2 ? 480 : 853, 1.5) && near(t.card.w, 959, 1.5), `carte du graphique ${s < 2 ? 'centrée (x = 480)' : 'à droite du panneau (x = 853)'} (étape ${s})`, t.card);
    ok(s < 2 ? (t.panel.op < 0.01 && t.pointsOp.every(o => o < 0.01) && t.kpi.op < 0.01) : (t.panel.op > 0.99 && t.pointsOp.every(o => o > 0.99) && t.kpi.op > 0.99), `panneau ${s < 2 ? 'absent' : 'présent'} (étape ${s})`, [t.panel.op, t.kpi.op]);
    ok(t.pointTabs.every(v => v === (s < 2 ? '-1' : '0')), `points hors tabulation tant que le panneau est absent (étape ${s})`, t.pointTabs);
    ok(t.panel.sh <= t.panel.ch + 1 && t.card.r <= 1920 && t.card.b <= 1080, `panneau sans débordement, carte dans la scène (étape ${s})`, [t.panel.sh, t.panel.ch]);
    ok(t.tip === null && !t.hot && !t.hasCmp && t.pop === null, `aucune info-bulle ni comparaison au repos (étape ${s})`);
  }
  // le sucre dépasse le blé (étape ≥ 1) : 292 contre 236
  for (const s of [1, 2]) {
    const su = S[s].rows[0], bl = S[s].rows[1];
    ok(su.bar.box.r > bl.bar.box.r + 100 && near(su.bar.box.w / bl.bar.box.w, 292 / 236, 0.004), `étape ${s} : la barre du sucre dépasse celle du blé (rapport 292 / 236)`, [su.bar.box.w, bl.bar.box.w]);
  }
  ok(near(S[1].guide.box.x, S[1].rows[1].bar.box.r, 2), 'filet pointillé : à la fin de la barre du blé (x = 236)', [S[1].guide.box.x, S[1].rows[1].bar.box.r]);
  // panneau final : KPI et points EXACTS (spec §1 / §10)
  const t2 = S[2];
  ok(t2.kpi.text === '7,3 %' && t2.kpi.label === 'des importations de marchandises en 2024 (thé + sucre)' && t2.kpi.color === rgb('#FFFFFF'), 'étape 2 : KPI « 7,3 % » (blanc sur olive) et son libellé exact', t2.kpi);
  ok(JSON.stringify(t2.points) === JSON.stringify([
    'Sucre vs blé : 292 contre 236 M USD par an en moyenne (2023–2025).',
    'Poids macro : 3,2 % du PIB en 2024, soit 68 USD (≈ 2 696 MRU) par habitant.',
    'Part moyenne 2020–2025 : 6,1 % des importations totales.']), 'étape 2 : trois points exacts du panneau', t2.points);
  ok(/Poids macro : 3,2 % du PIB/.test(t2.allText) && !/7,3 %.*7,3 %/.test(t2.allText), 'étape 2 : textes présents une seule fois');
  ok(S[0].panel.box.x === S[2].panel.box.x && t2.panel.box.r <= t2.card.x, 'étape 2 : panneau à gauche de la carte, sans chevauchement', [t2.panel.box.r, t2.card.x]);
  // figure d'origine (étape 2) : mêmes positions qu'à l'étape 1 dans la carte
  ok(S[1].rows.every((r, i) => near(r.bar.box.w, S[2].rows[i].bar.box.w, 0.5) && near(r.bar.box.y - S[1].card.y, S[2].rows[i].bar.box.y - S[2].card.y, 0.5)), 'barres identiques aux étapes 1 et 2 (positions relatives à la carte)');

  /* ═══ B. Survol, info-bulles, comparaison au sucre ═══════════════════════════════════════════════════════════ */
  console.log('B. survol, info-bulles, comparaison');
  await deck.go(page, 'poids', 2);
  const rowPt = async id => page.evaluate(([sel, i]) => { const b = document.querySelector(sel + ' .po-hit[data-product="' + i + '"]').getBoundingClientRect(); return [b.left + b.width * 0.65, b.top + b.height / 2]; }, [R, id]);
  const hover = async id => { const p = await rowPt(id); await page.mouse.move(p[0], p[1]); await page.waitForTimeout(80); return snapshot(page); };
  const yrs = (col, tag) => [2023, 2024, 2025].map(y => (y === 2025 ? '2025*' : y) + ' : ' + f1(annual(col, y))).join(' · ');
  for (const p of PRODUCTS) {
    const h = await hover(p.id);
    const rank = PRODUCTS.indexOf(p) + 1, rk = (rank === 1 ? '1er' : rank + 'ᵉ') + ' des 8 produits sélectionnés';
    ok(h.tip && h.tip.startsWith(p.label + ' — ' + p.value + ' M USD') && h.tip.includes('par an en moyenne (2023–2025)') && h.tip.includes(yrs(p.col) + ' (M USD)') && h.tip.includes(rk), `info-bulle ${p.label} : moyenne, valeurs 2023 / 2024 / 2025* du CSV, rang`, h.tip);
    ok(h.tipBox && h.tipBox.x >= 0 && h.tipBox.y >= 0 && h.tipBox.r <= 1920 && h.tipBox.b <= 1080, `info-bulle ${p.label} dans la scène`);
    ok(h.hot && h.rows.filter(r => r.cursor).map(r => r.id).join() === p.id && h.rows.filter(r => !r.cursor).every(r => r.rowOp < 0.6) && h.rows.find(r => r.id === p.id).rowOp > 0.99, `survol ${p.label} : la ligne est active, les 7 autres estompées`);
  }
  let h = await hover('soy_oil');
  ok(/178,4/.test(h.tip) && /21,2/.test(h.tip) && /22,0/.test(h.tip), 'info-bulle huile de soja : 178,4 · 21,2 · 22,0 (ce que la moyenne cache)', h.tip);
  await page.mouse.move(5, 5); await page.waitForTimeout(60); h = await snapshot(page);
  ok(h.tip === null && !h.hot && h.rows.every(r => r.rowOp > 0.99), 'sortie : info-bulle retirée, lignes à pleine opacité');
  // info-bulle du KPI : thé + sucre 2024
  const kp = await page.evaluate(sel => { const b = document.querySelector(sel + ' .h-kpi').getBoundingClientRect(); return [b.left + 40, b.top + 30]; }, R);
  await page.mouse.move(kp[0], kp[1]); await page.waitForTimeout(80); h = await snapshot(page);
  ok(h.tip && /7,3 %/.test(h.tip) && /thé \+ sucre = 351,8 M USD en 2024/.test(h.tip) && /21,4 \(thé\) \+ 330,4 \(sucre\)/.test(h.tip) && /3,2 % du PIB/.test(h.tip), 'survol du KPI : thé + sucre = 351,8 M USD (21,4 + 330,4), 3,2 % du PIB', h.tip);
  await page.mouse.move(5, 5);

  // clic = comparaison au sucre : « sucre contre blé » 2020–2025 (CSV), « depuis 2023 » = sucre devant exactement en 2023, 2024, 2025
  const click = async id => { const p = await rowPt(id); await page.mouse.click(p[0], p[1]); await page.mouse.move(5, 5); await page.waitForTimeout(450); return snapshot(page); };
  h = await click('wheat');
  ok(h.hasCmp && h.pop && h.pop.product === 'wheat' && h.pop.op > 0.99 && /^Sucre contre blé/.test(h.pop.text), 'clic sur le blé : popover « Sucre contre blé »', h.pop && h.pop.text.slice(0, 40));
  const wheatPairs = [2020, 2021, 2022, 2023, 2024, 2025].map(y => ({ year: y === 2025 ? '2025*' : String(y), sugar: annual('Sucre', y), other: annual('Blé', y), above: annual('Sucre', y) > annual('Blé', y) ? '1' : '0' }));
  ok(h.pop.pairs.length === 6 && h.pop.pairs.every((q, i) => q.year === wheatPairs[i].year && near(q.sugar, wheatPairs[i].sugar, 0.002) && near(q.other, wheatPairs[i].other, 0.002) && q.above === wheatPairs[i].above), 'popover : 6 années 2020–2025* aux valeurs du CSV', h.pop.pairs);
  ok(h.pop.pairs.filter(q => q.above === '1').map(q => q.year).join() === '2023,2024,2025*', 'popover : le sucre est devant exactement en 2023, 2024 et 2025*');
  ok(/301,8 · 223,6/.test(h.pop.text) && /164,3 · 175,6/.test(h.pop.text) && /\* 2025 : provisoire/.test(h.pop.text), 'popover : 301,8 · 223,6 (2023), 164,3 · 175,6 (2020), note « 2025 : provisoire »', h.pop.text);
  ok(h.rows.filter(r => r.cmp).map(r => r.id).join() === 'sugar,wheat' && h.rows.filter(r => !r.cmp).every(r => near(r.rowOp, 0.35, 0.03)), 'comparaison : sucre et blé à pleine opacité, les autres à 35 %');
  ok(h.rows.find(r => r.id === 'wheat').hit.pressed === 'true' && h.rows.find(r => r.id === 'sugar').hit.pressed === 'true', 'aria-pressed sur les deux lignes comparées');
  ok(h.pop.box.x >= h.card.x && h.pop.box.r <= h.card.r - 10 && h.pop.box.y >= h.card.y && h.pop.box.b <= h.card.b - 20, 'popover : dans la carte');
  const clearOfBars = h.rows.slice(3).every(r => !(r.bar.box.r + 60 > h.pop.box.x && r.bar.box.y < h.pop.box.b && r.bar.box.b > h.pop.box.y));
  ok(clearOfBars, 'popover : ne recouvre aucune barre ni étiquette des lignes 4 à 8');
  h = await click('wheat');
  ok(!h.hasCmp && h.pop === null, 'second clic sur le blé : fermeture');
  h = await click('sugar');
  ok(h.pop && h.pop.product === 'wheat', 'clic sur le sucre : « sucre contre blé »');
  h = await click('tea');
  ok(h.pop && h.pop.product === 'tea' && /^Sucre contre thé/.test(h.pop.text) && h.pop.pairs.length === 3 && h.pop.pairs.map(q => q.year).join() === '2023,2024,2025*', 'clic sur le thé : « Sucre contre thé » sur 2023–2025*', h.pop && h.pop.text.slice(0, 40));
  ok(h.pop.pairs.every((q, i) => near(q.sugar, annual('Sucre', 2023 + i), 0.002) && near(q.other, annual('Thé', 2023 + i), 0.002)), 'thé : valeurs annuelles du CSV');
  ok(h.pop.ratio === '× 13,3' && near(h.pop.ratioVal, 292 / 22, 0.001), 'thé : rapport des moyennes tracées 292 / 22 = × 13,3', h.pop.ratio);
  ok(h.rows.filter(r => r.cmp).map(r => r.id).join() === 'sugar,tea', 'comparaison sucre / thé : lignes actives');
  // fermer : clic dans le vide, Échap
  const emptyPt = await page.evaluate(sel => { const g = document.querySelector(sel + ' .grid line').getBoundingClientRect(); return [g.left + 3, g.top + 3]; }, R);
  await page.mouse.click(emptyPt[0], emptyPt[1]); await page.mouse.move(5, 5); await page.waitForTimeout(400); h = await snapshot(page);
  ok(!h.hasCmp && h.pop === null, 'clic dans le vide : fermeture');
  h = await click('rice'); ok(h.pop && h.pop.product === 'rice', 'clic sur le riz : « Sucre contre riz »');
  await deck.go(page, 'poids', 1); h = await snapshot(page);
  ok(h.pop && h.pop.product === 'rice', 'étape 1 : la comparaison reste ouverte');
  await deck.go(page, 'poids', 0); h = await snapshot(page);
  ok(!h.hasCmp && h.pop === null, 'retour à l\'étape 0 : comparaison fermée (le sucre n\'est plus là)');
  const p0 = await rowPt('wheat'); await page.mouse.click(p0[0], p0[1]); await page.mouse.move(5, 5); await page.waitForTimeout(300); h = await snapshot(page);
  ok(!h.hasCmp && h.pop === null, 'étape 0 : clic sur le blé sans effet (pas de comparaison sans le sucre)');
  const sugarPe = await snapshot(page);
  ok(sugarPe.rows[0].hit.pe === 'none' && sugarPe.rows[0].hit.tab === '-1' && sugarPe.rows[1].hit.tab === '0', 'étape 0 : la ligne du sucre n\'est ni survolable ni tabulable');

  /* ═══ C. Clavier ═════════════════════════════════════════════════════════════════════════════════════════════════ */
  console.log('C. clavier');
  await deck.go(page, 'poids', 2);
  await page.evaluate(sel => { if (document.activeElement) document.activeElement.blur(); document.querySelector(sel + ' .po-hit[data-product="sugar"]').focus(); }, R);
  let k = await snapshot(page);
  ok(k.tip && /^Sucre — 292 M USD/.test(k.tip), 'focus sur la ligne du sucre : info-bulle', k.tip && k.tip.slice(0, 30));
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); k = await snapshot(page);
  ok(/^Huile de palme — 192/.test(k.tip) && (await deck.state(page)).id === 'poids' && (await deck.state(page)).step === 2, 'ArrowDown ×2 : Huile de palme, la présentation ne bouge pas', k.tip && k.tip.slice(0, 30));
  await page.keyboard.press('End'); k = await snapshot(page);
  ok(/^Huile de tournesol — 7/.test(k.tip), 'Fin : Huile de tournesol');
  await page.keyboard.press('Home'); await page.keyboard.press('Enter'); await page.waitForTimeout(400); k = await snapshot(page);
  ok(k.pop && k.pop.product === 'wheat', 'Début puis Entrée sur le sucre : comparaison sucre contre blé');
  await page.keyboard.press('Escape'); await page.waitForTimeout(400); k = await snapshot(page);
  ok(!k.hasCmp && k.pop === null, 'Échap : comparaison fermée');
  await page.keyboard.press('ArrowUp'); await page.waitForTimeout(150);
  ok((await deck.state(page)).step === 1, 'ArrowUp sur la 1re ligne : la présentation recule d\'une étape (extrémité)');
  await page.evaluate(() => document.activeElement && document.activeElement.blur());

  /* ═══ D. predict ═════════════════════════════════════════════════════════════════════════════════════════════════ */
  console.log('D. predict');
  const pr = await page.evaluate(() => { const q = ATAY.engine.get('poids').def.predict; return q && { prompt: q.prompt, opts: q.options.map(o => ({ t: o.t, ok: !!o.ok, why: o.why })), after: q.after }; });
  ok(pr && /depuis quelle année le sucre coûte-t-il plus cher au pays que le blé/.test(norm(pr.prompt)), 'predict : question', pr && pr.prompt);
  ok(pr && pr.opts.length === 4 && pr.opts.filter(o => o.ok).length === 1 && pr.opts.find(o => o.ok).t === '2023', 'predict : 4 options, bonne réponse 2023', pr && pr.opts.map(o => o.t));
  ok(pr && pr.opts.every(o => o.why && o.why.length > 30) && /301,8 contre 223,6 M USD/.test(norm(pr.opts.find(o => o.ok).why)) && /175,6 contre 164,3/.test(norm(pr.opts.find(o => o.t === '2020').why)) && /292 contre 236/.test(norm(pr.after)), 'predict : explications factuelles (301,8 contre 223,6 ; 175,6 contre 164,3 ; 292 contre 236)');
  const errsA = deck.errors(page).slice();
  await browser.close();

  /* ═══ E. Aller-retour d'étapes ANIMÉ : états identiques (pixel) ═══════════════════════════════════════════════ */
  console.log('E. aller-retour animé 0→1→2→1→0→2→0');
  {
    const { browser: b2, page: p2 } = await deck.open({ query: 'speed=6' });
    await deck.go(p2, 'verre-3', 0);
    const clip = { x: 260, y: 250, width: 1650, height: 760 };
    const hideCss = `${R} .h-leaf, ${R} .h-block { visibility: hidden !important; } #chrome { display: none !important; }`;
    await p2.addStyleTag({ content: hideCss });
    await p2.mouse.move(5, 5);
    const goAnim = async s => { await p2.evaluate(s => ATAY.engine.go('poids', s, { animate: true }), s); await deck.settle(p2, 15000); await p2.waitForTimeout(250); return p2.screenshot({ clip }); };
    const first = {}, got = [];
    for (const s of [0, 1, 2, 1, 0, 2, 0]) got.push([s, await goAnim(s)]);
    got.forEach(([s, img], i) => { if (!(s in first)) first[s] = img; else { const d = pixelDiff(first[s], img); ok(d && d.share < 0.00002, `état ${s} identique après aller-retour (séquence, rang ${i})`, d); } });
    const { browser: b3, page: p3 } = await deck.open({ query: 'test=1' });
    await p3.addStyleTag({ content: hideCss });
    for (const s of [0, 1, 2]) { await deck.go(p3, 'poids', s); await p3.mouse.move(5, 5); const st = await p3.screenshot({ clip }); const d = pixelDiff(st, first[s]); ok(d && d.share < 0.0008, `étape ${s} animée = état statique ?test`, d); }
    await b3.close();
    await p2.evaluate(() => ATAY.engine.go('poids', 0, { animate: true }));
    await p2.waitForTimeout(400);
    await p2.evaluate(() => ATAY.engine.go('verre-3', 0, { animate: true }));
    await deck.settle(p2, 15000); await p2.waitForTimeout(300);
    ok(await p2.evaluate(() => ATAY.anim.busy()) === 0, 'aucune animation rAF résiduelle après sortie en plein film');
    ok(await p2.evaluate(sel => { const t = document.querySelector(sel + ' .atay-tip'); return !t || !t.classList.contains('is-on'); }, R), 'info-bulle masquée à la sortie');
    errsA.push(...deck.errors(p2));
    await b2.close();
  }

  /* ═══ F. Film d'entrée : les produits poussent du bas vers le haut, le sucre arrive à l'étape 1 ═════════════════ */
  console.log('F. film d\'entrée et étape 1');
  {
    const { browser: b4, page: p4 } = await deck.open({ query: 'speed=1' });
    await deck.go(p4, 'verre-3', 0); await p4.waitForTimeout(300);
    await p4.evaluate(() => ATAY.engine.go('poids', 0, { animate: true, transition: 'none' }));
    const first = {}; const t0 = Date.now(); let last = null;
    while (Date.now() - t0 < 4200) {
      last = await p4.evaluate(sel => Array.from(document.querySelectorAll(sel + ' .po-bar')).map(e => ({ id: e.dataset.product, w: e.getBoundingClientRect().width })), R);
      last.forEach(r => { if (r.w > 3 && first[r.id] === undefined) first[r.id] = Date.now() - t0; });
      await p4.waitForTimeout(60);
    }
    const order = Object.keys(first).sort((a, b) => first[a] - first[b]);
    ok(order.length === 7 && !order.includes('sugar'), 'film : 7 barres poussent (pas le sucre)', order);
    ok(order[0] === 'sunflower_oil' && order[6] === 'wheat' && order.join() === ['sunflower_oil', 'tea', 'rice', 'milk_powder', 'soy_oil', 'palm_oil', 'wheat'].join(), 'film : du bas vers le haut (tournesol d\'abord, blé en dernier)', order.map(o => o + ':' + first[o]));
    ok(last.find(r => r.id === 'sugar').w < 1, 'film : à l\'étape 0, la barre du sucre n\'existe pas');
    // étape 1 animée : la barre du sucre pousse de façon croissante, jusqu'à 292 ; le compteur de l'étiquette suit
    await p4.waitForTimeout(500);
    await p4.evaluate(() => ATAY.engine.go('poids', 1, { animate: true }));
    const ws = [], vs = [];
    for (let i = 0; i < 30; i++) { const r = await p4.evaluate(sel => ({ w: document.querySelector(sel + ' .po-bar[data-product="sugar"]').getBoundingClientRect().width, v: document.querySelector(sel + ' .po-val[data-label="292"]').textContent }), R); ws.push(r.w); vs.push(+r.v.replace(/\s/g, '')); await p4.waitForTimeout(60); }
    ok(ws[ws.length - 1] > ws[0] && ws.every((v, i) => i === 0 || v >= ws[i - 1] - 0.01) && new Set(ws.map(Math.round)).size > 8, 'étape 1 : la barre du sucre pousse progressivement', [ws[0], ws[ws.length - 1]]);
    ok(vs[vs.length - 1] === 292 && vs.every((v, i) => i === 0 || v >= vs[i - 1]), 'étape 1 : l\'étiquette compte jusqu\'à 292 (sans reculer)', vs.slice(-3));
    errsA.push(...deck.errors(p4));
    await b4.close();
  }

  /* ═══ G. ?print et prefers-reduced-motion : état final complet, sans mouvement ═══════════════════════════════════ */
  console.log('G. ?print et mouvement réduit');
  {
    const { browser: b5, page: p5 } = await deck.open({ query: 'print' });
    await p5.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 15000 });
    const pr5 = await snapshot(p5);
    ok(pr5.rows.every(r => r.inOp > 0.99 && r.bar.box.w > 3) && pr5.rows[0].val.text === '292' && pr5.kpi.text === '7,3 %' && pr5.panel.op > 0.99 && pr5.points.length === 3 && pr5.guide.op < 0.01 && pr5.card.x > pr5.panel.box.r && near(pr5.card.w / pr5.panel.box.w, 959 / 540, 0.01), '?print : 8 lignes, panneau à gauche de la carte (mise à l\'échelle d\'impression comprise), pas de filet');
    errsA.push(...deck.errors(p5));
    await b5.close();
    const { browser: b6, page: p6 } = await deck.open({ query: '', reducedMotion: true });
    await p6.evaluate(() => ATAY.engine.go('poids', 0, { animate: true })); await deck.settle(p6, 8000);
    const r0 = await snapshot(p6);
    ok(r0.rows.filter(r => r.inOp > 0.99).length === 7 && r0.rows[0].inOp < 0.01 && near(r0.card.x, 480, 1.5) && r0.panel.op < 0.01, 'reduced, étape 0 : 7 lignes posées d\'un coup, carte centrée, pas de panneau');
    await p6.evaluate(() => ATAY.engine.go('poids', 2, { animate: true })); await deck.settle(p6, 8000);
    const r2 = await snapshot(p6);
    ok(r2.rows.every(r => r.inOp > 0.99) && r2.panel.op > 0.99 && r2.kpi.text === '7,3 %' && near(r2.card.x, 853, 1.5), 'reduced, étape 2 : état final immédiat');
    const loops = await p6.evaluate(sel => document.querySelector(sel).getAnimations({ subtree: true }).filter(a => a.iterations === Infinity).length, R);
    ok(loops === 0, 'reduced : aucune boucle ambiante', loops);
    errsA.push(...deck.errors(p6));
    await b6.close();
  }

  /* ═══ H. 1280×720 et 2560×1440 : même mise en page ═══════════════════════════════════════════════════════════════ */
  console.log('H. échelles de fenêtre');
  {
    const o1 = await deck.open({ query: 'test=1' }); await deck.go(o1.page, 'poids', 'last'); await o1.page.mouse.move(5, 5);
    const ref = await o1.page.screenshot(); const sugarX = (await snapshot(o1.page)).rows[0].bar.box.r; await o1.browser.close();
    for (const [w, hh] of [[1280, 720], [2560, 1440]]) {
      const o = await deck.open({ query: 'test=1', w, h: hh });
      await deck.go(o.page, 'poids', 'last'); await o.page.mouse.move(2, 2);
      const sc = await o.page.evaluate(() => ATAY.engine.scale), img = await o.page.screenshot();
      const d = pixelDiff(ref, img);
      const rx = await o.page.evaluate(sel => document.querySelector(sel + ' .po-bar[data-product="sugar"]').getBoundingClientRect().right / ATAY.engine.scale, R);
      ok(near(sc, w / 1920, 0.001) && near(rx, sugarX, 2), `${w}×${hh} : échelle ${w / 1920} et barre du sucre au même endroit de la scène`, [sc, rx, sugarX]);
      ok(d && d.mean < (w < 1920 ? 3.5 : 2), `${w}×${hh} : rendu identique à 1920×1080 (écart moyen < ${w < 1920 ? 3.5 : 2}/255 ; le texte rééchantillonné compte)`, d);
      errsA.push(...deck.errors(o.page));
      await o.browser.close();
    }
  }

  ok(errsA.length === 0, 'console propre (aucune erreur, aucun avertissement, aucun 404)', errsA.slice(0, 4));
  finish();
}
main().catch(e => { console.error(e); process.exit(1); });
