/* ATAY — vérifications des slides « histoire du thé » (histoire-intro, histoire-1 … histoire-5).
   Utilisé par tools/qa/specs/histoire-*.check.js :  node tools/qa/specs/histoire-1.check.js   (code de sortie ≠ 0 si un test échoue).
   Les valeurs attendues (textes, géométrie, recadrage) viennent du PPTX (ppt/slides/slide4…9.xml) et du squelette Canva : elles
   sont volontairement recopiées ICI, indépendamment du code de la slide, pour que le test détecte toute dérive. */
const crypto = require('crypto');
const deck = require('../deck');

const CARD = { l: 168.81, t: 181.61, w: 1582.38, h: 716.77 };               // fenêtre de la carte (px de scène)
const OVERLAY_W = 1327.49;                                                    // largeur du voile olive
const TOL = 0.6;                                                              // tolérance en px de scène

const EXPECT = {
  'histoire-intro': { n: 0, canva: 4, title: "L'histoire du thé mauritanien", body: null, file: 'hist-intro.jpg',
    crop: { l: 0, t: -28.877, w: 100, h: 157.754 }, titlePos: { l: 247.55, t: 251.16 - 4.2, w: 841.31 }, titleSize: 116.29 },
  'histoire-1': { n: 1, canva: 5, title: '1. Les origines — La Chine', file: 'hist-chine.jpg',
    body: "Le thé est originaire d'Asie, notamment de Chine, où il était consommé bien avant son arrivée en Afrique.",
    crop: { l: 0, t: -21.969, w: 100, h: 143.938 }, titlePos: { l: 247.55, t: 251.16 - 4.2, w: 841.31 }, bodyPos: { l: 247.55, t: 555.24 + 4.82, w: 795.28 }, titleSize: 116.29 },
  'histoire-2': { n: 2, canva: 6, title: "2. L'arrivée en Mauritanie — XIXe siècle", file: 'hist-caravane.jpg',
    body: 'Au XIXe siècle, le thé arrive en Mauritanie depuis le Maroc grâce aux caravanes commerciales du Sahara.',
    crop: { l: 0, t: -60.382, w: 100, h: 220.764 }, titlePos: { l: 247.55, t: 250.16 - 3.05, w: 1011.6 }, bodyPos: { l: 247.55, t: 555.24 + 4.82, w: 795.28 }, titleSize: 84.29 },
  'histoire-3': { n: 3, canva: 7, title: '3. Un produit de luxe', file: 'hist-luxe.jpg',
    body: 'Au début, le thé est rare et coûteux : seules les familles riches et les grandes personnalités peuvent se le permettre.',
    crop: { l: 0, t: -60.382, w: 100, h: 220.764 }, titlePos: { l: 247.55, t: 251.16 - 4.2, w: 841.31 }, bodyPos: { l: 247.55, t: 555.24 + 4.82, w: 795.28 }, titleSize: 116.29 },
  'histoire-4': { n: 4, canva: 8, title: '4. La diffusion — Début du XXe siècle', file: 'hist-diffusion.jpg',
    body: 'Le thé se répand progressivement dans les différentes régions et commence à entrer dans le quotidien des Mauritaniens.',
    crop: { l: 0, t: -23.611, w: 100, h: 147.222 }, titlePos: { l: 247.55, t: 251.16 - 4.2, w: 1046.88 }, bodyPos: { l: 247.55, t: 555.24 + 4.82, w: 839.77 }, titleSize: 116.29 },
  'histoire-5': { n: 5, canva: 9, title: "5. La naissance d'une tradition", file: 'hist-tradition.jpg',
    body: "Le thé devient un symbole d'hospitalité, de respect et de partage entre les familles, les amis et les visiteurs.",
    crop: { l: 0, t: -6.206, w: 100, h: 147.221 }, titlePos: { l: 247.55, t: 251.16 - 4.2, w: 1046.88 }, bodyPos: { l: 247.55, t: 555.24 + 4.82, w: 839.77 }, titleSize: 116.29 }
};
const CHAPTERS = ['histoire-1', 'histoire-2', 'histoire-3', 'histoire-4', 'histoire-5'];

