/* ATAY — démo isolée du moteur : ordre des slides de démonstration (remplace js/order.js dans demo.html).
   Même forme que js/order.js : sections + liste { id, section, tier, kind, canva }.
   « demo-absente » est volontairement listée sans fichier : le moteur affiche l'écran « Slide en construction ». */
(function () {
  const A = (window.ATAY = window.ATAY || {});

  A.sections = [
    { n: 0, label: 'Démo du moteur' },
    { n: 1, label: 'Le premier verre', q: 'Combien consommons-nous ?' },
    { n: 2, label: 'Le deuxième verre', q: 'Qui nous fournit et combien cela coûte ?' }
  ];

  A.order = [
    { id: 'demo-accueil', section: 0, tier: 'core',  kind: 'title',   canva: null },
    { id: 'demo-anim',    section: 0, tier: 'core',  kind: 'content', canva: null },
    { id: 'demo-chart',   section: 1, tier: 'core',  kind: 'content', canva: null },
    { id: 'demo-verre',   section: 1, tier: 'core',  kind: 'divider', canva: null },
    { id: 'demo-quiz',    section: 1, tier: 'core',  kind: 'content', canva: null },
    { id: 'demo-simple',  section: 2, tier: 'core',  kind: 'content', canva: null },
    { id: 'demo-extra',   section: 2, tier: 'extra', kind: 'content', canva: null },   // « bonus » : absente en version courte
    { id: 'demo-erreur',  section: 2, tier: 'core',  kind: 'content', canva: null },   // plante dans create() si l'URL contient ?fail
    { id: 'demo-absente', section: 2, tier: 'core',  kind: 'content', canva: null, title: 'Une slide absente devient un écran « en construction »' }
  ];
})();
