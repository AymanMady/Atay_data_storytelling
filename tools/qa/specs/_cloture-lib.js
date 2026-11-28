/* Bibliothèque commune des vérifications des slides de clôture « synthese » et « conclusion » (tools/qa/specs/*.check.js).
   Fournit : un compteur de vérifications (ok), des utilitaires de texte (norm, fr, near), l'écart de pixels entre deux captures (pixelDiff,
   Pillow via le Python du projet), et les protocoles communs : aller-retour d'étapes ANIMÉ comparé pixel à pixel, ?print, mouvement réduit,
   échelles de fenêtre 1280×720 / 2560×1440, fuites d'animations. Aucun réseau ; chaque appel ouvre son propre Chrome (deck.open). */
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const deck = require('../deck');

const PY = '/home/mady/Documents/cours/datastory-telling/project/.venv/bin/python';
const ROOT = path.resolve(deck.WEB, '..');           // …/atay-datastory

/** Compteur de vérifications : t.ok(condition, message, détail?) ; t.done() renvoie le code de sortie. */
function tester() {
  const t = { fails: 0, passes: 0 };
  t.ok = (cond, msg, extra) => {
    if (cond) t.passes++; else { t.fails++; console.log('  ✗ ' + msg + (extra !== undefined ? ' — ' + JSON.stringify(extra) : '')); }
  };
  t.done = () => { console.log(`\n${t.fails ? '✗ ' + t.fails + ' échec(s)' : '✓ tout passe'} — ${t.passes} vérifications réussies`); return t.fails ? 1 : 0; };
  return t;
}

const near = (a, b, tol) => Math.abs(a - b) <= tol;
/** Texte comparable : espaces insécables (U+00A0, U+202F) → espace, espaces multiples réduites. */
const norm = s => String(s || '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
/** Nombre au format français (U+202F pour les milliers, virgule décimale) : mêmes règles que ATAY.kit.fr, écrites indépendamment. */
const fr = (x, d = 0) => {
  const [i, f] = Math.abs(x).toFixed(d).split('.');
  return (x < 0 ? '−' : '') + i.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + (f ? ',' + f : '');
};
const readJson = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'data_prep', f), 'utf8'));

