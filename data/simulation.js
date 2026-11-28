/* ATAY — données de la slide « simulation » (slide « extra », slide 19 du livrable d'origine) : En 2030, la facture pourrait aller de 239 à 424 M USD selon le seul cours du sucre
   Figure d'origine : figures/f16_simulation_2030.png (fonction g_simulation() de src/04_graphiques.py).
   Généré par tools/data/build_simulation.py le 2026-11-27 — NE PAS ÉDITER À LA MAIN (relancer le script).
   Sources et colonnes :
     - data_prep/resultats.json : simulation_2030.{population_2030, population_2025_wpp, sucre_kg_hab, the_kg_hab, ratio_prix_import_sur_mondial,
       the_vu_usd_kg, annee_prix_bas, annee_prix_haut, scenarios.*, sensibilite_10pct_prix_musd, total_2024_musd, hypotheses} ;
       fournisseurs.{the,sucre}.premier_par_an['2024'] (encadré)
     - data_prep/commerce_annuel.csv (import_kg_hab_calc, ratio_valeur_unitaire_sur_prix_mondial_calc, valeur_usd, quantite_t) : recalcul
       complet de la simulation et facture 2024 observée
     - data_prep/prix_mondiaux_annuels.csv (sucre_monde_usd_kg, 2015–2025) : cours mondial du sucre (bas = min, central = moyenne, haut = max)
     - data_brut/wpp2024_population_age5_MRT.csv (PopTotal par classe d'âge) : contrôle de la population 2030
   Lecture : bars[] = les 4 barres DE GAUCHE À DROITE (observed puis low, central, high) ; value = hauteur tracée (M USD, entier) ;
   value_label = texte exact de la figure ; tick_lines = lignes du libellé d'axe ; style = remplissage, contour, hachure, couleur d'étiquette ;
   sugar_musd + tea_musd = décomposition (entiers pour 2030, 1 décimale pour 2024) ; exact = valeurs non arrondies (M USD) ; usd = dollars AU CENTIME ;
   assumptions = hypothèses, en PLEINE précision (exact) avec les séries annuelles by_year dont elles sont les moyennes ;
   world_sugar_price = cours mondial annuel (d'où viennent bas/haut/central) ; meta.texts = titre, sous-titre, source et encadré d'origine.
   RECALCUL : population_2030 × moyenne(sugar_kg_per_capita.by_year) × cours (min | moyenne | max de world_sugar_price) × moyenne(import_price_ratio.by_year)
   = sucre ; population_2030 × moyenne(tea_kg_per_capita.by_year) × Σ value_usd ÷ (Σ quantity_t × 1000) = thé ; ces opérations redonnent bars[].usd à
   moins d'un demi-centime (contrôlé par build_simulation.py en Python ET en JavaScript).
   Spécification complète : tools/reference/chart_specs/simulation.md */
