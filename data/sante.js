/* ATAY — données du graphique « sante » (slide extra, n° 17 de la version d'origine) — FICHIER GÉNÉRÉ, ne pas éditer à la main.
   Script générateur : presentation_web/tools/data/build_sante.py        Date : 2026-11-26
   Sources :
     data_prep/sante_oms.csv                   colonnes indicateur (obesite_adultes_pct, diabete_prevalence_pct, diabete_traitement_pct), zone
                                               (Mauritanie, Monde), tranche_age, annee, valeur, borne_basse, borne_haute  — années >= 1990 comme la figure
     data_prep/bilans_alimentaires_fao.csv     sucre, 2023 : part_calories_pct_calc (« 13 % de nos calories »)
     data_prep/resultats.json                  sante.* (valeurs arrondies de l'encadré, ratios ×3,5 et ×2,1, traitement) ; bilan_fao_2023.sucre_part_calories_pct
     src/04_graphiques.py  g_sante             panneaux, zones, couleurs, épaisseurs, pointillés, bornes d'axes, note (lus par ast)
     src/05_presentation.py (slide « Santé »)  titre, sous-titre, source, encadré d'origine
   Figure d'origine : figures/f15_sante.png / .svg   (texte des étiquettes recoupé avec le SVG).
   Unités : % des adultes (prévalence standardisée sur l'âge) ; low / high = intervalle d'incertitude OMS (Mauritanie seulement). */
