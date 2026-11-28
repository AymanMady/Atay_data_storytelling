#!/usr/bin/env node
/* Vérification des 5 slides-passerelles (pont-histoire, pont-sucre, pont-prix, pont-personnes, pont-verres) — node tools/qa/specs/ponts.check.js
   Relit le DOM (?test, 1920×1080) et vérifie :
     A. enchaînement : place de chaque passerelle dans le flux, versions COMPLÈTE et COURTE ; transition « fade », 0 étape, pas de predict ;
     B. textes exacts (kicker, phrase, précision) ; le « 24 » est RECALCULÉ ICI depuis data_prep/resultats.json (moyenne_2023_2025), ainsi que les
        tonnes, la facture 2024 et les parts de la Chine / du Brésil des infobulles ; notes de l'orateur présentes (data/pont_notes.js après notes.js) ;
     C. mise en page : phrase Vidaloka 80–96 px, ≤ 1 100 px de large, textes ≥ 22 px, tout dans la scène, état final complet (rien de caché, rien qui bouge) ;
     D. contenu propre à chaque passerelle (courbe 11 points = importations de thé ; 24 cubes et « × 24 » ; carte + 2 arcs + étiquette ; grille de silhouettes sans
        aucun chiffre ; 3 verres avec les questions de js/order.js) ;
     E. entrée animée (visuel caché puis joué), rejouée à l'identique ; clic ET clavier sur le visuel = rejoue ; arrivée par la gauche = état final = ?test ;
     F. interactions : infobulles (survol) dans la scène, mises en évidence ;
     G. ?print et mouvement réduit : état final complet sans mouvement ; 1280×720 et 2560×1440 : même rendu ; console propre.
   Code de sortie ≠ 0 si un test échoue. */
const L = require('./_cloture-lib');
const { deck, norm, fr, near } = L;
const t = L.tester();
const NB = ' ';
const IDS = ['pont-histoire', 'pont-sucre', 'pont-prix', 'pont-personnes', 'pont-verres'];

/* ── valeurs attendues, recalculées depuis resultats.json (indépendamment de data/pont.js) ────────────────────────────────────────────── */
const J = L.readJson('resultats.json');
const M = J.moyenne_2023_2025, A24 = J.annee_reference['2024'];
const RATIO = Math.round(M.sucre_t / M.the_t);
const CHINE = J.fournisseurs.the.cumul_2020_2025_parts_pct.Chine, BRESIL = J.fournisseurs.sucre.cumul_2020_2025_parts_pct['Brésil'];
const FACTURE = Math.round(A24.the_musd + A24.sucre_musd);
const EXPECT = {
  'pont-histoire': { kicker: 'DE LA TRADITION AUX CHIFFRES', phrase: "Et aujourd'hui ? Combien de thé entre dans le pays ?", precision: 'On passe du récit aux chiffres : les tonnes importées, de 2015 à 2025.' },
  'pont-sucre': { kicker: 'DANS CHAQUE VERRE', phrase: "Le thé n'arrive pas seul : le sucre l'accompagne.", precision: `Pour 1 kg de thé importé, la Mauritanie importe ${RATIO} kg de sucre (moyenne 2023–2025).` },
  'pont-prix': { kicker: 'DES FOURNISSEURS AUX PRIX', phrase: 'Nous savons qui nous fournit. Combien cela nous coûte-t-il ?', precision: 'On passe des routes commerciales à la facture, en dollars courants.' },
  'pont-personnes': { kicker: 'DES POURCENTAGES AUX PERSONNES', phrase: 'Derrière les pourcentages, il y a des personnes.', precision: "Combien d'adultes vivent avec le diabète en Mauritanie ?" },
  'pont-verres': { kicker: 'POUR CONCLURE', phrase: 'Vidons maintenant nos trois verres.', precision: 'Trois questions, trois réponses.' }
};
const VERRES = [['Le premier verre', 'Combien consommons-nous ?'], ['Le deuxième verre', 'Qui nous fournit et combien cela coûte ?'], ['Le troisième verre', 'Quel est le véritable impact ?']];
/** Voisins attendus dans le flux : [avant, après] pour chaque version. */
const NEIGHBOURS = {
  complete: { 'pont-histoire': ['histoire-5', 'the-importations'], 'pont-sucre': ['the-kg-hab', 'sucre-importations'], 'pont-prix': ['concentration', 'prix-2020'], 'pont-personnes': ['sante', 'diabete'], 'pont-verres': ['simulation', 'synthese'] },
  courte: { 'pont-histoire': ['histoire-5', 'the-importations'], 'pont-sucre': ['the-kg-hab', 'sucre-importations'], 'pont-prix': ['fournisseurs', 'prix-2020'], 'pont-personnes': ['verre-3', 'diabete'], 'pont-verres': ['diabete', 'synthese'] }
};
const NEXT = { 'pont-histoire': 'the-importations', 'pont-sucre': 'sucre-importations', 'pont-prix': 'prix-2020', 'pont-personnes': 'diabete', 'pont-verres': 'synthese' };
const AMBIENT = ids => ids.map(i => `#slide-${i} .pont-leaf, #slide-${i} .pont-block, #slide-${i} .ps-steam, #slide-${i} .pp-tag { visibility: hidden !important; }`).join(' ');

