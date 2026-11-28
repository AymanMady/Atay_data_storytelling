/* ATAY — notes.js : notes de l'orateur + minuteur (touche N ; minuteur : touche T).
   Panneau repliable, ancré à droite (ou en bas sur une fenêtre étroite / portrait) ; il RÉDUIT la zone de la scène (variables CSS
   --dock-r / --dock-b lues par #viewport) au lieu de la recouvrir : la slide reste entière et lisible pendant qu'on lit ses notes.
   Contenu : ATAY.notes[id] = { duree, a_dire, graphique, interpretation, transition, origine } (data/notes.js, généré depuis le script oral).
   Seuls les champs renseignés sont affichés (on n'invente rien). Taille du texte réglable (A− / A+, mémorisée).
   Minuteur : temps écoulé comparé au temps PRÉVU cumulé des slides de la version courante (durée des notes, à défaut celle de la slide) :
   « en avance / dans les temps / en retard ». Le minuteur continue de tourner quand le panneau est fermé (point orange sur le bouton du HUD).
   Le panneau ne verrouille pas la navigation : on avance au clavier pendant qu'on lit. API : ATAY.ui.timer {start, pause, toggle, reset, elapsed, running}. */
(function () {
  'use strict';
  const A = (window.ATAY = window.ATAY || {});
  const kit = A.kit, anim = A.anim;
  const ui = (A.ui = A.ui || {});
  const esc = kit.esc;
  const icon = n => (A.icons && A.icons[n]) || '';
  const html = document.documentElement;
  const reduced = () => !!(anim && anim.reduced && anim.reduced());

  /** Champs affichés, dans l'ordre de la narration. */
  const FIELDS = [
    { k: 'a_dire', t: 'À dire', cls: 'say' },
    { k: 'graphique', t: 'Graphique', cls: 'chart' },
    { k: 'interpretation', t: 'Interprétation', cls: 'read' },
    { k: 'transition', t: 'Transition', cls: 'next' }
  ];
  const ORIGINE = { script_oral: 'script oral', 'script_oral (coupé)': 'script oral (extrait)', slide: 'texte de la slide', neutre: 'note générique' };
  const SCALES = [0.85, 1, 1.15, 1.3, 1.5, 1.75, 2];
  const clock = s => kit.mmss(s);
  const dur = s => (s >= 60 ? Math.floor(s / 60) + ' min' + (s % 60 ? ' ' + (s % 60) + ' s' : '') : Math.round(s) + ' s');

  /* ══ Minuteur (indépendant du panneau : il continue quand celui-ci est fermé) ═════════════════════════════════ */
  const timer = { acc: 0, t0: 0, on: false, id: 0 };
  const elapsed = () => (timer.acc + (timer.on ? performance.now() - timer.t0 : 0)) / 1000;
  ui.timerRunning = () => timer.on;
  ui.timer = {
    elapsed, running: () => timer.on,
    start() { if (timer.on) return; timer.on = true; timer.t0 = performance.now(); timer.id = setInterval(() => ui.changed(), 250); ui.changed(); },
    pause() { if (!timer.on) return; timer.acc += performance.now() - timer.t0; timer.on = false; clearInterval(timer.id); ui.changed(); },
    toggle() { if (timer.on) ui.timer.pause(); else ui.timer.start(); },
    reset() { timer.acc = 0; timer.t0 = performance.now(); ui.changed(); }
  };

  A.engine && A.engine.use('notes', function (engine, dom) {
    if (engine.config.embed || engine.config.print) return;
    const chrome = dom.chrome;
    let scale = parseFloat(kit.store.get('notesScale', '1')) || 1;
    if (SCALES.indexOf(scale) < 0) scale = 1;

    const el = document.createElement('aside');
    el.className = 'atay-ui ui-notes';
    el.setAttribute('role', 'complementary'); el.setAttribute('aria-label', 'Notes de l’orateur et minuteur');
    el.innerHTML =
      '<header class="nt-head">' +
        '<span class="nt-ic" aria-hidden="true">' + icon('notes') + '</span>' +
        '<div class="nt-who"><small>Notes de l’orateur</small><b class="nt-pos"></b></div>' +
        '<div class="nt-fs" role="group" aria-label="Taille du texte">' +
          '<button type="button" class="nt-btn" data-fs="-1" aria-label="Réduire le texte" data-tip="Texte plus petit"><span>A</span><small>−</small></button>' +
          '<button type="button" class="nt-btn" data-fs="1" aria-label="Agrandir le texte" data-tip="Texte plus grand"><span>A</span><small>+</small></button>' +
        '</div>' +
        '<button type="button" class="nt-btn nt-x" data-close aria-label="Fermer les notes" data-tip="Fermer (N)">' + icon('close') + '</button>' +
      '</header>' +
      '<section class="nt-timer" aria-label="Minuteur">' +
        '<div class="nt-clock"><b class="nt-el" role="timer" aria-live="off">0:00</b><span class="nt-of">sur <span class="nt-total">0:00</span> prévues</span></div>' +
        '<div class="nt-bar" aria-hidden="true"><i class="nt-fill"></i><i class="nt-win"></i></div>' +
        '<p class="nt-status" aria-live="polite"></p>' +
        '<div class="nt-ctl">' +
          '<button type="button" class="nt-go" data-timer="toggle"><span class="nt-go-ic">' + icon('play') + '</span><span class="nt-go-t">Démarrer</span><kbd>T</kbd></button>' +
          '<button type="button" class="nt-btn nt-reset" data-timer="reset" aria-label="Réinitialiser le minuteur" data-tip="Remettre à zéro">' + icon('refresh') + '</button>' +
        '</div>' +
      '</section>' +
      '<div class="nt-body" tabindex="0" role="region" aria-label="Texte de la slide"></div>' +
      '<footer class="nt-foot"></footer>';
    chrome.appendChild(el);
    const q = s => el.querySelector(s);
    const body = q('.nt-body'), posEl = q('.nt-pos'), foot = q('.nt-foot');
    const clockEl = q('.nt-el'), totalEl = q('.nt-total'), statusEl = q('.nt-status');
    const fillEl = q('.nt-fill'), winEl = q('.nt-win');
    const goBtn = q('.nt-go'), goT = q('.nt-go-t'), goIc = q('.nt-go-ic');
    el.style.setProperty('--nt-scale', String(scale));

    /* ── Temps prévu cumulé de la version courante ───────────────────────────────────────────────────────── */
    let plan = null, planKey = '';
    function planned() {
      const flow = engine.flow(), key = engine.version + ':' + flow.length;
      if (plan && planKey === key) return plan;
      let acc = 0;
      const per = flow.map(f => { const n = A.notes && A.notes[f.id]; const d = (n && n.duree) || f.duration || 0; const start = acc; acc += d; return { d, start, end: acc }; });
      plan = { per, total: acc }; planKey = key;
      return plan;
    }

    /* ── Contenu : notes de la slide courante ───────────────────────────────────────────────────────────── */
    let shownId = null;
    function para(text) { return String(text).split(/\n+/).filter(Boolean).map((p, i, a) => '<p' + (a.length > 1 && i === 0 ? ' class="nt-lead"' : '') + '>' + esc(p) + '</p>').join(''); }
    function renderNotes(force) {
      const s = engine.state();
      if (s.index < 0) return;
      const flow = engine.flow(), f = flow[s.index], n = (A.notes && A.notes[s.id]) || null, p = planned().per[s.index] || { d: 0 };
      posEl.textContent = 'Slide ' + s.rank + ' / ' + s.total;
      if (!force && shownId === s.id) { renderMeta(s, f, p); return; }
      shownId = s.id;
      const blocks = n ? FIELDS.filter(x => n[x.k] && String(n[x.k]).trim()).map((x, i) =>
        '<section class="nt-blk nt-' + x.cls + '" style="--i:' + i + '"><h3>' + esc(x.t) + '</h3>' + para(n[x.k]) + '</section>').join('') : '';
      body.innerHTML =
        '<h2 class="nt-title">' + esc(f ? f.title : s.title) + '</h2>' +
        '<p class="nt-meta"></p>' +
        (blocks || '<p class="nt-empty">Pas de notes pour cette slide.</p>');
      body.scrollTop = 0;
      body.classList.remove('is-swap'); void body.offsetWidth; body.classList.add('is-swap');
      renderMeta(s, f, p);
    }
    function renderMeta(s, f, p) {
      const m = q('.nt-meta');
      const sec = (A.sections || []).find(x => x.n === s.section);
      if (m) m.innerHTML = (sec && sec.label ? '<span class="nt-chip nt-sec">' + icon('cup') + esc(sec.label) + '</span>' : '') + (p.d ? '<span class="nt-chip">' + icon('clock') + dur(p.d) + ' prévues</span>' : '') +
        (s.steps ? '<span class="nt-chip">Étape ' + (s.step + 1) + ' sur ' + (s.steps + 1) + '</span>' : '');
      const n = A.notes && A.notes[s.id], nxt = engine.flow()[s.index + 1];
      foot.innerHTML = (nxt ? '<span class="nt-next">Ensuite <b>' + (s.rank + 1) + '. ' + esc(nxt.short || nxt.title) + '</b></span>' : '<span class="nt-next">Dernière slide</span>') +
        (n && n.origine && ORIGINE[n.origine] ? '<span class="nt-orig">Source : ' + esc(ORIGINE[n.origine]) + '</span>' : '');
    }

    /* ── Minuteur : affichage ────────────────────────────────────────────────────────────────────────────── */
    function renderTimer() {
      const s = engine.state(), pl = planned(), e = elapsed(), on = timer.on;
      if (s.index < 0) return;
      const cur = pl.per[s.index] || { start: 0, end: 0 };
      clockEl.textContent = clock(e);
      totalEl.textContent = clock(pl.total);
      const max = Math.max(pl.total, e, 1);
      fillEl.style.transform = 'scaleX(' + Math.min(1, e / max).toFixed(4) + ')';
      winEl.style.left = (cur.start / max * 100).toFixed(2) + '%'; winEl.style.width = (Math.max(0, cur.end - cur.start) / max * 100).toFixed(2) + '%';
      goT.textContent = on ? 'Pause' : (e > 0.5 ? 'Reprendre' : 'Démarrer');
      goIc.innerHTML = icon(on ? 'pause' : 'play');
      goBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      goBtn.classList.toggle('is-on', on);
      el.classList.toggle('is-running', on);
      let st = '', tone = 'idle';
      if (!on && e < 0.5) st = 'Minuteur à l’arrêt : démarrez-le au début de la présentation.';
      else if (e < cur.start - 2) { st = 'En avance de ' + clock(cur.start - e) + ' sur le temps prévu'; tone = 'early'; }
      else if (e > cur.end + 2) { st = 'En retard de ' + clock(e - cur.end) + ' sur le temps prévu'; tone = 'late'; }
      else { st = 'Dans les temps pour cette slide'; tone = 'ok'; }
      if (!on && e >= 0.5) st = 'En pause · ' + st.charAt(0).toLowerCase() + st.slice(1);
      statusEl.textContent = st; statusEl.dataset.tone = tone;
    }
    const refresh = () => { if (api.isOpen()) { renderNotes(); renderTimer(); } };

    /* ── Panneau (non modal, sans verrou de navigation) ─────────────────────────────────────────────────── */
    const api = ui.makeOverlay({
      name: 'notes', el, lock: false, modal: false,
      focus: () => null,
      onOpen() { renderNotes(true); renderTimer(); },
      onClose() { /* le minuteur continue */ }
    });
    ui.register('notes', api);
    if (!reduced()) html.classList.add('dock-anim');
    // La scène suit la taille de #viewport (réduite par le panneau) : on recalcule l'échelle à chaque image de la transition.
    if (window.ResizeObserver && dom.viewport) { const ro = new ResizeObserver(() => engine.resize()); ro.observe(dom.viewport); }

    el.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.hasAttribute('data-close')) api.close();
      else if (b.dataset.timer === 'toggle') ui.timer.toggle();
      else if (b.dataset.timer === 'reset') ui.timer.reset();
      else if (b.dataset.fs) {
        const k = SCALES.indexOf(scale) + parseInt(b.dataset.fs, 10);
        scale = SCALES[Math.max(0, Math.min(SCALES.length - 1, k))];
        el.style.setProperty('--nt-scale', String(scale)); kit.store.set('notesScale', scale);
        q('[data-fs="-1"]').disabled = scale <= SCALES[0]; q('[data-fs="1"]').disabled = scale >= SCALES[SCALES.length - 1];
      }
      if (e.detail > 0) b.blur();                    // clic souris : le clavier redevient celui de la présentation
    });
    q('[data-fs="-1"]').disabled = scale <= SCALES[0]; q('[data-fs="1"]').disabled = scale >= SCALES[SCALES.length - 1];

    ['slidechange', 'stepchange', 'versionchange', 'ready'].forEach(n => engine.on(n, () => { if (n === 'versionchange') { plan = null; } refresh(); }));
    ui.onChange(() => { if (api.isOpen()) renderTimer(); });

    engine.keys.bind('n', () => ui.toggle('notes'), { label: 'Notes de l’orateur', group: 'Présentation' });
    engine.keys.bind('t', () => { ui.timer.toggle(); ui.toast(timer.on ? 'Minuteur lancé' : 'Minuteur en pause', { icon: timer.on ? 'play' : 'pause', ms: 1400 }); }, { label: 'Minuteur : démarrer / pause', group: 'Présentation' });
  });
})();
