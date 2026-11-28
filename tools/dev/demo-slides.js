/* ATAY — démo isolée du moteur : slides de démonstration (tools/dev/demo.html).
   EXEMPLE CANONIQUE pour les auteurs de slides : chaque slide illustre un morceau du contrat (ARCHITECTURE §5 et §6).
   Les chiffres affichés ici sont FICTIFS (démonstration) : ne jamais les reprendre dans les vraies slides.

     demo-accueil  data-anim variés · boucles (sway, float) · parallaxe · compteurs · transition « fade »
     demo-anim     catalogue des 12 data-anim en cascade (data-stagger) · 5 boucles · transition « slide »
     demo-chart    2 ÉTAPES · data-from / data-to · graphique D3 animé (courbe, colonnes, motif hachuré, info-bulle) · « wipe »
     demo-verre    slide-verre · transition « pour » · liens data-go · vapeur
     demo-quiz     predict (question « À votre avis ? », touche Q) · compteur
     demo-simple   slide SANS étape · ctx.timer nettoyé à la sortie · transition « zoom »
     demo-extra    slide « bonus » (tier extra) : absente de la version courte
     demo-erreur   plante dans create() avec ?fail : le reste du deck continue
   (demo-absente est listée dans demo-order.js sans fichier : écran « Slide en construction ».)

   Règles d'or rappelées ici :
     • le CSS d'une slide est préfixé par #slide-<id> ;
     • create(ctx) construit le DOM UNE fois ; enter() est appelée à CHAQUE entrée (y compris les retours) → remettre à l'état 0 ;
     • step(i, opts) est idempotent et sans mémoire : on peut aller de n'importe quel état à n'importe quel autre ;
     • opts.animate === false ou ctx.reduced → état final tout de suite, sans mouvement. */

