/* ATAY — slide-passerelle « pont-prix » : des fournisseurs aux prix (avant prix-2020 ; en version complète après « concentration »).
 * Phrase adaptée de la transition du script oral (« Concentrés, d'accord. Mais combien cela nous coûte-t-il ? »).
 * Visuel « de → vers » : à gauche une mini-carte du monde (data/world.js, ATAY.data.world) avec deux arcs vers la Mauritanie
 * (Chine pour le thé, Brésil pour le sucre : origines de ATAY.data.fournisseurs), à droite une étiquette « $ » qui se balance ;
 * un trait pointillé relie les deux. Gabarit : js/slides/_shared-pont.js.
 * Interaction : survol / focus d'un arc = part du fournisseur (data/pont.js) ; survol de l'étiquette = facture 2024 en M USD ;
 * clic sur le visuel = rejoue l'animation. */
(function () {
  'use strict';
  const NB = ' ';

  ATAY.defineSlide(ATAY.shared.pont.slide({
    id: 'pont-prix',
    short: 'Des fournisseurs aux prix',
    kicker: 'DES FOURNISSEURS AUX PRIX',
    phrase: 'Nous savons qui nous fournit. Combien cela nous coûte-t-il' + NB + '?',
    accent: 'Combien cela nous coûte-t-il' + NB + '?',
    precision: 'On passe des routes commerciales à la facture, en dollars courants.',
    decor: { leaf: 'tl', block: 'br' },
    textTop: 84,
    phraseSize: 84, phraseLine: 94,
    visual: {
      css: P => `
${P} .pp-map { position: absolute; left: 0; top: 14px; width: 868px; height: 372px; border-radius: 24px; background: #fff; border: 1.5px solid #DDE6CC; box-shadow: 0 18px 44px rgba(5,40,20,.12); overflow: hidden; }
${P} .pp-map svg { position: absolute; inset: 0; width: 100%; height: 100%; }
${P} .pp-land { fill: #E4DFCC; stroke: #fff; stroke-width: .7; }
${P} .pp-land.is-supplier { fill: #CBD9B8; }
${P} .pp-land.is-mrt { fill: var(--accent); stroke: var(--accent); stroke-width: 1.4; }
${P} .pp-arc { fill: none; stroke-linecap: round; }
${P} .pp-arc-hit { fill: none; stroke: transparent; stroke-width: 30; cursor: pointer; outline: none; }
${P} .pp-arc-hit:focus-visible { stroke: rgba(100,139,51,.25); }
${P} .pp-arc.is-hover { stroke-width: 9; }
${P} .pp-tag { position: absolute; left: 1086px; top: 24px; width: 250px; height: 352px; transform-origin: 50% 12%; outline: none; cursor: pointer; }
${P} .pp-tag svg { display: block; width: 100%; height: 100%; overflow: visible; filter: drop-shadow(0 16px 20px rgba(5,40,20,.22)); }
${P} .pp-tag:focus-visible { outline: 4px solid var(--olive); outline-offset: 8px; border-radius: 20px; }
${P} .atay-tip div { margin-top: 3px; white-space: nowrap; }
${P} .atay-tip .tr { color: var(--accent); font-weight: 700; }
`,
      html() {
        // étiquette de prix (SVG 250 × 352) : ficelle, corps vert profond à pointe haute, trou, couture pointillée, « $ » en Vidaloka
        const tag = `<svg viewBox="0 0 250 352" aria-hidden="true" focusable="false">
          <path d="M125 44 C 84 -26, 176 -26, 125 44" fill="none" stroke="#648B33" stroke-width="5" stroke-linecap="round"/>
          <path d="M40 92 L100 44 Q125 26 150 44 L210 92 Q224 104 224 122 L224 316 Q224 342 198 342 L52 342 Q26 342 26 316 L26 122 Q26 104 40 92 Z" fill="#05602D"/>
          <circle cx="125" cy="78" r="12" fill="#fff"/>
          <path d="M48 126 L48 316 Q48 322 54 322 L196 322 Q202 322 202 316 L202 126 Q202 120 196 120 L54 120 Q48 120 48 126 Z" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="2.5" stroke-dasharray="3 9" stroke-linecap="round"/>
          <text x="125" y="276" text-anchor="middle" font-family="Vidaloka, serif" font-size="176" fill="#fff">$</text></svg>`;
        return `
      <div class="pp-map"></div>
      <div class="pp-tag" data-loop="sway" data-loop-amp="3" tabindex="0" role="img" aria-label="Étiquette de prix en dollars">${tag}</div>`;
      },
      setup(ctx, host, H) {
        const { d3, kit, charts } = ctx, C = charts.colors, bag = H.bag;
        const W = ctx.data['world'], F = ctx.data['fournisseurs'], PR = ctx.data['pont'].prix;
        const $ = s => host.querySelector(s);
        const mapEl = $('.pp-map'), tag = $('.pp-tag');
        const MAP_W = 868, MAP_H = 372;

        /* ── fond de carte : projection Equal Earth ajustée au cadre (Antarctique exclu des données) ── */
        // cadrage : du Pacifique ouest (−128°) à l'Asie de l'Est (158°), de l'Arctique (76°N) à l'Amérique du Sud (−52°) ; ce qui dépasse est rogné par la carte
        const projection = d3.geoEqualEarth().fitExtent([[10, 10], [MAP_W - 10, MAP_H - 8]], { type: 'MultiPoint', coordinates: [[-128, 12], [158, 12], [0, 76], [0, -52]] });
        const path = d3.geoPath(projection);
        const svg = d3.select(mapEl).append('svg').attr('viewBox', '0 0 ' + MAP_W + ' ' + MAP_H).attr('role', 'img')
          .attr('aria-label', 'Carte du monde : le thé vient de Chine, le sucre du Brésil, vers la Mauritanie');
        const land = svg.append('g').attr('class', 'pp-lands');
        const flow = iso => F.flows.find(f => f.iso3 === iso);
        const BRA = flow('BRA'), CHN = flow('CHN'), MRT = F.mauritania;
        land.selectAll('path').data(W.features).join('path').attr('class', f => 'pp-land' + (f.id === 'MRT' ? ' is-mrt' : (f.id === BRA.iso3 || f.id === CHN.iso3) ? ' is-supplier' : ''))
          .attr('d', path).attr('data-iso', f => f.id);

        /* ── deux arcs vers la Mauritanie : thé (Chine) et sucre (Brésil) ; points d'origine et étiquettes ── */
        const mrtXY = projection([MRT.origin.lon, MRT.origin.lat]);
        const arcSpec = [
          { f: BRA, color: C.sugar, text: 'Brésil' + NB + '· sucre', share: PR.brazilSugarSharePct, product: 'sucre', lab: { dx: 4, dy: 40, anchor: 'middle' } },
          { f: CHN, color: C.tea, text: 'Chine' + NB + '· thé', share: PR.chinaTeaSharePct, product: 'thé', lab: { dx: 0, dy: 38, anchor: 'middle' } }
        ].map(a => {
          const p0 = projection([a.f.origin.lon, a.f.origin.lat]), mid = [(p0[0] + mrtXY[0]) / 2, (p0[1] + mrtXY[1]) / 2];
          let dx = mrtXY[0] - p0[0], dy = mrtXY[1] - p0[1]; const len = Math.hypot(dx, dy);
          let nx = -dy / len, ny = dx / len; if (ny > 0) { nx = -nx; ny = -ny; }          // l'arc se bombe vers le haut (nord)
          const k = len * 0.3, ctrl = [mid[0] + nx * k, mid[1] + ny * k];
          return Object.assign(a, { p0, d: 'M' + p0[0].toFixed(1) + ',' + p0[1].toFixed(1) + ' Q' + ctrl[0].toFixed(1) + ',' + ctrl[1].toFixed(1) + ' ' + mrtXY[0].toFixed(1) + ',' + mrtXY[1].toFixed(1) });
        });
        const gArcs = svg.append('g').attr('class', 'pp-arcs');
        const arcs = gArcs.selectAll('path.pp-arc').data(arcSpec).join('path').attr('class', 'pp-arc').attr('d', a => a.d).attr('stroke', a => a.color).attr('stroke-width', 7)
          .attr('data-iso', a => a.f.iso3).attr('data-product', a => a.product);
        const origins = svg.append('g').attr('class', 'pp-origins').selectAll('circle').data(arcSpec).join('circle').attr('cx', a => a.p0[0]).attr('cy', a => a.p0[1]).attr('r', 10)
          .attr('fill', a => a.color).attr('stroke', '#fff').attr('stroke-width', 3);
        const mrtDot = svg.append('circle').attr('class', 'pp-mrt').attr('cx', mrtXY[0]).attr('cy', mrtXY[1]).attr('r', 11).attr('fill', C.accent).attr('stroke', '#fff').attr('stroke-width', 3);
        const labels = svg.append('g').attr('class', 'pp-labels');
        arcSpec.forEach(a => charts.label(labels, { x: a.p0[0] + a.lab.dx, y: a.p0[1] + a.lab.dy, text: a.text, size: 24, weight: 700, color: a.color, anchor: a.lab.anchor, haloWidth: 7 }));
        charts.label(labels, { x: mrtXY[0] + 16, y: mrtXY[1] + 40, text: MRT.country, size: 24, weight: 700, color: C.accent, anchor: 'start', haloWidth: 7 });

        // survol d'un arc : part du fournisseur dans la valeur importée 2020–2025 (data/pont.js)
        const tipArc = a => '<b>' + kit.esc(a.f.country) + ' — ' + a.product + '</b><div class="tr">' + kit.fr(a.share, 1) + kit.NBSP + '% de la valeur importée de ' + a.product + '</div><div>' + PR.period + ', valeurs déclarées par la Mauritanie</div>';
        const hits = gArcs.selectAll('path.pp-arc-hit').data(arcSpec).join('path').attr('class', 'pp-arc-hit').attr('d', a => a.d).attr('data-iso', a => a.f.iso3);
        charts.bindTip(hits, tipArc, ctx.tooltip);
        hits.on('pointerenter.arc focus.arc', (e, a) => arcs.filter(q => q === a).classed('is-hover', true)).on('pointerleave.arc blur.arc', () => arcs.classed('is-hover', false));

        // étiquette de prix : la facture 2024 thé + sucre (data/pont.js)
        const tipTag = () => '<b>Étiquette de prix</b><div>En ' + PR.year + ', thé + sucre importés :</div><div class="tr">' + kit.fr(PR.factureMusd) + kit.NBSP + 'M' + kit.NBSP + 'USD</div><div>dollars courants</div>';
        charts.bindTip(d3.select(tag), tipTag, ctx.tooltip);

        // flèche pointillée de la carte vers l'étiquette
        const arrow = H.arrow(host, { x: 884, y: 168, w: 188, h: 84, d: 'M 2 52 C 56 8, 128 8, 184 46', color: C.olive, width: 6 });

        return {
          play(t0) {
            const E = H.EASE_OUT;
            bag.waapi(mapEl, [{ opacity: 0, translate: '0 30px' }, { opacity: 1, translate: '0 0' }], { duration: 700, delay: t0, easing: E });
            bag.add(charts.fade(land.node(), { delay: t0 + 250, dur: 700 }));
            bag.add(charts.pop(mrtDot, { delay: t0 + 800, dur: 520 }));
            // arcs : sucre (Brésil) puis thé (Chine) se dessinent vers la Mauritanie, leur point d'origine apparaît au départ
            bag.add(charts.pop(origins, { delay: t0 + 900, dur: 460, stagger: 480 }));
            bag.add(charts.drawLine(arcs.nodes(), { delay: t0 + 900, dur: 850, ease: 'inOut', stagger: 400 }));
            bag.add(charts.fade(labels.node(), { delay: t0 + 1750, dur: 600 }));
            arrow.play(bag, ctx, t0 + 1350, 600);
            // étiquette : elle se balance depuis sa ficelle (rotation autour du trou) puis se pose ; la boucle « sway » prend le relais
            bag.waapi(tag, [{ opacity: 0, rotate: '-32deg', translate: '0 -26px' }, { opacity: 1, rotate: '14deg', translate: '0 0', offset: 0.45 }, { rotate: '-7deg', offset: 0.7 }, { rotate: '3deg', offset: 0.88 }, { rotate: '0deg', translate: '0 0' }],
              { duration: 1400, delay: t0 + 1800, easing: 'ease-out' });
          }
        };
      }
    }
  }));
})();
