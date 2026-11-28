#!/usr/bin/env node
/* Vérification de la slide « title » (couverture) — node tools/qa/specs/title.check.js
   Relit le DOM (?test, 1920×1080) : textes exacts du PPTX, polices / tailles / couleurs, positions de la slide Canva (± 1,5 px),
   « ATAY » en 4 lettres à la même largeur que le mot intact (crénage conservé), zones de survol des feuilles (précises),
   puis, en mode animé : entrée orchestrée (~3 s, rien ne reste en cours), survol d'une feuille (elle se tourne), clic sur une feuille /
   sur la pastille / Entrée au clavier (confettis + bascule de l'interrupteur, jamais de navigation), 1280×720 et 2560×1440,
   ?print, mouvement réduit, console propre. Code de sortie ≠ 0 si un test échoue. */
const deck = require('../deck');

let fails = 0, passes = 0;
function ok(cond, msg, extra) { if (cond) passes++; else { fails++; console.log('  ✗ ' + msg + (extra !== undefined ? ' — ' + JSON.stringify(extra) : '')); } }
const near = (a, b, tol) => Math.abs(a - b) <= tol;
const R = '#slide-title';

/* Texte attendu (PPTX) et géométrie de la slide Canva (px de scène) */
const TEXTS = { '.tag-text': '@Data storytelling', '.by-label': 'PRESENT BY', '.by-name': 'BECHIR MADY', '.subtitle': 'Un pays qui carbure au thé et au sucre' };
const BOXES = {                                   // left, top, width, height (CSS du squelette fidèle)
  '.tag': [-26.36, 108, 511.5, 86.31], '.veil-2': [1195.37, 743.21, 544.86, 218.5], '.pill': [1243.76, 852.45, 449.23, 67.81],
  '.knob': [1630.31, 863.15, 46.41, 46.41], '.cover': [0, 0, 1920, 1080], '.veil:not(.veil-2)': [573.3, 0, 1352.47, 1080]
};
const LEAF_CENTERS = { l: [330.14, 424.09], b: [960.0, 849.95], r: [1676.73, 454.71] };   // la rotation ne déplace pas le centre
const FONTS = {
  '.hero': ['Vidaloka', '288.56px', 'rgb(255, 255, 255)'], '.tag-text': ['Vidaloka', '44.65px', 'rgb(255, 255, 255)'],
  '.subtitle': ['Vidaloka', '68.29px', 'rgb(0, 0, 0)'], '.by-label': ['Work Sans', '42.16px', 'rgb(5, 96, 45)'], '.by-name': ['Work Sans', '42.16px', 'rgb(255, 255, 255)']
};

/** Rectangle d'un élément en coordonnées de SCÈNE (indépendant de l'échelle de la fenêtre). */
const stageRect = (page, sel) => page.evaluate(([s]) => {
  const e = document.querySelector(s); if (!e) return null;
  const st = document.getElementById('stage').getBoundingClientRect(), k = st.width / 1920, b = e.getBoundingClientRect();
  return { x: (b.left - st.left) / k, y: (b.top - st.top) / k, w: b.width / k, h: b.height / k };
}, [R + ' ' + sel]);
const stageXY = (page, x, y) => page.evaluate(([x, y]) => { const st = document.getElementById('stage').getBoundingClientRect(), k = st.width / 1920; return { x: st.left + x * k, y: st.top + y * k }; }, [x, y]);
const slideId = async page => (await deck.state(page)).id;

