/* ATAY — _shared-pont.js : gabarit des 5 slides-passerelles (pont-histoire, pont-sucre, pont-prix, pont-personnes, pont-verres).
 *
 * Une passerelle relie ce qu'on vient de voir à ce qui vient : une phrase-question (Vidaloka, grande), une ligne de précision
 * (Work Sans) et un petit visuel « de → vers » animé. Elle se lit en ~10 s. Même identité que les slides-verre
 * (js/slides/_shared-divider.js : feuille rognée, bloc olive d'angle, vapeur) mais une composition à elle : fond blanc, texte en haut à
 * gauche, visuel en bandeau dessous.
 *
 *     ATAY.defineSlide(ATAY.shared.pont.slide({
 *       id, title, short, kicker, phrase, accent?, precision, precisionAccent?, decor: { leaf:'tl'|'bl'|'r', block:'tr'|'br'|'l' },
 *       visual: { region?, css(P), html(ctx, H), setup(ctx, host, H) → { play(t0) } }
 *     }));
 *
 * ── Chorégraphie d'entrée (ms nominales ; table T) ──
 *   bloc olive : glisse depuis son coin · feuille : dérive en tournant · repère (filet + kicker) · phrase : mot à mot · précision ·
 *   visuel : joué par visual.play(t0) APRÈS la précision (t0 dépend du nombre de mots) → tout tient en ~3 s.
 * ── Interaction : un clic sur le visuel (ou Entrée / Espace sur « Rejouer ») rejoue son animation ; chaque visuel ajoute ses
 *    survols (info-bulle ou mise en évidence). ← / → naviguent comme d'habitude (le visuel porte data-no-nav).
 * ── Contrat respecté : l'état naturel (CSS) EST l'état final (impression, vignettes, mouvement réduit, ?test, retour par la gauche) ;
 *    toute animation passe par le « sac » (bag) qui les annule à l'entrée suivante, à leave() et à destroy().
 * ── Fournit aussi aux visuels : bag, arrow (flèche pointillée qui se dessine), glass (verre qui se remplit / se vide), LEVEL. */
