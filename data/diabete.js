/* ATAY — données du graphique « diabete » (slide Canva 22) — FICHIER GÉNÉRÉ, ne pas éditer à la main.
   Script générateur : presentation_web/tools/data/build_diabete.py        Date : 2026-11-27
   Sources :
     data_prep/diabete_nombre.csv              annee ; diabetiques_18_plus_calc (= prévalence brute × population, personnes) → bars.rows[].count ;
                                               prevalence_brute_18_pct, population_18_plus ; diabetiques_bas_calc / diabetiques_haut_calc → low / high (NON dessinés)
     data_prep/resultats_complements.json      diabete.* (repères 42 000 / 67 000 / 112 000 / 248 000, ×6, ×2,6, ×2,3, 4,4 % → 10,1 %, intervalle 102 000–471 000, encadré)
     src/04_graphiques.py  g_diabete           repères, axes, largeur des barres, textes et positions d'annotation (lus par ast)
     ppt/slides/slide22.xml (pptx_unzipped)    titre Canva exact ; position et taille de l'image du graphique (canvaChartBox, px de scène)
     src/05_presentation.py (slide « diabétiques »)  sous-titre, source, encadré d'origine (absents de Canva)
   Figure d'origine : figures/f19_diabete_nombre.png / .svg (identique à l'image Canva image24.png) — texte des étiquettes recoupé avec le SVG ;
   meta.canvaPlotBox (boîte des axes sur la slide Canva, px de scène) et meta.ptToScenePx : relus en rejouant g_diabete avec Agg à 220 dpi
   (même mise en page que le PNG affiché par Canva ; celle du SVG diffère de quelques px).
   Recalcul indépendant (assertions du script) : data_brut/oms_NCD_DIABETES_PREVALENCE_CRUDE.json × data_brut/wpp2024_population_age5_MRT.csv.
   Unités : count = nombre d'adultes (personnes) ; la figure trace count / 1000 (milliers).
   Spécification complète : tools/reference/chart_specs/diabete.md */
