/* ATAY — données de la slide « miroir » (Canva 19) : La Chine déclare 3 fois plus de thé vendu que la Mauritanie n'en déclare acheté
   Figure d'origine : figures/f12_the_miroir.png (fonction g_the_miroir() de src/04_graphiques.py).
   Généré par tools/data/build_miroir.py le 2026-11-27 — NE PAS MODIFIER À LA MAIN (relancer le script).
   Sources et colonnes :
     - data_prep/commerce_annuel.csv (produit == 'the', 2015–2025) : valeur_usd (déclaré par la Mauritanie), miroir_valeur_usd
       (déclaré par les partenaires), quantite_t, miroir_quantite_t, valeur_unitaire_usd_kg_calc, miroir_valeur_unitaire_usd_kg_calc,
       ratio_miroir_sur_declare_calc, statut_annee
     - data_prep/miroir_par_pays.csv (produit == 'the', pays == 'Chine') : valeur_usd
     - data_prep/resultats.json : prix_unitaires.{the_ratio_miroir_moy_2015_2025, the_ratio_miroir_min/max, the_miroir_musd,
       the_miroir_cumul_2015_2025_musd, the_declare_cumul_2015_2025_musd, the_ecart_cumul_2015_2025_musd}, facture.the_musd,
       annee_reference['2024'].{the_t, the_musd}
   Lecture : rows[] = une année (declared_musd = point vert, mirror_musd = point orange, gap_musd = barre grise, valeurs brutes en
   M USD) ; declared_label / mirror_label = étiquettes de la figure (2015, 2020, 2025 seulement, null ailleurs) ; ratio = miroir /
   déclaré de l'année ; declared_t…china_share_pct = compléments d'info-bulle (NON affichés par la figure) ; summary = moyennes et
   cumuls ; labels = textes exacts de la figure (le caractère \n sépare les lignes) ; original = textes de la slide d'origine
   absents de la slide Canva ; meta.canvaChartBox (image sur la slide, lue dans slide19.xml), meta.canvaPlotBox (boîte des axes
   sur la slide, px de scène, relue en rejouant g_the_miroir avec Agg à 220 dpi = mise en page du PNG de Canva) et meta.ptToScenePx.
   Recalcul indépendant (assertions du script) : data_brut/comtrade/mrt_world_*.json et miroir_*.json (HS 0902).
   Spécification complète : tools/reference/chart_specs/miroir.md */
