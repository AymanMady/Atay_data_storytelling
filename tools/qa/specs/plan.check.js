#!/usr/bin/env node
/* Vérification de la slide « plan » — node tools/qa/specs/plan.check.js
   Relit le DOM (?test, 1920×1080) : textes exacts du PPTX, polices / tailles / couleurs, positions de la slide Canva (± 1,5 px),
   les deux tourbillons (1 chemin composé + 281 / 17 fils), l'état à chaque étape (0 = titre + tourbillons ; 1, 2, 3 = une ligne de plus),
   l'aller-retour 0→1→2→1→0→2→0→3→0 (captures identiques à état identique), arrivée par la gauche (dernier état), puis, en mode animé :
   tracé des tourbillons (calque de traits présent puis retiré), survol (verre incliné de 6°, texte vert profond), clic / clavier →
   verre-1 / verre-2 / verre-3, lignes non révélées inertes, 1280×720 et 2560×1440, ?print, mouvement réduit, console propre.
   Code de sortie ≠ 0 si un test échoue. */
const crypto = require('crypto');
const deck = require('../deck');

let fails = 0, passes = 0;
function ok(cond, msg, extra) { if (cond) passes++; else { fails++; console.log('  ✗ ' + msg + (extra !== undefined ? ' — ' + JSON.stringify(extra) : '')); } }
const near = (a, b, tol) => Math.abs(a - b) <= tol;
const R = '#slide-plan';
const md5 = buf => crypto.createHash('md5').update(buf).digest('hex');

/* PPTX : verre (left, top, 104,15 × 160,1), texte (left, top du cadre + margin-top −2,44), cible de navigation */
const LINES = [
  { text: 'Combien consommons-nous ?', to: 'verre-1', glass: [470.86, 331.78], textXY: [608.08, 373.19] },
  { text: 'Qui nous fournit et combien cela coûte ?', to: 'verre-2', glass: [470.86, 563.86], textXY: [616.97, 605.27] },
  { text: 'Quel est le véritable impact ?', to: 'verre-3', glass: [470.86, 795.96], textXY: [608.08, 824.45] }
];
const DEEP = 'rgb(5, 96, 45)';

const stageRect = (page, sel) => page.evaluate(([s]) => {
  const e = document.querySelector(s); if (!e) return null;
  const st = document.getElementById('stage').getBoundingClientRect(), k = st.width / 1920, b = e.getBoundingClientRect();
  return { x: (b.left - st.left) / k, y: (b.top - st.top) / k, w: b.width / k, h: b.height / k };
}, [R + ' ' + sel]);
const stageXY = (page, x, y) => page.evaluate(([x, y]) => { const st = document.getElementById('stage').getBoundingClientRect(), k = st.width / 1920; return { x: st.left + x * k, y: st.top + y * k }; }, [x, y]);
/** État visible des trois lignes : classe, inert, opacité du texte, clip du verre, souligné. */
const lineStates = page => page.evaluate(s => Array.from(document.querySelectorAll(s + ' .line')).map(l => {
  const q = l.querySelector('.q'), img = l.querySelector('.gl img');
  return { on: l.classList.contains('is-on'), inert: l.inert, op: parseFloat(getComputedStyle(q).opacity), clip: getComputedStyle(img).clipPath, ul: getComputedStyle(q, '::after').scale };
}), R);
const slideId = async page => (await deck.state(page)).id;

