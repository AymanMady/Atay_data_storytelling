/* ATAY — engine.js : le moteur de la présentation (ARCHITECTURE §5, §7, Annexe A).
   Rôles :
     • registre des slides (ATAY.defineSlide) + ordre (js/order.js) + versions « complète » / « courte » ;
     • slides absentes → écran « Slide en construction » (le deck reste toujours complet) ;
     • création PARESSEUSE des slides (create() au premier besoin) puis mise en cache ; une seule fois le CSS de chaque slide ;
     • cycle de vie create / enter / step / leave / final / destroy, chaque appel isolé dans un try/catch (une slide en panne
       affiche son écran d'erreur, le reste du deck continue) ;
     • navigation par étapes (avant / arrière, idempotente), transitions (transitions.js), hash #/<id>[/<étape>], clavier,
       clic sur les bords, balayage tactile, mise à l'échelle de la scène 1920×1080 ;
     • paramètres d'URL : ?test ?embed ?print ?version ?mode ?quiz ?anim=0 ?speed ;
     • API de test (ready, go, next, prev, state, flow, settled, setMode, setVersion, scale, get) ;
     • points d'extension pour l'interface (HUD, vue d'ensemble, notes, défilement… = E2) : use(), keys, on/off/emit, lockNav().
   Aucune variable globale hors window.ATAY. Code classique (pas de module ES), aucun accès réseau. */
