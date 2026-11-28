/* ATAY — données du graphique « the-kg-hab » (slide Canva 13) — FICHIER GÉNÉRÉ, ne pas éditer à la main.
   Script générateur : presentation_web/tools/data/build_the-kg-hab.py        Date : 2026-11-26
   Sources :
     data_prep/comparaison_internationale_2023.csv   colonnes Area, the_kg_hab_an, rang_the
     data_prep/resultats.json                        international_2023 (médiane 0,41 ; rang 17/175 ; ratios)
     src/04_graphiques.py  g_international           sélection des pays + traduction française (lue par ast)
     src/05_presentation.py (slide 4)                sous-titre, source, encadré d'origine ; titre : ppt/slides/slide13.xml
   Unités : kg de thé disponible pour l'alimentation par habitant et par an (FAOSTAT FBS 2023). */
(window.ATAY = window.ATAY || {}).data = window.ATAY.data || {};  window.ATAY.data['the-kg-hab'] = {
  "meta": {
    "id": "the-kg-hab",
    "canva": 13,
    "title": "Le Mauritanien dispose de 3,3 kg de thé par an : 8 fois la médiane mondiale",
    "subtitleOriginal": "Thé disponible pour l'alimentation, kg par habitant et par an, 2023 — pays producteurs de thé ou de maté non représentés",
    "sourceOriginal": "FAOSTAT, bilans alimentaires (FBS), 2023, 175 pays ; « thé » inclut le maté (convention FAO) ; valeurs estimées par la FAO (flag E). Calculs de l'auteur.",
    "xLabel": "Thé disponible pour l'alimentation, kg par habitant et par an (2023)",
    "unit": "kg par habitant et par an",
    "year": 2023,
    "highlight": "Mauritanie",
    "worldCountries": 175,
    "faoFlag": "E",
    "definition": "Disponibilité alimentaire de thé (y compris maté), FAOSTAT FBS 2023, « Food supply quantity (kg/capita/yr) » : ce n'est PAS une quantité importée.",
    "selectionNote": "12 pays non producteurs de thé ni de maté. « Mali » figure dans la liste du script d'origine mais est absent des données FAO : il n'est pas dans la figure et ne doit pas être ajouté.",
    "generatedBy": "presentation_web/tools/data/build_the-kg-hab.py"
  },
  "median": {
    "value": 0.41,
    "label": "médiane mondiale : 0,41 kg",
    "n": 175,
    "labelPos": {"x": 0.46, "row": -0.75}
  },
  "axis": {
    "x": {
      "min": 0,
      "max": 3.9,
      "ticks": [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5],
      "tickLabels": ["0,0", "0,5", "1,0", "1,5", "2,0", "2,5", "3,0", "3,5"],
      "label": "Thé disponible pour l'alimentation, kg par habitant et par an (2023)",
      "grid": true
    },
    "y": {"min": -1.1, "max": 11.5, "unit": "indice de ligne (0 = ligne du bas = France)"}
  },
  "countries": [
    {"name": "Mauritanie", "sourceName": "Mauritania", "value": 3.3, "label": "3,3", "order": 0, "row": 11, "role": "highlight", "rank": 17, "xMedian": 8.0},
    {"name": "Libye", "sourceName": "Libya", "value": 2.45, "label": "2,5", "order": 1, "row": 10, "role": "peer", "rank": 21, "xMedian": 6.0},
    {"name": "Irak", "sourceName": "Iraq", "value": 2.07, "label": "2,1", "order": 2, "row": 9, "role": "peer", "rank": 24, "xMedian": 5.0},
    {"name": "Maroc", "sourceName": "Morocco", "value": 1.62, "label": "1,6", "order": 3, "row": 8, "role": "peer", "rank": 27, "xMedian": 4.0},
    {"name": "Irlande", "sourceName": "Ireland", "value": 1.46, "label": "1,5", "order": 4, "row": 7, "role": "peer", "rank": 33, "xMedian": 3.6},
    {"name": "Royaume-Uni", "sourceName": "United Kingdom of Great Britain and Northern Ireland", "value": 1.23, "label": "1,2", "order": 5, "row": 6, "role": "peer", "rank": 40, "xMedian": 3.0},
    {"name": "Arabie saoudite", "sourceName": "Saudi Arabia", "value": 1.01, "label": "1,0", "order": 6, "row": 5, "role": "peer", "rank": 45, "xMedian": 2.5},
    {"name": "Égypte", "sourceName": "Egypt", "value": 0.76, "label": "0,8", "order": 7, "row": 4, "role": "peer", "rank": 57, "xMedian": 1.9},
    {"name": "Sénégal", "sourceName": "Senegal", "value": 0.55, "label": "0,6", "order": 8, "row": 3, "role": "peer", "rank": 69, "xMedian": 1.3},
    {"name": "Tunisie", "sourceName": "Tunisia", "value": 0.5, "label": "0,5", "order": 9, "row": 2, "role": "peer", "rank": 73, "xMedian": 1.2},
    {"name": "Algérie", "sourceName": "Algeria", "value": 0.46, "label": "0,5", "order": 10, "row": 1, "role": "peer", "rank": 81, "xMedian": 1.1},
    {"name": "France", "sourceName": "France", "value": 0.21, "label": "0,2", "order": 11, "row": 0, "role": "peer", "rank": 119, "xMedian": 0.5}
  ],
  "facts": {
    "rank": 17,
    "ofCountries": 175,
    "xMedian": 8.0,
    "xMorocco": 2.0,
    "xUnitedKingdom": 2.7,
    "xSenegal": 6.0,
    "aheadCount": 16,
    "aheadNamed": [
      {"name": "Sri Lanka", "sourceName": "Sri Lanka", "value": 51.69, "rank": 1},
      {"name": "Kenya", "sourceName": "Kenya", "value": 34.78, "rank": 2},
      {"name": "Chine", "sourceName": "China, mainland", "value": 10.82, "rank": 6},
      {"name": "Turquie", "sourceName": "Türkiye", "value": 19.98, "rank": 5}
    ],
    "sugar": {"kgPerCapita": 37.5, "rank": 21, "ofCountries": 176, "median": 24.7, "xMedian": 1.5}
  },
  "panelOriginal": {
    "inCanva": false,
    "heading": "Ce qu'il faut retenir",
    "kpi": "17e / 175",
    "kpiLabel": "rang mondial du thé disponible par habitant (2023)",
    "points": [
      {"lead": "Devant nous :", "text": "presque uniquement des pays producteurs (Sri Lanka, Kenya, Chine, Turquie…)."},
      {"lead": "Thé :", "text": "2,0 × le Maroc, 2,7 × le Royaume-Uni."},
      {"lead": "Sucre :", "text": "37,5 kg/hab., 21e sur 176, 1,5 × la médiane mondiale."}
    ]
  }
};
