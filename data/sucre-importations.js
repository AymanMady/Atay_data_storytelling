/* ATAY — données du graphique « sucre-importations » (slide Canva 14) — FICHIER GÉNÉRÉ, ne pas éditer à la main.
   Script générateur : presentation_web/tools/data/build_sucre-importations.py        Date : 2026-11-27
   Sources :
     data_prep/commerce_annuel.csv      produit == 'sucre' : annee, quantite_t, source_quantite, var_quantite_pct_calc, statut_annee, miroir_quantite_t
     data_prep/resultats.json           croissance_volumes, descriptif_volumes_2015_2025, variations_annuelles_quantite, annee_reference
     data_prep/journal_nettoyage.csv    « UN Comtrade sucre 2015 » (origine de l'estimation FAOSTAT)
     data_brut/comtrade/mrt_world_2015.json   sucre 2015 : netWgt 0, qtyUnitCode −1 (quantité non renseignée)
     src/02_preparer.py (l. 93–102) · src/04_graphiques.py (_courbe_importations, fc2) · ppt/slides/slide14.xml (titre)
   Unités : tonnes importées par an (valeurs brutes, 6 décimales max) ; varPct en % ; 2015 = estimation FAOSTAT ; 2025 provisoire.
   Les chaînes `text` sont les étiquettes EXACTES du Canva (U+202F milliers, U+00A0 avant t et %, U+2212 moins). */
