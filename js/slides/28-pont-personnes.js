/* ATAY — slide-passerelle « pont-personnes » : des pourcentages aux personnes (avant diabete ; en version complète après « sante »).
 * Phrase : mots du script oral de la slide diabète (« Derrière les pourcentages, il y a des personnes. »).
 * Visuel « de → vers » : un « % » olive devient, par une flèche pointillée, une grille de silhouettes qui apparaissent en cascade.
 * Sujet de santé : sobre et respectueux — silhouettes neutres, une seule couleur, AUCUN chiffre ni proportion (pas de silhouette mise en
 * évidence, pas de nombre affiché). Gabarit : js/slides/_shared-pont.js.
 * Interaction : une silhouette survolée se soulève et passe au vert profond ; clic sur le visuel = rejoue l'animation. */
(function () {
  'use strict';
  const NB = ' ';
  const COLS = 8, ROWS = 2;
  /** Hauteurs relatives (adultes de tailles variées) et silhouettes alternées : valeurs fixes, l'état final reste déterministe. */
  const HEIGHTS = [1, .94, 1.05, .97, 1.02, .91, 1.06, .96, .95, 1.04, .92, 1, 1.06, .93, 1.03, .98];
  const BODY = ['a', 'b', 'a', 'a', 'b', 'a', 'b', 'a', 'a', 'b', 'a', 'b', 'a', 'a', 'b', 'a'];

  /** Silhouette (pictogramme) dans un cadre 64 × 128 : variante « a » (pantalon) ou « b » (robe). Couleur = currentColor. */
  const PERSON = {
    a: '<circle cx="32" cy="15" r="13"/><rect x="16" y="34" width="32" height="50" rx="13"/><rect x="4" y="38" width="11" height="42" rx="5.5"/><rect x="49" y="38" width="11" height="42" rx="5.5"/><rect x="18" y="76" width="12" height="50" rx="6"/><rect x="34" y="76" width="12" height="50" rx="6"/>',
    b: '<circle cx="32" cy="15" r="13"/><path d="M22 34h20q7 0 9 8l8 42q1 5-4 5H9q-5 0-4-5l8-42q2-8 9-8z"/><rect x="1" y="40" width="10" height="38" rx="5"/><rect x="53" y="40" width="10" height="38" rx="5"/><rect x="22" y="86" width="9" height="40" rx="4.5"/><rect x="33" y="86" width="9" height="40" rx="4.5"/>'
  };

  ATAY.defineSlide(ATAY.shared.pont.slide({
    id: 'pont-personnes',
    short: 'Des pourcentages aux personnes',
    kicker: 'DES POURCENTAGES AUX PERSONNES',
    phrase: 'Derrière les pourcentages, il y a des personnes.',
    accent: 'des personnes.',
    precision: 'Combien d\'adultes vivent avec le diabète en Mauritanie' + NB + '?',
    decor: { leaf: 'r', block: 'l' },
    visual: {
      css: P => `
${P} .pe-pct { position: absolute; left: 0; top: 36px; width: 300px; height: 300px; border-radius: 40px; background: var(--olive); color: #fff; box-shadow: 0 18px 40px rgba(5,40,20,.2); }
${P} .pe-pct b { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font: 400 214px/1 var(--font-title); padding-bottom: 14px; }
${P} .pe-pill { position: absolute; top: 352px; padding: 9px 24px 11px; border-radius: 999px; background: #EAF1DD; color: var(--deep); font: 700 28px/1 var(--font-text); white-space: nowrap; }
${P} .pe-grid { position: absolute; left: 596px; top: 0; width: 852px; height: 344px; display: grid; grid-template-columns: repeat(${COLS}, 1fr); grid-template-rows: repeat(${ROWS}, 1fr); align-items: end; justify-items: center; }
${P} .pe-person { display: block; position: relative; padding-bottom: 6px; color: var(--olive); transition: translate .22s var(--ease-spring), color .2s ease; }
${P} .pe-person svg { display: block; width: 100%; height: 100%; fill: currentColor; }
${P} .pe-person:hover { translate: 0 -10px; color: var(--deep); }
`,
      html() {
        const people = [];
        for (let i = 0; i < COLS * ROWS; i++) {
          const h = Math.round(142 * HEIGHTS[i]);
          people.push(`<i class="pe-person" aria-hidden="true" data-i="${i}" style="height:${h}px;width:${Math.round(h / 2)}px"><svg viewBox="0 0 64 128" preserveAspectRatio="xMidYMax meet" focusable="false">${PERSON[BODY[i]]}</svg></i>`);
        }
        return `
      <div class="pe-pct" aria-hidden="true"><b>%</b></div>
      <span class="pe-pill" style="left:0">Les pourcentages</span>
      <div class="pe-grid" role="img" aria-label="Une grille de silhouettes : des adultes">${people.join('')}</div>
      <span class="pe-pill" style="left:596px">Les personnes</span>`;
      },
      setup(ctx, host, H) {
        const { anim } = ctx, bag = H.bag, C = ctx.charts.colors;
        const $ = s => host.querySelector(s);
        const pct = $('.pe-pct'), pills = Array.from(host.querySelectorAll('.pe-pill')), people = Array.from(host.querySelectorAll('.pe-person'));
        const arrow = H.arrow(host, { x: 322, y: 120, w: 252, h: 120, d: 'M 2 78 C 70 8, 170 8, 246 64', color: C.olive, width: 6 });

        return {
          play(t0) {
            const E = H.EASE_OUT;
            bag.waapi(pct, [{ opacity: 0, scale: .5, rotate: '-10deg' }, { opacity: 1, scale: 1, rotate: '0deg' }], { duration: 700, delay: t0, easing: 'cubic-bezier(.34,1.56,.64,1)' });
            bag.waapi(pills[0], [{ opacity: 0, translate: '0 14px' }, { opacity: 1, translate: '0 0' }], { duration: 520, delay: t0 + 450, easing: E });
            arrow.play(bag, ctx, t0 + 650, 720);
            // les silhouettes entrent en cascade, de gauche à droite puis de haut en bas : elles « sortent » de la flèche
            people.forEach((p, i) => bag.waapi(p, [{ opacity: 0, translate: '-26px 22px', scale: .55 }, { opacity: 1, translate: '0 0', scale: 1 }],
              { duration: 560, delay: t0 + 1150 + i * 55, easing: 'cubic-bezier(.34,1.4,.64,1)' }));
            bag.waapi(pills[1], [{ opacity: 0, translate: '0 14px' }, { opacity: 1, translate: '0 0' }], { duration: 520, delay: t0 + 1150 + people.length * 55, easing: E });
          }
        };
      }
    }
  }));
})();
