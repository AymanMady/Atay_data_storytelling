/* Bibliothèque commune des vérifications des slides « extras B » (concentration, poids) — tools/qa/specs/*.check.js
   Fournit : compteur de tests (ok / bilan), comparaisons tolérantes, normalisation des espaces insécables, écart de pixels entre deux
   captures (Pillow du .venv du projet ; null si indisponible), couleurs au format « rgb(r, g, b) » de getComputedStyle. */
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const deck = require('../deck');

const PY = '/home/mady/Documents/cours/datastory-telling/project/.venv/bin/python';
const ROOT = path.resolve(deck.WEB, '..');           // racine du projet (data_prep/, figures/…)
let fails = 0, passes = 0;

function ok(cond, msg, extra) { if (cond) passes++; else { fails++; console.log('  ✗ ' + msg + (extra !== undefined ? ' — ' + JSON.stringify(extra) : '')); } }
const near = (a, b, tol) => Math.abs(a - b) <= tol;
const norm = s => String(s || '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const rgb = hex => { const n = parseInt(hex.slice(1), 16); return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`; };
const csv = file => {
  const lines = fs.readFileSync(path.join(ROOT, 'data_prep', file), 'utf8').trim().split('\n');
  const head = lines[0].split(',');
  return lines.slice(1).map(l => { const c = l.split(','), o = {}; head.forEach((h, i) => { o[h] = c[i]; }); return o; });
};

/** Écart entre deux captures PNG (Buffer) : { share (part de pixels différents), mean, max } ; null si Pillow est indisponible. */
function pixelDiff(a, b) {
  if (!fs.existsSync(PY)) return null;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atay-diff-'));
  fs.writeFileSync(path.join(dir, 'a.png'), a); fs.writeFileSync(path.join(dir, 'b.png'), b);
  const code = 'import sys,json\nfrom PIL import Image, ImageChops\nA=Image.open(sys.argv[1]).convert("RGB");B=Image.open(sys.argv[2]).convert("RGB")\n' +
    'if B.size!=A.size: B=B.resize(A.size, Image.LANCZOS)\nD=ImageChops.difference(A,B).convert("L")\nh=D.histogram();n=A.size[0]*A.size[1]\n' +
    'print(json.dumps({"share":(n-h[0])/n,"mean":sum(i*c for i,c in enumerate(h))/n,"max":max([i for i,c in enumerate(h) if c] or [0])}))';
  const r = spawnSync(PY, ['-I', '-c', code, path.join(dir, 'a.png'), path.join(dir, 'b.png')], { encoding: 'utf8' });
  try { fs.rmSync(path.join(dir, 'a.png')); fs.rmSync(path.join(dir, 'b.png')); fs.rmdirSync(dir); } catch (e) { /* ignoré */ }
  return r.status === 0 ? JSON.parse(r.stdout) : null;
}

/** Bilan final et code de sortie. */
function finish() {
  console.log(`\n${fails ? '✗ ' + fails + ' échec(s)' : '✓ tout passe'} — ${passes} vérifications réussies`);
  process.exit(fails ? 1 : 0);
}

module.exports = { deck, ok, near, norm, rgb, csv, pixelDiff, finish, ROOT, counts: () => ({ fails, passes }) };
