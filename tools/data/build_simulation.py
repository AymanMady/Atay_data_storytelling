#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Construit presentation_web/data/simulation.js  (slide « extra » de la version d'origine, slide 19 du livrable à 21 slides).

Titre : « En 2030, la facture pourrait aller de 239 à 424 M USD selon le seul cours du sucre »
Figure : figures/f16_simulation_2030.png  (fonction g_simulation de src/04_graphiques.py) — pas de graphique équivalent dans Canva.

Sources (chemins relatifs à RACINE = dossier atay-datastory) :
  data_prep/resultats.json              simulation_2030.* (valeurs tracées, hypothèses), fournisseurs.*.premier_par_an (encadré)
  data_prep/commerce_annuel.csv         importations par habitant (import_kg_hab_calc), ratio prix import / prix mondial du sucre,
                                        valeur unitaire du thé, facture 2024 : RECALCUL COMPLET de la simulation (src/03_analyser.py)
  data_prep/prix_mondiaux_annuels.csv   cours mondial du sucre (USD/kg), 2015–2025 : prix bas (min), central (moyenne), haut (max)
  data_brut/wpp2024_population_age5_MRT.csv   population par classe d'âge (ONU WPP 2024, variante moyenne) : contrôle de la population 2030
  livrables/ATAY_presentation.pptx      slide 19 : titre, sous-titre, source et encadré « Ce qu'il faut retenir » d'origine
  src/04_graphiques.py                  g_simulation : la figure est REJOUÉE sans rien écrire (barres, hachures, étiquettes, axes comparés)

