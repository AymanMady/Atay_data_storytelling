/* ATAY — démo du kit HARVEST (tools/dev/harvest-demo.html) : une slide par recette, dans le vrai moteur.
   Exemple canonique d'usage de ATAY.shared.harvest : chaque slide fait   root.innerHTML = H.rN({…});  H.activate(root, ctx);
   Textes = libellés de rôle (aucune donnée inventée). Le graphique de R1 relit data/sucre-importations.js (données réelles) uniquement
   pour vérifier que la zone du graphique est bien dimensionnée. */
(function () {
  'use strict';
  const H = ATAY.shared.harvest;
  const NB = ' ';

  /* Slides « verre » et « title » minimales : seulement des cibles pour la navigation (data-go). */
  [['title', 'Couverture (démo)'], ['verre-1', 'Le premier verre (démo)'], ['verre-2', 'Le deuxième verre (démo)'], ['verre-3', 'Le troisième verre (démo)']].forEach(([id, label]) => {
    ATAY.defineSlide({
      id, title: label, steps: 0, transition: 'fade',
      css: `#slide-${id} { background: var(--beige); } #slide-${id} h1 { position:absolute; left:160px; top:430px; margin:0; font:400 96px/1.1 var(--font-title); }
#slide-${id} p { position:absolute; left:164px; top:600px; margin:0; font:500 32px/1.3 var(--font-text); color: var(--text-soft); }`,
      create(ctx) {
        ctx.root.innerHTML = `<h1 data-anim="rise">${label}</h1><p data-anim="fade" data-delay="300">Cible de navigation de la démo du kit HARVEST : revenir avec ← ou la nav.</p>`;
        return {};
      }
    });
  });

  /* ── R1 : graphique + panneau (le graphique : courbe du sucre importé, données réelles) ── */
  function sugarChart(ctx) {
    const { d3, charts } = ctx, C = charts.colors;
    const zone = H.chartZone(ctx.root), { w, h } = H.chartSize(ctx.root);
    const D = ctx.data['sucre-importations'];
    if (!D || !zone) return null;
    const c = charts.svg(zone, { w, h, margin: { top: 30, right: 24, bottom: 56, left: 120 }, label: 'Importations de sucre, 2015 à 2025, en tonnes' });
    const x = d3.scalePoint().domain(D.years).range([0, c.iw]).padding(0.3);
    const y = d3.scaleLinear().domain([0, 600000]).range([c.ih, 0]);
    charts.axisY(c, y, { ticks: 4, grid: true, format: charts.fmt(',.0f') });
    charts.axisX(c, x, { format: String });
    const pts = D.sugar;
    const line = c.g.append('path').datum(pts).attr('fill', 'none').attr('stroke', C.sugar).attr('stroke-width', 6).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round')
      .attr('d', d3.line().x(d => x(d.year)).y(d => y(d.tonnes)));
    c.g.selectAll('circle').data(pts).join('circle').attr('cx', d => x(d.year)).attr('cy', d => y(d.tonnes)).attr('r', 9).attr('fill', '#fff').attr('stroke', C.sugar).attr('stroke-width', 5);
    return { line: line.node() };
  }

  ATAY.defineSlide({
    id: 'demo-r1', title: 'R1 · Graphique + panneau olive', steps: 0, transition: 'slide',
    create(ctx) {
      const f = ATAY.kit.fr;
      ctx.root.innerHTML = H.r1({
        id: 'demo-r1',
        title: 'Titre de la slide : le <span class="h-acc">message</span>, pas le thème',
        chart: { label: 'Graphique de démonstration' },
        kpi: { value: 508801.702, decimals: 0, suffix: ' t', label: 'maximum en 2024 (donnée réelle du graphique)' },
        points: ['Premier point : une phrase courte qui commente le graphique.', 'Deuxième point : une phrase courte, lue à voix haute.', 'Troisième point : ce qu’il faut retenir en une ligne.'],
        source: 'Source : libellé de rôle (UN Comtrade, 2015–2025).'
      });
      H.activate(ctx.root, ctx);
      const chart = sugarChart(ctx);
      return {
        enter() { if (chart && chart.line && !ctx.reduced) ctx.anim.draw(chart.line, { dur: 1600, delay: 1000 }); },
        final() {}
      };
    }
  });

  /* ── R1 variante « wide » ── */
  ATAY.defineSlide({
    id: 'demo-r1w', title: 'R1 (wide) · Graphique large + bande olive', steps: 1, transition: 'wipe',
    create(ctx) {
      ctx.root.innerHTML = H.r1({
        id: 'demo-r1w', layout: 'wide',
        title: 'Variante « wide » : un graphique large, la bande olive dessous',
        chart: { label: 'Graphique large de démonstration' },
        kpi: { value: 3.3, decimals: 1, suffix: ' kg', label: 'libellé du chiffre à retenir' },
        points: ['Un point : une phrase courte qui commente.', { text: 'Ce point n’apparaît qu’à l’étape 1.', from: 1 }, 'Un troisième point, court lui aussi.'],
        source: 'Source : libellé de rôle.'
      });
      H.activate(ctx.root, ctx);
      sugarChart(ctx);
      return {};
    }
  });

  /* ── R2 : grille 2 × 2 ── */
  ATAY.defineSlide({
    id: 'demo-r2', title: 'R2 · Grille encadrée', steps: 0, transition: 'slide',
    create(ctx) {
      ctx.root.innerHTML = H.r2({
        id: 'demo-r2', title: 'Titre de la slide', titleSize: 116,
        photo: 'cookies-cup',
        cells: [
          { title: 'Titre 1', text: 'Texte neutre à remplacer : une idée, un chiffre, une phrase courte.' },
          { title: 'Titre 2', text: 'Texte neutre à remplacer : une idée, un chiffre, une phrase courte.' },
          { title: 'Titre 3', text: 'Texte neutre à remplacer : une idée, un chiffre, une phrase courte.', go: 'verre-3' },
          { title: 'Titre 4', text: 'Cellule-lien : un clic mène à la slide du 3e verre.', go: 'verre-3' }
        ]
      });
      H.activate(ctx.root, ctx);
      return {};
    }
  });

  /* ── R2 : trois colonnes (synthèse : trois verres) ── */
  ATAY.defineSlide({
    id: 'demo-r2c3', title: 'R2 (3 colonnes) · Trois verres, trois réponses', steps: 0, transition: 'fade',
    create(ctx) {
      ctx.root.innerHTML = H.r2({
        id: 'demo-r2c3', title: 'Titre : trois colonnes',
        photo: 'cookies-cup',
        cells: [
          { kicker: '1er verre', big: 'Chiffre', title: 'Question du verre', text: 'Réponse en une phrase courte.', go: 'verre-1' },
          { kicker: '2e verre', big: 'Chiffre', title: 'Question du verre', text: 'Réponse en une phrase courte.', go: 'verre-2' },
          { kicker: '3e verre', big: 'Chiffre', title: 'Question du verre', text: 'Réponse en une phrase courte.', go: 'verre-3' }
        ]
      });
      H.activate(ctx.root, ctx);
      return {};
    }
  });

  /* ── R3 : collage ── */
  ATAY.defineSlide({
    id: 'demo-r3', title: 'R3 · Collage de photos', steps: 0, transition: 'fade',
    create(ctx) {
      ctx.root.innerHTML = H.r3({
        id: 'demo-r3', title: 'Titre de la slide', titleSize: 116,
        photos: ['saucer-light', 'glass-tray', 'tea-tray'],
        blocks: { tl: '', br: '' }
      });
      H.activate(ctx.root, ctx);
      return {};
    }
  });

  /* ── R4 : photo plein cadre + carte ── */
  ATAY.defineSlide({
    id: 'demo-r4', title: 'R4 · Photo plein cadre et carte', steps: 0, transition: 'zoom',
    create(ctx) {
      ctx.root.innerHTML = H.r4({
        id: 'demo-r4', photo: 'camomile-cup', title: 'Titre de la slide',
        paras: ['Texte neutre à remplacer par le message de la slide : une idée, un chiffre, une phrase courte.', 'Second paragraphe : une réponse par verre, en une phrase.']
      });
      H.activate(ctx.root, ctx);
      return {};
    }
  });

  /* ── R5 : plein olive ── */
  ATAY.defineSlide({
    id: 'demo-r5', title: 'R5 · Plein olive et mot géant', steps: 0, transition: 'wipe',
    create(ctx) {
      ctx.root.innerHTML = H.r5({ id: 'demo-r5', word: 'Merci', sub: 'Une question ? Cliquez sur le mot.', leaves: ['bl'] });
      H.activate(ctx.root, ctx);
      return {};
    }
  });
})();
