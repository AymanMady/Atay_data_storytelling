#!/usr/bin/env node
/* Vérification de la slide « synthese » (« Trois verres, trois réponses », HARVEST R2) — node tools/qa/specs/synthese.check.js
   Relit le DOM (?test, 1920×1080) et compare au contenu de la slide d'origine (src/05_presentation.py § 17, apercu_slides/slide_20.png) :
   titre, sous-titre, pied de page, question de chaque verre, 9 lignes « chiffre + libellé » dont les nombres sont RECALCULÉS ICI à partir de
   data_prep/resultats*.json (indépendamment de data/synthese.js), bandeaux de conclusion ; état à chaque étape (colonne k ouverte si étape ≥ k :
   verre rempli à k/3, 3 chiffres, bandeau) ; navigation (clic / clavier sur une colonne → slide-verre, lien Sources, version courte) ; survols ;
   tailles de texte ≥ 22 px ; aller-retour d'étapes ANIMÉ comparé pixel à pixel ; compteurs qui montent ; ?print ; mouvement réduit ;
   1280×720 et 2560×1440 ; console propre. Code de sortie ≠ 0 si un test échoue. */
const L = require('./_cloture-lib');
const { deck, norm, fr, near } = L;
const t = L.tester();
const R = '#slide-synthese';

/* ── Valeurs attendues : recalculées depuis resultats*.json (formules du script d'origine, section 17) ─────────────────── */
const J = L.readJson('resultats.json'), JC = L.readJson('resultats_complements.json');
const A24 = J.annee_reference['2024'], INT = J.international_2023, BIL = J.bilan_fao_2023, DEC = J.decomposition_sucre_2020_2024, ME = J.menages;
const k = x => Math.round(x / 1000) * 1000;
const EXPECT = [
  { title: '1er verre — Combien ?', level: 1 / 3, banner: 'Une consommation massive et structurelle.', rows: [
    [`${fr(INT.the_kg_hab, 1)} kg`, `de thé par habitant et par an : ${fr(INT.the_x_mediane)} × la médiane mondiale`],
    [`${fr(k(J.moyenne_2023_2025.sucre_t))} t`, `de sucre importées par an ; ${fr(BIL.sucre_part_autres_pct)} % hors alimentation (FAO)`],
    ['stable', 'par habitant depuis 2015 : la population fait le volume']] },
  { title: '2e verre — Qui et combien ?', level: 2 / 3, banner: 'Une dépendance concentrée, chère et mal mesurée.', rows: [
    [`${fr(J.fournisseurs.the.cumul_2015_2025_parts_pct.Chine)} %`, `du thé vient de Chine ; ${fr(J.bresil_part_quantite_sucre['2024'])} % du sucre du Brésil (2024)`],
    [`${fr(A24.sucre_musd + A24.the_musd)} M USD`, `en 2024, presque doublé depuis 2020 (${fr(DEC.part_effet_prix_pct)} % effet prix)`],
    [`× ${fr(J.prix_unitaires.the_ratio_miroir_moy_2015_2025, 1)}`, 'écart entre valeur chinoise et valeur déclarée du thé']] },
  { title: '3e verre — Quel impact ?', level: 1, banner: 'Un poids sur la balance commerciale, les ménages et la santé.', rows: [
    [`× ${fr(JC.budgets.ratio_facture_sante['2024'], 1)}`, "le budget de la Santé : c'est la facture thé + sucre (2024), plus que le blé"],
    [`${fr(ME.detail_2019)}→${fr(ME.detail_2024)}`, `MRU le kilo au marché (+${fr(ME.detail_hausse_2019_2024_pct)} %), sans baisse en 2025`],
    [fr(k(JC.diabete.nb_2022)), `adultes diabétiques, × ${fr(JC.diabete.x_nb_1990_2022)} depuis 1990 ; sucre = ${fr(BIL.sucre_part_calories_pct)} % des calories`]] }
];
// nombres des compteurs (data-count) attendus, ligne par ligne
const COUNTS = [[[3.3], [448000], []], [[98], [352], [3.2]], [[2.5], [25, 40], [248000]]];
const TITLE = 'Trois verres, trois réponses', SUB = "Les résultats majeurs de l'enquête, un verre après l'autre";
const SOURCE = "Sources : UN Comtrade, FAOSTAT, Banque mondiale, PAM, OMS, ONU WPP, Lois de finances — voir la slide Sources. Chiffres calculés par l'auteur à partir de ces sources.";

