#!/usr/bin/env node
/* Vérifie la slide « merci » (clôture, recette HARVEST R5 « THANK YOU ») : textes d'origine, mise en page, entrée animée, interactions, états.
   Usage : node tools/qa/specs/merci.check.js [--keep]   (captures dans tools/qa/out/merci/)  — code de sortie 1 si un test échoue.

   Ce qui est vérifié :
     1. fidélité     : « MERCI » (1er mot de la dernière phrase du script oral) en Vidaloka 208,73 px blanc centré, « Des questions ? », signature
                       « Béchir Mady · @Data storytelling · ATAY — Un pays qui carbure au thé et au sucre » (éléments de la couverture Canva), fond olive,
                       cadre blanc 4 px (106 → 1814 × 106 → 974), navigation blanche, aucun chevauchement, boutons nommés ;
     2. état final   : tout visible et immobile (?test), aller-retour identique au pixel près ;
     3. entrée       : cadre qui se trace, navigation, lettres de MERCI en cascade avec rebond, verre, sous-titre, signature, aide « R », feuilles qui dérivent,
                       vapeur ; rejouée à l'identique au retour ;
     4. interactions : clic = gerbe de feuilles (y compris dans la zone de bord, sans changer de slide), clic sur le mot (gerbe + vague de lettres), clic /
                       Entrée sur le verre (bouffée de vapeur), touche R = couverture (liée seulement quand la slide est active), bouton « Revenir à la
                       couverture », navigation des verres, parallaxe à trois profondeurs ;
     5. robustesse   : mouvement réduit, ?print, 1280×720 et 2560×1440, sortie propre (vapeur arrêtée, touche R libérée), console propre. */
const L = require('./_clotureB-lib');
const { deck, runner, meanDiff, meanDiffScaled, outDir, RACINE } = L;
const fs = require('fs');
const path = require('path');

const ID = 'merci';
const SIGNATURE = 'Béchir Mady · @Data storytelling · ATAY — Un pays qui carbure au thé et au sucre';

const MEASURE = () => {
  const root = document.querySelector('#slide-merci'), sc = ATAY.engine.scale || 1, st = document.querySelector('#stage').getBoundingClientRect();
  const norm = s => s.replace(/[ ]/g, ' ').replace(/\s+/g, ' ').trim();
  const box = el => { const b = el.getBoundingClientRect(); return { left: (b.left - st.left) / sc, top: (b.top - st.top) / sc, width: b.width / sc, height: b.height / sc, right: (b.right - st.left) / sc, bottom: (b.bottom - st.top) / sc }; };
  const textBox = el => { const r = document.createRange(); r.selectNodeContents(el); return box({ getBoundingClientRect: () => r.getBoundingClientRect() }); };
  const cs = (el, p) => getComputedStyle(el)[p];
  const hero = root.querySelector('.h-hero'), sub = root.querySelector('.h-sub'), sign = root.querySelector('.m-sign'), back = root.querySelector('.m-back'), glass = root.querySelector('.m-glass');
  const rect = root.querySelector('.h-frame-rect'), scene = root.querySelector('.h-scene');
  return {
    hero: { sr: norm(hero.querySelector('.sr-only').textContent), letters: Array.from(hero.querySelectorAll('.ia-ch')).map(c => c.textContent), font: cs(hero, 'fontFamily'), size: parseFloat(cs(hero, 'fontSize')), color: cs(hero, 'color'), box: textBox(hero.querySelector('.ia-word')) },
    sub: { text: norm(sub.textContent), box: textBox(sub), size: parseFloat(cs(sub, 'fontSize')), color: cs(sub, 'color') },
    sign: { text: norm(sign.textContent), box: textBox(sign), size: parseFloat(cs(sign, 'fontSize')), color: cs(sign, 'color') },
    back: { text: norm(back.textContent), tag: back.tagName, go: back.getAttribute('data-go'), label: back.getAttribute('aria-label'), box: box(back), size: parseFloat(cs(back, 'fontSize')), weight: cs(back, 'fontWeight') },
    glass: { tag: glass.tagName, label: glass.getAttribute('aria-label'), box: box(glass), img: glass.querySelector('img').getAttribute('src') },
    frame: { stroke: rect.getAttribute('stroke'), width: +rect.getAttribute('stroke-width'), box: box(rect.ownerSVGElement.parentElement) },
    bg: cs(scene, 'backgroundColor'), nav: { light: !!root.querySelector('.hv-nav--light'), color: cs(root.querySelector('.hv-nav-link'), 'color'), links: Array.from(root.querySelectorAll('.hv-nav-link')).map(l => norm(l.textContent)) },
    leaves: Array.from(root.querySelectorAll('.h-leaf')).map(l => ({ parallax: +l.getAttribute('data-parallax'), loop: l.getAttribute('data-loop'), box: box(l) })),
    noNav: root.hasAttribute('data-no-nav')
  };
};

