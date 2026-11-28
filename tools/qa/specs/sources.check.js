#!/usr/bin/env node
/* Vérifie la slide « sources » (clôture, recette HARVEST R2) : fidélité au tableau livrables/ATAY_sources.md, entrée animée, interactions, états.
   Usage : node tools/qa/specs/sources.check.js [--keep]   (--keep : conserve les captures dans tools/qa/out/sources/)  — code de sortie 1 si un test échoue.

   Ce qui est vérifié :
     1. fidélité     : titre, mention d'origine, 10 cartes / 16 lignes lues INDÉPENDAMMENT dans ATAY_sources.md (libellé, années, date de consultation),
                       liens réels (target=_blank, rel=noopener), textes ≥ 22 px, cartes dans le cadre sans chevauchement ;
     2. fiches       : pour chacun des 10 organismes, la fiche détaillée contient mot pour mot années, indicateurs, consultation / licence et tous les liens
                       (href) du tableau, sans défilement, dans le cadre ;
     3. état final   : tout visible, rien ne bouge, fiche fermée, aller-retour identique au pixel près ;
     4. entrée       : échantillonnage image par image — navigation, titre mot à mot, mention, pastilles, cadre qui se trace, cartes en cascade dans l'ordre
                       du tableau, soulignements qui se dessinent, bloc qui glisse ; rejouée à l'identique au retour ;
     5. interactions : survol, clic / Entrée = fiche qui se déplie (masque animé, focus sur « Fermer »), Échap / clic dehors / autre carte, filtre par date
                       (aperçu au survol et au focus, épinglage), navigation des verres ;
     6. robustesse   : mouvement réduit, ?print, 1280×720 et 2560×1440 (même mise en page), sortie propre (aucune animation ni fiche résiduelle), console propre. */
const L = require('./_clotureB-lib');
const { deck, runner, readSourcesMd, meanDiff, meanDiffScaled, outDir } = L;
const path = require('path');

const ID = 'sources';
const KEEP = process.argv.includes('--keep');
const MENTION = 'Toutes les données ont été consultées entre le 14 et le 22 novembre 2026.';
const NOTE = 'Scripts, données préparées et journal de nettoyage fournis avec la présentation.';

/* ── Attendu, calculé depuis le tableau markdown (pas depuis data/sources.js) ───────────────────────────────────── */
function expected() {
  const rows = readSourcesMd(), orgs = [];
  const DATE = /(\d{1,2})(?:[–-](\d{1,2}))?\/(\d{2})\/(\d{4})/, YEARS = /\d{4}(?:[–-]\d{4})?/;
  rows.forEach(r => {
    const [org, label] = [r.source.split(' — ')[0], r.source.split(' — ').slice(1).join(' — ')];
    let o = orgs.find(x => x.name === org);
    if (!o) { o = { name: org, rows: [] }; orgs.push(o); }
    const d = DATE.exec(r.consult), y = YEARS.exec(r.years);
    const d1 = d ? +d[1] : null, d2 = d ? (d[2] ? +d[2] : d1) : null;
    // liens : segments « ; », URL réelle (sans « … » final), « …/x » résolu par rapport au lien précédent
    const hrefs = []; let prev = null;
    r.lien.split(' ; ').forEach(seg => {
      const m = /https?:\/\/[^\s;]+/.exec(seg);
      if (m) { prev = m[0].replace(/…$/, ''); hrefs.push(prev); }
      else if (seg.startsWith('…/') && prev) hrefs.push(prev.replace(/\/[^/]*$/, '') + seg.slice(1));
    });
    o.rows.push({ label, meta: [y ? y[0] : '', d ? d[0] : ''].filter(Boolean).join(' · '), years: r.years, indicators: r.indicators, consult: r.consult, hrefs, days: d ? Array.from({ length: d2 - d1 + 1 }, (_, i) => d1 + i) : [] });
  });
  orgs.forEach(o => { o.firstHref = (o.rows.flatMap(r => r.hrefs)[0]) || null; o.days = [...new Set(o.rows.flatMap(r => r.days))]; });
  return orgs;
}