/** Écart entre deux captures PNG (part de pixels différents, écart moyen, écart maximal) ; null si Pillow est indisponible. */
function pixelDiff(a, b) {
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

/** Style injecté pendant les comparaisons de pixels : l'interface (HUD) et le décor qui bouge en continu (boucles ambiantes) sont masqués. */
const hideAmbient = extra => ({ content: '#chrome { display: none !important; } ' + (extra || '') });

/** Aller-retour d'étapes ANIMÉ (speed 6) : 0→1→…→n→…→1→0→n→0, états identiques comparés pixel à pixel, puis chaque état animé = état statique ?test.
    o = { id, steps, clip, hide (CSS pour masquer le décor animé), tol } ; renvoie les erreurs console collectées. */
async function roundTrip(t, o) {
  const errs = [];
  const { browser, page } = await deck.open({ query: 'speed=6' });
  await deck.go(page, 'title', 0);
  await page.addStyleTag(hideAmbient(o.hide));
  await page.mouse.move(5, 5);
  const goAnim = async s => {
    await page.evaluate(([id, s]) => ATAY.engine.go(id, s, { animate: true, transition: 'none', quiz: false }), [o.id, s]);
    await deck.settle(page, 15000); await page.waitForTimeout(200);
    return page.screenshot({ clip: o.clip });
  };
  const up = Array.from({ length: o.steps + 1 }, (_, i) => i), down = up.slice(0, -1).reverse();
  const seq = [...up, ...down, o.steps, 0];
  const first = {}, label = seq.join('→');
  for (let i = 0; i < seq.length; i++) {
    const s = seq[i], img = await goAnim(s);
    if (!(s in first)) first[s] = img;
    else {
      // noise > 0 : photo plein cadre + voile en dégradé → quelques dizaines de pixels (écart ≤ 8/255) varient d'un tramage GPU à l'autre
      const d = pixelDiff(first[s], img);
      t.ok(d && (o.noise ? d.share <= o.noise && d.max <= 8 : d.share === 0), `état ${s} identique après aller-retour (${label}, rang ${i})`, d);
    }
  }
  // chaque état animé = l'état statique (?test) de la même étape
  const o2 = await deck.open({ query: 'test=1' });
  await o2.page.addStyleTag(hideAmbient(o.hide)); await o2.page.mouse.move(5, 5);
  for (let s = 0; s <= o.steps; s++) {
    await deck.go(o2.page, o.id, s);
    const st = await o2.page.screenshot({ clip: o.clip });
    const d = pixelDiff(st, first[s]);
    t.ok(d && d.share < (o.tol || 0.0005), `étape ${s} animée = état statique ?test`, d);
  }
  errs.push(...deck.errors(o2.page)); await o2.browser.close();
  // fuites : on quitte en plein mouvement ; à l'arrêt plus aucune animation rAF, aucune animation WAAPI finie résiduelle sur la slide
  await page.evaluate(id => ATAY.engine.go(id, 0, { animate: true, transition: 'none' }), o.id);
  await page.waitForTimeout(250);
  await page.evaluate(() => ATAY.engine.go('title', 0, { animate: true }));
  await deck.settle(page, 15000); await page.waitForTimeout(300);
  const busy = await page.evaluate(() => ATAY.anim.busy());
  t.ok(busy === 0, 'aucune animation rAF résiduelle après sortie en plein mouvement', busy);
  const tip = await page.evaluate(id => { const t = document.querySelector('#slide-' + id + ' .atay-tip'); return !t || !t.classList.contains('is-on'); }, o.id);
  t.ok(tip, 'info-bulle masquée à la sortie');
  errs.push(...deck.errors(page)); await browser.close();
  return errs;
}

/** 1280×720 et 2560×1440 : même mise en page (la scène est mise à l'échelle). ref = capture PNG 1920×1080 de l'état final (?test).
    sel = sélecteur CSS des éléments dont la boîte (en px de scène) doit être identique à 1920×1080 (±2 px) ;
    l'écart de pixels est plus tolérant à 1280×720 (rééchantillonnage du texte : les contours des lettres diffèrent, pas leur place). */
async function scales(t, id, ref, sel) {
  const errs = [];
  const boxes = {};
  for (const [w, h] of [[1920, 1080], [1280, 720], [2560, 1440]]) {
    const o = await deck.open({ query: 'test=1', w, h });
    await o.page.addStyleTag({ content: '#chrome { display: none !important; }' });
    await deck.go(o.page, id, 'last');
    const sc = await o.page.evaluate(() => ATAY.engine.scale);
    boxes[w] = await o.page.evaluate(s => Array.from(document.querySelectorAll(s)).map(e => { const b = e.getBoundingClientRect(), k = ATAY.engine.scale; return [b.left / k, b.top / k, b.width / k, b.height / k]; }), sel);
    if (w !== 1920) {
      const img = await o.page.screenshot();
      const d = L_pixelDiff(ref, img);
      t.ok(near(sc, w / 1920, 0.001), `${w}×${h} : échelle ${w / 1920}`, sc);
      t.ok(d && d.mean < (w < 1920 ? 5 : 2.5), `${w}×${h} : rendu identique à 1920×1080 (écart moyen < ${w < 1920 ? 5 : 2.5}/255)`, d);
    }
    errs.push(...deck.errors(o.page)); await o.browser.close();
  }
  for (const w of [1280, 2560]) {
    const bad = boxes[1920].filter((b, i) => !boxes[w][i] || b.some((v, j) => Math.abs(v - boxes[w][i][j]) > 2));
    t.ok(boxes[1920].length > 10 && bad.length === 0, `${w} : ${boxes[1920].length} boîtes d'éléments à la même place de la scène (±2 px)`, bad.slice(0, 2));
  }
  return errs;
}
const L_pixelDiff = pixelDiff;

module.exports = { fs, path, deck, ROOT, tester, near, norm, fr, readJson, pixelDiff, hideAmbient, roundTrip, scales };
