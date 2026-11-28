/* ATAY — _shared-divider.js : code partagé par les trois slides « verre » (verre-1, verre-2, verre-3 ; Canva 3, 15 et 21).
 *
 * Les trois slides Canva ont la MÊME mise en page (cadre olive, question, grand verre, titre du verre, feuille, bloc olive :
 * géométrie dans css/components.css, classes .verre-*) ; seuls changent la question et le titre du verre. Chaque slide
 * appelle donc simplement :
 *
 *     const D = ATAY.shared.divider({ id: 'verre-1', label: 'Le premier verre', question: 'Combien consommons-nous ?' });
 *     ATAY.defineSlide({ id: 'verre-1', …, css: D.css, create: D.create });
 *
 * Options : id (obligatoire), label (titre du verre), question, glassLabel (nom accessible du verre cliquable),
 *           geometry (déclarations CSS propres au squelette d'une slide, par rôle : { label, question, glass, leaf, block, frame }).
 *
 * ── Chorégraphie d'entrée (ms nominales, table TIMELINE ci-dessous ; la transition « pour » du moteur amène la slide) ──
 *   bloc olive : glisse depuis son coin · cadre olive : se dessine (stroke) · question : mot à mot ·
 *   grand verre : se remplit de bas en haut (clip-path : le thé, puis la mousse qui monte, avec quelques bulles) ·
 *   titre du verre : monte avec un léger rebond · feuille : tombe en tournoyant puis balance · vapeur : s'élève du verre.
 * ── Interaction : le verre est un vrai <button> (clic, Entrée, Espace) → jet de vapeur + gerbe de feuilles ; survol/focus → il vibre.
 * ── Ambiance : feuille qui balance (data-loop="sway"), bloc qui dérive, vapeur, légère parallaxe (gérée par le moteur).
 * L'indicateur des trois verres est dans le HUD du moteur : il n'est pas dupliqué ici. Aucune étape (steps: 0).
 *
 * Contrat respecté : enter() remet l'état 0 à CHAQUE entrée ; l'état naturel (CSS) EST l'état final (impression, vignettes,
 * mouvement réduit, ?test) ; toute animation créée ici est annulée à l'entrée suivante et à destroy(). */
