/* ATAY — données du graphique « bilan-sucre » (slide « extra » de la version d'origine, slide 8) — FICHIER GÉNÉRÉ, ne pas éditer à la main.
   Script générateur : presentation_web/tools/data/build_bilan-sucre.py        Date : 2026-11-27
   Sources :
     data_prep/bilans_alimentaires_fao.csv   (produit = sucre) annee, alimentation_kt, autres_usages_kt, disponibilite_interieure_kt,
                                             importations_kt, variation_stocks_kt, part_autres_usages_pct_calc, flag_alimentation
     data_prep/resultats.json                bilan_fao_2023 (188 kt, 228 kt, 45 %, 55 %, 37,5 kg/hab., 103 g/jour, 25 kt en 2013)
     src/04_graphiques.py  g_bilan           annotations (positions des étiquettes et de la légende directe)
     src/05_presentation.py (slide 8)        titre, sous-titre, source, encadré d'origine
   Figure d'origine : figures/f07_bilan_sucre.png / .svg ; meta.figure.axesPx = boîte des axes du PNG (relue en rejouant g_bilan avec Agg à 220 dpi).
   Recalcul indépendant (assertions du script) : data_brut/fao_fbs_tous_pays.zip (FAOSTAT, bilans alimentaires, Mauritanie, sucre « équivalent brut »).
   Unités : milliers de tonnes (kt), équivalent sucre brut.
   Spécification complète : tools/reference/chart_specs/bilan-sucre.md */
