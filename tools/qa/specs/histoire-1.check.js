#!/usr/bin/env node
/* Vérifie la slide « histoire-1 » (fidélité Canva, entrée animée, interaction « regarder la photo », points de chapitre).
   Usage : node tools/qa/specs/histoire-1.check.js — code de sortie ≠ 0 si un test échoue. Logique : _histoire.lib.js */
require('./_histoire.lib').main('histoire-1');
