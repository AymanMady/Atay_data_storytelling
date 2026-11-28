/* ATAY — slide-passerelle « pont-verres » : vers la conclusion (avant synthese).
 * Phrase : transition du script oral (« Vidons maintenant nos trois verres. »). Visuel : les trois verres de thé alignés, sous chacun SA
 * question d'origine (ATAY.sections[1..3] : titre et question lus dans js/order.js, jamais retapés) ; ils se vident l'un après l'autre
 * en cascade (le niveau baisse : la mousse d'abord, puis le thé). État final = verres vidés (il ne reste qu'un fond de thé et le contour fantôme) ; le liquide est une
 * image rognée par clip-path (js/slides/_shared-pont.js). Aucune étape.
 * Interaction : un verre survolé se soulève et son titre passe en olive ; clic sur le visuel = rejoue le vidage. */
(function () {
  'use strict';
  const NB = ' ';
  const GLASS_H = 292, GLASS_W = Math.round(GLASS_H * 242 / 372);       // le verre garde son rapport 242 × 372
  const COL_W = 1448 / 3;                                                // 3 colonnes égales

  ATAY.defineSlide(ATAY.shared.pont.slide({
    id: 'pont-verres',
    short: 'Pour conclure',
    kicker: 'POUR CONCLURE',
    phrase: 'Vidons maintenant nos trois verres.',
    accent: 'trois verres.',
    precision: 'Trois questions, trois réponses.',
    decor: { leaf: 'tl', block: 'tr' },
    visual: {
      region: { top: 520, height: 470 },
      css: P => `
${P} .pv-col { position: absolute; top: 0; width: ${COL_W}px; height: 100%; text-align: center; outline: none; }
${P} .pv-glass { position: absolute; left: ${(COL_W - GLASS_W) / 2}px; top: 0; width: ${GLASS_W}px; height: ${GLASS_H}px; transition: translate .3s var(--ease-spring); }
${P} .pv-glass .pg-ghost { opacity: .12; }
${P} .pv-col:hover .pv-glass, ${P} .pv-col:focus-visible .pv-glass { translate: 0 -12px; }
${P} .pv-label { position: absolute; left: 0; right: 0; top: ${GLASS_H + 26}px; margin: 0; font: 400 42px/1.1 var(--font-title); color: #000; transition: color .25s ease; }
${P} .pv-q { position: absolute; left: 24px; right: 24px; top: ${GLASS_H + 86}px; margin: 0; font: 500 30px/40px var(--font-text); color: var(--text-soft); text-wrap: balance; }
${P} .pv-col:hover .pv-label, ${P} .pv-col:focus-visible .pv-label { color: var(--olive); }
${P} .pv-col:focus-visible { box-shadow: 0 0 0 4px #fff, 0 0 0 8px var(--olive); border-radius: 16px; }
`,
      html(ctx, H) {
        const kit = ctx.kit, sections = ATAY.sections.filter(s => s.n >= 1 && s.n <= 3);          // les trois verres : label + question
        return sections.map((s, i) => `
      <div class="pv-col" style="left:${i * COL_W}px" tabindex="0" role="group" aria-label="${kit.esc(s.label)} : ${kit.esc(s.q)}">
        ${H.glassHtml('pv-glass', '', H.LEVEL.dregs)}
        <p class="pv-label">${kit.esc(s.label)}</p><p class="pv-q">${kit.esc(s.q)}</p>
      </div>`).join('');
      },
      setup(ctx, host, H) {
        const bag = H.bag, E = H.EASE_OUT;
        const cols = Array.from(host.querySelectorAll('.pv-col'));
        return {
          play(t0) {
            cols.forEach((c, i) => {
              const glass = c.querySelector('.pv-glass'), liquid = c.querySelector('.pg-liquid'), label = c.querySelector('.pv-label'), q = c.querySelector('.pv-q');
              // 1. le verre apparaît plein (montée douce), son titre et sa question entrent
              bag.waapi(glass, [{ opacity: 0, translate: '0 34px' }, { opacity: 1, translate: '0 0' }], { duration: 650, delay: t0 + i * 170, easing: E });
              bag.waapi(label, [{ opacity: 0, translate: '0 18px' }, { opacity: 1, translate: '0 0' }], { duration: 600, delay: t0 + 350 + i * 170, easing: E });
              bag.waapi(q, [{ opacity: 0, translate: '0 18px' }, { opacity: 1, translate: '0 0' }], { duration: 600, delay: t0 + 480 + i * 170, easing: E });
              // 2. les verres se vident l'un après l'autre : plein pendant l'apparition (fill « backwards »), puis le niveau baisse
              bag.waapi(liquid, H.fillKeyframes(true, H.LEVEL.dregs), { duration: 1300, delay: t0 + 900 + i * 420, easing: 'linear' });
            });
          }
        };
      }
    }
  }));
})();
