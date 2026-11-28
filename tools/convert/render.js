#!/usr/bin/env node
/*
  render.js — Rend chaque squelette de slide à 1920 x 1080 avec Chrome système (Playwright-core déjà installé
  dans tools/qa/node_modules), l'enregistre dans tools/convert/out/NN-<id>.png puis lance compare.py
  (écart moyen absolu / pixel contre tools/reference/slides/ref-NN.png, cartes de différences).

  Usage :
    node tools/convert/render.js [--only id,id] [--lo] [--no-compare]
      --only        ne rend que ces slides
      --lo          mode de diagnostic : applique lo_quirks.css + lo_text.css (défauts du rendu LibreOffice) -> out_lo/
      --no-compare  ne lance pas compare.py

  Les slides à étapes (the-importations) produisent une image par étape : NN-<id>.png (étape 0 = Canva 10)
  et NN-<id>-step1.png (étape 1 = Canva 11).
*/
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const HERE = __dirname;
const WEB = path.resolve(HERE, '..', '..');
const { chromium } = require(path.join(WEB, 'tools', 'qa', 'node_modules', 'playwright-core'));
const PY = process.env.ATAY_PYTHON || '/home/mady/Documents/cours/datastory-telling/project/.venv/bin/python';

const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const val = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : ''; };
const only = new Set((val('--only') || '').split(',').filter(Boolean));
const lo = flag('--lo');
const outDir = path.join(HERE, lo ? 'out_lo' : 'out');

(async () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(HERE, 'manifest.json'), 'utf8'));
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch({ headless: true, executablePath: '/usr/bin/google-chrome' });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const problems = [];
  page.on('console', (m) => { if (m.type() === 'error') problems.push(`console: ${m.text()}`); });
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  page.on('requestfailed', (r) => problems.push(`requête échouée: ${r.url()}`));
  page.on('response', (r) => { if (r.status() >= 400) problems.push(`HTTP ${r.status()}: ${r.url()}`); });

  let n = 0;
  for (const m of manifest) {
    if (only.size && !only.has(m.id)) continue;
    const states = m.steps ? Array.from({ length: m.steps + 1 }, (_, i) => i) : [null];
    for (const st of states) {
      const url = 'file://' + path.join(HERE, 'preview.html') + `?slide=${encodeURIComponent(m.id)}` +
        (st === null ? '' : `&step=${st}`) + (lo ? '&lo=1' : '');
      await page.goto(url);
      await page.waitForFunction(() => document.body.dataset.ready === '1' || document.body.dataset.ready === 'error', null, { timeout: 20000 });
      const errs = await page.evaluate(() => window.__errors || []);
      if (errs.length) problems.push(`${m.id}: ${errs.join(' | ')}`);
      const file = `${m.nn}-${m.id}${st ? '-step' + st : ''}.png`;
      await page.screenshot({ path: path.join(outDir, file), clip: { x: 0, y: 0, width: 1920, height: 1080 } });
      n++;
    }
  }
  await browser.close();
  console.log(`${n} captures dans ${path.relative(process.cwd(), outDir)}`);
  if (problems.length) {
    console.log('PROBLÈMES :\n  ' + [...new Set(problems)].join('\n  '));
  } else {
    console.log('aucune erreur console, aucun 404');
  }
  if (!flag('--no-compare')) {
    const r = spawnSync(PY, [path.join(HERE, 'compare.py')].concat(lo ? ['--lo'] : []).concat(only.size ? ['--only', [...only].join(',')] : []), { stdio: 'inherit' });
    process.exit(r.status || 0);
  }
})().catch((e) => { console.error(e); process.exit(1); });