(window.ATAY = window.ATAY || {}).data = window.ATAY.data || {};  window.ATAY.data['simulation'] = {
  "meta": {
    "id": "simulation",
    "canva": null,
    "tier": "extra",
    "original_slide": 19,
    "figure": "f16_simulation_2030",
    "title": "En 2030, la facture pourrait aller de 239 à 424 M USD selon le seul cours du sucre",
    "unit": "millions de dollars US courants (M USD)",
    "badge": "SIMULATION — pas une prévision",
    "axes": {
      "x": {"type": "category", "bar_width": 0.62, "domain": [-0.491, 3.491]},
      "y": {"domain": [0, 480], "ticks": [0, 100, 200, 300, 400], "label": "facture thé + sucre, millions USD courants", "grid": true}
    },
    "value_label_offset": 9,
    "texts": {
      "title": "En 2030, la facture pourrait aller de 239 à 424 M USD selon le seul cours du sucre",
      "subtitle": "Facture thé + sucre en 2030 selon trois niveaux du cours mondial du sucre, à consommation par habitant inchangée (6,1 M d'habitants)",
      "source": "SIMULATION de l'auteur\u00a0: population ONU WPP 2024 (variante moyenne) × importations par habitant 2023–2025 × prix du sucre (Pink Sheet 2015–2025) × ratio import/mondial 2020–2025. USD courants.",
      "kpi": {"value": "+28 M", "label": "USD par an pour +10\u00a0% sur le cours mondial du sucre"},
      "points": [
        {"lead": "Prix\u00a0:", "text": "le cours a varié de 276 à 516 USD/t entre 2018 et 2023."},
        {"lead": "Concentration\u00a0:", "text": "un fournisseur pour 98\u00a0% du thé, un pour 92\u00a0% du sucre (2024)."},
        {"lead": "Mesure\u00a0:", "text": "valeurs douanières fragiles (rupture 2020, écart miroir du thé)\u00a0: le risque est mal suivi."}
      ],
      "present_in_canva": []
    },
    "sources": [
      {
        "file": "data_prep/resultats.json",
        "keys": ["simulation_2030.*", "fournisseurs.{the,sucre}.premier_par_an['2024']"],
        "role": "valeurs tracées (arrondies à l'entier), hypothèses, sensibilité ; parts du premier fournisseur (encadré)"
      },
      {
        "file": "data_prep/commerce_annuel.csv",
        "filter": "produit in ('the','sucre')",
        "columns": ["import_kg_hab_calc", "ratio_valeur_unitaire_sur_prix_mondial_calc", "valeur_usd", "quantite_t"],
        "role": "recalcul complet de la simulation (formules de src/03_analyser.py) ; facture 2024 observée = valeur_usd thé + sucre"
      },
      {
        "file": "data_prep/prix_mondiaux_annuels.csv",
        "columns": ["annee", "sucre_monde_usd_kg"],
        "role": "cours mondial du sucre 2015–2025 : prix bas = minimum (2018), central = moyenne, haut = maximum (2023)"
      },
      {"file": "data_brut/wpp2024_population_age5_MRT.csv", "columns": ["Time", "PopTotal"], "role": "contrôle de la population 2030 (somme des classes d'âge ; écart d'arrondi ≤ 5 habitants)"}
    ],
    "notes": [
      "Quatre barres : 2024 observé (pleine, vert foncé) puis trois scénarios 2030 HACHURÉS (fond beige, hachures « / » et contour de la couleur du scénario : olive pour bas et central, orange pour haut).",
      "Étiquette au-dessus de chaque barre : « 352 M USD », « 239 M USD »… (espace simple avant « M USD ») ; couleurs : observé vert foncé, bas et central olive, haut orange. « SIMULATION — pas une prévision » en haut à gauche, orange et en gras.",
      "Libellés d'axe sur deux lignes, retours à la ligne EXACTS de la figure (le scénario central coupe après « prix » : « 2030 · prix / central (moy.) »).",
      "Les valeurs tracées sont arrondies à l'entier (239 = 212 + 27 ; 308 = 281 + 27 ; 424 = 397 + 27) ; exact = valeurs non arrondies. Le thé vaut 27 M USD dans les trois scénarios : seul le cours du sucre varie.",
      "Titre d'origine : « …selon le seul cours du sucre » (sans « mondial » ; « cours mondial du sucre » figure dans le sous-titre).",
      "Le scénario central (308) est inférieur à 2024 (352) : le cours mondial moyen 2015–2025 (0,365 USD/kg) est inférieur à celui de 2024 (0,449 USD/kg), malgré 6,1 M d'habitants en 2030 contre 5,3 M en 2025. Ce n'est pas une prévision de baisse.",
      "La population 2030 (6 062 528) vient d'un fichier ONU hors du dépôt (MauriData) : valeur de resultats.json, recoupée avec data_brut (écart ≤ 5 habitants).",
      "Hypothèses (assumptions) : consommation par habitant inchangée (moyenne 2023–2025), prix d'import du sucre = cours mondial × 1,46 (ratio moyen 2020–2025), thé à 1,24 USD/kg (valeur unitaire déclarée moyenne 2020–2025), dollars courants.",
      "Recalcul au centime : assumptions.*.exact sont en pleine précision (les anciens arrondis à 6 décimales faisaient perdre jusqu'à 240 USD) et assumptions.*.by_year donnent les séries annuelles dont ce sont les moyennes ; bars[].usd = dollars au centime.",
      "Le 2024 « observé » n'est pas un scénario « prix 2024 » : il porte les quantités et la valeur unitaire réellement observées en 2024. Le comparer aux scénarios 2030 ne mesure pas un effet prix seul."
    ],
    "generated": "2026-11-27",
    "script": "tools/data/build_simulation.py",
    "figure_code": {"file": "src/04_graphiques.py", "function": "g_simulation", "sha256_12": "9c413010f8e6"}
  },
  "bars": [
    {
      "id": "observed",
      "kind": "observed",
      "scenario": null,
      "tick_lines": ["2024", "(observé)"],
      "year": 2024,
      "price_year": null,
      "value": 352,
      "value_label": "352 M USD",
      "sugar_musd": 330.4,
      "tea_musd": 21.4,
      "exact": {"sugar": 330.394041, "tea": 21.433734, "total": 351.827775},
      "usd": {"sugar": 330394041.31, "tea": 21433734.07, "total": 351827775.39},
      "world_price_usd_kg": null,
      "world_price_usd_t": null,
      "world_price_exact_usd_kg": null,
      "style": {"fill": "#086536", "stroke": null, "stroke_width_pt": null, "hatch": null, "value_color": "#086536"},
      "role": "reference"
    },
    {
      "id": "low",
      "kind": "scenario",
      "scenario": "bas",
      "tick_lines": ["2030 · prix bas", "(niveau 2018)"],
      "year": 2030,
      "price_year": 2018,
      "value": 239,
      "value_label": "239 M USD",
      "sugar_musd": 212,
      "tea_musd": 27,
      "exact": {"sugar": 211.718946, "tea": 26.827044, "total": 238.54599},
      "usd": {"sugar": 211718945.73, "tea": 26827044.21, "total": 238545989.94},
      "world_price_usd_kg": 0.276,
      "world_price_usd_t": 276,
      "world_price_exact_usd_kg": 0.2756142436666667,
      "style": {"fill": "#F4F2E8", "stroke": "#6E963D", "stroke_width_pt": 1.4, "hatch": "////", "value_color": "#6E963D"},
      "role": "range_end"
    },
    {
      "id": "central",
      "kind": "scenario",
      "scenario": "central",
      "tick_lines": ["2030 · prix", "central (moy.)"],
      "year": 2030,
      "price_year": null,
      "value": 308,
      "value_label": "308 M USD",
      "sugar_musd": 281,
      "tea_musd": 27,
      "exact": {"sugar": 280.759629, "tea": 26.827044, "total": 307.586673},
      "usd": {"sugar": 280759628.95, "tea": 26827044.21, "total": 307586673.16},
      "world_price_usd_kg": 0.365,
      "world_price_usd_t": 365,
      "world_price_exact_usd_kg": 0.3654909224999999,
      "style": {"fill": "#F4F2E8", "stroke": "#6E963D", "stroke_width_pt": 1.4, "hatch": "////", "value_color": "#6E963D"},
      "role": "middle"
    },
    {
      "id": "high",
      "kind": "scenario",
      "scenario": "haut",
      "tick_lines": ["2030 · prix haut", "(niveau 2023)"],
      "year": 2030,
      "price_year": 2023,
      "value": 424,
      "value_label": "424 M USD",
      "sugar_musd": 397,
      "tea_musd": 27,
      "exact": {"sugar": 396.736635, "tea": 26.827044, "total": 423.563679},
      "usd": {"sugar": 396736635.27, "tea": 26827044.21, "total": 423563679.48},
      "world_price_usd_kg": 0.516,
      "world_price_usd_t": 516,
      "world_price_exact_usd_kg": 0.5164689786666666,
      "style": {"fill": "#F4F2E8", "stroke": "#B9782D", "stroke_width_pt": 1.4, "hatch": "////", "value_color": "#B9782D"},
      "role": "range_end"
    }
  ],
  "assumptions": {
    "population_2030": {"value": 6062528, "source": "ONU, World Population Prospects 2024, variante moyenne, 1er juillet 2030"},
    "population_2025": {"value": 5315065, "source": "ONU, World Population Prospects 2024, variante moyenne, 1er juillet 2025"},
    "sugar_kg_per_capita": {
      "value": 86.5,
      "exact": 86.49113855153355,
      "window": [2023, 2025],
      "by_year": [{"year": 2023, "kg": 75.53627876942706}, {"year": 2024, "kg": 98.42577361567456}, {"year": 2025, "kg": 85.51136326949906}],
      "what": "importations de sucre par habitant (kg/hab.), moyenne 2023–2025 de by_year"
    },
    "tea_kg_per_capita": {
      "value": 3.56,
      "exact": 3.5632753410362956,
      "window": [2023, 2025],
      "by_year": [{"year": 2023, "kg": 3.449946032218198}, {"year": 2024, "kg": 3.547584291778825}, {"year": 2025, "kg": 3.692295699111864}],
      "what": "importations de thé par habitant (kg/hab.), moyenne 2023–2025 de by_year"
    },
    "import_price_ratio": {
      "value": 1.46,
      "exact": 1.46498336462152,
      "window": [2020, 2025],
      "by_year": [
        {"year": 2020, "ratio": 1.3968179724483938},
        {"year": 2021, "ratio": 1.3543325889425124},
        {"year": 2022, "ratio": 1.6142400266857089},
        {"year": 2023, "ratio": 1.5403338748807147},
        {"year": 2024, "ratio": 1.4475083060656113},
        {"year": 2025, "ratio": 1.4366674187061794}
      ],
      "what": "prix unitaire déclaré à l'import du sucre ÷ cours mondial de la même année, moyenne 2020–2025 de by_year"
    },
    "tea_unit_value_usd_kg": {
      "value": 1.24,
      "exact": 1.2418515540988844,
      "window": [2020, 2025],
      "by_year": [
        {"year": 2020, "value_usd": 19481365.966, "quantity_t": 15805.6285},
        {"year": 2021, "value_usd": 24289741.65, "quantity_t": 18659.337},
        {"year": 2022, "value_usd": 22736628.963, "quantity_t": 17424.0784},
        {"year": 2023, "value_usd": 22426259.095, "quantity_t": 17327.1504},
        {"year": 2024, "value_usd": 21433734.073, "quantity_t": 18338.8645},
        {"year": 2025, "value_usd": 22733734.09, "quantity_t": 19624.79164}
      ],
      "what": "valeur unitaire déclarée du thé (USD/kg) = Σ value_usd ÷ (Σ quantity_t × 1000), 2020–2025"
    },
    "world_price_window": [2015, 2025],
    "world_price_rule": {"bas": "minimum 2015–2025 (niveau 2018)", "central": "moyenne 2015–2025", "haut": "maximum 2015–2025 (niveau 2023)"},
    "world_price_scenarios_usd_kg": {"bas": 0.2756142436666667, "central": 0.3654909224999999, "haut": 0.5164689786666666},
    "currency": "dollars US courants ; taux de change non simulé",
    "formula": "sucre = population 2030 × kg de sucre par habitant × cours mondial × ratio import/mondial ; thé = population 2030 × kg de thé par habitant × valeur unitaire déclarée du thé ; total = sucre + thé ; consommation par habitant inchangée",
    "text": "Population ONU WPP 2024 (variante moyenne) ; importations par habitant = moyenne 2023–2025 ; prix import du sucre = prix mondial × ratio moyen 2020–2025 ; thé au prix unitaire déclaré moyen 2020–2025 ; dollars courants, taux de change non simulé."
  },
  "sensitivity": {"pct": 10, "musd": 28, "exact": 28.075963, "usd": 28075962.89, "what": "facture supplémentaire par an pour +10 % sur le cours mondial du sucre (scénario central)"},
  "world_sugar_price": [
    {"year": 2015, "usd_per_kg": 0.2962641843333333},
    {"year": 2016, "usd_per_kg": 0.3980625128333333},
    {"year": 2017, "usd_per_kg": 0.3531250085},
    {"year": 2018, "usd_per_kg": 0.2756142436666667, "scenario": "bas"},
    {"year": 2019, "usd_per_kg": 0.28002348366666663},
    {"year": 2020, "usd_per_kg": 0.2831283235},
    {"year": 2021, "usd_per_kg": 0.389556354},
    {"year": 2022, "usd_per_kg": 0.40783632816666665},
    {"year": 2023, "usd_per_kg": 0.5164689786666666, "scenario": "haut"},
    {"year": 2024, "usd_per_kg": 0.4486034263333334},
    {"year": 2025, "usd_per_kg": 0.3717173038333333}
  ]
};
