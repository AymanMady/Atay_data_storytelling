#!/usr/bin/env node
/* Spec de fidélité de la slide « sucre-importations » : node tools/qa/specs/sucre-importations.check.js   (code de sortie 1 si un test échoue)
   Vérifie dans le DOM, contre data/sucre-importations.js et tools/reference/chart_specs/sucre-importations.md (§4, §11) :
   titre exact · 11 marques (valeurs, positions linéaires à zéro, 2015 estimée, 2025 provisoire) · graduations françaises · étiquettes exactes et état de
   chaque étape (0 : courbe · 1 : variations · 2 : record orange + minimum) · trois tracés (sauge pointillé, olive plein, olive pointillé) · un seul orange ·
   info-bulles · écart au record (clic / clavier) · aller-retour d'étapes pixel pour pixel · ?print · mouvement réduit · 1280×720 et 2560×1440 ·
   prédiction · console propre. */
const { deck, loadData, suite, grabChart } = require('./_lignes-lib');
const T = suite('sucre-importations');
const ID = 'sucre-importations';
const D = loadData(ID);
const NN = ' ', NB = ' ', MINUS = '−';
const rgb = hex => 'rgb(' + [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(', ') + ')';
const SUGAR = rgb('#6E963D'), ORANGE = rgb('#B9782D'), SAGE = rgb('#AFC49A'), GREY = rgb('#5E5B52'), WHITE = 'rgb(255, 255, 255)';
// Valeurs de référence : spec §11 (CSV quantite_t), indépendantes du fichier de données.
const V = [393055.48, 275240.47, 477171.198, 369474.292, 471928.72, 415327.572, 314994.91, 451890.65876, 379376.503479, 508801.702, 454498.454016];
const bandX = i => 372 + (i + 0.5) * (1647 - 372) / 11;      // centre de la bande de l'année i (géométrie de la slide, mesurée sur ref-14)
const fmt = v => Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, NN);

