/* ATAY — données de la slide « poids » (slide « extra », slide 14 du livrable d'origine) : Depuis 2023, le sucre coûte plus cher au pays que le blé
   Figure d'origine : figures/f13_poids_alimentaire.png (fonction g_poids() de src/04_graphiques.py).
   Généré par tools/data/build_poids.py le 2026-11-27 — NE PAS ÉDITER À LA MAIN (relancer le script).
   Sources et colonnes :
     - data_prep/importations_alimentaires_usd.csv (index annee ; colonnes Sucre, Blé, Huile de palme, Huile de soja, Lait et crème concentrés (poudre),
       Riz, Thé, Huile de tournesol, Farine de blé ; USD) : moyenne 2023–2025 ÷ 1e6, arrondie à l'entier = valeur tracée
     - data_prep/resultats.json : poids.{alim_moy_2023_2025_musd, part_importations_pct, part_moy_2020_2025_pct, sucre_sup_ble_annees},
       annee_reference['2024'].{part_importations_totales_pct, part_pib_pct, usd_par_hab, mru_par_hab}
     - data_prep/commerce_annuel.csv et macro.csv : recalcul des chiffres de l'encadré (thé + sucre ; importations totales, PIB, population)
   Lecture : products[] = les 8 barres DANS L'ORDRE D'AFFICHAGE (de haut en bas) ; value = longueur tracée (M USD, entier) ; value_label = texte
   exact de la figure ; exact = moyenne non arrondie ; annual = valeurs annuelles 2023–2025 (info-bulles) ; sugar_vs_wheat = comparaison
   année par année 2020–2025 (justifie « depuis 2023 ») ; kpi = chiffres de l'encadré d'origine ; meta.texts = titre, sous-titre, source et encadré
   d'origine (aucun n'est dans Canva : slide « extra »).
   Spécification complète : tools/reference/chart_specs/poids.md */
