/* ATAY — anim.js : moteur d'animations (ARCHITECTURE §6).
   • Attributs déclaratifs data-anim / data-delay / data-dur / data-ease / data-stagger / data-from / data-to /
     data-loop / data-parallax / data-count (+ data-decimals, data-from-value, data-suffix, data-prefix).
   • Fonctions : play, reset, setStep, stagger, count, draw, grow, pop, fade, tween, after, parallax, confetti, steam.
   • Principes : Web Animations API ; on n'anime que opacity / translate / scale / rotate / clip-path / stroke-dashoffset
     (propriétés de transformation INDIVIDUELLES : elles se composent avec le `transform` propre à l'élément, donc une feuille
     déjà tournée de 20° garde sa rotation) ; l'état naturel (final) est celui du CSS : une animation annulée = état final.
   • Aucune apparition sèche : les éléments animés sont cachés par le CSS (base.css) jusqu'à leur entrée.
   • Respecte ?speed, ?anim=0, ?test et prefers-reduced-motion (états finaux instantanés, pas de boucles). */
(function () {
  'use strict';
  const A = (window.ATAY = window.ATAY || {});
  const kit = A.kit;

  const HAS_WAAPI = typeof Element !== 'undefined' && typeof Element.prototype.animate === 'function';
  const CAN_INDIV = !!(window.CSS && CSS.supports && CSS.supports('translate', '1px 1px') && CSS.supports('scale', '1') && CSS.supports('rotate', '1deg'));
  const NOOP = function () {};

  /** Valeurs du langage de mouvement (identiques à css/tokens.css). Durées en ms. */
  const tokens = {
    ease: {
      out: 'cubic-bezier(.22,.8,.2,1)',      // entrées
      inOut: 'cubic-bezier(.65,0,.35,1)',    // transitions
      spring: 'cubic-bezier(.34,1.56,.64,1)',// rebond léger (pastilles, points)
      in: 'cubic-bezier(.5,0,.75,0)',        // sorties
      linear: 'linear'
    },
    dur: { fast: 240, base: 600, slow: 1000, chart: 1200 },
    stagger: 90                              // écart de cascade (ms)
  };

  /* ── État global : vitesse et mouvement réduit ──────────────────────────────── */
  const state = { speed: 1, forceReduced: false, mq: null, busy: 0 };
  try { state.mq = window.matchMedia('(prefers-reduced-motion: reduce)'); } catch (e) { /* ignoré */ }

  /** true si on doit éviter les animations : prefers-reduced-motion, ?anim=0, ?test. */
  function reduced() { return state.forceReduced || !!(state.mq && state.mq.matches); }
  /** Force (ou non) le mouvement réduit (appelé par le moteur selon l'URL). */
  function setReduced(flag) { state.forceReduced = !!flag; }
  /** Échelle de temps (?speed=0.5…3) : 2 = deux fois plus vite. */
  function setSpeed(s) { s = Number(s); state.speed = Number.isFinite(s) && s > 0 ? kit.clamp(s, 0.05, 10) : 1; document.documentElement.style.setProperty('--tm', String(1 / state.speed)); }
  /** Durée nominale → durée réelle (divisée par la vitesse). */
  function ms(x) { return (Number(x) || 0) / state.speed; }
  /** Nom de courbe (« out », « spring »…) ou chaîne CSS → chaîne CSS. */
  function easing(e) { return (e && tokens.ease[e]) || e || tokens.ease.out; }

  /* ── Courbes en JavaScript (tween / compteurs) : mêmes courbes que le CSS ───── */
  function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const X = t => ((ax * t + bx) * t + cx) * t, Y = t => ((ay * t + by) * t + cy) * t;
    const dX = t => (3 * ax * t + 2 * bx) * t + cx;
    return function (x) {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 8; i++) { const e = X(t) - x; if (Math.abs(e) < 1e-6) return Y(t); const d = dX(t); if (Math.abs(d) < 1e-6) break; t -= e / d; }
      let lo = 0, hi = 1; t = x;
      while (lo < hi) { const e = X(t); if (Math.abs(e - x) < 1e-6) break; if (x > e) lo = t; else hi = t; t = (hi - lo) / 2 + lo; if (hi - lo < 1e-7) break; }
      return Y(t);
    };
  }
  const JS_EASE = {
    out: bezier(.22, .8, .2, 1), inOut: bezier(.65, 0, .35, 1), spring: bezier(.34, 1.56, .64, 1),
    in: bezier(.5, 0, .75, 0), linear: t => t
  };
  function jsEase(e) { return typeof e === 'function' ? e : (JS_EASE[e] || JS_EASE.out); }

  /* ── Utilitaires ────────────────────────────────────────────────────────────── */
  const GEOM = 'path,line,polyline,polygon,circle,ellipse,rect';
  const isSvgEl = el => typeof SVGElement !== 'undefined' && el instanceof SVGElement && !(el instanceof SVGSVGElement);

  /** Accepte un élément, une liste, une sélection D3, un NodeList, un sélecteur → tableau d'éléments. */
  function toEls(x, root) {
    if (!x) return [];
    if (typeof x === 'string') return Array.from((root || document).querySelectorAll(x));
    if (x.nodes && typeof x.nodes === 'function') return x.nodes().filter(Boolean);   // sélection D3
    if (x.nodeType === 1) return [x];
    if (Array.isArray(x) || (typeof x.length === 'number' && typeof x !== 'function')) return Array.from(x).filter(n => n && n.nodeType === 1);
    return [];
  }

  /** Retire les propriétés de transformation individuelles si le navigateur ne les gère pas (dégradation en simple fondu). */
  function kfSafe(kf) {
    if (CAN_INDIV) return kf;
    return kf.map(k => { const c = Object.assign({}, k); delete c.translate; delete c.scale; delete c.rotate; return c; });
  }

  const hasWaapi = () => HAS_WAAPI && !reduced();

  /** Origine de transformation pour les éléments SVG (scale/rotate autour du centre de leur boîte) ; renvoie la fonction de restauration. */
  function setOrigin(el, origin) {
    if (!isSvgEl(el) && !origin) return NOOP;
    const st = el.style, prevBox = st.transformBox, prevOrg = st.transformOrigin;
    if (isSvgEl(el)) st.transformBox = 'fill-box';
    st.transformOrigin = origin || '50% 50%';
    return function () { st.transformBox = prevBox; st.transformOrigin = prevOrg; };
  }

  /** Minuteur sur la ligne de temps du document (Web Animations) : se met en pause avec les animations (QA) et compte
      dans « settled ». Renvoie une fonction d'annulation. `msec` est déjà une durée réelle (utiliser ms()). */
  function after(msec, fn) {
    if (!(msec > 0)) { fn(); return NOOP; }
    let cancelled = false;
    if (HAS_WAAPI && typeof KeyframeEffect !== 'undefined' && typeof Animation !== 'undefined') {
      try {
        const a = new Animation(new KeyframeEffect(null, [], { duration: msec }), document.timeline);
        a.play();
        a.finished.then(() => { if (!cancelled) fn(); }, NOOP);
        return function () { cancelled = true; try { a.cancel(); } catch (e) { /* ignoré */ } };
      } catch (e) { /* repli setTimeout */ }
    }
    const id = setTimeout(() => { if (!cancelled) fn(); }, msec);
    return function () { cancelled = true; clearTimeout(id); };
  }

  /* ═══ Groupes d'effets réutilisables (draw, grow, pop, fade) ═══════════════════
     Un « handle » : { els, done, play(), reverse(), final(), reset(), cancel() }.
     L'état naturel (CSS/attributs) est l'état FINAL ; l'état caché est maintenu par une animation en `fill: both`
     seulement après reverse() / reset(). play() et final() ne laissent aucune animation résiduelle (rien ne masque
     les mises à jour ultérieures de la slide). */
  function effectGroup(els, spec, o) {
    o = o || {};
    els = toEls(els);
    let anims = [], restores = [], runId = 0;
    let doneP = Promise.resolve();
    const dur = o.dur !== undefined ? o.dur : (spec.dur || tokens.dur.base);
    const baseDelay = o.delay || 0, each = o.stagger !== undefined ? o.stagger : (spec.stagger || 0);
    const ease = easing(o.ease || spec.ease || 'out');

    function clearAnims() { anims.forEach(a => { try { a.cancel(); } catch (e) { /* ignoré */ } }); anims = []; }
    function restoreAll() { restores.forEach(f => f()); restores = []; }
    function build(el, i, opts) {
      const kf = kfSafe(spec.keyframes(el, i, o));
      if (spec.prepare) { const r = spec.prepare(el, o); if (r) restores.push(r); }
      const a = el.animate(kf, Object.assign({ duration: Math.max(1, ms(dur)), delay: ms(baseDelay + i * each), easing: ease }, opts));
      anims.push(a);
      return a;
    }
    function run(direction) {
      clearAnims(); restoreAll();
      const id = ++runId;
      if (!els.length) { doneP = Promise.resolve(); return doneP; }
      if (!hasWaapi()) { if (direction === 'forward') api.final(); else api.reset(); doneP = Promise.resolve(); return doneP; }
      const opts = direction === 'forward' ? { fill: 'backwards' } : { direction: 'reverse', fill: 'forwards' };
      state.busy++;
      const list = els.map((el, i) => build(el, i, opts));
      doneP = Promise.all(list.map(a => a.finished.catch(NOOP))).then(() => {
        state.busy--;
        if (id !== runId) return;                              // une autre exécution a pris le relais
        if (direction === 'forward') { clearAnims(); restoreAll(); }   // état naturel = final : on libère
      });
      return doneP;
    }
    const api = {
      els,
      get done() { return doneP; },
      /** (Re)joue de l'état caché à l'état final. @returns {Promise<void>} */
      play() { return run('forward'); },
      /** Joue à l'envers (état final → caché) et reste caché jusqu'au prochain play()/final(). @returns {Promise<void>} */
      reverse() { return run('reverse'); },
      /** Saute à l'état final, sans animation (impression, reduced, vignettes). */
      final() { runId++; clearAnims(); restoreAll(); doneP = Promise.resolve(); return api; },
      /** Saute à l'état initial (caché), sans animation, et l'y maintient. */
      reset() {
        runId++; clearAnims(); restoreAll();
        if (HAS_WAAPI) els.forEach((el, i) => {
          if (spec.prepare) { const r = spec.prepare(el, o); if (r) restores.push(r); }
          const a = el.animate(kfSafe(spec.keyframes(el, i, o)), { duration: 1, fill: 'both' });
          a.pause(); a.currentTime = 0; anims.push(a);
        });
        doneP = Promise.resolve();
        return api;
      },
      /** Arrête sur place (équivaut à final() : l'état naturel est l'état final). */
      cancel() { return api.final(); }
    };
    if (o.paused) api.reset(); else api.play();
    return api;
  }

  /* ── fade ──────────────────────────────────────────────────────────────────── */
  /** Fondu (opacité 0 → naturelle). @param {*} els éléments/sélection D3/sélecteur  @param {{dur,delay,stagger,ease,paused}} [o]
      @returns {Handle} Exemple : anim.fade(d3.selectAll('.label'), {stagger: 60}) */
  function fade(els, o) { return effectGroup(els, { keyframes: () => [{ opacity: 0, offset: 0 }], dur: tokens.dur.base }, o); }

  /* ── pop ───────────────────────────────────────────────────────────────────── */
  /** Apparition par rebond (échelle 0,3 → 1 avec léger dépassement + fondu) : points, pastilles, étiquettes.
      @returns {Handle} Exemple : anim.pop(d3.selectAll('circle.dot'), {stagger: 70, delay: 600}) */
  function pop(els, o) {
    return effectGroup(els, {
      keyframes: () => [{ opacity: 0, scale: '.3', offset: 0 }],
      prepare: el => setOrigin(el, '50% 50%'),
      dur: 520, ease: 'spring', stagger: tokens.stagger * 0.6
    }, o);
  }

  /* ── grow ──────────────────────────────────────────────────────────────────── */
  const ORIGINS = { bottom: '50% 100%', top: '50% 0%', left: '0% 50%', right: '100% 50%', center: '50% 50%' };
  /** Barres qui poussent depuis leur base. axis: 'y' (colonnes, défaut) | 'x' (barres horizontales) | 'xy' ;
      origin: 'bottom' (défaut pour y) | 'top' | 'left' (défaut pour x) | 'right' | 'center' | fonction (el, i) → nom.
      @returns {Handle} Exemple : anim.grow(d3.selectAll('rect.bar'), {axis: 'y', stagger: 80}) */
  function grow(els, o) {
    o = o || {};
    const axis = o.axis || 'y';
    return effectGroup(els, {
      keyframes: () => [{ scale: axis === 'x' ? '0 1' : axis === 'xy' ? '0 0' : '1 0', opacity: 1, offset: 0 }],
      prepare: (el, oo) => {
        let org = typeof oo.origin === 'function' ? oo.origin(el) : oo.origin;
        org = ORIGINS[org] || org || (axis === 'x' ? ORIGINS.left : axis === 'xy' ? ORIGINS.center : ORIGINS.bottom);
        return setOrigin(el, org);
      },
      dur: 800, stagger: 70
    }, o);
  }

  /* ── draw ──────────────────────────────────────────────────────────────────── */
  /** Longueur d'un tracé SVG (0 si non mesurable). */
  function pathLength(el) { try { return el.getTotalLength ? el.getTotalLength() : 0; } catch (e) { return 0; } }
  /** Tracé progressif d'une courbe/ligne/contour SVG (stroke-dashoffset). Fonctionne aussi sur un <g> (tous ses tracés).
      Un tracé en pointillés est révélé par fondu (le motif de tirets serait écrasé). Si le tracé a un remplissage, il apparaît en fin de course.
      @returns {Handle} Exemple : anim.draw(path.node(), {dur: 1400, delay: 200}) */
  function draw(els, o) {
    let list = [];
    toEls(els).forEach(e => { if (e.getTotalLength) list.push(e); else list.push.apply(list, Array.from(e.querySelectorAll(GEOM))); });
    return effectGroup(list, {
      keyframes: el => {
        const L = pathLength(el);
        const cs = getComputedStyle(el);
        const dashed = cs.strokeDasharray && cs.strokeDasharray !== 'none';
        if (!(L > 0) || dashed || cs.stroke === 'none') return [{ opacity: 0, offset: 0 }];
        const kf = [
          { strokeDasharray: L + ' ' + L, strokeDashoffset: L, offset: 0 },
          { strokeDasharray: L + ' ' + L, strokeDashoffset: 0, offset: 1 }
        ];
        if (cs.fill && cs.fill !== 'none' && parseFloat(cs.fillOpacity) > 0) {   // remplissage : apparaît dans la 2e moitié
          kf[0].fillOpacity = 0; kf.splice(1, 0, { strokeDasharray: L + ' ' + L, strokeDashoffset: L * 0.45, fillOpacity: 0, offset: .55 });
          kf[kf.length - 1].fillOpacity = cs.fillOpacity;
        }
        return kf;
      },
      dur: tokens.dur.chart, stagger: 0
    }, o);
  }

  /* ═══ tween : interpolation pilotée par requestAnimationFrame (annulable) ═══════ */
  /** Interpole de 0 à 1 : fn(t) est appelée à chaque image avec t déjà adouci par la courbe (out, inOut, spring, in, linear ou fonction).
      @param {(t:number)=>void} fn  @param {number} [dur=600] ms  @param {string|Function} [ease='out']  @param {{delay?:number}} [o]
      @returns {{done:Promise<void>, cancel():void, finish():void}}
      Exemple : const h = anim.tween(t => el.style.opacity = t, 800); … h.cancel(); */
  function tween(fn, dur, ease, o) {
    o = o || {};
    dur = dur === undefined ? tokens.dur.base : dur;
    let resolve; const done = new Promise(r => { resolve = r; });
    if (reduced() || o.instant) { try { fn(1); } catch (e) { console.error('[ATAY] tween', e); } resolve(); return { done, cancel: NOOP, finish: NOOP }; }
    const e = jsEase(ease), D = Math.max(1, ms(dur)), delay = ms(o.delay || 0);
    let t0 = null, id = 0, over = false;
    state.busy++;
    function end() { if (over) return false; over = true; state.busy--; if (id) cancelAnimationFrame(id); id = 0; resolve(); return true; }
    function frame(now) {
      id = 0;
      if (over) return;
      if (t0 === null) t0 = now;
      const p = kit.clamp((now - t0 - delay) / D, 0, 1);
      if (now - t0 >= delay) { try { fn(e(p)); } catch (err) { console.error('[ATAY] tween', err); end(); return; } }
      if (p < 1) id = requestAnimationFrame(frame); else end();
    }
    id = requestAnimationFrame(frame);
    return {
      done,
      cancel() { end(); },
      finish() { if (end()) { try { fn(1); } catch (err) { console.error('[ATAY] tween', err); } } }
    };
  }

  /* ── count ─────────────────────────────────────────────────────────────────── */
  function decimalsOf(v) { const m = /\.(\d+)$/.exec(String(v)); return m ? m[1].length : 0; }
  /** Compteur animé au format français. Le texte de l'élément est réécrit à chaque image.
      @param {Element} el  @param {number} to valeur finale  @param {{from?:number, dur?:number, delay?:number, decimals?:number, suffix?:string, prefix?:string, fmt?:(v:number)=>string, ease?:string, instant?:boolean}} [o]
      Une espace au début de suffix est rendue insécable. @returns {{done,cancel,finish}}
      Exemple : anim.count(el, 3.3, {decimals: 1, suffix: ' kg'}) → « 3,3 kg » */
  function count(el, to, o) {
    o = o || {};
    const from = o.from !== undefined ? Number(o.from) : 0;
    const d = o.decimals !== undefined ? o.decimals : Math.max(decimalsOf(to), decimalsOf(from));
    const suffix = String(o.suffix || '').replace(/^ /, kit.NBSP), prefix = String(o.prefix || '');
    const fmt = o.fmt || (v => kit.fr(v, d));
    const render = v => { el.textContent = prefix + fmt(v) + suffix; };
    render(reduced() || o.instant ? to : from);
    if (reduced() || o.instant) return { done: Promise.resolve(), cancel: NOOP, finish: NOOP };
    const h = tween(t => render(from + (to - from) * t), o.dur !== undefined ? o.dur : tokens.dur.chart, o.ease || 'out', { delay: o.delay });
    const finish = h.finish;
    h.finish = function () { finish(); render(to); };
    return h;
  }

  /* ═══ Moteur déclaratif : [data-anim] ═══════════════════════════════════════════ */
  const SEL = '[data-anim],[data-from],[data-to]';
  const KINDS = {
    fade:  { kf: [{ opacity: 0, offset: 0 }], dur: 600 },
    rise:  { kf: [{ opacity: 0, translate: '0 42px', offset: 0 }], dur: 700 },
    drop:  { kf: [{ opacity: 0, translate: '0 -42px', offset: 0 }], dur: 700 },
    left:  { kf: [{ opacity: 0, translate: '-64px 0', offset: 0 }], dur: 800 },
    right: { kf: [{ opacity: 0, translate: '64px 0', offset: 0 }], dur: 800 },
    zoom:  { kf: [{ opacity: 0, scale: '.86', offset: 0 }], dur: 700, svg: true },
    pop:   { kf: [{ opacity: 0, scale: '.4', offset: 0 }], dur: 560, ease: 'spring', svg: true },
    'wipe-x': { kf: [{ clipPath: 'inset(0 100% 0 0)', offset: 0 }, { clipPath: 'inset(0 0 0 0)', offset: 1 }], dur: 800 },
    'wipe-y': { kf: [{ clipPath: 'inset(0 0 100% 0)', offset: 0 }, { clipPath: 'inset(0 0 0 0)', offset: 1 }], dur: 800 },
    blur:  { kf: [{ opacity: 0, filter: 'blur(10px)', offset: 0 }], dur: 800 }
  };

  const ID_ENTRY = 'atay:entry', ID_EXIT = 'atay:exit', ID_LOOP = 'atay:loop';
  const gen = new WeakMap();        // élément → numéro de version (invalide les rappels obsolètes)
  const restoreMap = new WeakMap(); // élément → fonction de restauration de l'origine de transformation
  const typed = new WeakMap();      // élément → { html, spans, handle }
  const counting = new WeakMap();   // élément → handle de compteur
  const nextGen = el => { const g = (gen.get(el) || 0) + 1; gen.set(el, g); return g; };

  function cfg(el) {
    const d = el.dataset;
    const num = v => (v === undefined || v === '' ? null : Number(v));
    const from = num(d.from), to = num(d.to);
    const stepped = d.from !== undefined || d.to !== undefined;
    return {
      kind: d.anim || (stepped ? 'fade' : null),
      from: from === null || isNaN(from) ? 0 : from,
      to: to === null || isNaN(to) ? Infinity : to,
      stepped,
      delay: num(d.delay), dur: num(d.dur), ease: d.ease || null
    };
  }
  const visibleAt = (c, step) => step >= c.from && step <= c.to;

  /** Éléments animés d'un sous-arbre (racine comprise), dans l'ordre du document. */
  function collect(root) {
    const out = [];
    if (root.matches && root.matches(SEL)) out.push(root);
    root.querySelectorAll(SEL).forEach(e => out.push(e));
    return out;
  }

  /** Retard de cascade : data-stagger sur un parent (relatif à son data-delay), sinon cascade automatique (90 ms) dans l'ordre du DOM. */
  function delayFor(el, c, ctx) {
    const host = el.parentElement && el.parentElement.closest('[data-stagger]');
    const own = c.delay !== null ? c.delay : 0;
    if (host && ctx.root.contains(host)) {
      const st = parseFloat(host.dataset.stagger);
      const k = ctx.stag.get(host) || 0;
      ctx.stag.set(host, k + 1);
      const hostDelay = parseFloat(host.dataset.delay) || 0;
      return hostDelay + (isNaN(st) ? tokens.stagger : st) * k + own;
    }
    if (c.delay !== null) return c.delay;
    const k = ctx.auto++;
    return Math.min(k, 8) * tokens.stagger;
  }

  /** Animations de l'élément portant l'identifiant donné. */
  function animsOf(el, id) { return el.getAnimations ? el.getAnimations().filter(a => a.id === id) : []; }
  function cancelAnims(el, ids) {
    if (!el.getAnimations) return;
    el.getAnimations().forEach(a => { if (a.id && a.id.indexOf('atay:') === 0 && (!ids || ids.indexOf(a.id) >= 0)) { try { a.cancel(); } catch (e) { /* ignoré */ } } });
  }
  function releaseOrigin(el) { const f = restoreMap.get(el); if (f) { f(); restoreMap.delete(el); } }

  /* — type : machine à écrire (les nœuds texte sont découpés en caractères, restaurés à la fin) — */
  function prepareType(el) {
    let t = typed.get(el);
    if (t) return t;
    t = { html: el.innerHTML, spans: [] };
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = []; let n;
    while ((n = walker.nextNode())) { if (/\S/.test(n.nodeValue)) nodes.push(n); }
    nodes.forEach(node => {
      const frag = document.createDocumentFragment();
      Array.from(node.nodeValue).forEach(ch => {
        const s = document.createElement('span');
        s.className = 'atay-ch'; s.textContent = ch; s.style.opacity = '0';
        frag.appendChild(s); t.spans.push(s);
      });
      node.parentNode.replaceChild(frag, node);
    });
    typed.set(el, t);
    return t;
  }
  function restoreType(el) {
    const t = typed.get(el);
    if (!t) return;
    if (t.handle) t.handle.cancel();
    el.innerHTML = t.html;
    typed.delete(el);
  }
  function typeEl(el, c, delay, dur) {
    const t = prepareType(el);
    const n = t.spans.length;
    if (!n) return Promise.resolve();
    const total = c.dur !== null ? c.dur : kit.clamp(n * 32, 500, 2600);
    if (t.handle) t.handle.cancel();
    t.handle = tween(p => { const k = Math.round(p * n); for (let i = 0; i < n; i++) t.spans[i].style.opacity = i < k ? '1' : '0'; }, total, 'linear', { delay });
    const h = t.handle;
    return h.done.then(() => { if (typed.get(el) === t && t.handle === h) restoreType(el); });
  }

  /* — draw déclaratif — */
  function drawEl(el, c, delay, dur, ease) {
    const h = draw(el, { dur, delay, ease: c.ease || 'inOut' });
    return h.done;
  }

  /** Fait entrer un élément : ajoute .is-in puis joue l'animation (le CSS le cachait jusque-là). */
  function enterEl(el, c, delay, instant) {
    const g = nextGen(el);
    cancelAnims(el, [ID_ENTRY, ID_EXIT]);
    releaseOrigin(el);
    restoreType(el);
    el.classList.add('is-in');
    if (el.dataset.count !== undefined) startCount(el, delay, instant);
    // compteurs imbriqués (non animés eux-mêmes) dont l'ancêtre animé le plus proche est cet élément
    el.querySelectorAll('[data-count]').forEach(cn => { if (!cn.matches(SEL) && cn.parentElement && cn.parentElement.closest(SEL) === el) startCount(cn, delay + (cn.dataset.delay ? parseFloat(cn.dataset.delay) : 0), instant); });
    if (instant || !hasWaapi()) { startLoopSoon(el, g, 0); return Promise.resolve(); }
    const kind = c.kind || 'fade';
    if (kind === 'draw') return drawEl(el, c, delay, c.dur !== null ? c.dur : tokens.dur.chart).then(() => startLoopSoon(el, g, 0));
    if (kind === 'type') { return typeEl(el, c, delay).then(() => startLoopSoon(el, g, 0)); }
    const def = KINDS[kind] || KINDS.fade;
    const dur = c.dur !== null ? c.dur : (def.dur || tokens.dur.base);
    if (def.svg && isSvgEl(el)) restoreMap.set(el, setOrigin(el, '50% 50%'));
    const a = el.animate(kfSafe(def.kf), { duration: Math.max(1, ms(dur)), delay: ms(delay), easing: easing(c.ease || def.ease || 'out'), fill: 'backwards' });
    a.id = ID_ENTRY;
    return a.finished.then(() => { if (gen.get(el) === g) { releaseOrigin(el); startLoopSoon(el, g, 0); } }, NOOP);
  }

  /** Fait sortir un élément (étape dépassée) : l'animation d'entrée jouée à l'envers, puis retour à l'état caché. */
  function leaveEl(el, c, instant) {
    const g = nextGen(el);
    cancelAnims(el, [ID_ENTRY, ID_EXIT]);
    stopLoopEl(el);
    const finish = () => { if (gen.get(el) === g) { el.classList.remove('is-in'); cancelAnims(el, [ID_EXIT]); releaseOrigin(el); restoreType(el); } };
    if (instant || !hasWaapi()) { finish(); return Promise.resolve(); }
    const kind = c.kind || 'fade';
    const def = (kind === 'draw' || kind === 'type') ? KINDS.fade : (KINDS[kind] || KINDS.fade);
    if (def.svg && isSvgEl(el)) restoreMap.set(el, setOrigin(el, '50% 50%'));
    const dur = (c.dur !== null ? c.dur : (def.dur || tokens.dur.base)) * 0.6;
    const a = el.animate(kfSafe(def.kf), { duration: Math.max(1, ms(dur)), easing: easing('in'), direction: 'reverse', fill: 'forwards' });
    a.id = ID_EXIT;
    return a.finished.then(finish, NOOP);
  }

  /** Remet un élément à l'état caché (avant son entrée). */
  function hideEl(el) {
    nextGen(el);
    cancelAnims(el);
    releaseOrigin(el);
    restoreType(el);
    stopCount(el);
    el.classList.remove('is-in');
  }

  /* — compteurs data-count — */
  function startCount(el, delay, instant) {
    stopCount(el);
    const d = el.dataset;
    const to = parseFloat(String(d.count).replace(',', '.'));
    if (!Number.isFinite(to)) return;
    const o = {
      from: d.fromValue !== undefined ? parseFloat(String(d.fromValue).replace(',', '.')) : 0,
      decimals: d.decimals !== undefined ? parseInt(d.decimals, 10) : Math.max(decimalsOf(String(d.count).replace(',', '.')), decimalsOf(String(d.fromValue || '').replace(',', '.'))),
      suffix: d.suffix || '', prefix: d.prefix || '', delay: delay || 0, instant: !!instant
    };
    if (d.dur !== undefined && d.anim === undefined) o.dur = parseFloat(d.dur);
    counting.set(el, count(el, to, o));
  }
  function stopCount(el) { const h = counting.get(el); if (h) { h.cancel(); counting.delete(el); } }
  function resetCount(el) {
    const d = el.dataset;
    const from = d.fromValue !== undefined ? parseFloat(String(d.fromValue).replace(',', '.')) : 0;
    const dec = d.decimals !== undefined ? parseInt(d.decimals, 10) : Math.max(decimalsOf(String(d.count).replace(',', '.')), decimalsOf(String(d.fromValue || '').replace(',', '.')));
    el.textContent = (d.prefix || '') + kit.fr(from, dec) + String(d.suffix || '').replace(/^ /, kit.NBSP);
  }

  /* — boucles data-loop — */
  const LOOPS = {
    sway:  { prop: 'rotate', amp: 2.5, unit: 'deg', dur: 7000, kf: (a) => [{ rotate: '0deg' }, { rotate: a + 'deg' }, { rotate: '0deg' }, { rotate: -a + 'deg' }, { rotate: '0deg' }], composite: 'add' },
    float: { prop: 'translate', amp: 10, unit: 'px', dur: 6000, kf: (a) => [{ translate: '0 0' }, { translate: '0 ' + (-a) + 'px' }, { translate: '0 0' }], composite: 'add' },
    pulse: { prop: 'scale', amp: 0.05, unit: '', dur: 3200, kf: (a) => [{ scale: '1' }, { scale: String(1 + a) }, { scale: '1' }], composite: 'replace' },
    spin:  { prop: 'rotate', amp: 360, unit: 'deg', dur: 24000, kf: (a) => [{ rotate: '0deg' }, { rotate: a + 'deg' }], composite: 'add', easing: 'linear' }
  };
  const steams = new WeakMap();
  let loopSeq = 0;

  function startLoopSoon(el, g, delay) { if (gen.get(el) === g && el.dataset.loop) startLoopEl(el); }
  function startLoopEl(el) {
    const kind = el.dataset.loop;
    if (!kind || reduced() || !HAS_WAAPI || !CAN_INDIV) return;
    if (animsOf(el, ID_LOOP).length || steams.has(el)) return;       // déjà en boucle
    if (kind === 'steam') { steams.set(el, steam(el)); return; }
    const L = LOOPS[kind];
    if (!L) { console.warn('[ATAY] data-loop inconnu :', kind); return; }
    const amp = el.dataset.loopAmp !== undefined ? parseFloat(el.dataset.loopAmp) : L.amp;
    const k = (loopSeq++);
    const baseDur = el.dataset.loopDur !== undefined ? parseFloat(el.dataset.loopDur) : L.dur * (0.85 + ((k * 0.37) % 1) * 0.4);
    const phase = el.dataset.loopPhase !== undefined ? parseFloat(el.dataset.loopPhase) : ((k * 0.618) % 1);
    if (isSvgEl(el)) restoreMap.set(el, restoreMap.get(el) || setOrigin(el, '50% 50%'));
    const kf = L.kf(amp).map((f, i, arr) => Object.assign({ offset: i / (arr.length - 1) }, f));
    const a = el.animate(kf, { duration: ms(baseDur), delay: ms(baseDur * phase), iterations: Infinity, easing: L.easing || 'ease-in-out', composite: L.composite, fill: 'none' });
    a.id = ID_LOOP;
  }
  function stopLoopEl(el) {
    animsOf(el, ID_LOOP).forEach(a => { try { a.cancel(); } catch (e) { /* ignoré */ } });
    const s = steams.get(el); if (s) { s.stop(); steams.delete(el); }
  }
  /** Démarre les boucles data-loop des éléments visibles d'un sous-arbre. */
  function startLoops(root) {
    if (reduced()) return;
    // Les éléments animés (data-anim/from/to) démarrent leur boucle à la fin de leur entrée (enterEl) ; les autres tout de suite.
    root.querySelectorAll('[data-loop]').forEach(el => { if (!el.matches(SEL)) startLoopEl(el); });
  }
  /** Arrête toutes les boucles d'un sous-arbre (appelé quand la slide n'est plus affichée). */
  function stopLoops(root) {
    root.querySelectorAll('[data-loop]').forEach(stopLoopEl);
    if (root.getAnimations) root.getAnimations({ subtree: true }).forEach(a => { if (a.id === ID_LOOP) { try { a.cancel(); } catch (e) { /* ignoré */ } } });
  }

  /** Joue l'entrée de tous les éléments animés visibles à `step` ; les autres restent cachés.
      @param {Element} root @param {{instant?:boolean, step?:number}} [o] instant : état final immédiat. @returns {Promise<void>}
      Exemple : anim.play(ctx.root) — le moteur l'appelle déjà à chaque entrée de slide ; à utiliser pour du contenu injecté après coup. */
  function play(root, o) {
    o = o || {};
    const step = o.step || 0;
    const instant = !!o.instant || reduced();
    const ctx = { root, stag: new Map(), auto: 0 };
    const ps = [];
    collect(root).forEach(el => {
      const c = cfg(el);
      if (visibleAt(c, step)) ps.push(enterEl(el, c, instant ? 0 : delayFor(el, c, ctx), instant));
      else hideEl(el);
    });
    // compteurs hors de tout élément animé (ceux qui sont dans un élément animé démarrent avec lui, voir enterEl)
    root.querySelectorAll('[data-count]').forEach(el => { if (!el.matches(SEL) && !el.closest(SEL)) startCount(el, el.dataset.delay ? parseFloat(el.dataset.delay) : 0, instant); });
    startLoops(root);
    return Promise.all(ps).then(NOOP);
  }

  /** Aller à l'étape `step` pour les éléments à data-from / data-to : fait entrer ceux qui deviennent visibles,
      sortir ceux qui ne le sont plus. Idempotent (se fonde sur l'état réel du DOM, pas sur l'étape précédente).
      @param {Element} root @param {number} step @param {{animate?:boolean}} [o] @returns {Promise<void>} */
  function setStep(root, step, o) {
    o = o || {};
    const instant = o.animate === false || reduced();
    const ctx = { root, stag: new Map(), auto: 0 };
    const ps = [];
    collect(root).forEach(el => {
      const c = cfg(el);
      if (!c.stepped) return;
      const should = visibleAt(c, step), is = el.classList.contains('is-in') && !animsOf(el, ID_EXIT).length;
      if (should && !is) ps.push(enterEl(el, c, instant ? 0 : delayFor(el, c, ctx), instant));
      else if (!should && (el.classList.contains('is-in'))) ps.push(leaveEl(el, c, instant));
      else if (should && is && instant) { /* déjà visible */ }
    });
    startLoops(root);
    return Promise.all(ps).then(NOOP);
  }

  /** Remet tous les éléments animés d'un sous-arbre à l'état caché et arrête boucles/compteurs (la slide pourra rejouer son entrée). */
  function reset(root) {
    collect(root).forEach(hideEl);
    root.querySelectorAll('[data-count]').forEach(el => { stopCount(el); resetCount(el); });
    stopLoops(root);
  }

  /** Applique des data-delay en cascade à une liste d'éléments (utile pour du contenu créé par code avant play()).
      @param {*} els @param {{each?:number, start?:number, anim?:string}} [o] each : écart (défaut 90 ms), start : premier retard, anim : data-anim posé si absent.
      @returns {Element[]} Exemple : anim.stagger(root.querySelectorAll('li'), {each: 120, anim: 'rise'}) */
  function stagger(els, o) {
    o = o || {};
    const each = o.each !== undefined ? o.each : tokens.stagger, start = o.start || 0;
    const list = toEls(els);
    list.forEach((el, i) => { el.dataset.delay = String(Math.round(start + i * each)); if (o.anim && !el.dataset.anim) el.dataset.anim = o.anim; });
    return list;
  }

  /* ═══ Parallaxe (data-parallax) ═════════════════════════════════════════════════ */
  /** Décale les éléments [data-parallax="0.03"] selon la position de la souris (profondeur 0–0.1 : 0,03 × 960 px ≈ 29 px max).
      @returns {{stop():void}} — le moteur l'appelle à l'entrée de la slide et l'arrête à sa sortie. */
  function parallax(root) {
    const els = Array.from(root.querySelectorAll('[data-parallax]'));
    if (!els.length || reduced()) return { stop: NOOP };
    const depth = els.map(e => parseFloat(e.dataset.parallax) || 0);
    let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0, on = true;
    function apply() {
      els.forEach((e, i) => { e.style.setProperty('--px', (-cx * depth[i]).toFixed(2) + 'px'); e.style.setProperty('--py', (-cy * depth[i]).toFixed(2) + 'px'); });
    }
    function frame() {
      raf = 0;
      if (!on) return;
      cx += (tx - cx) * 0.12; cy += (ty - cy) * 0.12;
      apply();
      if (Math.abs(tx - cx) > 0.15 || Math.abs(ty - cy) > 0.15) raf = requestAnimationFrame(frame);
    }
    function onMove(ev) {
      if (ev.pointerType === 'touch') return;
      const p = kit.stagePoint(ev);
      tx = kit.clamp(p.x - 960, -960, 960); ty = kit.clamp(p.y - 540, -540, 540);
      if (!raf) raf = requestAnimationFrame(frame);
    }
    document.addEventListener('pointermove', onMove, { passive: true });
    return {
      stop() {
        on = false; document.removeEventListener('pointermove', onMove);
        if (raf) cancelAnimationFrame(raf);
        els.forEach(e => { e.style.removeProperty('--px'); e.style.removeProperty('--py'); });
      }
    };
  }

  /* ═══ Confettis en forme de feuilles ═══════════════════════════════════════════ */
  const LEAF_SVG = '<svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true"><path d="M3 21C3 11 9 3 21 3c0 12-8 18-18 18z" fill="COLOR"/><path d="M4.5 19.5 15 9" stroke="rgba(255,255,255,.55)" stroke-width="1.2" stroke-linecap="round" fill="none"/></svg>';
  /** Gerbe de feuilles vertes/olive (arcs paraboliques + virevolte) à partir d'un point de `host`.
      @param {Element} host conteneur (positionné ou non)  @param {{count?:number, x?:number, y?:number, spread?:number, power?:number, size?:number, colors?:string[], leaves?:boolean}} [o]
      x, y en px locaux du conteneur (défaut : centre, 35 % de la hauteur). Ne fait rien en mouvement réduit.
      @returns {{cancel():void, done:Promise<void>}} Exemple : anim.confetti(card, {count: 40}) */
  function confetti(host, o) {
    o = o || {};
    if (reduced() || !HAS_WAAPI || !host) return { cancel: NOOP, done: Promise.resolve() };
    const n = o.count || 44;
    const W = host.offsetWidth || host.clientWidth || 600, H = host.offsetHeight || host.clientHeight || 400;
    const ox = o.x !== undefined ? o.x : W / 2, oy = o.y !== undefined ? o.y : H * 0.35;
    const spread = ((o.spread !== undefined ? o.spread : 80) * Math.PI) / 180;
    const power = (o.power || 1) * Math.max(520, Math.min(W, 1400) * 0.9);
    const colors = o.colors || ['#648B33', '#05602D', '#6E963D', '#AFC49A', '#8DB04A', '#3F7A2A', '#B9782D'];
    const layer = document.createElement('div');
    layer.className = 'atay-confetti';
    host.appendChild(layer);
    const anims = [];
    let seed = (Date.now() % 1000) + 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let i = 0; i < n; i++) {
      const el = document.createElement('i');
      el.className = 'atay-leaf';
      const size = (o.size || 26) * (0.7 + rnd() * 0.8);
      el.style.cssText = 'width:' + size.toFixed(1) + 'px;height:' + size.toFixed(1) + 'px;left:' + ox.toFixed(1) + 'px;top:' + oy.toFixed(1) + 'px;margin:' + (-size / 2).toFixed(1) + 'px 0 0 ' + (-size / 2).toFixed(1) + 'px';
      el.innerHTML = LEAF_SVG.replace('COLOR', colors[i % colors.length]);
      layer.appendChild(el);
      const ang = -Math.PI / 2 + (rnd() - 0.5) * spread * 2;
      const sp = power * (0.45 + rnd() * 0.65);
      const vx = Math.cos(ang) * sp, vy = Math.sin(ang) * sp, g = power * 1.7;
      const T = 1.5 + rnd() * 1.1, rot0 = rnd() * 360, spin = (rnd() - 0.5) * 900, phase = rnd() * 6.28, flutter = 10 + rnd() * 18;
      const kf = [];
      const S = 22;
      for (let k = 0; k <= S; k++) {
        const u = k / S, t = u * T;
        const x = vx * t * 0.62 + Math.sin(t * 7 + phase) * flutter * u;
        const y = vy * t * 0.62 + 0.5 * g * t * t * 0.45;
        kf.push({ offset: u, translate: x.toFixed(1) + 'px ' + y.toFixed(1) + 'px', rotate: (rot0 + spin * u).toFixed(1) + 'deg', scale: String(0.4 + 0.6 * Math.min(1, u * 8)), opacity: u < 0.72 ? 1 : Math.max(0, 1 - (u - 0.72) / 0.28) });
      }
      const a = el.animate(kfSafe(kf), { duration: ms(T * 1000), easing: 'linear', fill: 'forwards' });
      anims.push(a);
    }
    let over = false;
    const finish = () => { if (over) return; over = true; layer.remove(); };
    const done = Promise.all(anims.map(a => a.finished.catch(NOOP))).then(finish);
    return { cancel() { anims.forEach(a => { try { a.cancel(); } catch (e) { /* ignoré */ } }); finish(); }, done };
  }

  /* ═══ Vapeur douce (transform + opacity uniquement) ════════════════════════════ */
  /** Volutes de vapeur qui montent au-dessus du haut de `host` (verre de thé), en boucle. Dégradés radiaux, aucun filtre.
      @param {Element} host  @param {{count?:number, width?:number, height?:number, rise?:number, color?:string}} [o]
      @returns {{stop():void, el:Element|null}} Exemple : const s = anim.steam(glassEl); … s.stop(); */
  function steam(host, o) {
    o = o || {};
    if (reduced() || !HAS_WAAPI || !host) return { stop: NOOP, el: null };
    const n = o.count || 4, w = o.width || 70, h = o.height || 90, rise = o.rise || 150;
    const color = o.color || 'rgba(255,255,255,.8)';
    if (host.nodeType === 1 && getComputedStyle(host).position === 'static') host.style.position = 'relative';
    const layer = document.createElement('div');
    layer.className = 'atay-steam';
    layer.setAttribute('aria-hidden', 'true');
    host.appendChild(layer);
    const anims = [];
    for (let i = 0; i < n; i++) {
      const wisp = document.createElement('i');
      wisp.className = 'atay-wisp';
      const left = 22 + (i * (56 / Math.max(1, n - 1)));
      wisp.style.cssText = 'left:' + left.toFixed(1) + '%;width:' + w + 'px;height:' + h + 'px;margin-left:' + (-w / 2) + 'px;background:radial-gradient(ellipse at 50% 55%,' + color + ' 0%,rgba(255,255,255,0) 68%)';
      layer.appendChild(wisp);
      const dur = 3800 + ((i * 937) % 1600), sway = (i % 2 ? 1 : -1) * (14 + (i * 7) % 16);
      const a = wisp.animate([
        { offset: 0,   translate: '0 0',                          scale: '.55 .6', opacity: 0 },
        { offset: .28, translate: (sway * .4) + 'px ' + (-rise * .3) + 'px', scale: '.9 1',   opacity: .55 },
        { offset: .7,  translate: (sway) + 'px ' + (-rise * .72) + 'px',    scale: '1.25 1.45', opacity: .28 },
        { offset: 1,   translate: (-sway * .5) + 'px ' + (-rise) + 'px',     scale: '1.5 1.8', opacity: 0 }
      ], { duration: ms(dur), delay: ms((i * dur) / n), iterations: Infinity, easing: 'ease-in-out' });
      a.id = ID_LOOP;
      anims.push(a);
    }
    return { el: layer, stop() { anims.forEach(a => { try { a.cancel(); } catch (e) { /* ignoré */ } }); layer.remove(); } };
  }

  /** Nombre d'animations pilotées par rAF encore actives (tween / compteurs) ; utilisé par engine.settled(). */
  function busy() { return state.busy; }

  /** Initialisation (appelée par le moteur) : { speed, reduced }. */
  function init(o) {
    o = o || {};
    if (o.speed !== undefined) setSpeed(o.speed);
    if (o.reduced !== undefined) setReduced(o.reduced);
  }

  A.anim = {
    tokens, init, reduced, setReduced, setSpeed, ms, easing, jsEase,
    play, reset, setStep, stagger, count, draw, grow, pop, fade, tween, after,
    parallax, confetti, steam, startLoops, stopLoops, busy, toEls,
    get speed() { return state.speed; }
  };
})();
