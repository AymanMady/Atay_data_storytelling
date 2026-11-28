#!/usr/bin/env node
/* Vérification de la slide « problematique » — node tools/qa/specs/problematique.check.js
   Relit le DOM (?test, 1920×1080) : textes exacts (data/problematique.js, lui-même tiré de src/05_presentation.py), chiffres du paragraphe
   = data_prep/resultats.json (moyenne_2023_2025), 3 photos + 2 blocs olive + navigation, niveaux de remplissage des trois verres
   (35 / 55 / 75 %), l'état à chaque étape (0 = collage + titre + paragraphe ; 1 = encadré, grande photo effacée ; 2 = trois verres ;
   3 = fil rouge), l'aller-retour d'étapes (captures identiques à état identique), l'arrivée par la gauche (dernier état), puis en mode animé :
   entrée (compteurs qui montent, titre mot à mot, photos révélées par masque) ; interactions (info-bulle des nombres, verre qui s'incline,
   clic / clavier → verre-1 / verre-2 / verre-3, verres non révélés inertes) ; 1280×720 et 2560×1440 (même mise en page) ; ?print ; mouvement
   réduit ; console propre. Code de sortie ≠ 0 si un test échoue. */
const L = require('./_texte-lib');
const { deck } = L;
const t = L.tester();
const R = '#slide-problematique';
const D = L.loadData('problematique');
const RES = L.resultats();
const M = RES.moyenne_2023_2025;
const nbsp = s => s.replace(/ \?/g, ' ?');
const state = page => deck.state(page);

/** Photographie de l'état visible des éléments qui dépendent des étapes. */
const status = page => page.evaluate(s => {
  const r = document.querySelector(s), q = x => r.querySelector(x);
  const op = e => (e ? parseFloat(getComputedStyle(e).opacity) : null);
  return {
    cls: ['s1', 's2', 's3'].filter(c => r.classList.contains(c)),
    card: { in: q('.pb-card').classList.contains('is-in'), op: op(q('.pb-card')) },
    verres: { in: q('.pb-verres').classList.contains('is-in'), op: op(q('.pb-verres')), inert: q('.pb-verres').inert },
    fil: { in: q('.pb-fil').classList.contains('is-in'), op: op(q('.pb-fil')) },
    photoBr: op(q('.h-photo--br')), blockBr: op(q('.h-block--br')),
    photoTl: op(q('.h-photo--tl')), photoBl: op(q('.h-photo--bl'))
  };
}, R);

