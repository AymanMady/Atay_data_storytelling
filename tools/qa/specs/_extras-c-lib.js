/* Outils communs des vérifications « menages » et « sante » (tools/qa/specs/*.check.js) — ne s'exécute pas seul.
   Compteur de tests (ok / near), normalisation du texte, lecture de data_prep (JSON, CSV) indépendante de data/<id>.js,
   comparaison de captures (Pillow), ouverture du deck et petits relevés du DOM en coordonnées de scène. */
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const deck = require('../deck');

const PY = '/home/mady/Documents/cours/datastory-telling/project/.venv/bin/python';
const ROOT = path.resolve(deck.WEB, '..');

/** Compteur de résultats : t.ok(cond, message, détail) ; t.done() renvoie le code de sortie. */
function tester(name) {
  const t = { fails: 0, passes: 0 };
  t.ok = (cond, msg, extra) => { if (cond) t.passes++; else { t.fails++; console.log('  ✗ ' + msg + (extra !== undefined ? ' — ' + JSON.stringify(extra) : '')); } return !!cond; };
  t.near = (a, b, tol, msg) => t.ok(Math.abs(a - b) <= tol, msg, { obtenu: a, attendu: b, tolérance: tol });
  t.section = s => console.log('• ' + s);
  t.done = () => { console.log(`\n${name} : ${t.passes} contrôles réussis, ${t.fails} échec(s).`); return t.fails ? 1 : 0; };
  return t;
}
const norm = s => String(s || '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const readJson = rel => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
function readCsv(rel) {
  const lines = fs.readFileSync(path.join(ROOT, rel), 'utf8').trim().split('\n'), head = lines[0].split(',');
  return lines.slice(1).map(l => { const c = l.split(','), o = {}; head.forEach((h, i) => { o[h] = c[i]; }); return o; });
}
/** Nombre à la française (virgule), n décimales : fr(24.085, 1) → « 24,1 ». */
const fr = (x, d = 0) => (x < 0 ? '−' : '') + Math.abs(x).toFixed(d).replace('.', ',');
const rgb = hex => { const n = parseInt(hex.slice(1), 16); return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`; };

/** Écart entre deux captures PNG (Buffer) : part de pixels différents, écart moyen et maximal ; null si Pillow est indisponible. */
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

/** Centre (coordonnées de fenêtre) de l'élément qui correspond à `sel` dans la page. */
const center = (page, sel) => page.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height, l: b.left, t: b.top, r: b.right, b: b.bottom }; }, sel);
/** Relève l'info-bulle visible (texte normalisé et boîte) ; null si elle est masquée. */
const tip = page => page.evaluate(() => { const e = document.querySelector('.atay-tip.is-on'); if (!e) return null; const b = e.getBoundingClientRect(); return { text: String(e.textContent).replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim(), l: b.left, t: b.top, r: b.right, b: b.bottom }; });
/** Appuie sur Tab jusqu'à ce que l'élément actif corresponde à `sel` (clavier réel : :focus-visible est actif) ; faux si introuvable. */
async function tabTo(page, sel, max = 60) {
  for (let i = 0; i < max; i++) {
    await page.keyboard.press('Tab');
    if (await page.evaluate(s => !!document.activeElement && document.activeElement.matches(s), sel)) return true;
  }
  return false;
}

module.exports = { deck, tester, norm, readJson, readCsv, fr, rgb, pixelDiff, center, tip, tabTo, ROOT, PY, fs, path };
