/* ATAY — code partagé par les slides « miroir » et « budgets » (graphiques à étapes animés en D3).
 *
 * Quatre briques, exposées dans window.ATAY.mb :
 *   move(sel, props, opts)     va vers un état cible (attributs / styles / texte) avec une transition D3, ou directement
 *                              (animate:false, mouvement réduit, ?test). Toujours annulable : interrupt() au début de chaque appel.
 *   layer(apply)               « couche » d'état : n'appelle apply(on, animate, opts) que si l'état AFFICHÉ change
 *                              (même rôle que show() dans l'exemple tools/dev/demo-slides.js ; force() réécrit l'état).
 *   columns(opts)              interaction par colonne d'année : survol (info-bulle), focus clavier (← →), clic = verrouille.
 *   isolate(buttons, svg, ..)  légende cliquable : un clic isole une série (les autres s'estompent), un second clic revient.
 *
 * Aucune variable globale hors window.ATAY ; aucun écouteur sur window / document (tout est posé sur les marques de la slide). */
(function () {
  'use strict';
  const A = (window.ATAY = window.ATAY || {});
  const anim = A.anim, kit = A.kit;

  /* ── 1. move : transition D3 vers un état cible, ou saut direct ─────────────────────────────────────────── */
  /** @param {d3.Selection} sel marques à déplacer
   *  @param {{attr?:Object, style?:Object}} props valeurs cibles (nombre/chaîne, ou fonction (d,i,nodes) → valeur)
   *  @param {{animate?:boolean, dur?:number, delay?:number|Function, ease?:string, count?:Function}} [o]
   *   animate : false → états finaux immédiats ; dur/delay : ms NOMINALES (divisées par ?speed via anim.ms) ;
   *   ease : out | inOut | spring | in | linear (courbes du moteur) ; count(d,i,node) → {from,to,fmt,end} : le texte compte de from à to
   *   puis s'arrête EXACTEMENT sur la chaîne `end` (jamais recalculée : « 10,6 » et non « 10,5 »). */
  function move(sel, props, o) {
    o = o || {};
    props = props || {};
    if (!sel || sel.empty()) return sel;
    sel.interrupt();                                          // annule tout mouvement en cours sur ces marques
    const animate = !!o.animate && !anim.reduced();
    const delay = o.delay || 0;
    const t = animate
      ? sel.transition().duration(anim.ms(o.dur === undefined ? 600 : o.dur))
        .delay((d, i, n) => anim.ms(typeof delay === 'function' ? delay(d, i, n) : delay)).ease(anim.jsEase(o.ease || 'out'))
      : sel;
    Object.keys(props.attr || {}).forEach(k => t.attr(k, props.attr[k]));
    Object.keys(props.style || {}).forEach(k => t.style(k, props.style[k]));
    if (o.count) {
      if (animate) {
        t.tween('count', function (d, i, n) {
          const c = o.count(d, i, n), node = this;
          return k => { node.textContent = k >= 1 ? c.end : c.fmt(c.from + (c.to - c.from) * k); };
        });
      } else {
        sel.each(function (d, i, n) { this.textContent = o.count(d, i, n).end; });
      }
    }
    return t;
  }

  /* ── 2. layer : une couche d'état (visible / cachée) ────────────────────────────────────────────────────── */
  /** apply(on, animate, opts) est appelée seulement si `on` change (set) ou toujours (force). */
  function layer(apply) {
    let on = false;
    return {
      set(next, animate, o) { next = !!next; if (next === on) return false; on = next; apply(on, animate, o || {}); return true; },
      force(next, animate, o) { on = !!next; apply(on, animate, o || {}); },
      get on() { return on; }
    };
  }

  /* ── 3. columns : survol / clavier / verrouillage par année ──────────────────────────────────────────────── */
  /** @param {{hits:d3.Selection, tip:Object, html:(year)=>string, label:(year,locked)=>string, paint:(active,state)=>void}} o
   *   hits  : un élément transparent par année (donnée liée = {year}) posé AU-DESSUS des marques ; il reçoit tabindex/role/aria-pressed ;
   *   tip   : ctx.tooltip ; html(year) : contenu de l'info-bulle (vide = pas d'info-bulle) ; label(year, locked) : aria-label ;
   *   paint(active, {hover, locked}) : à la slide d'appliquer les classes d'état (année active = survolée, sinon verrouillée).
   *  Clavier : ← / → changent d'année (aux extrémités la touche reste au moteur : étape précédente / suivante), Entrée / Espace
   *  verrouillent, Échap déverrouille. Une seule année est « tabulable » (tabindex itinérant). */
  function columns(o) {
    const hits = o.hits, tip = o.tip;
    const years = hits.data().map(d => d.year);
    const nodes = new Map();
    hits.each(function (d) { nodes.set(d.year, this); });
    let hover = null, locked = null, roving = years[0];
    const active = () => (hover !== null ? hover : locked);

    /** Redessine l'état ; `pt` = point de scène où ancrer l'info-bulle (sinon : centre de la colonne). */
    function paint(pt) {
      const a = active();
      hits.attr('aria-pressed', d => String(d.year === locked)).attr('tabindex', d => (d.year === roving ? 0 : -1))
        .attr('aria-label', d => o.label(d.year, d.year === locked));
      o.paint(a, { hover, locked });
      const html = a === null ? '' : o.html(a);
      if (!html) { tip.hide(); return; }
      const p = pt || kit.stageCenter(nodes.get(a));
      tip.show(html, p.x, p.y);
    }
    function toggleLock(year, pt) { locked = locked === year ? null : year; paint(pt); }

    hits
      .on('pointerenter.col', (e, d) => { hover = d.year; roving = d.year; paint(kit.stagePoint(e)); })
      .on('pointermove.col', e => { if (hover !== null && e.pointerType !== 'touch') { const p = kit.stagePoint(e); tip.move(p.x, p.y); } })
      .on('pointerleave.col', () => { hover = null; paint(); })
      .on('click.col', (e, d) => toggleLock(d.year, kit.stagePoint(e)))
      .on('focus.col', (e, d) => { if (hover === null || hover !== d.year) { hover = d.year; roving = d.year; paint(); } })
      .on('blur.col', (e, d) => { if (hover === d.year) { hover = null; paint(); } })
      .on('keydown.col', (e, d) => {
        const i = years.indexOf(d.year);
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleLock(d.year); return; }
        if (e.key === 'Escape') { if (locked !== null) { e.preventDefault(); locked = null; paint(); } else e.currentTarget.blur(); return; }
        let j = i;
        if (e.key === 'ArrowRight') j = i + 1; else if (e.key === 'ArrowLeft') j = i - 1;
        else if (e.key === 'Home') j = 0; else if (e.key === 'End') j = years.length - 1; else return;
        if (j < 0 || j >= years.length) return;                 // extrémité : la touche revient au moteur (étape précédente / suivante)
        e.preventDefault();                                     // sinon le moteur changerait d'étape
        roving = years[j];
        nodes.get(years[j]).focus();                            // focus.col repeint
      });
    paint();

    return {
      get active() { return active(); },
      get locked() { return locked; },
      get hover() { return hover; },
      /** Repeint (contenu de l'info-bulle ou classes dépendant de l'étape). */
      refresh() { paint(); },
      /** Retour à l'état de repos (entrée de slide) : ni survol, ni verrou. */
      reset() { hover = null; locked = null; roving = years[0]; paint(); },
      destroy() { hits.on('.col', null); tip.hide(); }
    };
  }

  /* ── 4. isolate : légende cliquable ──────────────────────────────────────────────────────────────────────── */
  /** @param {d3.Selection} buttons éléments (donnée liée = {id}) ; @param {d3.Selection} root élément qui reçoit data-iso="<id>"
   *  @param {{onChange?:(id)=>void}} [o]. Clic / Entrée / Espace : isole la série ; même geste : retour. */
  function isolate(buttons, root, o) {
    o = o || {};
    let cur = null;
    function set(id) {
      cur = id;
      root.attr('data-iso', id);
      buttons.attr('aria-pressed', d => String(d.id === id));
      if (o.onChange) o.onChange(id);
    }
    const toggle = d => set(cur === d.id ? null : d.id);
    buttons.attr('aria-pressed', 'false')
      .on('click.iso', (e, d) => toggle(d))
      .on('keydown.iso', (e, d) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(d); } });
    return { set, get current() { return cur; }, reset() { set(null); }, destroy() { buttons.on('.iso', null); } };
  }

  A.mb = { move, layer, columns, isolate };
})();
