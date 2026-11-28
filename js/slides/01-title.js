/* ATAY — slide « title » — Canva 1 : la COUVERTURE.
 * Mise en page = squelette fidèle du convertisseur (positions, polices, couleurs du PPTX) ; textes inchangés.
 * Entrée orchestrée (~3 s, durées nominales en ms, voir T) :
 *   1. le dégradé olive balaie de droite à gauche ; 2. la photo monte en fondu avec un léger zoom (1,06 → 1) ;
 *   3. les trois feuilles dérivent depuis les bords (rotation + rebond) puis balancent en boucle ; 4. la pastille
 *   « @Data storytelling » glisse depuis la gauche ; 5. « ATAY » : chaque lettre monte en sortant du flou (90 ms d'écart) ;
 *   6. le sous-titre se révèle par balayage ; 7. la carte « PRESENT BY / BECHIR MADY » monte, puis la bille de l'interrupteur
 *   glisse de gauche à droite avec un petit rebond (la pastille passe de l'olive au vert profond : « allumé »).
 * Ambiance : vapeur au-dessus des deux verres, feuilles qui balancent (data-loop), parallaxe souris sur 3 profondeurs
 *   (photo 0,012 · textes et carte 0,022 · feuilles 0,05).
 * Interaction : clic sur la pastille « BECHIR MADY » (ou Entrée/Espace dessus) ou sur une feuille → confettis de feuilles et
 *   la bille bascule (un clic éteint, le suivant rallume) ; survol d'une feuille → elle tourne son bout vers la souris.
 * Pas d'étape (steps: 0). L'état « final » (impression, vignettes, ?test) est la slide Canva, interrupteur allumé. */
