/* ATAY — données du graphique « the-cafe » (slide Canva 12) — FICHIER GÉNÉRÉ, ne pas éditer à la main.
   Script générateur : presentation_web/tools/data/build_the-cafe.py        Date : 2026-11-27
   Sources :
     data_prep/the_cafe_annuel.csv                    annee, the_t, cafe_t, cafe_grains_t, cafe_soluble_t, ratio_the_sur_cafe_t_calc (UN Comtrade)
     data_prep/resultats_complements.json             the_cafe (ratios, fao_2023) ; recalculé depuis comparaison_internationale_2023.csv (thé)
                                                      et data_brut/fao_fbs_extrait_cafe.csv (café : « Food supply quantity (kg/capita/yr) », 2023)
     src/04_graphiques.py  g_the_cafe                 figure d'origine f17 ; src/05_presentation.py : encadré d'origine ; titre : ppt/slides/slide12.xml
   Unités : imports = tonnes par an ; panneau droit = kg par habitant et par an (FAOSTAT FBS 2023) ; ratio = tonnes de thé par tonne de café.
   Les chaînes `lines`/`label` sont les étiquettes EXACTES de la figure (U+202F milliers, U+2212 moins ; U+00A0 avant « × » : la figure a une espace
   ordinaire, rendue insécable ici pour éviter une coupure de ligne, rendu identique). */
