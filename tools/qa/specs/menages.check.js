#!/usr/bin/env node
/* Vérification de la slide « menages » (trois courbes en indices base 2019 = 100) — node tools/qa/specs/menages.check.js
   Relit le DOM (?test, 1920×1080) et le compare à tools/reference/chart_specs/menages.md (§3, §4, §6, §10) avec des valeurs lues
   INDÉPENDAMMENT dans data_prep/resultats.json (pas dans data/menages.js) : titre, légende, source, 30 marques (série, année, indice,
   position sur l'échelle 60–200 à ±1,5 px), épaisseurs 3,2 : 2,4 : 2,0 et pointillé seulement pour le cours mondial, couleurs, étiquettes
   directes, annotation (−17 %, 0 %, 40 MRU/kg), graduations, ligne de base 100, panneau olive (+60 %, 3 points), état à chaque étape,
   info-bulle et règle verticale (survol, clavier), légende cliquable (jamais toutes les courbes masquées), annotation survolée,
   aller-retour d'étapes (statique et ANIMÉ comparés pixel à pixel), ?print, prefers-reduced-motion, 1280×720 et 2560×1440, predict,
   fuites d'animations, console propre. Code de sortie ≠ 0 si un test échoue. */
const L = require('./_extras-c-lib');
const { deck, norm, rgb } = L;
const t = L.tester('menages');
const R = '#slide-menages';
const RES = L.readJson('data_prep/resultats.json').menages, BIL = L.readJson('data_prep/resultats.json').bilan_fao_2023;
const IDX = RES.indices_base_2019, YEARS = [2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025];
const SERIES = { monde: IDX.monde_mru, ipc: IDX.ipc, detail: IDX.detail };
const COLORS = { monde: '#5E5B52', ipc: '#AFC49A', detail: '#B9782D' };
const VISIBLE = [['ipc'], ['ipc', 'monde'], ['ipc', 'monde', 'detail'], ['ipc', 'monde', 'detail']];   // séries visibles à l'étape 0…3

const TITLE = `Au marché, le kilo de sucre est passé de ${RES.detail_2019} à ${RES.detail_2024} MRU et n'a pas baissé avec le cours mondial`;
const CAPTION = 'Indices base 2019 = 100 : prix de détail du sucre (MRU/kg), prix mondial converti en MRU, indice des prix à la consommation, 2016–2025';
const SOURCE = "PAM/WFP (via HDX), prix de détail du sucre, médiane de 6 marchés suivis sans interruption ; Banque mondiale (Pink Sheet, WDI : IPC) ; FAOSTAT (change). Indices calculés par l'auteur.";
const nb = (x, d = 0) => L.fr(x, d).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const KPI = `+${RES.detail_hausse_2019_2024_pct} %`;
const KPI_LABEL = `prix du sucre au détail 2019→2024 (inflation : +${RES.ipc_hausse_2019_2024_pct} %)`;
const POINTS = [
  `Transmission : corrélation r = ${L.fr(RES.correlation_niveaux_r, 2)} avec le cours mondial décalé de ${RES.correlation_niveaux_meilleur_decalage_mois} mois (${RES.nb_mois_correlation} mois) — à la hausse, pas à la baisse.`,
  `Marge : le coût déclaré à l'import pèse ${RES.part_cout_import_dans_prix_detail_2024_pct} % du prix de détail en 2024, ${RES.part_cout_import_dans_prix_detail_2025_pct} % en 2025.`,
  `Budget : ≈ ${nb(RES.depense_sucre_mru_par_personne_an)} MRU par personne et par an pour ${L.fr(BIL.sucre_kg_hab, 1)} kg (calcul).`
];
const ANNOT = `2024 → 2025 : cours mondial −${Math.abs(RES.monde_var_2024_2025_pct)} %, prix au marché ${RES.detail_var_2024_2025_pct} % (${RES.detail_2025} MRU/kg)`;
const LABELS = { detail: ['prix au détail du sucre', '(marchés PAM) : 160'], monde: ['prix mondial du sucre', '(converti en MRU) : 144'], ipc: ['inflation (IPC) : 127'] };

