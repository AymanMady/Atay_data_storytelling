/* ATAY — icons.js : petites icônes SVG en ligne (ARCHITECTURE §3, Annexe A).
   Chaque icône est une chaîne « <svg …> » prête à être insérée dans du HTML (innerHTML, gabarits de chaîne) :
     • viewBox 24×24, trait 1,75, bouts arrondis, `currentColor` → elles prennent la couleur du texte du bouton ;
     • taille 1em × 1em → elles suivent la taille de police du conteneur (réglable en CSS : .btn svg { font-size: 22px }) ;
     • aria-hidden (décoratives) : le bouton qui les contient porte l'aria-label en français.
   Utilisées par quiz.js (leaf, check, info) et par l'interface (HUD, vue d'ensemble, aide…).
   Exemple : button.innerHTML = ATAY.icons.next + '<span class="sr-only">Suivant</span>';
             ATAY.icons.html('leaf', { size: 28, cls: 'quiz-ic' })  →  même icône avec taille/classe. */
(function () {
  'use strict';
  const A = (window.ATAY = window.ATAY || {});

  /** Enveloppe commune : toutes les icônes partagent le même style de trait. */
  const OPEN = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" ' +
    'stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">';
  const wrap = inner => OPEN + inner + '</svg>';
  /** Point plein (le trait de 1,75 le rendrait trop gros) : dot(cx, cy). */
  const dot = (cx, cy, r) => '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r || 1) + '" fill="currentColor" stroke="none"/>';

  const defs = {
    /* — Navigation — */
    prev:  '<path d="M14.5 5.5 8 12l6.5 6.5"/>',
    next:  '<path d="M9.5 5.5 16 12l-6.5 6.5"/>',
    up:    '<path d="M5.5 14.5 12 8l6.5 6.5"/>',
    down:  '<path d="M5.5 9.5 12 16l6.5-6.5"/>',
    first: '<path d="M6 5.5v13"/><path d="M18 5.5 10.5 12l7.5 6.5"/>',
    last:  '<path d="M18 5.5v13"/><path d="M6 5.5 13.5 12 6 18.5"/>',
    /* — Vues et modes — */
    grid:  '<rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/>' +
           '<rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/>',
    notes: '<rect x="4.5" y="3.5" width="15" height="17" rx="2.5"/><path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4"/>',
    fullscreen: '<path d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15"/>',
    fullscreenExit: '<path d="M9 4v3.5A1.5 1.5 0 0 1 7.5 9H4M20 9h-3.5A1.5 1.5 0 0 1 15 7.5V4M15 20v-3.5a1.5 1.5 0 0 1 1.5-1.5H20M4 15h3.5A1.5 1.5 0 0 1 9 16.5V20"/>',
    help:  '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 0 1 4.9.6c0 1.7-2.5 2.1-2.5 3.8"/>' + dot(12, 17.1, .85),
    keyboard: '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6.5 10h.01M10 10h.01M13.5 10h.01M17.5 10h.01M7.5 14.5h9"/>',
    laser: '<circle cx="12" cy="12" r="2.6" fill="currentColor" stroke="none"/><path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3M6 6l2.1 2.1M15.9 15.9 18 18M18 6l-2.1 2.1M8.1 15.9 6 18"/>',
    layers: '<path d="M12 3.5 3.5 8.2 12 13l8.5-4.8z"/><path d="m3.5 12.2 8.5 4.8 8.5-4.8"/><path d="m3.5 16 8.5 4.5 8.5-4.5"/>',
    scroll:  '<rect x="6.5" y="3" width="11" height="18" rx="5.5"/><path d="M12 7v3.2"/>',
    present: '<rect x="3" y="4" width="18" height="12.5" rx="2"/><path d="M12 16.5V20M8 20.5h8"/><path d="M10.3 8v5l4.2-2.5z"/>',
    question: '<path d="M5.5 4.5h13A2 2 0 0 1 20.5 6.5v8a2 2 0 0 1-2 2H11l-4.5 3.7v-3.7h-1A2 2 0 0 1 3.5 14.5v-8a2 2 0 0 1 2-2z"/>' +
              '<path d="M9.9 9.3a2.2 2.2 0 0 1 4.3.5c0 1.4-2.2 1.8-2.2 3"/>' + dot(12, 14.3, .8),
    blackout: '<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>',
    menu:  '<path d="M4 7h16M4 12h16M4 17h16"/>',
    print: '<path d="M7 9V3.5h10V9"/><rect x="3.5" y="9" width="17" height="8" rx="2"/><path d="M7 14h10v6.5H7z"/>',
    /* — Actions et états — */
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    cross: '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>',
    info:  '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5"/>' + dot(12, 7.8, .85),
    plus:  '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    play:  '<path d="M8 5.5v13l11-6.5z"/>',
    pause: '<path d="M8.5 5.5v13M15.5 5.5v13"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
    refresh: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4.5v4h-4"/>',
    /* — Thème du projet — */
    leaf:  '<path d="M5 19C5 10.5 10.5 5 19.5 4.5c0 9-5 14.5-14.5 14.5z"/><path d="M5 19 14 10"/>',
    glasses: '<path d="M2.5 6h5l-.55 11.4a1.6 1.6 0 0 1-1.6 1.5H4.65a1.6 1.6 0 0 1-1.6-1.5z"/><path d="M3.2 14.2h3.6"/>' +
             '<path d="M9.5 6h5l-.55 11.4a1.6 1.6 0 0 1-1.6 1.5h-1.7a1.6 1.6 0 0 1-1.6-1.5z"/><path d="M10.2 11.2h3.6"/>' +
             '<path d="M16.5 6h5l-.55 11.4a1.6 1.6 0 0 1-1.6 1.5h-1.7a1.6 1.6 0 0 1-1.6-1.5z"/><path d="M17.2 8.6h3.6"/>',
    cup:   '<path d="M4.5 9.5h12v4a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5z"/><path d="M16.5 11h1.2a2.2 2.2 0 0 1 0 4.4h-1.6"/>' +
           '<path d="M8 3.5c-.8 1 .8 1.7 0 2.8M12 3.5c-.8 1 .8 1.7 0 2.8"/>'
  };
  /** Alias lisibles (le HUD parle de « vue d'ensemble », de « version »…). */
  const aliases = { overview: 'grid', version: 'layers', mode: 'scroll', exit: 'close', ok: 'check', error: 'cross', tea: 'cup', teaGlass: 'glasses', threeGlasses: 'glasses' };

  const icons = {};
  Object.keys(defs).forEach(k => { icons[k] = wrap(defs[k]); });
  Object.keys(aliases).forEach(k => { icons[k] = icons[aliases[k]]; });

  /** Icône avec taille (px ou chaîne CSS) et classe : html('leaf', {size: 28, cls: 'quiz-ic', label: 'Feuille'}).
      `label` rend l'icône « parlante » (role="img" + aria-label) ; sinon elle reste décorative. Nom inconnu → chaîne vide. */
  function html(name, o) {
    o = o || {};
    let s = icons[name];
    if (!s) return '';
    if (o.size !== undefined) { const v = typeof o.size === 'number' ? o.size + 'px' : String(o.size); s = s.replace('width="1em" height="1em"', 'width="' + v + '" height="' + v + '"'); }
    if (o.cls) s = s.replace('<svg ', '<svg class="' + String(o.cls).replace(/"/g, '') + '" ');
    if (o.label) s = s.replace('aria-hidden="true" focusable="false"', 'role="img" aria-label="' + String(o.label).replace(/"/g, '&quot;') + '"');
    return s;
  }
  // Aides non énumérables : Object.keys(ATAY.icons) ne liste que les noms d'icônes.
  Object.defineProperty(icons, 'html', { value: html });
  Object.defineProperty(icons, 'names', { get() { return Object.keys(icons); } });

  A.icons = icons;
})();
