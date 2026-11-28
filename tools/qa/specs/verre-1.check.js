#!/usr/bin/env node
/* Vérifie la slide « verre-1 » (Canva 3) : fidélité chiffrée, entrée animée, interaction, états. node tools/qa/specs/verre-1.check.js [--keep]
   Les tests sont partagés par les trois slides-verre : voir tools/qa/specs/_verres-common.js. */
require('./_verres-common').run('verre-1', {
  canva: 3,
  title: 'Le premier verre — Combien consommons-nous ?',
  label: 'Le premier verre',
  question: 'Combien consommons-nous ?',
  questionLines: 2,                       // nombre de lignes de la question dans le squelette Canva
  questionBreak: 'Combien|consommons-nous ?'   // retour à la ligne de la question ("|" = saut de ligne)
}).catch(e => { console.error(e); process.exit(1); });
