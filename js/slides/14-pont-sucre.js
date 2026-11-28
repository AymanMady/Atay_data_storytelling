/* ATAY — slide-passerelle « pont-sucre » : du thé au sucre (entre the-kg-hab et sucre-importations).
 * « Dans chaque verre » : un jeton « 1 kg de thé » à gauche, 24 cubes de sucre qui tombent en cascade à droite (compteur « × 24 »),
 * le verre de thé au centre qui se remplit. Le 24 vient de ATAY.data['pont'].sucre.ratio (data_prep/resultats.json, moyenne 2023–2025,
 * tools/data/build_pont.py) : rien n'est retapé. Gabarit : js/slides/_shared-pont.js.
 * Interaction : survol / focus du jeton ou de la pile = info-bulle (tonnes de thé et de sucre par an) ; un cube survolé se soulève ;
 * clic sur le visuel = rejoue l'animation. */
(function () {
  'use strict';
  const NB = ' ', S = ATAY.data['pont'].sucre, N = S.ratio;       // N = 24

  /** Cube de sucre : trois faces (dessus clair, côtés plus sombres) dans un carré de 52 px. */
  const CUBE = '<svg viewBox="0 0 52 52" width="100%" height="100%" aria-hidden="true" focusable="false">'
    + '<polygon points="26,3 49,15 26,27 3,15" fill="#FFFFFF"/><polygon points="3,15 26,27 26,50 3,38" fill="#EFEADB"/><polygon points="26,27 49,15 49,38 26,50" fill="#DCD4BB"/>'
    + '<g fill="none" stroke="#B5AA85" stroke-width="1.6" stroke-linejoin="round"><polygon points="26,3 49,15 49,38 26,50 3,38 3,15"/><polyline points="3,15 26,27 49,15"/><line x1="26" y1="27" x2="26" y2="50"/></g></svg>';
  const COLS = 8, ROWS = N / COLS;                                       // 8 × 3 = 24 cubes
  const CUBE_PX = 52, GAP = 6, PITCH = CUBE_PX + GAP;
  const PILE = { left: 960, top: 196 };                                    // coin haut-gauche de la pile (px du visuel)

  ATAY.defineSlide(ATAY.shared.pont.slide({
    id: 'pont-sucre',
    short: 'Dans chaque verre',
    kicker: 'DANS CHAQUE VERRE',
    phrase: 'Le thé n\'arrive pas seul' + NB + ': le sucre l\'accompagne.',
    accent: 'le sucre',
    precision: 'Pour 1' + NB + 'kg de thé importé, la Mauritanie importe ' + N + NB + 'kg de sucre (moyenne ' + S.period + ').',
    precisionAccent: N + NB + 'kg de sucre',
    decor: { leaf: 'bl', block: 'tr' },
    visual: {
      region: { top: 560, height: 440 },
      css: P => `
${P} .ps-token { position: absolute; left: 0; top: 118px; width: 236px; height: 236px; border-radius: 50%; background: var(--deep); color: #fff; text-align: center;
  box-shadow: 0 18px 40px rgba(5,40,20,.22); outline: none; transform-origin: 50% 50%; transition: scale .25s var(--ease-spring); }
${P} .ps-token:hover, ${P} .ps-token:focus-visible { scale: 1.05; }
${P} .ps-token:focus-visible { box-shadow: 0 0 0 5px #fff, 0 0 0 9px var(--olive); }
${P} .ps-token b { display: block; margin-top: 62px; font: 400 76px/1 var(--font-title); }
${P} .ps-token span { display: block; margin-top: 6px; font: 500 30px/1 var(--font-text); letter-spacing: .02em; }
${P} .ps-token img { position: absolute; right: -22px; top: -26px; width: 92px; height: auto; rotate: 28deg; pointer-events: none; filter: drop-shadow(0 6px 8px rgba(0,0,0,.22)); }
${P} .ps-glass { left: 590px; top: 20px; width: 262px; height: 403px; }
${P} .ps-steam { position: absolute; left: 640px; top: 56px; width: 160px; height: 0; pointer-events: none; }
${P} .ps-count { position: absolute; left: ${PILE.left - 10}px; top: 30px; width: ${COLS * PITCH - GAP + 20}px; text-align: center; font: 400 118px/1.1 var(--font-title); color: var(--accent); white-space: nowrap; }
${P} .ps-pile { position: absolute; left: ${PILE.left}px; top: ${PILE.top}px; width: ${COLS * PITCH - GAP}px; height: ${ROWS * PITCH - GAP}px; outline: none; border-radius: 12px; }
${P} .ps-pile:focus-visible { box-shadow: 0 0 0 5px #fff, 0 0 0 9px var(--olive); }
${P} .ps-cube { position: absolute; width: ${CUBE_PX}px; height: ${CUBE_PX}px; transition: translate .22s var(--ease-spring); }
${P} .ps-cube:hover { translate: 0 -7px; }
${P} .ps-cap { position: absolute; left: ${PILE.left - 10}px; top: ${PILE.top + ROWS * PITCH + 10}px; width: ${COLS * PITCH - GAP + 20}px; text-align: center; font: 500 30px/1.2 var(--font-text); color: var(--text-soft); }
${P} .atay-tip div { margin-top: 3px; white-space: nowrap; }
${P} .atay-tip .tr { color: var(--accent); font-weight: 700; }
`,
      html(ctx, H) {
        const kit = ctx.kit;
        // glass : image fournie par le gabarit (liquide plein = état final) ; cubes : de bas en haut, de gauche à droite (ordre de chute)
        const cubes = [];
        for (let i = 0; i < N; i++) {
          const rowFromBottom = Math.floor(i / COLS), col = i % COLS;
          cubes.push(`<i class="ps-cube" data-i="${i}" style="left:${col * PITCH}px;top:${(ROWS - 1 - rowFromBottom) * PITCH}px">${CUBE}</i>`);
        }
        return `
      <div class="ps-token" tabindex="0" role="img" aria-label="1${NB}kg de thé"><b>1${NB}kg</b><span>de thé</span><img src="${kit.asset('img/leaf.webp')}" alt="" aria-hidden="true" draggable="false"></div>
      ${H.glassHtml('ps-glass', '', H.LEVEL.full)}
      <div class="ps-steam" aria-hidden="true"></div>
      <div class="ps-count" aria-label="fois ${N}">${kit.TIMES}${NB}${N}</div>
      <div class="ps-pile" tabindex="0" role="img" aria-label="${N} cubes de sucre">${cubes.join('')}</div>
      <div class="ps-cap">${N}${NB}kg de sucre</div>`;
      },
      setup(ctx, host, H) {
        const { kit, anim, d3 } = ctx, bag = H.bag, C = ctx.charts.colors;
        const $ = s => host.querySelector(s);
        const token = $('.ps-token'), glass = $('.ps-glass'), liquid = $('.pg-liquid'), count = $('.ps-count'), pile = $('.ps-pile'), cap = $('.ps-cap'), steamHost = $('.ps-steam');
        const cubes = Array.from(host.querySelectorAll('.ps-cube'));
        const label = kit.TIMES + kit.NBSP;

        // flèches pointillées : le thé et le sucre vont dans le verre
        const arrowTea = H.arrow(host, { x: 252, y: 168, w: 326, h: 96, d: 'M 2 58 C 90 10, 232 10, 322 54', color: C.olive, width: 6 });
        const arrowSugar = H.arrow(host, { x: 862, y: 236, w: 92, h: 70, d: 'M 88 40 C 64 22, 32 22, 4 42', color: C.olive, width: 6 });

        // info-bulle : les deux tonnages derrière le « × 24 » (moyenne 2023–2025, data/pont.js)
        const tipHtml = () => '<b>1' + kit.NBSP + 'kg de thé → ' + N + kit.NBSP + 'kg de sucre</b><div>moyenne ' + S.period + ', par an</div>'
          + '<div>thé : ' + kit.fr(S.theT) + kit.NBSP + 't</div><div>sucre : ' + kit.fr(S.sucreT) + kit.NBSP + 't</div><div class="tr">' + kit.fr(S.sucreT) + ' ÷ ' + kit.fr(S.theT) + ' ≈ ' + N + '</div>';
        ctx.charts.bindTip(d3.selectAll([token, pile, count]), tipHtml, ctx.tooltip);

        // vapeur ambiante au-dessus du verre (une fois plein)
        let steamTimer = 0, steam = null;
        const stopSteam = () => { if (steamTimer) { ctx.clearTimer(steamTimer); steamTimer = 0; } if (steam) { steam.stop(); steam = null; } };
        const startSteam = delay => { stopSteam(); steamTimer = ctx.timer(() => { steamTimer = 0; steam = anim.steam(steamHost, { count: 3, width: 120, height: 120, rise: 80, color: 'rgba(176,152,104,.55)' }); }, delay); };

        const DROP = 480, EACH = 38;                       // chute d'un cube (ms) et écart entre deux cubes
        const landed = p => Math.max(0, Math.min(N, Math.floor((p * (N * EACH + DROP) - DROP) / EACH) + 1));   // cubes posés à la progression p du film

        return {
          play(t0) {
            const E = H.EASE_OUT;
            // jeton : rebond, feuille qui se pose
            bag.waapi(token, [{ opacity: 0, scale: .5 }, { opacity: 1, scale: 1 }], { duration: 640, delay: t0, easing: 'cubic-bezier(.34,1.56,.64,1)' });
            bag.waapi(token.querySelector('img'), [{ opacity: 0, rotate: '-40deg', translate: '-30px 24px' }, { opacity: 1, rotate: '28deg', translate: '0 0' }], { duration: 800, delay: t0 + 350, easing: E });
            arrowTea.play(bag, ctx, t0 + 380, 700);
            // verre : le thé est versé puis la mousse monte (comme les slides-verre) ; la vapeur démarre quand il est plein
            bag.waapi(glass, [{ opacity: 0 }, { opacity: 1 }], { duration: 420, delay: t0 + 450 });
            bag.waapi(liquid, H.fillKeyframes(false), { duration: 1400, delay: t0 + 450, easing: 'linear' });
            bag.add({ final: stopSteam });                    // la vapeur s'arrête avec le reste (leave, rejeu, état final)
            startSteam(t0 + 1900);
            arrowSugar.play(bag, ctx, t0 + 850, 500);
            // pile de sucre : 24 cubes tombent en cascade, le compteur suit ceux qui se posent
            cubes.forEach((c, i) => bag.waapi(c, [{ opacity: 0, translate: '0 -230px', rotate: (i % 2 ? 14 : -14) + 'deg' }, { opacity: 1, offset: 0.25 }, { opacity: 1, translate: '0 0', rotate: '0deg' }],
              { duration: DROP, delay: t0 + 900 + i * EACH, easing: 'cubic-bezier(.34,1.25,.64,1)' }));
            count.textContent = label + '0';
            bag.waapi(count, [{ opacity: 0, translate: '0 20px' }, { opacity: 1, translate: '0 0' }], { duration: 500, delay: t0 + 850, easing: E });
            bag.add({ final() { count.textContent = label + N; } });
            bag.tween(p => { count.textContent = label + landed(p); }, N * EACH + DROP, 'linear', { delay: t0 + 900 });
            bag.waapi(cap, [{ opacity: 0, translate: '0 14px' }, { opacity: 1, translate: '0 0' }], { duration: 560, delay: t0 + 900 + N * EACH, easing: E });
          },
          destroy() { stopSteam(); }
        };
      }
    }
  }));
})();
