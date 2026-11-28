/* Bibliothèque commune des specs « par-habitant » et « bilan-sucre » (groupe extras-A) : réutilise le mini-framework de _cafe-kg-lib.js
   et ajoute les contrôles transversaux (aller-retour d'étapes, ?print, mouvement réduit, tailles de fenêtre, scène). */
const lib = require('./_cafe-kg-lib');
const { deck, diffCount } = lib;

/** Espaces insécables (U+00A0, U+202F) → espace ordinaire : compare les textes affichés aux textes du fichier de données. */
const norm = s => String(s).replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const rgb = hex => 'rgb(' + [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(', ') + ')';

/** Aller-retour d'étapes 0→1→2→1→0→2→0→1→2 avec les animations réelles (vitesse ×4) : les états identiques doivent l'être pixel pour pixel. */
const MAX_AA = 150;     // pixels tolérés : l'anticrénelage du tracé (stroke-dasharray) varie de quelques dizaines de pixels d'un rendu à l'autre ; un vrai écart d'état en fait des milliers
async function roundTrip(T, id, clip) {
  T.section('aller-retour 0→1→2→1→0→2→0 (animations réelles, vitesse ×4)');
  const rt = await deck.open({ query: 'embed&speed=4', hash: '#/' + id });          // ?embed : sans HUD (l'interface fondrait pendant les captures)
  const settle = async () => { await rt.page.evaluate(() => ATAY.engine.settled(15000)); await rt.page.mouse.move(5, 5); };
  const go = st => rt.page.evaluate(([i, n]) => ATAY.engine.go(i, n, { animate: true }), [id, st]);
  await go(0); await settle();
  const shots = [];
  for (const st of [0, 1, 2, 1, 0, 2, 0, 1, 2]) { await go(st); await settle(); shots.push({ st, buf: await rt.page.screenshot({ clip }) }); }
  const ref = {};
  shots.forEach(sh => { if (!ref[sh.st]) ref[sh.st] = sh.buf; });
  for (const [k, sh] of shots.entries()) T.ok('étape ' + sh.st + ' (rang ' + k + ' de la séquence) identique à sa première occurrence (≤ ' + MAX_AA + ' px d\'anticrénelage)', (await diffCount(rt.page, ref[sh.st], sh.buf)) <= MAX_AA);
  T.ok('les trois états sont tous différents', (await diffCount(rt.page, ref[0], ref[1])) > 100 && (await diffCount(rt.page, ref[1], ref[2])) > 100 && (await diffCount(rt.page, ref[0], ref[2])) > 100);
  await go(1); await rt.page.waitForTimeout(250); await go(0); await settle();
  T.ok('1 → 0 interrompu en cours de route : état 0 exact', (await diffCount(rt.page, await rt.page.screenshot({ clip }), ref[0])) <= MAX_AA);
  await go(2); await rt.page.waitForTimeout(300); await go(1); await rt.page.waitForTimeout(150); await go(2); await settle();
  T.ok('0 → 2 → 1 → 2 enchaînés vite : état 2 exact', (await diffCount(rt.page, await rt.page.screenshot({ clip }), ref[2])) <= MAX_AA);
  T.eq('console propre pendant les animations', deck.errors(rt.page), []);
  await rt.browser.close();
}

/** Entrée animée à vitesse lente : rien n'est visible avant son heure (axes, bande olive, KPI cachés), aucune erreur console. */
async function enterFrames(T, id) {
  T.section('entrée animée (vitesse ×0,2) : éléments cachés avant leur heure, pas d\'erreur');
  const o = await deck.open({ query: 'embed&speed=0.2', hash: '#/' + id });
  await o.page.waitForTimeout(250);
  const early = await o.page.evaluate(i => {
    const r = document.querySelector('#slide-' + i);
    const op = el => +getComputedStyle(el).opacity;
    return { panelIn: r.querySelector('.h-panel').classList.contains('is-in'), kpiOp: op(r.querySelector('.h-kpi')), axes: +r.querySelector('.axes').getAttribute('opacity') };
  }, id);
  T.ok('au début de l\'entrée : bande olive et KPI cachés, axes pas encore là', !early.panelIn && early.kpiOp === 0 && early.axes < 0.5, JSON.stringify(early));
  await o.page.evaluate(() => ATAY.engine.settled(60000));
  T.eq('console propre pendant l\'entrée', deck.errors(o.page), []);
  await o.browser.close();
}

module.exports = Object.assign({}, lib, { norm, rgb, roundTrip, enterFrames });
