#!/usr/bin/env node
/* Vérification de la slide « fournisseurs » (carte des flux) — node tools/qa/specs/fournisseurs.check.js
   Relit le DOM (?test, 1920×1080) et compare aux valeurs de tools/reference/chart_specs/fournisseurs.md (§4, §10) :
   textes exacts, 9 flux (valeur, part, épaisseur, couleur), points, positions sur la scène Canva, étapes, aller-retour,
   info-bulles, mise en évidence, légende cliquable, zoom, clavier, predict, console propre. Code de sortie ≠ 0 si un test échoue. */
const path = require('path');
const deck = require('../deck');

const NB = ' ', NN = ' ';
let fails = 0, passes = 0;
function ok(cond, msg, extra) { if (cond) passes++; else { fails++; console.log('  ✗ ' + msg + (extra !== undefined ? ' — ' + JSON.stringify(extra) : '')); } }
const near = (a, b, tol) => Math.abs(a - b) <= tol;

// Valeurs attendues (spec §3 et §10)
const FLOWS = [
  { iso: 'BRA', product: 'sugar', value: 1040.830, share: 69.26, width: 9.80, step: 1 },
  { iso: 'GTM', product: 'sugar', value: 185.116, share: 12.32, width: 2.40, step: 2 },
  { iso: 'CHN', product: 'tea', value: 130.534, share: 98.07, width: 1.93, step: 0 },
  { iso: 'DZA', product: 'sugar', value: 125.186, share: 8.33, width: 1.88, step: 2 },
  { iso: 'IND', product: 'sugar', value: 42.915, share: 2.86, width: 1.17, step: 2 },
  { iso: 'FRA', product: 'sugar', value: 34.609, share: 2.30, width: 1.10, step: 2 },
  { iso: 'ARE', product: 'sugar', value: 32.949, share: 2.19, width: 1.09, step: 2 },
  { iso: 'NIC', product: 'sugar', value: 11.809, share: 0.79, width: 0.90, step: 2 },
  { iso: 'POL', product: 'sugar', value: 11.643, share: 0.77, width: 0.90, step: 2 }
];
const LABELS = {
  BRA: ['Brésil — sucre', '1' + NN + '041 M USD · 69' + NB + '%'], GTM: ['Guatemala — sucre', '185 M USD · 12' + NB + '%'],
  CHN: ['Chine — thé', '131 M USD · 98' + NB + '%'], DZA: ['Algérie 8' + NB + '%'], IND: ['Inde 3' + NB + '%'],
  FRA: ['France 2' + NB + '%'], ARE: ['É.A.U. 2' + NB + '%'], POL: ['Pologne 1' + NB + '%']
};
const ORIGINS = { BRA: [722, 670], GTM: [542, 508], CHN: [1391, 405], DZA: [963, 431], IND: [1300, 469], FRA: [959, 333], ARE: [1189, 457], NIC: [564, 524], POL: [1022, 306] };
const R = '#slide-fournisseurs';
/** Écart entre deux captures PNG (part de pixels différents, écart maximal) via Python + Pillow ; null si indisponible. */
function pixelDiff(a, b) {
  const { spawnSync } = require('child_process'), fs = require('fs'), os = require('os');
  const py = '/home/mady/Documents/cours/datastory-telling/project/.venv/bin/python';
  if (!fs.existsSync(py)) return null;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atay-diff-'));
  fs.writeFileSync(path.join(dir, 'a.png'), a); fs.writeFileSync(path.join(dir, 'b.png'), b);
  const code = 'import sys,json\nfrom PIL import Image, ImageChops\nA=Image.open(sys.argv[1]).convert("RGB");B=Image.open(sys.argv[2]).convert("RGB")\nD=ImageChops.difference(A,B).convert("L")\nh=D.histogram();n=A.size[0]*A.size[1]\nprint(json.dumps({"share":(n-h[0])/n,"max":max([i for i,c in enumerate(h) if c] or [0])}))';
  const r = spawnSync(py, ['-I', '-c', code, path.join(dir, 'a.png'), path.join(dir, 'b.png')], { encoding: 'utf8' });
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) { /* ignoré */ }
  return r.status === 0 ? JSON.parse(r.stdout) : null;
}