const FINAL_STATE = () => {
  const root = document.querySelector('#slide-merci');
  const animated = Array.from(root.querySelectorAll('[data-anim]'));
  const hidden = animated.filter(e => !e.classList.contains('is-in') || parseFloat(getComputedStyle(e).opacity) < 0.99).map(e => e.className.baseVal || e.className);
  const anims = root.getAnimations({ subtree: true });
  const rect = root.querySelector('.h-frame-rect');
  const letters = Array.from(root.querySelectorAll('.ia-ch')).map(c => [getComputedStyle(c).translate, getComputedStyle(c).rotate, getComputedStyle(c).opacity]);
  return {
    animated: animated.length, hidden,
    running: anims.filter(a => a.effect && a.effect.getComputedTiming().iterations !== Infinity && a.playState === 'running').length,
    infinite: anims.filter(a => a.effect && a.effect.getComputedTiming().iterations === Infinity).length,
    wisps: root.querySelectorAll('.atay-wisp').length, confetti: root.querySelectorAll('.atay-leaf').length,
    dash: parseFloat(getComputedStyle(rect).strokeDashoffset) || 0,
    lettersAtRest: letters.every(l => /^(0px 0px|none|0px)$/.test(l[0]) && /^(0deg|none)$/.test(l[1]) && l[2] === '1')
  };
};

const SAMPLE_INTRO = async ([id]) => {
  ATAY.engine.build(id);
  const root = document.querySelector('#slide-' + id), samples = [];
  const letters = Array.from(root.querySelectorAll('.ia-ch')), rect = root.querySelector('.h-frame-rect'), brand = root.querySelector('.hv-nav-brand');
  const sub = root.querySelector('.h-sub'), sign = root.querySelector('.m-sign'), glass = root.querySelector('.m-glass'), back = root.querySelector('.m-back');
  const leafImgs = Array.from(root.querySelectorAll('.h-leaf img'));
  const op = e => parseFloat(getComputedStyle(e).opacity);
  const ty = e => { const m = /(-?[\d.]+)px\s+(-?[\d.]+)px/.exec(getComputedStyle(e).translate); return m ? parseFloat(m[2]) : 0; };
  const t0 = performance.now();
  const one = () => samples.push({
    t: performance.now() - t0, dash: parseFloat(getComputedStyle(rect).strokeDashoffset) || 0, brand: op(brand), letters: letters.map(op), letterY: letters.map(ty),
    letterRot: letters.map(l => parseFloat(getComputedStyle(l).rotate) || 0), sub: op(sub), sign: op(sign), glass: op(glass), back: op(back),
    leafT: leafImgs.map(i => Math.abs(ty(i))), leafOp: leafImgs.map(op), wisps: root.querySelectorAll('.m-steam .atay-wisp').length
  });
  let stop = false;
  (function loop() { one(); if (!stop) requestAnimationFrame(loop); })();
  ATAY.engine.go(id, 0, { animate: true });
  await new Promise(r => setTimeout(r, 400));
  await ATAY.engine.settled(30000);
  await new Promise(r => setTimeout(r, 1500));            // la vapeur démarre à 2,1 s (nominal)
  one(); stop = true;
  return samples;
};