(window.ATAY = window.ATAY || {}).data = window.ATAY.data || {};  window.ATAY.data['poids'] = {
  "meta": {
    "id": "poids",
    "canva": null,
    "tier": "extra",
    "original_slide": 14,
    "figure": "f13_poids_alimentaire",
    "title": "Depuis 2023, le sucre coûte plus cher au pays que le blé",
    "unit": "millions de dollars US (M USD) par an, moyenne 2023–2025",
    "average_years": [2023, 2024, 2025],
    "axes": {
      "x": {"domain": [0, 330], "ticks": [0, 50, 100, 150, 200, 250, 300], "label": "millions de dollars US par an (moyenne 2023–2025)", "grid": true},
      "y": {"type": "category", "bar_height": 0.65, "left_spine": false, "label": null}
    },
    "value_label_offset": 4,
    "texts": {
      "title": "Depuis 2023, le sucre coûte plus cher au pays que le blé",
      "subtitle": "Valeur annuelle moyenne 2023–2025 des principaux produits alimentaires importés, millions USD courants (sélection de 8 produits)",
      "source": "UN Comtrade, déclarations de la Mauritanie (HS 0902, 1701), consulté le 16/11/2026 et HS 1001, 1006, 0402, 1507, 1511, 1512\u00a0; importations totales et PIB\u00a0: Comtrade et Banque mondiale (WDI). Calculs de l'auteur.",
      "kpi": {"value": "7,3\u00a0%", "label": "des importations de marchandises en 2024 (thé + sucre)"},
      "points": [
        {"lead": "Sucre vs blé\u00a0:", "text": "292 contre 236 M USD par an en moyenne (2023–2025)."},
        {"lead": "Poids macro\u00a0:", "text": "3,2\u00a0% du PIB en 2024, soit 68 USD (≈ 2\u202f696 MRU) par habitant."},
        {"lead": "Part moyenne 2020–2025\u00a0:", "text": "6,1\u00a0% des importations totales."}
      ],
      "present_in_canva": []
    },
    "sources": [
      {
        "file": "data_prep/importations_alimentaires_usd.csv",
        "filter": "annee 2020–2025 ; 9 produits, dont 8 gardés",
        "columns": ["Sucre", "Blé", "Huile de palme", "Huile de soja", "Lait et crème concentrés (poudre)", "Riz", "Thé", "Huile de tournesol", "Farine de blé"],
        "role": "valeur annuelle des importations (USD, UN Comtrade) ; la figure trace la moyenne 2023–2025 arrondie à l'entier"
      },
      {
        "file": "data_prep/resultats.json",
        "keys": [
          "poids.alim_moy_2023_2025_musd",
          "poids.part_importations_pct",
          "poids.part_moy_2020_2025_pct",
          "poids.sucre_sup_ble_annees",
          "annee_reference['2024'].{part_importations_totales_pct, part_pib_pct, usd_par_hab, mru_par_hab}"
        ],
        "role": "valeurs tracées et chiffres de l'encadré (src/03_analyser.py)"
      },
      {
        "file": "data_prep/commerce_annuel.csv + macro.csv",
        "columns": ["valeur_usd", "valeur_mru_calc", "importations_totales_usd", "pib_usd", "population"],
        "role": "recalcul de l'encadré : part des importations totales, du PIB, USD et MRU par habitant"
      }
    ],
    "notes": [
      "Barres horizontales triées par valeur décroissante, du haut vers le bas ; axe des x de 0 à 330, graduations tous les 50 jusqu'à 300 ; grille verticale seule ; pas de trait d'axe à gauche.",
      "La valeur tracée et écrite est la moyenne 2023–2025 arrondie à l'entier (292, 236, 192, 74, 65, 27, 22, 7) ; exact = moyenne non arrondie ; annual = valeurs annuelles (info-bulles).",
      "« Lait en poudre » = « Lait et crème concentrés (poudre) » dans les données ; « Farine de blé » (0 M USD) est exclue : « sélection de 8 produits ».",
      "Couleurs : sucre orange (barre + valeur + libellé en gras) ; thé vert foncé (barre seulement) ; les 6 autres produits en sauge.",
      "La moyenne masque de forts écarts annuels : huile de soja 178 (2023) puis 21 et 22 ; huile de palme 155, 156 puis 264 ; riz 18, 20 puis 44 : l'info-bulle doit donner l'année, la barre reste la moyenne.",
      "Le titre dit « depuis 2023 » : sucre > blé en 2023, 2024 et 2025 ; en 2020, 2021 et 2022 le blé est devant (sucre_vs_wheat). 2025 est provisoire (publication récente, révisable).",
      "La part de 7,3 % de l'encadré concerne l'année 2024 (thé + sucre ÷ importations de marchandises) : ne pas la mélanger avec la moyenne 2023–2025 des barres.",
      "Texte oral d'origine : « huit grands produits alimentaires, après 2020 (valeurs comparables) : un ordre de grandeur robuste, pas un classement exhaustif »."
    ],
    "generated": "2026-11-27",
    "script": "tools/data/build_poids.py",
    "figure_code": {"file": "src/04_graphiques.py", "function": "g_poids", "sha256_12": "48559e3dfd10"}
  },
  "products": [
    {
      "id": "sugar",
      "label": "Sucre",
      "source_label": "Sucre",
      "rank": 1,
      "value": 292,
      "value_label": "292",
      "exact": 291.63963,
      "role": "accent",
      "bar_color": "#B9782D",
      "value_color": "#B9782D",
      "value_bold": true,
      "tick_color": "#B9782D",
      "tick_bold": true,
      "annual": [{"year": 2023, "musd": 301.807159}, {"year": 2024, "musd": 330.394041}, {"year": 2025, "musd": 242.717691}]
    },
    {
      "id": "wheat",
      "label": "Blé",
      "source_label": "Blé",
      "rank": 2,
      "value": 236,
      "value_label": "236",
      "exact": 236.341834,
      "role": "context",
      "bar_color": "#AFC49A",
      "value_color": "#5E5B52",
      "value_bold": false,
      "tick_color": "#5E5B52",
      "tick_bold": false,
      "annual": [{"year": 2023, "musd": 223.550218}, {"year": 2024, "musd": 251.436462}, {"year": 2025, "musd": 234.038822}]
    },
    {
      "id": "palm_oil",
      "label": "Huile de palme",
      "source_label": "Huile de palme",
      "rank": 3,
      "value": 192,
      "value_label": "192",
      "exact": 191.858708,
      "role": "context",
      "bar_color": "#AFC49A",
      "value_color": "#5E5B52",
      "value_bold": false,
      "tick_color": "#5E5B52",
      "tick_bold": false,
      "annual": [{"year": 2023, "musd": 155.434503}, {"year": 2024, "musd": 155.889095}, {"year": 2025, "musd": 264.252525}]
    },
    {
      "id": "soy_oil",
      "label": "Huile de soja",
      "source_label": "Huile de soja",
      "rank": 4,
      "value": 74,
      "value_label": "74",
      "exact": 73.88103,
      "role": "context",
      "bar_color": "#AFC49A",
      "value_color": "#5E5B52",
      "value_bold": false,
      "tick_color": "#5E5B52",
      "tick_bold": false,
      "annual": [{"year": 2023, "musd": 178.431799}, {"year": 2024, "musd": 21.21766}, {"year": 2025, "musd": 21.993631}]
    },
    {
      "id": "milk_powder",
      "label": "Lait en poudre",
      "source_label": "Lait et crème concentrés (poudre)",
      "rank": 5,
      "value": 65,
      "value_label": "65",
      "exact": 64.931463,
      "role": "context",
      "bar_color": "#AFC49A",
      "value_color": "#5E5B52",
      "value_bold": false,
      "tick_color": "#5E5B52",
      "tick_bold": false,
      "annual": [{"year": 2023, "musd": 52.52294}, {"year": 2024, "musd": 69.826512}, {"year": 2025, "musd": 72.444937}]
    },
    {
      "id": "rice",
      "label": "Riz",
      "source_label": "Riz",
      "rank": 6,
      "value": 27,
      "value_label": "27",
      "exact": 27.386527,
      "role": "context",
      "bar_color": "#AFC49A",
      "value_color": "#5E5B52",
      "value_bold": false,
      "tick_color": "#5E5B52",
      "tick_bold": false,
      "annual": [{"year": 2023, "musd": 18.465285}, {"year": 2024, "musd": 19.760297}, {"year": 2025, "musd": 43.933998}]
    },
    {
      "id": "tea",
      "label": "Thé",
      "source_label": "Thé",
      "rank": 7,
      "value": 22,
      "value_label": "22",
      "exact": 22.197909,
      "role": "subject",
      "bar_color": "#086536",
      "value_color": "#5E5B52",
      "value_bold": false,
      "tick_color": "#5E5B52",
      "tick_bold": false,
      "annual": [{"year": 2023, "musd": 22.426259}, {"year": 2024, "musd": 21.433734}, {"year": 2025, "musd": 22.733734}]
    },
    {
      "id": "sunflower_oil",
      "label": "Huile de tournesol",
      "source_label": "Huile de tournesol",
      "rank": 8,
      "value": 7,
      "value_label": "7",
      "exact": 6.845872,
      "role": "context",
      "bar_color": "#AFC49A",
      "value_color": "#5E5B52",
      "value_bold": false,
      "tick_color": "#5E5B52",
      "tick_bold": false,
      "annual": [{"year": 2023, "musd": 1.789074}, {"year": 2024, "musd": 6.726032}, {"year": 2025, "musd": 12.022512}]
    }
  ],
  "excluded": [{"label": "Farine de blé", "value": 0, "exact": 0.014402, "reason": "valeur nulle une fois arrondie à l'entier (0 M USD) : absente de la figure (« sélection de 8 produits »)"}],
  "sugar_vs_wheat": [
    {"year": 2020, "sugar_musd": 164.253221, "wheat_musd": 175.578613, "sugar_above": false},
    {"year": 2021, "sugar_musd": 166.187807, "wheat_musd": 219.744924, "sugar_above": false},
    {"year": 2022, "sugar_musd": 297.500283, "wheat_musd": 322.481742, "sugar_above": false},
    {"year": 2023, "sugar_musd": 301.807159, "wheat_musd": 223.550218, "sugar_above": true},
    {"year": 2024, "sugar_musd": 330.394041, "wheat_musd": 251.436462, "sugar_above": true},
    {"year": 2025, "sugar_musd": 242.717691, "wheat_musd": 234.038822, "sugar_above": true}
  ],
  "kpi": {
    "share_of_goods_imports_2024_pct": 7.3,
    "share_of_gdp_2024_pct": 3.2,
    "usd_per_capita_2024": 68,
    "mru_per_capita_2024": 2696,
    "share_of_goods_imports_mean_2020_2025_pct": 6.1,
    "share_of_goods_imports_by_year_pct": [{"year": 2020, "pct": 6.7}, {"year": 2021, "pct": 4.9}, {"year": 2022, "pct": 6.3}, {"year": 2023, "pct": 6.7}, {"year": 2024, "pct": 7.3}, {"year": 2025, "pct": 4.4}]
  }
};
