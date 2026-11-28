#!/usr/bin/env node
/* Vérification de la slide « sante » (obésité et diabète, deux panneaux) — node tools/qa/specs/sante.check.js
   Relit le DOM (?test, 1920×1080) et le compare à tools/reference/chart_specs/sante.md (§3, §4, §6, §10) avec des valeurs lues
   INDÉPENDAMMENT dans data_prep/sante_oms.csv et resultats.json (pas dans data/sante.js) : titre, légende, source, 35 + 33 repères par série
   (valeurs OMS brutes, bornes de la zone d'incertitude), échelle 0–32 identique, années de fin différentes (2024 / 2022), zone sous les
   courbes, pointillé et épaisseurs, étiquettes de fin (texte, ordre, sans chevauchement), étiquettes de départ, note « zone orange »,
   titres de panneau, graduations, panneau olive (13 %, 3 points, aucune formule causale), état à chaque étape (panneau de droite atténué
   à l'état 0), règle verticale SYNCHRONISÉE + info-bulle (souris, clavier), légende cliquable (« Monde » dans les deux panneaux, jamais
   les deux courbes masquées, zones d'incertitude), aller-retour d'étapes (statique et ANIMÉ comparés pixel à pixel), ?print,
   prefers-reduced-motion, 1280×720 et 2560×1440, predict, fuites, console propre. Code de sortie ≠ 0 si un test échoue. */
const L = require('./_extras-c-lib');
const { deck, norm, rgb } = L;
const t = L.tester('sante');
const R = '#slide-sante';
const RES = L.readJson('data_prep/resultats.json'), SA = RES.sante, BIL = RES.bilan_fao_2023;
const CSV = L.readCsv('data_prep/sante_oms.csv');
const INDIC = { obesity: 'obesite_adultes_pct', diabetes: 'diabete_prevalence_pct' };
const rows = (panel, zone) => CSV.filter(r => r.indicateur === INDIC[panel] && r.zone === zone && r.tranche_age === '18+' && +r.annee >= 1990).map(r => ({ year: +r.annee, v: +r.valeur, lo: +r.borne_basse, hi: +r.borne_haute }));
const EXPECT = { obesity: { mauritanie: rows('obesity', 'Mauritanie'), monde: rows('obesity', 'Monde') }, diabetes: { mauritanie: rows('diabetes', 'Mauritanie'), monde: rows('diabetes', 'Monde') } };
const LAST = { obesity: 2024, diabetes: 2022 }, XT = { obesity: ['1990', '2000', '2010', '2024'], diabetes: ['1990', '2000', '2010', '2022'] };
const f1 = v => L.fr(v, 1);

const TITLE = `Le sucre fournit ${BIL.sucre_part_calories_pct} % de nos calories ; l'obésité adulte a été multipliée par ${f1(SA.obesite_x_1990_2024)} depuis 1990`;
const CAPTION = "Prévalence chez les adultes (%), standardisée sur l'âge, Mauritanie et monde ; zone orange : intervalle d'incertitude de l'OMS";
const SOURCE = "OMS, Global Health Observatory (API GHO), estimations standardisées sur l'âge, 1990–2024 ; traitement du diabète : 30 ans et plus. FAOSTAT FBS 2023 (calories). Calculs de l'auteur.";
const KPI = `${BIL.sucre_part_calories_pct} %`, KPI_LABEL = `des calories disponibles viennent du sucre (seuil OMS : ${SA.seuil_oms_pct_calories} %)`;
const POINTS = [
  `Obésité : ${f1(SA.obesite_1990)} % → ${f1(SA.obesite_2024)} % (1990–2024), au-dessus du monde (${f1(SA.obesite_monde_2024)} %).`,
  `Diabète : ${f1(SA.diabete_1990)} % → ${f1(SA.diabete_2022)} %, encore sous le monde (${f1(SA.diabete_monde_2022)} %), mais ${Math.round(SA.traitement_2022)} % seulement des diabétiques traités (monde ${Math.round(SA.traitement_monde_2022)} %).`,
  "Prudence : corrélation n'est pas causalité ; les calories FAO sont une disponibilité, pas une ingestion mesurée."
];