(window.ATAY = window.ATAY || {}).data = window.ATAY.data || {};  window.ATAY.data['sante'] = {
  "meta": {
    "id": "sante",
    "canva": null,
    "originalDeckSlide": 17,
    "tier": "extra",
    "title": "Le sucre fournit 13 % de nos calories ; l'obésité adulte a été multipliée par 3,5 depuis 1990",
    "subtitleOriginal": "Prévalence chez les adultes (%), standardisée sur l'âge, Mauritanie et monde ; zone orange : intervalle d'incertitude de l'OMS",
    "sourceOriginal": "OMS, Global Health Observatory (API GHO), estimations standardisées sur l'âge, 1990–2024 ; traitement du diabète : 30 ans et plus. FAOSTAT FBS 2023 (calories). Calculs de l'auteur.",
    "unit": "% des adultes, standardisé sur l'âge",
    "definition": "Obésité : IMC ≥ 30, adultes (18 ans +), 1990–2024. Diabète : prévalence standardisée sur l'âge, adultes (18 ans +), 1990–2022. Estimations modélisées de l'OMS (GHO / NCD-RisC), deux sexes, avec intervalle d'incertitude.",
    "figure": {
      "file": "figures/f15_sante",
      "generator": "src/04_graphiques.py::g_sante",
      "sizePx": [1848, 1001],
      "sizeIn": [8.4, 4.55],
      "dpi": 220
    },
    "titleStyle": {"fontPt": 12.5, "bold": true, "color": "#171717", "align": "left", "padPt": 10},
    "styleUnits": "widthPt = épaisseur de trait en points matplotlib (figure à 220 dpi : 1 pt = 3,06 px) ; dash = [trait, vide] en multiples de l'épaisseur de trait ; dxYears / dy en unités des axes (années / points de %) ; bande = remplissage OR_CL (#E9D3B5) à 60 % d'opacité.",
    "generatedBy": "presentation_web/tools/data/build_sante.py"
  },
  "panels": [
    {
      "id": "obesity",
      "indicator": "obesite_adultes_pct",
      "title": "Obésité des adultes (IMC ≥ 30), %",
      "ageGroup": "18+",
      "yearMin": 1990,
      "yearMax": 2024,
      "xTicks": [1990, 2000, 2010, 2024],
      "xlim": [1989, 2036],
      "ylim": [0, 32],
      "yTicks": [0, 5, 10, 15, 20, 25, 30],
      "series": [
        {
          "id": "monde",
          "zone": "Monde",
          "order": 0,
          "color": "#5E5B52",
          "widthPt": 1.8,
          "dash": [4, 2],
          "values": [
            {"year": 1990, "value": 6.6677496},
            {"year": 1991, "value": 6.8328723},
            {"year": 1992, "value": 7.006041},
            {"year": 1993, "value": 7.1811549},
            {"year": 1994, "value": 7.3690169},
            {"year": 1995, "value": 7.5700678},
            {"year": 1996, "value": 7.7846631},
            {"year": 1997, "value": 8.0115393},
            {"year": 1998, "value": 8.2435481},
            {"year": 1999, "value": 8.4852606},
            {"year": 2000, "value": 8.7374575},
            {"year": 2001, "value": 8.9990489},
            {"year": 2002, "value": 9.2667453},
            {"year": 2003, "value": 9.5340095},
            {"year": 2004, "value": 9.8044775},
            {"year": 2005, "value": 10.07928},
            {"year": 2006, "value": 10.359036},
            {"year": 2007, "value": 10.642856},
            {"year": 2008, "value": 10.925868},
            {"year": 2009, "value": 11.208536},
            {"year": 2010, "value": 11.49118},
            {"year": 2011, "value": 11.776251},
            {"year": 2012, "value": 12.064803},
            {"year": 2013, "value": 12.35839},
            {"year": 2014, "value": 12.662117},
            {"year": 2015, "value": 12.980266},
            {"year": 2016, "value": 13.308214},
            {"year": 2017, "value": 13.636224},
            {"year": 2018, "value": 13.964094},
            {"year": 2019, "value": 14.299658},
            {"year": 2020, "value": 14.642158},
            {"year": 2021, "value": 14.996095},
            {"year": 2022, "value": 15.368867},
            {"year": 2023, "value": 15.759692},
            {"year": 2024, "value": 16.166909}
          ],
          "endLabel": {
            "year": 2024,
            "value": 16.166909,
            "dxYears": 0.8,
            "bold": false,
            "color": "#5E5B52",
            "figureLines": ["Monde", "16,2 %"],
            "lines": ["Monde", "16,2 %"]
          }
        },
        {
          "id": "mauritanie",
          "zone": "Mauritanie",
          "order": 1,
          "color": "#B9782D",
          "widthPt": 2.8,
          "dash": null,
          "values": [
            {"year": 1990, "value": 6.8685554, "low": 5.0419763, "high": 8.9635961},
            {"year": 1991, "value": 7.2230838, "low": 5.4248672, "high": 9.2743553},
            {"year": 1992, "value": 7.5899221, "low": 5.8160324, "high": 9.5923126},
            {"year": 1993, "value": 7.9752207, "low": 6.2290199, "high": 9.9357396},
            {"year": 1994, "value": 8.385583, "low": 6.6633753, "high": 10.329362},
            {"year": 1995, "value": 8.8239789, "low": 7.1175672, "high": 10.72844},
            {"year": 1996, "value": 9.2923634, "low": 7.5996436, "high": 11.182326},
            {"year": 1997, "value": 9.7864538, "low": 8.0777779, "high": 11.633608},
            {"year": 1998, "value": 10.304517, "low": 8.6282812, "high": 12.20756},
            {"year": 1999, "value": 10.84432, "low": 9.1619082, "high": 12.748678},
            {"year": 2000, "value": 11.396098, "low": 9.6913591, "high": 13.312964},
            {"year": 2001, "value": 11.970707, "low": 10.250692, "high": 13.917041},
            {"year": 2002, "value": 12.562563, "low": 10.819261, "high": 14.564525},
            {"year": 2003, "value": 13.14902, "low": 11.374383, "high": 15.199864},
            {"year": 2004, "value": 13.722798, "low": 11.893895, "high": 15.805271},
            {"year": 2005, "value": 14.278817, "low": 12.412842, "high": 16.420017},
            {"year": 2006, "value": 14.812517, "low": 12.908515, "high": 16.984716},
            {"year": 2007, "value": 15.319364, "low": 13.386121, "high": 17.528658},
            {"year": 2008, "value": 15.763851, "low": 13.796018, "high": 18.000457},
            {"year": 2009, "value": 16.153824, "low": 14.169118, "high": 18.424414},
            {"year": 2010, "value": 16.534288, "low": 14.511669, "high": 18.850206},
            {"year": 2011, "value": 16.915007, "low": 14.831676, "high": 19.276489},
            {"year": 2012, "value": 17.311427, "low": 15.178728, "high": 19.720908},
            {"year": 2013, "value": 17.741565, "low": 15.558109, "high": 20.187387},
            {"year": 2014, "value": 18.209758, "low": 15.949222, "high": 20.671614},
            {"year": 2015, "value": 18.708511, "low": 16.382419, "high": 21.272138},
            {"year": 2016, "value": 19.23663, "low": 16.818011, "high": 21.894045},
            {"year": 2017, "value": 19.788483, "low": 17.268881, "high": 22.583638},
            {"year": 2018, "value": 20.361313, "low": 17.775317, "high": 23.262125},
            {"year": 2019, "value": 20.952567, "low": 18.240279, "high": 24.014531},
            {"year": 2020, "value": 21.56401, "low": 18.699865, "high": 24.817403},
            {"year": 2021, "value": 22.187005, "low": 19.13359, "high": 25.556123},
            {"year": 2022, "value": 22.815046, "low": 19.524992, "high": 26.402077},
            {"year": 2023, "value": 23.445936, "low": 19.921723, "high": 27.238035},
            {"year": 2024, "value": 24.085264, "low": 20.320755, "high": 28.206676}
          ],
          "endLabel": {
            "year": 2024,
            "value": 24.085264,
            "dxYears": 0.8,
            "bold": true,
            "color": "#B9782D",
            "figureLines": ["Mauritanie", "24,1 %"],
            "lines": ["Mauritanie", "24,1 %"]
          },
          "startLabel": {"year": 1990, "value": 6.8685554, "dxYears": 0.5, "dy": -2.4, "color": "#B9782D", "bold": false, "figureText": "6,9 %", "text": "6,9 %"}
        }
      ],
      "band": {"series": "mauritanie", "color": "#E9D3B5", "alpha": 0.6, "meaning": "intervalle d'incertitude de l'OMS (Mauritanie uniquement)"}
    },
    {
      "id": "diabetes",
      "indicator": "diabete_prevalence_pct",
      "title": "Diabète des adultes (18 ans +), %",
      "ageGroup": "18+",
      "yearMin": 1990,
      "yearMax": 2022,
      "xTicks": [1990, 2000, 2010, 2022],
      "xlim": [1989, 2036],
      "ylim": [0, 32],
      "yTicks": [0, 5, 10, 15, 20, 25, 30],
      "series": [
        {
          "id": "monde",
          "zone": "Monde",
          "order": 0,
          "color": "#5E5B52",
          "widthPt": 1.8,
          "dash": [4, 2],
          "values": [
            {"year": 1990, "value": 6.8458982},
            {"year": 1991, "value": 6.9836169},
            {"year": 1992, "value": 7.1225718},
            {"year": 1993, "value": 7.2615162},
            {"year": 1994, "value": 7.4000448},
            {"year": 1995, "value": 7.5386137},
            {"year": 1996, "value": 7.6764382},
            {"year": 1997, "value": 7.8121424},
            {"year": 1998, "value": 7.9477146},
            {"year": 1999, "value": 8.0879316},
            {"year": 2000, "value": 8.2358859},
            {"year": 2001, "value": 8.3939649},
            {"year": 2002, "value": 8.5604697},
            {"year": 2003, "value": 8.7330438},
            {"year": 2004, "value": 8.913599},
            {"year": 2005, "value": 9.1029875},
            {"year": 2006, "value": 9.3006715},
            {"year": 2007, "value": 9.5032588},
            {"year": 2008, "value": 9.7100489},
            {"year": 2009, "value": 9.9191234},
            {"year": 2010, "value": 10.130286},
            {"year": 2011, "value": 10.346211},
            {"year": 2012, "value": 10.569794},
            {"year": 2013, "value": 10.810955},
            {"year": 2014, "value": 11.076784},
            {"year": 2015, "value": 11.376973},
            {"year": 2016, "value": 11.71094},
            {"year": 2017, "value": 12.062348},
            {"year": 2018, "value": 12.430254},
            {"year": 2019, "value": 12.822089},
            {"year": 2020, "value": 13.239701},
            {"year": 2021, "value": 13.679841},
            {"year": 2022, "value": 14.145674}
          ],
          "endLabel": {
            "year": 2022,
            "value": 14.145674,
            "dxYears": 0.8,
            "bold": false,
            "color": "#5E5B52",
            "figureLines": ["Monde", "14,1 %"],
            "lines": ["Monde", "14,1 %"]
          }
        },
        {
          "id": "mauritanie",
          "zone": "Mauritanie",
          "order": 1,
          "color": "#B9782D",
          "widthPt": 2.8,
          "dash": null,
          "values": [
            {"year": 1990, "value": 5.6561071, "low": 2.7936148, "high": 9.6322685},
            {"year": 1991, "value": 5.7490144, "low": 2.9185809, "high": 9.6491262},
            {"year": 1992, "value": 5.8425795, "low": 2.9981678, "high": 9.66359},
            {"year": 1993, "value": 5.9398249, "low": 3.1013517, "high": 9.729176},
            {"year": 1994, "value": 6.0364399, "low": 3.2393984, "high": 9.7719967},
            {"year": 1995, "value": 6.1344501, "low": 3.3447877, "high": 9.8265477},
            {"year": 1996, "value": 6.2321745, "low": 3.4662053, "high": 9.9027053},
            {"year": 1997, "value": 6.3279174, "low": 3.5640571, "high": 10.017484},
            {"year": 1998, "value": 6.4225011, "low": 3.6642872, "high": 10.120682},
            {"year": 1999, "value": 6.5183125, "low": 3.7379555, "high": 10.198618},
            {"year": 2000, "value": 6.615968, "low": 3.8188651, "high": 10.254207},
            {"year": 2001, "value": 6.7204952, "low": 3.9395284, "high": 10.341693},
            {"year": 2002, "value": 6.8323575, "low": 4.0408775, "high": 10.467758},
            {"year": 2003, "value": 6.9506079, "low": 4.172492, "high": 10.542578},
            {"year": 2004, "value": 7.0748657, "low": 4.2996459, "high": 10.651512},
            {"year": 2005, "value": 7.2089426, "low": 4.4331692, "high": 10.770641},
            {"year": 2006, "value": 7.353837, "low": 4.5554265, "high": 10.91157},
            {"year": 2007, "value": 7.5125344, "low": 4.6778549, "high": 11.080933},
            {"year": 2008, "value": 7.6832369, "low": 4.8190687, "high": 11.338162},
            {"year": 2009, "value": 7.8681782, "low": 4.9426887, "high": 11.651779},
            {"year": 2010, "value": 8.0662772, "low": 5.0614506, "high": 11.998817},
            {"year": 2011, "value": 8.2767785, "low": 5.1371548, "high": 12.435292},
            {"year": 2012, "value": 8.4988028, "low": 5.1972214, "high": 12.84983},
            {"year": 2013, "value": 8.7359875, "low": 5.2431468, "high": 13.238485},
            {"year": 2014, "value": 8.9915872, "low": 5.3022023, "high": 13.72536},
            {"year": 2015, "value": 9.2625737, "low": 5.3470217, "high": 14.265531},
            {"year": 2016, "value": 9.5488138, "low": 5.3495113, "high": 14.943926},
            {"year": 2017, "value": 9.8446943, "low": 5.3671267, "high": 15.633325},
            {"year": 2018, "value": 10.154847, "low": 5.3457059, "high": 16.498518},
            {"year": 2019, "value": 10.483971, "low": 5.3252403, "high": 17.59979},
            {"year": 2020, "value": 10.835888, "low": 5.2501377, "high": 18.699054},
            {"year": 2021, "value": 11.211073, "low": 5.1253121, "high": 19.907302},
            {"year": 2022, "value": 11.611619, "low": 5.0572157, "high": 21.244541}
          ],
          "endLabel": {
            "year": 2022,
            "value": 11.611619,
            "dxYears": 0.8,
            "bold": true,
            "color": "#B9782D",
            "figureLines": ["Mauritanie", "11,6 %"],
            "lines": ["Mauritanie", "11,6 %"]
          },
          "startLabel": {"year": 1990, "value": 5.6561071, "dxYears": 0.5, "dy": -2.4, "color": "#B9782D", "bold": false, "figureText": "5,7 %", "text": "5,7 %"}
        }
      ],
      "band": {"series": "mauritanie", "color": "#E9D3B5", "alpha": 0.6, "meaning": "intervalle d'incertitude de l'OMS (Mauritanie uniquement)"},
      "note": {"x": 1991, "y": 28.5, "text": "zone orange : intervalle d'incertitude OMS", "fontPt": 9.5, "color": "#5E5B52"}
    }
  ],
  "calories": {
    "year": 2023,
    "sugarSharePct": 12.971492207961834,
    "sugarSharePctRounded": 13,
    "whoThresholdPct": 10,
    "source": "data_prep/bilans_alimentaires_fao.csv : produit = sucre, annee = 2023, part_calories_pct_calc"
  },
  "facts": {
    "obesityRatio1990_2024": 3.5,
    "obesityRatioExact": 3.506598199673835,
    "diabetesRatio1990_2022": 2.1,
    "diabetesRatioExact": 2.0529347826528954,
    "obesity2024Interval": {"low": 20.3, "high": 28.2},
    "diabetes2022Interval": {"low": 5.1, "high": 21.2},
    "treatment2022": {
      "ageGroup": "30+",
      "mauritaniePct": 15.636674,
      "mondePct": 39.732757,
      "note": "traitement du diabète : 30 ans et plus (absent de la figure ; utilisé dans l'encadré d'origine)"
    }
  },
  "panelOriginal": {
    "inCanva": false,
    "heading": "Ce qu'il faut retenir",
    "kpi": "13 %",
    "kpiValue": 13,
    "kpiLabel": "des calories disponibles viennent du sucre (seuil OMS : 10 %)",
    "points": [
      {"lead": "Obésité :", "text": "6,9 % → 24,1 % (1990–2024), au-dessus du monde (16,2 %)."},
      {"lead": "Diabète :", "text": "5,7 % → 11,6 %, encore sous le monde (14,1 %), mais 16 % seulement des diabétiques traités (monde 40 %)."},
      {"lead": "Prudence :", "text": "corrélation n'est pas causalité ; les calories FAO sont une disponibilité, pas une ingestion mesurée."}
    ]
  }
};
