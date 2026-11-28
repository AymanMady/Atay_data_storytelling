#!/usr/bin/env node
/* node tools/qa/shot.js <id> <étape> <sortie.png> [--w 1920 --h 1080] [--query "test=1&version=complete"] */
const deck = require('./deck');
(async () => {
  const a = process.argv.slice(2), pos = a.filter(x => !x.startsWith('--') && !a[a.indexOf(x) - 1]?.startsWith('--'));
  const opt = n => { const i = a.indexOf('--' + n); return i >= 0 ? a[i + 1] : undefined; };
  const [id, step = '0', out = `shot-${id}.png`] = pos;
  const { browser, page } = await deck.open({ w: +(opt('w') || 1920), h: +(opt('h') || 1080), query: opt('query') });
  await deck.go(page, isNaN(+id) ? id : +id, step === 'last' ? 'last' : +step);
  await deck.shot(page, out);
  const e = deck.errors(page); if (e.length) console.log('Erreurs console :\n' + e.join('\n'));
  console.log(out, JSON.stringify(await deck.state(page)));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
