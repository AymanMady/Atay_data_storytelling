/* ATAY — slide-passerelle « pont-histoire » : de l'histoire du thé aux chiffres (juste après histoire-5).
 * Phrase-question reliant le récit (photo « Le rituel ») aux données (mini-courbe « Les chiffres » : tonnes de thé importées 2015–2025,
 * série ATAY.data['the-importations'].tea — rien n'est recopié). Gabarit : js/slides/_shared-pont.js.
 * Entrée : photo révélée par un masque, flèche pointillée qui se dessine, carte blanche, puis la courbe se trace à la fin.
 * Interaction : survol / focus d'un point de la courbe = info-bulle (année, tonnes, variation) ; clic sur le visuel = rejoue l'animation. */
(function () {
  'use strict';
  const NB = ' ';

  ATAY.defineSlide(ATAY.shared.pont.slide({
    id: 'pont-histoire',
    short: 'De la tradition aux chiffres',
    kicker: 'DE LA TRADITION AUX CHIFFRES',
    phrase: 'Et aujourd\'hui' + NB + '? Combien de thé entre dans le pays' + NB + '?',
    accent: 'Combien de thé',
    precision: 'On passe du récit aux chiffres' + NB + ': les tonnes importées, de 2015 à 2025.',
    decor: { leaf: 'tl', block: 'tr' },
    visual: {
      /* Géométrie (px, relatifs au visuel 1448 × 400) : photo à gauche, flèche, carte du graphique à droite. */
      css: P => `
${P} .ph-back { position: absolute; left: -18px; top: 38px; width: 560px; height: 350px; border-radius: 24px; background: var(--olive); }
${P} .ph-photo { position: absolute; left: 0; top: 20px; width: 560px; height: 350px; border-radius: 24px; overflow: hidden; box-shadow: 0 18px 44px rgba(5,40,20,.18); }
${P} .ph-photo img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 62% 45%; display: block; user-select: none; -webkit-user-drag: none; }
${P} .ph-pill { position: absolute; padding: 9px 24px 11px; border-radius: 999px; font: 700 28px/1 var(--font-text); letter-spacing: .01em; white-space: nowrap; }
${P} .ph-pill--photo { left: 22px; bottom: 22px; background: rgba(255,255,255,.94); color: var(--deep); }
${P} .ph-pill--chart { left: 26px; top: 22px; background: #EAF1DD; color: var(--deep); }
${P} .ph-card { position: absolute; left: 800px; top: 20px; width: 648px; height: 350px; border-radius: 24px; background: #fff; border: 1.5px solid #DDE6CC; box-shadow: 0 18px 44px rgba(5,40,20,.12); }
${P} .ph-chart { position: absolute; inset: 0; }
${P} .ph-dot { transition: r .2s ease; cursor: pointer; outline: none; }
${P} .ph-dot.is-hover, ${P} .ph-dot:focus-visible { r: 11; }
${P} .ph-hit:focus-visible { stroke: var(--olive); stroke-width: 3; }
${P} .atay-tip div { margin-top: 3px; white-space: nowrap; }
${P} .atay-tip .note { margin-top: 6px; padding-top: 6px; border-top: 1px solid var(--grid); font-size: 22px; color: var(--text-soft); }
`,
      html(ctx) {
        const kit = ctx.kit, photo = kit.asset('img/hist-tradition.jpg');
        return `
      <div class="ph-back" aria-hidden="true"></div>
      <div class="ph-photo"><img src="${photo}" alt="Une femme sert le thé dans une case en paille" draggable="false"><span class="ph-pill ph-pill--photo">Le rituel</span></div>
      <div class="ph-card"><span class="ph-pill ph-pill--chart">Les chiffres</span><div class="ph-chart"></div></div>`;
      },
      setup(ctx, host, H) {
        const { d3, kit, charts } = ctx, C = charts.colors, bag = H.bag;
        const D = ctx.data['the-importations'], tea = D.tea, last = tea.length - 1;
        const $ = s => host.querySelector(s);

        /* ── mini-courbe D3 : tonnes de thé importées, 2015–2025 (zéro en bas, comme le graphique complet) ── */
        const W = 648, Ht = 350, M = { top: 100, right: 86, bottom: 64, left: 78 };
        const c = charts.svg($('.ph-chart'), { w: W, h: Ht, margin: M, label: 'Importations de thé de 2015 à 2025 : de ' + kit.fr(tea[0].tonnes) + ' à ' + kit.fr(tea[last].tonnes) + ' tonnes' });
        const x = d3.scaleLinear().domain([tea[0].year, tea[last].year]).range([0, c.iw]);
        const y = d3.scaleLinear().domain([D.meta.axis.y.min, D.meta.axis.y.max]).range([c.ih, 0]);
        const xt = D.meta.axis.x.tickLabels;
        c.svg.attr('width', '100%').attr('height', '100%');

        const base = c.g.append('g').attr('class', 'ph-base');
        base.append('line').attr('x1', -14).attr('x2', c.iw + 14).attr('y1', c.ih).attr('y2', c.ih).attr('stroke', C.axis).attr('stroke-width', 2);
        [tea[0], tea[last]].forEach(d => charts.label(base, { x: x(d.year), y: c.ih + 34, text: xt[d.year], size: 22, weight: 500, anchor: 'middle', color: C.text, halo: false }));

        const area = c.g.append('path').attr('class', 'ph-area').datum(tea)
          .attr('d', d3.area().x(d => x(d.year)).y0(c.ih).y1(d => y(d.tonnes)).curve(d3.curveMonotoneX)).attr('fill', C.sage).attr('fill-opacity', .28);
        const line = c.g.append('path').attr('class', 'ph-line').datum(tea)
          .attr('d', d3.line().x(d => x(d.year)).y(d => y(d.tonnes)).curve(d3.curveMonotoneX))
          .attr('fill', 'none').attr('stroke', C.tea).attr('stroke-width', 6).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
        const dots = c.g.append('g').attr('class', 'ph-dots').selectAll('circle').data(tea).join('circle').attr('class', 'ph-dot')
          .attr('cx', d => x(d.year)).attr('cy', d => y(d.tonnes)).attr('r', (d, i) => (i === last ? 9 : 6.5))
          .attr('fill', (d, i) => (i === last ? C.accent : C.tea)).attr('stroke', '#fff').attr('stroke-width', 2.5)
          .attr('data-year', d => d.year).attr('data-value', d => d.tonnes);
        // valeurs de départ et d'arrivée (étiquettes de la figure d'origine : D.tea[].label)
        const labs = c.g.append('g').attr('class', 'ph-labels');
        charts.label(labs, { x: x(tea[0].year) - 8, y: y(tea[0].tonnes) + 38, text: tea[0].label, size: 24, weight: 700, color: C.tea, anchor: 'start' }).attr('data-year', tea[0].year);
        charts.label(labs, { x: x(tea[last].year) + 6, y: y(tea[last].tonnes) - 26, text: tea[last].label, size: 24, weight: 700, color: C.accent, anchor: 'middle' }).attr('data-year', tea[last].year);

        // zones de survol agrandies (18 px) : info-bulle riche, accessible au clavier
        const tipHtml = d => '<b>' + d.year + (d.provisional ? '*' : '') + '</b><div>' + kit.esc(d.label) + ' de thé importées</div>'
          + (d.varLabel ? '<div>' + kit.esc(d.varLabel) + ' sur un an</div>' : '') + (d.provisional ? '<div class="note">' + kit.esc(D.meta.provisionalNote) + '</div>' : '');
        const hits = c.g.append('g').attr('class', 'ph-hits').selectAll('circle').data(tea).join('circle').attr('class', 'ph-hit')
          .attr('cx', d => x(d.year)).attr('cy', d => y(d.tonnes)).attr('r', 20).attr('fill', 'transparent').attr('data-year', d => d.year).style('cursor', 'pointer');
        charts.bindTip(hits, tipHtml, ctx.tooltip, { hoverClass: 'is-hover' });
        hits.on('pointerenter.dot focus.dot', function (e, d) { dots.filter(q => q === d).classed('is-hover', true); })
          .on('pointerleave.dot blur.dot', function () { dots.classed('is-hover', false); });

        /* ── flèche pointillée du rituel vers les chiffres (entre la photo et la carte) ── */
        const arrow = H.arrow(host, { x: 584, y: 120, w: 204, h: 100, d: 'M 2 70 C 60 8, 142 8, 200 66', color: C.olive, width: 6 });

        return {
          /** Chorégraphie (ms nominales après t0) : photo → flèche → carte → la courbe se trace à la fin. */
          play(t0) {
            const back = $('.ph-back'), photo = $('.ph-photo'), pillP = $('.ph-pill--photo'), card = $('.ph-card'), pillC = $('.ph-pill--chart');
            bag.waapi(back, [{ opacity: 0, translate: '-34px 26px' }, { opacity: 1, translate: '0px 0px' }], { duration: 750, delay: t0, easing: H.EASE_OUT });
            bag.waapi(photo, [{ clipPath: 'inset(0 100% 0 0 round 24px)' }, { clipPath: 'inset(0 0 0 0 round 24px)' }], { duration: 850, delay: t0 + 80, easing: 'cubic-bezier(.65,0,.35,1)' });
            bag.waapi(photo.querySelector('img'), [{ scale: 1.14 }, { scale: 1 }], { duration: 1300, delay: t0 + 80, easing: H.EASE_OUT });
            bag.waapi(pillP, [{ opacity: 0, translate: '0 14px' }, { opacity: 1, translate: '0 0' }], { duration: 520, delay: t0 + 640, easing: H.EASE_OUT });
            arrow.play(bag, ctx, t0 + 450, 640);
            bag.waapi(card, [{ opacity: 0, translate: '0 30px' }, { opacity: 1, translate: '0 0' }], { duration: 700, delay: t0 + 620, easing: H.EASE_OUT });
            bag.waapi(pillC, [{ opacity: 0, translate: '0 10px' }, { opacity: 1, translate: '0 0' }], { duration: 500, delay: t0 + 1020, easing: H.EASE_OUT });
            bag.add(charts.fade(base.node(), { delay: t0 + 1080, dur: 500 }));
            // la courbe se trace à la fin : le trait, l'aire sous la courbe, les points au passage du trait, puis les valeurs
            const DRAW = 1200, T_LINE = t0 + 1280;
            bag.add(charts.drawLine(line.node(), { delay: T_LINE, dur: DRAW, ease: 'inOut' }));
            bag.add(charts.fade(area.node(), { delay: T_LINE + 500, dur: 800 }));
            bag.add(charts.pop(dots, { delay: T_LINE + 80, dur: 420, stagger: DRAW / (tea.length + 1) }));
            bag.add(charts.fade(labs.node(), { delay: T_LINE + DRAW - 250, dur: 500 }));
          }
        };
      }
    }
  }));
})();