async function visibleFlows(page) { return page.evaluate(sel => Array.from(document.querySelectorAll(sel + ' .fx-flow[data-on="1"]')).map(g => g.dataset.iso3).sort(), R); }
const expectAt = s => FLOWS.filter(f => f.step <= s).map(f => f.iso).sort();
/** Point d'un arc en coordonnées de la fenêtre (échelle 1 : = coordonnées de scène). */
async function arcPoint(page, iso, frac) {
  return page.evaluate(([sel, iso, frac]) => {
    const el = document.querySelector(sel + ' .flow-line[data-iso3="' + iso + '"]'), p = el.getPointAtLength(el.getTotalLength() * frac), m = el.getScreenCTM();
    return { x: m.a * p.x + m.c * p.y + m.e, y: m.b * p.x + m.d * p.y + m.f };
  }, [R, iso, frac]);
}
const tipText = page => page.evaluate(sel => { const t = document.querySelector(sel + ' .atay-tip'); return t && t.classList.contains('is-on') ? t.textContent.replace(/[ \t\r\n]+/g, ' ') : null; }, R);   // \s avalerait les espaces insécables : on ne normalise que l'ASCII

(async () => {
  const { browser, page } = await deck.open({ query: 'test=1' });
  await deck.go(page, 'fournisseurs', 2);

  /* ── 1. Titre, textes, marques (état final = figure) ── */
  console.log('1. Textes et marques');
  const title = await page.evaluate(sel => document.querySelector(sel + ' .duo-title').textContent.trim(), R);
  ok(title === 'Deux fournisseurs dominent : la Chine pour le thé, le Brésil pour le sucre', 'titre exact', title);
  const flows = await page.evaluate(sel => Array.from(document.querySelectorAll(sel + ' .flow-line')).map(p => ({
    iso: p.dataset.iso3, product: p.dataset.product, value: +p.dataset.value, share: +p.dataset.share, width: +p.dataset.width,
    sw: +p.getAttribute('stroke-width'), stroke: p.getAttribute('stroke').toLowerCase(), op: +p.getAttribute('stroke-opacity'), cap: p.getAttribute('stroke-linecap'),
    dash: p.getAttribute('stroke-dasharray')
  })), R);
  ok(flows.length === 9, '9 flux (path.flow-line)', flows.length);
  ok(flows.filter(f => f.product === 'tea').length === 1 && flows.filter(f => f.product === 'sugar').length === 8, '1 flux thé (CHN) et 8 flux sucre');
  FLOWS.forEach(e => {
    const f = flows.find(x => x.iso === e.iso);
    if (!f) return ok(false, 'flux ' + e.iso + ' présent');
    ok(f.product === e.product, e.iso + ' produit ' + e.product, f.product);
    ok(near(f.value, e.value, 0.0006), e.iso + ' valeur ' + e.value + ' M USD', f.value);
    ok(near(f.share, e.share, 0.006), e.iso + ' part ' + e.share + ' %', f.share);
    ok(near(f.width, e.width, 0.006) && near(f.sw, f.width, 1e-9), e.iso + ' épaisseur ' + e.width + ' pt (stroke-width = data-width à l\'étape finale)', [f.width, f.sw]);
    ok(f.stroke === (e.product === 'tea' ? '#086536' : '#6e963d'), e.iso + ' couleur du flux', f.stroke);
    ok(f.op === 0.85 && f.cap === 'round' && !f.dash, e.iso + ' opacité 0,85, bouts ronds, sans pointillé résiduel', [f.op, f.cap, f.dash]);
  });
  const dots = await page.evaluate(sel => Array.from(document.querySelectorAll(sel + ' .origin-dot')).map(c => {
    const b = c.getBoundingClientRect();
    return { iso: c.dataset.iso3, x: b.x + b.width / 2, y: b.y + b.height / 2, r: +c.getAttribute('r'), sw: +c.getAttribute('stroke-width'), fill: c.getAttribute('fill').toLowerCase(), op: +c.getAttribute('opacity') };
  }), R);
  ok(dots.length === 9, '9 points d\'origine', dots.length);
  dots.forEach(d => {
    const o = ORIGINS[d.iso];
    ok(near(d.x, o[0], 3) && near(d.y, o[1], 3), 'point ' + d.iso + ' à (' + o + ') ± 3 px', [Math.round(d.x), Math.round(d.y)]);
    ok(d.r === 2.5 && d.sw === 1 && d.op === 1, 'point ' + d.iso + ' : rayon plein 2,5 + contour 1 (r visible 3 pt), opaque', d);
  });
  // étiquettes : lignes exactes, graisse, couleur, taille ≥ 22 px de scène
  const labels = await page.evaluate(sel => {
    const k = document.querySelector(sel + ' svg').getScreenCTM().a;
    return Array.from(document.querySelectorAll(sel + ' .fx-label')).map(g => {
      const t = g.querySelector('text');
      return t ? { iso: g.dataset.iso3, lines: Array.from(t.querySelectorAll('tspan')).map(s => s.textContent), weight: t.getAttribute('font-weight'), fill: t.getAttribute('fill').toLowerCase(), px: +t.getAttribute('font-size') * k } : { iso: g.dataset.iso3, none: true };
    });
  }, R);
  Object.keys(LABELS).forEach(iso => {
    const l = labels.find(x => x.iso === iso);
    ok(l && !l.none && JSON.stringify(l.lines) === JSON.stringify(LABELS[iso]), 'étiquette ' + iso + ' exacte', l && l.lines);
    if (l && !l.none) {
      ok(l.px >= 22, 'étiquette ' + iso + ' ≥ 22 px de scène', l.px);
      ok(l.fill === (iso === 'CHN' ? '#086536' : '#171717'), 'étiquette ' + iso + ' couleur (seule la Chine est vert foncé)', l.fill);
      ok((l.weight === '700') === (LABELS[iso].length === 2), 'étiquette ' + iso + ' : gras seulement pour les 3 détaillées', l.weight);
    }
  });
  ok(labels.filter(l => !l.none).length === 8, '8 étiquettes de flux (aucune pour le Nicaragua)', labels.filter(l => !l.none).length);
  const mrt = await page.evaluate(sel => {
    const t = document.querySelector(sel + ' .mrt-label text'), k = document.querySelector(sel + ' svg').getScreenCTM().a, p = document.querySelector(sel + ' .mrt');
    return { text: t.textContent, fill: t.getAttribute('fill').toLowerCase(), weight: t.getAttribute('font-weight'), px: +t.getAttribute('font-size') * k, mfill: p.getAttribute('fill').toLowerCase() };
  }, R);
  ok(mrt.text === 'Mauritanie' && mrt.fill === '#b9782d' && mrt.weight === '700' && mrt.px >= 22, 'étiquette « Mauritanie » orange, grasse', mrt);
  ok(mrt.mfill === '#b9782d', 'polygone Mauritanie orange #B9782D', mrt.mfill);
  const note = await page.evaluate(sel => ({ l1: document.querySelector(sel + ' .note-l1').textContent, l2: document.querySelector(sel + ' .note-l2').textContent,
    fill: document.querySelector(sel + ' .note-l1').getAttribute('fill').toLowerCase(), r1: document.querySelector(sel + ' .note-l1').getBoundingClientRect().right,
    px: +document.querySelector(sel + ' .note-l1').getAttribute('font-size') * document.querySelector(sel + ' svg').getScreenCTM().a }), R);
  ok(note.l1 === 'Épaisseur du trait proportionnelle à la valeur importée 2020–2025 (fournisseurs > 10 M USD)', 'note, ligne 1', note.l1);
  ok(note.l2 === 'vert foncé = thé · vert olive = sucre', 'note, ligne 2', note.l2);
  ok(note.fill === '#5e5b52' && note.px >= 22, 'note grise #5E5B52, ≥ 22 px', [note.fill, note.px]);
  ok(note.r1 <= 1693 + 3, 'la note ne dépasse pas le cadre de la carte (x ≤ 1 693)', note.r1);
  // fond de carte : couleurs, cadre cartographique
  const base = await page.evaluate(sel => {
    const land = document.querySelector(sel + ' .land'), c = document.querySelector(sel + ' .country'), clip = document.querySelector('#fournisseurs-clip rect'), svg = document.querySelector(sel + ' svg'), m = svg.getScreenCTM();
    const x = +clip.getAttribute('x'), y = +clip.getAttribute('y'), w = +clip.getAttribute('width'), h = +clip.getAttribute('height');
    return { land: land.getAttribute('fill').toLowerCase(), outline: land.getAttribute('stroke').toLowerCase(), sage: c.getAttribute('fill').toLowerCase(),
      frame: [m.a * x + m.e, m.d * y + m.f, m.a * (x + w) + m.e, m.d * (y + h) + m.f], features: land.getAttribute('d').split('M').length - 1, aria: svg.getAttribute('aria-label') };
  }, R);
  ok(base.land === '#dedacb' && base.outline === '#f4f2e8' && base.sage === '#afc49a', 'terres #DEDACB, contours #F4F2E8, pays sauge #AFC49A', base);
  ok(near(base.frame[0], 365, 2) && near(base.frame[1], 272, 2) && near(base.frame[2], 1693, 2) && near(base.frame[3], 823, 2), 'cadre cartographique x 365→1 693, y 272→823 (± 2 px)', base.frame.map(Math.round));
  ok(base.features > 100, 'fond de carte tracé (d3.geoPath)', base.features);
  ok(/Chine/.test(base.aria) && /Brésil/.test(base.aria), 'aria-label de la carte (texte alternatif complet)');
  const arrival = await page.evaluate(sel => { const r = document.querySelector(sel + ' .mrt-ring').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, R);
  ok(near(arrival.x, 903, 3) && near(arrival.y, 479, 3), 'point d\'arrivée (Mauritanie) à (903 ; 479) ± 3 px', arrival);
  const minPx = await page.evaluate(sel => { const k = document.querySelector(sel + ' svg').getScreenCTM().a; return Math.min.apply(null, Array.from(document.querySelectorAll(sel + ' svg text')).map(t => +t.getAttribute('font-size') * k)); }, R);
  ok(minPx >= 22, 'tout le texte du graphique ≥ 22 px de scène', minPx);

  /* ── 2. Étapes et aller-retour ── */
  console.log('2. Étapes (0 : thé · 1 : + Brésil · 2 : + autres) et aller-retour');
  const clip = { x: 250, y: 240, width: 1500, height: 620 };
  const snaps = {};
  for (const s of [0, 1, 2, 1, 0, 2, 0, 1, 2, 0]) {
    await deck.go(page, 'fournisseurs', s);
    const got = await visibleFlows(page), exp = expectAt(s);
    ok(JSON.stringify(got) === JSON.stringify(exp), 'étape ' + s + ' : flux visibles = ' + exp.join(','), got);
    const dashes = await page.evaluate(sel => Array.from(document.querySelectorAll(sel + ' .fx-flow[data-on="1"] .flow-line')).filter(p => p.getAttribute('stroke-dasharray')).length, R);
    ok(dashes === 0, 'étape ' + s + ' : aucun tracé à moitié dessiné', dashes);
    const dom = await page.evaluate(sel => document.querySelector(sel + ' .fmap').outerHTML, R);
    const shot = await page.screenshot({ clip });
    if (snaps[s]) {
      ok(snaps[s].dom === dom, 'étape ' + s + ' : DOM identique à la première fois (aller-retour parfait)');
      const d = pixelDiff(snaps[s].shot, shot);
      if (d !== null) ok(d.share < 0.0005 && d.max <= 24, 'étape ' + s + ' : image identique à la première fois (≤ 0,05 % de pixels, écart ≤ 24/765 : anticrénelage)', d);
    } else snaps[s] = { dom, shot };
  }
  await deck.go(page, 'fournisseurs', 2);
  ok(JSON.stringify(await visibleFlows(page)) === JSON.stringify(expectAt(2)), 'dernière étape = figure complète');
  // hash et retour par la gauche : la slide apparaît dans son dernier état
  await page.evaluate(() => ATAY.engine.go('verre-2', 0, { animate: false })); await deck.settle(page);
  await page.evaluate(() => ATAY.engine.next({ animate: false })); await deck.settle(page);
  await page.evaluate(() => ATAY.engine.go('concentration', 0, { animate: false })).catch(() => {}); await deck.settle(page);
  await page.evaluate(() => ATAY.engine.prev({ animate: false })); await deck.settle(page);
  const st = await deck.state(page);
  ok(st.id === 'fournisseurs' && st.step === 2, 'retour par la gauche : dernier état', st);
  ok(JSON.stringify(await visibleFlows(page)) === JSON.stringify(expectAt(2)), 'retour par la gauche : 9 flux visibles');

  /* ── 3. Info-bulles et mise en évidence ── */
  console.log('3. Interactions');
  await deck.go(page, 'fournisseurs', 2);
  const hover = async (iso, frac) => { const p = await arcPoint(page, iso, frac); await page.mouse.move(p.x, p.y); await page.waitForTimeout(80); return p; };
  await hover('BRA', 0.5);
  let tip = await tipText(page);
  ok(tip && /Brésil — sucre/.test(tip) && tip.includes('1' + NN + '040,8') && tip.includes('69,3') && /1er fournisseur de sucre/.test(tip) && /2024\*?\s*303,6/.test(tip), 'info-bulle du Brésil (valeur cumulée, part, rang, années)', tip);
  const hl = await page.evaluate(sel => ({ focus: Array.from(document.querySelectorAll(sel + ' .fx.is-focus')).map(g => g.dataset.iso3), has: document.querySelector(sel + ' svg').classList.contains('has-focus'),
    dimmed: +getComputedStyle(document.querySelector(sel + ' .fx-flow[data-iso3="CHN"]')).opacity, kept: +getComputedStyle(document.querySelector(sel + ' .fx-flow[data-iso3="BRA"]')).opacity }), R);
  ok(hl.has && hl.focus.length >= 4 && hl.focus.every(i => i === 'BRA') && near(hl.dimmed, 0.22, 0.01) && hl.kept === 1, 'survol du Brésil : Brésil net, le reste à 22 %', hl);
  const box = await page.evaluate(sel => { const t = document.querySelector(sel + ' .atay-tip').getBoundingClientRect(); return [t.left, t.top, t.right, t.bottom]; }, R);
  ok(box[0] >= 0 && box[1] >= 0 && box[2] <= 1920 && box[3] <= 1080, 'l\'info-bulle reste dans la scène', box.map(Math.round));
  await page.mouse.move(5, 5); await page.waitForTimeout(80);
  ok((await tipText(page)) === null, 'l\'info-bulle disparaît à la sortie');
  await hover('CHN', 0.5);
  tip = await tipText(page);
  ok(tip && tip.includes('98,1') && tip.includes('133,1') && tip.includes('1' + NN + '502,9') && /1er fournisseur de thé/.test(tip), 'info-bulle de la Chine (98,1 % ; thé 133,1 vs sucre 1 502,9 M USD)', tip);
  await hover('DZA', 0.5);
  tip = await tipText(page);
  ok(tip && tip.includes('8,3') && /3e fournisseur de sucre/.test(tip), 'info-bulle de l\'Algérie (8,3 %, 3e)', tip);
  // Mauritanie : totaux
  const mp = await page.evaluate(sel => {
    const el = document.querySelector(sel + ' .mrt-hit'), b = el.getBBox(), m = el.getScreenCTM();
    for (let i = 1; i < 20; i++) for (let j = 1; j < 20; j++) {
      const pt = new DOMPoint(b.x + b.width * i / 20, b.y + b.height * j / 20);
      if (el.isPointInFill(pt)) { const q = pt.matrixTransform(m); return { x: q.x, y: q.y }; }
    }
    return null;
  }, R);
  await page.mouse.move(mp.x, mp.y); await page.waitForTimeout(80);
  tip = await tipText(page);
  ok(tip && tip.includes('133,1') && tip.includes('1' + NN + '502,9') && /Mauritanie/.test(tip), 'info-bulle de la Mauritanie : totaux thé et sucre', tip);
  await page.mouse.move(5, 5); await page.waitForTimeout(60);

  // légende cliquable : « thé » / « sucre »
  const leg = await page.evaluate(sel => Array.from(document.querySelectorAll(sel + ' .legend-hit')).map(r => { const b = r.getBoundingClientRect(); return { prod: r.dataset.product, x: b.x + b.width / 2, y: b.y + b.height / 2 }; }), R);
  ok(leg.length === 2 && leg.map(l => l.prod).join() === 'tea,sugar', 'légende : deux zones cliquables (thé, sucre)', leg);
  const opac = (iso) => page.evaluate(([sel, iso]) => +getComputedStyle(document.querySelector(sel + ' .fx-flow[data-iso3="' + iso + '"]')).opacity, [R, iso]);
  await page.mouse.click(leg[0].x, leg[0].y); await page.waitForTimeout(60);
  ok(near(await opac('BRA'), 0.14, 0.01) && (await opac('CHN')) === 1, 'clic sur « thé » : le sucre passe à 14 %, le thé reste net');
  ok(await page.evaluate(sel => document.querySelector(sel + ' .legend-hit[data-product="tea"]').getAttribute('aria-pressed') === 'true', R), 'aria-pressed du bouton « thé »');
  await page.mouse.click(leg[1].x, leg[1].y); await page.waitForTimeout(60);
  ok(near(await opac('CHN'), 0.14, 0.01) && (await opac('BRA')) === 1, 'clic sur « sucre » : le thé passe à 14 %');
  await page.mouse.click(leg[1].x, leg[1].y); await page.waitForTimeout(60);
  ok(near(await opac('CHN'), 0.14, 0.01), 'tant que la souris est sur « sucre », l\'aperçu reste actif');
  await page.mouse.move(5, 5); await page.waitForTimeout(60);
  ok((await opac('CHN')) === 1 && (await opac('BRA')) === 1, 'second clic puis sortie : retour à tous les flux');

  // zoom doux sur un trajet, puis retour
  const vb = () => page.evaluate(sel => document.querySelector(sel + ' svg').getAttribute('viewBox').split(' ').map(Number), R);
  const full = await vb();
  const bp = await arcPoint(page, 'CHN', 0.5);
  await page.mouse.click(bp.x, bp.y); await page.waitForTimeout(100);
  const zoomed = await vb();
  const back = await page.evaluate(sel => ({ on: document.querySelector(sel + ' .zoom-back').classList.contains('is-on'), zoomedClass: document.querySelector(sel + ' .fmap').classList.contains('is-zoomed') }), R);
  ok(zoomed[2] < full[2] * 0.7 && back.on && back.zoomedClass, 'clic sur un arc : zoom sur le trajet + bouton de retour', { full, zoomed, back });
  const inView = await page.evaluate(([sel]) => { const l = document.querySelector(sel + ' .fx-label[data-iso3="CHN"] text').getBoundingClientRect(); return [l.left, l.top, l.right, l.bottom]; }, [R]);
  ok(inView[0] >= 293 && inView[2] <= 1700 && inView[1] >= 266 && inView[3] <= 829, 'zoom : l\'étiquette « Chine — thé » reste entière dans la carte, à sa taille', inView.map(Math.round));
  const zlab = await page.evaluate(sel => document.querySelector(sel + ' .fx-label[data-iso3="CHN"] text').getBoundingClientRect().height, R);
  ok(zlab < 90, 'zoom : étiquette à taille constante (contre-échelle)', zlab);
  await page.keyboard.press('Escape'); await page.waitForTimeout(100);
  const after = await vb();
  ok(JSON.stringify(after) === JSON.stringify(full), 'Échap : retour à la carte entière', after);
  ok((await deck.state(page)).id === 'fournisseurs', 'Échap pendant le zoom ne quitte pas la slide');
  // clavier : Tab → arc focalisé (info-bulle) → Entrée zoome → bouton de retour
  await page.evaluate(sel => document.querySelector(sel + ' .flow-hit[data-iso3], ' + sel + ' .fx-flow[data-iso3="BRA"] .flow-hit').focus(), R);
  await page.waitForTimeout(80);
  ok(/Brésil/.test((await tipText(page)) || ''), 'focus clavier sur un arc : info-bulle');
  await page.keyboard.press('Enter'); await page.waitForTimeout(100);
  ok((await vb())[2] < full[2] * 0.9, 'Entrée sur un arc : zoom');
  ok((await deck.state(page)).id === 'fournisseurs' && (await deck.state(page)).step === 2, 'Entrée sur un arc n\'avance pas la slide');
  await page.click(R + ' .zoom-back'); await page.waitForTimeout(100);
  ok(JSON.stringify(await vb()) === JSON.stringify(full), 'bouton « Carte entière » : retour');
  // un changement d'étape ramène la carte entière
  await page.mouse.click(bp.x, bp.y); await page.waitForTimeout(80);
  await deck.go(page, 'fournisseurs', 1);
  ok(JSON.stringify(await vb()) === JSON.stringify(full), 'changement d\'étape pendant un zoom : carte entière');

  /* ── 4. predict, moteur, console ── */
  console.log('4. predict et console');
  const pr = await page.evaluate(() => ATAY.engine.get('fournisseurs').def.predict);
  ok(pr && pr.prompt && pr.options.length >= 3 && pr.options.filter(o => o.ok).length === 1, 'predict : une question, une seule bonne réponse', pr && pr.options);
  ok(pr && pr.options.find(o => o.ok).t.replace(/&nbsp;/g, '\u00a0') === '98\u00a0%' && pr.options.every(o => o.why), 'predict : bonne réponse « 98 % », chaque option explique', pr && pr.options.map(o => o.t));
  const errs = deck.errors(page);
  ok(errs.length === 0, 'console propre (aucune erreur ni 404)', errs);
  const eng = await page.evaluate(() => ATAY.engine.errors.length);
  ok(eng === 0, 'aucune erreur interceptée par le moteur', eng);

  /* ── 5. Impression et mouvement réduit : état final complet, sans mouvement ── */
  console.log('5. ?print et prefers-reduced-motion');
  {
    const pr2 = await deck.open({ query: 'print' });
    await pr2.page.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 60000 });
    const r = await pr2.page.evaluate(sel => ({ vis: document.querySelectorAll(sel + ' .fx-flow[data-on="1"]').length, beads: document.querySelectorAll(sel + ' .bead').length,
      dash: document.querySelectorAll(sel + ' .flow-line[stroke-dasharray]').length, zoomed: document.querySelector(sel + ' .fmap').classList.contains('is-zoomed') }), R);
    ok(r.vis === 9 && r.beads === 0 && r.dash === 0 && !r.zoomed, '?print : 9 flux, aucune perle, aucun tracé partiel', r);
    ok(deck.errors(pr2.page).length === 0, '?print : console propre', deck.errors(pr2.page));
    await pr2.browser.close();
    const rm = await deck.open({ query: '', reducedMotion: true });
    await rm.page.evaluate(() => { ATAY.engine.go('verre-2', 0, { animate: false }); });
    await rm.page.waitForTimeout(300);
    await rm.page.evaluate(() => { ATAY.engine.go('fournisseurs', 0, { animate: true }); }); await rm.page.waitForTimeout(500);
    const r0 = await rm.page.evaluate(sel => ({ vis: Array.from(document.querySelectorAll(sel + ' .fx-flow[data-on="1"]')).map(g => g.dataset.iso3).join(), beads: document.querySelectorAll(sel + ' .bead').length,
      loops: document.getAnimations().filter(a => a.id === 'atay:loop' && a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest(sel)).length }), R);
    ok(r0.vis === 'CHN' && r0.beads === 0 && r0.loops === 0, 'mouvement réduit : route du thé immédiate, aucune boucle ambiante', r0);
    await rm.page.evaluate(() => { ATAY.engine.go('fournisseurs', 2, { animate: true }); }); await rm.page.waitForTimeout(300);
    ok((await visibleFlows(rm.page)).length === 9, 'mouvement réduit : étape 2 immédiate (9 flux)');
    ok(deck.errors(rm.page).length === 0, 'mouvement réduit : console propre', deck.errors(rm.page));
    await rm.browser.close();
  }

  await browser.close();
  console.log(fails ? `\n✗ fournisseurs : ${fails} échec(s), ${passes} test(s) réussis` : `\n✓ fournisseurs : ${passes} tests réussis`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