/* ═══ 1. Accueil : l'essentiel de la syntaxe déclarative ═══════════════════════════════════════════════ */
ATAY.defineSlide({
  id: 'demo-accueil',
  title: 'Démo du moteur ATAY : chaque brique du contrat en quelques slides',
  short: 'Accueil',
  steps: 0,
  transition: 'fade',
  duration: 20,
  css: `
#slide-demo-accueil { background: var(--beige); }
#slide-demo-accueil .shape { position: absolute; border-radius: 50%; }
#slide-demo-accueil .shape-a { left: -170px; top: -190px; width: 620px; height: 620px; background: var(--sage); opacity: .55; }
#slide-demo-accueil .shape-b { right: -150px; bottom: -190px; width: 700px; height: 700px; background: var(--olive); }
#slide-demo-accueil .shape-c { right: 330px; top: 110px; width: 150px; height: 150px; background: var(--accent-light); }
#slide-demo-accueil .leaf { position: absolute; display: block; height: auto; pointer-events: none; }
#slide-demo-accueil .leaf-1 { left: 1230px; top: 250px; width: 330px; rotate: 24deg; }
#slide-demo-accueil .leaf-2 { left: 1600px; top: 560px; width: 210px; rotate: -32deg; }
#slide-demo-accueil .kicker { position: absolute; left: 150px; top: 130px; padding: 12px 34px; border-radius: 999px; background: var(--deep); color: #fff; font: 700 30px/1.2 var(--font-text); letter-spacing: .06em; }
#slide-demo-accueil h1 { position: absolute; left: 150px; top: 240px; margin: 0; font: 400 116px/1.04 var(--font-title); }
#slide-demo-accueil .lead { position: absolute; left: 150px; top: 405px; width: 1100px; margin: 0; font: 400 40px/1.35 var(--font-text); color: var(--text-soft); }
#slide-demo-accueil .stats { position: absolute; left: 150px; top: 640px; display: flex; gap: 40px; }
#slide-demo-accueil .stat { width: 410px; padding: 30px 34px 28px; border: 3px solid var(--olive); border-radius: 24px; background: #fff; }
#slide-demo-accueil .num { display: block; font: 400 88px/1 var(--font-title); color: var(--deep); font-variant-numeric: tabular-nums; }
#slide-demo-accueil .stat span.lbl { display: block; margin-top: 12px; font: 500 28px/1.25 var(--font-text); color: var(--text-soft); }
#slide-demo-accueil .hint { position: absolute; left: 150px; top: 950px; margin: 0; font: 500 28px/1.3 var(--font-text); color: var(--text-soft); }
#slide-demo-accueil .hint b { padding: 2px 12px; border-radius: 8px; background: #fff; border: 2px solid var(--grid); font-weight: 700; color: var(--deep); }
`,
  create(ctx) {
    // ctx.kit.asset(...) : URL d'un fichier de assets/ — fonctionne depuis index.html comme depuis tools/dev/.
    const leaf = ctx.kit.asset('img/leaf.webp');
    ctx.root.innerHTML = `
      <!-- Parallaxe : data-parallax="profondeur" (0–0,1) décale l'élément selon la souris. Les formes lointaines bougent peu. -->
      <i class="shape shape-a" data-anim="fade" data-dur="1200" data-parallax="0.02"></i>
      <i class="shape shape-b" data-anim="fade" data-dur="1200" data-delay="150" data-parallax="0.05"></i>
      <i class="shape shape-c" data-anim="pop" data-delay="600" data-loop="float" data-parallax="0.09"></i>
      <!-- Feuilles : entrée « drop » puis balancement permanent « sway » (coupé en ?test et en mouvement réduit). -->
      <img class="leaf leaf-1" src="${leaf}" alt="" draggable="false" data-anim="drop" data-delay="400" data-dur="900" data-loop="sway" data-parallax="0.07">
      <img class="leaf leaf-2" src="${leaf}" alt="" draggable="false" data-anim="drop" data-delay="650" data-dur="900" data-loop="sway" data-parallax="0.04">

      <p class="kicker" data-anim="left" data-delay="100">ATAY · démonstration du moteur</p>
      <h1 data-anim="rise" data-delay="250" data-dur="800">Démo du moteur ATAY</h1>
      <p class="lead" data-anim="rise" data-delay="450">Étapes, animations, graphique D3, transitions et questions&nbsp;: tout le contrat, en quelques slides.</p>

      <!-- Compteurs : data-count (valeur finale), data-decimals, data-suffix, data-prefix, data-from-value ; format français automatique. -->
      <div class="stats" data-stagger="160" data-delay="800">
        <div class="stat" data-anim="rise"><b class="num" data-count="11579">11&#8239;579</b><span class="lbl">tonnes (valeur fictive)</span></div>
        <div class="stat" data-anim="rise"><b class="num" data-count="3.3" data-decimals="1" data-suffix=" kg">3,3&nbsp;kg</b><span class="lbl">par habitant (fictif)</span></div>
        <div class="stat" data-anim="rise"><b class="num" data-count="40" data-prefix="+" data-suffix=" %">+40&nbsp;%</b><span class="lbl">en dix ans (fictif)</span></div>
      </div>

      <p class="hint" data-anim="fade" data-delay="1700"><b>→</b> avancer · <b>←</b> reculer · <b>Q</b> questions · <b>V</b> version · <b>F</b> plein écran</p>`;
    // Rien d'autre à faire : l'entrée est entièrement déclarative. Le moteur joue data-anim à chaque enter().
    return { enter() {}, step() {}, leave() {}, final() {} };
  }
});

