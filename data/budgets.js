/* ATAY — données de la slide « budgets » (Canva 20) : En 2024, la facture thé + sucre (13,9 milliards MRU) vaut 2,5 fois le budget de la Santé
   Figure d'origine : figures/f18_budgets_ministeres.png (fonction g_budgets() de src/04_graphiques.py) ; image Canva : tools/reference/charts/canva_slide20_chart_image23.png.
   Généré par tools/data/build_budgets.py le 2026-11-27 — NE PAS ÉDITER À LA MAIN (relancer le script).
   Sources et colonnes :
     - data_prep/commerce_annuel.csv (produit « the » puis « sucre », 2021–2025) : valeur_usd, taux_change_mru_usd, valeur_mru_calc
     - data_prep/budgets_ministeres.csv (Lois de finances initiales) : annee, titre, ministere, libelle_lf, budget_mru
     - data_prep/resultats_complements.json : budgets.{the,sucre,facture}_mds_mru, budgets_mds_mru, ratio_facture_*, cumul_*
     - data_prep/resultats.json : annee_reference['2024'|'2025'].{the,sucre}_mds_mru, simulation_2030.total_2024_musd (recoupements)
   Lecture : rows[] = un groupe par année (bill = facture empilée : tea_value à la base, sugar_value au-dessus ; education, health,
   agriculture = barres de budget) ; value = hauteur tracée (milliards de MRU, 2 décimales) ; label = texte EXACT de la figure
   (1 décimale, virgule) ; mru = montant exact voté ; ratio = rapport facture ÷ budget affiché (resultats_complements.json),
   ratio_exact = rapport sur valeurs non arrondies ; meta.texts = textes de la slide d'origine (seul le titre figure dans Canva).
   Spécification complète : tools/reference/chart_specs/budgets.md */