/** Relevé du DOM de la slide à l'état courant (coordonnées de fenêtre = coordonnées de scène à 1920×1080). */
function snapshot(page) {
  return page.evaluate(sel => {
    const root = document.querySelector(sel), N = s => String(s || '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
    const rc = e => { const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height, l: b.left, t: b.top, r: b.right, b: b.bottom }; };
    const cs = e => getComputedStyle(e);
    const ann = root.querySelector('.x-ann'), clip = document.querySelector('#menages-clip-ann rect');
    const kpi = root.querySelector('.h-kpi'), pts = Array.from(root.querySelectorAll('.h-point'));
    return {
      title: N(root.querySelector('.h-title').textContent), caption: N(root.querySelector('.x-caption').textContent), source: N(root.querySelector('.h-source').textContent),
      current: Array.from(root.querySelectorAll('.hv-nav-link.is-current')).map(e => N(e.textContent)),
      dots: Array.from(root.querySelectorAll('.x-dot')).map(e => ({ series: e.dataset.series, year: +e.dataset.year, value: +e.dataset.value, op: +e.getAttribute('opacity'), fill: e.getAttribute('fill'), c: rc(e), r: +e.getAttribute('r') })),
      lines: Array.from(root.querySelectorAll('.x-line')).map(e => ({ series: e.dataset.series, stroke: e.getAttribute('stroke'), w: +e.getAttribute('stroke-width'), dash: e.getAttribute('stroke-dasharray'), clip: e.parentNode.getAttribute('clip-path') })),
      labels: Array.from(root.querySelectorAll('.x-lab')).map(e => { const tx = e.querySelector('text'); return { series: e.dataset.series, lines: Array.from(e.querySelectorAll('.x-lab-text text')).map(x => x.textContent), fill: cs(tx).fill, weight: cs(tx).fontWeight, size: parseFloat(cs(tx).fontSize), idle: e.classList.contains('is-idle'), off: e.classList.contains('is-off'), pressed: e.getAttribute('aria-pressed'), tab: e.getAttribute('tabindex'), box: rc(e.querySelector('.x-lab-text')), op: parseFloat(cs(e.querySelector('.x-lab-in')).opacity) }; }),
      grid: Array.from(root.querySelectorAll('.grid line')).map(e => rc(e).y), gridOp: Array.from(root.querySelectorAll('.grid line')).map(e => parseFloat(cs(e).opacity)),
      base: rc(root.querySelector('.x-base')), baseColor: root.querySelector('.x-base').getAttribute('stroke'),
      yTicks: Array.from(root.querySelectorAll('.axis-y .tick text')).map(e => e.textContent), xTicks: Array.from(root.querySelectorAll('.axis-x .tick text')).map(e => e.textContent),
      tickSizes: Array.from(root.querySelectorAll('.axis .tick text')).map(e => parseFloat(cs(e).fontSize)), yLabel: root.querySelector('.x-ylabel').textContent,
      ann: { text: N(root.querySelector('.x-ann-text').textContent), op: parseFloat(ann.getAttribute('opacity')), clipW: clip ? +clip.getAttribute('width') : -1, color: cs(root.querySelector('.x-ann-text')).fill, weight: cs(root.querySelector('.x-ann-text')).fontWeight, size: parseFloat(cs(root.querySelector('.x-ann-text')).fontSize), box: rc(ann), tab: ann.getAttribute('tabindex') },
      halo: Array.from(root.querySelectorAll('.x-halo')).map(e => +e.getAttribute('opacity')),
      kpi: N(kpi.textContent), kpiLabel: N(root.querySelector('.h-kpi-label').textContent), points: pts.map(e => N(e.querySelector('.hv-point-text').textContent)),
      pointIn: pts.map(e => e.classList.contains('is-in')),
      oldPanel: !!root.querySelector('.h-panel'), tipOn: !!root.querySelector('.atay-tip.is-on'),
      guide: { op: parseFloat(root.querySelector('.x-guide').getAttribute('opacity')), x: rc(root.querySelector('.x-guide')).x },
      cur: Array.from(root.querySelectorAll('.x-cur-dot')).map(e => ({ series: e.dataset.series, op: +e.getAttribute('opacity'), x: rc(e).x, y: rc(e).y })),
      chartBox: rc(root.querySelector('.h-chart')), panelBox: rc(root.querySelector('.h-panel')),
      hint: root.querySelector('.x-hint') ? cs(root.querySelector('.x-hint')).display : 'none'
    };
  }, R);
}
/** y d'une valeur d'indice d'après les lignes de grille (60 → 200) : y(v) = y60 − (v − 60)/140 × (y60 − y200). */
const yOf = (s, v) => { const y60 = s.grid[0], y200 = s.grid[s.grid.length - 1];     // l'ordre du DOM est 60 → 200 (de bas en haut)
  return y60 - (v - 60) / 140 * (y60 - y200); };