/* ═══ 2. Catalogue : tous les data-anim, cascade et boucles ═══════════════════════════════════════════ */
ATAY.defineSlide({
  id: 'demo-anim',
  title: 'Chaque élément entre en scène : cascade, boucles, parallaxe, compteurs',
  short: 'Catalogue',
  steps: 0,
  transition: 'slide',
  css: `
#slide-demo-anim .title { position: absolute; left: 110px; top: 52px; width: 1600px; margin: 0; font: 400 62px/1.1 var(--font-title); }
#slide-demo-anim .grid { position: absolute; left: 110px; top: 235px; width: 1700px; display: grid; grid-template-columns: repeat(4, 1fr); gap: 30px; }
#slide-demo-anim .tile { height: 200px; padding: 24px 26px; border: 3px solid var(--olive); border-radius: 22px; background: #fff; overflow: hidden; }
#slide-demo-anim .tile code { display: block; font: 700 27px/1.2 var(--font-text); color: var(--deep); }
#slide-demo-anim .tile p { margin: 8px 0 0; font: 400 24px/1.3 var(--font-text); color: var(--text-soft); }
#slide-demo-anim .tile svg { display: block; margin-top: 4px; }
#slide-demo-anim .loops { position: absolute; left: 110px; top: 935px; width: 1700px; display: grid; grid-template-columns: repeat(5, 1fr); align-items: end; }
#slide-demo-anim .loop { display: flex; align-items: center; gap: 18px; height: 120px; }
#slide-demo-anim .loop code { font: 700 24px/1.2 var(--font-text); color: var(--text-soft); }
#slide-demo-anim .loop .leaf { width: 78px; height: auto; rotate: 20deg; }
#slide-demo-anim .loop .cup { font-size: 92px; color: var(--deep); line-height: 1; }
#slide-demo-anim .loop .dot { width: 64px; height: 64px; border-radius: 50%; background: var(--accent); }
#slide-demo-anim .loop svg.ring { width: 84px; height: 84px; }
#slide-demo-anim .loop .glass { position: relative; width: 70px; height: 112px; }
#slide-demo-anim .loop .glass img { display: block; width: 100%; height: 100%; }
#slide-demo-anim .loop .steam-host { position: absolute; left: 0; top: 0; width: 100%; height: 0; }
#slide-demo-anim .deco { position: absolute; border-radius: 50%; }
`,
  create(ctx) {
    const A = ctx.kit.asset;
    ctx.root.innerHTML = `
      <i class="deco" style="right:-90px;top:-110px;width:360px;height:360px;background:var(--sage);opacity:.45" data-anim="fade" data-parallax="0.03"></i>
      <i class="deco" style="right:120px;top:40px;width:90px;height:90px;background:var(--accent-light)" data-anim="pop" data-delay="500" data-parallax="0.08"></i>
      <h2 class="title" data-anim="rise">Chaque élément entre en scène : cascade, boucles, parallaxe, compteurs</h2>

      <!-- data-stagger sur le PARENT : ses enfants [data-anim] entrent à la suite, 70 ms d'écart (sans data-delay individuel). -->
      <div class="grid" data-stagger="70" data-delay="250">
        <div class="tile" data-anim="fade"><code>fade</code><p>apparition en fondu</p></div>
        <div class="tile" data-anim="rise"><code>rise</code><p>monte depuis le bas</p></div>
        <div class="tile" data-anim="drop"><code>drop</code><p>tombe depuis le haut</p></div>
        <div class="tile" data-anim="left"><code>left</code><p>glisse depuis la gauche</p></div>
        <div class="tile" data-anim="right"><code>right</code><p>glisse depuis la droite</p></div>
        <div class="tile" data-anim="zoom"><code>zoom</code><p>grossit en fondu</p></div>
        <div class="tile" data-anim="pop" data-ease="spring"><code>pop</code><p>rebond (courbe « spring »)</p></div>
        <div class="tile" data-anim="wipe-x" data-dur="1000"><code>wipe-x</code><p>révélé de gauche à droite</p></div>
        <div class="tile" data-anim="wipe-y" data-dur="1000"><code>wipe-y</code><p>révélé de haut en bas</p></div>
        <div class="tile" data-anim="blur"><code>blur</code><p>net après un flou</p></div>
        <div class="tile" data-anim="fade"><code>draw</code>
          <svg viewBox="0 0 300 90" width="300" height="90" aria-hidden="true"><path data-anim="draw" data-dur="1400" d="M8 70 C 50 8, 100 96, 150 40 S 250 14, 292 54" fill="none" stroke="#086536" stroke-width="7" stroke-linecap="round"/></svg>
        </div>
        <div class="tile" data-anim="fade"><code>type</code><p data-anim="type" data-dur="1600">machine à écrire, lettre à lettre</p></div>
      </div>

      <!-- Boucles ambiantes : data-loop="sway | float | pulse | spin | steam". Elles démarrent après l'entrée et s'arrêtent à la sortie. -->
      <div class="loops" data-stagger="120" data-delay="1500">
        <div class="loop" data-anim="rise"><img class="leaf" src="${A('img/leaf.webp')}" alt="" draggable="false" data-loop="sway"><code>sway</code></div>
        <div class="loop" data-anim="rise"><span class="cup" data-loop="float">${ATAY.icons.cup}</span><code>float</code></div>
        <div class="loop" data-anim="rise"><i class="dot" data-loop="pulse"></i><code>pulse</code></div>
        <div class="loop" data-anim="rise"><svg class="ring" viewBox="0 0 84 84" aria-hidden="true" data-loop="spin"><circle cx="42" cy="42" r="34" fill="none" stroke="#648B33" stroke-width="7" stroke-dasharray="26 16" stroke-linecap="round"/></svg><code>spin</code></div>
        <div class="loop" data-anim="rise"><div class="glass"><img src="${A('img/glass.webp')}" alt="" draggable="false"><i class="steam-host" data-loop="steam"></i></div><code>steam</code></div>
      </div>`;
    return { enter() {}, step() {}, leave() {}, final() {} };
  }
});

