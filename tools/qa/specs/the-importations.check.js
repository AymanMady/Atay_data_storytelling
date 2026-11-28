#!/usr/bin/env node
/* Spec de fidélité de la slide « the-importations » : node tools/qa/specs/the-importations.check.js   (code de sortie 1 si un test échoue)
   Vérifie dans le DOM, contre data/the-importations.js et tools/reference/chart_specs/the-importations.md (§4, §11) :
   titre exact · 11 points du thé et 11 du café (valeurs, positions linéaires à zéro) · graduations françaises · étiquettes exactes et état de chaque étape ·
   couleurs (un seul orange) · pointillé 24/15 · anneau 2025 · absences (11,6, moyenne…) · tailles de texte ≥ 22 et textes dans la scène ·
   info-bulles (survol, clavier) · mise en évidence du café (clic / Entrée) · aller-retour d'étapes pixel pour pixel · ?print · mouvement réduit ·
   1280×720 et 2560×1440 · prédiction · console propre. */
const { deck, loadData, suite, grabChart } = require('./_lignes-lib');
const T = suite('the-importations');
const ID = 'the-importations';
const D = loadData(ID);
const NN = ' ', NB = ' ', MINUS = '−';
const rgb = hex => 'rgb(' + [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(', ') + ')';
const TEA = rgb('#086536'), ORANGE = rgb('#B9782D'), GREY = rgb('#5E5B52');
// Valeurs de référence : spec §11 (CSV quantite_t / cafe_t), indépendantes du fichier de données.
const TEA_T = [11579.346, 16164.46, 17218.443, 17452.688, 18579.591, 15805.6285, 18659.337, 17424.0784, 17327.1504, 18338.8645, 19624.79164];
const COF_T = [485.554, 788.853, 843.618, 1205.3124, 1013.644, 1037.346, 1617.9605, 777.686, 934.0505, 1609.156, 1608.373437];
const bandX = i => 354 + (i + 0.5) * (1700 - 354) / 11;      // centre de la bande de l'année i (géométrie de la slide)

(async () => {
  const { browser, page } = await deck.open({ query: 'test=1' });
  const grab = () => page.evaluate(grabChart, ID);

  for (const step of [0, 1]) {
    T.section('état ' + step + (step ? ' (= Canva 11)' : ' (= Canva 10)'));
    await deck.go(page, ID, step);
    const s = await grab();
    T.eq('titre exact', s.title, "Thé : un bond en 2016, puis une hausse lente jusqu'au record provisoire de 2025");
    T.eq('graduations Y françaises', s.ticksY, ['0', '4' + NN + '000', '8' + NN + '000', '12' + NN + '000', '16' + NN + '000', '20' + NN + '000', '24' + NN + '000']);
    T.eq('graduations X : 2015 … 2024, 2025*', s.ticksX, ['2015', '2016', '2017', '2018', '2019', '2020', '2021', '2022', '2023', '2024', '2025*']);
    T.ok('graduations ≥ 22 px', s.tickSizes.every(v => v >= 22), s.tickSizes);
    const y0 = s.gridY[0], yTop = s.gridY[s.gridY.length - 1];
    T.near('grille : 7 lignes, de 0 à 24 000', s.gridY.length, 7, 0);
    const tea = s.marks.filter(m => m.series === 'tea').sort((a, b) => a.year - b.year);
    T.eq('11 marques du thé (data-year 2015 … 2025)', tea.map(m => m.year), [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]);
    T.eq('data-value du thé = CSV', tea.map(m => m.value), TEA_T);
    T.ok('marques du thé visibles', tea.every(m => m.shown));
    tea.forEach((m, i) => T.near('position linéaire à zéro, thé ' + m.year + ' : ' + (m.value / 24000).toFixed(4), (y0 - m.y) / (y0 - yTop), TEA_T[i] / 24000, 0.004));
    T.ok('x des marques = centres de 11 bandes égales', tea.every((m, i) => Math.abs(m.x - bandX(i)) < 0.5));
    T.ok('disques du thé #086536, Ø 19 ; anneau 2025 blanc contour #B9782D 3 px, Ø 26',
      tea.slice(0, 10).every(m => m.fill === TEA && Math.abs(m.diameter - 19) < 0.01) && tea[10].stroke === ORANGE && Math.abs(tea[10].strokeWidth - 3) < 0.01 && Math.abs(tea[10].diameter + tea[10].strokeWidth - 26) < 0.01 && tea[10].fill === 'rgb(255, 255, 255)' && tea[10].provisional);
    const L = Object.fromEntries(s.labels.map(l => [l.id, l]));
    const txt = id => L[id] && L[id].lines.map(l => l.text);
    T.eq('« 11 579 t » + « minimum »', txt('min'), ['11' + NN + '579' + NB + 't', 'minimum']);
    T.eq('« +40 % »', txt('var-2016'), ['+40' + NB + '%']);
    T.eq('« −15 % »', txt('var-2020'), [MINUS + '15' + NB + '%']);
    T.eq('« +18 % »', txt('var-2021'), ['+18' + NB + '%']);
    T.eq('« 19 625 t » + « record* »', txt('record'), ['19' + NN + '625' + NB + 't', 'record*']);
    T.ok('étiquettes du thé visibles', ['min', 'var-2016', 'var-2020', 'var-2021', 'record'].every(id => L[id].shown));
    T.ok('valeurs en gras 27 px vert #086536 (record : orange), légendes 24 px gris', L.min.lines[0].fill === TEA && L.min.lines[0].size === 27 && L.min.lines[0].weight >= 700 && L.min.lines[1].fill === GREY && L.min.lines[1].size === 24
      && L['var-2016'].lines[0].fill === TEA && L.record.lines[0].fill === ORANGE && L.record.lines[1].fill === GREY);
    const cafe = s.marks.filter(m => m.series === 'coffee').sort((a, b) => a.year - b.year);
    const tail = s.lines.find(l => /tail/.test(l.cls)), main = s.lines.find(l => /line-tea/.test(l.cls));
    T.eq('segment 2024 → 2025* pointillé 24 15, reste plein', [tail.dash, main.dash], ['24 15', null]);
    T.ok('trait du thé 6 px #086536', main.width === 6 && main.stroke === TEA);
    T.ok('absences : 11,6 · moyenne · maximum (provisoire)', !/11,6|moyenne|maximum \(provisoire\)/.test(s.allText));
    T.ok('un seul orange : anneau 2025 + « 19 625 t »', s.marks.filter(m => m.stroke === ORANGE).length === 1 && s.labels.filter(l => l.shown).flatMap(l => l.lines).filter(l => l.fill === ORANGE).length === 1);
    T.ok('tous les textes du graphique ≥ 22 px et dans la scène', s.textBoxes.every(b => b.size >= 22 && b.x >= 0 && b.y >= 0 && b.r <= 1920 && b.b <= 1080), JSON.stringify(s.textBoxes.filter(b => b.size < 22 || b.x < 0 || b.r > 1920)));
    if (step === 0) {
      T.ok('café absent : aucun disque visible, étiquettes « café » masquées', cafe.every(m => !m.shown) && !L['cafe-2015'].shown && !L['cafe-2025'].shown && !/café :/.test(s.allText));
      T.near('échelle de l\'état 0 : y(0) = 874,5 et y(24 000) = 344,5 (Canva 10)', y0, 874.5, 0.5); T.near('y(24 000)', yTop, 344.5, 0.5);
    } else {
      T.eq('11 points du café (data-value) = CSV', cafe.map(m => m.value), COF_T);
      T.ok('café visible, gris #5E5B52, Ø 11', cafe.every(m => m.shown && m.fill === GREY && Math.abs(m.diameter - 11) < 0.01));
      cafe.forEach((m, i) => T.near('position linéaire à zéro, café ' + m.year, (y0 - m.y) / (y0 - yTop), COF_T[i] / 24000, 0.004));
      T.eq('« café : 486 t »', txt('cafe-2015'), ['café : 486' + NB + 't']);
      T.eq('« 1 608 t »', txt('cafe-2025'), ['1' + NN + '608' + NB + 't']);
      T.ok('étiquettes du café visibles, grises 24 px', L['cafe-2015'].shown && L['cafe-2025'].shown && L['cafe-2015'].lines[0].fill === GREY && L['cafe-2015'].lines[0].size === 24);
      T.near('échelle de l\'état 1 : y(0) = 901,5 (Canva 11)', y0, 901.5, 0.5); T.near('y(24 000) = 332,0', yTop, 332, 0.5);
      T.ok('le thé garde son anneau et son pointillé à l\'état 1 (statut provisoire conservé)', tea[10].stroke === ORANGE && tail.shown);
    }
  }

  T.section('info-bulles (survol)');
  const hover = async (i, y = 600) => { await page.mouse.move(bandX(i), y); await page.waitForTimeout(120); return (await grab()).tip; };
  let tip = await hover(1);
  T.ok('2016 : « 16 164 t », « +39,6 % », « Café : 789 t »', tip && tip.text.includes('16' + NN + '164' + NB + 't') && tip.text.includes('+39,6' + NB + '%') && tip.text.includes('Café') && tip.text.includes('789' + NB + 't'), tip && tip.text);
  T.ok('l\'info-bulle ne dépasse pas la scène', tip && tip.box.x >= 0 && tip.box.y >= 0 && tip.box.right <= 1920 && tip.box.bottom <= 1080);
  tip = await hover(5); T.ok('2020 : « 15 806 t » et « −14,9 % »', tip && tip.text.includes('15' + NN + '806' + NB + 't') && tip.text.includes(MINUS + '14,9' + NB + '%'), tip && tip.text);
  tip = await hover(10); T.ok('2025 : « 19 625 t », « provisoire », « +7,0 % »', tip && tip.text.includes('19' + NN + '625' + NB + 't') && /provisoire/.test(tip.text) && tip.text.includes('+7,0' + NB + '%'), tip && tip.text);
  T.ok('2025 : tout dans la scène', tip && tip.box.right <= 1920 && tip.box.bottom <= 1080);
  tip = await hover(0); T.ok('2015 : « 11 579 t » + « minimum », pas de variation', tip && tip.text.includes('11' + NN + '579' + NB + 't') && /minimum/.test(tip.text) && !/par rapport/.test(tip.text), tip && tip.text);
  await page.mouse.move(900, 20); await page.waitForTimeout(120);
  T.ok('info-bulle masquée hors du graphique', !(await grab()).tip);
  await deck.go(page, ID, 0);
  tip = await hover(1); T.ok('état 0 : pas de ligne « Café » dans l\'info-bulle', tip && !/Café/.test(tip.text), tip && tip.text);
  await page.mouse.move(900, 20);

  T.section('clavier');
  await deck.go(page, ID, 1);
  await page.keyboard.press('Tab');
  let a = await page.evaluate(() => { const e = document.activeElement; return { year: e.dataset && e.dataset.year, label: e.getAttribute('aria-label') }; });
  T.ok('Tab entre dans le graphique sur 2015', a.year === '2015' && /2015 : 11/.test(a.label), JSON.stringify(a));
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight');
  a = await page.evaluate(() => ({ year: document.activeElement.dataset.year, step: ATAY.engine.state().step, id: ATAY.engine.state().id }));
  T.ok('→ → : 2017 ; le moteur ne change pas de slide', a.year === '2017' && a.id === ID && a.step === 1, JSON.stringify(a));
  T.ok('info-bulle au focus (2017)', ((await grab()).tip || {}).text && /2017/.test((await grab()).tip.text));
  await page.keyboard.press('End'); a = await page.evaluate(() => document.activeElement.dataset.year); T.eq('Fin : 2025', a, '2025');
  await page.keyboard.press('Escape'); await page.waitForTimeout(100);
  T.ok('Échap ferme l\'info-bulle', !(await grab()).tip);
  await page.keyboard.press('Tab');
  a = await page.evaluate(() => document.activeElement.getAttribute('aria-label'));
  T.ok('Tab suivant : bouton « café »', /^Café/.test(a), a);
  const pressed = () => page.evaluate(() => document.querySelector('#slide-the-importations .cafe-btn').getAttribute('aria-pressed'));
  const vals = () => page.evaluate(() => Array.from(document.querySelectorAll('#slide-the-importations .cafe-val')).filter(t => t.getAttribute('display') !== 'none' && +t.getAttribute('opacity') > 0.9).map(t => t.textContent));
  await page.keyboard.press('Enter'); await page.waitForTimeout(600);
  T.eq('Entrée : café mis en évidence (aria-pressed)', await pressed(), 'true');
  T.eq('9 valeurs intermédiaires du café affichées', await vals(), D.coffee.slice(1, 10).map(c => c.label));
  await page.keyboard.press('Enter'); await page.waitForTimeout(600);
  T.eq('Entrée : retour', [await pressed(), (await vals()).length], ['false', 0]);

  T.section('mise en évidence du café (clic)');
  await page.evaluate(() => document.activeElement.blur());
  const c18 = (await grab()).marks.find(m => m.series === 'coffee' && m.year === 2018);
  await page.mouse.click(c18.x + 50, c18.y + 4); await page.waitForTimeout(600);
  T.eq('clic sur la courbe : mise en évidence', await pressed(), 'true');
  const w = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('#slide-the-importations .line-coffee')).strokeWidth));
  T.near('courbe du café à 6 px', w, 6, 0.1);
  await page.mouse.click(c18.x + 50, c18.y + 4); await page.waitForTimeout(600);
  T.eq('second clic : retour', await pressed(), 'false');
  await page.mouse.move(900, 20);

  T.section('aller-retour d\'étapes (pixel pour pixel)');
  const shot = async step => { await deck.go(page, ID, step); await page.mouse.move(900, 20); return page.screenshot(); };
  const a0 = await shot(0), a1 = await shot(1);
  await shot(0); await shot(1); await shot(0);
  T.ok('0 → 1 → 0 → 1 → 0 : état 0 identique', (await shot(0)).equals(a0));
  T.ok('… et état 1 identique', (await shot(1)).equals(a1));
  T.ok('les états 0 et 1 diffèrent', !a0.equals(a1));
  await page.evaluate(() => ATAY.engine.go('the-importations', 1, { animate: false }));
  await page.evaluate(() => ATAY.engine.go('the-importations', 0, { animate: false })); await deck.settle(page);
  T.ok('retour 1 → 0 par go() : identique', (await page.screenshot()).equals(a0));

  T.section('question « À votre avis ? »');
  const pr = await page.evaluate(() => ATAY.engine.get('the-importations').def.predict);
  T.ok('une seule bonne réponse : « +40 % » (chiffre du graphique)', pr && pr.options.filter(o => o.ok).length === 1 && pr.options.find(o => o.ok).t === '+40&nbsp;%' && pr.options.every(o => o.why));

  T.section('?print et mouvement réduit');
  for (const [name, o] of [['?print', { query: 'print' }], ['reduced-motion', { query: '', reducedMotion: true }]]) {
    const b2 = await deck.open(o);
    if (o.query === '') await deck.go(b2.page, ID, 1);
    else await b2.page.evaluate(() => ATAY.engine.ready);
    await b2.page.waitForTimeout(500);
    const s = await b2.page.evaluate(grabChart, ID);
    T.ok(name + ' : état final complet (café, 5 + 2 étiquettes, anneau)', s.marks.filter(m => m.shown).length === 22 && s.labels.filter(l => l.shown).length === 7, s.marks.filter(m => m.shown).length + ' marques, ' + s.labels.filter(l => l.shown).length + ' étiquettes');
    T.ok(name + ' : aucune erreur console', deck.errors(b2.page).length === 0, deck.errors(b2.page));
    await b2.browser.close();
  }

  T.section('1280×720 et 2560×1440');
  for (const [w, h] of [[1280, 720], [2560, 1440]]) {
    const b2 = await deck.open({ query: 'test=1', w, h });
    await deck.go(b2.page, ID, 1);
    const sc = await b2.page.evaluate(() => ATAY.engine.scale);
    const r = await b2.page.evaluate(() => { const c = Array.from(document.querySelectorAll('#slide-the-importations circle[data-series=tea]')).find(e => e.dataset.year === '2016'); const b = c.getBoundingClientRect(); const st = document.getElementById('stage').getBoundingClientRect(); return { x: (b.x + b.width / 2 - st.x), y: (b.y + b.height / 2 - st.y), sw: st.width }; });
    const m16 = (await b2.page.evaluate(grabChart, ID)).marks.find(m => m.series === 'tea' && m.year === 2016);
    T.near(w + '×' + h + ' : scène mise à l\'échelle, point 2016 au même endroit (x)', r.x / (r.sw / 1920), m16.x, 1);
    T.near(w + '×' + h + ' : idem (y)', r.y / (r.sw / 1920), m16.y, 1);
    T.ok(w + '×' + h + ' : aucune erreur console', deck.errors(b2.page).length === 0, deck.errors(b2.page));
    await b2.browser.close();
  }

  T.section('console');
  const errs = deck.errors(page).concat(await page.evaluate(() => ATAY.engine.errors.map(e => e.id + ':' + e.phase + ':' + e.message)));
  T.ok('aucune erreur console / moteur', errs.length === 0, errs);
  await T.done(browser);
})().catch(e => { console.error(e); process.exit(1); });