(async () => {
  /* ═══ 1. Contenu, polices, positions (?test) ═══ */
  let { browser, page } = await deck.open({ query: 'test=1' });
  await deck.go(page, 'title', 0);
  const flow = await deck.flow(page);
  const me = flow.find(s => s.id === 'title');
  ok(me && me.steps === 0 && me.title === 'ATAY — Un pays qui carbure au thé et au sucre', 'titre et nombre d\'étapes (0)', me);

  for (const [sel, text] of Object.entries(TEXTS)) {
    const t = await page.evaluate(s => { const e = document.querySelector(s); return e && e.textContent; }, R + ' ' + sel);
    ok(t === text, 'texte ' + sel, t);
  }
  const hero = await page.evaluate(s => {
    const h = document.querySelector(s + ' .hero'), ch = Array.from(h.querySelectorAll('.ia-ch'));
    return { sr: h.querySelector('.sr-only').textContent, letters: ch.map(c => c.textContent).join(''), n: ch.length, hidden: h.querySelector('.ia-word').getAttribute('aria-hidden') };
  }, R);
  ok(hero.sr === 'ATAY' && hero.letters === 'ATAY' && hero.n === 4 && hero.hidden === 'true', '« ATAY » : 4 lettres + texte pour lecteurs d\'écran', hero);

  for (const [sel, [fam, size, color]] of Object.entries(FONTS)) {
    const cs = await page.evaluate(s => { const e = document.querySelector(s), c = getComputedStyle(e.querySelector('p') || e); return { f: c.fontFamily, s: c.fontSize, c: c.color }; }, R + ' ' + sel);
    ok(cs.f.includes(fam) && cs.s === size && cs.c === color, 'police/taille/couleur ' + sel, cs);
  }
  for (const [sel, [x, y, w, h]] of Object.entries(BOXES)) {
    const r = await stageRect(page, sel);
    ok(r && near(r.x, x, 1.5) && near(r.y, y, 1.5) && near(r.w, w, 1.5) && near(r.h, h, 1.5), 'position ' + sel, r);
  }
  for (const k of ['l', 'b', 'r']) {
    const r = await stageRect(page, '.lf-' + k);
    const c = r && [r.x + r.w / 2, r.y + r.h / 2];
    ok(c && near(c[0], LEAF_CENTERS[k][0], 3) && near(c[1], LEAF_CENTERS[k][1], 3), 'centre de la feuille ' + k, c);
  }
  // « ATAY » : même largeur et même position que le mot intact (centré dans sa boîte : 1056,72 + 755,28 / 2) — le crénage est conservé
  const word = await page.evaluate(s => {
    const h = document.querySelector(s + ' .hero p'), st = document.getElementById('stage').getBoundingClientRect(), k = st.width / 1920;
    const ch = Array.from(h.querySelectorAll('.ia-ch')).map(c => c.getBoundingClientRect());
    const intact = document.createElement('span'); intact.textContent = 'ATAY'; intact.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap';
    h.appendChild(intact); const w0 = intact.getBoundingClientRect().width / k; intact.remove();
    return { left: (ch[0].left - st.left) / k, right: (ch[3].right - st.left) / k, intact: w0 };
  }, R);
  ok(near(word.right - word.left, word.intact, 1.5), 'largeur de « ATAY » en lettres = mot intact (crénage)', word);
  ok(near((word.left + word.right) / 2, 1056.72 + 755.28 / 2, 1.5), '« ATAY » centré dans sa boîte', word);
  // zone de survol d'une feuille : au centre du limbe oui, dans un coin transparent non
  const lh = await page.evaluate(s => {
    const lf = document.querySelector(s + ' .lf-l'), b = lf.getBoundingClientRect();
    const at = (x, y) => { const e = document.elementFromPoint(x, y); return e && e.className; };
    return { centre: at(b.left + b.width / 2, b.top + b.height / 2), coinHautDroit: at(b.right - 6, b.top + 6), coinBasGauche: at(b.left + 6, b.bottom - 6) };
  }, R);
  ok(lh.centre === 'lf-hit' && lh.coinHautDroit !== 'lf-hit' && lh.coinBasGauche !== 'lf-hit', 'zone de survol de la feuille = son limbe', lh);
  // état final (?test) : interrupteur allumé
  const sw = await page.evaluate(s => ({ off: document.querySelector(s + ' .byline').classList.contains('is-off'), pressed: document.querySelector(s + ' .by-hit').getAttribute('aria-pressed') }), R);
  ok(!sw.off && sw.pressed === 'true', 'état final : interrupteur allumé', sw);
  ok(deck.errors(page).length === 0, '?test : console propre', deck.errors(page));
  await browser.close();

  /* ═══ 2. Entrée animée (~3 s), vapeur, boucles ═══ */
  ({ browser, page } = await deck.open({ query: '' }));
  await page.evaluate(() => ATAY.engine.go('plan', 0, { animate: false }));
  await page.waitForTimeout(400);
  const t0 = Date.now();
  await page.evaluate(() => ATAY.engine.go('title', 0, { animate: true, direction: 1, transition: 'none' }));
  await page.waitForTimeout(500);
  const early = await page.evaluate(s => {
    const ch = Array.from(document.querySelectorAll(s + ' .ia-ch')), cs = e => parseFloat(getComputedStyle(e).opacity);
    return { letters: ch.map(cs), hasAnims: document.querySelector(s + ' .veil').getAnimations().length };
  }, R);
  ok(early.letters.every(o => o < 0.05) && early.hasAnims > 0, 'à 0,5 s : lettres encore invisibles, le dégradé balaie', early);
  await page.evaluate(() => ATAY.engine.settled(8000));
  const dur = Date.now() - t0;
  ok(dur > 2400 && dur < 4600, 'entrée orchestrée ≈ 3 s', dur);
  const end = await page.evaluate(s => {
    const q = x => document.querySelector(s + ' ' + x);
    const finite = q('.byline').getAnimations().length + Array.from(document.querySelectorAll(s + ' .ia-ch')).reduce((n, c) => n + c.getAnimations().length, 0);
    return { finite, letters: Array.from(document.querySelectorAll(s + ' .ia-ch')).map(c => parseFloat(getComputedStyle(c).opacity)), off: q('.byline').classList.contains('is-off'),
      loops: document.querySelectorAll(s + ' .lf').length && Array.from(document.querySelectorAll(s + ' .lf')).map(l => l.getAnimations().some(a => a.id === 'atay:loop')),
      wisps: document.querySelectorAll(s + ' .atay-wisp').length, knobX: getComputedStyle(q('.knob')).translate };
  }, R);
  ok(end.finite === 0 && end.letters.every(o => o === 1) && !end.off, 'fin d\'entrée : plus d\'animation d\'entrée, lettres visibles, interrupteur allumé', end);
  ok(end.loops.length === 3 && end.loops.every(Boolean), 'les 3 feuilles balancent en boucle (data-loop sway)', end.loops);
  ok(end.wisps >= 6, 'vapeur au-dessus des deux verres', end.wisps);

  /* ═══ 3. Interactions ═══ */
  await page.mouse.move(960, 40);
  const lc = await stageXY(page, 330, 424);                      // centre de la feuille gauche
  await page.mouse.move(lc.x + 90, lc.y - 40);                   // sur le limbe, à droite du centre
  await page.waitForTimeout(150);
  await page.mouse.move(lc.x + 100, lc.y - 50);
  await page.waitForTimeout(700);
  const aim = await page.evaluate(s => getComputedStyle(document.querySelector(s + ' .lf-l .leaf')).rotate, R);
  ok(aim && aim !== 'none' && aim !== '0deg', 'survol d\'une feuille : elle se tourne vers la souris', aim);
  await page.mouse.move(1000, 100);
  await page.waitForTimeout(900);
  const back = await page.evaluate(s => getComputedStyle(document.querySelector(s + ' .lf-l .leaf')).rotate, R);
  ok(back === 'none' || back === '0deg', 'la feuille revient au repos quand la souris la quitte', back);

  const burst = async (label, act) => {
    const before = await page.evaluate(s => document.querySelector(s + ' .byline').classList.contains('is-off'), R);
    await act();
    await page.waitForTimeout(300);
    const r = await page.evaluate(s => ({ off: document.querySelector(s + ' .byline').classList.contains('is-off'), pressed: document.querySelector(s + ' .by-hit').getAttribute('aria-pressed'), leaves: document.querySelectorAll(s + ' .atay-leaf').length }), R);
    ok(r.off === !before && r.leaves >= 20 && r.pressed === String(!r.off), label + ' : confettis + bascule de la bille', { before, ...r });
    ok(await slideId(page) === 'title', label + ' : pas de navigation');
    await page.waitForTimeout(2800);                              // les confettis se retirent d'eux-mêmes
    ok(await page.evaluate(s => document.querySelectorAll(s + ' .atay-leaf').length, R) === 0, label + ' : confettis retirés', null);
  };
  const lr = await stageXY(page, 1700, 430);                      // feuille droite (zone de bord : le clic ne doit pas changer de slide)
  await burst('clic sur une feuille (bord droit)', () => page.mouse.click(lr.x, lr.y));
  const pill = await stageXY(page, 1470, 886);
  await burst('clic sur la pastille', () => page.mouse.click(pill.x, pill.y));
  await burst('Entrée au clavier sur la pastille', async () => { await page.focus(R + ' .by-hit'); await page.keyboard.press('Enter'); });
  await burst('Espace au clavier sur la pastille', async () => { await page.focus(R + ' .by-hit'); await page.keyboard.press('Space'); });
  const kn = await page.evaluate(s => { const k = document.querySelector(s + ' .knob').getBoundingClientRect(), p = document.querySelector(s + ' .pill').getBoundingClientRect(); return { gap: (p.right - k.right) / (p.width / 449.23), off: document.querySelector(s + ' .byline').classList.contains('is-off') }; }, R);
  ok(kn.off === false && near(kn.gap, 16.27, 3), 'après 4 bascules : interrupteur allumé, bille calée à droite de la pastille', kn);
  ok(deck.errors(page).length === 0, 'mode animé : console propre', deck.errors(page));
  await browser.close();

  /* ═══ 4. Échelles, ?print, mouvement réduit ═══ */
  let ref = null;
  for (const [w, h] of [[1280, 720], [1920, 1080], [2560, 1440]]) {
    ({ browser, page } = await deck.open({ query: 'test=1', w, h }));
    await deck.go(page, 'title', 0);
    const r = await stageRect(page, '.subtitle');
    const letters = await stageRect(page, '.hero');
    if (!ref) ref = r;
    ok(near(r.x, ref.x, 1) && near(r.y, ref.y, 1) && near(r.w, ref.w, 1.5), `${w}×${h} : même mise en page (sous-titre)`, { r, ref });
    ok(letters && near(letters.w, 755.28, 1.5), `${w}×${h} : boîte « ATAY »`, letters);
    await browser.close();
  }
  ({ browser, page } = await deck.open({ query: 'print=1', w: 1920, h: 1080 }));
  await page.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 15000 });
  const pr = await page.evaluate(s => ({ off: document.querySelector(s + ' .byline').classList.contains('is-off'), wisps: document.querySelectorAll(s + ' .atay-wisp').length,
    letters: Array.from(document.querySelectorAll(s + ' .ia-ch')).map(c => parseFloat(getComputedStyle(c).opacity)), anims: document.querySelector(s).getAnimations({ subtree: true }).length }), R);
  ok(!pr.off && pr.wisps === 0 && pr.letters.every(o => o === 1) && pr.anims === 0, '?print : état final complet, sans mouvement', pr);
  await browser.close();
  ({ browser, page } = await deck.open({ query: '', reducedMotion: true }));
  await page.evaluate(() => ATAY.engine.go('plan', 0, { animate: false }));
  await page.evaluate(() => ATAY.engine.go('title', 0, { animate: true, direction: 1 }));
  await page.waitForTimeout(300);
  const rm = await page.evaluate(s => ({ letters: Array.from(document.querySelectorAll(s + ' .ia-ch')).map(c => parseFloat(getComputedStyle(c).opacity)), wisps: document.querySelectorAll(s + ' .atay-wisp').length,
    anims: document.querySelector(s).getAnimations({ subtree: true }).length, off: document.querySelector(s + ' .byline').classList.contains('is-off') }), R);
  ok(rm.letters.every(o => o === 1) && rm.wisps === 0 && rm.anims === 0 && !rm.off, 'mouvement réduit : état final immédiat, sans vapeur ni boucle', rm);
  ok(deck.errors(page).length === 0, 'mouvement réduit : console propre', deck.errors(page));
  await browser.close();

  console.log(fails ? `\n✗ title : ${fails} échec(s), ${passes} test(s) réussi(s)` : `✓ title : ${passes} tests réussis`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