/** Relevé du DOM de la slide à l'état courant (coordonnées de fenêtre = coordonnées de scène à 1920×1080). */
function snapshot(page) {
  return page.evaluate(sel => {
    const root = document.querySelector(sel), N = s => String(s || '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
    const rc = e => { const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height, l: b.left, t: b.top, r: b.right, b: b.bottom }; };
    const cs = e => getComputedStyle(e);
    const pts = Array.from(root.querySelectorAll('.h-point'));
    const panels = Array.from(root.querySelectorAll('.x-panel')).map(p => {
      const id = p.dataset.panel, q = s => p.querySelector(s), qa = s => Array.from(p.querySelectorAll(s));
      const clipW = sid => { const e = document.querySelector('#sante-clip-' + id + '-' + sid + ' rect'); return e ? +e.getAttribute('width') : -1; };
      const band = q('.x-band-path'), bandBox = rc(band);
      return {
        id, box: rc(p), title: q('.x-panel-title').textContent, titleWeight: cs(q('.x-panel-title')).fontWeight, titleSize: parseFloat(cs(q('.x-panel-title')).fontSize),
        frameOp: parseFloat(cs(q('.x-frame')).opacity),
        yTicks: qa('.axis-y .tick text').map(e => e.textContent), xTicks: qa('.axis-x .tick text').map(e => e.textContent), tickSizes: qa('.axis .tick text').map(e => parseFloat(cs(e).fontSize)),
        grid: qa('.grid line').map(e => rc(e).y), gridW: qa('.grid line').map(e => rc(e).w),
        pts: qa('.x-pt').map(e => ({ series: e.dataset.series, year: +e.dataset.year, value: +e.dataset.value, low: e.dataset.low === undefined ? null : +e.dataset.low, high: e.dataset.high === undefined ? null : +e.dataset.high, x: rc(e).x, y: rc(e).y })),
        lines: qa('.x-line').map(e => ({ series: e.dataset.series, stroke: e.getAttribute('stroke'), w: +e.getAttribute('stroke-width'), dash: e.getAttribute('stroke-dasharray'), nopoints: e.getAttribute('d').split('L').length })),
        band: { fill: band.getAttribute('fill'), alpha: +band.getAttribute('fill-opacity'), top: bandBox.t, bottom: bandBox.b, l: bandBox.l, r: bandBox.r },
        order: qa('.x-band, .x-dim').map(e => e.getAttribute('class').split(' ')[0] + ':' + (e.dataset.series || '')),
        labels: qa('.x-lab').map(e => { const tx = e.querySelector('text'); return { series: e.dataset.series, lines: Array.from(e.querySelectorAll('.x-lab-text text')).map(x => x.textContent), fill: cs(tx).fill, weight: cs(tx).fontWeight, size: parseFloat(cs(tx).fontSize), idle: e.classList.contains('is-idle'), off: e.classList.contains('is-off'), pressed: e.getAttribute('aria-pressed'), tab: e.getAttribute('tabindex'), box: rc(e.querySelector('.x-lab-text')), op: parseFloat(cs(e.querySelector('.x-lab-in')).opacity) }; }),
        start: { text: q('.x-start').textContent, fill: cs(q('.x-start')).fill, weight: cs(q('.x-start')).fontWeight, size: parseFloat(cs(q('.x-start')).fontSize), box: rc(q('.x-start')), op: parseFloat(cs(q('.x-start')).opacity) },
        clip: { mauritanie: clipW('mauritanie'), monde: clipW('monde') },
        dimOff: qa('.x-dim').map(e => e.dataset.series + ':' + e.classList.contains('is-off')), bandOff: q('.x-band').classList.contains('is-off'),
        dimOp: qa('.x-dim').map(e => e.dataset.series + ':' + parseFloat(cs(e).opacity)),
        guide: { op: parseFloat(q('.x-guide').getAttribute('opacity')), x: rc(q('.x-guide')).x }, cur: qa('.x-cur circle').map(e => +e.getAttribute('opacity')),
        hitTab: q('.x-hit').getAttribute('tabindex')
      };
    });
    const note = root.querySelectorAll('.x-note'), nt = root.querySelector('.x-note-text');
    return {
      title: N(root.querySelector('.h-title').textContent), caption: N(root.querySelector('.x-caption').textContent), source: N(root.querySelector('.h-source').textContent),
      current: Array.from(root.querySelectorAll('.hv-nav-link.is-current')).map(e => N(e.textContent)),
      panels, chartBox: rc(root.querySelector('.h-chart')), panelBox: rc(root.querySelector('.h-panel')),
      note: { count: note.length, text: N(nt.textContent), fill: cs(nt).fill, size: parseFloat(cs(nt).fontSize), box: rc(note[0]), idle: note[0].classList.contains('is-idle'), off: note[0].classList.contains('is-off'), pressed: note[0].getAttribute('aria-pressed'), inB: note[0].closest('.x-panel').dataset.panel },
      kpi: N(root.querySelector('.h-kpi').textContent), kpiLabel: N(root.querySelector('.h-kpi-label').textContent),
      points: pts.map(e => N(e.querySelector('.hv-point-text').textContent)), pointIn: pts.map(e => e.classList.contains('is-in')),
      all: N(root.textContent), hint: 'none'
    };
  }, R);
}
const P = (s, id) => s.panels.find(p => p.id === id);
const yOf = (p, v) => { const y0 = p.grid[0], y30 = p.grid[p.grid.length - 1]; return y0 - v / 30 * (y0 - y30); };     // l'ordre du DOM est 0 → 30 (de bas en haut)
const pt = (p, series, year) => p.pts.find(x => x.series === series && x.year === year);