/* ═══ 3. Graphique D3 à étapes : le graphique reste en place et change d'état ═════════════════════════ */
ATAY.defineSlide({
  id: 'demo-chart',
  title: 'Un graphique qui change d’état sans quitter la slide',
  short: 'Graphique D3',
  steps: 2,                       // 3 états : 0 = courbe · 1 = + colonnes · 2 = + record mis en valeur
  transition: 'wipe',
  duration: 45,
  css: `
#slide-demo-chart .title { position: absolute; left: 110px; top: 90px; width: 1750px; margin: 0; font: 400 71px/1.1 var(--font-title); }
#slide-demo-chart .chart { position: absolute; left: 100px; top: 250px; width: 1300px; height: 640px; }
#slide-demo-chart .hint { position: absolute; left: 110px; top: 925px; width: 1300px; margin: 0; font: 500 28px/1.35 var(--font-text); color: var(--text-soft); }
#slide-demo-chart .src { position: absolute; left: 110px; top: 1000px; margin: 0; font: 400 22px/1.3 var(--font-text); color: var(--text-soft); }
#slide-demo-chart .panel { position: absolute; left: 1460px; top: 270px; width: 380px; padding: 36px 36px 30px; border-radius: 22px; background: var(--olive); color: #fff; }
#slide-demo-chart .panel .kpi { display: block; margin: 8px 0 4px; font: 400 84px/1 var(--font-title); color: var(--accent-light); font-variant-numeric: tabular-nums; }
#slide-demo-chart .panel p { margin: 0; font: 400 26px/1.35 var(--font-text); }
#slide-demo-chart .panel .tagline { font: 700 24px/1.2 var(--font-text); letter-spacing: .08em; text-transform: uppercase; }
#slide-demo-chart .bar { transition: fill .45s ease; cursor: pointer; }
#slide-demo-chart .bar.is-hover, #slide-demo-chart .dot.is-hover { filter: brightness(.92); }
#slide-demo-chart .dot { cursor: pointer; }
#slide-demo-chart [tabindex]:focus-visible { outline: 3px solid var(--olive); outline-offset: 3px; }
`,
  create(ctx) {
    const { d3, kit, charts } = ctx, C = charts.colors;
    // Données FICTIVES de démonstration (kt = milliers de tonnes). Dans une vraie slide : ctx.data['<id>'] (fichier data/<id>.js).
    const data = [[2015, 11.6], [2016, 24.5], [2017, 25.2], [2018, 26.1], [2019, 24.9], [2020, 27.0], [2021, 27.8], [2022, 28.3], [2023, 27.5], [2024, 29.0], [2025, 30.6]]
      .map(([year, v]) => ({ year, v }));
    const last = data[data.length - 1];

    ctx.root.innerHTML = `
      <h2 class="title" data-anim="rise">Un graphique qui change d’état sans quitter la slide</h2>
      <div class="chart" data-anim="fade" data-delay="300"></div>
      <!-- data-from / data-to : visible seulement pour from ≤ étape ≤ to (entre et sort avec son animation). -->
      <p class="hint" data-anim="rise" data-from="1" data-to="1">Étape 1 : les colonnes poussent sous la courbe ; survolez un point ou une colonne.</p>
      <p class="hint" data-anim="rise" data-from="2">Étape 2 : le record provisoire est mis en valeur (colonne hachurée = valeur provisoire).</p>
      <aside class="panel" data-anim="right" data-from="2">
        <span class="tagline">Record provisoire</span>
        <b class="kpi" data-count="${last.v}" data-decimals="1" data-suffix=" kt">${kit.fr(last.v, 1)}&nbsp;kt</b>
        <p>en ${last.year} (valeur fictive de démonstration)</p>
      </aside>
      <p class="src">Données fictives, uniquement pour illustrer le moteur.</p>`;

    // — Échelles et axes (px de scène : 1 unité SVG = 1 px) —
    const c = charts.svg(ctx.root.querySelector('.chart'), {
      w: 1300, h: 640, margin: { top: 50, right: 30, bottom: 70, left: 90 },
      label: 'Importations de thé de 2015 à 2025 (données fictives de démonstration), en milliers de tonnes'
    });
    const x = d3.scaleBand().domain(data.map(d => d.year)).range([0, c.iw]).padding(0.28);
    const y = d3.scaleLinear().domain([0, 35]).range([c.ih, 0]);
    const cx = d => x(d.year) + x.bandwidth() / 2;
    charts.axisY(c, y, { ticks: 5, grid: true, format: charts.fmt(',.0f') });
    charts.axisX(c, x, { format: String });

    // — Marques : colonnes (état 1), courbe et points (état 0), étiquette du record (état 2) —
    const hatchSage = charts.hatch(c.defs, 'demo-chart-hatch-sage', C.sage, { bg: '#fff' });
    const hatchAccent = charts.hatch(c.defs, 'demo-chart-hatch-accent', C.accent, { bg: '#fff' });
    const barsG = c.g.append('g').attr('class', 'bars');
    const bars = barsG.selectAll('rect').data(data).join('rect').attr('class', 'bar')
      .attr('x', d => x(d.year)).attr('y', d => y(d.v)).attr('width', x.bandwidth()).attr('height', d => c.ih - y(d.v)).attr('rx', 6)
      .attr('fill', d => (d.year === last.year ? hatchSage : C.sage)).attr('stroke', d => (d.year === last.year ? C.sage : 'none')).attr('stroke-width', 3)
      .attr('data-year', d => d.year).attr('data-value', d => d.v);       // chaque marque porte son année et sa valeur (relecture par les tests)
    const line = c.g.append('path').datum(data).attr('class', 'line').attr('fill', 'none').attr('stroke', C.tea).attr('stroke-width', 6)
      .attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round').attr('d', d3.line().x(cx).y(d => y(d.v)).curve(d3.curveMonotoneX));
    const dots = c.g.append('g').attr('class', 'dots').selectAll('circle').data(data).join('circle').attr('class', 'dot')
      .attr('cx', cx).attr('cy', d => y(d.v)).attr('r', 10).attr('fill', '#fff').attr('stroke', C.tea).attr('stroke-width', 5)
      .attr('data-year', d => d.year).attr('data-value', d => d.v);
    const tag = charts.label(c.g, { x: cx(last), y: y(last.v) - 66, text: kit.fr(last.v, 1) + ' kt', sub: 'record provisoire', anchor: 'end', color: C.accent, strong: true });

    // — Info-bulles : survol souris, appui tactile et focus clavier —
    const html = d => '<b>' + d.year + '</b><br>' + kit.fr(d.v, 1) + ' kt';
    const unbind = [charts.bindTip(dots, html, ctx.tooltip), charts.bindTip(bars, html, ctx.tooltip)];

    // — Animations réversibles (handles) : play() / reverse() / final() / reset(). paused:true = créées à l'état caché. —
    const hLine = charts.drawLine(line, { dur: 1500, paused: true });
    const hDots = charts.pop(dots, { stagger: 80, delay: 400, paused: true });
    const hBars = charts.growBars(bars, { axis: 'y', stagger: 70, paused: true });
    const hTag = charts.fade(tag, { paused: true });
    const shown = new Map();                       // handle → visible ? (évite de rejouer une animation déjà jouée) ; absent = caché
    function show(h, on, animate) {
      if ((shown.get(h) === true) === on) return;  // déjà dans l'état demandé : rien à animer
      shown.set(h, on);
      if (on) { if (animate) h.play(); else h.final(); } else if (animate) h.reverse(); else h.reset();
    }

    // — render(état, animer) : IDEMPOTENT et sans mémoire. L'état 0, 1 ou 2 est dessiné quel que soit l'état précédent. —
    function render(i, animate) {
      const a = !!animate && !ctx.reduced;
      show(hLine, true, a); show(hDots, true, a);
      show(hBars, i >= 1, a); show(hTag, i >= 2, a);
      barsG.style('pointer-events', i >= 1 ? null : 'none');
      bars.attr('tabindex', i >= 1 ? 0 : -1);
      bars.filter(d => d.year === last.year).attr('fill', i >= 2 ? hatchAccent : hatchSage).attr('stroke', i >= 2 ? C.accent : C.sage);
    }

    return {
      // enter() est appelée à CHAQUE entrée : on repart de l'état caché puis on joue l'état 0.
      enter(opts) {
        ctx.root.dataset.lastEnter = [opts.animate, opts.direction, opts.step].join(',');   // trace de débogage (lue par engine-test.js)
        shown.clear(); [hLine, hDots, hBars, hTag].forEach(h => h.reset()); render(0, opts.animate);
      },
      step(i, opts) { render(i, opts.animate); },
      leave() { ctx.tooltip.hide(); },
      final() { render(2, false); },
      destroy() { unbind.forEach(f => f()); }
    };
  }
});

