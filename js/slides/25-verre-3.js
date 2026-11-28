/* ATAY — slide « verre-3 » — Canva 21
 * Slide-verre : la mise en page (cadre olive, question, grand verre, titre du verre, feuille, bloc olive) est celle du PPTX
 * (géométrie : css/components.css, classes .verre-*). Tout le reste (DOM, entrée animée, vapeur, interaction sur le verre)
 * est factorisé dans js/slides/_shared-divider.js : cette slide ne fournit que son titre de verre et sa question.
 * Textes : « Le troisième verre » / « Quel est le véritable impact ? ».
 * Transition d'entrée « pour » (vague de thé) ; aucune étape ; l'indicateur des trois verres est dans le HUD du moteur. */
(function () {
  'use strict';
  const D = ATAY.shared.divider({
    id: 'verre-3',
    label: 'Le troisième verre',
    question: 'Quel est le véritable impact ?'
  });

  ATAY.defineSlide({
    id: 'verre-3',
    title: 'Le troisième verre — Quel est le véritable impact ?',
    short: '3e verre',
    steps: 0,
    transition: 'pour',
    css: D.css,
    create: D.create
  });
})();