/* ── Fonctions exécutées dans la page ──────────────────────────────────────────────────────────────────────────── */
const MEASURE = () => {
  const root = document.querySelector('#slide-sources'), sc = ATAY.engine.scale || 1, st = document.querySelector('#stage').getBoundingClientRect();
  const norm = s => s.replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
  const box = el => { const b = el.getBoundingClientRect(); return { left: (b.left - st.left) / sc, top: (b.top - st.top) / sc, width: b.width / sc, height: b.height / sc }; };
  const cs = (el, p) => getComputedStyle(el)[p];
  const title = root.querySelector('.h-title'), intro = root.querySelector('.src-intro'), note = root.querySelector('.src-note'), grid = root.querySelector('.h-grid');
  return {
    title: { text: norm(title.textContent), font: cs(title, 'fontFamily'), size: parseFloat(cs(title, 'fontSize')), color: cs(title, 'color') },
    intro: norm(intro.textContent), note: norm(note.textContent), frame: box(grid), stageW: st.width,
    chips: Array.from(root.querySelectorAll('.src-chip')).map(c => ({ text: norm(c.textContent), pressed: c.getAttribute('aria-pressed'), label: c.getAttribute('aria-label') })),
    cards: Array.from(root.querySelectorAll('.src-card')).map(c => {
      const host = c.querySelector('.src-host');
      return {
        org: norm(c.querySelector('.src-org-name').textContent), rect: box(c), orgSize: parseFloat(cs(c.querySelector('.src-org-name'), 'fontSize')),
        rows: Array.from(c.querySelectorAll('.src-rows li')).map(li => ({
          label: norm(li.querySelector('.src-label').textContent), meta: li.querySelector('.src-meta') ? norm(li.querySelector('.src-meta').textContent) : '',
          sizes: Array.from(li.children).map(x => parseFloat(cs(x, 'fontSize')))
        })),
        host: host ? { href: host.getAttribute('href'), target: host.getAttribute('target'), rel: host.getAttribute('rel'), size: parseFloat(cs(host, 'fontSize')), text: norm(host.textContent) } : null,
        hit: { tag: c.querySelector('.src-hit').tagName, label: c.querySelector('.src-hit').getAttribute('aria-label'), expanded: c.querySelector('.src-hit').getAttribute('aria-expanded') }
      };
    }),
    anchors: Array.from(root.querySelectorAll('a[href]')).map(a => ({ href: a.getAttribute('href'), target: a.getAttribute('target'), rel: a.getAttribute('rel') })),
    sheetHidden: root.querySelector('.src-sheet').hidden
  };
};

const SHEET = () => {
  const root = document.querySelector('#slide-sources'), sc = ATAY.engine.scale || 1, st = document.querySelector('#stage').getBoundingClientRect();
  const sheet = root.querySelector('.src-sheet'), body = sheet.querySelector('.src-sheet-body'), fr = root.querySelector('.h-grid').getBoundingClientRect(), sr = sheet.getBoundingClientRect();
  const norm = s => s.replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
  return {
    hidden: sheet.hidden, title: norm(sheet.querySelector('.src-sheet-title').textContent), sub: norm(sheet.querySelector('.src-sheet-sub').textContent),
    sections: Array.from(sheet.querySelectorAll('.src-detail')).map(s => ({ label: norm(s.querySelector('.src-detail-label').textContent), text: norm(s.textContent), hrefs: Array.from(s.querySelectorAll('a[href]')).map(a => a.getAttribute('href')) })),
    anchors: Array.from(sheet.querySelectorAll('a[href]')).map(a => ({ target: a.getAttribute('target'), rel: a.getAttribute('rel') })),
    overflow: body.scrollHeight - body.clientHeight, inFrame: sr.left >= fr.left - 1 && sr.right <= fr.right + 1 && sr.top >= fr.top - 1 && sr.bottom <= fr.bottom + 1,
    dialog: sheet.getAttribute('role'), label: sheet.getAttribute('aria-label'), focus: document.activeElement && document.activeElement.className,
    size: parseFloat(getComputedStyle(body).fontSize)
  };
};