(async () => {
  /* ═══ 1. Contenu, polices, positions, état à chaque étape (?test) ═══ */
  let { browser, page } = await deck.open({ query: 'test=1' });
  const flow = await deck.flow(page);
  const me = flow.find(s => s.id === 'plan');
  ok(me && me.steps === 3 && me.title === 'PLAN', 'titre « PLAN » et 3 étapes', me);

  await deck.go(page, 'plan', 0);
  const base = await page.evaluate(s => {
    const t = document.querySelector(s + ' .plan-title'), ch = Array.from(t.querySelectorAll('.ia-ch')), c = getComputedStyle(t.querySelector('p'));
    const sw = document.querySelector(s + ' .swirl'), wv = document.querySelector(s + ' .wave');
    return { sr: t.querySelector('.sr-only').textContent, letters: ch.map(x => x.textContent).join(''), n: ch.length, font: c.fontFamily, size: c.fontSize, weight: c.fontWeight, color: c.color, ls: c.letterSpacing,
      swirlSt: sw.querySelectorAll('.st path').length, swirlFl: sw.querySelectorAll('.fl').length, waveSt: wv.querySelectorAll('.st path').length, waveFl: wv.querySelectorAll('.fl').length,
      stDisplay: getComputedStyle(sw.querySelector('.st')).display, fillColor: getComputedStyle(sw.querySelector('.fl')).fill, lines: document.querySelectorAll(s + ' .line').length };
  }, R);
  ok(base.sr === 'PLAN ' && base.letters === 'PLAN ' && base.n === 5, '« PLAN » (avec l\'espace finale du PPTX) en lettres', base);
  ok(base.font.includes('Oswald') && base.size === '133.08px' && base.weight === '700' && base.color === 'rgb(35, 31, 32)' && base.ls === '13.04px', 'PLAN : Oswald 700, 133,08 px, #231F20, interlettrage 13,04 px', base);
  ok(base.swirlSt === 281 && base.swirlFl === 1 && base.waveSt === 17 && base.waveFl === 1 && base.lines === 3, 'tourbillons (281 + 17 fils, 1 remplissage chacun) et 3 lignes', base);
  ok(base.stDisplay === 'none' && base.fillColor === 'rgb(77, 191, 56)', 'au repos : calque de traits masqué, remplissage #4dbf38', base);
  const title = await stageRect(page, '.plan-title p');
  ok(near(title.x + title.w / 2, 522.94 + 778.68 / 2, 2), 'PLAN centré dans sa boîte du PPTX', title);
  const ws = await Promise.all([stageRect(page, '.swirl'), stageRect(page, '.wave')]);
  ok(ws[0].x < 0 && ws[0].x + ws[0].w > 100 && ws[1].y < 0 && ws[1].x + ws[1].w > 1920, 'tourbillons posés comme dans le PPTX (rognés par les bords)', ws);

  // état 0 : titre + tourbillons, aucune ligne
  let st = await lineStates(page);
  ok(st.every(l => !l.on && l.inert && l.op === 0 && l.clip.startsWith('inset(100%') && l.ul === '0 1'), 'étape 0 : aucune ligne (verres vides, textes masqués, inertes)', st);

  const hashes = {};
  const shot = async step => md5(await page.screenshot());
  for (let k = 0; k <= 3; k++) {
    await deck.go(page, 'plan', k);
    st = await lineStates(page);
    ok(st.every((l, i) => l.on === (i < k) && l.inert === !(i < k) && l.op === (i < k ? 1 : 0) && l.ul === (i < k ? '1' : '0 1') && (i < k ? l.clip.startsWith('inset(0') : l.clip.startsWith('inset(100%'))), `étape ${k} : ${k} ligne(s) révélée(s)`, st);
    hashes[k] = await shot(k);
    if (k >= 1) {
      const i = k - 1, L = LINES[i];
      const txt = await page.evaluate(([s, i]) => document.querySelectorAll(s + ' .q')[i].textContent, [R, i]);
      ok(txt === L.text, `texte exact de la ligne ${k}`, txt);
      const g = await stageRect(page, `.line-${k} .gl img`);
      ok(near(g.x, L.glass[0], 1.5) && near(g.y, L.glass[1], 1.5) && near(g.w, 104.15, 1.5) && near(g.h, 160.1, 1.5), `verre ${k} : position et taille du PPTX`, g);
      const q = await stageRect(page, `.line-${k} .q`);
      ok(near(q.x, L.textXY[0], 1.5) && near(q.y, L.textXY[1], 1.5), `question ${k} : position du PPTX`, q);
      const f = await page.evaluate(([s, i]) => { const c = getComputedStyle(document.querySelectorAll(s + ' .q')[i]); return [c.fontFamily, c.fontSize, c.lineHeight, c.color]; }, [R, i]);
      ok(f[0].includes('Vidaloka') && f[1] === '67.52px' && f[2] === '75.63px' && f[3] === 'rgb(0, 0, 0)', `question ${k} : Vidaloka 67,52 px, noir`, f);
      const ul = await page.evaluate(([s, i]) => { const q = document.querySelectorAll(s + ' .q')[i], b = q.getBoundingClientRect(), c = getComputedStyle(q, '::after'); return { w: parseFloat(c.width), qw: b.width, bg: c.backgroundColor, h: parseFloat(c.height) }; }, [R, i]);
      ok(near(ul.w, ul.qw, 1) && ul.bg === 'rgb(100, 139, 51)' && near(ul.h, 5, 0.5), `trait olive sous la question ${k} (largeur du texte)`, ul);
    }
  }
  // aller-retour d'étapes : états identiques => captures identiques
  const seq = [0, 1, 2, 1, 0, 2, 0, 3, 0, 3, 1];
  const seen = {};
  for (const k of seq) {
    await deck.go(page, 'plan', k);
    const h = await shot(k);
    ok(h === hashes[k], `aller-retour : étape ${k} identique à sa 1re capture`);
    seen[k] = h;
  }
  ok(new Set([0, 1, 2, 3].map(k => hashes[k])).size === 4, 'les 4 états sont visuellement distincts');
  // arrivée par la gauche (retour arrière depuis la slide suivante, « problematique ») : dernier état
  await deck.go(page, 'problematique', 0);
  await page.evaluate(() => ATAY.engine.prev({ animate: false }));
  await page.evaluate(() => ATAY.engine.settled(4000));
  const back = await deck.state(page);
  st = await lineStates(page);
  ok(back.id === 'plan' && back.step === 3 && st.every(l => l.on), 'retour arrière (←) : « plan » réapparaît à l\'étape 3 (3 lignes)', { back, st });
  ok(deck.errors(page).length === 0, '?test : console propre', deck.errors(page));
  await browser.close();

  /* ═══ 2. Entrée animée : tracé des tourbillons, lettres, étapes ═══ */
  ({ browser, page } = await deck.open({ query: '' }));
  await page.evaluate(() => ATAY.engine.go('title', 0, { animate: false }));
  await page.waitForTimeout(400);
  const t0 = Date.now();
  await page.evaluate(() => ATAY.engine.go('plan', 0, { animate: true, direction: 1, transition: 'none' }));
  await page.waitForTimeout(700);
  const mid = await page.evaluate(s => {
    const r = document.querySelector(s), paths = Array.from(r.querySelectorAll('.swirl .st path'));
    return { drawing: r.classList.contains('is-drawing'), display: getComputedStyle(r.querySelector('.swirl .st')).display, running: paths.filter(p => p.getAnimations().length).length,
      dash: paths.slice(0, 40).some(p => { const c = getComputedStyle(p); return c.strokeDasharray !== 'none' && parseFloat(c.strokeDashoffset) > 0 && parseFloat(c.strokeDashoffset) < 1; }),
      letters: Array.from(r.querySelectorAll('.ia-ch')).map(c => parseFloat(getComputedStyle(c).opacity)), lines: Array.from(r.querySelectorAll('.line')).filter(l => l.classList.contains('is-on')).length };
  }, R);
  ok(mid.drawing && mid.display !== 'none' && mid.running > 100 && mid.dash, 'à 0,7 s : les tourbillons sont en cours de tracé (stroke-dashoffset)', mid);
  ok(mid.lines === 0, 'état 0 : aucune ligne révélée pendant l\'entrée', mid.lines);
  await page.evaluate(() => ATAY.engine.settled(8000));
  const dur = Date.now() - t0;
  ok(dur > 1400 && dur < 3500, 'entrée ≈ 1,6 s', dur);
  const end = await page.evaluate(s => {
    const r = document.querySelector(s);
    return { drawing: r.classList.contains('is-drawing'), display: getComputedStyle(r.querySelector('.swirl .st')).display, fill: getComputedStyle(r.querySelector('.swirl .fl')).fillOpacity,
      letters: Array.from(r.querySelectorAll('.ia-ch')).map(c => parseFloat(getComputedStyle(c).opacity)), floats: ['.swirl', '.wave'].map(x => r.querySelector(x).getAnimations().some(a => a.id === 'atay:loop')) };
  }, R);
  ok(!end.drawing && end.display === 'none' && end.fill === '1' && end.letters.every(o => o === 1), 'fin d\'entrée : calque de traits retiré, remplissage plein, PLAN visible', end);
  ok(end.floats.every(Boolean), 'tourbillons : dérive douce en boucle (data-loop float)', end.floats);

  // étapes animées : 0 → 3, puis retours
  for (const k of [1, 2, 3]) {
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(150);
    const mid2 = await page.evaluate(s => { const l = document.querySelectorAll(s + ' .line')[0]; return getComputedStyle(l.querySelector('.gl img')).clipPath; }, R);
    if (k === 1) { const m = /inset\(([\d.]+)%/.exec(mid2); ok(m && +m[1] > 1 && +m[1] < 99, 'étape 1 : le verre se remplit progressivement (clip-path en cours)', mid2); }
    await page.evaluate(() => ATAY.engine.settled(6000));
    st = await lineStates(page);
    ok(st.filter(l => l.on).length === k && st.every((l, i) => l.op === (i < k ? 1 : 0)), `→ étape ${k} : ${k} ligne(s), textes visibles`, st);
  }
  for (const k of [2, 1, 0]) {
    await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(900);
    await page.evaluate(() => ATAY.engine.settled(6000));
    st = await lineStates(page);
    ok(st.filter(l => l.on).length === k && st.every((l, i) => l.op === (i < k ? 1 : 0)), `← étape ${k} : la dernière ligne s'est retirée`, st);
  }
  // saut direct 0 → 3 (cascade) : tout est révélé, rien n'est resté bloqué
  await page.evaluate(() => ATAY.engine.go('plan', 0, { animate: false }));
  await page.evaluate(() => ATAY.engine.go('plan', 3, { animate: true }));
  await page.evaluate(() => ATAY.engine.settled(8000));
  st = await lineStates(page);
  ok(st.every(l => l.on && l.op === 1), 'saut 0 → 3 : les trois lignes sont révélées en cascade', st);

  /* ═══ 3. Interactions : survol, clic, clavier, lignes inertes ═══ */
  const p2 = await stageXY(page, 900, 640);
  await page.mouse.move(p2.x, p2.y);                               // ligne 2 (texte)
  await page.waitForTimeout(900);
  const hov = await page.evaluate(s => { const l = document.querySelector(s + ' .line-2'); return { rot: getComputedStyle(l.querySelector('.gl')).rotate, color: getComputedStyle(l.querySelector('.q')).color, other: getComputedStyle(document.querySelector(s + ' .line-1 .gl')).rotate }; }, R);
  ok(near(parseFloat(hov.rot), 6, 0.3) && hov.color === DEEP && (hov.other === 'none' || hov.other === '0deg'), 'survol de la ligne 2 : verre incliné de 6°, texte vert profond (les autres lignes au repos)', hov);
  await page.mouse.move(1000, 40);
  await page.waitForTimeout(900);
  const unh = await page.evaluate(s => { const l = document.querySelector(s + ' .line-2'); return { rot: getComputedStyle(l.querySelector('.gl')).rotate, color: getComputedStyle(l.querySelector('.q')).color }; }, R);
  ok((unh.rot === 'none' || unh.rot === '0deg') && unh.color === 'rgb(0, 0, 0)', 'souris partie : verre redressé, texte noir', unh);

  for (let i = 0; i < 3; i++) {                                    // clic sur chaque ligne révélée
    await page.evaluate(() => ATAY.engine.go('plan', 3, { animate: false }));
    await page.evaluate(() => ATAY.engine.settled(4000));
    const c = await stageXY(page, LINES[i].textXY[0] + 120, LINES[i].textXY[1] + 38);
    await page.mouse.click(c.x, c.y);
    await page.evaluate(() => ATAY.engine.settled(8000));
    ok(await slideId(page) === LINES[i].to, `clic sur la ligne ${i + 1} → ${LINES[i].to}`, await slideId(page));
  }
  await page.evaluate(() => ATAY.engine.go('plan', 3, { animate: false }));        // clavier : Tab jusqu'à la ligne 1 puis Entrée
  await page.evaluate(() => { document.activeElement && document.activeElement.blur(); document.querySelector('#slide-plan .line-1').focus(); });
  await page.keyboard.press('Enter');
  await page.evaluate(() => ATAY.engine.settled(8000));
  ok(await slideId(page) === 'verre-1', 'clavier : Entrée sur la ligne 1 → verre-1', await slideId(page));
  await page.evaluate(() => ATAY.engine.go('plan', 3, { animate: false }));
  await page.evaluate(() => { document.querySelector('#slide-plan .line-3').focus(); });
  await page.keyboard.press('Space');
  await page.evaluate(() => ATAY.engine.settled(8000));
  ok(await slideId(page) === 'verre-3', 'clavier : Espace sur la ligne 3 → verre-3', await slideId(page));

  // lignes non révélées : ni cliquables ni atteignables au clavier
  await page.evaluate(() => ATAY.engine.go('plan', 1, { animate: false }));
  await page.evaluate(() => ATAY.engine.settled(4000));
  const c3 = await stageXY(page, 900, 860);
  const hit = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e && (e.closest('.line') ? e.closest('.line').className : e.className); }, [c3.x, c3.y]);
  ok(!/line/.test(String(hit)), 'étape 1 : la ligne 3 (non révélée) ne reçoit pas le pointeur', hit);
  await page.mouse.click(c3.x, c3.y);
  ok(await slideId(page) === 'plan', 'étape 1 : clic sur la ligne 3 sans effet');
  const tabbable = await page.evaluate(s => Array.from(document.querySelectorAll(s + ' .line')).map(l => l.inert), R);
  ok(JSON.stringify(tabbable) === '[false,true,true]', 'étape 1 : seules les lignes révélées sont atteignables (inert)', tabbable);
  ok(deck.errors(page).length === 0, 'mode animé : console propre', deck.errors(page));
  await browser.close();

  /* ═══ 4. Échelles, ?print, mouvement réduit ═══ */
  let ref = null;
  for (const [w, h] of [[1280, 720], [1920, 1080], [2560, 1440]]) {
    ({ browser, page } = await deck.open({ query: 'test=1', w, h }));
    await deck.go(page, 'plan', 3);
    const q = await stageRect(page, '.line-2 .q'), g = await stageRect(page, '.line-3 .gl img');
    if (!ref) ref = { q, g };
    ok(near(q.x, ref.q.x, 1) && near(q.y, ref.q.y, 1) && near(g.x, ref.g.x, 1) && near(g.y, ref.g.y, 1), `${w}×${h} : même mise en page`, { q, g, ref });
    await browser.close();
  }
  ({ browser, page } = await deck.open({ query: 'print=1' }));
  await page.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 15000 });
  const pr = await page.evaluate(s => { const r = document.querySelector(s); return { lines: Array.from(r.querySelectorAll('.line')).map(l => l.classList.contains('is-on')), op: Array.from(r.querySelectorAll('.q')).map(q => parseFloat(getComputedStyle(q).opacity)),
    drawing: r.classList.contains('is-drawing'), anims: r.getAnimations({ subtree: true }).length, letters: Array.from(r.querySelectorAll('.ia-ch')).map(c => parseFloat(getComputedStyle(c).opacity)) }; }, R);
  ok(pr.lines.every(Boolean) && pr.op.every(o => o === 1) && !pr.drawing && pr.anims === 0 && pr.letters.every(o => o === 1), '?print : état final (3 lignes), sans mouvement', pr);
  await browser.close();
  ({ browser, page } = await deck.open({ query: '', reducedMotion: true }));
  await page.evaluate(() => ATAY.engine.go('title', 0, { animate: false }));
  await page.evaluate(() => ATAY.engine.go('plan', 0, { animate: true, direction: 1 }));
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(250);
  const rm = await page.evaluate(s => { const r = document.querySelector(s); return { on: r.querySelectorAll('.line.is-on').length, op: parseFloat(getComputedStyle(r.querySelector('.line-1 .q')).opacity), anims: r.getAnimations({ subtree: true }).length,
    drawing: r.classList.contains('is-drawing'), letters: Array.from(r.querySelectorAll('.ia-ch')).map(c => parseFloat(getComputedStyle(c).opacity)) }; }, R);
  ok(rm.on === 1 && rm.op === 1 && rm.anims === 0 && !rm.drawing && rm.letters.every(o => o === 1), 'mouvement réduit : états finaux immédiats, sans tracé ni boucle', rm);
  ok(deck.errors(page).length === 0, 'mouvement réduit : console propre', deck.errors(page));
  await browser.close();

  console.log(fails ? `\n✗ plan : ${fails} échec(s), ${passes} test(s) réussi(s)` : `✓ plan : ${passes} tests réussis`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