(window.ATAY = window.ATAY || {}).data = window.ATAY.data || {};  window.ATAY.data['miroir'] = {
  "meta": {
    "id": "miroir",
    "canva": 19,
    "figure": "f12_the_miroir",
    "title": "La Chine déclare 3 fois plus de thé vendu que la Mauritanie n'en déclare acheté",
    "canvaChartBox": {"x": 290.04, "y": 204.64, "w": 1373.67, "h": 744.36},
    "canvaPlotBox": {"x0": 387.7, "x1": 1604.6, "yTop": 221.0, "yBottom": 904.0},
    "ptToScenePx": 2.2713,
    "unit": "millions de dollars US courants (M USD)",
    "years": [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025],
    "provisional_year": 2025,
    "labelled_years": [2015, 2020, 2025],
    "axes": {
      "x": {
        "domain": [2014.5, 2027.8],
        "tick_labels": [
          {"year": 2015, "text": "2015"},
          {"year": 2017, "text": "2017"},
          {"year": 2019, "text": "2019"},
          {"year": 2021, "text": "2021"},
          {"year": 2023, "text": "2023"},
          {"year": 2025, "text": "2025*"}
        ]
      },
      "y": {
        "domain": [0, 100],
        "ticks": [0, 20, 40, 60, 80, 100]
      }
    },
    "series": [
      {"id": "mirror", "field": "mirror_musd", "label": "déclaré par les\nexportateurs (Chine…)"},
      {"id": "declared", "field": "declared_musd", "label": "déclaré par la\nMauritanie"}
    ],
    "sources": [
      {
        "file": "data_prep/commerce_annuel.csv",
        "filter": "produit == 'the', annee 2015–2025",
        "columns": ["valeur_usd", "miroir_valeur_usd", "quantite_t", "miroir_quantite_t", "valeur_unitaire_usd_kg_calc", "miroir_valeur_unitaire_usd_kg_calc", "ratio_miroir_sur_declare_calc", "statut_annee"]
      },
      {
        "file": "data_prep/miroir_par_pays.csv",
        "filter": "produit == 'the', pays == 'Chine'",
        "columns": ["valeur_usd"],
        "note": "part de la Chine dans la valeur miroir (champs china_*, non affichés par la figure)"
      },
      {
        "file": "data_prep/resultats.json",
        "keys": [
          "prix_unitaires.the_ratio_miroir_moy_2015_2025",
          "prix_unitaires.the_ratio_miroir_min",
          "prix_unitaires.the_ratio_miroir_max",
          "prix_unitaires.the_miroir_musd",
          "prix_unitaires.the_miroir_cumul_2015_2025_musd",
          "prix_unitaires.the_declare_cumul_2015_2025_musd",
          "prix_unitaires.the_ecart_cumul_2015_2025_musd",
          "facture.the_musd",
          "annee_reference.2024.{the_t, the_musd}"
        ]
      }
    ],
    "notes": [
      "Le ratio de la figure (× 3,2) porte sur la VALEUR en dollars, pas sur les tonnes : les tonnes sont du même ordre de grandeur.",
      "« Chine… » : la Chine fournit 97 à 99 % de la valeur miroir chaque année ; mirror_musd cumule tous les exportateurs.",
      "L'écart cumulé de 499 M USD est calculé sur les valeurs exactes : ne pas le recalculer avec 725 − 225 (= 500).",
      "2016 : la quantité miroir (3 673 t) est aberrante ; ne pas afficher la valeur unitaire miroir de 2016.",
      "Seules les années 2015, 2020 et 2025 portent des étiquettes de valeur dans la figure.",
      "2025 est provisoire (publication récente, révisable) : la figure ne le signale que par « 2025* » sur l'axe."
    ],
    "generated": "2026-11-27",
    "script": "tools/data/build_miroir.py",
    "figure_code": {"file": "src/04_graphiques.py", "function": "g_the_miroir", "sha256_12": "282476ac3c7f"}
  },
  "rows": [
    {
      "year": 2015,
      "declared_musd": 15.18985122,
      "mirror_musd": 56.474802388,
      "gap_musd": 41.284951168,
      "ratio": 3.7179,
      "declared_label": "15",
      "mirror_label": "56",
      "declared_t": 11579.346,
      "mirror_t": 13004.8,
      "declared_usd_kg": 1.3118,
      "mirror_usd_kg": 4.3426,
      "china_musd": 55.662356,
      "china_share_pct": 98.6,
      "note": null,
      "provisional": false,
      "status": "définitif"
    },
    {
      "year": 2016,
      "declared_musd": 18.841256,
      "mirror_musd": 61.087815632,
      "gap_musd": 42.246559632,
      "ratio": 3.2422,
      "declared_label": null,
      "mirror_label": null,
      "declared_t": 16164.46,
      "mirror_t": 3673.287,
      "declared_usd_kg": 1.1656,
      "mirror_usd_kg": 16.6303,
      "china_musd": 59.914111,
      "china_share_pct": 98.1,
      "note": "quantité miroir 2016 aberrante (3 673 t, contre 12 872 à 20 447 t les autres années) : la valeur unitaire miroir (16,63 USD/kg) n'est pas significative",
      "provisional": false,
      "status": "définitif"
    },
    {
      "year": 2017,
      "declared_musd": 18.646612055,
      "mirror_musd": 65.915987035,
      "gap_musd": 47.26937498,
      "ratio": 3.535,
      "declared_label": null,
      "mirror_label": null,
      "declared_t": 17218.443,
      "mirror_t": 15603.891,
      "declared_usd_kg": 1.0829,
      "mirror_usd_kg": 4.2243,
      "china_musd": 64.635794,
      "china_share_pct": 98.1,
      "note": null,
      "provisional": false,
      "status": "définitif"
    },
    {
      "year": 2018,
      "declared_musd": 18.87884634,
      "mirror_musd": 60.802111713,
      "gap_musd": 41.923265373,
      "ratio": 3.2206,
      "declared_label": null,
      "mirror_label": null,
      "declared_t": 17452.688,
      "mirror_t": 14239.854,
      "declared_usd_kg": 1.0817,
      "mirror_usd_kg": 4.2699,
      "china_musd": 60.277293,
      "china_share_pct": 99.1,
      "note": null,
      "provisional": false,
      "status": "définitif"
    },
    {
      "year": 2019,
      "declared_musd": 20.58583834,
      "mirror_musd": 64.426895129,
      "gap_musd": 43.841056789,
      "ratio": 3.1297,
      "declared_label": null,
      "mirror_label": null,
      "declared_t": 18579.591,
      "mirror_t": 14652.517,
      "declared_usd_kg": 1.108,
      "mirror_usd_kg": 4.397,
      "china_musd": 63.61182,
      "china_share_pct": 98.7,
      "note": null,
      "provisional": false,
      "status": "définitif"
    },
    {
      "year": 2020,
      "declared_musd": 19.481365966,
      "mirror_musd": 61.332328936,
      "gap_musd": 41.85096297,
      "ratio": 3.1483,
      "declared_label": "19",
      "mirror_label": "61",
      "declared_t": 15805.629,
      "mirror_t": 14276.803,
      "declared_usd_kg": 1.2326,
      "mirror_usd_kg": 4.2959,
      "china_musd": 60.209532,
      "china_share_pct": 98.2,
      "note": null,
      "provisional": false,
      "status": "définitif"
    },
    {
      "year": 2021,
      "declared_musd": 24.28974165,
      "mirror_musd": 77.149802688,
      "gap_musd": 52.860061038,
      "ratio": 3.1762,
      "declared_label": null,
      "mirror_label": null,
      "declared_t": 18659.337,
      "mirror_t": 17743.719,
      "declared_usd_kg": 1.3017,
      "mirror_usd_kg": 4.348,
      "china_musd": 76.000882,
      "china_share_pct": 98.5,
      "note": null,
      "provisional": false,
      "status": "définitif"
    },
    {
      "year": 2022,
      "declared_musd": 22.736628963,
      "mirror_musd": 57.499227805,
      "gap_musd": 34.762598842,
      "ratio": 2.5289,
      "declared_label": null,
      "mirror_label": null,
      "declared_t": 17424.078,
      "mirror_t": 12872.089,
      "declared_usd_kg": 1.3049,
      "mirror_usd_kg": 4.467,
      "china_musd": 55.948742,
      "china_share_pct": 97.3,
      "note": null,
      "provisional": false,
      "status": "définitif"
    },
    {
      "year": 2023,
      "declared_musd": 22.426259095,
      "mirror_musd": 67.768759585,
      "gap_musd": 45.34250049,
      "ratio": 3.0218,
      "declared_label": null,
      "mirror_label": null,
      "declared_t": 17327.15,
      "mirror_t": 15995.295,
      "declared_usd_kg": 1.2943,
      "mirror_usd_kg": 4.2368,
      "china_musd": 67.161799,
      "china_share_pct": 99.1,
      "note": null,
      "provisional": false,
      "status": "définitif"
    },
    {
      "year": 2024,
      "declared_musd": 21.433734073,
      "mirror_musd": 67.108255373,
      "gap_musd": 45.6745213,
      "ratio": 3.131,
      "declared_label": null,
      "mirror_label": null,
      "declared_t": 18338.864,
      "mirror_t": 16057.424,
      "declared_usd_kg": 1.1688,
      "mirror_usd_kg": 4.1793,
      "china_musd": 65.953768,
      "china_share_pct": 98.3,
      "note": null,
      "provisional": false,
      "status": "définitif"
    },
    {
      "year": 2025,
      "declared_musd": 22.73373409,
      "mirror_musd": 85.029315091,
      "gap_musd": 62.295581001,
      "ratio": 3.7402,
      "declared_label": "23",
      "mirror_label": "85",
      "declared_t": 19624.792,
      "mirror_t": 20446.803,
      "declared_usd_kg": 1.1584,
      "mirror_usd_kg": 4.1586,
      "china_musd": 83.221131,
      "china_share_pct": 97.9,
      "note": null,
      "provisional": true,
      "status": "provisoire (publication récente, révisable)"
    }
  ],
  "summary": {
    "ratio_mean_2015_2025": 3.2,
    "ratio_mean_raw": 3.2356,
    "ratio_min": 2.5,
    "ratio_min_year": 2022,
    "ratio_max": 3.7,
    "ratio_max_year": 2025,
    "ratio_of_cumulative": 3.217,
    "cumulative_declared_musd": 225.0,
    "cumulative_mirror_musd": 725.0,
    "cumulative_gap_musd": 499.0,
    "cumulative_declared_musd_raw": 225.244,
    "cumulative_mirror_musd_raw": 724.595,
    "cumulative_gap_musd_raw": 499.351,
    "china_cumulative_share_pct": 98.3,
    "china_ratio_of_cumulative": 3.164,
    "year_2024_range_musd": {"declared": 21.4, "mirror": 67.1}
  },
  "labels": {
    "y_axis": "millions de dollars US courants",
    "series_mirror": "déclaré par les\nexportateurs (Chine…)",
    "series_declared": "déclaré par la\nMauritanie",
    "gap": "Écart moyen 2015–2025 : valeur × 3,2"
  },
  "original": {
    "origin": "livrables/ATAY_presentation.pptx, slide 12 (src/05_presentation.py) ; ABSENT de la slide Canva 19",
    "subtitle": "Valeur du thé échangé avec la Mauritanie selon le déclarant, millions USD courants, 2015–2025 (2025* provisoire)",
    "source": "UN Comtrade : importations déclarées par la Mauritanie (CAF) et exportations déclarées par les partenaires vers la Mauritanie (FOB, « données miroirs »), HS 0902. Calculs de l'auteur.",
    "kpi": {"value": "499 M", "label": "USD d'écart cumulé 2015–2025 (miroir − déclaré)"},
    "points": [
      {"lead": "Mêmes tonnes, pas même prix :", "text": "2024 : 18\u202f339 t déclarées ici, 15\u202f860 t côté chinois ; 1,2 USD/kg déclarés contre ≈ 4,3 USD/kg côté chinois."},
      {"lead": "Anomalie :", "text": "une valeur CAF (à l'arrivée) devrait dépasser la valeur FOB (au départ)."},
      {"lead": "Conséquence :", "text": "la facture réelle du thé 2024 se situe entre 21 et 67 M USD."}
    ]
  }
};
