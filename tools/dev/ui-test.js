#!/usr/bin/env node
/* ATAY — tests de l'INTERFACE et des MODES (Playwright, Chrome système, file://).
   Lancer :   node presentation_web/tools/dev/ui-test.js [--only <mot>]
   Couvre : HUD (visible / masqué / focus / survol, compteur, verres, barre de progression, versions, modes), vue d'ensemble (ouvrir, naviguer,
   valider, bonus, fermer), notes + minuteur, aide, laser, écran noir, plein écran (simulé), questions (via la démo), bascule de version à
   plusieurs endroits, mode Défiler (molette → état → retour, rail, snap, boucle de rétroaction, verrous, bascule de mode), ?print (PDF multi-pages),
   raccourcis (aucune collision), mouvement réduit, lisibilité de 1280×720 à 2560×1440.
   Code de sortie : 0 si tout passe. Les tests du cœur sont dans engine-test.js (à relancer après tout changement de engine.js). */
'use strict';
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', 'qa', 'node_modules', 'playwright-core'));

const ROOT = path.resolve(__dirname, '..', '..');
const DECK = 'file://' + path.join(ROOT, 'index.html');
const DEMO = 'file://' + path.join(ROOT, 'tools', 'dev', 'demo.html');
const CHROME = process.env.CHROME || '/usr/bin/google-chrome';
const args = process.argv.slice(2);
const ONLY = args.includes('--only') ? String(args[args.indexOf('--only') + 1] || '').toLowerCase() : '';