function analyseIntro(all, speed) {
  const out = [];
  const i0 = all.findIndex(s => s.letters.every(o => o === 0) && s.sub === 0 && s.sign === 0);
  if (i0 < 0) return [['l’entrée a bien démarré (tout caché au début)', false, all.slice(0, 2)]];
  const S = all.slice(i0), last = S[S.length - 1];
  const first = f => { const s = S.find(f); return s ? s.t : Infinity; };
  const tL = S[0].letters.map((_, i) => first(s => s.letters[i] > 0.05));
  const tFrame = first(s => s.dash > 0 && s.dash < Math.max(...S.map(x => x.dash)) - 1), tBrand = first(s => s.brand > 0.05);
  const tGlass = first(s => s.glass > 0.05), tSub = first(s => s.sub > 0.05), tSign = first(s => s.sign > 0.05), tBack = first(s => s.back > 0.05), tWisp = first(s => s.wisps > 0);
  out.push(['cadre blanc : le trait se dessine (dashoffset > 1000 au début, 0 à la fin)', Math.max(...S.map(x => x.dash)) > 1000 && last.dash === 0, Math.max(...S.map(x => x.dash))]);
  out.push(['ordre : cadre → navigation → 1re lettre → verre → sous-titre → signature → aide « R »', tFrame < tBrand && tBrand < tL[0] && tL[0] < tGlass && tGlass < tSub && tSub < tSign && tSign < tBack, { tFrame, tBrand, tL0: tL[0], tGlass, tSub, tSign, tBack }]);
  out.push(['lettres : M, E, R, C, I entrent une à une, dans l’ordre', tL.every((t, i) => i === 0 || t > tL[i - 1]) && tL[4] - tL[0] > 250 / speed * 0.5, tL.map(Math.round)]);
  out.push(['lettres : montent en pivotant (translation ≥ 50 px, rotation ≥ 2° au début)', Math.max(...S.map(s => Math.max(...s.letterY))) >= 50 && Math.max(...S.map(s => Math.max(...s.letterRot.map(Math.abs)))) >= 2]);
  out.push(['lettres : rebond (dépassent brièvement leur position finale vers le haut)', S.some(s => s.letterY.some(y => y < -0.5))]);
  out.push(['lettres : fondu (opacités intermédiaires), pas d’apparition sèche', S.some(s => s.letters.some(o => o > 0.05 && o < 0.95))]);
  out.push(['feuilles : dérivent depuis les coins (décalage ≥ 100 px au départ, 0 à l’arrivée)', Math.max(...S.map(s => Math.max(...s.leafT))) >= 100 && last.leafT.every(v => v < 0.5)]);
  out.push(['verre : monte en fondu (opacités intermédiaires)', S.some(s => s.glass > 0.05 && s.glass < 0.95)]);
  out.push(['vapeur : s’élève du verre une fois celui-ci posé (à 2,1 s nominal)', tWisp > tGlass && last.wisps >= 4, { tWisp, tGlass, wisps: last.wisps }]);
  out.push(['tout est visible à la fin', last.letters.every(o => o === 1) && last.sub === 1 && last.sign === 1 && last.glass === 1 && last.back === 1 && last.brand === 1]);
  return out;
}

