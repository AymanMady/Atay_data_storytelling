#!/usr/bin/env node
/* Vérifie la slide « verre-3 » (Canva 21) : fidélité chiffrée, entrée animée, interaction, états. node tools/qa/specs/verre-3.check.js [--keep]
   Les tests sont partagés par les trois slides-verre : voir tools/qa/specs/_verres-common.js. */
require('./_verres-common').run('verre-3', {
  canva: 21,
  title: 'Le troisième verre — Quel est le véritable impact ?',
  label: 'Le troisième verre',
  question: 'Quel est le véritable impact ?',
  questionLines: 2,                       // nombre de lignes de la question dans le squelette Canva
  questionBreak: 'Quel est le véritable|impact ?'   // retour à la ligne de la question ("|" = saut de ligne)
}).catch(e => { console.error(e); process.exit(1); });
