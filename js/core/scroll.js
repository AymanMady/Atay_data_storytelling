/* ATAY — scroll.js : mode DÉFILER (scrollytelling), touche M ou bouton « Défiler » du HUD. Équivalent des `scrolly` du cours.
   Principe : la scène reste FIXE (#viewport est en position: fixed) ; #scroller est un espaceur dont la hauteur donne la longueur du récit :
   (nombre d'arrêts − 1) × 70 % de la hauteur de fenêtre + la fenêtre elle-même, où « arrêt » = une slide × chacune de ses étapes
   (≈ Σ(1 + étapes) × 70 vh). Le défilement natif (molette, doigt, barre d'espace…) fait avancer l'arrêt courant par SEUILS (hystérésis 0,08) en
   appelant engine.go(id, étape, {source:'scroll'}) : les transitions et animations du moteur jouent comme au clavier.
   Quand le défilement s'arrête (140 ms), la page « s'aimante » doucement sur l'arrêt le plus proche (snap).
   Sens inverse (clavier, HUD, vue d'ensemble, adresse, version) : le moteur change d'état, puis la page est replacée INSTANTANÉMENT sur
   l'arrêt courant — sans événement de retour : scroll → état et état → scroll sont idempotents (à l'arrêt exact, round(scrollTop / unité) = arrêt),
   donc aucune boucle de rétroaction. Les navigations verrouillées (question « À votre avis ? », vue d'ensemble, aide…) ignorent le défilement
   et la page est replacée à la fin. Passer de Présenter à Défiler (et inversement) conserve la position : l'état du moteur est l'unique source de vérité.
   Rail de points à droite (un point par slide, groupés par verre, point courant = pastille qui se remplit selon l'étape) : clic = aller à la slide.
   API : ATAY.ui.scroll {active(), stop(), unit(), goStop(k), sync()}. */