const md5 = b => crypto.createHash('md5').update(b).digest('hex');
const near = (a, b, tol = TOL) => Math.abs(a - b) <= tol;

/** Lance toutes les vérifications d'une slide ; renvoie le nombre d'échecs. */
async function run(id) {
  const E = EXPECT[id];
  if (!E) throw new Error('slide inconnue : ' + id);
  let fails = 0, total = 0;
  const check = (name, ok, detail) => { total++; if (!ok) fails++; console.log((ok ? '  ok   ' : '  ÉCHEC') + ' ' + name + (ok || detail === undefined ? '' : ' — ' + detail)); };
  const S = '#slide-' + id;

  /* ═══ 1. État final en ?test : contenu exact, géométrie, polices, couleurs ═══════════════════════════════ */
  console.log(`[${id}] état final (?test, 1920×1080)`);
  let { browser, page } = await deck.open({ query: 'test=1' });
  await deck.go(page, id, 0);
  const dom = await page.evaluate(([S, id]) => {
    const root = document.querySelector(S), $ = q => root.querySelector(q);
    const rr = root.getBoundingClientRect(), sc = rr.width / 1920;
    const rect = el => { if (!el) return null; const r = el.getBoundingClientRect(); return { l: (r.left - rr.left) / sc, t: (r.top - rr.top) / sc, w: r.width / sc, h: r.height / sc }; };
    const norm = el => el ? el.textContent.replace(/\s+/g, ' ').trim() : null;
    const img = $('.hist-photo > img'), title = $('.hist-title'), body = $('.hist-body'), ov = $('.hist-overlay');
    const cs = (el, p) => el ? getComputedStyle(el)[p] : null;
    const dots = Array.from(root.querySelectorAll('.hist-dot'));
    const anims = Array.from(root.querySelectorAll('[data-anim]'));
    return {
      scale: sc, state: ATAY.engine.state(),
      title: norm(title), body: norm(body), imgSrc: img && img.getAttribute('src'), imgLoaded: img && img.complete && img.naturalWidth > 0,
      imgBox: img && { l: parseFloat(cs(img, 'left')), t: parseFloat(cs(img, 'top')), w: parseFloat(cs(img, 'width')), h: parseFloat(cs(img, 'height')) },
      imgScale: cs(img, 'scale'), imgTranslate: cs(img, 'translate'), imgAnims: img ? img.getAnimations().length : -1,
      photo: rect($('.hist-photo')), overlay: rect(ov), titleRect: rect(title), bodyRect: rect(body),
      photoRadius: cs($('.hist-photo'), 'borderTopLeftRadius'), overlayBg: cs(ov, 'backgroundImage'),
      titleFont: cs(title, 'fontFamily'), titleSize: parseFloat(cs(title, 'fontSize')), titleColor: cs(title, 'color'),
      bodyFont: cs(body, 'fontFamily'), bodySize: body ? parseFloat(cs(body, 'fontSize')) : null, bodyColor: cs(body, 'color'),
      bodyLineHeight: body ? parseFloat(cs(body, 'lineHeight')) : null,
      titleWords: root.querySelectorAll('.hw-title').length, bodyWords: root.querySelectorAll('.hw-body').length,
      lines: body ? new Set(Array.from(root.querySelectorAll('.hw-body')).map(w => w.dataset.line)).size : 0,
      dots: dots.map(d => ({ cur: d.getAttribute('aria-current'), go: d.dataset.go || null, label: d.getAttribute('aria-label'), tag: d.tagName })),
      allIn: anims.every(a => a.classList.contains('is-in')), animCount: anims.length,
      peek: root.classList.contains('is-peek'),
      titleOpacity: cs(title, 'opacity'), bodyOpacity: cs(body, 'opacity'), overlayOpacity: cs(ov, 'opacity'),
      leafInside: !!root.querySelector('.leaf, .glass'),
      docTitle: ATAY.engine.get(id).def.title
    };
  }, [S, id]);
  check('slide active (' + id + ', étape 0 / 0)', dom.state.id === id && dom.state.step === 0 && dom.state.steps === 0, JSON.stringify(dom.state));
  check('titre exact', dom.title === E.title, JSON.stringify(dom.title));
  check('titre de la définition = titre affiché', dom.docTitle === E.title, dom.docTitle);
  check(E.body ? 'texte courant exact' : "pas de corps de texte (intro)", E.body ? dom.body === E.body : dom.body === null, JSON.stringify(dom.body));
  check('titre : un <span> par mot (' + E.title.split(' ').length + ')', dom.titleWords === E.title.split(' ').length, String(dom.titleWords));
  if (E.body) check('texte : un <span> par mot (' + E.body.split(' ').length + ') sur 3 lignes mesurées', dom.bodyWords === E.body.split(' ').length && dom.lines === 3, dom.bodyWords + ' mots, ' + dom.lines + ' lignes');
  check('photo : ' + E.file + ' chargée', !!dom.imgSrc && dom.imgSrc.endsWith('assets/img/' + E.file) && dom.imgLoaded, String(dom.imgSrc));
  check('photo : recadrage Canva ' + JSON.stringify(E.crop), dom.imgBox && near(dom.imgBox.l, E.crop.l / 100 * CARD.w) && near(dom.imgBox.t, E.crop.t / 100 * CARD.h) && near(dom.imgBox.w, E.crop.w / 100 * CARD.w) && near(dom.imgBox.h, E.crop.h / 100 * CARD.h), JSON.stringify(dom.imgBox));
  check('photo : échelle 1 et aucun décalage à l\'état final (cadrage Canva exact)', dom.imgScale === 'none' && dom.imgTranslate === 'none' && dom.imgAnims === 0, `${dom.imgScale} / ${dom.imgTranslate} / ${dom.imgAnims} animation(s)`);
  check('carte : 1582,38 × 716,77 en (168,81 ; 181,61), rayon 15 px', dom.photo && near(dom.photo.l, CARD.l) && near(dom.photo.t, CARD.t) && near(dom.photo.w, CARD.w) && near(dom.photo.h, CARD.h) && parseFloat(dom.photoRadius) > 14.5 && parseFloat(dom.photoRadius) < 16, JSON.stringify(dom.photo) + ' r=' + dom.photoRadius);
  check('voile olive : 1327,49 px de large, dégradé olive #648B33', dom.overlay && near(dom.overlay.w, OVERLAY_W) && near(dom.overlay.l, CARD.l) && /linear-gradient/.test(dom.overlayBg) && /rgb\(100, 139, 51\)/.test(dom.overlayBg), dom.overlayBg);
  check('titre : position et largeur Canva', dom.titleRect && near(dom.titleRect.l, E.titlePos.l) && near(dom.titleRect.t, E.titlePos.t) && near(dom.titleRect.w, E.titlePos.w), JSON.stringify(dom.titleRect));
  check('titre : Vidaloka ' + E.titleSize + ' px blanc', /Vidaloka/.test(dom.titleFont) && near(dom.titleSize, E.titleSize, 0.05) && dom.titleColor === 'rgb(255, 255, 255)', `${dom.titleFont} ${dom.titleSize} ${dom.titleColor}`);
  if (E.body) {
    check('texte : position et largeur Canva', dom.bodyRect && near(dom.bodyRect.l, E.bodyPos.l) && near(dom.bodyRect.t, E.bodyPos.t) && near(dom.bodyRect.w, E.bodyPos.w), JSON.stringify(dom.bodyRect));
    check('texte : Work Sans 38,65 px / 54,12 px blanc', /Work Sans/.test(dom.bodyFont) && near(dom.bodySize, 38.65, 0.05) && near(dom.bodyLineHeight, 54.12, 0.05) && dom.bodyColor === 'rgb(255, 255, 255)', `${dom.bodyFont} ${dom.bodySize}/${dom.bodyLineHeight} ${dom.bodyColor}`);
  }
  check('5 points de chapitre (boutons) avec aria-label', dom.dots.length === 5 && dom.dots.every((d, i) => d.tag === 'BUTTON' && d.label === `Chapitre ${i + 1} sur 5`), JSON.stringify(dom.dots));
  check(E.n ? `point courant = chapitre ${E.n}, les 4 autres mènent à leur slide (data-go)` : 'intro : aucun point courant, 5 liens vers les chapitres',
    dom.dots.every((d, i) => (i + 1 === E.n) ? d.cur === 'true' && d.go === null : d.cur === null && d.go === CHAPTERS[i]), JSON.stringify(dom.dots));
  check('tous les éléments animés sont entrés (' + dom.animCount + ')', dom.allIn);
  check('aucune feuille ni verre ajouté (composition Canva inchangée)', !dom.leafInside);
  check('voile, titre et texte pleinement visibles (pas de « regarder la photo » résiduel)', !dom.peek && dom.overlayOpacity === '1' && dom.titleOpacity === '1' && (E.body ? dom.bodyOpacity === '1' : true), `${dom.overlayOpacity}/${dom.titleOpacity}/${dom.bodyOpacity}`);
  await page.mouse.move(8, 8); await page.waitForTimeout(100);
  const finalShot = await page.screenshot();

  /* ═══ 2. Interaction « regarder la photo » (souris, tactile, clavier) + points de navigation ═════════════ */
  console.log(`[${id}] interaction`);
  const state = () => page.evaluate(S => { const r = document.querySelector(S); return { peek: r.classList.contains('is-peek'), t: getComputedStyle(r.querySelector('.hist-title')).opacity, o: getComputedStyle(r.querySelector('.hist-overlay')).opacity, pressed: r.querySelector('.hist-peek').getAttribute('aria-pressed') }; }, S);
  const sweep = async (x0, y0, x1, y1, n = 8) => { for (let i = 0; i <= n; i++) { await page.mouse.move(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); await page.waitForTimeout(20); } };
  await page.mouse.move(40, 40);
  await sweep(1000, 800, 1200, 780);
  let st = await state(); check('survol de la carte < 450 ms : rien ne bouge encore', !st.peek, JSON.stringify(st));
  await page.waitForTimeout(700); st = await state();
  check('survol de la carte (700 ms) : voile et titre estompés, photo dévoilée', st.peek && st.t === '0' && st.o === '0' && st.pressed === 'true', JSON.stringify(st));
  await sweep(1200, 780, 60, 60); st = await state();
  check('le pointeur sort de la carte : voile et titre reviennent', !st.peek && st.t === '1' && st.o === '1', JSON.stringify(st));
  await page.mouse.move(40, 40); await page.waitForTimeout(100);
  await sweep(900, 400, 905, 402, 2); await page.waitForTimeout(150); await sweep(905, 402, 60, 500, 6); await page.waitForTimeout(600); st = await state();
  check('un survol bref (< 450 ms) n\'estompe rien', !st.peek, JSON.stringify(st));
  // les points de chapitre ne déclenchent pas le dévoilement
  const dotBox = await page.evaluate(S => { const b = document.querySelector(S + ' .hist-dot:last-child').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, S);
  await sweep(600, 790, dotBox.x, dotBox.y); await page.waitForTimeout(700); st = await state();
  check('survol d\'un point de chapitre : pas de dévoilement', !st.peek, JSON.stringify(st));
  const tip = await page.evaluate(S => { const t = document.querySelector(S + ' .atay-tip'); return t ? { on: t.classList.contains('is-on'), txt: t.textContent } : null; }, S);
  check('survol d\'un point : info-bulle avec le titre du chapitre', tip && tip.on && tip.txt === EXPECT['histoire-5'].title, JSON.stringify(tip));
  await page.mouse.move(40, 40);
  // clavier : le focus du bouton masqué dévoile la photo
  await page.focus(S + ' .hist-peek'); st = await state();
  check('clavier : focus du bouton « Regarder la photo » → photo dévoilée', st.peek && st.t === '0', JSON.stringify(st));
  await page.evaluate(S => document.querySelector(S + ' .hist-peek').blur(), S); st = await state();
  check('clavier : perte du focus → tout revient', !st.peek && st.t === '1', JSON.stringify(st));
  // tactile : appui long
  await page.evaluate(S => { const r = document.querySelector(S); r.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', clientX: 900, clientY: 500, bubbles: true })); }, S);
  await page.waitForTimeout(500); st = await state();
  check('tactile : appui long dans la carte → photo dévoilée', st.peek, JSON.stringify(st));
  await page.evaluate(S => { document.querySelector(S).dispatchEvent(new PointerEvent('pointerup', { pointerType: 'touch', bubbles: true })); }, S); st = await state();
  check('tactile : relâchement → tout revient', !st.peek, JSON.stringify(st));
  // navigation par les points
  if (E.n !== 5) {
    const target = E.n === 3 ? 'histoire-4' : 'histoire-3';
    await page.click(S + ` .hist-dot[data-go="${target}"]`);
    await page.waitForTimeout(300);
    const nav = await page.evaluate(() => ATAY.engine.state().id);
    check('clic sur un point : navigue vers ' + target, nav === target, nav);
  } else {
    await page.click(S + ' .hist-dot[data-go="histoire-1"]'); await page.waitForTimeout(300);
    check('clic sur un point : navigue vers histoire-1', (await page.evaluate(() => ATAY.engine.state().id)) === 'histoire-1');
  }

  /* ═══ 3. Aller-retour : revenir sur la slide redonne exactement le même état (pixel) ═════════════════════ */
  console.log(`[${id}] aller-retour`);
  await deck.go(page, id, 0); await deck.go(page, 'title', 0); await deck.go(page, id, 0);
  await page.mouse.move(8, 8); await page.waitForTimeout(100);                      // le pointeur ne doit survoler ni un point ni la carte
  const again = await page.screenshot();
  check('captures identiques avant / après un aller-retour', md5(again) === md5(finalShot));
  check('aucune erreur console', deck.errors(page).length === 0, deck.errors(page).join(' | '));
  await browser.close();

  /* ═══ 4. Entrée animée (temps réel, ?speed=2) : cascade, Ken Burns, nettoyage à la sortie ═════════════════ */
  console.log(`[${id}] entrée animée`);
  ({ browser, page } = await deck.open({ query: 'speed=2' }));
  await deck.go(page, 'title', 0);
  const other = id === 'histoire-2' ? 'histoire-3' : 'histoire-2';
  await page.evaluate(([i]) => ATAY.engine.go(i, 0, { animate: true, transition: 'none' }), [id]);
  await page.waitForTimeout(120);
  const early = await page.evaluate(S => {
    const r = document.querySelector(S), op = q => Array.from(r.querySelectorAll(q)).map(e => parseFloat(getComputedStyle(e).opacity));
    return { words: op('.hw'), dots: op('.hist-dot'), kb: (r.querySelector('.hist-photo > img').getAnimations().find(a => a.id === 'atay:loop') || {}).playState || null,
      cardScale: getComputedStyle(r.querySelector('.hist-card')).scale };
  }, S);
  check('t ≈ 0,1 s : aucun mot ni point visible (rien n\'apparaît sec)', early.words.every(o => o === 0) && early.dots.every(o => o === 0), JSON.stringify(early.words.slice(0, 3)));
  check('t ≈ 0,1 s : la carte se déploie (échelle < 1) et le Ken Burns tourne', parseFloat(early.cardScale) < 1 && early.kb === 'running', `${early.cardScale} / ${early.kb}`);
  await page.waitForTimeout(1300);
  const mid = await page.evaluate(S => {
    const r = document.querySelector(S), img = r.querySelector('.hist-photo > img');
    const ws = Array.from(r.querySelectorAll('.hw-title')).map(e => parseFloat(getComputedStyle(e).opacity));
    return { titleOp: ws, scale: parseFloat(getComputedStyle(img).scale) };
  }, S);
  check('t ≈ 1,4 s : le titre est en cours d\'apparition (mots à des opacités différentes)', new Set(mid.titleOp.map(o => o.toFixed(1))).size > 1 || mid.titleOp.some(o => o > 0), JSON.stringify(mid.titleOp.map(o => +o.toFixed(2))));
  check('Ken Burns : la photo est agrandie (1 < échelle ≤ 1,10)', mid.scale > 1.0 && mid.scale <= 1.1001, String(mid.scale));
  await page.waitForTimeout(2300);
  const late = await page.evaluate(S => {
    const r = document.querySelector(S), op = q => Array.from(r.querySelectorAll(q)).map(e => parseFloat(getComputedStyle(e).opacity));
    return { words: op('.hw'), dots: op('.hist-dot'), pill: r.querySelector('.hist-dot.is-current > i') ? r.querySelector('.hist-dot.is-current > i').getBoundingClientRect().width : null };
  }, S);
  check('t ≈ 3,7 s : tous les mots et les 5 points sont visibles', late.words.every(o => o === 1) && late.dots.every(o => o === 1), JSON.stringify([Math.min(...late.words), Math.min(...late.dots)]));
  // les mots d'une même ligne partent ensemble, les lignes se suivent
  const lines = await page.evaluate(S => { const m = {}; document.querySelectorAll(S + ' .hw-body').forEach(w => { (m[w.dataset.line] = m[w.dataset.line] || new Set()).add(w.dataset.delay); }); return Object.keys(m).map(k => Array.from(m[k])); }, S);
  if (E.body) check('texte ligne par ligne : un seul retard par ligne, croissant', lines.length === 3 && lines.every(l => l.length === 1) && +lines[0][0] < +lines[1][0] && +lines[1][0] < +lines[2][0], JSON.stringify(lines));
  // survol réel après l'entrée : le dévoilement fonctionne en temps réel
  await page.mouse.move(60, 60); await sweep(900, 700, 1100, 650); await page.waitForTimeout(900);
  const livePeek = await page.evaluate(S => ({ peek: document.querySelector(S).classList.contains('is-peek'), t: getComputedStyle(document.querySelector(S + ' .hist-title')).opacity }), S);
  check('en temps réel : survol → titre estompé (transition de 300 ms écoulée)', livePeek.peek && livePeek.t === '0', JSON.stringify(livePeek));
  await sweep(1100, 650, 60, 60); await page.waitForTimeout(500);
  // Ken Burns : on fige l'animation à 73 instants de ses 18 s et on vérifie que la fenêtre visible reste DANS le recadrage Canva
  // (la photo à l'échelle s, décalée de t, se projette sur le cadre : u = c + (p − c − t)/s doit rester dans le cadre d'origine).
  const kb = await page.evaluate(S => {
    const img = document.querySelector(S + ' .hist-photo > img'), a = img.getAnimations().find(x => x.id === 'atay:loop');
    if (!a) return null;
    a.pause();
    const W = 1582.38, H = 716.77; let worst = Infinity, s0 = 0, tx0 = 0, ty0 = 0;
    for (let t = 0; t <= 18000; t += 250) {
      a.currentTime = t;
      const cs = getComputedStyle(img), sc = parseFloat(cs.scale) || 1, tr = cs.translate === 'none' ? [0, 0] : cs.translate.split(' ').map(parseFloat);
      worst = Math.min(worst, W / 2 - (W / 2) / sc - Math.abs(tr[0] || 0) / sc, H / 2 - (H / 2) / sc - Math.abs(tr[1] || 0) / sc);
      if (t === 0) { s0 = sc; tx0 = tr[0] || 0; ty0 = tr[1] || 0; }
    }
    a.currentTime = 18000; const end = getComputedStyle(img).scale;
    a.cancel();
    return { worst, s0, tx0, ty0, end };
  }, S);
  check('Ken Burns : part de 1,10 avec un décalage, finit à l\'échelle 1', kb && near(kb.s0, 1.1, 0.001) && (Math.abs(kb.tx0) > 5 || Math.abs(kb.ty0) > 5) && (kb.end === 'none' || kb.end === '1'), JSON.stringify(kb));
  check('Ken Burns : ne dévoile jamais rien hors du recadrage Canva (logo / crédit masqués restent masqués)', kb && kb.worst >= -0.01, kb && String(kb.worst));
  // sortie : plus aucune animation résiduelle sur la photo
  await page.evaluate(([o]) => ATAY.engine.go(o, 0, { animate: true, transition: 'none' }), [other]);
  await deck.settle(page, 6000);
  const left = await page.evaluate(S => { const r = document.querySelector(S); return { anims: r.getAnimations({ subtree: true }).filter(a => a.playState === 'running' && a.effect && a.effect.getComputedTiming().iterations === Infinity).length, peek: r.classList.contains('is-peek') }; }, S);
  check('après la sortie : Ken Burns arrêté, plus de boucle active, pas de « peek » résiduel', left.anims === 0 && !left.peek, JSON.stringify(left));
  check('aucune erreur console (temps réel)', deck.errors(page).length === 0, deck.errors(page).join(' | '));
  await browser.close();

  /* ═══ 5. Mouvement réduit : état final immédiat, aucune animation, aucun Ken Burns ════════════════════════ */
  console.log(`[${id}] mouvement réduit`);
  ({ browser, page } = await deck.open({ query: '', reducedMotion: true }));
  await deck.go(page, 'title', 0);
  await page.evaluate(([i]) => ATAY.engine.go(i, 0, { animate: true }), [id]);
  await page.waitForTimeout(150);
  const red = await page.evaluate(S => { const r = document.querySelector(S), img = r.querySelector('.hist-photo > img'); return { words: Array.from(r.querySelectorAll('.hw')).map(e => getComputedStyle(e).opacity), scale: getComputedStyle(img).scale, anims: r.getAnimations({ subtree: true }).length, ov: getComputedStyle(r.querySelector('.hist-overlay')).opacity }; }, S);
  check('mouvement réduit : tout visible tout de suite, photo à l\'échelle 1, aucune animation', red.words.every(o => o === '1') && red.scale === 'none' && red.anims === 0 && red.ov === '1', JSON.stringify({ n: red.words.length, scale: red.scale, anims: red.anims, ov: red.ov }));
  await browser.close();

  /* ═══ 6. ?print : état final complet de la slide ═══════════════════════════════════════════════════════ */
  console.log(`[${id}] impression (?print)`);
  ({ browser, page } = await deck.open({ query: 'print=1' }));
  await page.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 20000 });
  const pr = await page.evaluate(S => { const r = document.querySelector(S), cs = q => getComputedStyle(r.querySelector(q)); return { vis: cs('.hist-title').visibility, op: cs('.hist-title').opacity, words: Array.from(r.querySelectorAll('.hw')).every(e => getComputedStyle(e).opacity === '1'), scale: cs('.hist-photo > img').scale, ov: cs('.hist-overlay').opacity }; }, S);
  check('?print : titre, texte et voile visibles, photo à l\'échelle 1', pr.vis === 'visible' && pr.op === '1' && pr.words && pr.scale === 'none' && pr.ov === '1', JSON.stringify(pr));
  await browser.close();

  /* ═══ 7. 1280×720 et 2560×1440 : même mise en page (scène mise à l'échelle) ═══════════════════════════════ */
  console.log(`[${id}] échelles`);
  for (const [w, h] of [[1280, 720], [2560, 1440]]) {
    ({ browser, page } = await deck.open({ query: 'test=1', w, h }));
    await deck.go(page, id, 0);
    const g = await page.evaluate(S => { const r = document.querySelector(S), rr = r.getBoundingClientRect(), sc = rr.width / 1920, b = q => { const x = r.querySelector(q).getBoundingClientRect(); return [(x.left - rr.left) / sc, (x.top - rr.top) / sc, x.width / sc]; }; return { sc, photo: b('.hist-photo'), title: b('.hist-title'), n: r.querySelectorAll('.hw-title').length }; }, S);
    check(`${w}×${h} (échelle ${g.sc.toFixed(3)}) : carte et titre à la même place`, near(g.photo[0], CARD.l) && near(g.photo[1], CARD.t) && near(g.photo[2], CARD.w) && near(g.title[0], E.titlePos.l) && near(g.title[1], E.titlePos.t), JSON.stringify(g));
    check(`${w}×${h} : aucune erreur console`, deck.errors(page).length === 0, deck.errors(page).join(' | '));
    await browser.close();
  }

  console.log(fails ? `\n${id} : ${fails} échec(s) sur ${total} vérifications` : `\n${id} : ${total} vérifications OK`);
  return fails;
}

/** Point d'entrée des fichiers histoire-*.check.js. */
function main(id) { run(id).then(f => process.exit(f ? 1 : 0), e => { console.error(e); process.exit(2); }); }

module.exports = { run, main, EXPECT };
