/* ATAY — données de la slide « concentration » (slide « extra » n° 10 de la version d'origine, sans équivalent Canva) : Après une diversification, le sucre redevient brésilien à 92 % en 2024
   Figure d'origine : figures/f09_fournisseurs_sucre.png (fonction g_composition_sucre() de src/04_graphiques.py).
   Généré par tools/data/build_concentration.py le 2026-11-27 — NE PAS MODIFIER À LA MAIN (relancer le script).
   Sources et colonnes :
     - data_prep/fournisseurs_par_pays.csv (produit == 'sucre', 2016–2025) : pays, iso3, quantite_t, part_quantite_pct_calc
       (parts en TONNES ; 2015 absent : quantités par partenaire non renseignées)
     - data_prep/resultats.json : fournisseurs.sucre.hhi_par_an, fournisseurs.sucre.cumul_quantite_2016_2025_parts_pct,
       bresil_part_quantite_sucre (recoupements et chiffres de l'encadré d'origine)
     - src/04_graphiques.py::g_composition_sucre : regroupement, couleurs, étiquettes, légende — lus dans la figure elle-même
   Lecture : rows[] = une barre par année 2016–2025 ; brazil_pct / guatemala_pct / algeria_pct / others_pct = parts en % (somme 100, valeurs
   brutes à tracer, empilées dans cet ordre du bas vers le haut) ; brazil_label = étiquette blanche de la figure ; accent = année peinte en
   orange (2019 et 2024) ; hhi = indice de concentration (resultats.json), hhi_exact = recalcul à 4 décimales ; leader et others_top = détail
   pour les info-bulles (« autres pays » = tous les partenaires hors Brésil, Guatemala, Algérie). meta.axes / figure.axesPt / labels.legend =
   cadre, graduations et légende de la figure (pt, viewBox 0 0 604.8 327.6, y vers le bas). original = textes de la slide d'origine.
   Spécification complète : tools/reference/chart_specs/concentration.md */
