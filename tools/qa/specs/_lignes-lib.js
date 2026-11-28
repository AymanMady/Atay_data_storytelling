/* Bibliothèque commune des specs « the-importations » et « sucre-importations » (groupe lignes) :
   mini-framework d'assertions, chargement des données, lecture du DOM des courbes, captures comparables.
   Usage : const { suite, loadData, deck, grabChart, sceneShot } = require('./_lignes-lib'); */
const path = require('path'), fs = require('fs'), vm = require('vm');
const deck = require('../deck');

/** Charge data/<id>.js (qui remplit window.ATAY.data) dans un contexte Node isolé et renvoie l'objet de données. */
function loadData(id) {
  const w = {};
  vm.runInNewContext(fs.readFileSync(path.join(deck.WEB, 'data', id + '.js'), 'utf8'), { window: w });
  return w.ATAY.data[id];
}

/** Assertions : ok(libellé, cond, détail?) · eq(libellé, obtenu, attendu) · near(libellé, obtenu, attendu, tol). done(browser) sort avec un code d'erreur si un test échoue. */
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

/** Lit, DANS la page, le DOM d'une slide à courbe annotée (id de slide en argument). Coordonnées = px de scène (svg 1920×1080 à l'échelle 1).
    Renvoie : title, marks[] (série, année, valeur, centre, échelle, remplissage, contour, visibilité), labels[] (id, année, lignes de texte, couleur,
    taille, visibilité), ticksY[], ticksX[], gridY[] (ordonnées des lignes de grille, de 0 au maximum), gridX [x0, x1], lines[] (tracés), allText. */
function grabChart(id) {
  const root = document.querySelector('#slide-' + id);
  const cs = el => getComputedStyle(el);
  const q = s => Array.from(root.querySelectorAll(s));
  const num = (v, d) => (v === null || v === undefined ? d : parseFloat(v));
  const shown = el => { for (let n = el; n && n !== root; n = n.parentNode) { if (n.nodeType === 1 && (n.getAttribute('display') === 'none' || cs(n).display === 'none')) return false; } return true; };
  const tr = el => { const m = /translate\(([-\d.e]+),([-\d.e]+)\)(?: scale\(([-\d.e]+)\))?/.exec(el.getAttribute('transform') || ''); return m ? { x: +m[1], y: +m[2], s: m[3] === undefined ? 1 : +m[3] } : null; };
  return {
    title: root.querySelector('.title p').textContent,
    ariaLabel: root.querySelector('svg').getAttribute('aria-label'),
    marks: q('circle[data-series]').map(c => { const t = tr(c) || { x: NaN, y: NaN, s: 1 }; const r = num(c.getAttribute('r')); return { series: c.dataset.series, year: +c.dataset.year, value: +c.dataset.value, x: t.x, y: t.y, r, scale: t.s, diameter: 2 * r * t.s, shown: shown(c), opacity: num(c.getAttribute('opacity'), 1), fill: cs(c).fill, stroke: cs(c).stroke, strokeWidth: parseFloat(cs(c).strokeWidth), provisional: c.dataset.provisional === 'true', estimated: c.dataset.estimated === 'true' }; }),
    labels: q('g.ann').map(g => ({ id: g.dataset.id, year: +g.dataset.year, lines: Array.from(g.querySelectorAll('text')).map(t => ({ text: t.textContent, fill: cs(t).fill, size: parseFloat(cs(t).fontSize), weight: cs(t).fontWeight, y: num(t.getAttribute('y'), 0) })), shown: shown(g), opacity: num(g.getAttribute('opacity'), 1), at: tr(g) })),
    ticksY: q('.ticks-y text').map(t => t.textContent), ticksX: q('.ticks-x text').map(t => t.textContent),
    tickSizes: q('.ticks-y text, .ticks-x text').map(t => parseFloat(cs(t).fontSize)),
    gridY: q('.grid line').map(l => num(l.getAttribute('y1'))), gridX: (l => [num(l.getAttribute('x1')), num(l.getAttribute('x2'))])(root.querySelector('.grid line')),
    lines: q('path.line').map(p => ({ cls: p.getAttribute('class'), dash: p.getAttribute('stroke-dasharray'), stroke: cs(p).stroke, width: parseFloat(cs(p).strokeWidth), shown: shown(p), d: p.getAttribute('d') })),
    textBoxes: q('svg text').filter(shown).map(t => { const b = t.getBoundingClientRect(); return { text: t.textContent, x: b.x, y: b.y, r: b.right, b: b.bottom, size: parseFloat(cs(t).fontSize) }; }),
    allText: Array.from(root.querySelectorAll('svg text')).filter(shown).map(t => t.textContent).join(' | '),
    tip: (t => (t && t.classList.contains('is-on') ? { text: t.textContent, box: t.getBoundingClientRect().toJSON() } : null))(root.querySelector('.atay-tip'))
  };
}

/** Capture de la scène entière (Buffer PNG), comparable octet pour octet en mode ?test. */
function sceneShot(page) { return page.screenshot(); }

module.exports = { deck, loadData, suite, grabChart, sceneShot };