(async () => {
  /* ═══ 1. Contenu, structure, états (?test) ═══ */
  let { browser, page } = await deck.open({ query: 'test=1' });
  const me = (await deck.flow(page)).find(s => s.id === 'problematique');
  t.ok(me && me.steps === 3 && me.title === D.title && me.title === 'Trois verres par jour, des centaines de milliers de tonnes par an', 'titre exact et 3 étapes', me);
  t.ok(me && me.section === 0 && me.tier === 'extra', 'slide « extra » de l\'introduction', me);

  await deck.go(page, 'problematique', 3);
  const c = await page.evaluate(s => {
    const r = document.querySelector(s), txt = e => (e ? e.textContent : null);
    return {
      h1: txt(r.querySelector('h1')), h1size: getComputedStyle(r.querySelector('h1')).fontSize, h1font: getComputedStyle(r.querySelector('h1')).fontFamily, h1align: getComputedStyle(r.querySelector('h1')).textAlign,
      intro: txt(r.querySelector('.pb-intro')), nums: Array.from(r.querySelectorAll('.pb-num')).map(n => ({ v: n.dataset.count, t: n.textContent, tab: n.tabIndex })),
      label: txt(r.querySelector('.pb-card-label')), q: txt(r.querySelector('.pb-card-q')),
      verres: Array.from(r.querySelectorAll('.pb-verre')).map(v => ({ go: v.dataset.go, lab: txt(v.querySelector('.pb-vlab')), q: txt(v.querySelector('.pb-vq')), kw: txt(v.querySelector('.pb-vkw')), aria: v.getAttribute('aria-label'), tag: v.tagName })),
      fil: txt(r.querySelector('.pb-fil')), marks: Array.from(r.querySelectorAll('.pb-fil mark')).map(m => m.textContent),
      photos: r.querySelectorAll('.h-photo').length, blocks: r.querySelectorAll('.h-block').length, leaves: r.querySelectorAll('.h-leaf').length,
      nav: Array.from(r.querySelectorAll('.hv-nav-link')).map(a => ({ t: a.textContent, go: a.dataset.go, cur: a.classList.contains('is-current') })), brand: txt(r.querySelector('.hv-nav-brand')),
      imgs: Array.from(r.querySelectorAll('img')).map(i => ({ ok: i.complete && i.naturalWidth > 0, alt: i.alt }))
    };
  }, R);
  t.ok(L.norm(c.h1) === D.title, 'titre h1 exact (mot à mot)', c.h1);
  t.ok(c.h1font.includes('Vidaloka') && c.h1size === '62px' && c.h1align === 'right', 'titre : Vidaloka 62 px, aligné à droite (R3)', [c.h1font, c.h1size, c.h1align]);
  t.ok(L.norm(c.intro) === L.norm(D.intro.text), 'paragraphe d\'introduction exact', c.intro);
  t.ok(/18 430 t de thé et 447 559 t de sucre par an \(2023–2025\)/.test(L.norm(c.intro)), 'paragraphe : « 18 430 t de thé et 447 559 t de sucre par an (2023–2025) »', c.intro);
  t.ok(c.nums.length === 2 && +c.nums[0].v === M.the_t && +c.nums[1].v === M.sucre_t && c.nums.every(n => n.tab === 0), 'compteurs = resultats.json (moyenne_2023_2025 : thé et sucre), focalisables', c.nums);
  t.ok(c.nums[0].t === '18 430' && c.nums[1].t === '447 559', 'nombres au format français (U+202F)', c.nums.map(n => n.t));
  t.ok(c.label === D.problematique.label && L.norm(c.q) === L.norm(D.problematique.question) && c.label === 'Problématique', 'encadré : « Problématique » + question exacte', [c.label, c.q]);
  t.ok(c.verres.length === 3 && c.verres.every((v, i) => v.tag === 'BUTTON' && v.go === 'verre-' + (i + 1) && v.lab === D.verres[i].label && L.norm(v.q) === L.norm(D.verres[i].question) && v.kw === D.verres[i].keywords), 'trois verres : étiquette, question, mots-clés exacts, boutons data-go verre-1/2/3', c.verres);
  t.ok(['1er verre', '2e verre', '3e verre'].every((l, i) => c.verres[i].lab === l) && c.verres[0].kw === 'volumes, par habitant, comparaisons' && c.verres[2].kw === 'économie, ménages, santé, risques', 'libellés d\'origine des verres', c.verres.map(v => v.lab));
  t.ok(L.norm(c.fil) === L.norm(D.filRouge.full) && c.fil.startsWith('Fil rouge') && /mal mesurée\.$/.test(c.fil), 'Fil rouge : texte exact', c.fil);
  t.ok(JSON.stringify(c.marks) === JSON.stringify(D.filRouge.highlights), 'fil rouge : 4 expressions soulignées', c.marks);
  t.ok(c.photos === 3 && c.blocks === 2 && c.leaves === 1, 'collage : 3 photos, 2 blocs olive, 1 feuille', c);
  t.ok(c.nav.length === 3 && c.nav.map(n => n.go).join() === 'verre-1,verre-2,verre-3' && c.nav.every(n => !n.cur) && c.brand === 'ATAY', 'navigation ATAY · 1er / 2e / 3e verre (aucun verre courant : introduction)', c.nav);
  t.ok(c.imgs.every(i => i.ok) && c.imgs.filter(i => i.alt).length === 3, 'images chargées, photos avec texte alternatif', c.imgs);

  // photos : fichiers du catalogue, pas de photo personnelle
  const srcs = await page.evaluate(s => Array.from(document.querySelectorAll(s + ' .h-photo img')).map(i => i.getAttribute('src').split('/').pop()), R);
  t.ok(srcs.join() === 'hist-intro.jpg,harvest-glass-tray.jpg,hist-diffusion.jpg', 'photos de assets/img (hist-intro, harvest-glass-tray, hist-diffusion)', srcs);

  // niveaux de remplissage des verres (étape 3, état final) : (bas intérieur − haut du liquide) / hauteur intérieure = 0,35 / 0,55 / 0,75
  const levels = await page.evaluate(s => Array.from(document.querySelectorAll(s + ' .pb-glass')).map(g => {
    const gb = g.getBoundingClientRect(), k = gb.height / 100, foam = g.querySelector('.pb-liquid rect').getBoundingClientRect();
    return ((gb.top + 97 * k) - foam.bottom) / (94 * k);
  }), R);
  t.ok(levels.length === 3 && levels.every((l, i) => Math.abs(l - D.verres[i].level) < 0.02) && D.verres.map(v => v.level).join() === '0.35,0.55,0.75', 'verres remplis à 35 / 55 / 75 % (niveaux de la slide d\'origine)', levels);

  // états à chaque étape
  const shots = {};
  for (let k = 0; k <= 3; k++) {
    await deck.go(page, 'problematique', k);
    const s = await status(page);
    t.ok(s.card.in === (k >= 1) && s.verres.in === (k >= 2) && s.fil.in === (k >= 3), `étape ${k} : encadré ${k >= 1 ? '' : 'non '}révélé, verres ${k >= 2 ? '' : 'non '}révélés, fil rouge ${k >= 3 ? '' : 'non '}révélé`, s);
    t.ok((k < 1 ? s.photoBr === 1 && s.blockBr === 1 : s.photoBr === 0 && s.blockBr === 0) && s.photoTl === 1 && s.photoBl === 1, `étape ${k} : grande photo ${k < 1 ? 'visible' : 'effacée'}, les deux photos de gauche restent`, s);
    t.ok(s.verres.inert === (k < 2), `étape ${k} : verres ${k < 2 ? 'inertes' : 'cliquables'}`, s.verres);
    t.ok(s.cls.join() === ['s1', 's2', 's3'].slice(0, k).join(), `étape ${k} : classes d'état ${['s1', 's2', 's3'].slice(0, k).join(' ') || '(aucune)'}`, s.cls);
    shots[k] = await page.screenshot();
  }
  const distinct = [];
  for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) distinct.push((await L.sameShot(page, shots[a], shots[b])).same);
  t.ok(distinct.every(x => !x), 'les 4 états sont visuellement distincts', distinct);
  // aller-retour d'étapes : états identiques => captures identiques
  for (const k of [0, 1, 2, 1, 0, 2, 0, 3, 0, 3, 1, 2, 3]) {
    await deck.go(page, 'problematique', k);
    const cmp = await L.sameShot(page, shots[k], await page.screenshot());
    t.ok(cmp.same, `aller-retour : étape ${k} identique à sa 1re capture`, cmp.diff);
  }
  // arrivée par la gauche : dernier état
  await deck.go(page, 'verre-1', 0);
  await page.evaluate(() => ATAY.engine.prev({ animate: false }));
  await page.evaluate(() => ATAY.engine.settled(4000));
  const back = await state(page), sb = await status(page);
  t.ok(back.id === 'problematique' && back.step === 3 && sb.fil.in && sb.verres.in && sb.card.in, 'retour arrière (←) : « problematique » réapparaît à l\'étape 3', { back, sb });
  t.ok(deck.errors(page).length === 0, '?test : console propre', deck.errors(page));

  // géométrie (scène) du dernier état : colonne de droite x 817 → 1812, collage à gauche
  await deck.go(page, 'problematique', 3);
  const g = {};
  for (const [k, sel] of Object.entries({ title: 'h1', intro: '.pb-intro', card: '.pb-card', verres: '.pb-verres', fil: '.pb-fil', tl: '.h-photo--tl', bl: '.h-photo--bl' })) g[k] = await L.stageRect(page, `${R} ${sel}`);
  t.ok(g.title && Math.abs(g.title.x + g.title.w - 1812) < 2 && g.title.x >= 816, 'titre : bord droit à x = 1 812', g.title);
  t.ok(g.intro.y > g.title.y + g.title.h - 4 && g.card.y > g.intro.y + g.intro.h && g.verres.y > g.card.y + g.card.h && g.fil.y > g.verres.y + g.verres.h - 20, 'ordre de lecture sans chevauchement : titre, paragraphe, encadré, verres, fil rouge', g);
  t.ok(g.fil.y + g.fil.h <= 1080 - 40 && g.verres.x + g.verres.w <= 1812 + 1, 'tout reste dans la scène (marges ≥ 40 px)', g);
  t.ok(g.tl.x + g.tl.w < g.title.x - 20 && g.bl.x + g.bl.w < g.card.x - 20, 'collage à gauche, colonne de texte à droite (gouttière ≥ 20 px)', g);
  // aucun texte ne déborde de sa boîte (verres : colonnes de 331 px)
  const overflow = await page.evaluate(s => Array.from(document.querySelectorAll(s + ' .pb-vtxt, ' + s + ' .pb-card, ' + s + ' .pb-fil')).filter(e => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1).map(e => e.className), R);
  t.ok(overflow.length === 0, 'aucun texte ne déborde de sa boîte', overflow);
  const vb = await page.evaluate(s => Array.from(document.querySelectorAll(s + ' .pb-verre')).map(v => { const b = v.getBoundingClientRect(), tx = v.querySelector('.pb-vtxt').getBoundingClientRect(); return tx.right <= b.right + 0.5 && tx.bottom <= b.bottom + 0.5; }), R);
  t.ok(vb.every(Boolean), 'texte de chaque verre contenu dans son bouton', vb);
  await browser.close();

  /* ═══ 2. Entrée animée : compteurs, titre, photos, étapes ═══ */
  ({ browser, page } = await deck.open({ query: 'speed=0.5' }));
  await page.evaluate(() => ATAY.engine.go('title', 0, { animate: false }));
  await page.waitForTimeout(400);
  await page.evaluate(() => ATAY.engine.go('problematique', 0, { animate: true, direction: 1, transition: 'none' }));
  const seen = { counter: false, words: false, reveal: false, hiddenCard: true };
  const t0 = Date.now();
  while (Date.now() - t0 < 6000) {
    const m = await page.evaluate(s => {
      const r = document.querySelector(s);
      const n = Array.from(r.querySelectorAll('.pb-num')).map(x => parseInt(x.textContent.replace(/\D/g, ''), 10));
      const words = Array.from(r.querySelectorAll('h1 .h-w')).map(w => parseFloat(getComputedStyle(w).opacity));
      const reveal = Array.from(r.querySelectorAll('.h-photo')).some(p => p.getAnimations().some(a => a.effect && a.effect.getKeyframes().some(k => k.clipPath)));
      return { n, words, reveal, card: r.querySelector('.pb-card').classList.contains('is-in') };
    }, R);
    if (m.n[0] > 0 && m.n[0] < M.the_t && m.n[1] < M.sucre_t) seen.counter = true;
    if (m.words.some(o => o < 1) && m.words.some(o => o >= 0)) seen.words = seen.words || (m.words.some(o => o > 0.01 && o < 0.99) || m.words.some(o => o === 0));
    if (m.reveal) seen.reveal = true;
    if (m.card) seen.hiddenCard = false;
    await page.waitForTimeout(60);
  }
  t.ok(seen.counter, 'entrée : les deux compteurs montent (valeurs intermédiaires observées)', seen);
  t.ok(seen.words, 'entrée : le titre se révèle mot à mot (mots à opacité intermédiaire)', seen);
  t.ok(seen.reveal, 'entrée : les photos se révèlent par masque (animation clip-path)', seen);
  t.ok(seen.hiddenCard, 'entrée (étape 0) : l\'encadré n\'apparaît pas tout seul', seen);
  await page.evaluate(() => ATAY.engine.settled(20000));
  const fin = await page.evaluate(s => Array.from(document.querySelectorAll(s + ' .pb-num')).map(n => n.textContent), R);
  t.ok(fin[0] === '18 430' && fin[1] === '447 559', 'après l\'entrée : compteurs à leur valeur finale', fin);
  // étapes animées : l'encadré balaie, les verres se remplissent, le fil rouge glisse
  await page.evaluate(() => ATAY.engine.go('problematique', 1, { animate: true }));
  await page.waitForTimeout(120);
  const mid1 = await page.evaluate(s => { const r = document.querySelector(s); return { photo: parseFloat(getComputedStyle(r.querySelector('.h-photo--br')).opacity), clip: getComputedStyle(r.querySelector('.pb-card')).clipPath }; }, R);
  t.ok(mid1.photo > 0 && mid1.photo < 1, 'étape 1 animée : la grande photo s\'efface en fondu (pas de disparition sèche)', mid1);
  await page.evaluate(() => ATAY.engine.settled(20000));
  await page.evaluate(() => ATAY.engine.go('problematique', 2, { animate: true }));
  await page.waitForTimeout(700);
  const mid2 = await page.evaluate(s => Array.from(document.querySelectorAll(s + ' .pb-liquid')).map(l => getComputedStyle(l).translate), R);
  const fy = D.verres.map(v => (79 - v.level * 94));
  t.ok(mid2.some(v => { const y = parseFloat(v.split(' ')[1]); return y > 0 && y < 112; }) && mid2.every(v => parseFloat(v.split(' ')[1]) > Math.min(...fy) - 0.5), 'étape 2 animée : les verres se remplissent en cascade (niveaux intermédiaires)', mid2);
  await page.evaluate(() => ATAY.engine.settled(20000));
  const done2 = await page.evaluate(s => Array.from(document.querySelectorAll(s + ' .pb-liquid')).map(l => parseFloat(getComputedStyle(l).translate.split(' ')[1])), R);
  t.ok(done2.every((y, i) => Math.abs(y - fy[i]) < 0.5), 'étape 2 terminée : niveaux finaux exacts', done2);
  // retour d'étape animé : 2 → 1 → 0 (les éléments repartent proprement)
  await page.evaluate(() => ATAY.engine.go('problematique', 0, { animate: true }));
  await page.evaluate(() => ATAY.engine.settled(20000));
  const s0 = await status(page);
  t.ok(!s0.card.in && !s0.verres.in && !s0.fil.in && s0.photoBr === 1 && s0.cls.length === 0, 'retour animé à l\'étape 0 : tout est revenu à l\'état initial', s0);

  /* ═══ 3. Interactions ═══ */
  await page.evaluate(() => ATAY.engine.go('problematique', 3, { animate: false }));
  await page.evaluate(() => ATAY.engine.settled(20000));
  await page.waitForTimeout(300);
  // info-bulle riche sur les nombres
  for (const [i, wanted] of [[0, ['par habitant', String(M.the_kg_hab).replace('.', ','), String(M.the_musd).replace('.', ',')]], [1, ['par habitant', String(M.sucre_kg_hab).replace('.', ','), String(M.sucre_musd).replace('.', ','), '24']]]) {
    const p = await L.centerOf(page, `${R} .pb-num:nth-of-type(${i + 1})`).catch(() => null);
    const pos = await page.evaluate(([s, i]) => { const b = document.querySelectorAll(s + ' .pb-num')[i].getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, [R, i]);
    await page.mouse.move(pos.x, pos.y);
    await page.waitForTimeout(400);
    const tip = await page.evaluate(s => { const e = document.querySelector(s + ' .atay-tip'); if (!e) return null; const st = document.getElementById('stage').getBoundingClientRect(), k = st.width / 1920, b = e.getBoundingClientRect(); return { on: e.classList.contains('is-on'), text: e.textContent, x: (b.left - st.left) / k, y: (b.top - st.top) / k, w: b.width / k, h: b.height / k }; }, R);
    t.ok(tip && tip.on && wanted.every(w => L.norm(tip.text).includes(w)), `info-bulle du nombre ${i + 1} : ${wanted.join(' · ')}`, tip && tip.text);
    t.ok(tip && tip.x >= 0 && tip.y >= 0 && tip.x + tip.w <= 1920 + 1 && tip.y + tip.h <= 1080 + 1, `info-bulle ${i + 1} : reste dans la scène`, tip);
    await page.mouse.move(5, 5);
    await page.waitForTimeout(300);
    const off = await page.evaluate(s => !document.querySelector(s + ' .atay-tip').classList.contains('is-on'), R);
    t.ok(off, `info-bulle ${i + 1} : disparaît quand la souris part`);
  }
  // survol d'un verre : il s'incline, les autres s'estompent
  const v2 = await page.evaluate(s => { const b = document.querySelectorAll(s + ' .pb-verre')[1].getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, R);
  await page.mouse.move(v2.x, v2.y);
  await page.waitForTimeout(700);
  const hov = await page.evaluate(s => { const v = Array.from(document.querySelectorAll(s + ' .pb-verre')); return { rot: v.map(x => getComputedStyle(x.querySelector('.pb-glass')).rotate), op: v.map(x => parseFloat(getComputedStyle(x).opacity)) }; }, R);
  const deg = v => parseFloat(v);                              // le balancement ambiant (±1,4°) s'ajoute à l'inclinaison
  t.ok(Math.abs(deg(hov.rot[1]) - 7) < 1.8 && Math.abs(deg(hov.rot[0])) < 1.8 && Math.abs(deg(hov.rot[2])) < 1.8, 'survol : le verre visé s\'incline de 7° (les autres restent droits)', hov);
  t.ok(hov.op[1] === 1 && hov.op[0] < 1 && hov.op[2] < 1, 'survol : les autres verres s\'estompent', hov);
  // clic sur chaque verre → verre-N ; retour par la slide d'origine
  for (const [i, id] of [[0, 'verre-1'], [1, 'verre-2'], [2, 'verre-3']]) {
    await page.evaluate(() => ATAY.engine.go('problematique', 3, { animate: false }));
    await page.evaluate(() => ATAY.engine.settled(20000));
    const pos = await page.evaluate(([s, i]) => { const b = document.querySelectorAll(s + ' .pb-verre')[i].getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, [R, i]);
    await page.mouse.click(pos.x, pos.y);
    await page.waitForFunction(id => ATAY.engine.state().id === id, id, { timeout: 8000 }).catch(() => {});
    t.ok((await state(page)).id === id, `clic sur le verre ${i + 1} → ${id}`, await state(page));
  }
  // clavier : Tab jusqu'à un verre, Entrée
  await page.evaluate(() => ATAY.engine.go('problematique', 3, { animate: false }));
  await page.evaluate(() => ATAY.engine.settled(20000));
  await page.evaluate(s => document.querySelectorAll(s + ' .pb-verre')[1].focus(), R);
  const foc = await page.evaluate(s => document.activeElement && document.activeElement.className, R);
  t.ok(String(foc).includes('pb-verre'), 'un verre accepte le focus clavier', foc);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => ATAY.engine.state().id === 'verre-2', null, { timeout: 8000 }).catch(() => {});
  t.ok((await state(page)).id === 'verre-2', 'Entrée sur le 2e verre → verre-2', await state(page));
  // verres non révélés : inertes (étape 1)
  await page.evaluate(() => ATAY.engine.go('problematique', 1, { animate: false }));
  await page.evaluate(() => ATAY.engine.settled(20000));
  const inert = await page.evaluate(s => document.querySelector(s + ' .pb-verres').inert, R);
  t.ok(inert === true, 'verres non révélés (étape 1) : inertes (ni clic, ni tabulation)');
  // navigation ATAY du kit : clic « 2e verre » → verre-2
  const nv = await page.evaluate(s => { const b = document.querySelectorAll(s + ' .hv-nav-link')[1].getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, R);
  await page.mouse.click(nv.x, nv.y);
  await page.waitForFunction(() => ATAY.engine.state().id === 'verre-2', null, { timeout: 8000 }).catch(() => {});
  t.ok((await state(page)).id === 'verre-2', 'navigation ATAY : clic « 2e verre » → verre-2', await state(page));
  t.ok(deck.errors(page).length === 0, 'mode animé : console propre', deck.errors(page));
  await browser.close();

  /* ═══ 4. Tailles de fenêtre, ?print, mouvement réduit ═══ */
  const geo = {};
  for (const [w, h] of [[1280, 720], [1920, 1080], [2560, 1440]]) {
    ({ browser, page } = await deck.open({ query: 'test=1', w, h }));
    await deck.go(page, 'problematique', 3);
    geo[w] = {};
    for (const [k, sel] of Object.entries({ title: 'h1', intro: '.pb-intro', card: '.pb-card', verres: '.pb-verres', fil: '.pb-fil', bl: '.h-photo--bl' })) geo[w][k] = await L.stageRect(page, `${R} ${sel}`);
    t.ok(deck.errors(page).length === 0, `${w}×${h} : console propre`, deck.errors(page));
    await browser.close();
  }
  const same = Object.keys(geo[1920]).every(k => ['x', 'y', 'w', 'h'].every(p => Math.abs(geo[1280][k][p] - geo[1920][k][p]) < 1.5 && Math.abs(geo[2560][k][p] - geo[1920][k][p]) < 1.5));
  t.ok(same, 'même mise en page à 1280×720, 1920×1080 et 2560×1440 (px de scène identiques à ±1,5 px)', geo);

  ({ browser, page } = await deck.open({ query: 'print' }));
  await page.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 20000 });
  const pr = await page.evaluate(s => { const r = document.querySelector(s); return r ? { cls: ['s1', 's2', 's3'].filter(c => r.classList.contains(c)), fil: r.querySelector('.pb-fil').classList.contains('is-in'), card: r.querySelector('.pb-card').classList.contains('is-in'), verres: r.querySelector('.pb-verres').classList.contains('is-in'), num: r.querySelector('.pb-num').textContent, brOp: getComputedStyle(r.querySelector('.h-photo--br')).opacity } : null; }, R);
  t.ok(pr && pr.cls.join() === 's1,s2,s3' && pr.fil && pr.card && pr.verres && pr.num === '18 430' && pr.brOp === '0', '?print : état final complet (encadré, verres, fil rouge, compteurs finaux)', pr);
  t.ok(deck.errors(page).length === 0, '?print : console propre', deck.errors(page));
  await browser.close();

  ({ browser, page } = await deck.open({ query: '', reducedMotion: true }));
  await page.evaluate(() => ATAY.engine.go('title', 0, { animate: false }));
  await page.evaluate(() => ATAY.engine.go('problematique', 0, { animate: true, transition: 'none' }));
  await page.evaluate(() => ATAY.engine.settled(5000));
  const rm0 = await status(page);
  await page.evaluate(() => ATAY.engine.go('problematique', 3, { animate: true }));
  await page.evaluate(() => ATAY.engine.settled(5000));
  const rm3 = await page.evaluate(s => ({ st: null, loops: document.querySelector(s).getAnimations({ subtree: true }).length, num: document.querySelector(s + ' .pb-num').textContent, fy: Array.from(document.querySelectorAll(s + ' .pb-liquid')).map(l => getComputedStyle(l).translate) }), R);
  const rs3 = await status(page);
  t.ok(rs3.fil.in && rs3.verres.in && rs3.card.in && rm3.num === '18 430', 'mouvement réduit : état final immédiat (étape 3 complète)', { rs3, rm3 });
  t.ok(rm3.loops === 0 && rm0.card.in === false, 'mouvement réduit : aucune animation en cours, aucune boucle', { rm3, rm0 });
  t.ok(deck.errors(page).length === 0, 'mouvement réduit : console propre', deck.errors(page));
  await browser.close();

  process.exit(t.done());
})().catch(e => { console.error(e); process.exit(2); });
