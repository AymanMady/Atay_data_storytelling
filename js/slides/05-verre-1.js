/* ATAY — slide « verre-1 » — Canva 3
 * Slide-verre : la mise en page (cadre olive, question, grand verre, titre du verre, feuille, bloc olive) est celle du PPTX
 * (géométrie : css/components.css, classes .verre-*). Tout le reste (DOM, entrée animée, vapeur, interaction sur le verre)
 * est factorisé dans js/slides/_shared-divider.js : cette slide ne fournit que son titre de verre et sa question.
 * Textes : « Le premier verre » / « Combien consommons-nous ? ».
 * Transition d'entrée « pour » (vague de thé) ; aucune étape ; l'indicateur des trois verres est dans le HUD du moteur. */
(function () {
  'use strict';
  const D = ATAY.shared.divider({
    id: 'verre-1',
    label: 'Le premier verre',
    question: 'Combien consommons-nous ?'
  });

  ATAY.defineSlide({
    id: 'verre-1',
    title: 'Le premier verre — Combien consommons-nous ?',
    short: '1er verre',
    steps: 0,
    transition: 'pour',
    css: D.css,
    create: D.create
  });
})();
