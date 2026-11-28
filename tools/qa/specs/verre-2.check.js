#!/usr/bin/env node
/* Vérifie la slide « verre-2 » (Canva 15) : fidélité chiffrée, entrée animée, interaction, états. node tools/qa/specs/verre-2.check.js [--keep]
   Les tests sont partagés par les trois slides-verre : voir tools/qa/specs/_verres-common.js. */
require('./_verres-common').run('verre-2', {
  canva: 15,
  title: 'Le deuxième verre — Qui nous fournit et combien cela coûte ?',
  label: 'Le deuxième verre',
  question: 'Qui nous fournit et combien cela coûte ?',
  questionLines: 2,                       // nombre de lignes de la question dans le squelette Canva
  questionBreak: 'Qui nous fournit et|combien cela coûte ?'   // retour à la ligne de la question ("|" = saut de ligne)
}).catch(e => { console.error(e); process.exit(1); });
