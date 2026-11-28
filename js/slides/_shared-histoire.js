/* ATAY — code partagé des slides « histoire du thé » : histoire-intro et histoire-1 … histoire-5 (Canva 4 à 9).
 *
 * Les six slides ont la MÊME composition : une carte arrondie (photo + voile olive en dégradé), un titre Vidaloka blanc
 * et, sauf pour l'intro, un court texte Work Sans. Ce fichier construit la slide ; chaque fichier js/slides/NN-<id>.js ne
 * fournit que ce qui change (textes, photo, recadrage Canva, géométrie du titre, direction du Ken Burns) :
 *
 *     ATAY.defineSlide(ATAY.histoire.slide({ id, n, title, short, transition, body, photo, kb, css }));
 *
 * Chorégraphie d'entrée (ms nominales ; le moteur les ramène à ?speed et les coupe en mouvement réduit) :
 *     0     la carte se déploie (échelle .96 → 1 + fondu) ; la photo démarre son Ken Burns (≈ 18 s)
 *     450   le voile olive balaie la carte de gauche à droite
 *     800   le titre apparaît MOT PAR MOT (Vidaloka), 110 ms d'écart
 *     ~1600 le texte courant monte LIGNE PAR LIGNE (les lignes sont mesurées dans le DOM)
 *     ~2300 les cinq points de chapitre apparaissent en cascade, le point du chapitre courant s'allonge en pastille
 *
 * Interaction « regarder la photo » : le survol de la carte (ou un appui long au doigt, ou le focus clavier du bouton masqué
 * « Regarder la photo ») estompe le voile et le texte pour dévoiler la photo ; ils reviennent dès que le pointeur sort.
 * Garde-fous : il faut un VRAI mouvement de souris, posé dans la carte pendant 450 ms, après la fin de l'entrée ; rien n'est
 * déclenché si le laser est actif ou si un volet (aide, vue d'ensemble…) verrouille la navigation.
 *
 * Fidélité : à l'état final (?test, ?print, vignettes, mouvement réduit) la photo est à l'échelle 1, c'est-à-dire exactement
 * le recadrage Canva ; le Ken Burns ne montre JAMAIS plus que ce recadrage (voir kenBurns : bornes du déplacement), donc le
 * logo ou le crédit qu'il masque ne devient jamais visible. La teinte de chaque photo n'est pas modifiée.
 *
 * Seule variable globale : window.ATAY.histoire. Aucune ressource réseau. */
