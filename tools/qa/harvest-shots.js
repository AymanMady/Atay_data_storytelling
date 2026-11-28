#!/usr/bin/env node
/* Captures de la démo du kit HARVEST (tools/dev/harvest-demo.html) à 1920×1080 : états finaux + images d'entrée.
   node tools/qa/harvest-shots.js [dossier]   (défaut : tools/qa/out/harvest) ; --frames = aussi les images d'entrée (speed 0.25) */
const path = require('path'), fs = require('fs');
const deck = require('./deck');
const out = path.resolve(process.argv.find((a, i) => i > 1 && !a.startsWith('--')) || path.join(__dirname, 'out', 'harvest'));
const withFrames = process.argv.includes('--frames');
const ids = ['demo-r1', 'demo-r1w', 'demo-r2', 'demo-r2c3', 'demo-r3', 'demo-r4', 'demo-r5'];
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const url = 'file://' + path.join(deck.WEB, 'tools', 'dev', 'harvest-demo.html');
  let { browser, page } = await deck.open({ url, query: 'test=1' });
  for (const id of ids) {
    await deck.go(page, id, 'last');
    await deck.shot(page, path.join(out, `${id}.png`));
    console.log(id, JSON.stringify(await deck.state(page)));
  }
  const e = deck.errors(page); if (e.length) console.log('Erreurs :\n' + e.join('\n'));
  await browser.close();
  if (withFrames) {
    ({ browser, page } = await deck.open({ url, query: 'speed=0.25', hash: '#/title' }));
    for (const id of ids) {
      await page.evaluate(() => ATAY.engine.go('title', 0, { animate: false }));
      await page.waitForTimeout(300);
      await deck.frames(page, id, { at: [250, 700, 1300, 2100, 3400], speed: 0.25, outDir: out, prefix: id + '-f' });
    }
    const e2 = deck.errors(page); if (e2.length) console.log('Erreurs (animé) :\n' + e2.join('\n'));
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
