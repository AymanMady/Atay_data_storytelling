#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Construit presentation_web/data/poids.js  (slide « extra » de la version d'origine, slide 14 du livrable à 21 slides).

Titre : « Depuis 2023, le sucre coûte plus cher au pays que le blé »
Figure : figures/f13_poids_alimentaire.png  (fonction g_poids de src/04_graphiques.py) — pas de graphique équivalent dans Canva.

Sources (chemins relatifs à RACINE = dossier atay-datastory) :
  data_prep/importations_alimentaires_usd.csv   valeur annuelle des importations de 9 produits alimentaires (USD, UN Comtrade)
  data_prep/resultats.json                      poids.alim_moy_2023_2025_musd (valeurs tracées), poids.part_importations_pct, annee_reference,
                                                fournisseurs (recoupements)
  data_prep/commerce_annuel.csv, macro.csv      thé + sucre (USD, MRU), importations totales, PIB, population : chiffres de l'encadré
  livrables/ATAY_presentation.pptx              slide 14 : titre, sous-titre, source et encadré « Ce qu'il faut retenir » d'origine
  src/04_graphiques.py                          g_poids : la figure est REJOUÉE sans rien écrire (barres, étiquettes, axes comparés)

Le script se termine par des ASSERTIONS qui recoupent les chiffres avec resultats.json, le texte de la slide d'origine et la figure.
Il n'écrit QUE presentation_web/data/poids.js.

