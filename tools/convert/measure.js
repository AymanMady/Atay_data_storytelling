#!/usr/bin/env node
/*
  measure.js — Mesure, dans Chrome, la géométrie réelle des textes (.tx) de chaque squelette de slide.

  Sortie : tools/convert/measure.json  =  { "<id>": [ { name, cls, text, box:{x,y,w,h}, lines:[{x,y,w,h,text}] }, … ] }
    * box   : rectangle de l'élément .tx (px de scène)
    * lines : une entrée par ligne visuelle (fusion des rectangles d'un Range par ordonnée)

  Sert à : (1) vérifier le NOMBRE DE LIGNES contre la boîte du PPTX (Canva écrit la hauteur de boîte après sa
  propre mise en page : hauteur ≈ lignes x interligne) ; (2) calibrer le décalage vertical du texte
  (calibrate.py) ; (3) détecter les débordements de boîte.

  Usage : node tools/convert/measure.js [--only id,id]
*/
'use strict';
const fs = require('fs');
const path = require('path');

const HERE = __dirname;
const WEB = path.resolve(HERE, '..', '..');
const { chromium } = require(path.join(WEB, 'tools', 'qa', 'node_modules', 'playwright-core'));

const args = process.argv.slice(2);
const val = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : ''; };
const only = new Set((val('--only') || '').split(',').filter(Boolean));

(async () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(HERE, 'manifest.json'), 'utf8'));
  const browser = await chromium.launch({ headless: true, executablePath: '/usr/bin/google-chrome' });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const out = {};
  for (const m of manifest) {
    if (only.size && !only.has(m.id)) continue;
    const url = 'file://' + path.join(HERE, 'preview.html') + `?slide=${encodeURIComponent(m.id)}`;
    await page.goto(url);
    await page.waitForFunction(() => document.body.dataset.ready === '1' || document.body.dataset.ready === 'error', null, { timeout: 20000 });
    out[m.id] = await page.evaluate(() => {
      const res = [];
      document.querySelectorAll('.slide .tx').forEach((el) => {
        const r = el.getBoundingClientRect();
        const lines = [];
        el.querySelectorAll('p').forEach((p) => {
          const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
          let n;
          while ((n = walker.nextNode())) {
            // un Range par caractère : on regroupe par ligne (ordonnée de la boîte du caractère)
            const t = n.textContent;
            let cur = null;
            for (let i = 0; i < t.length; i++) {
              const rg = document.createRange();
              rg.setStart(n, i); rg.setEnd(n, i + 1);
              const cr = rg.getClientRects();
              if (!cr.length) continue;
              const b = cr[0];
              if (b.width === 0 && t[i] === ' ') continue;
              if (!cur || Math.abs(b.top - cur.y) > b.height * 0.5) {
                cur = { x: b.left, y: b.top, w: b.width, h: b.height, text: t[i] };
                lines.push(cur);
              } else {
                cur.w = Math.max(cur.x + cur.w, b.right) - cur.x;
                cur.text += t[i];
              }
            }
          }
        });
        res.push({
          name: [...el.classList].filter((c) => !c.startsWith('ts-') && c !== 'tx').join(' '),
          cls: [...el.classList].filter((c) => c.startsWith('ts-')).join(' '),
          text: el.textContent,
          box: { x: r.left, y: r.top, w: r.width, h: r.height },
          lines,
        });
      });
      return res;
    });
  }
  await browser.close();
  fs.writeFileSync(path.join(HERE, 'measure.json'), JSON.stringify(out, null, 1));
  console.log('mesures écrites dans tools/convert/measure.json (' + Object.keys(out).length + ' slides)');
})().catch((e) => { console.error(e); process.exit(1); });