(window.ATAY = window.ATAY || {}).data = window.ATAY.data || {};  window.ATAY.data['sucre-importations'] = {
  "meta": {
    "id": "sucre-importations",
    "canva": 14,
    "title": "Sucre : des importations en dents de scie, record de 509 000 tonnes en 2024",
    "steps": 1,
    "states": [{"step": 0, "canva": 14, "annotations": "tous sauf « max »"}, {"step": 1, "canva": 14, "annotations": "tous (= Canva 14)"}],
    "unit": "t",
    "unitLabel": "tonnes importées par an",
    "provisionalYear": 2025,
    "provisionalNote": "2025* provisoire (publication récente, révisable)",
    "series": {
      "sugar": {
        "name": "sucre",
        "hs": "1701",
        "color": "sugar",
        "note": "sucre de canne ou de betterave (SH 1701)",
        "source": "UN Comtrade, importations déclarées par la Mauritanie, consulté le 16/11/2026 ; 2015 : FAOSTAT (quantité non renseignée dans Comtrade)"
      }
    },
    "estimate2015": {
      "year": 2015,
      "tonnes": 393055.48,
      "label": "estimation FAOSTAT",
      "source": "FAOSTAT TCL (flags X)",
      "method": "FAOSTAT TCL « Import quantity » 2015, produits 162 (sucre brut) + 164 (sucre raffiné), somme = 393 055,48 t (src/02_preparer.py, l. 93–102 ; journal_nettoyage.csv, « UN Comtrade sucre 2015 »)",
      "why": "UN Comtrade 2015 : poids net = 0 et unité de quantité = −1 (non renseignée) → valeur manquante, pas un vrai zéro",
      "comtrade2015": {"netWgt": 0.0, "qtyUnitCode": -1, "valueUsd": 29290825.31},
      "mirrorTonnes2015": 393050.160027,
      "unitPriceNotComputed": "valeur Comtrade (29,3 M USD) et quantité FAOSTAT incohérentes (≈ 75 USD/t) : pas de prix unitaire 2015"
    },
    "axis": {
      "y": {
        "min": 0,
        "max": 600000,
        "step": 100000,
        "ticks": [0, 100000, 200000, 300000, 400000, 500000, 600000],
        "tickLabels": ["0", "100\u202f000", "200\u202f000", "300\u202f000", "400\u202f000", "500\u202f000", "600\u202f000"],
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
    "colors": {"sugar": "#6E963D", "accent": "#B9782D", "text": "#5E5B52", "sage": "#AFC49A", "grid": "#AFC49A", "white": "#FFFFFF"},
    "colorNotes": {"canvaGrayMeasured": "#6B6B63", "recommendation": "utiliser les jetons ATAY ci-dessus (text = #5E5B52) : même gris, meilleur contraste"},
    "style": {
      "lineWidth": 6,
      "dotDiameter": 19,
      "recordDotDiameter": 24,
      "ringDiameter": 18,
      "ringStroke": 3,
      "dash": [27, 10],
      "fontPx": {"tick": 24, "value": 27, "caption": 24},
      "labelOffsetPx": {"above1": -27, "below1": 24, "above2": [-51, -23], "below2": [23, 51]}
    },
    "canvaImage": [
      {
        "canva": 14,
        "file": "tools/reference/charts/canva_slide14_chart_image18.png",
        "x": 235,
        "y": 322,
        "w": 1439,
        "h": 593,
        "visibleX": 1.0,
        "visibleY": 1.0,
        "note": "les zones de texte blanc « Lorem ipsum… » et « 02 » au bas de la slide Canva 14 sont des restes du modèle : ne pas les reproduire"
      }
    ],
    "generatedBy": "presentation_web/tools/data/build_sucre-importations.py"
  },
  "years": [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025],
  "sugar": [
    {
      "year": 2015,
      "tonnes": 393055.48,
      "label": "393\u202f055\u00a0t",
      "varPct": 17.712692,
      "varLabel": null,
      "provisional": false,
      "estimated": true,
      "qtySource": "FAOSTAT",
      "varUsesEstimate": true,
      "mark": "ring-estimate"
    },
    {
      "year": 2016,
      "tonnes": 275240.47,
      "label": "275\u202f240\u00a0t",
      "varPct": -29.974143,
      "varLabel": "−30,0\u00a0%",
      "provisional": false,
      "estimated": false,
      "qtySource": "Comtrade",
      "varUsesEstimate": true,
      "mark": "dot"
    },
    {
      "year": 2017,
      "tonnes": 477171.198,
      "label": "477\u202f171\u00a0t",
      "varPct": 73.365202,
      "varLabel": "+73,4\u00a0%",
      "provisional": false,
      "estimated": false,
      "qtySource": "Comtrade",
      "varUsesEstimate": false,
      "mark": "dot"
    },
    {
      "year": 2018,
      "tonnes": 369474.292,
      "label": "369\u202f474\u00a0t",
      "varPct": -22.569867,
      "varLabel": "−22,6\u00a0%",
      "provisional": false,
      "estimated": false,
      "qtySource": "Comtrade",
      "varUsesEstimate": false,
      "mark": "dot"
    },
    {
      "year": 2019,
      "tonnes": 471928.72,
      "label": "471\u202f929\u00a0t",
      "varPct": 27.729785,
      "varLabel": "+27,7\u00a0%",
      "provisional": false,
      "estimated": false,
      "qtySource": "Comtrade",
      "varUsesEstimate": false,
      "mark": "dot"
    },
    {
      "year": 2020,
      "tonnes": 415327.572,
      "label": "415\u202f328\u00a0t",
      "varPct": -11.99358,
      "varLabel": "−12,0\u00a0%",
      "provisional": false,
      "estimated": false,
      "qtySource": "Comtrade",
      "varUsesEstimate": false,
      "mark": "dot"
    },
    {
      "year": 2021,
      "tonnes": 314994.91,
      "label": "314\u202f995\u00a0t",
      "varPct": -24.157477,
      "varLabel": "−24,2\u00a0%",
      "provisional": false,
      "estimated": false,
      "qtySource": "Comtrade",
      "varUsesEstimate": false,
      "mark": "dot"
    },
    {
      "year": 2022,
      "tonnes": 451890.65876,
      "label": "451\u202f891\u00a0t",
      "varPct": 43.45967,
      "varLabel": "+43,5\u00a0%",
      "provisional": false,
      "estimated": false,
      "qtySource": "Comtrade",
      "varUsesEstimate": false,
      "mark": "dot"
    },
    {
      "year": 2023,
      "tonnes": 379376.503479,
      "label": "379\u202f377\u00a0t",
      "varPct": -16.046837,
      "varLabel": "−16,0\u00a0%",
      "provisional": false,
      "estimated": false,
      "qtySource": "Comtrade",
      "varUsesEstimate": false,
      "mark": "dot"
    },
    {
      "year": 2024,
      "tonnes": 508801.702,
      "label": "508\u202f802\u00a0t",
      "varPct": 34.115238,
      "varLabel": "+34,1\u00a0%",
      "provisional": false,
      "estimated": false,
      "qtySource": "Comtrade",
      "varUsesEstimate": false,
      "mark": "dot-record"
    },
    {
      "year": 2025,
      "tonnes": 454498.454016,
      "label": "454\u202f498\u00a0t",
      "varPct": -10.672772,
      "varLabel": "−10,7\u00a0%",
      "provisional": true,
      "estimated": false,
      "qtySource": "Comtrade",
      "varUsesEstimate": false,
      "mark": "ring-provisional"
    }
  ],
  "segments": [
    {"from": 2015, "to": 2016, "style": "estimate", "color": "sage", "dash": [27, 10]},
    {"from": 2016, "to": 2024, "style": "solid", "color": "sugar"},
    {"from": 2024, "to": 2025, "style": "provisional", "color": "sugar", "dash": [27, 10]}
  ],
  "annotations": [
    {
      "id": "estimate-2015",
      "year": 2015,
      "step": 0,
      "kind": "estimate",
      "placement": "above",
      "lines": [
        {"text": "393\u202f055\u00a0t", "role": "value", "weight": "bold", "color": "text"},
        {"text": "estimation FAOSTAT", "role": "caption", "weight": "regular", "color": "text"}
      ]
    },
    {
      "id": "min",
      "year": 2016,
      "step": 0,
      "kind": "extreme",
      "placement": "below",
      "lines": [{"text": "275\u202f240\u00a0t", "role": "value", "weight": "bold", "color": "sugar"}, {"text": "minimum", "role": "caption", "weight": "regular", "color": "text"}]
    },
    {
      "id": "var-2017",
      "year": 2017,
      "step": 0,
      "kind": "variation",
      "placement": "above",
      "lines": [{"text": "+73\u00a0%", "role": "value", "weight": "bold", "color": "sugar"}]
    },
    {
      "id": "var-2018",
      "year": 2018,
      "step": 0,
      "kind": "variation",
      "placement": "below",
      "lines": [{"text": "−23\u00a0%", "role": "value", "weight": "bold", "color": "sugar"}]
    },
    {
      "id": "var-2021",
      "year": 2021,
      "step": 0,
      "kind": "variation",
      "placement": "below",
      "lines": [{"text": "−24\u00a0%", "role": "value", "weight": "bold", "color": "sugar"}]
    },
    {
      "id": "var-2022",
      "year": 2022,
      "step": 0,
      "kind": "variation",
      "placement": "above",
      "lines": [{"text": "+44\u00a0%", "role": "value", "weight": "bold", "color": "sugar", "exactText": "+43\u00a0%"}]
    },
    {
      "id": "max",
      "year": 2024,
      "step": 1,
      "kind": "extreme",
      "placement": "above",
      "lines": [
        {"text": "508\u202f802\u00a0t", "role": "value", "weight": "bold", "color": "accent"},
        {"text": "maximum", "role": "caption", "weight": "regular", "color": "text"}
      ]
    },
    {
      "id": "last",
      "year": 2025,
      "step": 0,
      "kind": "value",
      "placement": "below",
      "lines": [{"text": "454\u202f498\u00a0t", "role": "value", "weight": "bold", "color": "sugar"}]
    }
  ],
  "facts": {
    "min": {"year": 2016, "tonnes": 275240.47},
    "max": {"year": 2024, "tonnes": 508801.702, "roundedThousandTonnes": 509000},
    "last": {"year": 2025, "tonnes": 454498.454016, "provisional": true},
    "labelledVariations": [2017, 2018, 2021, 2022],
    "doubleRounding": {
      "year": 2022,
      "exactPct": 43.45967,
      "oneDecimalPct": 43.5,
      "canvaLabel": "+44\u00a0%",
      "exactLabel": "+43\u00a0%",
      "note": "le Canva affiche +44 % (43,46 → 43,5 → 44) ; arrondi exact : +43 %. Les 3 autres étiquettes de variation sont identiques dans les deux arrondis. Au survol, afficher « +43,5 % » (1 décimale) reste cohérent avec +44 %."
    },
    "varPctNote": "varPct = variation annuelle des tonnes (var_quantite_pct_calc). 2015 (+17,7 % vs 2014) et 2016 (−30,0 % vs l'estimation 2015) dépendent de l'estimation FAOSTAT : NON affichées sur le Canva (le −30 % de resultats.json n'est pas sur le graphique)."
  },
  "originalFigure": {
    "inCanva": false,
    "title": "Les importations de sucre oscillent fortement, de 275 000 à 509 000 t par an",
    "subtitle": [
      "Sucre de canne ou de betterave (SH 1701), milliers de tonnes importées par an, 2015–2025 ; bandes vertes : moyennes sur 3 ans.",
      "Tendance de fond modeste (+17 % entre les moyennes) : les à-coups reflètent cargaisons et stocks."
    ],
    "source": [
      "Source : UN Comtrade, importations déclarées par la Mauritanie, consulté le 16/11/2026 ; 2015 : FAOSTAT (quantité non renseignée dans Comtrade).",
      "* 2025 provisoire (pointillé). Calculs et graphique : B. Mady."
    ],
    "yLabel": "milliers de tonnes importées",
    "pointLabelsKt": ["393 (FAOSTAT)", "275", "477", "369", "472", "415", "315", "452", "379", "509", "454"],
    "threeYearMeans": [
      {"from": 2015, "to": 2017, "tonnes": 381822.382667, "label": "moyenne 2015–17", "valueLabel": "382"},
      {"from": 2023, "to": 2025, "tonnes": 447558.886498, "label": "moyenne 2023–25", "valueLabel": "448"}
    ],
    "threeYearGrowthPct": 17.2,
    "extremeLabels": {"min": "minimum", "max": "maximum"}
  }
};
