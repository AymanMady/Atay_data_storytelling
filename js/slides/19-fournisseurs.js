/* ATAY — slide « fournisseurs » — Canva 16 : « Deux fournisseurs dominent : la Chine pour le thé, le Brésil pour le sucre »
 *
 * CARTE DES FLUX D'IMPORTATION vers la Mauritanie (valeur cumulée 2020–2025, déclarations de la Mauritanie).
 * Données : data/fournisseurs.js (flux, géométrie, projection, étiquettes EXACTES de la figure) + data/world.js (fond de carte
 * Natural Earth). Spécification : tools/reference/chart_specs/fournisseurs.md. Mise en page = slide Canva 16 (titre, deux feuilles,
 * carte à la place de l'image provisoire) ; l'état final (étape 2) reproduit la figure d'origine avec son fond de carte.
 *
 * ÉTAPES (steps: 2, réversibles) :
 *   0  fond de carte en fondu, la Mauritanie apparaît et « pulse », puis la ROUTE DU THÉ (Chine → Mauritanie) se trace ;
 *   1  + la ROUTE DU SUCRE du Brésil (arc épais olive : le trait grossit en se traçant) ;
 *   2  + les autres fournisseurs de sucre (Guatemala, Algérie, Inde, France, É.A.U., Nicaragua, Pologne), en cascade.
 * INTERACTIONS : survol / focus d'un arc, d'un pays, d'un point ou d'une étiquette = info-bulle riche + mise en évidence (le reste
 * passe à 22 %) ; clic / Entrée = zoom doux sur le trajet, puis retour (clic, Échap ou bouton) ; légende cliquable « thé » / « sucre »
 * (isole un produit) ; survol de la Mauritanie = les flux « respirent » + totaux.
 * AMBIANT : feuilles qui balancent, anneau qui pulse autour de la Mauritanie, petites perles qui circulent le long des arcs
 * (animations Web Animations « atay:loop » : coupées par le moteur à la sortie, absentes en mouvement réduit et à l'impression).
 *
 * Toutes les coordonnées du SVG sont en POINTS de la figure (viewBox du fichier de données) : 1 pt = 2,3259 px de scène.
 */