(window.ATAY = window.ATAY || {}).data = window.ATAY.data || {};  window.ATAY.data['bilan-sucre'] = {
  "meta": {
    "id": "bilan-sucre",
    "tier": "extra",
    "originalSlide": 8,
    "title": "Plus de la moitié du sucre importé n'apparaît pas dans l'alimentation",
    "subtitleOriginal": "Disponibilité intérieure de sucre = importations − exportations ± stocks (production nulle), milliers de tonnes, 2010–2023",
    "sourceOriginal": "FAOSTAT, bilans alimentaires 2010–2023 (sucre, équivalent brut) ; valeurs 2023 imputées par la FAO (flag I). Parts calculées par l'auteur.",
    "unit": "milliers de tonnes (équivalent sucre brut)",
    "figure": {
      "file": "figures/f07_bilan_sucre",
      "generator": "src/04_graphiques.py::g_bilan",
      "sizePx": [1848, 1001],
      "dpi": 220,
      "axesPx": {"x0": 132.72, "x1": 1838.83, "yTop": 9.17, "yBottom": 940.52},
      "note": "boîte des axes en px du PNG (origine en haut à gauche) : x(année) = x0 + (année − 2009,4) × (x1 − x0) / 15 ; y(kt) = yBottom − kt × (yBottom − yTop) / 540 ; 1 pt de la figure = 220 / 72 = 3,0556 px du PNG. Pas de slide Canva : ni image PPTX ni position sur la scène."
    },
    "years": [2010, 2023],
    "faoFlag": "I",
    "faoFlagMeaning": "valeur imputée par la FAO (toutes les années 2010–2023 de la série ont le flag I)",
    "definition": "Barre = alimentation humaine + autres usages = disponibilité intérieure FAO (≈ importations − exportations − variation de stocks, production nulle). « Autres usages » est un poste d'équilibrage de la méthode FAO, pas une mesure.",
    "stackNote": "La hauteur de barre est alimentation + autres usages ; elle diffère de ±1 kt de la disponibilité FAO en 2012, 2016, 2018, 2019, 2020, 2021 (arrondis).",
    "exportsNote": "Exportations nulles ou non renseignées sur toute la période (champ non repris).",
    "generatedBy": "presentation_web/tools/data/build_bilan-sucre.py"
  },
  "axis": {
    "x": {
      "min": 2009.4,
      "max": 2024.4,
      "tickLabels": ["2010", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20", "21", "22", "2023"],
      "barWidth": 0.7
    },
    "y": {
      "min": 0,
      "max": 540,
      "ticks": [0, 100, 200, 300, 400, 500],
      "label": "milliers de tonnes (équivalent sucre brut)",
      "grid": true
    }
  },
  "bars": [
    {"year": 2010, "tickLabel": "2010", "foodKt": 124.0, "otherKt": 65.0, "stackKt": 189.0, "supplyKt": 189.0, "importsKt": 215.0, "stockVarKt": 27.0, "otherSharePct": 34.39153439153439},
    {"year": 2011, "tickLabel": "11", "foodKt": 129.0, "otherKt": 66.0, "stackKt": 195.0, "supplyKt": 195.0, "importsKt": 220.0, "stockVarKt": 25.0, "otherSharePct": 33.84615384615385},
    {"year": 2012, "tickLabel": "12", "foodKt": 134.0, "otherKt": 41.0, "stackKt": 175.0, "supplyKt": 174.0, "importsKt": 136.0, "stockVarKt": -39.0, "otherSharePct": 23.563218390804597},
    {"year": 2013, "tickLabel": "13", "foodKt": 139.0, "otherKt": 25.0, "stackKt": 164.0, "supplyKt": 164.0, "importsKt": 85.0, "stockVarKt": -79.0, "otherSharePct": 15.24390243902439},
    {"year": 2014, "tickLabel": "14", "foodKt": 145.0, "otherKt": 64.0, "stackKt": 209.0, "supplyKt": 209.0, "importsKt": 368.0, "stockVarKt": 159.0, "otherSharePct": 30.62200956937799},
    {"year": 2015, "tickLabel": "15", "foodKt": 150.0, "otherKt": 74.0, "stackKt": 224.0, "supplyKt": 224.0, "importsKt": 427.0, "stockVarKt": 203.0, "otherSharePct": 33.035714285714285},
    {"year": 2016, "tickLabel": "16", "foodKt": 153.0, "otherKt": 56.0, "stackKt": 209.0, "supplyKt": 210.0, "importsKt": 299.0, "stockVarKt": 89.0, "otherSharePct": 26.666666666666668},
    {"year": 2017, "tickLabel": "17", "foodKt": 158.0, "otherKt": 93.0, "stackKt": 251.0, "supplyKt": 251.0, "importsKt": 516.0, "stockVarKt": 264.0, "otherSharePct": 37.05179282868526},
    {"year": 2018, "tickLabel": "18", "foodKt": 162.0, "otherKt": 63.0, "stackKt": 225.0, "supplyKt": 226.0, "importsKt": 197.0, "stockVarKt": -29.0, "otherSharePct": 27.876106194690266},
    {"year": 2019, "tickLabel": "19", "foodKt": 171.0, "otherKt": 180.0, "stackKt": 351.0, "supplyKt": 352.0, "importsKt": 512.0, "stockVarKt": 160.0, "otherSharePct": 51.13636363636363},
    {"year": 2020, "tickLabel": "20", "foodKt": 178.0, "otherKt": 276.0, "stackKt": 454.0, "supplyKt": 455.0, "importsKt": 455.0, "stockVarKt": 0.0, "otherSharePct": 60.65934065934066},
    {"year": 2021, "tickLabel": "21", "foodKt": 195.0, "otherKt": 155.0, "stackKt": 350.0, "supplyKt": 349.0, "importsKt": 351.0, "stockVarKt": 1.0, "otherSharePct": 44.412607449856736},
    {"year": 2022, "tickLabel": "22", "foodKt": 201.0, "otherKt": 295.0, "stackKt": 496.0, "supplyKt": 496.0, "importsKt": 497.0, "stockVarKt": 1.0, "otherSharePct": 59.475806451612904},
    {"year": 2023, "tickLabel": "2023", "foodKt": 188.0, "otherKt": 228.0, "stackKt": 416.0, "supplyKt": 416.0, "importsKt": 416.0, "stockVarKt": 1.0, "otherSharePct": 54.80769230769231}
  ],
  "annotations": {
    "endLabels": [
      {
        "key": "other",
        "role": "other",
        "x": 2023.45,
        "y": 302.0,
        "align": "start",
        "valign": "middle",
        "lines": ["228 kt", "55 %"]
      },
      {
        "key": "food",
        "role": "food",
        "x": 2023.45,
        "y": 94.0,
        "align": "start",
        "valign": "middle",
        "lines": ["188 kt", "45 %"]
      }
    ],
    "legend": [
      {"key": "other", "role": "other", "x": 2010.6, "y": 470, "text": "autres usages non alimentaires", "weight": "bold"},
      {"key": "otherNote", "role": "other", "x": 2010.6, "y": 435, "text": "(écart importations − alimentation, non expliqué)", "weight": "normal"},
      {"key": "food", "role": "food", "x": 2010.6, "y": 395, "text": "alimentation humaine (disponibilité alimentaire)", "weight": "bold"}
    ]
  },
  "facts": {
    "year": 2023,
    "foodKt": 188.0,
    "otherKt": 228.0,
    "supplyKt": 416.0,
    "foodPct": 45.0,
    "otherPct": 55.0,
    "foodKgPerCapita": 37.5,
    "foodGramsPerDay": 103.0,
    "otherKt2013": 25.0,
    "otherKt2022": 295.0,
    "otherSharePctAvg2019_2023": 54.0,
    "foodCagr2010_2023Pct": 3.3,
    "yearsOtherAbove50": [2019, 2020, 2022, 2023]
  },
  "panelOriginal": {
    "inCanva": false,
    "heading": "Ce qu'il faut retenir",
    "kpi": "55 %",
    "kpiLabel": "du sucre disponible classé en « autres usages » (2023)",
    "points": [
      {"lead": "Dans l'assiette :", "text": "188 kt, soit 37,5 kg/hab./an ≈ 103 g par jour."},
      {"lead": "L'écart :", "text": "25 kt en 2013, 228 kt en 2023."},
      {"lead": "Hypothèses à vérifier :", "text": "réexportations informelles vers les voisins, usages industriels, stocks. Les données ne permettent pas de trancher."}
    ]
  }
};
