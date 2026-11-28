#!/usr/bin/env node
/* Vérification de la slide « conclusion » (« Boire l'atay, c'est importer le cours mondial du sucre », HARVEST R4) — node tools/qa/specs/conclusion.check.js
   Relit le DOM (?test, 1920×1080) : titre exact, « Message clé » (mot à mot, 1 mot = 1 élément animé, cadence), trois pistes, cinq limites (leurs mots
   reconstituent la phrase d'origine), tous textes comparés AUSSI au fichier src/05_presentation.py (texte d'origine) ; état à chaque étape
   (0 : carte + message ; 1 : + pistes ; 2 : + limites) ; survol / focus d'une piste ou d'une limite (elle s'agrandit, les autres s'estompent) ;
   touches de navigation inchangées (flèches, Entrée, Espace, même avec le focus sur une piste) ; navigation HARVEST ; version courte ; tailles de
   texte ≥ 22 px ; aller-retour d'étapes ANIMÉ comparé pixel à pixel ; message révélé progressivement ; ?print ; mouvement réduit ;
   1280×720 et 2560×1440 ; console propre. Code de sortie ≠ 0 si un test échoue. */
const L = require('./_cloture-lib');
const { deck, fs, path, norm, near } = L;
const t = L.tester();
const R = '#slide-conclusion';

/* ── Textes attendus (slide d'origine, src/05_presentation.py § 18), recoupés avec le fichier source ──────────────────── */
const TITLE = "Boire l'atay, c'est importer le cours mondial du sucre";
const MESSAGE = "Notre consommation de thé et de sucre est stable par habitant, mais sa facture a presque doublé depuis 2020 sous l'effet des prix, dépend de deux fournisseurs lointains et pèse désormais plus que le blé.";
const PISTES_LABEL = 'Pistes (propositions, hors données)';
const PISTES = ['Fiabiliser la valorisation douanière en exploitant les données miroirs.', 'Suivre le risque prix du sucre (stocks, contrats, diversification).', "Sensibiliser à la quantité de sucre dans l'atay, sans toucher au rituel."];
const LIMITES = "Importations ≠ ingestion ; valeurs douanières incertaines ; pas de données d'enquête ménages ouvertes (EPCV) ; 2025 provisoire ; corrélations sans causalité.";
const NWORDS = MESSAGE.split(/\s+/).length;
const CHIPS = ['Importations ≠ ingestion', 'Valeurs douanières incertaines', "Pas de données d'enquête ménages ouvertes (EPCV)", '2025 provisoire', 'Corrélations sans causalité'];

function snapshot(page) {
  return page.evaluate(sel => {
    const root = document.querySelector(sel), op = e => parseFloat(getComputedStyle(e).opacity);
    const shown = e => !!e && e.classList.contains('is-in') && op(e) > 0.99;
    const box = e => { const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height, r: b.right, b: b.bottom }; };
    const fs = e => parseFloat(getComputedStyle(e).fontSize);
    const words = Array.from(root.querySelectorAll('.cl-w'));
    const card = root.querySelector('.h-card'), pc = root.querySelector('.cl-card--pistes'), lc = root.querySelector('.cl-card--limites');
    const items = Array.from(root.querySelectorAll('.cl-item')), chips = Array.from(root.querySelectorAll('.cl-chip'));
    return {
      title: root.querySelector('h1').textContent, titleFont: fs(root.querySelector('h1')), titleShown: root.querySelector('h1').querySelectorAll('.h-w').length,
      kicker: root.querySelector('.cl-kicker').textContent, kickerFont: fs(root.querySelector('.cl-kicker')),
      message: root.querySelector('.cl-message').textContent, messageFont: fs(root.querySelector('.cl-message')),
      words: words.length, wordDelays: words.map(w => parseFloat(w.dataset.delay)), wordsShown: words.filter(shown).length,
      cardShown: shown(card), cardBox: box(card),
      pHead: pc.querySelector('.cl-head').textContent, lHead: lc.querySelector('.cl-head').textContent, headFont: fs(pc.querySelector('.cl-head small')),
      pistes: items.map(e => e.textContent), itemFont: fs(items[0]), items: items.map(e => ({ shown: shown(e), tab: e.tabIndex })),
      chips: chips.map(e => e.textContent), chipFont: fs(chips[0]), chipsShown: chips.map(shown),
      pCard: { shown: shown(pc), box: box(pc) }, lCard: { shown: shown(lc), box: box(lc) },
      nav: Array.from(root.querySelectorAll('.hv-nav-link')).map(e => ({ go: e.dataset.go, cur: e.classList.contains('is-current') })), navLight: !!root.querySelector('.hv-nav--light'),
      bgImg: (root.querySelector('.h-bg img') || {}).src || '', veil: !!root.querySelector('.h-veil'), leaf: !!root.querySelector('.cl-leaf'),
      sideBox: box(root.querySelector('.cl-side'))
    };
  }, R);
}

