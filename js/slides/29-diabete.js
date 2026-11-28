/* ATAY — slide « diabete » — Canva 22 : « Environ 248 000 adultes vivent avec le diabète, 6 fois plus qu'en 1990 »
 *
 * Graphique D3 (barres 1990–2022) qui remplace l'image d'origine ; l'état FINAL (étape 2, ?print, vignette) reproduit
 * la slide Canva (tools/reference/slides/ref-22.png) et la figure d'origine (figures/f19_diabete_nombre.png).
 * Données : data/diabete.js (jamais de nombre retapé) ; spécification : tools/reference/chart_specs/diabete.md.
 *
 * ÉTAPES (steps: 2)
 *   0  le cadre (axes, grille) se dessine, puis les 33 barres poussent année par année (« film » accéléré, ≈ 2,4 s)
 *      pendant qu'un compteur monte de ≈ 42 000 (1990) vers ≈ 248 000 (2022)
 *   1  la barre 2022 passe en orange, étiquette « 248 000 », puis les repères 42 000 / 67 000 / 112 000 (le compteur s'efface)
 *   2  « × 6 en 32 ans » puis le détail « population adulte × 2,6 × prévalence brute × 2,3 (4,4 % → 10,1 % …) »
 *
 * INTERACTIONS
 *   • survol / glissement / flèches du clavier : règle qui « scrubbe » les années + info-bulle (année, nombre, prévalence,
 *     intervalle d'incertitude OMS, rapport à 1990) ; les autres barres s'estompent ;
 *   • survol de « × 6 en 32 ans » : trait pointillé 1990 → 2022 ; survol des deux facteurs : surlignage + décomposition ;
 *   • bouton « Intervalle d'incertitude de l'OMS » (étape 2, désactivé par défaut) : bande OMS basse–haute derrière les barres.
 *     La figure d'origine ne dessine PAS cette zone (spec §4.5 et §11) : elle n'apparaît donc jamais sans clic, ni à l'impression.
 */
