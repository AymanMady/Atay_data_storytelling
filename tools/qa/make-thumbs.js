#!/usr/bin/env node
/* node tools/qa/make-thumbs.js : vignettes 960×540 (état final) de toutes les slides de la version complète → assets/thumbs/<id>.jpg
   + manifeste data/thumbs.js (ATAY.thumbs = [ids]) lu par la vue d'ensemble (sans manifeste, aucune image n'est demandée : pas de 404 en file://).
   À relancer quand les slides changent ; rien d'autre à faire (build_index.py inclut data/thumbs.js tout seul : `python3 tools/build_index.py`). */
const fs = require('fs'), path = require('path'), deck = require('./deck');
(async () => {
  const out = path.join(deck.WEB, 'assets/thumbs'); fs.mkdirSync(out, { recursive: true });
  const { browser, page } = await deck.open({ query: 'test=1&version=complete', w: 960, h: 540 });
  const flow = await deck.flow(page), ids = [];
  for (const s of flow) { await deck.go(page, s.id, 'last'); await page.screenshot({ path: path.join(out, s.id + '.jpg'), type: 'jpeg', quality: 80 }); ids.push(s.id); }
  await browser.close();
  fs.writeFileSync(path.join(deck.WEB, 'data', 'thumbs.js'),
    '/* ATAY — manifeste des vignettes de la vue d\'ensemble. FICHIER GÉNÉRÉ par tools/qa/make-thumbs.js : ne pas modifier à la main. */\n' +
    '(window.ATAY = window.ATAY || {}).thumbs = ' + JSON.stringify(ids) + ';\n');
  console.log(flow.length + ' vignettes + data/thumbs.js');
})().catch(e => { console.error(e); process.exit(1); });
