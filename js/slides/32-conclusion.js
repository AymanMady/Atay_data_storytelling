/* ATAY — slide « conclusion » (nouvelle, style HARVEST R4) : « Boire l'atay, c'est importer le cours mondial du sucre »
 *
 * Contenu d'origine (src/05_presentation.py, section « # 18. Conclusion et sources ») : « Message clé » (paragraphe), « Pistes (propositions,
 * hors données) » (trois propositions), « Limites » (une phrase de cinq éléments). La moitié « Sources » de la slide d'origine est la slide
 * suivante (`sources`). Textes lus dans data/conclusion.js (produit par tools/data/build_conclusion.py : rien n'est retapé).
 * Mise en page : kit HARVEST R4 (photo plein cadre, voile olive, carte vert profond) + deux cartes blanches à gauche pour les pistes et les limites.
 *
 * ÉTAPES (steps: 2)
 *   0  la photo se dévoile (zoom arrière), le voile olive balaie l'écran, la carte vert profond monte : le titre se révèle mot à mot,
 *      puis le MESSAGE CLÉ apparaît mot à mot
 *   1  la carte « Pistes » glisse sur la photo ; ses trois propositions montent l'une après l'autre
 *   2  la carte « Limites » monte ; ses cinq éléments « popent » en cascade
 *   (état final = étape 2 : impression, vignette, retour arrière dans la slide)
 *
 * INTERACTIONS
 *   • survol (ou focus clavier) d'une piste / d'une limite : l'élément s'agrandit, se détache de la carte, les autres s'estompent légèrement ;
 *   • les touches du clavier gardent leur rôle de navigation (aucun raccourci n'est capté par la slide) ;
 *   • navigation HARVEST du kit (« ATAY », 1er / 2e / 3e verre).
 */