(window.ATAY = window.ATAY || {}).data = window.ATAY.data || {};  window.ATAY.data['budgets'] = {
  "meta": {
    "id": "budgets",
    "canva": 20,
    "tier": "core",
    "figure": "f18_budgets_ministeres",
    "title": "En 2024, la facture thé + sucre (13,9 milliards MRU) vaut 2,5 fois le budget de la Santé",
    "unit": "milliards de MRU (ouguiyas)",
    "currency_note": "MRU = nouvelle ouguiya (1 MRU = 10 anciennes MRO depuis le 1er janvier 2018).",
    "years": [2021, 2022, 2023, 2024, 2025],
    "provisional_year": 2025,
    "bar_order": ["bill", "education", "health", "agriculture"],
    "axes": {
      "x": {
        "domain": [-0.55, 4.55],
        "group_width": 0.8,
        "bar_width": 0.2,
        "bar_centers": [-0.3, -0.1, 0.1, 0.3],
        "tick_labels": [{"year": 2021, "text": "2021"}, {"year": 2022, "text": "2022"}, {"year": 2023, "text": "2023"}, {"year": 2024, "text": "2024"}, {"year": 2025, "text": "2025*"}]
      },
      "y": {"domain": [0, 17.5], "ticks": [0, 2, 4, 6, 8, 10, 12, 14, 16], "label": "milliards de MRU (ouguiyas)", "grid": true}
    },
    "legend_note": "dont thé (bas de la barre, vert foncé)",
    "asterisks": [
      {
        "mark": "2025*",
        "where": "graduation « 2025* » de l'axe des années",
        "meaning": "provisoire (statut des données 2025 dans commerce_annuel.csv : « provisoire (publication récente, révisable) »)",
        "original_text": "(2025* provisoire)"
      },
      {
        "mark": "budget Agriculture*",
        "where": "légende",
        "meaning": "pour 2021 le titre budgétaire est « Développement rural » (agriculture et élevage)",
        "original_text": "*2021 : Développement rural"
      }
    ],
    "texts": {
      "title": "En 2024, la facture thé + sucre (13,9 milliards MRU) vaut 2,5 fois le budget de la Santé",
      "subtitle": "Facture thé + sucre importés (valeur déclarée) et budgets votés de trois ministères, milliards de MRU, 2021–2025 (2025* provisoire)",
      "source": "Ministère des Finances, Lois de finances initiales 2021–2025 (total du titre\u00a0: fonctionnement + investissement sur ressources nationales\u00a0; *2021\u00a0: Développement rural)\u00a0; UN Comtrade (HS 0902, 1701), change FAOSTAT. Calculs de l'auteur.",
      "kpi": {"value": "×\u00a02,5", "label": "facture thé + sucre ÷ budget du ministère de la Santé (2024)"},
      "points": [
        {"lead": "Plus que l'école\u00a0:", "text": "la facture dépasse le budget de l'Éducation nationale chaque année depuis 2022 (×\u00a01,6 en 2024)."},
        {"lead": "Cumul 2021–2025\u00a0:", "text": "55 milliards MRU de thé et de sucre, contre 26,5 pour la Santé."},
        {"lead": "Ordre de grandeur\u00a0:", "text": "la facture est payée par les importateurs et les ménages, pas par l'État\u00a0; celle du thé est sous-évaluée (données miroirs)."}
      ],
      "present_in_canva": ["title"]
    },
    "sources": [
      {
        "file": "data_prep/commerce_annuel.csv",
        "filter": "produit in ('the','sucre'), annee 2021–2025",
        "columns": ["valeur_usd", "taux_change_mru_usd", "valeur_mru_calc"],
        "role": "facture = valeur déclarée UN Comtrade (HS 0902 thé, HS 1701 sucre) × taux de change annuel FAOSTAT (MRU par USD)"
      },
      {
        "file": "data_prep/budgets_ministeres.csv",
        "columns": ["annee", "titre", "ministere", "libelle_lf", "budget_mru"],
        "role": "budgets votés (Lois de finances initiales 2021–2025), total du titre : 53 Santé, 25 Éducation nationale, 22 Agriculture"
      },
      {
        "file": "data_prep/resultats_complements.json",
        "keys": ["budgets.*"],
        "role": "valeurs arrondies à 2 décimales (milliards de MRU) et rapports, telles que tracées par la figure (src/03b_complements.py)"
      }
    ],
    "notes": [
      "Chaque année : 4 barres accolées (facture, Éducation, Santé, Agriculture) ; la facture est empilée : thé (vert foncé) à la base, sucre (olive) au-dessus.",
      "Valeurs tracées = valeurs arrondies à 2 décimales de resultats_complements.json ; étiquettes à 1 décimale (virgule, zéro final conservé : 5,0 ; 4,0).",
      "Le rapport « × 2,5 » du titre vient des valeurs exactes (13,935 ÷ 5,685 = 2,4511) : recalculé depuis les valeurs arrondies il donnerait 2,4 (13,94 ÷ 5,69 = 2,4499). Utiliser highlights.ratio_health.",
      "Étiquette 2025 de la facture = « 10,6 » (figure et slide Canva) : double arrondi 9,65 + 0,90 = 10,55 → 10,6 ; la valeur exacte 10,549 donnerait 10,5. À conserver pour rester fidèle à la figure.",
      "2021 : le budget de l'Éducation (7,14) dépasse la facture (6,87) : rapport exact 0,96, arrondi à « 1,0 » dans resultats_complements.json. « Depuis 2022 » est exact.",
      "La barre 2025 est PLEINE dans la figure actuelle et dans Canva (l'ancienne version du livrable la hachurait) ; seul l'astérisque de « 2025* » signale le provisoire.",
      "La facture d'importation est payée par les importateurs et les ménages, pas par l'État : comparaison d'ordre de grandeur (texte d'origine de l'encadré).",
      "Les budgets ne sont pas strictement le même ministère d'une année à l'autre (lf_label) : Éducation renommé en 2022 et en 2025 ; Agriculture = « Développement rural » en 2021 et « Agriculture et Souveraineté alimentaire » en 2025."
    ],
    "generated": "2026-11-27",
    "script": "tools/data/build_budgets.py",
    "figure_code": {"file": "src/04_graphiques.py", "function": "g_budgets", "sha256_12": "f1a7aec6daa7"}
  },
  "series": [
    {
      "id": "bill",
      "label": "facture thé + sucre (import.)",
      "color": "#6E963D",
      "legend_bold": true,
      "legend_color": "#171717",
      "value_color": "#086536",
      "value_bold": true,
      "parts": [{"id": "tea", "label": "thé", "color": "#086536", "position": "base de la barre"}, {"id": "sugar", "label": "sucre", "color": "#6E963D", "position": "au-dessus du thé"}]
    },
    {"id": "education", "label": "budget Éducation nationale", "color": "#CDBF98", "legend_bold": false, "legend_color": "#5E5B52", "value_color": "#5E5B52", "value_bold": false},
    {"id": "health", "label": "budget Santé", "color": "#B9782D", "legend_bold": true, "legend_color": "#171717", "value_color": "#B9782D", "value_bold": true},
    {"id": "agriculture", "label": "budget Agriculture*", "color": "#A7A396", "legend_bold": false, "legend_color": "#5E5B52", "value_color": "#5E5B52", "value_bold": false}
  ],
  "rows": [
    {
      "year": 2021,
      "tick": "2021",
      "provisional": false,
      "fx_mru_per_usd": 36.06333333,
      "bill": {"tea_value": 0.88, "sugar_value": 5.99, "total_value": 6.87, "total_label": "6,9", "total_exact": 6.869255, "tea_usd": 24289741.65, "sugar_usd": 166187807.19},
      "education": {"value": 7.14, "label": "7,1", "mru": 7139497118, "lf_title": 25, "lf_label": "MINISTERE DE L'EDUCATION NATIONALE, DE LA FORMATION TECHNIQUE ET DE LA REFORME"},
      "health": {"value": 4.07, "label": "4,1", "mru": 4071516137, "lf_title": 53, "lf_label": "MINISTÈRE DE LA SANTÉ"},
      "agriculture": {"value": 2.52, "label": "2,5", "mru": 2523477340, "lf_title": 22, "lf_label": "MINISTÈRE DU DÉVELOPPEMENT RURAL"},
      "ratio": {"education": 1.0, "health": 1.7, "agriculture": 2.7},
      "ratio_exact": {"education": 0.9621, "health": 1.6871, "agriculture": 2.7221}
    },
    {
      "year": 2022,
      "tick": "2022",
      "provisional": false,
      "fx_mru_per_usd": 36.935,
      "bill": {"tea_value": 0.84, "sugar_value": 10.99, "total_value": 11.83, "total_label": "11,8", "total_exact": 11.82795, "tea_usd": 22736628.963, "sugar_usd": 297500283.481},
      "education": {"value": 7.35, "label": "7,3", "mru": 7350884204, "lf_title": 25, "lf_label": "MINISTERE DE L'EDUCATION NATIONALE ET DE LA REFORME DU SYSTÈME ÉDUCATIF"},
      "health": {"value": 5.01, "label": "5,0", "mru": 5005642374, "lf_title": 53, "lf_label": "MINISTÈRE DE LA SANTÉ"},
      "agriculture": {"value": 2.83, "label": "2,8", "mru": 2825732719, "lf_title": 22, "lf_label": "MINISTÈRE DE L'AGRICULTURE"},
      "ratio": {"education": 1.6, "health": 2.4, "agriculture": 4.2},
      "ratio_exact": {"education": 1.6091, "health": 2.3629, "agriculture": 4.1858}
    },
    {
      "year": 2023,
      "tick": "2023",
      "provisional": false,
      "fx_mru_per_usd": 36.48916626,
      "bill": {"tea_value": 0.82, "sugar_value": 11.01, "total_value": 11.83, "total_label": "11,8", "total_exact": 11.831007, "tea_usd": 22426259.095, "sugar_usd": 301807158.908},
      "education": {"value": 7.57, "label": "7,6", "mru": 7572436707, "lf_title": 25, "lf_label": "MINISTERE DE L'EDUCATION NATIONALE ET DE LA REFORME DU SYSTÈME ÉDUCATIF"},
      "health": {"value": 5.53, "label": "5,5", "mru": 5534496244, "lf_title": 53, "lf_label": "MINISTÈRE DE LA SANTÉ"},
      "agriculture": {"value": 4.12, "label": "4,1", "mru": 4121271944, "lf_title": 22, "lf_label": "MINISTÈRE DE L'AGRICULTURE"},
      "ratio": {"education": 1.6, "health": 2.1, "agriculture": 2.9},
      "ratio_exact": {"education": 1.5624, "health": 2.1377, "agriculture": 2.8707}
    },
    {
      "year": 2024,
      "tick": "2024",
      "provisional": false,
      "fx_mru_per_usd": 39.60879898,
      "bill": {"tea_value": 0.85, "sugar_value": 13.09, "total_value": 13.94, "total_label": "13,9", "total_exact": 13.935476, "tea_usd": 21433734.073, "sugar_usd": 330394041.314},
      "education": {"value": 8.69, "label": "8,7", "mru": 8693030882, "lf_title": 25, "lf_label": "MINISTERE DE L'EDUCATION NATIONALE ET DE LA REFORME DU SYSTÈME ÉDUCATIF"},
      "health": {"value": 5.69, "label": "5,7", "mru": 5685439232, "lf_title": 53, "lf_label": "MINISTÈRE DE LA SANTÉ"},
      "agriculture": {"value": 4.04, "label": "4,0", "mru": 4042113742, "lf_title": 22, "lf_label": "MINISTÈRE DE L'AGRICULTURE"},
      "ratio": {"education": 1.6, "health": 2.5, "agriculture": 3.4},
      "ratio_exact": {"education": 1.6031, "health": 2.4511, "agriculture": 3.4476}
    },
    {
      "year": 2025,
      "tick": "2025*",
      "provisional": true,
      "fx_mru_per_usd": 39.7401619,
      "bill": {"tea_value": 0.9, "sugar_value": 9.65, "total_value": 10.55, "total_label": "10,6", "total_exact": 10.549083, "tea_usd": 22733734.09, "sugar_usd": 242717690.743},
      "education": {"value": 9.54, "label": "9,5", "mru": 9539180000, "lf_title": 25, "lf_label": "MINISTERE DE L'EDUCATION ET DE LA REFORME DU SYSTÈME D'ENSEIGNEMENT"},
      "health": {"value": 6.21, "label": "6,2", "mru": 6213144174, "lf_title": 53, "lf_label": "MINISTÈRE DE LA SANTÉ"},
      "agriculture": {"value": 4.59, "label": "4,6", "mru": 4587894259, "lf_title": 22, "lf_label": "MINISTÈRE DE L'AGRICULTURE ET DE LA SOUVERAINETÉ ALIMENTAIRE"},
      "ratio": {"education": 1.1, "health": 1.7, "agriculture": 2.3},
      "ratio_exact": {"education": 1.1059, "health": 1.6979, "agriculture": 2.2993}
    }
  ],
  "highlights": {
    "year": 2024,
    "bill_value": 13.94,
    "bill_label": "13,9",
    "health_value": 5.69,
    "health_label": "5,7",
    "health_mru": 5685439232,
    "ratio_health": 2.5,
    "ratio_health_exact": 2.4511,
    "ratio_education": 1.6,
    "bill_above_education_since": 2022,
    "bill_above_sum_of_three_years": [],
    "cumul_2021_2025": {"bill": 55.0, "health": 26.5, "education": 40.3, "bill_label": "55", "health_label": "26,5"}
  }
};
