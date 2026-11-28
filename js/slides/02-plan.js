/* ATAY — slide « plan » — Canva 2 : le PLAN en trois questions (une par verre).
 * Mise en page = squelette fidèle du convertisseur (positions, polices, couleurs du PPTX) ; textes inchangés.
 * Entrée : « PLAN » (Oswald) lettre par lettre ; les deux tourbillons verts se TRACENT (stroke-dashoffset, ~1,6 s) puis
 *   dérivent doucement. État 0 = titre + tourbillons.
 * steps: 3 — chaque étape révèle une ligne : le verre se remplit de bas en haut (clip-path) pendant que la question glisse
 *   depuis la droite et se souligne d'un trait olive. Retour arrière : la dernière ligne se retire (verre qui se vide,
 *   question qui repart). Tout est piloté par des transitions CSS sur la classe .is-on : idempotent, réversible, annulable.
 * Interactions : survol (ou focus clavier) d'une ligne révélée → le verre s'incline de 6° et le texte passe en vert profond ;
 *   clic / Entrée / Espace → navigation vers verre-1 / verre-2 / verre-3 (data-go). Une ligne non révélée est inerte
 *   (ni cliquable, ni atteignable au clavier). */
(function () {
  'use strict';

  /* Les trois lignes du plan. Géométrie du PPTX (px de scène) : (left, top) = verre ; gap = écart verre → texte ;
     dy = décalage vertical du texte par rapport au haut du verre (identique pour les deux premières lignes, 28,5 px pour la 3e,
     comme dans la slide Canva). Les textes sont ceux du PPTX, à la lettre. */
  const LINES = [
    { to: 'verre-1', text: 'Combien consommons-nous ?', left: 470.86, top: 331.78, gap: 33.07, dy: 41.41, name: 'le premier verre' },
    { to: 'verre-2', text: 'Qui nous fournit et combien cela coûte ?', left: 470.86, top: 563.86, gap: 41.96, dy: 41.41, name: 'le deuxième verre' },
    { to: 'verre-3', text: 'Quel est le véritable impact ?', left: 470.86, top: 795.96, gap: 33.07, dy: 28.49, name: 'le troisième verre' }
  ];

  /* Chorégraphie (ms nominales, ×1/speed). Les tourbillons se tracent en ~1,6 s : chaque fil dure `dur`, leurs départs
     s'étalent sur `spread`. */
  const T = {
    title: { delay: 250, each: 110, dur: 700 },
    wave: { delay: 0, dur: 1150, spread: 450 },
    swirl: { delay: 150, dur: 1150, spread: 300 },
    lineStagger: 220                                   // écart entre deux lignes révélées d'un coup (saut d'étapes)
  };
  const STROKE = 0.8;                                  // épaisseur du trait pendant le tracé (unités du SVG ≈ 1,3 px)

  /* Un tracé en deux calques (un seul <path> composé ne se « trace » pas fil par fil, et séparer ses sous-tracés casserait les
     trous du remplissage) :
       .st  un <path> sans remplissage PAR FIL : son contour se dessine (stroke-dashoffset, longueur normalisée par pathLength=1)
            sur ~62 % de sa durée, puis le trait s'estompe ;
       .fl  le chemin composé d'origine (tous les fils, trous compris) : son remplissage vert apparaît quand les traits finissent.
     État naturel (CSS) = état final : remplissage plein, trait d'épaisseur nulle. */
  const STROKE_KF = [
    { strokeDasharray: '1 1', strokeDashoffset: 1, strokeWidth: STROKE, strokeOpacity: 1, offset: 0 },
    { strokeDasharray: '1 1', strokeDashoffset: 0, strokeWidth: STROKE, strokeOpacity: 1, offset: 0.62 },
    { strokeDasharray: '1 1', strokeDashoffset: 0, strokeWidth: STROKE, strokeOpacity: 0, offset: 1 }
  ];
  const fillKf = start => [{ fillOpacity: 0, offset: 0 }, { fillOpacity: 0, offset: start }, { fillOpacity: 1, offset: 1 }];

  const GATE = 'data-anim="fade" data-delay="0" data-dur="1"';   // masque jusqu'à l'entrée ; la slide anime elle-même (voir T)

  /* SVG en ligne, un <path> par fil (géométrie : _shared-plan-svg.js, tirée de assets/svg/*.svg par tools/data/build_plan_svg.py).
     Repli : l'image SVG d'origine si ce fichier n'est pas chargé (le tracé animé est alors remplacé par un fondu). */
  function strand(name, cls) {
    const S = window.ATAY.planSvg && window.ATAY.planSvg[name];
    const common = `${GATE} data-loop="float" data-loop-amp="7" data-loop-dur="9000"`;
    if (!S) return `<img class="${cls}" src="assets/svg/${name}-plan.svg" alt="" aria-hidden="true" draggable="false" ${common}>`;
    return `<svg class="${cls} strand" viewBox="${S.viewBox}" aria-hidden="true" focusable="false" ${common}>` +
      `<path class="fl" d="${S.paths.join('')}"/><g class="st">` + S.paths.map(d => `<path d="${d}" pathLength="1"/>`).join('') + '</g></svg>';
  }

  ATAY.defineSlide({
    id: 'plan',
    title: 'PLAN',
    short: 'Plan',
    steps: 3,
    transition: 'fade',
    css: ATAY.intro.letterCss('plan') + `
#slide-plan .swirl { left:-421.27px; top:586.43px; width:800.98px; height:821.9px; rotate:127.65deg; }
#slide-plan .wave { left:1285.41px; top:-105.54px; width:1128.55px; height:282.14px; rotate:33.6deg; }
#slide-plan .strand .fl { fill:#4dbf38; }                                    /* couleur des SVG d'origine */
#slide-plan .strand .st path { fill:none; stroke:#4dbf38; stroke-width:0; }
/* le calque de traits n'existe que pendant le tracé (.is-drawing) : au repos il n'occupe aucune place (et ses fils hors scène ne comptent pas) */
#slide-plan .strand .st { display:none; }
#slide-plan.is-drawing .strand .st { display:inline; }
#slide-plan .ts-plan-title { font-family:'Oswald', sans-serif; font-weight:700; font-size:133.08px; line-height:183.65px; color:#231F20; text-align:center; letter-spacing:13.04px; white-space:pre; }
#slide-plan .plan-title { left:522.94px; top:108.87px; width:778.68px; margin-top:-5.32px; }
#slide-plan .ts-plan-item { font-family:'Vidaloka', serif; font-size:67.52px; line-height:75.63px; color:#000000; }

/* ── lignes : un bouton = verre + question (positions du PPTX : left/top en ligne, écarts en variables) ── */
#slide-plan .lines { position:absolute; left:0; top:0; width:1920px; height:1080px; pointer-events:none; }
#slide-plan .line { position:absolute; display:flex; align-items:flex-start; height:160.1px; margin:0; padding:0; border:0; background:none;
  font:inherit; color:inherit; text-align:left; white-space:nowrap; cursor:pointer; pointer-events:auto; }
#slide-plan .line:not(.is-on) { cursor:default; }
#slide-plan .gl { position:relative; flex:none; width:104.15px; height:160.1px; transform-origin:50% 88%;
  transition:rotate calc(450ms * var(--tm)) var(--ease-spring); }
#slide-plan .gl img { display:block; width:100%; height:100%; clip-path:inset(100% 0 0 0);
  transition:clip-path calc(380ms * var(--tm)) var(--ease-in-out); }
#slide-plan .it { display:block; margin:var(--dy) 0 0 var(--gap); }
#slide-plan .q { position:relative; display:inline-block; opacity:0; translate:170px 0;
  transition:opacity calc(300ms * var(--tm)) ease, translate calc(420ms * var(--tm)) var(--ease-in-out), color calc(250ms * var(--tm)) ease; }
#slide-plan .q::after { content:""; position:absolute; left:0; right:0; bottom:-6px; height:5px; border-radius:3px; background:var(--olive);
  scale:0 1; transform-origin:0 50%; transition:scale calc(300ms * var(--tm)) var(--ease-in-out); }
/* révélée : le verre se remplit de bas en haut, la question glisse depuis la droite, puis se souligne (--d = retard de cascade en ms) */
#slide-plan .line.is-on .gl img { clip-path:inset(0 0 0 0); transition:clip-path calc(950ms * var(--tm)) var(--ease-out) calc((var(--d, 0) + 0) * 1ms * var(--tm)); }
#slide-plan .line.is-on .q { opacity:1; translate:0 0;
  transition:opacity calc(600ms * var(--tm)) var(--ease-out) calc((var(--d, 0) + 260) * 1ms * var(--tm)),
             translate calc(850ms * var(--tm)) var(--ease-out) calc((var(--d, 0) + 260) * 1ms * var(--tm)),
             color calc(250ms * var(--tm)) ease 0s; }
#slide-plan .line.is-on .q::after { scale:1 1; transition:scale calc(700ms * var(--tm)) var(--ease-out) calc((var(--d, 0) + 900) * 1ms * var(--tm)); }
/* survol / focus d'une ligne révélée : le verre s'incline, le texte passe en vert profond */
#slide-plan .line.is-on:hover .gl, #slide-plan .line.is-on:focus-visible .gl { rotate:6deg; }
#slide-plan .line.is-on:hover .q, #slide-plan .line.is-on:focus-visible .q { color:var(--deep); }
/* états instantanés (aller direct à une étape, impression, ?test) et mouvement réduit : aucune transition */
#slide-plan.is-instant *, #slide-plan.is-instant *::after { transition:none !important; }
@media (prefers-reduced-motion: reduce) { #slide-plan *, #slide-plan *::after { transition:none !important; } }
`,
    create(ctx) {
      const root = ctx.root;
      const play = ATAY.intro.player(ctx);

      root.innerHTML = `
    ${strand('swirl', 'swirl')}
    ${strand('wave', 'wave')}
    <div class="tx title ts-plan-title plan-title" ${GATE}><p></p></div>
    <nav class="lines" ${GATE} aria-label="Plan de la présentation : les trois questions">
${LINES.map((l, k) => `      <button type="button" class="line line-${k + 1}" data-line="${k + 1}" data-go="${l.to}" inert
        style="left:${l.left}px;top:${l.top}px;--gap:${l.gap}px;--dy:${l.dy}px"
        aria-label="${l.text} — aller à ${l.name}">
        <span class="gl"><img src="assets/img/glass.webp" alt="" aria-hidden="true" draggable="false"></span>
        <span class="ts-plan-item it"><span class="q">${l.text}</span></span>
      </button>`).join('\n')}
    </nav>
`;
      const $ = s => root.querySelector(s);
      const lines = Array.from(root.querySelectorAll('.line'));
      const word = ATAY.intro.splitLetters($('.plan-title p'), 'PLAN ');     // « PLAN » (+ l'espace finale du PPTX) en lettres
      /* ── L'état i (0…3) : les lignes 1…i sont révélées. IDEMPOTENT : on ne regarde que la classe .is-on déjà posée. ── */
      function render(i, animate) {
        const a = !!animate && !ctx.reduced;
        root.classList.toggle('is-instant', !a);
        let rank = 0;                                          // rang parmi les lignes qui se révèlent maintenant (cascade)
        lines.forEach((ln, k) => {
          const on = i > k, was = ln.classList.contains('is-on');
          if (on !== was) ln.style.setProperty('--d', String(on && a ? rank++ * T.lineStagger : 0));
          ln.classList.toggle('is-on', on);
          ln.inert = !on;                                      // non révélée : ni clic, ni tabulation, ni lecteur d'écran
        });
        void root.offsetWidth;                                 // applique l'état (sans transition si .is-instant) avant de la retirer
        root.classList.remove('is-instant');
      }

      /* ── Entrée : PLAN lettre par lettre ; tourbillons tracés fil par fil ── */
      let drawToken = 0;                                       // invalide la fin d'un tracé interrompu par une nouvelle entrée
      function choreograph() {
        const token = ++drawToken, strokes = [];
        root.classList.add('is-drawing');
        word.spans.forEach((sp, i) => play.run(sp, [{ opacity: 0, translate: '0 64px' }, { opacity: 1, translate: '0 0' }],
          { delay: T.title.delay + i * T.title.each, dur: T.title.dur }));
        [['.wave', T.wave], ['.swirl', T.swirl]].forEach(([sel, t]) => {
          const paths = Array.from($(sel).querySelectorAll('.st path'));
          const n = Math.max(1, paths.length - 1);
          paths.forEach((p, k) => strokes.push(play.run(p, STROKE_KF, { delay: t.delay + (k / n) * t.spread, dur: t.dur, ease: 'inOut' })));
          const total = t.spread + t.dur;                                       // le remplissage suit la fin du tracé
          if (paths.length) play.run($(sel).querySelector('.fl'), fillKf((t.spread + t.dur * 0.55) / total), { delay: t.delay, dur: total, ease: 'inOut' });
          else play.run($(sel), [{ opacity: 0 }, { opacity: 1 }], { delay: t.delay, dur: 1200 });   // repli <img>
        });
        // le calque de traits est retiré quand le dernier fil est tracé (annulé ou terminé : peu importe)
        Promise.allSettled(strokes.filter(Boolean).map(a => a.finished)).then(() => { if (token === drawToken) root.classList.remove('is-drawing'); });
      }

      return {
        enter(opts) {
          play.cancel();
          drawToken++; root.classList.remove('is-drawing');
          render(0, false);                                    // état 0 : titre + tourbillons seulement
          word.fit();
          if (opts.animate && !ctx.reduced) choreograph();
        },
        step(i, opts) { render(i, opts.animate !== false && !opts.final); },
        leave() {},                                            // boucles (dérive des tourbillons) arrêtées par le moteur à la fin de la sortie
        final() { play.cancel(); drawToken++; root.classList.remove('is-drawing'); render(3, false); },
        destroy() { play.cancel(); }
      };
    }
  });
})();
