/* ATAY — slide « synthese » (nouvelle, style HARVEST R2) : « Trois verres, trois réponses »
 *
 * Contenu repris mot pour mot de la slide d'origine (src/05_presentation.py, section « # 17. Synthèse » ; aperçu apercu_slides/slide_20.png) :
 * la question de chaque verre, trois lignes « chiffre + libellé » par verre, un bandeau de conclusion en bas de colonne.
 * Tous les nombres viennent de data/synthese.js (produit par tools/data/build_synthese.py à partir de data_prep/resultats*.json).
 * Mise en page : kit HARVEST (js/slides/_shared-harvest.js), recette R2 « grille encadrée » à 3 colonnes = les 3 verres.
 *
 * ÉTAPES (steps: 3) — les colonnes « s'ouvrent » une à une
 *   0  titre, photo, cadre olive dessiné ; chaque colonne n'affiche que sa QUESTION, au centre, avec un verre vide
 *   k  la colonne k s'ouvre : sa question remonte en tête, le verre se remplit (1/3, 2/3, 3/3), les trois chiffres montent
 *      et comptent, le bandeau vert profond se déroule avec sa conclusion
 *   (état final = étape 3 : impression, vignette, retour arrière dans la slide)
 *
 * INTERACTIONS
 *   • clic (ou Entrée / Espace) sur une colonne : navigation vers la slide-verre correspondante (data-go, géré par le moteur) ;
 *   • survol / focus d'une colonne : fond teinté, le verre penche, la flèche « → » apparaît ; survol d'un chiffre : il se met en valeur ;
 *   • « voir la slide Sources » (pied de page) : lien vers la slide Sources.
 *   Aucune des cibles n'est une slide « bonus » : tout fonctionne à l'identique en version courte.
 *
 * Mouvement : toutes les entrées passent par data-anim / data-from (moteur) ou par le kit HARVEST ; le remplissage des verres et la remontée
 * des questions sont des animations annulables (WAAPI / transition CSS neutralisée en mouvement réduit et à l'état final).
 */
