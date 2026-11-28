/* ATAY — données de la slide « prix-2020 » (Canva 17) : Avant 2020, le sucre était déclaré 2,6 fois moins cher que le cours mondial
   Figure d'origine : figures/f11_prix_sucre.png (fonction g_prix_sucre() de src/04_graphiques.py).
   Généré par tools/data/build_prix-2020.py le 2026-11-26 — NE PAS MODIFIER À LA MAIN (relancer le script).
   Sources et colonnes :
     - data_prep/commerce_annuel.csv (produit == 'sucre', 2016–2025) : valeur_usd, quantite_t, valeur_unitaire_usd_kg_calc,
       ratio_valeur_unitaire_sur_prix_mondial_calc, statut_annee
     - data_prep/prix_mondiaux_annuels.csv : sucre_monde_usd_kg (Banque mondiale, Pink Sheet « Sugar, world »)
     - data_prep/resultats.json : prix_unitaires.{sucre_vu_usd_t, sucre_monde_usd_t, sucre_ratio_2016_2019, sucre_ratio_2020_2025,
       soja_2019_musd, soja_2020_musd}, facture.{multiplication_apparente_2019_2024, sucre_2019_musd, sucre_2024_musd}
   Lecture : rows[].declared_usd_t et world_usd_t = valeurs TRACÉES par la figure (entiers, USD/t) ; *_raw = valeurs brutes ;
   ratio = déclaré / mondial de l'année ; periods = les deux moyennes affichées (0,38 et 1,46) ; labels = textes exacts de la figure
   (le caractère \n sépare les lignes) ; original = textes de la slide d'origine absents de la slide Canva.
   Spécification complète : tools/reference/chart_specs/prix-2020.md */
