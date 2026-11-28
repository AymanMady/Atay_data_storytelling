/* Bibliothèque commune aux specs des slides « texte » (problematique, methode) — node, Playwright via tools/qa/deck.js.
 *   const L = require('./_texte-lib');  const t = L.tester();  t.ok(cond, 'message', extra);  …  process.exit(t.done());
 *   L.loadData(id)               relit data/<id>.js dans node (module vm) : ATAY.data[id]
 *   L.norm(texte)                espaces insécables / fines → espace ordinaire, espaces multiples réduites (comparaison de textes)
 *   L.stageRect(page, sel)       boîte d'un élément en px de SCÈNE (indépendante de l'échelle de la fenêtre)
 *   L.md5(buffer)                empreinte d'une capture
 *   L.shotState(page)            capture de la fenêtre (hors interface : ?test)
 *   L.resultats()                data_prep/resultats.json
 * Aucune dépendance autre que Node et deck.js. */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const deck = require('../deck');

const WEB = deck.WEB;
const RACINE = path.resolve(WEB, '..');

function tester() {
  let fails = 0, passes = 0;
  return {
    ok(cond, msg, extra) {
      if (cond) passes++;
      else { fails++; console.log('  ✗ ' + msg + (extra !== undefined ? ' — ' + JSON.stringify(extra) : '')); }
    },
    near(a, b, tol, msg, extra) { this.ok(Math.abs(a - b) <= tol, msg, extra === undefined ? { a, b, tol } : extra); },
    done() { console.log(fails ? `ÉCHEC : ${fails} test(s) en échec, ${passes} réussi(s)` : `OK : ${passes} tests réussis`); return fails ? 1 : 0; },
    get fails() { return fails; }
  };
}

function loadData(id) {
  const w = {};
  vm.createContext(w);
  w.window = w;
  vm.runInContext(fs.readFileSync(path.join(WEB, 'data', id + '.js'), 'utf8'), w);
  return w.ATAY.data[id];
}

const resultats = () => JSON.parse(fs.readFileSync(path.join(RACINE, 'data_prep', 'resultats.json'), 'utf8'));
const norm = s => String(s).replace(/[   ]/g, ' ').replace(/\s+/g, ' ').trim();
const md5 = buf => crypto.createHash('md5').update(buf).digest('hex');

const stageRect = (page, sel) => page.evaluate(s => {
  const e = document.querySelector(s); if (!e) return null;
  const st = document.getElementById('stage').getBoundingClientRect(), k = st.width / 1920, b = e.getBoundingClientRect();
  return { x: (b.left - st.left) / k, y: (b.top - st.top) / k, w: b.width / k, h: b.height / k };
}, sel);

/** Point du centre d'un élément en px de FENÊTRE (pour la souris Playwright). */
const centerOf = (page, sel) => page.evaluate(s => {
  const b = document.querySelector(s).getBoundingClientRect();
  return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
}, sel);

/** L'élément est-il « entré » (classe .is-in) et réellement visible (opacité calculée) ? */
const shown = (page, sel) => page.evaluate(s => {
  const e = document.querySelector(s); if (!e) return null;
  return { isIn: e.classList.contains('is-in'), opacity: parseFloat(getComputedStyle(e).opacity) };
}, sel);

const shot = page => page.screenshot();

/** Deux captures sont-elles « identiques » ? Comparaison dans le navigateur (canvas) : on tolère quelques pixels de crénelage
    (coins arrondis de photos rastérisés un peu différemment d'un rendu à l'autre : écart > 24/255 sur au plus `maxPixels` pixels). */
async function sameShot(page, a, b, maxPixels = 60) {
  const r = await page.evaluate(async ([x, y]) => {
    const load = b64 => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = 'data:image/png;base64,' + b64; });
    const [ia, ib] = await Promise.all([load(x), load(y)]);
    const data = im => { const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d'); g.drawImage(im, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
    if (ia.naturalWidth !== ib.naturalWidth || ia.naturalHeight !== ib.naturalHeight) return { size: false };
    const da = data(ia), db = data(ib);
    let n = 0, max = 0;
    for (let i = 0; i < da.length; i += 4) {
      const d = Math.max(Math.abs(da[i] - db[i]), Math.abs(da[i + 1] - db[i + 1]), Math.abs(da[i + 2] - db[i + 2]));
      if (d > max) max = d;
      if (d > 24) n++;
    }
    return { size: true, n, max };
  }, [a.toString('base64'), b.toString('base64')]);
  return { same: r.size && r.n <= maxPixels, diff: r };
}

module.exports = { tester, loadData, resultats, norm, md5, stageRect, centerOf, shown, shot, sameShot, deck, WEB, RACINE };
