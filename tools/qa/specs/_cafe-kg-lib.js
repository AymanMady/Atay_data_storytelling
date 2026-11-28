/* Bibliothèque commune des specs « the-cafe » et « the-kg-hab » (groupe cafe-kg) : mini-framework d'assertions + chargement des données.
   Usage : const { suite, loadData, deck } = require('./_cafe-kg-lib'); */
const path = require('path'), fs = require('fs'), vm = require('vm');
const deck = require('../deck');

/** Charge data/<id>.js (qui remplit window.ATAY.data) dans un contexte Node isolé et renvoie l'objet de données. */
function loadData(id) {
  const w = {};
  vm.runInNewContext(fs.readFileSync(path.join(deck.WEB, 'data', id + '.js'), 'utf8'), { window: w });
  return w.ATAY.data[id];
}

/** Assertions : ok(libellé, condition, détail?) · eq(libellé, obtenu, attendu) · near(libellé, obtenu, attendu, tolérance). done() sort avec un code d'erreur si un test a échoué. */
function suite(name) {
  let pass = 0, fail = 0;
  const log = (good, label, info) => { if (good) pass++; else { fail++; console.log('  ✗ ' + label + (info !== undefined ? '  →  ' + info : '')); } };
  return {
    ok: (label, cond, info) => log(!!cond, label, info),
    eq: (label, got, want) => log(JSON.stringify(got) === JSON.stringify(want), label, 'obtenu ' + JSON.stringify(got) + ' / attendu ' + JSON.stringify(want)),
    near: (label, got, want, tol) => log(Math.abs(got - want) <= tol, label, 'obtenu ' + got + ' / attendu ' + want + ' ± ' + tol),
    section: t => console.log('— ' + t),
    done(browser) {
      console.log(`${fail ? '✗' : '✓'} ${name} : ${pass} tests réussis, ${fail} échec(s)`);
      return (browser ? browser.close() : Promise.resolve()).then(() => process.exit(fail ? 1 : 0));
    }
  };
}

/** Survole le centre (ou la fraction fx, fy) d'un élément et renvoie le texte de l'info-bulle affichée de la slide (ou null). */
async function hoverTip(page, selector, fx = 0.5, fy = 0.5) {
  const bb = await page.locator(selector).first().boundingBox();
  await page.mouse.move(bb.x + bb.width * fx, bb.y + bb.height * fy);
  await page.waitForTimeout(120);
  return page.evaluate(() => { const t = document.querySelector('.slide.is-active .atay-tip.is-on'); return t ? { text: t.textContent, box: t.getBoundingClientRect().toJSON() } : null; });
}

/** Compare deux captures PNG (Buffers) pixel à pixel, décodées dans la page : renvoie le nombre de pixels dont un canal diffère de plus de `tol`
    (défaut 12/255 : l'anticrénelage de GPU peut varier de quelques niveaux sur 2-3 pixels d'un rendu à l'autre sans que le DOM change). */
async function diffCount(page, a, b, tol = 12) {
  return page.evaluate(async ([x, y, t]) => {
    const dec = async b64 => { const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); const bm = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
      const cv = new OffscreenCanvas(bm.width, bm.height), c = cv.getContext('2d'); c.drawImage(bm, 0, 0); return c.getImageData(0, 0, bm.width, bm.height); };
    const A = await dec(x), B = await dec(y);
    if (A.width !== B.width || A.height !== B.height) return -1;
    let n = 0;
    for (let i = 0; i < A.data.length; i += 4) if (Math.abs(A.data[i] - B.data[i]) > t || Math.abs(A.data[i + 1] - B.data[i + 1]) > t || Math.abs(A.data[i + 2] - B.data[i + 2]) > t) n++;
    return n;
  }, [a.toString('base64'), b.toString('base64'), tol]);
}

module.exports = { deck, loadData, suite, hoverTip, diffCount };