(function () {
  'use strict';
  const A = (window.ATAY = window.ATAY || {});
  A.shared = A.shared || {};

  /* ── Chorégraphie (ms nominales) ────────────────────────────────────────────────────────────────────────────── */
  const T = {
    block: { delay: 0, dur: 900 },
    leaf: { delay: 250, dur: 1300 },
    rule: { delay: 300, dur: 500 },
    kicker: { delay: 430, dur: 600 },
    words: { start: 500, each: 62, dur: 620 },
    precisionGap: 20,           // entre le dernier mot et la précision
    visualGap: 60               // entre la précision et le début du visuel
  };
  const EASE_OUT = 'cubic-bezier(.22,.8,.2,1)';

  /* ── Géométrie du décor : celle des slides Canva (components.css), réutilisée telle quelle ──────────────────── */
  const LEAF = {
    tl: 'left:-100.46px; top:-1.89px; width:341.23px; height:447.52px; rotate:23.65deg; scale:-1 1;',          // haut-leaf-tl
    bl: 'left:-93.24px; top:770.87px; width:341.23px; height:447.52px; rotate:23.65deg; scale:-1 1;',          // duo-leaf-bl
    r: 'left:1683.39px; top:279.77px; width:341.23px; height:447.52px; rotate:23.65deg;'                      // courbe-leaf-r
  };
  const BLOCK = {
    tr: 'left:1672.54px; top:-114.44px; width:324px; height:324px; border-radius:35px;',                       // haut-block-tr
    br: 'left:1653.78px; top:859.1px; width:305.94px; height:273.45px; border-radius:37.07px;',                // verre-block-br
    l: 'left:-101.65px; top:337.2px; width:324px; height:324px; border-radius:35px;'                          // courbe-block-l
  };
  /** Point de départ (px, relatif à la position finale) de la dérive d'entrée : le décor arrive depuis son bord. */
  const DRIFT = {
    leaf: { tl: [-150, -430], bl: [-190, 420], r: [330, -140] },
    block: { tr: [300, -300], br: [320, 280], l: [-300, 0] }
  };
  /** Zone du visuel (px de scène) : bandeau sous le texte, aligné à gauche sur le texte (x 272). */
  const REGION = { left: 272, top: 600, width: 1448, height: 400 };

  /** Niveaux du liquide dans le verre (clip-path sur l'image du verre ; le thé occupe ≈ 37 % du bas, la mousse le reste). */
  const LEVEL = { full: 'inset(0% 0 0 0)', foam: 'inset(57% 0 0 0)', tea: 'inset(62% 0 0 0)', dregs: 'inset(91% 0 0 0)', empty: 'inset(100% 0 0 0)' };

  /* ── Outils ───────────────────────────────────────────────────────────────────────────────────────────────────── */
  /** Découpe une phrase en mots (séparateur = espace ordinaire seulement : l'espace insécable avant « ? » et « : » reste collée
      au mot). `accent` : fragment de la phrase à colorer ; un mot qui le recouvre reçoit acc = true. */
  function splitWords(text, accent) {
    const out = [], re = /[^ ]+/g, a0 = accent ? text.indexOf(accent) : -1, a1 = a0 + (accent ? accent.length : 0);
    let m;
    while ((m = re.exec(text))) out.push({ w: m[0], acc: a0 >= 0 && m.index < a1 && m.index + m[0].length > a0 });
    return out;
  }

  /** « Sac » d'animations d'une instance : tout ce qui est lancé y est enregistré, puis annulé d'un coup (final()). Les handles
      de ctx.anim (draw, pop, fade, grow), les tweens et les animations WAAPI libres y passent ; { final() } est la seule exigence. */
  function makeBag(ctx) {
    const items = [], ms = x => ctx.anim.ms(x);
    return {
      /** Enregistre un handle (ou tout objet { final() }) et le renvoie. */
      add(h) { if (h) items.push(h); return h; },
      /** Animation WAAPI libre (durée et retard en ms nominales, fill « backwards » par défaut : caché pendant le retard). */
      waapi(el, keyframes, o) {
        if (!el || !el.animate) return null;
        const a = el.animate(keyframes, Object.assign({ fill: 'backwards' }, o, { duration: Math.max(1, ms(o.duration)), delay: ms(o.delay || 0) }));
        items.push({ final() { try { a.cancel(); } catch (e) { /* ignoré */ } } });
        return a;
      },
      /** Interpolation rAF (finish() = état final). */
      tween(fn, dur, ease, o) { const t = ctx.anim.tween(fn, dur, ease, o); items.push({ final() { t.finish(); } }); return t; },
      /** Remet tout à l'état final (naturel), sans animation. */
      final() { items.splice(0).forEach(h => { try { h.final(); } catch (e) { /* ignoré */ } }); }
    };
  }

  /** Flèche pointillée « de → vers » dessinée dans `host` : traits ronds espacés révélés par un masque dont le tracé progresse,
      puis pointe (chevron) qui apparaît au bout. `o` : { x, y, w, h (boîte, px relatifs à host), d (chemin dans la boîte), color, width, label }.
      Renvoie { svg, play(bag, ctx, delay, dur) } ; l'état naturel (tout visible) est l'état final. */
  function dottedArrow(host, o) {
    const NS = 'http://www.w3.org/2000/svg', id = A.kit.uid('pont-arrow'), width = o.width || 6, color = o.color || '#648B33';
    const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); Object.keys(attrs || {}).forEach(k => e.setAttribute(k, attrs[k])); if (parent) parent.appendChild(e); return e; };
    const svg = el('svg', { class: 'pont-arrow', viewBox: '0 0 ' + o.w + ' ' + o.h, width: o.w, height: o.h, 'aria-hidden': 'true', focusable: 'false' }, host);
    svg.style.cssText = 'position:absolute;left:' + o.x + 'px;top:' + o.y + 'px;overflow:visible;pointer-events:none';
    const mask = el('mask', { id, maskUnits: 'userSpaceOnUse', x: -40, y: -40, width: o.w + 80, height: o.h + 80 }, el('defs', {}, svg));
    const reveal = el('path', { d: o.d, fill: 'none', stroke: '#fff', 'stroke-width': width + 8, 'stroke-linecap': 'round' }, mask);
    // pointillés : le pas est ajusté pour que le dernier point tombe exactement au bout du tracé (sous la pointe)
    const L = reveal.getTotalLength(), n = Math.max(2, Math.round(L / (width * 2.9))), pitch = (L - 0.3) / n;
    el('path', { d: o.d, fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-dasharray': '0.1 ' + (pitch - 0.1).toFixed(2), mask: 'url(#' + id + ')' }, svg);
    // pointe : deux traits à ±36° de la tangente finale
    const p = reveal.getPointAtLength(L), q = reveal.getPointAtLength(Math.max(0, L - 4));
    const a = Math.atan2(p.y - q.y, p.x - q.x), len = width * 4.6, wing = k => (p.x + Math.cos(a + Math.PI + k * 0.64) * len).toFixed(1) + ' ' + (p.y + Math.sin(a + Math.PI + k * 0.64) * len).toFixed(1);
    const head = el('path', { d: 'M' + wing(-1) + ' L' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ' L' + wing(1), fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
    return {
      svg,
      play(bag, ctx, delay, dur) {
        bag.add(ctx.anim.draw(reveal, { delay, dur, ease: 'inOut' }));
        bag.add(ctx.anim.pop(head, { delay: delay + dur - 120, dur: 380 }));
      }
    };
  }

  /** HTML d'un verre de thé : contour fantôme (gris, discret) + image pleine rognée par clip-path (le liquide).
      `style` positionne l'élément (left/top/width/height) ; `level` = niveau naturel (état final) du liquide. */
  function glassHtml(kit, cls, style, level) {
    const src = kit.asset('img/glass.webp');
    return '<div class="pg ' + cls + '" style="' + style + '"><img class="pg-ghost" src="' + src + '" alt="" aria-hidden="true" draggable="false">'
      + '<img class="pg-liquid" src="' + src + '" alt="" aria-hidden="true" draggable="false" style="clip-path:' + level + '"></div>';
  }
  /** Images-clés du remplissage (vide → thé versé → pause → mousse qui monte) ; reversed = vidage (plein → `bottom`, vide par défaut ;
      LEVEL.dregs = un fond de verre reste, ce qui se lit mieux « verre vidé » que le contour fantôme seul). */
  function fillKeyframes(reversed, bottom) {
    const up = [
      { clipPath: LEVEL.empty, offset: 0, easing: 'cubic-bezier(.45,0,.3,1)' },
      { clipPath: LEVEL.tea, offset: 0.4, easing: 'cubic-bezier(.4,0,.6,1)' },
      { clipPath: LEVEL.foam, offset: 0.5, easing: 'cubic-bezier(.2,.7,.2,1)' },
      { clipPath: LEVEL.full, offset: 1 }
    ];
    if (!reversed) return up;
    return [
      { clipPath: LEVEL.full, offset: 0, easing: 'cubic-bezier(.4,0,.6,1)' },
      { clipPath: LEVEL.foam, offset: 0.45, easing: 'cubic-bezier(.4,0,.6,1)' },
      { clipPath: LEVEL.tea, offset: 0.55, easing: 'cubic-bezier(.5,0,.4,1)' },
      { clipPath: bottom || LEVEL.empty, offset: 1 }
    ];
  }

  /* ── CSS du gabarit (préfixé par l'id de la slide) ──────────────────────────────────────────────────────────── */
  function buildCss(P, opt) {
    const V = opt.visual, R = Object.assign({}, REGION, V.region || {});
    return `
/* décor : bloc olive d'angle et feuille rognée (géométrie des slides Canva) */
${P} .pont-block { ${BLOCK[opt.decor.block]} z-index: 10; }
${P} .pont-leaf { ${LEAF[opt.decor.leaf]} z-index: 10; }
/* texte : repère (filet + kicker), phrase mot à mot, précision */
${P} .pont-text { position: absolute; left: 272px; top: ${opt.textTop || 100}px; width: 1100px; z-index: 20; pointer-events: none; }
${P} .pont-kicker { display: flex; align-items: center; gap: 22px; height: 40px; margin: 0 0 28px; }
${P} .pont-kicker-rule { display: block; width: 72px; height: 4px; border-radius: 2px; background: var(--olive); }
${P} .pont-kicker-text { font: 700 27px/1 var(--font-text); letter-spacing: .17em; color: var(--olive-dark); white-space: nowrap; }
${P} .pont-phrase { margin: 0; text-wrap: balance; font: 400 ${opt.phraseSize || 88}px/${opt.phraseLine || 97}px var(--font-title); color: #000; }
${P} .pont-phrase .w { display: inline-block; }
${P} .pont-acc { color: var(--olive); }
${P} .pont-precision { margin: 28px 0 0; text-wrap: balance; width: ${opt.precisionWidth || 1000}px; font: 400 35px/48px var(--font-text); color: var(--text-soft); }
${P} .pont-precision .pont-acc { color: var(--accent); font-weight: 700; }
/* visuel : zone cliquable (rejoue l'animation), repère de scène propre à chaque passerelle */
${P} .pont-visual { position: absolute; left: ${R.left}px; top: ${R.top}px; width: ${R.width}px; height: ${R.height}px; z-index: 30; cursor: pointer; }
${P} .pont-visual > * { box-sizing: border-box; }
${P} .pont-replay { position: absolute; right: 0; top: calc(100% + 8px); display: inline-flex; align-items: center; gap: 10px; padding: 8px 20px 8px 16px;
  font: 500 22px/1 var(--font-text); color: var(--olive-dark); background: #fff; border: 2px solid rgba(100,139,51,.45); border-radius: 999px; cursor: pointer;
  opacity: 0; transition: opacity .25s ease, background .2s ease, color .2s ease; }
${P} .pont-replay svg { width: 22px; height: 22px; }
${P} .pont-visual:hover .pont-replay, ${P} .pont-replay:focus-visible { opacity: 1; }
${P} .pont-replay:hover { background: var(--olive); color: #fff; }
${P} .pont-replay:focus-visible { outline: 4px solid var(--olive); outline-offset: 4px; }
html.is-print ${P} .pont-replay { display: none; }
/* verre de thé commun (pont-sucre, pont-verres) */
${P} .pg { position: absolute; pointer-events: none; }
${P} .pg img { position: absolute; left: 0; top: 0; width: 100%; height: 100%; display: block; max-width: none; user-select: none; -webkit-user-drag: none; }
${P} .pg-ghost { filter: grayscale(1); opacity: .24; }
${V.css ? V.css(P) : ''}
`;
  }

  /* ── Slide ────────────────────────────────────────────────────────────────────────────────────────────────────── */
  /** Renvoie la définition complète (à passer à ATAY.defineSlide). Voir l'en-tête du fichier pour les options. */
  function slide(opt) {
    if (!opt || !opt.id || !opt.visual) throw new Error('ATAY.shared.pont.slide : « id » et « visual » sont obligatoires.');
    const P = '#slide-' + opt.id;
    opt.decor = Object.assign({ leaf: 'tl', block: 'tr' }, opt.decor);

    return {
      id: opt.id,
      title: opt.title || opt.phrase,
      short: opt.short,
      steps: 0,
      transition: 'fade',
      duration: opt.duration || 10,
      css: buildCss(P, opt),
      create(ctx) {
        const { root, kit } = ctx, esc = kit.esc;
        const words = splitWords(opt.phrase, opt.accent);
        const tPrecision = T.words.start + words.length * T.words.each + T.precisionGap;
        const t0 = tPrecision + T.visualGap;                       // début du visuel
        // précision : le fragment `precisionAccent` (le chiffre à retenir) passe en orange
        const precision = esc(opt.precision);
        const precisionHtml = opt.precisionAccent && precision.indexOf(esc(opt.precisionAccent)) >= 0
          ? precision.replace(esc(opt.precisionAccent), '<span class="pont-acc">' + esc(opt.precisionAccent) + '</span>') : precision;

        const bag = makeBag(ctx);
        const H = { P, T, t0, bag, ctx, LEVEL, EASE_OUT, arrow: dottedArrow, glassHtml: (cls, style, level) => glassHtml(kit, cls, style, level), fillKeyframes };

        root.innerHTML = `
    <div class="block block-olive pont-block" data-anim="fade" data-delay="${T.block.delay}" data-dur="${T.block.dur}" data-loop="float" data-loop-amp="8" data-parallax="0.02"></div>
    <img class="leaf pont-leaf" src="${kit.asset('img/leaf.webp')}" alt="" aria-hidden="true" draggable="false" data-anim="fade" data-delay="${T.leaf.delay}" data-dur="${T.leaf.dur}" data-loop="sway" data-parallax="0.035">
    <div class="pont-text">
      <p class="pont-kicker"><span class="pont-kicker-rule" aria-hidden="true" data-anim="wipe-x" data-delay="${T.rule.delay}" data-dur="${T.rule.dur}"></span><span class="pont-kicker-text" data-anim="rise" data-delay="${T.kicker.delay}" data-dur="${T.kicker.dur}">${esc(opt.kicker)}</span></p>
      <h1 class="pont-phrase" data-stagger="${T.words.each}" data-delay="${T.words.start}">${words.map(w => `<span class="w${w.acc ? ' pont-acc' : ''}" data-anim="rise" data-dur="${T.words.dur}">${esc(w.w)}</span>`).join(' ')}</h1>
      <p class="pont-precision" data-anim="rise" data-delay="${tPrecision}" data-dur="700">${precisionHtml}</p>
    </div>
    <div class="pont-visual" data-anim="fade" data-delay="0" data-dur="1" data-no-nav>
      ${opt.visual.html(ctx, H)}
      <button type="button" class="pont-replay" aria-label="Rejouer l’animation">${ATAY.icons.refresh}<span>Rejouer</span></button>
    </div>
`;
        const $ = s => root.querySelector(s);
        const block = $('.pont-block'), leaf = $('.pont-leaf'), vis = $('.pont-visual');
        const visual = opt.visual.setup(ctx, vis, H) || {};
        const tip = ctx.tooltip;

        /** Entrée du décor : le bloc glisse depuis son coin, la feuille dérive en tournant (puis balance : data-loop). */
        function playDecor() {
          const b = DRIFT.block[opt.decor.block], l = DRIFT.leaf[opt.decor.leaf];
          bag.waapi(block, [{ translate: b[0] + 'px ' + b[1] + 'px' }, { translate: '0px 0px' }], { duration: T.block.dur, delay: T.block.delay, easing: EASE_OUT });
          const base = parseFloat(getComputedStyle(leaf).rotate) || 0;
          bag.waapi(leaf, [
            { translate: l[0] + 'px ' + l[1] + 'px', rotate: (base + 150) + 'deg', offset: 0 },
            { translate: (l[0] * 0.35) + 'px ' + (l[1] * 0.3) + 'px', rotate: (base + 55) + 'deg', offset: 0.55 },
            { translate: '0px 0px', rotate: base + 'deg', offset: 1 }
          ], { duration: T.leaf.dur, delay: T.leaf.delay, easing: 'cubic-bezier(.33,.6,.4,1)' });
        }
        /** Rejoue le visuel seul (clic) : état final puis animation à partir de maintenant. */
        function replay() {
          if (ctx.reduced) return;
          bag.final(); tip.hide();
          if (visual.play) visual.play(0);
        }
        vis.addEventListener('click', replay);

        return {
          // enter() : à CHAQUE entrée on repart de l'état naturel (final) puis on joue l'animation si elle est demandée
          enter(o) {
            bag.final(); tip.hide();
            if (ctx.reduced || o.final || !o.animate) return;
            playDecor();
            if (visual.play) visual.play(t0);
          },
          step() {},
          leave() { bag.final(); tip.hide(); },
          final() { bag.final(); },
          destroy() { bag.final(); tip.hide(); vis.removeEventListener('click', replay); if (visual.destroy) visual.destroy(); }
        };
      }
    };
  }

  A.shared.pont = { T, slide, makeBag, LEVEL, REGION };
})();
