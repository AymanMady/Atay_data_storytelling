#!/usr/bin/env node
/* ATAY — tests du cœur du moteur (Playwright, Chrome système, file://).
   Lancer :   node presentation_web/tools/dev/engine-test.js [--only <mot>] [--keep-going]
              (depuis n'importe quel dossier ; Chrome : /usr/bin/google-chrome, ou variable CHROME=/chemin/vers/chrome)
   Teste le deck réel (index.html, avec ses slides « en construction ») ET la démo isolée (tools/dev/demo.html) :
     démarrage propre · navigation (étapes, slides, clavier, clic, balayage) · hash et rechargement · versions · déterminisme de ?test ·
     ?embed · prefers-reduced-motion · échelle (1280×720 … portrait) · erreur isolée · fuites de minuteurs · quiz · info-bulle · événements ·
     raccourcis · impression.
   Code de sortie : 0 si tout passe, 1 sinon. Aucune dépendance autre que playwright-core (tools/qa/node_modules). */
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
const near = (name, got, want, tol) => check(name, Math.abs(got - want) <= tol, { attendu: want, obtenu: got });

/** Ouvre une page avec collecte des erreurs (console error/warning, exceptions, requêtes en échec). */
async function open(browser, url, o) {
  o = o || {};
  const ctx = await browser.newContext({
    viewport: o.viewport || { width: 1920, height: 1080 }, reducedMotion: o.reducedMotion || 'no-preference', hasTouch: !!o.hasTouch, deviceScaleFactor: 1
  });
  if (o.init) await ctx.addInitScript(o.init);
  const page = await ctx.newPage();
  const logs = [];
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') logs.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', e => logs.push('pageerror: ' + e.message));
  page.on('requestfailed', r => { const f = r.failure(); if (f && /ERR_ABORTED/.test(f.errorText)) return; logs.push('requestfailed: ' + r.url() + (f ? ' (' + f.errorText + ')' : '')); });   // ERR_ABORTED = annulée par un rechargement / une navigation
  await page.goto(url);
  if (!o.noWait) await page.waitForFunction(() => document.body && document.body.dataset.ready === '1', null, { timeout: 20000 });
  return { page, ctx, logs };
}
const state = page => page.evaluate(() => ATAY.engine.state());
const here = page => page.evaluate(() => document.body.dataset.state);
const go = (page, id, step) => page.evaluate(async ([id, step]) => { await ATAY.engine.go(id, step, { animate: false }); await ATAY.engine.settled(); return document.body.dataset.state; }, [id, step]);
const settle = page => page.evaluate(() => ATAY.engine.settled());
/** Compare deux captures PNG pixel à pixel dans le navigateur : { n: pixels dont un canal diffère de > 24, max }.
    (Deux rendus du MÊME DOM peuvent différer de quelques dizaines de pixels d'anticrénelage selon l'historique de peinture de Chrome :
    on tolère un bruit minuscule, jamais un vrai changement d'état qui touche des milliers de pixels.) */