async function main() {
  let { browser, page } = await deck.open({ query: 'test=1' });

  /* ═══ A. Contenu fidèle à l'état final (étape 3) ═══════════════════════════════════════════════════════════ */
  t.section('A. état final : textes, marques, couleurs, échelle');
  await deck.go(page, 'menages', 3);
  let s = await snapshot(page);
  t.ok(norm(s.title) === norm(TITLE), 'titre exact', s.title);
  t.ok(norm(s.caption) === norm(CAPTION), 'légende d’origine (unité et base) conservée', s.caption);
  t.ok(norm(s.source) === norm(SOURCE), 'source d’origine conservée', s.source);
  t.ok(s.current.length === 1 && s.current[0] === '3e verre', 'navigation : « 3e verre » est le verre courant', s.current);
  t.ok(s.dots.length === 30, '30 marques (3 séries × 10 années)', s.dots.length);
  t.ok(s.yTicks.join() === ['60', '80', '100', '120', '140', '160', '180', '200'].join(), 'graduations y 60 … 200', s.yTicks);
  t.ok(s.xTicks.join() === ['2016', '2018', '2020', '2022', '2024', '2025'].join(), 'graduations x : années paires (+ 2025, amélioration de lisibilité) ; pas d’années impaires', s.xTicks);
  t.ok(s.yLabel === 'indice, 2019 = 100', 'libellé de l’axe y', s.yLabel);
  t.ok(s.tickSizes.every(v => v >= 22), 'graduations ≥ 22 px', s.tickSizes);
  t.ok(s.grid.length === 8 && s.gridOp.every(v => v > 0.99), '8 lignes de grille visibles', s.grid.length);
  t.near(s.base.y, yOf(s, 100), 1.5, 'la ligne de base « 100 » est sur la graduation 100');
  t.ok(s.baseColor === '#A7A396', 'ligne de base plus foncée que la grille (#A7A396)', s.baseColor);
  for (const id of Object.keys(SERIES)) {
    YEARS.forEach(y => {
      const d = s.dots.find(x => x.series === id && x.year === y), v = SERIES[id][String(y)];
      if (!t.ok(d && d.value === v, `${id} ${y} = ${v} (resultats.json)`, d && d.value)) return;
      t.near(d.c.y, yOf(s, v), 1.5, `${id} ${y} : position verticale sur l’échelle`);
      t.ok(d.op === 1 && d.fill === COLORS[id], `${id} ${y} : visible, couleur ${COLORS[id]}`, [d.op, d.fill]);
    });
  }
  const lw = Object.fromEntries(s.lines.map(l => [l.series, l]));
  t.near(lw.detail.w / lw.ipc.w, 3.2 / 2.4, 0.02, 'épaisseurs : détail / inflation = 3,2 / 2,4');
  t.near(lw.ipc.w / lw.monde.w, 2.4 / 2.0, 0.02, 'épaisseurs : inflation / monde = 2,4 / 2,0');
  t.ok(lw.monde.dash && !lw.ipc.dash && !lw.detail.dash, 'seul le cours mondial est en pointillé', s.lines.map(l => l.dash));
  const [dash, gap] = String(lw.monde.dash).split(' ').map(Number);
  t.near(dash / lw.monde.w, 4, 0.01, 'pointillé : trait = 4 × l’épaisseur'); t.near(gap / lw.monde.w, 2, 0.01, 'pointillé : vide = 2 × l’épaisseur');
  t.ok(lw.detail.stroke === COLORS.detail && lw.ipc.stroke === COLORS.ipc && lw.monde.stroke === COLORS.monde, 'couleurs des courbes', s.lines.map(l => l.stroke));
  const drawOrder = await page.evaluate(sel => Array.from(document.querySelectorAll(sel + ' .x-series > g')).map(g => g.dataset.series), R);
  t.ok(drawOrder.join() === 'monde,ipc,detail', 'ordre de dessin : monde, inflation, détail au-dessus', drawOrder);
  t.ok(s.dots.find(d => d.series === 'detail').r > s.dots.find(d => d.series === 'ipc').r, 'marqueurs du prix de détail plus gros');
  // étiquettes directes : texte exact, couleur, graisse, taille, ordre vertical (détail > monde > inflation)
  const lab = Object.fromEntries(s.labels.map(l => [l.series, l]));
  Object.keys(LABELS).forEach(id => t.ok(lab[id] && lab[id].lines.join('|') === LABELS[id].join('|'), `étiquette ${id} : texte exact`, lab[id] && lab[id].lines));
  t.ok(lab.detail.fill === rgb('#B9782D') && lab.detail.weight === '700' && lab.detail.size >= 26, 'étiquette détail : orange, gras, ≥ 26 px', [lab.detail.fill, lab.detail.weight, lab.detail.size]);
  t.ok(lab.monde.fill === rgb('#5E5B52') && +lab.monde.weight === 400 && lab.monde.size >= 24, 'étiquette monde : gris, normal, ≥ 24 px');
  t.ok(lab.ipc.fill === rgb('#6F8A55') && lab.ipc.size >= 24, 'étiquette inflation : vert #6F8A55 (≠ couleur de la courbe), ≥ 24 px', lab.ipc.fill);
  t.ok(lab.detail.box.y < lab.monde.box.y && lab.monde.box.y < lab.ipc.box.y, 'étiquettes ordonnées de haut en bas : détail, monde, inflation');
  t.ok(s.labels.every(l => l.box.l >= s.dots.find(d => d.series === l.series && d.year === 2025).c.x), 'étiquettes à droite du dernier point');
  t.ok(s.labels.every(l => l.box.r <= s.chartBox.r), 'étiquettes à l’intérieur de la carte du graphique');
  // annotation
  t.ok(s.ann.text === norm(ANNOT), 'annotation : texte exact (« −17 % », « 0 % », « 40 MRU/kg »)', s.ann.text);
  t.ok(s.ann.op === 1 && s.ann.color === rgb('#B9782D') && s.ann.weight === '700' && s.ann.size >= 24, 'annotation : orange, gras, ≥ 24 px, visible');
  t.ok(s.ann.box.l >= s.chartBox.l && s.ann.box.r <= s.chartBox.r, 'annotation dans la carte');
  t.ok(s.halo.every(v => v === 0), 'aucun halo permanent à l’état final', s.halo);
  // panneau olive
  t.ok(s.kpi === KPI, `KPI « ${KPI} »`, s.kpi);
  t.ok(s.kpiLabel === norm(KPI_LABEL), 'libellé du KPI', s.kpiLabel);
  POINTS.forEach((p, i) => t.ok(s.points[i] === norm(p), `point 0${i + 1} exact`, s.points[i]));
  t.ok(s.panelBox.l >= s.chartBox.r, 'le panneau olive est à droite de la carte');
  // pas d'orange sur olive : couleur du KPI blanche
  const kpiColor = await page.evaluate(sel => getComputedStyle(document.querySelector(sel + ' .h-kpi')).color, R);
  t.ok(kpiColor === 'rgb(255, 255, 255)', 'KPI blanc sur olive (l’orange ne contraste pas sur l’olive)', kpiColor);

  /* ═══ B. États par étape ═══════════════════════════════════════════════════════════════════════════════════ */
  t.section('B. états des étapes 0 à 3');
  for (let i = 0; i <= 3; i++) {
    await deck.go(page, 'menages', i);
    s = await snapshot(page);
    ['monde', 'ipc', 'detail'].forEach(id => {
      const shown = VISIBLE[i].includes(id), d = s.dots.filter(x => x.series === id);
      t.ok(d.every(x => (x.op === 1) === shown), `étape ${i} : marques ${id} ${shown ? 'visibles' : 'cachées'}`, d.map(x => x.op));
      t.ok(s.lines.find(l => l.series === id).clip === null === shown, `étape ${i} : courbe ${id} ${shown ? 'entière' : 'masquée par son rideau'}`);
      const l = s.labels.find(x => x.series === id);
      t.ok((l.op === 1) === shown && l.idle === !shown && (l.tab === '0') === shown, `étape ${i} : étiquette ${id} ${shown ? 'active' : 'inactive'}`, [l.op, l.idle, l.tab]);
    });
    t.ok((s.ann.op === 1 && s.ann.clipW > 300) === (i === 3), `étape ${i} : annotation ${i === 3 ? 'visible' : 'cachée'}`, [s.ann.op, s.ann.clipW]);
    t.ok(s.kpi === KPI && s.points.length === 3, `étape ${i} : panneau complet`);
    t.ok((await deck.state(page)).step === i, `étape ${i} atteinte`);
  }

  /* ═══ C. Info-bulle et règle verticale (souris) ════════════════════════════════════════════════════════════ */
  t.section('C. survol : règle verticale + info-bulle');
  await deck.go(page, 'menages', 3);
  s = await snapshot(page);
  const d22 = s.dots.find(d => d.series === 'detail' && d.year === 2022);
  await page.mouse.move(d22.c.x, d22.c.y + 120);
  await page.waitForTimeout(350);
  let tp = await L.tip(page);
  s = await snapshot(page);
  t.ok(tp && tp.text.startsWith('2022'), 'info-bulle : titre 2022', tp && tp.text);
  t.ok(tp && /39,9 MRU\/kg · indice 160/.test(tp.text) && /15,1 MRU\/kg · indice 147/.test(tp.text) && /156,8 \(base 2010 = 100\) · indice 116/.test(tp.text), 'info-bulle : valeurs brutes et indices des trois séries', tp && tp.text);
  t.ok(tp && tp.l >= 0 && tp.t >= 0 && tp.r <= 1920 && tp.b <= 1080, 'info-bulle dans la scène', tp);
  t.ok(s.guide.op === 1 && Math.abs(s.guide.x - d22.c.x) <= 1.5, 'règle verticale sur l’année 2022', s.guide);
  t.ok(s.cur.every(c => c.op === 1) && s.cur.length === 3, 'trois pastilles agrandies à l’année survolée', s.cur);
  await page.mouse.move(s.dots.find(d => d.series === 'detail' && d.year === 2025).c.x, d22.c.y + 150);
  await page.waitForTimeout(300);
  tp = await L.tip(page);
  t.ok(tp && /Variation 2024 → 2025 : cours mondial −17 %, prix au marché 0 %/.test(tp.text), 'info-bulle 2025 : variation 2024 → 2025', tp && tp.text);
  t.ok(tp && tp.r <= 1920, 'info-bulle 2025 (bord droit) dans la scène', tp);
  await page.mouse.move(s.dots.find(d => d.series === 'detail' && d.year === 2019).c.x, d22.c.y + 150);
  await page.waitForTimeout(300);
  tp = await L.tip(page);
  t.ok(tp && /Base 100/.test(tp.text), 'info-bulle 2019 : rappel « base 100 »', tp && tp.text);
  await page.mouse.move(20, 20);
  await page.waitForTimeout(300);
  t.ok(!(await L.tip(page)), 'info-bulle masquée hors du graphique');
  // à l'étape 0 seule l'inflation figure dans l'info-bulle
  await deck.go(page, 'menages', 0);
  s = await snapshot(page);
  await page.mouse.move(s.dots.find(d => d.series === 'ipc' && d.year === 2022).c.x, s.dots.find(d => d.series === 'ipc' && d.year === 2022).c.y + 100);
  await page.waitForTimeout(300);
  tp = await L.tip(page);
  t.ok(tp && /Inflation/.test(tp.text) && !/Prix de détail/.test(tp.text) && !/Prix mondial/.test(tp.text), 'étape 0 : l’info-bulle ne cite que la courbe visible', tp && tp.text);
  await page.mouse.move(20, 20);

  /* ═══ D. Clavier : règle + info-bulle, flèches aux extrémités ═══════════════════════════════════════════════ */
  t.section('D. clavier');
  await deck.go(page, 'menages', 3);
  await page.mouse.click(1000, 5);                                  // focus neutre (hors graphique)
  const reached = await L.tabTo(page, `${R} .x-hit`);
  t.ok(reached, 'Tab atteint la zone du graphique');
  if (reached) {
    await page.waitForTimeout(250);
    tp = await L.tip(page);
    t.ok(tp && tp.text.startsWith('2016'), 'focus clavier : info-bulle de 2016', tp && tp.text);
    await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(250);
    tp = await L.tip(page);
    t.ok(tp && tp.text.startsWith('2018'), '→ → : info-bulle de 2018', tp && tp.text);
    await page.keyboard.press('End'); await page.waitForTimeout(200);
    tp = await L.tip(page);
    t.ok(tp && tp.text.startsWith('2025'), 'Fin : 2025', tp && tp.text);
    const st0 = await deck.state(page);
    await page.keyboard.press('ArrowRight'); await page.waitForTimeout(500);
    t.ok((await deck.state(page)).index !== st0.index, 'à la dernière année, → navigue dans la présentation (non capturée)');
    await deck.go(page, 'menages', 3);
  }

  /* ═══ E. Légende cliquable ══════════════════════════════════════════════════════════════════════════════════ */
  t.section('E. légende cliquable (étiquettes)');
  await deck.go(page, 'menages', 3);
  const clickLab = async id => { const c = await L.center(page, `${R} .x-lab[data-series="${id}"] .x-lab-text`); await page.mouse.click(c.x, c.y); await page.waitForTimeout(450); };
  const opOf = id => page.evaluate(([sel, i]) => parseFloat(getComputedStyle(document.querySelector(`${sel} .x-dim[data-series="${i}"]`)).opacity), [R, id]);
  const labS = id => page.evaluate(([sel, i]) => { const e = document.querySelector(`${sel} .x-lab[data-series="${i}"]`); return { off: e.classList.contains('is-off'), pressed: e.getAttribute('aria-pressed') }; }, [R, id]);
  await clickLab('monde');
  t.ok((await opOf('monde')) === 0 && (await opOf('detail')) === 1, 'clic sur « prix mondial » : courbe masquée, les autres intactes (pas d’estompage : rien n’est mis en avant)');
  t.ok(JSON.stringify(await labS('monde')) === '{"off":true,"pressed":"false"}', 'étiquette masquée : aria-pressed = false');
  await clickLab('ipc');
  t.ok((await opOf('ipc')) === 0, 'clic sur « inflation » : masquée aussi');
  await clickLab('detail');
  t.ok((await opOf('detail')) === 1 && !(await labS('detail')).off, 'la dernière courbe ne peut pas être masquée');
  await page.mouse.move(0, 0);
  const c0 = await L.center(page, `${R} .x-lab[data-series="monde"] .x-lab-text`);
  await page.mouse.dblclick(c0.x, c0.y); await page.waitForTimeout(450);
  t.ok((await opOf('monde')) === 1 && (await opOf('ipc')) === 1, 'double-clic : tout est réaffiché');
  // survol d'une étiquette : les autres courbes s'estompent + définition
  const c1 = await L.center(page, `${R} .x-lab[data-series="detail"] .x-lab-text`);
  await page.mouse.move(c1.x, c1.y); await page.waitForTimeout(450);
  t.ok((await opOf('monde')) < 0.5 && (await opOf('ipc')) < 0.5 && (await opOf('detail')) === 1, 'survol d’une étiquette : les autres courbes s’estompent');
  tp = await L.tip(page);
  t.ok(tp && /marchés suivis sans interruption par le PAM \(Barkéol, Mbagne, Ndiago, Ouadane, Ould Yenge, Twil\)/.test(tp.text) && /40,0 MRU\/kg · indice 160/.test(tp.text), 'survol : définition et dernière valeur', tp && tp.text);
  t.ok(tp && tp.l >= 0 && tp.r <= 1920 && tp.b <= 1080, 'info-bulle d’étiquette dans la scène', tp);
  await page.mouse.move(20, 20); await page.waitForTimeout(450);
  t.ok((await opOf('monde')) === 1, 'fin du survol : retour immédiat à l’état normal');
  // clavier : Entrée / Espace sur une étiquette ; Échap réaffiche tout
  await page.mouse.click(1000, 5);
  t.ok(await L.tabTo(page, `${R} .x-lab[data-series="monde"]`), 'Tab atteint l’étiquette « prix mondial »');
  await page.keyboard.press('Enter'); await page.waitForTimeout(450);
  t.ok((await opOf('monde')) === 0, 'Entrée : masque la courbe');
  await page.keyboard.press('Escape'); await page.waitForTimeout(450);
  t.ok((await opOf('monde')) === 1, 'Échap : réaffiche tout');
  await page.keyboard.press('Space'); await page.waitForTimeout(450);
  t.ok((await opOf('monde')) === 0, 'Espace : masque la courbe (l’étape ne change pas)');
  t.ok((await deck.state(page)).step === 3, 'Entrée / Espace sur une étiquette n’avancent pas la présentation');
  await deck.go(page, 'menages', 0); await deck.go(page, 'menages', 3);
  t.ok((await opOf('monde')) === 1, 'une courbe masquée puis réintroduite par un changement d’étape est de nouveau affichée');
  await clickLab('ipc'); await page.mouse.move(20, 20); await page.waitForTimeout(450);
  await page.evaluate(() => ATAY.engine.go('sante', 0, { animate: false })); await deck.go(page, 'menages', 3);
  t.ok((await opOf('ipc')) === 1, 'quitter puis revenir sur la slide : l’état d’interface est remis à zéro');

  /* ═══ F. Annotation survolée ════════════════════════════════════════════════════════════════════════════════ */
  t.section('F. annotation : segments 2024 → 2025 mis en évidence');
  s = await snapshot(page);
  await page.mouse.move(s.ann.box.x, s.ann.box.y); await page.waitForTimeout(700);
  s = await snapshot(page); tp = await L.tip(page);
  t.ok(s.halo.every(v => v > 0.25), 'halos des deux derniers segments pendant le survol', s.halo);
  t.ok(tp && /Cours mondial : 17,8 → 14,8 MRU\/kg \(−17 %\)/.test(tp.text) && /Prix au marché : 40,0 → 40,0 MRU\/kg \(0 %\)/.test(tp.text), 'info-bulle de l’annotation : variations −17 % et 0 %', tp && tp.text);
  await page.mouse.move(20, 20); await page.waitForTimeout(900);
  s = await snapshot(page);
  t.ok(s.halo.every(v => v === 0), 'halos retirés après le survol', s.halo);

  /* ═══ G. Aller-retour d'étapes (statique puis animé) ════════════════════════════════════════════════════════ */
  t.section('G. aller-retour 0→1→2→3→2→1→0→3→0');
  const shots = {};
  const CLIP = { x: 270, y: 330, width: 970, height: 655 };            // carte du graphique (hors feuille et blocs : leurs boucles ambiantes ne sont coupées qu'en ?test)
  const shot = async () => page.screenshot({ clip: CLIP });
  for (let i = 0; i <= 3; i++) { await deck.go(page, 'menages', i); shots[i] = await shot(); }
  let worst = 0;
  for (const i of [1, 2, 3, 2, 1, 0, 3, 0, 2]) {
    await deck.go(page, 'menages', i);
    const d = L.pixelDiff(await shot(), shots[i]);
    if (d) worst = Math.max(worst, d.share);
    t.ok(!d || d.share < 0.0005, `retour à l’étape ${i} : pixels identiques`, d);
  }
  await browser.close();
  // même parcours ANIMÉ (vitesse ×3) : l'état d'arrivée ne dépend pas du chemin
  ({ browser, page } = await deck.open({ query: 'embed=1&speed=3', hash: '#/menages/0' }));
  await page.evaluate(() => ATAY.engine.settled(20000)); await page.waitForTimeout(300);
  await page.mouse.move(5, 5);
  for (const i of [1, 2, 3, 2, 1, 0, 3, 0]) {
    await page.evaluate(n => ATAY.engine.go('menages', n, { animate: true }), i);
    await page.evaluate(() => ATAY.engine.settled(20000)); await page.waitForTimeout(150);
    const d = L.pixelDiff(await page.screenshot({ clip: CLIP }), shots[i]);
    t.ok(!d || (d.mean < 0.05 && d.max < 60), `parcours animé : étape ${i} identique à l’état statique`, d);
  }
  // changement d'étape interrompu : étape 1 → 2 → 3 sans attendre
  await page.evaluate(() => ATAY.engine.go('menages', 0, { animate: true })); await page.evaluate(() => ATAY.engine.settled(20000));
  await page.evaluate(() => { ATAY.engine.go('menages', 1, { animate: true }); ATAY.engine.go('menages', 2, { animate: true }); ATAY.engine.go('menages', 3, { animate: true }); });
  await page.evaluate(() => ATAY.engine.settled(20000)); await page.waitForTimeout(200);
  const dI = L.pixelDiff(await page.screenshot({ clip: CLIP }), shots[3]);
  t.ok(!dI || (dI.mean < 0.05 && dI.max < 60), 'étapes enchaînées sans attendre : état final identique', dI);
  t.ok(!L.deck.errors(page).length, 'aucune erreur console pendant le parcours animé', L.deck.errors(page));
  await browser.close();

  /* ═══ H. ?print, mouvement réduit, échelles ═════════════════════════════════════════════════════════════════ */
  t.section('H. ?print, prefers-reduced-motion, 1280×720 et 2560×1440');
  ({ browser, page } = await deck.open({ query: 'print=1' }));
  await page.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 20000 });
  s = await snapshot(page);
  t.ok(s.dots.every(d => d.op === 1) && s.ann.op === 1 && s.ann.clipW > 300 && s.halo.every(v => v === 0), '?print : état final complet (30 marques, annotation, pas de halo)');
  t.ok(s.hint === 'none', '?print : l’aide « cliquez sur une étiquette » n’est pas imprimée', s.hint);
  await browser.close();
  ({ browser, page } = await deck.open({ query: 'embed=1', hash: '#/menages/0', reducedMotion: true }));
  await page.waitForTimeout(400);
  await page.evaluate(() => ATAY.engine.go('menages', 3, { animate: true }));
  s = await snapshot(page);
  t.ok(s.dots.every(d => d.op === 1) && s.ann.op === 1, 'mouvement réduit : état final immédiat (sans attendre)');
  const running = await page.evaluate(sel => document.getAnimations().filter(a => a.playState === 'running' && a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest(sel) && Number.isFinite(a.effect.getTiming().iterations)).length, R);
  t.ok(running === 0, 'mouvement réduit : aucune animation finie en cours dans la slide', running);
  await browser.close();
  const ref = {};
  for (const [w, h] of [[1920, 1080], [1280, 720], [2560, 1440]]) {
    ({ browser, page } = await deck.open({ query: 'test=1', w, h }));
    await deck.go(page, 'menages', 3);
    s = await snapshot(page);
    const k = w / 1920, d = s.dots.find(x => x.series === 'detail' && x.year === 2022);
    if (w === 1920) ref.d = d.c; else {
      t.near(d.c.x, ref.d.x * k, 1.5, `${w}×${h} : marque détail 2022, x à l’échelle`); t.near(d.c.y, ref.d.y * k, 1.5, `${w}×${h} : marque détail 2022, y à l’échelle`);
      t.near(s.panelBox.w, 530 * k, 1.5, `${w}×${h} : largeur du panneau à l’échelle`);
    }
    const inside = await page.evaluate(sel => { const b = document.querySelector(sel).getBoundingClientRect(); return b.width; }, R);
    t.near(inside, w, 1.5, `${w}×${h} : la scène remplit la largeur`);
    await browser.close();
  }

  /* ═══ I. predict, fuites, console ═══════════════════════════════════════════════════════════════════════════ */
  t.section('I. predict, fuites, console');
  ({ browser, page } = await deck.open({ query: 'test=1' }));
  const pr = await page.evaluate(() => { const g = ATAY.engine.get('menages'); return g && g.def.predict; });
  t.ok(pr && pr.options.length === 4 && pr.options.filter(o => o.ok).length === 1, 'predict : 4 options dont une seule juste', pr && pr.options.map(o => o.t));
  t.ok(pr && /0\s%/.test(pr.options.find(o => o.ok).t) && pr.options.every(o => o.why), 'predict : bonne réponse = 0 % (prix au marché inchangé) ; chaque option est expliquée');
  t.ok(pr && /−17|17/.test(pr.prompt) && /0,88/.test(pr.after) && /5 mois/.test(pr.after), 'predict : énoncé (−17 %) et conclusion (r = 0,88, 5 mois) issus des données', pr && pr.after);
  await deck.go(page, 'menages', 3);
  await page.evaluate(() => ATAY.engine.go('sante', 0, { animate: false }));
  await page.evaluate(() => ATAY.engine.settled(10000));
  const leak = await page.evaluate(() => ({ busy: ATAY.anim.busy(), tip: !!document.querySelector('.atay-tip.is-on') }));
  t.ok(leak.busy === 0 && !leak.tip, 'après avoir quitté la slide : aucun tween actif, aucune info-bulle', leak);
  const errs = deck.errors(page);
  t.ok(!errs.length, 'console propre', errs);
  await browser.close();

  process.exit(t.done());
}
main().catch(e => { console.error(e); process.exit(2); });
