#!/usr/bin/env node
/*
  render_harvest.js — Rend les recettes HARVEST (tools/reference/harvest_recipes/hNN.html) à 1920 x 1080 avec Chrome système.

  Pour chaque recette :  out_harvest/hNN.png          texte d'ORIGINE du modèle (?orig=1) : comparable à ref-NN.png
                         out_harvest/hNN-neutral.png  texte neutre livré (ce que voit l'utilisateur de la recette)
                         + mesure des lignes de texte (harvest_measure.json) pour la calibration LibreOffice.
  --lo : ajoute harvest_lo.css (+ harvest_lo_text.css s'il existe) : rendu qui reproduit les défauts de LibreOffice -> out_harvest_lo/

  Usage : node tools/convert/render_harvest.js [--lo] [--only h23,h24]
*/
'use strict';
const fs = require('fs');
const path = require('path');
const HERE = __dirname;
const WEB = path.resolve(HERE, '..', '..');
const { chromium } = require(path.join(WEB, 'tools', 'qa', 'node_modules', 'playwright-core'));
const args = process.argv.slice(2);
const lo = args.includes('--lo');
const oi = args.indexOf('--only');
const only = new Set(oi >= 0 ? args[oi + 1].split(',') : []);
const outDir = path.join(HERE, lo ? 'out_harvest_lo' : 'out_harvest');

(async () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(HERE, 'harvest_manifest.json'), 'utf8'));
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch({ headless: true, executablePath: '/usr/bin/google-chrome' });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const problems = [];
  page.on('console', (m) => { if (m.type() === 'error') problems.push('console: ' + m.text()); });
  page.on('pageerror', (e) => problems.push('pageerror: ' + e.message));
  page.on('requestfailed', (r) => problems.push('requête échouée: ' + r.url()));
  page.on('response', (r) => { if (r.status() >= 400) problems.push('HTTP ' + r.status() + ': ' + r.url()); });
  const measures = {};
  for (const m of manifest) {
    if (only.size && !only.has(m.sid)) continue;
    for (const orig of [true, false]) {
      if (lo && !orig) continue;
      const url = 'file://' + path.join(WEB, 'tools', 'reference', 'harvest_recipes', m.file) + '?raw=1' + (orig ? '&orig=1' : '');
      await page.goto(url);
      await page.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 20000 });
      if (lo) {
        for (const f of ['harvest_lo.css', 'harvest_lo_text.css']) {
          const p = path.join(HERE, f);
          if (fs.existsSync(p)) await page.addStyleTag({ content: fs.readFileSync(p, 'utf8') });
        }
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      }
      await page.screenshot({ path: path.join(outDir, m.sid + (orig ? '' : '-neutral') + '.png'), clip: { x: 0, y: 0, width: 1920, height: 1080 } });
      if (orig && !lo) {
        measures[m.sid] = await page.evaluate(() => {
          const res = [];
          document.querySelectorAll('.slide .tx').forEach((el) => {
            const lines = [];
            el.querySelectorAll('p').forEach((p) => {
              const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
              let n;
              while ((n = w.nextNode())) {
                const t = n.textContent; let cur = null;
                for (let i = 0; i < t.length; i++) {
                  const rg = document.createRange(); rg.setStart(n, i); rg.setEnd(n, i + 1);
                  const cr = rg.getClientRects(); if (!cr.length) continue;
                  const b = cr[0]; if (b.width === 0 && t[i] === ' ') continue;
                  if (!cur || Math.abs(b.top - cur.y) > b.height * 0.5) { cur = { x: b.left, y: b.top, w: b.width, h: b.height }; lines.push(cur); }
                  else cur.w = Math.max(cur.x + cur.w, b.right) - cur.x;
                }
              }
            });
            const r = el.getBoundingClientRect();
            res.push({ name: [...el.classList].filter((c) => !c.startsWith('ts-') && c !== 'tx' && c !== 'title' && c !== 'body').pop(), box: { x: r.left, y: r.top, w: r.width, h: r.height }, lines });
          });
          return res;
        });
      }
    }
  }
  await browser.close();
  if (!lo) fs.writeFileSync(path.join(HERE, 'harvest_measure.json'), JSON.stringify(measures, null, 1));
  console.log(`rendus dans ${path.relative(process.cwd(), outDir)}`);
  console.log(problems.length ? 'PROBLÈMES :\n  ' + [...new Set(problems)].join('\n  ') : 'aucune erreur console, aucun 404');
})().catch((e) => { console.error(e); process.exit(1); });
