/* ATAY — _shared-lignes.js : code partagé des slides « courbe annotée » (the-importations, sucre-importations).
   Chargé avant les slides (build_index.py : _shared-*.js). Exposé sous ATAY.shared.lignes — aucune autre globale.

   Idée directrice : un graphique à courbe = UNE fonction paint() qui dessine tout à partir d'un petit objet d'état S
   (progrès du tracé, apparition des étiquettes, géométrie…, chaque champ entre 0 et 1). Les animations ne manipulent
   jamais le DOM : elles font varier les champs de S (timeline) et rappellent paint(). Conséquences :
     • step(i) est idempotent et sans mémoire : « aller à l'état i » = viser les valeurs de S de cet état ;
     • l'aller-retour est parfait (mêmes valeurs d'arrivée, quel que soit le chemin) ;
     • ?test, ?print et mouvement réduit = sauter directement aux valeurs finales.

   Contenu :
     ramp(p, a, b)                 progression locale 0…1 de p sur la fenêtre [a, b]
     popScale(t)                   échelle de rebond (0,3 → 1 avec léger dépassement) ; spring(t) : 0 → 1 avec dépassement
     timeline(ctx, S, paint)       {to(cible, specs, animer), settle(), stop()} : anime les champs de S (annulable)
     axes(g, o)                    grille horizontale, graduations de l'axe Y, années de l'axe X (mise à jour possible)
     annotation(parent, ann, …)    étiquette directe multi-lignes (textes EXACTS du Canva, issus de data/<id>.js)
     hoverBands(ctx, o)            zones annuelles : guide vertical, info-bulle, clavier (← → Début Fin Échap Entrée)
     css(id)                       CSS commun (police des textes SVG, info-bulle, anneau de focus) pour #slide-<id> */
