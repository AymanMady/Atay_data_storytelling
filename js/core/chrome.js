/* ATAY — chrome.js : interface hors scène (ARCHITECTURE §7, Annexe A.13).
   Contenu :
     • ATAY.ui : petit registre partagé par les modules d'interface (overview.js, notes.js, scroll.js, print.js) —
       panneaux (open / close / toggle / isOpen), bascule « overlay » avec verrou de navigation et focus, toasts, chronologie des étapes ;
     • le HUD : capsule discrète (précédent · n / N · suivant · trois verres · vue d'ensemble · notes · questions · aide · plein écran)
       + capsule « affichage » (version complète / courte, mode Présenter / Défiler), masquée après ~2,5 s d'inactivité ;
     • la fine barre de progression verte (haut de la fenêtre) et les toasts ;
     • l'aide des raccourcis (H, ?), le laser (L), l'écran noir (B), la touche Échap (ferme le panneau du dessus, sinon vue d'ensemble).
   Tout vit dans #chrome (hors de la scène, en px d'écran). Branché par ATAY.engine.use('chrome', …) : rien ne s'exécute avant l'init du moteur.
   En ?test le HUD est masqué (captures stables) sauf si l'adresse contient ?ui ; en ?embed et ?print rien n'est construit. */
(function () {
  'use strict';
  const A = (window.ATAY = window.ATAY || {});
  const kit = A.kit, anim = A.anim;
  const icons = A.icons || {};
  const ui = (A.ui = A.ui || {});
  const html = document.documentElement;
  const esc = kit.esc;
  const icon = n => icons[n] || '';
  const reduced = () => !!(anim && anim.reduced && anim.reduced());
  const fadeMs = () => (reduced() ? 0 : 280);

  /* ══ 1. Registre partagé (ATAY.ui) ═══════════════════════════════════════════════════════════════════════ */
  const panels = Object.create(null);          // nom → { open, close, toggle, isOpen }
  /** Enregistre un panneau d'interface (vue d'ensemble, notes, aide…) : ui.register('overview', { open, close, isOpen, toggle? }). */
  ui.register = function (name, api) {
    panels[name] = Object.assign({ toggle() { return api.isOpen() ? api.close() : api.open(); } }, api);
    return panels[name];
  };
  ui.panel = name => panels[name] || null;
  ui.isOpen = name => !!(panels[name] && panels[name].isOpen());
  ui.open = name => (panels[name] ? panels[name].open() : undefined);
  ui.close = name => (panels[name] ? panels[name].close() : undefined);
  ui.toggle = name => (panels[name] ? panels[name].toggle() : undefined);
  /** Un panneau « modal » (vue d'ensemble, aide) ou l'écran noir est-il ouvert ? */
  ui.modalOpen = () => !!(ui.isOpen('overview') || ui.isOpen('help') || ui.blackoutOn);
  ui.blackoutOn = false;

  /** Chronologie des « arrêts » (une slide × chacune de ses étapes) de la version courante : sert à la barre de progression,
      aux verres et au mode Défiler. { list:[{index, step, id, section}], first:[index de slide → arrêt], total, flow }. Mise en cache. */
  let tl = null, tlKey = '';
  ui.timeline = function () {
    const e = A.engine, flow = e.flow();
    const key = e.version + ':' + flow.length + ':' + flow.reduce((a, f) => a + f.steps, 0);
    if (tl && tlKey === key) return tl;
    const list = [], first = [];
    flow.forEach((f, i) => { first[i] = list.length; for (let s = 0; s <= f.steps; s++) list.push({ index: i, step: s, id: f.id, section: f.section }); });
    tl = { list, first, total: list.length, flow }; tlKey = key;
    return tl;
  };
  /** Arrêt courant (0-based) dans la chronologie. */
  ui.currentStop = function () {
    const s = A.engine.state(), t = ui.timeline();
    return s.index < 0 ? 0 : Math.min(t.total - 1, t.first[s.index] + s.step);
  };
  ui.fmtTime = sec => kit.mmss(sec);

  /** Sections 1..3 = « trois verres » : { n, label, q }. */
  ui.glasses = () => (A.sections || []).filter(s => s.n >= 1 && s.n <= 3);

  /* ══ 2. Overlay : ouverture / fermeture animées, verrou de navigation, focus, piège de tabulation ════════ */
  /** Fabrique le comportement d'un panneau plein écran. o = { name, el, lock=true, modal=true, focus:()=>Element, onOpen, onClose }.
      L'élément porte la classe « is-open » (animation CSS) ; il est `hidden` une fois la fermeture finie. */
  ui.makeOverlay = function (o) {
    const el = o.el, name = o.name;
    let open = false, prevFocus = null, tid = 0;
    el.hidden = true;
    function trap(e) {
      if (e.key !== 'Tab' || !open) return;
      const f = Array.from(el.querySelectorAll('button:not([disabled]):not([hidden]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter(x => x.offsetParent !== null);
      if (!f.length) { e.preventDefault(); return; }
      const first = f[0], last = f[f.length - 1], a = document.activeElement;
      if (e.shiftKey && (a === first || !el.contains(a))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (a === last || !el.contains(a))) { e.preventDefault(); first.focus(); }
    }
    el.addEventListener('keydown', trap);
    const api = {
      el,
      isOpen: () => open,
      open() {
        if (open) return;
        open = true;
        prevFocus = document.activeElement;
        clearTimeout(tid);
        el.hidden = false;
        html.classList.add('ov-' + name);
        if (o.lock !== false) A.engine.lockNav(name);
        if (o.modal !== false) ui.setInert(true);
        void el.offsetWidth;                                   // force le calcul de style avant la transition
        el.classList.add('is-open');
        if (o.onOpen) o.onOpen();
        const f = o.focus && o.focus();
        if (f && f.focus) { try { f.focus({ preventScroll: true }); } catch (e) { /* ignoré */ } }
        ui.changed();
      },
      close(opts) {
        if (!open) return;
        opts = opts || {};
        open = false;
        el.classList.remove('is-open');
        html.classList.remove('ov-' + name);
        if (o.lock !== false) A.engine.unlockNav(name);
        if (o.modal !== false) ui.setInert(false);
        if (o.onClose) o.onClose();
        clearTimeout(tid);
        const ms = fadeMs();
        if (ms) tid = setTimeout(() => { if (!open) el.hidden = true; }, ms); else el.hidden = true;
        const pf = prevFocus; prevFocus = null;
        if (!opts.noFocus && pf && pf.focus && document.contains(pf) && !pf.closest('[hidden]')) { try { pf.focus({ preventScroll: true }); } catch (e) { /* ignoré */ } }
        ui.changed();
      }
    };
    return api;
  };
  /** Rend la scène et le HUD inertes (clavier, souris, lecteurs d'écran) tant qu'un panneau modal est ouvert. */
  let inertDepth = 0;
  ui.setInert = function (on) {
    inertDepth = Math.max(0, inertDepth + (on ? 1 : -1));
    const v = document.getElementById('viewport'), d = document.querySelector('.hud-dock');
    [v, d].forEach(x => { if (x) x.inert = inertDepth > 0; });
  };
  const changeListeners = [];
  ui.onChange = fn => { changeListeners.push(fn); };
  ui.changed = () => changeListeners.slice().forEach(fn => { try { fn(); } catch (e) { console.error('[ATAY] ui.onChange :', e); } });

  /* ══ 3. Toasts ═══════════════════════════════════════════════════════════════════════════════════════════ */
  let toastEl = null, toastTimer = 0, toastHide = 0;
  /** Message bref et discret en haut de la fenêtre (changement de version, de mode…). ui.toast('Mode Défiler', {icon:'scroll'}). */
  ui.toast = function (text, o) {
    if (!toastEl) return;
    o = o || {};
    clearTimeout(toastTimer); clearTimeout(toastHide);
    toastEl.innerHTML = (o.icon ? '<span class="ui-toast-ic">' + icon(o.icon) + '</span>' : '') + '<span class="ui-toast-tx">' + esc(text) + '</span>' + (o.sub ? '<span class="ui-toast-sub">' + esc(o.sub) + '</span>' : '');
    if (A.engine && !o.silent) A.engine.announce(text);                  // lecteurs d'écran : le toast est aussi annoncé
    toastEl.hidden = false;
    void toastEl.offsetWidth;
    toastEl.classList.add('is-on');
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-on');
      toastHide = setTimeout(() => { toastEl.hidden = true; }, fadeMs());
    }, o.ms || 2100);
  };

  /* ══ 4. Construction et branchement ══════════════════════════════════════════════════════════════════════ */
  A.engine && A.engine.use('chrome', function (engine, dom) {
    const cfg = engine.config;
    if (cfg.embed || cfg.print) return;                                    // aucune interface en ?embed et ?print
    const chrome = dom.chrome;
    const visible = !cfg.test || kit.flag('ui');                           // ?test : HUD masqué (captures stables), sauf ?ui
    html.classList.toggle('ui-on', visible);
    ui.visible = visible;
    // Mouvement réduit (préférence système, ?anim=0, ?test) : l'interface aussi se passe de transitions (voir chrome.css).
    const syncReduced = () => html.classList.toggle('ui-reduced', reduced());
    syncReduced();
    try { const mq = window.matchMedia('(prefers-reduced-motion: reduce)'); (mq.addEventListener || mq.addListener).call(mq, 'change', syncReduced); } catch (e) { /* ignoré */ }

    /* ── 4.1 Squelette ──────────────────────────────────────────────────────────────────────────────────── */
    const root = document.createElement('div');
    root.className = 'atay-ui ui-root';
    root.innerHTML =
      '<div class="ui-progress" aria-hidden="true"><i class="ui-progress-fill"></i><span class="ui-progress-ticks"></span></div>' +
      '<div class="ui-toast" role="presentation" aria-hidden="true" hidden></div>' +
      '<div class="hud-dock">' +
        '<div class="hud hud-nav" role="toolbar" aria-label="Commandes de la présentation">' +
          '<button type="button" class="hud-btn" data-act="prev" aria-label="Précédent" data-tip="Précédent (←)">' + icon('prev') + '</button>' +
          '<button type="button" class="hud-count" data-act="overview" aria-label="Vue d’ensemble" data-tip="Vue d’ensemble (G)"><b class="hud-n">1</b><span class="hud-of">/ 1</span></button>' +
          '<button type="button" class="hud-btn" data-act="next" aria-label="Suivant" data-tip="Suivant (→)">' + icon('next') + '</button>' +
          '<i class="hud-sep" aria-hidden="true"></i>' +
          '<div class="hud-glasses" role="group" aria-label="Les trois verres"></div>' +
          '<i class="hud-sep" aria-hidden="true"></i>' +
          '<button type="button" class="hud-btn" data-act="overview" aria-label="Vue d’ensemble" data-tip="Vue d’ensemble (G)">' + icon('grid') + '</button>' +
          '<button type="button" class="hud-btn" data-act="notes" aria-label="Notes de l’orateur" aria-pressed="false" data-tip="Notes et minuteur (N)">' + icon('notes') + '<i class="hud-dot" hidden></i></button>' +
          '<button type="button" class="hud-btn" data-act="quiz" aria-label="Questions « À votre avis ? »" aria-pressed="false" data-tip="Questions « À votre avis ? » (Q)">' + icon('question') + '</button>' +
          '<button type="button" class="hud-btn" data-act="help" aria-label="Aide : raccourcis clavier" data-tip="Raccourcis clavier (H)">' + icon('keyboard') + '</button>' +
          '<button type="button" class="hud-btn" data-act="fullscreen" aria-label="Plein écran" aria-pressed="false" data-tip="Plein écran (F)">' + icon('fullscreen') + '</button>' +
        '</div>' +
        '<div class="hud hud-view" role="toolbar" aria-label="Affichage">' +
          '<div class="hseg hseg-version" role="radiogroup" aria-label="Version de la présentation">' +
            '<span class="hseg-ic" aria-hidden="true">' + icon('layers') + '</span>' +
            '<button type="button" class="hseg-btn" role="radio" aria-checked="true" data-version="complete" data-tip="Version complète (V)"><span class="hseg-t"><span class="hseg-w">Version </span>complète</span><span class="hseg-n"></span></button>' +
            '<button type="button" class="hseg-btn" role="radio" aria-checked="false" data-version="courte" data-tip="Version courte (V)"><span class="hseg-t">courte</span><span class="hseg-n"></span></button>' +
          '</div>' +
          '<div class="hseg hseg-mode" role="radiogroup" aria-label="Mode d’affichage">' +
            '<button type="button" class="hseg-btn" role="radio" aria-checked="true" data-mode="present" data-tip="Mode Présenter (M)">' + icon('present') + '<span>Présenter</span></button>' +
            '<button type="button" class="hseg-btn" role="radio" aria-checked="false" data-mode="scroll" data-tip="Mode Défiler (M)">' + icon('scroll') + '<span>Défiler</span></button>' +
          '</div>' +
        '</div>' +
      '</div>';
    chrome.appendChild(root);
    toastEl = root.querySelector('.ui-toast');
    const q = s => root.querySelector(s), qa = s => Array.from(root.querySelectorAll(s));
    const hud = q('.hud-dock');
    const nEl = q('.hud-n'), ofEl = q('.hud-of');
    const btn = a => qa('[data-act="' + a + '"]');
    const fill = q('.ui-progress-fill');

    /* Les trois verres : un petit verre de thé par section, rempli selon l'avancement de la section. */
    const gl = ui.glasses();
    const glassHost = q('.hud-glasses');
    const PATH = 'M3.2 3.4h13.6l-1.5 17.6a2.5 2.5 0 0 1-2.5 2.3H7.2a2.5 2.5 0 0 1-2.5-2.3z';
    glassHost.innerHTML = gl.map((s, i) => {
      const id = 'atay-hudg-' + (i + 1);
      return '<button type="button" class="hud-glass" data-section="' + s.n + '" aria-label="' + esc(s.label) + (s.q ? ' : ' + esc(s.q) : '') + '" data-tip="' + esc(s.label) + '">' +
        '<svg viewBox="0 0 20 26" aria-hidden="true" focusable="false"><defs><clipPath id="' + id + '"><path d="' + PATH + '"/></clipPath></defs>' +
        '<path class="hg-bg" d="' + PATH + '"/>' +
        '<g clip-path="url(#' + id + ')"><g class="hg-liq"><rect class="hg-tea" x="0" y="3.4" width="20" height="23"/><rect class="hg-foam" x="0" y="3.4" width="20" height="2.6"/></g></g>' +
        '<path class="hg-rim" d="' + PATH + '"/></svg></button>';
    }).join('') + '<span class="hud-sec" aria-hidden="true"></span>';
    const glassBtns = qa('.hud-glass'), secEl = q('.hud-sec');

    /* Graduations de la barre de progression : un trait au début de chaque verre. */
    const ticksEl = q('.ui-progress-ticks');

    /* ── 4.2 Mise à jour du HUD à partir de l'état du moteur ───────────────────────────────────────────── */
    let lastSection = null;
    function refresh() {
      const s = engine.state(), t = ui.timeline();
      if (s.index < 0) return;
      nEl.textContent = String(s.rank); ofEl.textContent = '/ ' + s.total;
      btn('overview')[0].setAttribute('aria-label', 'Slide ' + s.rank + ' sur ' + s.total + ' — ouvrir la vue d’ensemble');
      const atStart = s.index === 0 && s.step === 0, atEnd = s.index === s.total - 1 && s.step === s.steps;
      [['prev', atStart], ['next', atEnd]].forEach(([a, off]) => { const b = btn(a)[0]; b.classList.toggle('is-off', off); b.setAttribute('aria-disabled', off ? 'true' : 'false'); });
      // progression globale (arrêts = slides × étapes)
      const k = ui.currentStop(), p = t.total > 1 ? k / (t.total - 1) : 1;
      fill.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      // trois verres
      glassBtns.forEach((b, i) => {
        const n = gl[i].n;
        const idxs = t.list.filter(x => x.section === n).map(x => t.list.indexOf(x));
        let f;
        if (idxs.length) { const a = idxs[0], z = idxs[idxs.length - 1]; f = k < a ? 0 : k > z ? 1 : (k - a + 1) / (z - a + 1); }
        else f = s.section > n ? 1 : 0;
        b.style.setProperty('--f', f.toFixed(3));
        b.classList.toggle('is-current', s.section === n);
        b.classList.toggle('is-done', f >= 1);
        b.setAttribute('aria-current', s.section === n ? 'step' : 'false');
      });
      const sec = (A.sections || []).find(x => x.n === s.section);
      if (secEl) secEl.textContent = sec ? sec.label : '';
      lastSection = s.section;
      // version, mode, questions
      const c = engine.counts();
      qa('[data-version]').forEach(b => {
        const on = b.dataset.version === engine.version;
        b.setAttribute('aria-checked', on ? 'true' : 'false'); b.classList.toggle('is-on', on);
        b.querySelector('.hseg-n').textContent = ' · ' + (b.dataset.version === 'courte' ? c.courte : c.complete) + ' slides';
      });
      qa('[data-mode]').forEach(b => { const on = b.dataset.mode === engine.mode; b.setAttribute('aria-checked', on ? 'true' : 'false'); b.classList.toggle('is-on', on); });
      const qz = !!(A.quiz && A.quiz.isEnabled());
      btn('quiz')[0].setAttribute('aria-pressed', qz ? 'true' : 'false');
      btn('quiz')[0].classList.toggle('is-on', qz);
      refreshPanels();
    }
    function refreshPanels() {
      btn('notes')[0].setAttribute('aria-pressed', ui.isOpen('notes') ? 'true' : 'false');
      btn('notes')[0].classList.toggle('is-on', ui.isOpen('notes'));
      const dot = root.querySelector('.hud-dot');
      if (dot) dot.hidden = !(ui.timerRunning && ui.timerRunning());
    }
    ui.onChange(refreshPanels);
    ui.refreshHud = refresh;
    function buildTicks() {
      const t = ui.timeline();
      ticksEl.innerHTML = gl.map(s => {
        const a = t.list.findIndex(x => x.section === s.n);
        return a > 0 && t.total > 1 ? '<i style="left:' + (a / (t.total - 1) * 100).toFixed(3) + '%"></i>' : '';
      }).join('');
    }
    ['ready', 'slidechange', 'stepchange', 'quiz', 'modechange', 'navlock'].forEach(n => engine.on(n, refresh));
    engine.on('versionchange', e => { buildTicks(); refresh(); toastVersion(e); });
    engine.on('modechange', e => toastMode(e));
    engine.on('quiz', v => { if (started) ui.toast(v ? 'Questions « À votre avis ? » activées' : 'Questions désactivées', { icon: 'question' }); });
    let started = false;
    engine.on('ready', () => { started = true; buildTicks(); });
    if (engine.started) { started = true; buildTicks(); refresh(); }
    function toastVersion(e) {
      const c = e.counts || engine.counts();
      ui.toast(e.version === 'courte' ? 'Version courte · ' + c.courte + ' slides' : 'Version complète · ' + c.complete + ' slides', { icon: 'layers' });
    }
    function toastMode(e) { ui.toast(e.mode === 'scroll' ? 'Mode Défiler : molette, doigt ou barre d’espace' : 'Mode Présenter : une slide par écran', { icon: e.mode === 'scroll' ? 'scroll' : 'present' }); }

    /* ── 4.3 Actions des boutons ───────────────────────────────────────────────────────────────────────── */
    const actions = {
      prev: () => engine.prev({ source: 'hud' }),
      next: () => engine.next({ source: 'hud' }),
      overview: () => ui.toggle('overview'),
      notes: () => ui.toggle('notes'),
      help: () => ui.toggle('help'),
      quiz: () => { if (A.quiz) A.quiz.setEnabled(!A.quiz.isEnabled()); },
      fullscreen: () => engine.toggleFullscreen()
    };
    hud.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b || !hud.contains(b)) return;
      if (b.dataset.act && actions[b.dataset.act]) actions[b.dataset.act]();
      else if (b.dataset.version) engine.setVersion(b.dataset.version);
      else if (b.dataset.mode) engine.setMode(b.dataset.mode);
      else if (b.dataset.section) {
        const n = parseInt(b.dataset.section, 10), f = engine.flow();
        const target = f.find(x => x.section === n && x.kind === 'divider') || f.find(x => x.section === n);
        if (target) engine.go(target.id, 0, { source: 'hud' });
      }
      if (e.detail > 0) b.blur();            // clic souris : rendre la main au clavier (Espace / Entrée ne doivent pas ré-activer le bouton)
    });

    /* ── 4.4 Plein écran ────────────────────────────────────────────────────────────────────────────────── */
    function refreshFs() {
      const on = !!(document.fullscreenElement || document.webkitFullscreenElement) || html.classList.contains('is-fullscreen');
      const b = btn('fullscreen')[0];
      b.innerHTML = icon(on ? 'fullscreenExit' : 'fullscreen');
      b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.classList.toggle('is-on', on);
      b.setAttribute('aria-label', on ? 'Quitter le plein écran' : 'Plein écran');
      b.dataset.tip = (on ? 'Quitter le plein écran' : 'Plein écran') + ' (F)';
    }
    document.addEventListener('fullscreenchange', refreshFs);
    document.addEventListener('webkitfullscreenchange', refreshFs);

    /* ── 4.5 Masquage après inactivité ──────────────────────────────────────────────────────────────────── */
    const IDLE = 2500;
    let idleTimer = 0, hover = false;
    function setIdle(on) { html.classList.toggle('hud-idle', on); }
    function wake() {
      setIdle(false);
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        const inside = hud.contains(document.activeElement) && document.activeElement.matches(':focus-visible');
        if (hover || inside || ui.modalOpen() || (A.quiz && A.quiz.isOpen())) { wake(); return; }
        setIdle(true);
      }, IDLE);
    }
    ui.wake = wake;
    ['pointermove', 'pointerdown', 'touchstart', 'keydown', 'wheel'].forEach(n => window.addEventListener(n, wake, { passive: true, capture: true }));
    hud.addEventListener('pointerenter', () => { hover = true; wake(); });
    hud.addEventListener('pointerleave', () => { hover = false; wake(); });
    hud.addEventListener('focusin', wake);
    wake();

    /* ── 4.6 Aide : raccourcis lus dans engine.keys.list() ─────────────────────────────────────────────── */
    const helpEl = document.createElement('div');
    helpEl.className = 'atay-ui ui-help';
    helpEl.setAttribute('role', 'dialog'); helpEl.setAttribute('aria-modal', 'true'); helpEl.setAttribute('aria-labelledby', 'help-title');
    helpEl.innerHTML = '<div class="help-backdrop" data-close></div><div class="help-card" tabindex="-1"></div>';
    chrome.appendChild(helpEl);
    const helpCard = helpEl.querySelector('.help-card');
    const GROUPS = ['Navigation', 'Affichage', 'Présentation', 'Divers'];
    function buildHelp() {
      const list = engine.keys.list().filter(r => r.combos.length && r.label);
      const by = {};
      list.forEach(r => { (by[r.group] = by[r.group] || []).push(r); });
      const names = GROUPS.filter(g => by[g]).concat(Object.keys(by).filter(g => GROUPS.indexOf(g) < 0).sort());
      const kbds = r => r.combos.map(c => '<kbd>' + esc(engine.keys.pretty(c)) + '</kbd>').join('');
      helpCard.innerHTML =
        '<header class="help-head"><span class="help-ic">' + icon('keyboard') + '</span><h2 id="help-title">Raccourcis clavier</h2>' +
        '<button type="button" class="help-x" data-close aria-label="Fermer l’aide">' + icon('close') + '</button></header>' +
        '<div class="help-cols">' + names.map(g =>
          '<section class="help-group"><h3>' + esc(g) + '</h3><ul>' + by[g].map(r => '<li><span class="help-keys">' + kbds(r) + '</span><span class="help-lbl">' + esc(r.label) + '</span></li>').join('') + '</ul></section>').join('') +
          '<section class="help-group"><h3>Souris et doigt</h3><ul>' +
            '<li><span class="help-keys"><kbd>Clic</kbd></span><span class="help-lbl">Bord droit / gauche de la slide : suivant / précédent</span></li>' +
            '<li><span class="help-keys"><kbd>Balayage</kbd></span><span class="help-lbl">Écran tactile : suivant / précédent</span></li>' +
            '<li><span class="help-keys"><kbd>Molette</kbd></span><span class="help-lbl">Mode Défiler : avance dans le récit</span></li>' +
            '<li><span class="help-keys"><kbd>Rail</kbd></span><span class="help-lbl">Mode Défiler : clic sur un point = aller à la slide</span></li>' +
          '</ul></section>' +
        '</div>' +
        '<footer class="help-foot">Astuce : ajouter <code>?print</code> à l’adresse affiche toutes les slides pour « Enregistrer en PDF ».</footer>';
    }
    const help = ui.makeOverlay({ name: 'help', el: helpEl, focus: () => helpCard, onOpen: buildHelp });
    helpEl.addEventListener('click', e => { if (e.target.closest('[data-close]')) help.close(); });
    ui.register('help', help);

    /* ── 4.7 Laser (L) : pastille olive qui suit le pointeur ─────────────────────────────────────────────── */
    let laserEl = null, laserOn = false, lx = -100, ly = -100;
    function moveLaser(e) {
      lx = e.clientX; ly = e.clientY;
      if (laserEl) { laserEl.style.transform = 'translate3d(' + lx + 'px,' + ly + 'px,0)'; laserEl.classList.add('is-shown'); }
    }
    function setLaser(on) {
      laserOn = on;
      if (on && !laserEl) { laserEl = document.createElement('div'); laserEl.className = 'atay-ui ui-laser'; laserEl.setAttribute('aria-hidden', 'true'); laserEl.innerHTML = '<i></i>'; chrome.appendChild(laserEl); }
      html.classList.toggle('laser-on', on);
      html.classList.toggle('is-laser', on);                              // les slides s'en servent (ex. ne pas estomper un voile au survol)
      if (on) { window.addEventListener('pointermove', moveLaser, { passive: true }); document.documentElement.addEventListener('pointerleave', hideLaser); }
      else { window.removeEventListener('pointermove', moveLaser); document.documentElement.removeEventListener('pointerleave', hideLaser); if (laserEl) laserEl.classList.remove('is-shown'); }
      ui.toast(on ? 'Laser activé' : 'Laser désactivé', { icon: 'laser', ms: 1500 });
      ui.changed();
    }
    function hideLaser() { if (laserEl) laserEl.classList.remove('is-shown'); }
    ui.register('laser', { open: () => setLaser(true), close: () => setLaser(false), isOpen: () => laserOn });

    /* ── 4.8 Écran noir (B) ─────────────────────────────────────────────────────────────────────────────── */
    const blackEl = document.createElement('div');
    blackEl.className = 'atay-ui ui-blackout'; blackEl.hidden = true;
    blackEl.setAttribute('role', 'dialog'); blackEl.setAttribute('aria-label', 'Écran noir : appuyez sur une touche pour revenir'); blackEl.tabIndex = -1;
    blackEl.innerHTML = '<span class="blackout-hint">Appuyez sur une touche ou cliquez pour revenir</span>';
    chrome.appendChild(blackEl);
    let blackTimer = 0, blackPrevFocus = null;
    function setBlackout(on) {
      if (on === ui.blackoutOn) return;
      ui.blackoutOn = on;
      clearTimeout(blackTimer);
      if (on) {
        blackPrevFocus = document.activeElement;
        blackEl.hidden = false; html.classList.add('ov-blackout'); engine.lockNav('blackout'); void blackEl.offsetWidth; blackEl.classList.add('is-open'); blackEl.focus({ preventScroll: true });
        document.addEventListener('keydown', blackKey, true);
        engine.announce('Écran noir. Appuyez sur une touche pour revenir.');
      } else {
        blackEl.classList.remove('is-open'); html.classList.remove('ov-blackout'); engine.unlockNav('blackout');
        document.removeEventListener('keydown', blackKey, true);
        const ms = fadeMs(); if (ms) blackTimer = setTimeout(() => { if (!ui.blackoutOn) blackEl.hidden = true; }, ms); else blackEl.hidden = true;
        const pf = blackPrevFocus; blackPrevFocus = null;
        if (pf && pf.focus && document.contains(pf)) { try { pf.focus({ preventScroll: true }); } catch (e) { /* ignoré */ } }
        engine.announce('Écran noir fermé.');
      }
      ui.changed();
    }
    /** N'importe quelle touche quitte l'écran noir (sauf modificateurs seuls) ; elle ne déclenche rien d'autre. */
    function blackKey(e) {
      if (/^(Shift|Control|Alt|Meta|CapsLock|AltGraph)$/.test(e.key)) return;
      e.preventDefault(); e.stopPropagation();
      setBlackout(false);
    }
    blackEl.addEventListener('click', () => setBlackout(false));
    ui.register('blackout', { open: () => setBlackout(true), close: () => setBlackout(false), isOpen: () => ui.blackoutOn });

    /* ── 4.9 Raccourcis ────────────────────────────────────────────────────────────────────────────────── */
    engine.keys.bind(['h', '?'], () => ui.toggle('help'), { label: 'Aide : liste des raccourcis', group: 'Affichage' });
    engine.keys.bind('l', () => ui.toggle('laser'), { label: 'Laser (pastille qui suit la souris)', group: 'Présentation' });
    engine.keys.bind('b', () => { if (ui.blackoutOn) setBlackout(false); else setBlackout(true); }, { label: 'Écran noir', group: 'Présentation' });
    /** Échap : ferme le panneau du dessus (écran noir, aide, vue d'ensemble) ; sinon ouvre la vue d'ensemble. */
    engine.keys.bind('Escape', () => {
      if (ui.blackoutOn) return setBlackout(false);
      if (ui.isOpen('help')) return help.close();
      if (ui.isOpen('overview')) return ui.close('overview');
      ui.open('overview');
    }, { label: 'Fermer le panneau ouvert (sinon : vue d’ensemble)', group: 'Navigation' });

    refreshFs();
    refresh();
    ui.state = function () {
      return {
        visible: ui.visible, idle: html.classList.contains('hud-idle'), overview: ui.isOpen('overview'), notes: ui.isOpen('notes'), help: ui.isOpen('help'),
        laser: laserOn, blackout: ui.blackoutOn, locked: engine.navLocked
      };
    };
  });
})();
