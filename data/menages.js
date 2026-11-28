/* ATAY — données du graphique « menages » (slide extra, n° 16 de la version d'origine) — FICHIER GÉNÉRÉ, ne pas éditer à la main.
   Script générateur : presentation_web/tools/data/build_menages.py        Date : 2026-11-26
   Sources :
     data_prep/resultats.json                  menages.indices_base_2019 {detail, monde_mru, ipc} (valeurs TRACÉES, entiers), variations 2024→2025,
                                               correlation_*, part_cout_import_*, depense_sucre_*  ; bilan_fao_2023.sucre_kg_hab
     data_prep/prix_detail_sucre_annuel.csv    sucre_detail_mru_kg_mediane  (niveau brut, MRU/kg)
     data_prep/prix_mondiaux_annuels.csv       sucre_monde_mru_kg_calc      (niveau brut, MRU/kg)
     data_prep/macro.csv                       ipc_2010_100                 (niveau brut, base 2010 = 100)
     src/04_graphiques.py  g_menages           couleurs, épaisseurs, pointillés, décalages d'étiquettes, bornes d'axes (lus par ast / vérifiés dans le code)
     src/05_presentation.py (slide « Ménages »)  titre, sous-titre, source, encadré d'origine
   Figure d'origine : figures/f14_menages_prix.png / .svg   (texte des étiquettes recoupé avec le SVG).
   Unités : indice base 2019 = 100 (entiers) ; « raw » = niveau d'origine (MRU/kg ; IPC base 2010). */
