/* ATAY — données de la slide « sources » (clôture, recette HARVEST R2) — FICHIER GÉNÉRÉ, ne pas éditer à la main.
   Script générateur : presentation_web/tools/data/build_sources.py        Date : 2026-11-27
   Sources :
     livrables/ATAY_sources.md                  16 lignes (Source ; Lien ; Années ; Indicateurs extraits ; Consultation / licence) → orgs[].rows[]
                                                regroupées par organisme (partie avant « — » de la colonne Source) ; Lien analysé en links[] (liens réels + notes)
     src/05_presentation.py  « # 18. Conclusion et sources »   mention d'origine « Toutes les données ont été consultées entre le 14 et le 22 novembre 2026. » → meta.mention ; phrase suivante « Scripts, données préparées… » → meta.note
   Dérivés : yearsShort (première plage d'années), consultShort / days (jours de consultation, filtre par date), host (domaine du premier lien). */
(window.ATAY = window.ATAY || {}).data = window.ATAY.data || {};  window.ATAY.data['sources'] = {
 "meta": {
  "title": "Sources",
  "mention": "Toutes les données ont été consultées entre le 14 et le 22 novembre 2026.",
  "note": "Scripts, données préparées et journal de nettoyage fournis avec la présentation.",
  "firstDay": 14,
  "lastDay": 22,
  "month": "11",
  "year": "2026",
  "rows": 16,
  "orgs": 10,
  "file": "livrables/ATAY_sources.md"
 },
 "days": [
  14,
  16,
  22
 ],
 "orgs": [
  {
   "id": "un-comtrade",
   "name": "UN Comtrade",
   "rows": [
    {
     "n": 1,
     "source": "UN Comtrade — base de données du commerce international (Nations unies)",
     "label": "base de données du commerce international (Nations unies)",
     "links": [
      {
       "kind": "link",
       "pre": "",
       "text": "https://comtradeplus.un.org",
       "href": "https://comtradeplus.un.org",
       "post": ""
      },
      {
       "kind": "link",
       "pre": "API :",
       "text": "https://comtradeapi.un.org/public/v1/preview/C/A/HS",
       "href": "https://comtradeapi.un.org/public/v1/preview/C/A/HS",
       "post": ""
      }
     ],
     "linkRaw": "https://comtradeplus.un.org ; API : https://comtradeapi.un.org/public/v1/preview/C/A/HS",
     "years": "2013–2025 (2025 provisoire)",
     "yearsShort": "2013–2025",
     "indicators": "Importations et exportations de la Mauritanie (déclarant 478) : HS 0902 thé, 1701 sucre, 1702, 1704, 1001, 1006, 0402, 1507, 1511, 1512, 1101, TOTAL ; par partenaire ; données miroirs (exportations des partenaires vers 478).",
     "consult": "16/11/2026",
     "consultShort": "16/11/2026",
     "days": [
      16
     ]
    },
    {
     "n": 10,
     "source": "UN Comtrade — café",
     "label": "café",
     "links": [
      {
       "kind": "link",
       "pre": "",
       "text": "https://comtradeapi.un.org/public/v1/preview/C/A/HS",
       "href": "https://comtradeapi.un.org/public/v1/preview/C/A/HS",
       "post": ""
      }
     ],
     "linkRaw": "https://comtradeapi.un.org/public/v1/preview/C/A/HS",
     "years": "2013–2025 (2025 provisoire)",
     "yearsShort": "2013–2025",
     "indicators": "Importations de la Mauritanie : HS 0901 (café en grains), 210111 et 210112 (café soluble, préparations) ; 210120 (extraits de thé, négligeable).",
     "consult": "22/11/2026",
     "consultShort": "22/11/2026",
     "days": [
      22
     ]
    }
   ],
   "host": "comtradeplus.un.org",
   "yearsShort": "2013–2025",
   "days": [
    16,
    22
   ]
  },
  {
   "id": "faostat",
   "name": "FAOSTAT",
   "rows": [
    {
     "n": 2,
     "source": "FAOSTAT — Bilans alimentaires (FBS)",
     "label": "Bilans alimentaires (FBS)",
     "links": [
      {
       "kind": "link",
       "pre": "",
       "text": "https://www.fao.org/faostat/en/#data/FBS",
       "href": "https://www.fao.org/faostat/en/#data/FBS",
       "post": ""
      },
      {
       "kind": "link",
       "pre": "bulk :",
       "text": "https://bulks-faostat.fao.org/production/FoodBalanceSheets_E_All_Data_(Normalized).zip",
       "href": "https://bulks-faostat.fao.org/production/FoodBalanceSheets_E_All_Data_(Normalized).zip",
       "post": ""
      }
     ],
     "linkRaw": "https://www.fao.org/faostat/en/#data/FBS ; bulk : https://bulks-faostat.fao.org/production/FoodBalanceSheets_E_All_Data_(Normalized).zip",
     "years": "2010–2023",
     "yearsShort": "2010–2023",
     "indicators": "Importations, alimentation, autres usages, kg/hab./an, kcal/hab./jour (sucre éq. brut 2542, thé 2635, total) ; tous pays 2019–2023.",
     "consult": "14–16/11/2026 (licence CC BY 4.0)",
     "consultShort": "14–16/11/2026",
     "days": [
      14,
      15,
      16
     ]
    },
    {
     "n": 3,
     "source": "FAOSTAT — Commerce : cultures et produits animaux (TCL)",
     "label": "Commerce : cultures et produits animaux (TCL)",
     "links": [
      {
       "kind": "link",
       "pre": "",
       "text": "https://www.fao.org/faostat/en/#data/TCL",
       "href": "https://www.fao.org/faostat/en/#data/TCL",
       "post": ""
      }
     ],
     "linkRaw": "https://www.fao.org/faostat/en/#data/TCL",
     "years": "1961–2024",
     "yearsShort": "1961–2024",
     "indicators": "Quantités et valeurs importées de thé (667) et de sucre (162, 164) ; complément de la quantité de sucre 2015.",
     "consult": "14/11/2026 via MauriData (CC BY 4.0)",
     "consultShort": "14/11/2026",
     "days": [
      14
     ]
    },
    {
     "n": 4,
     "source": "FAOSTAT — Taux de change (PE)",
     "label": "Taux de change (PE)",
     "links": [
      {
       "kind": "link",
       "pre": "",
       "text": "https://www.fao.org/faostat/en/#data/PE",
       "href": "https://www.fao.org/faostat/en/#data/PE",
       "post": ""
      }
     ],
     "linkRaw": "https://www.fao.org/faostat/en/#data/PE",
     "years": "2013–2025",
     "yearsShort": "2013–2025",
     "indicators": "Unités de monnaie locale par USD (moyenne annuelle), harmonisées en MRU.",
     "consult": "14/11/2026 via MauriData",
     "consultShort": "14/11/2026",
     "days": [
      14
     ]
    },
    {
     "n": 11,
     "source": "FAOSTAT — Bilans alimentaires, café",
     "label": "Bilans alimentaires, café",
     "links": [
      {
       "kind": "link",
       "pre": "",
       "text": "https://www.fao.org/faostat/en/#data/FBS",
       "href": "https://www.fao.org/faostat/en/#data/FBS",
       "post": ""
      }
     ],
     "linkRaw": "https://www.fao.org/faostat/en/#data/FBS",
     "years": "2023",
     "yearsShort": "2023",
     "indicators": "Coffee and products (2630), Food supply quantity (kg/capita/yr), tous pays.",
     "consult": "22/11/2026 (CC BY 4.0)",
     "consultShort": "22/11/2026",
     "days": [
      22
     ]
    }
   ],
   "host": "www.fao.org",
   "yearsShort": "2010–2023 · 1961–2024 · 2013–2025 · 2023",
   "days": [
    14,
    15,
    16,
    22
   ]
  },
  {
   "id": "banque-mondiale",
   "name": "Banque mondiale",
   "rows": [
    {
     "n": 5,
     "source": "Banque mondiale — Commodity Markets « Pink Sheet »",
     "label": "Commodity Markets « Pink Sheet »",
     "links": [
      {
       "kind": "link",
       "pre": "",
       "text": "https://www.worldbank.org/en/research/commodity-markets",
       "href": "https://www.worldbank.org/en/research/commodity-markets",
       "post": "(CMO-Historical-Data-Monthly.xlsx)"
      }
     ],
     "linkRaw": "https://www.worldbank.org/en/research/commodity-markets (CMO-Historical-Data-Monthly.xlsx)",
     "years": "2008–2025 (mensuel)",
     "yearsShort": "2008–2025",
     "indicators": "Sugar, world ; Tea, avg 3 auctions ; Tea, Mombasa ; Wheat, US HRW.",
     "consult": "16/11/2026 (CC BY 4.0)",
     "consultShort": "16/11/2026",
     "days": [
      16
     ]
    },
    {
     "n": 6,
     "source": "Banque mondiale — World Development Indicators",
     "label": "World Development Indicators",
     "links": [
      {
       "kind": "link",
       "pre": "",
       "text": "https://api.worldbank.org/v2/country/MRT/indicator/…",
       "href": "https://api.worldbank.org/v2/country/MRT/indicator/",
       "post": ""
      }
     ],
     "linkRaw": "https://api.worldbank.org/v2/country/MRT/indicator/…",
     "years": "2005–2025",
     "yearsShort": "2005–2025",
     "indicators": "SP.POP.TOTL (population), NY.GDP.MKTP.CD (PIB), NY.GDP.PCAP.CD, FP.CPI.TOTL (IPC), NE.IMP.GNFS.CD, TM.VAL.MRCH.CD.WT.",
     "consult": "16/11/2026 (CC BY 4.0)",
     "consultShort": "16/11/2026",
     "days": [
      16
     ]
    }
   ],
   "host": "www.worldbank.org",
   "yearsShort": "2008–2025 · 2005–2025",
   "days": [
    16
   ]
  },
  {
   "id": "pam-wfp",
   "name": "PAM / WFP",
   "rows": [
    {
     "n": 7,
     "source": "PAM / WFP — Prix des denrées alimentaires, Mauritanie (HDX)",
     "label": "Prix des denrées alimentaires, Mauritanie (HDX)",
     "links": [
      {
       "kind": "link",
       "pre": "",
       "text": "https://data.humdata.org/dataset/wfp-food-prices-for-mauritania",
       "href": "https://data.humdata.org/dataset/wfp-food-prices-for-mauritania",
       "post": ""
      }
     ],
     "linkRaw": "https://data.humdata.org/dataset/wfp-food-prices-for-mauritania",
     "years": "2008–2026",
     "yearsShort": "2008–2026",
     "indicators": "Prix de détail du sucre (MRU/kg) par marché et par mois ; panel fixe de 6 marchés (Barkéol, Mbagne, Ndiago, Ouadane, Ould Yenge, Twil).",
     "consult": "14/11/2026 via MauriData (CC BY-IGO)",
     "consultShort": "14/11/2026",
     "days": [
      14
     ]
    }
   ],
   "host": "data.humdata.org",
   "yearsShort": "2008–2026",
   "days": [
    14
   ]
  },
  {
   "id": "oms",
   "name": "OMS",
   "rows": [
    {
     "n": 8,
     "source": "OMS — Global Health Observatory",
     "label": "Global Health Observatory",
     "links": [
      {
       "kind": "link",
       "pre": "",
       "text": "https://www.who.int/data/gho",
       "href": "https://www.who.int/data/gho",
       "post": ""
      },
      {
       "kind": "link",
       "pre": "API :",
       "text": "https://ghoapi.azureedge.net/api/",
       "href": "https://ghoapi.azureedge.net/api/",
       "post": ""
      }
     ],
     "linkRaw": "https://www.who.int/data/gho ; API : https://ghoapi.azureedge.net/api/",
     "years": "1990–2024",
     "yearsShort": "1990–2024",
     "indicators": "NCD_BMI_30A (obésité 18+), NCD_DIABETES_PREVALENCE_AGESTD (diabète 18+), NCD_DIABETES_TREATMENT_AGESTD (30+) ; Mauritanie et monde ; disponibilité du sucre raffiné 2019.",
     "consult": "16/11/2026",
     "consultShort": "16/11/2026",
     "days": [
      16
     ]
    },
    {
     "n": 12,
     "source": "OMS — Global Health Observatory (indicateurs bruts)",
     "label": "Global Health Observatory (indicateurs bruts)",
     "links": [
      {
       "kind": "link",
       "pre": "",
       "text": "https://ghoapi.azureedge.net/api/NCD_DIABETES_PREVALENCE_CRUDE",
       "href": "https://ghoapi.azureedge.net/api/NCD_DIABETES_PREVALENCE_CRUDE",
       "post": ""
      },
      {
       "kind": "link",
       "pre": "",
       "text": "…/NCD_DIABETES_TREATMENT_CRUDE",
       "href": "https://ghoapi.azureedge.net/api/NCD_DIABETES_TREATMENT_CRUDE",
       "post": ""
      }
     ],
     "linkRaw": "https://ghoapi.azureedge.net/api/NCD_DIABETES_PREVALENCE_CRUDE ; …/NCD_DIABETES_TREATMENT_CRUDE",
     "years": "1990–2022",
     "yearsShort": "1990–2022",
     "indicators": "Prévalence brute du diabète (18+, 30+) et couverture brute du traitement (30+), Mauritanie.",
     "consult": "22/11/2026",
     "consultShort": "22/11/2026",
     "days": [
      22
     ]
    }
   ],
   "host": "www.who.int",
   "yearsShort": "1990–2024 · 1990–2022",
   "days": [
    16,
    22
   ]
  },
  {
   "id": "onu",
   "name": "ONU",
   "rows": [
    {
     "n": 9,
     "source": "ONU — World Population Prospects 2024",
     "label": "World Population Prospects 2024",
     "links": [
      {
       "kind": "link",
       "pre": "",
       "text": "https://population.un.org/wpp/",
       "href": "https://population.un.org/wpp/",
       "post": ""
      }
     ],
     "linkRaw": "https://population.un.org/wpp/",
     "years": "1990–2030",
     "yearsShort": "1990–2030",
     "indicators": "Population au 1er juillet, variante moyenne (simulation 2030) ; population par groupe d'âge de 5 ans (adultes de 18 ans et plus).",
     "consult": "14/11/2026 via MauriData",
     "consultShort": "14/11/2026",
     "days": [
      14
     ]
    }
   ],
   "host": "population.un.org",
   "yearsShort": "1990–2030",
   "days": [
    14
   ]
  },
  {
   "id": "ministere-des-finances-de-mauritanie",
   "name": "Ministère des Finances de Mauritanie",
   "rows": [
    {
     "n": 13,
     "source": "Ministère des Finances de Mauritanie — Lois de finances initiales",
     "label": "Lois de finances initiales",
     "links": [
      {
       "kind": "link",
       "pre": "",
       "text": "https://www.finances.gov.mr",
       "href": "https://www.finances.gov.mr",
       "post": "(rubrique Lois)"
      },
      {
       "kind": "note",
       "text": "LFI 2021–2023 : recueil des textes du ministère"
      }
     ],
     "linkRaw": "https://www.finances.gov.mr (rubrique Lois) ; LFI 2021–2023 : recueil des textes du ministère",
     "years": "2021–2025",
     "yearsShort": "2021–2025",
     "indicators": "Total voté par titre budgétaire : Santé (53), Éducation nationale (25), Agriculture / Développement rural (22).",
     "consult": "22/11/2026",
     "consultShort": "22/11/2026",
     "days": [
      22
     ]
    }
   ],
   "host": "www.finances.gov.mr",
   "yearsShort": "2021–2025",
   "days": [
    22
   ]
  },
  {
   "id": "natural-earth",
   "name": "Natural Earth",
   "rows": [
    {
     "n": 14,
     "source": "Natural Earth — Admin 0 countries 1:110m",
     "label": "Admin 0 countries 1:110m",
     "links": [
      {
       "kind": "link",
       "pre": "",
       "text": "https://www.naturalearthdata.com",
       "href": "https://www.naturalearthdata.com",
       "post": "(dépôt nvkelso/natural-earth-vector)"
      }
     ],
     "linkRaw": "https://www.naturalearthdata.com (dépôt nvkelso/natural-earth-vector)",
     "years": "—",
     "yearsShort": "",
     "indicators": "Fond de carte des fournisseurs (domaine public).",
     "consult": "16/11/2026",
     "consultShort": "16/11/2026",
     "days": [
      16
     ]
    }
   ],
   "host": "www.naturalearthdata.com",
   "yearsShort": "",
   "days": [
    16
   ]
  },
  {
   "id": "mauridata",
   "name": "MauriData",
   "rows": [
    {
     "n": 15,
     "source": "MauriData — Mauritania Open Data Hub",
     "label": "Mauritania Open Data Hub",
     "links": [
      {
       "kind": "note",
       "text": "Dépôt local /home/mady/Documents/projects/MauriData (métadonnées et licences par jeu)"
      }
     ],
     "linkRaw": "Dépôt local /home/mady/Documents/projects/MauriData (métadonnées et licences par jeu)",
     "years": "—",
     "yearsShort": "",
     "indicators": "Point d'entrée pour FAOSTAT, PAM, OMS (HDX), WPP ; aucune donnée modifiée.",
     "consult": "14/11/2026",
     "consultShort": "14/11/2026",
     "days": [
      14
     ]
    }
   ],
   "host": "",
   "yearsShort": "",
   "days": [
    14
   ]
  },
  {
   "id": "cours",
   "name": "Cours",
   "rows": [
    {
     "n": 16,
     "source": "Cours — Data storytelling et communication des résultats (DEML 2026–2027)",
     "label": "Data storytelling et communication des résultats (DEML 2026–2027)",
     "links": [
      {
       "kind": "note",
       "text": "TP 1 (CM 1–2), TP 2 (grille d'évaluation), TD 3"
      }
     ],
     "linkRaw": "TP 1 (CM 1–2), TP 2 (grille d'évaluation), TD 3",
     "years": "—",
     "yearsShort": "",
     "indicators": "Principes de narration et de visualisation appliqués.",
     "consult": "—",
     "consultShort": "",
     "days": []
    }
   ],
   "host": "",
   "yearsShort": "",
   "days": []
  }
 ]
};