(async () => {
  const { browser, page } = await deck.open({ query: 'test=1' });
  const grab = () => page.evaluate(grabChart, ID);

  for (const step of [0, 1, 2]) {
    T.section('état ' + step + ['  (courbe)', '  (variations)', '  (record + minimum = Canva 14)'][step]);
    await deck.go(page, ID, step);
    const s = await grab();
    T.eq('titre exact (espace insécable dans 509 000 acceptée)', s.title.replace(/ /g, ' '), 'Sucre : des importations en dents de scie, record de 509 000 tonnes en 2024');
    T.eq('graduations Y françaises', s.ticksY, ['0', '100' + NN + '000', '200' + NN + '000', '300' + NN + '000', '400' + NN + '000', '500' + NN + '000', '600' + NN + '000']);
    T.eq('graduations X : 2015 … 2024, 2025*', s.ticksX, ['2015', '2016', '2017', '2018', '2019', '2020', '2021', '2022', '2023', '2024', '2025*']);
    T.ok('graduations ≥ 22 px', s.tickSizes.every(v => v >= 22), s.tickSizes);
    T.near('grille : y(0) = 851, y(600 000) = 358 (Canva 14)', s.gridY[0], 851, 0.5); T.near('y(600 000)', s.gridY[s.gridY.length - 1], 358, 0.5);
    T.eq('grille x : 372 → 1647', s.gridX, [372, 1647]);
    const y0 = s.gridY[0], yTop = s.gridY[s.gridY.length - 1];
    const m = s.marks.slice().sort((a, b) => a.year - b.year);
    T.eq('11 marques (data-year 2015 … 2025)', m.map(k => k.year), [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]);
    T.eq('data-value = CSV', m.map(k => k.value), V);
    T.eq('data-value = fichier de données', m.map(k => k.value), D.sugar.map(d => d.tonnes));
    T.ok('marques visibles', m.every(k => k.shown));
    m.forEach((k, i) => T.near('position linéaire à zéro, ' + k.year + ' : ' + (V[i] / 600000).toFixed(4), (y0 - k.y) / (y0 - yTop), V[i] / 600000, 0.004));
    T.ok('x des marques = centres de 11 bandes égales', m.every((k, i) => Math.abs(k.x - bandX(i)) < 0.5));
    T.ok('2015 : anneau blanc contour sauge 3 px, Ø 18, estimation', m[0].fill === WHITE && m[0].stroke === SAGE && m[0].strokeWidth === 3 && Math.abs(m[0].diameter + m[0].strokeWidth - 18 - 3) < 0.01 + 3 && m[0].estimated);
    T.ok('2025 : anneau blanc contour olive 3 px, provisoire', m[10].fill === WHITE && m[10].stroke === SUGAR && m[10].strokeWidth === 3 && m[10].provisional);
    const dots = m.slice(1, 10);
    T.ok('2016 … 2023 : disques olive #6E963D Ø 19', dots.slice(0, 8).every(k => k.fill === SUGAR && Math.abs(k.diameter - 19) < 0.01));
    if (step < 2) T.ok('2024 : disque olive ordinaire Ø 19 (le record n\'est pas encore mis en valeur)', dots[8].fill === SUGAR && Math.abs(dots[8].diameter - 19) < 0.01, JSON.stringify(dots[8]));
    else T.ok('2024 : disque orange #B9782D Ø 24', dots[8].fill === ORANGE && Math.abs(dots[8].diameter - 24) < 0.01, JSON.stringify(dots[8]));
    const lines = Object.fromEntries(s.lines.map(l => [l.cls.replace('line line-', ''), l]));
    T.eq('segment 2015 → 2016 : pointillé 27 10 sauge', [lines.estimate.dash, lines.estimate.stroke, lines.estimate.width], ['27 10', SAGE, 6]);
    T.eq('courbe 2016 → 2024 : trait plein olive 6 px', [lines.solid.dash, lines.solid.stroke, lines.solid.width], [null, SUGAR, 6]);
    T.eq('segment 2024 → 2025 : pointillé 27 10 olive', [lines.provisional.dash, lines.provisional.stroke], ['27 10', SUGAR]);
    const L = Object.fromEntries(s.labels.map(l => [l.id, l]));
    const txt = id => L[id] && L[id].lines.map(l => l.text);
    T.eq('« 393 055 t » + « estimation FAOSTAT »', txt('estimate-2015'), ['393' + NN + '055' + NB + 't', 'estimation FAOSTAT']);
    T.eq('« 275 240 t » + « minimum »', txt('min'), ['275' + NN + '240' + NB + 't', 'minimum']);
    T.eq('« +73 % »', txt('var-2017'), ['+73' + NB + '%']);
    T.eq('« −23 % »', txt('var-2018'), [MINUS + '23' + NB + '%']);
    T.eq('« −24 % »', txt('var-2021'), [MINUS + '24' + NB + '%']);
    T.eq('« +44 % » (arrondi du Canva)', txt('var-2022'), ['+44' + NB + '%']);
    T.eq('« 508 802 t » + « maximum »', txt('max'), ['508' + NN + '802' + NB + 't', 'maximum']);
    T.eq('« 454 498 t »', txt('last'), ['454' + NN + '498' + NB + 't']);
    const vis = ids => ids.every(id => L[id].shown), hid = ids => ids.every(id => !L[id].shown);
    T.ok('étiquettes de l\'état 0 visibles : estimation 2015 et 454 498 t', vis(['estimate-2015', 'last']));
    if (step === 0) T.ok('variations, minimum et maximum masqués', hid(['var-2017', 'var-2018', 'var-2021', 'var-2022', 'min', 'max']) && !/508|275 240|\+73|%/.test(s.allText.replace(/ /g, ' ').replace(/ /g, ' ')), s.allText);
    if (step === 1) T.ok('4 variations visibles, minimum et maximum masqués', vis(['var-2017', 'var-2018', 'var-2021', 'var-2022']) && hid(['min', 'max']));
    if (step === 2) T.ok('tout visible : 4 variations, minimum, maximum', vis(['var-2017', 'var-2018', 'var-2021', 'var-2022', 'min', 'max']));
    T.ok('valeurs en gras 27 px, légendes 24 px', L['estimate-2015'].lines[0].size === 27 && L['estimate-2015'].lines[1].size === 24 && L['estimate-2015'].lines[0].weight >= 700 && L['last'].lines[0].size === 27);
    T.ok('couleurs : estimation grise, variations et 454 498 t olive, légendes grises', L['estimate-2015'].lines[0].fill === GREY && L['estimate-2015'].lines[1].fill === GREY && L['var-2017'].lines[0].fill === SUGAR && L.last.lines[0].fill === SUGAR && L.min.lines[0].fill === SUGAR && L.min.lines[1].fill === GREY);
    T.ok('orange : ' + (step === 2 ? 'uniquement disque 2024 + « 508 802 t »' : 'aucun'), step === 2
      ? m.filter(k => k.fill === ORANGE || k.stroke === ORANGE).length === 1 && L.max.lines[0].fill === ORANGE && s.labels.filter(l => l.shown).flatMap(l => l.lines).filter(l => l.fill === ORANGE).length === 1
      : m.every(k => k.fill !== ORANGE && k.stroke !== ORANGE) && s.labels.filter(l => l.shown).flatMap(l => l.lines).every(l => l.fill !== ORANGE));
    T.ok('absences : 393 (FAOSTAT) · moyenne · −30 % · étiquettes sur 2019, 2020, 2023', !/393 \(FAOSTAT\)|moyenne|30\s?%/.test(s.allText) && !s.labels.some(l => [2019, 2020, 2023].includes(l.year)));
    T.ok('tous les textes du graphique ≥ 22 px et dans la scène', s.textBoxes.every(b => b.size >= 22 && b.x >= 0 && b.y >= 0 && b.r <= 1920 && b.b <= 1080), JSON.stringify(s.textBoxes.filter(b => b.size < 22 || b.x < 0 || b.r > 1920)));
  }

  T.section('info-bulles (survol)');
  await deck.go(page, ID, 2);
  const hover = async (i, y = 760) => { await page.mouse.move(bandX(i), y); await page.waitForTimeout(120); return (await grab()).tip; };
  const inScene = t => t && t.box.x >= 0 && t.box.y >= 0 && t.box.right <= 1920 && t.box.bottom <= 1080;
  let tip = await hover(0); T.ok('2015 : « estimation FAOSTAT », « 393 055 t », pas de variation', tip && /estimation FAOSTAT/.test(tip.text) && tip.text.includes('393' + NN + '055' + NB + 't') && !/% par rapport/.test(tip.text), tip && tip.text);
  T.ok('2015 : info-bulle dans la scène', inScene(tip));
  tip = await hover(1); T.ok('2016 : « 275 240 t », « minimum », −30,0 % vs estimation 2015', tip && tip.text.includes('275' + NN + '240' + NB + 't') && /minimum/.test(tip.text) && tip.text.includes(MINUS + '30,0' + NB + '%') && /estimation 2015/.test(tip.text), tip && tip.text);
  tip = await hover(2); T.ok('2017 : « 477 171 t » et « +73,4 % »', tip && tip.text.includes('477' + NN + '171' + NB + 't') && tip.text.includes('+73,4' + NB + '%'), tip && tip.text);
  tip = await hover(7); T.ok('2022 : « +43,5 % » (cohérent avec « +44 % »)', tip && tip.text.includes('+43,5' + NB + '%'), tip && tip.text);
  tip = await hover(9); T.ok('2024 : « 508 802 t », « +34,1 % », « maximum »', tip && tip.text.includes('508' + NN + '802' + NB + 't') && tip.text.includes('+34,1' + NB + '%') && /maximum/.test(tip.text), tip && tip.text);
  tip = await hover(10); T.ok('2025 : « provisoire », « 454 498 t », « −10,7 % »', tip && /provisoire/.test(tip.text) && tip.text.includes('454' + NN + '498' + NB + 't') && tip.text.includes(MINUS + '10,7' + NB + '%'), tip && tip.text);
  T.ok('2025 : info-bulle dans la scène', inScene(tip));
  await page.mouse.move(900, 20); await page.waitForTimeout(120);
  T.ok('info-bulle masquée hors du graphique', !(await grab()).tip);

  T.section('écart au record (clic / clavier)');
  const gap = (p = page) => p.evaluate(() => { const g = document.querySelector('#slide-sucre-importations .gap'); return { shown: getComputedStyle(g).display !== 'none' && g.getAttribute('display') !== 'none', text: g.querySelector('text').textContent, pressed: Array.from(document.querySelectorAll('#slide-sucre-importations rect.band')).filter(r => r.getAttribute('aria-pressed') === 'true').map(r => r.dataset.year) }; });
  T.eq('au repos : aucun écart affiché', (await gap()).shown, false);
  const REC = V[9], expect = i => fmt(REC - V[i]) + NB + 't sous le record' + MINUS + ((REC - V[i]) / REC * 100).toFixed(1).replace('.', ',') + NB + '% par rapport à 2024';
  await page.mouse.click(bandX(6), 760); await page.waitForTimeout(700);
  let g = await gap();
  T.ok('clic sur 2021 : « 193 807 t sous le record », « −38,1 % par rapport à 2024 »', g.shown && g.text === expect(6), JSON.stringify(g));
  T.eq('année sélectionnée (aria-pressed)', g.pressed, ['2021']);
  await page.mouse.click(bandX(10), 760); await page.waitForTimeout(700);
  g = await gap(); T.ok('clic sur 2025 : écart de 2025 (54 303 t)', g.shown && g.text === expect(10) && g.pressed.join() === '2025', JSON.stringify(g));
  await page.mouse.click(bandX(9), 760); await page.waitForTimeout(700);
  g = await gap(); T.ok('clic sur 2024 : « C\'est le record » + 508 802 t', g.shown && /C’est le record/.test(g.text) && g.text.includes('508' + NN + '802' + NB + 't'), JSON.stringify(g));
  await page.mouse.click(bandX(9), 760); await page.waitForTimeout(600);
  T.eq('second clic : retour (aucun écart)', [(await gap()).shown, (await gap()).pressed], [false, []]);
  await page.mouse.move(900, 20);
  // Le point de départ du focus séquentiel suit le dernier clic : le clavier est testé sur une page neuve.
  const kb = await deck.open({ query: 'test=1' });
  const grabK = () => kb.page.evaluate(grabChart, ID);
  await deck.go(kb.page, ID, 2);
  await kb.page.keyboard.press('Tab');
  let a = await kb.page.evaluate(() => ({ year: document.activeElement.dataset.year, role: document.activeElement.getAttribute('role'), label: document.activeElement.getAttribute('aria-label') }));
  T.ok('Tab entre dans le graphique sur 2015 (bouton, aria-label)', a.year === '2015' && a.role === 'button' && /2015 : 393/.test(a.label), JSON.stringify(a));
  await kb.page.keyboard.press('ArrowRight'); await kb.page.keyboard.press('ArrowRight'); await kb.page.keyboard.press('ArrowRight');
  a = await kb.page.evaluate(() => ({ year: document.activeElement.dataset.year, step: ATAY.engine.state().step, id: ATAY.engine.state().id }));
  T.ok('→ → → : 2018 ; le moteur ne change pas de slide', a.year === '2018' && a.id === ID && a.step === 2, JSON.stringify(a));
  T.ok('info-bulle au focus (2018)', ((await grabK()).tip || {}).text && /2018/.test((await grabK()).tip.text));
  await kb.page.keyboard.press('Enter'); await kb.page.waitForTimeout(700);
  g = await gap(kb.page); T.ok('Entrée : écart de 2018', g.shown && g.text === expect(3) && g.pressed.join() === '2018', JSON.stringify(g));
  await kb.page.keyboard.press('Enter'); await kb.page.waitForTimeout(600);
  T.eq('Entrée : retour', (await gap(kb.page)).shown, false);
  await kb.page.keyboard.press('Escape'); await kb.page.waitForTimeout(100);
  T.ok('Échap ferme l\'info-bulle', !(await grabK()).tip);
  T.ok('clavier : aucune erreur console', deck.errors(kb.page).length === 0, deck.errors(kb.page));
  await kb.browser.close();

  T.section('aller-retour d\'étapes (pixel pour pixel)');
  const shot = async step => { await deck.go(page, ID, step); await page.mouse.move(900, 20); return page.screenshot(); };
  const a0 = await shot(0), a1 = await shot(1), a2 = await shot(2);
  await shot(1); await shot(0); await shot(2); await shot(0);
  T.ok('0→1→2→1→0→2→0 : état 0 identique', (await shot(0)).equals(a0));
  T.ok('… état 1 identique', (await shot(1)).equals(a1));
  T.ok('… état 2 identique', (await shot(2)).equals(a2));
  T.ok('les trois états sont différents', !a0.equals(a1) && !a1.equals(a2) && !a0.equals(a2));
  await page.evaluate(() => ATAY.engine.go('sucre-importations', 'last', { animate: false })); await deck.settle(page);
  T.ok('go(…, \'last\') = état 2', (await page.screenshot()).equals(a2));

  T.section('question « À votre avis ? »');
  const pr = await page.evaluate(() => ATAY.engine.get('sucre-importations').def.predict);
  T.ok('une seule bonne réponse : 509 000 t (chiffre du titre)', pr && pr.options.filter(o => o.ok).length === 1 && pr.options.find(o => o.ok).t === '509&nbsp;000&nbsp;t' && pr.options.every(o => o.why));

  T.section('?print et mouvement réduit');
  for (const [name, o] of [['?print', { query: 'print' }], ['reduced-motion', { query: '', reducedMotion: true }]]) {
    const b2 = await deck.open(o);
    if (o.query === '') await deck.go(b2.page, ID, 2);
    else await b2.page.evaluate(() => ATAY.engine.ready);
    await b2.page.waitForTimeout(500);
    const s = await b2.page.evaluate(grabChart, ID);
    T.ok(name + ' : état final complet (11 marques, 8 étiquettes, record orange)', s.marks.filter(k => k.shown).length === 11 && s.labels.filter(l => l.shown).length === 8 && s.marks.filter(k => k.fill === ORANGE).length === 1, s.marks.filter(k => k.shown).length + ' marques, ' + s.labels.filter(l => l.shown).length + ' étiquettes');
    T.ok(name + ' : aucune erreur console', deck.errors(b2.page).length === 0, deck.errors(b2.page));
    await b2.browser.close();
  }

  T.section('1280×720 et 2560×1440');
  for (const [w, h] of [[1280, 720], [2560, 1440]]) {
    const b2 = await deck.open({ query: 'test=1', w, h });
    await deck.go(b2.page, ID, 2);
    const r = await b2.page.evaluate(() => { const c = Array.from(document.querySelectorAll('#slide-sucre-importations circle[data-series=sugar]')).find(e => e.dataset.year === '2024'); const b = c.getBoundingClientRect(); const st = document.getElementById('stage').getBoundingClientRect(); return { x: b.x + b.width / 2 - st.x, y: b.y + b.height / 2 - st.y, s: st.width / 1920 }; });
    const m24 = (await b2.page.evaluate(grabChart, ID)).marks.find(k => k.year === 2024);
    T.near(w + '×' + h + ' : scène mise à l\'échelle, point 2024 au même endroit (x)', r.x / r.s, m24.x, 1);
    T.near(w + '×' + h + ' : idem (y)', r.y / r.s, m24.y, 1);
    T.ok(w + '×' + h + ' : aucune erreur console', deck.errors(b2.page).length === 0, deck.errors(b2.page));
    await b2.browser.close();
  }

  T.section('console');
  const errs = deck.errors(page).concat(await page.evaluate(() => ATAY.engine.errors.map(e => e.id + ':' + e.phase + ':' + e.message)));
  T.ok('aucune erreur console / moteur', errs.length === 0, errs);
  await T.done(browser);
})().catch(e => { console.error(e); process.exit(1); });