(window.ATAY = window.ATAY || {}).data = window.ATAY.data || {};  window.ATAY.data['menages'] = {
  "meta": {
    "id": "menages",
    "canva": null,
    "originalDeckSlide": 16,
    "tier": "extra",
    "title": "Au marché, le kilo de sucre est passé de 25 à 40 MRU et n'a pas baissé avec le cours mondial",
    "subtitleOriginal": "Indices base 2019 = 100 : prix de détail du sucre (MRU/kg), prix mondial converti en MRU, indice des prix à la consommation, 2016–2025",
    "sourceOriginal": "PAM/WFP (via HDX), prix de détail du sucre, médiane de 6 marchés suivis sans interruption ; Banque mondiale (Pink Sheet, WDI : IPC) ; FAOSTAT (change). Indices calculés par l'auteur.",
    "unit": "indice, 2019 = 100",
    "baseYear": 2019,
    "years": [2016, 2025],
    "figure": {
      "file": "figures/f14_menages_prix",
      "generator": "src/04_graphiques.py::g_menages",
      "sizePx": [1848, 1001],
      "sizeIn": [8.4, 4.55],
      "dpi": 220
    },
    "definition": "Les trois séries sont rapportées à 2019 = 100 (indice = 100 × valeur / valeur 2019, arrondi à l'entier : c'est cet entier qui est tracé). Prix de détail = médiane de 6 marchés PAM suivis sans interruption ; cours mondial = sucre brut (Pink Sheet) × change MRU/USD ; inflation = IPC Banque mondiale.",
    "styleUnits": "widthPt = épaisseur de trait en points matplotlib (figure à 220 dpi : 1 pt = 3,06 px) ; dash = [trait, vide] en multiples de l'épaisseur de trait ; markerPt = diamètre du marqueur en points (cercle plein de la couleur de la courbe) ; labelDy en unités de l'axe y.",
    "generatedBy": "presentation_web/tools/data/build_menages.py"
  },
  "axis": {
    "x": {
      "min": 2015.6,
      "max": 2028.4,
      "ticks": [2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025],
      "tickLabels": ["2016", "", "2018", "", "2020", "", "2022", "", "2024", ""],
      "note": "la figure étire l'axe jusqu'à 2028,4 pour loger les étiquettes directes à droite ; 2025 n'a pas de graduation (provisoire=None)"
    },
    "y": {
      "min": 60,
      "max": 200,
      "ticks": [60, 80, 100, 120, 140, 160, 180, 200],
      "label": "indice, 2019 = 100",
      "grid": true
    }
  },
  "baseline": {"value": 100, "color": "#A7A396", "widthPt": 0.8, "note": "axhline : toutes les séries valent 100 en 2019 par construction"},
  "series": [
    {
      "id": "monde",
      "source": "monde_mru",
      "name": "Prix mondial du sucre (converti en MRU)",
      "order": 0,
      "color": "#5E5B52",
      "labelColor": "#5E5B52",
      "widthPt": 2,
      "dash": [4, 2],
      "markerPt": 4,
      "labelBold": false,
      "labelDy": -2,
      "labelLines": ["prix mondial du sucre", "(converti en MRU) : 144"],
      "labelText": "prix mondial du sucre (converti en MRU) : 144",
      "rawUnit": "MRU/kg",
      "rawSource": "prix_mondiaux_annuels.csv : sucre_monde_mru_kg_calc (moyenne annuelle du cours mensuel USD/kg × change annuel)",
      "values": [
        {"year": 2016, "index": 137, "raw": 14.02656193525736},
        {"year": 2017, "index": 123, "raw": 12.63990369084629},
        {"year": 2018, "index": 96, "raw": 9.8332271784175},
        {"year": 2019, "index": 100, "raw": 10.274294967699642},
        {"year": 2020, "index": 102, "raw": 10.529306411639178},
        {"year": 2021, "index": 137, "raw": 14.04870064512148},
        {"year": 2022, "index": 147, "raw": 15.063434780835832},
        {"year": 2023, "index": 183, "raw": 18.845522430700395},
        {"year": 2024, "index": 173, "raw": 17.76864293537624},
        {"year": 2025, "index": 144, "raw": 14.772105835368157}
      ],
      "last": {"year": 2025, "index": 144}
    },
    {
      "id": "ipc",
      "source": "ipc",
      "name": "Inflation (indice des prix à la consommation)",
      "order": 1,
      "color": "#AFC49A",
      "labelColor": "#6F8A55",
      "widthPt": 2.4,
      "dash": null,
      "markerPt": 4,
      "labelBold": false,
      "labelDy": -6,
      "labelLines": ["inflation (IPC) : 127"],
      "labelText": "inflation (IPC) : 127",
      "rawUnit": "indice (2010 = 100)",
      "rawSource": "macro.csv : ipc_2010_100 (WDI)",
      "values": [
        {"year": 2016, "index": 93, "raw": 125.232167135101},
        {"year": 2017, "index": 95, "raw": 128.055246473499},
        {"year": 2018, "index": 98, "raw": 131.983161831253},
        {"year": 2019, "index": 100, "raw": 135.018896797733},
        {"year": 2020, "index": 102, "raw": 138.240035711831},
        {"year": 2021, "index": 106, "raw": 143.16852086882},
        {"year": 2022, "index": 116, "raw": 156.80570371963},
        {"year": 2023, "index": 122, "raw": 164.572369168803},
        {"year": 2024, "index": 125, "raw": 168.672925866553},
        {"year": 2025, "index": 127, "raw": 171.283930911728}
      ],
      "last": {"year": 2025, "index": 127}
    },
    {
      "id": "detail",
      "source": "detail",
      "name": "Prix de détail du sucre (marchés PAM)",
      "order": 2,
      "color": "#B9782D",
      "labelColor": "#B9782D",
      "widthPt": 3.2,
      "dash": null,
      "markerPt": 6,
      "labelBold": true,
      "labelDy": 10,
      "labelLines": ["prix au détail du sucre", "(marchés PAM) : 160"],
      "labelText": "prix au détail du sucre (marchés PAM) : 160",
      "rawUnit": "MRU/kg",
      "rawSource": "prix_detail_sucre_annuel.csv : sucre_detail_mru_kg_mediane (médiane annuelle d'un panel fixe de 6 marchés)",
      "values": [
        {"year": 2016, "index": 111, "raw": 27.65},
        {"year": 2017, "index": 120, "raw": 30},
        {"year": 2018, "index": 100, "raw": 25},
        {"year": 2019, "index": 100, "raw": 25},
        {"year": 2020, "index": 100, "raw": 25},
        {"year": 2021, "index": 117, "raw": 29.165},
        {"year": 2022, "index": 160, "raw": 39.89},
        {"year": 2023, "index": 156, "raw": 38.89},
        {"year": 2024, "index": 160, "raw": 40},
        {"year": 2025, "index": 160, "raw": 40}
      ],
      "last": {"year": 2025, "index": 160}
    }
  ],
  "annotation": {
    "from": 2024,
    "to": 2025,
    "figureText": "2024 → 2025 : cours mondial -17 %, prix au marché 0 % (40 MRU/kg)",
    "text": "2024 → 2025 : cours mondial −17 %, prix au marché 0 % (40 MRU/kg)",
    "worldChangePct": -17,
    "retailChangePct": 0,
    "retailMruKg2025": 40,
    "color": "#B9782D",
    "bold": true,
    "pos": {"x": 2020.5, "y": 72, "anchor": "middle"}
  },
  "facts": {
    "retailMruKg2019": 25,
    "retailMruKg2024": 40,
    "retailMruKg2025": 40,
    "retailRisePct2019_2024": 60,
    "inflationRisePct2019_2024": 25,
    "worldRisePct2019_2024": 73,
    "correlationR": 0.88,
    "correlationLagMonths": 5,
    "correlationMonths": 119,
    "importCostSharePct2024": 64,
    "importCostSharePct2025": 53,
    "spendMruPerPersonYear": 1499,
    "sugarKgPerCapita2023": 37.5,
    "panelMarkets": ["Barkéol", "Mbagne", "Ndiago", "Ouadane", "Ould Yenge", "Twil"]
  },
  "panelOriginal": {
    "inCanva": false,
    "heading": "Ce qu'il faut retenir",
    "kpi": "+60 %",
    "kpiValue": 60,
    "kpiLabel": "prix du sucre au détail 2019→2024 (inflation : +25 %)",
    "points": [
      {"lead": "Transmission :", "text": "corrélation r = 0,88 avec le cours mondial décalé de 5 mois (119 mois) — à la hausse, pas à la baisse."},
      {"lead": "Marge :", "text": "le coût déclaré à l'import pèse 64 % du prix de détail en 2024, 53 % en 2025."},
      {"lead": "Budget :", "text": "≈ 1 499 MRU par personne et par an pour 37,5 kg (calcul)."}
    ]
  }
};