(function () {
  'use strict';

  /* ── Question « À votre avis ? » : construite à partir des données (aucun chiffre du titre retapé) ───────────────────── */
  function buildPredict() {
    const A = window.ATAY, D = A.data && A.data.diabete;
    if (!D) return null;
    const kit = A.kit, N = kit.NBSP;
    const fr = v => kit.fr(Math.round(v / 1000) * 1000);
    const f = D.facts, det = D.annotation.detail;
    return {
      prompt: 'À votre avis, combien d’adultes vivent avec le diabète en Mauritanie' + N + '?',
      options: [
        { t: '≈' + N + '25' + kit.NNBSP + '000', ok: false,
          why: 'Beaucoup trop bas : on en comptait déjà environ ' + fr(f.count1990) + ' en 1990.' },
        { t: '≈' + N + '100' + kit.NNBSP + '000', ok: false,
          why: 'Trop bas : on comptait déjà environ ' + fr(f.count2010) + ' adultes diabétiques en 2010.' },
        { t: '≈' + N + fr(f.count2022), ok: true,
          why: 'Environ ' + fr(f.count2022) + ' en 2022, soit ' + f.factorCount + ' fois plus qu’en 1990 (environ ' + fr(f.count1990) +
            '). L’intervalle d’incertitude de l’OMS va de ' + fr(f.interval2022.low) + ' à ' + fr(f.interval2022.high) + '.' },
        { t: '≈' + N + '500' + kit.NNBSP + '000', ok: false,
          why: 'Trop haut : c’est au-delà de la borne haute de l’intervalle d’incertitude de l’OMS pour 2022 (' + fr(f.interval2022.high) + ').' }
      ],
      after: 'Deux moteurs : la population adulte × ' + kit.fr(det.factors[0].x, 1) + ' et la prévalence brute × ' + kit.fr(det.factors[1].x, 1) +
        ' (' + kit.fr(det.prevalenceFromPct, 1) + N + '% → ' + kit.fr(det.prevalenceToPct, 1) + N + '% des 18' + N + 'ans et plus).'
    };
  }

  ATAY.defineSlide({
    id: 'diabete',
    title: "Environ 248 000 adultes vivent avec le diabète, 6 fois plus qu'en 1990",
    short: 'Diabète',
    steps: 2,
    transition: 'slide',
    duration: 35,
    predict: buildPredict(),
    css: `
/* Slide Canva : feuilles et titre issus du convertisseur (géométrie dans css/components.css : .duo-leaf-*, .ts-slide-title-2) */
#slide-diabete .duo-title { left:77.37px; top:31.16px; width:1785.88px; margin-top:-2.56px; }

/* Calque du graphique : toute la scène (les coordonnées du SVG sont celles de la slide Canva) ; seules les zones utiles captent le pointeur */
#slide-diabete .dia-chart { left: 0; top: 0; width: 1920px; height: 1080px; z-index: var(--z-chart); pointer-events: none; }
#slide-diabete .dia-hit { pointer-events: all; cursor: crosshair; touch-action: pan-y; }
#slide-diabete .dia-hit:focus-visible { outline: 4px solid var(--olive); outline-offset: -4px; border-radius: 0; }
#slide-diabete .dia-bar { transition: opacity .18s ease; }
#slide-diabete .dia-chart.is-scrub .dia-bar:not(.is-cursor) { opacity: .6; }
#slide-diabete .dia-ruler, #slide-diabete .dia-dot, #slide-diabete .dia-link { opacity: 0; transition: opacity .18s ease; pointer-events: none; }
#slide-diabete .dia-chart.is-scrub .dia-ruler, #slide-diabete .dia-chart.is-scrub .dia-dot { opacity: 1; }
#slide-diabete .dia-chart.is-link .dia-link { opacity: 1; }
#slide-diabete .atay-tip { max-width: 700px; }
#slide-diabete .atay-tip .dia-tip-year { display: block; margin-bottom: 2px; font: 700 30px/1.2 var(--font-text); color: var(--deep); }
#slide-diabete .atay-tip .dia-tip-sub { color: var(--text-soft); font-size: 24px; }

/* Compteur du « film » (état 0 seulement) : dans l'espace libre entre les traits de grille 400 et 300 */
#slide-diabete .dia-counter { position: absolute; left: 462px; top: 362px; z-index: var(--z-annot); display: flex; align-items: center; gap: 28px; pointer-events: none; }
#slide-diabete .dia-counter-num { min-width: 410px; font: 400 104px/1 var(--font-title); color: var(--deep-chart); font-variant-numeric: tabular-nums; white-space: nowrap; }
#slide-diabete .dia-counter-side { display: flex; flex-direction: column; gap: 4px; }
#slide-diabete .dia-counter-year { font: 700 42px/1.1 var(--font-text); color: var(--text-soft); font-variant-numeric: tabular-nums; }
#slide-diabete .dia-counter-lbl { font: 500 24px/1.25 var(--font-text); color: var(--text-soft); }

/* Annotations (état 2) : texte HTML posé aux coordonnées de la figure (la position exacte est calculée dans create()) */
#slide-diabete .dia-head { position: absolute; z-index: var(--z-annot); margin: 0; white-space: nowrap; font: 700 34px/40px var(--font-text); color: var(--accent); cursor: help; }
#slide-diabete .dia-detail { position: absolute; z-index: var(--z-annot); margin: 0; pointer-events: none; }
#slide-diabete .dia-line { display: block; width: max-content; white-space: pre; font: 400 24px/31.2px var(--font-text); color: var(--text-soft); pointer-events: auto; }
#slide-diabete .dia-f { margin: 0 -8px; padding: 0 8px; border-radius: 8px; cursor: help; transition: background-color .2s ease; }
#slide-diabete .dia-f.is-hover, #slide-diabete .dia-line.is-hover { background: rgba(185, 120, 45, .16); border-radius: 8px; }
#slide-diabete .dia-head:focus-visible, #slide-diabete .dia-line:focus-visible { outline: 3px solid var(--olive); outline-offset: 4px; }

/* Bouton « intervalle d'incertitude de l'OMS » : discret au repos, légende de la bande quand il est activé */
#slide-diabete .dia-ci { position: absolute; left: 1000px; top: 244px; z-index: var(--z-annot); display: inline-flex; align-items: center; gap: 14px;
  margin: 0; padding: 8px 22px 8px 14px; border: 2px solid var(--grid); border-radius: 999px; background: rgba(255, 255, 255, .92);
  color: var(--text-soft); font: 500 24px/1.2 var(--font-text); cursor: pointer; transition: border-color .2s ease, color .2s ease, background-color .2s ease; }
#slide-diabete .dia-ci:hover, #slide-diabete .dia-ci:focus-visible { border-color: var(--accent); color: var(--black); }
#slide-diabete .dia-ci-sw { flex: none; width: 36px; height: 22px; border-radius: 6px; border: 2px solid var(--accent-light); background: transparent; transition: background-color .2s ease; }
#slide-diabete .dia-ci[aria-pressed="true"] { border-color: var(--accent); color: var(--black); }
#slide-diabete .dia-ci[aria-pressed="true"] .dia-ci-sw { background: var(--accent-light); }
html.is-print #slide-diabete .dia-ci { display: none; }
`,
    create(ctx) {
      const { d3, kit, charts, anim } = ctx, C = charts.colors;
      const D = ctx.data.diabete;
      if (!D) throw new Error('data/diabete.js manquant (ATAY.data.diabete).');

      /* ── Données et échelles : celles de la figure posée sur la slide Canva (meta.canvaPlotBox, axis.*) ────────────── */
      const div = D.axis.y.unitDivisor;                                       // les barres sont tracées en milliers
      const rows = D.bars.rows.map(r => ({ year: r.year, count: r.count, k: r.count / div, prev: r.prevalencePct, pop: r.population18Plus, low: r.low, high: r.high }));
      const n = rows.length, first = rows[0], last = rows[n - 1];
      const box = D.meta.canvaPlotBox;                                        // {x0, x1, yTop, yBottom} en px de scène
      const X = d3.scaleLinear().domain([D.axis.x.min, D.axis.x.max]).range([box.x0, box.x1]);
      const Y = d3.scaleLinear().domain([D.axis.y.min, D.axis.y.max]).range([box.yBottom, box.yTop]);
      const barW = D.bars.widthYears * (X(1) - X(0));
      const thousand = v => Math.round(v / 1000) * 1000;                      // arrondi au millier des repères et de l'info-bulle
      const fr = kit.fr, N = kit.NBSP;
      const hiYear = D.bars.highlightYear;
      const yearOf = i => rows[i].year;

      /* ── Mise en page (px de scène) : valeurs de la figure d'origine (spec §4) ; Work Sans remplace Liberation Sans ──────── */
      const L = {
        tick: 26,            // graduations (26,1 px dans la figure)
        tickPad: 14,         // écart axe → encre des graduations
        axisLabel: 27,       // libellé de l'axe y (27,3 px)
        axisLabelBase: 340,  // x de la ligne de base du libellé pivoté (encre x 319,7 → 347,2)
        marker: 24,          // repères gris (23,8 px)
        markerStrong: 26,    // repère « 248 000 » (gras, 25 px)
        markerRight: 1680,   // bord droit de « 248 000 » : à ≈ 25 px de la feuille de droite (qui commence vers x = 1705)
        headBaseline: 31.7,  // décalage ligne de base / haut de la boîte (Work Sans 700, 34 px sur 40 px d'interligne)
        detailBaseline: 23.8,// idem pour le détail (Work Sans 400, 24 px sur 31,2 px d'interligne)
        detailDrop: 21.7     // 1re ligne de base du détail sous son ordonnée de rappel (y = 385 « ancrée en haut »)
      };
      // « film » de l'état 0 (ms nominales, divisées par ?speed par le moteur)
      const FILM = { delay: 1300, stagger: 55, dur: 650 };
      FILM.total = (n - 1) * FILM.stagger + FILM.dur;                         // ≈ 2,4 s
      FILM.lead = FILM.dur * 0.45;                                            // le compteur « arrive » à mi-poussée de la barre
      const COUNTER_DELAY = '1250';                                           // le compteur apparaît juste avant le film (ms ; data-delay)

      /* ── DOM ──────────────────────────────────────────────────────────────────────────────────────────────────── */
      const leaf = kit.asset('img/leaf.webp');
      const head = D.annotation.headline, det = D.annotation.detail;
      const sideLabel = D.axis.y.label.replace(/^milliers d['’]/, '');        // « adultes diabétiques (18 ans +) »
      // détail ligne 1 : chaque facteur devient un <span> survolable ; × 2,6 et × 2,3 sont des compteurs (comptent de 0 à leur valeur)
      // (le texte des données sépare « × » et le nombre par une espace insécable : \s la reconnaît ; le texte d'origine est conservé tel quel)
      const rx = t => kit.esc(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      let line1 = kit.esc(det.lines[0]);
      det.factors.forEach((f, i) => {
        const re = new RegExp('(' + rx(f.label) + '\\s×\\s)(' + rx(fr(f.x, 1)) + ')');
        line1 = line1.replace(re, (m, pre, num) => '<span class="dia-f" data-factor="' + i + '" tabindex="-1">' + pre + '<span data-count="' + f.x + '" data-decimals="1">' + num + '</span></span>');
      });
      ctx.root.innerHTML = `
    <img class="leaf duo-leaf-bl" src="${leaf}" alt="" aria-hidden="true" draggable="false" data-anim="drop" data-delay="250" data-dur="900" data-loop="sway">
    <img class="leaf duo-leaf-r" src="${leaf}" alt="" aria-hidden="true" draggable="false" data-anim="drop" data-delay="400" data-dur="900" data-loop="sway">
    <div class="chart-zone dia-chart"></div>
    <div class="dia-counter" aria-hidden="true" data-anim="fade" data-to="0" data-delay="${COUNTER_DELAY}" data-dur="500">
      <b class="dia-counter-num">${fr(thousand(last.count))}</b>
      <span class="dia-counter-side"><span class="dia-counter-year">${last.year}</span><span class="dia-counter-lbl">${kit.esc(sideLabel)}</span></span>
    </div>
    <p class="dia-head" data-role="headline" data-anim="wipe-x" data-from="2" data-dur="700" tabindex="-1">${kit.esc(head.text)}</p>
    <div class="dia-detail" data-role="detail">
      <span class="dia-line dia-line-1" data-anim="fade" data-from="2" data-delay="500" data-dur="600">${line1}</span>
      <span class="dia-line dia-line-2" data-anim="fade" data-from="2" data-delay="750" data-dur="600" data-factor="1" tabindex="-1">${kit.esc(det.lines[1])}</span>
    </div>
    <button type="button" class="dia-ci" data-anim="pop" data-from="2" data-delay="1000" aria-pressed="false" aria-label="Afficher l’intervalle d’incertitude de l’OMS" tabindex="-1"><i class="dia-ci-sw"></i>Intervalle d’incertitude de l’OMS</button>
    <div class="tx title ts-slide-title-2 duo-title" data-anim="rise" data-delay="500" data-dur="800"><p>${kit.esc(D.meta.title)}</p></div>
`;
      const $ = s => ctx.root.querySelector(s);
      const elCounter = $('.dia-counter'), elNum = $('.dia-counter-num'), elYear = $('.dia-counter-year');
      const elHead = $('.dia-head'), elDetail = $('.dia-detail'), btnCI = $('.dia-ci');
      const factorEls = Array.from(ctx.root.querySelectorAll('[data-factor]'));

      // Position exacte des annotations : mêmes coordonnées (en unités de données) que dans la figure
      elHead.style.left = X(head.x) + 'px';
      elHead.style.top = (Y(head.y) - L.headBaseline) + 'px';
      elDetail.style.left = X(det.x) + 'px';
      elDetail.style.top = (Y(det.y) + L.detailDrop - L.detailBaseline) + 'px';

      /* ── Graphique SVG ────────────────────────────────────────────────────────────────────────────────────────── */
      const summary = 'Nombre estimé d’adultes diabétiques, ' + first.year + '–' + last.year + ' : environ ' + fr(thousand(first.count)) + ' en ' + first.year +
        ', ' + fr(thousand(last.count)) + ' en ' + last.year + ', soit ' + D.facts.factorCount + ' fois plus';
      const c = charts.svg($('.dia-chart'), { w: 1920, h: 1080, margin: { top: 0, right: 0, bottom: 0, left: 0 }, label: summary });
      c.svg.attr('class', 'dia-svg');
      const svgSel = d3.select($('.dia-chart'));

      // Grille (horizontale seulement) et graduations des deux axes
      charts.axisY(c, Y, { x: box.x0, tickValues: D.axis.y.ticks, grid: box.x1 - box.x0, size: L.tick, pad: L.tickPad, format: charts.fmt(',.0f') });
      const gridLines = c.g.select('.grid').selectAll('line');
      const xAxis = charts.axisX(c, X, { y: box.yBottom, tickValues: D.axis.x.ticks, format: v => String(v), size: L.tick, pad: L.tickPad });
      xAxis.select('.domain').remove();                                        // la ligne de base est tracée à la main (animée)
      const axisStyle = s => s.attr('stroke', C.axis).attr('stroke-width', 1.8).attr('stroke-linecap', 'butt');
      const axisLeft = axisStyle(c.g.append('line').attr('class', 'dia-axis dia-axis-y').attr('x1', box.x0).attr('x2', box.x0).attr('y1', box.yBottom).attr('y2', box.yTop));
      const axisBottom = axisStyle(c.g.append('line').attr('class', 'dia-axis dia-axis-x').attr('x1', box.x0).attr('x2', box.x1).attr('y1', box.yBottom).attr('y2', box.yBottom));
      const yLabel = c.g.append('text').attr('class', 'dia-ylabel').attr('transform', 'translate(' + L.axisLabelBase + ',' + (box.yTop + box.yBottom) / 2 + ') rotate(-90)')
        .attr('text-anchor', 'middle').attr('font-family', "'Work Sans', system-ui, sans-serif").attr('font-size', L.axisLabel).attr('fill', C.text).text(D.axis.y.label);
      const tickTexts = c.g.selectAll('.axis-y .tick text, .axis-x .tick text');

      // Bande d'incertitude OMS (derrière les barres ; révélée par un rideau — clipPath préfixé : les id SVG sont globaux)
      const clipId = 'diabete-ci-clip';
      const clipRect = c.defs.append('clipPath').attr('id', clipId).append('rect').attr('x', box.x0).attr('y', 0).attr('width', 0).attr('height', 1080);
      const bandG = c.g.append('g').attr('class', 'dia-band').attr('clip-path', 'url(#' + clipId + ')');
      bandG.append('path').attr('class', 'dia-ci-band').attr('data-role', 'ci-band').attr('fill', C.accentLight).attr('fill-opacity', 0.6)
        .attr('d', d3.area().x(d => X(d.year)).y0(d => Y(d.low / div)).y1(d => Y(d.high / div)).curve(d3.curveMonotoneX)(rows));
      // Règle du survol (derrière les barres : on n'en voit que la partie au-dessus de la barre)
      const ruler = c.g.append('line').attr('class', 'dia-ruler').attr('y1', box.yTop).attr('y2', box.yBottom)
        .attr('stroke', C.axis).attr('stroke-width', 2).attr('stroke-dasharray', '6 6');

      // Barres : une par année, sauge ; 2022 devient orange à l'étape 1 (attributs data-* relus par les tests)
      const barLabel = d => d.year + ' : environ ' + fr(thousand(d.count)) + ' adultes diabétiques';
      const bars = c.g.append('g').attr('class', 'dia-bars').selectAll('rect').data(rows).join('rect')
        .attr('class', 'dia-bar').attr('data-role', 'bar').attr('data-year', d => d.year).attr('data-value', d => d.count.toFixed(1))
        .attr('x', d => X(d.year) - barW / 2).attr('y', d => Y(d.k)).attr('width', barW).attr('height', d => box.yBottom - Y(d.k))
        .attr('fill', D.bars.color).attr('role', 'img').attr('aria-label', barLabel);
      const bar22 = bars.filter(d => d.year === hiYear);

      // Lien 1990 → 2022 (survol de « × 6 en 32 ans »), pointe sur le sommet des deux barres
      const linkG = c.g.append('g').attr('class', 'dia-link').attr('aria-hidden', 'true');
      linkG.append('line').attr('x1', X(first.year)).attr('y1', Y(first.k)).attr('x2', X(last.year)).attr('y2', Y(last.k))
        .attr('stroke', C.axis).attr('stroke-width', 3).attr('stroke-dasharray', '3 9').attr('stroke-linecap', 'round');
      linkG.selectAll('circle').data([first, last]).join('circle').attr('cx', d => X(d.year)).attr('cy', d => Y(d.k)).attr('r', 7).attr('fill', '#fff').attr('stroke', C.axis).attr('stroke-width', 3);
      // Pastille du survol (au sommet de la barre pointée)
      const dot = c.g.append('circle').attr('class', 'dia-dot').attr('r', 8).attr('fill', '#fff').attr('stroke', C.tea).attr('stroke-width', 4);

      // Repères (étiquettes de valeur) : 4 barres sur 33 portent une valeur (texte exact de data.labels[])
      const markerEls = D.labels.map(l => {
        const strong = !!l.bold, isFirst = l.year === first.year, isLast = l.year === hiYear;
        // 1990 : aligné à gauche sur la barre (centré, « 42 000 » déborderait sur l'axe y) ; 2022 : bord droit fixe (ne touche pas la feuille)
        const t = charts.label(c.g, {
          x: isFirst ? X(l.year) - barW / 2 : isLast ? L.markerRight : X(l.year), y: Y(l.count / div + l.dy),
          text: l.text, anchor: isFirst ? 'start' : isLast ? 'end' : 'middle', size: strong ? L.markerStrong : L.marker,
          weight: strong ? 700 : 400, color: l.color, halo: false
        });
        return t.attr('data-role', 'marker-label').attr('data-year', l.year).attr('data-label', l.text);
      });
      const label22 = markerEls.filter(t => +t.attr('data-year') === hiYear).map(t => t.node());
      const labelsLow = markerEls.filter(t => +t.attr('data-year') !== hiYear).map(t => t.node());

      // Zone de survol / clavier : tout le tracé (une seule cible, 33 colonnes virtuelles)
      const hit = c.g.append('rect').attr('class', 'dia-hit').attr('x', box.x0).attr('y', box.yTop).attr('width', box.x1 - box.x0).attr('height', box.yBottom - box.yTop)
        .attr('fill', 'transparent').attr('tabindex', -1).attr('role', 'img').attr('aria-label', summary + '. Flèches gauche et droite : parcourir les années.');

      /* ── Animations réversibles (handles) : créées « cachées » ; l'état naturel est l'état final ──────────────────── */
      const hGrid = charts.fade(gridLines, { dur: 600, delay: 800, stagger: 90, paused: true });
      const hAxes = charts.drawLine([axisBottom.node(), axisLeft.node()], { dur: 900, delay: 850, paused: true });
      const hTicks = charts.fade(tickTexts.nodes().concat(yLabel.node()), { dur: 600, delay: 1000, stagger: 40, paused: true });
      const hBars = charts.growBars(bars, { axis: 'y', stagger: FILM.stagger, dur: FILM.dur, delay: FILM.delay, paused: true });
      const hLab22 = charts.pop(label22, { delay: 150, paused: true });
      const hMarks = charts.fade(labelsLow, { stagger: 200, dur: 600, paused: true });
      const frame = [hGrid, hAxes, hTicks];
      const everything = frame.concat([hBars, hLab22, hMarks]);

      /* ── Compteur du film ─────────────────────────────────────────────────────────────────────────────────────── */
      /** Affiche l'année et le nombre (arrondi au millier) pour l'indice fractionnaire f (0 = 1990 … n−1 = 2022). */
      function setCounter(f) {
        f = kit.clamp(f, 0, n - 1);
        const i0 = Math.floor(f), i1 = Math.min(n - 1, i0 + 1);
        const v = rows[i0].count + (rows[i1].count - rows[i0].count) * (f - i0);
        elNum.textContent = fr(thousand(v));
        elYear.textContent = String(yearOf(Math.round(f)));
      }

      /* ── État interne (jamais « mémoire d'étape » : tout est recalculé par render) ─────────────────────────────── */
      const shown = new Map();                    // handle → visible ? (évite de rejouer une animation déjà jouée) ; absent = caché
      const later = new Set();                    // minuteurs en attente (annulés à chaque render)
      let film = null, filmTok = 0, ready = false;  // film en cours / jeton / survol prêt (barres poussées)
      let ciOn = false, ciProg = 0, ciTween = null; // intervalle OMS : demandé ? / progression du rideau (0–1) / interpolation
      let cursor = -1, curStep = 0, touchTimer = 0;

      const isShown = h => shown.get(h) === true;
      function show(h, on, animate) {
        const known = shown.has(h);
        if (known && isShown(h) === on) return;               // déjà dans l'état demandé : rien à animer
        shown.set(h, on);
        if (on) { if (animate) h.play(); else h.final(); }
        else if (animate && known) h.reverse();               // retrait animé seulement s'il était visible (jamais « final → caché » depuis l'inconnu)
        else h.reset();
      }
      function after(ms, fn) { const id = ctx.timer(() => { later.delete(id); fn(); }, ms); later.add(id); }
      function clearLater() { later.forEach(id => ctx.clearTimer(id)); later.clear(); }

      /** Fin immédiate du film (changement d'étape, sortie) : barres et compteur à leur état final. */
      function endFilm() {
        filmTok++;
        if (film) { film.cancel(); film = null; }
        if (isShown(hBars)) hBars.final();
        setCounter(n - 1);
        ready = true; syncFocus();
      }
      function playFilm(animate) {
        if (isShown(hBars)) return;
        if (!animate) { shown.set(hBars, true); hBars.final(); setCounter(n - 1); ready = true; syncFocus(); return; }
        const tok = ++filmTok;
        ready = false; syncFocus();
        setCounter(0);
        shown.set(hBars, true);
        hBars.play();
        film = anim.tween(t => setCounter((t * FILM.total - FILM.lead) / FILM.stagger), FILM.total, 'linear', { delay: FILM.delay });
        Promise.all([hBars.done, film.done]).then(() => { if (tok === filmTok) { film = null; setCounter(n - 1); ready = true; syncFocus(); } });
      }

      /** Couleur de la barre 2022 : sauge (étapes 0) → orange (étapes 1–2), en fondu. */
      function setHighlight(on, animate) {
        const col = on ? D.bars.highlightColor : D.bars.color;
        bar22.interrupt();
        if (animate && !ctx.reduced) bar22.transition().duration(anim.ms(700)).ease(d3.easeCubicOut).attr('fill', col);
        else bar22.attr('fill', col);
      }

      /** Bande d'incertitude : rideau de gauche à droite (réversible). */
      function setCI(on, animate) {
        if (ciTween) { ciTween.cancel(); ciTween = null; }
        const from = ciProg, to = on ? 1 : 0, w = box.x1 - box.x0 + barW;
        const apply = p => { ciProg = p; clipRect.attr('width', w * p); };
        if (!animate || ctx.reduced || from === to) { apply(to); return; }
        ciTween = anim.tween(t => apply(from + (to - from) * t), 800, 'inOut');
      }

      /** Rendu de l'état i — IDEMPOTENT, sans mémoire. animate=false (ou reduced) : état final tout de suite. */
      function render(i, animate) {
        const a = !!animate && !ctx.reduced;
        curStep = i;
        clearLater();
        if (i >= 1 && film) endFilm();                         // on saute le film si l'on passe à l'étape suivante pendant sa lecture
        // état 0 : cadre puis film
        frame.forEach(h => show(h, true, a));
        playFilm(a);
        // état 1 : 2022 en orange + « 248 000 », puis les repères
        const s1 = i >= 1;
        setHighlight(s1, a);
        show(hLab22, s1, a);
        if (s1 && a && !isShown(hMarks)) after(500, () => show(hMarks, true, true));
        else show(hMarks, s1, a);
        // état 2 : annotations (déclaratives : data-from="2") + bouton d'intervalle ; l'intervalle ne reste jamais allumé hors de l'étape 2
        if (i < 2) ciOn = false;
        btnCI.setAttribute('aria-pressed', ciOn ? 'true' : 'false');
        btnCI.tabIndex = i >= 2 ? 0 : -1;
        elHead.tabIndex = i >= 2 ? 0 : -1;
        factorEls.forEach(e => { e.tabIndex = i >= 2 ? 0 : -1; });
        setCI(i >= 2 && ciOn, a);
        syncFocus();
      }
      function syncFocus() { hit.attr('tabindex', ready ? 0 : -1); }

      /* ── Info-bulle des barres ────────────────────────────────────────────────────────────────────────────────── */
      function ratioText(r) { const s = fr(r, 1); return s.replace(/,0$/, ''); }   // × 3,7 ; × 6 (et non « 6,0 »)
      function tipHtml(d) {
        let h = '<span class="dia-tip-year">' + d.year + '</span>' +
          '<b>≈' + N + fr(thousand(d.count)) + '</b> adultes diabétiques de 18' + N + 'ans et plus<br>' +
          'Prévalence brute : ' + kit.pct(d.prev, 1) + ' de ' + fr(thousand(d.pop)) + ' adultes<br>' +
          'Intervalle d’incertitude OMS : ' + fr(thousand(d.low)) + ' – ' + fr(thousand(d.high));
        if (d.year !== first.year) h += '<br><span class="dia-tip-sub">Par rapport à ' + first.year + ' : × ' + ratioText(d.count / first.count) + '</span>';
        return h;
      }
      const plain = html => { const t = document.createElement('div'); t.innerHTML = html.replace(/<br>|<\/span>/g, '. '); return (t.textContent || '').replace(/\s+/g, ' ').trim(); };

      /** Place la règle sur l'année d'indice i et affiche l'info-bulle (via : 'pointer' → ordonnée du pointeur ; 'key' → au-dessus de la barre). */
      function setCursor(i, via, evt) {
        const d = rows[i], x = X(d.year);
        cursor = i;
        svgSel.classed('is-scrub', true);
        bars.classed('is-cursor', r => r === d);
        ruler.attr('x1', x).attr('x2', x);
        dot.attr('cx', x).attr('cy', Y(d.k));
        const y = via === 'pointer' ? kit.stagePoint(evt).y : Math.max(150, Y(d.k) - 230);
        ctx.tooltip.show(tipHtml(d), x, y);
        if (via === 'key') ctx.announce(plain(tipHtml(d)));
      }
      function hideCursor() {
        clearTimeout(touchTimer);
        cursor = -1;
        svgSel.classed('is-scrub', false);
        bars.classed('is-cursor', false);
        ctx.tooltip.hide();
      }
      const indexAt = evt => kit.clamp(Math.round((kit.stagePoint(evt).x - X(first.year)) / (X(1) - X(0))), 0, n - 1);

      hit.on('pointerenter.dia pointermove.dia pointerdown.dia', function (evt) { if (ready) setCursor(indexAt(evt), 'pointer', evt); })
        .on('pointerleave.dia', function (evt) { if (evt.pointerType !== 'touch') hideCursor(); })
        .on('pointerup.dia', function (evt) { if (evt.pointerType === 'touch') { clearTimeout(touchTimer); touchTimer = setTimeout(hideCursor, 2600); } })
        .on('focus.dia', function () { if (ready && this.matches(':focus-visible')) setCursor(cursor < 0 ? 0 : cursor, 'key'); })
        .on('blur.dia', hideCursor)
        .on('keydown.dia', function (e) {
          if (!ready || cursor < 0) return;
          let j = cursor;
          if (e.key === 'ArrowRight') { if (cursor >= n - 1) return; j = cursor + 1; }       // aux extrémités, la flèche navigue dans la présentation
          else if (e.key === 'ArrowLeft') { if (cursor <= 0) return; j = cursor - 1; }
          else if (e.key === 'Home') j = 0;
          else if (e.key === 'End') j = n - 1;
          else if (e.key === 'Escape') { e.preventDefault(); this.blur(); return; }
          else return;
          e.preventDefault();
          setCursor(j, 'key');
        });

      /* ── Annotations : survol / focus ─────────────────────────────────────────────────────────────────────────── */
      const f0 = D.facts, popRatio = last.pop / first.pop, prevRatio = last.prev / first.prev, countRatio = last.count / first.count;
      const noteTip = {
        head: () => '<span class="dia-tip-year">' + kit.esc(head.text) + '</span>' + fr(thousand(first.count)) + ' → ' + fr(thousand(last.count)) + ' adultes diabétiques<br>' +
          '<span class="dia-tip-sub">' + fr(first.count) + ' → ' + fr(last.count) + ' : × ' + fr(countRatio, 2) + ', arrondi à × ' + f0.factorCount + '</span>',
        0: () => '<span class="dia-tip-year">' + kit.esc(det.factors[0].label) + '</span>' + fr(first.pop) + ' → ' + fr(last.pop) + ' adultes (× ' + fr(popRatio, 2) + ')<br>' +
          '<span class="dia-tip-sub">' + fr(popRatio, 2) + ' × ' + fr(prevRatio, 2) + ' = ' + fr(popRatio * prevRatio, 2) + '</span>',
        1: () => '<span class="dia-tip-year">' + kit.esc(det.factors[1].label) + '</span>' + kit.pct(first.prev, 2) + ' → ' + kit.pct(last.prev, 2) + ' (× ' + fr(prevRatio, 2) + ')<br>' +
          '<span class="dia-tip-sub">' + fr(popRatio, 2) + ' × ' + fr(prevRatio, 2) + ' = ' + fr(popRatio * prevRatio, 2) + '</span>'
      };
      function bindNote(el, htmlFn, onChange) {
        const on = (x, y) => { el.classList.add('is-hover'); if (onChange) onChange(true); ctx.tooltip.show(htmlFn(), x, y); };
        const off = () => { el.classList.remove('is-hover'); if (onChange) onChange(false); ctx.tooltip.hide(); };
        el.addEventListener('pointerenter', e => { const p = kit.stagePoint(e); on(p.x, p.y); });
        el.addEventListener('pointermove', e => { const p = kit.stagePoint(e); ctx.tooltip.move(p.x, p.y); });
        el.addEventListener('pointerleave', off);
        el.addEventListener('focus', () => { if (el.matches(':focus-visible')) { const p = kit.stageCenter(el); on(p.x, p.y + 20); } });
        el.addEventListener('blur', off);
        el.setAttribute('aria-label', plain(htmlFn()));
        el.setAttribute('role', 'note');
      }
      bindNote(elHead, noteTip.head, v => svgSel.classed('is-link', v));
      factorEls.forEach(e => bindNote(e, noteTip[e.dataset.factor]));

      btnCI.addEventListener('click', () => {
        ciOn = !ciOn;
        btnCI.setAttribute('aria-pressed', ciOn ? 'true' : 'false');
        setCI(ciOn && curStep >= 2, true);
        ctx.announce(ciOn ? 'Intervalle d’incertitude de l’OMS affiché.' : 'Intervalle d’incertitude de l’OMS masqué.');
      });

      /* ── Cycle de vie ─────────────────────────────────────────────────────────────────────────────────────────── */
      function cancelAll() {
        clearLater(); filmTok++;
        if (film) { film.cancel(); film = null; }
        if (ciTween) { ciTween.cancel(); ciTween = null; }
        bar22.interrupt();
        clearTimeout(touchTimer);
      }
      render(0, false);                                         // état de départ cohérent dès create() (jamais affiché avant enter())
      return {
        // enter() est appelée à CHAQUE entrée : retour à l'état caché puis état 0 (film seulement si on arrive en avançant)
        enter(opts) {
          cancelAll(); hideCursor();
          shown.clear(); everything.forEach(h => h.reset());
          ready = false; ciOn = false; ciProg = 0; clipRect.attr('width', 0);
          setCounter(0);
          render(0, !!opts.animate);
          // Le retard d'entrée du compteur (1250 ms, lu par le moteur AVANT enter()) ne vaut que pour l'arrivée sur la slide :
          // quand on revient de l'étape 1 à l'étape 0, le compteur doit reparaître tout de suite.
          elCounter.dataset.delay = '0';
        },
        step(i, opts) { render(i, opts.animate); },
        leave() { cancelAll(); hideCursor(); setCounter(n - 1); elCounter.dataset.delay = COUNTER_DELAY; },   // les poussées de barres en cours s'achèvent d'elles-mêmes pendant la transition
        final() { cancelAll(); render(2, false); },
        destroy() { cancelAll(); hit.on('.dia', null); }
      };
    }
  });
})();