(function () {
  'use strict';
  const A = (window.ATAY = window.ATAY || {});
  A.shared = A.shared || {};

  /* ── Valeurs du PPTX et de la chorégraphie (px de scène, ms nominales) ────────────────────────────────────────── */

  /** Cadre olive : dimensions de la boîte (.verre-frame de components.css), trait de 4 px centré sur le tracé du PPTX,
      rayon des coins du tracé (29 019 / 2 951 172 de la largeur d'origine = 11,57 px). */
  const FRAME = { w: 1180.4, h: 383.94, stroke: 4, radius: 11.57 };

  /** Calendrier de l'entrée (délais et durées en ms nominales ; le moteur les divise par ?speed). */
  const TIMELINE = {
    block: { delay: 0, dur: 900 },       // bloc olive : glisse depuis le coin bas-droit
    frame: { delay: 150, dur: 900 },     // cadre : tracé de 900 ms (consigne)
    glass: { delay: 300, dur: 500 },     // verre : apparition du contour fantôme
    fill:  { delay: 450, dur: 1700 },    // verre : remplissage de bas en haut
    words: { start: 650, each: 110, dur: 650 },   // question : un mot toutes les 110 ms
    leaf:  { delay: 800, dur: 1500 },    // feuille : chute en tournoyant, puis balancement (data-loop)
    label: { delay: 1950, dur: 900 },    // titre du verre : monte avec rebond, une fois le verre plein
    steam: { delay: 2100 }               // vapeur ambiante : démarre quand le verre est plein
  };

  /** Remplissage : le thé occupe le bas du verre (≈ 37 % de sa hauteur sur l'image) ; la mousse monte ensuite. */
  const TEA_LEVEL = 'inset(62% 0 0 0)';
  const FILL_KEYFRAMES = [
    { clipPath: 'inset(100% 0 0 0)', offset: 0, easing: 'cubic-bezier(.45,0,.3,1)' },   // vide
    { clipPath: TEA_LEVEL, offset: 0.4, easing: 'cubic-bezier(.4,0,.6,1)' },            // le thé est versé
    { clipPath: 'inset(57% 0 0 0)', offset: 0.5, easing: 'cubic-bezier(.2,.7,.2,1)' },  // petite pause, la mousse se forme
    { clipPath: 'inset(0% 0 0 0)', offset: 1 }                                          // la mousse monte jusqu'au bord
  ];

  /** Bulles de la mousse (position dans le verre en %, diamètre en px) — valeurs fixes : l'état final reste déterministe. */
  const BUBBLES = [
    { x: 30, y: 14, d: 9 }, { x: 42, y: 10, d: 7 }, { x: 52, y: 20, d: 12 }, { x: 61, y: 12, d: 8 }, { x: 70, y: 18, d: 10 },
    { x: 36, y: 24, d: 6 }, { x: 47, y: 8, d: 9 }, { x: 57, y: 26, d: 7 }, { x: 66, y: 22, d: 11 }
  ];

  /** Vapeur ambiante et jet de vapeur : au-dessus du bord du verre (ton sable, visible sur le fond blanc). */
  const STEAM = { left: 1110, top: 124, width: 300, color: 'rgba(176,152,104,.6)', burstColor: 'rgba(176,152,104,.8)' };
  const CONFETTI_ORIGIN = { x: 1262, y: 150 };          // sortie des feuilles : bord supérieur du verre

  const EASE_OUT = 'cubic-bezier(.22,.8,.2,1)';

  /** Découpe une question en mots à révéler un par un. Un signe de ponctuation isolé (« ? ») reste collé au mot qui le précède
      par une espace insécable (il ne passe jamais seul à la ligne, comme dans le texte d'origine). */
  function splitWords(text) {
    const tokens = String(text).trim().split(/\s+/);
    const out = [];   // [{ word, glue }] : glue = séparateur AVANT le mot ('' pour le premier)
    tokens.forEach((t, i) => out.push({ word: t, glue: i === 0 ? '' : (/^[?!:;»]$/.test(t) ? ' ' : ' ') }));
    return out;
  }

  /** Construit le CSS propre aux slides-verre, préfixé par l'id de la slide (la géométrie de base est dans components.css). */
  function buildCss(P, geometry) {
    const g = geometry || {};
    const extra = (sel, decl) => (decl ? `${P} ${sel} { ${decl} }\n` : '');
    return `
/* cadre : dessiné en SVG (le trait se trace) ; la bordure CSS du rôle .frame est neutralisée */
${P} .verre-frame { border: 0; }
${P} .verre-frame svg { display: block; width: 100%; height: 100%; overflow: visible; }
/* les textes ne captent pas la souris : le verre (bouton) passe au-dessus du bord de la question */
${P} .tx { pointer-events: none; }
/* titre du verre : une seule ligne, comme dans le PPTX (boîte à ajustement automatique de hauteur d'une ligne) */
${P} .verre-label { white-space: nowrap; }
${P} .verre-question .w { display: inline-block; }
/* verre : contour fantôme (état « vide »), liquide, bulles ; clip-path animé sur .verre-liquid */
${P} .verre-ghost { opacity: 0; filter: grayscale(1); }
${P} .verre-bubbles { position: absolute; inset: 0; pointer-events: none; }
${P} .verre-bubbles i { position: absolute; display: block; border-radius: 50%; opacity: 0;
  background: radial-gradient(circle at 35% 30%, rgba(255,255,255,.95) 0%, rgba(255,238,205,.7) 55%, rgba(185,120,45,.15) 100%); }
/* le verre cliquable : vrai bouton posé sur l'image (même géométrie, même rotation) */
${P} .verre-glass-btn { position: absolute; display: block; margin: 0; padding: 0; border: 0; background: transparent; cursor: pointer;
  pointer-events: auto; -webkit-tap-highlight-color: transparent; }
${P} .verre-glass-btn:focus-visible { outline: 4px solid var(--olive); outline-offset: 6px; border-radius: 21.57px; }
/* vapeur : hôte sans hauteur posé au-dessus du verre (les volutes montent depuis son bord) */
${P} .verre-steam { position: absolute; left: ${STEAM.left}px; top: ${STEAM.top}px; width: ${STEAM.width}px; height: 0; pointer-events: none; }
${extra('.verre-label', g.label)}${extra('.verre-question', g.question)}${extra('div.verre-glass', g.glass)}${extra('.verre-leaf-b', g.leaf)}${extra('.verre-block-br', g.block)}${extra('.verre-frame', g.frame)}`;
  }

  /** Renvoie { css, create } pour une slide-verre. Voir l'en-tête du fichier pour les options. */
  A.shared.divider = function divider(opt) {
    if (!opt || !opt.id) throw new Error('ATAY.shared.divider : l’option « id » est obligatoire.');
    const P = '#slide-' + opt.id;

    function create(ctx) {
      const { root, anim, kit } = ctx;
      const esc = kit.esc, asset = kit.asset;
      const ms = x => anim.ms(x);

      // ── DOM ────────────────────────────────────────────────────────────────────────────────────────────────
      const words = splitWords(opt.question).map((w, i) => {
        // le délai de chaque mot vient de data-stagger sur <p> (cascade du moteur) ; l'espace est un vrai nœud texte
        return w.glue + `<span class="w" data-anim="rise" data-dur="${TIMELINE.words.dur}" data-word="${i}">${esc(w.word)}</span>`;
      }).join('');
      const bubbles = BUBBLES.map(b => `<i style="left:${b.x}%;bottom:${b.y}%;width:${b.d}px;height:${b.d}px"></i>`).join('');
      const glassName = opt.glassLabel || 'Verre de thé mauritanien : cliquer pour un jet de vapeur et une gerbe de feuilles';

      root.innerHTML = `
    <div class="tx title ts-verre-label verre-label" data-anim="rise" data-ease="spring" data-delay="${TIMELINE.label.delay}" data-dur="${TIMELINE.label.dur}"><p>${esc(opt.label)}</p></div>
    <div class="frame verre-frame" aria-hidden="true"><svg viewBox="0 0 ${FRAME.w} ${FRAME.h}" preserveAspectRatio="none" focusable="false"><rect class="verre-frame-line" x="${FRAME.stroke / 2}" y="${FRAME.stroke / 2}" width="${FRAME.w - FRAME.stroke}" height="${FRAME.h - FRAME.stroke}" rx="${FRAME.radius}" ry="${FRAME.radius}" fill="none" stroke="#648B33" stroke-width="${FRAME.stroke}" data-anim="draw" data-delay="${TIMELINE.frame.delay}" data-dur="${TIMELINE.frame.dur}"/></svg></div>
    <div class="glass verre-glass" data-anim="fade" data-delay="${TIMELINE.glass.delay}" data-dur="${TIMELINE.glass.dur}" data-parallax="0.012"><img class="verre-ghost" src="${asset('img/glass.webp')}" alt="" aria-hidden="true" draggable="false"><img class="verre-liquid" src="${asset('img/glass.webp')}" alt="" aria-hidden="true" draggable="false"><span class="verre-bubbles" aria-hidden="true">${bubbles}</span></div>
    <div class="block block-olive verre-block-br" data-anim="fade" data-delay="${TIMELINE.block.delay}" data-dur="${TIMELINE.block.dur}" data-loop="float" data-loop-amp="8" data-parallax="0.02"></div>
    <img class="leaf verre-leaf-b" src="${asset('img/leaf.webp')}" alt="" aria-hidden="true" draggable="false" data-anim="fade" data-delay="${TIMELINE.leaf.delay}" data-dur="${TIMELINE.leaf.dur}" data-loop="sway" data-parallax="0.035">
    <div class="verre-steam" aria-hidden="true"></div>
    <div class="tx subtitle ts-verre-question verre-question"><p data-stagger="${TIMELINE.words.each}" data-delay="${TIMELINE.words.start}">${words}</p></div>
    <button type="button" class="verre-glass verre-glass-btn" aria-label="${esc(glassName)}" data-parallax="0.012"></button>
`;

      const $ = sel => root.querySelector(sel);
      const block = $('.verre-block-br'), leaf = $('.verre-leaf-b'), glass = $('div.verre-glass'), liquid = $('.verre-liquid'),
        ghost = $('.verre-ghost'), btn = $('.verre-glass-btn'), steamHost = $('.verre-steam');
      const bubbleEls = Array.from(root.querySelectorAll('.verre-bubbles i'));

      // ── Animations WAAPI propres à la slide (annulables) ───────────────────────────────────────────────────
      const live = new Set();      // animations en cours : annulées à l'entrée suivante et à destroy()
      function run(el, keyframes, o) {
        const a = el.animate(keyframes, Object.assign({}, o, { duration: Math.max(1, ms(o.duration)), delay: ms(o.delay || 0) }));
        live.add(a);
        const drop = () => live.delete(a);
        a.finished.then(drop, drop);
        return a;
      }
      function cancelLive() { live.forEach(a => { try { a.cancel(); } catch (e) { /* ignoré */ } }); live.clear(); }

      // ── Entrée orchestrée : tout ce que les attributs data-anim ne savent pas faire ────────────────────────
      function playIntro() {
        // bloc olive : glisse depuis son coin (il dépasse du bord : il arrive de hors-scène, en diagonale)
        run(block, [{ translate: '320px 280px' }, { translate: '0px 0px' }],
          { duration: TIMELINE.block.dur, delay: TIMELINE.block.delay, easing: EASE_OUT, fill: 'backwards' });

        // verre : se remplit de bas en haut (le thé, puis la mousse) ; le contour fantôme s'efface quand il est plein
        run(liquid, FILL_KEYFRAMES, { duration: TIMELINE.fill.dur, delay: TIMELINE.fill.delay, easing: 'linear', fill: 'backwards' });
        run(ghost, [{ opacity: 0 }, { opacity: 0.2, offset: 0.12 }, { opacity: 0.2, offset: 0.8 }, { opacity: 0 }],
          { duration: TIMELINE.fill.dur + TIMELINE.fill.delay - TIMELINE.glass.delay, delay: TIMELINE.glass.delay, easing: 'linear' });
        // bulles : montent dans la mousse pendant la 2e moitié du remplissage
        bubbleEls.forEach((b, i) => {
          const start = TIMELINE.fill.delay + TIMELINE.fill.dur * (0.38 + (i % 5) * 0.07);
          const rise = 150 + ((i * 53) % 130);
          run(b, [{ opacity: 0, translate: '0 0', scale: '.5' }, { opacity: 0.9, offset: 0.25 }, { opacity: 0.7, offset: 0.7 }, { opacity: 0, translate: `${(i % 2 ? 1 : -1) * 10}px ${-rise}px`, scale: '1.1' }],
            { duration: 1000 + (i % 3) * 180, delay: start, easing: 'ease-out' });
        });

        // feuille : tombe en tournoyant (la rotation du PPTX est l'état d'arrivée), puis balance (data-loop="sway")
        const base = parseFloat(getComputedStyle(leaf).rotate) || 0;
        run(leaf, [
          { translate: '-80px -620px', rotate: (base + 330) + 'deg', offset: 0 },
          { translate: '70px -400px', rotate: (base + 215) + 'deg', offset: 0.27 },
          { translate: '-55px -210px', rotate: (base + 95) + 'deg', offset: 0.55 },
          { translate: '30px -75px', rotate: (base - 22) + 'deg', offset: 0.8 },
          { translate: '0px 0px', rotate: base + 'deg', offset: 1 }
        ], { duration: TIMELINE.leaf.dur, delay: TIMELINE.leaf.delay, easing: 'cubic-bezier(.33,.6,.4,1)', fill: 'backwards' });
      }

      // ── Vapeur ambiante (boucle) ───────────────────────────────────────────────────────────────────────────
      let steam = null, steamTimer = 0;
      function startSteam(delay) {
        stopSteam(false);
        steamTimer = ctx.timer(() => { steamTimer = 0; steam = anim.steam(steamHost, { count: 4, width: 150, height: 150, rise: 115, color: STEAM.color }); }, delay);
      }
      function stopSteam(soft) {
        if (steamTimer) { ctx.clearTimer(steamTimer); steamTimer = 0; }
        const s = steam; steam = null;
        if (!s) return;
        if (soft && s.el && s.el.animate) {     // à la sortie : la vapeur s'estompe au lieu de disparaître d'un coup
          const a = s.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms(260), fill: 'forwards' });
          a.finished.then(() => s.stop(), () => s.stop());
        } else s.stop();
      }

      // ── Interaction : jet de vapeur + gerbe de feuilles (clic, Entrée, Espace), vibration au survol ────────
      const bursts = new Set();    // jets de vapeur et confettis en cours (annulés à leave()/destroy())
      const MAX_BURSTS = 8;        // des clics répétés ne s'empilent pas sans limite
      function puff() {
        const layer = document.createElement('div');
        layer.className = 'atay-steam verre-puff';
        steamHost.appendChild(layer);
        const N = 9, list = [];
        for (let i = 0; i < N; i++) {
          const w = document.createElement('i');
          w.className = 'atay-wisp';
          const wd = 120, ht = 150;
          w.style.cssText = `left:${(8 + i * (84 / (N - 1))).toFixed(1)}%;width:${wd}px;height:${ht}px;margin-left:${-wd / 2}px;background:radial-gradient(ellipse at 50% 55%,${STEAM.burstColor} 0%,rgba(255,255,255,0) 68%)`;
          layer.appendChild(w);
          const dx = (i % 2 ? 1 : -1) * (18 + (i * 11) % 34), rise = 230 + (i * 37) % 120;
          list.push(w.animate([
            { offset: 0, translate: '0 0', scale: '.5 .5', opacity: 0 },
            { offset: 0.22, translate: `${dx * 0.4}px ${-rise * 0.35}px`, scale: '1 1.1', opacity: 0.85 },
            { offset: 0.7, translate: `${dx}px ${-rise * 0.8}px`, scale: '1.5 1.8', opacity: 0.4 },
            { offset: 1, translate: `${-dx * 0.4}px ${-rise}px`, scale: '1.9 2.3', opacity: 0 }
          ], { duration: ms(1400 + (i * 97) % 600), delay: ms(i * 55), easing: 'ease-out', fill: 'forwards' }));
        }
        const handle = { cancel() { list.forEach(a => { try { a.cancel(); } catch (e) { /* ignoré */ } }); layer.remove(); bursts.delete(handle); } };
        bursts.add(handle);
        Promise.all(list.map(a => a.finished.catch(() => null))).then(handle.cancel);
      }
      function shake() {
        if (ctx.reduced || glass.getAnimations().some(a => a.id === 'verre-shake')) return;
        const a = run(glass, [
          { rotate: '0deg', translate: '0 0', offset: 0 }, { rotate: '1.6deg', translate: '2px -1px', offset: 0.18 },
          { rotate: '-1.4deg', translate: '-2px 1px', offset: 0.38 }, { rotate: '1deg', translate: '1px 0', offset: 0.6 },
          { rotate: '-.5deg', translate: '0 0', offset: 0.82 }, { rotate: '0deg', translate: '0 0', offset: 1 }
        ], { duration: 520, easing: 'ease-out', composite: 'add' });
        a.id = 'verre-shake';
      }
      function pour() {
        root.dataset.puffs = String((+root.dataset.puffs || 0) + 1);     // trace lisible par les tests
        if (ctx.reduced || bursts.size >= MAX_BURSTS) return;
        puff();
        run(glass, [{ scale: '1' }, { scale: '1.045', offset: 0.3 }, { scale: '1' }], { duration: 480, easing: 'cubic-bezier(.34,1.56,.64,1)', composite: 'add' });
        const c = anim.confetti(root, { x: CONFETTI_ORIGIN.x, y: CONFETTI_ORIGIN.y, count: 34, spread: 55, power: 0.62, size: 30 });
        bursts.add(c);
        c.done.then(() => bursts.delete(c));
      }
      btn.addEventListener('pointerenter', shake);
      btn.addEventListener('focus', shake);
      btn.addEventListener('click', pour);

      return {
        // enter() est appelée à CHAQUE entrée : on repart de zéro. L'état naturel (CSS) est l'état final, donc rien à préparer
        // hors mouvement ; `final` (impression, vignettes) et le mouvement réduit n'ont ni vapeur ni animation.
        enter(opts) {
          cancelLive(); stopSteam(false); bursts.forEach(b => b.cancel());
          root.dataset.puffs = '0';
          if (ctx.reduced || opts.final) return;
          if (opts.animate) playIntro();
          startSteam(opts.animate ? TIMELINE.steam.delay : 0);
        },
        step() {},                                   // slide sans étape
        leave() { stopSteam(true); bursts.forEach(b => b.cancel()); },
        final() { cancelLive(); stopSteam(false); }, // état final = état naturel
        destroy() {
          cancelLive(); stopSteam(false); bursts.forEach(b => b.cancel());
          btn.removeEventListener('pointerenter', shake); btn.removeEventListener('focus', shake); btn.removeEventListener('click', pour);
        }
      };
    }

    return { css: buildCss(P, opt.geometry), create };
  };
})();
