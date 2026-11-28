/* ATAY — ordre, sections et versions de la présentation.
   Source unique pour l'enchaînement des slides. Les fichiers js/slides/NN-<id>.js ne servent qu'au rangement :
   c'est CE fichier qui décide de l'ordre. Une slide listée ici mais dont le fichier n'existe pas encore
   est remplacée par un écran « slide en construction » (le deck reste toujours lisible).

   tier : 'core'  = slide de ta présentation Canva (+ conclusion) → « version courte »
          'extra' = slide de ta version d'origine (livrables/ATAY_presentation.pptx) pas encore reprise dans Canva,
                    redessinée au style HARVEST → incluse dans la « version complète » (par défaut)
   kind : 'title' | 'divider' | 'content' | 'closing'
   canva : numéro de la slide dans finale_presentation/ATAY.pptx (null = nouvelle slide) */
(function () {
  const A = (window.ATAY = window.ATAY || {});

  A.sections = [
    { n: 0, label: 'Introduction' },
    { n: 1, label: 'Le premier verre', q: 'Combien consommons-nous ?' },
    { n: 2, label: 'Le deuxième verre', q: 'Qui nous fournit et combien cela coûte ?' },
    { n: 3, label: 'Le troisième verre', q: 'Quel est le véritable impact ?' },
    { n: 4, label: 'Conclusion' }
  ];

  A.order = [
    // — Introduction
    { id: 'title',              section: 0, tier: 'core',  kind: 'title',   canva: 1 },
    { id: 'plan',               section: 0, tier: 'core',  kind: 'content', canva: 2 },
    { id: 'problematique',      section: 0, tier: 'extra', kind: 'content', canva: null },
    // — Le premier verre : combien consommons-nous ?
    { id: 'verre-1',            section: 1, tier: 'core',  kind: 'divider', canva: 3 },
    { id: 'histoire-intro',     section: 1, tier: 'core',  kind: 'content', canva: 4 },
    { id: 'histoire-1',         section: 1, tier: 'core',  kind: 'content', canva: 5 },
    { id: 'histoire-2',         section: 1, tier: 'core',  kind: 'content', canva: 6 },
    { id: 'histoire-3',         section: 1, tier: 'core',  kind: 'content', canva: 7 },
    { id: 'histoire-4',         section: 1, tier: 'core',  kind: 'content', canva: 8 },
    { id: 'histoire-5',         section: 1, tier: 'core',  kind: 'content', canva: 9 },
    { id: 'pont-histoire',      section: 1, tier: 'core',  kind: 'content', canva: null },   // passerelle
    { id: 'the-importations',   section: 1, tier: 'core',  kind: 'content', canva: 10 },   // Canva 10 + 11 fusionnées (étape 1 = ajout du café)
    { id: 'the-cafe',           section: 1, tier: 'core',  kind: 'content', canva: 12 },
    { id: 'the-kg-hab',         section: 1, tier: 'core',  kind: 'content', canva: 13 },
    { id: 'pont-sucre',         section: 1, tier: 'core',  kind: 'content', canva: null },   // passerelle
    { id: 'sucre-importations', section: 1, tier: 'core',  kind: 'content', canva: 14 },
    { id: 'par-habitant',       section: 1, tier: 'extra', kind: 'content', canva: null },
    { id: 'bilan-sucre',        section: 1, tier: 'extra', kind: 'content', canva: null },
    // — Le deuxième verre : qui nous fournit, à quel prix ?
    { id: 'verre-2',            section: 2, tier: 'core',  kind: 'divider', canva: 15 },
    { id: 'fournisseurs',       section: 2, tier: 'core',  kind: 'content', canva: 16 },
    { id: 'concentration',      section: 2, tier: 'extra', kind: 'content', canva: null },
    { id: 'pont-prix',          section: 2, tier: 'core',  kind: 'content', canva: null },   // passerelle
    { id: 'prix-2020',          section: 2, tier: 'core',  kind: 'content', canva: 17 },
    { id: 'facture',            section: 2, tier: 'core',  kind: 'content', canva: 18 },
    { id: 'miroir',             section: 2, tier: 'core',  kind: 'content', canva: 19 },
    { id: 'budgets',            section: 2, tier: 'core',  kind: 'content', canva: 20 },
    // — Le troisième verre : quel est le véritable impact ?
    { id: 'verre-3',            section: 3, tier: 'core',  kind: 'divider', canva: 21 },
    { id: 'poids',              section: 3, tier: 'extra', kind: 'content', canva: null },
    { id: 'menages',            section: 3, tier: 'extra', kind: 'content', canva: null },
    { id: 'sante',              section: 3, tier: 'extra', kind: 'content', canva: null },
    { id: 'pont-personnes',     section: 3, tier: 'core',  kind: 'content', canva: null },   // passerelle
    { id: 'diabete',            section: 3, tier: 'core',  kind: 'content', canva: 22 },
    { id: 'simulation',         section: 3, tier: 'extra', kind: 'content', canva: null },
    { id: 'pont-verres',        section: 4, tier: 'core',  kind: 'content', canva: null },   // passerelle
    // — Conclusion
    { id: 'synthese',           section: 4, tier: 'core',  kind: 'content', canva: null },
    { id: 'conclusion',         section: 4, tier: 'core',  kind: 'content', canva: null },
    { id: 'sources',            section: 4, tier: 'core',  kind: 'content', canva: null },
    { id: 'merci',              section: 4, tier: 'core',  kind: 'closing', canva: null }
  ];
})();