(window.ATAY = window.ATAY || {}).data = window.ATAY.data || {};  window.ATAY.data['concentration'] = {
  "meta": {
    "id": "concentration",
    "canva": null,
    "tier": "extra",
    "originalSlide": 10,
    "figure": "f09_fournisseurs_sucre",
    "title": "Après une diversification, le sucre redevient brésilien à 92\u00a0% en 2024",
    "unit": "part des tonnes de sucre importées, en % (somme = 100 % chaque année)",
    "years": [2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025],
    "provisionalYear": 2025,
    "orangeYears": [2019, 2024],
    "orangeRule": "part du Brésil la plus basse (2019) et la plus haute (2024) de 2016–2025 : rectangle orange dessiné par-dessus le segment olive, étiquette blanche",
    "axes": {
      "x": {"domain": [2015.5, 2025.5], "tickLabels": [{"year": 2016, "text": "2016"}, {"year": 2018, "text": "2018"}, {"year": 2020, "text": "2020"}, {"year": 2022, "text": "2022"}, {"year": 2024, "text": "2024"}, {"year": 2025, "text": "2025*"}], "barWidth": 0.72, "rule": "une année sur deux à partir de 2016, plus l'année provisoire suivie de « * » (label_annee de la figure)"},
      "y": {"domain": [0.0, 100.0], "ticks": [0, 20, 40, 60, 80, 100], "label": "part des tonnes importées (%)", "labelRotation": 90, "grid": false}
    },
    "series": [
      {"id": "brazil", "field": "brazil_pct", "label": "Brésil", "color": "#6E963D", "stack_order": 0, "contour": "#F4F2E8 0,8 pt"},
      {"id": "guatemala", "field": "guatemala_pct", "label": "Guatemala", "color": "#AFC49A", "stack_order": 1, "contour": "#F4F2E8 0,8 pt"},
      {"id": "algeria", "field": "algeria_pct", "label": "Algérie", "color": "#CDBF98", "stack_order": 2, "contour": "#F4F2E8 0,8 pt"},
      {"id": "others", "field": "others_pct", "label": "autres pays", "color": "#DEDACB", "stack_order": 3, "contour": "#F4F2E8 0,8 pt"}
    ],
    "colors": {
      "brazil": "#6E963D",
      "guatemala": "#AFC49A",
      "algeria": "#CDBF98",
      "others": "#DEDACB",
      "accent": "#B9782D",
      "segmentOutline": "#F4F2E8",
      "segmentOutlinePt": 0.8,
      "barLabel": "#FFFFFF",
      "axis": "#A7A396",
      "text": "#5E5B52",
      "legendBrazil": "#171717"
    },
    "alt": "Barres empilées à 100\u00a0% : part de chaque pays d'origine dans les tonnes de sucre importées par la Mauritanie, de 2016 à 2025 (2025 provisoire). Part du Brésil : 85\u00a0% en 2016, 20\u00a0% en 2019 (point bas, en orange), 92\u00a0% en 2024 (point haut, en orange), 83\u00a0% en 2025. Indice de concentration HHI : 0,21 en 2019, 0,85 en 2024.",
    "original": {
      "subtitle": "Répartition des tonnes de sucre importées par pays d'origine, 2016–2025 (%) ; en orange : part du Brésil au plus bas (2019) et au plus haut (2024)",
      "source": "UN Comtrade, déclarations de la Mauritanie (HS 0902, 1701), consulté le 16/11/2026 ; parts en tonnes (comparables sur toute la période). HHI calculé par l'auteur.",
      "kpi": {"value": "0,85", "label": "indice de concentration HHI en 2024 (1 = un seul fournisseur)"},
      "bullets": [{"title": "Méthode :", "text": "HHI = somme des carrés des parts ; au-delà de 0,25, un marché est très concentré."}, {"title": "Évolution :", "text": "0,74 en 2016, 0,21 en 2019 (Brésil, Guatemala, Algérie, Thaïlande…), 0,85 en 2024."}, {"title": "Algérie :", "text": "13\u00a0% des tonnes sur 2016–2025, presque absente en 2024–2025."}],
      "note": "Textes de la version d'origine (21 slides) ; cette slide n'existe pas dans le Canva : elle est reprise dans la version complète (tier extra)."
    },
    "sources": [
      {"file": "data_prep/fournisseurs_par_pays.csv", "filter": "produit == 'sucre', annee 2016–2025 (2015 : quantités par partenaire non renseignées)", "columns": ["pays", "iso3", "quantite_t", "part_quantite_pct_calc"]},
      {"file": "data_prep/resultats.json", "keys": ["fournisseurs.sucre.hhi_par_an", "fournisseurs.sucre.cumul_quantite_2016_2025_parts_pct", "bresil_part_quantite_sucre"]},
      {"file": "src/04_graphiques.py", "function": "g_composition_sucre", "what": "regroupement Brésil / Guatemala / Algérie / autres, couleurs, étiquettes, légende"},
      {"file": "src/05_presentation.py", "what": "titre, sous-titre, source et encadré de la slide d'origine (n° 10)"}
    ],
    "generated": "2026-11-27",
    "script": "tools/data/build_concentration.py"
  },
  "figure": {
    "file": "figures/f09_fournisseurs_sucre.png",
    "dpi": 220,
    "sizePt": [604.8, 327.6],
    "sizePx": [1848, 1001],
    "space": "pt de la figure : origine en haut à gauche, y vers le bas ; = viewBox « 0 0 604.8 327.6 »",
    "axesPt": {
      "x": 43.437,
      "y": 25.314,
      "w": 558.363,
      "h": 282.493
    },
    "marginsFraction": {
      "left": 0.072,
      "top": 0.077,
      "right": 0.005,
      "bottom": 0.06
    },
    "scale": {
      "ptPerYear": 55.836,
      "ptPerPercent": 2.825,
      "formula": "x_pt = axesPt.x + (année \u2212 2015,5)·ptPerYear ; y_pt = axesPt.y + axesPt.h \u2212 pct·ptPerPercent ; largeur de barre = 0,72·ptPerYear"
    },
    "barWidthPt": 40.202,
    "tickFontPt": 11.5,
    "axisLabelFontPt": 12.0,
    "axisLabelBboxPt": [3.0, 84.906, 14.782, 248.215],
    "figureCode": {
      "file": "src/04_graphiques.py",
      "function": "g_composition_sucre",
      "sha256_12": "5e5141018f5b"
    },
    "driftCheck": {
      "pixelsDifferentFromPng": 0
    }
  },
  "rows": [
    {
      "year": 2016,
      "provisional": false,
      "brazil_pct": 85.42197664464095,
      "guatemala_pct": 0.0,
      "algeria_pct": 0.0,
      "others_pct": 14.578023355359042,
      "brazil_label": "85\u00a0%",
      "accent": false,
      "hhi": 0.74,
      "hhi_exact": 0.7408,
      "tonnes": {"brazil": 235115.85, "guatemala": 0.0, "algeria": 0.0, "others": 40124.62, "total": 275240.47},
      "partners": 9,
      "leader": {"country": "Brésil", "pct": 85.42197664464095},
      "others_top": [{"country": "France", "iso3": "FRA", "pct": 9.082966614611578, "tonnes": 25000.0}, {"country": "Viêt Nam", "iso3": "VNM", "pct": 5.3622746684017795, "tonnes": 14759.15}, {"country": "Maroc", "iso3": "MAR", "pct": 0.0651793684264527, "tonnes": 179.4}]
    },
    {
      "year": 2017,
      "provisional": false,
      "brazil_pct": 48.530087517981336,
      "guatemala_pct": 5.239209764710066,
      "algeria_pct": 24.467109601196007,
      "others_pct": 21.763593116112595,
      "brazil_label": "49\u00a0%",
      "accent": false,
      "hhi": 0.32,
      "hhi_exact": 0.3157,
      "tonnes": {"brazil": 231571.6, "guatemala": 25000.0, "algeria": 116750.0, "others": 103849.598, "total": 477171.198},
      "partners": 10,
      "leader": {"country": "Brésil", "pct": 48.530087517981336},
      "others_top": [{"country": "France", "iso3": "FRA", "pct": 11.978929206033094, "tonnes": 57160.0}, {"country": "Ukraine", "iso3": "UKR", "pct": 3.4578784447086433, "tonnes": 16500.0}, {"country": "Tunisie", "iso3": "TUN", "pct": 3.4578784447086433, "tonnes": 16500.0}]
    },
    {
      "year": 2018,
      "provisional": false,
      "brazil_pct": 42.82657912231686,
      "guatemala_pct": 4.262813500431581,
      "algeria_pct": 41.26947484616873,
      "others_pct": 11.641132531082839,
      "brazil_label": "43\u00a0%",
      "accent": false,
      "hhi": 0.36,
      "hhi_exact": 0.3637,
      "tonnes": {"brazil": 158233.2, "guatemala": 15750.0, "algeria": 152480.1, "others": 43010.992, "total": 369474.292},
      "partners": 11,
      "leader": {"country": "Brésil", "pct": 42.82657912231686},
      "others_top": [{"country": "France", "iso3": "FRA", "pct": 8.763803247236481, "tonnes": 32380.0}, {"country": "Eswatini", "iso3": "SWZ", "pct": 2.165238603393819, "tonnes": 8000.0}, {"country": "Belgique", "iso3": "BEL", "pct": 0.5408738965795217, "tonnes": 1998.39}]
    },
    {
      "year": 2019,
      "provisional": false,
      "brazil_pct": 20.27730586093595,
      "guatemala_pct": 29.55954873863155,
      "algeria_pct": 9.64128650614864,
      "others_pct": 40.52185889428387,
      "brazil_label": "20\u00a0%",
      "accent": true,
      "hhi": 0.21,
      "hhi_exact": 0.2077,
      "tonnes": {"brazil": 95694.43, "guatemala": 139500.0, "algeria": 45500.0, "others": 191234.29, "total": 471928.72},
      "partners": 10,
      "leader": {"country": "Guatemala", "pct": 29.55954873863155},
      "others_top": [{"country": "Thaïlande", "iso3": "THA", "pct": 24.79187958723936, "tonnes": 117000.0}, {"country": "Royaume-Uni", "iso3": "GBR", "pct": 6.376693921065029, "tonnes": 30093.45}, {"country": "Hongrie", "iso3": "HUN", "pct": 5.0855137614849975, "tonnes": 24000.0}]
    },
    {
      "year": 2020,
      "provisional": false,
      "brazil_pct": 43.96070531045793,
      "guatemala_pct": 12.977708111321828,
      "algeria_pct": 21.007514521573828,
      "others_pct": 22.05407205664641,
      "brazil_label": "44\u00a0%",
      "accent": false,
      "hhi": 0.27,
      "hhi_exact": 0.274,
      "tonnes": {"brazil": 182580.93, "guatemala": 53900.0, "algeria": 87250.0, "others": 91596.642, "total": 415327.572},
      "partners": 8,
      "leader": {"country": "Brésil", "pct": 43.96070531045793},
      "others_top": [{"country": "Émirats arabes unis", "iso3": "ARE", "pct": 11.557142659433167, "tonnes": 48000.0}, {"country": "Nicaragua", "iso3": "NIC", "pct": 7.44231832506415, "tonnes": 30910.0}, {"country": "France", "iso3": "FRA", "pct": 3.031015239219418, "tonnes": 12588.642}]
    },
    {
      "year": 2021,
      "provisional": false,
      "brazil_pct": 47.56616543422876,
      "guatemala_pct": 20.159055903474755,
      "algeria_pct": 21.270184969020608,
      "others_pct": 11.004593693275867,
      "brazil_label": "48\u00a0%",
      "accent": false,
      "hhi": 0.32,
      "hhi_exact": 0.32,
      "tonnes": {"brazil": 149831.0, "guatemala": 63500.0, "algeria": 67000.0, "others": 34663.91, "total": 314994.91},
      "partners": 9,
      "leader": {"country": "Brésil", "pct": 47.56616543422876},
      "others_top": [{"country": "Émirats arabes unis", "iso3": "ARE", "pct": 8.535915707336349, "tonnes": 26887.7}, {"country": "Turquie", "iso3": "TUR", "pct": 2.3809908547411127, "tonnes": 7500.0}, {"country": "Sénégal", "iso3": "SEN", "pct": 0.047619817094822256, "tonnes": 150.0}]
    },
    {
      "year": 2022,
      "provisional": false,
      "brazil_pct": 64.18977564084932,
      "guatemala_pct": 28.51999648624027,
      "algeria_pct": 7.2382111393392865,
      "others_pct": 0.05201673357112704,
      "brazil_label": "64\u00a0%",
      "accent": false,
      "hhi": 0.5,
      "hhi_exact": 0.4986,
      "tonnes": {"brazil": 290067.6, "guatemala": 128879.2, "algeria": 32708.8, "others": 235.059, "total": 451890.659},
      "partners": 8,
      "leader": {"country": "Brésil", "pct": 64.18977564084932},
      "others_top": [{"country": "Maroc", "iso3": "MAR", "pct": 0.022028116330872753, "tonnes": 99.543}, {"country": "Sénégal", "iso3": "SEN", "pct": 0.018588567471276844, "tonnes": 84.0}, {"country": "France", "iso3": "FRA", "pct": 0.010383573789455248, "tonnes": 46.9224}]
    },
    {
      "year": 2023,
      "provisional": false,
      "brazil_pct": 65.74625937892506,
      "guatemala_pct": 7.644121271101668,
      "algeria_pct": 8.352283209272073,
      "others_pct": 18.2573361407012,
      "brazil_label": "66\u00a0%",
      "accent": false,
      "hhi": 0.47,
      "hhi_exact": 0.4737,
      "tonnes": {"brazil": 249425.86, "guatemala": 29000.0, "algeria": 31686.6, "others": 69264.043, "total": 379376.503},
      "partners": 11,
      "leader": {"country": "Brésil", "pct": 65.74625937892506},
      "others_top": [{"country": "Inde", "iso3": "IND", "pct": 16.914264001737788, "tonnes": 64168.743359}, {"country": "Singapour", "iso3": "SGP", "pct": 0.42116973121622053, "tonnes": 1597.819}, {"country": "Jordanie", "iso3": "JOR", "pct": 0.3964926626203838, "tonnes": 1504.2}]
    },
    {
      "year": 2024,
      "provisional": false,
      "brazil_pct": 92.23219933332692,
      "guatemala_pct": 1.572321784411012,
      "algeria_pct": 0.8203924993945874,
      "others_pct": 5.375086382867485,
      "brazil_label": "92\u00a0%",
      "accent": true,
      "hhi": 0.85,
      "hhi_exact": 0.8524,
      "tonnes": {"brazil": 469279.0, "guatemala": 8000.0, "algeria": 4174.171, "others": 27348.531, "total": 508801.702},
      "partners": 10,
      "leader": {"country": "Brésil", "pct": 92.23219933332692},
      "others_top": [{"country": "France", "iso3": "FRA", "pct": 3.0504732863491877, "tonnes": 15520.86}, {"country": "Pologne", "iso3": "POL", "pct": 2.2317338867706855, "tonnes": 11355.1}, {"country": "Belgique", "iso3": "BEL", "pct": 0.05377340502685662, "tonnes": 273.6}]
    },
    {
      "year": 2025,
      "provisional": true,
      "brazil_pct": 83.21107600218289,
      "guatemala_pct": 10.473082928973904,
      "algeria_pct": 0.31747742753580493,
      "others_pct": 5.998363641307406,
      "brazil_label": "83\u00a0%",
      "accent": false,
      "hhi": 0.71,
      "hhi_exact": 0.7055,
      "tonnes": {"brazil": 378193.054, "guatemala": 47600.0, "algeria": 1442.93, "others": 27262.47, "total": 454498.454},
      "partners": 10,
      "leader": {"country": "Brésil", "pct": 83.21107600218289},
      "others_top": [{"country": "Maroc", "iso3": "MAR", "pct": 4.191144952789965, "tonnes": 19048.689016}, {"country": "Pologne", "iso3": "POL", "pct": 1.780751051732968, "tonnes": 8093.486}, {"country": "Sénégal", "iso3": "SEN", "pct": 0.02363924432539824, "tonnes": 107.44}]
    }
  ],
  "labels": {
    "barLabels": [
      {"year": 2016, "text": "85\u00a0%", "x": 2016.0, "y": 42.711, "yRule": "moitié du segment Brésil (valeur / 2)", "color": "#FFFFFF", "fontPt": 10.5, "weight": "bold", "anchor": "middle", "bboxPt": [59.409, 182.225, 83.3, 192.079]},
      {"year": 2017, "text": "49\u00a0%", "x": 2017.0, "y": 24.265, "yRule": "moitié du segment Brésil (valeur / 2)", "color": "#FFFFFF", "fontPt": 10.5, "weight": "bold", "anchor": "middle", "bboxPt": [115.246, 234.333, 139.137, 244.187]},
      {"year": 2018, "text": "43\u00a0%", "x": 2018.0, "y": 21.413, "yRule": "moitié du segment Brésil (valeur / 2)", "color": "#FFFFFF", "fontPt": 10.5, "weight": "bold", "anchor": "middle", "bboxPt": [171.082, 242.389, 194.973, 252.243]},
      {"year": 2019, "text": "20\u00a0%", "x": 2019.0, "y": 10.139, "yRule": "moitié du segment Brésil (valeur / 2)", "color": "#FFFFFF", "fontPt": 10.5, "weight": "bold", "anchor": "middle", "bboxPt": [226.918, 274.239, 250.809, 284.093]},
      {"year": 2020, "text": "44\u00a0%", "x": 2020.0, "y": 21.98, "yRule": "moitié du segment Brésil (valeur / 2)", "color": "#FFFFFF", "fontPt": 10.5, "weight": "bold", "anchor": "middle", "bboxPt": [282.755, 240.787, 306.645, 250.641]},
      {"year": 2021, "text": "48\u00a0%", "x": 2021.0, "y": 23.783, "yRule": "moitié du segment Brésil (valeur / 2)", "color": "#FFFFFF", "fontPt": 10.5, "weight": "bold", "anchor": "middle", "bboxPt": [338.591, 235.695, 362.482, 245.549]},
      {"year": 2022, "text": "64\u00a0%", "x": 2022.0, "y": 32.095, "yRule": "moitié du segment Brésil (valeur / 2)", "color": "#FFFFFF", "fontPt": 10.5, "weight": "bold", "anchor": "middle", "bboxPt": [394.427, 212.214, 418.318, 222.068]},
      {"year": 2023, "text": "66\u00a0%", "x": 2023.0, "y": 32.873, "yRule": "moitié du segment Brésil (valeur / 2)", "color": "#FFFFFF", "fontPt": 10.5, "weight": "bold", "anchor": "middle", "bboxPt": [450.264, 210.016, 474.154, 219.87]},
      {"year": 2024, "text": "92\u00a0%", "x": 2024.0, "y": 46.116, "yRule": "moitié du segment Brésil (valeur / 2)", "color": "#FFFFFF", "fontPt": 10.5, "weight": "bold", "anchor": "middle", "bboxPt": [506.1, 172.605, 529.991, 182.459]},
      {"year": 2025, "text": "83\u00a0%", "x": 2025.0, "y": 41.606, "yRule": "moitié du segment Brésil (valeur / 2)", "color": "#FFFFFF", "fontPt": 10.5, "weight": "bold", "anchor": "middle", "bboxPt": [561.936, 185.347, 585.827, 195.201]}
    ],
    "legend": [
      {"id": "brazil", "label": "Brésil", "color": "#6E963D", "weight": "bold", "textColor": "#171717", "fontPt": 11.0, "marker": {"shape": "square", "x": 2015.6, "y": 106.0, "sidePt": 10.488, "xyPt": [49.02, 8.364]}, "text": {"x": 2015.82, "y": 106.0, "anchor": "start", "baselineMiddle": true, "xyPt": [61.304, 8.364], "bboxPt": [61.304, 3.116, 92.068, 13.613]}},
      {"id": "guatemala", "label": "Guatemala", "color": "#AFC49A", "weight": "normal", "textColor": "#5E5B52", "fontPt": 11.0, "marker": {"shape": "square", "x": 2017.17, "y": 106.0, "sidePt": 10.488, "xyPt": [136.683, 8.364]}, "text": {"x": 2017.39, "y": 106.0, "anchor": "start", "baselineMiddle": true, "xyPt": [148.967, 8.364], "bboxPt": [148.967, 3.116, 203.295, 13.613]}},
      {"id": "algeria", "label": "Algérie", "color": "#CDBF98", "weight": "normal", "textColor": "#5E5B52", "fontPt": 11.0, "marker": {"shape": "square", "x": 2018.95, "y": 106.0, "sidePt": 10.488, "xyPt": [236.072, 8.364]}, "text": {"x": 2019.17, "y": 106.0, "anchor": "start", "baselineMiddle": true, "xyPt": [248.356, 8.364], "bboxPt": [248.356, 3.116, 283.374, 13.613]}},
      {"id": "others", "label": "autres pays", "color": "#DEDACB", "weight": "normal", "textColor": "#5E5B52", "fontPt": 11.0, "marker": {"shape": "square", "x": 2020.59, "y": 106.0, "sidePt": 10.488, "xyPt": [327.643, 8.364]}, "text": {"x": 2020.81, "y": 106.0, "anchor": "start", "baselineMiddle": true, "xyPt": [339.927, 8.364], "bboxPt": [339.927, 3.203, 397.2, 13.526]}}
    ],
    "yAxis": "part des tonnes importées (%)",
    "note": "les étiquettes de barre n'existent que pour le Brésil (aucune pour Guatemala, Algérie, autres pays) ; blanc gras 10,5 pt ; les deux années orange ont la même étiquette"
  },
  "details": {
    "hhi": {
      "byYear": {"2016": 0.74, "2017": 0.32, "2018": 0.36, "2019": 0.21, "2020": 0.27, "2021": 0.32, "2022": 0.5, "2023": 0.47, "2024": 0.85, "2025": 0.71},
      "scale": "0–1 (1 = un seul fournisseur)",
      "veryConcentratedAbove": 0.25,
      "computedOn": "tonnes, tous les partenaires (pas seulement les 4 groupes tracés)"
    },
    "brazil": {
      "min": {"year": 2019, "pct": 20.27730586093595},
      "max": {"year": 2024, "pct": 92.23219933332692},
      "first": {"year": 2016, "pct": 85.42197664464095},
      "last": {"year": 2025, "pct": 83.21107600218289}
    },
    "algeriaCumulPct2016_2025": 13.1,
    "note2019": "en 2019 le premier fournisseur est le Guatemala (29,6 %), suivi de la Thaïlande (24,8 %, dans « autres pays »), puis du Brésil (20,3 %)"
  }
};
