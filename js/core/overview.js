/* ATAY — overview.js : vue d'ensemble (touche G ou Échap, bouton « n / N » et bouton grille du HUD).
   Grille de cartes groupées par section (introduction, trois verres, conclusion) : vignette assets/thumbs/<id>.jpg quand elle existe
   (liste dans ATAY.thumbs, produite par tools/qa/make-thumbs.js → data/thumbs.js), sinon carte-titre aux couleurs d'ATAY.
   Toutes les slides de js/order.js sont listées ; en version courte, celles du niveau « extra » portent le badge « bonus » et un clic
   sur elles repasse automatiquement en version complète (comportement de engine.go). Navigation au clavier : ← → ↑ ↓ Début Fin, Entrée, Échap. */
(function () {
  'use strict';
  const A = (window.ATAY = window.ATAY || {});
  const kit = A.kit;
  const ui = (A.ui = A.ui || {});
  const esc = kit.esc;
  const icon = n => (A.icons && A.icons[n]) || '';

  A.engine && A.engine.use('overview', function (engine, dom) {
    if (engine.config.embed || engine.config.print) return;
    const chrome = dom.chrome;

    const el = document.createElement('div');
    el.className = 'atay-ui ov';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'ov-title');
    el.innerHTML =
      '<div class="ov-backdrop" data-close></div>' +
      '<div class="ov-panel">' +
        '<header class="ov-head">' +
          '<h2 id="ov-title">Vue d’ensemble</h2><span class="ov-meta"></span>' +
          '<span class="ov-hint" aria-hidden="true"><kbd>←</kbd><kbd>→</kbd><kbd>↑</kbd><kbd>↓</kbd><span>choisir</span><kbd>Entrée</kbd><span>ouvrir</span><kbd>Échap</kbd><span>fermer</span></span>' +
          '<button type="button" class="ov-x" data-close aria-label="Fermer la vue d’ensemble">' + icon('close') + '</button>' +
        '</header>' +
        '<div class="ov-body"></div>' +
      '</div>';
    chrome.appendChild(el);
    const body = el.querySelector('.ov-body'), meta = el.querySelector('.ov-meta');
    let cards = [], current = -1;                       // current : carte qui a le focus (index dans cards)

    /** Identifiants dont la vignette existe (manifeste data/thumbs.js : tableau d'id ou objet id → chemin). */
    function thumbUrl(id) {
      const t = A.thumbs;
      if (!t) return '';
      if (Array.isArray(t)) return t.indexOf(id) >= 0 ? kit.asset('thumbs/' + id + '.jpg') : '';
      return t[id] ? (typeof t[id] === 'string' ? kit.asset(t[id]) : kit.asset('thumbs/' + id + '.jpg')) : '';
    }
    /** Durée totale prévue (s) des slides de la version courante : notes de l'orateur, à défaut la durée déclarée par la slide. */
    function plannedTotal() {
      return engine.flow().reduce((a, f) => { const n = A.notes && A.notes[f.id]; return a + ((n && n.duree) || f.duration || 0); }, 0);
    }
    const sectionOf = n => (A.sections || []).find(s => s.n === n) || { n, label: '' };

    /** Carte-titre (quand il n'y a pas de vignette) : aux couleurs d'ATAY selon le type de slide. */
    function titleCard(d, o) {
      const kind = o.kind || 'content';
      const label = kind === 'divider' ? sectionOf(o.section).q || '' : '';
      return '<span class="ov-tc ov-tc-' + kind + '"><span class="ov-tc-t">' + esc(d.title) + '</span>' + (label ? '<span class="ov-tc-q">' + esc(sectionOf(o.section).label) + '</span>' : '') + '</span>';
    }

    /** (Re)construit la grille : toutes les slides de js/order.js, regroupées par section. */
    function build() {
      const st = engine.state(), flow = engine.flow();
      const rank = {};
      flow.forEach(f => { rank[f.id] = f.rank; });
      const total = engine.counts();
      meta.textContent = (engine.version === 'courte' ? 'Version courte · ' + total.courte : 'Version complète · ' + total.complete) + ' slides · ' + kit.mmss(plannedTotal()).replace(/^(\d+):(\d\d)$/, '$1 min $2 s');
      const order = Array.isArray(A.order) ? A.order : flow;
      const secs = (A.sections && A.sections.length ? A.sections : [{ n: 0, label: '' }]).map(s => ({ s, items: order.filter(o => o.section === s.n) })).filter(g => g.items.length);
      let i = 0;
      body.innerHTML = secs.map(g => {
        const verre = g.s.n >= 1 && g.s.n <= 3;
        const n = g.items.filter(o => rank[o.id]).length;
        return '<section class="ov-sec" aria-label="' + esc(g.s.label) + '">' +
          '<h3 class="ov-sec-h"><span class="ov-sec-ic' + (verre ? ' is-verre' : '') + '" aria-hidden="true">' + icon(verre ? 'cup' : 'leaf') + '</span>' + esc(g.s.label) +
            (g.s.q ? '<small>' + esc(g.s.q) + '</small>' : '') + '<em>' + n + (n > 1 ? ' slides' : ' slide') + '</em></h3>' +
          '<ol class="ov-grid">' + g.items.map(o => {
            const e = engine.get(o.id), d = e ? e.def : { title: o.id, short: o.id, steps: 0 };
            const r = rank[o.id], bonus = !r;                                   // pas dans la version courante
            const isCur = o.id === st.id, url = thumbUrl(o.id), idx = i++;
            const label = (r ? 'Slide ' + r + ' : ' : 'Slide bonus : ') + d.title + (isCur ? ' (slide en cours)' : '') + (bonus ? ' — bascule en version complète' : '');
            return '<li><button type="button" class="ov-card' + (isCur ? ' is-current' : '') + (bonus ? ' is-bonus' : '') + '" data-id="' + esc(o.id) + '" data-i="' + idx + '" tabindex="-1" aria-label="' + esc(label) + '"' + (isCur ? ' aria-current="true"' : '') + ' style="--i:' + Math.min(idx, 30) + '">' +
              '<span class="ov-thumb">' + titleCard(d, o) + (url ? '<img src="' + esc(url) + '" alt="" loading="lazy" decoding="async" draggable="false">' : '') +
                (isCur ? '<span class="ov-badge ov-badge-now">En cours</span>' : '') + (bonus ? '<span class="ov-badge ov-badge-bonus">bonus</span>' : '') +
                (d.steps ? '<span class="ov-steps" aria-hidden="true">' + (d.steps + 1) + ' étapes</span>' : '') + '</span>' +
              '<span class="ov-cap"><b class="ov-num">' + (r || '+') + '</b><span class="ov-name">' + esc(d.short || d.title) + '</span></span></button></li>';
          }).join('') + '</ol></section>';
      }).join('');
      cards = Array.from(body.querySelectorAll('.ov-card'));
      cards.forEach(c => { const im = c.querySelector('img'); if (im) im.addEventListener('error', () => im.remove()); });
      current = Math.max(0, cards.findIndex(c => c.dataset.id === st.id));
    }

    /** Donne le focus à une carte (roving tabindex) et la fait défiler dans la zone visible. */
    function focusCard(i, smooth) {
      if (!cards.length) return;
      i = Math.max(0, Math.min(cards.length - 1, i));
      cards.forEach((c, k) => { c.tabIndex = k === i ? 0 : -1; c.classList.toggle('is-focus', k === i); });
      current = i;
      const c = cards[i];
      try { c.focus({ preventScroll: true }); } catch (e) { /* ignoré */ }
      try { c.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: smooth ? 'smooth' : 'auto' }); } catch (e) { /* ignoré */ }
      // laisse de l'air sous les titres collants : si la carte touche le haut, on remonte un peu
      const bt = body.getBoundingClientRect().top, ct = c.getBoundingClientRect().top;
      if (ct - bt < 24) body.scrollTop -= 48;
    }
    /** Carte voisine dans une direction (haut / bas) : la rangée la plus proche, puis la carte la plus proche en abscisse. */
    function vertical(dir) {
      const r = cards[current].getBoundingClientRect(), cx = r.left + r.width / 2;
      let best = -1, bestRow = Infinity, bestDx = Infinity;
      cards.forEach((c, k) => {
        if (k === current) return;
        const q = c.getBoundingClientRect();
        const dy = dir > 0 ? q.top - r.bottom + 4 : r.top - q.bottom + 4;
        if (dy < 0) return;                                              // pas dans la bonne direction
        const dx = Math.abs(q.left + q.width / 2 - cx);
        if (dy < bestRow - 6 || (Math.abs(dy - bestRow) <= 6 && dx < bestDx)) { best = k; bestRow = dy; bestDx = dx; }
      });
      return best;
    }
    function choose(id) {
      const cur = engine.state().id;
      ov.close({ noFocus: true });
      if (id && id !== cur) engine.go(id, 0, { source: 'overview', quiz: false });
    }

    const ov = ui.makeOverlay({
      name: 'overview', el,
      onOpen() { build(); },
      focus() { requestAnimationFrame(() => { /* après affichage : la carte courante est centrée */ const c = cards[current]; if (c) { try { c.scrollIntoView({ block: 'center' }); } catch (e) { /* ignoré */ } } }); focusCard(current); return cards[current]; }
    });
    ui.register('overview', ov);
    engine.keys.bind('g', () => ui.toggle('overview'), { label: 'Vue d’ensemble (grille des slides)', group: 'Navigation' });

    el.addEventListener('click', e => {
      if (e.target.closest('[data-close]')) { ov.close(); return; }
      const c = e.target.closest('.ov-card');
      if (c) choose(c.dataset.id);
    });
    el.addEventListener('keydown', e => {
      if (!ov.isOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
      let next = -1;
      switch (e.key) {
        case 'ArrowRight': next = current + 1; break;
        case 'ArrowLeft': next = current - 1; break;
        case 'ArrowDown': next = vertical(1); if (next < 0) next = current; break;
        case 'ArrowUp': next = vertical(-1); if (next < 0) next = current; break;
        case 'Home': next = 0; break;
        case 'End': next = cards.length - 1; break;
        case 'PageDown': next = Math.min(cards.length - 1, current + 8); break;
        case 'PageUp': next = Math.max(0, current - 8); break;
        default: return;
      }
      e.preventDefault();
      focusCard(next, true);
    });
    // changement de version pendant que la vue est ouverte : on reconstruit en gardant la même carte
    engine.on('versionchange', () => { if (!ov.isOpen()) return; const id = cards[current] && cards[current].dataset.id; build(); const k = cards.findIndex(c => c.dataset.id === id); focusCard(k < 0 ? current : k); });
    engine.on('slidechange', () => { if (ov.isOpen()) { const st = engine.state(); cards.forEach(c => { const on = c.dataset.id === st.id; c.classList.toggle('is-current', on); if (on) c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current'); }); } });
  });
})();