/* ═══ 4. Slide-verre : transition « pour », liens data-go, vapeur ═════════════════════════════════════ */
ATAY.defineSlide({
  id: 'demo-verre',
  title: 'Le premier verre : une slide-verre, transition « pour » et liens data-go',
  short: 'Slide-verre',
  steps: 0,
  transition: 'pour',             // la vague de thé : réservée aux slides « verre »
  css: `
#slide-demo-verre .frame { position: absolute; left: 194px; top: 187px; width: 1180px; height: 384px; border: 4px solid var(--olive); border-radius: 14px; }
#slide-demo-verre .question { position: absolute; left: 215px; top: 251px; width: 965px; margin: 0; font: 400 100px/111px var(--font-title); }
#slide-demo-verre .label { position: absolute; left: 196px; top: 648px; margin: 0; font: 400 116px/130px var(--font-title); }
#slide-demo-verre .glass { position: absolute; left: 1072px; top: 87px; width: 376px; height: 585px; rotate: 4deg; }
#slide-demo-verre .glass img { display: block; width: 100%; height: 100%; }
#slide-demo-verre .steam-host { position: absolute; left: 0; top: 0; width: 100%; height: 0; }
#slide-demo-verre .block { position: absolute; left: 1654px; top: 859px; width: 306px; height: 273px; border-radius: 37px; background: var(--olive); }
#slide-demo-verre .leaf { position: absolute; left: 1250px; top: 700px; width: 116px; height: auto; rotate: -29deg; }
#slide-demo-verre .links { position: absolute; left: 196px; top: 870px; display: flex; gap: 24px; }
#slide-demo-verre .go { padding: 16px 34px; border: 3px solid var(--deep); border-radius: 999px; background: #fff; color: var(--deep); font: 700 30px/1.2 var(--font-text); cursor: pointer; transition: background .2s, color .2s; }
#slide-demo-verre .go:hover, #slide-demo-verre .go:focus-visible { background: var(--deep); color: #fff; }
`,
  create(ctx) {
    const A = ctx.kit.asset;
    ctx.root.innerHTML = `
      <div class="frame" data-anim="wipe-x" data-delay="100" data-dur="900"></div>
      <h2 class="question" data-anim="rise" data-delay="350">Combien consommons-nous&nbsp;?</h2>
      <p class="label" data-anim="rise" data-delay="550">Le premier verre</p>
      <div class="glass" data-anim="drop" data-delay="300" data-dur="900"><img src="${A('img/glass.webp')}" alt="Un verre de thé mauritanien avec sa mousse" draggable="false"><i class="steam-host" data-loop="steam"></i></div>
      <div class="block" data-anim="left" data-delay="200"></div>
      <img class="leaf" src="${A('img/leaf.webp')}" alt="" draggable="false" data-anim="drop" data-delay="800" data-loop="sway">
      <!-- data-go="id" : un clic (ou Entrée) navigue vers cette slide. data-go="next" / "prev" aussi. data-step="1" choisit l'étape. -->
      <nav class="links" data-stagger="120" data-delay="1000" aria-label="Liens de démonstration">
        <button type="button" class="go" data-anim="rise" data-go="demo-chart">Voir le graphique</button>
        <button type="button" class="go" data-anim="rise" data-go="demo-chart" data-step="2">… directement à l’étape 2</button>
        <button type="button" class="go" data-anim="rise" data-go="demo-accueil">Retour à l’accueil</button>
      </nav>`;
    return { enter() {}, step() {}, leave() {}, final() {} };
  }
});