Lancement (depuis n'importe où) :
  /home/mady/Documents/cours/datastory-telling/project/.venv/bin/python \
      /home/mady/Documents/cours/datastory-telling/project/atay-datastory/presentation_web/tools/data/build_poids.py
  Option --sans-figure : saute le rejeu de la figure (utile si geopandas n'est pas installé).
"""
import sys

sys.dont_write_bytecode = True  # ne jamais écrire de .pyc dans src/ (dossier de l'étudiant)

import argparse
import datetime
import hashlib
import importlib.util
import io
import json
import posixpath
import re
import subprocess
import zipfile
from pathlib import Path

import pandas as pd
from lxml import etree

ID = "poids"
RACINE = Path(__file__).resolve().parents[3]  # …/atay-datastory
PREP = RACINE / "data_prep"
SRC = RACINE / "src"
WEB = RACINE / "presentation_web"
SORTIE = WEB / "data" / f"{ID}.js"
PPTX_ORIGINE = RACINE / "livrables" / "ATAY_presentation.pptx"
DIAPO_ORIGINE = 14
NOM_FIGURE = "f13_poids_alimentaire"

# Palette ATAY telle qu'utilisée par la figure (src/04_graphiques.py)
VF, VS = "#086536", "#AFC49A"            # thé (vert foncé) · sauge (contexte)
OR, GRIS_TXT = "#B9782D", "#5E5B52"      # orange « chiffre à retenir » · texte gris
NBSP = "\u00a0"

# Produits dans l'ordre D'AFFICHAGE de la figure (du haut vers le bas = valeurs décroissantes) :
# (id, libellé de la figure, nom dans le CSV)
PRODUITS = [
    ("sugar", "Sucre", "Sucre"),
    ("wheat", "Blé", "Blé"),
    ("palm_oil", "Huile de palme", "Huile de palme"),
    ("soy_oil", "Huile de soja", "Huile de soja"),
    ("milk_powder", "Lait en poudre", "Lait et crème concentrés (poudre)"),
    ("rice", "Riz", "Riz"),
    ("tea", "Thé", "Thé"),
    ("sunflower_oil", "Huile de tournesol", "Huile de tournesol"),
]
EXCLU = ("Farine de blé", "Farine de blé")
# Valeurs lues SUR LA FIGURE (transcription visuelle de figures/f13_poids_alimentaire.png, de haut en bas)
LUES_SUR_FIGURE = [("Sucre", "292"), ("Blé", "236"), ("Huile de palme", "192"), ("Huile de soja", "74"),
                   ("Lait en poudre", "65"), ("Riz", "27"), ("Thé", "22"), ("Huile de tournesol", "7")]

ECHECS, NB_OK = [], 0


# ---------------------------------------------------------------------------
# Utilitaires
# ---------------------------------------------------------------------------
def fr(x, d=0):
    """Nombre au format français (comme nb() des scripts d'origine) : U+202F pour les milliers, virgule décimale, « − » typographique."""
    s = f"{abs(x):,.{d}f}".replace(",", "\u202f").replace(".", ",")
    return ("\u2212" if x < 0 else "") + s


def norm(s):
    """Texte comparable : espaces insécables → espace, espaces multiples réduites."""
    return re.sub(r"\s+", " ", s.replace("\u202f", " ").replace("\u00a0", " ")).strip()


def verifier(cond, msg):
    """Enregistre une assertion ; le script se termine en erreur à la fin si l'une d'elles échoue."""
    global NB_OK
    if cond:
        NB_OK += 1
    else:
        ECHECS.append(msg)
        print(f"  ÉCHEC : {msg}")


def proche(a, b, tol=1e-9):
    return abs(a - b) <= tol


def dumps(v, level=0, width=200):
    """JSON lisible : tout conteneur qui tient sur une ligne (width) y reste, les autres sont indentés (JSON pur, valide en JavaScript)."""
    pad = "  " * level
    sc = lambda x: json.dumps(x, ensure_ascii=False, allow_nan=False)  # noqa: E731

    def compact(x):
        if isinstance(x, dict):
            return "{" + ", ".join(f"{sc(k)}: {compact(y)}" for k, y in x.items()) + "}"
        if isinstance(x, list):
            return "[" + ", ".join(compact(y) for y in x) + "]"
        return sc(x)

    court = compact(v)
    if not isinstance(v, (dict, list)) or not v or len(court) + len(pad) <= width:
        return court
    if isinstance(v, dict):
        inner = ",\n".join(f"{pad}  {sc(k)}: {dumps(x, level + 1, width)}" for k, x in v.items())
        return "{\n" + inner + "\n" + pad + "}"
    inner = ",\n".join(f"{pad}  {dumps(x, level + 1, width)}" for x in v)
    return "[\n" + inner + "\n" + pad + "]"

def code_fonction(nom):
    """Texte de la fonction g_* dans src/04_graphiques.py (de « def nom( » à la fonction ou à la bannière suivante)."""
    src = (SRC / "04_graphiques.py").read_text(encoding="utf-8")
    m = re.search(rf"^def {nom}\(.*?(?=^# -{{20,}}|^def |^if __name__|\Z)", src, re.S | re.M)
    verifier(m is not None, f"fonction {nom} introuvable dans 04_graphiques.py")
    return m.group(0).rstrip() + "\n"


NS = {"a": "http://schemas.openxmlformats.org/drawingml/2006/main",
      "p": "http://schemas.openxmlformats.org/presentationml/2006/main",
      "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships"}


def paragraphes_pptx(chemin, numero):
    """Paragraphes (runs concaténés) de la slide n° `numero` (ordre de la présentation) d'un fichier .pptx."""
    parser = etree.XMLParser(resolve_entities=False, no_network=True)
    with zipfile.ZipFile(chemin) as z:
        pres = etree.fromstring(z.read("ppt/presentation.xml"), parser)
        rels = etree.fromstring(z.read("ppt/_rels/presentation.xml.rels"), parser)
        rid = pres.findall(".//p:sldId", NS)[numero - 1].get("{%s}id" % NS["r"])
        cible = next(r.get("Target") for r in rels if r.get("Id") == rid)
        partie = cible.lstrip("/") if cible.startswith("/") else posixpath.normpath(posixpath.join("ppt", cible))
        racine = etree.fromstring(z.read(partie), parser)
    sortie = []
    for p in racine.iterfind(".//a:p", NS):
        s = "".join(t.text or "" for t in p.iterfind(".//a:t", NS))
        if s.strip():
            sortie.append(s)
    return sortie


# ---------------------------------------------------------------------------
# 1. Lecture des sources
# ---------------------------------------------------------------------------
alim = pd.read_csv(PREP / "importations_alimentaires_usd.csv", index_col=0)   # USD, index = année
com = pd.read_csv(PREP / "commerce_annuel.csv")
the = com[com.produit == "the"].set_index("annee")
suc = com[com.produit == "sucre"].set_index("annee")
mac = pd.read_csv(PREP / "macro.csv", index_col=0)
R = json.load(open(PREP / "resultats.json", encoding="utf-8"))
PO, A24, A25 = R["poids"], R["annee_reference"]["2024"], R["annee_reference"]["2025"]
ANNEES_MOY = [2023, 2024, 2025]

# ---------------------------------------------------------------------------
# 2. Produits (valeurs tracées = moyennes 2023–2025 arrondies à l'entier, comme resultats.json)
# ---------------------------------------------------------------------------
tracees = {k: v for k, v in PO["alim_moy_2023_2025_musd"].items() if k != EXCLU[1]}
produits = []
for rang, (pid, libelle, col) in enumerate(PRODUITS, start=1):
    moy_usd = float(alim.loc[ANNEES_MOY, col].mean())
    valeur = int(round(moy_usd / 1e6))            # r(v / 1e6, 0) de 03_analyser.py
    verifier(float(valeur) == tracees[col], f"{libelle} : moyenne recalculée {valeur} ≠ resultats.json {tracees[col]}")
    accent, sujet = pid == "sugar", pid == "tea"
    produits.append({
        "id": pid, "label": libelle, "source_label": col, "rank": rang,
        "value": valeur, "value_label": fr(valeur), "exact": round(moy_usd / 1e6, 6),
        "role": "accent" if accent else ("subject" if sujet else "context"),
        "bar_color": OR if accent else (VF if sujet else VS),
        "value_color": OR if accent else GRIS_TXT, "value_bold": accent,
        "tick_color": OR if accent else GRIS_TXT, "tick_bold": accent,
        "annual": [{"year": a, "musd": round(float(alim.loc[a, col]) / 1e6, 6)} for a in ANNEES_MOY],
    })
valeurs = [p["value"] for p in produits]
verifier(valeurs == sorted(valeurs, reverse=True) and len(set(valeurs)) == len(valeurs), "produits non triés par valeur décroissante stricte")
verifier(len(produits) == 8, "« sélection de 8 produits » ≠ 8 produits")
exclu_usd = float(alim.loc[ANNEES_MOY, EXCLU[1]].mean())
excluded = [{"label": EXCLU[0], "value": int(round(exclu_usd / 1e6)), "exact": round(exclu_usd / 1e6, 6),
             "reason": "valeur nulle une fois arrondie à l'entier (0 M USD) : absente de la figure (« sélection de 8 produits »)"}]
verifier(excluded[0]["value"] == 0 and PO["alim_moy_2023_2025_musd"][EXCLU[1]] == 0.0, "Farine de blé : valeur moyenne ≠ 0")

# Sucre contre blé, année par année (2020–2025 : valeurs comparables ; avant 2020 le sucre est sous-évalué)
sucre_vs_ble = []
for a in range(2020, 2026):
    s, b = float(alim.loc[a, "Sucre"]), float(alim.loc[a, "Blé"])
    sucre_vs_ble.append({"year": a, "sugar_musd": round(s / 1e6, 6), "wheat_musd": round(b / 1e6, 6), "sugar_above": s > b})
annees_sup = [r["year"] for r in sucre_vs_ble if r["sugar_above"]]
verifier(annees_sup == PO["sucre_sup_ble_annees"] == [2023, 2024, 2025], f"années où sucre > blé : {annees_sup} ≠ resultats.json {PO['sucre_sup_ble_annees']}")
verifier(PO["sucre_rang_alim_2024"] == 1 and max(alim.loc[2024].items(), key=lambda kv: kv[1])[0] == "Sucre", "le sucre n'est pas 1er en 2024")

# ---------------------------------------------------------------------------
# 3. Chiffres de l'encadré d'origine (thé + sucre)
# ---------------------------------------------------------------------------
def part_imp(a):
    return 100 * (float(suc.valeur_usd[a]) + float(the.valeur_usd[a])) / float(mac.importations_totales_usd[a])


part = {a: part_imp(a) for a in range(2015, 2026)}
tot24 = float(suc.valeur_usd[2024]) + float(the.valeur_usd[2024])
kpi = {
    "share_of_goods_imports_2024_pct": round(part[2024], 1),
    "share_of_gdp_2024_pct": round(100 * tot24 / float(mac.pib_usd[2024]), 1),
    "usd_per_capita_2024": int(round(tot24 / float(mac.population[2024]))),
    "mru_per_capita_2024": int(round((float(suc.valeur_mru_calc[2024]) + float(the.valeur_mru_calc[2024])) / float(mac.population[2024]))),
    "share_of_goods_imports_mean_2020_2025_pct": round(sum(part[a] for a in range(2020, 2026)) / 6, 1),
    "share_of_goods_imports_by_year_pct": [{"year": a, "pct": round(part[a], 1)} for a in range(2020, 2026)],
}
verifier(kpi["share_of_goods_imports_2024_pct"] == A24["part_importations_totales_pct"] == 7.3, "part des importations 2024 ≠ 7,3")
verifier(kpi["share_of_gdp_2024_pct"] == A24["part_pib_pct"] == 3.2, "part du PIB 2024 ≠ 3,2")
verifier(kpi["usd_per_capita_2024"] == A24["usd_par_hab"] == 68, "USD par habitant 2024 ≠ 68")
verifier(kpi["mru_per_capita_2024"] == A24["mru_par_hab"] == 2696, "MRU par habitant 2024 ≠ 2 696")
verifier(kpi["share_of_goods_imports_mean_2020_2025_pct"] == PO["part_moy_2020_2025_pct"] == 6.1, "part moyenne 2020–2025 ≠ 6,1")
verifier(all(r["pct"] == PO["part_importations_pct"][str(r["year"])] for r in kpi["share_of_goods_imports_by_year_pct"]),
         "parts annuelles 2020–2025 ≠ resultats.json")

# ---------------------------------------------------------------------------
# 4. Textes de la slide d'origine
# ---------------------------------------------------------------------------
sucre_v, ble_v = produits[0]["value"], produits[1]["value"]
TITRE = "Depuis 2023, le sucre coûte plus cher au pays que le blé"
SOUS_TITRE = ("Valeur annuelle moyenne 2023–2025 des principaux produits alimentaires importés, millions USD courants "
              f"(sélection de {len(produits)} produits)")
SOURCE = (f"UN Comtrade, déclarations de la Mauritanie (HS 0902, 1701), consulté le 16/11/2026 et HS 1001, 1006, 0402, 1507, 1511, 1512{NBSP}; "
          f"importations totales et PIB{NBSP}: Comtrade et Banque mondiale (WDI). Calculs de l'auteur.")
KPI_TXT = {"value": f"{fr(kpi['share_of_goods_imports_2024_pct'], 1)}{NBSP}%", "label": "des importations de marchandises en 2024 (thé + sucre)"}
POINTS = [
    {"lead": f"Sucre vs blé{NBSP}:", "text": f"{fr(sucre_v)} contre {fr(ble_v)} M USD par an en moyenne (2023–2025)."},
    {"lead": f"Poids macro{NBSP}:",
     "text": f"{fr(kpi['share_of_gdp_2024_pct'], 1)}{NBSP}% du PIB en 2024, soit {fr(kpi['usd_per_capita_2024'])} USD "
             f"(≈ {fr(kpi['mru_per_capita_2024'])} MRU) par habitant."},
    {"lead": f"Part moyenne 2020–2025{NBSP}:",
     "text": f"{fr(kpi['share_of_goods_imports_mean_2020_2025_pct'], 1)}{NBSP}% des importations totales."},
]

# ---------------------------------------------------------------------------
# 5. Assemblage
# ---------------------------------------------------------------------------
code_fig = code_fonction("g_poids")
D = {
    "meta": {
        "id": ID,
        "canva": None,
        "tier": "extra",
        "original_slide": DIAPO_ORIGINE,
        "figure": NOM_FIGURE,
        "title": TITRE,
        "unit": "millions de dollars US (M USD) par an, moyenne 2023–2025",
        "average_years": ANNEES_MOY,
        "axes": {
            "x": {"domain": [0, 330], "ticks": [0, 50, 100, 150, 200, 250, 300],
                  "label": "millions de dollars US par an (moyenne 2023–2025)", "grid": True},
            "y": {"type": "category", "bar_height": 0.65, "left_spine": False, "label": None},
        },
        "value_label_offset": 4,
        "texts": {"title": TITRE, "subtitle": SOUS_TITRE, "source": SOURCE, "kpi": KPI_TXT, "points": POINTS,
                  "present_in_canva": []},
        "sources": [
            {"file": "data_prep/importations_alimentaires_usd.csv", "filter": "annee 2020–2025 ; 9 produits, dont 8 gardés",
             "columns": ["Sucre", "Blé", "Huile de palme", "Huile de soja", "Lait et crème concentrés (poudre)", "Riz", "Thé", "Huile de tournesol", "Farine de blé"],
             "role": "valeur annuelle des importations (USD, UN Comtrade) ; la figure trace la moyenne 2023–2025 arrondie à l'entier"},
            {"file": "data_prep/resultats.json",
             "keys": ["poids.alim_moy_2023_2025_musd", "poids.part_importations_pct", "poids.part_moy_2020_2025_pct", "poids.sucre_sup_ble_annees",
                      "annee_reference['2024'].{part_importations_totales_pct, part_pib_pct, usd_par_hab, mru_par_hab}"],
             "role": "valeurs tracées et chiffres de l'encadré (src/03_analyser.py)"},
            {"file": "data_prep/commerce_annuel.csv + macro.csv", "columns": ["valeur_usd", "valeur_mru_calc", "importations_totales_usd", "pib_usd", "population"],
             "role": "recalcul de l'encadré : part des importations totales, du PIB, USD et MRU par habitant"},
        ],
        "notes": [
            "Barres horizontales triées par valeur décroissante, du haut vers le bas ; axe des x de 0 à 330, graduations tous les 50 jusqu'à 300 ; grille verticale seule ; pas de trait d'axe à gauche.",
            "La valeur tracée et écrite est la moyenne 2023–2025 arrondie à l'entier (292, 236, 192, 74, 65, 27, 22, 7) ; exact = moyenne non arrondie ; annual = valeurs annuelles (info-bulles).",
            "« Lait en poudre » = « Lait et crème concentrés (poudre) » dans les données ; « Farine de blé » (0 M USD) est exclue : « sélection de 8 produits ».",
            "Couleurs : sucre orange (barre + valeur + libellé en gras) ; thé vert foncé (barre seulement) ; les 6 autres produits en sauge.",
            "La moyenne masque de forts écarts annuels : huile de soja 178 (2023) puis 21 et 22 ; huile de palme 155, 156 puis 264 ; riz 18, 20 puis 44 : l'info-bulle doit donner l'année, la barre reste la moyenne.",
            "Le titre dit « depuis 2023 » : sucre > blé en 2023, 2024 et 2025 ; en 2020, 2021 et 2022 le blé est devant (sucre_vs_wheat). 2025 est provisoire (publication récente, révisable).",
            "La part de 7,3 % de l'encadré concerne l'année 2024 (thé + sucre ÷ importations de marchandises) : ne pas la mélanger avec la moyenne 2023–2025 des barres.",
            "Texte oral d'origine : « huit grands produits alimentaires, après 2020 (valeurs comparables) : un ordre de grandeur robuste, pas un classement exhaustif ».",
        ],
        "generated": datetime.date.today().isoformat(),
        "script": "tools/data/build_poids.py",
        "figure_code": {"file": "src/04_graphiques.py", "function": "g_poids", "sha256_12": hashlib.sha256(code_fig.encode("utf-8")).hexdigest()[:12]},
    },
    "products": produits,
    "excluded": excluded,
    "sugar_vs_wheat": sucre_vs_ble,
    "kpi": kpi,
}


# ---------------------------------------------------------------------------
# 6. Assertions de recoupement (resultats.json, texte de la slide d'origine)
# ---------------------------------------------------------------------------
def controles_chiffres():
    print("Recoupements avec resultats.json et avec les valeurs lues sur la figure")
    verifier([(p["label"], p["value_label"]) for p in produits] == LUES_SUR_FIGURE, "étiquettes calculées ≠ valeurs lues sur la figure")
    verifier(sucre_v == 292 and ble_v == 236, "sucre 292 / blé 236 attendus")
    verifier(produits[-2]["id"] == "tea" and produits[-2]["value"] == 22, "thé ≠ 22 M USD")
    verifier(PO["alim_moy_2023_2025_musd"]["Sucre"] == 292.0 and PO["alim_moy_2023_2025_musd"]["Blé"] == 236.0, "resultats.json : sucre/blé")
    # recoupement avec les autres slides : le sucre 2024 (330 M USD) est celui de la slide « facture »
    verifier(round(float(alim.loc[2024, "Sucre"]) / 1e6, 1) == A24["sucre_musd"] == 330.4, "sucre 2024 ≠ 330,4 M USD (annee_reference)")
    verifier(PO["alim_2024_musd"]["Sucre"] == 330.0 and PO["alim_2024_musd"]["Blé"] == 251.0, "alim_2024_musd sucre/blé ≠ 330/251")
    verifier(round(float(alim.loc[2025, "Sucre"]) / 1e6, 1) == A25["sucre_musd"] == 242.7, "sucre 2025 ≠ 242,7 M USD (annee_reference)")
    verifier(round(float(alim.loc[2024, "Thé"]) / 1e6, 1) == A24["the_musd"] == 21.4, "thé 2024 ≠ 21,4 M USD")
    # le titre : « depuis 2023 »
    verifier(annees_sup == list(range(2023, 2026)) and not any(r["sugar_above"] for r in sucre_vs_ble if r["year"] < 2023),
             "« depuis 2023 » : le sucre doit dépasser le blé en 2023–2025 et pas avant")
    # une seule barre orange (le sucre) et une seule barre vert foncé (le thé), comme dans la figure
    verifier(sum(1 for p in produits if p["role"] == "accent") == 1 and sum(1 for p in produits if p["role"] == "subject") == 1,
             "un seul produit accent (sucre) et un seul sujet (thé)")


def controles_textes():
    print(f"Recoupements avec le texte de la slide d'origine (livrable, slide {DIAPO_ORIGINE})")
    if not PPTX_ORIGINE.exists():
        print(f"  (ignoré : {PPTX_ORIGINE} introuvable)")
        return
    orig = [norm(p) for p in paragraphes_pptx(PPTX_ORIGINE, DIAPO_ORIGINE)]
    attendus = [TITRE, SOUS_TITRE, SOURCE, KPI_TXT["value"], KPI_TXT["label"]] + [f"{p['lead']} {p['text']}" for p in POINTS]
    for t in attendus:
        verifier(norm(t) in orig, f"texte calculé absent du livrable d'origine (slide {DIAPO_ORIGINE}) : {norm(t)!r}")


# ---------------------------------------------------------------------------
# 7. Rejeu de la figure d'origine (aucune écriture : `sauver` est remplacée)
# ---------------------------------------------------------------------------
def charger_figures():
    try:
        spec = importlib.util.spec_from_file_location("atay_graphiques", SRC / "04_graphiques.py")
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        return mod
    except Exception as e:  # dépendance manquante (geopandas…) : on prévient, on ne bloque pas
        print(f"  (rejeu de la figure sauté : 04_graphiques.py non importable : {type(e).__name__}: {e})")
        return None


def controles_figure():
    print("Rejeu de g_poids (src/04_graphiques.py) et comparaison barre par barre, étiquette par étiquette")
    mod = charger_figures()
    if mod is None:
        return
    import matplotlib.pyplot as plt
    from matplotlib.colors import to_hex
    pris = []
    mod.sauver = lambda fig, nom: pris.append((fig, nom))  # rien n'est écrit dans figures/
    mod.g_poids()
    fig, nom = pris[0]
    fig.canvas.draw()  # nécessaire pour que les graduations catégorielles portent leur texte
    verifier(nom == NOM_FIGURE, f"nom de figure inattendu : {nom}")
    ax = fig.axes[0]
    bas_vers_haut = list(reversed(produits))                      # la figure trace du bas (rang 8) vers le haut (rang 1)
    reel = [(p.get_y() + p.get_height() / 2, p.get_width(), p.get_height(), to_hex(p.get_facecolor()).upper()) for p in ax.patches]
    att = [(float(i), float(p["value"]), 0.65, p["bar_color"]) for i, p in enumerate(bas_vers_haut)]
    verifier(len(reel) == len(att) == 8, f"nombre de barres : figure {len(reel)}, données {len(att)}")
    verifier(all(proche(a[0], b[0]) and proche(a[1], b[1]) and proche(a[2], b[2]) and a[3] == b[3] for a, b in zip(att, reel)),
             "au moins une barre (rang, longueur, épaisseur ou couleur) diffère entre la figure rejouée et les données")
    verifier([t.get_text() for t in ax.texts] == [p["value_label"] for p in bas_vers_haut], "étiquettes de valeur ≠ données")
    verifier(all(proche(t.get_position()[0], p["value"] + D["meta"]["value_label_offset"]) and proche(t.get_position()[1], i)
                 for i, (t, p) in enumerate(zip(ax.texts, bas_vers_haut))), "position des étiquettes de valeur ≠ valeur + 4")
    verifier([to_hex(t.get_color()).upper() for t in ax.texts] == [p["value_color"] for p in bas_vers_haut], "couleurs des étiquettes de valeur ≠ données")
    verifier([t.get_fontweight() == "bold" for t in ax.texts] == [p["value_bold"] for p in bas_vers_haut], "graisse des étiquettes de valeur ≠ données")
    verifier([t.get_text() for t in ax.get_yticklabels()] == [p["label"] for p in bas_vers_haut], "libellés de l'axe vertical ≠ données")
    verifier([to_hex(t.get_color()).upper() for t in ax.get_yticklabels()] == [p["tick_color"] for p in bas_vers_haut], "couleurs des libellés ≠ données")
    verifier(ax.get_xlabel() == D["meta"]["axes"]["x"]["label"], "libellé de l'axe x ≠ données")
    verifier(tuple(ax.get_xlim()) == tuple(D["meta"]["axes"]["x"]["domain"]), "étendue de l'axe x ≠ 0–330")
    verifier(not ax.spines["left"].get_visible() and ax.spines["bottom"].get_visible(), "traits d'axe : gauche masqué et bas visible attendus")
    # mise en forme décrite dans tools/reference/chart_specs/poids.md §4 : graduations visibles, tailles (pt), alignement des étiquettes
    bas, haut = ax.get_xlim()
    visibles = [float(t) for t in ax.get_xticks() if bas <= t <= haut]
    verifier(visibles == [float(t) for t in D["meta"]["axes"]["x"]["ticks"]], f"graduations x visibles {visibles} ≠ données")
    verifier(all(t.get_fontsize() == 11.5 and t.get_ha() == "left" and t.get_va() == "center" for t in ax.texts), "étiquettes de valeur : 11,5 pt, alignées à gauche, centrées verticalement attendus")
    verifier(all(t.get_fontsize() == 11.5 for t in ax.get_yticklabels()) and ax.xaxis.label.get_fontsize() == 12.0, "tailles des libellés (11,5 pt) et du titre d'axe (12 pt) ≠ spécification")
    verifier(tuple(round(v, 4) for v in ax.get_ylim()) == (-0.7075, 7.7075), f"étendue y {ax.get_ylim()} ≠ (−0,7075 ; 7,7075)")
    verifier(all(c.get_text() == "" for c in [ax.yaxis.label]) and ax.get_ylabel() == "", "la figure ne doit pas avoir de titre d'axe vertical")
    comparer_png(fig)
    plt.close(fig)


def comparer_png(fig):
    """Le PNG du dépôt est-il bien celui que produit le code ? (avertissement seulement)"""
    try:
        import numpy as np
        from PIL import Image
        buf = io.BytesIO()
        fig.savefig(buf, dpi=220, transparent=True, format="png")
        buf.seek(0)
        a = np.asarray(Image.open(buf).convert("RGBA")).astype(int)
        b = np.asarray(Image.open(RACINE / "figures" / f"{NOM_FIGURE}.png").convert("RGBA")).astype(int)
        if a.shape != b.shape:
            print(f"  AVERTISSEMENT : taille du PNG rejoué {a.shape} ≠ figures/{NOM_FIGURE}.png {b.shape}")
            return
        ecart = np.abs(a - b).sum(axis=2)
        if ecart.mean() > 1 or (ecart > 150).sum() > 200:
            print(f"  AVERTISSEMENT : le PNG du dépôt n'est plus celui du code (écart moyen {ecart.mean():.2f}) : relire la figure")
        else:
            print(f"  PNG du dépôt = rendu du code (écart moyen {ecart.mean():.4f}, {(ecart > 150).sum()} pixels > 150)")
    except Exception as e:  # noqa: BLE001
        print(f"  (comparaison PNG sautée : {type(e).__name__}: {e})")


# ---------------------------------------------------------------------------
# 8. Écriture du fichier et relecture par node
# ---------------------------------------------------------------------------
ENTETE = f"""/* ATAY — données de la slide « {ID} » (slide « extra », slide 14 du livrable d'origine) : {TITRE}
   Figure d'origine : figures/{NOM_FIGURE}.png (fonction g_poids() de src/04_graphiques.py).
   Généré par tools/data/build_poids.py le {D['meta']['generated']} — NE PAS ÉDITER À LA MAIN (relancer le script).
   Sources et colonnes :
     - data_prep/importations_alimentaires_usd.csv (index annee ; colonnes Sucre, Blé, Huile de palme, Huile de soja, Lait et crème concentrés (poudre),
       Riz, Thé, Huile de tournesol, Farine de blé ; USD) : moyenne 2023–2025 ÷ 1e6, arrondie à l'entier = valeur tracée
     - data_prep/resultats.json : poids.{{alim_moy_2023_2025_musd, part_importations_pct, part_moy_2020_2025_pct, sucre_sup_ble_annees}},
       annee_reference['2024'].{{part_importations_totales_pct, part_pib_pct, usd_par_hab, mru_par_hab}}
     - data_prep/commerce_annuel.csv et macro.csv : recalcul des chiffres de l'encadré (thé + sucre ; importations totales, PIB, population)
   Lecture : products[] = les 8 barres DANS L'ORDRE D'AFFICHAGE (de haut en bas) ; value = longueur tracée (M USD, entier) ; value_label = texte
   exact de la figure ; exact = moyenne non arrondie ; annual = valeurs annuelles 2023–2025 (info-bulles) ; sugar_vs_wheat = comparaison
   année par année 2020–2025 (justifie « depuis 2023 ») ; kpi = chiffres de l'encadré d'origine ; meta.texts = titre, sous-titre, source et encadré
   d'origine (aucun n'est dans Canva : slide « extra »).
   Spécification complète : tools/reference/chart_specs/{ID}.md */
"""


def ecrire():
    corps = dumps(D).replace("\u202f", "\\u202f").replace("\u00a0", "\\u00a0")  # espaces insécables rendues visibles
    texte = (ENTETE + "(window.ATAY = window.ATAY || {}).data = window.ATAY.data || {};  "
             + f"window.ATAY.data['{ID}'] = " + corps + ";\n")
    SORTIE.parent.mkdir(parents=True, exist_ok=True)
    SORTIE.write_text(texte, encoding="utf-8")
    print(f"Écrit : {SORTIE.relative_to(RACINE)} ({len(texte.encode('utf-8')) / 1024:.1f} Ko)")


def controle_node():
    """Charge le fichier avec node (vm, sans navigateur) et compare à l'objet Python."""
    from shutil import which
    if which("node") is None:
        print("  (node introuvable : relecture JavaScript sautée)")
        return
    js = ("const vm=require('vm'),fs=require('fs');const ctx={window:{}};vm.createContext(ctx);"
          f"vm.runInContext(fs.readFileSync({json.dumps(str(SORTIE))},'utf8'),ctx);"
          f"process.stdout.write(JSON.stringify(ctx.window.ATAY.data[{json.dumps(ID)}]));")
    out = subprocess.run(["node", "-e", js], capture_output=True, text=True)
    verifier(out.returncode == 0, f"node n'a pas pu charger {SORTIE.name} : {out.stderr.strip()[:300]}")
    if out.returncode == 0:
        verifier(json.loads(out.stdout) == json.loads(json.dumps(D)), "le fichier relu par node diffère des données calculées")
        print(f"  node : data/{ID}.js se charge et correspond exactement aux données calculées")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--sans-figure", action="store_true", help="ne pas rejouer g_poids (geopandas absent)")
    args = ap.parse_args()
    controles_chiffres()
    controles_textes()
    if not args.sans_figure:
        controles_figure()
    ecrire()
    controle_node()
    if ECHECS:
        print(f"\nÉCHEC : {len(ECHECS)} assertion(s) en défaut :")
        for e in ECHECS:
            print("  -", e)
        sys.exit(1)
    print(f"\nToutes les assertions sont satisfaites ({NB_OK} vérifications).")