(window.ATAY = window.ATAY || {}).data = window.ATAY.data || {};  window.ATAY.data['the-cafe'] = {
  "meta": {
    "id": "the-cafe",
    "canva": 12,
    "title": "Le monde boit du café, la Mauritanie du thé : 13 t de thé importées pour 1 t de café",
    "steps": 1,
    "states": [
      {"step": 0, "canva": 12, "panels": ["imports"]},
      {
        "step": 1,
        "canva": null,
        "panels": ["imports", "fao"],
        "bonus": true,
        "note": "le panneau FAO est dans l'image du PPTX mais RECADRÉ hors de la slide Canva 12 : étape bonus, décision de l'auteur"
      }
    ],
    "provisionalYear": 2025,
    "provisionalNote": "2025* provisoire (publication récente, révisable)",
    "series": {
      "tea": {"name": "thé", "hs": "0902", "color": "tea"},
      "coffee": {"name": "café", "hs": "0901 + 210111 + 210112", "color": "coffee", "note": "café tous types confondus : grains (SH 0901) + soluble (SH 210111-210112)"}
    },
    "source": "UN Comtrade, déclarations de la Mauritanie (HS 0902 thé ; 0901 café en grains ; 210111-210112 café soluble), consulté le 22/11/2026 ; FAOSTAT FBS 2023 (café : 177 pays, thé : 175 pays ; estimations FAO). Calculs de l'auteur.",
    "colors": {"tea": "#086536", "coffee": "#5E5B52", "accent": "#B9782D", "text": "#5E5B52", "title": "#171717", "grid": "#DEDACB", "axis": "#A7A396", "white": "#FFFFFF"},
    "colorNotes": {"recommendation": "couleurs = celles de la figure f17 et de la charte ATAY (vert #086536, gris café #5E5B52, orange #B9782D)"},
    "canvaImage": {
      "canva": 12,
      "file": "tools/reference/charts/canva_slide12_chart_image16.png",
      "x": 548,
      "y": 254,
      "w": 846,
      "h": 744,
      "visibleX": 0.6158,
      "visibleY": 1.0,
      "rightPanelVisible": false,
      "note": "l'image fait 1664×901 px, affichée à l'échelle 0,8257 (hauteur 744 px) ; seule la partie gauche (61,6 % de la largeur) est visible : le panneau FAO commence à x = 1133 px de l'image, au-delà de la zone visible (1024 px)"
    },
    "style": {
      "scaleImageToScene": 0.8257,
      "pairBarWidthPx": 26,
      "fontPxCanva": {"tick": 26, "title": 27, "legend": 25, "ratio": 22, "note": 22, "value": 24},
      "fontPxWebMin": {"tick": 24, "annotation": 24, "strongLabel": 26}
    },
    "generatedBy": "presentation_web/tools/data/build_the-cafe.py"
  },
  "years": [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025],
  "imports": [
    {
      "year": 2015,
      "teaT": 11579.346,
      "cafeT": 485.554,
      "ratio": 23.8477,
      "ratioLabel": "×24",
      "teaLabel": "11\u202f579\u00a0t",
      "cafeLabel": "486\u00a0t",
      "ratioText": "23,85",
      "cafeGrainsT": 484.089,
      "cafeSolubleT": 1.465,
      "provisional": false
    },
    {
      "year": 2016,
      "teaT": 16164.46,
      "cafeT": 788.853,
      "ratio": 20.491093,
      "ratioLabel": "×20",
      "teaLabel": "16\u202f164\u00a0t",
      "cafeLabel": "789\u00a0t",
      "ratioText": "20,49",
      "cafeGrainsT": 781.659,
      "cafeSolubleT": 7.194,
      "provisional": false
    },
    {
      "year": 2017,
      "teaT": 17218.443,
      "cafeT": 843.618,
      "ratio": 20.410237,
      "ratioLabel": "×20",
      "teaLabel": "17\u202f218\u00a0t",
      "cafeLabel": "844\u00a0t",
      "ratioText": "20,41",
      "cafeGrainsT": 822.654,
      "cafeSolubleT": 20.964,
      "provisional": false
    },
    {
      "year": 2018,
      "teaT": 17452.688,
      "cafeT": 1205.3124,
      "ratio": 14.479805,
      "ratioLabel": "×14",
      "teaLabel": "17\u202f453\u00a0t",
      "cafeLabel": "1\u202f205\u00a0t",
      "ratioText": "14,48",
      "cafeGrainsT": 1085.4254,
      "cafeSolubleT": 119.887,
      "provisional": false
    },
    {
      "year": 2019,
      "teaT": 18579.591,
      "cafeT": 1013.644,
      "ratio": 18.329503,
      "ratioLabel": "×18",
      "teaLabel": "18\u202f580\u00a0t",
      "cafeLabel": "1\u202f014\u00a0t",
      "ratioText": "18,33",
      "cafeGrainsT": 984.316,
      "cafeSolubleT": 29.328,
      "provisional": false
    },
    {
      "year": 2020,
      "teaT": 15805.6285,
      "cafeT": 1037.346,
      "ratio": 15.236602,
      "ratioLabel": "×15",
      "teaLabel": "15\u202f806\u00a0t",
      "cafeLabel": "1\u202f037\u00a0t",
      "ratioText": "15,24",
      "cafeGrainsT": 1023.966,
      "cafeSolubleT": 13.38,
      "provisional": false
    },
    {
      "year": 2021,
      "teaT": 18659.337,
      "cafeT": 1617.9605,
      "ratio": 11.532628,
      "ratioLabel": "×12",
      "teaLabel": "18\u202f659\u00a0t",
      "cafeLabel": "1\u202f618\u00a0t",
      "ratioText": "11,53",
      "cafeGrainsT": 1597.1405,
      "cafeSolubleT": 20.82,
      "provisional": false
    },
    {
      "year": 2022,
      "teaT": 17424.0784,
      "cafeT": 777.686,
      "ratio": 22.40503,
      "ratioLabel": "×22",
      "teaLabel": "17\u202f424\u00a0t",
      "cafeLabel": "778\u00a0t",
      "ratioText": "22,41",
      "cafeGrainsT": 747.731,
      "cafeSolubleT": 29.955,
      "provisional": false
    },
    {
      "year": 2023,
      "teaT": 17327.1504,
      "cafeT": 934.0505,
      "ratio": 18.55055,
      "ratioLabel": "×19",
      "teaLabel": "17\u202f327\u00a0t",
      "cafeLabel": "934\u00a0t",
      "ratioText": "18,55",
      "cafeGrainsT": 819.3515,
      "cafeSolubleT": 114.699,
      "provisional": false
    },
    {
      "year": 2024,
      "teaT": 18338.8645,
      "cafeT": 1609.156,
      "ratio": 11.396573,
      "ratioLabel": "×11",
      "teaLabel": "18\u202f339\u00a0t",
      "cafeLabel": "1\u202f609\u00a0t",
      "ratioText": "11,40",
      "cafeGrainsT": 783.119,
      "cafeSolubleT": 826.037,
      "provisional": false
    },
    {
      "year": 2025,
      "teaT": 19624.79164,
      "cafeT": 1608.373437,
      "ratio": 12.201639,
      "ratioLabel": "×12",
      "teaLabel": "19\u202f625\u00a0t",
      "cafeLabel": "1\u202f608\u00a0t",
      "ratioText": "12,20",
      "cafeGrainsT": 393.096546,
      "cafeSolubleT": 1215.276891,
      "provisional": true
    }
  ],
  "panels": {
    "left": {
      "title": "Importations, 2015–2025",
      "yLabel": "milliers de tonnes importées",
      "axis": {
        "y": {"min": 0, "max": 26, "ticks": [0, 5, 10, 15, 20, 25], "tickLabels": ["0", "5", "10", "15", "20", "25"], "divisor": 1000, "grid": true},
        "x": {
          "min": 2014.4,
          "max": 2025.6,
          "tickLabels": {"2015": "2015", "2016": "", "2017": "2017", "2018": "", "2019": "2019", "2020": "", "2021": "2021", "2022": "", "2023": "2023", "2024": "", "2025": "2025*"},
          "tickLabelsAll": {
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
      "legend": [{"label": "thé", "color": "tea"}, {"label": "café", "color": "coffee"}],
      "note": "en orange : tonnes de thé pour 1 tonne de café"
    },
    "right": {
      "title": "Disponibilité (FAO), 2023",
      "yLabel": "kg par habitant et par an (2023)",
      "axis": {
        "y": {
          "min": 0,
          "max": 4.5,
          "ticks": [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5],
          "tickLabels": ["0,0", "0,5", "1,0", "1,5", "2,0", "2,5", "3,0", "3,5", "4,0", "4,5"],
          "grid": true
        }
      },
      "groups": [
        {
          "id": "mauritanie",
          "label": "Mauritanie",
          "labelLines": ["Mauritanie"],
          "teaKg": 3.3,
          "coffeeKg": 0.4,
          "teaLabel": "3,3",
          "coffeeLabel": "0,40",
          "callout": {"lines": ["8\u00a0× plus", "de thé"], "kind": "tea", "ratio": 8.25, "ratioJson": 8.2}
        },
        {
          "id": "mediane",
          "label": "Médiane mondiale",
          "labelLines": ["Médiane", "mondiale"],
          "teaKg": 0.41,
          "coffeeKg": 2.75,
          "teaLabel": "0,41",
          "coffeeLabel": "2,8",
          "callout": {"lines": ["7\u00a0× plus", "de café"], "kind": "coffee", "ratio": 6.707317, "ratioJson": 6.7}
        }
      ],
      "year": 2023,
      "countries": {"tea": 175, "coffee": 177},
      "coffeeFlagMauritania": "E",
      "coffeeRankMauritania": 147,
      "teaRankMauritania": 17
    }
  },
  "titleFacts": {
    "ratioMeans2023_2025": {"teaTMean": 18430.268847, "cafeTMean": 1383.859979, "ratio": 13.318016, "label": "13", "json": 13.0},
    "ratioMeans2015_2017": {"teaTMean": 14987.416333, "cafeTMean": 706.008333, "ratio": 21.228384, "label": "21", "json": 21.0},
    "note": "le « 13 » du titre est le rapport des MOYENNES 2023–2025 (18 430 t ÷ 1 384 t = 13,3), pas une étiquette de barre ; les étiquettes ×19, ×11, ×12 de 2023, 2024, 2025 sont les rapports annuels."
  },
  "crossCheckPerCapita2023": {
    "comtradeImportsKgPerCapita": {"tea": 3.449946, "coffee": 0.185975},
    "faoFoodSupplyKgPerCapita": {"tea": 3.3, "coffee": 0.4},
    "coffeeFaoOverComtrade": 2.150822,
    "note": "panneau gauche = tonnes importées (Comtrade, café en tonnes brutes) ; panneau droit = disponibilité alimentaire estimée par la FAO (flag E pour le café) : le café FAO (0,40 kg par habitant) vaut ≈ 2,2 × le café importé par habitant d'après Comtrade (0,19 kg en 2023) ; pour le thé l'écart est faible (3,45 contre 3,3 kg)."
  },
  "panelOriginal": {
    "inCanva": false,
    "heading": "Ce qu'il faut retenir",
    "kpi": "×\u00a013",
    "kpiLabel": "tonnes de thé pour 1 tonne de café importée (moy. 2023–2025)",
    "points": [
      {"lead": "Miroir du monde :", "text": "la médiane mondiale est de 2,75 kg de café pour 0,41 kg de thé ; ici, 3,3 kg de thé pour 0,4 kg de café."},
      {"lead": "Le café progresse :", "text": "+96 % de tonnes entre 2015–17 et 2023–25 (thé +23 %), porté par le soluble (76 % du café en 2025*)."},
      {"lead": "Mais :", "text": "0,7 M USD de café par an contre 22,2 M USD de thé."}
    ],
    "source": "UN Comtrade, déclarations de la Mauritanie (HS 0902 thé ; 0901 café en grains ; 210111-210112 café soluble), consulté le 22/11/2026 ; FAOSTAT FBS 2023 (café : 177 pays, thé : 175 pays ; estimations FAO). Calculs de l'auteur.",
    "subtitle": "À gauche : tonnes importées par an, 2015–2025 (2025* provisoire) ; à droite : kg disponibles par habitant en 2023, Mauritanie et médiane mondiale (FAO)"
  }
};
