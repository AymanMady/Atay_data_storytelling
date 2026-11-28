/* Bibliothèque commune des tests des slides de clôture « sources » et « merci » (groupe cloture-B) : petit lanceur de tests, outils de capture
   et de comparaison. Chrome système + Playwright (voir tools/qa/README.md). Chargée par sources.check.js et merci.check.js :
   require('./_clotureB-lib'). (Ne pas confondre avec _cloture-lib.js, qui appartient aux slides synthèse et conclusion.) */
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const deck = require('../deck');

const PY = '/home/mady/Documents/cours/datastory-telling/project/.venv/bin/python';
const RACINE = path.resolve(deck.WEB, '..');

/** Lanceur : test(nom, ok, détail) affiche ✓ / ✗ ; summary() sort avec le code 1 si un test a échoué. */
function runner(title) {
  const results = [];
  const test = (name, ok, detail) => {
    results.push({ name, ok: !!ok, detail });
    console.log((ok ? '  ✓ ' : '  ✗ ') + name + (!ok && detail !== undefined ? '  → ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
  };
  const near = (a, b, tol = 1) => Math.abs(a - b) <= tol;
  const section = s => console.log('\n' + s);
  function summary() {
    const bad = results.filter(r => !r.ok);
    console.log(`\n${title} : ${results.length - bad.length}/${results.length} tests réussis` + (bad.length ? ' — ÉCHECS : ' + bad.map(b => b.name).join(' | ') : ''));
    process.exit(bad.length ? 1 : 0);
  }
  return { test, near, section, summary, results };
}

/** Écart moyen (0–255) entre deux captures (tools/qa/diff.py). */
function meanDiff(a, b) {
  const r = spawnSync(PY, ['-W', 'ignore', path.join(deck.WEB, 'tools', 'qa', 'diff.py'), a, b], { encoding: 'utf8' });
  const m = /écart moyen : ([\d.]+)/.exec(r.stdout || '');
  return m ? parseFloat(m[1]) : NaN;
}

/** Écart moyen entre deux images de tailles différentes (redimensionne la 2e en 1920×1080). */
function meanDiffScaled(a, b) {
  const code = 'import sys\nfrom PIL import Image, ImageChops\na=Image.open(sys.argv[1]).convert("RGB").resize((1920,1080),Image.LANCZOS)\nb=Image.open(sys.argv[2]).convert("RGB").resize((1920,1080),Image.LANCZOS)\nd=ImageChops.difference(a,b).convert("L")\nprint(sum(i*c for i,c in enumerate(d.histogram()))/(1920*1080))';
  const r = spawnSync(PY, ['-I', '-c', code, a, b], { encoding: 'utf8' });
  return parseFloat((r.stdout || '').trim());
}

/** Lit le tableau de livrables/ATAY_sources.md indépendamment du script de données : [{source, lien, years, indicators, consult}]. */
function readSourcesMd() {
  const lines = fs.readFileSync(path.join(RACINE, 'livrables', 'ATAY_sources.md'), 'utf8').split('\n').filter(l => l.startsWith('|')).slice(2);
  return lines.map(l => {
    const c = l.trim().replace(/^\||\|$/g, '').split('|').map(x => x.trim());
    return { source: c[0], lien: c[1], years: c[2], indicators: c[3], consult: c[4] };
  });
}

/** Dossier de sortie des captures. */
function outDir(name) {
  const d = path.join(deck.WEB, 'tools', 'qa', 'out', name);
  fs.mkdirSync(d, { recursive: true });
  return d;
}

module.exports = { deck, runner, meanDiff, meanDiffScaled, readSourcesMd, outDir, PY, RACINE };