async function main() {
  const T0 = Date.now(); const lap = n => console.log(`   (${n} : ${((Date.now() - T0) / 1000).toFixed(0)} s)`);
  // le script d'origine découpe ses phrases en plusieurs littéraux (« "…" \n "…" ») : on les recolle avant de chercher
  const src = fs.readFileSync(path.join(L.ROOT, 'src', '05_presentation.py'), 'utf8').replace(/"\s*\n\s*"/g, '');
  t.ok([TITLE, MESSAGE, PISTES_LABEL, ...PISTES.map(p => '• ' + p), LIMITES].every(s => src.includes(s)), 'textes attendus = textes du script d\'origine src/05_presentation.py (titre, message clé, pistes, limites)');

  /* ═══ A. contenu fidèle, étape par étape ═══════════════════════════════════════════════════════════════════════ */
  lap('avant A.'); console.log('A. contenu et étapes');
  const { browser, page } = await deck.open({ query: 'test=1' });
  await page.addStyleTag({ content: '#chrome { display: none !important; }' });
  const def = await page.evaluate(() => { const d = ATAY.engine.get('conclusion').def; return { steps: d.steps, title: d.title }; });
  t.ok(def.steps === 2 && def.title === TITLE, '2 étapes, titre déclaré exact', def);
  const S = {};
  for (const s of [0, 1, 2]) { await deck.go(page, 'conclusion', s); S[s] = await snapshot(page); }
  for (const s of [0, 1, 2]) {
    const o = S[s];
    t.ok(norm(o.title) === TITLE, `titre exact (étape ${s})`, o.title);
    t.ok(norm(o.kicker) === 'Message clé' && norm(o.message) === MESSAGE, `« Message clé » et message exacts (étape ${s})`, o.message);
    t.ok(o.words === MESSAGE.split(/\s+/).length, `message : 1 élément par mot (${o.words} mots) (étape ${s})`);
    t.ok(o.wordDelays.every((d, i) => i === 0 || d > o.wordDelays[i - 1]) && o.wordDelays[1] - o.wordDelays[0] <= 60 && o.wordDelays[o.words - 1] - o.wordDelays[0] <= 2000, `message : révélation mot à mot en cascade (≤ 2 s) (étape ${s})`, o.wordDelays.slice(0, 4));
    t.ok(norm(o.pHead) === PISTES_LABEL && norm(o.lHead) === 'Limites', `intitulés « ${PISTES_LABEL} » et « Limites » exacts (étape ${s})`, [o.pHead, o.lHead]);
    t.ok(o.pistes.length === 3 && o.pistes.every((p, i) => norm(p) === norm(PISTES[i])), `trois pistes exactes (étape ${s})`, o.pistes);
    t.ok(o.chips.length === 5 && o.chips.every((c, i) => norm(c) === norm(CHIPS[i])), `cinq limites exactes (étape ${s})`, o.chips);
    t.ok(o.chips.map((c, i) => (i ? c[0].toLowerCase() + c.slice(1) : c)).join(' ; ') + '.' === LIMITES, `les cinq limites reconstituent la phrase d'origine (étape ${s})`);
    t.ok(o.nav.length === 3 && o.nav.every((n, i) => n.go === `verre-${i + 1}` && !n.cur) && o.navLight, `navigation HARVEST blanche : 3 liens verre-N, aucun courant (étape ${s})`, o.nav);
    t.ok(/hist-diffusion\.jpg$/.test(o.bgImg) && o.veil && o.leaf, `photo plein cadre, voile olive, feuille (étape ${s})`, o.bgImg);
    t.ok(o.titleFont >= 60 && o.messageFont >= 28 && o.itemFont >= 24 && o.chipFont >= 22 && o.kickerFont >= 22 && o.headFont >= 22, `tailles de texte (titre ≥ 60, message ≥ 28, pistes ≥ 24, limites et intitulés ≥ 22) (étape ${s})`, [o.titleFont, o.messageFont, o.itemFont, o.chipFont, o.kickerFont, o.headFont]);
    t.ok(o.cardBox.x >= 0 && o.cardBox.r <= 1920 && o.cardBox.y >= 0 && o.cardBox.b <= 1080 && o.sideBox.r < o.cardBox.x && o.sideBox.x >= 0, `cartes dans la scène, colonne de gauche à gauche de la carte vert profond (étape ${s})`, [o.sideBox, o.cardBox]);
    t.ok(o.pCard.box.b < o.lCard.box.y, `carte « Pistes » au-dessus de « Limites » sans chevauchement (étape ${s})`, [o.pCard.box.b, o.lCard.box.y]);
    // visibilité par étape : carte vert profond et message dès l'étape 0 ; pistes dès 1 ; limites dès 2
    t.ok(o.cardShown && o.wordsShown === NWORDS, `carte vert profond et message complet visibles (étape ${s})`, o.wordsShown);
    t.ok(o.pCard.shown === (s >= 1) && o.items.every(i => i.shown === (s >= 1)), `pistes ${s >= 1 ? 'visibles' : 'cachées'} (étape ${s})`, o.items);
    t.ok(o.lCard.shown === (s >= 2) && o.chipsShown.every(v => v === (s >= 2)), `limites ${s >= 2 ? 'visibles' : 'cachées'} (étape ${s})`, o.chipsShown);
  }
  t.ok(S[0].items.every(i => i.tab === 0), 'pistes focalisables au clavier (tabindex 0)');

  /* ═══ B. interactions ═══════════════════════════════════════════════════════════════════════════════════════════ */
  lap('avant B.'); console.log('B. interactions');
  await deck.go(page, 'conclusion', 2); await page.mouse.move(5, 5);
  const css = (sel, prop) => page.evaluate(([s, p]) => getComputedStyle(document.querySelector(s))[p], [R + ' ' + sel, prop]);
  const center = sel => page.evaluate(s => { const b = document.querySelector(s).getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, R + ' ' + sel);
  t.ok(await css('.cl-item:nth-child(2)', 'scale') === 'none' || parseFloat(await css('.cl-item:nth-child(2)', 'scale')) === 1, 'au repos : aucune piste agrandie');
  for (const i of [1, 2, 3]) {
    const before = await page.evaluate(([s, i]) => { const e = document.querySelector(s + ' .cl-item:nth-child(' + i + ')'), b = e.getBoundingClientRect(); return { w: b.width, h: b.height }; }, [R, i]);
    const c = await center(`.cl-item:nth-child(${i})`); await page.mouse.move(c.x, c.y); await page.waitForTimeout(120);
    const st = await page.evaluate(([s, i]) => {
      const all = Array.from(document.querySelectorAll(s + ' .cl-item')), e = all[i - 1], b = e.getBoundingClientRect(), cb = e.closest('.cl-card').getBoundingClientRect();
      return { scale: parseFloat(getComputedStyle(e).scale), w: b.width, h: b.height, others: all.filter(x => x !== e).map(x => parseFloat(getComputedStyle(x).opacity)), inCard: b.left >= cb.left && b.right <= cb.right && b.top >= cb.top && b.bottom <= cb.bottom };
    }, [R, i]);
    t.ok(near(st.scale, 1.045, 0.001) && st.w > before.w * 1.04 && st.h > before.h * 1.04, `survol de la piste ${i} : elle s'agrandit (×1,045)`, [st.scale, before.w, st.w]);
    t.ok(st.others.every(o => near(o, 0.62, 0.02)), `survol de la piste ${i} : les deux autres s'estompent`, st.others);
    t.ok(st.inCard, `survol de la piste ${i} : agrandie, elle reste dans sa carte`);
  }
  await page.mouse.move(5, 5); await page.waitForTimeout(120);
  t.ok(await page.evaluate(s => Array.from(document.querySelectorAll(s + ' .cl-item')).every(e => parseFloat(getComputedStyle(e).scale) === 1 && parseFloat(getComputedStyle(e).opacity) === 1), R), 'souris partie : toutes les pistes reviennent à leur taille');
  for (let i = 1; i <= 5; i++) {
    const c = await center(`.cl-chip:nth-child(${i})`); await page.mouse.move(c.x, c.y); await page.waitForTimeout(120);
    const st = await page.evaluate(([s, i]) => { const all = Array.from(document.querySelectorAll(s + ' .cl-chip')), e = all[i - 1], b = e.getBoundingClientRect(), cb = e.closest('.cl-card').getBoundingClientRect(); return { scale: parseFloat(getComputedStyle(e).scale), others: all.filter(x => x !== e).map(x => parseFloat(getComputedStyle(x).opacity)), inCard: b.left >= cb.left && b.right <= cb.right && b.top >= cb.top && b.bottom <= cb.bottom }; }, [R, i]);
    t.ok(near(st.scale, 1.09, 0.001) && st.others.every(o => near(o, 0.62, 0.02)) && st.inCard, `survol de la limite ${i} : elle s'agrandit (×1,09), les autres s'estompent, reste dans la carte`, st);
  }
  await page.mouse.move(5, 5);
  // focus clavier = même effet
  await page.focus(`${R} .cl-item:nth-child(3)`); await page.waitForTimeout(120);
  t.ok(near(parseFloat(await css('.cl-item:nth-child(3)', 'scale')), 1.045, 0.001), 'focus clavier d\'une piste : elle s\'agrandit aussi');
  // touches inchangées, focus sur une piste
  for (const [key, expect] of [['ArrowRight', ['conclusion', 2]], ['Enter', ['conclusion', 2]], ['Space', ['conclusion', 2]], ['ArrowLeft', ['conclusion', 0]]]) {
    await deck.go(page, 'conclusion', 1); await page.focus(`${R} .cl-item`); await page.keyboard.press(key); await page.waitForTimeout(300);
    const st = await deck.state(page);
    t.ok(st.id === expect[0] && st.step === expect[1], `touche ${key} avec le focus sur une piste : navigation inchangée (→ ${expect.join(':')})`, [st.id, st.step]);
  }
  await deck.go(page, 'conclusion', 2); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(500);
  t.ok((await deck.state(page)).id === 'sources', 'flèche → à l\'étape finale : slide suivante (sources)', (await deck.state(page)).id);
  // navigation HARVEST
  for (const n of [1, 2, 3]) {
    await deck.go(page, 'conclusion', 2); await page.mouse.move(5, 5);
    const c = await center(`.hv-nav-link[data-go="verre-${n}"]`); await page.mouse.click(c.x, c.y); await page.waitForTimeout(500);
    t.ok((await deck.state(page)).id === `verre-${n}`, `nav « ${n === 1 ? '1er' : n + 'e'} verre » → verre-${n}`);
  }
  const errsA = deck.errors(page).slice();
  await browser.close();

  /* ═══ C. version courte ══════════════════════════════════════════════════════════════════════════════════════════ */
  lap('avant C.'); console.log('C. version courte');
  {
    const o = await deck.open({ query: 'test=1&version=courte' });
    const ids = await o.page.evaluate(() => ATAY.engine.flow().map(s => s.id));
    await deck.go(o.page, 'conclusion', 2);
    const gos = await o.page.evaluate(sel => Array.from(document.querySelectorAll(sel + ' [data-go]')).map(e => e.dataset.go), R);
    t.ok(ids.includes('conclusion') && gos.every(g => ids.includes(g)), 'version courte : conclusion présente, aucun data-go vers une slide absente', gos.filter(g => !ids.includes(g)));
    errsA.push(...deck.errors(o.page)); await o.browser.close();
  }

  /* ═══ D. aller-retour d'étapes ANIMÉ ════════════════════════════════════════════════════════════════════════════ */
  lap('avant D.'); console.log('D. aller-retour animé 0→1→2→1→0→2→0');
  errsA.push(...await L.roundTrip(t, { id: 'conclusion', steps: 2, clip: { x: 0, y: 0, width: 1920, height: 1080 }, noise: 0.0005, hide: `${R} .h-leaf { visibility: hidden !important; }` }));

  /* ═══ E. entrée : le message clé se révèle mot à mot (speed 1) ══════════════════════════════════════════════════ */
  lap('avant E.'); console.log('E. message clé mot à mot');
  {
    const o = await deck.open({ query: 'speed=1' });
    await deck.go(o.page, 'title', 0);
    await o.page.addStyleTag({ content: '#chrome { display: none !important; }' });
    await o.page.evaluate(() => ATAY.engine.go('conclusion', 0, { animate: true, transition: 'none', quiz: false }));
    const samples = [], t0 = Date.now();
    while (Date.now() - t0 < 5200) {
      samples.push(await o.page.evaluate(sel => ({
        words: Array.from(document.querySelectorAll(sel + ' .cl-w')).filter(w => parseFloat(getComputedStyle(w).opacity) > 0.5).length,
        card: parseFloat(getComputedStyle(document.querySelector(sel + ' .h-card')).opacity), titleW: Array.from(document.querySelectorAll(sel + ' h1 .h-w')).filter(w => parseFloat(getComputedStyle(w).opacity) > 0.5).length
      }), R));
      await o.page.waitForTimeout(100);
    }
    const w = samples.map(s => s.words), mono = a => a.every((v, i) => i === 0 || v >= a[i - 1]);
    t.ok(w[0] === 0 && w[w.length - 1] === NWORDS && mono(w) && new Set(w).size > 12, 'message : 0 mot au départ, tous à la fin, révélés progressivement (≥ 13 états intermédiaires)', [w[0], w[w.length - 1], new Set(w).size]);
    const tw = samples.map(s => s.titleW);
    t.ok(tw[0] === 0 && tw[tw.length - 1] === 9 && mono(tw), 'titre : 9 mots révélés un à un', [tw[0], tw[tw.length - 1]]);
    const firstWord = samples.findIndex(s => s.words > 0), cardUp = samples.findIndex(s => s.card > 0.9), firstTitle = samples.findIndex(s => s.titleW > 0);
    t.ok(cardUp >= 0 && firstTitle >= cardUp - 3 && firstWord > firstTitle, 'ordre de lecture : carte → titre → message', [cardUp, firstTitle, firstWord]);
    // fuites : aucune animation rAF résiduelle
    await deck.settle(o.page, 8000);
    t.ok((await o.page.evaluate(() => ATAY.anim.busy())) === 0, 'aucune animation rAF résiduelle au repos');
    errsA.push(...deck.errors(o.page)); await o.browser.close();
  }

  /* ═══ F. enchaînement réel synthese → conclusion → sources (transitions) ══════════════════════════════════════════ */
  lap('avant F.'); console.log('F. enchaînement avec transitions');
  {
    const o = await deck.open({ query: 'speed=4' });
    await o.page.addStyleTag({ content: '#chrome { display: none !important; }' });
    await o.page.evaluate(() => ATAY.engine.go('synthese', 3, { animate: false })); await deck.settle(o.page, 8000);
    await o.page.keyboard.press('ArrowRight'); await deck.settle(o.page, 15000);
    let st = await deck.state(o.page);
    t.ok(st.id === 'conclusion' && st.step === 0, 'synthese (étape 3) → flèche → conclusion (étape 0)', [st.id, st.step]);
    await o.page.keyboard.press('ArrowRight'); await o.page.keyboard.press('ArrowRight').catch(() => {}); await o.page.waitForTimeout(900); await deck.settle(o.page, 15000);
    st = await deck.state(o.page);
    t.ok(st.id === 'conclusion' && st.step === 2, 'deux flèches : étapes 1 puis 2 de la conclusion', [st.id, st.step]);
    await o.page.keyboard.press('ArrowLeft'); await o.page.waitForTimeout(900); await o.page.keyboard.press('ArrowLeft'); await o.page.waitForTimeout(900); await o.page.keyboard.press('ArrowLeft'); await deck.settle(o.page, 15000);
    st = await deck.state(o.page);
    t.ok(st.id === 'synthese' && st.step === 3, 'retour : conclusion 2 → 1 → 0 → synthese (dernier état, étape 3)', [st.id, st.step]);
    errsA.push(...deck.errors(o.page)); await o.browser.close();
  }

  /* ═══ G. ?print et prefers-reduced-motion ═══════════════════════════════════════════════════════════════════════ */
  lap('avant G.'); console.log('G. ?print et mouvement réduit');
  {
    const o = await deck.open({ query: 'print' });
    await o.page.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 15000 });
    const s = await snapshot(o.page);
    t.ok(s.cardShown && s.wordsShown === NWORDS && s.pCard.shown && s.lCard.shown && s.items.every(i => i.shown) && s.chipsShown.every(Boolean), '?print : carte, message, trois pistes et cinq limites visibles');
    errsA.push(...deck.errors(o.page)); await o.browser.close();
    const r = await deck.open({ query: '', reducedMotion: true });
    await r.page.addStyleTag({ content: '#chrome { display: none !important; }' });
    await r.page.evaluate(() => ATAY.engine.go('conclusion', 0, { animate: true })); await deck.settle(r.page, 8000);
    let q = await snapshot(r.page);
    t.ok(q.cardShown && q.wordsShown === NWORDS && !q.pCard.shown && !q.lCard.shown, 'reduced, étape 0 : carte et message posés d\'un coup, pistes et limites cachées');
    await r.page.evaluate(() => ATAY.engine.go('conclusion', 2, { animate: true })); await deck.settle(r.page, 8000);
    q = await snapshot(r.page);
    t.ok(q.pCard.shown && q.lCard.shown && q.items.every(i => i.shown) && q.chipsShown.every(Boolean), 'reduced, étape 2 : état final immédiat');
    const loops = await r.page.evaluate(sel => document.querySelector(sel).getAnimations({ subtree: true }).filter(a => a.iterations === Infinity).length, R);
    t.ok(loops === 0, 'reduced : aucune boucle ambiante', loops);
    errsA.push(...deck.errors(r.page)); await r.browser.close();
  }

  /* ═══ H. 1280×720 et 2560×1440 ══════════════════════════════════════════════════════════════════════════════════ */
  lap('avant H.'); console.log('H. échelles de fenêtre');
  const ref = await (async () => { const o = await deck.open({ query: 'test=1' }); await o.page.addStyleTag({ content: '#chrome { display: none !important; }' }); await deck.go(o.page, 'conclusion', 'last'); const img = await o.page.screenshot(); await o.browser.close(); return img; })();
  errsA.push(...await L.scales(t, 'conclusion', ref, `${R} h1, ${R} .cl-message, ${R} .cl-card, ${R} .cl-item, ${R} .cl-chip, ${R} .cl-head, ${R} .h-card, ${R} .hv-nav-link`));

  t.ok(errsA.length === 0, 'console propre (aucune erreur, aucun avertissement, aucun 404)', errsA.slice(0, 4));
  process.exit(t.done());
}
main().catch(e => { console.error(e); process.exit(1); });