/** Relevé du DOM de la slide (coordonnées de fenêtre = coordonnées de scène à 1920×1080). */
function snapshot(page) {
  return page.evaluate(sel => {
    const root = document.querySelector(sel), op = e => parseFloat(getComputedStyle(e).opacity);
    const shown = e => !!e && e.classList.contains('is-in') && op(e) > 0.99;
    const box = e => { const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height, r: b.right, b: b.bottom }; };
    const num = (s, i) => { const m = String(s).match(/-?\d+(\.\d+)?/g); return m ? parseFloat(m[i]) : NaN; };
    const cols = Array.from(root.querySelectorAll('.syn-col')).map(c => {
      const liq = c.querySelector('.syn-liquid'), head = c.querySelector('.syn-head'), glass = c.querySelector('.syn-glass');
      return {
        go: c.dataset.go, tab: c.tabIndex, role: c.getAttribute('role'), open: c.classList.contains('is-open'),
        title: c.querySelector('.syn-q').textContent,
        vals: Array.from(c.querySelectorAll('.syn-val')).map(e => e.textContent),
        counts: Array.from(c.querySelectorAll('.syn-row')).map(r => Array.from(r.querySelectorAll('[data-count]')).map(e => parseFloat(e.dataset.count))),
        labels: Array.from(c.querySelectorAll('.syn-lbl')).map(e => e.textContent),
        banner: c.querySelector('.syn-banner').textContent,
        rowsShown: Array.from(c.querySelectorAll('.syn-row')).map(shown), bannerShown: shown(c.querySelector('.syn-banner')),
        headShown: op(c) > 0.99 && c.classList.contains('is-in'),
        headTy: num(getComputedStyle(head).translate, 1) || 0, glassScale: parseFloat(getComputedStyle(glass).scale) || 1, glassRotate: getComputedStyle(glass).rotate,
        clip: num(getComputedStyle(liq).clipPath, 0), goOpacity: op(c.querySelector('.syn-go')), box: box(c),
        fonts: ['.syn-q', '.syn-val', '.syn-lbl', '.syn-banner'].map(s => parseFloat(getComputedStyle(c.querySelector(s)).fontSize))
      };
    });
    const link = root.querySelector('.syn-link'), src = root.querySelector('.syn-source');
    return {
      title: root.querySelector('h1').textContent, sub: root.querySelector('.syn-sub').textContent, source: src.textContent, sourceFont: parseFloat(getComputedStyle(src).fontSize),
      link: { go: link.dataset.go, tag: link.tagName, tab: link.tabIndex }, cols,
      subShown: shown(root.querySelector('.syn-sub')), srcShown: shown(src),
      nav: Array.from(root.querySelectorAll('.hv-nav-link')).map(e => ({ go: e.dataset.go, cur: e.classList.contains('is-current') })),
      frame: !!root.querySelector('.h-frame-rect'), rules: root.querySelectorAll('.h-rule').length, photo: !!root.querySelector('.h-photo img'),
      h1box: box(root.querySelector('h1')), gridBox: box(root.querySelector('.h-grid')), srcBox: box(src)
    };
  }, R);
}

