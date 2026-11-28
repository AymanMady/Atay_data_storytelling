/* ATAY — données de la slide « problematique » — FICHIER GÉNÉRÉ, ne pas éditer à la main.
   Script générateur : presentation_web/tools/data/build_problematique.py        Date : 2026-11-27
   Sources :
     src/05_presentation.py (# 2. Introduction et problématique)   titre, paragraphe (f-string évaluée avec nb() et M), « Problématique »,
                                                                   les trois verres (liste qs : étiquette, question, mots-clés), « Fil rouge »,
                                                                   niveaux de remplissage des verres (niveau=0.35 + 0.2 * i)
     data_prep/resultats.json → moyenne_2023_2025                  the_t, sucre_t (paragraphe) ; the_kg_hab, sucre_kg_hab, the_musd, sucre_musd (info-bulle)
   Le paragraphe est un gabarit : {the_t} et {sucre_t} sont remplacés par des compteurs animés (format français, U+202F). */
(window.ATAY = window.ATAY || {}).data = window.ATAY.data || {};  window.ATAY.data['problematique'] = {
  "meta": {
    "id": "problematique",
    "tier": "extra",
    "generated": "2026-11-27",
    "sources": [
      "src/05_presentation.py (section « # 2. Introduction et problématique »)",
      "data_prep/resultats.json → moyenne_2023_2025"
    ],
    "recipe": "R3 · collage de photos (HARVEST « Moments Shared Over Tea »)"
  },
  "title": "Trois verres par jour, des centaines de milliers de tonnes par an",
  "intro": {
    "template": "L'atay est un rituel quotidien. Mais la Mauritanie ne produit ni thé ni sucre : tout est importé — en moyenne {the_t} t de thé et {sucre_t} t de sucre par an (2023–2025).",
    "text": "L'atay est un rituel quotidien. Mais la Mauritanie ne produit ni thé ni sucre : tout est importé — en moyenne 18 430 t de thé et 447 559 t de sucre par an (2023–2025).",
    "period": "2023–2025",
    "the_t": 18430.0,
    "sucre_t": 447559.0,
    "the_kg_hab": 3.56,
    "sucre_kg_hab": 86.5,
    "the_musd": 22.2,
    "sucre_musd": 291.6,
    "ratio_sucre_the_tonnes": 24.0
  },
  "problematique": {
    "label": "Problématique",
    "question": "Que révèlent les données du commerce extérieur sur l'ampleur, le coût et les risques de notre dépendance au thé et au sucre ?"
  },
  "verres": [
    {
      "n": 1,
      "label": "1er verre",
      "question": "Combien consommons-nous ?",
      "keywords": "volumes, par habitant, comparaisons",
      "to": "verre-1",
      "level": 0.35
    },
    {
      "n": 2,
      "label": "2e verre",
      "question": "Qui nous fournit, à quel prix ?",
      "keywords": "fournisseurs, factures, prix unitaires",
      "to": "verre-2",
      "level": 0.55
    },
    {
      "n": 3,
      "label": "3e verre",
      "question": "Quel est le véritable impact ?",
      "keywords": "économie, ménages, santé, risques",
      "to": "verre-3",
      "level": 0.75
    }
  ],
  "filRouge": {
    "label": "Fil rouge",
    "text": "une dépendance stable en volume… mais de plus en plus chère, concentrée et mal mesurée.",
    "full": "Fil rouge : une dépendance stable en volume… mais de plus en plus chère, concentrée et mal mesurée.",
    "highlights": [
      "stable en volume",
      "de plus en plus chère",
      "concentrée",
      "mal mesurée"
    ]
  }
};
