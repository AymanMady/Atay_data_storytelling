/* ATAY — code partagé par les slides « prix-2020 » et « facture » (groupe prix-facture).
 *
 * Les deux slides animent leur graphique avec des « actes » : un acte est une progression p ∈ [0, 1] mise à jour image par image
 * (anim.tween, donc annulable, sensible à ?speed et au mouvement réduit). Une fonction apply(p) dessine l'état correspondant :
 * c'est ce qui rend les étapes IDEMPOTENTES (on peut sauter de n'importe quel état à n'importe quel autre) et RÉVERSIBLES
 * (le retour arrière rejoue la même chorégraphie à l'envers). Rien n'est mémorisé hors de p.
 *
 *   ATAY.prixFacture.makeReveal(apply)      → {p, goal, to(cible, animer, {dur, delay, ease}), reset(), cancel()}
 *   ATAY.prixFacture.timeline(items, total) → apply(p) pour makeReveal : chaque item {start, dur, run(q, ctx)} reçoit sa
 *                                             progression locale q ∈ [0, 1] ; ctx = {full, none} (p ≥ 1 : état naturel, p ≤ 0 : caché)
 *   ATAY.prixFacture.ease                   → fonctions d'adoucissement (out, inOut, back) pour les chorégraphies pilotées à la main
 *   ATAY.prixFacture.setText(sel, texte)    → change le texte d'une étiquette créée par charts.label (premier <tspan>)
 */
(function () {
  'use strict';
  const A = (window.ATAY = window.ATAY || {});
  const kit = A.kit, anim = A.anim;

  const ease = {
    out: t => 1 - Math.pow(1 - t, 3),
    inOut: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    back: t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }   // rebond léger
  };

  /** Fabrique un acte. apply(p) dessine l'état de progression p (0 = caché, 1 = état naturel/final). */
  function makeReveal(apply) {
    let p = 0, goal = 0, tw = null;
    const stop = () => { if (tw) { tw.cancel(); tw = null; } };
    return {
      get p() { return p; },
      get goal() { return goal; },
      /** Arrête la progression en cours sans changer l'état dessiné (à la sortie de la slide). */
      cancel: stop,
      /** Revient à l'état caché, sans animation. */
      reset() { stop(); p = goal = 0; apply(0); },
      /** Mène la progression à `target` (0 ou 1). animate=false : tout de suite. o : {dur (ms, plein parcours), delay, ease}. */
      to(target, animate, o) {
        o = o || {};
        if (!animate) { stop(); p = goal = target; apply(p); return; }
        if (goal === target) return;                                           // déjà arrivé ou en route : ne pas relancer
        stop();
        const from = p; goal = target;
        const forward = target > from;
        const dur = Math.max(1, (o.dur || 1200) * Math.abs(target - from) * (forward ? 1 : 0.55));   // le retour arrière est plus vif
        const me = tw = anim.tween(k => { p = from + (target - from) * k; apply(p); }, dur, o.ease || 'linear', { delay: forward ? o.delay : 0 });
        me.done.then(() => { if (tw === me) tw = null; });
      }
    };
  }

  /** Transforme une liste d'éléments de chorégraphie en fonction apply(p) : t = p × total (ms) ; chaque item reçoit q = (t − start) / dur. */
  function timeline(items, total) {
    return function (p) {
      const t = p * total, state = { full: p >= 1, none: p <= 0 };
      items.forEach(it => it.run(kit.clamp((t - it.start) / (it.dur || 1), 0, 1), state, t));
    };
  }

  /** Change le texte d'une étiquette créée par charts.label (le premier <tspan>), sans toucher à sa mise en forme. */
  function setText(sel, text) { const n = sel.node ? sel.node() : sel; const s = n.querySelector('tspan'); (s || n).textContent = text; }

  A.prixFacture = { makeReveal, timeline, ease, setText };
})();
