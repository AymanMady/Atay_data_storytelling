/* ATAY — transitions.js : transitions entre slides (ARCHITECTURE §6.4).
   fade (fondu + léger zoom) · slide (poussée horizontale) · zoom · wipe (panneaux olive / vert profond qui balaient l'écran) ·
   pour (vague de thé qui monte puis se retire, pour les slides « verre ») · none. Le retour arrière joue la transition inverse.
   Tout passe par la Web Animations API (opacity / translate / scale) sur la ligne de temps du document, donc :
   annulable à tout moment, suivi par engine.settled(), mise en pause possible par les outils de QA.
   Le moteur appelle run(nom, {stage, from, to, dir}) et obtient { dur, enterAt, done, cancel } ; enterAt = moment (ms nominales)
   où la slide entrante doit lancer son entrée (au milieu d'un wipe/pour, presque tout de suite pour fade/slide/zoom). */
(function () {
  'use strict';
  const A = (window.ATAY = window.ATAY || {});
  const anim = A.anim;
  const EASE_OUT = 'cubic-bezier(.22,.8,.2,1)', EASE_IO = 'cubic-bezier(.65,0,.35,1)', EASE_IN = 'cubic-bezier(.5,0,.75,0)';
  const NS = 'http://www.w3.org/2000/svg';

  /** Durées nominales (ms) et instant d'entrée de la slide entrante. */
  const SPEC = {
    fade:  { dur: 700,  enterAt: 140 },
    slide: { dur: 900,  enterAt: 260 },
    zoom:  { dur: 800,  enterAt: 180 },
    wipe:  { dur: 1100, enterAt: 560 },
    pour:  { dur: 1500, enterAt: 760 },
    none:  { dur: 0,    enterAt: 0 }
  };

  /** Petit utilitaire : lance une animation et la mémorise pour le nettoyage. */
  function make(list) {
    return function (el, kf, o) {
      const a = el.animate(kf, Object.assign({ fill: 'both' }, o, { duration: Math.max(1, anim.ms(o.duration)), delay: anim.ms(o.delay || 0) }));
      list.push(a);
      return a;
    };
  }

  /* ── wipe : deux panneaux (vert profond devant, olive derrière) ─────────────── */
  function buildWipe(stage, dir, D, play, overlays) {
    const wrap = document.createElement('div');
    wrap.className = 'tr-wipe';
    wrap.setAttribute('aria-hidden', 'true');
    const deep = document.createElement('i'), olive = document.createElement('i');
    deep.className = 'tr-panel tr-deep'; olive.className = 'tr-panel tr-olive';
    wrap.appendChild(deep); wrap.appendChild(olive);          // olive au-dessus : il recouvre le vert profond à l'arrêt
    stage.appendChild(wrap); overlays.push(wrap);
    const move = (el, delay, dur) => {
      const s = -105 * dir, e = 105 * dir;
      return play(el, [
        { translate: s + '% 0', offset: 0, easing: 'cubic-bezier(.7,0,.3,1)' },
        { translate: '0% 0', offset: .46 },
        { translate: '0% 0', offset: .54, easing: 'cubic-bezier(.7,0,.3,1)' },
        { translate: e + '% 0', offset: 1 }
      ], { duration: dur, delay });
    };
    move(deep, 0, D);                    // le vert profond ouvre la marche et ferme la sortie
    move(olive, 90, D - 180);            // l'olive le suit à l'entrée et part le premier
  }

  /* ── pour : la vague de thé ─────────────────────────────────────────────────── */
  function buildPour(stage, dir, D, play, overlays) {
    const H = 1500;
    const wrap = document.createElement('div');
    wrap.className = 'tr-pour';
    wrap.setAttribute('aria-hidden', 'true');
    // Vague : tracé sinusoïdal sur 2 périodes de 1920 px (dérive horizontale en boucle), mousse crème + thé ambré.
    const wavePath = (amp, phase) => {
      let d = 'M0 ' + (amp + 10);
      const seg = 240;
      for (let x = 0; x < 3840; x += seg) {
        const up = ((x / seg) + phase) % 2 === 0;
        d += ' C' + (x + seg * 0.35) + ' ' + (up ? -amp * 0.2 : amp * 2.2) + ' ' + (x + seg * 0.65) + ' ' + (up ? amp * 2.2 : -amp * 0.2) + ' ' + (x + seg) + ' ' + (amp + 10);
      }
      return d + ' L3840 ' + H + ' L0 ' + H + ' Z';
    };
    const mk = (cls, fill, amp, phase) => {
      const s = document.createElementNS(NS, 'svg');
      s.setAttribute('class', 'tr-wave ' + cls); s.setAttribute('viewBox', '0 0 3840 ' + H); s.setAttribute('width', '3840'); s.setAttribute('height', String(H));
      const p = document.createElementNS(NS, 'path'); p.setAttribute('d', wavePath(amp, phase)); p.setAttribute('fill', fill); s.appendChild(p);
      return s;
    };
    const defsSvg = document.createElementNS(NS, 'svg');
    defsSvg.setAttribute('width', '0'); defsSvg.setAttribute('height', '0');
    defsSvg.innerHTML = '<defs><linearGradient id="tr-tea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B9782D"/><stop offset=".35" stop-color="#8A4A16"/><stop offset="1" stop-color="#5A2A0C"/></linearGradient></defs>';
    const foam = mk('tr-foam', '#F4F2E8', 46, 1), amber = mk('tr-amber', 'url(#tr-tea)', 54, 0), tea = mk('tr-tea-top', '#B9782D', 40, 1);
    wrap.appendChild(defsSvg); wrap.appendChild(foam); wrap.appendChild(tea); wrap.appendChild(amber);
    stage.appendChild(wrap); overlays.push(wrap);
    const ys = dir > 0 ? [1080, -300] : [-H, -120];             // vers l'avant : monte depuis le bas ; en arrière : coule depuis le haut
    wrap.style.rotate = dir > 0 ? '0deg' : '180deg';
    play(wrap, [
      { translate: '0 ' + ys[0] + 'px', offset: 0, easing: 'cubic-bezier(.4,.1,.25,1)' },
      { translate: '0 ' + ys[1] + 'px', offset: .46 },
      { translate: '0 ' + ys[1] + 'px', offset: .54, easing: 'cubic-bezier(.55,0,.35,1)' },
      { translate: '0 ' + ys[0] + 'px', offset: 1 }
    ], { duration: D });
    // la mousse, le thé clair et le thé foncé dérivent à des vitesses différentes (effet de profondeur)
    [[foam, 1900, 1], [tea, 2500, -1], [amber, 3100, 1]].forEach(function (x) {
      play(x[0], [{ translate: '0 0' }, { translate: (-1920 * x[2]) + 'px 0' }], { duration: x[1], iterations: Infinity, easing: 'linear', fill: 'none' });
    });
  }

  /** Lance la transition `name` ; voir l'en-tête. @param {string} name @param {{stage:Element, from:Element|null, to:Element, dir?:1|-1}} c
      @returns {{dur:number, enterAt:number, done:Promise<void>, cancel():void}} (dur et enterAt en ms nominales)
      Exemple : const t = ATAY.transitions.run('wipe', {stage, from: a, to: b, dir: 1}); t.done.then(…) */
  function run(name, c) {
    const spec = SPEC[name] || SPEC.fade;
    const dir = c.dir < 0 ? -1 : 1;
    const from = c.from, to = c.to;
    const D = spec.dur;
    const list = [], overlays = [];
    const play = make(list);
    let over = false, resolveDone;
    const done = new Promise(r => { resolveDone = r; });

    function cleanup() {
      list.forEach(a => { try { a.cancel(); } catch (e) { /* ignoré */ } });
      overlays.forEach(o => o.remove());
      list.length = 0; overlays.length = 0;
      if (to) { to.style.zIndex = ''; to.style.boxShadow = ''; }
      if (from) { from.style.zIndex = ''; }
    }
    function finish() { if (over) return; over = true; cleanup(); resolveDone(); }

    if (!anim.reduced() && D > 0 && (typeof Element.prototype.animate === 'function')) {
      if (to) to.style.zIndex = '2';
      if (from) from.style.zIndex = '1';
      if (name === 'fade') {
        if (to) play(to, [{ opacity: 0, scale: dir > 0 ? '.985' : '1.015' }, { opacity: 1, scale: '1' }], { duration: D, easing: EASE_OUT });
        if (from) play(from, [{ opacity: 1, scale: '1' }, { opacity: 0, scale: dir > 0 ? '1.03' : '.97' }], { duration: D * 0.85, easing: EASE_IO });
      } else if (name === 'slide') {
        if (to) { to.style.boxShadow = (dir > 0 ? '-40px' : '40px') + ' 0 80px rgba(0,0,0,.22)'; play(to, [{ translate: (100 * dir) + '% 0' }, { translate: '0% 0' }], { duration: D, easing: 'cubic-bezier(.65,0,.2,1)' }); }
        if (from) play(from, [{ translate: '0% 0', opacity: 1 }, { translate: (-30 * dir) + '% 0', opacity: .45 }], { duration: D, easing: 'cubic-bezier(.65,0,.2,1)' });
      } else if (name === 'zoom') {
        if (to) play(to, [{ opacity: 0, scale: dir > 0 ? '.8' : '1.22' }, { opacity: 1, scale: '1' }], { duration: D, easing: EASE_OUT });
        if (from) play(from, [{ opacity: 1, scale: '1' }, { opacity: 0, scale: dir > 0 ? '1.25' : '.8' }], { duration: D * 0.85, easing: EASE_IN });
      } else if (name === 'wipe' || name === 'pour') {
        // L'entrante reste invisible jusqu'au milieu (panneau / vague plein écran), puis prend la place de la sortante.
        const swap = (el, visibleAfter) => play(el, [
          { opacity: visibleAfter ? 0 : 1, offset: 0 }, { opacity: visibleAfter ? 0 : 1, offset: .5 },
          { opacity: visibleAfter ? 1 : 0, offset: .5 }, { opacity: visibleAfter ? 1 : 0, offset: 1 }
        ], { duration: D, easing: 'linear' });
        if (to) swap(to, true);
        if (from) swap(from, false);
        (name === 'wipe' ? buildWipe : buildPour)(c.stage, dir, D, play, overlays);
      }
      if (!list.length) finish();
      else {
        const ends = list.filter(a => a.effect && a.effect.getComputedTiming().iterations !== Infinity);
        Promise.all(ends.map(a => a.finished.catch(() => null))).then(finish);
      }
    } else {
      finish();
    }
    return { dur: D, enterAt: spec.enterAt, done, cancel: finish };
  }

  A.transitions = { run, SPEC, names: Object.keys(SPEC) };
})();