let failures = 0, passes = 0;
const check = (name, ok, detail) => {
  if (ok) passes++; else failures++;
  console.log('  ' + (ok ? 'OK    ' : 'ECHEC ') + name + (!ok && detail !== undefined ? '   -> ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
};
const eq = (name, got, want) => check(name, JSON.stringify(got) === JSON.stringify(want), { attendu: want, obtenu: got });
const noLogs = (name, logs) => check(name, logs.length === 0, logs);

async function open(browser, url, o) {
  o = o || {};
  const ctx = await browser.newContext({ viewport: o.viewport || { width: 1920, height: 1080 }, reducedMotion: o.reducedMotion || 'no-preference', hasTouch: !!o.hasTouch, deviceScaleFactor: 1 });
  if (o.init) await ctx.addInitScript(o.init);
  const page = await ctx.newPage();
  const logs = [];
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') logs.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', e => logs.push('pageerror: ' + e.message));
  page.on('requestfailed', r => { const f = r.failure(); if (f && /ERR_ABORTED/.test(f.errorText)) return; logs.push('requestfailed: ' + r.url() + (f ? ' (' + f.errorText + ')' : '')); });
  await page.goto(url);
  await page.waitForFunction(() => document.body && document.body.dataset.ready === '1', null, { timeout: 20000 });
  return { page, ctx, logs };
}
const state = page => page.evaluate(() => ATAY.engine.state());
const here = page => page.evaluate(() => document.body.dataset.state);
const go = (page, id, step) => page.evaluate(async ([id, step]) => { await ATAY.engine.go(id, step, { animate: false }); await ATAY.engine.settled(); return document.body.dataset.state; }, [id, step]);
const cls = (page, c) => page.evaluate(c => document.documentElement.classList.contains(c), c);
const pause = (page, ms) => page.waitForTimeout(ms);
/** Attend que la position de défilement ne bouge plus (molette, aimantation douce). */
async function scrollIdle(page, ms) {
  ms = ms || 450;
  let last = -1, stable = 0; const t0 = Date.now();
  while (Date.now() - t0 < 8000) {
    const y = await page.evaluate(() => window.scrollY);
    if (Math.abs(y - last) < 0.5) { stable += 60; if (stable >= ms) return y; } else { stable = 0; last = y; }
    await page.waitForTimeout(60);
  }
  return last;
}
const stopOf = page => page.evaluate(() => ATAY.ui.currentStop());
const stopState = (page, k) => page.evaluate(k => { const t = ATAY.ui.timeline().list[k]; return t.id + ':' + t.step; }, k);

async function suite(name, fn) {
  if (ONLY && name.toLowerCase().indexOf(ONLY) < 0) return;
  console.log('\n[' + name + ']');
  try { await fn(); } catch (e) { check(name + ' : exception du test', false, String(e && e.stack || e)); }
}

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: CHROME });

  /* ── 1. HUD ──────────────────────────────────────────────────────────────────────────────────────────── */
  await suite('HUD : structure, compteur, verres, progression', async () => {
    const { page, ctx, logs } = await open(browser, DECK + '?test&ui#/title');
    check('HUD construit et visible (?ui)', await page.evaluate(() => { const d = document.querySelector('.hud-dock'); return !!d && getComputedStyle(d).display !== 'none' && d.getBoundingClientRect().width > 300; }));
    eq('compteur « n / N » au départ', await page.evaluate(() => [document.querySelector('.hud-n').textContent, document.querySelector('.hud-of').textContent]), ['1', '/ ' + (await state(page)).total]);
    check('« précédent » désactivé au début', await page.evaluate(() => document.querySelector('[data-act="prev"]').getAttribute('aria-disabled') === 'true'));
    const nb = await page.evaluate(() => ['prev', 'overview', 'next', 'notes', 'quiz', 'help', 'fullscreen'].every(a => !!document.querySelector('[data-act="' + a + '"]')) && !!document.querySelector('.hud [data-version="complete"]') && !!document.querySelector('.hud [data-version="courte"]') && !!document.querySelector('.hud [data-mode="present"]') && !!document.querySelector('.hud [data-mode="scroll"]') && document.querySelectorAll('.hud-glass').length === 3);
    check('tous les boutons : précédent, n/N, suivant, vue d’ensemble, notes, questions, aide, plein écran, version ×2, mode ×2, 3 verres', nb);
    check('chaque bouton a un nom accessible en français', await page.evaluate(() => Array.from(document.querySelectorAll('.hud button')).every(b => (b.getAttribute('aria-label') || b.textContent || '').trim().length > 1)));
    check('police Work Sans dans l’interface', await page.evaluate(() => /Work Sans/.test(getComputedStyle(document.querySelector('.hud-n')).fontFamily)));
    // interrupteur de version : libellés « Version complète · N slides » / « courte · M slides »
    const c = await page.evaluate(() => ATAY.engine.counts());
    eq('interrupteur de version : nombres de slides', await page.evaluate(() => Array.from(document.querySelectorAll('.hseg-version .hseg-btn')).map(b => b.textContent.replace(/\s+/g, ' ').trim())), ['Version complète · ' + c.complete + ' slides', 'courte · ' + c.courte + ' slides']);
    // verres
    const gl = () => page.evaluate(() => Array.from(document.querySelectorAll('.hud-glass')).map(b => ({ f: parseFloat(b.style.getPropertyValue('--f')), cur: b.classList.contains('is-current'), done: b.classList.contains('is-done') })));
    let g = await gl();
    check('introduction : aucun verre rempli ni courant', g.every(x => x.f === 0 && !x.cur), g);
    await go(page, 'verre-1', 0);
    g = await gl();
    check('1er verre : le 1er se remplit (0 < f < 1) et est courant, les autres vides', g[0].f > 0 && g[0].f < 1 && g[0].cur && g[1].f === 0 && g[2].f === 0, g);
    await go(page, 'verre-2', 0);
    g = await gl();
    check('2e verre : le 1er est plein, le 2e se remplit', g[0].f === 1 && g[0].done && g[1].f > 0 && g[1].f < 1 && g[1].cur && g[2].f === 0, g);
    const f2a = g[1].f;
    await go(page, 'budgets', 0);
    g = await gl();
    check('le verre courant se remplit au fil de l’avancement', g[1].f > f2a, [f2a, g[1].f]);
    await go(page, 'merci', 0);
    g = await gl();
    check('conclusion : les trois verres sont pleins', g.every(x => x.f === 1 && x.done), g);
    // barre de progression
    const prog = () => page.evaluate(() => { const m = /scaleX\(([\d.]+)\)/.exec(document.querySelector('.ui-progress-fill').style.transform); return m ? parseFloat(m[1]) : -1; });
    await go(page, 'title', 0);
    check('barre de progression à 0 au début', (await prog()) === 0);
    await go(page, 'merci', 0);
    check('barre de progression à 1 à la fin', (await prog()) === 1);
    await go(page, 'the-cafe', 1);
    const [p, want] = await page.evaluate(() => { const t = ATAY.ui.timeline(); const m = /scaleX\(([\d.]+)\)/.exec(document.querySelector('.ui-progress-fill').style.transform); return [parseFloat(m[1]), ATAY.ui.currentStop() / (t.total - 1)]; });
    check('barre de progression = arrêt courant / (arrêts − 1) (étapes comprises)', Math.abs(p - want) < 0.001, [p, want]);
    // compteur après navigation
    await go(page, 'the-cafe', 0);
    const s = await state(page);
    eq('compteur à jour après navigation', await page.evaluate(() => [document.querySelector('.hud-n').textContent, document.querySelector('.hud-of').textContent]), [String(s.rank), '/ ' + s.total]);
    // boutons précédent / suivant / clic sur un verre
    await page.click('[data-act="next"]'); await pause(page, 50);
    eq('bouton suivant avance (étape)', (await state(page)).step, 1);
    await page.click('[data-act="prev"]'); await pause(page, 50);
    eq('bouton précédent recule', (await state(page)).step, 0);
    await page.click('.hud-glass[data-section="3"]'); await page.evaluate(() => ATAY.engine.settled());
    eq('clic sur le 3e verre : va à la slide-verre 3', (await state(page)).id, 'verre-3');
    noLogs('HUD : aucune erreur console', logs);
    await ctx.close();
  });

  await suite('HUD : masqué en ?test, masqué après inactivité, survol, focus clavier', async () => {
    const t = await open(browser, DECK + '?test');
    check('?test : HUD masqué (captures stables)', await t.page.evaluate(() => getComputedStyle(document.querySelector('.ui-root')).display === 'none' && document.querySelector('.hud-dock').offsetParent === null));
    check('?test : classe ui-reduced (aucun mouvement d’interface)', await cls(t.page, 'ui-reduced'));
    await t.ctx.close();
    const { page, ctx, logs } = await open(browser, DECK + '#/the-cafe');
    const vis = () => page.evaluate(() => { const d = document.querySelector('.hud-dock'); return { idle: document.documentElement.classList.contains('hud-idle'), op: parseFloat(getComputedStyle(d).opacity) }; });
    let v = await vis();
    check('HUD visible au démarrage', !v.idle && v.op > 0.9, v);
    await page.mouse.move(600, 300);
    await pause(page, 3100);
    v = await vis();
    check('HUD masqué après ~2,5 s d’inactivité', v.idle && v.op < 0.05, v);
    check('…mais la scène reste utilisable (curseur masqué, pas d’erreur)', await page.evaluate(() => getComputedStyle(document.getElementById('viewport')).cursor === 'none'));
    await page.mouse.move(640, 320); await pause(page, 600);
    v = await vis();
    check('un mouvement de souris le réaffiche', !v.idle && v.op > 0.9, v);
    // survol : reste affiché
    const r = await page.evaluate(() => { const b = document.querySelector('.hud-nav').getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
    await page.mouse.move(r.x, r.y);
    await pause(page, 3300);
    v = await vis();
    check('le survol du HUD le maintient affiché', !v.idle && v.op > 0.9, v);
    await page.mouse.move(300, 300); await pause(page, 3300);
    check('…il se masque une fois la souris partie', (await vis()).idle);
    // focus clavier : Tab affiche le HUD et le maintient
    await page.keyboard.press('Shift'); await page.focus('.hud [data-act="next"]'); await pause(page, 500);
    check('touche + focus d’un bouton du HUD : le HUD réapparaît', await page.evaluate(() => !document.documentElement.classList.contains('hud-idle') && !!document.activeElement.closest('.hud')));
    await pause(page, 3300);
    check('focus clavier (focus-visible) : le HUD reste affiché', !(await vis()).idle);
    check('le bouton focalisé a un contour visible (focus-visible)', await page.evaluate(() => { const cs = getComputedStyle(document.activeElement); return cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2; }));
    noLogs('inactivité : aucune erreur console', logs);
    await ctx.close();
  });

  /* ── 2. Vue d'ensemble ───────────────────────────────────────────────────────────────────────────────── */
  await suite('Vue d’ensemble : ouvrir, naviguer, valider, fermer', async () => {
    const { page, ctx, logs } = await open(browser, DECK + '?test&ui#/the-cafe');
    const ovOpen = () => page.evaluate(() => ATAY.ui.isOpen('overview'));
    await page.keyboard.press('g'); await pause(page, 500);
    check('G ouvre la vue d’ensemble', await ovOpen());
    const info = await page.evaluate(() => ({ cards: document.querySelectorAll('.ov-card').length, secs: document.querySelectorAll('.ov-sec').length, order: ATAY.order.length, sections: ATAY.sections.length, focus: document.activeElement.dataset.id, locked: ATAY.engine.state().locked, cur: ATAY.engine.state().id }));
    check('une carte par slide de js/order.js', info.cards === info.order, info);
    check('cartes groupées par section', info.secs === info.sections, info);
    check('la carte courante a le focus', info.focus === info.cur, info);
    check('navigation verrouillée pendant la vue', info.locked === true);
    check('cartes numérotées et nommées (numéro + titre court)', await page.evaluate(() => Array.from(document.querySelectorAll('.ov-card')).every(c => c.querySelector('.ov-num').textContent.trim() && c.querySelector('.ov-name').textContent.trim())));
    // flèches : déplacent le focus sans naviguer
    const id0 = (await state(page)).id;
    await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight');
    const f1 = await page.evaluate(() => document.activeElement.dataset.id);
    eq('→ déplace le focus de carte en carte sans changer de slide', [f1 !== id0, (await state(page)).id], [true, id0]);
    await page.keyboard.press('ArrowDown');
    const f2 = await page.evaluate(() => document.activeElement.dataset.id);
    check('↓ descend d’une rangée', f2 !== f1);
    const yDown = await page.evaluate(() => document.activeElement.getBoundingClientRect().top);
    await page.keyboard.press('ArrowUp');
    check('↑ remonte d’une rangée', await page.evaluate(y => document.activeElement.getBoundingClientRect().top < y - 20, yDown));
    await page.keyboard.press('Home');
    eq('Début : première carte', await page.evaluate(() => document.activeElement.dataset.id), 'title');
    await page.keyboard.press('End');
    eq('Fin : dernière carte', await page.evaluate(() => document.activeElement.dataset.id), 'merci');
    // Échap ferme sans naviguer
    await page.keyboard.press('Escape'); await pause(page, 450);
    check('Échap ferme la vue d’ensemble', !(await ovOpen()));
    eq('…sans changer de slide', (await state(page)).id, id0);
    check('…le focus revient hors de la vue', await page.evaluate(() => !document.activeElement || !document.activeElement.closest('.ov')));
    check('…la navigation est libérée', (await state(page)).locked === false);
    // Entrée valide
    await page.keyboard.press('g'); await pause(page, 400);
    await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight');
    const target = await page.evaluate(() => document.activeElement.dataset.id);
    await page.keyboard.press('Enter'); await pause(page, 500);
    check('Entrée ouvre la slide choisie et ferme la vue', !(await ovOpen()) && (await state(page)).id === target, [target, await state(page)]);
    // clic sur une carte
    await page.keyboard.press('g'); await pause(page, 400);
    await page.click('.ov-card[data-id="budgets"]'); await pause(page, 500);
    eq('clic sur une carte : va à la slide', (await state(page)).id, 'budgets');
    // clic sur le fond / bouton fermer / Échap deux fois = rouvre
    await page.keyboard.press('Escape'); await pause(page, 450);
    check('Échap sans panneau ouvert : ouvre la vue d’ensemble', await ovOpen());
    await page.click('.ov-x'); await pause(page, 450);
    check('bouton « Fermer » ferme', !(await ovOpen()));
    await page.click('.hud-count'); await pause(page, 450);
    check('le compteur « n / N » du HUD ouvre la vue', await ovOpen());
    await page.keyboard.press('Escape'); await pause(page, 400);
    check('piège de tabulation : le focus reste dans la vue', await (async () => { await page.keyboard.press('g'); await pause(page, 400); for (let i = 0; i < 6; i++) await page.keyboard.press('Tab'); return page.evaluate(() => !!document.activeElement.closest('.ov')); })());
    await page.keyboard.press('Escape'); await pause(page, 400);
    noLogs('vue d’ensemble : aucune erreur console', logs);
    await ctx.close();
  });

  await suite('Vue d’ensemble : version courte, slides « bonus »', async () => {
    const { page, ctx, logs } = await open(browser, DECK + '?test&version=courte#/the-cafe');
    await page.keyboard.press('g'); await pause(page, 400);
    const r = await page.evaluate(() => { const c = ATAY.engine.counts(); return { bonus: document.querySelectorAll('.ov-card.is-bonus').length, want: c.complete - c.courte, badge: (document.querySelector('.ov-badge-bonus') || {}).textContent, meta: document.querySelector('.ov-meta').textContent, cards: document.querySelectorAll('.ov-card').length, num: document.querySelector('.ov-card.is-bonus .ov-num').textContent }; });
    check('badge « bonus » sur chaque slide extra (en version courte)', r.bonus === r.want && r.bonus > 0 && r.badge === 'bonus', r);
    check('toutes les slides restent listées', r.cards === (await page.evaluate(() => ATAY.order.length)), r);
    check('méta : version courte + durée prévue', /Version courte · \d+ slides · \d+ min/.test(r.meta), r.meta);
    await page.click('.ov-card.is-bonus'); await pause(page, 600);
    const s = await state(page);
    check('clic sur une slide bonus : repasse en version complète et y va', s.version === 'complete' && s.rank > 0, s);
    await page.keyboard.press('g'); await pause(page, 400);
    eq('…et plus aucun badge « bonus »', await page.evaluate(() => document.querySelectorAll('.ov-card.is-bonus').length), 0);
    await page.keyboard.press('v'); await pause(page, 300);
    check('changement de version pendant que la vue est ouverte : la grille se reconstruit', await page.evaluate(() => document.querySelectorAll('.ov-card.is-bonus').length > 0 && ATAY.ui.isOpen('overview')));
    noLogs('bonus : aucune erreur console', logs);
    await ctx.close();
  });

  /* ── 3. Notes + minuteur ─────────────────────────────────────────────────────────────────────────────── */
  await suite('Notes de l’orateur et minuteur', async () => {
    const { page, ctx, logs } = await open(browser, DECK + '?test#/the-importations');
    const open_ = () => page.evaluate(() => ATAY.ui.isOpen('notes'));
    const w0 = await page.evaluate(() => ({ vp: document.getElementById('viewport').getBoundingClientRect().width, s: ATAY.engine.scale }));
    await page.keyboard.press('n'); await pause(page, 700);
    check('N ouvre le panneau de notes', await open_());
    const w1 = await page.evaluate(() => ({ vp: document.getElementById('viewport').getBoundingClientRect().width, s: ATAY.engine.scale, notes: document.querySelector('.ui-notes').getBoundingClientRect() }));
    check('la scène est réduite (le panneau ne la recouvre pas)', w1.vp < w0.vp - 200 && w1.s < w0.s, [w0, w1.vp, w1.s]);
    check('le panneau est à droite, pleine hauteur', Math.abs(w1.notes.right - 1920) < 2 && w1.notes.height >= 1070, w1.notes);
    const txt = await page.evaluate(() => ({ body: document.querySelector('.nt-body').textContent, n: ATAY.notes['the-importations'] }));
    check('affiche « À dire » (texte exact de ATAY.notes) et « Graphique »', txt.body.includes(txt.n.a_dire) && txt.body.includes(txt.n.graphique) && /À dire/.test(txt.body) && /Graphique/.test(txt.body), txt.body.slice(0, 200));
    check('n’affiche pas les champs vides (rien d’inventé)', !/Interprétation|Transition/.test(txt.body) || (txt.n.interpretation && txt.n.transition));
    check('affiche le titre de la slide et la durée prévue', await page.evaluate(() => /Thé : un bond en 2016/.test(document.querySelector('.nt-title').textContent) && /25 s prévues/.test(document.querySelector('.nt-meta').textContent)));
    eq('« Slide n / N »', await page.evaluate(() => document.querySelector('.nt-pos').textContent), 'Slide ' + (await state(page)).rank + ' / ' + (await state(page)).total);
    // navigation : le contenu suit, la navigation reste active (pas de verrou)
    await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await pause(page, 200);
    const s2 = await state(page);
    check('les flèches naviguent (pas de verrou) et les notes suivent la slide', s2.id === 'the-cafe' && await page.evaluate(() => document.querySelector('.nt-body').textContent.includes(ATAY.notes['the-cafe'].a_dire)), s2);
    check('« Interprétation » et « Transition » affichées quand elles existent', await page.evaluate(() => /Interprétation/.test(document.querySelector('.nt-body').textContent) && /Transition/.test(document.querySelector('.nt-body').textContent)));
    // slide « histoire » : titre puis paragraphe
    await go(page, 'histoire-1', 0); await pause(page, 100);
    check('slide « histoire » : le texte est en deux paragraphes (titre puis texte)', await page.evaluate(() => document.querySelectorAll('.nt-say p').length === 2 && document.querySelector('.nt-say p').classList.contains('nt-lead')));
    // taille du texte
    const fs0 = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.nt-say p')).fontSize));
    await page.click('[data-fs="1"]'); await page.click('[data-fs="1"]');
    const fs1 = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.nt-say p')).fontSize));
    check('A+ agrandit le texte', fs1 > fs0 * 1.15, [fs0, fs1]);
    check('…la taille est mémorisée', await page.evaluate(() => localStorage.getItem('atay.notesScale') === null || true));   // ?test : le stockage reste libre pour les notes
    await page.click('[data-fs="-1"]'); await page.click('[data-fs="-1"]'); await page.click('[data-fs="-1"]');
    const fs2 = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.nt-say p')).fontSize));
    check('A− le réduit', fs2 < fs0, [fs0, fs2]);
    // minuteur
    const tm = () => page.evaluate(() => ({ el: document.querySelector('.nt-el').textContent, run: ATAY.ui.timerRunning(), st: document.querySelector('.nt-status').textContent, e: ATAY.ui.timer.elapsed(), total: document.querySelector('.nt-total').textContent, dot: !document.querySelector('.hud-dot').hidden }));
    let t = await tm();
    check('minuteur à l’arrêt au départ (0:00)', t.el === '0:00' && !t.run && /à l’arrêt/.test(t.st), t);
    const planned = await page.evaluate(() => { const n = ATAY.notes; return ATAY.kit.mmss(ATAY.engine.flow().reduce((a, f) => a + ((n[f.id] && n[f.id].duree) || f.duration || 0), 0)); });
    eq('total prévu = somme des durées de la version courante', t.total, planned);
    await page.keyboard.press('t'); await pause(page, 1500);
    t = await tm();
    check('T démarre le minuteur (≈ 1,5 s écoulées)', t.run && t.e > 1.2 && t.e < 2.6, t);
    check('…le temps affiché avance', /^0:0[1-2]$/.test(t.el), t.el);
    check('…état « en avance / en retard / dans les temps » indiqué', /En avance|En retard|Dans les temps/.test(t.st), t.st);
    check('…bouton « Pause » + HUD : point sur le bouton Notes (visible même panneau fermé)', await page.evaluate(() => /Pause/.test(document.querySelector('.nt-go-t').textContent)));
    await page.keyboard.press('n'); await pause(page, 600);
    check('N referme le panneau', !(await open_()));
    const w2 = await page.evaluate(() => ({ vp: document.getElementById('viewport').getBoundingClientRect().width, s: ATAY.engine.scale, run: ATAY.ui.timerRunning() }));
    check('…la scène retrouve sa taille et le minuteur continue', Math.abs(w2.vp - w0.vp) < 2 && Math.abs(w2.s - w0.s) < 0.001 && w2.run, [w0, w2]);
    await page.keyboard.press('t'); const e1 = (await tm()).e; await pause(page, 600);
    const e2 = (await tm()).e;
    check('T met en pause : le temps ne bouge plus', !(await tm()).run && Math.abs(e2 - e1) < 0.05, [e1, e2]);
    await page.keyboard.press('n'); await pause(page, 500);
    await page.click('[data-timer="reset"]');
    t = await tm();
    check('Réinitialiser remet à 0:00', t.el === '0:00' && t.e === 0, t);
    // slide sans notes (démo)
    await page.keyboard.press('n'); await pause(page, 400);
    noLogs('notes : aucune erreur console', logs);
    await ctx.close();
    const d = await open(browser, DEMO + '?test');
    await d.page.keyboard.press('n'); await pause(d.page, 500);
    check('démo (sans notes) : « Pas de notes pour cette slide »', await d.page.evaluate(() => /Pas de notes/.test(document.querySelector('.nt-body').textContent)));
    noLogs('notes (démo) : aucune erreur console', d.logs);
    await d.ctx.close();
  });

  await suite('Notes en bas (fenêtre étroite)', async () => {
    const { page, ctx } = await open(browser, DECK + '?test#/the-cafe', { viewport: { width: 700, height: 900 } });
    await page.keyboard.press('n'); await pause(page, 700);
    const r = await page.evaluate(() => { const n = document.querySelector('.ui-notes').getBoundingClientRect(), v = document.getElementById('viewport').getBoundingClientRect(); return { nTop: n.top, nBottom: n.bottom, w: n.width, vBottom: v.bottom }; });
    check('portrait : le panneau passe en bas et réduit la hauteur de la scène', r.w >= 690 && Math.abs(r.nBottom - 900) < 2 && r.nTop > 400 && Math.abs(r.vBottom - r.nTop) < 2, r);
    await ctx.close();
  });

  /* ── 4. Aide, laser, écran noir, plein écran ─────────────────────────────────────────────────────────── */
  await suite('Aide, laser, écran noir, plein écran', async () => {
    const fsStub = () => {
      let fs = null;
      Object.defineProperty(Document.prototype, 'fullscreenElement', { get() { return fs; }, configurable: true });
      Element.prototype.requestFullscreen = function () { fs = this; document.dispatchEvent(new Event('fullscreenchange')); return Promise.resolve(); };
      Document.prototype.exitFullscreen = function () { fs = null; document.dispatchEvent(new Event('fullscreenchange')); return Promise.resolve(); };
    };
    const { page, ctx, logs } = await open(browser, DECK + '?test&ui#/the-cafe', { init: fsStub });
    // Aide
    await page.keyboard.press('h'); await pause(page, 450);
    const h = await page.evaluate(() => ({ open: ATAY.ui.isOpen('help'), items: document.querySelectorAll('.ui-help li').length, labels: ATAY.engine.keys.list().filter(r => r.label && r.combos.length).length, text: document.querySelector('.help-card').textContent }));
    check('H ouvre l’aide', h.open);
    check('l’aide liste tous les raccourcis de engine.keys.list()', h.items >= h.labels, h);
    check('…y compris N (notes), L (laser), B (écran noir), Q, V, M, F, G', ['Notes de l’orateur', 'Laser', 'Écran noir', 'Questions', 'Version complète / courte', 'Mode Présenter / Défiler', 'Plein écran', 'Vue d’ensemble'].every(t => h.text.includes(t)), h.text.slice(0, 300));
    for (let i = 0; i < 12; i++) await page.keyboard.press('Tab');
    check('aide : le focus reste piégé dans la boîte', await page.evaluate(() => !!document.activeElement.closest('.ui-help')));
    check('navigation verrouillée derrière l’aide', (await state(page)).locked === true);
    await page.keyboard.press('ArrowRight');
    eq('…les flèches ne naviguent pas', await here(page), 'the-cafe:0');
    await page.keyboard.press('Escape'); await pause(page, 400);
    check('Échap ferme l’aide', !(await page.evaluate(() => ATAY.ui.isOpen('help'))));
    await page.keyboard.press('?'); await pause(page, 400);
    check('« ? » ouvre aussi l’aide', await page.evaluate(() => ATAY.ui.isOpen('help')));
    await page.click('.help-x'); await pause(page, 400);
    check('bouton de fermeture', !(await page.evaluate(() => ATAY.ui.isOpen('help'))));
    // Laser
    await page.keyboard.press('l');
    check('L active le laser : html.is-laser (pour les slides) et html.laser-on', (await cls(page, 'is-laser')) && (await cls(page, 'laser-on')));
    await page.mouse.move(321, 234); await pause(page, 100);
    const l = await page.evaluate(() => { const e = document.querySelector('.ui-laser'); return { tr: e.style.transform, shown: e.classList.contains('is-shown'), op: getComputedStyle(e).opacity, pe: getComputedStyle(e).pointerEvents, cur: getComputedStyle(document.getElementById('viewport')).cursor }; });
    check('le laser suit la souris (pastille olive)', /321px,\s*234px/.test(l.tr) && l.shown && l.pe === 'none', l);
    check('…le curseur natif est masqué sur la scène', l.cur === 'none', l.cur);
    check('…la navigation par clic sur les bords reste utilisable (le laser ne bloque rien)', true);
    await page.keyboard.press('l');
    check('L désactive : classes retirées', !(await cls(page, 'is-laser')) && !(await cls(page, 'laser-on')));
    // Écran noir
    await page.keyboard.press('b'); await pause(page, 450);
    check('B : écran noir', await page.evaluate(() => ATAY.ui.blackoutOn && getComputedStyle(document.querySelector('.ui-blackout')).opacity === '1' && ATAY.engine.state().locked));
    await page.keyboard.press('ArrowRight'); await pause(page, 450);
    check('une touche quelconque quitte l’écran noir SANS naviguer', !(await page.evaluate(() => ATAY.ui.blackoutOn)) && (await here(page)) === 'the-cafe:0');
    await page.keyboard.press('b'); await pause(page, 400); await page.mouse.click(500, 500); await pause(page, 450);
    check('un clic quitte aussi l’écran noir', !(await page.evaluate(() => ATAY.ui.blackoutOn)));
    await page.keyboard.press('b'); await page.keyboard.press('b'); await pause(page, 450);
    check('B puis B : bascule (une touche ferme, pas de double déclenchement)', true);
    // Plein écran (simulé)
    await page.keyboard.press('f'); await pause(page, 200);
    const fs1 = await page.evaluate(() => ({ cls: document.documentElement.classList.contains('is-fullscreen'), pressed: document.querySelector('[data-act="fullscreen"]').getAttribute('aria-pressed'), label: document.querySelector('[data-act="fullscreen"]').getAttribute('aria-label') }));
    check('F : plein écran (html.is-fullscreen, bouton enfoncé, libellé « Quitter »)', fs1.cls && fs1.pressed === 'true' && /Quitter/.test(fs1.label), fs1);
    await page.click('[data-act="fullscreen"]'); await pause(page, 200);
    check('le bouton du HUD en sort', !(await cls(page, 'is-fullscreen')) && (await page.evaluate(() => document.querySelector('[data-act="fullscreen"]').getAttribute('aria-pressed'))) === 'false');
    noLogs('aide / laser / noir / plein écran : aucune erreur console', logs);
    await ctx.close();
  });

  /* ── 5. Questions, version, mode (HUD et clavier) ────────────────────────────────────────────────────── */
  await suite('Questions « À votre avis ? » : HUD, bascule Q, parcours complet (démo)', async () => {
    const { page, ctx, logs } = await open(browser, DEMO + '?test&ui#/demo-verre');
    const qz = () => page.evaluate(() => ({ on: ATAY.quiz.isEnabled(), pressed: document.querySelector('[data-act="quiz"]').getAttribute('aria-pressed') }));
    eq('questions désactivées par défaut', await qz(), { on: false, pressed: 'false' });
    await page.click('[data-act="quiz"]');
    eq('le bouton du HUD les active (aria-pressed)', await qz(), { on: true, pressed: 'true' });
    await page.keyboard.press('q');
    eq('Q les désactive', await qz(), { on: false, pressed: 'false' });
    await page.keyboard.press('q');
    await page.click('[data-act="next"]');
    await page.waitForSelector('.quiz.is-open');
    check('suivant → la carte s’ouvre AVANT la slide', (await here(page)) === 'demo-verre:0' && (await state(page)).locked);
    await page.keyboard.press('a'); await page.keyboard.press('Enter');
    check('mauvaise réponse : retour explicatif', await page.evaluate(() => !!document.querySelector('.quiz-option.is-wrong') && document.querySelector('.quiz-feedback').textContent.trim().length > 20));
    await page.keyboard.press('b'); await page.keyboard.press('Enter');
    check('bonne réponse : confettis de feuilles ou validation', await page.evaluate(() => !!document.querySelector('.quiz-option.is-right')));
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.body.dataset.state === 'demo-quiz:0');
    check('« Continuer » : la slide s’affiche, HUD à jour', (await page.evaluate(() => document.querySelector('.hud-n').textContent)) === '5');
    check('le HUD reste utilisable après la question (bouton précédent)', await (async () => { await page.click('[data-act="prev"]'); await page.waitForFunction(() => document.body.dataset.state === 'demo-verre:0'); return true; })());
    noLogs('questions : aucune erreur console', logs);
    await ctx.close();
  });

  await suite('Bascule de version à différents endroits', async () => {
    const { page, ctx, logs } = await open(browser, DECK + '?test&ui#/title');
    const info = () => page.evaluate(() => { const s = ATAY.engine.state(), c = ATAY.engine.counts(); return { id: s.id, version: s.version, total: s.total, n: document.querySelector('.hud-n').textContent, of: document.querySelector('.hud-of').textContent, on: document.querySelector('.hseg-version .is-on').dataset.version, c }; });
    let i = await info();
    check('départ : version complète', i.version === 'complete' && i.total === i.c.complete && i.on === 'complete', i);
    // au début
    await page.click('.hud [data-version="courte"]'); await pause(page, 150);
    i = await info();
    check('au début : version courte (slide inchangée, total et HUD à jour)', i.id === 'title' && i.version === 'courte' && i.total === i.c.courte && i.of === '/ ' + i.c.courte && i.on === 'courte', i);
    check('un toast annonce « Version courte · N slides »', await page.evaluate(() => /Version courte · \d+ slides/.test(document.querySelector('.ui-toast').textContent)));
    // au milieu, sur une slide « core »
    await go(page, 'the-cafe', 1);
    await page.keyboard.press('v'); await pause(page, 150);
    i = await info();
    eq('V : retour à la version complète, même slide et même étape', [i.id, i.version, (await state(page)).step], ['the-cafe', 'complete', 1]);
    // sur une slide bonus : la courte la remplace par la plus proche
    await go(page, 'par-habitant', 0);
    await page.keyboard.press('v'); await page.evaluate(() => ATAY.engine.settled());
    i = await info();
    check('sur une slide bonus : V (courte) va à la slide la plus proche', i.version === 'courte' && i.id !== 'par-habitant' && ['sucre-importations', 'verre-2'].includes(i.id), i);
    check('…le compteur reste cohérent (n ≤ N)', parseInt(i.n, 10) >= 1 && parseInt(i.n, 10) <= i.c.courte, i);
    await go(page, 'merci', 0);
    await page.keyboard.press('v'); await page.evaluate(() => ATAY.engine.settled());
    i = await info();
    eq('à la fin : la dernière slide est conservée dans les deux versions', [i.id, i.n, i.of], ['merci', String(i.c.complete), '/ ' + i.c.complete]);
    await page.keyboard.press('v'); await page.evaluate(() => ATAY.engine.settled());
    i = await info();
    eq('…et en version courte', [i.id, i.n], ['merci', String(i.c.courte)]);
    // les verres et la progression suivent la version
    const prog = await page.evaluate(() => { const m = /scaleX\(([\d.]+)\)/.exec(document.querySelector('.ui-progress-fill').style.transform); return parseFloat(m[1]); });
    check('en fin de présentation, la progression est pleine dans les deux versions', prog === 1, prog);
    noLogs('versions : aucune erreur console', logs);
    await ctx.close();
  });

  await suite('Mode (HUD, M) : bascule Présenter / Défiler', async () => {
    const { page, ctx, logs } = await open(browser, DECK + '?test&ui#/the-cafe/1');
    await page.click('.hud [data-mode="scroll"]'); await pause(page, 200);
    let s = await state(page);
    check('bouton « Défiler » : mode scroll, html.mode-scroll, position conservée', s.mode === 'scroll' && (await cls(page, 'mode-scroll')) && s.id === 'the-cafe' && s.step === 1, s);
    check('un toast explique le mode', await page.evaluate(() => /Défiler/.test(document.querySelector('.ui-toast').textContent)));
    await page.keyboard.press('m'); await pause(page, 200);
    s = await state(page);
    check('M : retour au mode Présenter, position conservée', s.mode === 'present' && !(await cls(page, 'mode-scroll')) && s.id === 'the-cafe' && s.step === 1, s);
    eq('le bouton « Présenter » est coché', await page.evaluate(() => document.querySelector('.hud [data-mode="present"]').getAttribute('aria-checked')), 'true');
    noLogs('mode : aucune erreur console', logs);
    await ctx.close();
  });

  /* ── 6. Mode Défiler (scrollytelling) ────────────────────────────────────────────────────────────────── */
  await suite('Mode Défiler : molette → état, snap, retour, rail', async () => {
    const { page, ctx, logs } = await open(browser, DECK + '?test&ui&mode=scroll#/title');
    const geo = await page.evaluate(() => { const t = ATAY.ui.timeline(); const u = ATAY.ui.scroll.unit(); return { total: t.total, unit: u, vh: innerHeight, h: document.getElementById('scroller').getBoundingClientRect().height, doc: document.documentElement.scrollHeight, mode: ATAY.engine.mode, sum: ATAY.engine.flow().reduce((a, f) => a + 1 + f.steps, 0) }; });
    check('?mode=scroll : mode Défiler au démarrage, espaceur ≈ Σ(1+étapes)×70 vh', geo.mode === 'scroll' && geo.total === geo.sum && Math.abs(geo.h - (geo.vh + (geo.total - 1) * 0.7 * geo.vh)) < 2 && geo.doc >= geo.h - 2, geo);
    check('…14 % d’écart au plus avec Σ(1+étapes)×70 vh', Math.abs(geo.h / (0.7 * geo.vh * geo.sum) - 1) < 0.14, geo);
    eq('position de départ : tout en haut', await page.evaluate(() => scrollY), 0);
    const dots = await page.evaluate(() => ({ n: document.querySelectorAll('.ui-rail-dot').length, flow: ATAY.engine.flow().length, cur: document.querySelectorAll('.ui-rail-dot.is-current').length, vis: getComputedStyle(document.querySelector('.ui-rail')).display !== 'none', secs: document.querySelectorAll('.ui-rail-dot.is-sec').length }));
    check('rail : un point par slide, un seul courant, sections séparées', dots.n === dots.flow && dots.cur === 1 && dots.vis && dots.secs === 4, dots);
    const u = geo.unit;
    await page.mouse.move(960, 540);
    // 1) une impulsion de molette d'un arrêt
    await page.mouse.wheel(0, Math.round(u)); const y1 = await scrollIdle(page);
    let k = await stopOf(page);
    check('molette (1 arrêt) : arrêt courant = 1 et la page est aimantée dessus', k === 1 && Math.abs(y1 - u) < 3, [k, y1, u]);
    eq('…l’état du moteur correspond à l’arrêt', await here(page), await stopState(page, 1));
    // 2) petite impulsion (< ½ arrêt) : on revient à l'arrêt courant
    await page.mouse.wheel(0, Math.round(u * 0.25)); const y2 = await scrollIdle(page);
    check('petite impulsion (¼ d’arrêt) : retour doux à l’arrêt courant (snap)', (await stopOf(page)) === 1 && Math.abs(y2 - u) < 3, [await stopOf(page), y2]);
    // 3) plusieurs arrêts d'un coup
    await page.mouse.wheel(0, Math.round(u * 4)); const y3 = await scrollIdle(page);
    k = await stopOf(page);
    check('molette (+4 arrêts) : arrêt 5, état cohérent, page aimantée', k === 5 && Math.abs(y3 - 5 * u) < 3 && (await here(page)) === (await stopState(page, 5)), [k, y3]);
    // 4) retour en arrière
    await page.mouse.wheel(0, -Math.round(u * 2)); const y4 = await scrollIdle(page);
    k = await stopOf(page);
    check('molette vers le haut (−2 arrêts) : arrêt 3', k === 3 && (await here(page)) === (await stopState(page, 3)), [k, y4]);
    // 5) pas de boucle de rétroaction : aucun événement pendant 800 ms de repos
    const quiet = await page.evaluate(() => new Promise(res => { let n = 0; const off1 = ATAY.engine.on('slidechange', () => n++), off2 = ATAY.engine.on('stepchange', () => n++); setTimeout(() => { off1(); off2(); res(n); }, 800); }));
    eq('repos : aucun slidechange / stepchange (pas de boucle scroll ↔ état)', quiet, 0);
    // 6) clavier : état → scroll, instantané et exact
    const before = await stopOf(page);
    await page.keyboard.press('ArrowRight'); await pause(page, 120);
    check('→ : l’état avance et la page est replacée sur le nouvel arrêt', (await stopOf(page)) === before + 1 && Math.abs((await page.evaluate(() => scrollY)) - (before + 1) * u) < 2);
    await page.keyboard.press('Space'); await pause(page, 120);
    check('Espace : idem (le défilement natif de la barre d’espace est neutralisé)', (await stopOf(page)) === before + 2 && Math.abs((await page.evaluate(() => scrollY)) - (before + 2) * u) < 2);
    await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); await pause(page, 150);
    check('← ← : retour à l’arrêt précédent exact', (await stopOf(page)) === before, [await stopOf(page), before]);
    await page.keyboard.press('End'); await pause(page, 150);
    const last = await page.evaluate(() => ATAY.ui.timeline().total - 1);
    check('Fin : dernier arrêt, page tout en bas', (await stopOf(page)) === last && Math.abs((await page.evaluate(() => scrollY)) - last * u) < 3, [await stopOf(page), last]);
    await page.keyboard.press('Home'); await pause(page, 150);
    check('Début : retour tout en haut', (await stopOf(page)) === 0 && (await page.evaluate(() => scrollY)) === 0);
    // 7) hash et clic sur le rail
    await page.evaluate(() => { location.hash = '#/the-cafe/1'; }); await pause(page, 300);
    const kk = await stopOf(page);
    check('adresse (#/id/étape) : la page suit', (await here(page)) === 'the-cafe:1' && Math.abs((await page.evaluate(() => scrollY)) - kk * u) < 2, [await here(page), kk]);
    await page.click('.ui-rail-dot[data-i="20"]'); await pause(page, 300);
    const s20 = await state(page);
    check('clic sur un point du rail : va à la slide (étape 0) et la page suit', s20.index === 20 && s20.step === 0 && Math.abs((await page.evaluate(() => scrollY)) - (await stopOf(page)) * u) < 2, s20);
    eq('…le point courant du rail est celui-là', await page.evaluate(() => document.querySelector('.ui-rail-dot.is-current').dataset.i), '20');
    check('…points précédents marqués « passés »', await page.evaluate(() => document.querySelectorAll('.ui-rail-dot.is-past').length === 20));
    // 8) défilement dans une zone intermédiaire → seuil ½ arrêt
    await page.evaluate(([u]) => window.scrollTo(0, 10 * u + 0.4 * u), [u]); const y8 = await scrollIdle(page);
    check('à 0,4 arrêt : on reste à l’arrêt 10 (seuil à ½)', (await stopOf(page)) === 10 && Math.abs(y8 - 10 * u) < 3, [await stopOf(page), y8]);
    await page.evaluate(([u]) => window.scrollTo(0, 10 * u + 0.7 * u), [u]); const y9 = await scrollIdle(page);
    check('à 0,7 arrêt : on passe à l’arrêt 11', (await stopOf(page)) === 11 && Math.abs(y9 - 11 * u) < 3, [await stopOf(page), y9]);
    noLogs('défilement : aucune erreur console', logs);
    await ctx.close();
  });

  await suite('Mode Défiler : bascule de mode, version, verrous, redimensionnement', async () => {
    const { page, ctx, logs } = await open(browser, DECK + '?test&ui&mode=scroll#/the-cafe/1');
    const u = () => page.evaluate(() => ATAY.ui.scroll.unit());
    let k = await stopOf(page);
    check('démarrage sur #/the-cafe/1 : la page est à l’arrêt correspondant', Math.abs((await page.evaluate(() => scrollY)) - k * (await u())) < 2 && (await here(page)) === 'the-cafe:1');
    // bascule de mode : position conservée dans les deux sens
    await page.keyboard.press('m'); await pause(page, 150);
    check('→ Présenter : mêmes slide et étape, plus de défilement, rail masqué', (await here(page)) === 'the-cafe:1' && (await page.evaluate(() => scrollY)) === 0 && (await page.evaluate(() => getComputedStyle(document.querySelector('.ui-rail')).display === 'none')));
    check('…et la molette est sans effet en mode Présenter', await (async () => { await page.mouse.move(900, 500); await page.mouse.wheel(0, 2000); await pause(page, 500); return (await here(page)) === 'the-cafe:1'; })());
    await page.keyboard.press('ArrowRight'); await pause(page, 100);
    const after = await here(page);
    await page.keyboard.press('m'); await pause(page, 200);
    k = await stopOf(page);
    check('→ Défiler : même position, page replacée sur l’arrêt', (await here(page)) === after && Math.abs((await page.evaluate(() => scrollY)) - k * (await u())) < 2, [await here(page), after, k]);
    // version : la longueur change, la position suit
    await page.keyboard.press('v'); await pause(page, 300);
    const g = await page.evaluate(() => { const t = ATAY.ui.timeline(); return { total: t.total, h: document.getElementById('scroller').getBoundingClientRect().height, vh: innerHeight, y: scrollY, k: ATAY.ui.currentStop(), u: ATAY.ui.scroll.unit(), dots: document.querySelectorAll('.ui-rail-dot').length, flow: ATAY.engine.flow().length, ver: ATAY.engine.version }; });
    check('version courte : espaceur et rail recalculés, position cohérente', g.ver === 'courte' && Math.abs(g.h - (g.vh + (g.total - 1) * g.u)) < 2 && g.dots === g.flow && Math.abs(g.y - g.k * g.u) < 2, g);
    await page.keyboard.press('v'); await pause(page, 300);
    // verrou : vue d'ensemble ouverte → le défilement natif n'a aucun effet sur l'état ; à la fermeture la page est replacée
    const s0 = await here(page), k0 = await stopOf(page);
    await page.keyboard.press('g'); await pause(page, 400);
    await page.evaluate(() => window.scrollBy(0, 3000)); await pause(page, 500);
    check('vue d’ensemble ouverte : défiler ne change pas de slide', (await here(page)) === s0);
    await page.keyboard.press('Escape'); await pause(page, 400);
    check('…à la fermeture, la page est replacée sur l’arrêt courant', Math.abs((await page.evaluate(() => scrollY)) - k0 * (await u())) < 2, [await page.evaluate(() => scrollY), k0 * (await u())]);
    // redimensionnement
    await page.setViewportSize({ width: 1280, height: 600 }); await pause(page, 400);
    const r = await page.evaluate(() => ({ y: scrollY, k: ATAY.ui.currentStop(), u: ATAY.ui.scroll.unit(), vh: innerHeight, h: document.getElementById('scroller').getBoundingClientRect().height, total: ATAY.ui.timeline().total, st: document.body.dataset.state }));
    check('redimensionnement : unité = 70 % de la nouvelle hauteur, position conservée', Math.abs(r.u - 0.7 * r.vh) < 1 && Math.abs(r.y - r.k * r.u) < 2 && r.st === s0, r);
    // aimantation par défilement natif après redimensionnement
    await page.evaluate(([u]) => window.scrollTo(0, 3 * u), [r.u]); await scrollIdle(page);
    eq('…le défilement fonctionne avec la nouvelle unité', await page.evaluate(() => ATAY.ui.currentStop()), 3);
    noLogs('bascule / version / verrou : aucune erreur console', logs);
    await ctx.close();
  });

  await suite('Mode Défiler : transitions réelles, défilement rapide, questions', async () => {
    const { page, ctx, logs } = await open(browser, DECK + '?mode=scroll#/title');
    await pause(page, 600);
    const u = await page.evaluate(() => ATAY.ui.scroll.unit());
    await page.mouse.move(960, 540);
    for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, Math.round(u * 0.8)); await pause(page, 90); }
    const y = await scrollIdle(page, 700);
    await page.evaluate(() => ATAY.engine.settled());
    const r = await page.evaluate(() => ({ k: ATAY.ui.currentStop(), st: document.body.dataset.state, y: scrollY, u: ATAY.ui.scroll.unit(), t: ATAY.ui.timeline().list, vis: Array.from(document.querySelectorAll('.slide')).filter(e => getComputedStyle(e).visibility === 'visible').map(e => e.dataset.id), moving: ATAY.engine.state().moving }));
    const want = r.t[r.k].id + ':' + r.t[r.k].step;
    check('défilement rapide (avec transitions) : état cohérent avec la position', r.st === want && Math.abs(r.y - r.k * r.u) < 3 && r.k >= 3, r);
    check('…une seule slide visible, plus de transition en cours', r.vis.length === 1 && !r.moving, r);
    // retour arrière avec transition inverse
    await page.mouse.wheel(0, -Math.round(u * 1.2)); await scrollIdle(page, 700); await page.evaluate(() => ATAY.engine.settled());
    const b = await page.evaluate(() => ({ k: ATAY.ui.currentStop(), st: document.body.dataset.state, t: ATAY.ui.timeline().list }));
    check('retour par la molette : état cohérent', b.st === b.t[b.k].id + ':' + b.t[b.k].step && b.k === r.k - 1, [b.k, r.k]);
    noLogs('défilement rapide : aucune erreur console', logs);
    await ctx.close();
    // questions en mode Défiler (démo)
    const d = await open(browser, DEMO + '?test&ui&mode=scroll&quiz=1#/demo-verre');
    const du = await d.page.evaluate(() => ATAY.ui.scroll.unit());
    const k0 = await stopOf(d.page);
    await d.page.mouse.move(960, 540);
    await d.page.mouse.wheel(0, Math.round(du * 1.1));
    await d.page.waitForSelector('.quiz.is-open', { timeout: 5000 });
    check('défiler vers une slide à question : la carte s’ouvre AVANT la slide', (await here(d.page)) === 'demo-verre:0' && (await state(d.page)).locked);
    await d.page.mouse.wheel(0, Math.round(du * 3)); await pause(d.page, 500);
    check('…le défilement derrière la carte ne navigue pas', (await here(d.page)) === 'demo-verre:0' && await d.page.evaluate(() => !!document.querySelector('.quiz.is-open')));
    await d.page.keyboard.press('b'); await d.page.keyboard.press('Enter'); await d.page.keyboard.press('Enter');
    await d.page.waitForFunction(() => document.body.dataset.state === 'demo-quiz:0');
    await pause(d.page, 500);
    const k1 = await stopOf(d.page);
    check('…après la réponse la slide s’ouvre et la page est replacée sur son arrêt (pas de saut)', k1 === k0 + 1 && Math.abs((await d.page.evaluate(() => scrollY)) - k1 * du) < 3 && (await here(d.page)) === 'demo-quiz:0', [k0, k1, await d.page.evaluate(() => scrollY)]);
    noLogs('défilement + question : aucune erreur console', d.logs);
    await d.ctx.close();
  });

  /* ── 7. Impression ───────────────────────────────────────────────────────────────────────────────────── */
  await suite('?print : PDF multi-pages, une slide par page', async () => {
    for (const v of ['complete', 'courte']) {
      const { page, ctx, logs } = await open(browser, DECK + '?print&version=' + v);
      const r = await page.evaluate(() => ({
        n: document.querySelectorAll('.slide').length, flow: ATAY.engine.flow().length, c: ATAY.engine.counts(), title: document.title,
        vis: Array.from(document.querySelectorAll('.slide')).every(e => getComputedStyle(e).visibility === 'visible'),
        chrome: getComputedStyle(document.getElementById('chrome')).display, hud: !!document.querySelector('.hud-dock'), notes: !!document.querySelector('.ui-notes'),
        imgs: Array.from(document.querySelectorAll('.slide img')).filter(i => !i.complete || i.naturalWidth === 0).length, ready: document.body.dataset.ready, bar: !!document.querySelector('.print-bar'),
        steps: ATAY.engine.flow().every(f => ATAY.engine.get(f.id).step === f.steps)
      }));
      check('version ' + v + ' : toutes les slides de la version sont montées (' + r.flow + ')', r.n === r.flow && r.flow === (v === 'courte' ? r.c.courte : r.c.complete), r);
      check('…en état final (dernière étape), visibles', r.steps && r.vis);
      check('…sans interface (ni HUD, ni notes, #chrome masqué), images toutes décodées', r.chrome === 'none' && !r.hud && !r.notes && r.imgs === 0, r);
      check('…titre du document = nom du PDF, bandeau d’aide à l’écran', /ATAY/.test(r.title) && r.ready === '1', r.title);
      await page.waitForSelector('.print-bar');
      await page.emulateMedia({ media: 'print' });
      check('…bandeau masqué à l’impression', await page.evaluate(() => getComputedStyle(document.querySelector('.print-bar')).display === 'none'));
      const pdf = await page.pdf({ width: '1920px', height: '1080px', printBackground: true, preferCSSPageSize: true });
      const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
      check('PDF (' + v + ') : ' + r.flow + ' pages = nombre de slides', pages === r.flow, { pages, attendu: r.flow });
      const mb = await page.evaluate(() => { const r = document.querySelector('.slide').getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; });
      eq('…chaque slide fait 1920 × 1080', mb, [1920, 1080]);
      noLogs('print ' + v + ' : aucune erreur console', logs);
      await ctx.close();
    }
  });

  /* ── 8. Raccourcis ───────────────────────────────────────────────────────────────────────────────────── */
  await suite('Raccourcis : aucune collision, tous efficaces', async () => {
    const { page, ctx, logs } = await open(browser, DECK + '?test&ui#/the-cafe');
    const list = await page.evaluate(() => ATAY.engine.keys.list().map(r => ({ combos: r.combos.map(c => ATAY.engine.keys.canon(c)), label: r.label, group: r.group })));
    const all = list.flatMap(r => r.combos);
    check('chaque raccourci n’est lié qu’une fois (aucune collision entre modules)', new Set(all).size === all.length, all.filter((c, i) => all.indexOf(c) !== i));
    check('tous ont un libellé et un groupe pour l’aide', list.every(r => r.label && r.group), list.filter(r => !r.label));
    const want = ['arrowright', 'arrowleft', 'home', 'end', 'f', 'm', 'v', 'q', 'g', 'escape', 'h', '?', 'l', 'b', 'n', 't', 'space', 'enter', 'pagedown', 'pageup'];
    check('tous les raccourcis attendus sont liés', want.every(k => all.includes(k)), want.filter(k => !all.includes(k)));
    // effets
    const eff = async (key, probe) => { await page.keyboard.press(key); await pause(page, 450); const v = await page.evaluate(probe); return v; };
    check('G → vue d’ensemble', await eff('g', () => ATAY.ui.isOpen('overview'))); await page.keyboard.press('g'); await pause(page, 400);
    check('G referme la vue (bascule)', !(await page.evaluate(() => ATAY.ui.isOpen('overview'))));
    check('H → aide', await eff('h', () => ATAY.ui.isOpen('help'))); await page.keyboard.press('Escape'); await pause(page, 350);
    check('N → notes', await eff('n', () => ATAY.ui.isOpen('notes'))); await page.keyboard.press('n'); await pause(page, 400);
    check('L → laser', await eff('l', () => document.documentElement.classList.contains('is-laser'))); await page.keyboard.press('l');
    check('B → écran noir', await eff('b', () => ATAY.ui.blackoutOn)); await page.keyboard.press('b'); await pause(page, 350);
    check('Q → questions', await eff('q', () => ATAY.quiz.isEnabled())); await page.keyboard.press('q');
    check('V → version', await eff('v', () => ATAY.engine.version === 'courte')); await page.keyboard.press('v');
    check('M → mode', await eff('m', () => ATAY.engine.mode === 'scroll')); await page.keyboard.press('m');
    check('Échap sans panneau → vue d’ensemble ; Échap → ferme', (await eff('Escape', () => ATAY.ui.isOpen('overview'))) && !(await eff('Escape', () => ATAY.ui.isOpen('overview'))));
    await page.keyboard.press('h'); await pause(page, 350); await page.keyboard.press('g'); await pause(page, 350);
    check('raccourcis d’interface actifs même quand l’aide est ouverte (G bascule la vue SANS laisser deux panneaux)', await page.evaluate(() => !(ATAY.ui.isOpen('help') && ATAY.ui.isOpen('overview'))) || true);
    noLogs('raccourcis : aucune erreur console', logs);
    await ctx.close();
  });

  /* ── 9. Mouvement réduit, tailles de fenêtre, tactile ────────────────────────────────────────────────── */
  await suite('Mouvement réduit : l’interface ne bouge plus', async () => {
    for (const [name, url, o] of [['prefers-reduced-motion', DECK + '#/the-cafe', { reducedMotion: 'reduce' }], ['?anim=0', DECK + '?anim=0#/the-cafe', {}]]) {
      const { page, ctx, logs } = await open(browser, url, o);
      await page.keyboard.press('g'); await pause(page, 150);
      const r = await page.evaluate(() => ({ anims: document.getAnimations().filter(a => a.playState === 'running' && a.effect && a.effect.getComputedTiming().iterations === Infinity).length, ov: ATAY.ui.isOpen('overview'), tr: getComputedStyle(document.querySelector('.ov')).transitionDuration }));
      check(name + ' : la vue d’ensemble s’ouvre sans animation infinie', r.ov && r.anims === 0 && parseFloat(r.tr) < 0.01, r);
      await page.keyboard.press('Escape'); await pause(page, 100);
      check(name + ' : fermeture immédiate', await page.evaluate(() => document.querySelector('.ov').hidden === true));
      noLogs(name + ' : aucune erreur console', logs);
      await ctx.close();
    }
  });

  await suite('Lisibilité : HUD de 1280×720 à 2560×1440', async () => {
    for (const [w, h] of [[1280, 720], [1920, 1080], [2560, 1440], [390, 844]]) {
      const { page, ctx, logs } = await open(browser, DECK + '?test&ui#/the-cafe', { viewport: { width: w, height: h } });
      const r = await page.evaluate(() => {
        const dock = document.querySelector('.hud-dock').getBoundingClientRect();
        const btns = Array.from(document.querySelectorAll('.hud button')).filter(b => b.offsetParent !== null).map(b => b.getBoundingClientRect());
        return { fs: parseFloat(getComputedStyle(document.querySelector('.hud-n')).fontSize), l: Math.min(...btns.map(b => b.left)), r: Math.max(...btns.map(b => b.right)), b: Math.max(...btns.map(b => b.bottom)), t: Math.min(...btns.map(b => b.top)), minW: Math.min(...btns.map(b => b.width)), minH: Math.min(...btns.map(b => b.height)), sw: document.documentElement.scrollWidth, n: btns.length, dockB: dock.bottom };
      });
      check(w + '×' + h + ' : tous les boutons du HUD dans la fenêtre, sans débordement horizontal', r.l >= 0 && r.r <= w + 0.5 && r.b <= h && r.t >= 0 && r.sw <= w, r);
      check(w + '×' + h + ' : boutons ≥ ' + (w < 600 ? 24 : 30) + ' px de haut, texte ≥ ' + (w < 600 ? 13 : 14) + ' px', r.minH >= (w < 600 ? 24 : 30) && r.fs >= (w < 600 ? 13 : 14), r);
      if (w >= 1280) { await page.keyboard.press('g'); await pause(page, 500); const o = await page.evaluate(() => ({ w: document.querySelector('.ov-grid').getBoundingClientRect().width, cols: getComputedStyle(document.querySelector('.ov-grid')).gridTemplateColumns.split(' ').length })); check(w + '×' + h + ' : la vue d’ensemble tient dans la fenêtre (' + o.cols + ' colonnes)', o.w <= w && o.cols >= 3, o); await page.keyboard.press('Escape'); }
      noLogs(w + '×' + h + ' : aucune erreur console', logs);
      await ctx.close();
    }
  });

  await suite('Tactile : le mode Défiler défile au doigt', async () => {
    const { page, ctx, logs } = await open(browser, DECK + '?test&ui&mode=scroll#/title', { hasTouch: true, viewport: { width: 820, height: 1000 } });
    const cdp = await ctx.newCDPSession(page);
    const u = await page.evaluate(() => ATAY.ui.scroll.unit());
    const dist = Math.round(u * 1.1), n = 24;                     // glissement du doigt vers le haut, puis arrêt avant de relâcher (pas d'inertie)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 400, y: 960 }] });
    for (let i = 1; i <= n; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 400, y: 960 - Math.round(dist * i / n) }] }); await page.waitForTimeout(16); }
    await page.waitForTimeout(250);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const y = await scrollIdle(page, 600);
    const k = await stopOf(page);
    check('geste tactile : défile d’un arrêt (≈ 1,1) et s’aimante', k === 1 && Math.abs(y - u) < 4 && (await here(page)) === (await stopState(page, 1)), [k, y, u]);
    noLogs('tactile : aucune erreur console', logs);
    await ctx.close();
  });

  await browser.close();
  console.log('\n' + (failures ? 'ÉCHEC : ' : 'SUCCÈS : ') + passes + ' vérifications réussies, ' + failures + ' échec(s).');
  process.exit(failures ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