(function () {
  'use strict';
  const A = window.ATAY;
  const kit = A.kit;
  const D = A.data && A.data.fournisseurs;      // data/fournisseurs.js et data/world.js sont chargés avant les slides
  const WORLD = A.data && A.data.world;
  const NBSP = kit.NBSP;

  /* ── Constantes de la slide ─────────────────────────────────────────────────── */
  const LAST_STEP = 2;
  const FLOW_STEP = { CHN: 0, BRA: 1 };         // étape d'apparition de chaque flux ; tous les autres fournisseurs de sucre : étape 2
  const stepOf = iso => (iso in FLOW_STEP ? FLOW_STEP[iso] : LAST_STEP);
  const DRAW_END = 0.8;                         // part de la progression consacrée au tracé de l'arc (le reste : épaississement, étiquette)
  const GROW_MIN = 0.25;                        // largeur de départ d'un arc, en part de sa largeur finale (il « grossit » en se traçant)
  const LABEL_PX = { strong: 26, normal: 24 };  // corps des étiquettes, px de scène (kit : annotations ≥ 24, étiquettes fortes ≥ 26)
  const NOTE_PX = 24, NOTE_PITCH_PX = 30;       // note de pied
  const HIT_MIN_PX = 26;                        // épaisseur minimale de la zone de survol d'un arc (px de scène)
  const BEAD_SPEED = 0.13;                      // vitesse des perles le long des arcs (px de scène par ms)
  const BEAD_SAMPLES = 40;                      // points d'échantillonnage d'un arc (les perles suivent la courbe par segments)
  const ZOOM_PAD = 0.12;                        // marge autour du trajet (en part de sa taille) lors du zoom
  const ZOOM_MIN_W = 150;                       // largeur minimale (pt) de la vue zoomée : un petit pays ne remplit pas tout l'écran
  const ZOOM_MS = 900;
  const T = {                                   // chorégraphie (ms nominales ; le moteur les divise par ?speed)
    land: { delay: 350, dur: 1000 }, mrt: { delay: 1100, dur: 700 }, mrtLabel: { delay: 1500, dur: 600 },
    note: { delay: 1500, dur: 700 }, ring: 1350,
    entry: 1800,                                // 1er flux (route du thé) à l'entrée
    change: 150,                                // délai à un changement d'étape
    cascade: 130, uncascade: 70,                // écart entre deux flux (apparition / retrait)
    dur: { CHN: 1500, BRA: 1800, other: 800 }   // durée de tracé
  };

  const ordinal = n => (n === 1 ? '1er' : n + 'e');
  const clamp01 = v => Math.max(0, Math.min(1, v));

  /* ── « À votre avis ? » : réponse = 98 % (part de la Chine dans le thé importé) ── */
  function buildPredict() {
    if (!D) return null;
    const chn = D.flows.find(f => f.iso3 === 'CHN'), bra = D.flows.find(f => f.iso3 === 'BRA');
    const pct = x => Math.round(x) + NBSP + '%';
    const right = pct(chn.sharePct), brazil = pct(bra.sharePct);
    const sugar = D.flows.filter(f => f.product === 'sugar').slice(0, 3).map(f => f.country + ' ' + pct(f.sharePct)).join(', ');
    return {
      prompt: 'À votre avis, quelle part du thé importé vient de Chine&nbsp;?',
      options: [
        { t: '40' + '&nbsp;%', ok: false, why: 'Beaucoup trop bas : tous les fournisseurs autres que la Chine réunis pèsent moins de 2' + '&nbsp;% de la valeur du thé importé (2020–2025).' },
        { t: brazil.replace(NBSP, '&nbsp;'), ok: false, why: 'C’est la part du Brésil pour le sucre (' + brazil.replace(NBSP, '&nbsp;') + '), pas celle de la Chine pour le thé : pour le thé, un seul pays domine presque tout.' },
        { t: right.replace(NBSP, '&nbsp;'), ok: true, why: kit.fr(chn.valueMusd, 1) + '&nbsp;M&nbsp;USD sur ' + kit.fr(D.totals.tea.valueMusd, 1) + '&nbsp;M&nbsp;USD de thé importé entre 2020 et 2025, soit ' + kit.fr(chn.sharePct, 1) + '&nbsp;%. La Chine est le premier fournisseur chaque année depuis 2013.' }
      ],
      after: 'Pour le sucre, c’est plus partagé : ' + sugar.replace(new RegExp(NBSP, 'g'), '&nbsp;') + '. Voyons la carte.'
    };
  }

  A.defineSlide({
    id: 'fournisseurs',
    title: 'Deux fournisseurs dominent : la Chine pour le thé, le Brésil pour le sucre',
    short: 'Fournisseurs',
    steps: LAST_STEP,
    transition: 'slide',
    duration: 35,
    predict: buildPredict(),
    css: `
#slide-fournisseurs .duo-title { left:198.1px; top:43.35px; width:1523.8px; margin-top:-2.56px; }
/* Emplacement de la carte = celui de l'image Canva (x 293,25 · y 266,27 · 1 406,73 × 563,07 px) ; le SVG utilise le repère en points de la figure. */
#slide-fournisseurs .fmap { position:absolute; left:293.25px; top:266.27px; width:1406.73px; height:563.07px; }
#slide-fournisseurs .fmap > svg { display:block; width:100%; height:100%; overflow:visible; }
#slide-fournisseurs .fmap.is-zoomed > svg { overflow:hidden; }
/* Mise en évidence : l'élément survolé (.is-focus) reste net, le reste passe à 22 % ; légende cliquable = produit isolé. */
#slide-fournisseurs .fx { transition: opacity .25s ease; }
#slide-fournisseurs .fx[data-on="0"] { visibility:hidden; pointer-events:none; }
#slide-fournisseurs .fmap > svg.has-focus .fx:not(.is-focus) { opacity:.22; }
#slide-fournisseurs .fmap > svg[data-product-filter="tea"] .fx[data-product="sugar"],
#slide-fournisseurs .fmap > svg[data-product-filter="sugar"] .fx[data-product="tea"] { opacity:.14; }
#slide-fournisseurs .fmap > svg.has-focus .mrt-g { opacity:.55; }
#slide-fournisseurs .mrt-g { transition: opacity .25s ease; }
#slide-fournisseurs .zoomable-hide { transition: opacity .3s ease; }
#slide-fournisseurs .fmap.is-zoomed .zoomable-hide { opacity:0; pointer-events:none; }
#slide-fournisseurs .flow-hit, #slide-fournisseurs .country, #slide-fournisseurs .origin-dot, #slide-fournisseurs .fx-label text, #slide-fournisseurs .legend-hit { cursor:pointer; }
#slide-fournisseurs .flow-hit { outline:none; }
#slide-fournisseurs .flow-hit:focus-visible, #slide-fournisseurs .flow-hit.is-hover { stroke:rgba(100,139,51,.32); }
#slide-fournisseurs .country, #slide-fournisseurs .origin-dot, #slide-fournisseurs .legend-hit { outline:none; }
#slide-fournisseurs .legend-hit:focus-visible { outline:3px solid #648B33; outline-offset:2px; }
#slide-fournisseurs .legend-word.is-on, #slide-fournisseurs .legend-word.is-hover { text-decoration:underline; text-decoration-thickness:2px; text-underline-offset:4px; }
#slide-fournisseurs .mrt-hit { cursor:help; outline:none; }
#slide-fournisseurs .mrt-hit:focus-visible { stroke:#648B33; stroke-width:.8px; }
#slide-fournisseurs .origin-dot, #slide-fournisseurs .bead { scale:var(--bs, 1); transform-box:fill-box; transform-origin:center; }
#slide-fournisseurs .mrt-ring { transform-box:fill-box; transform-origin:center; opacity:0; pointer-events:none; }
/* Les flux « respirent » quand on survole la Mauritanie (CSS : coupé par ?test et par le mouvement réduit). */
@media (prefers-reduced-motion: no-preference) {
  #slide-fournisseurs .fmap > svg.is-breathe .flow-line { animation: fournisseurs-breathe 1.5s ease-in-out infinite; }
}
@keyframes fournisseurs-breathe { 0%, 100% { stroke-opacity:.85; } 50% { stroke-opacity:1; } }
/* Bouton de retour du zoom */
#slide-fournisseurs .zoom-back { position:absolute; left:1352px; top:282px; z-index:35; display:flex; align-items:center; gap:12px; padding:10px 26px 10px 18px;
  border:3px solid var(--olive); border-radius:999px; background:#fff; color:var(--deep); font:700 24px/1.2 var(--font-text); cursor:pointer;
  opacity:0; visibility:hidden; transform:translateY(-8px); transition:opacity .3s ease, transform .3s ease, visibility 0s linear .3s; }
#slide-fournisseurs .zoom-back.is-on { opacity:1; visibility:visible; transform:none; transition-delay:0s; }
#slide-fournisseurs .zoom-back:hover { background:var(--deep); color:#fff; }
#slide-fournisseurs .zoom-back svg { font-size:28px; }
/* Info-bulle */
#slide-fournisseurs .atay-tip { max-width:600px; }
#slide-fournisseurs .tip-head { display:flex; align-items:center; gap:12px; margin-bottom:4px; font-size:28px; }
#slide-fournisseurs .tip-dot { display:inline-block; width:18px; height:18px; border-radius:50%; flex:none; }
#slide-fournisseurs .tip-line { display:block; }
#slide-fournisseurs .tip-sub { display:block; margin-top:8px; font-size:22px; line-height:1.3; color:#5E5B52; }
#slide-fournisseurs .tip-hint { display:block; margin-top:8px; font-size:20px; color:#5E5B52; font-style:italic; }
`,
    create(ctx) {
      if (!D || !WORLD) throw new Error('data/fournisseurs.js ou data/world.js manquant.');
      const { d3, charts, anim } = ctx;
      const C = D.meta.colors;
      const SC = D.canva.picture.pxPerPt;       // px de scène par point de la figure
      const U = px => px / SC;                  // px de scène → unités du SVG (points)
      const VIEW = D.canva.picture.viewBoxPt;   // [x, y, w, h] : partie visible de la figure sur la slide Canva
      const NOTE = D.note, MRT = D.mauritania;

      ctx.root.innerHTML = `
    <img class="leaf duo-leaf-bl" src="assets/img/leaf.webp" alt="" aria-hidden="true" draggable="false" data-anim="drop" data-delay="250" data-dur="900" data-loop="sway">
    <img class="leaf duo-leaf-r" src="assets/img/leaf.webp" alt="" aria-hidden="true" draggable="false" data-anim="drop" data-delay="400" data-dur="900" data-loop="sway">
    <div class="fmap" data-no-nav></div>
    <button type="button" class="zoom-back" tabindex="-1" aria-label="Revenir à la carte entière">${A.icons.html('refresh', { size: 28 })}<span>Carte entière</span></button>
    <div class="tx title ts-slide-title-2 duo-title" data-anim="rise" data-delay="500" data-dur="800"><p>Deux fournisseurs dominent : la Chine pour le thé, le Brésil pour le sucre</p></div>
`;
      const host = ctx.root.querySelector('.fmap');
      const backBtn = ctx.root.querySelector('.zoom-back');

      /* ═══ 1. Fond de carte : projection fidèle à la figure (Equal Earth) ═══ */
      const proj = d3.geoEqualEarth().scale(D.projection.d3.scale).translate(D.projection.d3.translate);
      const geo = d3.geoPath(proj);
      const featById = new Map(WORLD.features.map(f => [f.id, f]));
      const supplierIds = new Set(D.flows.map(f => f.iso3));
      const landFeatures = WORLD.features.filter(f => !supplierIds.has(f.id) && f.id !== MRT.iso3);

      const svg = d3.select(host).append('svg')
        .attr('viewBox', VIEW.join(' ')).attr('preserveAspectRatio', 'xMidYMid meet')
        .attr('role', 'group').attr('aria-label', D.meta.alt);
      svg.append('desc').text(D.meta.alt);
      const axes = D.figure.axesPt;
      const clipId = 'fournisseurs-clip';
      svg.append('defs').append('clipPath').attr('id', clipId).append('rect')
        .attr('x', axes.x).attr('y', axes.y).attr('width', axes.w).attr('height', axes.h);
      const layer = (name, clipped) => svg.append('g').attr('class', 'layer layer-' + name).attr('clip-path', clipped ? 'url(#' + clipId + ')' : null);
      const gLand = layer('land', true), gCountries = layer('countries', true), gMrt = layer('mrt', true), gFlows = layer('flows', true),
        gBeads = layer('beads', true), gLabels = layer('labels', false), gDots = layer('dots', true), gNote = layer('note', false);

      const landPath = gLand.append('path').attr('class', 'land').attr('fill', C.world).attr('stroke', C.countryOutline)
        .attr('stroke-width', C.outlineWidthPt).attr('stroke-linejoin', 'round')
        .attr('d', geo({ type: 'FeatureCollection', features: landFeatures }));

      /* Mauritanie : polygone orange (toujours là), anneau qui pulse, étiquette */
      const gM = gMrt.append('g').attr('class', 'mrt-g');
      const mrtPath = gM.append('path').attr('class', 'mrt').attr('data-iso3', MRT.iso3).attr('fill', MRT.color)
        .attr('stroke', C.countryOutline).attr('stroke-width', C.outlineWidthPt).attr('stroke-linejoin', 'round')
        .attr('d', geo(featById.get(MRT.iso3)));
      const ring = gM.append('circle').attr('class', 'mrt-ring').attr('cx', MRT.xy[0]).attr('cy', MRT.xy[1]).attr('r', U(34))
        .attr('fill', 'none').attr('stroke', MRT.color).attr('stroke-width', U(4));

      /* ═══ 2. Les neuf flux ═══ */
      const labelWraps = [];                      // groupes d'étiquettes à contre-échelle pendant le zoom : {sel, x, y}
      /** Étiquette directe de la figure : textes EXACTS du fichier de données, positions d'origine (points), halo clair de lisibilité. */
      function addLabel(parent, L) {
        const size = U(L.weight === 'bold' ? LABEL_PX.strong : LABEL_PX.normal);
        const multi = L.lines.length > 1;
        const pitch = multi ? Math.max(L.linePitchPt, size * 1.14) : 0;
        const shift = multi ? (pitch - L.linePitchPt) / 2 : 0;       // interligne agrandi autour du centre du bloc d'origine
        const y0 = L.baselines[0] - shift;
        const wrap = parent.append('g').attr('class', 'lab-wrap');
        const t = charts.label(wrap, {
          x: L.x, y: y0, text: L.lines, size, weight: L.weight === 'bold' ? 700 : 400, color: L.color, anchor: L.anchor,
          lineHeight: multi ? pitch / size : 1.18, halo: true, haloWidth: U(5)
        });
        t.attr('stroke-opacity', 0.85);
        labelWraps.push({ sel: wrap, x: L.x, y: y0 });
        return t;
      }
      /** « 1 041 M USD · 69 % » compté de 0 à sa valeur (p ∈ [0,1]) ; à p = 1 la chaîne est IDENTIQUE à celle de la figure. */
      function countLine(line, p) {
        return line.replace(/^[\d ]+/, m => kit.fr(Math.round(Number(m.replace(/ /g, '')) * p)))
          .replace(/(\d+)( %)$/, (m, n, u) => Math.round(Number(n) * p) + u);
      }

      const items = D.flows.map((f, rank) => {
        const it = { f, iso: f.iso3, step: stepOf(f.iso3), p: 0, on: false, tw: null, beads: [], beadAnims: [], len: 0, dur: 0 };
        const attrs = g => g.attr('data-iso3', f.iso3).attr('data-product', f.product).attr('data-on', 0);
        const fx = (parent, cls) => attrs(parent.append('g').attr('class', 'fx ' + cls));
        // pays d'origine (sauge) : se teinte quand son flux apparaît
        it.gCountry = fx(gCountries, 'fx-country');
        it.country = it.gCountry.append('path').attr('class', 'country').attr('fill', C.supplierCountry).attr('stroke', C.countryOutline)
          .attr('stroke-width', C.outlineWidthPt).attr('stroke-linejoin', 'round').attr('opacity', 0).attr('d', geo(featById.get(f.iso3)));
        // flux : zone de survol large (invisible) + trait visible
        it.gFlow = fx(gFlows, 'fx-flow');
        const hitW = Math.max(f.stroke.widthPt + U(10), U(HIT_MIN_PX));
        it.hit = it.gFlow.append('path').attr('class', 'flow-hit').attr('d', f.curve.d).attr('fill', 'none').attr('stroke', 'transparent')
          .attr('stroke-width', hitW).attr('stroke-linecap', 'round')
          .attr('role', 'button').attr('tabindex', 0)
          .attr('aria-label', f.country + ', ' + (f.product === 'tea' ? 'thé' : 'sucre') + ' : ' + kit.fr(Math.round(f.valueMusd)) + ' millions de dollars, ' +
            kit.fr(Math.round(f.sharePct)) + ' % du ' + (f.product === 'tea' ? 'thé' : 'sucre') + ' importé. Entrée : zoomer sur le trajet.');
        it.line = it.gFlow.append('path').attr('class', 'flow-line').attr('d', f.curve.d).attr('fill', 'none')
          .attr('stroke', f.stroke.color).attr('stroke-opacity', f.stroke.alpha).attr('stroke-linecap', f.stroke.cap).attr('stroke-linejoin', 'round')
          .attr('stroke-width', f.stroke.widthPt).attr('pointer-events', 'none')
          .attr('data-iso3', f.iso3).attr('data-product', f.product).attr('data-rank', rank + 1)
          .attr('data-value', f.valueMusd.toFixed(6)).attr('data-share', f.sharePct.toFixed(3)).attr('data-width', f.stroke.widthPt);
        it.len = it.line.node().getTotalLength();
        it.dur = f.iso3 === 'CHN' ? T.dur.CHN : f.iso3 === 'BRA' ? T.dur.BRA : T.dur.other;
        // perles qui circulent (créées à la demande : voir startBeads)
        it.gBeads = fx(gBeads, 'fx-beads').attr('aria-hidden', 'true').style('pointer-events', 'none');
        // étiquette (le Nicaragua n'en a pas dans la figure)
        it.gLabel = fx(gLabels, 'fx-label');
        if (f.label) {
          it.labText = addLabel(it.gLabel, f.label);
          it.labTspans = it.labText.selectAll('tspan').nodes();
        }
        // point d'origine : AU-DESSUS des flux et des étiquettes (comme la figure)
        it.gDot = fx(gDots, 'fx-dot');
        it.dot = it.gDot.append('circle').attr('class', 'origin-dot').attr('cx', f.xy[0]).attr('cy', f.xy[1]).attr('r', f.dot.fillRadiusPt)
          .attr('fill', f.dot.color).attr('stroke', f.dot.color).attr('stroke-width', f.dot.strokeWidthPt).attr('opacity', 0)
          .attr('data-iso3', f.iso3).attr('data-product', f.product);
        it.fxs = [it.gCountry, it.gFlow, it.gBeads, it.gLabel, it.gDot];
        return it;
      });
      const byIso = new Map(items.map(it => [it.iso, it]));

      /* Étiquette de la Mauritanie (sous le point d'arrivée) */
      const gMrtLabel = gLabels.append('g').attr('class', 'mrt-label');
      const mrtLabel = addLabel(gMrtLabel, MRT.label);

      /* Zone de survol de la Mauritanie : copie transparente du polygone, AU-DESSUS des flux (qui convergent sur elle) */
      const mrtHit = gDots.append('path').attr('class', 'mrt-hit').attr('d', mrtPath.attr('d')).attr('fill', 'transparent')
        .attr('tabindex', 0).attr('role', 'img').attr('aria-label', 'Mauritanie : pays importateur, destination de tous les flux').datum(MRT);

      /* ═══ 3. Note de pied : 2 lignes exactes, mots « thé » et « sucre » cliquables (légende) ═══ */
      const gNoteZ = gNote.append('g').attr('class', 'zoomable-hide');
      const gNoteIn = gNoteZ.append('g').attr('class', 'note-g');
      const noteSize = U(NOTE_PX), notePitch = U(NOTE_PITCH_PX);
      const noteBase2 = NOTE.baselines[1];
      const mkNote = (cls, y) => gNoteIn.append('text').attr('class', cls).attr('x', NOTE.x).attr('y', y).attr('font-size', noteSize)
        .attr('font-weight', 400).attr('fill', NOTE.color).style('font-variant-numeric', 'tabular-nums');
      const noteL1 = mkNote('note-l1', noteBase2 - notePitch).text(NOTE.lines[0]);
      const noteL2 = mkNote('note-l2', noteBase2);
      // seconde ligne découpée autour des deux mots de la légende : « vert foncé = » | thé | « · vert olive = » | sucre
      const legendWords = [];
      NOTE.lines[1].split(/(thé|sucre)/).filter(Boolean).forEach(part => {
        const ts = noteL2.append('tspan').text(part);
        if (part === 'thé' || part === 'sucre') { ts.attr('class', 'legend-word').attr('data-product', part === 'thé' ? 'tea' : 'sugar'); legendWords.push(ts); }
      });
      const gLegend = gNoteIn.append('g').attr('class', 'legend-hits');
      const legendHits = [];

      /** Place la note : alignée à droite sur le bord de la carte (la 1re ligne, en Work Sans, serait plus large que dans la figure),
       *  puis pose les zones cliquables sur les mots de la légende. Rappelée quand les polices sont prêtes (mesure de texte). */
      function layoutNote() {
        const w1 = noteL1.node().getComputedTextLength();
        const right = NOTE.bboxPt[2];
        const x0 = w1 > 0 ? Math.min(NOTE.x, right - w1) : NOTE.x;
        noteL1.attr('x', x0); noteL2.attr('x', x0);
        gLegend.selectAll('*').remove(); legendHits.length = 0;
        legendWords.forEach(ts => {
          const b = ts.node().getBBox(), prod = ts.attr('data-product');
          if (!(b.width > 0)) return;
          const pad = U(8);
          const hit = gLegend.append('rect').attr('class', 'legend-hit').attr('data-product', prod)
            .attr('x', b.x - pad).attr('y', b.y - pad).attr('width', b.width + 2 * pad).attr('height', b.height + 2 * pad)
            .attr('fill', 'transparent').attr('role', 'button').attr('tabindex', 0).attr('aria-pressed', filter === prod ? 'true' : 'false')
            .attr('aria-label', 'Isoler le ' + (prod === 'tea' ? 'thé' : 'sucre') + ' sur la carte ; un second appui revient à tous les flux');
          hit.on('pointerenter.leg focus.leg', () => { preview = prod; applyFilter(); })
            .on('pointerleave.leg blur.leg', () => { preview = null; applyFilter(); })
            .on('click.leg', ev => { ev.stopPropagation(); toggleFilter(prod); })
            .on('keydown.leg', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); toggleFilter(prod); } });
          legendHits.push(hit);
        });
      }

      /* ═══ 4. Info-bulles (survol, tactile, focus clavier) ═══ */
      const fr1 = v => kit.fr(v, 1);
      const prodName = f => (f.product === 'tea' ? 'thé' : 'sucre');
      const cover = prod => D.flows.filter(f => f.product === prod).reduce((s, f) => s + f.valueMusd, 0) / D.totals[prod === 'tea' ? 'tea' : 'sugar'].valueMusd * 100;
      function tipFlow(it) {
        const f = it.f, prov = String(D.meta.period.provisionalYear);
        const years = Object.keys(f.yearlyUsd).map(y => y + (y === prov ? '*' : '') + '&nbsp;' + (f.yearlyUsd[y] > 0 ? fr1(f.yearlyUsd[y] / 1e6) : '—')).join(' · ');
        let h = '<span class="tip-head"><i class="tip-dot" style="background:' + f.stroke.color + '"></i><b>' + kit.esc(f.country) + ' — ' + prodName(f) + '</b></span>' +
          '<span class="tip-line">' + fr1(f.valueMusd) + '&nbsp;M&nbsp;USD cumulés sur 2020–2025</span>' +
          '<span class="tip-line"><b>' + fr1(f.sharePct) + '&nbsp;%</b> du ' + prodName(f) + ' importé</span>' +
          '<span class="tip-line">' + ordinal(f.productRank) + ' fournisseur de ' + prodName(f) + '</span>';
        if (f.product === 'tea') h += '<span class="tip-sub">Le thé ne pèse que ' + fr1(D.totals.tea.valueMusd) + '&nbsp;M&nbsp;USD, contre ' + fr1(D.totals.sugar.valueMusd) + '&nbsp;M&nbsp;USD pour le sucre.</span>';
        h += '<span class="tip-sub">M&nbsp;USD par an : ' + years + (years.indexOf('*') >= 0 ? '<br>* ' + prov + ' : valeur provisoire' : '') + '</span>';
        return h + '<span class="tip-hint">Clic : zoom sur le trajet</span>';
      }
      function tipMrt() {
        return '<span class="tip-head"><i class="tip-dot" style="background:' + MRT.color + '"></i><b>Mauritanie</b></span>' +
          '<span class="tip-line">Importé 2020–2025 : thé <b>' + fr1(D.totals.tea.valueMusd) + '&nbsp;M&nbsp;USD</b> · sucre <b>' + fr1(D.totals.sugar.valueMusd) + '&nbsp;M&nbsp;USD</b></span>' +
          '<span class="tip-sub">Valeur CAF déclarée ; les ' + D.flows.length + ' flux dessinés couvrent ' + fr1(cover('tea')) + '&nbsp;% du thé et ' + fr1(cover('sugar')) + '&nbsp;% du sucre.</span>';
      }
      const tipTargets = [];                       // éléments interactifs d'un flux (pour la mise en évidence et le zoom)
      items.forEach(it => {
        const nodes = [it.hit.node(), it.country.node(), it.dot.node()].concat(it.labText ? [it.labText.node()] : []);
        nodes.forEach(n => { d3.select(n).datum(it); if (n !== it.hit.node()) { n.setAttribute('tabindex', '-1'); n.setAttribute('aria-hidden', 'true'); n.setAttribute('aria-label', ''); } });
        it.nodes = nodes; tipTargets.push.apply(tipTargets, nodes);
      });
      const unbindTips = [
        charts.bindTip(d3.selectAll(tipTargets), it => tipFlow(it), ctx.tooltip),
        charts.bindTip(mrtHit, () => tipMrt(), ctx.tooltip)
      ];

      /* ═══ 5. Mise en évidence, légende cliquable, zoom ═══ */
      let hoverIt = null, zoomIt = null, filter = null, preview = null;
      function applyFocus() {
        const it = hoverIt || zoomIt, iso = it ? it.iso : null;
        svg.classed('has-focus', !!it);
        svg.selectAll('.fx').classed('is-focus', function () { return iso !== null && this.dataset.iso3 === iso; });
      }
      function setHover(it) { hoverIt = it; applyFocus(); }
      function applyFilter() {
        const eff = filter || preview;
        svg.attr('data-product-filter', eff);
        legendHits.forEach(h => h.attr('aria-pressed', h.attr('data-product') === filter ? 'true' : 'false'));
        legendWords.forEach(ts => ts.classed('is-on', ts.attr('data-product') === filter).classed('is-hover', ts.attr('data-product') === preview && filter !== preview));
      }
      function toggleFilter(prod) { filter = filter === prod ? null : prod; applyFilter(); ctx.announce(filter ? 'Seul le ' + (prod === 'tea' ? 'thé' : 'sucre') + ' est affiché.' : 'Tous les flux sont affichés.'); }

      items.forEach(it => {
        d3.selectAll(it.nodes)
          .on('pointerenter.fx focus.fx', () => setHover(it))
          .on('pointerleave.fx blur.fx', () => setHover(null))
          .on('click.fx', ev => { ev.stopPropagation(); toggleZoom(it); })
          .on('keydown.fx', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); toggleZoom(it); } });
      });
      mrtHit.on('pointerenter.fx focus.fx', () => { svg.classed('is-breathe', true); })
        .on('pointerleave.fx blur.fx', () => { svg.classed('is-breathe', false); });

      // — zoom doux sur un trajet : le viewBox glisse vers la boîte du trajet (même rapport d'aspect), les étiquettes gardent leur taille —
      let view = VIEW.slice(), zoomTw = null;
      const ASPECT = VIEW[2] / VIEW[3];
      function routeBox(it) {
        const f = it.f, pts = f.curve.points.concat([f.xy, MRT.xy]);
        if (f.label) { const b = f.label.bboxPt; pts.push([b[0], b[1]], [b[2], b[3]]); }   // l'étiquette (contre-échelle) tient dans sa boîte d'origine
        const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
        const x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
        let w = Math.max((x1 - x0) * (1 + 2 * ZOOM_PAD), (y1 - y0) * (1 + 2 * ZOOM_PAD) * ASPECT, ZOOM_MIN_W);
        w = Math.min(w, VIEW[2]);
        const h = w / ASPECT;
        const x = Math.max(VIEW[0], Math.min((x0 + x1) / 2 - w / 2, VIEW[0] + VIEW[2] - w));    // la vue reste dans la partie visible de la figure
        const y = Math.max(VIEW[1], Math.min((y0 + y1) / 2 - h / 2, VIEW[1] + VIEW[3] - h));
        return [x, y, w, h];
      }
      function setView(v) {
        view = v;
        svg.attr('viewBox', v.map(n => +n.toFixed(3)).join(' '));
        const k = VIEW[2] / v[2];                                  // facteur de zoom ; 1 = carte entière
        svg.style('--bs', k > 1.001 ? String(+(1 / Math.pow(k, 0.7)).toFixed(4)) : null);   // points et perles grossissent moins que la carte
        labelWraps.forEach(w => w.sel.attr('transform', k > 1.001 ? 'translate(' + w.x + ',' + w.y + ') scale(' + (1 / k) + ') translate(' + (-w.x) + ',' + (-w.y) + ')' : null));
      }
      function tweenView(to, done) {
        if (zoomTw) zoomTw.cancel();
        const from = view.slice();
        zoomTw = anim.tween(t => setView(from.map((a, i) => a + (to[i] - a) * t)), ZOOM_MS, 'inOut');
        zoomTw.done.then(() => { zoomTw = null; if (done) done(); });
      }
      function showBack(on) { backBtn.classList.toggle('is-on', on); backBtn.tabIndex = on ? 0 : -1; }
      function zoomTo(it) {
        zoomIt = it; applyFocus(); ctx.tooltip.hide();
        host.classList.add('is-zoomed'); showBack(true);
        tweenView(routeBox(it));
        ctx.announce('Zoom sur le trajet ' + it.f.country + ', ' + prodName(it.f) + '. Échap pour revenir à la carte entière.');
      }
      function zoomOut(instant) {
        if (!zoomIt && !host.classList.contains('is-zoomed')) return;
        zoomIt = null; applyFocus(); showBack(false);
        const end = () => host.classList.remove('is-zoomed');
        if (instant) { if (zoomTw) zoomTw.cancel(); zoomTw = null; setView(VIEW.slice()); end(); } else tweenView(VIEW.slice(), end);
      }
      function toggleZoom(it) { if (zoomIt === it) zoomOut(); else zoomTo(it); }
      backBtn.addEventListener('click', ev => { ev.stopPropagation(); zoomOut(); });
      svg.on('click.zoom', () => { if (zoomIt) zoomOut(); });
      // Échap : revient à la carte entière avant que le moteur n'ouvre la vue d'ensemble (preventDefault → le moteur ignore la touche)
      const onKey = ev => { if (ev.key === 'Escape' && zoomIt) { ev.preventDefault(); ev.stopPropagation(); zoomOut(); } };
      ctx.root.addEventListener('keydown', onKey);

      /* ═══ 6. Rendu d'un flux à une progression p ∈ [0,1] (tracé, épaisseur, pays, point, étiquette, perles) ═══ */
      let ambient = true;                            // boucles ambiantes autorisées (non à l'impression, non en mouvement réduit)
      function paint(it, p) {
        it.p = p;
        const f = it.f, on = p > 0;
        if (on !== it.on) { it.on = on; it.fxs.forEach(g => g.attr('data-on', on ? 1 : 0)); }
        if (p < 1 && it.beadAnims.length) stopBeads(it);
        const q = clamp01(p / DRAW_END);
        if (p >= 1) it.line.attr('stroke-dasharray', null).attr('stroke-dashoffset', null);
        else it.line.attr('stroke-dasharray', it.len + ' ' + it.len).attr('stroke-dashoffset', it.len * (1 - q));
        it.line.attr('stroke-width', f.stroke.widthPt * (GROW_MIN + (1 - GROW_MIN) * p));
        it.country.attr('opacity', clamp01(p / 0.6));
        it.dot.attr('opacity', clamp01(p / 0.12));
        if (it.labText) {
          it.labText.attr('opacity', clamp01((p - 0.5) / 0.5));
          if (it.labTspans.length > 1) it.labTspans[1].textContent = countLine(f.label.lines[1], clamp01((p - 0.35) / 0.65));   // compteur 0 → 131 M USD · 98 %
        }
        if (p >= 1 && ambient && !it.beadAnims.length) startBeads(it);
      }

      /* — perles qui circulent le long d'un arc (Web Animations infinies, id « atay:loop » : le moteur les coupe à la sortie) — */
      function startBeads(it) {
        if (ctx.reduced || !ambient) return;
        const L = it.len, px = L * SC, dur = Math.max(3600, Math.min(9000, px / BEAD_SPEED));
        const n = Math.max(2, Math.min(4, Math.round(px / 320)));
        const node = it.line.node(), pts = [];
        for (let k = 0; k <= BEAD_SAMPLES; k++) pts.push(node.getPointAtLength(L * k / BEAD_SAMPLES));
        const kf = pts.map((pt, k) => {
          const u = k / BEAD_SAMPLES;
          return { offset: u, translate: pt.x.toFixed(2) + 'px ' + pt.y.toFixed(2) + 'px', opacity: Math.min(1, u / 0.07, (1 - u) / 0.07) };
        });
        const r = it.f.stroke.widthPt > U(20) ? U(7) : U(5.5);
        for (let i = 0; i < n; i++) {
          const c = it.gBeads.append('circle').attr('class', 'bead').attr('r', r).attr('cx', 0).attr('cy', 0).attr('fill', '#fff')
            .attr('stroke', it.f.dot.color).attr('stroke-width', U(1.6)).style('opacity', 0);
          const a = c.node().animate(kf, { duration: anim.ms(dur), delay: -anim.ms(dur) * (i / n), iterations: Infinity, easing: 'linear', fill: 'none' });
          a.id = 'atay:loop';
          it.beadAnims.push(a);
        }
      }
      function stopBeads(it) {
        it.beadAnims.forEach(a => { try { a.cancel(); } catch (e) { /* ignoré */ } });
        it.beadAnims = [];
        it.gBeads.selectAll('*').remove();
      }
      /* — anneau qui pulse autour de la Mauritanie — */
      let ringAnim = null;
      function startRing() {
        stopRing();
        if (ctx.reduced || !ambient) return;
        ringAnim = ring.node().animate([
          { offset: 0, scale: '.3', opacity: 0 }, { offset: 0.14, opacity: 0.8 }, { offset: 1, scale: '2.2', opacity: 0 }
        ], { duration: anim.ms(2600), delay: anim.ms(T.ring), iterations: Infinity, easing: 'ease-out', fill: 'backwards' });
        ringAnim.id = 'atay:loop';
      }
      function stopRing() { if (ringAnim) { try { ringAnim.cancel(); } catch (e) { /* ignoré */ } ringAnim = null; } }

      /* ═══ 7. États : render(étape) est IDEMPOTENT ; les flux se tracent / se détracent vers leur origine ═══ */
      function setFlow(it, target, animate, delay) {
        if (it.tw) { it.tw.cancel(); it.tw = null; }
        if (!animate) { paint(it, target); return; }
        const from = it.p;
        if (from === target) return;
        const dur = it.dur * (target === 1 ? 1 : 0.7) * Math.abs(target - from);
        const tw = anim.tween(t => paint(it, from + (target - from) * t), dur, 'inOut', { delay });
        it.tw = tw;
        tw.done.then(() => { if (it.tw === tw) it.tw = null; });
      }
      function render(state, animate, entering) {
        const a = !!animate && !ctx.reduced;
        const cascade = items.filter(it => it.step === LAST_STEP);
        items.forEach(it => {
          const target = state >= it.step ? 1 : 0;
          let delay = 0;
          if (a) {
            const k = cascade.indexOf(it);
            if (target === 1) delay = (entering ? T.entry : T.change) + (k >= 0 ? k * T.cascade : 0);
            else delay = k >= 0 ? (cascade.length - 1 - k) * T.uncascade : 0;
          }
          setFlow(it, target, a, delay);
        });
      }

      /* — calques fixes : fond de carte, Mauritanie, étiquette, note (animations réversibles, créées à l'état caché) — */
      const hLand = charts.fade(landPath, { dur: T.land.dur, delay: T.land.delay, paused: true });
      const hMrt = charts.pop(mrtPath, { dur: T.mrt.dur, delay: T.mrt.delay, paused: true });
      const hMrtLabel = charts.fade(gMrtLabel, { dur: T.mrtLabel.dur, delay: T.mrtLabel.delay, paused: true });
      const hNote = charts.fade(gNoteIn, { dur: T.note.dur, delay: T.note.delay, paused: true });
      const fixed = charts.group([hLand, hMrt, hMrtLabel, hNote]);
      fixed.reset();
      items.forEach(it => paint(it, 0));

      // La note se mesure avec la police finale : on la place maintenant puis quand les polices sont prêtes.
      layoutNote();
      if (document.fonts && document.fonts.load) {
        Promise.all([document.fonts.load('400 24px "Work Sans"'), document.fonts.ready]).then(() => { if (svg.node().isConnected) layoutNote(); }, () => {});
      }
      setView(VIEW.slice());

      /* ═══ 8. Cycle de vie ═══ */
      function resetInteractions() {
        hoverIt = null; preview = null; filter = null;
        svg.classed('is-breathe', false); applyFocus(); applyFilter();
        zoomOut(true); showBack(false);
        ctx.tooltip.hide();
      }
      function stopAmbient() { items.forEach(stopBeads); stopRing(); }
      function cancelTweens(finish) {
        items.forEach(it => { if (it.tw) { const t = it.tw; it.tw = null; if (finish) t.finish(); else t.cancel(); } });
      }

      return {
        // enter() est appelée à CHAQUE entrée : on repart de l'état 0 (rien de tracé), puis on joue l'entrée
        enter(opts) {
          const a = !!opts.animate && !ctx.reduced;
          ambient = !opts.final && !ctx.reduced;
          cancelTweens(false); stopAmbient(); resetInteractions();
          items.forEach(it => paint(it, 0));
          fixed.reset();
          if (a) { fixed.handles.forEach(h => h.play()); startRing(); } else { fixed.final(); startRing(); }
          render(0, a, true);
        },
        step(i, opts) {
          zoomOut(!(opts && opts.animate) || ctx.reduced);   // un changement d'étape ramène toujours la carte entière
          render(i, !!(opts && opts.animate), false);
        },
        leave() {
          ambient = false;
          cancelTweens(true);                               // un tracé en cours s'achève (la slide reste visible pendant la transition)
          if (zoomTw) { zoomTw.cancel(); zoomTw = null; }
          ctx.tooltip.hide();
        },
        final() { ambient = false; cancelTweens(false); stopAmbient(); resetInteractions(); fixed.final(); render(LAST_STEP, false, false); },
        destroy() { unbindTips.forEach(f => f()); ctx.root.removeEventListener('keydown', onKey); cancelTweens(false); stopAmbient(); }
      };
    }
  });
})();