(function () {
  'use strict';
  const A = (window.ATAY = window.ATAY || {});

  /* ── Constantes de chorégraphie (ms nominales) ─────────────────────────────────────────────────────── */
  const T = {
    card: 1000,          // déploiement de la carte (échelle .96 → 1)
    veil: 450,           // début du balayage du voile olive
    veilDur: 1100,       // durée du balayage
    title: 800,          // apparition du 1er mot du titre
    word: 110,           // écart entre deux mots du titre
    wordDur: 700,        // durée d'un mot
    bodyGap: 250,        // le texte démarre 250 ms après le dernier mot du titre
    line: 150,           // écart entre deux lignes du texte
    dotsGap: 550,        // les points démarrent 550 ms après la dernière ligne (ou le dernier mot)
    dot: 70,             // écart entre deux points
    pill: 700,           // allongement du point courant en pastille
    kenBurns: 18000,     // durée du zoom/déplacement lent de la photo
    peekIntent: 450,     // le pointeur doit rester 450 ms dans la carte avant d'estomper voile et texte
    touchHold: 350       // appui long (tactile) avant de dévoiler la photo
  };
  /* Ken Burns : la photo démarre agrandie de 10 % puis revient à l'échelle 1 (cadrage Canva) en ≈ 18 s. */
  const KB_SCALE = 1.1;
  /* Fenêtre de la carte (px de scène, = .hist-photo de components.css) : sert au survol et aux bornes du Ken Burns. */
  const CARD = { left: 168.81, top: 181.61, width: 1582.38, height: 716.77 };
  /* Chapitres, dans l'ordre : cibles des cinq points de navigation (identifiants de js/order.js). */
  const CHAPTERS = ['histoire-1', 'histoire-2', 'histoire-3', 'histoire-4', 'histoire-5'];
  const HOUR = 3600000;                      // durée « infinie » du Ken Burns (voir kenBurns)

  /** CSS partagé des six slides, préfixé par l'identifiant de la slide. */
  function sharedCss(id) {
    const S = '#slide-' + id;
    return `
/* — Carte : enveloppe plein écran (échelle .96 → 1 à l'entrée) ; son centre est celui de la scène = celui de la carte — */
${S} .hist-card { position:absolute; left:0; top:0; width:1920px; height:1080px; pointer-events:none; }
${S} .hist-photo > img { transform-origin: var(--kb-ox, 50%) var(--kb-oy, 50%); }
/* — Mots du titre et du texte (apparition mot par mot / ligne par ligne) — */
${S} .hw { display:inline-block; }
/* — « Regarder la photo » : le voile et le texte s'estompent. Les transitions ne sont actives qu'une fois l'entrée terminée
     (classe .can-peek, posée par enter) : sinon le voile, qui passe de caché à visible, s'allumerait en fondu pendant son balayage. — */
${S}.can-peek .hist-overlay { transition: opacity var(--dur-base) var(--ease-in-out); }
${S}.can-peek .hist-title, ${S}.can-peek .hist-body { transition: opacity var(--dur-base) var(--ease-in-out), translate var(--dur-base) var(--ease-in-out); }
${S}.is-peek .hist-overlay { opacity:0; }
${S}.is-peek .hist-title, ${S}.is-peek .hist-body { opacity:0; translate:0 -12px; }
/* — Points de chapitre : en bas de la carte, alignés sur le texte (x = 247,55) — */
${S} .hist-dots { position:absolute; left:242.55px; top:836px; display:flex; align-items:center; margin:0; padding:0; z-index:20; }
${S} .hist-dot { display:flex; align-items:center; margin:0; padding:11px 5px; border:0; border-radius:12px; background:none; cursor:pointer; }
${S} .hist-dot > i { display:block; width:12px; height:12px; border-radius:6px; background:rgba(255,255,255,.62);
  transform-origin:0 50%; transition: background var(--dur-fast), scale var(--dur-fast) var(--ease-out); }
${S} .hist-dot:hover > i, ${S} .hist-dot:focus-visible > i { background:#fff; scale:1.3; }
${S} .hist-dot:not(.is-current) > i { transform-origin:50% 50%; }
${S} .hist-dot.is-current { cursor:default; }
${S} .hist-dot.is-current > i { width:40px; background:#fff; scale:1; }
${S} .hist-dot:focus-visible { outline:3px solid #fff; outline-offset:0; }   /* le contour olive par défaut est invisible sur le voile olive */
${S} .hist-peek:focus-visible { outline:none; }
`;
  }

  /** Découpe un texte en mots (inline-block : on peut les animer un par un ; les retours à la ligne restent ceux du texte). */
  function wordsHtml(kit, text, cls, delayOf) {
    return text.split(' ').map((w, i) =>
      `<span class="hw ${cls}" data-anim="rise" data-i="${i}" data-delay="${delayOf(i)}" data-dur="${T.wordDur}">${kit.esc(w)}</span>`
    ).join(' ');
  }

  /** Photo (dimensions de l'<img> en % de la carte) → { ox, oy } : centre de la carte exprimé dans le repère de l'image. */
  function originOf(crop) {
    return { ox: (50 - crop.left) / crop.width * 100, oy: (50 - crop.top) / crop.height * 100 };
  }

  /**
   * Fabrique la définition d'une slide « histoire ».
   * @param {object} cfg
   *   id, title (texte brut = titre affiché), short, transition ;
   *   n       0 pour l'intro, 1…5 pour les chapitres (point courant) ;
   *   titleClass  classe typographique du titre (défaut « ts-hist-title », voir components.css) ;
   *   body    texte courant (absent pour l'intro) ;
   *   photo   { file, alt, crop:{left,top,width,height} } — crop = dimensions de l'<img> en % de la carte (fillRect de Canva) ;
   *   kb      { x, y } direction du Ken Burns, de −1 à 1 (fraction du déplacement maximal autorisé) ;
   *   css     géométrie propre à la slide (position du titre et du texte, taille du titre, recadrage de la photo).
   */
  function slide(cfg) {
    const id = cfg.id, n = cfg.n | 0;
    const crop = cfg.photo.crop;
    const cropCss = `#slide-${id} .hist-photo > img { left:${crop.left}%; top:${crop.top}%; width:${crop.width}%; height:${crop.height}%; }`;
    return {
      id, title: cfg.title, short: cfg.short, steps: 0, transition: cfg.transition,
      css: cropCss + '\n' + (cfg.css || '') + sharedCss(id),

      create(ctx) {
        const { kit, anim } = ctx, root = ctx.root;
        const titleCls = cfg.titleClass || 'ts-hist-title';

        /* — Calendrier de la chorégraphie (ms nominales) — */
        const titleWords = cfg.title.split(' ').length;
        const titleEnd = T.title + (titleWords - 1) * T.word;                 // départ du dernier mot du titre
        const bodyStart = titleEnd + T.bodyGap;
        const dotsFrom = (cfg.body ? bodyStart + 2 * T.line : titleEnd) + T.dotsGap;   // recalé après la mesure des lignes

        /* — DOM : carte (photo + voile), zone de survol clavier, titre, texte, points de chapitre — */
        const dots = CHAPTERS.map((target, k) => {
          const cur = n === k + 1;
          return `<button type="button" class="hist-dot${cur ? ' is-current' : ''}" data-anim="pop" data-ease="spring" data-delay="${dotsFrom + k * T.dot}"` +
            ` data-chapter="${k + 1}"${cur ? ' aria-current="true"' : ` data-go="${target}"`} aria-label="Chapitre ${k + 1} sur ${CHAPTERS.length}"><i></i></button>`;
        }).join('');
        root.innerHTML = `
    <div class="hist-card" data-anim="fade" data-dur="${T.card}" data-delay="0">
      <div class="photo hist-photo"><img src="${kit.asset('img/' + cfg.photo.file)}" alt="${kit.esc(cfg.photo.alt)}" draggable="false"></div>
      <div class="overlay hist-overlay" data-anim="wipe-x" data-delay="${T.veil}" data-dur="${T.veilDur}" data-ease="inOut"></div>
    </div>
    <button type="button" class="hist-peek sr-only" aria-label="Regarder la photo" aria-pressed="false"></button>
    <div class="tx title ${titleCls} hist-title"><p>${wordsHtml(kit, cfg.title, 'hw-title', i => T.title + i * T.word)}</p></div>
    ${cfg.body ? `<div class="tx body ts-hist-body hist-body"><p>${wordsHtml(kit, cfg.body, 'hw-body', () => bodyStart)}</p></div>` : ''}
    <nav class="hist-dots" aria-label="Chapitres de l’histoire du thé">${dots}</nav>`;

        const card = root.querySelector('.hist-card'), photo = root.querySelector('.hist-photo');
        const img = photo.querySelector('img'), peekBtn = root.querySelector('.hist-peek');
        const dotsBox = root.querySelector('.hist-dots'), pill = root.querySelector('.hist-dot.is-current > i');
        const bodyWords = Array.from(root.querySelectorAll('.hw-body'));
        const o = originOf(crop);
        img.style.setProperty('--kb-ox', o.ox.toFixed(3) + '%');
        img.style.setProperty('--kb-oy', o.oy.toFixed(3) + '%');

        /* — Lignes du texte : on mesure la position de chaque mot et on donne le même retard aux mots d'une même ligne ;
             les points de chapitre suivent la dernière ligne. offsetTop ignore les transformations (le décalage « rise »
             ne fausse pas la mesure). Refait quand les polices arrivent (la mise en lignes dépend de Work Sans). — */
        let dotsStart = dotsFrom;                               // retard du 1er point (recalé par layoutLines)
        function layoutLines() {
          let line = -1, lastTop = null;
          bodyWords.forEach(w => {
            const top = w.offsetTop;
            if (lastTop === null || Math.abs(top - lastTop) > 8) { line++; lastTop = top; }
            w.dataset.line = String(line);
            w.dataset.delay = String(Math.round(bodyStart + line * T.line));
          });
          if (line >= 0) dotsStart = bodyStart + line * T.line + T.dotsGap;
          Array.from(dotsBox.children).forEach((b, k) => { b.dataset.delay = String(Math.round(dotsStart + k * T.dot)); });
        }
        layoutLines();
        if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(layoutLines);

        /* — Ken Burns : la photo démarre agrandie (1,10) puis revient lentement à son cadrage Canva (échelle 1).
             Bornes du déplacement : à l'échelle s, la fenêtre visible reste dans le recadrage d'origine tant que
             |tx| ≤ (s − 1)·L/2 et |ty| ≤ (s − 1)·H/2 ; comme s − 1 et le déplacement décroissent ensemble (même courbe),
             une direction (x, y) ∈ [−1, 1] × [−1, 1] bornée à 85 % du maximum ne dévoile jamais rien d'extérieur au recadrage.
             Astuce : animation en itérations infinies (durée 1 h, 18 s utiles puis maintien à l'échelle 1) : le moteur ignore
             les boucles infinies dans settled(), et l'id « atay:loop » la fait annuler par le moteur après la sortie. — */
        let kbAnim = null;
        function stopKenBurns() { if (kbAnim) { try { kbAnim.cancel(); } catch (e) { /* ignoré */ } kbAnim = null; } }
        function kenBurns() {
          stopKenBurns();
          const k = cfg.kb || { x: 0, y: 0 }, lim = 0.85 * (KB_SCALE - 1) / 2;
          const tx = Math.max(-1, Math.min(1, k.x)) * lim * CARD.width, ty = Math.max(-1, Math.min(1, k.y)) * lim * CARD.height;
          const useful = T.kenBurns / HOUR;                                // part « utile » de l'animation (offset du keyframe 2)
          kbAnim = img.animate([
            { offset: 0, scale: String(KB_SCALE), translate: tx.toFixed(1) + 'px ' + ty.toFixed(1) + 'px', easing: 'cubic-bezier(.3,0,.3,1)' },
            { offset: useful, scale: '1', translate: '0px 0px' },
            { offset: 1, scale: '1', translate: '0px 0px' }
          ], { duration: Math.max(1, anim.ms(HOUR)), iterations: Infinity, fill: 'both' });
          kbAnim.id = 'atay:loop';
        }

        /* — « Regarder la photo » : survol (souris), appui long (tactile), focus du bouton masqué (clavier) — */
        let peeking = false, armed = true, intent = 0, hold = 0, moved = 0, touching = false;
        function setArmed(on) { armed = on; root.classList.toggle('can-peek', on && !ctx.reduced); }   // on = entrée terminée
        function setPeek(on) {
          if (peeking === on) return;
          peeking = on;
          root.classList.toggle('is-peek', on);
          peekBtn.setAttribute('aria-pressed', String(on));
        }
        function cancelIntent() { if (intent) { ctx.clearTimer(intent); intent = 0; } moved = 0; }
        function cancelHold() { if (hold) { ctx.clearTimer(hold); hold = 0; } }
        /** Pas de dévoilement si le laser est actif (E2 pose html.is-laser) ou si un volet verrouille la navigation. */
        function blocked() {
          const st = A.engine && A.engine.state ? A.engine.state() : null;
          return document.documentElement.classList.contains('is-laser') || !!(st && st.locked);
        }
        function inCard(e) {
          const p = kit.stagePoint(e);
          return p.x >= CARD.left && p.x <= CARD.left + CARD.width && p.y >= CARD.top && p.y <= CARD.top + CARD.height;
        }
        const onDots = e => !!(e.target.closest && e.target.closest('.hist-dots'));
        function onMove(e) {
          if (e.pointerType === 'touch') return;
          if (!armed || onDots(e) || blocked() || !inCard(e)) { cancelIntent(); setPeek(false); return; }
          if (peeking) return;
          moved += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0);      // un « faux » mouvement (0 px) ne compte pas
          if (!intent && moved > 0) intent = ctx.timer(() => { intent = 0; if (!blocked()) setPeek(true); }, T.peekIntent);
        }
        function onDown(e) {
          if (e.pointerType !== 'touch' || !armed || onDots(e) || !inCard(e)) return;
          touching = true;
          hold = ctx.timer(() => { hold = 0; setPeek(true); }, T.touchHold);
        }
        function onUp() { cancelHold(); if (touching) { touching = false; setPeek(false); } }
        function onLeaveStage() { cancelIntent(); setPeek(false); }
        const listeners = [['pointermove', onMove], ['pointerdown', onDown], ['pointerup', onUp], ['pointercancel', onUp], ['pointerleave', onLeaveStage]];
        listeners.forEach(([name, fn]) => root.addEventListener(name, fn, { passive: true }));
        peekBtn.addEventListener('focus', () => setPeek(true));                    // clavier : photo dévoilée tant que le bouton a le focus
        peekBtn.addEventListener('blur', () => setPeek(false));

        /* — Info-bulle des points : titre du chapitre visé (lu dans sa définition, rien n'est recopié) — */
        function chapterTitle(k) {
          const e = A.engine && A.engine.get ? A.engine.get(CHAPTERS[k]) : null;
          return e && e.def ? e.def.title : '';
        }
        function showTip(btn) {
          const t = chapterTitle(Number(btn.dataset.chapter) - 1);
          if (!t) return;
          const c = kit.stageCenter(btn);
          ctx.tooltip.show('<b>' + kit.esc(t) + '</b>', c.x - 24, c.y - 125);   // au-dessus des points, aligné sur le point visé (l'info-bulle se place à (x + 24, y + 24))
        }
        dotsBox.addEventListener('pointerover', e => { const b = e.target.closest('.hist-dot'); if (b) showTip(b); });
        dotsBox.addEventListener('pointerout', e => { if (e.target.closest('.hist-dot')) ctx.tooltip.hide(); });
        dotsBox.addEventListener('focusin', e => { const b = e.target.closest('.hist-dot'); if (b) showTip(b); });
        dotsBox.addEventListener('focusout', () => ctx.tooltip.hide());

        /* — Remise à zéro (appelée à CHAQUE entrée : le moteur rejoue l'état 0) — */
        function reset() { cancelIntent(); cancelHold(); touching = false; setPeek(false); ctx.tooltip.hide(); stopKenBurns(); }

        return {
          enter(opts) {
            reset();
            const animate = !!opts.animate && !ctx.reduced;
            setArmed(!animate);                                 // pendant l'entrée, le survol est ignoré
            if (!animate) return;                               // état final : photo à l'échelle 1 = cadrage Canva
            card.animate([{ scale: '.96' }, { scale: '1' }], { duration: Math.max(1, anim.ms(T.card)), easing: anim.tokens.ease.out, fill: 'backwards' });
            if (pill) pill.animate([{ scale: '.3 1' }, { scale: '1 1' }], { duration: Math.max(1, anim.ms(T.pill)), delay: anim.ms(dotsStart + 4 * T.dot + 150), easing: anim.tokens.ease.spring, fill: 'backwards' });
            kenBurns();
            ctx.timer(() => setArmed(true), dotsStart + 5 * T.dot + T.pill);   // le survol n'est actif qu'une fois l'entrée terminée
          },
          step() {},
          leave() { cancelIntent(); setPeek(false); ctx.tooltip.hide(); },   // le Ken Burns continue jusqu'à la fin de la transition (le moteur l'arrête ensuite)
          final() { reset(); setArmed(true); },
          destroy() { stopKenBurns(); listeners.forEach(([name, fn]) => root.removeEventListener(name, fn)); }
        };
      }
    };
  }

  A.histoire = { slide, CHAPTERS, CARD, T };
})();