const rootOf = id => '#slide-' + id;
/** Deux captures « identiques » : tolérance au bruit de tramage GPU (≤ 0,2 % des pixels, écart ≤ 40/255), comme les autres specs (noise). */
const same = d => !!d && d.share <= 0.002 && d.max <= 40;

/** Relevé du DOM d'une passerelle (coordonnées de fenêtre = coordonnées de scène à 1920×1080). */
function snapshot(page, id) {
  return page.evaluate(sel => {
    const root = document.querySelector(sel), cs = e => getComputedStyle(e), op = e => parseFloat(cs(e).opacity);
    const box = e => { const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height, r: b.right, b: b.bottom }; };
    const h1 = root.querySelector('h1'), vis = root.querySelector('.pont-visual');
    // textes lisibles : HTML (nœud texte direct) et SVG (<text>, taille ramenée en px de scène par l'échelle du viewBox)
    const htmlEls = Array.from(root.querySelectorAll('.pont-text *, .pont-visual *')).filter(e => !(e instanceof SVGElement) && !e.closest('.pont-replay') && Array.from(e.childNodes).some(n => n.nodeType === 3 && /\S/.test(n.nodeValue)));
    const svgEls = Array.from(root.querySelectorAll('.pont-visual svg text'));
    const k = e => { const s = e.ownerSVGElement; return s && s.viewBox.baseVal.width ? s.getBoundingClientRect().width / s.viewBox.baseVal.width : 1; };
    const fonts = htmlEls.map(e => ({ t: e.textContent.trim().slice(0, 30), px: parseFloat(cs(e).fontSize) })).concat(svgEls.map(e => ({ t: e.textContent.trim().slice(0, 30), px: parseFloat(cs(e).fontSize) * k(e) })));
    return {
      kicker: root.querySelector('.pont-kicker-text').textContent, phrase: h1.textContent, precision: root.querySelector('.pont-precision').textContent,
      words: Array.from(h1.querySelectorAll('.w')).length,
      h1font: cs(h1).fontFamily, h1size: parseFloat(cs(h1).fontSize), h1box: box(h1), h1lines: Math.round(h1.getBoundingClientRect().height / parseFloat(cs(h1).lineHeight)),
      visBox: box(vis), hidden: Array.from(root.querySelectorAll('[data-anim]')).filter(e => !e.classList.contains('is-in')).length,
      visOpacity: op(vis), running: root.getAnimations({ subtree: true }).filter(a => !(a instanceof CSSTransition) && a.playState === 'running' && a.effect.getComputedTiming().iterations !== Infinity).length,
      fonts, replay: !!root.querySelector('button.pont-replay'), data: { steps: ATAY.engine.get(sel.slice(7)).def.steps }
    };
  }, rootOf(id));
}