/* ═══ 5. Question « À votre avis ? » avant la slide (touche Q ou ?quiz=1) ═════════════════════════════ */
ATAY.defineSlide({
  id: 'demo-quiz',
  title: 'Une question « À votre avis ? » avant la slide (touche Q)',
  short: 'Question',
  steps: 0,
  transition: 'slide',
  // Réponse = le chiffre du titre de la slide ; chaque option a son explication (why) ; after = phrase de conclusion.
  predict: {
    prompt: 'À votre avis, combien de kilos de thé un habitant consomme-t-il par an&nbsp;?',
    options: [
      { t: '0,4 kg', ok: false, why: 'Beaucoup trop bas : ce n’est pas l’ordre de grandeur de la démonstration.' },
      { t: '3,3 kg', ok: true,  why: 'C’est la valeur fictive de la slide : ce nombre s’affiche juste après.' },
      { t: '12 kg',  ok: false, why: 'Trop élevé : regardez encore l’échelle.' }
    ],
    after: 'Valeur fictive, uniquement pour illustrer la carte de question.'
  },
  css: `
#slide-demo-quiz { background: var(--beige); }
#slide-demo-quiz .block { position: absolute; left: -110px; top: 330px; width: 324px; height: 324px; border-radius: 35px; background: var(--olive); }
#slide-demo-quiz .title { position: absolute; left: 270px; top: 130px; width: 1400px; margin: 0; font: 400 71px/1.1 var(--font-title); }
#slide-demo-quiz .big { position: absolute; left: 270px; top: 400px; margin: 0; font: 400 250px/1 var(--font-title); color: var(--deep); font-variant-numeric: tabular-nums; }
#slide-demo-quiz .legend { position: absolute; left: 276px; top: 690px; width: 1200px; margin: 0; font: 400 40px/1.35 var(--font-text); color: var(--text-soft); }
#slide-demo-quiz .leaf { position: absolute; left: 1560px; top: 300px; width: 330px; height: auto; rotate: 24deg; }
`,
  create(ctx) {
    ctx.root.innerHTML = `
      <div class="block" data-anim="left"></div>
      <h2 class="title" data-anim="rise" data-delay="200">Une question « À votre avis&nbsp;? » avant la slide</h2>
      <p class="big" data-anim="zoom" data-delay="500" data-dur="900" data-count="3.3" data-decimals="1" data-suffix=" kg">3,3&nbsp;kg</p>
      <p class="legend" data-anim="fade" data-delay="1200">par habitant et par an (valeur fictive de démonstration). Appuyez sur Q pour activer les questions, puis revenez sur cette slide.</p>
      <img class="leaf" src="${ctx.kit.asset('img/leaf.webp')}" alt="" draggable="false" data-anim="drop" data-delay="700" data-loop="sway">`;
    // enter() reçoit opts.quiz = { correct, revealed, skipped, tries, choice } si une question vient d'être posée.
    return {
      enter(opts) { if (opts.quiz && opts.quiz.correct) ctx.announce('Bonne réponse.'); },
      step() {}, leave() {}, final() {}
    };
  }
});