(function () {
  'use strict';

  /* ── Géométrie de l'interrupteur (px de scène, PPTX) : la bille parcourt la pastille d'un bout à l'autre ── */
  const PILL = { left: 1243.76, width: 449.23 }, KNOB = { left: 1630.31, width: 46.41 };
  const KNOB_GAP = PILL.left + PILL.width - (KNOB.left + KNOB.width);        // marge droite de la bille (16,27 px)
  const TRAVEL = KNOB.left - (PILL.left + KNOB_GAP);                         // course de la bille (370,28 px)
  /* Rebond de la bille : le ressort du moteur (dépassement ≈ 10 %) la ferait sortir de la pastille sur 370 px ;
     celui-ci dépasse de 3 % (≈ 11 px < marge de 16 px) : même famille de courbe, amplitude adaptée à la distance. */
  const KNOB_EASE = 'cubic-bezier(.3,1.3,.5,1)';
  const OLIVE = '#648B33', DEEP = '#05602D';

  /* ── Chorégraphie : retards (ms nominales, ×1/speed) — tout entre dans l'ordre de lecture, ~3 s en tout ── */
  const T = {
    veil: { delay: 0, dur: 1100 },
    photo: { delay: 300, dur: 1300, zoom: 1900 },
    leaves: { l: 550, b: 700, r: 850, dur: 1250 },
    tag: { delay: 900, dur: 750, text: 80 },
    letters: { delay: 1300, each: 90, dur: 800 },
    subtitle: { delay: 1700, dur: 850 },
    card: { delay: 1900, dur: 700 },
    knob: { delay: 2350, dur: 650 },
    steam: { delay: 1600, dur: 1200 }
  };

  /* Dérive d'entrée des feuilles : d'où elles viennent (px, degrés ajoutés à leur rotation de repos). */
  const DRIFT = {
    l: { from: '-340px -270px', rot: -75 },       // du coin haut-gauche
    b: { from: '70px 420px', rot: 85 },           // du bord bas
    r: { from: '420px -120px', rot: 100 }         // du bord droit
  };
  /* Feuilles : rotation de repos (PPTX) et miroir — pour calculer vers où elles « regardent » au repos. */
  const LEAVES = {
    l: { rot: 23.65, mirror: -1, w: 341.23, h: 447.52 },
    b: { rot: -42.68, mirror: 1, w: 204.89, h: 268.7 },
    r: { rot: -17.55, mirror: 1, w: 204.89, h: 268.7 }
  };
  const AIM_MAX = 24, AIM_GAIN = 0.55, AIM_NEAR = 0.3;   // inclinaison maximale (°), part de l'écart angulaire suivie, rayon (× hauteur) en deçà duquel on atténue

  /* Entrée « déclarative » : l'élément est caché par le moteur jusqu'à son entrée, puis c'est la slide qui l'anime (T) :
     data-dur="1" = le moteur ne fait qu'ôter le masque, sans fondu propre. */
  const GATE = 'data-anim="fade" data-delay="0" data-dur="1"';

  ATAY.defineSlide({
    id: 'title',
    title: 'ATAY — Un pays qui carbure au thé et au sucre',
    short: 'Couverture',
    steps: 0,
    transition: 'fade',
    css: ATAY.intro.letterCss('title') + `
#slide-title .cover { left:0px; top:0px; width:1920px; height:1080px; }
#slide-title .cover > img { left:0%; top:-23.459%; width:100%; height:133.332%; }
/* parallaxe de la photo : verticale seulement (horizontalement, ses bords apparaîtraient) */
#slide-title .cover > img[data-parallax] { translate: 0 var(--py, 0px); }
#slide-title .veil { left:573.3px; top:0px; width:1352.47px; height:1080px; background:linear-gradient(90deg, rgba(100,139,51,0) 0%, rgba(100,139,51,0.71) 50%, #648B33 100%); }
#slide-title .ts-hero { font-family:'Vidaloka', serif; font-size:288.56px; line-height:403.99px; color:#FFFFFF; text-align:center; white-space:nowrap; }
#slide-title .hero { left:1056.72px; top:292.71px; width:755.28px; margin-top:29.96px; }

/* feuilles : un conteneur (position, rotation et miroir du PPTX) + l'image + une zone de survol qui suit le limbe */
#slide-title .lf { position:absolute; pointer-events:none; }
#slide-title .lf-l { left:159.53px; top:200.33px; width:341.23px; height:447.52px; rotate:23.65deg; scale:-1 1; }
#slide-title .lf-b { left:857.56px; top:715.6px; width:204.89px; height:268.7px; rotate:-42.68deg; }
#slide-title .lf-r { left:1574.28px; top:320.36px; width:204.89px; height:268.7px; rotate:-17.55deg; }
#slide-title .lf .leaf { left:0; top:0; width:100%; height:100%; transition:rotate calc(650ms * var(--tm)) var(--ease-spring); }
#slide-title .lf-hit { position:absolute; inset:0; pointer-events:auto; cursor:pointer; clip-path:${ATAY.intro.LEAF_HULL}; }

/* vapeur au-dessus des deux verres de la photo (hôtes de hauteur nulle posés sur le bord des verres) */
#slide-title .steam-host { position:absolute; height:0; pointer-events:none; isolation:isolate; }   /* isolation : la vapeur reste à son rang dans l'empilement */
#slide-title .steam-l { left:420px; top:518px; width:190px; }          /* partie droite du bord du 1er verre : la feuille cache le reste */
#slide-title .steam-r { left:985px; top:540px; width:330px; }

/* carte « PRESENT BY / BECHIR MADY » : un conteneur plein-scène (toutes les coordonnées restent celles du PPTX) */
#slide-title .byline { position:absolute; left:0; top:0; width:1920px; height:1080px; pointer-events:none; }
#slide-title .veil-2 { left:1195.37px; top:743.21px; width:544.86px; height:218.5px; border-radius:27.16px; background:linear-gradient(90deg, rgba(255,255,255,0.66) 0%, rgba(255,247,247,0.625) 100%); border:4px solid #648B33; }
#slide-title .pill { left:1243.76px; top:852.45px; width:449.23px; height:67.81px; border-radius:30.29px; background:#05602D; transition:background-color calc(450ms * var(--tm)) ease, box-shadow calc(240ms * var(--tm)) ease; }
#slide-title .knob { left:1630.31px; top:863.15px; width:46.41px; height:46.41px; border-radius:50%; background:#FFFFFF; transition:translate calc(650ms * var(--tm)) ${KNOB_EASE}, background-color calc(450ms * var(--tm)) ease; }
#slide-title .byline.is-off .pill { background:${OLIVE}; }
/* éteint : la bille (à gauche, sous « BECHIR ») devient vert profond pour que le texte blanc reste lisible */
#slide-title .byline.is-off .knob { translate:-${TRAVEL}px 0; background:${DEEP}; }
#slide-title .byline:has(.by-hit:hover) .pill, #slide-title .byline:has(.by-hit:focus-visible) .pill { box-shadow:0 0 0 6px rgba(5,96,45,.28); }
#slide-title .by-hit { position:absolute; left:1243.76px; top:852.45px; width:449.23px; height:67.81px; margin:0; padding:0; border:0; border-radius:30.29px; background:none; pointer-events:auto; cursor:pointer; }
#slide-title .tag { left:-26.36px; top:108px; width:511.5px; height:86.31px; border-radius:26.6px; background:#05602D; }
#slide-title .ts-tag-text { font-family:'Vidaloka', serif; font-size:44.65px; line-height:50.01px; color:#FFFFFF; }
#slide-title .tag-text { left:108px; top:126.98px; width:401px; margin-top:-1.61px; }
#slide-title .ts-by-label { font-family:'Work Sans', sans-serif; font-weight:700; font-size:42.16px; line-height:59.03px; color:#05602D; }
#slide-title .by-label { left:1249.54px; top:779.26px; width:462.49px; margin-top:5.25px; }
#slide-title .ts-by-name { font-family:'Work Sans', sans-serif; font-weight:700; font-size:42.16px; line-height:59.03px; color:#FFFFFF; }
#slide-title .by-name { left:1275.73px; top:853.07px; width:305.75px; margin-top:5.25px; }
#slide-title .ts-subtitle { font-family:'Vidaloka', serif; font-size:68.29px; line-height:76.49px; color:#000000; }
#slide-title .subtitle { left:647.41px; top:646.01px; width:1573.91px; margin-top:-2.47px; }
/* mouvement réduit : plus de transition (l'état final est atteint tout de suite) */
@media (prefers-reduced-motion: reduce) { #slide-title .lf .leaf, #slide-title .pill, #slide-title .knob { transition:none; } }
`,
    create(ctx) {
      const { anim, kit } = ctx;
      const root = ctx.root;
      const play = ATAY.intro.player(ctx);
      const leafSrc = 'assets/img/leaf.webp';
      const leaf = k => `<div class="lf lf-${k}" data-leaf="${k}" ${GATE} data-loop="sway" data-loop-phase="0.04" data-parallax="0.05">
      <img class="leaf" src="${leafSrc}" alt="" aria-hidden="true" draggable="false"><span class="lf-hit" data-no-nav aria-hidden="true"></span></div>`;

      root.innerHTML = `
    <div class="cover" data-anim="fade" data-delay="${T.photo.delay}" data-dur="${T.photo.dur}"><img src="assets/img/plate-pour.webp" alt="Plateau de thé mauritanien : deux verres et une théière qui verse le thé" draggable="false" data-parallax="0.012"></div>
    <div class="veil" ${GATE}></div>
    <i class="steam-host steam-l" data-anim="fade" data-delay="${T.steam.delay}" data-dur="${T.steam.dur}"></i>
    <i class="steam-host steam-r" data-anim="fade" data-delay="${T.steam.delay}" data-dur="${T.steam.dur}"></i>
    ${leaf('l')}
    <div class="tx title ts-hero hero" ${GATE} data-parallax="0.022"><p></p></div>
    ${leaf('b')}
    ${leaf('r')}
    <div class="byline" ${GATE} data-parallax="0.022">
      <div class="veil veil-2"></div>
      <div class="pill"></div>
      <div class="knob"></div>
      <div class="tx ts-by-label by-label"><p>PRESENT BY</p></div>
      <div class="tx ts-by-name by-name"><p>BECHIR MADY</p></div>
      <button type="button" class="by-hit" aria-pressed="true" aria-label="BECHIR MADY : interrupteur, faire jaillir des feuilles" data-no-nav></button>
    </div>
    <div class="tag" ${GATE}></div>
    <div class="tx ts-tag-text tag-text" ${GATE}><p>@Data storytelling</p></div>
    <div class="tx subtitle ts-subtitle" ${GATE} data-parallax="0.022"><p>Un pays qui carbure au thé et au sucre</p></div>
`;
      const $ = s => root.querySelector(s);
      const byline = $('.byline'), pill = $('.pill'), knob = $('.knob'), hit = $('.by-hit');
      const photo = $('.cover > img'), veil = $('.veil:not(.veil-2)');
      const tag = $('.tag'), tagText = $('.tag-text'), subtitle = $('.subtitle');
      const word = ATAY.intro.splitLetters($('.hero p'), 'ATAY');       // « ATAY » en 4 lettres, mise en page identique
      let steams = [], confetti = null, knobAnims = [];

      /* ── Interrupteur : allumé (bille à droite, pastille vert profond) ↔ éteint (bille à gauche, pastille olive) ── */
      function setSwitch(on) {
        byline.classList.toggle('is-off', !on);
        hit.setAttribute('aria-pressed', on ? 'true' : 'false');
      }
      const isOn = () => !byline.classList.contains('is-off');

      /* ── Confettis de feuilles + bascule de la bille ── */
      function burst(x, y) {
        knobAnims.splice(0).forEach(a => { try { a.cancel(); } catch (e) { /* ignoré */ } });   // fin de l'entrée de la bille s'il en reste
        if (confetti) confetti.cancel();
        confetti = anim.confetti(root, { x, y, count: 38, spread: 75, size: 30 });
        setSwitch(!isOn());
        ctx.announce(isOn() ? 'Interrupteur allumé : des feuilles jaillissent.' : 'Interrupteur éteint : des feuilles jaillissent.');
      }
      hit.addEventListener('click', e => {
        const p = e.detail ? kit.stagePoint(e) : kit.stageCenter(hit);       // détail 0 = clavier : on part du centre de la pastille
        burst(p.x, p.y);
      });

      /* ── Feuilles : survol = le bout de la feuille se tourne vers la souris ; clic = confettis + bascule ── */
      root.querySelectorAll('.lf').forEach(lf => {
        const L = LEAVES[lf.dataset.leaf], img = lf.querySelector('.leaf'), zone = lf.querySelector('.lf-hit');
        // direction du bout de la feuille au repos, dans la scène : vecteur centre → bout, miroir puis rotation du PPTX
        const vx = (ATAY.intro.LEAF_TIP.x - 0.5) * L.w * L.mirror, vy = (ATAY.intro.LEAF_TIP.y - 0.5) * L.h;
        const rest = Math.atan2(vy, vx) + L.rot * Math.PI / 180;
        const aim = e => {
          if (ctx.reduced || (e.pointerType && e.pointerType !== 'mouse')) return;
          const c = kit.stageCenter(lf), p = kit.stagePoint(e);
          let d = Math.atan2(p.y - c.y, p.x - c.x) - rest;
          d = Math.atan2(Math.sin(d), Math.cos(d)) * 180 / Math.PI;           // écart signé dans ]−180, 180]
          const near = Math.min(1, Math.hypot(p.x - c.x, p.y - c.y) / (AIM_NEAR * L.h));   // près du centre l'angle est instable : on l'atténue
          const deg = Math.max(-AIM_MAX, Math.min(AIM_MAX, d * AIM_GAIN * near));
          img.style.rotate = (L.mirror * deg).toFixed(1) + 'deg';              // le miroir du conteneur inverse le sens visible
        };
        zone.addEventListener('pointermove', aim);
        zone.addEventListener('pointerenter', aim);
        zone.addEventListener('pointerleave', () => { img.style.rotate = ''; });
        zone.addEventListener('click', e => { const p = kit.stagePoint(e); burst(p.x, p.y); });
      });

      /* ── Vapeur : deux volutes douces (olive sur le fond blanc de gauche, blanche sur la photo de droite) ── */
      function startSteam() {
        stopSteam();
        steams = [
          anim.steam($('.steam-l'), { count: 3, width: 130, height: 150, rise: 210, color: 'rgba(90,112,80,.36)' }),
          anim.steam($('.steam-r'), { count: 3, width: 170, height: 190, rise: 230, color: 'rgba(255,255,255,1)' })
        ];
      }
      function stopSteam() { steams.forEach(s => s.stop()); steams = []; }

      /* ── Entrée orchestrée ── */
      function choreograph() {
        // 1. dégradé olive : balayage de droite à gauche (révélé depuis son bord droit)
        play.run(veil, [{ clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0)' }], { delay: T.veil.delay, dur: T.veil.dur, ease: 'inOut' });
        // 2. photo : zoom 1,06 → 1 (le fondu est celui de .cover, déclaré dans le HTML)
        play.run(photo, [{ scale: 1.06 }, { scale: 1 }], { delay: T.photo.delay, dur: T.photo.zoom });
        // 3. feuilles : dérive depuis les bords + rotation, avec rebond (spring) ; l'opacité est une animation à part (« add » ne s'y prête pas)
        root.querySelectorAll('.lf').forEach(lf => {
          const k = lf.dataset.leaf, d = DRIFT[k], o = { delay: T.leaves[k], dur: T.leaves.dur };
          play.run(lf, [{ translate: d.from, rotate: d.rot + 'deg' }, { translate: '0 0', rotate: '0deg' }], Object.assign({ ease: 'spring', composite: 'add' }, o));
          play.run(lf, [{ opacity: 0 }, { opacity: 1 }], { delay: o.delay, dur: 350, ease: 'out' });
        });
        // 4. pastille « @Data storytelling » : glisse depuis la gauche (le texte la suit de près)
        const slide = { translate: '-560px 0', opacity: 0 }, home = { translate: '0 0', opacity: 1 };
        play.run(tag, [slide, home], { delay: T.tag.delay, dur: T.tag.dur });
        play.run(tagText, [slide, home], { delay: T.tag.delay + T.tag.text, dur: T.tag.dur });
        // 5. « ATAY » : chaque lettre monte en sortant du flou
        word.spans.forEach((sp, i) => play.run(sp, [
          { opacity: 0, translate: '0 80px', filter: 'blur(18px)' },
          { opacity: 1, translate: '0 0', filter: 'blur(0px)' }
        ], { delay: T.letters.delay + i * T.letters.each, dur: T.letters.dur }));
        // 6. sous-titre : révélé par balayage de gauche à droite (marges négatives : les jambages ne sont pas rognés)
        play.run(subtitle, [{ clipPath: 'inset(-26px 100% -26px -4px)', opacity: 0 }, { clipPath: 'inset(-26px -26px -26px -4px)', opacity: 1 }],
          { delay: T.subtitle.delay, dur: T.subtitle.dur, ease: 'inOut' });
        // 7. carte : monte ; puis la bille glisse (la pastille s'allume) avec un petit rebond
        play.run(byline, [{ translate: '0 70px' }, { translate: '0 0' }], { delay: T.card.delay, dur: T.card.dur, composite: 'add' });
        play.run(byline, [{ opacity: 0 }, { opacity: 1 }], { delay: T.card.delay, dur: T.card.dur * 0.8 });
        knobAnims = [
          play.run(knob, [{ translate: `-${TRAVEL}px 0` }, { translate: '0 0' }], { delay: T.knob.delay, dur: T.knob.dur, ease: KNOB_EASE, composite: 'add' }),
          play.run(knob, [{ backgroundColor: DEEP }, { backgroundColor: '#FFFFFF' }], { delay: T.knob.delay, dur: T.knob.dur * 0.7, ease: 'inOut' }),
          play.run(pill, [{ backgroundColor: OLIVE }, { backgroundColor: DEEP }], { delay: T.knob.delay, dur: T.knob.dur * 0.7, ease: 'inOut' })
        ].filter(Boolean);
      }

      return {
        enter(opts) {
          play.cancel();
          if (confetti) { confetti.cancel(); confetti = null; }
          knobAnims = [];
          setSwitch(true);
          root.querySelectorAll('.lf .leaf').forEach(i => { i.style.rotate = ''; });
          word.fit();
          if (opts.animate && !ctx.reduced) choreograph();
          if (!opts.final && !ctx.reduced) startSteam();
        },
        step() {},                                   // slide sans étape
        leave() {},                                  // boucles (feuilles) arrêtées par le moteur ; la vapeur s'éteint à la prochaine entrée
        final() { play.cancel(); setSwitch(true); stopSteam(); },     // état statique = slide Canva, interrupteur allumé
        destroy() { play.cancel(); stopSteam(); if (confetti) confetti.cancel(); }
      };
    }
  });
})();
