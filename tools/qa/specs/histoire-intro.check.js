#!/usr/bin/env node
/* Vérifie la slide « histoire-intro » (fidélité Canva, entrée animée, interaction « regarder la photo », points de chapitre).
   Usage : node tools/qa/specs/histoire-intro.check.js — code de sortie ≠ 0 si un test échoue. Logique : _histoire.lib.js */
require('./_histoire.lib').main('histoire-intro');
