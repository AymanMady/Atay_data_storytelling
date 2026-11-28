/* ATAY — données de la slide « fournisseurs » (Canva 16) : Deux fournisseurs dominent : la Chine pour le thé, le Brésil pour le sucre
   Figure d'origine : figures/f08_carte_fournisseurs.png (fonction g_carte() de src/04_graphiques.py) ; image PPTX : tools/reference/charts/canva_slide16_chart_image19.png.
   Généré par tools/data/build_fournisseurs.py le 2026-11-27 — NE PAS MODIFIER À LA MAIN (relancer le script).
   Sources et colonnes :
     - data_prep/fournisseurs_par_pays.csv : annee, produit, pays, iso3, valeur_usd (cumul 2020–2025 par produit/pays, seuil > 10 M USD)
     - data_prep/resultats.json : fournisseurs.{the,sucre}.cumul_2020_2025_{musd,parts_pct}, fournisseurs.the.cumul_2015_2025_parts_pct,
       facture.{the,sucre}_cumul_2020_2025_musd (recoupements)
     - src/04_graphiques.py::g_carte : points d'ancrage (lon, lat), courbes arc3, épaisseurs, étiquettes — lus dans la figure elle-même
     - tools/reference/pptx_unzipped/ppt/slides/slide16.xml : titre et boîte de l'image sur la slide Canva
   Lecture : flows[] = un flux par fournisseur > 10 M USD, du plus grand au plus petit (= ordre de dessin) ; valueUsd = valeur brute,
   sharePct = part du total du produit (tous fournisseurs) ; xy / curve.d / label.* sont en POINTS de la figure (viewBox 0 0 604.8 327.6,
   y vers le bas) ; projection.d3 donne scale/translate pour projeter le fond de carte (ATAY.data.world) dans le même espace ;
   canva.picture.viewBoxPt = portion de la figure visible sur la slide Canva. label.lines = textes exacts de la figure (U+00A0 avant %,
   U+202F milliers). original = textes de la version d'origine absents de la slide Canva (utiles aux info-bulles).
   Spécification complète : tools/reference/chart_specs/fournisseurs.md */
