#!/usr/bin/env node
/* Enregistre les images d'une courte démo animée (pour le GIF du README) → <dossier>/frame-NNNN.jpg + frames.json
   Usage : node tools/qa/readme-demo.js <dossier-frames> [--w 1280 --h 720]
   Puis  : python3 tools/qa/make-gif.py <dossier-frames> docs/demo.gif
   Principe : la présentation est ouverte avec ?speed=0.25 (animations 4× plus lentes) pour que chaque image capturée
   ne représente qu'un court instant ; make-gif.py remet ensuite les durées à l'échelle réelle. */
const fs = require('fs'), path = require('path'), deck = require('./deck');
const a = process.argv.slice(2);
const opt = (n, d) => { const i = a.indexOf('--' + n); return i >= 0 ? a[i + 1] : d; };
const outDir = path.resolve(a.find((x, i) => !x.startsWith('--') && !(a[i - 1] || '').startsWith('--')) || path.join(deck.WEB, 'tools', 'qa', 'out', 'demo'));
const W = +opt('w', 1280), H = +opt('h', 720), SPEED = 0.25;

/** Scénario : [slide, étape, durée nominale (ms) d'enregistrement après l'arrivée] */
const SCENARIO = [
  ['the-importations', 0, 3600],
  ['the-importations', 1, 2800],
  ['fournisseurs',     0, 3200],
  ['fournisseurs',     1, 2600],
  ['budgets',          0, 3200],
  ['budgets',          3, 2600]
];

(async () => {
  fs.rmSync(outDir, { recursive: true, force: true }); fs.mkdirSync(outDir, { recursive: true });
  const { browser, page } = await deck.open({ w: W, h: H, query: 'speed=' + SPEED });
  await deck.go(page, 'title', 0); await page.waitForTimeout(1500);
  // masque l'interface (HUD) pour ne montrer que les slides
  await page.addStyleTag({ content: '#chrome{display:none!important}' });
  const t0 = Date.now(), frames = []; let i = 0;
  const grab = async () => { const f = `frame-${String(i++).padStart(4, '0')}.jpg`; const t = Date.now() - t0; await page.screenshot({ path: path.join(outDir, f), type: 'jpeg', quality: 90 }); frames.push({ f, t }); };
  for (const [id, step, nominal] of SCENARIO) {
    page.evaluate(([x, s]) => ATAY.engine.go(x, s, { animate: true }), [id, step]);   // sans attendre : on capture pendant l'animation
    const end = Date.now() + nominal / SPEED;
    while (Date.now() < end) await grab();
    console.log('✓', id, step);
  }
  fs.writeFileSync(path.join(outDir, 'frames.json'), JSON.stringify({ speed: SPEED, frames }));
  console.log(frames.length + ' images →', outDir);
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
