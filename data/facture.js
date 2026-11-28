/* ATAY — données de la slide « facture » (Canva 18) : La facture thé + sucre a presque doublé entre 2020 et 2024 : 352 M USD
   Figure d'origine : figures/f10_facture.png (fonction g_facture() de src/04_graphiques.py).
   Généré par tools/data/build_facture.py le 2026-11-26 — NE PAS MODIFIER À LA MAIN (relancer le script).
   Sources et colonnes :
     - data_prep/commerce_annuel.csv (produit == 'the' puis 'sucre', 2015–2025) : valeur_usd (÷ 1e6 = millions USD),
       comparabilite_valeur, statut_annee
     - data_prep/resultats.json : facture.{sucre_cumul_2020_2025_musd, the_cumul_2020_2025_musd, sucre_x_the_2020_2025},
       decomposition_sucre_2020_2024.*, annee_reference['2024'].{the_musd, sucre_musd, the_mds_mru, sucre_mds_mru}
   Lecture : rows[] = une barre par année (tea_musd en bas, sugar_musd au-dessus, total_musd = somme ; valeurs brutes en M USD) ;
   total_label = étiquette de la figure (2020–2025, entier, null avant) ; sugar_comparable = false avant la rupture de 2020 ;
   labels = textes exacts de la figure (le caractère \n sépare les lignes) ; details = chiffres de l'encadré d'origine (absents de
   la slide Canva, utiles aux info-bulles) ; original = textes de la slide d'origine absents de la slide Canva.
   Spécification complète : tools/reference/chart_specs/facture.md */