(function () {
  'use strict';
  const A = (window.ATAY = window.ATAY || {});
  A.shared = A.shared || {};
  const kit = A.kit, anim = A.anim;
  const clamp = kit.clamp, lerp = kit.lerp;

  /** Progression locale de p sur la fenêtre [a, b] (bornée à 0…1). */
  const ramp = (p, a, b) => (b > a ? clamp((p - a) / (b - a), 0, 1) : (p >= b ? 1 : 0));
  const springEase = anim.jsEase('spring');
  /** Échelle d'un point qui « pope » : t (0…1) → 0,3 … 1 (dépassement léger, courbe « spring » du moteur). */
  const popScale = t => 0.3 + 0.7 * springEase(clamp(t, 0, 1));
  /** Courbe « spring » brute : t (0…1) → 0 … 1 avec léger dépassement (pour un grossissement qui part de 0). */
  const spring = t => springEase(clamp(t, 0, 1));

  /* ── Timeline : fait varier les champs de l'état S, annulable ─────────────────────────────────────────── */
  /** @param {object} ctx slide  @param {object} S état (champs numériques)  @param {Function} paint dessine S
      to(cible, specs, animer) : amène chaque champ de `cible` à sa valeur ; specs[champ] = {dur, delay, ease}.
      Sans animation (ou en mouvement réduit) : valeurs posées tout de suite. Seuls les tweens des champs visés sont
      interrompus (un clic pendant une étape ne fige pas l'étape) et le nouveau part des valeurs ACTUELLES : l'état
      d'arrivée ne dépend pas du chemin (idempotent).
      settle() : termine tous les tweens en cours (saut à la cible) ; stop() : les abandonne sur place. */
  function timeline(ctx, S, paint) {
    const running = new Map();                                 // champ → tween en cours
    function stop() { running.forEach(h => h.cancel()); running.clear(); }
    function settle() { const r = Array.from(running.values()); running.clear(); r.forEach(h => h.finish()); }
    function to(target, specs, animate) {
      const names = Object.keys(target);
      names.forEach(n => { const h = running.get(n); if (h) { h.cancel(); running.delete(n); } });
      if (!animate || ctx.reduced) { names.forEach(n => { S[n] = target[n]; }); paint(); return Promise.resolve(); }
      const from = {};
      names.forEach(n => { from[n] = S[n]; });
      const done = [];
      names.forEach(n => {
        if (from[n] === target[n]) return;
        const sp = (specs && specs[n]) || {};
        const h = anim.tween(t => { S[n] = from[n] + (target[n] - from[n]) * t; paint(); },
          sp.dur === undefined ? 600 : sp.dur, sp.ease || 'inOut', { delay: sp.delay || 0 });
        running.set(n, h);
        done.push(h.done.then(() => { if (running.get(n) === h) running.delete(n); }));
      });
      paint();
      return Promise.all(done);
    }
    return { to, stop, settle, get active() { return running.size > 0; } };
  }

  /* ── Axes : grille, graduations Y, années X ──────────────────────────────────────────────────────────── */
  /** @param {d3.Selection} g  @param {{x0:number, x1:number, ticks:number[], tickLabels:string[], n:number, xOf:(i)=>number, yearLabel:(i)=>string,
        tickX:number, tickDy:number, yearDy:number, size?:number}} o
      Renvoie {g, update(y)} : y(v) = ordonnée d'une valeur ; l'ordonnée de la ligne de base est y(ticks[0]).
      Grille sauge fine (≈ 1,5 px, comme l'image Canva) ; graduations alignées à droite en x = tickX, leur centre visuel à tickDy px SOUS
      la ligne de grille ; années centrées à yearDy px sous la ligne de base. Les textes sont posés sur la ligne de base typographique
      (centre = base − 0,33 × corps : hauteur des chiffres) : le résultat ne dépend pas des métriques de la police de secours. */
  function axes(g, o) {
    const size = o.size || 24, C = A.charts.colors;
    const half = 0.33 * size;                                  // demi-hauteur des chiffres (Work Sans : ≈ 0,66 em)
    const root = g.append('g').attr('class', 'axes');
    const lines = root.append('g').attr('class', 'grid').attr('aria-hidden', 'true')
      .selectAll('line').data(o.ticks).join('line').attr('x1', o.x0).attr('x2', o.x1)
      .attr('stroke', C.sage).attr('stroke-opacity', (v, i) => (i === 0 ? 0.95 : 0.7)).attr('stroke-width', (v, i) => (i === 0 ? 2 : 1.5));
    const ty = root.append('g').attr('class', 'ticks-y').attr('aria-hidden', 'true')
      .selectAll('text').data(o.ticks).join('text').attr('class', 'tick').attr('x', o.tickX).attr('text-anchor', 'end')
      .attr('font-size', size).attr('fill', C.text).text((v, i) => o.tickLabels[i]);
    const tx = root.append('g').attr('class', 'ticks-x').attr('aria-hidden', 'true')
      .selectAll('text').data(Array.from({ length: o.n }, (_, i) => i)).join('text').attr('class', 'tick')
      .attr('x', i => o.xOf(i)).attr('text-anchor', 'middle').attr('font-size', size).attr('fill', C.text).text(i => o.yearLabel(i));
    function update(y) {
      const y0 = y(o.ticks[0]);
      lines.attr('y1', v => y(v)).attr('y2', v => y(v));
      ty.attr('y', v => y(v) + o.tickDy + half);
      tx.attr('y', y0 + o.yearDy + half);
    }
    return { g: root, update };
  }

  /* ── Étiquette directe multi-lignes ──────────────────────────────────────────────────────────────────── */
  /** Étiquette posée sur une marque : une <text> par ligne, centrée sur l'année, au décalage vertical mesuré sur le Canva
      (D.meta.style.labelOffsetPx : une ligne au-dessus/dessous, deux lignes au-dessus/dessous). Les textes viennent de
      D.annotations[].lines : jamais retapés. colors = D.meta.colors (clé de couleur → valeur).
      Renvoie {g, texts, set(x, y, {opacity, shift, scale})} : opacity 0 → élément masqué (display:none). */
  function annotation(parent, ann, colors, style) {
    const side = ann.placement === 'above' ? 'above' : 'below';
    const offs = ann.lines.length === 1 ? [style.labelOffsetPx[side + '1']] : style.labelOffsetPx[side + '2'];
    const g = parent.append('g').attr('class', 'ann').attr('data-id', ann.id).attr('data-year', ann.year).attr('display', 'none');
    const texts = ann.lines.map((ln, i) => g.append('text')
      .attr('class', 'ann-' + ln.role).attr('y', offs[i]).attr('text-anchor', 'middle').attr('dominant-baseline', 'central')
      .attr('font-size', ln.role === 'value' ? style.fontPx.value : style.fontPx.caption)
      .attr('font-weight', ln.weight === 'bold' ? 700 : 400).attr('fill', colors[ln.color] || ln.color)
      .attr('stroke', '#fff').attr('stroke-width', 6).attr('stroke-linejoin', 'round').style('paint-order', 'stroke')
      .text(ln.text));
    /** shift : décalage vertical d'entrée (px, s'éloigne de la marque) ; scale : échelle autour du centre de la marque ;
        dx : décalage horizontal permanent (px) pour dégager une étiquette large des graduations. */
    function set(x, y, o) {
      o = o || {};
      const op = o.opacity === undefined ? 1 : o.opacity;
      g.attr('display', op > 0.001 ? null : 'none').attr('opacity', op)
        .attr('transform', 'translate(' + (x + (o.dx || 0)) + ',' + y + ')' + (o.scale !== undefined && o.scale !== 1 ? ' scale(' + o.scale + ')' : ''));
      texts.forEach((t, i) => t.attr('y', offs[i] + (o.shift ? (offs[i] < 0 ? -o.shift : o.shift) : 0)));
    }
    return { g, texts, set, ann };
  }

  /* ── Zones de survol annuelles ───────────────────────────────────────────────────────────────────────── */
  /** Une zone par année (toute la hauteur du graphique, une bande de largeur bw), un guide vertical, l'info-bulle de la slide
      et la navigation au clavier (roving tabindex : Tab entre dans le graphique, ← → / Début / Fin changent d'année,
      1er Échap ferme l'info-bulle, Entrée / Espace = onPick). Les événements de pointeur de TOUT ce qui est ajouté dans bands.g (par exemple
      un bouton de courbe) remontent à ce groupe : le survol d'une année reste cohérent partout sur le graphique.
      @param {object} ctx  @param {{parent:d3.Selection, n:number, left:number, bw:number, top:number, bottom:number,
        xOf:(i)=>number, anchor:(i)=>{x:number,y:number}, label:(i)=>string, html:(i)=>string, onHover:(i:number)=>void,
        years?:number[], onPick?:(i:number)=>void, role?:string, guideColor?:string, guideParent?:d3.Selection}} o
      guideParent : groupe où tracer le guide vertical (à placer SOUS les courbes et les étiquettes ; par défaut : bands.g, au-dessus).
      @returns {{g, rects, hide(), refresh(), setEnabled(bool), active:()=>number, focusYear(i)}} */
  function hoverBands(ctx, o) {
    const n = o.n;
    const g = o.parent.append('g').attr('class', 'bands');
    const guide = (o.guideParent || g).append('line').attr('class', 'guide').attr('y1', o.top).attr('y2', o.bottom)
      .attr('stroke', o.guideColor || A.charts.colors.sage).attr('stroke-width', 3).attr('stroke-linecap', 'round')
      .attr('pointer-events', 'none').attr('opacity', 0);
    const rects = g.selectAll('rect.band').data(Array.from({ length: n }, (_, i) => i)).join('rect')
      .attr('class', 'band').attr('data-year', i => o.years ? o.years[i] : i)
      .attr('x', i => o.xOf(i) - o.bw / 2).attr('width', o.bw).attr('y', o.top).attr('height', o.bottom - o.top)
      .attr('fill', 'transparent').attr('data-no-nav', '').attr('role', o.role || 'img')
      .attr('aria-label', i => o.label(i)).attr('tabindex', -1);
    let cur = -1, enabled = true, roving = 0;

    function pos(i) { return clamp(i, 0, n - 1); }
    function indexAt(e) { return pos(Math.floor((kit.stagePoint(e).x - o.left) / o.bw)); }
    function setRoving(i) { roving = i; rects.attr('tabindex', (d) => (enabled && d === roving ? 0 : -1)); }
    function show(i, p) {
      if (!enabled) return;
      if (i !== cur) {
        cur = i;
        guide.attr('x1', o.xOf(i)).attr('x2', o.xOf(i)).attr('opacity', 1);
        o.onHover(i);
        const h = o.html(i);
        if (h) ctx.tooltip.show(h, p.x, p.y); else ctx.tooltip.hide();
      } else ctx.tooltip.move(p.x, p.y);
    }
    function hide() {
      if (cur < 0) { ctx.tooltip.hide(); return; }
      cur = -1; guide.attr('opacity', 0); ctx.tooltip.hide(); o.onHover(-1);
    }
    /** Recalcule le contenu de l'info-bulle (l'état de la slide a changé pendant le survol). */
    function refresh() {
      if (cur < 0) return;
      const h = o.html(cur), a = o.anchor(cur);
      if (h) ctx.tooltip.show(h, a.x, a.y); else ctx.tooltip.hide();
    }
    function focusYear(i) { i = pos(i); setRoving(i); const el = rects.nodes()[i]; if (el) el.focus({ preventScroll: true }); }

    g.on('pointermove', e => { if (e.pointerType === 'touch' || !enabled) return; show(indexAt(e), kit.stagePoint(e)); })
      .on('pointerdown', e => { if (e.pointerType === 'touch' && enabled) { show(indexAt(e), kit.stagePoint(e)); ctx.timer(hide, 2600); } })
      .on('pointerleave', e => { if (e.pointerType !== 'touch') hide(); });
    rects.on('click', (e, i) => { if (enabled && o.onPick) o.onPick(i); })
      .on('focus', (e, i) => { roving = i; const a = o.anchor(i); show(i, a); })
      .on('blur', () => hide())
      .on('keydown', (e, i) => {
        const k = e.key;
        if (k === 'ArrowRight' || k === 'ArrowLeft' || k === 'Home' || k === 'End') {
          e.preventDefault();
          focusYear(k === 'Home' ? 0 : k === 'End' ? n - 1 : i + (k === 'ArrowRight' ? 1 : -1));
        } else if (k === 'Escape' && cur >= 0) { e.preventDefault(); hide(); }       // 1er Échap : ferme l'info-bulle (le focus reste) ; 2e : le moteur (vue d'ensemble)
        else if ((k === 'Enter' || k === ' ') && o.onPick) { e.preventDefault(); o.onPick(i); }
      });

    function setEnabled(on) {
      if (enabled === !!on) return;
      enabled = !!on;
      g.style('pointer-events', enabled ? null : 'none');
      rects.attr('aria-hidden', enabled ? null : 'true');
      setRoving(roving);
      if (!enabled) hide();
    }
    setRoving(0);
    return { g, rects, hide, refresh, setEnabled, focusYear, active: () => cur, guide };
  }

  /* ── CSS commun (textes SVG, info-bulle, focus) ──────────────────────────────────────────────────────── */
  /** CSS à inclure dans la propriété css de la slide : #slide-<id> … */
  function css(id) {
    const S = '#slide-' + id;
    return `
${S} .chart-zone { left: 0; top: 0; width: 1920px; height: 1080px; pointer-events: none; }
${S} .chart-zone svg text { font-family: var(--font-text); font-variant-numeric: tabular-nums; }
${S} .chart-zone .bands { pointer-events: auto; }
${S} .chart-zone .band { cursor: default; outline: none; }
${S} .chart-zone .band:focus-visible { outline: 3px solid var(--olive); outline-offset: -3px; border-radius: 10px; }
${S} .chart-zone [role="button"] { cursor: pointer; outline: none; }
${S} .chart-zone [role="button"]:focus-visible { outline: 3px solid var(--olive); outline-offset: 0; border-radius: 8px; }
${S} .atay-tip { padding: 12px 22px 14px; }
${S} .atay-tip .t-head { display: block; font-weight: 700; color: var(--deep); }
${S} .atay-tip .t-row { display: block; margin-top: 2px; }
${S} .atay-tip .t-sub { display: block; margin-top: 2px; font-size: 22px; color: var(--text-soft); }
${S} .atay-tip .sw { display: inline-block; width: 15px; height: 15px; margin-right: 10px; border-radius: 50%; vertical-align: -1px; }
${S} .atay-tip .sw-ring { background: #fff; box-sizing: border-box; }
`;
  }

  A.shared.lignes = { ramp, popScale, spring, timeline, axes, annotation, hoverBands, css };
})();