(window.ATAY = window.ATAY || {}).data = window.ATAY.data || {};  window.ATAY.data['fournisseurs'] = {
  "meta": {
    "id": "fournisseurs",
    "canva": 16,
    "figure": "f08_carte_fournisseurs",
    "title": "Deux fournisseurs dominent : la Chine pour le thé, le Brésil pour le sucre",
    "unit": "millions de dollars US courants (M USD), valeur importée cumulée 2020–2025 (valeurs déclarées par la Mauritanie)",
    "shareDefinition": "part = valeur du fournisseur / valeur totale importée du même produit sur 2020–2025 (tous fournisseurs), en %",
    "period": {
      "from": 2020,
      "to": 2025,
      "provisionalYear": 2025
    },
    "thresholdMusd": 10,
    "thresholdRule": "fournisseur retenu si valeur cumulée > 10 000 000 USD (strict) ; Maroc (9,94 M USD, sucre) est exclu",
    "products": {
      "tea": {
        "label": "thé",
        "hs": "0902",
        "csv": "the",
        "color": "#086536"
      },
      "sugar": {
        "label": "sucre",
        "hs": "1701",
        "csv": "sucre",
        "color": "#6E963D"
      }
    },
    "colors": {
      "tea": "#086536",
      "sugar": "#6E963D",
      "supplierCountry": "#AFC49A",
      "mauritania": "#B9782D",
      "world": "#DEDACB",
      "countryOutline": "#F4F2E8",
      "outlineWidthPt": 0.4,
      "text": "#171717",
      "note": "#5E5B52"
    },
    "drawOrder": ["fond de carte monde (variante Canva seulement : #DEDACB, contour #F4F2E8 0,4 pt)", "pays fournisseurs (#AFC49A, même contour)", "Mauritanie (#B9782D, même contour)", "flux, du plus grand au plus petit (zorder 3 ; alpha 0,85, bouts ronds)", "étiquettes puis note (texte, zorder 3, dessinés après les flux)", "points d'origine (zorder 4 : AU-DESSUS des flux et des étiquettes)"],
    "variants": {
      "figurePng": "figures/f08_carte_fournisseurs.png (code actuel de g_carte) : pays fournisseurs et Mauritanie seulement, SANS fond de carte, fond transparent",
      "canvaImage": "image de la slide Canva 16 : même figure AVEC le fond de carte monde (pays #DEDACB, contour #F4F2E8) ; c'est ce que voit l'auteur",
      "recommended": "canvaImage : la slide web reproduit la slide Canva (fond de carte compris)"
    },
    "alt": "Carte du monde : flux d'importation vers la Mauritanie, valeur cumulée 2020–2025, épaisseur du trait proportionnelle à la valeur. Thé : Chine, 131 millions de dollars, 98\u00a0% du thé importé. Sucre : Brésil, 1\u202f041 millions de dollars, 69\u00a0% ; Guatemala 12\u00a0% ; Algérie 8\u00a0% ; Inde 3\u00a0% ; France 2\u00a0% ; Émirats arabes unis 2\u00a0% ; Pologne 1\u00a0% ; Nicaragua 1\u00a0% (fournisseurs de plus de 10 millions de dollars).",
    "original": {
      "subtitle": "Valeur importée cumulée 2020–2025 par pays d'origine (millions USD et part du total), fournisseurs de plus de 10 M USD",
      "source": "UN Comtrade, déclarations de la Mauritanie (HS 0902, 1701), consulté le 16/11/2026 ; valeurs cumulées 2020–2025 (période comparable). Fond de carte : Natural Earth. Parts calculées par l'auteur.",
      "kpi": {
        "value": "98\u00a0%",
        "label": "du thé importé vient de Chine (valeur, 2015–2025)"
      },
      "bullets": [
        {"title": "Thé :", "text": "la Chine est le premier fournisseur chaque année depuis 2013 ; tous les autres pays réunis : moins de 2\u00a0% sur 2015–2025."},
        {"title": "Sucre :", "text": "Brésil 69\u00a0%, Guatemala 12\u00a0%, Algérie 8\u00a0% : 3 pays = 90\u00a0% de la facture."},
        {"title": null, "text": "Nos deux produits du quotidien viennent de l'autre bout du monde."}
      ],
      "note": "Textes de la version d'origine (21 slides) ; la slide Canva 16 ne garde que le titre et l'image de la carte."
    },
    "sources": [
      {
        "file": "data_prep/fournisseurs_par_pays.csv",
        "filter": "annee 2020–2025, groupé par (produit, pays, iso3)",
        "columns": ["valeur_usd"]
      },
      {
        "file": "data_prep/resultats.json",
        "keys": ["fournisseurs.*.cumul_2020_2025_musd", "fournisseurs.*.cumul_2020_2025_parts_pct", "fournisseurs.the.cumul_2015_2025_parts_pct", "facture.*_cumul_2020_2025_musd"]
      },
      {
        "file": "src/04_graphiques.py",
        "function": "g_carte",
        "what": "géométrie : ancres, étiquettes, courbes, épaisseurs"
      },
      {
        "file": "tools/reference/pptx_unzipped/ppt/slides/slide16.xml",
        "what": "titre et boîte de l'image sur la slide Canva"
      }
    ],
    "generated": "2026-11-27",
    "script": "tools/data/build_fournisseurs.py"
  },
  "figure": {
    "file": "figures/f08_carte_fournisseurs.png",
    "dpi": 220,
    "sizePt": [604.8, 327.6],
    "sizePx": [1848, 1001],
    "space": "pt de la figure : origine en haut à gauche, y vers le bas ; 1 pt = 220/72 px du PNG ; = unités du viewBox « 0 0 604.8 327.6 »",
    "axesPt": {
      "x": 30.832,
      "y": 45.278,
      "w": 570.968,
      "h": 237.044
    },
    "clip": "polygones, flux et points sont écrêtés au rectangle axesPt ; les étiquettes et la note ne le sont pas",
    "curves": "flows[].curve.d = chemin exact dessiné par matplotlib (courbe de Bézier quadratique « M x,y Q cx,cy x,y » raccourcie de 2 pt à chaque bout) ; curve.nominalControl = point de contrôle arc3 avant raccourcissement : milieu + (\u2212rad·dy, +rad·dx) en pt, y vers le bas ; rad = +0,25 si l'origine est à l'est de la Mauritanie, \u22120,25 sinon",
    "figureCode": {
      "file": "src/04_graphiques.py",
      "function": "g_carte",
      "sha256_12": "3d45905a855f"
    },
    "driftCheck": {
      "pixelsDifferentFromPng": 0
    }
  },
  "projection": {
    "name": "Equal Earth (Greenwich)",
    "crs": "EPSG:8857",
    "d3Equivalent": "d3.geoEqualEarth",
    "frameMeters": {
      "xmin": -12200000.0,
      "xmax": 15500000.0,
      "ymin": -4600000.0,
      "ymax": 6900000.0
    },
    "ptPerMeter": 2.06125621e-05,
    "d3": {
      "scale": 131.3131,
      "translate": [282.3174, 187.5558],
      "usage": "d3.geoEqualEarth().scale(scale).translate(translate)([lon, lat]) → pt de la figure (viewBox 604,8 × 327,6)",
      "maxErrorPt": 0.429,
      "rmsErrorPt": 0.237,
      "fitPoints": 15604,
      "note": "d3 est sphérique, EPSG:8857 ellipsoïdal : écart max 0.43 pt (≈ 1.0 px de slide) dans le cadre ; les ancres (xy) des flux et des étiquettes sont, elles, EXACTES (lues dans matplotlib)."
    }
  },
  "canva": {
    "slide": 16,
    "title": {
      "text": "Deux fournisseurs dominent : la Chine pour le thé, le Brésil pour le sucre",
      "box": {
        "x": 198.1,
        "y": 43.35,
        "w": 1523.8,
        "h": 158.68
      },
      "fontPx": 70.96,
      "lineHeightPx": 79.48,
      "align": "center",
      "font": "Vidaloka",
      "color": "#000000"
    },
    "picture": {
      "image": "tools/reference/charts/canva_slide16_chart_image19.png",
      "imagePx": [728, 343],
      "boxPx": {
        "x": 293.25,
        "y": 266.27,
        "w": 1406.73,
        "h": 563.07
      },
      "cropBottomPct": 17.709,
      "pxPerPt": 2.3259,
      "cropTopPt": 42.78,
      "viewBoxPt": [0, 42.78, 604.8, 242.082],
      "transform": "x_slide = boxPx.x + pxPerPt·x_pt ; y_slide = boxPx.y + pxPerPt·(y_pt \u2212 cropTopPt)   (précision ≈ 1,5 px)",
      "note": "L'image PPTX est la figure ENTIÈRE réduite à 728 px de large, rognée de ≈ 42,8 pt en haut (marge transparente) ; la forme n'en montre que les 84,95 % supérieurs (cropBottomPct = 17,709 % de dépassement en bas)."
    }
  },
  "totals": {
    "tea": {
      "valueUsd": 133101463.83600001,
      "valueMusd": 133.10146383600002
    },
    "sugar": {
      "valueUsd": 1502860202.666,
      "valueMusd": 1502.8602026659999
    },
    "note": "Dénominateur des parts : valeur totale importée du produit sur 2020–2025, TOUS fournisseurs (pas seulement ceux > 10 M USD)"
  },
  "mauritania": {
    "iso3": "MRT",
    "country": "Mauritanie",
    "origin": {
      "lon": -10.5,
      "lat": 20.3,
      "xyMeters": [-976159.65, 2580706.11]
    },
    "xy": [262.184, 134.309],
    "color": "#B9782D",
    "label": {
      "lines": ["Mauritanie"],
      "x": 270.184,
      "baselines": [158.309],
      "anchor": "start",
      "fontPt": 11.0,
      "weight": "bold",
      "color": "#B9782D",
      "linePitchPt": null,
      "bboxPt": [270.184, 150.128, 325.493, 160.624],
      "offsetPt": [8.0, 24.0]
    }
  },
  "flows": [
    {
      "rank": 1,
      "iso3": "BRA",
      "country": "Brésil",
      "product": "sugar",
      "productCsv": "sucre",
      "valueUsd": 1040829536.473,
      "valueMusd": 1040.829536473,
      "sharePct": 69.25657720036898,
      "productRank": 1,
      "origin": {
        "lon": -50.0,
        "lat": -11.0,
        "xyMeters": [-4748257.4, -1409008.3]
      },
      "xy": [184.431, 216.548],
      "curve": {
        "rad": -0.25,
        "d": "M185.023,214.636 Q203.390,156.597 260.310,135.007",
        "points": [[185.023, 214.636], [203.39, 156.597], [260.31, 135.007]],
        "nominalControl": [202.748, 155.99]
      },
      "stroke": {
        "widthPt": 9.8,
        "alpha": 0.85,
        "cap": "round",
        "color": "#6E963D"
      },
      "dot": {
        "rPt": 3.0,
        "fillRadiusPt": 2.5,
        "strokeWidthPt": 1.0,
        "color": "#6E963D"
      },
      "label": {
        "lines": ["Brésil — sucre", "1\u202f041 M USD · 69\u00a0%"],
        "x": 184.431,
        "baselines": [239.656, 251.084],
        "anchor": "middle",
        "fontPt": 10.5,
        "weight": "bold",
        "color": "#171717",
        "linePitchPt": 11.428,
        "bboxPt": [136.649, 231.015, 232.213, 254.081],
        "offsetPt": [0.0, 26.0]
      },
      "yearlyUsd": {
        "2020": 72526889.997,
        "2021": 75973965.85,
        "2022": 191150112.519,
        "2023": 195871903.398,
        "2024": 303594391.35,
        "2025": 201712273.359
      }
    },
    {
      "rank": 2,
      "iso3": "GTM",
      "country": "Guatemala",
      "product": "sugar",
      "productCsv": "sucre",
      "valueUsd": 185115961.306,
      "valueMusd": 185.115961306,
      "sharePct": 12.317576909523147,
      "productRank": 2,
      "origin": {
        "lon": -90.3,
        "lat": 15.5,
        "xyMeters": [-8501295.68, 1979333.64]
      },
      "xy": [107.072, 146.705],
      "curve": {
        "rad": -0.25,
        "d": "M108.789,145.679 Q181.600,102.613 260.327,133.569",
        "points": [[108.789, 145.679], [181.6, 102.613], [260.327, 133.569]],
        "nominalControl": [181.529, 101.729]
      },
      "stroke": {
        "widthPt": 2.401,
        "alpha": 0.85,
        "cap": "round",
        "color": "#6E963D"
      },
      "dot": {
        "rPt": 3.0,
        "fillRadiusPt": 2.5,
        "strokeWidthPt": 1.0,
        "color": "#6E963D"
      },
      "label": {
        "lines": ["Guatemala — sucre", "185 M USD · 12\u00a0%"],
        "x": 101.072,
        "baselines": [133.709, 145.137],
        "anchor": "end",
        "fontPt": 10.5,
        "weight": "bold",
        "color": "#171717",
        "linePitchPt": 11.428,
        "bboxPt": [2.562, 125.277, 101.072, 148.133],
        "offsetPt": [-6.0, -10.0]
      },
      "yearlyUsd": {
        "2020": 21870221.292,
        "2021": 33047129.7,
        "2022": 80814730.449,
        "2023": 18918469.881,
        "2024": 4846468.983,
        "2025": 25618941.001
      }
    },
    {
      "rank": 3,
      "iso3": "CHN",
      "country": "Chine",
      "product": "tea",
      "productCsv": "the",
      "valueUsd": 130533598.557,
      "valueMusd": 130.533598557,
      "sharePct": 98.07074602713311,
      "productRank": 1,
      "origin": {
        "lon": 104.0,
        "lat": 33.0,
        "xyMeters": [9191652.63, 4119238.05]
      },
      "xy": [471.769, 102.596],
      "curve": {
        "rad": 0.25,
        "d": "M469.863,101.986 Q359.181,66.935 263.823,133.163",
        "points": [[469.863, 101.986], [359.181, 66.935], [263.823, 133.163]],
        "nominalControl": [359.048, 66.057]
      },
      "stroke": {
        "widthPt": 1.929,
        "alpha": 0.85,
        "cap": "round",
        "color": "#086536"
      },
      "dot": {
        "rPt": 3.0,
        "fillRadiusPt": 2.5,
        "strokeWidthPt": 1.0,
        "color": "#086536"
      },
      "label": {
        "lines": ["Chine — thé", "131 M USD · 98\u00a0%"],
        "x": 471.769,
        "baselines": [85.705, 97.133],
        "anchor": "middle",
        "fontPt": 10.5,
        "weight": "bold",
        "color": "#086536",
        "linePitchPt": 11.428,
        "bboxPt": [427.914, 77.063, 515.623, 100.13],
        "offsetPt": [0.0, -14.0]
      },
      "yearlyUsd": {
        "2020": 19260881.458,
        "2021": 24063059.17,
        "2022": 21942385.366,
        "2023": 21981797.139,
        "2024": 21067038.944,
        "2025": 22218436.48
      }
    },
    {
      "rank": 4,
      "iso3": "DZA",
      "country": "Algérie",
      "product": "sugar",
      "productCsv": "sucre",
      "valueUsd": 125186399.356,
      "valueMusd": 125.18639935600001,
      "sharePct": 8.329876533687266,
      "productRank": 3,
      "origin": {
        "lon": 3.0,
        "lat": 28.5,
        "xyMeters": [270738.77, 3584668.84]
      },
      "xy": [287.886, 113.615],
      "curve": {
        "rad": 0.25,
        "d": "M285.942,114.083 Q270.397,118.202 263.056,132.510",
        "points": [[285.942, 114.083], [270.397, 118.202], [263.056, 132.51]],
        "nominalControl": [269.861, 117.537]
      },
      "stroke": {
        "widthPt": 1.882,
        "alpha": 0.85,
        "cap": "round",
        "color": "#6E963D"
      },
      "dot": {
        "rPt": 3.0,
        "fillRadiusPt": 2.5,
        "strokeWidthPt": 1.0,
        "color": "#6E963D"
      },
      "label": {
        "lines": ["Algérie 8\u00a0%"],
        "x": 293.886,
        "baselines": [108.216],
        "anchor": "start",
        "fontPt": 9.5,
        "weight": "normal",
        "color": "#171717",
        "linePitchPt": null,
        "bboxPt": [293.886, 101.016, 341.995, 110.215],
        "offsetPt": [6.0, -8.0]
      },
      "yearlyUsd": {
        "2020": 34053533.501,
        "2021": 38428207.55,
        "2022": 25372160.584,
        "2023": 23437697.727,
        "2024": 2920575.549,
        "2025": 974224.445
      }
    },
    {
      "rank": 5,
      "iso3": "IND",
      "country": "Inde",
      "product": "sugar",
      "productCsv": "sucre",
      "valueUsd": 42915316.74,
      "valueMusd": 42.91531674,
      "sharePct": 2.855576098420222,
      "productRank": 4,
      "origin": {
        "lon": 79.0,
        "lat": 22.0,
        "xyMeters": [7305637.22, 2791535.14]
      },
      "xy": [432.893, 129.964],
      "curve": {
        "rad": 0.25,
        "d": "M431.080,129.123 Q346.475,90.346 263.954,133.377",
        "points": [[431.08, 129.123], [346.475, 90.346], [263.954, 133.377]],
        "nominalControl": [346.452, 89.459]
      },
      "stroke": {
        "widthPt": 1.171,
        "alpha": 0.85,
        "cap": "round",
        "color": "#6E963D"
      },
      "dot": {
        "rPt": 3.0,
        "fillRadiusPt": 2.5,
        "strokeWidthPt": 1.0,
        "color": "#6E963D"
      },
      "label": {
        "lines": ["Inde 3\u00a0%"],
        "x": 432.893,
        "baselines": [150.422],
        "anchor": "middle",
        "fontPt": 9.5,
        "weight": "normal",
        "color": "#171717",
        "linePitchPt": null,
        "bboxPt": [414.238, 143.506, 451.547, 152.422],
        "offsetPt": [0.0, 18.0]
      },
      "yearlyUsd": {
        "2020": 0.0,
        "2021": 0.0,
        "2022": 0.0,
        "2023": 42915316.74,
        "2024": 0.0,
        "2025": 0.0
      }
    },
    {
      "rank": 6,
      "iso3": "FRA",
      "country": "France",
      "product": "sugar",
      "productCsv": "sucre",
      "valueUsd": 34608548.519,
      "valueMusd": 34.608548519,
      "sharePct": 2.302845498044738,
      "productRank": 5,
      "origin": {
        "lon": 2.4,
        "lat": 46.6,
        "xyMeters": [194941.22, 5636068.63]
      },
      "xy": [286.323, 71.331],
      "curve": {
        "rad": 0.25,
        "d": "M284.863,72.696 Q259.326,97.098 262.010,132.317",
        "points": [[284.863, 72.696], [259.326, 97.098], [262.01, 132.317]],
        "nominalControl": [258.509, 96.785]
      },
      "stroke": {
        "widthPt": 1.099,
        "alpha": 0.85,
        "cap": "round",
        "color": "#6E963D"
      },
      "dot": {
        "rPt": 3.0,
        "fillRadiusPt": 2.5,
        "strokeWidthPt": 1.0,
        "color": "#6E963D"
      },
      "label": {
        "lines": ["France 2\u00a0%"],
        "x": 286.323,
        "baselines": [65.789],
        "anchor": "middle",
        "fontPt": 9.5,
        "weight": "normal",
        "color": "#171717",
        "linePitchPt": null,
        "bboxPt": [261.941, 58.873, 310.705, 67.788],
        "offsetPt": [0.0, -8.0]
      },
      "yearlyUsd": {
        "2020": 4806692.923,
        "2021": 6287.87,
        "2022": 8249.959,
        "2023": 18122246.073,
        "2024": 11665071.694,
        "2025": 0.0
      }
    },
    {
      "rank": 7,
      "iso3": "ARE",
      "country": "Émirats arabes unis",
      "product": "sugar",
      "productCsv": "sucre",
      "valueUsd": 32949058.989,
      "valueMusd": 32.949058989,
      "sharePct": 2.192423415734211,
      "productRank": 6,
      "origin": {
        "lon": 54.3,
        "lat": 24.0,
        "xyMeters": [4987421.92, 3037894.41]
      },
      "xy": [385.109, 124.886],
      "curve": {
        "rad": 0.25,
        "d": "M383.253,124.142 Q321.358,99.748 263.905,133.291",
        "points": [[383.253, 124.142], [321.358, 99.748], [263.905, 133.291]],
        "nominalControl": [321.29, 98.866]
      },
      "stroke": {
        "widthPt": 1.085,
        "alpha": 0.85,
        "cap": "round",
        "color": "#6E963D"
      },
      "dot": {
        "rPt": 3.0,
        "fillRadiusPt": 2.5,
        "strokeWidthPt": 1.0,
        "color": "#6E963D"
      },
      "label": {
        "lines": ["É.A.U. 2\u00a0%"],
        "x": 391.109,
        "baselines": [139.977],
        "anchor": "start",
        "fontPt": 9.5,
        "weight": "normal",
        "color": "#171717",
        "linePitchPt": null,
        "bboxPt": [391.109, 131.795, 437.254, 141.976],
        "offsetPt": [6.0, 12.0]
      },
      "yearlyUsd": {
        "2020": 19141363.329,
        "2021": 13807695.66,
        "2022": 0.0,
        "2023": 0.0,
        "2024": 0.0,
        "2025": 0.0
      }
    },
    {
      "rank": 8,
      "iso3": "NIC",
      "country": "Nicaragua",
      "product": "sugar",
      "productCsv": "sucre",
      "valueUsd": 11808541.284,
      "valueMusd": 11.808541284,
      "sharePct": 0.785737839291521,
      "productRank": 7,
      "origin": {
        "lon": -85.0,
        "lat": 12.8,
        "xyMeters": [-8046970.49, 1637771.29]
      },
      "xy": [116.436, 153.746],
      "curve": {
        "rad": -0.25,
        "d": "M118.097,152.631 Q184.568,108.469 260.288,133.668",
        "points": [[118.097, 152.631], [184.568, 108.469], [260.288, 133.668]],
        "nominalControl": [184.451, 107.591]
      },
      "stroke": {
        "widthPt": 0.902,
        "alpha": 0.85,
        "cap": "round",
        "color": "#6E963D"
      },
      "dot": {
        "rPt": 3.0,
        "fillRadiusPt": 2.5,
        "strokeWidthPt": 1.0,
        "color": "#6E963D"
      },
      "label": null,
      "yearlyUsd": {
        "2020": 11808541.284,
        "2021": 0.0,
        "2022": 0.0,
        "2023": 0.0,
        "2024": 0.0,
        "2025": 0.0
      }
    },
    {
      "rank": 9,
      "iso3": "POL",
      "country": "Pologne",
      "product": "sugar",
      "productCsv": "sucre",
      "valueUsd": 11642534.518,
      "valueMusd": 11.642534518,
      "sharePct": 0.7746917841956769,
      "productRank": 8,
      "origin": {
        "lon": 19.4,
        "lat": 52.0,
        "xyMeters": [1509330.28, 6184897.94]
      },
      "xy": [313.416, 60.018],
      "curve": {
        "rad": 0.25,
        "d": "M311.671,60.997 Q269.952,84.856 262.479,132.331",
        "points": [[311.671, 60.997], [269.952, 84.856], [262.479, 132.331]],
        "nominalControl": [269.227, 84.356]
      },
      "stroke": {
        "widthPt": 0.901,
        "alpha": 0.85,
        "cap": "round",
        "color": "#6E963D"
      },
      "dot": {
        "rPt": 3.0,
        "fillRadiusPt": 2.5,
        "strokeWidthPt": 1.0,
        "color": "#6E963D"
      },
      "label": {
        "lines": ["Pologne 1\u00a0%"],
        "x": 319.416,
        "baselines": [56.476],
        "anchor": "start",
        "fontPt": 9.5,
        "weight": "normal",
        "color": "#171717",
        "linePitchPt": null,
        "bboxPt": [319.416, 49.56, 372.762, 58.476],
        "offsetPt": [6.0, -6.0]
      },
      "yearlyUsd": {
        "2020": 0.0,
        "2021": 0.0,
        "2022": 0.0,
        "2023": 0.0,
        "2024": 6969312.924,
        "2025": 4673221.594
      }
    }
  ],
  "others": {
    "tea": {
      "valueUsd": 2567865.279,
      "valueMusd": 2.5678652790000003,
      "sharePct": 1.9292539728668772,
      "countries": 16,
      "largest": [
        {"country": "Sri Lanka", "iso3": "LKA", "valueMusd": 1.170916682, "sharePct": 0.8797173586631146},
        {"country": "Sénégal", "iso3": "SEN", "valueMusd": 1.049831729, "sharePct": 0.7887454418183879},
        {"country": "Kenya", "iso3": "KEN", "valueMusd": 0.123796208, "sharePct": 0.09300890045246579}
      ]
    },
    "sugar": {
      "valueUsd": 17804305.481,
      "valueMusd": 17.804305481,
      "sharePct": 1.18469472073424,
      "countries": 15,
      "largest": [
        {"country": "Maroc", "iso3": "MAR", "valueMusd": 9.942446009, "sharePct": 0.6615682544099971},
        {"country": "Turquie", "iso3": "TUR", "valueMusd": 4.768723794, "sharePct": 0.31730987257101617},
        {"country": "Jordanie", "iso3": "JOR", "valueMusd": 1.063678448, "sharePct": 0.07077693894036764}
      ]
    }
  },
  "note": {
    "lines": ["Épaisseur du trait proportionnelle à la valeur importée 2020–2025 (fournisseurs > 10 M USD)", "vert foncé = thé · vert olive = sucre"],
    "x": 202.122,
    "baselines": [271.699, 282.322],
    "anchor": "start",
    "fontPt": 9.5,
    "weight": "normal",
    "color": "#5E5B52",
    "linePitchPt": 10.623,
    "bboxPt": [202.122, 262.805, 591.249, 285.034],
    "axesFraction": [0.3, 0.0]
  }
};
