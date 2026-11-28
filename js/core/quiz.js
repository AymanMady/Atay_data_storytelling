/* ATAY — quiz.js : carte « À votre avis ? » (ARCHITECTURE §9).
   Une slide peut déclarer predict: { prompt, options:[{t, ok, why}], after }. Quand les questions sont activées (touche Q, ?quiz=1,
   bouton du HUD), le moteur appelle ATAY.quiz.ask(predict) AVANT l'entrée de la slide et attend la fermeture de la carte.
   Parcours : choisir (clic ou A/B/C…) → « Vérifier » (Entrée) → retour. Juste : confettis de feuilles. Faux : explication propre au choix,
   on peut réessayer. « Voir la réponse » révèle la bonne option. Échap = passer. Le texte des champs est du HTML (déjà échappé). */
(function () {
  'use strict';
  const A = (window.ATAY = window.ATAY || {});
  const kit = A.kit, anim = A.anim;

  const KEYS = 'ABCDEFGH';
  let enabled = false;
  let current = null;        // question affichée : { close(result), … }
  const answered = {};       // id de slide → résultat (une seule question par slide et par session)
  let chromeRoot = null;

  const icon = name => (A.icons && A.icons[name]) || '';

  /** Initialisation : `host` est le conteneur d'interface (#chrome). */
  function init(host) { chromeRoot = host; }
  /** Les questions sont-elles activées ? */
  function isEnabled() { return enabled; }
  /** Active/désactive les questions (le moteur mémorise le choix). */
  function setEnabled(flag) { enabled = !!flag; if (A.engine && A.engine.emit) A.engine.emit('quiz', enabled); }
  /** Une carte est-elle ouverte ? */
  function isOpen() { return !!current; }
  /** Ferme la carte ouverte (équivaut à « Passer »). */
  function close() { if (current) current.close({ skipped: true }); }
  /** Oublie les réponses déjà données (tests, ?reset). */
  function forget() { Object.keys(answered).forEach(k => delete answered[k]); }
  /** Cette slide a-t-elle déjà été interrogée ? */
  function wasAsked(id) { return Object.prototype.hasOwnProperty.call(answered, id); }

  /** Affiche la carte et renvoie une Promise résolue à sa fermeture avec
      { correct, revealed, skipped, tries, choice } (choice = index de la dernière option choisie, -1 si aucune).
      @param {{prompt:string, options:{t:string, ok?:boolean, why?:string}[], after?:string}} predict
      @param {{id?:string}} [o] id de la slide (pour ne pas reposer la question)
      Exemple : ATAY.quiz.ask(def.predict, {id: def.id}).then(r => console.log(r.correct)) */
  function ask(predict, o) {
    o = o || {};
    if (!predict || !Array.isArray(predict.options) || !predict.options.length) return Promise.resolve({ skipped: true, correct: false, revealed: false, tries: 0, choice: -1 });
    if (current) current.close({ skipped: true });
    const host = chromeRoot || document.getElementById('chrome') || document.body;
    const right = Math.max(0, predict.options.findIndex(x => x && x.ok));
    const prevFocus = document.activeElement;

    const wrap = document.createElement('div');
    wrap.className = 'quiz';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-labelledby', 'quiz-prompt');
    wrap.innerHTML =
      '<div class="quiz-backdrop"></div>' +
      '<div class="quiz-card" tabindex="-1">' +
        '<div class="quiz-tag">' + icon('leaf') + '<span>À votre avis ?</span></div>' +
        '<h2 class="quiz-prompt" id="quiz-prompt">' + (predict.prompt || '') + '</h2>' +
        '<div class="quiz-options" role="radiogroup" aria-labelledby="quiz-prompt">' +
          predict.options.map((op, i) =>
            '<button type="button" class="quiz-option" role="radio" aria-checked="false" data-i="' + i + '">' +
              '<span class="quiz-key" aria-hidden="true">' + KEYS[i] + '</span><span class="quiz-text">' + op.t + '</span>' +
              '<span class="quiz-mark" aria-hidden="true"></span></button>').join('') +
        '</div>' +
        '<div class="quiz-feedback" role="status" aria-live="polite"></div>' +
        '<div class="quiz-actions">' +
          '<button type="button" class="qbtn qbtn-primary quiz-check" disabled>Vérifier<kbd>Entrée</kbd></button>' +
          '<button type="button" class="qbtn qbtn-ghost quiz-show">Voir la réponse</button>' +
          '<button type="button" class="qbtn qbtn-ghost quiz-skip">Passer<kbd>Échap</kbd></button>' +
        '</div>' +
      '</div>';
    host.appendChild(wrap);

    const card = wrap.querySelector('.quiz-card');
    const opts = Array.from(wrap.querySelectorAll('.quiz-option'));
    const bCheck = wrap.querySelector('.quiz-check'), bShow = wrap.querySelector('.quiz-show'), bSkip = wrap.querySelector('.quiz-skip');
    const fb = wrap.querySelector('.quiz-feedback');
    let pick = -1, solved = false, revealed = false, tries = 0, closed = false, resolve;
    const promise = new Promise(r => { resolve = r; });

    function select(i) {
      if (solved || i < 0 || i >= opts.length) return;
      pick = i;
      opts.forEach((b, k) => { b.classList.toggle('is-selected', k === i); b.classList.remove('is-wrong'); b.setAttribute('aria-checked', k === i ? 'true' : 'false'); });
      bCheck.disabled = false;
      fb.innerHTML = ''; fb.className = 'quiz-feedback';
    }
    function feedback(kind, title, why) {
      const ic = kind === 'ok' ? icon('check') : kind === 'ko' ? icon('info') : icon('leaf');
      fb.className = 'quiz-feedback is-' + kind + ' is-shown';
      fb.innerHTML = '<span class="quiz-fb-ic">' + ic + '</span><div><strong>' + title + '</strong>' + (why ? '<p>' + why + '</p>' : '') +
        (solved && predict.after ? '<p class="quiz-after">' + predict.after + '</p>' : '') + '</div>';
    }
    function lock() {
      solved = true;
      bCheck.disabled = false; bCheck.innerHTML = 'Continuer<kbd>Entrée</kbd>'; bCheck.classList.add('is-continue');
      bShow.hidden = true; bSkip.hidden = true;
      opts.forEach(b => { b.disabled = true; });
      bCheck.focus({ preventScroll: true });
    }
    function verify() {
      if (solved) { finish({}); return; }
      if (pick < 0) return;
      tries++;
      const op = predict.options[pick];
      if (op.ok) {
        opts.forEach((b, k) => { b.classList.remove('is-selected'); if (k === right) b.classList.add('is-right'); });
        solved = true;
        feedback('ok', 'Exactement !', op.why || '');
        lock();
        if (!anim.reduced()) anim.confetti(card, { count: 46, x: card.offsetWidth / 2, y: card.offsetHeight * 0.3, spread: 70 });
      } else {
        const b = opts[pick];
        b.classList.remove('is-selected'); b.classList.add('is-wrong');
        bCheck.disabled = true;
        feedback('ko', 'Pas tout à fait.', op.why || 'Regardez encore : ce n’est pas la bonne valeur.');
      }
    }
    function reveal() {
      if (solved) return;
      revealed = true;
      opts.forEach((b, k) => { b.classList.remove('is-selected', 'is-wrong'); if (k === right) b.classList.add('is-right'); });
      solved = true;
      feedback('reveal', 'La réponse', (predict.options[right] && predict.options[right].why) || '');
      lock();
    }
    function finish(extra) {
      if (closed) return;
      closed = true;
      document.removeEventListener('keydown', onKey, true);
      const correct = !!(solved && !revealed && pick === right);
      const result = Object.assign({ correct, revealed, skipped: false, tries, choice: pick }, extra || {});
      if (o.id) answered[o.id] = result;
      wrap.classList.add('is-closing');
      current = null;
      const remove = () => { wrap.remove(); if (prevFocus && prevFocus.focus && document.contains(prevFocus)) { try { prevFocus.focus({ preventScroll: true }); } catch (e) { /* ignoré */ } } };
      if (anim.reduced()) remove(); else setTimeout(remove, 260);
      resolve(result);
    }
    function onKey(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key;
      if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); finish({ skipped: !solved }); return; }
      if (k === 'Enter') {
        if (e.target && e.target.matches && e.target.matches('.quiz-show, .quiz-skip')) return;   // le bouton ciblé gère l'activation
        e.preventDefault(); e.stopPropagation();
        if (solved) finish({}); else if (pick >= 0 && !bCheck.disabled) verify();
        return;
      }
      const idx = KEYS.indexOf(String(k).toUpperCase());
      if (k.length === 1 && idx >= 0 && idx < opts.length) { e.preventDefault(); e.stopPropagation(); select(idx); return; }
      if ((k === 'ArrowDown' || k === 'ArrowUp') && !solved) {
        e.preventDefault(); e.stopPropagation();
        select(kit.clamp(pick < 0 ? (k === 'ArrowDown' ? 0 : opts.length - 1) : pick + (k === 'ArrowDown' ? 1 : -1), 0, opts.length - 1));
        return;
      }
      if (k === 'Tab') {                                   // piège du focus dans la carte
        const f = Array.from(wrap.querySelectorAll('button:not([disabled]):not([hidden])'));
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        else if (!wrap.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
        return;
      }
      e.stopPropagation();                                 // le reste du clavier est réservé à la carte tant qu'elle est ouverte
    }
    opts.forEach((b, i) => b.addEventListener('click', () => select(i)));
    bCheck.addEventListener('click', verify);
    bShow.addEventListener('click', reveal);
    bSkip.addEventListener('click', () => finish({ skipped: true }));
    document.addEventListener('keydown', onKey, true);
    current = { close: finish, el: wrap };

    requestAnimationFrame(() => { wrap.classList.add('is-open'); });
    if (anim.reduced()) wrap.classList.add('is-open');
    card.focus({ preventScroll: true });
    return promise;
  }

  A.quiz = { init, isEnabled, setEnabled, isOpen, close, ask, forget, wasAsked, answered };
})();