const FINAL_STATE = () => {
  const root = document.querySelector('#slide-sources');
  const animated = Array.from(root.querySelectorAll('[data-anim]'));
  const hidden = animated.filter(e => !e.classList.contains('is-in') || parseFloat(getComputedStyle(e).opacity) < 0.99).map(e => e.className.baseVal || e.className);
  const anims = root.getAnimations({ subtree: true });
  const rect = root.querySelector('.h-frame-rect');
  return {
    animated: animated.length, hidden,
    running: anims.filter(a => a.effect && a.effect.getComputedTiming().iterations !== Infinity && a.playState === 'running').length,
    infinite: anims.filter(a => a.effect && a.effect.getComputedTiming().iterations === Infinity).length,
    confetti: root.querySelectorAll('.atay-leaf').length, sheetHidden: root.querySelector('.src-sheet').hidden,
    hasFilter: root.querySelector('.src-cards').classList.contains('has-filter'),
    dash: parseFloat(getComputedStyle(rect).strokeDashoffset) || 0,
    ulDone: Array.from(root.querySelectorAll('.src-org-name')).every(u => { const m = getComputedStyle(u, '::after').transform; return m === 'none' || /^matrix\(1,/.test(m); })
  };
};

const SAMPLE_INTRO = async ([id]) => {
  ATAY.engine.build(id);
  const root = document.querySelector('#slide-' + id), samples = [];
  const cards = Array.from(root.querySelectorAll('.src-card')), words = Array.from(root.querySelectorAll('.h-title .h-w')), intro = root.querySelector('.src-intro');
  const rect = root.querySelector('.h-frame-rect'), chips = Array.from(root.querySelectorAll('.src-chip')), brand = root.querySelector('.hv-nav-brand'), block = root.querySelector('.src-block');
  const op = e => parseFloat(getComputedStyle(e).opacity);
  const tx = e => { const m = /(-?[\d.]+)px\s+(-?[\d.]+)px/.exec(getComputedStyle(e).translate); return m ? parseFloat(m[1]) : 0; };
  const sx = e => { const m = getComputedStyle(e.querySelector('.src-org-name'), '::after').transform; return !m || m === 'none' ? 1 : parseFloat(m.slice(7)); };
  const t0 = performance.now();
  const one = () => samples.push({
    t: performance.now() - t0, cards: cards.map(op), words: words.map(op), intro: op(intro), dash: parseFloat(getComputedStyle(rect).strokeDashoffset) || 0,
    chips: chips.map(op), brand: op(brand), blockX: tx(block), ul: cards.map(sx)
  });
  let stop = false;
  (function loop() { one(); if (!stop) requestAnimationFrame(loop); })();
  ATAY.engine.go(id, 0, { animate: true });
  await new Promise(r => setTimeout(r, 400));
  await ATAY.engine.settled(30000);
  await new Promise(r => setTimeout(r, 600));
  one(); stop = true;
  return samples;
};

function analyseIntro(all, speed) {
  const out = [];
  const i0 = all.findIndex(s => s.cards.every(o => o === 0) && s.words.every(o => o === 0));
  if (i0 < 0) return [['l’entrée a bien démarré (tout caché au début)', false, all.slice(0, 2)]];
  const S = all.slice(i0), last = S[S.length - 1];
  const first = f => { const s = S.find(f); return s ? s.t : Infinity; };
  const n = S[0].cards.length;
  const tCard = Array.from({ length: n }, (_, i) => first(s => s.cards[i] > 0.05));
  const tWord0 = first(s => s.words[0] > 0.05), tIntro = first(s => s.intro > 0.05), tChip0 = first(s => s.chips[0] > 0.05), tBrand = first(s => s.brand > 0.05);
  const tFrame = first(s => s.dash > 0 && s.dash < Math.max(...S.map(x => x.dash)) - 1);
  out.push(['navigation → titre → mention → pastilles → cartes : ordre de lecture', tBrand <= tWord0 + 50 && tWord0 < tIntro && tIntro < tChip0 + 50 && tChip0 < tCard[0], { tBrand, tWord0, tIntro, tChip0, tCard0: tCard[0] }]);
  out.push(['les ' + n + ' cartes entrent en cascade dans l’ordre du tableau (jamais ensemble)', tCard.every((t, i) => i === 0 || t >= tCard[i - 1]) && tCard[n - 1] - tCard[0] > 300 / speed * 0.5, { tCard: tCard.map(Math.round) }]);
  out.push(['cadre : le trait se dessine avant la 1re carte', Math.max(...S.map(x => x.dash)) > 1000 && last.dash === 0 && tFrame < tCard[0], { dashMax: Math.max(...S.map(x => x.dash)) }]);
  out.push(['aucune apparition sèche : la 1re carte passe par des opacités intermédiaires', S.some(s => s.cards[0] > 0.05 && s.cards[0] < 0.95)]);
  out.push(['titre : les mots entrent un par un', S.some(s => s.words.some(o => o > 0.05 && o < 0.95)) || S[0].words.length === 1]);
  out.push(['pastilles de date : cascade (la 3e après la 1re)', first(s => s.chips[2] > 0.05) > tChip0]);
  out.push(['bloc olive : glisse depuis son coin (décalage ≥ 150 px au départ, 0 à l’arrivée)', Math.max(...S.map(x => Math.abs(x.blockX))) >= 150 && last.blockX === 0]);
  const ulMid = S[0].ul.map((_, i) => S.some(s => s.ul[i] > 0.05 && s.ul[i] < 0.95)).filter(Boolean).length;
  out.push(['soulignements : se dessinent (valeurs intermédiaires pour ≥ 8 organismes sur ' + n + ')', ulMid >= 8, ulMid]);
  out.push(['soulignements : tous complets à la fin', last.ul.every(v => v > 0.999), last.ul]);
  out.push(['tout est visible à la fin', last.cards.every(o => o === 1) && last.words.every(o => o === 1) && last.intro === 1 && last.chips.every(o => o === 1)]);
  return out;
}

(async () => {
  const { test, near, section, summary } = runner(ID);
  const OUT = outDir(ID), png = n => path.join(OUT, `${ID}-${n}.png`);
  const allErrors = [];
  const EXP = expected();
  console.log('\n▶ ' + ID + ' (slide nouvelle, HARVEST R2)');

  /* ── 1. fidélité ───────────────────────────────────────────────────────────────────────────────────────────── */
  section('1. fidélité (?test, 1920×1080)');
  let { browser, page } = await deck.open({ query: 'test=1' });
  const fe = (await deck.flow(page)).find(s => s.id === ID);
  test('slide dans le flux : titre « Sources », 0 étape, section 4 (conclusion)', fe && fe.title === 'Sources' && fe.steps === 0 && fe.section === 4, fe);
  const def = await page.evaluate(() => { const f = ATAY.engine.flow().find(s => s.id === 'sources'); return { transition: f.transition, tier: f.tier, kind: f.kind }; });
  test('transition d’entrée « slide », tier core, kind content', def.transition === 'slide' && def.tier === 'core' && def.kind === 'content', def);
  await deck.go(page, ID, 0);
  const M = await page.evaluate(MEASURE);
  test('titre « Sources » en Vidaloka 104 px noir', M.title.text === 'Sources' && /Vidaloka/.test(M.title.font) && near(M.title.size, 104, 0.2) && M.title.color === 'rgb(0, 0, 0)', M.title);
  test('mention d’origine exacte : « ' + MENTION + ' »', M.intro === MENTION, M.intro);
  test('phrase suivante d’origine exacte', M.note === NOTE, M.note);
  test('3 pastilles de date : 14/11, 16/11, 22/11 (extrémités du tableau)', M.chips.map(c => c.text).join(',') === '14/11,16/11,22/11', M.chips);
  test(EXP.length + ' cartes (un organisme chacune), dans l’ordre du tableau', M.cards.length === 10 && M.cards.map(c => c.org).join('|') === EXP.map(o => o.name).join('|'), M.cards.map(c => c.org));
  const nRows = M.cards.reduce((n, c) => n + c.rows.length, 0);
  test('16 lignes de sources représentées (toutes celles du tableau)', nRows === 16, nRows);
  const badRows = [];
  M.cards.forEach((c, i) => EXP[i].rows.forEach((r, j) => { const g = c.rows[j]; if (!g || g.label !== r.label || g.meta !== r.meta) badRows.push([EXP[i].name, r.label, r.meta, g]); }));
  test('chaque ligne : libellé, années et date de consultation = tableau (lus dans ATAY_sources.md)', badRows.length === 0, badRows.slice(0, 2));
  const badHost = [];
  M.cards.forEach((c, i) => { const e = EXP[i]; if (e.firstHref) { if (!c.host || c.host.href !== e.firstHref || c.host.target !== '_blank' || !/noopener/.test(c.host.rel)) badHost.push([e.name, e.firstHref, c.host]); } else if (c.host) badHost.push([e.name, 'lien inattendu', c.host]); });
  test('lien du domaine : vrai <a href> vers le 1er lien du tableau, target=_blank rel=noopener (aucun lien pour MauriData et Cours)', badHost.length === 0, badHost);
  test('tous les liens de la slide : https, target=_blank, rel noopener', M.anchors.length >= 8 && M.anchors.every(a => /^https:\/\//.test(a.href) && a.target === '_blank' && /noopener/.test(a.rel)), M.anchors.filter(a => !(/^https:\/\//.test(a.href) && a.target === '_blank' && /noopener/.test(a.rel))));
  const small = [];
  M.cards.forEach(c => { c.rows.forEach(r => r.sizes.forEach(s => { if (s < 22) small.push([c.org, s]); })); if (c.host && c.host.size < 22) small.push([c.org, c.host.size]); if (c.orgSize < 27) small.push([c.org, c.orgSize]); });
  test('textes des cartes ≥ 22 px (noms d’organisme 27 px)', small.length === 0, small);
  const fr = M.frame;
  test('cadre : 1539 × 718 px à (273, 282), bas à y = 1000 (laisse la place au HUD)', near(fr.left, 273, 1) && near(fr.top, 282, 1) && near(fr.width, 1539, 1) && near(fr.height, 718, 1), fr);
  const outside = M.cards.filter(c => c.rect.left < fr.left || c.rect.top < fr.top || c.rect.left + c.rect.width > fr.left + fr.width || c.rect.top + c.rect.height > fr.top + fr.height).map(c => c.org);
  test('toutes les cartes sont dans le cadre', outside.length === 0, outside);
  const overlaps = [];
  M.cards.forEach((a, i) => M.cards.forEach((b, j) => { if (j > i && a.rect.left < b.rect.left + b.rect.width - 1 && b.rect.left < a.rect.left + a.rect.width - 1 && a.rect.top < b.rect.top + b.rect.height - 1 && b.rect.top < a.rect.top + a.rect.height - 1) overlaps.push([a.org, b.org]); }));
  test('aucun chevauchement entre cartes', overlaps.length === 0, overlaps);
  test('carte : <button> plein cadre avec nom accessible (« …, afficher les détails ») et aria-expanded=false', M.cards.every(c => c.hit.tag === 'BUTTON' && /afficher les détails/.test(c.hit.label) && c.hit.expanded === 'false'), M.cards.map(c => c.hit));
  test('fiche fermée à l’arrivée', M.sheetHidden);
  await deck.shot(page, png('final'));
  allErrors.push(...deck.errors(page));

  /* ── 2. fiches détaillées ──────────────────────────────────────────────────────────────────────────────────── */
  section('2. fiches détaillées (une par organisme)');
  const bad = { rows: [], hrefs: [], overflow: [], frame: [], a11y: [] };
  for (let i = 0; i < EXP.length; i++) {
    const e = EXP[i];
    await page.evaluate(([name]) => { Array.from(document.querySelectorAll('#slide-sources .src-card')).find(c => c.querySelector('.src-org-name').textContent === name).querySelector('.src-hit').click(); }, [e.name]);
    const S = await page.evaluate(SHEET);
    if (S.hidden || S.title !== e.name) bad.rows.push([e.name, 'fiche non ouverte', S.title]);
    if (S.sections.length !== e.rows.length) bad.rows.push([e.name, 'nombre de sections', S.sections.length]);
    e.rows.forEach((r, j) => {
      const s = S.sections[j] || { text: '', hrefs: [], label: '' };
      const miss = [r.label === s.label, s.text.includes(r.years), s.text.includes(r.indicators), s.text.includes(r.consult), s.text.includes('Années'), s.text.includes('Indicateurs extraits'), s.text.includes('Consultation / licence'), s.text.includes('Lien')];
      if (miss.some(x => !x)) bad.rows.push([e.name, r.label, miss]);
      if (s.hrefs.join('|') !== r.hrefs.join('|')) bad.hrefs.push([e.name, r.label, s.hrefs, r.hrefs]);
    });
    if (S.overflow > 1) bad.overflow.push([e.name, S.overflow]);
    if (!S.inFrame) bad.frame.push(e.name);
    if (S.dialog !== 'dialog' || !/Détails/.test(S.label) || !S.anchors.every(a => a.target === '_blank' && /noopener/.test(a.rel)) || S.focus !== 'src-close') bad.a11y.push([e.name, S.dialog, S.label, S.focus]);
    if (i === 1) await deck.shot(page, png('sheet-faostat'));
    await page.keyboard.press('Escape');
  }
  test('10 fiches : titre, libellé, années, indicateurs extraits, consultation / licence et intitulés de colonnes = tableau, mot pour mot', bad.rows.length === 0, bad.rows.slice(0, 2));
  test('10 fiches : tous les liens (href) du tableau, dans l’ordre, y compris « …/NCD_… » résolu', bad.hrefs.length === 0, bad.hrefs.slice(0, 2));
  test('10 fiches : aucun défilement interne (contenu entier visible)', bad.overflow.length === 0, bad.overflow);
  test('10 fiches : contenues dans le cadre', bad.frame.length === 0, bad.frame);
  test('10 fiches : role=dialog, aria-label « Détails des sources : … », liens target=_blank rel=noopener, focus sur « Fermer »', bad.a11y.length === 0, bad.a11y.slice(0, 2));
  allErrors.push(...deck.errors(page));

  /* ── 3. état final ─────────────────────────────────────────────────────────────────────────────────────────── */
  section('3. état final (?test)');
  const f = await page.evaluate(FINAL_STATE);
  test('tout est visible (' + f.animated + ' éléments animés, aucun caché)', f.animated >= 20 && f.hidden.length === 0, f.hidden);
  test('rien ne bouge : aucune animation, pas de confettis, fiche fermée, pas de filtre, cadre entier, soulignements tracés', f.running === 0 && f.infinite === 0 && f.confetti === 0 && f.sheetHidden && !f.hasFilter && f.dash === 0 && f.ulDone, f);
  await deck.go(page, 'plan', 0); await deck.go(page, ID, 0);
  await deck.shot(page, png('final-bis'));
  test('aller-retour (plan → sources) : état final identique au pixel près', meanDiff(png('final'), png('final-bis')) === 0, meanDiff(png('final'), png('final-bis')));
  allErrors.push(...deck.errors(page)); await browser.close();

  /* ── 4. entrée animée ──────────────────────────────────────────────────────────────────────────────────────── */
  section('4. entrée animée (?speed=0.5, navigation depuis le plan)');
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
  test('après l’entrée : tout visible, rien de résiduel (hors boucles ambiantes : feuille, bloc)', fa.hidden.length === 0 && fa.running === 0 && fa.sheetHidden && fa.ulDone, fa);
  test('boucles ambiantes actives (balancement de la feuille, dérive du bloc : ≥ 2 animations infinies)', fa.infinite >= 2, fa.infinite);
  allErrors.push(...deck.errors(page)); await browser.close();

  /* ── 5. interactions ───────────────────────────────────────────────────────────────────────────────────────── */
  section('5. interactions (mouvement actif)');
  ({ browser, page } = await deck.open({ query: 'mode=present' }));
  await page.evaluate(() => ATAY.engine.go('plan', 0, { animate: false })); await deck.settle(page);
  await page.evaluate(i => ATAY.engine.go(i, 0, { animate: false }), ID); await deck.settle(page);
  await page.waitForTimeout(400);
  const center = sel => page.evaluate(s => { const b = document.querySelector(s).getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; }, sel);
  const cardSel = org => `#slide-${ID} .src-card[data-org="${org}"]`;
  const sheetState = () => page.evaluate(() => { const s = document.querySelector('#slide-sources .src-sheet'); return { hidden: s.hidden, clip: getComputedStyle(s).clipPath, anims: s.getAnimations().length, title: s.querySelector('.src-sheet-title').textContent }; });
  // survol d'une carte
  let c = await center(cardSel('faostat'));
  await page.mouse.move(60, 600); await page.mouse.move(c.x, c.y); await page.waitForTimeout(600);
  const hov = await page.evaluate(sel => { const e = document.querySelector(sel), s = getComputedStyle(e); return { translate: s.translate, shadow: s.boxShadow }; }, cardSel('faostat'));
  test('survol d’une carte : elle se soulève (translate vertical négatif) et projette une ombre', /^0px -[1-9]/.test(hov.translate) && hov.shadow !== 'none', hov);
  // clic : la fiche se déplie
  await page.mouse.click(c.x, c.y);
  await page.waitForTimeout(120);
  const mid = await sheetState();
  test('clic : la fiche s’ouvre avec un masque animé qui part de la carte (clip-path inset en cours)', !mid.hidden && mid.anims > 0 && /inset\(/.test(mid.clip) && !/inset\(0px 0px 0px 0px/.test(mid.clip), mid);
  await page.screenshot({ path: png('sheet-opening') });
  await page.waitForTimeout(1500);
  const open = await page.evaluate(SHEET);
  const st1 = await deck.state(page);
  test('fiche ouverte : « FAOSTAT », « 4 sources », focus sur « Fermer », la slide ne change pas', !open.hidden && open.title === 'FAOSTAT' && open.sub === '4 sources' && open.focus === 'src-close' && st1.id === ID, { open: open.title, sub: open.sub, focus: open.focus, id: st1.id });
  test('carte ouverte : aria-expanded=true', await page.evaluate(sel => document.querySelector(sel + ' .src-hit').getAttribute('aria-expanded') === 'true', cardSel('faostat')));
  await page.screenshot({ path: png('sheet-open') });
  // Échap : replie la fiche, ne déclenche pas la vue d'ensemble, rend le focus à la carte
  await page.keyboard.press('Escape'); await page.waitForTimeout(900);
  const closed = await page.evaluate(() => ({ hidden: document.querySelector('#slide-sources .src-sheet').hidden, focus: document.activeElement.className, locked: ATAY.engine.navLocked, id: ATAY.engine.state().id, exp: document.querySelector('#slide-sources .src-card[data-org="faostat"] .src-hit').getAttribute('aria-expanded') }));
  test('Échap : fiche repliée (masque inverse), focus rendu à la carte, vue d’ensemble NON ouverte, aria-expanded=false', closed.hidden && closed.focus === 'src-hit' && !closed.locked && closed.id === ID && closed.exp === 'false', closed);
  // clavier : Entrée sur la carte focalisée
  await page.focus(cardSel('oms') + ' .src-hit'); await page.keyboard.press('Enter'); await page.waitForTimeout(1300);
  const kb = await sheetState();
  test('clavier : Entrée sur une carte focalisée ouvre sa fiche (« OMS »)', !kb.hidden && kb.title === 'OMS', kb);
  // une autre carte pendant qu'une fiche est ouverte : la fiche est remplacée
  await page.keyboard.press('Escape'); await page.waitForTimeout(800);
  await page.evaluate(sel => document.querySelector(sel + ' .src-hit').click(), cardSel('onu')); await page.waitForTimeout(300);
  await page.evaluate(sel => document.querySelector(sel + ' .src-hit').click(), cardSel('natural-earth')); await page.waitForTimeout(1300);
  const sw = await sheetState();
  test('ouvrir une 2e carte remplace la fiche (« Natural Earth »)', !sw.hidden && sw.title === 'Natural Earth', sw);
  // clic hors de la fiche (sur la mention) : repli
  await page.evaluate(() => { const b = document.querySelector('#slide-sources .src-intro').getBoundingClientRect(); window.__p = { x: b.x + 20, y: b.y + 10 }; });
  const pt = await page.evaluate(() => window.__p);
  await page.mouse.click(pt.x, pt.y); await page.waitForTimeout(900);
  test('clic hors de la fiche : repli', (await sheetState()).hidden);
  // bouton Fermer
  await page.evaluate(sel => document.querySelector(sel + ' .src-hit').click(), cardSel('cours')); await page.waitForTimeout(1300);
  await page.click(`#slide-${ID} .src-close`); await page.waitForTimeout(900);
  test('bouton « Fermer » : repli', (await sheetState()).hidden);
  // filtre par date
  const expDay = d => EXP.filter(o => o.days.includes(d)).length;
  const chip = d => `#slide-${ID} .src-chip[data-day="${d}"]`;
  const filt = () => page.evaluate(() => { const box = document.querySelector('#slide-sources .src-cards'); const hits = Array.from(box.querySelectorAll('.src-card.is-hit')).map(x => x.dataset.org); const off = Array.from(box.querySelectorAll('.src-card:not(.is-hit)')).map(x => +getComputedStyle(x).opacity); return { on: box.classList.contains('has-filter'), hits, offMax: off.length ? Math.max(...off) : 0, pressed: Array.from(document.querySelectorAll('#slide-sources .src-chip')).map(x => x.getAttribute('aria-pressed')) }; });
  c = await center(chip(22));
  await page.mouse.move(c.x, c.y); await page.waitForTimeout(600);
  let fl = await filt();
  test('survol de « 22/11 » : aperçu — les cartes consultées ce jour-là (' + expDay(22) + ') restent en lumière, les autres s’estompent', fl.on && fl.hits.length === expDay(22) && fl.offMax < 0.5 && fl.pressed.every(p => p === 'false'), fl);
  await page.screenshot({ path: png('filter-preview') });
  await page.mouse.move(60, 600); await page.waitForTimeout(600);
  fl = await filt();
  test('fin du survol : filtre retiré (plus de carte estompée)', !fl.on && fl.hits.length === 0 && fl.offMax > 0.99, fl);
  await page.mouse.click(c.x, c.y); await page.mouse.move(60, 600); await page.waitForTimeout(600);
  fl = await filt();
  test('clic sur « 22/11 » : filtre épinglé (aria-pressed=true) même après avoir quitté la pastille', fl.on && fl.pressed[2] === 'true' && fl.hits.length === expDay(22), fl);
  await page.click(chip(22)); await page.mouse.move(60, 600); await page.waitForTimeout(600);
  fl = await filt();
  test('re-clic : filtre retiré', !fl.on && fl.pressed.every(p => p === 'false'), fl);
  await page.focus(chip(14)); await page.waitForTimeout(500);
  fl = await filt();
  test('focus clavier sur « 14/11 » : aperçu (' + expDay(14) + ' cartes : 14–16/11 compris)', fl.on && fl.hits.length === expDay(14), fl);
  await page.evaluate(() => document.activeElement.blur());
  // navigation du kit
  await page.click(`#slide-${ID} .hv-nav-link[data-go="verre-2"]`); await page.waitForTimeout(1500);
  test('navigation : « 2e verre » ouvre la slide du 2e verre', (await deck.state(page)).id === 'verre-2', await deck.state(page));
  await deck.go(page, ID, 0, { animate: false }); await page.waitForTimeout(300);
  // sortie propre
  await page.evaluate(sel => document.querySelector(sel + ' .src-hit').click(), cardSel('faostat')); await page.waitForTimeout(1300);
  await page.evaluate(() => ATAY.engine.go('plan', 0, { animate: false })); await deck.settle(page);
  const left = await page.evaluate(() => { const r = document.querySelector('#slide-sources'); return { sheetHidden: r.querySelector('.src-sheet').hidden, running: r.getAnimations({ subtree: true }).filter(a => a.playState === 'running').length, expanded: r.querySelectorAll('.src-hit[aria-expanded="true"]').length, filter: r.querySelector('.src-cards').classList.contains('has-filter') }; });
  test('sortie propre : fiche fermée, aucune animation résiduelle, aucune carte dépliée', left.sheetHidden && left.running === 0 && left.expanded === 0 && !left.filter, left);
  allErrors.push(...deck.errors(page)); await browser.close();

  /* ── 6. mouvement réduit, impression, échelle ─────────────────────────────────────────────────────────────── */
  section('6. mouvement réduit, ?print, échelle');
  ({ browser, page } = await deck.open({ query: 'anim=0', reducedMotion: true }));
  await page.evaluate(i => ATAY.engine.go(i, 0, { animate: false }), ID); await deck.settle(page);
  const fr0 = await page.evaluate(FINAL_STATE);
  test('mouvement réduit : état final complet, aucune animation, aucune vapeur ni feuille volante', fr0.hidden.length === 0 && fr0.running === 0 && fr0.infinite === 0 && fr0.confetti === 0 && fr0.ulDone, fr0);
  await page.evaluate(sel => document.querySelector(sel + ' .src-hit').click(), cardSel('faostat'));
  const rm = await sheetState();
  test('mouvement réduit : la fiche s’ouvre instantanément (aucune animation)', !rm.hidden && rm.anims === 0, rm);
  allErrors.push(...deck.errors(page)); await browser.close();

  ({ browser, page } = await deck.open({ query: 'print' }));
  await page.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 30000 });
  const pr = await page.evaluate(() => { const r = document.querySelector('#slide-sources'); const a = Array.from(r.querySelectorAll('[data-anim]')); return { n: a.length, hidden: a.filter(e => parseFloat(getComputedStyle(e).opacity) < 0.99).length, sheetHidden: r.querySelector('.src-sheet').hidden, cards: r.querySelectorAll('.src-card').length }; });
  test('?print : 10 cartes, tout visible, fiche fermée', pr.cards === 10 && pr.hidden === 0 && pr.sheetHidden, pr);
  allErrors.push(...deck.errors(page)); await browser.close();

  const rectsAt = async (w, h) => {
    const r = await deck.open({ query: 'test=1', w, h });
    await deck.go(r.page, ID, 0);
    const m = await r.page.evaluate(MEASURE);
    await deck.shot(r.page, png('final-' + w));
    allErrors.push(...deck.errors(r.page)); await r.browser.close();
    return m;
  };
  for (const [w, h] of [[1280, 720], [2560, 1440]]) {
    const m = await rectsAt(w, h);
    const dx = Math.max(...m.cards.map((cc, i) => Math.max(Math.abs(cc.rect.left - M.cards[i].rect.left), Math.abs(cc.rect.top - M.cards[i].rect.top), Math.abs(cc.rect.width - M.cards[i].rect.width), Math.abs(cc.rect.height - M.cards[i].rect.height))));
    test(`${w}×${h} : même mise en page en px de scène (écart max des cartes ${dx.toFixed(2)} px)`, dx < 1.5, dx);
    const d = meanDiffScaled(png('final'), png('final-' + w));
    test(`${w}×${h} : rendu ramené à 1920×1080 proche du rendu natif (écart moyen < 5/255 : le 1280 est agrandi)`, d < 5, d);
  }

  test('console propre (aucune erreur, aucun avertissement, aucun 404)', allErrors.length === 0, allErrors);
  console.log('Captures : ' + OUT + (KEEP ? '' : ' (dossier de travail, non versionné)'));
  summary();
})().catch(e => { console.error(e); process.exit(1); });