async function main() {
  /* ═══ A. enchaînement dans le flux (versions complète et courte) ══════════════════════════════════════════════════════════════════ */
  console.log('A. enchaînement, transition, étapes');
  const { browser, page } = await deck.open({ query: 'test=1' });
  await page.addStyleTag({ content: '#chrome { display: none !important; }' });
  t.ok(await page.evaluate(() => ATAY.engine.scale === 1), 'échelle 1 à 1920×1080');
  for (const v of ['complete', 'courte']) {
    await page.evaluate(v => ATAY.engine.setVersion(v), v);
    const ids = await page.evaluate(() => ATAY.engine.flow().map(s => s.id));
    IDS.forEach(id => {
      const i = ids.indexOf(id), want = NEIGHBOURS[v][id];
      t.ok(i > 0 && ids[i - 1] === want[0] && ids[i + 1] === want[1], `version ${v} : ${id} entre « ${want[0]} » et « ${want[1]} »`, [ids[i - 1], ids[i], ids[i + 1]]);
    });
    const fl = await page.evaluate(() => ATAY.engine.flow().filter(s => /^pont-/.test(s.id)).map(s => [s.id, s.tier, s.kind, s.canva, s.section, s.transition, s.steps]));
    t.ok(fl.length === 5 && fl.every(r => r[1] === 'core' && r[2] === 'content' && r[3] === null && r[5] === 'fade' && r[6] === 0), `version ${v} : les 5 passerelles (tier core, kind content, canva null, fade, 0 étape)`, fl);
  }
  await page.evaluate(() => ATAY.engine.setVersion('complete'));
  const sec = await page.evaluate(() => ATAY.engine.flow().filter(s => /^pont-/.test(s.id)).map(s => s.section));
  t.ok(JSON.stringify(sec) === JSON.stringify([1, 1, 2, 3, 4]), 'sections 1, 1, 2, 3, 4', sec);
  t.ok(RATIO === 24 && Math.round(M.ratio_sucre_the_tonnes) === 24, 'le ratio relu dans resultats.json vaut 24 (calculé et clé ratio_sucre_the_tonnes)', [M.sucre_t / M.the_t, M.ratio_sucre_the_tonnes]);

  /* ═══ B–D. contenu, mise en page, état final, contenu propre (?test) ═════════════════════════════════════════════════════════════ */
  console.log('B–D. textes, mise en page, état final, contenu');
  const S = {};
  for (const id of IDS) {
    await deck.go(page, id, 0); await page.mouse.move(5, 5);
    S[id] = await snapshot(page, id);
    const o = S[id], e = EXPECT[id];
    t.ok(norm(o.kicker) === e.kicker, `${id} : kicker « ${e.kicker} »`, o.kicker);
    t.ok(norm(o.phrase) === norm(e.phrase), `${id} : phrase exacte`, o.phrase);
    t.ok(norm(o.precision) === norm(e.precision), `${id} : précision exacte`, o.precision);
    t.ok(o.words === e.phrase.replace(/ ([?:])/g, NB + '$1').split(' ').length, `${id} : phrase découpée mot à mot (${o.words} mots)`, o.words);
    t.ok(/Vidaloka/.test(o.h1font) && o.h1size >= 80 && o.h1size <= 96, `${id} : phrase en Vidaloka ${o.h1size} px (80–96)`, [o.h1font, o.h1size]);
    t.ok(o.h1box.w <= 1100.5 && near(o.h1box.x, 272, 0.6), `${id} : phrase à gauche (x 272), ≤ 1 100 px de large (${Math.round(o.h1box.w)})`, o.h1box);
    t.ok(o.h1lines <= 3, `${id} : phrase sur ≤ 3 lignes (${o.h1lines})`, o.h1lines);
    t.ok(o.fonts.length > 0 && o.fonts.every(f => f.px >= 21.5), `${id} : tous les textes ≥ 22 px de scène (${o.fonts.length} textes)`, o.fonts.filter(f => f.px < 21.5));
    t.ok(o.visBox.x >= 0 && o.visBox.r <= 1920 && o.visBox.b <= 1080 && o.h1box.b < o.visBox.y + 10, `${id} : visuel dans la scène, sous le texte`, [o.visBox, o.h1box.b]);
    t.ok(o.hidden === 0 && o.visOpacity === 1 && o.running === 0, `${id} : état final complet et immobile (rien de caché, aucune animation)`, [o.hidden, o.visOpacity, o.running]);
    t.ok(o.replay && o.data.steps === 0, `${id} : bouton « Rejouer », 0 étape`);
    const def = await page.evaluate(i => { const d = ATAY.engine.get(i).def; return { predict: !!d.predict, title: d.title, short: d.short, duration: d.duration }; }, id);
    t.ok(!def.predict && norm(def.title) === norm(e.phrase) && def.short && def.duration === 10, `${id} : pas de predict, titre = phrase, libellé court, 10 s`, def);
    const note = await page.evaluate(i => ATAY.notes && ATAY.notes[i], id);
    t.ok(note && note.duree === 10 && norm(note.a_dire).startsWith(norm(e.phrase)) && note.origine, `${id} : notes de l'orateur présentes (data/pont_notes.js chargé après notes.js)`, note && note.a_dire);
  }
  // éléments propres à chaque passerelle
  await deck.go(page, 'pont-histoire', 0);
  const h = await page.evaluate(() => {
    const r = document.querySelector('#slide-pont-histoire');
    const tea = ATAY.data['the-importations'].tea;
    return { dots: Array.from(r.querySelectorAll('.ph-dot')).map(d => [+d.dataset.year, +d.dataset.value]), line: !!r.querySelector('.ph-line'), area: !!r.querySelector('.ph-area'),
      pills: Array.from(r.querySelectorAll('.ph-pill')).map(e => e.textContent), img: r.querySelector('.ph-photo img').getAttribute('src'), labels: Array.from(r.querySelectorAll('.ph-labels text')).map(e => e.textContent),
      ticks: Array.from(r.querySelectorAll('.ph-base text')).map(e => e.textContent), tea: tea.map(d => [d.year, d.tonnes]) };
  });
  t.ok(h.dots.length === 11 && h.dots[0][0] === 2015 && h.dots[10][0] === 2025 && JSON.stringify(h.dots) === JSON.stringify(h.tea), 'pont-histoire : courbe de 11 points (2015–2025) = ATAY.data[the-importations]', h.dots);
  t.ok(near(h.dots[0][1], J.descriptif_volumes_2015_2025.the.quantite_min_t, 0.5) && near(h.dots[10][1], J.descriptif_volumes_2015_2025.the.quantite_max_t, 0.5), 'pont-histoire : premier et dernier point = minimum et maximum de resultats.json (11 579 t, 19 625 t)', [h.dots[0], h.dots[10]]);
  t.ok(h.labels.map(norm).join('|') === norm(`${fr(J.descriptif_volumes_2015_2025.the.quantite_min_t)} t|${fr(J.descriptif_volumes_2015_2025.the.quantite_max_t)} t`), 'pont-histoire : valeurs « 11 579 t » et « 19 625 t »', h.labels);
  t.ok(h.ticks.join('|') === '2015|2025*', 'pont-histoire : repères 2015 et 2025*', h.ticks);
  t.ok(h.pills.join('|') === 'Le rituel|Les chiffres' && /hist-tradition\.jpg$/.test(h.img) && h.line && h.area, 'pont-histoire : photo hist-tradition « Le rituel », carte « Les chiffres », courbe et aire', [h.pills, h.img]);

  const su = await (async () => { await deck.go(page, 'pont-sucre', 0); return page.evaluate(() => { const r = document.querySelector('#slide-pont-sucre'); return {
    cubes: r.querySelectorAll('.ps-cube').length, count: r.querySelector('.ps-count').textContent, cap: r.querySelector('.ps-cap').textContent, token: r.querySelector('.ps-token').textContent, glass: !!r.querySelector('.pg-liquid'),
    clip: getComputedStyle(r.querySelector('.pg-liquid')).clipPath, arrows: r.querySelectorAll('.pont-arrow').length, rows: new Set(Array.from(r.querySelectorAll('.ps-cube')).map(c => c.style.top)).size, glassBox: (b => [b.left, b.right])(r.querySelector('.ps-glass').getBoundingClientRect()) }; }); })();
  t.ok(su.cubes === RATIO && su.rows === 3, `pont-sucre : ${RATIO} cubes de sucre (3 rangées)`, [su.cubes, su.rows]);
  t.ok(norm(su.count) === `× ${RATIO}` && norm(su.cap) === `${RATIO} kg de sucre` && norm(su.token).startsWith('1 kg'), 'pont-sucre : compteur « × 24 », légende « 24 kg de sucre », jeton « 1 kg de thé »', [su.count, su.cap, su.token]);
  t.ok(su.glass && /inset\(0(%|px)/.test(su.clip) && su.arrows === 2, 'pont-sucre : verre plein au centre, deux flèches pointillées', [su.clip, su.arrows]);

  const pr = await (async () => { await deck.go(page, 'pont-prix', 0); return page.evaluate(() => { const r = document.querySelector('#slide-pont-prix'), W = ATAY.data.world;
    return { lands: r.querySelectorAll('.pp-land').length, nW: W.features.length, arcs: Array.from(r.querySelectorAll('.pp-arc')).map(a => [a.dataset.iso, a.dataset.product, a.getAttribute('stroke')]), mrt: r.querySelectorAll('.pp-land.is-mrt').length,
      sup: Array.from(r.querySelectorAll('.pp-land.is-supplier')).map(e => e.dataset.iso).sort(), tag: r.querySelector('.pp-tag').textContent.trim(), labels: Array.from(r.querySelectorAll('.pp-labels text')).map(e => e.textContent) }; }); })();
  t.ok(pr.lands === pr.nW && pr.lands > 150 && pr.mrt === 1, `pont-prix : fond de carte ATAY.data.world (${pr.lands} pays), Mauritanie colorée`, [pr.lands, pr.nW, pr.mrt]);
  t.ok(pr.arcs.length === 2 && pr.arcs.some(a => a[0] === 'BRA' && a[1] === 'sucre') && pr.arcs.some(a => a[0] === 'CHN' && a[1] === 'thé') && JSON.stringify(pr.sup) === '["BRA","CHN"]', 'pont-prix : 2 arcs vers la Mauritanie (Chine/thé, Brésil/sucre), pays fournisseurs teintés', [pr.arcs, pr.sup]);
  t.ok(pr.tag === '$' && pr.labels.map(norm).join('|') === 'Brésil · sucre|Chine · thé|Mauritanie', 'pont-prix : étiquette « $ », étiquettes Brésil · sucre, Chine · thé, Mauritanie', [pr.tag, pr.labels]);

  const pe = await (async () => { await deck.go(page, 'pont-personnes', 0); return page.evaluate(() => { const r = document.querySelector('#slide-pont-personnes'), v = r.querySelector('.pont-visual');
    return { people: r.querySelectorAll('.pe-person').length, fills: new Set(Array.from(r.querySelectorAll('.pe-person')).map(p => getComputedStyle(p).color)).size, digits: (v.textContent.match(/\d/g) || []).length, pct: r.querySelector('.pe-pct').textContent, pills: Array.from(r.querySelectorAll('.pe-pill')).map(e => e.textContent), aria: r.querySelector('.pe-grid').getAttribute('aria-label'), tabs: r.querySelectorAll('.pe-person[tabindex]').length }; }); })();
  t.ok(pe.people === 16 && pe.fills === 1, 'pont-personnes : 16 silhouettes, une seule couleur (aucune mise en évidence = aucune proportion)', [pe.people, pe.fills]);
  t.ok(pe.digits === 0 && !/\d/.test(pe.aria) && pe.pct === '%' && pe.pills.join('|') === 'Les pourcentages|Les personnes', 'pont-personnes : aucun chiffre dans le visuel, « % » puis « Les personnes »', pe);

  const ve = await (async () => { await deck.go(page, 'pont-verres', 0); return page.evaluate(() => { const r = document.querySelector('#slide-pont-verres');
    return { cols: Array.from(r.querySelectorAll('.pv-col')).map(c => [c.querySelector('.pv-label').textContent, c.querySelector('.pv-q').textContent, getComputedStyle(c.querySelector('.pg-liquid')).clipPath]),
      sections: ATAY.sections.filter(s => s.n >= 1 && s.n <= 3).map(s => [s.label, s.q]) }; }); })();
  t.ok(ve.cols.length === 3 && ve.cols.every((c, i) => norm(c[0]) === VERRES[i][0] && norm(c[1]) === VERRES[i][1]), 'pont-verres : 3 verres, chacun avec SON titre et SA question d\'origine', ve.cols);
  t.ok(JSON.stringify(ve.sections.map(s => s.map(norm))) === JSON.stringify(VERRES), 'pont-verres : titres et questions = ATAY.sections (js/order.js)', ve.sections);
  t.ok(ve.cols.every(c => /inset\(9\d(\.\d+)?%/.test(c[2])), 'pont-verres : état final = verres vidés (il ne reste qu\'un fond de thé)', ve.cols.map(c => c[2]));

  /* ═══ F. interactions (info-bulles, mises en évidence) ═══════════════════════════════════════════════════════════════════════════ */
  console.log('F. interactions');
  const hover = async (sel, o = {}) => {
    // point visé : centre de l'élément, ou (o.onPath) milieu du tracé d'un <path> (un arc ne passe pas par le centre de sa boîte)
    const b = await page.evaluate(([s, i, onPath]) => {
      const el = document.querySelectorAll(s)[i || 0];
      if (onPath) { const m = el.getScreenCTM(), p = el.getPointAtLength(el.getTotalLength() * 0.5); return { x: m.a * p.x + m.c * p.y + m.e, y: m.b * p.x + m.d * p.y + m.f }; }
      const e = el.getBoundingClientRect(); return { x: e.left + e.width / 2, y: e.top + e.height / 2 };
    }, [sel, o.i, !!o.onPath]);
    await page.mouse.move(5, 5); await page.mouse.move(b.x, b.y, { steps: 3 }); await page.waitForTimeout(o.wait || 450); return b;
  };
  const tip = id => page.evaluate(s => { const e = document.querySelector(s + ' .atay-tip.is-on'); if (!e) return null; const b = e.getBoundingClientRect(); return { text: e.textContent, in: b.left >= -1 && b.top >= -1 && b.right <= 1921 && b.bottom <= 1081 }; }, rootOf(id));

  await deck.go(page, 'pont-histoire', 0);
  await hover('#slide-pont-histoire .ph-hit[data-year="2020"]');
  let tp = await tip('pont-histoire');
  const lab2020 = await page.evaluate(() => ATAY.data['the-importations'].tea.find(d => d.year === 2020).label);
  t.ok(tp && tp.in && /2020/.test(tp.text) && norm(tp.text).includes(norm(lab2020)) && /−14,9/.test(tp.text), 'pont-histoire : survol du point 2020 = infobulle (année, 15 806 t, −14,9 %) dans la scène', tp);
  await hover('#slide-pont-histoire .ph-hit[data-year="2025"]');
  tp = await tip('pont-histoire');
  t.ok(tp && /2025\*/.test(tp.text) && /provisoire/.test(tp.text), 'pont-histoire : le point 2025 signale « provisoire »', tp);
  await page.mouse.move(5, 5); await page.waitForTimeout(250);
  t.ok(!(await tip('pont-histoire')), 'pont-histoire : l\'infobulle disparaît quand la souris part');
  await page.focus('#slide-pont-histoire .ph-hit[data-year="2016"]'); await page.waitForTimeout(300);
  tp = await tip('pont-histoire'); t.ok(tp && /2016/.test(tp.text), 'pont-histoire : focus clavier d\'un point = même infobulle', tp);
  await page.evaluate(() => document.activeElement.blur());

  await deck.go(page, 'pont-sucre', 0);
  await hover('#slide-pont-sucre .ps-token');
  tp = await tip('pont-sucre');
  t.ok(tp && tp.in && tp.text.includes(`${RATIO}`) && tp.text.includes(fr(M.the_t)) && tp.text.includes(fr(M.sucre_t)), `pont-sucre : survol du jeton = infobulle (24 ; ${fr(M.the_t)} t de thé, ${fr(M.sucre_t)} t de sucre)`, tp);
  await hover('#slide-pont-sucre .ps-cube', { i: 5 });
  tp = await tip('pont-sucre');
  const ty = await page.evaluate(() => getComputedStyle(document.querySelectorAll('#slide-pont-sucre .ps-cube')[5]).translate);
  t.ok(tp && /-7px|-6\.\d+px|-7\.\d+px/.test(ty) , 'pont-sucre : un cube survolé se soulève (−7 px) et la pile montre l\'infobulle', [ty, tp && tp.text.slice(0, 40)]);

  await deck.go(page, 'pont-prix', 0);
  await hover('#slide-pont-prix .pp-arc-hit[data-iso="CHN"]', { wait: 500, onPath: true });
  tp = await tip('pont-prix'); t.ok(tp && tp.in && tp.text.includes(fr(CHINE, 1)) && /Chine/.test(tp.text), `pont-prix : survol de l'arc de la Chine = ${fr(CHINE, 1)} % de la valeur du thé`, tp);
  await hover('#slide-pont-prix .pp-arc-hit[data-iso="BRA"]', { wait: 500, onPath: true });
  tp = await tip('pont-prix'); t.ok(tp && tp.in && tp.text.includes(fr(BRESIL, 1)) && /Brésil/.test(tp.text), `pont-prix : survol de l'arc du Brésil = ${fr(BRESIL, 1)} % de la valeur du sucre`, tp);
  await hover('#slide-pont-prix .pp-tag');
  tp = await tip('pont-prix'); t.ok(tp && tp.in && tp.text.includes(`${FACTURE}`) && /USD/.test(tp.text), `pont-prix : survol de l'étiquette = facture 2024 (${FACTURE} M USD)`, tp);

  await deck.go(page, 'pont-personnes', 0);
  await hover('#slide-pont-personnes .pe-person', { i: 3 });
  const pp = await page.evaluate(() => { const c = getComputedStyle(document.querySelectorAll('#slide-pont-personnes .pe-person')[3]); return [c.translate, c.color]; });
  t.ok(/-10px/.test(pp[0]) && pp[1] === 'rgb(5, 96, 45)', 'pont-personnes : une silhouette survolée se soulève et passe au vert profond (sans infobulle ni chiffre)', pp);
  t.ok(!(await tip('pont-personnes')), 'pont-personnes : aucune infobulle (aucun chiffre à afficher)');

  await deck.go(page, 'pont-verres', 0);
  await hover('#slide-pont-verres .pv-col', { i: 1 });
  const vv = await page.evaluate(() => { const c = document.querySelectorAll('#slide-pont-verres .pv-col')[1]; return [getComputedStyle(c.querySelector('.pv-glass')).translate, getComputedStyle(c.querySelector('.pv-label')).color]; });
  t.ok(/-12px/.test(vv[0]) && vv[1] === 'rgb(100, 139, 51)', 'pont-verres : le verre survolé se soulève, son titre passe en olive', vv);
  await page.mouse.move(5, 5);
  const e0 = deck.errors(page);
  t.ok(e0.length === 0, 'console propre (?test)', e0);
  await browser.close();

  /* ═══ E. entrée animée, rejeu (clic, clavier), arrivée par la gauche ═════════════════════════════════════════════════════════ */
  console.log('E. entrée animée, rejeu, retour par la gauche');
  const A = await deck.open({ query: 'speed=0.25' });
  const pa = A.page;
  await pa.addStyleTag(L.hideAmbient(AMBIENT(IDS)));
  await pa.evaluate(() => ATAY.engine.go('title', 0, { animate: false }));
  const probe = id => pa.evaluate(sel => {
    const r = document.querySelector(sel), vis = r.querySelector('.pont-visual');
    const kids = Array.from(vis.querySelectorAll('*')).filter(e => !e.closest('.pont-replay') && !e.closest('.ps-steam'));       // la vapeur ambiante (boucle) est exclue
    const running = r.getAnimations({ subtree: true }).filter(a => !(a instanceof CSSTransition) && a.effect && a.effect.getComputedTiming().iterations !== Infinity && !a.effect.target.closest('.pont-replay') && !a.effect.target.closest('.ps-steam'));
    const op = e => { let o = 1; for (let n = e; n && n !== vis.parentNode; n = n.parentElement) o *= parseFloat(getComputedStyle(n).opacity); return o; };
    return { visIn: vis.classList.contains('is-in'), hiddenKids: kids.filter(e => op(e) < 0.05).length, kids: kids.length, running: running.length, words: Array.from(r.querySelectorAll('.pont-phrase .w.is-in')).length, state: document.body.dataset.state };
  }, rootOf(id));
  for (const id of IDS) {
    const play = async () => { await pa.evaluate(i => ATAY.engine.go(i, 0, { animate: true, quiz: false }), id); };
    await play();
    const early = await probe(id);                 // juste après la transition (≈ 0,7 s nominales) : le visuel n'a pas encore commencé
    t.ok(early.hiddenKids > early.kids * 0.5 && early.running > 3, `${id} : à l'entrée le visuel est encore caché (${early.hiddenKids}/${early.kids} éléments) et ses animations sont programmées (${early.running})`, early);
    await deck.settle(pa, 40000); await pa.waitForTimeout(250);
    const fin = await probe(id);
    t.ok(fin.hiddenKids === 0 && fin.running === 0, `${id} : fin de l'entrée = tout visible, plus aucune animation (${fin.kids} éléments)`, fin);
    const imgA = await pa.screenshot();
    // rejeu par clic sur le visuel (zone libre : le bord haut-gauche du visuel)
    const pt = await pa.evaluate(sel => { const b = document.querySelector(sel + ' .pont-visual').getBoundingClientRect(); return { x: b.left + 8, y: b.top + 8 }; }, rootOf(id));
    await pa.mouse.click(pt.x, pt.y); await pa.waitForTimeout(120);
    const clicked = await probe(id), st1 = await deck.state(pa);
    t.ok(clicked.running > 3 && st1.id === id && st1.step === 0, `${id} : un clic sur le visuel rejoue l'animation (${clicked.running} animations), sans changer de slide`, [clicked, st1.id]);
    await deck.settle(pa, 40000); await pa.mouse.move(2, 2); await deck.settle(pa, 20000); await pa.waitForTimeout(250);
    const imgB = await pa.screenshot(), d = L.pixelDiff(imgA, imgB);
    t.ok(same(d), `${id} : après le rejeu le rendu est identique à celui de l'entrée`, d);
    // rejeu au clavier : focus sur « Rejouer » puis Entrée
    await pa.focus(rootOf(id) + ' .pont-replay'); await pa.keyboard.press('Enter'); await pa.waitForTimeout(120);
    const kb = await probe(id), st2 = await deck.state(pa);
    t.ok(kb.running > 3 && st2.id === id, `${id} : Entrée sur « Rejouer » rejoue l'animation sans changer de slide`, [kb.running, st2.id]);
    await deck.settle(pa, 40000); await pa.evaluate(() => document.activeElement && document.activeElement.blur());
    // arrivée par la gauche : slide suivante puis retour → état final immédiat = rendu de l'entrée animée
    await pa.evaluate(([n]) => ATAY.engine.go(n, 0, { animate: false }), [NEXT[id]]); await deck.settle(pa);
    await pa.evaluate(() => ATAY.engine.prev({ animate: false })); await deck.settle(pa); await pa.mouse.move(2, 2); await deck.settle(pa, 20000); await pa.waitForTimeout(200);
    const back = await probe(id), st3 = await deck.state(pa);
    t.ok(st3.id === id && back.hiddenKids === 0 && back.running === 0 && back.visIn, `${id} : arrivée par la gauche = état final immédiat (rien de caché, rien qui bouge)`, [st3.id, back]);
    const imgC = await pa.screenshot(), d2 = L.pixelDiff(imgA, imgC);
    t.ok(same(d2), `${id} : l'état d'arrivée par la gauche est identique à la fin de l'entrée animée`, d2);
    await pa.evaluate(() => ATAY.engine.go('title', 0, { animate: false }));
  }
  const eA = deck.errors(pa); t.ok(eA.length === 0, 'console propre (entrées animées, rejeux)', eA);
  await A.browser.close();

  /* ═══ G. ?print, mouvement réduit, échelles ═══════════════════════════════════════════════════════════════════════════════════ */
  console.log('G. print, mouvement réduit, échelles');
  const P = await deck.open({ query: 'print' });
  await P.page.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 30000 });
  for (const id of IDS) {
    const o = await snapshot(P.page, id);
    t.ok(o.hidden === 0 && o.visOpacity === 1 && o.running === 0, `?print : ${id} en état final complet, sans mouvement`, [o.hidden, o.visOpacity, o.running]);
  }
  const eP = deck.errors(P.page); t.ok(eP.length === 0, 'console propre (?print)', eP);
  await P.browser.close();

  const R = await deck.open({ query: 'anim=0', reducedMotion: true });
  await R.page.addStyleTag({ content: '#chrome { display: none !important; }' });
  for (const id of IDS) {
    await R.page.evaluate(i => ATAY.engine.go(i, 0, { animate: true, quiz: false }), id); await deck.settle(R.page);
    const o = await snapshot(R.page, id);
    const nAnim = () => R.page.evaluate(s => document.querySelector(s).getAnimations({ subtree: true }).filter(a => !(a instanceof CSSTransition)).length, rootOf(id));
    const loops = await nAnim();
    t.ok(o.hidden === 0 && o.visOpacity === 1 && o.running === 0 && loops === 0, `mouvement réduit : ${id} directement à l'état final, aucune animation ni boucle`, [o.hidden, o.visOpacity, o.running, loops]);
    await R.page.mouse.click(+o.visBox.x + 8, +o.visBox.y + 8); await R.page.waitForTimeout(100);
    t.ok((await nAnim()) === 0, `mouvement réduit : ${id} — le clic sur le visuel ne lance aucune animation`);
  }
  const eR = deck.errors(R.page); t.ok(eR.length === 0, 'console propre (mouvement réduit)', eR);
  await R.browser.close();

  // échelles : même mise en page à 1280×720 et 2560×1440 (captures comparées après remise à l'échelle)
  const ref = {};
  const shots = async (w, h) => {
    const X = await deck.open({ query: 'test=1', w, h });
    await X.page.addStyleTag({ content: '#chrome { display: none !important; } ' + AMBIENT(IDS) });
    const out = {};
    for (const id of IDS) { await deck.go(X.page, id, 0); await X.page.mouse.move(2, 2); out[id] = await X.page.screenshot(); }
    const e = deck.errors(X.page); await X.browser.close(); return { out, e };
  };
  const base = await shots(1920, 1080);
  for (const [w, h] of [[1280, 720], [2560, 1440]]) {
    const s = await shots(w, h);
    for (const id of IDS) { const d = L.pixelDiff(base.out[id], s.out[id]); t.ok(d && d.mean < 2.5, `${w}×${h} : ${id} identique à 1920×1080 (écart moyen ${d ? d.mean.toFixed(2) : '?'}/255)`, d); }
    t.ok(s.e.length === 0, `console propre (${w}×${h})`, s.e);
  }
  t.ok(base.e.length === 0, 'console propre (1920×1080)', base.e);

  process.exit(t.done());
}
main().catch(e => { console.error(e); process.exit(1); });
