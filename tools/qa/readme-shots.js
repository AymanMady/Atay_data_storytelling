#!/usr/bin/env node
/* Captures de la présentation pour le README → docs/screenshots/*.png
   Usage : node tools/qa/readme-shots.js [dossier-de-sortie] [--w 1920 --h 1080]
   Les slides sont capturées dans leur état final (animations terminées) ; les captures d'interface
   (vue d'ensemble, notes de l'orateur, aide) sont prises hors mode « test » pour montrer le vrai HUD. */
const fs = require('fs'), path = require('path'), deck = require('./deck');

const a = process.argv.slice(2);
const opt = (n, d) => { const i = a.indexOf('--' + n); return i >= 0 ? a[i + 1] : d; };
const outDir = path.resolve(a.find((x, i) => !x.startsWith('--') && !(a[i - 1] || '').startsWith('--')) || path.join(deck.WEB, 'docs', 'screenshots'));
const W = +opt('w', 1920), H = +opt('h', 1080);

/** Capture dans le format donné par l'extension du fichier (JPEG qualité 88 pour les .jpg). */
const snap = (page, file) => page.screenshot(file.endsWith('.jpg') ? { path: file, type: 'jpeg', quality: 88 } : { path: file });

/** Slides : [fichier (.png = graphiques, .jpg = slides à grandes photos, plus légères), id de la slide, étape ('last' = état final)] */
const SLIDES = [
  ['01-titre.jpg',                 'title',              'last'],
  ['02-plan.png',                  'plan',               'last'],
  ['03-premier-verre.png',         'verre-1',            'last'],
  ['04-histoire-du-the.jpg',       'histoire-3',         'last'],
  ['05-the-importations.png',      'the-importations',   'last'],
  ['06-the-cafe.png',              'the-cafe',           'last'],
  ['07-the-par-habitant.png',      'the-kg-hab',         'last'],
  ['08-sucre-importations.png',    'sucre-importations', 'last'],
  ['09-fournisseurs.png',          'fournisseurs',       'last'],
  ['10-prix-2020.png',             'prix-2020',          'last'],
  ['11-facture.png',               'facture',            'last'],
  ['12-miroir.png',                'miroir',             'last'],
  ['13-budgets.png',               'budgets',            'last'],
  ['14-diabete.png',               'diabete',            'last'],
  ['15-simulation-2030.png',       'simulation',         'last'],
  ['16-synthese.jpg',              'synthese',           'last'],
  ['17-conclusion.jpg',            'conclusion',         'last']
];

(async () => {
  fs.mkdirSync(outDir, { recursive: true });

  /* 1. Slides en état final (mode test : pas de HUD, animations instantanées). */
  {
    const { browser, page } = await deck.open({ w: W, h: H, query: 'test=1' });
    for (const [file, id, step] of SLIDES) {
      await deck.go(page, id, step);
      await snap(page, path.join(outDir, file));
      console.log('✓', file);
    }
    const e = deck.errors(page);
    if (e.length) console.log('Erreurs console :\n' + e.join('\n'));
    await browser.close();
  }

  /* 2. Interface : notes de l'orateur (N), vue d'ensemble (G), aide (H). */
  {
    const { browser, page } = await deck.open({ w: W, h: H, query: '' });
    const wait = ms => page.waitForTimeout(ms);
    await deck.go(page, 'the-importations', 'last');
    await wait(1500);

    await page.keyboard.press('n'); await wait(900);
    await snap(page, path.join(outDir, 'ui-notes.png')); console.log('✓ ui-notes');
    await page.keyboard.press('n'); await wait(600);

    await page.keyboard.press('g'); await wait(1200);
    await snap(page, path.join(outDir, 'ui-vue-ensemble.jpg')); console.log('✓ ui-vue-ensemble');
    await page.keyboard.press('Escape'); await wait(800);

    await page.keyboard.press('h'); await wait(900);
    await snap(page, path.join(outDir, 'ui-aide.png')); console.log('✓ ui-aide');
    await page.keyboard.press('Escape'); await wait(600);

    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
