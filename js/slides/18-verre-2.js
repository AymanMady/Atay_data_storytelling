/* ATAY — slide « verre-2 » — Canva 15
 * Slide-verre : la mise en page (cadre olive, question, grand verre, titre du verre, feuille, bloc olive) est celle du PPTX
 * (géométrie : css/components.css, classes .verre-*). Tout le reste (DOM, entrée animée, vapeur, interaction sur le verre)
 * est factorisé dans js/slides/_shared-divider.js : cette slide ne fournit que son titre de verre et sa question.
 * Textes : « Le deuxième verre » / « Qui nous fournit et combien cela coûte ? ».
 * Transition d'entrée « pour » (vague de thé) ; aucune étape ; l'indicateur des trois verres est dans le HUD du moteur. */
(function () {
  'use strict';
  const D = ATAY.shared.divider({
    id: 'verre-2',
    label: 'Le deuxième verre',
    question: 'Qui nous fournit et combien cela coûte ?'
  });

  ATAY.defineSlide({
    id: 'verre-2',
    title: 'Le deuxième verre — Qui nous fournit et combien cela coûte ?',
    short: '2e verre',
    steps: 0,
    transition: 'pour',
    css: D.css,
    create: D.create
  });
})();