(window.ATAY = window.ATAY || {}).data = window.ATAY.data || {};  window.ATAY.data['diabete'] = {
  "meta": {
    "id": "diabete",
    "canva": 22,
    "tier": "core",
    "title": "Environ 248 000 adultes vivent avec le diabète, 6 fois plus qu'en 1990",
    "titleTypo": "Environ 248 000 adultes vivent avec le diabète, 6 fois plus qu'en 1990",
    "unit": "adultes diabétiques de 18 ans et plus (nombre estimé) ; axe en milliers",
    "definition": "Nombre estimé = prévalence BRUTE OMS (18 ans et plus, NCD-RisC) × population de 18 ans et plus (ONU WPP 2024, 1er juillet ; 18–19 ans = 2/5 du groupe 15–19). Calcul de l'auteur, estimation modélisée : d'où « environ ».",
    "figure": {
      "file": "figures/f19_diabete_nombre",
      "generator": "src/04_graphiques.py::g_diabete",
      "sizePx": [1848, 1001],
      "sizeIn": [8.4, 4.55],
      "dpi": 220,
      "canvaImage": "tools/reference/charts/canva_slide22_chart_image24.png"
    },
    "canvaChartBox": {"x": 313.05, "y": 227.64, "w": 1373.67, "h": 744.36},
    "canvaPlotBox": {"x0": 411.7, "x1": 1663.9, "yTop": 234.5, "yBottom": 927},
    "ptToScenePx": 2.2713,
    "uncertainty": {
      "drawn": false,
      "fields": "bars[].low / bars[].high",
      "note": "La figure ACTUELLE (et la slide Canva 22) ne dessine pas la zone d'incertitude OMS ; l'ancienne version (apercu_slides/slide_18.png) la dessinait. Ne pas la dessiner par défaut : bornes fournies pour une info-bulle ou une étape facultative."
    },
    "styleUnits": "fontPt en points matplotlib (figure à 220 dpi : 1 pt = 3,06 px) ; dy = décalage au-dessus du sommet de la barre en milliers ; x, y des annotations en unités des axes (années ; milliers).",
    "generatedBy": "presentation_web/tools/data/build_diabete.py"
  },
  "axis": {
    "x": {
      "min": 1989.2,
      "max": 2022.8,
      "ticks": [1990, 1995, 2000, 2005, 2010, 2015, 2022],
      "tickLabels": ["1990", "1995", "2000", "2005", "2010", "2015", "2022"]
    },
    "y": {
      "min": 0,
      "max": 480,
      "ticks": [0, 100, 200, 300, 400],
      "unitDivisor": 1000,
      "label": "milliers d'adultes diabétiques (18 ans +)",
      "grid": true,
      "note": "les barres sont tracées en milliers (count / 1000) ; la graduation 500 n'est pas dessinée (ylim 480)"
    }
  },
  "bars": {
    "widthYears": 0.72,
    "color": "#AFC49A",
    "highlightYear": 2022,
    "highlightColor": "#B9782D",
    "rows": [
      {"year": 1990, "count": 41547.1762121248, "prevalencePct": 4.4297464, "population18Plus": 937913.2, "low": 19883.8573829728, "high": 72989.57480176039},
      {"year": 1991, "count": 43514.729443464, "prevalencePct": 4.4958156, "population18Plus": 967894, "low": 21346.294332568, "high": 74568.689902058},
      {"year": 1992, "count": 46126.3308540426, "prevalencePct": 4.5472231, "population18Plus": 1014384.6, "low": 23110.798391875796, "high": 78288.372463797},
      {
        "year": 1993,
        "count": 49048.4005253888,
        "prevalencePct": 4.6009984,
        "population18Plus": 1066038.2000000002,
        "low": 24819.375579892403,
        "high": 82305.80852446701
      },
      {
        "year": 1994,
        "count": 51681.5419572254,
        "prevalencePct": 4.6688851,
        "population18Plus": 1106935.4000000001,
        "low": 26816.539514922002,
        "high": 85770.82637368221
      },
      {"year": 1995, "count": 54008.308268297595, "prevalencePct": 4.7509469, "population18Plus": 1136790.4, "low": 28651.858495968, "high": 88771.8748031392},
      {
        "year": 1996,
        "count": 55925.549193082785,
        "prevalencePct": 4.8483741,
        "population18Plus": 1153490.7999999998,
        "low": 30122.757059225594,
        "high": 91704.5522042804
      },
      {"year": 1997, "count": 58151.084351289595, "prevalencePct": 4.9400464, "population18Plus": 1177136.4, "low": 31621.2020515116, "high": 94885.28076706799},
      {"year": 1998, "count": 60798.2020775712, "prevalencePct": 5.0234757, "population18Plus": 1210281.6, "low": 33731.5006836192, "high": 98403.3034239552},
      {"year": 1999, "count": 63653.932795662, "prevalencePct": 5.105133, "population18Plus": 1246861.4, "low": 35807.7908649374, "high": 102094.58497108679},
      {
        "year": 2000,
        "count": 66755.98145900782,
        "prevalencePct": 5.1862333,
        "population18Plus": 1287176.6000000003,
        "low": 37830.815349364006,
        "high": 105956.68222798144
      },
      {
        "year": 2001,
        "count": 69789.90608999359,
        "prevalencePct": 5.2816372,
        "population18Plus": 1321368.7999999998,
        "low": 39663.2074983504,
        "high": 109880.56714556238
      },
      {
        "year": 2002,
        "count": 72780.81720698881,
        "prevalencePct": 5.3905152,
        "population18Plus": 1350164.4000000001,
        "low": 42176.18034612841,
        "high": 113397.24038248321
      },
      {"year": 2003, "count": 76029.44492397, "prevalencePct": 5.5051435, "population18Plus": 1381062, "low": 44318.048942646, "high": 117781.67125717201},
      {
        "year": 2004,
        "count": 79506.6551724116,
        "prevalencePct": 5.6254141,
        "population18Plus": 1413347.5999999999,
        "low": 46841.587336784796,
        "high": 122632.9883932048
      },
      {
        "year": 2005,
        "count": 83276.1460807668,
        "prevalencePct": 5.7540342,
        "population18Plus": 1447265.4000000001,
        "low": 49714.48405626361,
        "high": 127079.4077591472
      },
      {"year": 2006, "count": 87387.8279019858, "prevalencePct": 5.8925979, "population18Plus": 1483010.2, "low": 52687.4921304494, "high": 132032.0080743174},
      {"year": 2007, "count": 91914.7258560144, "prevalencePct": 6.0431864, "population18Plus": 1520964.6, "low": 55706.7536188302, "high": 138424.083340512},
      {"year": 2008, "count": 97680.47328424579, "prevalencePct": 6.2246669, "population18Plus": 1569248.2, "low": 59803.48711114439, "high": 146679.4527204084},
      {"year": 2009, "count": 104756.95421196999, "prevalencePct": 6.439247, "population18Plus": 1626851, "low": 64296.25880541, "high": 158722.426095306},
      {
        "year": 2010,
        "count": 112306.11609328022,
        "prevalencePct": 6.6674881,
        "population18Plus": 1684384.2000000002,
        "low": 68494.7322576468,
        "high": 169513.73087328003
      },
      {"year": 2011, "count": 120313.828204284, "prevalencePct": 6.9088146, "population18Plus": 1741454, "low": 72562.30447037001, "high": 183116.97047357998},
      {"year": 2012, "count": 128804.9186965416, "prevalencePct": 7.1632117, "population18Plus": 1798144.8, "low": 76715.33768185921, "high": 197215.684654488},
      {"year": 2013, "count": 137168.2142522762, "prevalencePct": 7.4012071, "population18Plus": 1853322.2, "low": 79939.0536276924, "high": 212496.660016952},
      {"year": 2014, "count": 145572.69332225, "prevalencePct": 7.627897, "population18Plus": 1908425, "low": 83010.80421035, "high": 227925.33518599998},
      {
        "year": 2015,
        "count": 154822.3897576288,
        "prevalencePct": 7.8745522,
        "population18Plus": 1966110.4000000001,
        "low": 86158.8054060528,
        "high": 244767.65050473603
      },
      {"year": 2016, "count": 164972.744007388, "prevalencePct": 8.1410572, "population18Plus": 2026429, "low": 89177.626376691, "high": 265177.38440405},
      {
        "year": 2017,
        "count": 175970.70321276164,
        "prevalencePct": 8.4219784,
        "population18Plus": 2089422.4000000004,
        "low": 91990.99373653282,
        "high": 287246.081583344
      },
      {
        "year": 2018,
        "count": 187956.03200661312,
        "prevalencePct": 8.7210782,
        "population18Plus": 2155192.5999999996,
        "low": 94850.00692926659,
        "high": 314927.6910904079
      },
      {"year": 2019, "count": 201076.7427145232, "prevalencePct": 9.0418376, "population18Plus": 2223848.2, "low": 96785.9744400808, "high": 347721.19365226605},
      {"year": 2020, "count": 215351.03865858243, "prevalencePct": 9.3831539, "population18Plus": 2295081.6, "low": 98322.45017004479, "high": 384916.351528128},
      {"year": 2021, "count": 230882.6756240718, "prevalencePct": 9.7459257, "population18Plus": 2369017.4, "low": 100505.06807036338, "high": 424706.636752656},
      {
        "year": 2022,
        "count": 248328.31926457796,
        "prevalencePct": 10.138653,
        "population18Plus": 2449322.5999999996,
        "low": 102286.32520321418,
        "high": 471302.20620976994
      }
    ]
  },
  "labels": [
    {"year": 1990, "count": 41547.1762121248, "figureText": "42 000", "text": "42 000", "dy": 8, "fontPt": 10.5, "bold": false, "color": "#5E5B52"},
    {"year": 2000, "count": 66755.98145900782, "figureText": "67 000", "text": "67 000", "dy": 8, "fontPt": 10.5, "bold": false, "color": "#5E5B52"},
    {"year": 2010, "count": 112306.11609328022, "figureText": "112 000", "text": "112 000", "dy": 8, "fontPt": 10.5, "bold": false, "color": "#5E5B52"},
    {"year": 2022, "count": 248328.31926457796, "figureText": "248 000", "text": "248 000", "dy": 8, "fontPt": 11, "bold": true, "color": "#B9782D"}
  ],
  "annotation": {
    "headline": {"figureText": "× 6 en 32 ans", "text": "× 6 en 32 ans", "factor": 6, "years": 32, "x": 1990.6, "y": 420, "fontPt": 15, "bold": true, "color": "#B9782D"},
    "detail": {
      "figureLines": ["population adulte × 2,6   ×   prévalence brute × 2,3", "(4,4 % → 10,1 % des 18 ans et plus)"],
      "lines": ["population adulte × 2,6   ×   prévalence brute × 2,3", "(4,4 % → 10,1 % des 18 ans et plus)"],
      "factors": [
        {"label": "population adulte", "x": 2.6},
        {"label": "prévalence brute", "x": 2.3}
      ],
      "prevalenceFromPct": 4.4,
      "prevalenceToPct": 10.1,
      "x": 1990.6,
      "y": 385,
      "fontPt": 10.5,
      "color": "#5E5B52",
      "anchorV": "top",
      "lineSpacing": 1.4
    }
  },
  "facts": {
    "count1990": 42000,
    "count2000": 67000,
    "count2010": 112000,
    "count2022": 248000,
    "factorCount": 6,
    "factorCountExact": 5.977020387539786,
    "factorPopulation": 2.6,
    "factorPopulationExact": 2.611459781139662,
    "factorPrevalence": 2.3,
    "factorPrevalenceExact": 2.2887660115260773,
    "prevalenceShareOfRisePct": 46,
    "adultPopulation1990": 938000,
    "adultPopulation2022": 2449000,
    "interval2022": {"low": 102000, "high": 471000, "drawn": false},
    "over30": {"count2022": 182000, "treatedPct": 14, "untreated2022": 156000},
    "yearlyIncrease2010_2022": 11300
  },
  "panelOriginal": {
    "inCanva": false,
    "subtitleOriginal": "Nombre estimé d'adultes diabétiques (18 ans et plus), 1990–2022, en milliers ; zone orange : intervalle d'incertitude de l'OMS",
    "sourceOriginal": "OMS, Global Health Observatory (NCD-RisC) : prévalence brute du diabète (18 ans +) et traitement (30 ans +), 1990–2022 ; ONU, WPP 2024 (population par âge). Nombre = prévalence × population adulte (calcul de l'auteur).",
    "heading": "Ce qu'il faut retenir",
    "kpi": "≈ 248 000",
    "kpiValue": 248000,
    "kpiLabel": "adultes diabétiques en 2022 (OMS : 102 000 à 471 000)",
    "points": [
      {"lead": "Deux moteurs :", "text": "population adulte × 2,6, prévalence × 2,3 : la hausse vient pour moitié de la démographie, pour moitié du risque."},
      {"lead": "Sans traitement :", "text": "≈ 156 000 des 182 000 diabétiques de 30 ans et plus (14 % traités)."},
      {"lead": "Rythme :", "text": "≈ 11 300 malades de plus par an depuis 2010."}
    ]
  }
};