const pixelDiff = (page, a, b) => page.evaluate(async ([a, b]) => {
  const load = async b64 => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; };
  const A = await load(a), B = await load(b); let n = 0, max = 0;
  for (let i = 0; i < A.length; i += 4) { const d = Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2])); if (d > 24) n++; if (d > max) max = d; }
  return { n, max };
}, [a.toString('base64'), b.toString('base64')]);
/** Attend quelques images pour que le compositeur ait fini de repeindre (captures comparables). */
const frames = (page, n) => page.evaluate(k => new Promise(res => { let i = 0; const f = () => (++i >= k ? res() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n || 4);
const noLogs = (name, logs) => check(name, logs.length === 0, logs);

async function suite(name, fn) {
  if (ONLY && name.toLowerCase().indexOf(ONLY) < 0) return;
  console.log('\n[' + name + ']');
  try { await fn(); } catch (e) { check(name + ' : exception du test', false, String(e && e.stack || e)); }
}

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: CHROME });

  /* ── 1. Démarrage ────────────────────────────────────────────────────────────────────────────────────── */
  await suite('Démarrage : deck réel (avec slides en construction)', async () => {
    const { page, ctx, logs } = await open(browser, DECK + '?test');
    const s = await state(page);
    eq('première slide', [s.id, s.step, s.index, s.rank], ['title', 0, 0, 1]);
    check('34 slides dans la version complète', s.total === 34, s.total);
    const flow = await page.evaluate(() => ATAY.engine.flow());
    check('flux = js/order.js (ids dans l’ordre)', await page.evaluate(() => JSON.stringify(ATAY.engine.flow().map(f => f.id)) === JSON.stringify(ATAY.order.map(o => o.id))));
    check('les slides absentes sont marquées placeholder', flow.filter(f => f.placeholder).length > 0 && flow.find(f => f.id === 'title').placeholder === false);
    check('body[data-ready=1] et body[data-state]', (await page.evaluate(() => document.body.dataset.ready + '|' + document.body.dataset.state)) === '1|title:0');
    check('scène visible (html.is-started)', await page.evaluate(() => document.documentElement.classList.contains('is-started') && getComputedStyle(document.getElementById('stage')).visibility === 'visible'));
    check('une seule slide visible', await page.evaluate(() => Array.from(document.querySelectorAll('.slide')).filter(e => getComputedStyle(e).visibility === 'visible').length === 1));
    await go(page, 'problematique', 0);
    check('placeholder : texte « Slide en construction » + titre', await page.evaluate(() => { const r = document.getElementById('slide-problematique'); return !!r && /Slide en construction/.test(r.textContent) && /Problematique/.test(r.textContent); }));
    noLogs('aucune erreur console / 404', logs);
    await ctx.close();
  });
  await suite('Démarrage : démo isolée', async () => {
    const { page, ctx, logs } = await open(browser, DEMO + '?test');
    eq('flux de la démo', await page.evaluate(() => ATAY.engine.flow().map(f => f.id)), ['demo-accueil', 'demo-anim', 'demo-chart', 'demo-verre', 'demo-quiz', 'demo-simple', 'demo-extra', 'demo-erreur', 'demo-absente']);
    eq('démo : titre issu de order.js pour la slide absente', await page.evaluate(() => ATAY.engine.get('demo-absente').def.title), 'Une slide absente devient un écran « en construction »');
    noLogs('démo : aucune erreur console / 404', logs);
    await ctx.close();
  });

  await suite('Aucune variable globale hors window.ATAY (et d3)', async () => {
    for (const [name, url] of [['deck réel', DECK + '?test'], ['démo', DEMO + '?test']]) {
      const { page, ctx } = await open(browser, url);
      await page.evaluate(() => ATAY.engine.go(ATAY.engine.flow().length, 'last', { animate: false }));
      // référence : un iframe vierge de même origine expose les mêmes propriétés natives (contexte sécurisé, etc.)
      const extra = await page.evaluate(async () => {
        const f = document.createElement('iframe'); f.srcdoc = '<!doctype html><title>x</title>'; document.body.appendChild(f);
        await new Promise(r => { f.onload = r; });
        const base = new Set(Object.getOwnPropertyNames(f.contentWindow)); f.remove();
        return Object.getOwnPropertyNames(window).filter(k => !base.has(k) && !/^on[a-z]/.test(k));
      });
      eq(name + ' : propriétés ajoutées à window', extra.sort(), ['ATAY', 'd3']);
      await ctx.close();
    }
  });

  await suite('Démarrage : une police lente ne bloque pas au-delà de 3 s', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await ctx.newPage();
    const logs = [];
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') logs.push(m.text()); });
    await page.route('**/vidaloka-regular.woff2', async route => { await new Promise(r => setTimeout(r, 7000)); route.continue().catch(() => {}); });
    const t0 = Date.now();
    await page.goto(DECK + '?test', { waitUntil: 'commit' });
    await page.waitForFunction(() => document.body && document.body.dataset.ready === '1', null, { timeout: 15000 });
    const dt = Date.now() - t0;
    check('prêt en ≈ 3 s malgré une police retardée de 7 s (délai maximal du boot)', dt >= 2800 && dt < 5500, dt);
    noLogs('aucune erreur console', logs);
    await ctx.close();
  });

  /* ── 2. Navigation ───────────────────────────────────────────────────────────────────────────────────── */
  await suite('Navigation : étapes et slides, avant et arrière', async () => {
    const { page, ctx, logs } = await open(browser, DEMO + '?test');
    const fwd = [];
    for (let i = 0; i < 40; i++) { const ok = await page.evaluate(() => ATAY.engine.next()); if (!ok) break; fwd.push(await here(page)); }
    eq('parcours avant (étapes puis slides)', fwd, ['demo-anim:0', 'demo-chart:0', 'demo-chart:1', 'demo-chart:2', 'demo-verre:0', 'demo-quiz:0', 'demo-simple:0', 'demo-extra:0', 'demo-extra:1', 'demo-erreur:0', 'demo-absente:0']);
    const back = [];
    for (let i = 0; i < 40; i++) { const ok = await page.evaluate(() => ATAY.engine.prev()); if (!ok) break; back.push(await here(page)); }
    eq('parcours arrière : arrivée par la gauche = dernier état', back, ['demo-erreur:0', 'demo-extra:1', 'demo-extra:0', 'demo-simple:0', 'demo-quiz:0', 'demo-verre:0', 'demo-chart:2', 'demo-chart:1', 'demo-chart:0', 'demo-anim:0', 'demo-accueil:0']);
    eq('prev() au début renvoie false', await page.evaluate(() => ATAY.engine.prev()), false);
    await go(page, 'demo-absente', 0);
    eq('next() à la fin renvoie false', await page.evaluate(() => ATAY.engine.next()), false);
    eq('go(rang numérique) = rang 1-based', await go(page, 3, 0), 'demo-chart:0');
    eq('go(id, step) vers une étape', await go(page, 'demo-chart', 2), 'demo-chart:2');
    eq('go(id, "last")', await go(page, 'demo-extra', 'last'), 'demo-extra:1');
    eq('go(id, step trop grand) borné', await go(page, 'demo-chart', 99), 'demo-chart:2');
    eq('go(inconnu) renvoie false', await page.evaluate(async () => { const r = await ATAY.engine.go('nexiste-pas'); return r; }), false);
    check('état : champs attendus', await page.evaluate(() => { const s = ATAY.engine.state(); return ['index', 'rank', 'id', 'step', 'steps', 'total', 'mode', 'version', 'section', 'title', 'moving', 'locked', 'quiz'].every(k => k in s); }));
    check('les éléments à data-from / data-to suivent l’étape', await (async () => {
      await go(page, 'demo-chart', 0);
      const v0 = await page.evaluate(() => Array.from(document.querySelectorAll('#slide-demo-chart [data-from]')).map(e => e.classList.contains('is-in')));
      await go(page, 'demo-chart', 1);
      const v1 = await page.evaluate(() => Array.from(document.querySelectorAll('#slide-demo-chart [data-from]')).map(e => e.classList.contains('is-in')));
      await go(page, 'demo-chart', 2);
      const v2 = await page.evaluate(() => Array.from(document.querySelectorAll('#slide-demo-chart [data-from]')).map(e => e.classList.contains('is-in')));
      return JSON.stringify([v0, v1, v2]) === JSON.stringify([[false, false, false], [true, false, false], [false, true, true]]);
    })());
    noLogs('navigation : aucune erreur console (hors avertissement attendu de go(inconnu))', logs.filter(l => !/slide introuvable : nexiste-pas/.test(l)));
    check('go(inconnu) avertit dans la console (sans exception)', logs.some(l => /slide introuvable : nexiste-pas/.test(l)));
    await ctx.close();
  });

  await suite('Navigation : clavier', async () => {
    const { page, ctx, logs } = await open(browser, DEMO + '?test');
    const press = async k => { await page.keyboard.press(k); return here(page); };
    eq('ArrowRight', await press('ArrowRight'), 'demo-anim:0');
    eq('ArrowDown', await press('ArrowDown'), 'demo-chart:0');
    eq('Espace', await press('Space'), 'demo-chart:1');
    eq('Entrée', await press('Enter'), 'demo-chart:2');
    eq('PageDown', await press('PageDown'), 'demo-verre:0');
    eq('ArrowLeft', await press('ArrowLeft'), 'demo-chart:2');
    eq('ArrowUp', await press('ArrowUp'), 'demo-chart:1');
    eq('PageUp', await press('PageUp'), 'demo-chart:0');
    eq('Retour arrière', await press('Backspace'), 'demo-anim:0');
    eq('Maj+Espace = précédent', await press('Shift+Space'), 'demo-accueil:0');
    eq('Fin', await press('End'), 'demo-absente:0');
    eq('Début', await press('Home'), 'demo-accueil:0');
    // Entrée sur un bouton de slide ne fait pas avancer la présentation : elle active le bouton.
    await go(page, 'demo-verre', 0);
    await page.focus('#slide-demo-verre button[data-go="demo-accueil"]');
    await page.keyboard.press('Enter');
    eq('Entrée sur un bouton [data-go] = ce lien (pas « suivant »)', await here(page), 'demo-accueil:0');
    // champ de saisie : le moteur ne vole pas les flèches
    await page.evaluate(() => { const i = document.createElement('input'); i.id = 'tmp-input'; document.body.appendChild(i); i.focus(); });
    await page.keyboard.press('ArrowRight');
    eq('flèche dans un champ de saisie ignorée', await here(page), 'demo-accueil:0');
    noLogs('clavier : aucune erreur console', logs);
    await ctx.close();
  });

  await suite('Navigation : clic sur les bords, data-go, balayage, molette', async () => {
    const { page, ctx, logs } = await open(browser, DEMO + '?test', { hasTouch: true });
    await go(page, 'demo-chart', 0);
    await page.mouse.click(1920 - 60, 540);
    eq('clic bord droit = suivant', await here(page), 'demo-chart:1');
    await page.mouse.click(60, 540);
    eq('clic bord gauche = précédent', await here(page), 'demo-chart:0');
    await page.mouse.click(960, 540);
    eq('clic au centre : rien', await here(page), 'demo-chart:0');
    await go(page, 'demo-verre', 0);
    await page.click('#slide-demo-verre button[data-go="demo-chart"][data-step="2"]');
    eq('data-go + data-step', await here(page), 'demo-chart:2');
    await go(page, 'demo-chart', 0);
    // le clic sur une marque focalisable (point du graphique) au bord n'avance pas
    check('survol : curseur indicateur de bord', await (async () => { await page.mouse.move(1900, 540); await page.waitForTimeout(80); return page.evaluate(() => document.getElementById('viewport').dataset.edge === 'next'); })());
    // balayage tactile
    const swipe = (dx) => page.evaluate((dx) => {
      const el = document.getElementById('viewport');
      const mk = (type, x) => { const t = new Touch({ identifier: 1, target: el, clientX: x, clientY: 500 }); return new TouchEvent(type, { touches: type === 'touchend' ? [] : [t], changedTouches: [t], bubbles: true, cancelable: true }); };
      el.dispatchEvent(mk('touchstart', 900)); el.dispatchEvent(mk('touchend', 900 + dx));
    }, dx);
    await swipe(-300);
    eq('balayage vers la gauche = suivant', await here(page), 'demo-chart:1');
    await swipe(300);
    eq('balayage vers la droite = précédent', await here(page), 'demo-chart:0');
    await swipe(20);
    eq('petit mouvement : ignoré', await here(page), 'demo-chart:0');
    await page.mouse.wheel(0, 400);
    await page.waitForTimeout(100);
    eq('molette inactive en mode Présenter', await here(page), 'demo-chart:0');
    noLogs('clic/balayage : aucune erreur console', logs);
    await ctx.close();
  });

  /* ── 3. Hash et rechargement ─────────────────────────────────────────────────────────────────────────── */
  await suite('Hash et rechargement', async () => {
    const { page, ctx, logs } = await open(browser, DEMO + '#/demo-chart/1');
    eq('ouverture sur #/demo-chart/1', await here(page), 'demo-chart:1');
    await page.keyboard.press('ArrowRight');
    check('le hash suit l’étape', await page.evaluate(() => location.hash) === '#/demo-chart/2', await page.evaluate(() => location.hash));
    await page.keyboard.press('ArrowRight');
    eq('le hash suit la slide (étape 0 = sans suffixe)', await page.evaluate(() => location.hash), '#/demo-verre');
    await page.reload();
    await page.waitForFunction(() => document.body.dataset.ready === '1');
    eq('rechargement = même position', await here(page), 'demo-verre:0');
    await page.evaluate(() => { location.hash = '#/5'; });
    await page.waitForFunction(() => document.body.dataset.state === 'demo-quiz:0');
    eq('hashchange : rang numérique #/5', await here(page), 'demo-quiz:0');
    await page.evaluate(() => { location.hash = '#/demo-chart/2'; });
    await page.waitForFunction(() => document.body.dataset.state === 'demo-chart:2');
    eq('hashchange : #/id/étape', await here(page), 'demo-chart:2');
    await page.evaluate(() => { location.hash = '#/inconnue'; });
    await page.waitForTimeout(150);
    eq('adresse inconnue : ignorée', await here(page), 'demo-chart:2');
    const h0 = await page.evaluate(() => history.length);
    for (let i = 0; i < 6; i++) await page.keyboard.press(i % 2 ? 'ArrowLeft' : 'ArrowRight');
    eq('historique : la navigation du moteur n’ajoute aucune entrée (replaceState)', await page.evaluate(() => history.length), h0);
    const p2 = await ctx.newPage();
    await p2.goto(DEMO + '?test#/demo-chart/7');
    await p2.waitForFunction(() => document.body.dataset.ready === '1');
    eq('étape hors bornes bornée à steps', await here(p2), 'demo-chart:2');
    noLogs('hash : aucune erreur console (hors avertissement attendu pour #/inconnue)', logs.filter(l => !/Adresse inconnue/.test(l)));
    check('adresse inconnue : avertissement dans la console', logs.some(l => /Adresse inconnue/.test(l)));
    await ctx.close();
  });

  /* ── 4. Versions ─────────────────────────────────────────────────────────────────────────────────────── */
  await suite('Versions complète / courte', async () => {
    const { page, ctx, logs } = await open(browser, DEMO + '?test#/demo-extra/1');
    const info = await page.evaluate(() => ({ counts: ATAY.engine.counts(), v: ATAY.engine.version, total: ATAY.engine.state().total }));
    eq('version complète par défaut', [info.v, info.total, info.counts], ['complete', 9, { complete: 9, courte: 8 }]);
    const events = await page.evaluate(() => { window.__ev = []; ATAY.engine.on('versionchange', e => __ev.push(['v', e.version, e.total])); ATAY.engine.on('slidechange', e => __ev.push(['s', e.id])); return 1; });
    await page.evaluate(() => ATAY.engine.setVersion('courte'));
    const s = await state(page);
    eq('bascule : on est sur la slide la plus proche (demo-simple, précédente à égalité)', [s.id, s.step, s.total, s.version], ['demo-simple', 0, 8, 'courte']);
    eq('événements versionchange puis slidechange', (await page.evaluate(() => __ev)).map(e => e[0]).sort(), ['s', 'v']);
    eq('flux court sans slide bonus', await page.evaluate(() => ATAY.engine.flow().some(f => f.id === 'demo-extra')), false);
    await page.evaluate(() => ATAY.engine.setVersion('complete'));
    eq('retour à la version complète : la slide courante est conservée', (await state(page)).id, 'demo-simple');
    await page.keyboard.press('v');
    eq('touche V : bascule', (await state(page)).version, 'courte');
    await page.evaluate(() => ATAY.engine.go('demo-extra', 0));
    eq('lien vers une slide bonus en version courte : repasse en complète', [(await state(page)).id, (await state(page)).version], ['demo-extra', 'complete']);
    const q = await ctx.newPage();
    await q.goto(DEMO + '?test&version=courte');
    await q.waitForFunction(() => document.body.dataset.ready === '1');
    eq('?version=courte', [(await state(q)).version, (await state(q)).total], ['courte', 8]);
    const q2 = await ctx.newPage();
    await q2.goto(DEMO + '?test&version=complète');
    await q2.waitForFunction(() => document.body.dataset.ready === '1');
    eq('?version=complète (accent accepté)', (await state(q2)).version, 'complete');
    noLogs('versions : aucune erreur console', logs);
    await ctx.close();
    // préférence mémorisée (hors ?test)
    const b = await open(browser, DEMO);
    await b.page.evaluate(() => ATAY.engine.setVersion('courte'));
    await b.page.reload();
    await b.page.waitForFunction(() => document.body.dataset.ready === '1');
    eq('préférence de version mémorisée (localStorage)', (await state(b.page)).version, 'courte');
    await b.ctx.close();
  });

  /* ── 5. Déterminisme de ?test ────────────────────────────────────────────────────────────────────────── */
  await suite('?test déterministe', async () => {
    const shots = [];
    for (let i = 0; i < 2; i++) {
      const { page, ctx, logs } = await open(browser, DEMO + '?test#/demo-chart/2');
      shots.push(await page.screenshot());
      check('?test : aucune animation en cours (boucle, transition CSS ou WAAPI)', await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length === 0), await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').map(a => a.id || a.constructor.name)));
      noLogs('?test : aucune erreur console (#' + (i + 1) + ')', logs);
      await ctx.close();
    }
    check('deux captures identiques (demo-chart:2)', shots[0].equals(shots[1]));
    const d = [];
    for (let i = 0; i < 2; i++) {
      const { page, ctx } = await open(browser, DEMO + '?test#/demo-anim');
      d.push(await page.screenshot());
      await ctx.close();
    }
    check('deux captures identiques (demo-anim : cascade, boucles)', d[0].equals(d[1]));
    const r = [];
    for (let i = 0; i < 2; i++) {
      const { page, ctx } = await open(browser, DECK + '?test#/the-importations/1');
      r.push(await page.screenshot());
      await ctx.close();
    }
    check('deux captures identiques (deck réel : the-importations:1)', r[0].equals(r[1]));
    // même état atteint en avant et en arrière = mêmes pixels
    const { page, ctx } = await open(browser, DEMO + '?test#/demo-chart');
    await page.keyboard.press('ArrowRight');
    await settle(page); await frames(page);
    const fwd = await page.screenshot();
    await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowLeft');
    await settle(page); await frames(page);
    const back = await page.screenshot();
    const dd = await pixelDiff(page, fwd, back);
    check('étape 1 identique en avant (0→1) et en arrière (2→1) : DOM et styles identiques, ≤ 300 px de bruit d\u2019anticrénelage', dd.n <= 300, dd);
    // un vrai changement d'état, lui, se voit
    await page.keyboard.press('ArrowRight'); await settle(page); await frames(page);
    const other = await pixelDiff(page, back, await page.screenshot());
    check('(témoin) l\u2019étape 2 diffère bien de l\u2019étape 1 de plusieurs milliers de pixels', other.n > 3000, other);
    await ctx.close();
  });

  /* ── 6. ?embed ───────────────────────────────────────────────────────────────────────────────────────── */
  await suite('?embed', async () => {
    const { page, ctx, logs } = await open(browser, DEMO + '?embed#/demo-chart/1');
    eq('une seule slide dans le flux', await page.evaluate(() => ATAY.engine.flow().map(f => f.id)), ['demo-chart']);
    eq('ouverture sur l’étape demandée', await here(page), 'demo-chart:1');
    check('interface masquée (#chrome non affiché)', await page.evaluate(() => getComputedStyle(document.getElementById('chrome')).display === 'none'));
    await page.keyboard.press('ArrowRight');
    eq('les étapes restent navigables', await here(page), 'demo-chart:2');
    await page.keyboard.press('ArrowRight');
    eq('pas de sortie de la slide', await here(page), 'demo-chart:2');
    check('le hash n’est pas modifié en embed', await page.evaluate(() => location.hash) === '#/demo-chart/1');
    noLogs('embed : aucune erreur console', logs);
    await ctx.close();
  });

  /* ── 7. prefers-reduced-motion ───────────────────────────────────────────────────────────────────────── */
  await suite('prefers-reduced-motion', async () => {
    const { page, ctx, logs } = await open(browser, DEMO, { reducedMotion: 'reduce' });
    check('anim.reduced() vrai', await page.evaluate(() => ATAY.anim.reduced()));
    check('ctx.reduced vrai', await page.evaluate(() => ATAY.engine.get('demo-accueil').ctx.reduced));
    await page.evaluate(() => ATAY.engine.go('demo-chart', 0));
    const t0 = Date.now();
    await settle(page);
    check('go() instantané (pas de transition)', Date.now() - t0 < 400, Date.now() - t0);
    eq('transition réduite à rien : seule la slide courante est visible', await page.evaluate(() => Array.from(document.querySelectorAll('.slide')).filter(e => getComputedStyle(e).visibility === 'visible').map(e => e.dataset.id)), ['demo-chart']);
    check('chart : état final immédiat (courbe et points visibles, sans animation)', await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running' && a.effect && a.effect.getComputedTiming().iterations !== Infinity).length === 0));
    await page.keyboard.press('ArrowRight');
    check('étape : colonnes visibles tout de suite', await page.evaluate(() => { const r = document.querySelector('#slide-demo-chart .bar').getBoundingClientRect(); return r.height > 50; }));
    check('aucune boucle ambiante en mouvement réduit', await page.evaluate(() => document.getAnimations().filter(a => a.effect && a.effect.getComputedTiming().iterations === Infinity).length === 0));
    noLogs('mouvement réduit : aucune erreur console', logs);
    await ctx.close();
    const a0 = await open(browser, DEMO + '?anim=0');
    check('?anim=0 : mouvement réduit sans préférence système, pas de transition ni de boucle', await a0.page.evaluate(async () => { await ATAY.engine.go('demo-chart', 0); const t = performance.now(); await ATAY.engine.settled(); return ATAY.anim.reduced() && performance.now() - t < 400 && document.getAnimations().filter(a => a.playState === 'running').length === 0; }));
    await a0.ctx.close();
    const sp = await open(browser, DEMO + '?speed=2');
    check('?speed=2 : échelle de temps (anim.speed, --tm, anim.ms)', await sp.page.evaluate(() => ATAY.anim.speed === 2 && ATAY.anim.ms(1000) === 500 && getComputedStyle(document.documentElement).getPropertyValue('--tm').trim() === '0.5'));
    await sp.ctx.close();
  });

  /* ── 8. Échelle de la scène ──────────────────────────────────────────────────────────────────────────── */
  await suite('Échelle de la scène', async () => {
    const sizes = [[1280, 720], [1920, 1080], [2560, 1440], [1000, 1000], [600, 900], [1920, 600]];
    for (const [w, h] of sizes) {
      const { page, ctx, logs } = await open(browser, DEMO + '?test', { viewport: { width: w, height: h } });
      const s = Math.min(w / 1920, h / 1080);
      const r = await page.evaluate(() => { const b = document.getElementById('stage').getBoundingClientRect(); return { l: b.left, t: b.top, w: b.width, h: b.height, scale: ATAY.engine.scale }; });
      near(w + '×' + h + ' : échelle du moteur', r.scale, s, 0.002);
      near(w + '×' + h + ' : largeur de la scène', r.w, 1920 * s, 1);
      near(w + '×' + h + ' : hauteur de la scène', r.h, 1080 * s, 1);
      near(w + '×' + h + ' : centrée horizontalement', r.l, (w - r.w) / 2, 1);
      near(w + '×' + h + ' : centrée verticalement', r.t, (h - r.h) / 2, 1);
      check(w + '×' + h + ' : pas de défilement de la page', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1 && document.documentElement.scrollHeight <= innerHeight + 1));
      if (w === 1280) {
        check('fond des bandes #0E1A12', await page.evaluate(() => getComputedStyle(document.body).backgroundColor === 'rgb(14, 26, 18)'));
        // changement de taille à chaud
        await page.setViewportSize({ width: 800, height: 800 });
        await page.waitForTimeout(150);
        near('redimensionnement à chaud', await page.evaluate(() => ATAY.engine.scale), 800 / 1920, 0.002);
        // pointeur : une info-bulle reste sur la scène (coordonnées de scène exactes)
        const p = await page.evaluate(() => { const st = document.getElementById('stage').getBoundingClientRect(); return ATAY.kit.stagePoint({ clientX: st.left + st.width / 2, clientY: st.top + st.height / 2 }); });
        near('kit.stagePoint au centre (x)', p.x, 960, 1); near('kit.stagePoint au centre (y)', p.y, 540, 1);
      }
      noLogs(w + '×' + h + ' : aucune erreur console', logs);
      await ctx.close();
    }
  });

  /* ── 9. Erreur dans une slide isolée ─────────────────────────────────────────────────────────────────── */
  await suite('Erreur isolée dans une slide', async () => {
    const { page, ctx, logs } = await open(browser, DEMO + '?test&fail');
    check('démarrage normal malgré la slide piégée', (await state(page)).id === 'demo-accueil');
    await go(page, 'demo-erreur', 0);
    eq('on peut aller sur la slide en panne', await here(page), 'demo-erreur:0');
    check('écran d’erreur de la slide (role=alert) affiché', await page.evaluate(() => { const e = document.querySelector('#slide-demo-erreur .slide-error'); return !!e && /Panne simulée/.test(e.textContent) && getComputedStyle(e).visibility === 'visible'; }));
    check('erreur journalisée (console + engine.errors)', logs.some(l => /demo-erreur.*create/.test(l)) && (await page.evaluate(() => ATAY.engine.errors)).length === 1, logs);
    eq('suivant : la navigation continue', await page.evaluate(async () => { await ATAY.engine.next(); return document.body.dataset.state; }), 'demo-absente:0');
    eq('précédent : retour sur la slide en panne puis plus loin', await page.evaluate(async () => { await ATAY.engine.prev(); await ATAY.engine.prev(); return document.body.dataset.state; }), 'demo-extra:1');
    check('les autres slides restent intactes', await page.evaluate(() => !!document.querySelector('#slide-demo-accueil h1') && !document.querySelector('#slide-demo-accueil .slide-error')));
    const others = logs.filter(l => !/demo-erreur/.test(l));
    noLogs('aucune autre erreur console que celle attendue', others);
    await ctx.close();
    // erreur dans enter() / step() d'une slide enregistrée à la volée
    const b = await open(browser, DEMO + '?test', {
      init: () => { window.addEventListener('DOMContentLoaded', () => {}); }
    });
    await b.page.evaluate(() => {
      ATAY.engine.errors.length = 0;
    });
    await b.ctx.close();
  });

  /* ── 10. Fuites de minuteurs ─────────────────────────────────────────────────────────────────────────── */
  await suite('Pas de fuite de minuteurs', async () => {
    const init = () => {
      const T = (window.__t = { timeouts: new Map(), intervals: new Set(), raf: 0 });
      const st = window.setTimeout, ct = window.clearTimeout, si = window.setInterval, ci = window.clearInterval, rf = window.requestAnimationFrame;
      window.setTimeout = function (fn, ms) { const a = Array.prototype.slice.call(arguments, 2); const id = st.call(window, function () { T.timeouts.delete(id); return typeof fn === 'function' ? fn.apply(this, arguments) : undefined; }, ms, ...a); T.timeouts.set(id, ms || 0); return id; };
      window.clearTimeout = function (id) { T.timeouts.delete(id); return ct.call(window, id); };
      window.setInterval = function (fn, ms) { const id = si.apply(window, arguments); T.intervals.add(id); return id; };
      window.clearInterval = function (id) { T.intervals.delete(id); return ci.call(window, id); };
      window.requestAnimationFrame = function (cb) { T.raf++; return rf.call(window, cb); };
    };
    const { page, ctx, logs } = await open(browser, DEMO + '?speed=6', { init });
    const longTimers = () => page.evaluate(() => Array.from(__t.timeouts.values()).filter(ms => ms >= 5000).length);   // 45 s / ?speed=6 = 7,5 s
    await go(page, 'demo-simple', 0);
    eq('la slide arme un minuteur de 45 s (ctx.timer)', await longTimers(), 1);
    await go(page, 'demo-chart', 0);
    eq('minuteur annulé à la sortie de la slide', await longTimers(), 0);
    // on parcourt tout le deck avec les transitions, puis on laisse le calme revenir
    await page.evaluate(async () => { await ATAY.engine.go(1, 0, { animate: false }); for (let i = 0; i < 20; i++) { const ok = await ATAY.engine.next(); await ATAY.engine.settled(); if (!ok) break; } });
    await go(page, 'demo-accueil', 0);
    await page.waitForTimeout(400);
    const r0 = await page.evaluate(() => __t.raf);
    await page.waitForTimeout(700);
    const r1 = await page.evaluate(() => __t.raf);
    eq('au repos : aucune boucle requestAnimationFrame permanente', r1 - r0, 0);
    eq('aucun setInterval vivant', await page.evaluate(() => __t.intervals.size), 0);
    const live = await page.evaluate(() => Array.from(__t.timeouts.values()).filter(ms => ms > 1500).length);
    eq('aucun minuteur long en attente au repos', live, 0);
    const loops = await page.evaluate(() => {
      const out = {};
      document.getAnimations().forEach(a => { if (a.effect && a.effect.getComputedTiming().iterations === Infinity && a.effect.target) { const s = a.effect.target.closest && a.effect.target.closest('.slide'); const id = s ? s.dataset.id : '?'; out[id] = (out[id] || 0) + 1; } });
      return out;
    });
    check('boucles ambiantes : seulement sur la slide affichée', Object.keys(loops).every(k => k === 'demo-accueil'), loops);
    check('boucles ambiantes présentes sur la slide affichée (sway, float)', (loops['demo-accueil'] || 0) >= 3, loops);
    noLogs('fuites : aucune erreur console', logs);
    await ctx.close();
  });

  /* ── 11. Questions « À votre avis ? » ────────────────────────────────────────────────────────────────── */
  await suite('Questions « À votre avis ? »', async () => {
    const { page, ctx, logs } = await open(browser, DEMO + '?test&quiz=1#/demo-verre');
    check('questions activées par ?quiz=1', (await state(page)).quiz === true);
    await page.keyboard.press('ArrowRight');
    await page.waitForSelector('.quiz.is-open');
    eq('la carte s’ouvre AVANT la slide (la slide courante n’a pas changé)', await here(page), 'demo-verre:0');
    check('nav verrouillée pendant la question', (await state(page)).locked === true);
    await page.keyboard.press('ArrowRight');
    eq('les flèches ne naviguent pas derrière la carte', await here(page), 'demo-verre:0');
    check('la carte affiche la question et 3 options', await page.evaluate(() => /combien de kilos de thé/.test(document.querySelector('.quiz-prompt').textContent) && document.querySelectorAll('.quiz-option').length === 3));
    await page.keyboard.press('a');
    await page.keyboard.press('Enter');
    check('mauvaise réponse : explication propre au choix, on peut réessayer', await page.evaluate(() => document.querySelector('.quiz-option.is-wrong') && /Beaucoup trop bas/.test(document.querySelector('.quiz-feedback').textContent)));
    await page.keyboard.press('b');
    await page.keyboard.press('Enter');
    check('bonne réponse : option juste + retour', await page.evaluate(() => !!document.querySelector('.quiz-option.is-right') && /Exactement/.test(document.querySelector('.quiz-feedback').textContent)));
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.body.dataset.state === 'demo-quiz:0');
    check('« Continuer » : la slide s’affiche', true);
    await page.waitForFunction(() => !document.querySelector('.quiz'));
    check('carte retirée du DOM', true);
    await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowRight');
    check('une question n’est posée qu’une fois par slide', await page.evaluate(() => !document.querySelector('.quiz')));
    eq('…et la slide s’ouvre directement', await here(page), 'demo-quiz:0');
    // Échap = passer
    await page.evaluate(() => ATAY.quiz.forget());
    await go(page, 'demo-verre', 0);
    await page.keyboard.press('ArrowRight');
    await page.waitForSelector('.quiz.is-open');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.body.dataset.state === 'demo-quiz:0');
    check('Échap passe la question et ouvre la slide', true);
    // touche Q : bascule
    await page.keyboard.press('q');
    check('touche Q désactive les questions', (await state(page)).quiz === false);
    check('…et la préférence n’est pas écrite en ?test', await page.evaluate(() => localStorage.getItem('atay.quiz')) === null);
    noLogs('quiz : aucune erreur console', logs);
    await ctx.close();
  });

  /* ── 12. Info-bulle, compteurs, événements, raccourcis ───────────────────────────────────────────────── */
  await suite('Info-bulle et compteurs', async () => {
    const { page, ctx, logs } = await open(browser, DEMO + '?test#/demo-chart/1');
    await page.hover('#slide-demo-chart circle.dot[data-year="2019"]');
    await page.waitForSelector('#slide-demo-chart .atay-tip.is-on');
    check('info-bulle au survol (année et valeur au format français)', await page.evaluate(() => /2019/.test(document.querySelector('.atay-tip').textContent) && /24,9\s*kt/.test(document.querySelector('.atay-tip').textContent)), await page.evaluate(() => document.querySelector('.atay-tip').textContent));
    const inScene = await page.evaluate(() => { const t = document.querySelector('.atay-tip').getBoundingClientRect(), s = document.getElementById('stage').getBoundingClientRect(); return t.left >= s.left - 1 && t.right <= s.right + 1 && t.top >= s.top - 1 && t.bottom <= s.bottom + 1; });
    check('l’info-bulle reste dans la scène', inScene);
    await page.mouse.move(5, 5);
    await page.waitForFunction(() => !document.querySelector('.atay-tip.is-on'));
    check('l’info-bulle disparaît quand le pointeur part', true);
    await page.focus('#slide-demo-chart rect.bar[data-year="2025"]');
    check('info-bulle au focus clavier', await page.evaluate(() => document.querySelector('.atay-tip').classList.contains('is-on')));
    // marques relisibles
    eq('marques : data-year / data-value', await page.evaluate(() => { const r = document.querySelector('#slide-demo-chart rect.bar[data-year="2025"]'); return [r.dataset.year, r.dataset.value]; }), ['2025', '30.6']);
    // compteurs (format français, U+202F)
    await go(page, 'demo-accueil', 0);
    eq('compteur data-count : format français final', await page.evaluate(() => Array.from(document.querySelectorAll('#slide-demo-accueil .num')).map(e => e.textContent)), ['11 579', '3,3 kg', '+40 %']);
    await go(page, 'demo-chart', 2);
    eq('compteur du panneau (étape 2)', await page.evaluate(() => document.querySelector('#slide-demo-chart .kpi').textContent), '30,6 kt');
    noLogs('info-bulle : aucune erreur console', logs);
    await ctx.close();
  });

  await suite('Événements, raccourcis, verrou de navigation, modes', async () => {
    const { page, ctx, logs } = await open(browser, DEMO + '?test');
    await page.evaluate(() => {
      window.__ev = [];
      ['ready', 'slidechange', 'stepchange', 'modechange', 'versionchange', 'quiz', 'resize', 'navlock'].forEach(n => ATAY.engine.on(n, e => __ev.push([n, e])));
    });
    await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight');
    const ev = await page.evaluate(() => __ev.map(e => e[0] + (e[1] && e[1].id ? ':' + e[1].id : '') + (e[1] && e[1].step !== undefined ? ':' + e[1].step : '')));
    eq('slidechange puis stepchange émis', ev, ['slidechange:demo-anim:0', 'slidechange:demo-chart:0', 'stepchange:demo-chart:1']);
    await page.evaluate(() => ATAY.engine.setMode('scroll'));
    check('setMode : body[data-mode], html.mode-scroll, événement', await page.evaluate(() => document.body.dataset.mode === 'scroll' && document.documentElement.classList.contains('mode-scroll') && __ev.some(e => e[0] === 'modechange' && e[1].mode === 'scroll')));
    await page.keyboard.press('m');
    eq('touche M : retour en mode Présenter', await page.evaluate(() => ATAY.engine.mode), 'present');
    await page.setViewportSize({ width: 1000, height: 700 });
    await page.waitForTimeout(150);
    check('événement resize', await page.evaluate(() => __ev.some(e => e[0] === 'resize' && Math.abs(e[1].scale - 1000 / 1920) < 0.002)));
    // raccourcis : liaison, dernier gagnant, aide
    await page.evaluate(() => { window.__k = 0; ATAY.engine.keys.bind(['x', 'Ctrl+k'], () => { __k++; }, { label: 'Test', group: 'Essai' }); });
    await page.keyboard.press('x'); await page.keyboard.press('Control+k');
    eq('raccourci personnalisé appelé (touche et Ctrl+touche)', await page.evaluate(() => __k), 2);
    await page.evaluate(() => { ATAY.engine.keys.bind('x', () => { __k += 10; }, { label: 'Remplace' }); });
    await page.keyboard.press('x');
    eq('le dernier qui lie un raccourci gagne', await page.evaluate(() => __k), 12);
    const list = await page.evaluate(() => ATAY.engine.keys.list());
    check('keys.list() : groupes, libellés, combinaisons', list.some(l => l.group === 'Navigation' && l.combos.includes('ArrowRight')) && list.some(l => l.label === 'Remplace' && l.combos.length === 1 && l.combos[0] === 'x') && list.some(l => l.combos.includes('Ctrl+k')), list.slice(0, 3));
    eq('keys.pretty', await page.evaluate(() => [ATAY.engine.keys.pretty('ArrowRight'), ATAY.engine.keys.pretty('Shift+Space'), ATAY.engine.keys.pretty('f'), ATAY.engine.keys.pretty('Escape')]), ['→', 'Maj + Espace', 'F', 'Échap']);
    // verrou
    await go(page, 'demo-chart', 0);
    await page.evaluate(() => { __k = 0; ATAY.engine.lockNav('overview'); });
    await page.keyboard.press('ArrowRight');
    eq('lockNav bloque les touches de navigation', await here(page), 'demo-chart:0');
    await page.keyboard.press('x');
    eq('…mais pas les autres raccourcis', await page.evaluate(() => __k), 10);
    await page.mouse.click(1900, 540);
    eq('…ni le clic sur les bords', await here(page), 'demo-chart:0');
    eq('…en revanche le code peut toujours naviguer', await page.evaluate(async () => { await ATAY.engine.next(); return document.body.dataset.state; }), 'demo-chart:1');
    await page.evaluate(() => ATAY.engine.unlockNav('overview'));
    await page.keyboard.press('ArrowRight');
    eq('unlockNav rétablit la navigation', await here(page), 'demo-chart:2');
    // accessibilité : annonces vocales et rôles
    await go(page, 'demo-chart', 0);
    await page.evaluate(() => ATAY.engine.next());
    await page.waitForFunction(() => /Étape 1 sur 2/.test(document.getElementById('announcer').textContent));
    check('annonce aria-live de l\u2019étape', true);
    await page.evaluate(() => ATAY.engine.go('demo-quiz', 0));
    await page.waitForFunction(() => /Slide 5 sur 9 : Une question/.test(document.getElementById('announcer').textContent));
    check('annonce aria-live de la slide (« Slide n sur N : titre »)', true);
    check('racine de slide : role=region, aria-roledescription=slide, aria-label = titre', await page.evaluate(() => { const r = document.getElementById('slide-demo-quiz'); return r.getAttribute('role') === 'region' && r.getAttribute('aria-roledescription') === 'slide' && /Une question/.test(r.getAttribute('aria-label')); }));
    // modules d'interface
    await page.evaluate(() => { window.__m = 0; ATAY.engine.use('essai', (engine, dom) => { __m = dom.chrome && dom.stage && dom.viewport ? 1 : -1; }); });
    eq('engine.use() appelle le module avec {chrome, stage, viewport}', await page.evaluate(() => __m), 1);
    noLogs('événements : aucune erreur console', logs);
    await ctx.close();
    const sc = await open(browser, DEMO + '?test&mode=scroll');
    check('?mode=scroll : mode Défiler au démarrage (html.mode-scroll, body[data-mode])', await sc.page.evaluate(() => ATAY.engine.mode === 'scroll' && document.documentElement.classList.contains('mode-scroll') && document.body.dataset.mode === 'scroll'));
    await sc.page.keyboard.press('ArrowRight');
    eq('…les touches de navigation du cœur restent actives en mode Défiler', await here(sc.page), 'demo-anim:0');
    check('…aucune préférence écrite en ?test', await sc.page.evaluate(() => localStorage.getItem('atay.mode')) === null);
    await sc.ctx.close();
  });

  /* ── 13. Transitions (mode normal) ───────────────────────────────────────────────────────────────────── */
  await suite('Transitions en mode normal', async () => {
    const { page, ctx, logs } = await open(browser, DEMO + '?speed=4');
    for (const [id, name] of [['demo-anim', 'slide'], ['demo-chart', 'wipe'], ['demo-verre', 'pour'], ['demo-simple', 'zoom'], ['demo-extra', 'fade']]) {
      const r = await page.evaluate(async ([id]) => {
        const p = ATAY.engine.go(id, 0);
        const during = { moving: ATAY.engine.state().moving, both: document.querySelectorAll('.slide.is-active').length };
        await p; await ATAY.engine.settled();
        return { during, after: { moving: ATAY.engine.state().moving, active: document.querySelectorAll('.slide.is-active').length, overlays: document.querySelectorAll('.tr-wipe, .tr-pour').length } };
      }, [id]);
      check('transition vers ' + id + ' (' + name + ') : deux slides pendant, une après, overlays retirés', r.during.moving && r.during.both === 2 && !r.after.moving && r.after.active === 1 && r.after.overlays === 0, r);
    }
    // contrat d'entrée : par la droite = entrée animée à l'état 0 ; par la gauche = dernier état, sans animation
    await page.evaluate(async () => { await ATAY.engine.go('demo-anim', 0, { animate: false }); await ATAY.engine.next(); await ATAY.engine.settled(); });
    eq('arrivée par la droite : enter({animate:true, direction:1, step:0})', await page.evaluate(() => ATAY.engine.get('demo-chart').root.dataset.lastEnter), 'true,1,0');
    check('état 0 : colonnes cachées, courbe tracée (le tracé rejoué, sans reste de l\u2019état précédent)', await page.evaluate(() => document.querySelector('#slide-demo-chart rect.bar').getBoundingClientRect().height < 1 && document.querySelector('#slide-demo-chart path.line').getBoundingClientRect().width > 500));
    await page.keyboard.press('ArrowRight'); await settle(page);
    check('étape 1 : colonnes poussées', await page.evaluate(() => document.querySelector('#slide-demo-chart rect.bar').getBoundingClientRect().height > 20));
    await page.evaluate(async () => { await ATAY.engine.go('demo-verre', 0, { animate: false }); await ATAY.engine.prev(); await ATAY.engine.settled(); });
    eq('arrivée par la gauche : enter({animate:false, direction:-1, step:2})', await page.evaluate(() => ATAY.engine.get('demo-chart').root.dataset.lastEnter), 'false,-1,2');
    eq('…la slide est dans son dernier état', await here(page), 'demo-chart:2');
    check('…colonnes et panneau visibles tout de suite', await page.evaluate(() => document.querySelector('#slide-demo-chart rect.bar').getBoundingClientRect().height > 20 && document.querySelector('#slide-demo-chart .panel').classList.contains('is-in')));
    // pression rapide : le moteur termine la transition en cours puis enchaîne
    const q = await page.evaluate(async () => { await ATAY.engine.go('demo-accueil', 0, { animate: false }); ATAY.engine.next(); ATAY.engine.next(); ATAY.engine.next(); ATAY.engine.next(); await ATAY.engine.settled(); return document.body.dataset.state; });
    eq('4 « suivant » rapides : étapes comptées, aucune perdue', q, 'demo-chart:2');
    check('une seule slide visible après la rafale', await page.evaluate(() => Array.from(document.querySelectorAll('.slide')).filter(e => getComputedStyle(e).visibility === 'visible').length === 1));
    noLogs('transitions : aucune erreur console', logs);
    await ctx.close();
  });

  await suite('Définition tardive et destruction d’une slide', async () => {
    const { page, ctx, logs } = await open(browser, DEMO + '?test');
    check('demo-absente est un placeholder', await page.evaluate(() => ATAY.engine.get('demo-absente').placeholder === true));
    await go(page, 'demo-absente', 0);
    check('…affiché comme tel', await page.evaluate(() => /Slide en construction/.test(document.getElementById('slide-demo-absente').textContent)));
    await go(page, 'demo-accueil', 0);
    await page.evaluate(() => { window.__destroyed = 0; ATAY.defineSlide({ id: 'demo-absente', title: 'Définie tard', steps: 1, create(ctx) { ctx.root.innerHTML = '<h2 id="tard">Définie tard</h2>'; return { destroy() { __destroyed++; } }; } }); });
    await go(page, 'demo-absente', 0);
    check('defineSlide() après le démarrage remplace le placeholder', await page.evaluate(() => !!document.querySelector('#slide-demo-absente #tard') && ATAY.engine.get('demo-absente').placeholder === false && ATAY.engine.flow().find(f => f.id === 'demo-absente').steps === 1));
    eq('dispose() refuse la slide courante', await page.evaluate(() => ATAY.engine.dispose('demo-absente')), false);
    await go(page, 'demo-accueil', 0);
    eq('dispose() détruit une autre slide (destroy appelé, racine retirée)', await page.evaluate(() => [ATAY.engine.dispose('demo-absente'), __destroyed, !!document.getElementById('slide-demo-absente'), ATAY.engine.get('demo-absente').built]), [true, 1, false, false]);
    await go(page, 'demo-absente', 1);
    eq('…puis elle est recréée au besoin', await here(page), 'demo-absente:1');
    // enter() / step() qui lèvent une exception : pastille, pas d'écran d'erreur, la navigation continue
    await page.evaluate(() => ATAY.defineSlide({ id: 'demo-extra', steps: 1, create(ctx) { ctx.root.innerHTML = '<p>fragile</p>'; return { enter() { throw new Error('enter cassé'); }, step() { throw new Error('step cassé'); } }; } }));
    await page.evaluate(() => ATAY.engine.dispose('demo-extra'));
    await go(page, 'demo-extra', 1);
    check('erreur dans enter()/step() : pastille (role=status), contenu conservé', await page.evaluate(() => !!document.querySelector('#slide-demo-extra .slide-warn') && !document.querySelector('#slide-demo-extra .slide-error') && /fragile/.test(document.getElementById('slide-demo-extra').textContent)));
    eq('…et la navigation continue', await page.evaluate(async () => { await ATAY.engine.next(); return document.body.dataset.state; }), 'demo-erreur:0');
    check('…erreurs journalisées une par phase', (await page.evaluate(() => ATAY.engine.errors.map(e => e.phase))).join() === 'enter,step', await page.evaluate(() => ATAY.engine.errors));
    noLogs('définition tardive : aucune erreur console hors celles provoquées', logs.filter(l => !/demo-extra.*(enter|step)\(\)|définie deux fois|defined twice/.test(l)));
    await ctx.close();
  });

  await suite('Marche aléatoire (stress) : aucune incohérence', async () => {
    for (const [name, url] of [['démo', DEMO + '?speed=12&quiz=0'], ['deck réel', DECK + '?speed=12']]) {
      const { page, ctx, logs } = await open(browser, url);
      const r = await page.evaluate(async () => {
        let seed = 12345; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
        const E = ATAY.engine, sleep = ms => new Promise(r => setTimeout(r, ms));
        const bad = [];
        const check = (where) => {
          const st = E.state(), fl = E.flow();
          if (st.index < 0 || st.index >= fl.length || fl[st.index].id !== st.id) bad.push(where + ' : index/flux incohérents ' + JSON.stringify(st));
          if (st.step < 0 || st.step > st.steps) bad.push(where + ' : étape hors bornes ' + JSON.stringify(st));
          if (document.body.dataset.state !== st.id + ':' + st.step) bad.push(where + ' : body[data-state] = ' + document.body.dataset.state);
        };
        for (let i = 0; i < 300; i++) {
          const a = Math.floor(rnd() * 12), fl = E.flow();
          if (a < 4) E.next(); else if (a < 7) E.prev();
          else if (a === 7) E.go(fl[Math.floor(rnd() * fl.length)].id, Math.floor(rnd() * 3));
          else if (a === 8) E.go(1 + Math.floor(rnd() * fl.length), 'last');
          else if (a === 9) E.setVersion(rnd() < .5 ? 'courte' : 'complete');
          else if (a === 10) E.setMode(rnd() < .5 ? 'scroll' : 'present');
          else E.go(fl[Math.floor(rnd() * fl.length)].id, 0, { animate: false });
          if (rnd() < .3) await sleep(Math.floor(rnd() * 60));
          check('action ' + i);
        }
        await E.setMode('present');
        const ok = await E.settled(15000);
        check('fin');
        const visible = Array.from(document.querySelectorAll('.slide')).filter(e => getComputedStyle(e).visibility === 'visible').map(e => e.dataset.id);
        return { bad: bad.slice(0, 5), settled: ok, visible, current: E.state().id, overlays: document.querySelectorAll('.tr-wipe, .tr-pour').length, moving: E.state().moving, active: document.querySelectorAll('.slide.is-active').length, errors: E.errors.length };
      });
      eq(name + ' : aucune incohérence d’état pendant 300 actions aléatoires', r.bad, []);
      check(name + ' : retour au calme (settled)', r.settled && !r.moving, r);
      eq(name + ' : une seule slide visible, la courante, sans overlay de transition', [r.visible, r.overlays, r.active], [[r.current], 0, 1]);
      noLogs(name + ' : aucune erreur console pendant la marche aléatoire', logs);
      await ctx.close();
    }
  });

  /* ── 13b. Deck réel : parcours complet ───────────────────────────────────────────────────────────────── */
  await suite('Deck réel : parcours complet, transitions comprises', async () => {
    const { page, ctx, logs } = await open(browser, DECK + '?speed=10');
    const total = (await state(page)).total;
    const fwd = await page.evaluate(async () => { const seen = []; for (let i = 0; i < 200; i++) { const ok = await ATAY.engine.next(); await ATAY.engine.settled(); if (!ok) break; seen.push(document.body.dataset.state); } return seen; });
    check('parcours avant : ' + total + ' slides atteintes (étapes comprises)', fwd.length >= total - 1, fwd.length);
    const back = await page.evaluate(async () => { const seen = []; for (let i = 0; i < 200; i++) { const ok = await ATAY.engine.prev(); await ATAY.engine.settled(); if (!ok) break; seen.push(document.body.dataset.state); } return seen; });
    eq('parcours arrière : même nombre d\u2019états, terminé sur la 1re slide', [back.length === fwd.length, back[back.length - 1]], [true, 'title:0']);
    check('toujours une seule slide visible et aucune overlay de transition', await page.evaluate(() => Array.from(document.querySelectorAll('.slide')).filter(e => getComputedStyle(e).visibility === 'visible').length === 1 && !document.querySelector('.tr-wipe, .tr-pour')));
    check('version courte : parcours complet sans erreur', await page.evaluate(async () => { await ATAY.engine.setVersion('courte'); await ATAY.engine.go(1, 0, { animate: false }); let n = 0; for (let i = 0; i < 200; i++) { const ok = await ATAY.engine.next(); await ATAY.engine.settled(); if (!ok) break; n++; } return n > 10; }));
    noLogs('deck réel : aucune erreur console ni 404 pendant le parcours', logs);
    await ctx.close();
    const p = await open(browser, DECK + '?print');
    check('deck réel en ?print : toutes les slides construites, aucune erreur', await p.page.evaluate(() => document.querySelectorAll('.slide').length === ATAY.engine.flow().length) && p.logs.length === 0, p.logs);
    await p.ctx.close();
  });

  /* ── 13c. Briques : kit, anim, charts, icônes ────────────────────────────────────────────────────────── */
  await suite('Briques : formats (kit) et graphiques (charts)', async () => {
    const { page, ctx, logs } = await open(browser, DEMO + '?test');
    const r = await page.evaluate(() => {
      const k = ATAY.kit, c = ATAY.charts;
      return {
        fr: [k.fr(12345.6, 1), k.fr(-3.2, 1), k.fr(0.125, 2), k.fr(18.5), k.fr(19.5), k.fr(2.5), k.fr(3.5), k.fr(NaN), k.fr(null), k.fr(-0.001, 2), k.fr(1234567), k.fr(0, 1), k.fr('12.5', 0)],
        pct: [k.pct(40), k.pct(12.34, 1)],
        signed: [k.signed(40), k.signed(-15), k.signed(0), k.signed(3.2, 1, ''), k.signed(0.04, 1)],
        val: k.val(11579, 0, 't'),
        time: [k.mmss(125), k.mmss(3725), k.seconds('1 min 10 s'), k.seconds('0:45'), k.seconds('2 min'), k.seconds(30), k.seconds('45 s'), k.seconds('abc')],
        txt: [k.esc('<a href="x">&\''), k.humanize('the-cafe'), k.clamp(5, 0, 3), k.lerp(0, 10, .25)],
        flags: [k.flag('test'), k.flag('absent'), k.param('absent', 'défaut')],
        fmt: [c.fmt(',.0f')(24000), c.fmt('+.0%')(0.4), c.fmt(',.1f')(-1234.56)],
        asset: /\/assets\/img\/leaf\.webp$/.test(k.asset('img/leaf.webp'))
      };
    });
    const N = ' ', B = ' ', M = '−';
    eq('kit.fr : milliers U+202F, virgule, moins typographique, arrondi « Python », non fini', r.fr, ['12' + N + '345,6', M + '3,2', '0,12', '18', '20', '2', '4', '–', '–', '0,00', '1' + N + '234' + N + '567', '0,0', '12']);
    eq('kit.pct', r.pct, ['40' + B + '%', '12,3' + B + '%']);
    eq('kit.signed', r.signed, ['+40' + B + '%', M + '15' + B + '%', '0' + B + '%', '+3,2', '0,0' + B + '%']);
    eq('kit.val', r.val, '11' + N + '579' + B + 't');
    eq('kit.mmss / kit.seconds', r.time, ['2:05', '1:02:05', 70, 45, 120, 30, 45, 0]);
    eq('kit.esc / humanize / clamp / lerp', r.txt, ['&lt;a href=&quot;x&quot;&gt;&amp;&#39;', 'The cafe', 3, 2.5]);
    eq('kit.flag / param', r.flags, [true, false, 'défaut']);
    eq('charts.fmt : format D3 français', r.fmt, ['24' + N + '000', '+40' + B + '%', M + '1' + N + '234,6']);
    check('kit.asset : URL absolue depuis la racine du projet', r.asset);
    const g = await page.evaluate(() => {
      const host = document.createElement('div'); document.body.appendChild(host);
      const d3 = window.d3, charts = ATAY.charts;
      const c = charts.svg(host, { w: 800, h: 400, margin: { top: 10, right: 20, bottom: 40, left: 60 }, label: 'Test' });
      const x = d3.scaleLinear().domain([2015, 2025]).range([0, c.iw]), y = d3.scaleLinear().domain([0, 10]).range([c.ih, 0]);
      charts.axisX(c, x, { tickValues: [2015, 2020, 2025], format: String }); charts.axisY(c, y, { ticks: 5, grid: true });
      const a = charts.hatch(c.defs, 'brique-hatch', '#000'), b = charts.hatch(c.defs, 'brique-hatch', '#000');
      const lab = charts.label(c.g, { x: 10, y: 10, text: ['Ligne 1', 'Ligne 2'], sub: 'sous', strong: true });
      const sizes = Array.from(host.querySelectorAll('.axis text')).map(t => parseFloat(t.getAttribute('font-size')));
      const out = { iw: c.iw, ih: c.ih, role: host.querySelector('svg').getAttribute('role'), label: host.querySelector('svg').getAttribute('aria-label'), hatch: [a, b], patterns: host.querySelectorAll('pattern#brique-hatch').length, minTick: Math.min(...sizes), tspans: lab.selectAll('tspan').size(), grid: host.querySelectorAll('.grid line').length };
      host.remove();
      return out;
    });
    eq('charts.svg : zone intérieure', [g.iw, g.ih], [720, 350]);
    eq('charts.svg : accessibilité (role=img + aria-label)', [g.role, g.label], ['img', 'Test']);
    eq('charts.hatch : url + pas de doublon de motif', [g.hatch, g.patterns], [['url(#brique-hatch)', 'url(#brique-hatch)'], 1]);
    check('charts.axis : graduations ≥ 22 px, grille tracée', g.minTick >= 22 && g.grid >= 3, g);
    eq('charts.label : lignes + sous-titre', g.tspans, 3);
    check('icônes : toutes les icônes utilisées par quiz.js existent', await page.evaluate(() => ['leaf', 'check', 'info'].every(n => /^<svg/.test(ATAY.icons[n])) && /width="28px"/.test(ATAY.icons.html('leaf', { size: 28 })) && ATAY.icons.html('nexiste-pas') === ''));
    noLogs('briques : aucune erreur console (hors avertissement attendu de charts.svg sans label)', logs.filter(l => !/charts\.svg/.test(l)));
    await ctx.close();
  });

  await suite('Briques : animations (anim) en mode normal', async () => {
    const { page, ctx, logs } = await open(browser, DEMO);
    const r = await page.evaluate(async () => {
      await ATAY.engine.settled();                       // les compteurs de la slide d'accueil tournent encore : attendre le calme
      const A = ATAY.anim, out = {};
      const host = document.createElement('div'); host.className = 'slide is-active'; host.style.cssText = 'position:fixed;left:0;top:0;width:800px;height:400px;z-index:5;background:#fff';
      host.innerHTML = '<svg id="brq" width="600" height="200"><path id="brq-p" d="M10 100 L 410 100" stroke="#000" stroke-width="6" fill="none"/><rect class="brq-b" x="10" y="20" width="40" height="100"/><rect class="brq-b" x="70" y="40" width="40" height="80"/><circle class="brq-c" cx="300" cy="50" r="12"/></svg><span id="brq-n">0</span><div id="brq-s" style="position:relative;width:100px;height:100px"></div>';
      document.body.appendChild(host);
      // count : valeur finale au format français, busy() revient à 0
      const n = host.querySelector('#brq-n'); const h = A.count(n, 12345.6, { decimals: 1, suffix: ' kg', dur: 250 });
      out.busyDuring = A.busy(); await h.done; out.count = n.textContent; out.busyAfter = A.busy();
      // tween annulable
      const t = A.tween(() => {}, 5000); out.tweenBusy = A.busy(); t.cancel(); out.tweenBusyAfterCancel = A.busy();
      let calls = 0; const t2 = A.tween(v => { calls++; out.last = v; }, 200); await t2.done; out.tweenEnd = out.last;
      // after : se déclenche / s'annule
      let fired = 0; A.after(30, () => fired++); const c2 = A.after(30, () => fired += 10); c2(); await new Promise(r => setTimeout(r, 120)); out.after = fired;
      // draw : caché → final
      const p = host.querySelector('#brq-p'); const L = p.getTotalLength();
      const hd = A.draw(p, { paused: true }); out.drawHidden = parseFloat(getComputedStyle(p).strokeDashoffset) > L * 0.99; hd.final(); out.drawFinal = getComputedStyle(p).strokeDashoffset;
      hd.reset(); out.drawReset = parseFloat(getComputedStyle(p).strokeDashoffset) > L * 0.99; hd.play(); await hd.done; out.drawPlayed = getComputedStyle(p).strokeDashoffset;
      hd.reverse(); await hd.done; out.drawReversed = parseFloat(getComputedStyle(p).strokeDashoffset) > L * 0.99;
      hd.final();
      // grow : colonnes à l'échelle 0 puis finales
      const bars = Array.from(host.querySelectorAll('.brq-b')); const hg = A.grow(bars, { paused: true });
      out.growHidden = bars.map(b => Math.round(b.getBoundingClientRect().height)); hg.final(); out.growFinal = bars.map(b => Math.round(b.getBoundingClientRect().height));
      hg.reset(); hg.play(); await hg.done; out.growPlayed = bars.map(b => Math.round(b.getBoundingClientRect().height));
      // pop
      const dot = host.querySelector('.brq-c'); const hp = A.pop(dot, { paused: true }); out.popHidden = Math.round(dot.getBoundingClientRect().width); hp.final(); out.popFinal = Math.round(dot.getBoundingClientRect().width);
      // stagger
      const els = [document.createElement('i'), document.createElement('i'), document.createElement('i')]; A.stagger(els, { each: 100, start: 50, anim: 'rise' }); out.stagger = els.map(e => e.dataset.delay + ':' + e.dataset.anim);
      // confetti et vapeur : se créent puis se nettoient
      const cf = A.confetti(host, { count: 10 }); out.confetti = [host.querySelectorAll('.atay-leaf').length, !!host.querySelector('.atay-confetti')]; cf.cancel(); out.confettiAfter = host.querySelectorAll('.atay-confetti').length;
      const sh = host.querySelector('#brq-s'); const st = A.steam(sh, { count: 3 }); out.steam = sh.querySelectorAll('.atay-wisp').length; st.stop(); out.steamAfter = sh.querySelectorAll('.atay-steam').length;
      host.remove();
      return out;
    });
    check('count : valeur finale française, busy() > 0 pendant, 0 après', r.count === '12 345,6 kg' && r.busyDuring >= 1 && r.busyAfter === 0, r);
    check('tween : busy() suit, cancel() libère, la dernière valeur est 1', r.tweenBusy >= 1 && r.tweenBusyAfterCancel === 0 && r.tweenEnd === 1, r);
    eq('after : se déclenche, et ne se déclenche pas une fois annulé', r.after, 1);
    check('draw : caché → final → caché (reset) → joué → retiré (reverse)', r.drawHidden && /^0(px)?$/.test(r.drawFinal) && r.drawReset && /^0(px)?$/.test(r.drawPlayed) && r.drawReversed, r);
    check('grow : barres à 0, puis hauteur finale (jouée ou immédiate)', r.growHidden.every(h => h === 0) && r.growFinal.every(h => h > 70) && JSON.stringify(r.growPlayed) === JSON.stringify(r.growFinal), r);
    check('pop : point caché puis taille finale', r.popHidden < 24 && r.popFinal === 24, r);
    eq('stagger : data-delay en cascade + data-anim', r.stagger, ['50:rise', '150:rise', '250:rise']);
    check('confetti : feuilles créées, calque retiré à cancel()', r.confetti[0] === 10 && r.confetti[1] && r.confettiAfter === 0, r);
    check('steam : volutes créées, calque retiré à stop()', r.steam === 3 && r.steamAfter === 0, r);
    noLogs('anim : aucune erreur console', logs);
    await ctx.close();
  });

  /* ── 14. Impression ──────────────────────────────────────────────────────────────────────────────────── */
  await suite('?print : toutes les slides en état final', async () => {
    const { page, ctx, logs } = await open(browser, DEMO + '?print');
    const r = await page.evaluate(() => ({
      cls: document.documentElement.classList.contains('is-print'), n: document.querySelectorAll('.slide').length,
      chartFinal: document.querySelectorAll('#slide-demo-chart rect.bar').length === 11 && getComputedStyle(document.querySelector('#slide-demo-chart .panel')).opacity === '1',
      step: ATAY.engine.get('demo-chart').step
    }));
    check('html.is-print, 9 slides construites', r.cls && r.n === 9, r);
    check('slide à étapes en état final (étape max)', r.chartFinal && r.step === 2, r);
    check('toutes visibles (empilées)', await page.evaluate(() => Array.from(document.querySelectorAll('.slide')).every(e => getComputedStyle(e).visibility === 'visible')));
    await page.emulateMedia({ media: 'print' });
    const pdf = await page.pdf({ width: '1920px', height: '1080px', printBackground: true, preferCSSPageSize: true });
    eq('export PDF : une page 1920×1080 par slide (9 pages)', (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length, 9);
    noLogs('print : aucune erreur console', logs);
    await ctx.close();
  });

  await browser.close();
  console.log('\n' + (failures ? 'ÉCHEC : ' : 'SUCCÈS : ') + passes + ' vérifications réussies, ' + failures + ' échec(s).');
  process.exit(failures ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