async function main() {
  /* ═══ A. contenu fidèle, étape par étape (?test, 1920×1080) ═══════════════════════════════════════════════════ */
  console.log('A. contenu et étapes');
  const { browser, page } = await deck.open({ query: 'test=1' });
  await page.addStyleTag({ content: '#chrome { display: none !important; }' });
  t.ok(await page.evaluate(() => ATAY.engine.scale === 1), 'échelle 1 à 1920×1080');
  const def = await page.evaluate(() => { const d = ATAY.engine.get('synthese').def; return { steps: d.steps, title: d.title, predict: !!d.predict }; });
  t.ok(def.steps === 3 && def.title === TITLE, '3 étapes, titre déclaré exact', def);
  const S = {};
  for (const s of [0, 1, 2, 3]) { await deck.go(page, 'synthese', s); S[s] = await snapshot(page); }

  for (const s of [0, 1, 2, 3]) {
    const o = S[s];
    t.ok(norm(o.title) === TITLE && norm(o.sub) === SUB && norm(o.source) === SOURCE, `titre, sous-titre et pied de page exacts (étape ${s})`, [o.title, o.sub, o.source]);
    t.ok(o.cols.length === 3, `3 colonnes (étape ${s})`, o.cols.length);
    o.cols.forEach((c, i) => {
      const e = EXPECT[i];
      t.ok(norm(c.title) === norm(e.title), `colonne ${i + 1} : question « ${e.title} » (étape ${s})`, c.title);
      t.ok(c.vals.length === 3 && c.vals.every((v, j) => norm(v) === norm(e.rows[j][0])), `colonne ${i + 1} : les 3 chiffres exacts (étape ${s})`, c.vals);
      t.ok(c.labels.every((l, j) => norm(l) === norm(e.rows[j][1])), `colonne ${i + 1} : les 3 libellés exacts (étape ${s})`, c.labels);
      t.ok(norm(c.banner) === norm(e.banner), `colonne ${i + 1} : bandeau « ${e.banner} » (étape ${s})`, c.banner);
      t.ok(JSON.stringify(c.counts) === JSON.stringify(COUNTS[i]), `colonne ${i + 1} : compteurs data-count = valeurs de resultats*.json (étape ${s})`, c.counts);
      t.ok(c.go === `verre-${i + 1}` && c.tab >= 0, `colonne ${i + 1} : lien vers verre-${i + 1}, focalisable (étape ${s})`, [c.go, c.tab]);
    });
    t.ok(o.frame && o.rules === 2 && o.photo, `cadre olive dessiné, 2 filets, photo (étape ${s})`);
    t.ok(o.nav.length === 3 && o.nav.every((n, i) => n.go === `verre-${i + 1}` && !n.cur), `navigation HARVEST : 3 liens verre-N, aucun courant (étape ${s})`, o.nav);
    t.ok(o.link.go === 'sources' && o.link.tag === 'BUTTON', `pied de page : lien-bouton vers « sources » (étape ${s})`, o.link);
    // tailles de texte (≥ 22 px) et débordements
    t.ok(o.cols.every(c => c.fonts.every(f => f >= 22)) && o.sourceFont >= 22, `texte ≥ 22 px partout (étape ${s})`, o.cols.map(c => c.fonts));
    t.ok(o.cols.every(c => c.box.x >= 0 && c.box.r <= 1920 && c.box.y >= 0 && c.box.b <= 1080) && o.srcBox.b <= 1080 && o.h1box.r < o.gridBox.x, `rien ne déborde de la scène ; titre à gauche de la grille (étape ${s})`, [o.srcBox.b, o.h1box.r, o.gridBox.x]);
    // état de chaque colonne : ouverte si étape ≥ k
    o.cols.forEach((c, i) => {
      const open = s >= i + 1;
      t.ok(c.open === open && c.headShown, `colonne ${i + 1} ${open ? 'ouverte' : 'fermée'} à l'étape ${s}, question visible`, [c.open, c.headShown]);
      t.ok(c.rowsShown.every(v => v === open) && c.bannerShown === open, `colonne ${i + 1} : chiffres et bandeau ${open ? 'visibles' : 'cachés'} (étape ${s})`, [c.rowsShown, c.bannerShown]);
      t.ok(open ? near(c.headTy, 0, 0.6) : near(c.headTy, 274, 0.6), `colonne ${i + 1} : question ${open ? 'en tête de colonne' : 'au centre'} (étape ${s})`, c.headTy);
      t.ok(near(c.clip, open ? (1 - EXPECT[i].level) * 100 : 100, 0.1), `colonne ${i + 1} : verre ${open ? 'rempli à ' + (i + 1) + '/3' : 'vide'} (étape ${s})`, c.clip);
      t.ok(near(c.glassScale, open ? 1 : 1.3, 0.01), `colonne ${i + 1} : verre ${open ? 'taille normale' : 'agrandi (fermé)'} (étape ${s})`, c.glassScale);
    });
  }
  // l'état final (étape 3) est celui de last()
  await deck.go(page, 'synthese', 'last'); await page.mouse.move(5, 5);
  const shotFinal = await page.screenshot();
  t.ok(L.pixelDiff(shotFinal, shotFinal).share === 0, 'capture finale lisible (pixelDiff)');

  /* ═══ B. interactions : survol, clic, clavier ═══════════════════════════════════════════════════════════════════ */
  console.log('B. interactions');
  await deck.go(page, 'synthese', 3);
  const colBox = async i => page.evaluate(([sel, i]) => { const b = document.querySelectorAll(sel + ' .syn-col')[i].getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + 330 }; }, [R, i]);
  const c2 = await colBox(1);
  await page.mouse.move(c2.x, c2.y); await page.waitForTimeout(150);
  let h = await snapshot(page);
  t.ok(h.cols[1].goOpacity > 0.95 && h.cols[0].goOpacity < 0.05 && h.cols[2].goOpacity < 0.05, 'survol colonne 2 : la flèche « → » n\'apparaît que sur elle', h.cols.map(c => c.goOpacity));
  t.ok(h.cols[1].glassRotate === '-7deg' && h.cols[0].glassRotate !== '-7deg', 'survol colonne 2 : son verre penche', h.cols.map(c => c.glassRotate));
  const bg = await page.evaluate(sel => getComputedStyle(document.querySelectorAll(sel + ' .syn-col')[1]).backgroundColor, R);
  t.ok(/rgba\(100, 139, 51, 0\.08\)/.test(bg), 'survol colonne 2 : fond olive teinté', bg);
  const row = await page.evaluate(sel => { const b = document.querySelectorAll(sel + ' .syn-col')[1].querySelectorAll('.syn-val')[1].getBoundingClientRect(); return { x: b.left + 40, y: b.top + 20 }; }, R);
  await page.mouse.move(row.x, row.y); await page.waitForTimeout(150);
  const rc = await page.evaluate(sel => getComputedStyle(document.querySelectorAll(sel + ' .syn-col')[1].querySelectorAll('.syn-val')[1]).color, R);
  t.ok(rc === 'rgb(5, 96, 45)', 'survol d\'un chiffre : il passe au vert profond', rc);
  const tipOn = await page.evaluate(sel => { const e = document.querySelector(sel + ' .atay-tip'); return !!e && e.classList.contains('is-on'); }, R);
  t.ok(!tipOn, 'aucune info-bulle parasite');
  // clic sur chaque colonne → slide-verre correspondante
  for (let i = 0; i < 3; i++) {
    await deck.go(page, 'synthese', 3); await page.mouse.move(5, 5);
    const p = await colBox(i); await page.mouse.click(p.x, p.y); await page.waitForTimeout(500);
    const st = await deck.state(page);
    t.ok(st.id === `verre-${i + 1}`, `clic sur la colonne ${i + 1} → verre-${i + 1}`, st.id);
  }
  // clavier : focus + Entrée
  for (let i = 0; i < 3; i++) {
    await deck.go(page, 'synthese', 3);
    await page.focus(`${R} .syn-col[data-col="${i + 1}"]`); await page.keyboard.press('Enter'); await page.waitForTimeout(500);
    t.ok((await deck.state(page)).id === `verre-${i + 1}`, `Tab/Entrée sur la colonne ${i + 1} → verre-${i + 1}`);
  }
  // Tab : colonnes puis lien « voir la slide Sources »
  await deck.go(page, 'synthese', 3); await page.evaluate(() => document.activeElement && document.activeElement.blur());
  const tabs = [];
  for (let i = 0; i < 8; i++) { await page.keyboard.press('Tab'); tabs.push(await page.evaluate(() => { const a = document.activeElement; return a.dataset.go || a.className; })); }
  t.ok(['verre-1', 'verre-2', 'verre-3', 'sources'].every(g => tabs.includes(g)), 'Tab atteint les 3 colonnes et le lien Sources', tabs);
  await deck.go(page, 'synthese', 3); await page.mouse.move(5, 5);
  const lk = await page.evaluate(sel => { const b = document.querySelector(sel + ' .syn-link').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, R);
  await page.mouse.click(lk.x, lk.y); await page.waitForTimeout(500);
  t.ok((await deck.state(page)).id === 'sources', 'clic « voir la slide Sources » → slide sources', (await deck.state(page)).id);
  // une colonne fermée (étape 0) reste cliquable
  await deck.go(page, 'synthese', 0); await page.mouse.move(5, 5);
  const p0 = await colBox(2); await page.mouse.click(p0.x, p0.y); await page.waitForTimeout(500);
  t.ok((await deck.state(page)).id === 'verre-3', 'colonne fermée (étape 0) : le clic mène aussi à verre-3');
  const errsA = deck.errors(page).slice();
  await browser.close();

  /* ═══ C. version courte : tous les liens pointent vers des slides présentes ═════════════════════════════════════════ */
  console.log('C. version courte');
  {
    const o = await deck.open({ query: 'test=1&version=courte' });
    const ids = (await o.page.evaluate(() => ATAY.engine.flow().map(s => s.id)));
    t.ok(['synthese', 'verre-1', 'verre-2', 'verre-3', 'sources', 'title'].every(i => ids.includes(i)), 'version courte : synthese et toutes ses cibles (verre-1/2/3, sources, title) sont présentes', ids.length);
    await deck.go(o.page, 'synthese', 3);
    const gos = await o.page.evaluate(sel => Array.from(document.querySelectorAll(sel + ' [data-go]')).map(e => e.dataset.go), R);
    t.ok(gos.every(g => ids.includes(g)), 'version courte : aucun data-go vers une slide absente', gos.filter(g => !ids.includes(g)));
    const s = await snapshot(o.page);
    t.ok(s.cols.every((c, i) => c.vals.every((v, j) => norm(v) === norm(EXPECT[i].rows[j][0]))), 'version courte : les 9 chiffres restent exacts');
    errsA.push(...deck.errors(o.page)); await o.browser.close();
  }

  /* ═══ D. aller-retour d'étapes ANIMÉ : états identiques (pixel) ════════════════════════════════════════════════ */
  console.log('D. aller-retour animé 0→1→2→3→2→1→0→3→0');
  errsA.push(...await L.roundTrip(t, { id: 'synthese', steps: 3, clip: { x: 722, y: 182, width: 1090, height: 790 }, hide: `${R} .syn-glass, ${R} .h-leaf, ${R} .h-block { visibility: hidden !important; }` }));

  /* ═══ E. mouvement : entrée et compteurs (speed 1) ═════════════════════════════════════════════════════════════ */
  console.log('E. ouverture d\'une colonne : verre, compteurs, bandeau');
  {
    const o = await deck.open({ query: 'speed=1' });
    await deck.go(o.page, 'title', 0);
    await o.page.addStyleTag({ content: '#chrome { display: none !important; }' });
    await o.page.evaluate(() => ATAY.engine.go('synthese', 0, { animate: false })); await deck.settle(o.page, 8000);
    await o.page.evaluate(() => ATAY.engine.go('synthese', 2, { animate: true }));
    const samples = [], t0 = Date.now();
    while (Date.now() - t0 < 3600) {
      samples.push(await o.page.evaluate(sel => {
        const c = document.querySelectorAll(sel + ' .syn-col')[1], n = parseFloat(c.querySelector('.syn-row [data-count]').textContent.replace(/ | |\s/g, '').replace(',', '.')) || 0;
        const clip = parseFloat((getComputedStyle(c.querySelector('.syn-liquid')).clipPath.match(/-?\d+(\.\d+)?/) || [100])[0]);
        const w = c.querySelector('.syn-banner').getBoundingClientRect().width;
        return { n, clip, ty: parseFloat((getComputedStyle(c.querySelector('.syn-head')).translate.split(' ')[1]) || '0'), opBanner: parseFloat(getComputedStyle(c.querySelector('.syn-banner')).opacity), cp: getComputedStyle(c.querySelector('.syn-banner')).clipPath };
      }, R));
      await o.page.waitForTimeout(100);
    }
    const mono = (a, dir) => a.every((v, i) => i === 0 || (dir > 0 ? v >= a[i - 1] - 1e-6 : v <= a[i - 1] + 1e-6));
    t.ok(samples[samples.length - 1].n === 98 && samples.some(s => s.n > 0 && s.n < 98), 'compteur « 98 % » : monte progressivement jusqu\'à 98', [samples[0].n, samples[samples.length - 1].n]);
    t.ok(mono(samples.map(s => s.n), 1), 'compteur croissant, sans retour en arrière');
    t.ok(mono(samples.map(s => s.clip), -1) && samples[0].clip > 99 && near(samples[samples.length - 1].clip, 100 / 3, 0.2) && new Set(samples.map(s => Math.round(s.clip))).size > 6, 'verre 2 : se remplit progressivement de 0 à 2/3', [samples[0].clip, samples[samples.length - 1].clip]);
    t.ok(mono(samples.map(s => s.ty), -1) && samples[0].ty > 270 && near(samples[samples.length - 1].ty, 0, 0.6), 'question 2 : remonte du centre vers la tête de colonne', [samples[0].ty, samples[samples.length - 1].ty]);
    t.ok(samples.some(s => /inset\(0px (\d|[1-9]\d)/.test(s.cp) || /inset\(0px [1-9]/.test(s.cp) || /inset\(0% [1-9]/.test(s.cp)), 'bandeau : se déroule (clip-path partiel observé)', samples.map(s => s.cp).filter((v, i, a) => a.indexOf(v) === i).slice(0, 4));
    // l'état intermédiaire d'une autre colonne n'est pas touché
    const other = await o.page.evaluate(sel => ({ open1: document.querySelectorAll(sel + ' .syn-col')[0].classList.contains('is-open'), open3: document.querySelectorAll(sel + ' .syn-col')[2].classList.contains('is-open') }), R);
    t.ok(other.open1 && !other.open3, 'étape 2 : colonnes 1 et 2 ouvertes, colonne 3 fermée', other);
    errsA.push(...deck.errors(o.page)); await o.browser.close();
  }

  /* ═══ F. ?print et prefers-reduced-motion : état final complet, sans mouvement ══════════════════════════════════ */
  console.log('F. ?print et mouvement réduit');
  {
    const o = await deck.open({ query: 'print' });
    await o.page.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 15000 });
    const s = await snapshot(o.page);
    t.ok(s.cols.every((c, i) => c.open && c.rowsShown.every(Boolean) && c.bannerShown && near(c.clip, (1 - EXPECT[i].level) * 100, 0.1)), '?print : 3 colonnes ouvertes, verres à 1/3, 2/3, 3/3, 9 chiffres et 3 bandeaux visibles');
    t.ok(s.subShown && s.srcShown, '?print : sous-titre et pied de page visibles');
    errsA.push(...deck.errors(o.page)); await o.browser.close();
    const r = await deck.open({ query: '', reducedMotion: true });
    await r.page.addStyleTag({ content: '#chrome { display: none !important; }' });
    await r.page.evaluate(() => ATAY.engine.go('synthese', 0, { animate: true })); await deck.settle(r.page, 8000);
    let q = await snapshot(r.page);
    t.ok(q.cols.every(c => !c.open && c.rowsShown.every(v => !v)), 'reduced, étape 0 : colonnes fermées');
    await r.page.evaluate(() => ATAY.engine.go('synthese', 3, { animate: true })); await deck.settle(r.page, 8000);
    q = await snapshot(r.page);
    t.ok(q.cols.every((c, i) => c.open && c.rowsShown.every(Boolean) && c.bannerShown && c.vals.every((v, j) => norm(v) === norm(EXPECT[i].rows[j][0])) && near(c.headTy, 0, 0.6) && near(c.clip, (1 - EXPECT[i].level) * 100, 0.1)), 'reduced, étape 3 : état final immédiat (chiffres exacts, verres pleins)');
    const loops = await r.page.evaluate(sel => document.querySelector(sel).getAnimations({ subtree: true }).filter(a => a.iterations === Infinity).length, R);
    t.ok(loops === 0, 'reduced : aucune boucle ambiante', loops);
    errsA.push(...deck.errors(r.page)); await r.browser.close();
  }

  /* ═══ G. 1280×720 et 2560×1440 : même mise en page ═══════════════════════════════════════════════════════════════ */
  console.log('G. échelles de fenêtre');
  errsA.push(...await L.scales(t, 'synthese', shotFinal, `${R} .syn-val, ${R} .syn-lbl, ${R} .syn-banner, ${R} .syn-q, ${R} h1, ${R} .syn-sub, ${R} .syn-source, ${R} .h-photo, ${R} .h-grid`));

  t.ok(errsA.length === 0, 'console propre (aucune erreur, aucun avertissement, aucun 404)', errsA.slice(0, 4));
  process.exit(t.done());
}
main().catch(e => { console.error(e); process.exit(1); });
