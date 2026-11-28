#!/usr/bin/env node
/* node tools/qa/shot-all.js <dossier> [--query "test=1"] : toutes les slides × toutes les étapes → <dossier>/<NN>-<id>-s<k>.png */
const fs = require('fs'), path = require('path'), deck = require('./deck');
(async () => {
  const a = process.argv.slice(2), outDir = a[0] || path.join(deck.WEB, 'tools/qa/out/all');
  const qi = a.indexOf('--query'); const query = qi >= 0 ? a[qi + 1] : 'test=1';
  fs.mkdirSync(outDir, { recursive: true });
  const { browser, page } = await deck.open({ query });
  const flow = await deck.flow(page);
  for (let i = 0; i < flow.length; i++) for (let k = 0; k <= (flow[i].steps || 0); k++) {
    await deck.go(page, flow[i].id, k);
    await deck.shot(page, path.join(outDir, `${String(i + 1).padStart(2, '0')}-${flow[i].id}-s${k}.png`));
  }
  const e = deck.errors(page); console.log(flow.length + ' slides ; erreurs console : ' + e.length); e.slice(0, 30).forEach(x => console.log('  ' + x));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