(function () {
  'use strict';

  const SPEC_ID = 'conclusion';
  /** Calendrier des cartes d'étape (ms nominales, relatives au début de l'étape). */
  const STEP = {
    card: { dur: 850 },
    item: { start: 420, each: 190, dur: 700 },
    chip: { start: 420, each: 130, dur: 600 }
  };
  /** Révélation du message clé : début (après l'apparition de la carte et du titre) et cadence par mot (ms nominales de l'entrée). */
  const MESSAGE = { start: 2150, each: 46, dur: 520 };

  const esc = s => ATAY.kit.esc(s === undefined || s === null ? '' : s);

  /** Découpe un texte en mots qui apparaissent un à un (data-anim fade, cascade explicite). Les espaces restent de vrais nœuds texte. */
  function wordsHtml(text, start, each, dur) {
    return String(text).split(/\s+/).filter(Boolean)
      .map((w, i) => `<span class="cl-w" data-anim="fade" data-dur="${dur}" data-delay="${Math.round(start + i * each)}">${esc(w)}</span>`).join(' ');
  }

  /** « Pistes (propositions, hors données) » → { main: 'Pistes', note: '(propositions, hors données)' } (le texte d'origine est conservé tel quel). */
  function splitLabel(label) {
    const m = /^(.*?)\s*(\(.*\))$/.exec(label);
    return m ? { main: m[1], note: m[2] } : { main: label, note: '' };
  }

  ATAY.defineSlide({
    id: SPEC_ID,
    title: "Boire l'atay, c'est importer le cours mondial du sucre",
    short: 'Conclusion',
    steps: 2,
    transition: 'fade',
    duration: 32,
    css: `
/* Carte vert profond (R4) : élargie pour le titre-message et le message clé */
#slide-conclusion .h-r4 .h-card { left: 1000px; top: 150px; width: 812px; height: 780px; padding: 36px 70px; gap: 30px; }
#slide-conclusion .h-r4 .h-card .h-title { --hv-title-size: 64px; }
#slide-conclusion .cl-message { display: block; margin: 0; font-size: 30px; line-height: 1.48; }
#slide-conclusion .cl-kicker { display: block; margin: 0 0 12px; font: 700 22px/1.2 var(--font-text); letter-spacing: .12em; text-transform: uppercase; color: var(--accent-light); }
#slide-conclusion .cl-w { display: inline-block; }
/* Cartes de gauche (pistes, limites) : colonne de la hauteur de la carte vert profond */
#slide-conclusion .cl-side { position: absolute; z-index: 5; left: 108px; top: 150px; width: 820px; height: 780px; display: flex; flex-direction: column; justify-content: space-between; pointer-events: none; }
#slide-conclusion .cl-card { position: relative; box-sizing: border-box; margin: 0; padding: 28px 34px 30px; border-radius: 24px; background: #fff; pointer-events: auto;
  box-shadow: 0 20px 50px rgba(3, 40, 20, .28), 0 2px 8px rgba(3, 40, 20, .12); }
#slide-conclusion .cl-head { margin: 0 0 16px; font: 700 26px/1.2 var(--font-text); letter-spacing: .04em; color: var(--deep); }
#slide-conclusion .cl-head small { font: 500 22px/1.2 var(--font-text); letter-spacing: 0; color: var(--text-soft); margin-left: 8px; }
#slide-conclusion .cl-list, #slide-conclusion .cl-chips { list-style: none; margin: 0; padding: 0; }
#slide-conclusion .cl-list { display: grid; row-gap: 10px; }
/* piste : une ligne de la carte, qui s'agrandit au survol */
#slide-conclusion .cl-item { display: flex; align-items: center; gap: 20px; padding: 13px 22px 13px 18px; border-radius: 16px; background: rgba(100, 139, 51, .1);
  font: 400 26px/1.3 var(--font-text); color: #000; cursor: default; scale: var(--cl-s, 1); transform-origin: 50% 50%;
  transition: scale .4s var(--ease-spring), background-color .3s ease, box-shadow .3s ease, opacity .3s ease; }
#slide-conclusion .cl-ic { flex: 0 0 auto; width: 38px; height: 38px; font-size: 38px; color: var(--olive); display: block; }
#slide-conclusion .cl-ic svg { display: block; width: 1em; height: 1em; }
#slide-conclusion .cl-t { flex: 1 1 auto; text-wrap: pretty; }
/* limite : une pastille */
#slide-conclusion .cl-chips { display: flex; flex-wrap: wrap; gap: 12px 12px; }
#slide-conclusion .cl-chip { padding: 9px 20px; border-radius: 999px; border: 2px solid rgba(185, 120, 45, .5); background: rgba(185, 120, 45, .12);
  font: 500 23px/1.25 var(--font-text); color: #000; cursor: default; scale: var(--cl-s, 1); transform-origin: 50% 50%;
  transition: scale .4s var(--ease-spring), background-color .3s ease, box-shadow .3s ease, opacity .3s ease; }
/* survol / focus : l'élément grandit, les autres s'estompent un peu */
#slide-conclusion .cl-item:hover, #slide-conclusion .cl-item:focus-visible { --cl-s: 1.045; background: rgba(100, 139, 51, .2); box-shadow: 0 10px 26px rgba(5, 40, 20, .18); position: relative; z-index: 2; }
#slide-conclusion .cl-chip:hover, #slide-conclusion .cl-chip:focus-visible { --cl-s: 1.09; background: var(--accent-light); box-shadow: 0 8px 20px rgba(5, 40, 20, .18); position: relative; z-index: 2; }
#slide-conclusion .cl-list:has(.cl-item:hover) .cl-item:not(:hover), #slide-conclusion .cl-chips:has(.cl-chip:hover) .cl-chip:not(:hover) { opacity: .62; }
#slide-conclusion .cl-item:focus-visible, #slide-conclusion .cl-chip:focus-visible { outline: 4px solid var(--olive); outline-offset: 3px; }
#slide-conclusion .h-leaf--br.cl-leaf { left: 1708px; top: 832px; width: 170px; height: 223px; z-index: 12; }
`,
    create(ctx) {
      const D = ctx.data[SPEC_ID];
      if (!D) throw new Error('data/conclusion.js manquant (ATAY.data.conclusion).');
      const H = ATAY.shared.harvest, kit = ctx.kit;
      const leafIcon = ATAY.icons ? ATAY.icons.leaf : '';

      const pistes = splitLabel(D.pistes.label);
      const piste = D.pistes.items.map((t, i) =>
        `<li class="cl-item" tabindex="0" data-anim="rise" data-from="1" data-delay="${STEP.item.start + i * STEP.item.each}" data-dur="${STEP.item.dur}">` +
          `<span class="cl-ic" aria-hidden="true">${leafIcon}</span><span class="cl-t">${esc(t)}</span></li>`).join('');
      const limites = D.limites.items.map((t, i) =>
        `<li class="cl-chip" tabindex="0" data-anim="pop" data-from="2" data-delay="${STEP.chip.start + i * STEP.chip.each}" data-dur="${STEP.chip.dur}">${esc(t)}</li>`).join('');
      const side = `<div class="cl-side">` +
        `<section class="cl-card cl-card--pistes" aria-label="${esc(D.pistes.label)}" data-anim="left" data-ease="spring" data-from="1" data-dur="${STEP.card.dur}">` +
          `<h2 class="cl-head">${esc(pistes.main)}${pistes.note ? ` <small>${esc(pistes.note)}</small>` : ''}</h2><ul class="cl-list">${piste}</ul></section>` +
        `<section class="cl-card cl-card--limites" aria-label="${esc(D.limites.label)}" data-anim="rise" data-from="2" data-dur="${STEP.card.dur}">` +
          `<h2 class="cl-head">${esc(D.limites.label)}</h2><ul class="cl-chips">${limites}</ul></section></div>`;
      const leaf = `<div class="h-leaf h-leaf--br cl-leaf" aria-hidden="true" data-anim="fade" data-delay="1500" data-dur="1" data-fx="leaf" data-fx-from="br" data-loop="sway" data-loop-amp="2.6" data-parallax="0.045">` +
        `<img src="${kit.asset('img/leaf.webp')}" alt="" draggable="false"></div>`;

      ctx.root.innerHTML = H.r4({
        id: SPEC_ID,
        photo: { key: 'hist-diffusion', pos: '38% 50%' },
        title: esc(D.meta.title),
        paras: [`<span class="cl-kicker">${esc(D.message.label)}</span><span class="cl-message">${wordsHtml(D.message.text, MESSAGE.start, MESSAGE.each, MESSAGE.dur)}</span>`],
        textSize: 30
      }).replace(/<\/div>$/, side + leaf + '</div>');
      const kitHandle = H.activate(ctx.root, ctx);

      // toute la chorégraphie est déclarative (data-anim / data-from du moteur et effets data-fx du kit HARVEST) : seul le nettoyage du kit reste à faire
      return { destroy() { kitHandle.destroy(); } };
    }
  });
})();