(function () {
  'use strict';
  const A = (window.ATAY = window.ATAY || {});
  const kit = A.kit, anim = A.anim;
  const ui = (A.ui = A.ui || {});
  const esc = kit.esc;
  const UNIT = 0.7;          // hauteur d'un arrêt (part de la hauteur de fenêtre)
  const HYST = 0.08;         // hystérésis des seuils (part d'un arrêt)
  const IDLE = 140;          // ms sans défilement avant l'aimantation
  const reduced = () => !!(anim && anim.reduced && anim.reduced());

  // Le navigateur ne doit pas restaurer lui-même la position de défilement au rechargement : l'adresse (#/id/étape) fait foi.
  try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) { /* ignoré */ }

  A.engine && A.engine.use('scroll', function (engine, dom) {
    if (engine.config.embed || engine.config.print) return;
    const html = document.documentElement;
    const space = dom.scroller;
    if (!space) { console.warn('[ATAY] scroll.js : #scroller introuvable, mode Défiler désactivé.'); return; }
    const root = () => document.scrollingElement || html;

    let active = false, unit = 0, vh = 0, busy = false, idleTimer = 0, raf = 0;

    /* ── Rail de points ─────────────────────────────────────────────────────────────────────────────────── */
    const rail = document.createElement('nav');
    rail.className = 'atay-ui ui-rail'; rail.setAttribute('aria-label', 'Plan de la présentation (mode Défiler)');
    rail.hidden = true;
    const hint = document.createElement('div');
    hint.className = 'atay-ui ui-scroll-hint'; hint.setAttribute('aria-hidden', 'true'); hint.hidden = true;
    hint.innerHTML = '<span>Faites défiler</span><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 9.5 12 16l6.5-6.5"/></svg>';
    dom.chrome.appendChild(rail); dom.chrome.appendChild(hint);
    let dots = [];
    function buildRail() {
      const t = ui.timeline();
      let last = null;
      rail.innerHTML = '<div class="ui-rail-list">' + t.flow.map((f, i) => {
        const sec = f.section !== last && i > 0; last = f.section;
        const lab = f.rank + ' · ' + (f.short || f.title);
        return '<button type="button" class="ui-rail-dot' + (f.kind === 'divider' ? ' is-divider' : '') + (sec ? ' is-sec' : '') + '" data-i="' + i + '" tabindex="-1" data-label="' + esc(lab) + '" aria-label="Slide ' + f.rank + ' sur ' + t.flow.length + ' : ' + esc(f.title) + '"><i></i></button>';
      }).join('') + '</div>';
      dots = Array.from(rail.querySelectorAll('.ui-rail-dot'));
      updateRail();
    }
    function updateRail() {
      const s = engine.state();
      dots.forEach((d, i) => {
        d.classList.toggle('is-past', i < s.index);
        const on = i === s.index;
        d.classList.toggle('is-current', on);
        d.tabIndex = on ? 0 : -1;
        if (on) { d.setAttribute('aria-current', 'step'); d.style.setProperty('--sp', s.steps ? (s.step / s.steps).toFixed(3) : '1'); d.dataset.steps = String(s.steps); } else { d.removeAttribute('aria-current'); d.style.removeProperty('--sp'); }
      });
      hint.classList.toggle('is-off', ui.currentStop() > 0 || root().scrollTop > 4);
    }
    rail.addEventListener('click', e => {
      const b = e.target.closest('.ui-rail-dot');
      if (!b) return;
      const t = ui.timeline(), i = parseInt(b.dataset.i, 10);
      goStop(t.first[i], { quiz: false });
      if (e.detail > 0) b.blur();
    });

    /* ── Mesures et correspondance arrêt ↔ position ─────────────────────────────────────────────────────── */
    /** Hauteur de l'espaceur : fenêtre + (arrêts − 1) × unité. Recalculée au redimensionnement et au changement de version. */
    function measure() {
      const t = ui.timeline();
      vh = window.innerHeight || html.clientHeight;
      unit = Math.max(160, vh * UNIT);
      space.style.height = Math.round(vh + Math.max(0, t.total - 1) * unit) + 'px';
    }
    const total = () => ui.timeline().total;
    const clampStop = k => Math.max(0, Math.min(total() - 1, k));
    const pos = () => root().scrollTop / unit;                    // position en « arrêts » (flottant)
    function setScroll(y) { const r = root(); if (Math.abs(r.scrollTop - y) > 0.5) r.scrollTop = y; }

    /** Replace la page sur l'arrêt courant du moteur (instantané). `drift` : ne corrige que si la page s'en est éloignée de plus d'un demi-arrêt. */
    function sync(drift) {
      if (!active) return;
      const s = engine.state();
      if (s.index < 0) return;
      const k = ui.currentStop();
      if (drift && Math.abs(pos() - k) <= 0.5 + HYST) return;
      setScroll(Math.round(k * unit));
    }

    /* ── Défilement → état ───────────────────────────────────────────────────────────────────────────────── */
    /** Va à l'arrêt k (slide + étape) : transition du moteur pour un déplacement d'une slide, instantané au-delà. */
    function goStop(k, o) {
      o = o || {};
      const t = ui.timeline(); k = clampStop(k);
      const st = t.list[k], s = engine.state();
      if (!st || s.index < 0) return Promise.resolve(false);
      if (st.index === s.index && st.step === s.step) { sync(); return Promise.resolve(true); }
      const near = Math.abs(st.index - s.index) <= 1;
      const quiz = o.quiz === false || !near ? false : undefined;
      busy = true;
      setScroll(Math.round(k * unit));                           // la page rejoint l'arrêt tout de suite (pas d'aller-retour)
      const p = engine.go(st.id, st.step, { source: 'scroll', animate: near, quiz });
      const asked = engine.state().locked;                       // une question « À votre avis ? » est posée avant l'entrée
      return p.then(ok => ok, () => false).then(ok => {
        busy = false;
        if (asked) sync(); else apply();
        arm();
        return ok;
      });
    }
    /** Seuils : on ne change d'arrêt qu'au-delà d'un demi-arrêt (+ hystérésis) de l'arrêt courant. */
    function apply() {
      raf = 0;
      if (!active || busy) return;
      const s = engine.state();
      if (s.index < 0 || s.locked) return;
      const cur = ui.currentStop(), f = pos();
      if (Math.abs(f - cur) <= 0.5 + HYST) return;
      goStop(Math.round(f));
    }
    /** Aimantation douce quand le défilement s'arrête. */
    function snap() {
      idleTimer = 0;
      if (!active || busy) return;
      const s = engine.state();
      if (s.index < 0 || s.locked) return;
      const k = clampStop(Math.round(pos()));
      if (k !== ui.currentStop()) { goStop(k); return; }       // goStop replace la page lui-même
      const y = Math.round(k * unit);
      if (Math.abs(root().scrollTop - y) > 2) { try { window.scrollTo({ top: y, behavior: reduced() ? 'auto' : 'smooth' }); } catch (e) { setScroll(y); } }
    }
    function arm() { clearTimeout(idleTimer); idleTimer = setTimeout(snap, IDLE); }
    function onScroll() {
      if (!active) return;
      if (!raf) raf = requestAnimationFrame(apply);
      arm();
      hint.classList.add('is-off');
    }

    /* ── Entrée / sortie du mode ─────────────────────────────────────────────────────────────────────────── */
    function enter() {
      if (active) return;
      active = true; busy = false;
      measure(); buildRail();
      rail.hidden = false; hint.hidden = false;
      window.addEventListener('scroll', onScroll, { passive: true });
      sync();
    }
    function leave() {
      if (!active) return;
      active = false; busy = false;
      clearTimeout(idleTimer); cancelAnimationFrame(raf); raf = 0;
      window.removeEventListener('scroll', onScroll);
      rail.hidden = true; hint.hidden = true;
      space.style.height = '';
      root().scrollTop = 0;
    }

    engine.on('modechange', e => { if (e.mode === 'scroll') enter(); else leave(); });
    engine.on('slidechange', e => { if (!active) return; updateRail(); sync(e.source === 'scroll'); });
    engine.on('stepchange', e => { if (!active) return; updateRail(); sync(e.source === 'scroll'); });
    engine.on('versionchange', () => { if (!active) return; measure(); buildRail(); sync(); });
    engine.on('navlock', e => { if (active && !e.locked) sync(true); });
    engine.on('resize', () => { if (active && (window.innerHeight || html.clientHeight) !== vh) { measure(); sync(); } });
    engine.on('ready', () => { if (active) { updateRail(); sync(); } });

    ui.scroll = {
      active: () => active, unit: () => unit, stop: () => ui.currentStop(), pos, goStop, sync: () => sync(), busy: () => busy
    };
    if (engine.mode === 'scroll') enter();
  });
})();