La population 2030 (6 062 528 habitants) vient de WPP2024_Demographic_Indicators_Medium_MRT.csv, fichier EXTERNE au projet
(…/projects/MauriData/…, absent de cette machine) : on la prend dans resultats.json et on la recoupe avec la somme des classes d'âge
de data_brut (écart d'arrondi ≤ 5 habitants).

Le script se termine par des ASSERTIONS qui recoupent les chiffres avec resultats.json, le texte de la slide d'origine et la figure.
Il n'écrit QUE presentation_web/data/simulation.js.

Lancement (depuis n'importe où) :
  /home/mady/Documents/cours/datastory-telling/project/.venv/bin/python \
      /home/mady/Documents/cours/datastory-telling/project/atay-datastory/presentation_web/tools/data/build_simulation.py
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

ID = "simulation"
RACINE = Path(__file__).resolve().parents[3]  # …/atay-datastory
PREP = RACINE / "data_prep"
BRUT = RACINE / "data_brut"
SRC = RACINE / "src"
WEB = RACINE / "presentation_web"
SORTIE = WEB / "data" / f"{ID}.js"
PPTX_ORIGINE = RACINE / "livrables" / "ATAY_presentation.pptx"
DIAPO_ORIGINE = 19
NOM_FIGURE = "f16_simulation_2030"

# Palette ATAY telle qu'utilisée par la figure (src/04_graphiques.py)
VF, VO = "#086536", "#6E963D"            # observé (vert foncé) · scénarios bas et central (olive)
OR, BEIGE = "#B9782D", "#F4F2E8"         # scénario haut (orange « chiffre à retenir ») · fond des barres hachurées
NBSP = "\u00a0"

# Valeurs lues SUR LA FIGURE (transcription visuelle de figures/f16_simulation_2030.png, de gauche à droite)
LUES_SUR_FIGURE = ["352 M USD", "239 M USD", "308 M USD", "424 M USD"]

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


def entier(x):
    """212.0 → 212 (un nombre rond s'écrit sans « .0 » dans le fichier) ; les autres valeurs restent inchangées."""
    return int(x) if isinstance(x, float) and x.is_integer() else x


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
R = json.load(open(PREP / "resultats.json", encoding="utf-8"))
SI = R["simulation_2030"]
com = pd.read_csv(PREP / "commerce_annuel.csv")
the = com[com.produit == "the"].set_index("annee")
suc = com[com.produit == "sucre"].set_index("annee")
prix = pd.read_csv(PREP / "prix_mondiaux_annuels.csv", index_col=0)

# ---------------------------------------------------------------------------
# 2. Recalcul complet de la simulation (mêmes formules que src/03_analyser.py)
# ---------------------------------------------------------------------------
pop2030 = SI["population_2030"]                   # ONU WPP 2024, variante moyenne, TPopulation1July × 1000 (fichier externe)
kg_s = float(suc.loc[2023:2025, "import_kg_hab_calc"].mean())
kg_t = float(the.loc[2023:2025, "import_kg_hab_calc"].mean())
ratio = float(suc.ratio_valeur_unitaire_sur_prix_mondial_calc.loc[2020:2025].mean())
d = the.loc[2020:2025]
vu_t = float(d.valeur_usd.sum() / (d.quantite_t.sum() * 1000))
pm = prix.loc[2015:2025, "sucre_monde_usd_kg"]
prix_scen = {"bas": float(pm.min()), "central": float(pm.mean()), "haut": float(pm.max())}
an_bas, an_haut = int(pm.idxmin()), int(pm.idxmax())
verifier((an_bas, an_haut) == (SI["annee_prix_bas"], SI["annee_prix_haut"]) == (2018, 2023), "années des prix bas/haut ≠ 2018/2023")

calc = {}
for cle, pw in prix_scen.items():
    fact_s, fact_t = pop2030 * kg_s * pw * ratio, pop2030 * kg_t * vu_t
    calc[cle] = {"sugar": fact_s / 1e6, "tea": fact_t / 1e6, "total": (fact_s + fact_t) / 1e6, "price": pw,
                 "usd": {"sugar": fact_s, "tea": fact_t, "total": fact_s + fact_t}}   # dollars bruts : écrits au centime dans bars[].usd
    res = SI["scenarios"][cle]
    verifier(round(calc[cle]["sugar"]) == res["sucre_musd"] and round(calc[cle]["tea"]) == res["the_musd"]
             and round(calc[cle]["total"]) == res["total_musd"], f"scénario {cle} : recalcul ≠ resultats.json")
    verifier(round(pw, 3) == res["prix_mondial_usd_kg"], f"scénario {cle} : prix mondial recalculé ≠ resultats.json")
    verifier(res["sucre_musd"] + res["the_musd"] == res["total_musd"], f"scénario {cle} : sucre + thé ≠ total (arrondis)")
obs_usd = (float(suc.valeur_usd[2024]) + float(the.valeur_usd[2024])) / 1e6
obs_sucre, obs_the = float(suc.valeur_usd[2024]) / 1e6, float(the.valeur_usd[2024]) / 1e6
verifier(round(obs_usd) == SI["total_2024_musd"] == 352, "facture 2024 observée ≠ 352 M USD")
sens = pop2030 * kg_s * prix_scen["central"] * ratio * 0.10 / 1e6
verifier(round(sens) == SI["sensibilite_10pct_prix_musd"] == 28, "sensibilité à +10 % du cours ≠ 28 M USD")
verifier(round(kg_s, 1) == SI["sucre_kg_hab"] == 86.5 and round(kg_t, 2) == SI["the_kg_hab"] == 3.56, "importations par habitant ≠ 86,5 / 3,56 kg")
verifier(round(ratio, 2) == SI["ratio_prix_import_sur_mondial"] == 1.46 and round(vu_t, 2) == SI["the_vu_usd_kg"] == 1.24, "ratio de prix ou valeur unitaire du thé ≠ 1,46 / 1,24")

# contrôle de la population 2030 avec les classes d'âge (data_brut) : écart d'arrondi seulement
w = pd.read_csv(BRUT / "wpp2024_population_age5_MRT.csv")
pop_ages = w.groupby("Time").PopTotal.sum() * 1000
verifier(abs(pop_ages[2030] - pop2030) <= 5, f"population 2030 : somme des classes d'âge {pop_ages[2030]:.0f} ≠ resultats.json {pop2030}")
verifier(abs(pop_ages[2025] - SI["population_2025_wpp"]) <= 5, "population 2025 : somme des classes d'âge ≠ resultats.json")

# ---------------------------------------------------------------------------
# 3. Barres (ordre d'affichage de gauche à droite)
# ---------------------------------------------------------------------------
def barre(bid, genre, scen, lignes, annee, prix_annee, valeur, sucre, the_, exact, prix_val, prix_exact, style, role):
    # exact = M USD à 6 décimales (1 USD près) ; usd = dollars AU CENTIME (sucre, thé, total) : c'est ce que le recalcul doit retrouver
    b = {"id": bid, "kind": genre, "scenario": scen, "tick_lines": lignes, "year": annee, "price_year": prix_annee,
         "value": entier(valeur), "value_label": f"{fr(valeur)} M USD",
         "sugar_musd": entier(sucre), "tea_musd": entier(the_),
         "exact": {k: round(exact[k], 6) for k in ("sugar", "tea", "total")},
         "usd": {k: round(exact["usd"][k], 2) for k in ("sugar", "tea", "total")},
         "world_price_usd_kg": prix_val, "world_price_usd_t": None if prix_val is None else int(round(prix_val * 1000)),
         "world_price_exact_usd_kg": prix_exact,   # pleine précision (jamais arrondi : sert au recalcul)
         "style": style, "role": role}
    return b


STYLE_OBS = {"fill": VF, "stroke": None, "stroke_width_pt": None, "hatch": None, "value_color": VF}
STYLE_SCEN = {"fill": BEIGE, "stroke": VO, "stroke_width_pt": 1.4, "hatch": "////", "value_color": VO}
STYLE_HAUT = {**STYLE_SCEN, "stroke": OR, "value_color": OR}
sc = SI["scenarios"]
bars = [
    barre("observed", "observed", None, ["2024", "(observé)"], 2024, None, SI["total_2024_musd"],
          round(obs_sucre, 1), round(obs_the, 1), {"sugar": obs_sucre, "tea": obs_the, "total": obs_usd,
                                                         "usd": {"sugar": float(suc.valeur_usd[2024]), "tea": float(the.valeur_usd[2024]),
                                                                 "total": float(suc.valeur_usd[2024]) + float(the.valeur_usd[2024])}},
          None, None, STYLE_OBS, "reference"),
    barre("low", "scenario", "bas", ["2030 · prix bas", f"(niveau {an_bas})"], 2030, an_bas, sc["bas"]["total_musd"],
          sc["bas"]["sucre_musd"], sc["bas"]["the_musd"], calc["bas"], sc["bas"]["prix_mondial_usd_kg"], calc["bas"]["price"], STYLE_SCEN, "range_end"),
    barre("central", "scenario", "central", ["2030 · prix", "central (moy.)"], 2030, None, sc["central"]["total_musd"],
          sc["central"]["sucre_musd"], sc["central"]["the_musd"], calc["central"], sc["central"]["prix_mondial_usd_kg"], calc["central"]["price"], STYLE_SCEN, "middle"),
    barre("high", "scenario", "haut", ["2030 · prix haut", f"(niveau {an_haut})"], 2030, an_haut, sc["haut"]["total_musd"],
          sc["haut"]["sucre_musd"], sc["haut"]["the_musd"], calc["haut"], sc["haut"]["prix_mondial_usd_kg"], calc["haut"]["price"], STYLE_HAUT, "range_end"),
]
verifier(all(proche(b["exact"]["sugar"] + b["exact"]["tea"], b["exact"]["total"], 1e-5) for b in bars), "exact : sucre + thé ≠ total")

cours = []
for a in range(2015, 2026):
    ligne = {"year": a, "usd_per_kg": float(prix.loc[a, "sucre_monde_usd_kg"])}
    if a == an_bas:
        ligne["scenario"] = "bas"
    if a == an_haut:
        ligne["scenario"] = "haut"
    cours.append(ligne)

# Séries annuelles brutes (PLEINE précision) dont les paramètres sont les moyennes : le fichier de données suffit à RETROUVER les trois
# scénarios au centime (voir recalculer_depuis_le_fichier plus bas). Les anciens champs « value » (arrondis de resultats.json) sont conservés.
kg_s_ans = [{"year": a, "kg": float(suc.import_kg_hab_calc[a])} for a in (2023, 2024, 2025)]
kg_t_ans = [{"year": a, "kg": float(the.import_kg_hab_calc[a])} for a in (2023, 2024, 2025)]
ratio_ans = [{"year": a, "ratio": float(suc.ratio_valeur_unitaire_sur_prix_mondial_calc[a])} for a in range(2020, 2026)]
the_ans = [{"year": a, "value_usd": float(the.valeur_usd[a]), "quantity_t": float(the.quantite_t[a])} for a in range(2020, 2026)]

assumptions = {
    "population_2030": {"value": pop2030, "source": "ONU, World Population Prospects 2024, variante moyenne, 1er juillet 2030"},
    "population_2025": {"value": SI["population_2025_wpp"], "source": "ONU, World Population Prospects 2024, variante moyenne, 1er juillet 2025"},
    "sugar_kg_per_capita": {"value": SI["sucre_kg_hab"], "exact": kg_s, "window": [2023, 2025], "by_year": kg_s_ans,
                            "what": "importations de sucre par habitant (kg/hab.), moyenne 2023–2025 de by_year"},
    "tea_kg_per_capita": {"value": SI["the_kg_hab"], "exact": kg_t, "window": [2023, 2025], "by_year": kg_t_ans,
                          "what": "importations de thé par habitant (kg/hab.), moyenne 2023–2025 de by_year"},
    "import_price_ratio": {"value": SI["ratio_prix_import_sur_mondial"], "exact": ratio, "window": [2020, 2025], "by_year": ratio_ans,
                           "what": "prix unitaire déclaré à l'import du sucre ÷ cours mondial de la même année, moyenne 2020–2025 de by_year"},
    "tea_unit_value_usd_kg": {"value": SI["the_vu_usd_kg"], "exact": vu_t, "window": [2020, 2025], "by_year": the_ans,
                              "what": "valeur unitaire déclarée du thé (USD/kg) = Σ value_usd ÷ (Σ quantity_t × 1000), 2020–2025"},
    "world_price_window": [2015, 2025],
    "world_price_rule": {"bas": f"minimum 2015–2025 (niveau {an_bas})", "central": "moyenne 2015–2025", "haut": f"maximum 2015–2025 (niveau {an_haut})"},
    "world_price_scenarios_usd_kg": {"bas": prix_scen["bas"], "central": prix_scen["central"], "haut": prix_scen["haut"]},
    "currency": "dollars US courants ; taux de change non simulé",
    "formula": "sucre = population 2030 × kg de sucre par habitant × cours mondial × ratio import/mondial ; "
               "thé = population 2030 × kg de thé par habitant × valeur unitaire déclarée du thé ; total = sucre + thé ; consommation par habitant inchangée",
    "text": SI["hypotheses"],
}
sensibilite = {"pct": 10, "musd": entier(SI["sensibilite_10pct_prix_musd"]), "exact": round(sens, 6), "usd": round(sens * 1e6, 2),
               "what": "facture supplémentaire par an pour +10 % sur le cours mondial du sucre (scénario central)"}

# ---------------------------------------------------------------------------
# 4. Textes de la slide d'origine
# ---------------------------------------------------------------------------
the_part = round(R["fournisseurs"]["the"]["premier_par_an"]["2024"][1])
suc_part = round(R["fournisseurs"]["sucre"]["premier_par_an"]["2024"][1])
TITRE = f"En 2030, la facture pourrait aller de {fr(bars[1]['value'])} à {fr(bars[3]['value'])} M USD selon le seul cours du sucre"
SOUS_TITRE = ("Facture thé + sucre en 2030 selon trois niveaux du cours mondial du sucre, à consommation par habitant inchangée "
              f"({fr(pop2030 / 1e6, 1)} M d'habitants)")
SOURCE = (f"SIMULATION de l'auteur{NBSP}: population ONU WPP 2024 (variante moyenne) × importations par habitant 2023–2025 × prix du sucre "
          "(Pink Sheet 2015–2025) × ratio import/mondial 2020–2025. USD courants.")
KPI_TXT = {"value": f"+{fr(sensibilite['musd'])} M", "label": f"USD par an pour +10{NBSP}% sur le cours mondial du sucre"}
POINTS = [
    {"lead": f"Prix{NBSP}:",
     "text": f"le cours a varié de {fr(bars[1]['world_price_usd_t'])} à {fr(bars[3]['world_price_usd_t'])} USD/t entre {an_bas} et {an_haut}."},
    {"lead": f"Concentration{NBSP}:", "text": f"un fournisseur pour {the_part}{NBSP}% du thé, un pour {suc_part}{NBSP}% du sucre (2024)."},
    {"lead": f"Mesure{NBSP}:", "text": f"valeurs douanières fragiles (rupture 2020, écart miroir du thé){NBSP}: le risque est mal suivi."},
]
BADGE = "SIMULATION — pas une prévision"

# ---------------------------------------------------------------------------
# 5. Assemblage
# ---------------------------------------------------------------------------
code_fig = code_fonction("g_simulation")
D = {
    "meta": {
        "id": ID,
        "canva": None,
        "tier": "extra",
        "original_slide": DIAPO_ORIGINE,
        "figure": NOM_FIGURE,
        "title": TITRE,
        "unit": "millions de dollars US courants (M USD)",
        "badge": BADGE,
        "axes": {
            "x": {"type": "category", "bar_width": 0.62, "domain": [-0.491, 3.491]},
            "y": {"domain": [0, 480], "ticks": [0, 100, 200, 300, 400], "label": "facture thé + sucre, millions USD courants", "grid": True},
        },
        "value_label_offset": 9,
        "texts": {"title": TITRE, "subtitle": SOUS_TITRE, "source": SOURCE, "kpi": KPI_TXT, "points": POINTS, "present_in_canva": []},
        "sources": [
            {"file": "data_prep/resultats.json", "keys": ["simulation_2030.*", "fournisseurs.{the,sucre}.premier_par_an['2024']"],
             "role": "valeurs tracées (arrondies à l'entier), hypothèses, sensibilité ; parts du premier fournisseur (encadré)"},
            {"file": "data_prep/commerce_annuel.csv", "filter": "produit in ('the','sucre')",
             "columns": ["import_kg_hab_calc", "ratio_valeur_unitaire_sur_prix_mondial_calc", "valeur_usd", "quantite_t"],
             "role": "recalcul complet de la simulation (formules de src/03_analyser.py) ; facture 2024 observée = valeur_usd thé + sucre"},
            {"file": "data_prep/prix_mondiaux_annuels.csv", "columns": ["annee", "sucre_monde_usd_kg"],
             "role": "cours mondial du sucre 2015–2025 : prix bas = minimum (2018), central = moyenne, haut = maximum (2023)"},
            {"file": "data_brut/wpp2024_population_age5_MRT.csv", "columns": ["Time", "PopTotal"],
             "role": "contrôle de la population 2030 (somme des classes d'âge ; écart d'arrondi ≤ 5 habitants)"},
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
            "Le 2024 « observé » n'est pas un scénario « prix 2024 » : il porte les quantités et la valeur unitaire réellement observées en 2024. Le comparer aux scénarios 2030 ne mesure pas un effet prix seul.",
        ],
        "generated": datetime.date.today().isoformat(),
        "script": "tools/data/build_simulation.py",
        "figure_code": {"file": "src/04_graphiques.py", "function": "g_simulation", "sha256_12": hashlib.sha256(code_fig.encode("utf-8")).hexdigest()[:12]},
    },
    "bars": bars,
    "assumptions": assumptions,
    "sensitivity": sensibilite,
    "world_sugar_price": cours,
}


# ---------------------------------------------------------------------------
# 6. Assertions de recoupement (resultats.json, texte de la slide d'origine)
# ---------------------------------------------------------------------------
def controles_chiffres():
    print("Recoupements avec resultats.json et avec les valeurs lues sur la figure")
    verifier([b["value_label"] for b in bars] == LUES_SUR_FIGURE, "étiquettes calculées ≠ valeurs lues sur la figure")
    verifier([b["value"] for b in bars] == [352, 239, 308, 424], "valeurs 352 / 239 / 308 / 424 attendues")
    verifier(bars[1]["value"] < bars[2]["value"] < bars[3]["value"], "scénarios non croissants")
    verifier([b["tea_musd"] for b in bars[1:]] == [27.0, 27.0, 27.0], "le thé doit valoir 27 M USD dans les trois scénarios")
    verifier([b["sugar_musd"] for b in bars[1:]] == [212.0, 281.0, 397.0], "sucre 212 / 281 / 397 attendus")
    verifier(bars[0]["sugar_musd"] == 330.4 and bars[0]["tea_musd"] == 21.4, "2024 : sucre 330,4 + thé 21,4 M USD attendus (slide « facture »)")
    verifier(round(float(suc.valeur_usd[2024]) / 1e6, 1) == R["annee_reference"]["2024"]["sucre_musd"], "sucre 2024 ≠ annee_reference")
    verifier([b["world_price_usd_t"] for b in bars[1:]] == [276, 365, 516], "cours mondial 276 / 365 / 516 USD/t attendus")
    verifier(bars[1]["world_price_usd_t"] == 276 and bars[3]["world_price_usd_t"] == 516, "encadré : « de 276 à 516 USD/t entre 2018 et 2023 »")
    verifier(the_part == 98 and suc_part == 92, f"encadré : un fournisseur pour 98 % du thé et 92 % du sucre (2024), trouvé {the_part} et {suc_part}")
    verifier(round(R["fournisseurs"]["the"]["premier_par_an"]["2024"][2]) == 98 and round(R["fournisseurs"]["sucre"]["premier_par_an"]["2024"][2]) == 92,
             "parts en quantité 2024 : 98 % et 92 % attendus aussi")
    verifier(R["fournisseurs"]["the"]["premier_par_an"]["2024"][0] == "Chine" and R["fournisseurs"]["sucre"]["premier_par_an"]["2024"][0] == "Brésil",
             "premiers fournisseurs 2024 : Chine (thé) et Brésil (sucre)")
    verifier(fr(pop2030 / 1e6, 1) == "6,1", "population 2030 ≠ 6,1 M")
    verifier(0.448 < float(prix.loc[2024, "sucre_monde_usd_kg"]) < 0.449 and prix_scen["central"] < float(prix.loc[2024, "sucre_monde_usd_kg"]),
             "cours 2024 (0,449 USD/kg) attendu supérieur à la moyenne 2015–2025 (le scénario central est sous 2024)")
    verifier(round(bars[0]["value"] / bars[2]["value"], 2) > 1, "scénario central attendu sous 2024")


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
# 6 bis. Les trois scénarios se RETROUVENT, au centime, à partir des seuls paramètres écrits dans le fichier
# ---------------------------------------------------------------------------
TOLERANCE_USD = 0.005  # un demi-centime : le recalcul doit redonner les dollars du fichier arrondis au centime


def recalculer_depuis_le_fichier(dd):
    """Recalcule les scénarios en n'utilisant QUE assumptions et world_sugar_price de `dd` (le contenu de data/simulation.js).
    Mêmes opérations, dans le même ordre, que src/03_analyser.py : c'est aussi ce que fera la slide (ou un test dans le DOM)."""
    a = dd["assumptions"]

    def moy(xs):
        return sum(xs) / len(xs)

    pop = a["population_2030"]["value"]
    kg_sucre = moy([x["kg"] for x in a["sugar_kg_per_capita"]["by_year"]])
    kg_the = moy([x["kg"] for x in a["tea_kg_per_capita"]["by_year"]])
    ratio_import = moy([x["ratio"] for x in a["import_price_ratio"]["by_year"]])
    t = a["tea_unit_value_usd_kg"]["by_year"]
    vu_the = sum(x["value_usd"] for x in t) / (sum(x["quantity_t"] for x in t) * 1000)
    cours = [x["usd_per_kg"] for x in dd["world_sugar_price"]]
    niveaux = {"bas": min(cours), "central": moy(cours), "haut": max(cours)}
    sortie = {"parametres": {"kg_sucre": kg_sucre, "kg_the": kg_the, "ratio": ratio_import, "vu_the": vu_the, "niveaux": niveaux}, "scenarios": {}}
    for cle, pw in niveaux.items():
        sucre, the_usd = pop * kg_sucre * pw * ratio_import, pop * kg_the * vu_the
        sortie["scenarios"][cle] = {"sugar": sucre, "tea": the_usd, "total": sucre + the_usd}
    sortie["sensibilite_usd"] = pop * kg_sucre * niveaux["central"] * ratio_import * 0.10
    return sortie


def controle_retrouver():
    print("Recalcul des trois scénarios à partir des SEULS paramètres du fichier (population, kg/hab. 2023–2025, ratio 2020–2025, cours bas/central/haut)")
    dd = json.loads(json.dumps(D))  # ce que lira la slide : rien d'autre que le contenu sérialisé
    r = recalculer_depuis_le_fichier(dd)
    a = dd["assumptions"]
    p = r["parametres"]
    for cle, ref in (("kg_sucre", a["sugar_kg_per_capita"]["exact"]), ("kg_the", a["tea_kg_per_capita"]["exact"]),
                     ("ratio", a["import_price_ratio"]["exact"]), ("vu_the", a["tea_unit_value_usd_kg"]["exact"])):
        verifier(abs(p[cle] - ref) <= 1e-12 * abs(ref), f"paramètre {cle} : moyenne des séries annuelles ≠ valeur exacte du fichier")
    verifier(all(abs(p["niveaux"][k] - v) <= 1e-12 for k, v in a["world_price_scenarios_usd_kg"].items()), "niveaux de prix bas/central/haut ≠ world_sugar_price")
    # les valeurs arrondies de resultats.json se déduisent des valeurs exactes
    verifier(round(p["kg_sucre"], 1) == a["sugar_kg_per_capita"]["value"] and round(p["kg_the"], 2) == a["tea_kg_per_capita"]["value"]
             and round(p["ratio"], 2) == a["import_price_ratio"]["value"] and round(p["vu_the"], 2) == a["tea_unit_value_usd_kg"]["value"],
             "valeurs arrondies de resultats.json ≠ arrondis des valeurs exactes")
    for b in dd["bars"][1:]:
        e = r["scenarios"][b["scenario"]]
        for k, nom in (("sugar", "sucre"), ("tea", "thé"), ("total", "total")):
            verifier(abs(e[k] - b["usd"][k]) <= TOLERANCE_USD, f"scénario {b['scenario']} : {nom} recalculé {e[k]:.2f} ≠ fichier {b['usd'][k]:.2f} USD")
        verifier(round(e["sugar"] / 1e6) == b["sugar_musd"] and round(e["tea"] / 1e6) == b["tea_musd"] and round(e["total"] / 1e6) == b["value"],
                 f"scénario {b['scenario']} : arrondis recalculés ≠ valeurs affichées")
        verifier(b["value_label"] == f"{fr(round(e['total'] / 1e6))} M USD", f"scénario {b['scenario']} : étiquette ≠ recalcul")
        verifier(abs(e["total"] - (e["sugar"] + e["tea"])) < 1e-6, f"scénario {b['scenario']} : sucre + thé ≠ total")
        verifier(abs(b["world_price_exact_usd_kg"] - p["niveaux"][{"bas": "bas", "central": "central", "haut": "haut"}[b["scenario"]]]) <= 1e-15,
                 f"scénario {b['scenario']} : prix mondial de la barre ≠ niveau recalculé")
    verifier(abs(r["sensibilite_usd"] - dd["sensitivity"]["usd"]) <= TOLERANCE_USD and round(r["sensibilite_usd"] / 1e6) == dd["sensitivity"]["musd"] == 28,
             "sensibilité +10 % recalculée ≠ fichier")
    obs = dd["bars"][0]
    verifier(abs(obs["usd"]["sugar"] + obs["usd"]["tea"] - obs["usd"]["total"]) <= 0.011 and round(obs["usd"]["total"] / 1e6) == obs["value"] == 352,
             "2024 observé : sucre + thé ≠ total ou ≠ 352 M USD")
    ecarts = [abs(r["scenarios"][b["scenario"]][k] - b["usd"][k]) for b in dd["bars"][1:] for k in ("sugar", "tea", "total")]
    print(f"  recalcul Python : écart maximal {max(ecarts):.6f} USD sur 9 montants (sucre, thé, total × bas, central, haut)")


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
    print("Rejeu de g_simulation (src/04_graphiques.py) et comparaison barre par barre, étiquette par étiquette")
    mod = charger_figures()
    if mod is None:
        return
    import matplotlib.pyplot as plt
    from matplotlib.colors import to_hex
    pris = []
    mod.sauver = lambda fig, nom: pris.append((fig, nom))  # rien n'est écrit dans figures/
    mod.g_simulation()
    fig, nom = pris[0]
    fig.canvas.draw()
    verifier(nom == NOM_FIGURE, f"nom de figure inattendu : {nom}")
    ax = fig.axes[0]
    pat = list(ax.patches)
    verifier(len(pat) == 4, f"nombre de barres : {len(pat)}")
    for i, (p, b) in enumerate(zip(pat, bars)):
        verifier(proche(p.get_x(), i - 0.31) and proche(p.get_width(), 0.62) and proche(p.get_height(), b["value"]),
                 f"barre {b['id']} : position, largeur ou hauteur ≠ figure")
        verifier(to_hex(p.get_facecolor()).upper() == b["style"]["fill"], f"barre {b['id']} : couleur de fond ≠ figure")
        if b["kind"] == "scenario":
            verifier(p.get_hatch() == b["style"]["hatch"] == "////", f"barre {b['id']} : hachure ≠ ////")
            verifier(to_hex(p.get_edgecolor()).upper() == b["style"]["stroke"] and proche(p.get_linewidth(), b["style"]["stroke_width_pt"]),
                     f"barre {b['id']} : contour ≠ figure")
        else:
            verifier(p.get_hatch() is None, "la barre observée ne doit pas être hachurée")
    etiq = ax.texts[:4]
    verifier([t.get_text() for t in etiq] == [b["value_label"] for b in bars], "étiquettes de valeur ≠ données")
    verifier(all(proche(t.get_position()[0], i) and proche(t.get_position()[1], b["value"] + D["meta"]["value_label_offset"])
                 for i, (t, b) in enumerate(zip(etiq, bars))), "position des étiquettes de valeur ≠ valeur + 9")
    verifier([to_hex(t.get_color()).upper() for t in etiq] == [b["style"]["value_color"] for b in bars], "couleurs des étiquettes ≠ données")
    verifier(all(t.get_fontweight() == "bold" for t in ax.texts), "toutes les étiquettes de la figure sont en gras")
    badge = ax.texts[4]
    verifier(badge.get_text() == BADGE and to_hex(badge.get_color()).upper() == OR and badge.get_fontweight() == "bold"
             and tuple(badge.get_position()) == (0.01, 0.99), "étiquette « SIMULATION — pas une prévision » ≠ figure")
    verifier(len(ax.texts) == 5, f"nombre de textes de la figure : {len(ax.texts)} (4 valeurs + 1 mention attendus)")
    # mise en forme décrite dans tools/reference/chart_specs/simulation.md §4 : graduations visibles, tailles (pt), contour, grille
    haut = [float(t) for t in ax.get_yticks() if ax.get_ylim()[0] <= t <= ax.get_ylim()[1]]
    verifier(haut == [float(t) for t in D["meta"]["axes"]["y"]["ticks"]], f"graduations y visibles {haut} ≠ données")
    verifier([t.get_fontsize() for t in ax.texts] == [12.0] * 4 + [11.0], "tailles des textes : 12 pt (valeurs) et 11 pt (mention) attendues")
    verifier(all(t.get_fontsize() == 11.5 for t in ax.get_xticklabels()) and ax.yaxis.label.get_fontsize() == 12.0, "tailles des graduations (11,5 pt) et du titre d'axe (12 pt) ≠ spécification")
    verifier(proche(pat[1].get_linewidth(), 1.4) and proche(pat[2].get_linewidth(), 1.4) and proche(pat[3].get_linewidth(), 1.4), "contour des scénarios ≠ 1,4 pt")
    verifier(ax.spines["left"].get_visible() and ax.spines["bottom"].get_visible() and not ax.spines["top"].get_visible()
             and not ax.spines["right"].get_visible(), "traits d'axe attendus : gauche et bas seulement")
    import matplotlib
    verifier(matplotlib.rcParams["hatch.linewidth"] == 1.0, "épaisseur de hachure matplotlib ≠ 1,0 pt (la spécification indique 1 pt)")
    verifier([t.get_text() for t in ax.get_xticklabels()] == ["\n".join(b["tick_lines"]) for b in bars], "libellés de l'axe x ≠ données")
    verifier(ax.get_ylabel() == D["meta"]["axes"]["y"]["label"], "libellé de l'axe y ≠ données")
    verifier(tuple(ax.get_ylim()) == tuple(D["meta"]["axes"]["y"]["domain"]), "étendue de l'axe y ≠ 0–480")
    xl = ax.get_xlim()
    verifier(proche(xl[0], D["meta"]["axes"]["x"]["domain"][0], 1e-9) and proche(xl[1], D["meta"]["axes"]["x"]["domain"][1], 1e-9), f"étendue de l'axe x ≠ données : {xl}")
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
ENTETE = f"""/* ATAY — données de la slide « {ID} » (slide « extra », slide 19 du livrable d'origine) : {TITRE}
   Figure d'origine : figures/{NOM_FIGURE}.png (fonction g_simulation() de src/04_graphiques.py).
   Généré par tools/data/build_simulation.py le {D['meta']['generated']} — NE PAS ÉDITER À LA MAIN (relancer le script).
   Sources et colonnes :
     - data_prep/resultats.json : simulation_2030.{{population_2030, population_2025_wpp, sucre_kg_hab, the_kg_hab, ratio_prix_import_sur_mondial,
       the_vu_usd_kg, annee_prix_bas, annee_prix_haut, scenarios.*, sensibilite_10pct_prix_musd, total_2024_musd, hypotheses}} ;
       fournisseurs.{{the,sucre}}.premier_par_an['2024'] (encadré)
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
    # Recalcul en JavaScript (mêmes opérations que la slide) sur le fichier réellement écrit : les scénarios se retrouvent au centime
    js2 = ("const vm=require('vm'),fs=require('fs');const ctx={window:{}};vm.createContext(ctx);"
           f"vm.runInContext(fs.readFileSync({json.dumps(str(SORTIE))},'utf8'),ctx);"
           f"const d=ctx.window.ATAY.data[{json.dumps(ID)}],a=d.assumptions;"
           "const mean=xs=>xs.reduce((u,v)=>u+v,0)/xs.length;"
           "const pop=a.population_2030.value,kgS=mean(a.sugar_kg_per_capita.by_year.map(x=>x.kg)),kgT=mean(a.tea_kg_per_capita.by_year.map(x=>x.kg)),"
           "ratio=mean(a.import_price_ratio.by_year.map(x=>x.ratio)),t=a.tea_unit_value_usd_kg.by_year,"
           "vu=t.reduce((u,x)=>u+x.value_usd,0)/(t.reduce((u,x)=>u+x.quantity_t,0)*1000),"
           "px=d.world_sugar_price.map(x=>x.usd_per_kg),lv={bas:Math.min(...px),central:mean(px),haut:Math.max(...px)};"
           "const out={};for(const k of Object.keys(lv)){const s=pop*kgS*lv[k]*ratio,te=pop*kgT*vu;out[k]={sugar:s,tea:te,total:s+te};}"
           "process.stdout.write(JSON.stringify(out));")
    out2 = subprocess.run(["node", "-e", js2], capture_output=True, text=True)
    verifier(out2.returncode == 0, f"node : recalcul impossible : {out2.stderr.strip()[:300]}")
    if out2.returncode == 0:
        res = json.loads(out2.stdout)
        ec = [abs(res[b["scenario"]][k] - b["usd"][k]) for b in D["bars"][1:] for k in ("sugar", "tea", "total")]
        verifier(max(ec) <= TOLERANCE_USD, f"node : recalcul JavaScript ≠ fichier (écart {max(ec):.4f} USD)")
        print(f"  node : les 3 scénarios sont retrouvés par le recalcul JavaScript (écart maximal {max(ec):.6f} USD, tolérance {TOLERANCE_USD} USD)")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--sans-figure", action="store_true", help="ne pas rejouer g_simulation (geopandas absent)")
    args = ap.parse_args()
    controles_chiffres()
    controle_retrouver()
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
