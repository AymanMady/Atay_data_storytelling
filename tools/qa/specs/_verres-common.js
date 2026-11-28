/* Tests de fidélité et de comportement des slides-verre (verre-1, verre-2, verre-3), partagés par leurs trois scripts
   tools/qa/specs/verre-N.check.js. Chrome système + Playwright (voir tools/qa/README.md). Code de sortie 1 si un test échoue.
   Usage : node tools/qa/specs/verre-1.check.js [--keep]   (--keep : conserve les captures dans tools/qa/out/verres/)

   Ce qui est vérifié, par slide :
     1. identité      : titre, transition « pour », 0 étape, textes exacts (titre du verre, question, mots), mise en page du PPTX
                        (positions, polices, tailles, couleurs, cadre olive 4 px, bloc olive, rotation du verre) ;
     2. état final    : tout est visible et immobile (?test), proche de la référence Canva, identique après un aller-retour ;
     3. entrée animée : cadre qui se dessine, mots en cascade, verre qui se remplit de bas en haut, titre après le verre,
                        feuille qui tombe, bloc qui glisse (échantillonnage image par image, ?speed) ; rejouée à l'identique au retour ;
     4. interaction   : survol = le verre vibre ; clic / Entrée / Espace = jet de vapeur + feuilles, sans changer de slide ;
     5. nettoyage     : aucune animation ni élément résiduel après la sortie ;
     6. mouvement réduit (?anim=0 + prefers-reduced-motion) et ?print : état final complet, sans mouvement ni vapeur ;
     7. échelle       : 1280×720 et 2560×1440 donnent la même mise en page ; console propre. */
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const deck = require('../deck');

const PY = '/home/mady/Documents/cours/datastory-telling/project/.venv/bin/python';
const OUT = path.join(deck.WEB, 'tools', 'qa', 'out', 'verres');
const DIFF = path.join(deck.WEB, 'tools', 'qa', 'diff.py');

/** Géométrie et typographie du PPTX (px de scène ; mêmes valeurs que css/components.css, tirées du PPTX de Canva). */
const SPEC = {
  label: { left: 196.41, top: 648.38 - 4.2, width: 920.76, font: 'Vidaloka', size: 116.29, color: 'rgb(0, 0, 0)' },
  question: { left: 214.95, top: 251.1 - 3.6, width: 965.34, font: 'Vidaloka', size: 99.52, color: 'rgb(0, 0, 0)' },
  frame: { left: 194.41, top: 187.44, width: 1180.4, height: 383.94 },
  glass: { left: 1072.73, top: 87, width: 376.11, height: 584.81, rotate: 4.26 },
  block: { left: 1653.78, top: 859.1, width: 305.94, height: 273.45, color: 'rgb(100, 139, 51)' },
  leaf: { left: 905.49, top: 852.5, width: 116.2, height: 152.4, rotate: -29.27 }
};
const OLIVE = 'rgb(100, 139, 51)';