/* ═══ 6. Slide sans étape : minuteur et nettoyage ═════════════════════════════════════════════════════ */
ATAY.defineSlide({
  id: 'demo-simple',
  title: 'Une slide sans étape : le minuteur est nettoyé à la sortie',
  short: 'Sans étape',
  steps: 0,
  transition: 'zoom',
  css: `
#slide-demo-simple .title { position: absolute; left: 160px; top: 260px; width: 1500px; margin: 0; font: 400 96px/1.08 var(--font-title); }
#slide-demo-simple .note { position: absolute; left: 164px; top: 640px; width: 1300px; margin: 0; font: 400 38px/1.4 var(--font-text); color: var(--text-soft); }
#slide-demo-simple .note b { color: var(--deep); }
#slide-demo-simple .status { position: absolute; left: 164px; top: 860px; margin: 0; padding: 12px 28px; border-radius: 999px; background: var(--deep); color: #fff; font: 700 28px/1.2 var(--font-text); }
#slide-demo-simple .block { position: absolute; right: -60px; top: -60px; width: 360px; height: 360px; border-radius: 0 0 0 80px; background: var(--olive); }
`,
  create(ctx) {
    ctx.root.innerHTML = `
      <div class="block" data-anim="drop" data-dur="900"></div>
      <h2 class="title" data-anim="rise" data-delay="200">Une slide sans étape&nbsp;: tout entre, puis rien ne bouge.</h2>
      <p class="note" data-anim="fade" data-delay="700"><b>ctx.timer(fn, ms)</b> est un setTimeout que le moteur annule tout seul à la sortie de la slide ; <b>ctx.raf(fn)</b> fait de même pour requestAnimationFrame.</p>
      <p class="status" data-anim="pop" data-delay="1000" role="status">Minuteur de 45&nbsp;s armé</p>`;
    const status = ctx.root.querySelector('.status');
    return {
      enter() {
        status.textContent = 'Minuteur de 45 s armé';
        // Si on quitte la slide avant 45 s, le moteur annule ce minuteur (aucune fuite).
        ctx.timer(() => { status.textContent = 'Minuteur déclenché (45 s)'; ctx.announce('Le minuteur de 45 secondes s’est déclenché.'); }, 45000);
      },
      step() {},
      leave() {},      // rien à nettoyer à la main : ctx.timer / ctx.raf sont annulés par le moteur
      final() { status.textContent = 'Minuteur de 45 s armé'; }
    };
  }
});

