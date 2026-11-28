/* ATAY — données de la slide « synthese » (nouvelle, style HARVEST R2) : « Trois verres, trois réponses »
   Source du contenu : src/05_presentation.py, section « # 17. Synthèse » (apercu_slides/slide_20.png) ; nombres lus dans data_prep/resultats.json et resultats_complements.json.
   Généré par tools/data/build_synthese.py le 2026-11-27 — NE PAS ÉDITER À LA MAIN (relancer le script).
   Lecture : columns[] = les 3 verres ; rows[].parts = chiffre (« n » = compteur animé, « t » = texte) ; rows[].text = chiffre final ;
   rows[].label = libellé (espaces insécables déjà posées) ; banner = bandeau de conclusion ; level = remplissage du verre (1/3, 2/3, 3/3).
   Chaque nombre vient de data_prep/resultats.json (international_2023, moyenne_2023_2025, bilan_fao_2023, fournisseurs, annee_reference,
   decomposition_sucre_2020_2024, prix_unitaires, menages, bresil_part_quantite_sucre) ou de resultats_complements.json (budgets, diabete). */
(window.ATAY = window.ATAY || {}).data = window.ATAY.data || {};  window.ATAY.data['synthese'] = {
  "meta": {
    "id": "synthese",
    "tier": "core",
    "title": "Trois verres, trois réponses",
    "subtitle": "Les résultats majeurs de l'enquête, un verre après l'autre",
    "source": {
      "before": "Sources\u00a0: UN Comtrade, FAOSTAT, Banque mondiale, PAM, OMS, ONU WPP, Lois de finances — ",
      "link": "voir la slide Sources",
      "after": ". Chiffres calculés par l'auteur à partir de ces sources."
    },
    "origin": "src/05_presentation.py, section « # 17. Synthèse » (apercu_slides/slide_20.png) ; nombres lus dans data_prep/resultats.json et resultats_complements.json",
    "generated": "2026-11-27"
  },
  "columns": [
    {
      "n": 1,
      "go": "verre-1",
      "title": "1er verre — Combien\u00a0?",
      "level": 0.3333333333333333,
      "rows": [
        {"parts": [{"n": 3.3, "d": 1}, {"t": "\u00a0kg"}], "text": "3,3\u00a0kg", "label": "de thé par habitant et par an\u00a0: 8\u00a0× la médiane mondiale"},
        {"parts": [{"n": 448000, "d": 0}, {"t": "\u00a0t"}], "text": "448\u202f000\u00a0t", "label": "de sucre importées par an\u00a0; 55\u00a0% hors alimentation (FAO)"},
        {"parts": [{"t": "stable"}], "text": "stable", "label": "par habitant depuis 2015\u00a0: la population fait le volume"}
      ],
      "banner": "Une consommation massive et structurelle."
    },
    {
      "n": 2,
      "go": "verre-2",
      "title": "2e verre — Qui et combien\u00a0?",
      "level": 0.6666666666666666,
      "rows": [
        {"parts": [{"n": 98, "d": 0}, {"t": "\u00a0%"}], "text": "98\u00a0%", "label": "du thé vient de Chine\u00a0; 92\u00a0% du sucre du Brésil (2024)"},
        {"parts": [{"n": 352, "d": 0}, {"t": "\u00a0M\u00a0USD"}], "text": "352\u00a0M\u00a0USD", "label": "en 2024, presque doublé depuis 2020 (78\u00a0% effet prix)"},
        {"parts": [{"t": "×\u00a0"}, {"n": 3.2, "d": 1}], "text": "×\u00a03,2", "label": "écart entre valeur chinoise et valeur déclarée du thé"}
      ],
      "banner": "Une dépendance concentrée, chère et mal mesurée."
    },
    {
      "n": 3,
      "go": "verre-3",
      "title": "3e verre — Quel impact\u00a0?",
      "level": 1.0,
      "rows": [
        {"parts": [{"t": "×\u00a0"}, {"n": 2.5, "d": 1}], "text": "×\u00a02,5", "label": "le budget de la Santé\u00a0: c'est la facture thé + sucre (2024), plus que le blé"},
        {"parts": [{"n": 25, "d": 0}, {"t": "→"}, {"n": 40, "d": 0}], "text": "25→40", "label": "MRU le kilo au marché (+60\u00a0%), sans baisse en 2025"},
        {"parts": [{"n": 248000, "d": 0}], "text": "248\u202f000", "label": "adultes diabétiques, × 6 depuis 1990\u00a0; sucre = 13\u00a0% des calories"}
      ],
      "banner": "Un poids sur la balance commerciale, les ménages et la santé."
    }
  ]
};