(async () => {
  const { test, near, section, summary } = runner(ID);
  const OUT = outDir(ID), png = n => path.join(OUT, `${ID}-${n}.png`);
  const allErrors = [];
  console.log('\n▶ ' + ID + ' (slide nouvelle, HARVEST R5)');

  // sources des textes : script oral et couverture Canva (lus indépendamment du script de données)
  const script = fs.readFileSync(path.join(RACINE, 'src', 'script_oral.py'), 'utf8');
  const farewell = /(Merci, je suis prêt pour vos questions\.)",\s*\n\s*graphique=/.exec(script);
  const cover = fs.readFileSync(path.join(RACINE, 'presentation_web', 'tools', 'reference', 'pptx_unzipped', 'ppt', 'slides', 'slide1.xml'), 'utf8');
  const WORD = farewell ? farewell[1].split(',')[0].toLocaleUpperCase('fr-FR') : '?';

  /* ── 1. fidélité ───────────────────────────────────────────────────────────────────────────────────────────── */
  section('1. fidélité (?test, 1920×1080)');
  let { browser, page } = await deck.open({ query: 'test=1' });
  const fe = (await deck.flow(page)).find(s => s.id === ID);
  test('slide dans le flux : titre « Merci — Des questions ? », 0 étape, section 4', fe && fe.title === 'Merci — Des questions ?' && fe.steps === 0 && fe.section === 4, fe);
  const def = await page.evaluate(() => { const f = ATAY.engine.flow().find(s => s.id === 'merci'); return { transition: f.transition, tier: f.tier, kind: f.kind }; });
  test('transition d’entrée « wipe », tier core, kind closing (dernière slide)', def.transition === 'wipe' && def.tier === 'core' && def.kind === 'closing', def);
  test('dernière slide du flux', (await deck.flow(page)).slice(-1)[0].id === ID);
  await deck.go(page, ID, 0);
  const M = await page.evaluate(MEASURE);
  test('mot géant « ' + WORD + ' » = 1er mot de la dernière phrase du script oral (« Merci, je suis prêt pour vos questions. »), 5 lettres M E R C I', farewell && M.hero.sr === WORD && M.hero.letters.join('') === WORD, M.hero);
  test('mot géant : Vidaloka 208,73 px blanc', /Vidaloka/.test(M.hero.font) && near(M.hero.size, 208.73, 0.1) && M.hero.color === 'rgb(255, 255, 255)', M.hero);
  test('mot géant centré sur la scène (centre x = 960 ± 3, entièrement dans le cadre)', near((M.hero.box.left + M.hero.box.right) / 2, 960, 3) && M.hero.box.left > 150 && M.hero.box.right < 1770, M.hero.box);
  test('sous-titre « Des questions ? » centré, Work Sans 40 px blanc', M.sub.text === 'Des questions ?' && near((M.sub.box.left + M.sub.box.right) / 2, 960, 3) && near(M.sub.size, 40, 0.2) && M.sub.color === 'rgb(255, 255, 255)', M.sub);
  test('signature exacte : « ' + SIGNATURE + ' » (couverture : @Data storytelling, BECHIR MADY, ATAY, Un pays…)', M.sign.text === SIGNATURE
    && /@Data storytelling/.test(cover) && /BECHIR MADY/.test(cover) && /<a:t>ATAY<\/a:t>/.test(cover) && /ys qui carbure au thé et au sucre/.test(cover), M.sign.text);
  test('signature centrée, 30 px blanc', near((M.sign.box.left + M.sign.box.right) / 2, 960, 4) && near(M.sign.size, 30, 0.2) && M.sign.color === 'rgb(255, 255, 255)', M.sign);
  test('fond olive #648B33 ; cadre blanc 4 px (trait SVG #fff), de (106, 106) à (1814, 974)', M.bg === 'rgb(100, 139, 51)' && /^#fff/i.test(M.frame.stroke) && M.frame.width === 4
    && near(M.frame.box.left, 106, 1) && near(M.frame.box.top, 106, 1) && near(M.frame.box.right, 1814, 1) && near(M.frame.box.bottom, 974, 1), M.frame);
  test('navigation blanche : « ATAY » + 1er / 2e / 3e verre, aucun verre « courant » (conclusion)', M.nav.light && M.nav.color === 'rgb(255, 255, 255)' && M.nav.links.join(',') === '1er verre,2e verre,3e verre', M.nav);
  test('verre de thé : <button> nommé (vapeur), image glass.webp', M.glass.tag === 'BUTTON' && /vapeur/.test(M.glass.label) && /glass\.webp$/.test(M.glass.img), M.glass);
  test('aide « R » : <button data-go="title"> nommé, texte « Revenir à la couverture », 22 px gras (texte « large » : contraste blanc / olive 3,95:1 ≥ 3:1)', M.back.tag === 'BUTTON' && M.back.go === 'title' && /Revenir à la couverture/.test(M.back.text) && /couverture/.test(M.back.label) && near(M.back.size, 22, 0.1) && +M.back.weight >= 700, M.back);
  const inFrame = b => b.left >= 106 && b.right <= 1814 && b.top >= 106 && b.bottom <= 974;
  test('hero, sous-titre, signature, verre et aide dans le cadre', [M.hero.box, M.sub.box, M.sign.box, M.glass.box, M.back.box].every(inFrame), [M.hero.box, M.sub.box, M.sign.box, M.glass.box, M.back.box].map(inFrame));
  const hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  const boxes = { hero: M.hero.box, sub: M.sub.box, sign: M.sign.box, glass: M.glass.box, back: M.back.box };
  const clashes = [];
  Object.keys(boxes).forEach((a, i) => Object.keys(boxes).forEach((b, j) => { if (j > i && hit(boxes[a], boxes[b])) clashes.push(a + '/' + b); }));
  test('aucun chevauchement entre mot, sous-titre, signature, verre et aide', clashes.length === 0, clashes);
  test('4 feuilles à 4 profondeurs de parallaxe distinctes, toutes en balancement (sway)', M.leaves.length === 4 && new Set(M.leaves.map(l => l.parallax)).size === 4 && M.leaves.every(l => l.loop === 'sway' && l.parallax > 0), M.leaves);
  test('un clic sur la slide ne navigue pas (data-no-nav : confettis, pas « slide précédente »)', M.noNav);
  await deck.shot(page, png('final'));
  allErrors.push(...deck.errors(page));

  /* ── 2. état final ─────────────────────────────────────────────────────────────────────────────────────────── */
  section('2. état final (?test)');
  const f = await page.evaluate(FINAL_STATE);
  test('tout est visible (' + f.animated + ' éléments animés, aucun caché)', f.animated >= 12 && f.hidden.length === 0, f.hidden);
  test('rien ne bouge : aucune animation, aucune vapeur ni feuille volante, trait entier, lettres au repos', f.running === 0 && f.infinite === 0 && f.wisps === 0 && f.confetti === 0 && f.dash === 0 && f.lettersAtRest, f);
  await deck.go(page, 'plan', 0); await deck.go(page, ID, 0);
  await deck.shot(page, png('final-bis'));
  test('aller-retour (plan → merci) : état final identique au pixel près', meanDiff(png('final'), png('final-bis')) === 0, meanDiff(png('final'), png('final-bis')));
  allErrors.push(...deck.errors(page)); await browser.close();

  /* ── 3. entrée animée ──────────────────────────────────────────────────────────────────────────────────────── */
  section('3. entrée animée (?speed=0.5, navigation « wipe » depuis le plan)');
  const SPEED = 0.5;
  ({ browser, page } = await deck.open({ query: 'speed=' + SPEED }));
  await page.evaluate(() => ATAY.engine.go('plan', 0, { animate: false })); await deck.settle(page);
  const s1 = await page.evaluate(SAMPLE_INTRO, [ID]);
  analyseIntro(s1, SPEED).forEach(([name, ok, detail]) => test('1re entrée — ' + name, ok, detail));
  test('1re entrée : ' + s1.length + ' images échantillonnées', s1.length > 60, s1.length);
  await page.evaluate(() => ATAY.engine.go('plan', 0, { animate: false })); await deck.settle(page);
  const s2 = await page.evaluate(SAMPLE_INTRO, [ID]);
  const a2 = analyseIntro(s2, SPEED);
  test('2e entrée (après un aller-retour) : mêmes contrôles réussis (' + a2.filter(a => a[1]).length + '/' + a2.length + ')', a2.every(a => a[1]), a2.filter(a => !a[1]).map(a => a[0]));
  const fa = await page.evaluate(FINAL_STATE);
  test('après l’entrée : tout visible, rien de résiduel (hors boucles ambiantes : 4 feuilles, bloc, vapeur)', fa.hidden.length === 0 && fa.running === 0 && fa.lettersAtRest, fa);
  test('boucles ambiantes actives (balancement des 4 feuilles + vapeur : ≥ 8 animations infinies)', fa.infinite >= 8, fa.infinite);
  await deck.shot(page, png('entered'));
  allErrors.push(...deck.errors(page)); await browser.close();

  /* ── 4. interactions ───────────────────────────────────────────────────────────────────────────────────────── */
  section('4. interactions (mouvement actif)');
  ({ browser, page } = await deck.open({ query: 'mode=present' }));
  await page.evaluate(() => ATAY.engine.go('plan', 0, { animate: false })); await deck.settle(page);
  await page.evaluate(i => ATAY.engine.go(i, 0, { animate: false }), ID); await deck.settle(page);
  await page.waitForTimeout(500);
  const toClient = (x, y) => page.evaluate(([x, y]) => { const st = document.querySelector('#stage').getBoundingClientRect(), sc = ATAY.engine.scale; return { x: st.left + x * sc, y: st.top + y * sc }; }, [x, y]);
  const counts = () => page.evaluate(() => ({ confetti: document.querySelectorAll('#slide-merci .atay-leaf').length, layers: document.querySelectorAll('#slide-merci .m-steam > .atay-steam').length, wisps: document.querySelectorAll('#slide-merci .m-steam .atay-wisp').length, id: ATAY.engine.state().id }));
  const steam0 = await counts();
  test('arrivée sans animation (retour arrière, lien) : vapeur ambiante tout de suite (4 volutes)', steam0.layers === 1 && steam0.wisps === 4, steam0);
  // clic sur le fond
  let p = await toClient(500, 300);
  await page.mouse.click(p.x, p.y); await page.waitForTimeout(150);
  let c = await counts();
  test('clic sur le fond de la slide : gerbe de feuilles (confettis)', c.confetti >= 20 && c.id === ID, c);
  await page.waitForTimeout(3000);
  c = await counts();
  test('les confettis disparaissent d’eux-mêmes', c.confetti === 0, c);
  // clic dans la zone de bord gauche (12 %) : confettis, pas de navigation
  p = await toClient(60, 540);
  await page.mouse.click(p.x, p.y); await page.waitForTimeout(150);
  c = await counts();
  test('clic dans la zone de bord gauche : confettis, on reste sur la slide (pas de retour arrière)', c.confetti >= 20 && c.id === ID, c);
  await page.waitForTimeout(2800);
  // clic sur le mot géant
  p = await toClient(960, 470);
  await page.mouse.click(p.x, p.y); await page.waitForTimeout(200);
  const hero = await page.evaluate(() => ({ confetti: document.querySelectorAll('#slide-merci .atay-leaf').length, wave: Array.from(document.querySelectorAll('#slide-merci .ia-ch')).filter(c => c.getAnimations().length > 0).length }));
  test('clic sur le mot géant : gerbe de feuilles (une seule : pas de doublon) + vague sur les 5 lettres', hero.confetti >= 20 && hero.confetti <= 45 && hero.wave === 5, hero);
  await page.waitForTimeout(2800);
  // survol d'une lettre et du verre
  p = await toClient(700, 480);
  await page.mouse.move(p.x, p.y); await page.waitForTimeout(600);
  const hl = await page.evaluate(() => Array.from(document.querySelectorAll('#slide-merci .ia-ch')).map(c => getComputedStyle(c).translate));
  test('survol du mot : une lettre se soulève', hl.some(t => /^0px -[1-9]/.test(t)), hl);
  const gc = await page.evaluate(() => { const b = document.querySelector('#slide-merci .m-glass').getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
  await page.mouse.move(gc.x, gc.y); await page.waitForTimeout(600);
  const hg = await page.evaluate(() => getComputedStyle(document.querySelector('#slide-merci .m-glass')).translate);
  test('survol du verre : il se soulève (≈ 8 px)', /^0px -[5-9]/.test(hg), hg);
  // clic sur le verre : bouffée de vapeur
  const before = await counts();
  await page.mouse.click(gc.x, gc.y); await page.waitForTimeout(250);
  c = await counts();
  test('clic sur le verre : bouffée de vapeur (une couche de volutes en plus) + feuilles', c.layers === before.layers + 1 && c.confetti >= 10 && c.id === ID, { before, c });
  await page.waitForTimeout(2800);
  c = await counts();
  test('la bouffée disparaît d’elle-même (la vapeur ambiante reste)', c.layers === 1 && c.wisps === 4, c);
  await page.focus('#slide-merci .m-glass'); await page.keyboard.press('Enter'); await page.waitForTimeout(250);
  c = await counts();
  test('clavier : Entrée sur le verre focalisé = bouffée de vapeur', c.layers === 2, c);
  await page.waitForTimeout(2800);
  await page.evaluate(() => document.activeElement.blur());
  // parallaxe : trois profondeurs
  await page.mouse.move(1500, 900); await page.waitForTimeout(100); await page.mouse.move(1700, 1000); await page.waitForTimeout(900);
  const par = await page.evaluate(() => Array.from(document.querySelectorAll('#slide-merci .h-leaf')).map(l => ({ cls: l.className.replace('h-leaf ', ''), d: +l.getAttribute('data-parallax'), x: Math.abs(parseFloat((getComputedStyle(l).translate.split(' ')[0]) || 0)) })));
  const sorted = par.slice().sort((a, b) => a.d - b.d);
  test('parallaxe : le déplacement de la souris décale les feuilles, d’autant plus que leur profondeur est grande', sorted.every((l, i) => i === 0 || l.x >= sorted[i - 1].x - 0.2) && sorted[3].x > sorted[0].x + 1, par);
  // touche R
  await page.keyboard.press('r'); await page.waitForTimeout(1600);
  test('touche R : retour à la couverture (engine.go("title"))', (await deck.state(page)).id === 'title', await deck.state(page));
  await page.keyboard.press('r'); await page.waitForTimeout(500);
  test('touche R liée seulement quand « Merci » est active : sans effet sur la couverture', (await deck.state(page)).id === 'title');
  await page.evaluate(() => ATAY.engine.go('plan', 0, { animate: false })); await deck.settle(page);
  await page.keyboard.press('r'); await page.waitForTimeout(500);
  test('touche R sans effet sur une autre slide (plan)', (await deck.state(page)).id === 'plan');
  await page.evaluate(() => ATAY.engine.go('merci', 0, { animate: false })); await deck.settle(page); await page.waitForTimeout(300);
  await page.click('#slide-merci .m-back'); await page.waitForTimeout(1600);
  test('bouton « Revenir à la couverture » : mène à la couverture', (await deck.state(page)).id === 'title', await deck.state(page));
  await page.evaluate(() => ATAY.engine.go('merci', 0, { animate: false })); await deck.settle(page); await page.waitForTimeout(300);
  await page.click('#slide-merci .hv-nav-link[data-go="verre-3"]'); await page.waitForTimeout(1600);
  test('navigation : « 3e verre » ouvre la slide du 3e verre', (await deck.state(page)).id === 'verre-3', await deck.state(page));
  await page.evaluate(() => ATAY.engine.go('merci', 0, { animate: false })); await deck.settle(page); await page.waitForTimeout(300);
  await page.click('#slide-merci .hv-nav-brand'); await page.waitForTimeout(1600);
  test('navigation : « ATAY » ramène à la couverture', (await deck.state(page)).id === 'title', await deck.state(page));
  // aide : le raccourci figure dans la liste
  await page.evaluate(() => ATAY.engine.go('merci', 0, { animate: false })); await deck.settle(page);
  const keys = await page.evaluate(() => ATAY.engine.keys.list().filter(k => k.combos.includes('r')).map(k => k.label));
  test('l’aide (touche H) liste le raccourci R tant que la slide est active', keys.length === 1 && /couverture/.test(keys[0]), keys);
  // sortie propre
  await page.evaluate(() => ATAY.engine.go('plan', 0, { animate: false })); await deck.settle(page);
  const left = await page.evaluate(() => { const r = document.querySelector('#slide-merci'); return { layers: r.querySelectorAll('.m-steam > *').length, running: r.getAnimations({ subtree: true }).filter(a => a.playState === 'running').length, keys: ATAY.engine.keys.list().filter(k => k.combos.includes('r')).length, busy: ATAY.anim.busy() }; });
  test('sortie propre : vapeur retirée, aucune animation résiduelle, touche R libérée, aucun tween actif', left.layers === 0 && left.running === 0 && left.keys === 0 && left.busy === 0, left);
  allErrors.push(...deck.errors(page)); await browser.close();

  /* ── 5. mouvement réduit, impression, échelle ─────────────────────────────────────────────────────────────── */
  section('5. mouvement réduit, ?print, échelle');
  ({ browser, page } = await deck.open({ query: 'anim=0', reducedMotion: true }));
  await page.evaluate(i => ATAY.engine.go(i, 0, { animate: false }), ID); await deck.settle(page);
  const fr0 = await page.evaluate(FINAL_STATE);
  test('mouvement réduit : état final complet, aucune animation, aucune vapeur', fr0.hidden.length === 0 && fr0.running === 0 && fr0.infinite === 0 && fr0.wisps === 0 && fr0.lettersAtRest, fr0);
  const rp = await toClientReduced(page, 500, 300);
  await page.mouse.click(rp.x, rp.y); await page.waitForTimeout(200);
  test('mouvement réduit : le clic ne lance ni confettis ni vapeur', (await page.evaluate(() => document.querySelectorAll('#slide-merci .atay-leaf, #slide-merci .m-steam > *').length)) === 0);
  allErrors.push(...deck.errors(page)); await browser.close();

  ({ browser, page } = await deck.open({ query: 'print' }));
  await page.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 30000 });
  const pr = await page.evaluate(() => { const r = document.querySelector('#slide-merci'); const a = Array.from(r.querySelectorAll('[data-anim]')); return { n: a.length, hidden: a.filter(e => parseFloat(getComputedStyle(e).opacity) < 0.99).length, wisps: r.querySelectorAll('.atay-wisp').length, keys: ATAY.engine.keys.list().filter(k => k.combos.includes('r')).length }; });
  test('?print : tout visible, sans vapeur, touche R non liée', pr.n >= 12 && pr.hidden === 0 && pr.wisps === 0 && pr.keys === 0, pr);
  allErrors.push(...deck.errors(page)); await browser.close();

  for (const [w, h] of [[1280, 720], [2560, 1440]]) {
    const r = await deck.open({ query: 'test=1', w, h });
    await deck.go(r.page, ID, 0);
    const m = await r.page.evaluate(MEASURE);
    await deck.shot(r.page, png('final-' + w));
    allErrors.push(...deck.errors(r.page)); await r.browser.close();
    const dx = Math.max(Math.abs(m.hero.box.left - M.hero.box.left), Math.abs(m.hero.box.top - M.hero.box.top), Math.abs(m.sign.box.left - M.sign.box.left), Math.abs(m.glass.box.left - M.glass.box.left), Math.abs(m.back.box.top - M.back.box.top));
    test(`${w}×${h} : même mise en page en px de scène (écart max ${dx.toFixed(2)} px)`, dx < 1.5, dx);
    const d = meanDiffScaled(png('final'), png('final-' + w));
    test(`${w}×${h} : rendu ramené à 1920×1080 proche du rendu natif (écart moyen < 5/255)`, d < 5, d);
  }

  test('console propre (aucune erreur, aucun avertissement, aucun 404)', allErrors.length === 0, allErrors);
  console.log('Captures : ' + OUT);
  summary();

  async function toClientReduced(pg, x, y) { return pg.evaluate(([x, y]) => { const st = document.querySelector('#stage').getBoundingClientRect(), sc = ATAY.engine.scale; return { x: st.left + x * sc, y: st.top + y * sc }; }, [x, y]); }
})().catch(e => { console.error(e); process.exit(1); });