(function () {
  'use strict';
  const A = (window.ATAY = window.ATAY || {});
  const kit = A.kit, anim = A.anim;
  if (!kit || !anim) { console.error('[ATAY] engine.js : kit.js et anim.js doivent être chargés avant le moteur.'); return; }
  A.data = A.data || {};

  const W = 1920, H = 1080;                    // scène (px)
  const html = document.documentElement;

  /* ══ 1. Configuration (URL + préférences) ════════════════════════════════════════════════════════════════ */
  const P = kit.params;
  /** Configuration en lecture (objet vivant : mode, version et quiz suivent les changements). Exposée aussi sous ATAY.config / ctx.config. */
  const config = A.config = {
    test: kit.flag('test'),                    // déterministe : pas de transition ni de boucle, animations instantanées
    embed: kit.flag('embed'),                  // une seule slide, sans interface
    print: kit.flag('print'),                  // toutes les slides en état final, une par page
    debug: kit.flag('debug'),
    animOff: P.has('anim') && !kit.flag('anim'),   // ?anim=0
    speed: parseFloat(P.get('speed')) > 0 ? parseFloat(P.get('speed')) : 1,
    prefs: true,                               // lire/écrire les préférences (désactivé en test, embed et impression)
    mode: 'present',
    version: 'complete',
    quiz: false
  };
  config.prefs = !config.test && !config.embed && !config.print;
  const pref = (k, d) => (config.prefs ? kit.store.get(k, d) : d);
  const setPref = (k, v) => { if (config.prefs) kit.store.set(k, v); };

  /** « courte », « short », « core »… → 'courte' ; « complète », « full »… → 'complete' ; sinon null. */
  function normVersion(v) {
    v = String(v === null || v === undefined ? '' : v).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
    if (/^(courte?|core|short|court)$/.test(v)) return 'courte';
    if (/^(complete?|full|extra|all|long)$/.test(v)) return 'complete';
    return null;
  }
  const normMode = m => (String(m).toLowerCase() === 'scroll' || String(m).toLowerCase() === 'defiler' ? 'scroll' : 'present');

  /* ══ 2. Émetteur d'événements ════════════════════════════════════════════════════════════════════════════ */
  /* Événements : 'ready' 'slidechange' 'stepchange' 'modechange' 'versionchange' 'quiz' 'resize' 'navlock' 'error'. */
  const listeners = Object.create(null);
  /** S'abonne à un événement ; renvoie la fonction de désabonnement. */
  function on(name, fn) { if (typeof fn !== 'function') return () => {}; (listeners[name] = listeners[name] || []).push(fn); return () => off(name, fn); }
  /** Se désabonne (sans fn : retire tous les écouteurs du nom). */
  function off(name, fn) { const l = listeners[name]; if (!l) return; listeners[name] = fn ? l.filter(f => f !== fn) : []; }
  /** Émet un événement ; une exception dans un écouteur est journalisée et n'arrête pas les autres. */
  function emit(name, data) {
    if (config.debug) console.debug('[ATAY] ' + name, data);
    (listeners[name] || []).slice().forEach(fn => { try { fn(data); } catch (e) { console.error('[ATAY] écouteur « ' + name + ' » :', e); } });
  }

  /* ══ 3. Registre des raccourcis clavier ══════════════════════════════════════════════════════════════════ */
  const KEY_ALIAS = { ' ': 'space', spacebar: 'space', esc: 'escape', return: 'enter', left: 'arrowleft', right: 'arrowright', up: 'arrowup', down: 'arrowdown', pgdn: 'pagedown', pgup: 'pageup', del: 'delete' };
  const MOD_ALIAS = { control: 'ctrl', option: 'alt', cmd: 'meta', command: 'meta' };
  /** Forme canonique d'un raccourci : « Ctrl+Shift+ArrowRight » → « ctrl+shift+arrowright ». Pour un caractère imprimable
      (« ? », « f », « é »), Maj est implicite dans le caractère et n'est pas répétée (clavier AZERTY : Maj+, = « ? »). */
  function canon(combo) {
    let s = String(combo).trim();
    const mods = new Set();
    let m;
    while ((m = /^(ctrl|control|alt|option|shift|meta|cmd|command)\+(?=.)/i.exec(s))) { const k = m[1].toLowerCase(); mods.add(MOD_ALIAS[k] || k); s = s.slice(m[0].length); }
    let key = s.toLowerCase(); key = KEY_ALIAS[key] || key;
    if (key.length === 1) mods.delete('shift');
    return ['ctrl', 'alt', 'shift', 'meta'].filter(x => mods.has(x)).concat(key).join('+');
  }
  function eventCombo(e) {
    if (e.key === undefined || e.key === null) return '';
    let key = e.key === ' ' ? 'space' : e.key.toLowerCase(); key = KEY_ALIAS[key] || key;
    const mods = [];
    if (e.ctrlKey) mods.push('ctrl');
    if (e.altKey) mods.push('alt');
    if (e.shiftKey && key.length !== 1) mods.push('shift');
    if (e.metaKey) mods.push('meta');
    return mods.concat(key).join('+');
  }
  const PRETTY = { arrowright: '→', arrowleft: '←', arrowup: '↑', arrowdown: '↓', space: 'Espace', enter: 'Entrée', escape: 'Échap', pagedown: 'Pg↓', pageup: 'Pg↑', home: 'Début', end: 'Fin', backspace: 'Retour', tab: 'Tab', delete: 'Suppr' };
  /** Libellé lisible d'un raccourci pour l'aide : pretty('ArrowRight') → « → » ; pretty('shift+space') → « Maj + Espace » ; pretty('f') → « F ». */
  function pretty(combo) {
    return canon(combo).split('+').map(p => PRETTY[p] || (p === 'ctrl' ? 'Ctrl' : p === 'alt' ? 'Alt' : p === 'shift' ? 'Maj' : p === 'meta' ? 'Cmd' : p.length === 1 ? p.toUpperCase() : p.charAt(0).toUpperCase() + p.slice(1))).join(' + ');
  }

  const regs = [];                      // enregistrements : { id, combos (tels que donnés), keys (canoniques), handler, label, group, nav, preventDefault }
  const byKey = new Map();              // raccourci canonique → enregistrement
  let regSeq = 0;
  const keys = {
    /** Associe un ou plusieurs raccourcis à un gestionnaire. Un raccourci déjà pris est REPRIS (le dernier gagne : l'interface peut
        remplacer un raccourci par défaut). @param {string|string[]} combo « f », « Ctrl+k », « ArrowRight », « Shift+Space », « ? »…
        @param {(e:KeyboardEvent)=>void} handler @param {{label?:string, group?:string, nav?:boolean, preventDefault?:boolean}} [o]
        label/group servent à l'aide (touche H) ; nav:true = désactivé tant que la navigation est verrouillée (lockNav) ;
        preventDefault:false laisse l'événement au navigateur. @returns {()=>void} fonction de retrait
        Exemple : engine.keys.bind(['n', 'N'], toggleNotes, {label: 'Notes de l’orateur', group: 'Affichage'}) */
    bind(combo, handler, o) {
      o = o || {};
      const list = (Array.isArray(combo) ? combo : [combo]).filter(Boolean);
      const reg = { id: ++regSeq, combos: list.slice(), keys: [], handler, label: o.label || '', group: o.group || 'Divers', nav: !!o.nav, preventDefault: o.preventDefault !== false };
      list.forEach(c => {
        const k = canon(c);
        const old = byKey.get(k);
        if (old && old !== reg) { old.keys = old.keys.filter(x => x !== k); if (!old.keys.length) { const i = regs.indexOf(old); if (i >= 0) regs.splice(i, 1); } }
        reg.keys.push(k); byKey.set(k, reg);
      });
      regs.push(reg);
      return () => keys.unbind(list);
    },
    /** Retire un ou plusieurs raccourcis. */
    unbind(combo) {
      (Array.isArray(combo) ? combo : [combo]).forEach(c => {
        const k = canon(c), reg = byKey.get(k);
        if (!reg) return;
        byKey.delete(k); reg.keys = reg.keys.filter(x => x !== k);
        if (!reg.keys.length) { const i = regs.indexOf(reg); if (i >= 0) regs.splice(i, 1); }
      });
    },
    /** Liste des raccourcis actifs pour l'aide : [{combos:['ArrowRight','ArrowDown',…], label, group, nav}]. */
    list() { return regs.map(r => ({ combos: r.combos.filter(c => r.keys.indexOf(canon(c)) >= 0), label: r.label, group: r.group, nav: r.nav })); },
    pretty, canon
  };

  /* ══ 4. Registre des slides, ordre, versions ═════════════════════════════════════════════════════════════ */
  const registry = Object.create(null);   // id → définition fournie par defineSlide
  const entries = Object.create(null);    // id → entrée du moteur (créée à l'initialisation, une par ligne de js/order.js)
  const errors = [];                      // erreurs de slides (QA) : { id, phase, message }
  let flow = [];                          // entrées actives pour la version courante
  let orderList = [];                     // lignes de js/order.js (ou de secours) sans doublon
  let version = 'complete';

  /** Définit une slide (contrat : ARCHITECTURE §5). Appelée par chaque js/slides/NN-<id>.js au chargement.
      @param {{id:string, title?:string, short?:string, steps?:number, transition?:string, duration?:number, predict?:object, css?:string, create:Function}} def */
  function defineSlide(def) {
    if (!def || typeof def !== 'object' || typeof def.id !== 'string' || !def.id) { console.error('[ATAY] defineSlide : « id » (chaîne) obligatoire.', def); return; }
    if (typeof def.create !== 'function') { console.error('[ATAY] defineSlide « ' + def.id + ' » : « create(ctx) » (fonction) obligatoire.'); return; }
    if (registry[def.id]) console.warn('[ATAY] defineSlide : « ' + def.id + ' » est définie deux fois ; la dernière l’emporte.');
    registry[def.id] = def;
    const e = entries[def.id];                          // définie APRÈS l'initialisation (chargement tardif) : on remplace le placeholder
    if (e && !e.active && !e.leaving) { disposeEntry(e); e.def = normDef(def, e.order); e.placeholder = false; }
  }

  /** Valeurs par défaut du contrat. */
  function normDef(def, order) {
    const d = Object.assign({}, def);
    d.steps = Math.max(0, Math.floor(Number(def.steps) || 0));
    d.title = def.title || (order && order.title) || kit.humanize(def.id);
    d.short = def.short || d.title;
    const tn = A.transitions && A.transitions.SPEC;
    d.transition = def.transition || 'fade';
    if (tn && !tn[d.transition]) { console.warn('[ATAY] slide « ' + def.id + ' » : transition inconnue « ' + d.transition + ' » (fade utilisée).'); d.transition = 'fade'; }
    return d;
  }

  /** Définition de secours : écran « Slide en construction » (titre issu de js/order.js, sinon humanize(id)). */
  function placeholderDef(o) {
    const sec = (A.sections || []).find(s => s.n === o.section);
    const title = o.title || kit.humanize(o.id);
    return {
      id: o.id, title, short: title, steps: 0, transition: 'fade', placeholder: true,
      create(ctx) {
        ctx.root.innerHTML =
          '<div class="slide-ph">' +
            '<img class="slide-ph-leaf" src="' + kit.esc(kit.asset('img/leaf.webp')) + '" alt="" aria-hidden="true" draggable="false" data-anim="drop" data-loop="sway">' +
            '<p class="slide-ph-kicker" data-anim="fade" data-delay="150">Slide en construction</p>' +
            '<h2 class="slide-ph-title" data-anim="rise" data-delay="300">' + kit.esc(title) + '</h2>' +
            '<p class="slide-ph-sub" data-anim="fade" data-delay="500">' + kit.esc(sec ? sec.label : '') + (sec ? ' · ' : '') + kit.esc(o.id) + '</p>' +
          '</div>';
        return {};
      }
    };
  }

  /** Lit js/order.js (ou, à défaut, l'ordre de définition) et crée une entrée par slide. */
  function buildOrder() {
    let src = Array.isArray(A.order) && A.order.length ? A.order : null;
    if (!src) { src = Object.keys(registry).map(id => ({ id, section: 0, tier: 'core', kind: 'content', canva: null })); if (!src.length) console.warn('[ATAY] Aucune slide : js/order.js est vide ou absent.'); }
    const seen = new Set();
    orderList = [];
    src.forEach(o => {
      if (!o || !o.id || seen.has(o.id)) { if (o && o.id) console.warn('[ATAY] js/order.js : « ' + o.id + ' » figure deux fois (la 2e est ignorée).'); return; }
      seen.add(o.id); orderList.push(o);
      const def = registry[o.id];
      entries[o.id] = {
        id: o.id, order: o, orderIndex: orderList.length - 1, def: def ? normDef(def, o) : placeholderDef(o), placeholder: !def,
        root: null, inst: null, ctx: null, built: false, error: null, warned: false, style: null,
        step: 0, active: false, leaving: false, entered: false, flowIndex: -1,
        timers: new Map(), rafs: new Set(), parallax: null
      };
    });
    Object.keys(registry).forEach(id => { if (!seen.has(id)) console.warn('[ATAY] La slide « ' + id + ' » est définie mais absente de js/order.js : elle n’apparaîtra pas.'); });
  }

  /** Recalcule la liste des slides actives. ?embed : une seule slide (celle de l'adresse). */
  function buildFlow(onlyId) {
    if (onlyId) flow = [entries[onlyId]].filter(Boolean);
    else flow = orderList.map(o => entries[o.id]).filter(e => version === 'complete' || e.order.tier !== 'extra');
    orderList.forEach(o => { entries[o.id].flowIndex = -1; });
    flow.forEach((e, i) => { e.flowIndex = i; });
  }
  const inOrder = id => !!entries[id];
  const counts = () => ({ complete: orderList.length, courte: orderList.filter(o => o.tier !== 'extra').length });

  /** Slide « décrite » pour l'interface et les tests (flow(), événements) : copie sans état interne. */
  function describe(e) {
    const sec = (A.sections || []).find(s => s.n === e.order.section);
    return {
      id: e.id, index: e.flowIndex, rank: e.flowIndex + 1, title: e.def.title, short: e.def.short, section: e.order.section,
      sectionLabel: sec ? sec.label : '', tier: e.order.tier || 'core', kind: e.order.kind || 'content', canva: e.order.canva === undefined ? null : e.order.canva,
      steps: e.def.steps, transition: e.def.transition, duration: e.def.duration || 0, placeholder: e.placeholder, predict: !!e.def.predict, built: e.built, error: !!e.error
    };
  }

  /* ══ 5. DOM, échelle de la scène, annonces ═══════════════════════════════════════════════════════════════ */
  const dom = { viewport: null, stage: null, chrome: null, scroller: null, announcer: null };
  let scale = 1;
  let initialized = false, started = false;
  let mode = 'present';
  let cur = null;                            // entrée courante (celle qui vient d'être validée, même si sa transition dure encore)
  let resolveReady;
  const ready = new Promise(r => { resolveReady = r; });

  /** Met la scène 1920×1080 à l'échelle de la fenêtre (centrée, bandes sombres si le ratio diffère). Variables CSS sur <html> :
      --stage-s (échelle), --stage-x / --stage-y (décalage). Appelée à chaque redimensionnement / plein écran. */
  function resize() {
    if (!dom.stage || config.print) return;
    // Taille de #viewport (= fenêtre moins le panneau de notes ancré par l'interface : --dock-r / --dock-b), à défaut celle de la fenêtre.
    const vp = dom.viewport;
    const w = (vp && vp.clientWidth) || window.innerWidth || html.clientWidth, h = (vp && vp.clientHeight) || window.innerHeight || html.clientHeight;
    if (!(w > 0 && h > 0)) return;
    const s = Math.min(w / W, h / H);
    const x = Math.round(((w - W * s) / 2) * 100) / 100, y = Math.round(((h - H * s) / 2) * 100) / 100;
    scale = s;
    html.style.setProperty('--stage-s', String(s));
    html.style.setProperty('--stage-x', x + 'px');
    html.style.setProperty('--stage-y', y + 'px');
    emit('resize', { scale: s, width: w, height: h, x, y });
  }

  let announceTimer = 0;
  /** Annonce vocale (zone aria-live) : le texte est réécrit après un court délai pour que deux annonces identiques soient relues. */
  function announce(text) {
    const el = dom.announcer;
    if (!el) return;
    el.textContent = '';
    clearTimeout(announceTimer);
    announceTimer = setTimeout(() => { el.textContent = String(text || ''); }, 40);
  }

  /** Plein écran (touche F) ; sans effet si le navigateur le refuse. */
  function toggleFullscreen() {
    const d = document, el = html;
    try {
      if (d.fullscreenElement || d.webkitFullscreenElement) { const r = (d.exitFullscreen || d.webkitExitFullscreen).call(d); if (r && r.catch) r.catch(() => {}); }
      else { const f = el.requestFullscreen || el.webkitRequestFullscreen; if (f) { const r = f.call(el); if (r && r.catch) r.catch(() => {}); } }
    } catch (e) { /* ignoré */ }
  }

  /* ══ 6. Construction paresseuse d'une slide, contexte, erreurs ═══════════════════════════════════════════ */
  /** Appelle une méthode du cycle de vie en isolant les erreurs : une slide en panne n'arrête jamais le moteur. */
  function call(entry, method, a, b) {
    const inst = entry.inst, fn = inst && inst[method];
    if (typeof fn !== 'function') return undefined;
    try {
      const r = fn.call(inst, a, b);
      if (r && typeof r.catch === 'function') r.catch(err => reportError(entry, method, err));
      return r;
    } catch (err) { reportError(entry, method, err); return undefined; }
  }

  /** Journalise (console + liste errors) et affiche l'erreur de la slide : écran plein pour create(), pastille discrète sinon. */
  function reportError(entry, phase, err) {
    const msg = err && err.message ? err.message : String(err);
    console.error('[ATAY] Slide « ' + entry.id + ' » : erreur dans ' + phase + '() — ' + msg, err);
    errors.push({ id: entry.id, phase, message: msg });
    if (!entry.error) entry.error = { phase, message: msg };
    try { showError(entry, phase, msg); } catch (e) { /* ignoré */ }
    emit('error', { id: entry.id, phase, message: msg });
  }
  function showError(entry, phase, msg) {
    const root = entry.root;
    if (!root) return;
    if (phase === 'create') {
      if (root.querySelector(':scope > .slide-error')) return;
      const box = document.createElement('div');
      box.className = 'slide-error';
      box.setAttribute('role', 'alert');
      box.innerHTML = '<p class="slide-error-kicker">Erreur dans cette slide</p><h2 class="slide-error-title">' + kit.esc(entry.def.title) + '</h2>' +
        '<p class="slide-error-msg">La slide « ' + kit.esc(entry.id) + ' » n’a pas pu être construite. Le reste de la présentation continue de fonctionner (touches ← →).</p>' +
        '<pre class="slide-error-detail">' + kit.esc(msg) + '</pre>';
      root.appendChild(box);
    } else if (!entry.warned) {
      entry.warned = true;
      const b = document.createElement('div');
      b.className = 'slide-warn';
      b.setAttribute('role', 'status');
      b.textContent = 'Une erreur est survenue dans cette slide (' + phase + ') — voir la console.';
      root.appendChild(b);
    }
  }

  function clearTimers(entry) {
    entry.timers.forEach((_, id) => clearTimeout(id));
    entry.timers.clear();
    entry.rafs.forEach(id => cancelAnimationFrame(id));
    entry.rafs.clear();
  }

  /** Contexte fourni à create(ctx) (ARCHITECTURE §5). */
  function makeCtx(entry) {
    const root = entry.root;
    const ctx = {
      id: entry.id, root, stage: { w: W, h: H },
      d3: window.d3, kit, anim, charts: A.charts, icons: A.icons, config,
      go: (target, step, o) => go(target, step, o),
      next: o => next(o),
      prev: o => prev(o),
      /** setTimeout annulé automatiquement à leave() ; délai en ms nominales (divisé par ?speed). Renvoie l'identifiant (clearTimeout accepté). */
      timer(fn, ms) {
        const delay = Math.max(0, anim.ms(Number(ms) || 0));
        const id = setTimeout(() => { entry.timers.delete(id); try { fn(); } catch (e) { reportError(entry, 'timer', e); } }, delay);
        entry.timers.set(id, performance.now() + delay);
        return id;
      },
      /** requestAnimationFrame annulé automatiquement à leave(). */
      raf(fn) {
        const id = requestAnimationFrame(t => { entry.rafs.delete(id); try { fn(t); } catch (e) { reportError(entry, 'raf', e); } });
        entry.rafs.add(id);
        return id;
      },
      clearTimer(id) { clearTimeout(id); entry.timers.delete(id); },
      cancelRaf(id) { cancelAnimationFrame(id); entry.rafs.delete(id); },
      tooltip: kit.tooltip(root),
      announce
    };
    Object.defineProperties(ctx, {
      data: { get: () => A.data, enumerable: true },
      notes: { get: () => (A.notes && A.notes[entry.id]) || null, enumerable: true },
      reduced: { get: () => anim.reduced(), enumerable: true },
      step: { get: () => entry.step, enumerable: true },
      steps: { get: () => entry.def.steps, enumerable: true }
    });
    return ctx;
  }

  /** Crée la racine, injecte le CSS (une seule fois) et appelle create(ctx). Idempotent. */
  function build(entry) {
    if (!entry || entry.built) return entry;
    entry.built = true;
    const def = entry.def;
    const root = document.createElement('section');
    root.className = 'slide';
    root.id = 'slide-' + entry.id;
    root.dataset.id = entry.id;
    root.setAttribute('role', 'region');
    root.setAttribute('aria-roledescription', 'slide');
    root.setAttribute('aria-label', def.title);
    root.tabIndex = -1;
    dom.stage.appendChild(root);
    entry.root = root;
    if (def.css) {
      const st = document.createElement('style');
      st.dataset.slide = entry.id;
      st.textContent = def.css;
      document.head.appendChild(st);
      entry.style = st;
    }
    entry.ctx = makeCtx(entry);
    let inst = null;
    try { inst = def.create(entry.ctx); } catch (err) { reportError(entry, 'create', err); }
    entry.inst = inst && typeof inst === 'object' ? inst : {};
    // Éléments de navigation [data-go] : atteignables au clavier (Entrée / Espace déclenchent le clic).
    root.querySelectorAll('[data-go]').forEach(el => {
      if (/^(A|BUTTON)$/.test(el.tagName)) return;
      if (!el.hasAttribute('tabindex')) el.tabIndex = 0;
      if (!el.hasAttribute('role')) el.setAttribute('role', 'link');
    });
    return entry;
  }

  /** Détruit l'instance (destroy()), retire la racine et le CSS : la slide sera recréée au prochain besoin. */
  function disposeEntry(e) {
    if (!e.built) return;
    clearTimers(e);
    if (e.parallax) { e.parallax.stop(); e.parallax = null; }
    call(e, 'destroy');
    if (e.root) { try { anim.stopLoops(e.root); } catch (x) { /* ignoré */ } e.root.remove(); }
    if (e.style) e.style.remove();
    e.root = e.inst = e.ctx = e.style = null;
    e.built = false; e.error = null; e.warned = false; e.step = 0; e.entered = false; e.active = false; e.leaving = false;
  }

  /* ══ 7. Entrée, sortie, état final ═══════════════════════════════════════════════════════════════════════ */
  /** Joue l'entrée de la slide : attributs data-* (anim.play), puis enter(), puis l'étape de départ si > 0. */
  function startEntry(entry, o) {
    if (entry.entered || !entry.root) return;
    entry.entered = true;
    const s = o.step || 0, animate = !!o.animate;
    try { anim.play(entry.root, { instant: !animate, step: s }); } catch (e) { reportError(entry, 'anim.play', e); }
    call(entry, 'enter', { animate, instant: !animate, reduced: anim.reduced(), direction: o.direction || 0, step: s, from: o.from || null, quiz: o.quiz || null, source: o.source || null });
    if (s > 0) call(entry, 'step', s, { animate: false, instant: true, from: 0, direction: 1, source: o.source || null });
    if (!anim.reduced() && entry.root.querySelector('[data-parallax]')) { try { entry.parallax = anim.parallax(entry.root); } catch (e) { /* ignoré */ } }
  }

  /** La slide quitte l'écran : minuteurs, parallaxe, info-bulle, puis leave(). Son contenu reste visible jusqu'à la fin de la transition. */
  function leaveEntry(entry) {
    entry.leaving = true;
    if (entry.root) entry.root.classList.add('is-leaving');
    clearTimers(entry);
    if (entry.parallax) { entry.parallax.stop(); entry.parallax = null; }
    if (entry.ctx && entry.ctx.tooltip) entry.ctx.tooltip.hide();
    if (entry.entered) call(entry, 'leave');
  }

  function activate(entry) { entry.active = true; entry.leaving = false; if (entry.root) { entry.root.classList.remove('is-leaving'); entry.root.classList.add('is-active'); } }

  /** Fin de la transition : la slide est cachée et remise à zéro (boucles stoppées, éléments animés cachés) pour sa prochaine entrée. */
  function deactivate(entry) {
    entry.active = false; entry.leaving = false; entry.entered = false;
    const r = entry.root;
    if (!r) return;
    r.classList.remove('is-active', 'is-leaving');
    try { anim.reset(r); } catch (e) { /* ignoré */ }
  }

  /** État FINAL sans animation (impression, vignettes) : dernière étape, tout visible, final(). N'agit pas sur la navigation.
      @param {string|object} id identifiant ou entrée  @returns {boolean} */
  function renderFinal(id) {
    const entry = typeof id === 'object' && id ? entries[id.id] : entries[id];
    if (!entry) return false;
    build(entry);
    const s = entry.def.steps;
    entry.step = s;
    try { anim.play(entry.root, { instant: true, step: s }); } catch (e) { reportError(entry, 'anim.play', e); }
    call(entry, 'enter', { animate: false, instant: true, reduced: true, direction: 0, step: s, from: null, quiz: null, source: 'final', final: true });
    if (s > 0) call(entry, 'step', s, { animate: false, instant: true, from: 0, direction: 1, source: 'final', final: true });
    call(entry, 'final');
    return true;
  }

  /* ══ 8. Navigation ═══════════════════════════════════════════════════════════════════════════════════════ */
  const locks = new Set();                   // verrous de navigation (overlays : vue d'ensemble, aide, quiz…)
  let running = null;                        // navigation en cours { finish() }
  let pending = 0;                           // transitions / entrées programmées en cours (pour settled)
  let seq = 0;                               // numéro de la dernière demande (invalide une navigation devenue obsolète)
  let lastKeyNav = 0;

  /** Bloque les entrées utilisateur de navigation (clavier nav, clics bords, balayage) tant qu'au moins un verrou existe.
      N'empêche pas go()/next() appelés par le code. @param {string} reason nom du verrou (ex. 'overview'). */
  function lockNav(reason) { const n = locks.size; locks.add(String(reason || 'lock')); if (locks.size !== n) emit('navlock', { locked: true, reasons: Array.from(locks) }); }
  function unlockNav(reason) { if (locks.delete(String(reason || 'lock')) && !locks.size) emit('navlock', { locked: false, reasons: [] }); }

  /** Cible → rang dans le flux (0-based) ou −1. Nombre / chaîne numérique = RANG humain 1-based (comme « 12 / 34 » du HUD). */
  function indexOf(t) {
    if (t === null || t === undefined) return -1;
    if (typeof t === 'object') t = t.id;
    if (typeof t === 'number' || /^\d+$/.test(String(t))) { const n = Math.round(Number(t)); return n >= 1 && n <= flow.length ? n - 1 : -1; }
    const e = entries[String(t)];
    return e ? e.flowIndex : -1;
  }
  function clampStep(entry, s) {
    const n = entry.def.steps;
    if (s === 'last' || s === Infinity) return n;
    s = Math.round(Number(s));
    return Number.isFinite(s) ? kit.clamp(s, 0, n) : 0;
  }

  /** Termine immédiatement la navigation en cours (transition annulée, entrée jouée, ancienne slide cachée). */
  function finishRunning() { if (running) running.finish(); }

  /** Valide la navigation vers `to` : sortie de l'ancienne slide, transition, entrée de la nouvelle. Renvoie une Promise<boolean>
      résolue quand la transition est terminée et l'entrée lancée. */
  function commit(to, step, opts) {
    const from = cur;
    finishRunning();
    build(to);
    const dir = opts.direction ? (opts.direction < 0 ? -1 : 1) : (from ? (to.orderIndex > from.orderIndex ? 1 : -1) : 1);
    // Arrivée par la gauche (retour arrière) ou à une étape > 0 : la slide apparaît tout de suite dans l'état demandé (contrat §5).
    const animate = opts.animate !== false && !anim.reduced() && step === 0 && dir >= 0;
    const eo = { animate, direction: dir, step, from: from ? from.id : null, quiz: opts.quiz || null, source: opts.source || null };
    if (from) leaveEntry(from);
    cur = to; to.step = step;
    activate(to);
    let name = opts.transition || (dir >= 0 ? to : (from || to)).def.transition;
    if (!from || opts.animate === false || anim.reduced() || !A.transitions || !A.transitions.SPEC[name]) name = 'none';
    pending++;
    return new Promise(resolve => {
      const run = { over: false, finish: null };
      let t = null, cancelTimer = null;
      const finish = () => {
        if (run.over) return;
        run.over = true;
        if (cancelTimer) { cancelTimer(); cancelTimer = null; }
        startEntry(to, eo);                              // sans effet si déjà lancée
        if (t) t.cancel();
        if (from && from !== to) deactivate(from);
        pending--;
        if (running === run) running = null;
        resolve(true);
      };
      run.finish = finish;
      running = run;
      if (name === 'none') finish();
      else {
        t = A.transitions.run(name, { stage: dom.stage, from: from.root, to: to.root, dir });
        cancelTimer = anim.after(anim.ms(t.enterAt), () => startEntry(to, eo));
        t.done.then(finish);
      }
      afterCommit(to, from, dir, opts);
    });
  }

  /** Après validation : adresse, attributs de <body>, annonce vocale, focus, événement, préchauffage de la slide suivante. */
  function afterCommit(to, from, dir, opts) {
    writeHash(); syncBody();
    announce('Slide ' + (to.flowIndex + 1) + ' sur ' + flow.length + ' : ' + to.def.title);
    const ae = document.activeElement;
    if (!ae || ae === document.body || ae === html || (from && from.root && from.root.contains(ae))) { try { to.root.focus({ preventScroll: true }); } catch (e) { /* ignoré */ } }
    emit('slidechange', { id: to.id, index: to.flowIndex, step: to.step, steps: to.def.steps, total: flow.length, from: from ? from.id : null, direction: dir, source: opts.source || null });
    prewarm();
  }

  let prewarmTimer = 0;
  /** Crée la slide suivante pendant un moment calme (la transition ne subit pas le coût de create()). Pas en test / embed / print. */
  function prewarm() {
    if (config.test || config.embed || config.print) return;
    clearTimeout(prewarmTimer);
    prewarmTimer = setTimeout(() => {
      const idle = window.requestIdleCallback || (f => setTimeout(f, 60));
      idle(() => { const n = cur && flow[cur.flowIndex + 1]; if (n && !n.built) build(n); }, { timeout: 2500 });
    }, 1200);
  }

  function syncBody() {
    const b = document.body;
    if (!b) return;
    b.dataset.state = cur ? cur.id + ':' + cur.step : '';
    b.dataset.slide = cur ? cur.id : '';
    b.dataset.section = cur ? String(cur.order.section) : '';
    b.dataset.mode = mode;
    b.dataset.version = version;
  }

  /** Va à une slide (et une étape). @param {string|number|object} target id, RANG (1-based) ou entrée
      @param {number|'last'} [step=0]  @param {{animate?:boolean, transition?:string, direction?:number, quiz?:boolean, source?:string}} [opts]
      animate:false = aucune animation ni transition ; transition = nom imposé ; quiz:false = pas de question.
      @returns {Promise<boolean>} true quand la navigation est terminée (transition finie, entrée lancée) ; false si cible inconnue ou devancée. */
  function go(target, step, opts) {
    opts = opts || {};
    if (!started) return ready.then(() => go(target, step, opts));
    let idx = indexOf(target);
    if (idx < 0 && version !== 'complete' && !config.embed) {                  // lien vers une slide « bonus » alors que la version courte est active
      const id = typeof target === 'object' && target ? target.id : String(target);
      if (inOrder(id)) { applyVersion('complete', false); idx = indexOf(id); }
    }
    if (idx < 0) { console.warn('[ATAY] go() : slide introuvable :', target); return Promise.resolve(false); }
    const to = flow[idx], mySeq = ++seq;
    const s = clampStep(to, step === undefined || step === null ? 0 : step);
    if (A.quiz && A.quiz.isOpen()) A.quiz.close();         // une nouvelle demande de navigation ferme la question en cours (sa Promise est devancée)
    if (cur === to) return setStep(s, opts);
    // Question « À votre avis ? » : posée AVANT l'entrée de la slide (avance seulement, une fois par slide).
    const dirGuess = opts.direction ? opts.direction : (cur && to.orderIndex < cur.orderIndex ? -1 : 1);
    if (opts.quiz !== false && cur && dirGuess > 0 && s === 0 && to.def.predict && A.quiz && A.quiz.isEnabled() && !A.quiz.wasAsked(to.id) && !config.print && !config.embed) {
      finishRunning();
      lockNav('quiz');
      return A.quiz.ask(to.def.predict, { id: to.id }).then(result => {
        unlockNav('quiz');
        if (mySeq !== seq || to.flowIndex < 0) return false;
        return commit(to, s, Object.assign({}, opts, { quiz: result }));
      }, err => {                                          // la carte a échoué : on ne bloque jamais la présentation
        unlockNav('quiz');
        console.error('[ATAY] question « À votre avis ? » de « ' + to.id + ' » :', err);
        return mySeq !== seq || to.flowIndex < 0 ? false : commit(to, s, opts);
      });
    }
    return commit(to, s, opts);
  }

  /** Passe à l'étape n de la slide courante (idempotent, avant comme arrière). */
  function setStep(n, opts) {
    opts = opts || {};
    if (!cur) return Promise.resolve(false);
    const entry = cur;
    n = clampStep(entry, n);
    if (n === entry.step) return Promise.resolve(true);
    finishRunning();                                        // enter() doit avoir eu lieu avant step()
    const from = entry.step, dir = n > from ? 1 : -1;
    const animate = opts.animate !== false && !anim.reduced();
    entry.step = n;
    try { anim.setStep(entry.root, n, { animate }); } catch (e) { reportError(entry, 'anim.setStep', e); }
    call(entry, 'step', n, { animate, instant: !animate, from, direction: dir, source: opts.source || null });
    writeHash(); syncBody();
    announce('Étape ' + n + ' sur ' + entry.def.steps);
    emit('stepchange', { id: entry.id, index: entry.flowIndex, step: n, steps: entry.def.steps, from, direction: dir, source: opts.source || null });
    return Promise.resolve(true);
  }

  /** Suivant : étape suivante de la slide courante, sinon slide suivante. Renvoie Promise<boolean> (false en fin de présentation). */
  function next(opts) {
    opts = opts || {};
    if (!cur) return Promise.resolve(false);
    if (cur.step < cur.def.steps) return setStep(cur.step + 1, opts);
    const n = flow[cur.flowIndex + 1];
    if (!n) return Promise.resolve(false);
    return go(n, 0, Object.assign({ direction: 1 }, opts));
  }
  /** Précédent : étape précédente, sinon slide précédente (qui s'affiche dans son DERNIER état, sans animation d'entrée). */
  function prev(opts) {
    opts = opts || {};
    if (!cur) return Promise.resolve(false);
    if (cur.step > 0) return setStep(cur.step - 1, opts);
    const p = flow[cur.flowIndex - 1];
    if (!p) return Promise.resolve(false);
    return go(p, 'last', Object.assign({ direction: -1 }, opts));
  }
  const first = o => go(1, 0, o);
  const last = o => go(flow.length, 'last', o);

  /* ══ 9. Adresse (hash) ═══════════════════════════════════════════════════════════════════════════════════ */
  let hashSelf = null;                       // dernière adresse écrite par le moteur (ignorée par hashchange)
  const hashFor = (e, step) => '#/' + e.id + (step > 0 ? '/' + step : '');
  function writeHash() {
    if (config.embed || config.print || !cur) return;
    const h = hashFor(cur, cur.step);
    if (location.hash === h) { hashSelf = h; return; }
    hashSelf = h;
    try { history.replaceState(null, '', h); } catch (e) { try { location.hash = h; } catch (e2) { /* ignoré */ } }
  }
  /** « #/the-cafe/1 », « #/12 », « #the-cafe » → { target: 'the-cafe' | 12, step: 1 } ou null. */
  function parseHash(raw) {
    const h = String(raw || '').replace(/^#\/?/, '');
    if (!h) return null;
    const parts = h.split('/').map(p => { try { return decodeURIComponent(p); } catch (e) { return p; } });
    if (!parts[0]) return null;
    const t = /^\d+$/.test(parts[0]) ? parseInt(parts[0], 10) : parts[0];
    const s = parts[1] !== undefined && /^\d+$/.test(parts[1]) ? parseInt(parts[1], 10) : 0;
    return { target: t, step: s };
  }
  function onHashChange() {
    if (location.hash === hashSelf || config.embed || config.print) return;
    const h = parseHash(location.hash);
    if (!h) return;
    if (indexOf(h.target) < 0 && !(typeof h.target === 'string' && inOrder(h.target))) { console.warn('[ATAY] Adresse inconnue :', location.hash); return; }
    go(h.target, h.step, { source: 'hash' });
  }

  /* ══ 10. Versions et modes ═══════════════════════════════════════════════════════════════════════════════ */
  /** Applique une version (flux recalculé) sans naviguer. Émet 'versionchange'. `persist:false` = bascule automatique (lien vers une slide
      « bonus ») qui ne doit pas écraser la préférence de l'utilisateur. */
  function applyVersion(v, persist) {
    version = v; config.version = v;
    if (persist !== false) setPref('version', v);
    html.dataset.version = v;
    buildFlow();
    syncBody();
    emit('versionchange', { version: v, total: flow.length, counts: counts() });
  }
  /** Slide du flux la plus proche (dans l'ordre complet) d'une slide qui n'est plus dans la version ; à égalité, la précédente. */
  function nearest(e) {
    let best = null;
    flow.forEach(f => {
      const d = Math.abs(f.orderIndex - e.orderIndex);
      if (!best || d < best.d || (d === best.d && f.orderIndex < best.f.orderIndex)) best = { f, d };
    });
    return best && best.f;
  }
  /** Bascule 'complete' ↔ 'courte' (la complète est la version par défaut). La position est conservée ; si la slide courante n'existe pas
      dans la nouvelle version (slide « bonus »), on va à la slide la plus proche. @param {string} v @returns {Promise<string>} la version active */
  function setVersion(v, opts) {
    opts = opts || {};
    const nv = normVersion(v);
    if (!nv) { console.warn('[ATAY] setVersion : version inconnue « ' + v + ' » (attendu : complete | courte).'); return Promise.resolve(version); }
    if (nv === version || config.embed) return Promise.resolve(version);
    const prev = cur;
    applyVersion(nv);
    let nav = Promise.resolve(true);
    if (started && prev && prev.flowIndex < 0) { const n = nearest(prev); if (n) nav = go(n, 0, { source: 'version', animate: opts.animate }); }
    return nav.then(() => version);
  }

  /** Mode d'affichage : 'present' (une slide par écran, défaut) ou 'scroll' (défilement, géré par l'interface). Pose body[data-mode]
      et html.mode-scroll, émet 'modechange'. @returns {Promise<string>} le mode actif */
  function setMode(m) {
    m = normMode(m);
    if (config.embed || config.print || m === mode) return Promise.resolve(mode);
    mode = m; config.mode = m;
    html.classList.toggle('mode-scroll', m === 'scroll');
    syncBody();
    setPref('mode', m);
    emit('modechange', { mode: m });
    return Promise.resolve(mode);
  }

  /* ══ 11. « settled » : plus rien ne bouge ════════════════════════════════════════════════════════════════ */
  /** Un nœud de la slide a-t-il une transition D3 active (d3-transition pose node.__transition tant qu'elle court) ? */
  function d3Busy(root) {
    if (!root) return false;
    const all = root.getElementsByTagName('*');
    for (let i = 0; i < all.length; i++) if (all[i].__transition) return true;
    return false;
  }
  function isBusy() {
    if (pending > 0 || anim.busy() > 0) return true;
    const now = performance.now();
    for (let i = 0; i < orderList.length; i++) {
      const e = entries[orderList[i].id];
      if (!e.active) continue;
      for (const due of e.timers.values()) if (due > now && due - now < 3000) return true;     // ctx.timer proches (séquences d'animation)
      if (d3Busy(e.root)) return true;
    }
    if (document.getAnimations) {
      const list = document.getAnimations();
      for (let i = 0; i < list.length; i++) {
        const a = list[i];
        if (a.playState !== 'running' || !a.effect) continue;
        const tg = a.effect.target;
        if (tg && dom.stage && !dom.stage.contains(tg)) continue;      // seule la scène compte (le HUD, la carte de question… ne retardent pas les captures)
        let it = 1;
        try { it = a.effect.getComputedTiming().iterations; } catch (e) { /* ignoré */ }
        if (it !== Infinity) return true;                    // les boucles infinies (data-loop, vapeur, vagues) ne comptent pas
      }
    }
    return false;
  }
  /** Promise résolue quand plus aucune animation finie DE LA SCÈNE, transition, compteur ou minuteur proche n'est en cours (2 images calmes de suite).
      Les boucles ambiantes infinies sont ignorées. Garde-fou : résolue (à false) après `timeout` ms (défaut 20 s). @returns {Promise<boolean>} */
  function settled(timeout) {
    const limit = timeout === undefined ? 20000 : timeout;
    return new Promise(resolve => {
      const t0 = performance.now();
      let calm = 0;
      const tick = () => {
        calm = isBusy() ? 0 : calm + 1;
        if (calm >= 2) return resolve(true);
        if (performance.now() - t0 > limit) return resolve(false);
        let fired = false;
        const again = () => { if (!fired) { fired = true; tick(); } };
        requestAnimationFrame(again);
        setTimeout(again, 100);                              // onglet masqué : rAF peut s'arrêter
      };
      tick();
    });
  }

  /* ══ 12. Entrées utilisateur : clavier, clic, balayage ═══════════════════════════════════════════════════ */
  const INTERACTIVE = 'a, button, input, select, textarea, summary, label, [role="button"], [role="link"], [role="radio"], [data-no-nav], [tabindex]:not([tabindex="-1"]), #chrome';

  function onKeyDown(e) {
    if (e.defaultPrevented || e.isComposing) return;
    if (A.quiz && A.quiz.isOpen()) return;                       // la carte de question gère elle-même le clavier
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    const combo = eventCombo(e);
    // Entrée / Espace sur un lien de navigation de slide [data-go]
    const g = t && t.closest ? t.closest('[data-go]') : null;
    if (g && (combo === 'enter' || combo === 'space') && dom.stage.contains(g)) { e.preventDefault(); g.click(); return; }
    const reg = byKey.get(combo);
    if (!reg) return;
    // Entrée / Espace sur un bouton ou un lien : l'activation native a priorité (ne pas avancer d'une slide).
    if ((combo === 'enter' || combo === 'space') && t && t.closest && t.closest('button, a[href], summary, select, [role="button"], [role="radio"], [role="link"]')) return;
    if (reg.nav) {
      if (locks.size) return;
      const now = performance.now();
      if (e.repeat && now - lastKeyNav < 380) { e.preventDefault(); return; }   // touche maintenue : cadence limitée
      lastKeyNav = now;
    }
    if (reg.preventDefault) e.preventDefault();
    try { reg.handler(e); } catch (err) { console.error('[ATAY] raccourci « ' + combo + ' » :', err); }
  }

  let down = null;                           // position du dernier appui (distingue clic et glissement)
  function onPointerDown(e) { down = { x: e.clientX, y: e.clientY }; }

  /** Zone de bord sous le pointeur : 'prev' (12 % gauche), 'next' (12 % droite) ou '' ; bandes sombres : moitié gauche/droite. */
  function edgeAt(clientX) {
    const r = dom.stage.getBoundingClientRect();
    if (!(r.width > 0)) return '';
    const fx = (clientX - r.left) / r.width;
    if (fx <= 0.12) return 'prev';
    if (fx >= 0.88) return 'next';
    return '';
  }
  function onClick(e) {
    const t = e.target;
    if (!t || !t.closest) return;
    // 1. liens de navigation de slide : data-go="id" | "3" | "next" | "prev", data-step="1"
    const g = t.closest('[data-go]');
    if (g && dom.stage.contains(g)) {
      e.preventDefault();
      const target = g.getAttribute('data-go'), st = g.getAttribute('data-step');
      if (target === 'next') next({ source: 'link' });
      else if (target === 'prev') prev({ source: 'link' });
      else go(/^\d+$/.test(target) ? parseInt(target, 10) : target, st !== null && st !== '' ? parseInt(st, 10) : 0, { source: 'link' });
      return;
    }
    // 2. clic sur les bords (mode Présenter seulement)
    if (mode !== 'present' || locks.size || e.button !== 0 || (A.quiz && A.quiz.isOpen())) return;
    if (t.closest(INTERACTIVE)) return;
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) return;     // glissement : pas un clic
    const side = edgeAt(e.clientX);
    if (side === 'next') next({ source: 'click' }); else if (side === 'prev') prev({ source: 'click' });
  }

  let edgeHint = '';
  const onPointerMove = kit.rafThrottle(function (e) {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    let side = '';
    if (mode === 'present' && !locks.size && e.target && e.target.closest && !e.target.closest(INTERACTIVE)) side = edgeAt(e.clientX);
    if (side !== edgeHint) { edgeHint = side; if (side) dom.viewport.dataset.edge = side; else delete dom.viewport.dataset.edge; }
  });

  let swipe = null;
  function onTouchStart(e) {
    swipe = null;
    if (e.touches.length !== 1 || mode !== 'present' || locks.size || (e.target.closest && e.target.closest(INTERACTIVE))) return;
    const t = e.touches[0];
    swipe = { x: t.clientX, y: t.clientY, t: performance.now() };
  }
  function onTouchEnd(e) {
    const s = swipe; swipe = null;
    if (!s || !e.changedTouches.length || locks.size) return;
    const t = e.changedTouches[0], dx = t.clientX - s.x, dy = t.clientY - s.y;
    if (performance.now() - s.t > 800 || Math.abs(dx) < 50 || Math.abs(dx) < 1.6 * Math.abs(dy)) return;
    if (dx < 0) next({ source: 'swipe' }); else prev({ source: 'swipe' });
  }

  /** Raccourcis par défaut du cœur ; l'interface (E2) ajoute les siens avec engine.keys.bind (le dernier gagne). */
  function bindDefaults() {
    keys.bind(['ArrowRight', 'ArrowDown', 'PageDown', 'Space', 'Enter'], () => next({ source: 'key' }), { label: 'Suivant (étape, puis slide)', group: 'Navigation', nav: true });
    keys.bind(['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace', 'Shift+Space'], () => prev({ source: 'key' }), { label: 'Précédent', group: 'Navigation', nav: true });
    keys.bind('Home', () => first({ source: 'key' }), { label: 'Première slide', group: 'Navigation', nav: true });
    keys.bind('End', () => last({ source: 'key' }), { label: 'Dernière slide', group: 'Navigation', nav: true });
    keys.bind('f', toggleFullscreen, { label: 'Plein écran', group: 'Affichage' });
    keys.bind('m', () => setMode(mode === 'scroll' ? 'present' : 'scroll'), { label: 'Mode Présenter / Défiler', group: 'Affichage' });
    keys.bind('v', () => setVersion(version === 'complete' ? 'courte' : 'complete'), { label: 'Version complète / courte', group: 'Affichage' });
    keys.bind('q', toggleQuiz, { label: 'Questions « À votre avis ? »', group: 'Affichage' });
  }
  function toggleQuiz() {
    if (!A.quiz || config.embed) return;
    const v = !A.quiz.isEnabled();
    A.quiz.setEnabled(v);
    announce(v ? 'Questions « À votre avis ? » activées.' : 'Questions « À votre avis ? » désactivées.');
  }

  /* ══ 13. Modules d'interface (E2) ════════════════════════════════════════════════════════════════════════ */
  const modules = new Map();                 // nom → { fn, done }
  /** Enregistre un module d'interface : initFn(engine, {chrome, stage, viewport, scroller}) est appelée une fois, AVANT la 1re slide
      (ou tout de suite si le moteur est déjà initialisé). Même nom = remplacement. Exemple : ATAY.engine.use('hud', (engine, dom) => {…}) */
  function use(name, fn) {
    if (typeof fn !== 'function') return;
    modules.set(String(name), { fn, done: false });
    if (initialized) runModule(String(name));
  }
  function runModule(name) {
    const m = modules.get(name);
    if (!m || m.done) return;
    m.done = true;
    try { m.fn(api, dom); } catch (e) { console.error('[ATAY] module d’interface « ' + name + ' » :', e); }
  }

  /* ══ 14. Impression (?print) : toutes les slides en état final, une par page ═════════════════════════════ */
  const printHooks = [];
  /** Crochet d'impression (module print.js) : fn(engine) est appelée APRÈS que toutes les slides sont construites en état final et AVANT
      `body[data-ready=1]` ; elle peut renvoyer une Promise (images décodées, polices…). Une erreur est journalisée, jamais bloquante. */
  function onPrint(fn) { if (typeof fn === 'function') printHooks.push(fn); }
  function startPrint() {
    html.classList.add('is-print', 'is-started');
    started = true;
    anim.setReduced(true);
    flow.forEach(e => build(e));
    flow.forEach(e => renderFinal(e));
    const z = Math.min(1, Math.max(0.1, (window.innerWidth - 24) / W));
    html.style.setProperty('--print-zoom', String(z));
    document.body.dataset.state = 'print';
    const hooks = printHooks.map(fn => { try { return Promise.resolve(fn(api)).catch(err => console.error('[ATAY] crochet d’impression :', err)); } catch (err) { console.error('[ATAY] crochet d’impression :', err); return null; } });
    return Promise.all(hooks).then(() => settled(4000)).then(() => { document.body.dataset.ready = '1'; emit('ready', state()); resolveReady(state()); });
  }

  /* ══ 15. Initialisation et démarrage ═════════════════════════════════════════════════════════════════════ */
  /** Identifiant de la slide affichée seule en ?embed : adresse (#/id) ou ?slide=id, sinon la première. */
  function embedTarget() {
    const h = parseHash(location.hash);
    let t = h ? h.target : (P.has('slide') ? (/^\d+$/.test(P.get('slide')) ? parseInt(P.get('slide'), 10) : P.get('slide')) : null);
    if (typeof t === 'number') t = orderList[t - 1] ? orderList[t - 1].id : null;
    return t && entries[t] ? t : (orderList[0] && orderList[0].id);
  }
  /** Adresse de départ { index, step } : hash > ?slide/?step > première slide. Un lien vers une slide « bonus » force la version complète. */
  function initialTarget() {
    if (!flow.length) return null;
    if (config.embed) { const h = parseHash(location.hash); return { index: 0, step: h ? h.step : parseInt(P.get('step') || '0', 10) || 0 }; }
    let t = null, step = 0;
    const h = parseHash(location.hash);
    if (h) { t = h.target; step = h.step; }
    else if (P.has('slide')) { t = /^\d+$/.test(P.get('slide')) ? parseInt(P.get('slide'), 10) : P.get('slide'); step = parseInt(P.get('step') || '0', 10) || 0; }
    if (t !== null && indexOf(t) < 0 && typeof t === 'string' && inOrder(t) && version !== 'complete') applyVersion('complete', false);
    const idx = t !== null ? indexOf(t) : 0;
    return { index: idx < 0 ? 0 : idx, step };
  }

  /** Initialise (une seule fois) : lit l'URL et les préférences, calcule l'ordre et le flux, met à l'échelle, branche les écouteurs et
      lance les modules d'interface. N'affiche aucune slide (voir start()). @returns {object} l'API */
  function init() {
    if (initialized) return api;
    dom.viewport = document.getElementById('viewport');
    dom.stage = document.getElementById('stage');
    if (!dom.viewport || !dom.stage) { console.error('[ATAY] index.html doit contenir #viewport > #stage.'); return api; }
    initialized = true;
    dom.chrome = document.getElementById('chrome');
    if (!dom.chrome) { dom.chrome = document.createElement('div'); dom.chrome.id = 'chrome'; document.body.appendChild(dom.chrome); }
    dom.scroller = document.getElementById('scroller');
    dom.announcer = document.getElementById('announcer');
    if (!dom.announcer) {
      dom.announcer = document.createElement('div');
      dom.announcer.id = 'announcer'; dom.announcer.className = 'sr-only';
      dom.announcer.setAttribute('aria-live', 'polite'); dom.announcer.setAttribute('aria-atomic', 'true');
      document.body.appendChild(dom.announcer);
    }
    anim.init({ speed: config.speed, reduced: config.test || config.animOff });
    html.classList.toggle('is-test', config.test);
    html.classList.toggle('is-embed', config.embed);
    if (config.print) html.classList.add('is-print');
    // Préférences : l'URL l'emporte sur le stockage ; ni préférences ni stockage en ?test / ?embed / ?print (déterminisme).
    version = normVersion(P.get('version')) || normVersion(pref('version', 'complete')) || 'complete';
    mode = config.embed || config.print ? 'present' : normMode(P.has('mode') ? P.get('mode') : pref('mode', 'present'));
    config.version = version; config.mode = mode;
    html.dataset.version = version;
    html.classList.toggle('mode-scroll', mode === 'scroll');
    buildOrder();
    buildFlow(config.embed ? embedTarget() : null);
    if (A.quiz) {
      A.quiz.init(dom.chrome);
      on('quiz', v => { config.quiz = !!v; setPref('quiz', v ? '1' : '0'); });
      A.quiz.setEnabled(config.embed || config.print ? false : (P.has('quiz') ? kit.flag('quiz') : pref('quiz', '0') === '1'));
    }
    bindDefaults();
    window.addEventListener('keydown', onKeyDown);
    dom.viewport.addEventListener('click', onClick);
    dom.viewport.addEventListener('pointerdown', onPointerDown, { passive: true });
    dom.viewport.addEventListener('pointermove', onPointerMove, { passive: true });
    dom.viewport.addEventListener('touchstart', onTouchStart, { passive: true });
    dom.viewport.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('hashchange', onHashChange);
    const onResize = kit.rafThrottle(resize);
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', onResize);
    document.addEventListener('fullscreenchange', () => { html.classList.toggle('is-fullscreen', !!document.fullscreenElement); onResize(); });
    document.addEventListener('webkitfullscreenchange', () => { html.classList.toggle('is-fullscreen', !!document.webkitFullscreenElement); onResize(); });
    resize();
    syncBody();
    modules.forEach((m, name) => runModule(name));
    return api;
  }

  /** Initialise puis construit (hors écran) la slide de départ ; renvoie { id, step, root } pour que boot.js attende ses images. */
  function prepare() {
    init();
    const t = initialTarget();
    if (!t) return null;
    const e = flow[t.index];
    build(e);
    return { id: e.id, step: t.step, root: e.root };
  }

  /** Démarre : affiche la slide de départ (adresse #/…, sinon la première) et résout `ready`. Idempotent. @returns {Promise} ready */
  function start() {
    if (started) return ready;
    init();
    if (!initialized) return ready;
    if (config.print) { startPrint(); return ready; }           // le module « print » (print.js) s'y accroche avec onPrint()
    html.classList.add('is-started');
    started = true;
    const t = initialTarget();
    const go0 = t ? go(t.index + 1, t.step, { animate: true, source: 'start' }) : Promise.resolve(false);
    go0.then(() => (config.test ? settled(5000) : null)).then(() => {
      document.body.dataset.ready = '1';
      emit('ready', state());
      resolveReady(state());
    });
    return ready;
  }

  /* ══ 16. État, flux et API publique ══════════════════════════════════════════════════════════════════════ */
  /** État courant : { index (0-based), rank (1-based), id, step, steps, total, mode, version, section, title, moving, locked, quiz }. */
  function state() {
    return {
      index: cur ? cur.flowIndex : -1, rank: cur ? cur.flowIndex + 1 : 0, id: cur ? cur.id : null, step: cur ? cur.step : 0, steps: cur ? cur.def.steps : 0,
      total: flow.length, mode, version, section: cur ? cur.order.section : null, title: cur ? cur.def.title : '',
      moving: pending > 0, locked: locks.size > 0, quiz: !!(A.quiz && A.quiz.isEnabled())
    };
  }
  /** Slides actives (version courante) : [{id, index, rank, title, short, section, sectionLabel, tier, kind, canva, steps, transition, duration, placeholder, predict, built, error}]. */
  function flowList() { return flow.map(describe); }
  /** Accès brut (tests, interface) : { id, def, instance, root, ctx, built, placeholder, error, step, active } ou null. Ne crée rien. */
  function get(id) {
    const e = entries[id];
    return e ? { id: e.id, def: e.def, instance: e.inst, root: e.root, ctx: e.ctx, built: e.built, placeholder: e.placeholder, error: e.error, step: e.step, active: e.active } : null;
  }
  /** Construit la slide (create) sans l'afficher et renvoie get(id). Pour l'interface : vignettes, impression. */
  function buildSlide(id) { const e = entries[id]; if (!e) return null; build(e); return get(id); }
  /** Détruit l'instance d'une slide (destroy, racine et CSS retirés) ; elle sera recréée au prochain besoin. Refuse la slide courante. */
  function dispose(id) { const e = entries[id]; if (!e || e === cur) return false; disposeEntry(e); return true; }

  const api = {
    ready, init, prepare, start, use, onPrint, on, off, emit, keys,
    go, next, prev, first, last, state, flow: flowList, settled, setMode, setVersion,
    get, build: buildSlide, renderFinal, dispose, counts,
    lockNav, unlockNav, announce, toggleFullscreen, resize,
    get scale() { return scale; },
    get mode() { return mode; },
    get version() { return version; },
    get started() { return started; },
    get navLocked() { return locks.size > 0; },
    get dom() { return dom; },
    config, errors, defineSlide
  };
  A.engine = api;
  A.defineSlide = defineSlide;
})();