(window.ATAY = window.ATAY || {}).data = window.ATAY.data || {};  window.ATAY.data['facture'] = {
  "meta": {
    "id": "facture",
    "canva": 18,
    "figure": "f10_facture",
    "title": "La facture thé + sucre a presque doublé entre 2020 et 2024 : 352 M USD",
    "unit": "millions de dollars US courants (M USD)",
    "years": [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025],
    "provisional_year": 2025,
    "series_break_year": 2020,
    "series_break_x": 2019.5,
    "axes": {
      "x": {
        "domain": [2013.9, 2025.6],
        "tick_labels": [
          {"year": 2015, "text": "2015"},
          {"year": 2017, "text": "2017"},
          {"year": 2019, "text": "2019"},
          {"year": 2021, "text": "2021"},
          {"year": 2023, "text": "2023"},
          {"year": 2025, "text": "2025*"}
        ],
        "bar_width": 0.7
      },
      "y": {
        "domain": [0, 380],
        "ticks": [0, 50, 100, 150, 200, 250, 300, 350]
      }
    },
    "series": [
      {"id": "tea", "field": "tea_musd", "label": "thé", "stack_order": 0},
      {"id": "sugar", "field": "sugar_musd", "label": "sucre", "stack_order": 1}
    ],
    "sources": [
      {
        "file": "data_prep/commerce_annuel.csv",
        "filter": "produit in ('the','sucre'), annee 2015–2025",
        "columns": ["valeur_usd", "comparabilite_valeur", "statut_annee"]
      },
      {
        "file": "data_prep/resultats.json",
        "keys": [
          "facture.sucre_cumul_2020_2025_musd",
          "facture.the_cumul_2020_2025_musd",
          "facture.sucre_x_the_2020_2025",
          "decomposition_sucre_2020_2024.*",
          "annee_reference.2024.{the_musd, sucre_musd, the_mds_mru, sucre_mds_mru}"
        ]
      }
    ],
    "notes": [
      "Barres empilées : thé en bas (#086536), sucre au-dessus (#6E963D), du zéro ; AUCUNE hachure dans la figure d'origine.",
      "Les étiquettes de total n'existent que pour 2020–2025 ; seule celle de 2024 (352) est en gras.",
      "Avant 2020 (rupture de série), les valeurs du sucre sont sous-évaluées : sugar_comparable = false.",
      "2025 est provisoire (publication récente, révisable) : la figure ne le signale que par « 2025* » sur l'axe.",
      "total_musd = tea_musd + sugar_musd (valeurs brutes) ; 2020 : 183,73 ; 2024 : 351,83 ; rapport 1,915 (« presque doublé », +91,5 %)."
    ],
    "generated": "2026-11-26",
    "script": "tools/data/build_facture.py",
    "figure_code": {"file": "src/04_graphiques.py", "function": "g_facture", "sha256_12": "e2b8ca5a9985"}
  },
  "rows": [
    {
      "year": 2015,
      "tea_musd": 15.18985122,
      "sugar_musd": 29.29082531,
      "total_musd": 44.48067653,
      "total_label": null,
      "total_label_bold": false,
      "sugar_comparable": false,
      "provisional": false,
      "status": "définitif"
    },
    {
      "year": 2016,
      "tea_musd": 18.841256,
      "sugar_musd": 33.459819,
      "total_musd": 52.301075,
      "total_label": null,
      "total_label_bold": false,
      "sugar_comparable": false,
      "provisional": false,
      "status": "définitif"
    },
    {
      "year": 2017,
      "tea_musd": 18.646612055,
      "sugar_musd": 57.387866441,
      "total_musd": 76.034478496,
      "total_label": null,
      "total_label_bold": false,
      "sugar_comparable": false,
      "provisional": false,
      "status": "définitif"
    },
    {
      "year": 2018,
      "tea_musd": 18.87884634,
      "sugar_musd": 44.72478594,
      "total_musd": 63.60363228,
      "total_label": null,
      "total_label_bold": false,
      "sugar_comparable": false,
      "provisional": false,
      "status": "définitif"
    },
    {
      "year": 2019,
      "tea_musd": 20.58583834,
      "sugar_musd": 58.64668141,
      "total_musd": 79.23251975,
      "total_label": null,
      "total_label_bold": false,
      "sugar_comparable": false,
      "provisional": false,
      "status": "définitif"
    },
    {
      "year": 2020,
      "tea_musd": 19.481365966,
      "sugar_musd": 164.25322103,
      "total_musd": 183.734586996,
      "total_label": "184",
      "total_label_bold": false,
      "sugar_comparable": true,
      "provisional": false,
      "status": "définitif"
    },
    {
      "year": 2021,
      "tea_musd": 24.28974165,
      "sugar_musd": 166.18780719,
      "total_musd": 190.47754884,
      "total_label": "190",
      "total_label_bold": false,
      "sugar_comparable": true,
      "provisional": false,
      "status": "définitif"
    },
    {
      "year": 2022,
      "tea_musd": 22.736628963,
      "sugar_musd": 297.500283481,
      "total_musd": 320.236912444,
      "total_label": "320",
      "total_label_bold": false,
      "sugar_comparable": true,
      "provisional": false,
      "status": "définitif"
    },
    {
      "year": 2023,
      "tea_musd": 22.426259095,
      "sugar_musd": 301.807158908,
      "total_musd": 324.233418003,
      "total_label": "324",
      "total_label_bold": false,
      "sugar_comparable": true,
      "provisional": false,
      "status": "définitif"
    },
    {
      "year": 2024,
      "tea_musd": 21.433734073,
      "sugar_musd": 330.394041314,
      "total_musd": 351.827775387,
      "total_label": "352",
      "total_label_bold": true,
      "sugar_comparable": true,
      "provisional": false,
      "status": "définitif"
    },
    {
      "year": 2025,
      "tea_musd": 22.73373409,
      "sugar_musd": 242.717690743,
      "total_musd": 265.451424833,
      "total_label": "265",
      "total_label_bold": false,
      "sugar_comparable": true,
      "provisional": true,
      "status": "provisoire (publication récente, révisable)"
    }
  ],
  "labels": {"y_axis": "millions de dollars US courants", "break": "rupture de série\nen 2020", "caveat": "valeurs du sucre\nsous-évaluées\n(non comparables)", "tea": "thé", "sugar": "sucre"},
  "details": {
    "growth_2020_2024": {"from_year": 2020, "to_year": 2024, "total_from_musd": 183.734586996, "total_to_musd": 351.827775387, "ratio": 1.9149, "increase_pct": 91.487},
    "decomposition_sucre_2020_2024": {
      "total_change_musd": 166.1,
      "volume_effect_musd": 37.0,
      "price_effect_musd": 129.2,
      "price_share_pct": 78.0,
      "volume_change_pct": 23.0,
      "unit_price_change_pct": 64.0,
      "method": "Δvaleur = (Q2024 − Q2020) × P2020 [effet volume] + (P2024 − P2020) × Q2024 [effet prix]"
    },
    "mru_2024_mds": {"tea_mds": 0.85, "sugar_mds": 13.09, "total_mds": 13.94},
    "cumul_2020_2025": {"sugar_musd": 1503.0, "tea_musd": 133.0, "sugar_x_tea": 11.0}
  },
  "original": {
    "origin": "livrables/ATAY_presentation.pptx, slide 10 (src/05_presentation.py) ; ABSENT de la slide Canva 18",
    "subtitle": "Valeur des importations de thé et de sucre, millions USD courants, 2015–2025 (2025* provisoire) ; avant 2020 : valeurs du sucre non comparables",
    "source": "UN Comtrade, déclarations de la Mauritanie (HS 0902, 1701), consulté le 16/11/2026 (valeurs CAF déclarées, USD courants) ; conversion en MRU : taux FAOSTAT. Décomposition volume/prix calculée par l'auteur.",
    "kpi": {"value": "78 %", "label": "de la hausse du sucre 2020→2024 due aux prix"},
    "points": [
      {"lead": "2024 :", "text": "13,9 milliards de MRU, dont 330 M USD pour le sucre."},
      {"lead": "Effets :", "text": "volume +23 %, prix unitaire +64 % (+129 M USD sur +166)."},
      {"lead": "Cumul 2020–2025 :", "text": "sucre 1\u202f503 M USD, 11 × la facture du thé."}
    ]
  }
};