/* ═══ 7. Slide « bonus » (tier extra) ═════════════════════════════════════════════════════════════════ */
ATAY.defineSlide({
  id: 'demo-extra',
  title: 'Slide bonus : présente seulement dans la version complète',
  short: 'Bonus',
  steps: 1,
  transition: 'fade',
  css: `
#slide-demo-extra { background: var(--deep); color: #fff; }
#slide-demo-extra .title { position: absolute; left: 160px; top: 300px; width: 1500px; margin: 0; font: 400 96px/1.08 var(--font-title); }
#slide-demo-extra .note { position: absolute; left: 164px; top: 700px; width: 1300px; margin: 0; font: 400 40px/1.4 var(--font-text); color: var(--accent-light); }
`,
  create(ctx) {
    ctx.root.innerHTML = `
      <h2 class="title" data-anim="rise">Slide bonus&nbsp;: présente seulement dans la version complète.</h2>
      <p class="note" data-anim="fade" data-from="1">Touche <b>V</b> : bascule entre la version complète et la version courte (la position la plus proche est conservée).</p>`;
    return { enter() {}, step() {}, leave() {}, final() {} };
  }
});

/* ═══ 8. Slide en panne : erreur isolée ═══════════════════════════════════════════════════════════════ */
ATAY.defineSlide({
  id: 'demo-erreur',
  title: 'Une slide en panne n’arrête pas le reste de la présentation',
  short: 'Erreur isolée',
  steps: 0,
  transition: 'fade',
  css: `
#slide-demo-erreur .title { position: absolute; left: 160px; top: 300px; width: 1500px; margin: 0; font: 400 96px/1.08 var(--font-title); }
#slide-demo-erreur .note { position: absolute; left: 164px; top: 700px; width: 1400px; margin: 0; font: 400 40px/1.4 var(--font-text); color: var(--text-soft); }
`,
  create(ctx) {
    // Ouvrir demo.html?fail : create() lève une exception → écran d'erreur pour CETTE slide seulement ; ← → continuent de marcher.
    if (ctx.kit.flag('fail')) throw new Error('Panne simulée dans create() (paramètre ?fail).');
    ctx.root.innerHTML = `
      <h2 class="title" data-anim="rise">Cette slide fonctionne.</h2>
      <p class="note" data-anim="fade" data-delay="300">Ajoutez <b>?fail</b> à l’adresse de la démo pour simuler une exception dans create()&nbsp;: la slide affiche alors un écran d’erreur et le reste continue.</p>`;
    return { enter() {}, step() {}, leave() {}, final() {} };
  }
});