async function main() {
  let { browser, page } = await deck.open({ query: 'test=1' });

  /* ═══ A. Contenu fidèle à l'état final (étape 2) ═══════════════════════════════════════════════════════════ */
  t.section('A. état final : textes, séries, bornes, étiquettes, échelle');
  await deck.go(page, 'sante', 2);
  let s = await snapshot(page);
  t.ok(norm(s.title) === norm(TITLE), 'titre exact', s.title);
  t.ok(norm(s.caption) === norm(CAPTION), 'légende d’origine (« standardisée sur l’âge », zone orange) conservée', s.caption);
  t.ok(norm(s.source) === norm(SOURCE), 'source d’origine conservée', s.source);
  t.ok(s.current.join() === '3e verre', 'navigation : « 3e verre » est le verre courant', s.current);
  t.ok(s.panels.length === 2, 'deux panneaux (obésité, diabète)');
  t.ok(P(s, 'obesity').title === 'Obésité des adultes (IMC ≥ 30), %' && P(s, 'diabetes').title === 'Diabète des adultes (18 ans +), %', 'titres de panneau exacts', s.panels.map(p => p.title));
  t.ok(s.panels.every(p => p.titleWeight === '700' && p.titleSize >= 26), 'titres de panneau en gras, ≥ 26 px');
  const pA = P(s, 'obesity'), pB = P(s, 'diabetes');
  t.near(pA.box.w, pB.box.w, 1.5, 'les deux panneaux ont la même largeur');
  for (const id of ['obesity', 'diabetes']) {
    const p = P(s, id);
    t.ok(p.yTicks.join() === ['0', '5', '10', '15', '20', '25', '30'].join(), `${id} : graduations y 0…30 (pas de « 35 »), dans CHAQUE panneau`, p.yTicks);
    t.ok(p.xTicks.join() === XT[id].join(), `${id} : graduations x ${XT[id].join(', ')}`, p.xTicks);
    t.ok(p.tickSizes.every(v => v >= 22), `${id} : graduations ≥ 22 px`);
    t.ok(p.grid.length === 7, `${id} : 7 lignes de grille`, p.grid.length);
    for (const series of ['mauritanie', 'monde']) {
      const ex = EXPECT[id][series], got = p.pts.filter(x => x.series === series);
      t.ok(got.length === ex.length && ex.length === (id === 'obesity' ? 35 : 33), `${id} ${series} : ${ex.length} repères (années 1990–${LAST[id]})`, [got.length, ex.length]);
      let bad = 0, badPos = 0, badBand = 0;
      ex.forEach(r => {
        const g = got.find(x => x.year === r.year);
        if (!g || Math.abs(g.value - r.v) > 1e-6) bad++;
        if (g && Math.abs(g.y - yOf(p, r.v)) > 1.5) badPos++;
        if (series === 'mauritanie' && g && (Math.abs(g.low - r.lo) > 1e-6 || Math.abs(g.high - r.hi) > 1e-6)) badBand++;
      });
      t.ok(bad === 0, `${id} ${series} : valeurs OMS brutes identiques au CSV`, bad);
      t.ok(badPos === 0, `${id} ${series} : position verticale sur l’échelle 0–32 (±1,5 px)`, badPos);
      if (series === 'mauritanie') t.ok(badBand === 0, `${id} : bornes d’incertitude identiques au CSV`, badBand);
      else t.ok(got.every(g => g.low === null && g.high === null), `${id} : pas de borne pour le monde`);
    }
    // zone d'incertitude : Mauritanie seulement, sous les courbes, #E9D3B5 à 60 %
    const hiMax = Math.max(...EXPECT[id].mauritanie.map(r => r.hi)), loMin = Math.min(...EXPECT[id].mauritanie.map(r => r.lo));
    t.near(p.band.top, yOf(p, hiMax), 1.5, `${id} : sommet de la zone = borne haute maximale`); t.near(p.band.bottom, yOf(p, loMin), 1.5, `${id} : bas de la zone = borne basse minimale`);
    t.ok(p.band.fill === '#E9D3B5' && Math.abs(p.band.alpha - 0.6) < 1e-9, `${id} : zone #E9D3B5 à 60 % d’opacité`, [p.band.fill, p.band.alpha]);
    t.ok(p.order.join() === 'x-band:,x-dim:monde,x-dim:mauritanie', `${id} : ordre de dessin zone → monde → Mauritanie (zone sous les deux courbes)`, p.order);
    const lw = Object.fromEntries(p.lines.map(l => [l.series, l]));
    t.ok(lw.monde.dash && !lw.mauritanie.dash, `${id} : seule la courbe du monde est en pointillé`, p.lines.map(l => l.dash));
    const [dash, gap] = String(lw.monde.dash).split(' ').map(Number);
    t.near(dash / lw.monde.w, 4, 0.01, `${id} : pointillé = 4 × l’épaisseur`); t.near(gap / lw.monde.w, 2, 0.01, `${id} : vide = 2 × l’épaisseur`);
    t.near(lw.mauritanie.w / lw.monde.w, 2.8 / 1.8, 0.02, `${id} : épaisseurs Mauritanie / monde = 2,8 / 1,8`);
    t.ok(lw.mauritanie.stroke === '#B9782D' && lw.monde.stroke === '#5E5B52', `${id} : couleurs orange / gris`, p.lines.map(l => l.stroke));
    t.ok(p.lines.every(l => l.nopoints > ex2(id)), `${id} : courbes complètes (une ligne brisée par année)`);
  }
  function ex2(id) { return EXPECT[id].mauritanie.length - 2; }
  // étiquettes de fin et de départ : texte exact, couleur, ordre, absence de chevauchement
  const EX = { obesity: { mauritanie: ['Mauritanie', `${f1(SA.obesite_2024)} %`], monde: ['Monde', `${f1(SA.obesite_monde_2024)} %`], start: `${f1(SA.obesite_1990)} %` },
    diabetes: { mauritanie: ['Mauritanie', `${f1(SA.diabete_2022)} %`], monde: ['Monde', `${f1(SA.diabete_monde_2022)} %`], start: `${f1(SA.diabete_1990)} %` } };
  for (const id of ['obesity', 'diabetes']) {
    const p = P(s, id), lab = Object.fromEntries(p.labels.map(l => [l.series, l]));
    ['mauritanie', 'monde'].forEach(k => t.ok(lab[k] && lab[k].lines.map(norm).join('|') === EX[id][k].join('|'), `${id} : étiquette de fin ${k} exacte`, lab[k] && lab[k].lines));
    t.ok(lab.mauritanie.fill === rgb('#B9782D') && lab.mauritanie.weight === '700' && lab.mauritanie.size >= 26, `${id} : « Mauritanie » orange, gras, ≥ 26 px`);
    t.ok(lab.monde.fill === rgb('#5E5B52') && +lab.monde.weight === 400 && lab.monde.size >= 24, `${id} : « Monde » gris, normal, ≥ 24 px`);
    const a = lab.mauritanie.box, b = lab.monde.box, gapPx = a.y < b.y ? b.t - a.b : a.t - b.b;
    t.ok(gapPx >= 0, `${id} : les deux étiquettes de fin ne se chevauchent pas`, gapPx);
    t.ok(lab.mauritanie.box.r <= p.box.r + 4 && lab.monde.box.r <= p.box.r + 4, `${id} : étiquettes dans la largeur du panneau`);
    if (id === 'obesity') t.ok(lab.mauritanie.box.y < lab.monde.box.y, 'obésité : la Mauritanie est AU-DESSUS du monde (24,1 % > 16,2 %)');
    else t.ok(lab.monde.box.y < lab.mauritanie.box.y, 'diabète : le monde est AU-DESSUS de la Mauritanie (14,1 % > 11,6 %) : ne pas « redresser »');
    t.ok(norm(p.start.text) === EX[id].start && p.start.fill === rgb('#B9782D') && +p.start.weight === 400, `${id} : étiquette de départ « ${EX[id].start} » (Mauritanie seulement, non grasse)`, p.start.text);
    t.ok(p.start.box.y > pt(p, 'mauritanie', 1990).y, `${id} : étiquette de départ SOUS le début de la courbe`);
    t.ok(p.start.size >= 22, `${id} : étiquette de départ ≥ 22 px`);
  }
  t.ok(s.note.count === 1 && s.note.inB === 'diabetes' && s.note.text === "zone orange : intervalle d'incertitude OMS", 'note « zone orange : … » : une seule occurrence, dans le panneau de droite', s.note);
  t.ok(s.note.size >= 22 && s.note.box.t < pt(pB, 'mauritanie', 1990).y - 150 && s.note.box.l < pB.box.l + 120, 'note : en haut à gauche du panneau de droite', s.note.box);
  // panneau olive
  t.ok(s.kpi === KPI, `KPI « ${KPI} »`, s.kpi);
  t.ok(s.kpiLabel === norm(KPI_LABEL), 'libellé du KPI (seuil OMS : 10 %)', s.kpiLabel);
  POINTS.forEach((p, i) => t.ok(s.points[i] === norm(p), `point 0${i + 1} exact`, s.points[i]));
  t.ok(!/cause[sz]?\b|provoque|entraîne/i.test(s.all.replace(/n'est pas causalité/g, '')), 'aucune formule causale (« le sucre cause… ») dans la slide');
  const kpiColor = await page.evaluate(sel => getComputedStyle(document.querySelector(sel + ' .h-kpi')).color, R);
  t.ok(kpiColor === 'rgb(255, 255, 255)', 'KPI blanc sur olive', kpiColor);
  t.near(s.chartBox.w, 1138, 1.5, 'carte du graphique : 1138 px');
  t.ok(s.panelBox.l >= s.chartBox.r, 'le panneau olive est à droite de la carte');

  /* ═══ B. États par étape ═══════════════════════════════════════════════════════════════════════════════════ */
  t.section('B. états des étapes 0 à 2');
  const POINT_IN = [[true, false, false], [true, true, false], [true, true, true]];
  for (let i = 0; i <= 2; i++) {
    await deck.go(page, 'sante', i);
    s = await snapshot(page);
    const A_ = P(s, 'obesity'), B_ = P(s, 'diabetes'), bOn = i >= 1;
    t.ok(A_.clip.mauritanie > 250 && A_.clip.monde > 250 && A_.labels.every(l => l.op === 1 && !l.idle && l.tab === '0'), `étape ${i} : panneau obésité complet (zone, deux courbes, étiquettes actives)`);
    t.ok(A_.frameOp === 1, `étape ${i} : cadre de l’obésité à pleine opacité`);
    t.ok(bOn ? (B_.clip.mauritanie > 250 && B_.clip.monde > 250 && B_.labels.every(l => l.op === 1 && !l.idle)) : (B_.clip.mauritanie === 0 && B_.clip.monde === 0 && B_.labels.every(l => l.idle && l.op === 0)), `étape ${i} : panneau diabète ${bOn ? 'complet' : 'en attente (aucune courbe)'}`, B_.clip);
    t.ok(bOn ? B_.frameOp === 1 : Math.abs(B_.frameOp - 0.35) < 0.02, `étape ${i} : cadre du diabète ${bOn ? 'à pleine opacité' : 'atténué (≈ 35 %)'}`, B_.frameOp);
    t.ok(s.note.idle === false && s.note.box.w > 100, `étape ${i} : la note « zone orange » reste lisible (elle explique la zone de gauche)`);
    t.ok(JSON.stringify(s.pointIn) === JSON.stringify(POINT_IN[i]), `étape ${i} : points du panneau ${POINT_IN[i].map(v => (v ? 'oui' : 'non')).join('/')}`, s.pointIn);
    t.ok(s.kpi === KPI, `étape ${i} : KPI « 13 % »`);
    t.ok((await deck.state(page)).step === i, `étape ${i} atteinte`);
  }

  /* ═══ C. Règle verticale synchronisée + info-bulle (souris) ═════════════════════════════════════════════════ */
  t.section('C. survol : règle synchronisée, info-bulle');
  await deck.go(page, 'sante', 2);
  s = await snapshot(page); const a10 = pt(P(s, 'obesity'), 'mauritanie', 2010), b10 = pt(P(s, 'diabetes'), 'mauritanie', 2010);
  const r10 = EXPECT.obesity.mauritanie.find(r => r.year === 2010), w10 = EXPECT.obesity.monde.find(r => r.year === 2010);
  await page.mouse.move(a10.x, a10.y + 110);
  await page.waitForTimeout(350);
  let tp = await L.tip(page); s = await snapshot(page);
  t.ok(tp && tp.text.startsWith('2010 · Obésité des adultes (IMC ≥ 30)'), 'info-bulle (obésité) : 2010 et nom du panneau', tp && tp.text);
  t.ok(tp && tp.text.includes(`Mauritanie : ${f1(r10.v)} % (intervalle OMS ${f1(r10.lo)} – ${f1(r10.hi)} %)`) && tp.text.includes(`Monde : ${f1(w10.v)} %`), 'info-bulle : valeur et intervalle OMS de la Mauritanie, valeur du monde', tp && tp.text);
  t.ok(tp && /standardisée sur l’âge/.test(tp.text), 'info-bulle : « Prévalence standardisée sur l’âge »');
  t.ok(tp && tp.l >= 0 && tp.t >= 0 && tp.r <= 1920 && tp.b <= 1080, 'info-bulle dans la scène', tp);
  t.ok(P(s, 'obesity').guide.op === 1 && Math.abs(P(s, 'obesity').guide.x - a10.x) <= 1.5, 'règle verticale à 2010 dans le panneau survolé');
  t.ok(P(s, 'diabetes').guide.op === 1 && Math.abs(P(s, 'diabetes').guide.x - b10.x) <= 1.5, 'règle SYNCHRONISÉE : la même année (2010) dans l’autre panneau');
  t.ok(P(s, 'obesity').cur.every(v => v === 1) && P(s, 'diabetes').cur.every(v => v === 1), 'pastilles sur les deux courbes des deux panneaux');
  await page.mouse.move(pt(P(s, 'obesity'), 'mauritanie', 2024).x, a10.y + 110);
  await page.waitForTimeout(300);
  s = await snapshot(page); tp = await L.tip(page);
  t.ok(P(s, 'obesity').guide.op === 1 && P(s, 'diabetes').guide.op === 0, '2024 : la règle n’existe que dans l’obésité (le diabète s’arrête en 2022)');
  t.ok(tp && tp.text.startsWith('2024 · Obésité'), 'info-bulle de 2024 (obésité seulement)', tp && tp.text);
  // survol du panneau diabète : 2022
  const b22 = pt(P(s, 'diabetes'), 'mauritanie', 2022), d22 = EXPECT.diabetes.mauritanie.find(r => r.year === 2022), dw22 = EXPECT.diabetes.monde.find(r => r.year === 2022);
  await page.mouse.move(b22.x, b22.y + 120);
  await page.waitForTimeout(300);
  s = await snapshot(page); tp = await L.tip(page);
  t.ok(tp && tp.text.startsWith('2022 · Diabète des adultes (18 ans +)') && tp.text.includes(`Mauritanie : ${f1(d22.v)} % (intervalle OMS ${f1(d22.lo)} – ${f1(d22.hi)} %)`) && tp.text.includes(`Monde : ${f1(dw22.v)} %`), 'info-bulle (diabète) 2022 : valeurs et intervalle', tp && tp.text);
  t.ok(tp && tp.r <= 1920, 'info-bulle du bord droit dans la scène', tp);
  t.ok(P(s, 'obesity').guide.op === 1 && Math.abs(P(s, 'obesity').guide.x - pt(P(s, 'obesity'), 'mauritanie', 2022).x) <= 1.5, 'règle synchronisée dans l’obésité à 2022');
  await page.mouse.move(pt(P(s, 'diabetes'), 'mauritanie', 2022).x + 60, b22.y + 120);          // après 2022 : plus de donnée, plus d'info-bulle
  await page.waitForTimeout(300);
  t.ok(!(await L.tip(page)), 'au-delà de 2022, le panneau diabète n’a pas d’info-bulle');
  await page.mouse.move(20, 20); await page.waitForTimeout(300);
  t.ok(!(await L.tip(page)), 'info-bulle masquée hors du graphique');
  // à l'étape 0, le panneau diabète n'est pas survolable
  await deck.go(page, 'sante', 0);
  s = await snapshot(page);
  await page.mouse.move(P(s, 'diabetes').box.x, P(s, 'diabetes').box.y + 20);
  await page.waitForTimeout(300);
  t.ok(!(await L.tip(page)), 'étape 0 : le panneau diabète (en attente) n’affiche pas d’info-bulle');
  await page.mouse.move(20, 20);

  /* ═══ D. Clavier ═════════════════════════════════════════════════════════════════════════════════════════════ */
  t.section('D. clavier');
  await deck.go(page, 'sante', 2);
  await page.mouse.click(1000, 5);
  const reached = await L.tabTo(page, `${R} .x-hit[data-panel="obesity"]`);
  t.ok(reached, 'Tab atteint le panneau obésité');
  if (reached) {
    await page.waitForTimeout(250);
    tp = await L.tip(page);
    t.ok(tp && tp.text.startsWith('1990 · Obésité'), 'focus clavier : info-bulle de 1990', tp && tp.text);
    for (let i = 0; i < 20; i++) await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(250);
    s = await snapshot(page); tp = await L.tip(page);
    t.ok(tp && tp.text.startsWith('2010 · Obésité'), '20 × → : 2010', tp && tp.text);
    t.ok(P(s, 'diabetes').guide.op === 1, 'au clavier aussi, la règle est synchronisée');
    await page.keyboard.press('End'); await page.waitForTimeout(200);
    tp = await L.tip(page);
    t.ok(tp && tp.text.startsWith('2024 · Obésité'), 'Fin : 2024', tp && tp.text);
    const st0 = await deck.state(page);
    await page.keyboard.press('ArrowRight'); await page.waitForTimeout(500);
    t.ok((await deck.state(page)).index !== st0.index, 'à la dernière année, → navigue dans la présentation (non capturée)');
    await deck.go(page, 'sante', 2);
  }

  /* ═══ E. Légende cliquable ══════════════════════════════════════════════════════════════════════════════════ */
  t.section('E. légende cliquable (Monde, Mauritanie, zone orange)');
  await deck.go(page, 'sante', 2);
  const clickSel = async sel => { const c = await L.center(page, sel); await page.mouse.click(c.x, c.y); await page.waitForTimeout(450); };
  const labSel = (panel, series) => `${R} .x-panel[data-panel="${panel}"] .x-lab[data-series="${series}"] .x-lab-text`;
  const dimOp = async (panel, series) => page.evaluate(([sel, p, sr]) => parseFloat(getComputedStyle(document.querySelector(`${sel} .x-panel[data-panel="${p}"] .x-dim[data-series="${sr}"]`)).opacity), [R, panel, series]);
  await clickSel(labSel('obesity', 'monde'));
  t.ok((await dimOp('obesity', 'monde')) === 0 && (await dimOp('diabetes', 'monde')) === 0, 'clic sur « Monde » (obésité) : masqué dans les DEUX panneaux');
  t.ok((await dimOp('obesity', 'mauritanie')) === 1 && (await dimOp('diabetes', 'mauritanie')) === 1, 'les courbes de la Mauritanie restent intactes (pas d’estompage d’une série masquée)');
  s = await snapshot(page);
  t.ok(s.panels.every(p => p.labels.find(l => l.series === 'monde').off && p.labels.find(l => l.series === 'monde').pressed === 'false'), 'étiquettes « Monde » grisées, aria-pressed = false');
  await clickSel(labSel('diabetes', 'mauritanie'));
  t.ok((await dimOp('diabetes', 'mauritanie')) === 1, 'on ne peut pas masquer la Mauritanie quand le monde est déjà masqué (jamais les deux)');
  await clickSel(labSel('diabetes', 'monde'));
  t.ok((await dimOp('obesity', 'monde')) === 1 && (await dimOp('diabetes', 'monde')) === 1, 'nouveau clic (diabète) : « Monde » réaffiché dans les deux panneaux');
  await clickSel(labSel('obesity', 'mauritanie'));
  s = await snapshot(page);
  t.ok((await dimOp('obesity', 'mauritanie')) === 0 && (await dimOp('diabetes', 'mauritanie')) === 0 && s.panels.every(p => p.bandOff), 'masquer « Mauritanie » masque aussi sa zone d’incertitude, dans les deux panneaux');
  const cM = await L.center(page, labSel('obesity', 'monde'));
  await page.mouse.dblclick(cM.x, cM.y); await page.waitForTimeout(450);
  s = await snapshot(page);
  t.ok((await dimOp('obesity', 'mauritanie')) === 1 && !s.panels.some(p => p.bandOff), 'double-clic : tout est réaffiché');
  // note : clic = masquer / afficher les zones
  await clickSel(`${R} .x-note-text`);
  s = await snapshot(page);
  t.ok(s.panels.every(p => p.bandOff) && s.note.off && s.note.pressed === 'false', 'clic sur la note « zone orange » : zones masquées dans les deux panneaux');
  tp = null;
  await page.mouse.move(20, 20); await page.waitForTimeout(400);
  const bandOp = await page.evaluate(sel => parseFloat(getComputedStyle(document.querySelector(sel + ' .x-panel[data-panel="obesity"] .x-band')).opacity), R);
  t.ok(bandOp === 0, 'zone d’incertitude effectivement invisible', bandOp);
  await clickSel(`${R} .x-note-text`);
  s = await snapshot(page); t.ok(!s.panels.some(p => p.bandOff) && !s.note.off, 'second clic : zones réaffichées');
  await page.mouse.move(20, 20);
  // survol de la note : définition et intervalles
  const cn = await L.center(page, `${R} .x-note-text`);
  await page.mouse.move(cn.x, cn.y); await page.waitForTimeout(350);
  tp = await L.tip(page);
  t.ok(tp && tp.text.includes(`Obésité, 2024 : ${f1(SA.obesite_2024_bas)} – ${f1(SA.obesite_2024_haut)} %`) && tp.text.includes(`Diabète, 2022 : ${f1(SA.diabete_2022_bas)} – ${f1(SA.diabete_2022_haut)} %`), 'survol de la note : intervalles 20,3 – 28,2 % et 5,1 – 21,2 %', tp && tp.text);
  t.ok(tp && tp.l >= 0 && tp.r <= 1920 && tp.b <= 1080, 'info-bulle de la note dans la scène', tp);
  // survol d'une étiquette : l'autre série s'estompe dans les deux panneaux + × 3,5
  const cl = await L.center(page, labSel('obesity', 'mauritanie'));
  await page.mouse.move(cl.x, cl.y); await page.waitForTimeout(450);
  tp = await L.tip(page);
  t.ok((await dimOp('obesity', 'monde')) < 0.5 && (await dimOp('diabetes', 'monde')) < 0.5 && (await dimOp('diabetes', 'mauritanie')) === 1, 'survol de « Mauritanie » : le monde s’estompe dans les deux panneaux');
  t.ok(tp && tp.text.includes(`${f1(SA.obesite_1990)} % → ${f1(SA.obesite_2024)} %`) && tp.text.includes(`× ${f1(SA.obesite_x_1990_2024)}`), 'info-bulle de l’étiquette : 6,9 % → 24,1 % (× 3,5)', tp && tp.text);
  await page.mouse.move(20, 20); await page.waitForTimeout(450);
  t.ok((await dimOp('obesity', 'monde')) === 1, 'fin du survol : retour à l’état normal');
  // clavier : Entrée / Échap sur une étiquette
  await page.mouse.click(1000, 5);
  t.ok(await L.tabTo(page, `${R} .x-lab[data-series="monde"]`), 'Tab atteint une étiquette « Monde »');
  await page.keyboard.press('Enter'); await page.waitForTimeout(450);
  t.ok((await dimOp('obesity', 'monde')) === 0, 'Entrée : masque « Monde »');
  await page.keyboard.press('Escape'); await page.waitForTimeout(450);
  t.ok((await dimOp('obesity', 'monde')) === 1, 'Échap : réaffiche tout');
  t.ok((await deck.state(page)).step === 2, 'Entrée sur une étiquette n’avance pas la présentation');
  await page.keyboard.press('Space'); await page.waitForTimeout(450);
  await page.evaluate(() => ATAY.engine.go('menages', 0, { animate: false })); await deck.go(page, 'sante', 2);
  t.ok((await dimOp('obesity', 'monde')) === 1, 'quitter puis revenir : l’état d’interface est remis à zéro');

  /* ═══ F. Aller-retour d'étapes (statique puis animé) ════════════════════════════════════════════════════════ */
  t.section('F. aller-retour 0→1→2→1→0→2→0');
  const CLIP = { x: 270, y: 330, width: 970, height: 655 };
  const shots = {};
  for (let i = 0; i <= 2; i++) { await deck.go(page, 'sante', i); await page.mouse.move(5, 5); shots[i] = await page.screenshot({ clip: CLIP }); }
  for (const i of [1, 2, 1, 0, 2, 0, 1]) {
    await deck.go(page, 'sante', i);
    const d = L.pixelDiff(await page.screenshot({ clip: CLIP }), shots[i]);
    t.ok(!d || d.share < 0.0005, `retour à l’étape ${i} : pixels identiques`, d);
  }
  await browser.close();
  ({ browser, page } = await deck.open({ query: 'embed=1&speed=3', hash: '#/sante/0' }));
  await page.evaluate(() => ATAY.engine.settled(30000)); await page.waitForTimeout(300);
  await page.mouse.move(5, 5);
  for (const i of [1, 2, 1, 0, 2, 0]) {
    await page.evaluate(n => ATAY.engine.go('sante', n, { animate: true }), i);
    await page.evaluate(() => ATAY.engine.settled(30000)); await page.waitForTimeout(150);
    const d = L.pixelDiff(await page.screenshot({ clip: CLIP }), shots[i]);
    t.ok(!d || (d.mean < 0.05 && d.max < 60), `parcours animé : étape ${i} identique à l’état statique`, d);
  }
  await page.evaluate(() => ATAY.engine.go('sante', 0, { animate: true })); await page.evaluate(() => ATAY.engine.settled(30000));
  await page.evaluate(() => { ATAY.engine.go('sante', 1, { animate: true }); ATAY.engine.go('sante', 2, { animate: true }); });
  await page.evaluate(() => ATAY.engine.settled(30000)); await page.waitForTimeout(200);
  const dI = L.pixelDiff(await page.screenshot({ clip: CLIP }), shots[2]);
  t.ok(!dI || (dI.mean < 0.05 && dI.max < 60), 'étapes enchaînées sans attendre : état final identique', dI);
  t.ok(!deck.errors(page).length, 'aucune erreur console pendant le parcours animé', deck.errors(page));
  await browser.close();

  /* ═══ G. ?print, mouvement réduit, échelles ═════════════════════════════════════════════════════════════════ */
  t.section('G. ?print, prefers-reduced-motion, 1280×720 et 2560×1440');
  ({ browser, page } = await deck.open({ query: 'print=1' }));
  await page.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 20000 });
  s = await snapshot(page);
  t.ok(P(s, 'diabetes').clip.mauritanie > 250 && P(s, 'diabetes').frameOp === 1 && s.pointIn.every(Boolean) && s.panels.every(p => p.labels.every(l => l.op === 1)), '?print : état final complet (deux panneaux, 3 points)');
  await browser.close();
  ({ browser, page } = await deck.open({ query: 'embed=1', hash: '#/sante/0', reducedMotion: true }));
  await page.waitForTimeout(400);
  await page.evaluate(() => ATAY.engine.go('sante', 2, { animate: true }));
  s = await snapshot(page);
  t.ok(P(s, 'diabetes').clip.mauritanie > 250 && P(s, 'diabetes').frameOp === 1, 'mouvement réduit : état final immédiat (sans attendre)');
  const running = await page.evaluate(sel => document.getAnimations().filter(a => a.playState === 'running' && a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest(sel) && Number.isFinite(a.effect.getTiming().iterations)).length, R);
  t.ok(running === 0, 'mouvement réduit : aucune animation finie en cours dans la slide', running);
  await browser.close();
  const ref = {};
  for (const [w, h] of [[1920, 1080], [1280, 720], [2560, 1440]]) {
    ({ browser, page } = await deck.open({ query: 'test=1', w, h }));
    await deck.go(page, 'sante', 2);
    s = await snapshot(page);
    const k = w / 1920, d = pt(P(s, 'diabetes'), 'mauritanie', 2022);
    if (w === 1920) ref.d = d; else {
      t.near(d.x, ref.d.x * k, 1.5, `${w}×${h} : repère diabète 2022, x à l’échelle`); t.near(d.y, ref.d.y * k, 1.5, `${w}×${h} : repère diabète 2022, y à l’échelle`);
      t.near(s.panelBox.w, 530 * k, 1.5, `${w}×${h} : largeur du panneau à l’échelle`);
    }
    await browser.close();
  }

  /* ═══ H. predict, fuites, console ═══════════════════════════════════════════════════════════════════════════ */
  t.section('H. predict, fuites, console');
  ({ browser, page } = await deck.open({ query: 'test=1' }));
  const pr = await page.evaluate(() => { const g = ATAY.engine.get('sante'); return g && g.def.predict; });
  t.ok(pr && pr.options.length === 4 && pr.options.filter(o => o.ok).length === 1, 'predict : 4 options dont une seule juste', pr && pr.options.map(o => o.t));
  t.ok(pr && /3,5/.test(pr.options.find(o => o.ok).t) && pr.options.every(o => o.why), 'predict : bonne réponse = × 3,5 (chiffre du titre) ; chaque option est expliquée');
  t.ok(pr && norm(pr.options.find(o => o.ok).why).includes(`${f1(SA.obesite_1990)} % à ${f1(SA.obesite_2024)} %`) && /causalité/.test(pr.after), 'predict : explication issue des données (6,9 % à 24,1 %) et rappel de prudence', pr && pr.after);
  await deck.go(page, 'sante', 2);
  await page.evaluate(() => ATAY.engine.go('menages', 0, { animate: false }));
  await page.evaluate(() => ATAY.engine.settled(10000));
  const leak = await page.evaluate(() => ({ busy: ATAY.anim.busy(), tip: !!document.querySelector('.atay-tip.is-on') }));
  t.ok(leak.busy === 0 && !leak.tip, 'après avoir quitté la slide : aucun tween actif, aucune info-bulle', leak);
  const errs = deck.errors(page);
  t.ok(!errs.length, 'console propre', errs);
  await browser.close();

  process.exit(t.done());
}
main().catch(e => { console.error(e); process.exit(2); });
