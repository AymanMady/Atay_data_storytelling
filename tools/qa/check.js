#!/usr/bin/env node
/* node tools/qa/check.js [--query "test=1"] : parcourt toutes les slides × étapes (avant) et signale erreurs console, 404, éléments hors scène. */
const deck = require('./deck');
(async () => {
  const a = process.argv.slice(2), qi = a.indexOf('--query'); const query = qi >= 0 ? a[qi + 1] : 'test=1';
  const { browser, page } = await deck.open({ query });
  const flow = await deck.flow(page); let problems = 0;
  for (const s of flow) for (let k = 0; k <= (s.steps || 0); k++) {
    const before = deck.errors(page).length;
    await deck.go(page, s.id, k);
    const out = await page.evaluate(() => {
      const st = document.querySelector('#stage'); const r = st.getBoundingClientRect(); const bad = [];
      document.querySelectorAll('.slide.is-active *, .slide[aria-hidden="false"] *').forEach(el => {
        const b = el.getBoundingClientRect(); if (!b.width || !b.height) return;
        if (getComputedStyle(el).visibility === 'hidden' || getComputedStyle(el).opacity === '0') return;
        if (b.right < r.left - 2 || b.left > r.right + 2 || b.bottom < r.top - 2 || b.top > r.bottom + 2) bad.push((el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className) || el.tagName);
      });
      return bad.slice(0, 5);
    });
    const newErr = deck.errors(page).slice(before);
    if (newErr.length || out.length) { problems++; console.log(`✗ ${s.id} étape ${k}`, newErr.join(' | '), out.length ? 'hors scène: ' + out.join(',') : ''); }
  }
  console.log(problems ? `${problems} problème(s)` : `OK — ${flow.length} slides sans erreur`);
  await browser.close(); process.exit(problems ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
