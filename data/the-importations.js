/* ATAY — données du graphique « the-importations » (slides Canva 10 et 11) — FICHIER GÉNÉRÉ, ne pas éditer à la main.
   Script générateur : presentation_web/tools/data/build_the-importations.py        Date : 2026-11-27
   Sources :
     data_prep/commerce_annuel.csv      produit == 'the' : annee, quantite_t, var_quantite_pct_calc, statut_annee (UN Comtrade, SH 0902)
     data_prep/the_cafe_annuel.csv      annee, cafe_t, cafe_grains_t, cafe_soluble_t (UN Comtrade, SH 0901 + 210111/210112)
     data_prep/resultats.json           croissance_volumes, descriptif_volumes_2015_2025, variations_annuelles_quantite (recoupements)
     src/04_graphiques.py               _courbe_importations / g_courbes_importations (figure d'origine fc1) ; titre : ppt/slides/slide10.xml
   Unités : tonnes importées par an (valeurs brutes, 6 décimales max) ; varPct en % ; 2025 provisoire.
   Les chaînes `text` sont les étiquettes EXACTES du Canva (U+202F milliers, U+00A0 avant t et %, U+2212 moins). */
(window.ATAY = window.ATAY || {}).data = window.ATAY.data || {};  window.ATAY.data['the-importations'] = {
  "meta": {
    "id": "the-importations",
    "canva": [10, 11],
    "title": "Thé : un bond en 2016, puis une hausse lente jusqu'au record provisoire de 2025",
    "steps": 1,
    "states": [{"step": 0, "canva": 10, "series": ["tea"]}, {"step": 1, "canva": 11, "series": ["tea", "coffee"]}],
    "unit": "t",
    "unitLabel": "tonnes importées par an",
    "provisionalYear": 2025,
    "provisionalNote": "2025* provisoire (publication récente, révisable)",
    "series": {
      "tea": {"name": "thé", "hs": "0902", "color": "tea", "source": "UN Comtrade, importations déclarées par la Mauritanie (SH 0902), consulté le 16/11/2026"},
      "coffee": {
        "name": "café",
        "hs": "0901 + 210111 + 210112",
        "color": "coffee",
        "note": "café tous types confondus : grains (SH 0901) + soluble (SH 210111-210112)",
        "source": "UN Comtrade, importations déclarées par la Mauritanie (SH 0901, 210111-210112), consulté le 22/11/2026"
      }
    },
    "axis": {
      "y": {
        "min": 0,
        "max": 24000,
        "step": 4000,
        "ticks": [0, 4000, 8000, 12000, 16000, 20000, 24000],
        "tickLabels": ["0", "4\u202f000", "8\u202f000", "12\u202f000", "16\u202f000", "20\u202f000", "24\u202f000"],
        "grid": true,
        "title": null
      },
      "x": {
        "kind": "points centrés dans 11 bandes égales",
        "tickLabels": {
          "2015": "2015",
          "2016": "2016",
          "2017": "2017",
          "2018": "2018",
          "2019": "2019",
          "2020": "2020",
          "2021": "2021",
          "2022": "2022",
          "2023": "2023",
          "2024": "2024",
          "2025": "2025*"
        }
      }
    },
    "colors": {"tea": "#086536", "coffee": "#5E5B52", "accent": "#B9782D", "text": "#5E5B52", "grid": "#AFC49A", "white": "#FFFFFF"},
    "colorNotes": {"canvaGrayMeasured": "#6B6B63", "recommendation": "utiliser les jetons ATAY ci-dessus (text et coffee = #5E5B52) : même gris, meilleur contraste"},
    "style": {
      "lineWidth": 6,
      "dotDiameter": 19,
      "ringDiameterTea2025": 26,
      "ringStroke": 3,
      "dash": [24, 15],
      "fontPx": {"tick": 24, "value": 27, "caption": 24},
      "labelOffsetPx": {"above1": -28, "below1": 25, "above2": [-54, -27], "below2": [25, 55]}
    },
    "canvaImage": [
      {"canva": 10, "file": "tools/reference/charts/canva_slide10_chart_image14.png", "x": 222, "y": 307, "w": 1548, "h": 638, "visibleX": 1.0, "visibleY": 1.0},
      {
        "canva": 11,
        "file": "tools/reference/charts/canva_slide11_chart_image15.png",
        "x": 222,
        "y": 292,
        "w": 1661,
        "h": 624,
        "visibleX": 1.0,
        "visibleY": 0.911,
        "note": "image rognée en bas (visibleY ≈ 0,91) : les années 2015…2025* n'apparaissent pas sur le Canva 11 ; à afficher quand même",
        "differencesFromCanva10": [
          "image basse résolution (851×351 px, agrandie ×1,95)",
          "graduations à l'anglaise « 24,000 » (séparateur français attendu : « 24 000 »)",
          "étiquettes du thé en gris normal (pas en vert gras) ; « 19 625 t » et « record* » en gris clair sur la feuille",
          "thé 2025 : disque plein et trait continu (pas d'anneau orange ni de pointillé : le statut provisoire a disparu)",
          "années 2015…2025* rognées ; grille x 362→1848 et y 332,0→901,5 (Canva 10 : x 354→1741, y 344,5→874,5)"
        ]
      }
    ],
    "generatedBy": "presentation_web/tools/data/build_the-importations.py"
  },
  "years": [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025],
  "tea": [
    {"year": 2015, "tonnes": 11579.346, "label": "11\u202f579\u00a0t", "varPct": -25.414514, "varLabel": null, "provisional": false, "mark": "dot"},
    {"year": 2016, "tonnes": 16164.46, "label": "16\u202f164\u00a0t", "varPct": 39.597349, "varLabel": "+39,6\u00a0%", "provisional": false, "mark": "dot"},
    {"year": 2017, "tonnes": 17218.443, "label": "17\u202f218\u00a0t", "varPct": 6.520372, "varLabel": "+6,5\u00a0%", "provisional": false, "mark": "dot"},
    {"year": 2018, "tonnes": 17452.688, "label": "17\u202f453\u00a0t", "varPct": 1.360431, "varLabel": "+1,4\u00a0%", "provisional": false, "mark": "dot"},
    {"year": 2019, "tonnes": 18579.591, "label": "18\u202f580\u00a0t", "varPct": 6.456902, "varLabel": "+6,5\u00a0%", "provisional": false, "mark": "dot"},
    {"year": 2020, "tonnes": 15805.6285, "label": "15\u202f806\u00a0t", "varPct": -14.930159, "varLabel": "−14,9\u00a0%", "provisional": false, "mark": "dot"},
    {"year": 2021, "tonnes": 18659.337, "label": "18\u202f659\u00a0t", "varPct": 18.055014, "varLabel": "+18,1\u00a0%", "provisional": false, "mark": "dot"},
    {"year": 2022, "tonnes": 17424.0784, "label": "17\u202f424\u00a0t", "varPct": -6.620056, "varLabel": "−6,6\u00a0%", "provisional": false, "mark": "dot"},
    {"year": 2023, "tonnes": 17327.1504, "label": "17\u202f327\u00a0t", "varPct": -0.556288, "varLabel": "−0,6\u00a0%", "provisional": false, "mark": "dot"},
    {"year": 2024, "tonnes": 18338.8645, "label": "18\u202f339\u00a0t", "varPct": 5.838895, "varLabel": "+5,8\u00a0%", "provisional": false, "mark": "dot"},
    {"year": 2025, "tonnes": 19624.79164, "label": "19\u202f625\u00a0t", "varPct": 7.012033, "varLabel": "+7,0\u00a0%", "provisional": true, "mark": "ring-provisional"}
  ],
  "coffee": [
    {"year": 2015, "tonnes": 485.554, "label": "486\u00a0t", "grainsT": 484.089, "solubleT": 1.465, "provisional": false, "mark": "dot"},
    {"year": 2016, "tonnes": 788.853, "label": "789\u00a0t", "grainsT": 781.659, "solubleT": 7.194, "provisional": false, "mark": "dot"},
    {"year": 2017, "tonnes": 843.618, "label": "844\u00a0t", "grainsT": 822.654, "solubleT": 20.964, "provisional": false, "mark": "dot"},
    {"year": 2018, "tonnes": 1205.3124, "label": "1\u202f205\u00a0t", "grainsT": 1085.4254, "solubleT": 119.887, "provisional": false, "mark": "dot"},
    {"year": 2019, "tonnes": 1013.644, "label": "1\u202f014\u00a0t", "grainsT": 984.316, "solubleT": 29.328, "provisional": false, "mark": "dot"},
    {"year": 2020, "tonnes": 1037.346, "label": "1\u202f037\u00a0t", "grainsT": 1023.966, "solubleT": 13.38, "provisional": false, "mark": "dot"},
    {"year": 2021, "tonnes": 1617.9605, "label": "1\u202f618\u00a0t", "grainsT": 1597.1405, "solubleT": 20.82, "provisional": false, "mark": "dot"},
    {"year": 2022, "tonnes": 777.686, "label": "778\u00a0t", "grainsT": 747.731, "solubleT": 29.955, "provisional": false, "mark": "dot"},
    {"year": 2023, "tonnes": 934.0505, "label": "934\u00a0t", "grainsT": 819.3515, "solubleT": 114.699, "provisional": false, "mark": "dot"},
    {"year": 2024, "tonnes": 1609.156, "label": "1\u202f609\u00a0t", "grainsT": 783.119, "solubleT": 826.037, "provisional": false, "mark": "dot"},
    {"year": 2025, "tonnes": 1608.373437, "label": "1\u202f608\u00a0t", "grainsT": 393.096546, "solubleT": 1215.276891, "provisional": true, "mark": "dot"}
  ],
  "annotations": [
    {
      "id": "min",
      "series": "tea",
      "year": 2015,
      "step": 0,
      "kind": "extreme",
      "placement": "below",
      "lines": [{"text": "11\u202f579\u00a0t", "role": "value", "weight": "bold", "color": "tea"}, {"text": "minimum", "role": "caption", "weight": "regular", "color": "text"}]
    },
    {
      "id": "var-2016",
      "series": "tea",
      "year": 2016,
      "step": 0,
      "kind": "variation",
      "placement": "above",
      "lines": [{"text": "+40\u00a0%", "role": "value", "weight": "bold", "color": "tea"}]
    },
    {
      "id": "var-2020",
      "series": "tea",
      "year": 2020,
      "step": 0,
      "kind": "variation",
      "placement": "below",
      "lines": [{"text": "−15\u00a0%", "role": "value", "weight": "bold", "color": "tea"}]
    },
    {
      "id": "var-2021",
      "series": "tea",
      "year": 2021,
      "step": 0,
      "kind": "variation",
      "placement": "above",
      "lines": [{"text": "+18\u00a0%", "role": "value", "weight": "bold", "color": "tea"}]
    },
    {
      "id": "record",
      "series": "tea",
      "year": 2025,
      "step": 0,
      "kind": "extreme",
      "placement": "above",
      "lines": [{"text": "19\u202f625\u00a0t", "role": "value", "weight": "bold", "color": "accent"}, {"text": "record*", "role": "caption", "weight": "regular", "color": "text"}]
    },
    {
      "id": "cafe-2015",
      "series": "coffee",
      "year": 2015,
      "step": 1,
      "kind": "value",
      "placement": "above",
      "lines": [{"text": "café : 486\u00a0t", "role": "caption", "weight": "regular", "color": "text"}]
    },
    {
      "id": "cafe-2025",
      "series": "coffee",
      "year": 2025,
      "step": 1,
      "kind": "value",
      "placement": "above",
      "lines": [{"text": "1\u202f608\u00a0t", "role": "caption", "weight": "regular", "color": "text"}]
    }
  ],
  "facts": {
    "min": {"year": 2015, "tonnes": 11579.346},
    "max": {"year": 2025, "tonnes": 19624.79164, "provisional": true},
    "maxBeforeProvisional": {"year": 2021, "tonnes": 18659.337},
    "largestRise": {"year": 2016, "pct": 39.597349},
    "largestFall": {"year": 2020, "pct": -14.930159},
    "varPctNote": "varPct = variation annuelle des tonnes (var_quantite_pct_calc) ; pour 2015 elle est calculée par rapport à 2014 (hors période affichée) et n'est pas montrée sur le Canva. Seules 2016, 2020 et 2021 sont étiquetées sur le Canva."
  },
  "originalFigure": {
    "inCanva": false,
    "title": "Les importations de thé ont progressé de 23 % en dix ans, jusqu'à un record en 2025*",
    "subtitle": [
      "Thé (SH 0902), milliers de tonnes importées par an, 2015–2025 ; bandes vertes : moyennes sur 3 ans.",
      "Sur la même période, la population a augmenté de 26 % : par habitant, le niveau est stable."
    ],
    "source": ["Source : UN Comtrade, importations déclarées par la Mauritanie, consulté le 16/11/2026.", "* 2025 provisoire (pointillé). Calculs et graphique : B. Mady."],
    "yLabel": "milliers de tonnes importées",
    "pointLabelsKt": ["11,6", "16,2", "17,2", "17,5", "18,6", "15,8", "18,7", "17,4", "17,3", "18,3", "19,6"],
    "threeYearMeans": [
      {"from": 2015, "to": 2017, "tonnes": 14987.416333, "label": "moyenne 2015–17", "valueLabel": "15,0"},
      {"from": 2023, "to": 2025, "tonnes": 18430.268847, "label": "moyenne 2023–25", "valueLabel": "18,4"}
    ],
    "threeYearGrowthPct": 23.0,
    "extremeLabels": {"min": "minimum", "max": "maximum (provisoire)"}
  }
};
