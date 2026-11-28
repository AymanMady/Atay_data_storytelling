/* ATAY — données du graphique « par-habitant » (slide « extra » de la version d'origine, slide 6) — FICHIER GÉNÉRÉ, ne pas éditer à la main.
   Script générateur : presentation_web/tools/data/build_par-habitant.py        Date : 2026-11-26
   Sources :
     data_prep/commerce_annuel.csv   colonnes annee, produit, quantite_t, population, import_kg_hab_calc, source_quantite, statut_annee
     data_prep/macro.csv             colonne population (recoupement)
     data_prep/resultats.json        croissance_volumes (moyennes triennales, +26 % population, +23 % thé, +17 % sucre)
     src/04_graphiques.py  g_par_habitant   géométrie des annotations (moyennes, filets, étiquettes)
     src/05_presentation.py (slide 6)       titre, sous-titre, source, encadré d'origine
   Unités : kg importés par habitant et par an ; tonnes ; habitants. */
(window.ATAY = window.ATAY || {}).data = window.ATAY.data || {};  window.ATAY.data['par-habitant'] = {
  "meta": {
    "id": "par-habitant",
    "tier": "extra",
    "originalSlide": 6,
    "title": "Par habitant, rien ne bouge : c'est la démographie qui fait grimper les volumes",
    "subtitleOriginal": "Importations par habitant (kg/hab./an), 2015–2025 ; traits orange : moyennes 2015–2017 et 2023–2025",
    "sourceOriginal": "UN Comtrade, déclarations de la Mauritanie (HS 0902, 1701), consulté le 16/11/2026 ; population : Banque mondiale (WDI, SP.POP.TOTL). Moyennes triennales calculées par l'auteur.",
    "unit": "kg importés par habitant et par an",
    "years": [2015, 2025],
    "provisionalYear": 2025,
    "xTickLabels": ["2015", "", "2017", "", "2019", "", "2021", "", "2023", "", "2025*"],
    "xDomain": [2014.17, 2025.83],
    "geometryNote": "Unités de données. segment = trait orange épais ; guide = filet pointillé de 0,3 × ymax jusqu'à la moyenne ; labelAnchor = étiquette centrée sur x dont la ligne du bas (la valeur) a sa base à y (0,2 × ymax). Les deux panneaux ont chacun leur échelle y (thé 0–5, sucre 0–130), sans axe de titre.",
    "definition": "Importations (Comtrade, déclarations de la Mauritanie) ÷ population (Banque mondiale). Ce ne sont pas les disponibilités alimentaires FAO de la slide the-kg-hab (3,3 kg).",
    "generatedBy": "presentation_web/tools/data/build_par-habitant.py"
  },
  "panels": [
    {
      "key": "the",
      "product": "Thé (SH 0902)",
      "title": "Thé — kg importés par habitant",
      "colorRole": "tea",
      "yAxis": {
        "min": 0,
        "max": 5,
        "ticks": [0, 1, 2, 3, 4, 5]
      },
      "points": [
        {"year": 2015, "value": 2.919683738535875, "tonnes": 11579.346, "population": 3965959, "provisional": false, "source": "UN Comtrade"},
        {"year": 2016, "value": 3.9554237118505418, "tonnes": 16164.46, "population": 4086657, "provisional": false, "source": "UN Comtrade"},
        {"year": 2017, "value": 4.089308649598632, "tonnes": 17218.443, "population": 4210600, "provisional": false, "source": "UN Comtrade"},
        {"year": 2018, "value": 4.023502859244044, "tonnes": 17452.688, "population": 4337685, "provisional": false, "source": "UN Comtrade"},
        {"year": 2019, "value": 4.158640403535773, "tonnes": 18579.591, "population": 4467708, "provisional": false, "source": "UN Comtrade"},
        {"year": 2020, "value": 3.4359083469579454, "tonnes": 15805.6285, "population": 4600131, "provisional": false, "source": "UN Comtrade"},
        {"year": 2021, "value": 3.940830738051319, "tonnes": 18659.337, "population": 4734874, "provisional": false, "source": "UN Comtrade"},
        {"year": 2022, "value": 3.5737029643511193, "tonnes": 17424.0784, "population": 4875637, "provisional": false, "source": "UN Comtrade"},
        {"year": 2023, "value": 3.449946032218198, "tonnes": 17327.1504, "population": 5022441, "provisional": false, "source": "UN Comtrade"},
        {"year": 2024, "value": 3.547584291778825, "tonnes": 18338.8645, "population": 5169395, "provisional": false, "source": "UN Comtrade"},
        {"year": 2025, "value": 3.692295699111864, "tonnes": 19624.79164, "population": 5315065, "provisional": true, "source": "UN Comtrade"}
      ],
      "averages": [
        {
          "from": 2015,
          "to": 2017,
          "value": 3.6548053666616824,
          "decimals": 2,
          "title": "moyenne 2015–17",
          "valueLabel": "3,65 kg/hab.",
          "segment": {"x0": 2014.7, "x1": 2017.3},
          "guide": {"x": 2016.0, "y0": 1.5, "y1": 3.6548053666616824},
          "labelAnchor": {"x": 2016.0, "y": 1.0}
        },
        {
          "from": 2023,
          "to": 2025,
          "value": 3.5632753410362956,
          "decimals": 2,
          "title": "moyenne 2023–25",
          "valueLabel": "3,56 kg/hab.",
          "segment": {"x0": 2022.7, "x1": 2025.3},
          "guide": {"x": 2024.0, "y0": 1.5, "y1": 3.5632753410362956},
          "labelAnchor": {"x": 2024.0, "y": 1.0}
        }
      ]
    },
    {
      "key": "sucre",
      "product": "Sucre (SH 1701)",
      "title": "Sucre — kg importés par habitant",
      "colorRole": "sugar",
      "yAxis": {
        "min": 0,
        "max": 130,
        "ticks": [0, 20, 40, 60, 80, 100, 120]
      },
      "points": [
        {"year": 2015, "value": 99.10729788179859, "tonnes": 393055.48000000004, "population": 3965959, "provisional": false, "source": "FAOSTAT TCL"},
        {"year": 2016, "value": 67.35100841592529, "tonnes": 275240.47, "population": 4086657, "provisional": false, "source": "UN Comtrade"},
        {"year": 2017, "value": 113.32617631691446, "tonnes": 477171.198, "population": 4210600, "provisional": false, "source": "UN Comtrade"},
        {"year": 2018, "value": 85.17776002637352, "tonnes": 369474.292, "population": 4337685, "provisional": false, "source": "UN Comtrade"},
        {"year": 2019, "value": 105.63105735647898, "tonnes": 471928.72, "population": 4467708, "provisional": false, "source": "UN Comtrade"},
        {"year": 2020, "value": 90.28603141954001, "tonnes": 415327.572, "population": 4600131, "provisional": false, "source": "UN Comtrade"},
        {"year": 2021, "value": 66.52656649363848, "tonnes": 314994.91, "population": 4734874, "provisional": false, "source": "UN Comtrade"},
        {"year": 2022, "value": 92.68340911351686, "tonnes": 451890.65875999996, "population": 4875637, "provisional": false, "source": "UN Comtrade"},
        {"year": 2023, "value": 75.53627876942706, "tonnes": 379376.50347899995, "population": 5022441, "provisional": false, "source": "UN Comtrade"},
        {"year": 2024, "value": 98.42577361567456, "tonnes": 508801.702, "population": 5169395, "provisional": false, "source": "UN Comtrade"},
        {"year": 2025, "value": 85.51136326949906, "tonnes": 454498.454016, "population": 5315065, "provisional": true, "source": "UN Comtrade"}
      ],
      "averages": [
        {
          "from": 2015,
          "to": 2017,
          "value": 93.26149420487945,
          "decimals": 0,
          "title": "moyenne 2015–17",
          "valueLabel": "93 kg/hab.",
          "segment": {"x0": 2014.7, "x1": 2017.3},
          "guide": {"x": 2016.0, "y0": 39.0, "y1": 93.26149420487945},
          "labelAnchor": {"x": 2016.0, "y": 26.0}
        },
        {
          "from": 2023,
          "to": 2025,
          "value": 86.49113855153355,
          "decimals": 0,
          "title": "moyenne 2023–25",
          "valueLabel": "86 kg/hab.",
          "segment": {"x0": 2022.7, "x1": 2025.3},
          "guide": {"x": 2024.0, "y0": 39.0, "y1": 86.49113855153355},
          "labelAnchor": {"x": 2024.0, "y": 26.0}
        }
      ]
    }
  ],
  "context": {
    "population": {"meanFrom": 4087738.6666666665, "meanTo": 5168967.0, "changePct": 26.450524886783366, "display": "+26 %", "annualPct": 2.976963023285739, "annualDisplay": "~3 % par an"},
    "volumes": {
      "the": {"meanTonnes2015_17": 14987.416333333333, "meanTonnes2023_25": 18430.268846666662, "changePct": 22.97162123718497, "display": "+23 %"},
      "sucre": {"meanTonnes2015_17": 381822.3826666667, "meanTonnes2023_25": 447558.88649833336, "changePct": 17.2165139645716, "display": "+17 %"}
    },
    "perCapita": {
      "the": {"from": "3,65", "to": "3,56"},
      "sucre": {"from": "93", "to": "86"}
    }
  },
  "panelOriginal": {
    "inCanva": false,
    "heading": "Ce qu'il faut retenir",
    "kpi": "+26 %",
    "kpiLabel": "population (moy. 2023–25 vs 2015–17)",
    "points": [
      {"lead": "Volumes :", "text": "thé +23 %, sucre +17 % sur la même période."},
      {"lead": "Par habitant :", "text": "thé 3,65 → 3,56 kg ; sucre 93 → 86 kg."},
      {"lead": "", "text": "Le besoin est structurel : il grandit avec la population (~3 % par an)."}
    ]
  }
};
