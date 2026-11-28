#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Construit presentation_web/data/budgets.js  (slide Canva 20).

Titre : « En 2024, la facture thé + sucre (13,9 milliards MRU) vaut 2,5 fois le budget de la Santé »
Figure : figures/f18_budgets_ministeres.png  (fonction g_budgets de src/04_graphiques.py)
Image du PPTX : presentation_web/tools/reference/charts/canva_slide20_chart_image23.png (identique à la figure, à l'échelle près)

Sources (chemins relatifs à RACINE = dossier atay-datastory) :
  data_prep/commerce_annuel.csv          valeur_usd, taux_change_mru_usd, valeur_mru_calc  (produits « the » et « sucre », 2021–2025)
  data_prep/budgets_ministeres.csv       annee, titre, ministere, libelle_lf, budget_mru  (Lois de finances initiales)
  data_prep/resultats_complements.json   clé « budgets » : valeurs arrondies à 2 décimales TELLES QUE TRACÉES par la figure
  data_prep/resultats.json               recoupements : annee_reference (2024, 2025), simulation_2030.total_2024_musd
  finale_presentation/ATAY.pptx          slide 20 : titre de la slide Canva
  livrables/ATAY_presentation.pptx       slide 15 : sous-titre, source et encadré de la version d'origine (absents de Canva)
  src/04_graphiques.py                   g_budgets : la figure est REJOUÉE sans rien écrire (barres, étiquettes, axes comparés)

Le script se termine par des ASSERTIONS qui recoupent les chiffres-clés avec resultats*.json, le titre de la slide, l'encadré
d'origine et la figure elle-même. Il n'écrit QUE presentation_web/data/budgets.js.

Lancement (depuis n'importe où) :
  /home/mady/Documents/cours/datastory-telling/project/.venv/bin/python \
      /home/mady/Documents/cours/datastory-telling/project/atay-datastory/presentation_web/tools/data/build_budgets.py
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
import math
import posixpath
import re
import subprocess
import zipfile
from pathlib import Path

import pandas as pd
from lxml import etree

ID = "budgets"
RACINE = Path(__file__).resolve().parents[3]  # …/atay-datastory
PREP = RACINE / "data_prep"
SRC = RACINE / "src"
WEB = RACINE / "presentation_web"
SORTIE = WEB / "data" / f"{ID}.js"
PPTX_CANVA = RACINE / "finale_presentation" / "ATAY.pptx"
PPTX_ORIGINE = RACINE / "livrables" / "ATAY_presentation.pptx"
NOM_FIGURE = "f18_budgets_ministeres"

# Palette ATAY telle qu'utilisée par la figure (src/04_graphiques.py)
VF, VO = "#086536", "#6E963D"            # thé (vert foncé) · sucre (olive)
OR, NOIR = "#B9782D", "#171717"          # orange « chiffre à retenir » · noir
GRIS, GRIS_TXT, CAFE_SOL = "#A7A396", "#5E5B52", "#CDBF98"
NBSP = "\u00a0"

ANNEES = [2021, 2022, 2023, 2024, 2025]
MINISTERES = {"education": "Éducation nationale", "health": "Santé", "agriculture": "Agriculture"}
CLE_RATIO = {"health": "ratio_facture_sante", "education": "ratio_facture_education", "agriculture": "ratio_facture_agriculture"}

# Étiquettes lues SUR LA FIGURE (transcription visuelle de figures/f18_budgets_ministeres.png, de gauche à droite :
# facture, Éducation, Santé, Agriculture), recoupées plus bas avec le calcul.
ETIQUETTES_FIGURE = {
    2021: ["6,9", "7,1", "4,1", "2,5"],
    2022: ["11,8", "7,3", "5,0", "2,8"],
    2023: ["11,8", "7,6", "5,5", "4,1"],
    2024: ["13,9", "8,7", "5,7", "4,0"],
    2025: ["10,6", "9,5", "6,2", "4,6"],
}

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
com = pd.read_csv(PREP / "commerce_annuel.csv")
the = com[com.produit == "the"].set_index("annee")
suc = com[com.produit == "sucre"].set_index("annee")
bud = pd.read_csv(PREP / "budgets_ministeres.csv")
RC = json.load(open(PREP / "resultats_complements.json", encoding="utf-8"))["budgets"]
R = json.load(open(PREP / "resultats.json", encoding="utf-8"))

# ---------------------------------------------------------------------------
# 2. Construction des lignes (une par année)
# ---------------------------------------------------------------------------
rows = []
for a in ANNEES:
    k = str(a)
    usd_t, usd_s = float(the.valeur_usd[a]), float(suc.valeur_usd[a])
    fx = float(the.taux_change_mru_usd[a])
    verifier(fx == float(suc.taux_change_mru_usd[a]), f"{a} : taux de change différent pour thé et sucre")
    mru_t, mru_s = float(the.valeur_mru_calc[a]), float(suc.valeur_mru_calc[a])
    verifier(proche(mru_t, usd_t * fx, 1e-6 * mru_t) and proche(mru_s, usd_s * fx, 1e-6 * mru_s),
             f"{a} : valeur_mru_calc ≠ valeur_usd × taux_change_mru_usd")
    # valeurs tracées par la figure : arrondies à 2 décimales dans resultats_complements.json (03b_complements.py)
    t2, s2 = RC["the_mds_mru"][k], RC["sucre_mds_mru"][k]
    verifier(round(mru_t / 1e9, 2) == t2 and round(mru_s / 1e9, 2) == s2, f"{a} : milliards MRU thé/sucre recalculés ≠ resultats_complements.json")
    total2 = round(s2 + t2, 2)
    verifier(total2 == RC["facture_mds_mru"][k], f"{a} : somme thé + sucre arrondis ≠ facture_mds_mru")
    total_mru = mru_t + mru_s
    ligne = {
        "year": a,
        "tick": f"{a}*" if a == 2025 else str(a),
        "provisional": a == 2025,
        "fx_mru_per_usd": fx,
        "bill": {
            "tea_value": t2, "sugar_value": s2, "total_value": total2,
            # étiquette de la figure = nb(s + t, 1) avec s et t DÉJÀ arrondis à 2 décimales (double arrondi : voir notes)
            "total_label": fr(s2 + t2, 1),
            "total_exact": round(total_mru / 1e9, 6),
            "tea_usd": usd_t, "sugar_usd": usd_s,
        },
    }
    ratio, ratio_exact = {}, {}
    for cle, nom in MINISTERES.items():
        lf = bud[(bud.annee == a) & (bud.ministere == nom)]
        verifier(len(lf) == 1, f"{a} {nom} : {len(lf)} ligne(s) dans budgets_ministeres.csv")
        lf = lf.iloc[0]
        v = RC["budgets_mds_mru"][nom][k]
        verifier(round(int(lf.budget_mru) / 1e9, 2) == v, f"{a} {nom} : budget_mru ÷ 1e9 ≠ resultats_complements.json")
        ligne[cle] = {"value": v, "label": fr(v, 1), "mru": int(lf.budget_mru), "lf_title": int(lf.titre), "lf_label": str(lf.libelle_lf)}
        ratio_exact[cle] = total_mru / int(lf.budget_mru)
        ratio[cle] = round(ratio_exact[cle], 1)
        verifier(ratio[cle] == RC[CLE_RATIO[cle]][k], f"{a} : rapport facture ÷ {nom} recalculé ({ratio[cle]}) ≠ {RC[CLE_RATIO[cle]][k]}")
    ligne["ratio"] = ratio
    ligne["ratio_exact"] = {c: round(x, 4) for c, x in ratio_exact.items()}
    rows.append(ligne)

par_annee = {r["year"]: r for r in rows}
r24 = par_annee[2024]

# ---------------------------------------------------------------------------
# 3. Chiffres du titre et de l'encadré d'origine
# ---------------------------------------------------------------------------
depasse_edu = [r["year"] for r in rows if r["bill"]["total_exact"] > r["education"]["mru"] / 1e9]
depuis = min(depasse_edu)
verifier(depasse_edu == list(range(depuis, 2026)), f"la facture dépasse l'Éducation de façon non continue : {depasse_edu}")
somme3 = [r["year"] for r in rows if r["bill"]["total_exact"] > sum(r[c]["mru"] for c in MINISTERES) / 1e9]
cumul = {
    "bill": round(sum(r["bill"]["total_exact"] for r in rows), 1),
    "health": round(sum(r["health"]["mru"] for r in rows) / 1e9, 1),
    "education": round(sum(r["education"]["mru"] for r in rows) / 1e9, 1),
}
highlights = {
    "year": 2024,
    "bill_value": r24["bill"]["total_value"], "bill_label": fr(r24["bill"]["total_value"], 1),
    "health_value": r24["health"]["value"], "health_label": r24["health"]["label"], "health_mru": r24["health"]["mru"],
    "ratio_health": r24["ratio"]["health"], "ratio_health_exact": r24["ratio_exact"]["health"],
    "ratio_education": r24["ratio"]["education"],
    "bill_above_education_since": depuis,
    "bill_above_sum_of_three_years": somme3,
    "cumul_2021_2025": {**cumul, "bill_label": fr(cumul["bill"]), "health_label": fr(cumul["health"], 1)},
}

TITRE = (f"En 2024, la facture thé + sucre ({fr(highlights['bill_value'], 1)} milliards MRU) vaut "
         f"{fr(highlights['ratio_health'], 1)} fois le budget de la Santé")
SOUS_TITRE = ("Facture thé + sucre importés (valeur déclarée) et budgets votés de trois ministères, "
              "milliards de MRU, 2021–2025 (2025* provisoire)")
SOURCE = (f"Ministère des Finances, Lois de finances initiales 2021–2025 (total du titre{NBSP}: fonctionnement + investissement sur "
          f"ressources nationales{NBSP}; *2021{NBSP}: Développement rural){NBSP}; UN Comtrade (HS 0902, 1701), change FAOSTAT. "
          "Calculs de l'auteur.")
KPI = {"value": f"×{NBSP}{fr(highlights['ratio_health'], 1)}", "label": "facture thé + sucre ÷ budget du ministère de la Santé (2024)"}
POINTS = [
    {"lead": f"Plus que l'école{NBSP}:",
     "text": f"la facture dépasse le budget de l'Éducation nationale chaque année depuis {depuis} "
             f"(×{NBSP}{fr(highlights['ratio_education'], 1)} en 2024)."},
    {"lead": f"Cumul 2021–2025{NBSP}:",
     "text": f"{highlights['cumul_2021_2025']['bill_label']} milliards MRU de thé et de sucre, "
             f"contre {highlights['cumul_2021_2025']['health_label']} pour la Santé."},
    {"lead": f"Ordre de grandeur{NBSP}:",
     "text": f"la facture est payée par les importateurs et les ménages, pas par l'État{NBSP}; "
             "celle du thé est sous-évaluée (données miroirs)."},
]

SERIES = [
    {"id": "bill", "label": "facture thé + sucre (import.)", "color": VO, "legend_bold": True, "legend_color": NOIR,
     "value_color": VF, "value_bold": True,
     "parts": [{"id": "tea", "label": "thé", "color": VF, "position": "base de la barre"},
               {"id": "sugar", "label": "sucre", "color": VO, "position": "au-dessus du thé"}]},
    {"id": "education", "label": "budget Éducation nationale", "color": CAFE_SOL, "legend_bold": False, "legend_color": GRIS_TXT,
     "value_color": GRIS_TXT, "value_bold": False},
    {"id": "health", "label": "budget Santé", "color": OR, "legend_bold": True, "legend_color": NOIR,
     "value_color": OR, "value_bold": True},
    {"id": "agriculture", "label": "budget Agriculture*", "color": GRIS, "legend_bold": False, "legend_color": GRIS_TXT,
     "value_color": GRIS_TXT, "value_bold": False},
]
LEGENDE_NOTE = "dont thé (bas de la barre, vert foncé)"

# ---------------------------------------------------------------------------
# 4. Assemblage
# ---------------------------------------------------------------------------
code_fig = code_fonction("g_budgets")
D = {
    "meta": {
        "id": ID,
        "canva": 20,
        "tier": "core",
        "figure": NOM_FIGURE,
        "title": TITRE,
        "unit": "milliards de MRU (ouguiyas)",
        "currency_note": "MRU = nouvelle ouguiya (1 MRU = 10 anciennes MRO depuis le 1er janvier 2018).",
        "years": ANNEES,
        "provisional_year": 2025,
        "bar_order": [s["id"] for s in SERIES],
        "axes": {
            "x": {"domain": [-0.55, 4.55], "group_width": 0.8, "bar_width": 0.2, "bar_centers": [-0.3, -0.1, 0.1, 0.3],
                  "tick_labels": [{"year": r["year"], "text": r["tick"]} for r in rows]},
            "y": {"domain": [0, 17.5], "ticks": [0, 2, 4, 6, 8, 10, 12, 14, 16], "label": "milliards de MRU (ouguiyas)", "grid": True},
        },
        "legend_note": LEGENDE_NOTE,
        "asterisks": [
            {"mark": "2025*", "where": "graduation « 2025* » de l'axe des années",
             "meaning": "provisoire (statut des données 2025 dans commerce_annuel.csv : « provisoire (publication récente, révisable) »)",
             "original_text": "(2025* provisoire)"},
            {"mark": "budget Agriculture*", "where": "légende",
             "meaning": "pour 2021 le titre budgétaire est « Développement rural » (agriculture et élevage)",
             "original_text": "*2021 : Développement rural"},
        ],
        "texts": {
            "title": TITRE,
            "subtitle": SOUS_TITRE,
            "source": SOURCE,
            "kpi": KPI,
            "points": POINTS,
            "present_in_canva": ["title"],
        },
        "sources": [
            {"file": "data_prep/commerce_annuel.csv", "filter": "produit in ('the','sucre'), annee 2021–2025",
             "columns": ["valeur_usd", "taux_change_mru_usd", "valeur_mru_calc"],
             "role": "facture = valeur déclarée UN Comtrade (HS 0902 thé, HS 1701 sucre) × taux de change annuel FAOSTAT (MRU par USD)"},
            {"file": "data_prep/budgets_ministeres.csv", "columns": ["annee", "titre", "ministere", "libelle_lf", "budget_mru"],
             "role": "budgets votés (Lois de finances initiales 2021–2025), total du titre : 53 Santé, 25 Éducation nationale, 22 Agriculture"},
            {"file": "data_prep/resultats_complements.json", "keys": ["budgets.*"],
             "role": "valeurs arrondies à 2 décimales (milliards de MRU) et rapports, telles que tracées par la figure (src/03b_complements.py)"},
        ],
        "notes": [
            "Chaque année : 4 barres accolées (facture, Éducation, Santé, Agriculture) ; la facture est empilée : thé (vert foncé) à la base, sucre (olive) au-dessus.",
            "Valeurs tracées = valeurs arrondies à 2 décimales de resultats_complements.json ; étiquettes à 1 décimale (virgule, zéro final conservé : 5,0 ; 4,0).",
            "Le rapport « × 2,5 » du titre vient des valeurs exactes (13,935 ÷ 5,685 = 2,4511) : recalculé depuis les valeurs arrondies il donnerait 2,4 (13,94 ÷ 5,69 = 2,4499). Utiliser highlights.ratio_health.",
            "Étiquette 2025 de la facture = « 10,6 » (figure et slide Canva) : double arrondi 9,65 + 0,90 = 10,55 → 10,6 ; la valeur exacte 10,549 donnerait 10,5. À conserver pour rester fidèle à la figure.",
            "2021 : le budget de l'Éducation (7,14) dépasse la facture (6,87) : rapport exact 0,96, arrondi à « 1,0 » dans resultats_complements.json. « Depuis 2022 » est exact.",
            "La barre 2025 est PLEINE dans la figure actuelle et dans Canva (l'ancienne version du livrable la hachurait) ; seul l'astérisque de « 2025* » signale le provisoire.",
            "La facture d'importation est payée par les importateurs et les ménages, pas par l'État : comparaison d'ordre de grandeur (texte d'origine de l'encadré).",
            "Les budgets ne sont pas strictement le même ministère d'une année à l'autre (lf_label) : Éducation renommé en 2022 et en 2025 ; Agriculture = « Développement rural » en 2021 et « Agriculture et Souveraineté alimentaire » en 2025.",
        ],
        "generated": datetime.date.today().isoformat(),
        "script": "tools/data/build_budgets.py",
        "figure_code": {"file": "src/04_graphiques.py", "function": "g_budgets", "sha256_12": hashlib.sha256(code_fig.encode("utf-8")).hexdigest()[:12]},
    },
    "series": SERIES,
    "rows": rows,
    "highlights": highlights,
}


# ---------------------------------------------------------------------------
# 5. Assertions de recoupement (resultats*.json, titre Canva, encadré d'origine)
# ---------------------------------------------------------------------------
def controles_chiffres():
    print("Recoupements avec resultats.json / resultats_complements.json")
    A24, A25 = R["annee_reference"]["2024"], R["annee_reference"]["2025"]
    verifier(A24["sucre_mds_mru"] == par_annee[2024]["bill"]["sugar_value"] and A24["the_mds_mru"] == par_annee[2024]["bill"]["tea_value"],
             "resultats.json annee_reference 2024 (the/sucre mds MRU) ≠ barres 2024")
    verifier(A25["sucre_mds_mru"] == par_annee[2025]["bill"]["sugar_value"] and A25["the_mds_mru"] == par_annee[2025]["bill"]["tea_value"],
             "resultats.json annee_reference 2025 (the/sucre mds MRU) ≠ barres 2025")
    verifier(highlights["bill_value"] == 13.94 and highlights["bill_label"] == "13,9", "facture 2024 ≠ 13,94 (13,9)")
    verifier(highlights["health_mru"] == 5_685_439_232, "budget Santé 2024 ≠ 5 685 439 232 MRU (valeur citée par l'AMI, contrôle de 03b)")
    verifier(highlights["ratio_health"] == RC["ratio_facture_sante"]["2024"] == 2.5, "rapport facture ÷ Santé 2024 ≠ 2,5")
    verifier(highlights["ratio_education"] == RC["ratio_facture_education"]["2024"] == 1.6, "rapport facture ÷ Éducation 2024 ≠ 1,6")
    verifier(round(13.94 / 5.69, 1) == 2.4, "piège de fidélité : 13,94 ÷ 5,69 devrait donner 2,4 (valeurs arrondies) et non 2,5")
    verifier(2.45 < highlights["ratio_health_exact"] < 2.46, "rapport exact facture ÷ Santé 2024 hors de [2,45 ; 2,46]")
    verifier(highlights["cumul_2021_2025"]["bill"] == RC["cumul_facture_2021_2025_mds_mru"] == 55.0, "cumul facture 2021–2025 ≠ 55,0")
    verifier(highlights["cumul_2021_2025"]["health"] == RC["cumul_sante_2021_2025_mds_mru"] == 26.5, "cumul Santé 2021–2025 ≠ 26,5")
    verifier(highlights["cumul_2021_2025"]["education"] == RC["cumul_education_2021_2025_mds_mru"] == 40.3, "cumul Éducation 2021–2025 ≠ 40,3")
    verifier(somme3 == RC["annees_facture_sup_3_ministeres"] == [], "années où la facture dépasse la somme des trois budgets ≠ []")
    verifier(depuis == 2022, "la facture dépasse l'Éducation depuis 2022 (texte d'origine)")
    verifier(par_annee[2021]["bill"]["total_exact"] < par_annee[2021]["education"]["mru"] / 1e9
             and par_annee[2021]["ratio"]["education"] == 1.0 and par_annee[2021]["ratio_exact"]["education"] < 1,
             "2021 : l'Éducation devrait dépasser la facture (rapport exact < 1 arrondi à 1,0)")
    verifier(par_annee[2025]["bill"]["total_label"] == "10,6" and fr(par_annee[2025]["bill"]["total_exact"], 1) == "10,5",
             "étiquette 2025 : double arrondi attendu (10,6 affiché ; 10,5 avec la valeur exacte)")
    # cohérence entre slides : la facture 2024 en USD est celle de la slide « facture » (352 M USD)
    usd24 = (par_annee[2024]["bill"]["tea_usd"] + par_annee[2024]["bill"]["sugar_usd"]) / 1e6
    verifier(round(usd24) == 352 == R["simulation_2030"]["total_2024_musd"], "facture 2024 en USD ≠ 352 M USD (slide « facture »)")
    verifier(proche(usd24 * par_annee[2024]["fx_mru_per_usd"] / 1e3, par_annee[2024]["bill"]["total_exact"], 1e-6),
             "facture 2024 : M USD × taux ≠ milliards MRU")
    # étiquettes lues sur la figure
    for a, att in ETIQUETTES_FIGURE.items():
        r = par_annee[a]
        verifier([r["bill"]["total_label"], r["education"]["label"], r["health"]["label"], r["agriculture"]["label"]] == att,
                 f"{a} : étiquettes calculées ≠ étiquettes lues sur la figure {att}")


def controles_textes():
    print("Recoupements avec le texte des slides (Canva 20, livrable d'origine 15)")
    if PPTX_CANVA.exists():
        canva = [norm(p) for p in paragraphes_pptx(PPTX_CANVA, 20)]
        verifier(norm(TITRE) in canva, f"titre calculé absent de la slide Canva 20 : {TITRE!r} / {canva!r}")
        verifier(len(canva) == 1, f"la slide Canva 20 devrait ne contenir que le titre, trouvé {len(canva)} paragraphes")
    else:
        print(f"  (ignoré : {PPTX_CANVA} introuvable)")
    if PPTX_ORIGINE.exists():
        orig = [norm(p) for p in paragraphes_pptx(PPTX_ORIGINE, 15)]
        attendus = [TITRE, SOUS_TITRE, SOURCE, KPI["value"], KPI["label"]] + [f"{p['lead']} {p['text']}" for p in POINTS]
        for t in attendus:
            verifier(norm(t) in orig, f"texte calculé absent du livrable d'origine (slide 15) : {norm(t)!r}")
    else:
        print(f"  (ignoré : {PPTX_ORIGINE} introuvable)")


# ---------------------------------------------------------------------------
# 6. Rejeu de la figure d'origine (aucune écriture : `sauver` est remplacée)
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
    print("Rejeu de g_budgets (src/04_graphiques.py) et comparaison barre par barre, étiquette par étiquette")
    mod = charger_figures()
    if mod is None:
        return
    import matplotlib.pyplot as plt
    from matplotlib.colors import to_hex
    pris = []
    mod.sauver = lambda fig, nom: pris.append((fig, nom))  # rien n'est écrit dans figures/
    mod.g_budgets()
    fig, nom = pris[0]
    verifier(nom == NOM_FIGURE, f"nom de figure inattendu : {nom}")
    ax = fig.axes[0]
    w = 0.2
    att = []
    coul = {s["id"]: s["color"] for s in SERIES}
    for i, r in enumerate(rows):
        t, s = r["bill"]["tea_value"], r["bill"]["sugar_value"]
        c0, c1, c2, c3 = D["meta"]["axes"]["x"]["bar_centers"]  # centres des 4 barres autour de la graduation i
        att += [(i + c0 - w / 2, 0.0, t, VF), (i + c0 - w / 2, t, s, VO)]
        for cx, cle in zip((c1, c2, c3), MINISTERES):
            att.append((i + cx - w / 2, 0.0, r[cle]["value"], coul[cle]))
    reel = [(p.get_x(), p.get_y(), p.get_height(), to_hex(p.get_facecolor()).upper()) for p in ax.patches]
    verifier(len(reel) == len(att) == 25, f"nombre de rectangles : figure {len(reel)}, données {len(att)}")
    verifier(all(proche(a[0], b[0]) and proche(a[1], b[1]) and proche(a[2], b[2]) and a[3] == b[3] for a, b in zip(att, reel)),
             "au moins une barre (position, base, hauteur ou couleur) diffère entre la figure rejouée et les données")
    verifier(all(abs(p.get_width() - w) < 1e-12 for p in ax.patches), "largeur de barre ≠ 0,2")
    textes = []
    for r in rows:
        textes += [r["bill"]["total_label"], r["education"]["label"], r["health"]["label"], r["agriculture"]["label"]]
    textes += [s["label"] for s in SERIES] + [LEGENDE_NOTE]
    verifier([t.get_text() for t in ax.texts] == textes, "textes de la figure rejouée ≠ étiquettes/légende des données")
    verifier([t.get_text() for t in ax.get_xticklabels()] == [r["tick"] for r in rows], "graduations de l'axe x ≠ 2021…2025*")
    verifier(ax.get_ylabel() == D["meta"]["axes"]["y"]["label"], "libellé de l'axe y ≠ données")
    verifier(tuple(ax.get_ylim()) == tuple(D["meta"]["axes"]["y"]["domain"]) and tuple(ax.get_xlim()) == tuple(D["meta"]["axes"]["x"]["domain"]),
             "étendue des axes ≠ données")
    # la légende directe : couleurs des carrés dans l'ordre des séries
    carres = [to_hex(c.get_facecolor()[0]).upper() for c in ax.collections]
    verifier(carres == [VO, CAFE_SOL, OR, GRIS], f"carrés de légende {carres}")
    # mise en forme décrite dans tools/reference/chart_specs/budgets.md §4 : graduations visibles, tailles (pt), couleurs et graisses des 25 textes,
    # position des étiquettes (valeur + 0,25), carrés de légende (centrés sur y = 16,4, aire 90 pt²), note « dont thé » en (−0,45 ; 15,2)
    haut = [float(t) for t in ax.get_yticks() if ax.get_ylim()[0] <= t <= ax.get_ylim()[1]]
    verifier(haut == [float(t) for t in D["meta"]["axes"]["y"]["ticks"]], f"graduations y visibles {haut} ≠ données")
    att_txt = []
    for r in rows:
        att_txt += [(10.0, VF, "bold"), (9.0, GRIS_TXT, "normal"), (9.0, OR, "bold"), (9.0, GRIS_TXT, "normal")]
    att_txt += [(10.5, s_["legend_color"], "bold" if s_["legend_bold"] else "normal") for s_ in SERIES] + [(9.5, VF, "normal")]
    reel_txt = [(t.get_fontsize(), to_hex(t.get_color()).upper(), t.get_fontweight()) for t in ax.texts]
    verifier(reel_txt == att_txt, "taille, couleur ou graisse d'un texte de la figure ≠ spécification")
    pos_ok = True
    for i, r in enumerate(rows):
        c0, c1, c2, c3 = D["meta"]["axes"]["x"]["bar_centers"]
        for k, (cx, val) in enumerate(((c0, r["bill"]["total_value"]), (c1, r["education"]["value"]), (c2, r["health"]["value"]), (c3, r["agriculture"]["value"]))):
            x, y = ax.texts[4 * i + k].get_position()
            pos_ok &= proche(x, i + cx) and proche(y, val + 0.25, 1e-9)
    verifier(pos_ok, "position d'une étiquette de valeur ≠ (centre de la barre ; valeur + 0,25)")
    verifier(all(proche(c.get_offsets()[0][1], 16.4) and proche(float(c.get_sizes()[0]), 90.0) for c in ax.collections), "carrés de légende : y = 16,4 et aire 90 pt² attendus")
    verifier(proche(ax.texts[24].get_position()[0], -0.45) and proche(ax.texts[24].get_position()[1], 15.2), "note « dont thé » ≠ (−0,45 ; 15,2)")
    verifier(proche(ax.get_ylim()[1], 17.5) and ax.spines["left"].get_visible() and ax.spines["bottom"].get_visible()
             and not ax.spines["top"].get_visible() and not ax.spines["right"].get_visible(), "traits d'axe attendus : gauche et bas seulement")
    # le PNG du dépôt est-il bien celui que produit le code ? (avertissement seulement)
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
        else:
            ecart = np.abs(a - b).sum(axis=2)
            if ecart.mean() > 1 or (ecart > 150).sum() > 200:
                print(f"  AVERTISSEMENT : le PNG du dépôt n'est plus celui du code (écart moyen {ecart.mean():.2f}) : relire la figure")
            else:
                print(f"  PNG du dépôt = rendu du code (écart moyen {ecart.mean():.4f}, {(ecart > 150).sum()} pixels > 150)")
    except Exception as e:  # noqa: BLE001
        print(f"  (comparaison PNG sautée : {type(e).__name__}: {e})")
    plt.close(fig)


# ---------------------------------------------------------------------------
# 7. Écriture du fichier et relecture par node
# ---------------------------------------------------------------------------
ENTETE = f"""/* ATAY — données de la slide « {ID} » (Canva 20) : {TITRE}
   Figure d'origine : figures/{NOM_FIGURE}.png (fonction g_budgets() de src/04_graphiques.py) ; image Canva : tools/reference/charts/canva_slide20_chart_image23.png.
   Généré par tools/data/build_budgets.py le {D['meta']['generated']} — NE PAS ÉDITER À LA MAIN (relancer le script).
   Sources et colonnes :
     - data_prep/commerce_annuel.csv (produit « the » puis « sucre », 2021–2025) : valeur_usd, taux_change_mru_usd, valeur_mru_calc
     - data_prep/budgets_ministeres.csv (Lois de finances initiales) : annee, titre, ministere, libelle_lf, budget_mru
     - data_prep/resultats_complements.json : budgets.{{the,sucre,facture}}_mds_mru, budgets_mds_mru, ratio_facture_*, cumul_*
     - data_prep/resultats.json : annee_reference['2024'|'2025'].{{the,sucre}}_mds_mru, simulation_2030.total_2024_musd (recoupements)
   Lecture : rows[] = un groupe par année (bill = facture empilée : tea_value à la base, sugar_value au-dessus ; education, health,
   agriculture = barres de budget) ; value = hauteur tracée (milliards de MRU, 2 décimales) ; label = texte EXACT de la figure
   (1 décimale, virgule) ; mru = montant exact voté ; ratio = rapport facture ÷ budget affiché (resultats_complements.json),
   ratio_exact = rapport sur valeurs non arrondies ; meta.texts = textes de la slide d'origine (seul le titre figure dans Canva).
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
        print("  node : data/budgets.js se charge et correspond exactement aux données calculées")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--sans-figure", action="store_true", help="ne pas rejouer g_budgets (geopandas absent)")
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
