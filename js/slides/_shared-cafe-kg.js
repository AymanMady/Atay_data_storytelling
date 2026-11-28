/* ATAY — _shared-cafe-kg.js : outils communs aux slides « the-cafe » et « the-kg-hab » (groupe cafe-kg).
   Chargé AVANT les slides (js/slides/_shared-*.js). Tout vit dans window.ATAY.cafeKg.

   Le principe : un graphique à étapes est dessiné par des fonctions « paint(v) » PURES, où v ∈ [0, 1] est la progression d'une
   apparition (0 = caché, 1 = état final). `reveal()` pilote cette progression avec un tween annulable (ATAY.anim.tween) :
     • idempotent et sans mémoire : on demande un ÉTAT (0 ou 1), pas un événement ; l'animation part de la progression courante,
       donc un aller-retour d'étapes (même interrompu en cours de route) retombe toujours exactement sur le bon dessin ;
     • réversible : le retour joue la même chorégraphie à l'envers ;
     • respecte ctx.reduced (?test, ?anim=0, prefers-reduced-motion) : l'état demandé est appliqué tout de suite.
   Les dessins (barres qui poussent, compteurs, points qui voyagent…) sont ainsi décrits en une seule fois, sans animation à
   rejouer ni état caché à mémoriser. */
(function () {
  'use strict';
  const A = (window.ATAY = window.ATAY || {});

  const clamp01 = x => (x < 0 ? 0 : x > 1 ? 1 : x);

  /** Fraction (0 → 1) d'un segment [start, start + dur] à l'instant t : seg(t, 200, 600) vaut 0 avant 200 ms et 1 après 800 ms. */
  function seg(t, start, dur) { return clamp01((t - start) / dur); }

  /** Courbes du langage de mouvement ATAY (mêmes courbes que le CSS) : x ∈ [0, 1] → y (le ressort dépasse 1 un instant). */
  const E = {
    out: A.anim.jsEase('out'),          // entrées
    inOut: A.anim.jsEase('inOut'),      // déplacements
    spring: A.anim.jsEase('spring')     // rebond léger (étiquettes, pastilles)
  };

  /** Apparition réversible pilotée par une progression v ∈ [0, 1].
      @param {object} ctx  contexte de la slide (ctx.reduced)
      @param {(v:number)=>void} paint  dessine l'état correspondant à la progression v (PURE : ne dépend que de v)
      @param {number} dur  durée nominale (ms) de 0 → 1
      @param {{ease?:string, back?:number}} [o]  ease : courbe du tween (défaut 'linear' : les courbes sont dans paint) ;
             back : facteur de vitesse du retour (défaut 0,55 : on range plus vite qu'on ne présente)
      @returns {{p:number, set(on:boolean, animate:boolean, delay?:number):void, reset():void, final():void, finish():void, cancel():void}}
      set(on, animate, delay) : va à l'état « visible » (on = true) ou « caché » ; animate = false ou ctx.reduced → tout de suite.
      reset() : caché, sans animation. final() : visible, sans animation. finish() : termine l'animation en cours (état visé).
      cancel() : arrête sur place. Exemple : const bars = reveal(ctx, v => {…}, 1500); bars.set(true, true, 400); */
  function reveal(ctx, paint, dur, o) {
    o = o || {};
    const ease = o.ease || 'linear', back = o.back !== undefined ? o.back : 0.55;
    let p = 0, tw = null;
    function apply(v) { p = v; paint(v); }
    function stop(finish) {
      if (!tw) return;
      const t = tw; tw = null;
      if (finish) t.finish(); else t.cancel();
    }
    return {
      get p() { return p; },
      set(on, animate, delay) {
        const target = on ? 1 : 0;
        stop(false);
        if (!animate || ctx.reduced || p === target) { apply(target); return; }
        const from = p;
        const ms = dur * Math.abs(target - from) * (on ? 1 : back);
        tw = ctx.anim.tween(u => apply(u >= 1 ? target : from + (target - from) * u), ms, ease, { delay: delay || 0 });   // u = 1 → cible EXACTE (pas d'erreur d'arrondi)
      },
      reset() { stop(false); apply(0); },
      final() { stop(false); apply(1); },
      finish() { stop(true); },
      cancel() { stop(false); }
    };
  }

  /** Style commun d'un <text> de graphique (Work Sans, chiffres tabulaires) ; renvoie la sélection D3. */
  function text(sel, o) {
    return sel.attr('font-family', "'Work Sans', system-ui, sans-serif").attr('font-size', o.size).attr('font-weight', o.weight || 400)
      .attr('fill', o.color).attr('text-anchor', o.anchor || 'start').style('font-variant-numeric', 'tabular-nums');
  }

  A.cafeKg = { seg, E, reveal, text, clamp01 };
})();