(window.ATAY = window.ATAY || {}).data = window.ATAY.data || {};  window.ATAY.data['prix-2020'] = {
  "meta": {
    "id": "prix-2020",
    "canva": 17,
    "figure": "f11_prix_sucre",
    "title": "Avant 2020, le sucre était déclaré 2,6 fois moins cher que le cours mondial",
    "unit": "USD par tonne",
    "unit_note": "valeur unitaire = valeur importée ÷ quantité importée ; le CSV la donne en USD/kg, la figure en USD/t (× 1000)",
    "years": [2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025],
    "provisional_year": 2025,
    "series_break_year": 2020,
    "axes": {
      "x": {
        "domain": [2015.6, 2027.6],
        "tick_labels": [
          {"year": 2016, "text": "2016"},
          {"year": 2018, "text": "2018"},
          {"year": 2020, "text": "2020"},
          {"year": 2022, "text": "2022"},
          {"year": 2024, "text": "2024"},
          {"year": 2025, "text": "2025*"}
        ]
      },
      "y": {
        "domain": [0, 900],
        "ticks": [0, 100, 200, 300, 400, 500, 600, 700, 800, 900]
      }
    },
    "series": [
      {"id": "world", "field": "world_usd_t", "label": "prix mondial\ndu sucre brut"},
      {"id": "declared", "field": "declared_usd_t", "label": "prix unitaire déclaré\nà l'import (Mauritanie)"}
    ],
    "sources": [
      {
        "file": "data_prep/commerce_annuel.csv",
        "filter": "produit == 'sucre', annee 2016–2025",
        "columns": ["valeur_usd", "quantite_t", "valeur_unitaire_usd_kg_calc", "ratio_valeur_unitaire_sur_prix_mondial_calc", "statut_annee"]
      },
      {
        "file": "data_prep/prix_mondiaux_annuels.csv",
        "columns": ["sucre_monde_usd_kg"],
        "note": "Banque mondiale, Pink Sheet « Sugar, world », moyenne annuelle"
      },
      {
        "file": "data_prep/resultats.json",
        "keys": [
          "prix_unitaires.sucre_vu_usd_t",
          "prix_unitaires.sucre_monde_usd_t",
          "prix_unitaires.sucre_ratio_2016_2019",
          "prix_unitaires.sucre_ratio_2020_2025",
          "prix_unitaires.soja_2019_musd",
          "prix_unitaires.soja_2020_musd",
          "facture.multiplication_apparente_2019_2024",
          "facture.sucre_2019_musd",
          "facture.sucre_2024_musd"
        ]
      }
    ],
    "notes": [
      "2015 n'est pas tracé : le prix unitaire déclaré de 2015 n'existe pas (quantité issue de FAOSTAT, valeur null).",
      "declared_usd_t / world_usd_t = valeurs arrondies à l'entier utilisées par la figure ; *_raw = valeurs brutes.",
      "Les rapports 0,38 et 1,46 sont des MOYENNES des rapports annuels (2016–2019 et 2020–2025), pas le rapport d'une année.",
      "2025 est provisoire (publication récente, révisable) : la figure ne le signale que par « 2025* » sur l'axe."
    ],
    "generated": "2026-11-26",
    "script": "tools/data/build_prix-2020.py",
    "figure_code": {"file": "src/04_graphiques.py", "function": "g_prix_sucre", "sha256_12": "f2a293401f5e"}
  },
  "rows": [
    {"year": 2016, "declared_usd_t": 122, "world_usd_t": 398, "declared_usd_t_raw": 121.566, "world_usd_t_raw": 398.063, "ratio": 0.3054, "provisional": false, "status": "définitif"},
    {"year": 2017, "declared_usd_t": 120, "world_usd_t": 353, "declared_usd_t_raw": 120.267, "world_usd_t_raw": 353.125, "ratio": 0.3406, "provisional": false, "status": "définitif"},
    {"year": 2018, "declared_usd_t": 121, "world_usd_t": 276, "declared_usd_t_raw": 121.05, "world_usd_t_raw": 275.614, "ratio": 0.4392, "provisional": false, "status": "définitif"},
    {"year": 2019, "declared_usd_t": 124, "world_usd_t": 280, "declared_usd_t_raw": 124.27, "world_usd_t_raw": 280.023, "ratio": 0.4438, "provisional": false, "status": "définitif"},
    {"year": 2020, "declared_usd_t": 395, "world_usd_t": 283, "declared_usd_t_raw": 395.479, "world_usd_t_raw": 283.128, "ratio": 1.3968, "provisional": false, "status": "définitif"},
    {"year": 2021, "declared_usd_t": 528, "world_usd_t": 390, "declared_usd_t_raw": 527.589, "world_usd_t_raw": 389.556, "ratio": 1.3543, "provisional": false, "status": "définitif"},
    {"year": 2022, "declared_usd_t": 658, "world_usd_t": 408, "declared_usd_t_raw": 658.346, "world_usd_t_raw": 407.836, "ratio": 1.6142, "provisional": false, "status": "définitif"},
    {"year": 2023, "declared_usd_t": 796, "world_usd_t": 516, "declared_usd_t_raw": 795.535, "world_usd_t_raw": 516.469, "ratio": 1.5403, "provisional": false, "status": "définitif"},
    {"year": 2024, "declared_usd_t": 649, "world_usd_t": 449, "declared_usd_t_raw": 649.357, "world_usd_t_raw": 448.603, "ratio": 1.4475, "provisional": false, "status": "définitif"},
    {
      "year": 2025,
      "declared_usd_t": 534,
      "world_usd_t": 372,
      "declared_usd_t_raw": 534.034,
      "world_usd_t_raw": 371.717,
      "ratio": 1.4367,
      "provisional": true,
      "status": "provisoire (publication récente, révisable)"
    }
  ],
  "periods": [
    {"id": "before", "from": 2016, "to": 2019, "ratio": 0.38, "ratio_raw": 0.38224, "inverse": 2.63, "text": "2016–2019 : prix déclaré\n= 0,38 × prix mondial"},
    {"id": "after", "from": 2020, "to": 2025, "ratio": 1.46, "ratio_raw": 1.46498, "text": "2020–2025 : 1,46 × prix mondial\n(sucre raffiné + fret + assurance)"}
  ],
  "labels": {
    "y_axis": "dollars US par tonne",
    "series_world": "prix mondial\ndu sucre brut",
    "series_declared": "prix unitaire déclaré\nà l'import (Mauritanie)",
    "period_before": "2016–2019 : prix déclaré\n= 0,38 × prix mondial",
    "period_after": "2020–2025 : 1,46 × prix mondial\n(sucre raffiné + fret + assurance)"
  },
  "value_labels": [
    {"year": 2019, "series": "declared", "text": "124"},
    {"year": 2023, "series": "declared", "text": "796"}
  ],
  "original": {
    "origin": "livrables/ATAY_presentation.pptx, slide 11 (src/05_presentation.py) ; ABSENT de la slide Canva 17",
    "subtitle": "Prix unitaire à l'importation déclaré (valeur ÷ quantité) et prix mondial du sucre brut, USD par tonne, 2016–2025",
    "source": "UN Comtrade, déclarations de la Mauritanie (HS 0902, 1701), consulté le 16/11/2026 ; prix mondial : Banque mondiale, Pink Sheet, « Sugar, world » (moyenne annuelle). Prix unitaire = valeur ÷ quantité (calcul de l'auteur).",
    "kpi": {"value": "× 5,6", "label": "hausse apparente de la facture du sucre 2019→2024"},
    "points": [
      {"lead": "Un artefact en partie :", "text": "en 2019, 124 USD/t déclarés pour un cours mondial de 280 USD/t."},
      {"lead": "Même saut en 2020", "text": "pour l'huile de soja (46 → 148 M USD) : un probable changement de valorisation douanière (non documenté)."},
      {"lead": null, "text": "Règle : ne jamais comparer les valeurs du sucre d'avant et d'après 2020."}
    ],
    "apparent_multiplication_2019_2024": 5.6,
    "sugar_value_musd": {"2019": 58.6, "2024": 330.4},
    "soy_oil_musd": {"2019": 46.0, "2020": 148.0}
  }
};