(function () {
  'use strict';

  /** Calendrier d'une ouverture de colonne (ms nominales, relatives au début de l'étape ; le moteur divise par ?speed). */
  const OPEN = {
    glass: { delay: 150, dur: 1400 },      // le verre se remplit de bas en haut
    row: { start: 380, each: 230, dur: 700 },   // les trois chiffres montent l'un après l'autre
    banner: { delay: 1150, dur: 900 }      // le bandeau vert profond se déroule (de gauche à droite)
  };
  const EMPTY_CLIP = 'inset(100% 0 0 0)';  // verre vide : rien de l'image n'est visible

  const SPEC_ID = 'synthese';
  const esc = s => ATAY.kit.esc(s === undefined || s === null ? '' : s);

  /** Chiffre d'une ligne : les parties {t} sont du texte fixe, les parties {n, d} des compteurs animés (data-count, format français). */
  function valueHtml(parts) {
    return parts.map(p => (p.n !== undefined
      ? `<span class="syn-n" data-count="${p.n}" data-decimals="${p.d || 0}">${ATAY.kit.fr(p.n, p.d || 0)}</span>`
      : esc(p.t))).join('');
  }

  /** HTML d'une colonne (le contenu de la cellule R2). `k` = numéro du verre = étape qui ouvre la colonne. */
  function columnHtml(col) {
    const k = col.n, glass = ATAY.kit.asset('img/glass.webp');
    const rows = col.rows.map((r, j) => {
      const delay = OPEN.row.start + j * OPEN.row.each;
      return `<li class="syn-row" data-anim="rise" data-from="${k}" data-delay="${delay}" data-dur="${OPEN.row.dur}">` +
        `<b class="syn-val">${valueHtml(r.parts)}</b><span class="syn-lbl">${esc(r.label)}</span></li>`;
    }).join('');
    return `<div class="syn-head" data-col="${k}">` +
        `<span class="syn-glass" aria-hidden="true" data-loop="float" data-loop-amp="3"><img class="syn-ghost" src="${glass}" alt="" draggable="false">` +
        `<img class="syn-liquid" src="${glass}" alt="" draggable="false" style="clip-path:${EMPTY_CLIP}"></span>` +
        `<h2 class="syn-q">${esc(col.title)}</h2><span class="syn-go" aria-hidden="true">→</span></div>` +
      `<ul class="syn-rows">${rows}</ul>` +
      `<p class="syn-banner" data-anim="wipe-x" data-from="${k}" data-delay="${OPEN.banner.delay}" data-dur="${OPEN.banner.dur}">${esc(col.banner)}</p>`;
  }

  ATAY.defineSlide({
    id: SPEC_ID,
    title: 'Trois verres, trois réponses',
    short: 'Synthèse',
    steps: 3,
    transition: 'wipe',
    duration: 40,
    css: `
/* Titre, sous-titre, photo, bloc d'angle : géométrie de la recette R2 (kit HARVEST), adaptée à trois colonnes */
#slide-synthese .h-r2 .h-title { left: 194px; top: 172px; width: 520px; }
#slide-synthese .syn-sub { position: absolute; z-index: 6; left: 194px; top: 372px; width: 470px; margin: 0; font: 500 28px/1.35 var(--font-text); color: var(--text-soft); }
#slide-synthese .h-r2 .h-photo--main { left: 194px; top: 556px; width: 470px; height: 330px; }
#slide-synthese .h-r2 .h-block--corner { left: -54px; top: 730px; width: 432px; height: 494px; }
#slide-synthese .h-r2 .h-leaf--bl { left: 478px; top: 770px; width: 190px; height: 249px; }
#slide-synthese .h-r2 .h-grid { left: 722px; top: 182px; width: 1090px; height: 790px; padding: 0; }
#slide-synthese .h-grid .h-cells { position: absolute; inset: 4px; width: auto; height: auto; }
#slide-synthese .syn-source { position: absolute; z-index: 6; left: 722px; top: 988px; width: 1090px; margin: 0; font: 400 22px/1.3 var(--font-text); color: var(--text-soft); }
#slide-synthese .syn-link { margin: 0; padding: 0; border: 0; background: none; font: 700 22px/1.3 var(--font-text); color: var(--deep); text-decoration: underline; text-underline-offset: 4px; cursor: pointer; }
#slide-synthese .syn-link:hover { color: var(--olive); }

/* Colonne = cellule R2 : en-tête (verre + question), trois chiffres, bandeau vert profond collé au bas du cadre */
#slide-synthese .h-grid .h-cells > .hv-cell.h-cell.syn-col { padding: 0; gap: 0; display: flex; flex-direction: column; justify-content: flex-start; align-items: stretch;
  text-align: left; border-radius: 0; cursor: pointer; transition: background-color .3s ease; }
#slide-synthese .h-grid .h-cells > .hv-cell.h-cell.syn-col:hover, #slide-synthese .h-grid .h-cells > .hv-cell.h-cell.syn-col:focus-visible { translate: none; background-color: rgba(100, 139, 51, .08); }
#slide-synthese .h-grid .h-cells > .hv-cell.h-cell.syn-col:focus-visible { outline: 4px solid var(--olive); outline-offset: -8px; border-radius: 12px; }
#slide-synthese .syn-head { position: relative; flex: 0 0 auto; height: 124px; box-sizing: border-box; padding: 30px 24px 0; display: flex; align-items: flex-start; gap: 18px;
  translate: 0 var(--syn-hy, 0px); transition: translate .9s var(--ease-out); }
#slide-synthese .syn-col:not(.is-open) .syn-head { --syn-hy: 274px; }
#slide-synthese .syn-glass { position: relative; flex: 0 0 60px; width: 60px; height: 92px; transform-origin: 50% 100%; scale: var(--syn-gs, 1); rotate: var(--syn-gr, 0deg);
  transition: scale .9s var(--ease-out), rotate .45s var(--ease-spring); }
#slide-synthese .syn-col:not(.is-open) .syn-glass { --syn-gs: 1.3; }
#slide-synthese .syn-col:hover .syn-glass, #slide-synthese .syn-col:focus-visible .syn-glass { --syn-gr: -7deg; }
#slide-synthese .syn-glass img { position: absolute; left: 0; top: 0; width: 100%; height: 100%; display: block; }
#slide-synthese .syn-ghost { filter: grayscale(1); opacity: .22; }
#slide-synthese .syn-q { flex: 1 1 auto; margin: 4px 0 0; font: 400 30px/1.16 var(--font-title); color: var(--deep); text-align: left; }
#slide-synthese .syn-go { flex: 0 0 auto; margin-top: 2px; font: 700 34px/1 var(--font-text); color: var(--olive); opacity: 0; translate: -10px 0;
  transition: opacity .3s ease, translate .4s var(--ease-out); }
#slide-synthese .syn-col:hover .syn-go, #slide-synthese .syn-col:focus-visible .syn-go { opacity: 1; translate: 0 0; }

#slide-synthese .syn-rows { list-style: none; margin: 0; padding: 0 26px; flex: 1 1 auto; display: flex; flex-direction: column; justify-content: space-evenly; }
#slide-synthese .syn-row { display: block; }
#slide-synthese .syn-val { display: block; margin: 0; font: 400 48px/1.08 var(--font-title); color: var(--accent); font-variant-numeric: tabular-nums;
  transition: color .3s ease, translate .4s var(--ease-spring); }
#slide-synthese .syn-row:hover .syn-val { color: var(--deep); translate: 6px 0; }
#slide-synthese .syn-lbl { display: block; margin: 6px 0 0; font: 400 23px/1.3 var(--font-text); color: #000; text-wrap: pretty; }
#slide-synthese .syn-banner { flex: 0 0 auto; box-sizing: border-box; height: 136px; margin: 0; padding: 0 24px; display: flex; align-items: center; justify-content: center; text-align: center;
  background: var(--deep); color: #fff; font: 700 25px/1.3 var(--font-text); text-wrap: balance; }
#slide-synthese .syn-col:nth-child(1) .syn-banner { border-bottom-left-radius: 14.5px; }
#slide-synthese .syn-col:nth-child(3) .syn-banner { border-bottom-right-radius: 14.5px; }
/* état « sans transition » (mouvement réduit, retour arrière instantané, état final) : posé le temps d'un changement d'état */
#slide-synthese.is-still *, #slide-synthese .is-still * { transition: none !important; }
`,
    create(ctx) {
      const D = ctx.data[SPEC_ID];
      if (!D) throw new Error('data/synthese.js manquant (ATAY.data.synthese).');
      const H = ATAY.shared.harvest, kit = ctx.kit, ms = x => ctx.anim.ms(x);

      const cells = D.columns.map(col => ({ html: columnHtml(col), go: col.go }));
      ctx.root.innerHTML = H.r2({
        id: SPEC_ID, title: D.meta.title, titleSize: 80,
        photo: 'palmeraie', cells, leaves: ['bl']
      }).replace('</h1>', `</h1><p class="syn-sub" data-anim="fade" data-delay="900">${esc(D.meta.subtitle)}</p>`)
        .replace(/<\/div>$/, `<p class="syn-source" data-anim="fade" data-delay="2300">${esc(D.meta.source.before)}` +
          `<button type="button" class="syn-link" data-go="sources" aria-label="Aller à la slide Sources">${esc(D.meta.source.link)}</button>${esc(D.meta.source.after)}</p></div>`);
      const kitHandle = H.activate(ctx.root, ctx);

      const cols = Array.from(ctx.root.querySelectorAll('.h-cell'));
      cols.forEach((el, i) => {
        el.classList.add('syn-col');
        el.dataset.col = String(i + 1);
        el.setAttribute('aria-label', D.columns[i].title + ' — ' + D.columns[i].rows.map(r => r.text + ' ' + r.label).join(' ; ') + ' — ' + D.columns[i].banner +
          ' (aller à la slide du ' + (i === 0 ? '1er' : i + 'e') + ' verre)');
      });
      const liquids = cols.map(c => c.querySelector('.syn-liquid'));
      const root = ctx.root.querySelector('.h-scene');

      /** Exécute un changement d'état SANS transition CSS (le temps d'un recalcul de style) : retours arrière, mouvement réduit, état final. */
      function still(fn) {
        root.classList.add('is-still');
        fn();
        void root.offsetWidth;                  // force le recalcul : le changement ne déclenche aucune transition
        root.classList.remove('is-still');
      }

      /** Rend l'état d'étape i (0…3) : colonne k ouverte si i >= k. Idempotent : se fonde sur l'état DU DOM, pas sur l'étape précédente. */
      function render(i, animate) {
        const move = animate && !ctx.reduced;
        const apply = () => cols.forEach((col, idx) => {
          const open = i >= idx + 1, was = col.classList.contains('is-open'), liq = liquids[idx];
          col.classList.toggle('is-open', open);
          const next = open ? `inset(${((1 - D.columns[idx].level) * 100).toFixed(2)}% 0 0 0)` : EMPTY_CLIP;
          const from = getComputedStyle(liq).clipPath;
          liq.getAnimations().forEach(a => a.cancel());
          liq.style.clipPath = next;
          if (move && open !== was && from && from !== next && liq.animate) {
            // le verre se remplit (ou se vide) en partant de son niveau actuel : réversible en plein vol
            liq.animate([{ clipPath: from }, { clipPath: next }], {
              duration: Math.max(1, ms(open ? OPEN.glass.dur : 500)), delay: ms(open ? OPEN.glass.delay : 0),
              easing: open ? 'cubic-bezier(.4,0,.2,1)' : 'cubic-bezier(.4,0,1,1)', fill: 'backwards'
            });
          }
        });
        if (move) apply(); else still(apply);
      }

      return {
        enter() { still(() => render(0, false)); },       // l'entrée remet la slide à l'état 0 (le moteur rejoue ensuite data-anim)
        step(i, opts) { render(i, !!(opts && opts.animate !== false)); },
        final() { render(ctx.steps, false); },
        leave() { liquids.forEach(l => l.getAnimations().forEach(a => a.cancel())); },
        destroy() { liquids.forEach(l => l.getAnimations().forEach(a => a.cancel())); kitHandle.destroy(); }
      };
    }
  });
})();