function makeRunner(id) {
  const results = [];
  const test = (name, ok, detail) => { results.push({ name, ok: !!ok, detail }); console.log((ok ? '  ✓ ' : '  ✗ ') + name + (!ok && detail !== undefined ? '  → ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); };
  const near = (a, b, tol = 1) => Math.abs(a - b) <= tol;
  return { results, test, near };
}

/** Diff moyen (0–255) entre deux images via tools/qa/diff.py. */
function meanDiff(a, b) {
  const r = spawnSync(PY, ['-W', 'ignore', DIFF, a, b], { encoding: 'utf8' });
  const m = /écart moyen : ([\d.]+)/.exec(r.stdout || '');
  return m ? parseFloat(m[1]) : NaN;
}
/** Diff moyen entre deux images de tailles différentes (la 2e est redimensionnée à 1920×1080). */
function meanDiffScaled(a, b) {
  const code = 'import sys\nfrom PIL import Image, ImageChops\na=Image.open(sys.argv[1]).convert("RGB").resize((1920,1080),Image.LANCZOS)\nb=Image.open(sys.argv[2]).convert("RGB").resize((1920,1080),Image.LANCZOS)\nd=ImageChops.difference(a,b).convert("L")\nprint(sum(i*c for i,c in enumerate(d.histogram()))/(1920*1080))';
  const r = spawnSync(PY, ['-I', '-c', code, a, b], { encoding: 'utf8' });
  return parseFloat((r.stdout || '').trim());
}

/** Rend les mesures du DOM d'une slide (px de scène : divise par l'échelle du moteur). */
const MEASURE = ([sid]) => {
  const root = document.querySelector('#slide-' + sid), sc = ATAY.engine.scale || 1, st = document.querySelector('#stage').getBoundingClientRect();
  const q = s => root.querySelector(s);
  const box = el => { const b = el.getBoundingClientRect(); return { left: (b.left - st.left) / sc, top: (b.top - st.top) / sc, width: b.width / sc, height: b.height / sc }; };
  const css = (el, p) => getComputedStyle(el)[p];
  const label = q('.verre-label'), question = q('.verre-question'), frame = q('.verre-frame'), line = q('.verre-frame-line'), glass = q('div.verre-glass'),
    block = q('.verre-block-br'), leaf = q('.verre-leaf-b'), liquid = q('.verre-liquid'), btn = q('.verre-glass-btn');
  const cs = el => ({ font: css(el, 'fontFamily'), size: parseFloat(css(el, 'fontSize')), color: css(el, 'color') });
  const norm = s => s.replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
  return {
    label: Object.assign({ text: norm(label.textContent), box: box(label.firstElementChild) }, cs(label)),
    question: Object.assign({ text: norm(question.textContent), box: box(question), words: Array.from(question.querySelectorAll('.w')).map(w => w.textContent) }, cs(question)),
    frame: { box: box(frame), stroke: line.getAttribute('stroke'), strokeWidth: +line.getAttribute('stroke-width'), length: line.getTotalLength(), borderCss: css(frame, 'borderTopWidth') },
    glass: { left: parseFloat(css(glass, 'left')), top: parseFloat(css(glass, 'top')), width: parseFloat(css(glass, 'width')), height: parseFloat(css(glass, 'height')), rotate: parseFloat(css(glass, 'rotate')), imgs: glass.querySelectorAll('img').length, src: liquid.getAttribute('src') },
    block: { left: parseFloat(css(block, 'left')), top: parseFloat(css(block, 'top')), width: parseFloat(css(block, 'width')), height: parseFloat(css(block, 'height')), color: css(block, 'backgroundColor') },
    leaf: { left: parseFloat(css(leaf, 'left')), top: parseFloat(css(leaf, 'top')), width: parseFloat(css(leaf, 'width')), height: parseFloat(css(leaf, 'height')), rotate: parseFloat(css(leaf, 'rotate')), src: leaf.getAttribute('src') },
    btn: { tag: btn.tagName, label: btn.getAttribute('aria-label'), pe: css(btn, 'pointerEvents') }
  };
};

/** État « final » du DOM : tout visible, rien qui bouge. */
const FINAL_STATE = ([sid]) => {
  const root = document.querySelector('#slide-' + sid);
  const animated = Array.from(root.querySelectorAll('[data-anim]'));
  const hidden = animated.filter(e => !e.classList.contains('is-in') || parseFloat(getComputedStyle(e).opacity) < 0.99).map(e => e.className.baseVal || e.className);
  const running = root.getAnimations({ subtree: true }).filter(a => a.effect && a.effect.getComputedTiming().iterations !== Infinity && a.playState === 'running').length;
  const liquid = root.querySelector('.verre-liquid'), ghost = root.querySelector('.verre-ghost');
  const line = root.querySelector('.verre-frame-line');
  return {
    animated: animated.length, hidden, running, wisps: root.querySelectorAll('.atay-wisp').length, confetti: root.querySelectorAll('.atay-leaf').length,
    liquidClip: getComputedStyle(liquid).clipPath, ghostOpacity: getComputedStyle(ghost).opacity, dashoffset: getComputedStyle(line).strokeDashoffset,
    leafTranslate: getComputedStyle(root.querySelector('.verre-leaf-b')).translate, blockTranslate: getComputedStyle(root.querySelector('.verre-block-br')).translate,
    infinite: root.getAnimations({ subtree: true }).filter(a => a.effect && a.effect.getComputedTiming().iterations === Infinity).length
  };
};

/** Lance la navigation animée vers la slide et échantillonne la scène à chaque image jusqu'au calme (+ 1 s de vapeur). */
const SAMPLE_INTRO = async ([sid, id]) => {
  ATAY.engine.build(id);                                       // la slide est créée (hors écran) avant la navigation, comme en présentation
  const root = document.querySelector('#slide-' + sid), samples = [];
  const q = s => root.querySelector(s), words = Array.from(root.querySelectorAll('.verre-question .w'));
  const line = q('.verre-frame-line'), liquid = q('.verre-liquid'), label = q('.verre-label'), leaf = q('.verre-leaf-b'), block = q('.verre-block-br');
  const t0 = performance.now();
  const sampleOnce = () => {
    const clip = getComputedStyle(liquid).clipPath, m = /inset\(([\d.]+)%/.exec(clip);
    const ty = s => { const m2 = /(-?[\d.]+)px\s+(-?[\d.]+)px/.exec(s); return m2 ? [parseFloat(m2[1]), parseFloat(m2[2])] : [0, 0]; };
    samples.push({
      t: performance.now() - t0, clipTop: m ? parseFloat(m[1]) : (clip === 'none' ? 0 : -1), dash: parseFloat(getComputedStyle(line).strokeDashoffset) || 0,
      words: words.map(w => parseFloat(getComputedStyle(w).opacity)), label: parseFloat(getComputedStyle(label).opacity), labelY: ty(getComputedStyle(label).translate)[1],
      leafY: ty(getComputedStyle(leaf).translate)[1], leafRot: getComputedStyle(leaf).rotate, leafOpacity: parseFloat(getComputedStyle(leaf).opacity),
      blockX: ty(getComputedStyle(block).translate)[0], wisps: root.querySelectorAll('.verre-steam .atay-wisp').length
    });
  };
  let stop = false;
  (function loop() { sampleOnce(); if (!stop) requestAnimationFrame(loop); })();
  ATAY.engine.go(id, 0, { animate: true });
  await new Promise(r => setTimeout(r, 400));                 // laisse partir la transition
  await ATAY.engine.settled(30000);
  await new Promise(r => setTimeout(r, 1200));                // la vapeur démarre après le remplissage
  sampleOnce(); stop = true;
  return samples;
};

/** Analyse d'un échantillonnage d'entrée : retourne une liste de contrôles { name, ok, detail }. */
function analyseIntro(all, speed) {
  const out = [];
  // on ne garde que les images après le début de l'entrée de la slide (liquide « vide » : clip ≥ 99 %)
  const i0 = all.findIndex(s => s.clipTop >= 99);
  if (i0 < 0) return [['remplissage : l\u2019entrée a bien démarré (clip ≥ 99 % observé)', false, all.slice(0, 3)]];
  const samples = all.slice(i0);
  const first = (pred) => { const s = samples.find(pred); return s ? s.t : Infinity; };
  const nWords = samples[0].words.length;
  // 1. remplissage : part de « vide » (≥ 99 %), passe par le niveau du thé (55–65 %), décroît sans remonter, finit « sans clip »
  const clips = samples.map(s => s.clipTop).filter(v => v >= 0);
  const started = clips.find(v => v >= 99);
  let monotone = true; for (let i = 1; i < clips.length; i++) if (clips[i] > clips[i - 1] + 0.6) monotone = false;
  out.push(['remplissage : part du verre vide (clip ≥ 99 %)', started !== undefined]);
  out.push(['remplissage : passe par le niveau du thé (55–65 %) puis monte (mousse)', clips.some(v => v > 54 && v < 66)]);
  out.push(['remplissage : monotone (de bas en haut, jamais de retour)', monotone]);
  out.push(['remplissage : finit complet (aucun clip)', samples[samples.length - 1].clipTop === 0]);
  // 2. cadre : le tracé se dessine (dashoffset décroît de la longueur du tracé vers 0)
  const dashMax = Math.max.apply(null, samples.map(s => s.dash));
  let dashMono = true; for (let i = 1; i < samples.length; i++) if (samples[i].dash > samples[i - 1].dash + 1 && samples[i - 1].dash > 0 && samples[i - 1].dash < dashMax - 1) dashMono = false;
  out.push(['cadre : le trait se dessine (dashoffset > 1000 au début, 0 à la fin)', dashMax > 1000 && samples[samples.length - 1].dash === 0, { dashMax }]);
  out.push(['cadre : tracé monotone', dashMono]);
  // 3. mots : chaque mot apparaît après le précédent (cascade), ni tous ensemble ni dans le désordre
  const tWord = []; for (let i = 0; i < nWords; i++) tWord.push(first(s => s.words[i] > 0.05));
  const ordered = tWord.every((t, i) => i === 0 || t >= tWord[i - 1]);
  out.push(['question : les mots entrent un par un, dans l’ordre de lecture', ordered && tWord[nWords - 1] - tWord[0] > 60 / speed * 0.5, { tWord: tWord.map(Math.round) }]);
  out.push(['question : tous les mots finissent opaques', samples[samples.length - 1].words.every(o => o === 1)]);
  // 4. titre du verre : entre après le début du remplissage, monte (translate) puis se pose ; visible à la fin
  const tLabel = first(s => s.label > 0.05), tFill = first(s => s.clipTop >= 0 && s.clipTop < 99);
  out.push(['titre du verre : entre après le début du remplissage', tLabel > tFill, { tLabel: Math.round(tLabel), tFill: Math.round(tFill) }]);
  out.push(['titre du verre : monte (translation > 10 px au début, 0 à la fin)', Math.max.apply(null, samples.map(s => s.labelY)) > 10 && samples[samples.length - 1].labelY === 0]);
  const spring = samples.some(s => s.labelY < -0.5);       // rebond : dépasse brièvement sa position finale
  out.push(['titre du verre : léger rebond (dépasse sa position d’arrivée)', spring]);
  // 5. feuille : tombe de haut en bas en tournant, puis se pose
  const leafYs = samples.map(s => s.leafY);
  out.push(['feuille : tombe (translation ≤ −300 px au départ, 0 à l’arrivée)', Math.min.apply(null, leafYs) <= -300 && samples[samples.length - 1].leafY === 0]);
  const rots = new Set(samples.map(s => s.leafRot)); out.push(['feuille : tournoie (rotation variable)', rots.size > 20]);
  // 6. bloc olive : glisse depuis le coin
  out.push(['bloc olive : glisse depuis son coin (décalage ≥ 200 px au départ, 0 à l’arrivée)', Math.max.apply(null, samples.map(s => s.blockX)) >= 200 && samples[samples.length - 1].blockX === 0]);
  // 7. vapeur : ambiante après le remplissage
  out.push(['vapeur : s’élève du verre une fois plein', samples[samples.length - 1].wisps > 0]);
  // 8. aucune apparition sèche : l'opacité du titre passe par des valeurs intermédiaires
  out.push(['titre du verre : fondu (opacités intermédiaires)', samples.some(s => s.label > 0.05 && s.label < 0.95)]);
  return out;
}

async function run(id, expect) {
  const { results, test, near } = makeRunner(id);
  fs.mkdirSync(OUT, { recursive: true });
  const keep = process.argv.includes('--keep');
  const png = n => path.join(OUT, `${id}-${n}.png`);
  const refPng = path.join(deck.WEB, 'tools', 'reference', 'slides', `ref-${String(expect.canva).padStart(2, '0')}.png`);
  const allErrors = [];
  const nWords = expect.question.split(' ').length;
  console.log(`\n▶ ${id} (Canva ${expect.canva})`);

  /* ── 1. identité et mise en page (?test, 1920×1080) ─────────────────────────────────────────────────────── */
  console.log('1. identité et mise en page');
  let { browser, page } = await deck.open({ query: 'test=1' });
  const flowEntry = (await page.evaluate(() => ATAY.engine.flow())).find(s => s.id === id);
  test('slide présente dans le flux, 0 étape, transition « pour », kind divider', flowEntry && flowEntry.steps === 0 && flowEntry.transition === 'pour' && flowEntry.kind === 'divider', flowEntry);
  test('titre = « ' + expect.title + ' »', flowEntry && flowEntry.title === expect.title, flowEntry && flowEntry.title);
  await deck.go(page, id, 0);
  const m = await page.evaluate(MEASURE, [id]);
  test('titre du verre exact : « ' + expect.label + ' »', m.label.text === expect.label, m.label.text);
  test('question exacte : « ' + expect.question + ' »', m.question.text === expect.question, m.question.text);
  test('question découpée en ' + expect.question.split(' ').length + ' mots (la ponctuation « ? » est un mot)', m.question.words.length === expect.question.split(' ').length, m.question.words);
  test('titre du verre : Vidaloka 116,29 px noir, position du PPTX', /Vidaloka/.test(m.label.font) && near(m.label.size, SPEC.label.size, 0.1) && m.label.color === SPEC.label.color
    && near(m.label.box.left, SPEC.label.left, 1) && near(m.label.box.top, SPEC.label.top, 1.5) && near(m.label.box.width, SPEC.label.width, 1), m.label);
  test('titre du verre sur une seule ligne (hauteur = 1 interligne de 130,25 px)', near(m.label.box.height, 130.25, 1.5), m.label.box.height);
  test('question : Vidaloka 99,52 px noir, position du PPTX', /Vidaloka/.test(m.question.font) && near(m.question.size, SPEC.question.size, 0.1) && m.question.color === SPEC.question.color
    && near(m.question.box.left, SPEC.question.left, 1) && near(m.question.box.top, SPEC.question.top, 1.5) && near(m.question.box.width, SPEC.question.width, 1), m.question);
  test('question sur ' + expect.questionLines + ' lignes (retour à la ligne du squelette Canva : ' + expect.questionBreak + ')', near(m.question.box.height, expect.questionLines * 111.47, 2), m.question.box.height);
  const lineBreaks = await page.evaluate(([sid]) => {      // texte de chaque ligne (regroupe les mots par ordonnée)
    const ws = Array.from(document.querySelectorAll('#slide-' + sid + ' .verre-question .w')), lines = [];
    ws.forEach(w => { const y = Math.round(w.getBoundingClientRect().top / 20); const last = lines[lines.length - 1]; if (last && last.y === y) last.t.push(w.textContent); else lines.push({ y, t: [w.textContent] }); });
    return lines.map(l => l.t.join(' '));
  }, [id]);
  test('retour à la ligne de la question : « ' + expect.questionBreak + ' »', lineBreaks.join('|') === expect.questionBreak, lineBreaks);
  test('cadre : boîte du PPTX (194,41 / 187,44, 1180,4 × 383,94), trait olive #648B33 de 4 px, tracé fermé > 2 900 px',
    near(m.frame.box.left, SPEC.frame.left, 0.6) && near(m.frame.box.top, SPEC.frame.top, 0.6) && near(m.frame.box.width, SPEC.frame.width, 0.6) && near(m.frame.box.height, SPEC.frame.height, 0.6)
    && m.frame.stroke.toLowerCase() === '#648b33' && m.frame.strokeWidth === 4 && m.frame.length > 2900 && m.frame.borderCss === '0px', m.frame);
  test('verre : géométrie du PPTX (1072,73 / 87, 376,11 × 584,81, rotation 4,26°), 3 couches (fantôme, liquide, bulles)',
    near(m.glass.left, SPEC.glass.left, 0.3) && near(m.glass.top, SPEC.glass.top, 0.3) && near(m.glass.width, SPEC.glass.width, 0.3) && near(m.glass.height, SPEC.glass.height, 0.3) && near(m.glass.rotate, SPEC.glass.rotate, 0.01) && m.glass.imgs === 2 && /glass\.webp$/.test(m.glass.src), m.glass);
  test('bloc olive : #648B33, géométrie du PPTX', near(m.block.left, SPEC.block.left, 0.3) && near(m.block.top, SPEC.block.top, 0.3) && near(m.block.width, SPEC.block.width, 0.3) && near(m.block.height, SPEC.block.height, 0.3) && m.block.color === SPEC.block.color, m.block);
  test('feuille : géométrie et rotation du PPTX (116,2 × 152,4, −29,27°)', near(m.leaf.left, SPEC.leaf.left, 0.3) && near(m.leaf.top, SPEC.leaf.top, 0.3) && near(m.leaf.width, SPEC.leaf.width, 0.3) && near(m.leaf.height, SPEC.leaf.height, 0.3) && near(m.leaf.rotate, SPEC.leaf.rotate, 0.01) && /leaf\.webp$/.test(m.leaf.src), m.leaf);
  test('verre cliquable : vrai <button> avec nom accessible, recevant la souris', m.btn.tag === 'BUTTON' && /vapeur/.test(m.btn.label) && m.btn.pe === 'auto', m.btn);

  /* ── 2. état final ──────────────────────────────────────────────────────────────────────────────────────── */
  console.log('2. état final (?test)');
  const f = await page.evaluate(FINAL_STATE, [id]);
  test('tout est visible : ' + f.animated + ' éléments animés (titre, cadre, verre, bloc, feuille + ' + nWords + ' mots), aucun caché', f.animated === 5 + nWords && f.hidden.length === 0, f);
  test('rien ne bouge : aucune animation, aucune vapeur, aucune feuille volante, liquide sans clip, fantôme invisible, trait entier',
    f.running === 0 && f.infinite === 0 && f.wisps === 0 && f.confetti === 0 && f.liquidClip === 'none' && f.ghostOpacity === '0' && /^(0|0px|none)$/.test(f.dashoffset), f);
  await deck.shot(page, png('final'));
  const dRef = meanDiff(png('final'), refPng);
  test('proche de la référence Canva ref-' + expect.canva + ' (écart moyen < 9/255 ; la référence LibreOffice a des défauts connus : feuille, verre' + (id === 'verre-2' ? ', titre sur 2 lignes' : '') + ')', dRef < 9, dRef);
  // aller-retour : le même état revient identique (pixel à pixel)
  await deck.go(page, 'plan', 0); await deck.go(page, id, 0);
  await deck.shot(page, png('final-bis'));
  test('aller-retour (plan → verre) : état final identique au pixel près', meanDiff(png('final'), png('final-bis')) === 0, meanDiff(png('final'), png('final-bis')));
  const st = await deck.state(page);
  test('étapes : aucune (state.steps = 0)', st.steps === 0, st);
  allErrors.push(...deck.errors(page)); await browser.close();

  /* ── 3. entrée animée (échantillonnage image par image) ─────────────────────────────────────────────────── */
  console.log('3. entrée animée (?speed=0.5, navigation « pour » depuis la slide Plan)');
  const SPEED = 0.5;
  ({ browser, page } = await deck.open({ query: 'speed=' + SPEED }));
  await page.evaluate(() => ATAY.engine.go('plan', 0, { animate: false }));
  await deck.settle(page);
  const s1 = await page.evaluate(SAMPLE_INTRO, [id, id]);
  analyseIntro(s1, SPEED).forEach(([name, ok, detail]) => test('1re entrée — ' + name, ok, detail));
  test('1re entrée : ' + s1.length + ' images échantillonnées', s1.length > 60, s1.length);
  // rejouée à l'identique au retour (enter() remet l'état 0)
  await page.evaluate(() => ATAY.engine.go('plan', 0, { animate: false })); await deck.settle(page);
  const s2 = await page.evaluate(SAMPLE_INTRO, [id, id]);
  const ana2 = analyseIntro(s2, SPEED);
  test('2e entrée (après un aller-retour) : mêmes contrôles réussis (' + ana2.filter(a => a[1]).length + '/' + ana2.length + ')', ana2.every(a => a[1]), ana2.filter(a => !a[1]).map(a => a[0]));
  const f2 = await page.evaluate(FINAL_STATE, [id]);
  test('après l’entrée : tout visible, rien de résiduel (hors boucles ambiantes)', f2.hidden.length === 0 && f2.running === 0 && f2.liquidClip === 'none' && f2.ghostOpacity === '0' && f2.leafTranslate !== undefined, f2);
  test('boucles ambiantes actives (sway de la feuille, dérive du bloc, vapeur : ≥ 6 animations infinies)', f2.infinite >= 6, f2.infinite);
  await deck.shot(page, png('entered'));
  allErrors.push(...deck.errors(page)); await browser.close();

  /* ── 4. interaction : survol, clic, clavier ─────────────────────────────────────────────────────────────── */
  console.log('4. interaction (hors ?test : mouvement actif)');
  ({ browser, page } = await deck.open({ query: 'mode=present' }));
  await page.evaluate(() => ATAY.engine.go('plan', 0, { animate: false })); await deck.settle(page);
  await page.evaluate(i => ATAY.engine.go(i, 0, { animate: false }), id); await deck.settle(page);
  await page.waitForTimeout(400);
  const steamOn = await page.evaluate(() => document.querySelectorAll('.slide.is-active .verre-steam > .atay-steam .atay-wisp').length);
  test('arrivée sans animation (retour arrière, lien) : verre plein tout de suite et vapeur ambiante (4 volutes)', steamOn === 4, steamOn);
  const geom = await page.evaluate(() => { const b = document.querySelector('.slide.is-active .verre-glass-btn').getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
  await page.mouse.move(100, 900); await page.waitForTimeout(100);
  await page.mouse.move(geom.x, geom.y);
  await page.waitForTimeout(120);
  const shaking = await page.evaluate(() => document.querySelector('.slide.is-active div.verre-glass').getAnimations().some(a => a.id === 'verre-shake'));
  test('survol : le verre vibre (animation « verre-shake » en cours)', shaking);
  const cursor = await page.evaluate(() => getComputedStyle(document.querySelector('.slide.is-active .verre-glass-btn')).cursor);
  test('survol : curseur « main »', cursor === 'pointer', cursor);
  await page.waitForTimeout(700);
  await page.mouse.click(geom.x, geom.y);
  await page.waitForTimeout(350);
  const c1 = await page.evaluate(() => { const r = document.querySelector('.slide.is-active'); return { puffs: r.dataset.puffs, wisps: r.querySelectorAll('.verre-puff .atay-wisp').length, leaves: r.querySelectorAll('.atay-confetti .atay-leaf').length, id: ATAY.engine.state().id, step: ATAY.engine.state().step }; });
  test('clic sur le verre : jet de vapeur (9 volutes) et gerbe de feuilles (34), sans changer de slide', c1.puffs === '1' && c1.wisps === 9 && c1.leaves === 34 && c1.id === id, c1);
  await page.screenshot({ path: png('click-burst') });
  const inScene = await page.evaluate(() => { const st = document.querySelector('#stage').getBoundingClientRect(); return Array.from(document.querySelectorAll('.slide.is-active .atay-confetti, .slide.is-active .verre-puff')).every(e => { const b = e.getBoundingClientRect(); return b.left >= st.left - 2 && b.right <= st.right + 2; }); });
  test('les calques d’effet ne débordent pas de la scène', inScene);
  await page.evaluate(() => document.querySelector('.slide.is-active .verre-glass-btn').focus());
  await page.keyboard.press('Enter'); await page.waitForTimeout(150);
  await page.keyboard.press('Space'); await page.waitForTimeout(150);
  const c2 = await page.evaluate(() => ({ puffs: document.querySelector('.slide.is-active').dataset.puffs, id: ATAY.engine.state().id }));
  test('clavier : Entrée et Espace sur le verre (focus) déclenchent l’effet, sans avancer d’une slide', c2.puffs === '3' && c2.id === id, c2);
  const focusRing = await page.evaluate(() => { const b = document.querySelector('.slide.is-active .verre-glass-btn'); return getComputedStyle(b).outlineStyle !== 'none' && b.matches(':focus-visible'); });
  test('clavier : anneau de focus visible sur le verre', focusRing);
  await page.screenshot({ path: png('focus') });
  // limite : des clics répétés ne s'empilent pas sans fin
  for (let i = 0; i < 8; i++) await page.mouse.click(geom.x, geom.y);
  const burstMax = await page.evaluate(() => document.querySelector('.slide.is-active').querySelectorAll('.atay-confetti').length);
  test('clics répétés : au plus 4 gerbes simultanées', burstMax <= 4, burstMax);
  // nettoyage à la sortie
  await page.evaluate(() => ATAY.engine.go('plan', 0, { animate: false })); await deck.settle(page);
  const left = await page.evaluate(sid => { const r = document.querySelector('#slide-' + sid); return { anims: r.getAnimations({ subtree: true }).length, wisps: r.querySelectorAll('.atay-wisp').length, confetti: r.querySelectorAll('.atay-confetti').length}; }, id);
  test('après la sortie : aucune animation, vapeur ni confetti résiduel', left.anims === 0 && left.wisps === 0 && left.confetti === 0, left);
  allErrors.push(...deck.errors(page)); await browser.close();

  /* ── 5. mouvement réduit et impression ──────────────────────────────────────────────────────────────────── */
  console.log('5. mouvement réduit (prefers-reduced-motion) et ?print');
  ({ browser, page } = await deck.open({ query: '', reducedMotion: true }));
  await page.evaluate(i => ATAY.engine.go(i, 0, { animate: true }), id); await deck.settle(page);
  const r1 = await page.evaluate(FINAL_STATE, [id]);
  test('mouvement réduit : état final immédiat, rien ne bouge, pas de vapeur', r1.hidden.length === 0 && r1.running === 0 && r1.infinite === 0 && r1.wisps === 0 && r1.liquidClip === 'none', r1);
  const gb = await page.evaluate(() => { const b = document.querySelector('.slide.is-active .verre-glass-btn').getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
  await page.mouse.click(gb.x, gb.y); await page.waitForTimeout(200);
  const r2 = await page.evaluate(() => ({ leaves: document.querySelectorAll('.slide.is-active .atay-leaf').length, wisps: document.querySelectorAll('.slide.is-active .atay-wisp').length, id: ATAY.engine.state().id }));
  test('mouvement réduit : le clic ne lance ni confettis ni vapeur', r2.leaves === 0 && r2.wisps === 0 && r2.id === id, r2);
  await deck.shot(page, png('reduced'));
  allErrors.push(...deck.errors(page)); await browser.close();
  ({ browser, page } = await deck.open({ query: 'print' }));
  const p1 = await page.evaluate(FINAL_STATE, [id]);
  test('?print : slide en état final complet, sans mouvement ni vapeur', p1.animated === 5 + nWords && p1.hidden.length === 0 && p1.running === 0 && p1.infinite === 0 && p1.wisps === 0 && p1.liquidClip === 'none', p1);
  allErrors.push(...deck.errors(page)); await browser.close();

  /* ── 6. échelles ────────────────────────────────────────────────────────────────────────────────────────── */
  console.log('6. échelles 1280×720 et 2560×1440');
  for (const [w, h] of [[1280, 720], [2560, 1440]]) {
    ({ browser, page } = await deck.open({ query: 'test=1', w, h }));
    await deck.go(page, id, 0);
    const ms = await page.evaluate(MEASURE, [id]);
    test(`${w}×${h} : mise en page identique (titre du verre, question, cadre aux positions de scène)`, near(ms.label.box.left, SPEC.label.left, 1) && near(ms.question.box.left, SPEC.question.left, 1) && near(ms.frame.box.width, SPEC.frame.width, 1) && near(ms.label.box.top, SPEC.label.top, 1.5), { l: ms.label.box, q: ms.question.box });
    await deck.shot(page, png('scale-' + w));
    const dd = meanDiffScaled(png('final'), png('scale-' + w));
    test(`${w}×${h} : rendu équivalent à 1920×1080 (écart moyen < 4/255 après mise à l’échelle)`, dd < 4, dd);
    allErrors.push(...deck.errors(page)); await browser.close();
  }

  /* ── 7. console ─────────────────────────────────────────────────────────────────────────────────────────── */
  test('console propre sur toute la session (aucune erreur, aucun avertissement, aucun 404)', allErrors.length === 0, allErrors.slice(0, 5));

  if (!keep) for (const f of fs.readdirSync(OUT)) if (f.startsWith(id + '-')) fs.unlinkSync(path.join(OUT, f));
  const failed = results.filter(r => !r.ok);
  console.log(`\n${failed.length ? '✗' : '✓'} ${id} : ${results.length - failed.length}/${results.length} tests réussis`);
  if (failed.length) failed.forEach(r => console.log('   échec : ' + r.name));
  process.exit(failed.length ? 1 : 0);
}

module.exports = { run };
