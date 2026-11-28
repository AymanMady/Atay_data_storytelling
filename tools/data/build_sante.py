#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Construit presentation_web/data/sante.js  (slide « extra » sante = slide 17 de la version d'origine à 21 slides).

Graphique : figures/f15_sante  (fonction g_sante de src/04_graphiques.py) — deux panneaux côte à côte :
  * « Obésité des adultes (IMC ≥ 30), % »  1990–2024 ;   * « Diabète des adultes (18 ans +), % »  1990–2022 ;
  Mauritanie en orange avec sa zone d'incertitude OMS, monde en pointillé gris (sans zone).

Règles suivies :
  * les séries viennent de data_prep/sante_oms.csv avec le MÊME filtre que la figure (indicateur × zone, année >= 1990) ;
    valeurs brutes de l'OMS (6,8685554 …), JAMAIS arrondies : la figure n'arrondit que l'affichage (1 décimale) ;
  * le « 13 % de nos calories » du titre vient de data_prep/bilans_alimentaires_fao.csv (sucre 2023) et resultats.json ;
  * panneaux, zones, styles, bornes d'axes : lus par `ast` dans src/04_graphiques.py::g_sante (aucune recopie) ;
  * le texte des étiquettes est recoupé avec les textes dessinés dans figures/f15_sante.svg.

Le script se termine par des ASSERTIONS (resultats.json / CSV / titre / annotations / figure) puis recharge data/sante.js
avec node (module vm) pour vérifier qu'il se charge et contient les mêmes données.

Lancement (depuis n'importe où) :
  /home/mady/Documents/cours/datastory-telling/project/.venv/bin/python \
      /home/mady/Documents/cours/datastory-telling/project/atay-datastory/presentation_web/tools/data/build_sante.py
"""
import ast
import datetime
import html
import json
import math
import re
import shutil
import subprocess
from pathlib import Path

import pandas as pd

ID = "sante"
RACINE = Path(__file__).resolve().parents[3]          # .../atay-datastory
PREP = RACINE / "data_prep"
SRC = RACINE / "src"
FIG = RACINE / "figures"
WEB = RACINE / "presentation_web"
OUT = WEB / "data" / f"{ID}.js"

NNBSP, NBSP, MINUS = " ", " ", "−"


# ---------------------------------------------------------------------------
# Utilitaires
# ---------------------------------------------------------------------------
def nb_fig(x, d=0):
    """Nombre formaté EXACTEMENT comme nb() de src/04_graphiques.py (U+202F pour les milliers, virgule décimale)."""
    return f"{x:,.{d}f}".replace(",", NNBSP).replace(".", ",")


def fr(x, d=0):
    """Nombre au format français recommandé (ARCHITECTURE §2.7) : U+202F, virgule, vrai signe moins U+2212."""
    return (MINUS if x < 0 else "") + f"{abs(x):,.{d}f}".replace(",", NNBSP).replace(".", ",")


def clean(v):
    """Convertit récursivement numpy/NaN en types JSON purs (NaN interdit) ; 25.0 → 25."""
    if isinstance(v, dict):
        return {k: clean(x) for k, x in v.items()}
    if isinstance(v, (list, tuple)):
        return [clean(x) for x in v]
    if hasattr(v, "item") and not isinstance(v, (str, bytes)):
        v = v.item()
    if isinstance(v, float) and math.isnan(v):
        raise ValueError("NaN dans les données")
    if isinstance(v, float) and v.is_integer():
        return int(v)
    return v


def dumps(v, level=0, width=160):
    """JSON lisible : objets/tableaux de scalaires courts sur une ligne, le reste en retrait (JSON pur)."""
    pad = "  " * level
    sc = lambda x: json.dumps(x, ensure_ascii=False, allow_nan=False)
    if isinstance(v, dict):
        if not v:
            return "{}"
        if all(not isinstance(x, (dict, list)) for x in v.values()):
            s = "{" + ", ".join(f"{sc(k)}: {sc(x)}" for k, x in v.items()) + "}"
            if len(s) + len(pad) <= width:
                return s
        inner = ",\n".join(f"{pad}  {sc(k)}: {dumps(x, level + 1, width)}" for k, x in v.items())
        return "{\n" + inner + "\n" + pad + "}"
    if isinstance(v, list):
        if not v:
            return "[]"
        if all(not isinstance(x, (dict, list)) for x in v):
            s = "[" + ", ".join(sc(x) for x in v) + "]"
            if len(s) + len(pad) <= width:
                return s
        inner = ",\n".join(f"{pad}  {dumps(x, level + 1, width)}" for x in v)
        return "[\n" + inner + "\n" + pad + "]"
    return sc(v)


def svg_texts(name):
    """Textes dessinés par la figure : matplotlib écrit chaque chaîne en commentaire XML devant les glyphes."""
    svg = (FIG / f"{name}.svg").read_text(encoding="utf-8")
    return [html.unescape(t) for t in re.findall(r"<!-- (.*?) -->", svg)]


# --- lecture du code de la figure (ast) -------------------------------------------------------------------------
SRC04 = (SRC / "04_graphiques.py").read_text(encoding="utf-8")
TREE04 = ast.parse(SRC04)
SAFE = {"__builtins__": {}, "list": list, "range": range, "dict": dict, "tuple": tuple}


def ev(node, env):
    """Évalue une expression littérale du code de la figure (noms de la palette autorisés, aucune fonction)."""
    return eval(compile(ast.Expression(node), "<04_graphiques>", "eval"), SAFE, env)


def palette():
    """Constantes de couleur du module (VF, VO, VS, BEIGE, BLANC, NOIR, OR, GRIS, GRIS_CL, GRIS_TXT, OR_CL)."""
    env = {}
    for node in TREE04.body:
        if isinstance(node, ast.Assign) and re.fullmatch(r"\(?[A-Z_, ]+\)?", ast.unparse(node.targets[0])):
            try:
                val = ev(node.value, env)
            except Exception:
                continue
            tgt = node.targets[0]
            if isinstance(tgt, ast.Tuple):
                env.update({t.id: v for t, v in zip(tgt.elts, val)})
            elif isinstance(tgt, ast.Name):
                env[tgt.id] = val
    return env


def function(name):
    return next(n for n in TREE04.body if isinstance(n, ast.FunctionDef) and n.name == name)


def for_iter(fn, n_targets, env):
    """Itérable littéral de la première boucle `for a, b, … in [...]` à n_targets cibles dans `fn`."""
    for sub in ast.walk(fn):
        if isinstance(sub, ast.For) and isinstance(sub.target, ast.Tuple) and len(sub.target.elts) == n_targets:
            return ev(sub.iter, env)
    raise KeyError(n_targets)


# ---------------------------------------------------------------------------
# Lecture des sources
# ---------------------------------------------------------------------------
PAL = palette()
FN = function("g_sante")
SEG = ast.get_source_segment(SRC04, FN)

PANELS_SRC = for_iter(FN, 5, {**PAL, "axs": [0, 1]})        # (n° d'axe, indicateur, titre, a0, ymax)
ZONES_SRC = for_iter(FN, 3, PAL)                            # (zone, couleur, épaisseur) — ordre de dessin : Monde puis Mauritanie
NOTE = None
for sub in ast.walk(FN):                                    # note « zone orange : … » : (x, y, texte, taille)
    if isinstance(sub, ast.Call) and isinstance(sub.func, ast.Attribute) and sub.func.attr == "text" \
            and isinstance(sub.args[2], ast.Constant) and "zone orange" in sub.args[2].value:
        NOTE = {"x": ev(sub.args[0], PAL), "y": ev(sub.args[1], PAL), "text": sub.args[2].value,
                "fontPt": next(ev(k.value, PAL) for k in sub.keywords if k.arg == "fontsize"), "color": PAL["GRIS_TXT"]}
assert NOTE, "note « zone orange » introuvable dans g_sante"

R_ALL = json.load(open(PREP / "resultats.json", encoding="utf-8"))
SA, BIL = R_ALL["sante"], R_ALL["bilan_fao_2023"]
s = pd.read_csv(PREP / "sante_oms.csv")
bil = pd.read_csv(PREP / "bilans_alimentaires_fao.csv")
cal = bil[(bil.produit == "sucre") & (bil.annee == 2023)].iloc[0]

TITLE = f"Le sucre fournit {fr(BIL['sucre_part_calories_pct'])}{NBSP}% de nos calories ; l'obésité adulte a été multipliée par {fr(SA['obesite_x_1990_2024'], 1)} depuis 1990"
SUBTITLE = "Prévalence chez les adultes (%), standardisée sur l'âge, Mauritanie et monde ; zone orange : intervalle d'incertitude de l'OMS"
SOURCE = ("OMS, Global Health Observatory (API GHO), estimations standardisées sur l'âge, 1990–2024 ; traitement du diabète : 30 ans et plus. "
          "FAOSTAT FBS 2023 (calories). Calculs de l'auteur.")

# ---------------------------------------------------------------------------
# Construction des données
# ---------------------------------------------------------------------------
PANEL_IDS = {"obesite_adultes_pct": "obesity", "diabete_prevalence_pct": "diabetes"}
ZONE_IDS = {"Monde": "monde", "Mauritanie": "mauritanie"}
panels = []
for _ax, ind, titre, a0, ymax in PANELS_SRC:
    xticks = [1990, 2000, 2010, 2022] if "diab" in ind else [1990, 2000, 2010, 2024]       # même règle que la figure
    series = []
    for order, (zone, col, lw) in enumerate(ZONES_SRC):
        d = s[(s.indicateur == ind) & (s.zone == zone) & (s.annee >= a0)]
        assert list(d.annee) == list(range(a0, int(d.annee.iloc[-1]) + 1)), f"années non contiguës : {ind} {zone}"
        assert set(d.tranche_age) == {"18+"}
        mrt = zone == "Mauritanie"
        vals = [({"year": int(r.annee), "value": float(r.valeur), "low": float(r.borne_basse), "high": float(r.borne_haute)} if mrt
                 else {"year": int(r.annee), "value": float(r.valeur)}) for r in d.itertuples()]
        last, first = d.iloc[-1], d.iloc[0]
        fig_lines = [zone, f"{nb_fig(last.valeur, 1)} %"]                                   # étiquette de fin, exacte
        entry = {
            "id": ZONE_IDS[zone], "zone": zone, "order": order,
            "color": col, "widthPt": lw,
            "dash": None if mrt else [4, 2],                                               # Monde : (0, (4, 2)) = 4 × épaisseur, vide 2 ×
            "values": vals,
            "endLabel": {"year": int(last.annee), "value": float(last.valeur), "dxYears": 0.8, "bold": mrt, "color": col,
                         "figureLines": fig_lines, "lines": [zone, f"{fr(last.valeur, 1)}{NBSP}%"]},
        }
        if mrt:                                                                              # étiquette de départ : valeur − 2,4, couleur orange, non grasse
            entry["startLabel"] = {"year": int(first.annee), "value": float(first.valeur), "dxYears": 0.5, "dy": -2.4, "color": col, "bold": False,
                                   "figureText": f"{nb_fig(first.valeur, 1)} %", "text": f"{fr(first.valeur, 1)}{NBSP}%"}
        series.append(entry)
    panels.append({
        "id": PANEL_IDS[ind], "indicator": ind, "title": titre, "ageGroup": "18+",
        "yearMin": a0, "yearMax": series[0]["values"][-1]["year"],
        "xTicks": xticks,
        "xlim": [a0 - 1, 2036], "ylim": [0, ymax], "yTicks": [0, 5, 10, 15, 20, 25, 30],
        "series": series,
        "band": {"series": "mauritanie", "color": PAL["OR_CL"], "alpha": 0.6, "meaning": "intervalle d'incertitude de l'OMS (Mauritanie uniquement)"},
    })
panels[1]["note"] = NOTE                                  # la note « zone orange » est dessinée dans le panneau de droite seulement

pm = {p["id"]: {z["id"]: z for z in p["series"]} for p in panels}
mauri = lambda pid, y: next(v for v in pm[pid]["mauritanie"]["values"] if v["year"] == y)
monde = lambda pid, y: next(v for v in pm[pid]["monde"]["values"] if v["year"] == y)
x_ob = mauri("obesity", 2024)["value"] / mauri("obesity", 1990)["value"]
x_di = mauri("diabetes", 2022)["value"] / mauri("diabetes", 1990)["value"]
tr = s[(s.indicateur == "diabete_traitement_pct") & (s.annee == 2022)].set_index("zone")

data = {
    "meta": {
        "id": ID,
        "canva": None,
        "originalDeckSlide": 17,
        "tier": "extra",
        "title": TITLE,
        "subtitleOriginal": SUBTITLE,
        "sourceOriginal": SOURCE,
        "unit": "% des adultes, standardisé sur l'âge",
        "definition": "Obésité : IMC ≥ 30, adultes (18 ans +), 1990–2024. Diabète : prévalence standardisée sur l'âge, adultes (18 ans +), 1990–2022. "
                      "Estimations modélisées de l'OMS (GHO / NCD-RisC), deux sexes, avec intervalle d'incertitude.",
        "figure": {"file": "figures/f15_sante", "generator": "src/04_graphiques.py::g_sante", "sizePx": [1848, 1001], "sizeIn": [8.4, 4.55], "dpi": 220},
        "titleStyle": {"fontPt": 12.5, "bold": True, "color": PAL["NOIR"], "align": "left", "padPt": 10},
        "styleUnits": "widthPt = épaisseur de trait en points matplotlib (figure à 220 dpi : 1 pt = 3,06 px) ; dash = [trait, vide] en multiples de l'épaisseur "
                      "de trait ; dxYears / dy en unités des axes (années / points de %) ; bande = remplissage OR_CL (#E9D3B5) à 60 % d'opacité.",
        "generatedBy": "presentation_web/tools/data/build_sante.py",
    },
    "panels": panels,                                    # [obésité (gauche), diabète (droite)] ; séries dans l'ordre de dessin : Monde, Mauritanie
    "calories": {                                        # « 13 % de nos calories » (titre + KPI) : FAOSTAT FBS 2023, hors graphique
        "year": 2023, "sugarSharePct": float(cal.part_calories_pct_calc), "sugarSharePctRounded": BIL["sucre_part_calories_pct"],
        "whoThresholdPct": SA["seuil_oms_pct_calories"],
        "source": "data_prep/bilans_alimentaires_fao.csv : produit = sucre, annee = 2023, part_calories_pct_calc",
    },
    "facts": {
        "obesityRatio1990_2024": SA["obesite_x_1990_2024"], "obesityRatioExact": x_ob,
        "diabetesRatio1990_2022": SA["diabete_x_1990_2022"], "diabetesRatioExact": x_di,
        "obesity2024Interval": {"low": SA["obesite_2024_bas"], "high": SA["obesite_2024_haut"]},
        "diabetes2022Interval": {"low": SA["diabete_2022_bas"], "high": SA["diabete_2022_haut"]},
        "treatment2022": {"ageGroup": "30+", "mauritaniePct": float(tr.loc["Mauritanie", "valeur"]), "mondePct": float(tr.loc["Monde", "valeur"]),
                          "note": "traitement du diabète : 30 ans et plus (absent de la figure ; utilisé dans l'encadré d'origine)"},
    },
    "panelOriginal": {                                   # encadré « Ce qu'il faut retenir » de la version d'origine (aucune slide Canva)
        "inCanva": False,
        "heading": "Ce qu'il faut retenir",
        "kpi": f"{fr(BIL['sucre_part_calories_pct'])}{NBSP}%", "kpiValue": BIL["sucre_part_calories_pct"],
        "kpiLabel": f"des calories disponibles viennent du sucre (seuil OMS : {SA['seuil_oms_pct_calories']}{NBSP}%)",
        "points": [
            {"lead": "Obésité :",
             "text": f"{fr(SA['obesite_1990'], 1)}{NBSP}% → {fr(SA['obesite_2024'], 1)}{NBSP}% (1990–2024), au-dessus du monde ({fr(SA['obesite_monde_2024'], 1)}{NBSP}%)."},
            {"lead": "Diabète :",
             "text": f"{fr(SA['diabete_1990'], 1)}{NBSP}% → {fr(SA['diabete_2022'], 1)}{NBSP}%, encore sous le monde ({fr(SA['diabete_monde_2022'], 1)}{NBSP}%), "
                     f"mais {fr(SA['traitement_2022'])}{NBSP}% seulement des diabétiques traités (monde {fr(SA['traitement_monde_2022'])}{NBSP}%)."},
            {"lead": "Prudence :",
             "text": "corrélation n'est pas causalité ; les calories FAO sont une disponibilité, pas une ingestion mesurée."},
        ],
    },
}
data = clean(data)


# ---------------------------------------------------------------------------
# Écriture de data/sante.js
# ---------------------------------------------------------------------------
header = f"""/* ATAY — données du graphique « {ID} » (slide extra, n° 17 de la version d'origine) — FICHIER GÉNÉRÉ, ne pas éditer à la main.
   Script générateur : presentation_web/tools/data/build_{ID}.py        Date : {datetime.date.today().isoformat()}
   Sources :
     data_prep/sante_oms.csv                   colonnes indicateur (obesite_adultes_pct, diabete_prevalence_pct, diabete_traitement_pct), zone
                                               (Mauritanie, Monde), tranche_age, annee, valeur, borne_basse, borne_haute  — années >= 1990 comme la figure
     data_prep/bilans_alimentaires_fao.csv     sucre, 2023 : part_calories_pct_calc (« 13 % de nos calories »)
     data_prep/resultats.json                  sante.* (valeurs arrondies de l'encadré, ratios ×3,5 et ×2,1, traitement) ; bilan_fao_2023.sucre_part_calories_pct
     src/04_graphiques.py  g_sante             panneaux, zones, couleurs, épaisseurs, pointillés, bornes d'axes, note (lus par ast)
     src/05_presentation.py (slide « Santé »)  titre, sous-titre, source, encadré d'origine
   Figure d'origine : figures/f15_sante.png / .svg   (texte des étiquettes recoupé avec le SVG).
   Unités : % des adultes (prévalence standardisée sur l'âge) ; low / high = intervalle d'incertitude OMS (Mauritanie seulement). */
"""
js = (header + "(window.ATAY = window.ATAY || {}).data = window.ATAY.data || {};  "
      f"window.ATAY.data['{ID}'] = {dumps(data)};\n")
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(js, encoding="utf-8")
print(f"écrit {OUT.relative_to(RACINE)} ({len(js)} octets)")


# ---------------------------------------------------------------------------
# Rechargement : le fichier doit se charger dans node (vm) et redonner exactement les mêmes données
# ---------------------------------------------------------------------------
def charger_avec_node():
    node = shutil.which("node")
    if not node:
        print("AVERTISSEMENT : node introuvable, vérification vm ignorée")
        return None
    code = ("const vm=require('vm'),fs=require('fs');const ctx={window:{}};vm.createContext(ctx);"
            f"vm.runInContext(fs.readFileSync({json.dumps(str(OUT))},'utf8'),ctx);"
            f"process.stdout.write(JSON.stringify(ctx.window.ATAY.data[{json.dumps(ID)}]));")
    return json.loads(subprocess.run([node, "-e", code], capture_output=True, text=True, check=True).stdout)


loaded = charger_avec_node()
if loaded is not None:
    assert loaded == json.loads(json.dumps(data)), "le fichier chargé dans node diffère des données calculées"
D = loaded if loaded is not None else data

# ---------------------------------------------------------------------------
# ASSERTIONS : recoupements avec resultats.json, les CSV, le titre, les annotations et la figure
# ---------------------------------------------------------------------------
n_ok = 0


def check(cond, msg):
    global n_ok
    assert cond, "ÉCHEC : " + msg
    n_ok += 1


PD = {p["id"]: p for p in D["panels"]}
SS = {pid: {z["id"]: z for z in p["series"]} for pid, p in PD.items()}
at = lambda pid, zid, y: next(v for v in SS[pid][zid]["values"] if v["year"] == y)
SVG = svg_texts("f15_sante")

# 1. structure (relue sur la figure : deux panneaux ; obésité à gauche jusqu'en 2024, diabète à droite jusqu'en 2022)
check([p["id"] for p in D["panels"]] == ["obesity", "diabetes"], "deux panneaux : obésité (gauche), diabète (droite)")
check([p["title"] for p in D["panels"]] == ["Obésité des adultes (IMC ≥ 30), %", "Diabète des adultes (18 ans +), %"], "titres des panneaux")
check(all(t in SVG for t in [p["title"] for p in D["panels"]]), "titres des panneaux présents dans le SVG de la figure")
check([(p["yearMin"], p["yearMax"]) for p in D["panels"]] == [(1990, 2024), (1990, 2022)], "obésité 1990–2024 ; diabète 1990–2022 (PAS 2024)")
check([len(SS[pid][z]["values"]) for pid in PD for z in ("monde", "mauritanie")] == [35, 35, 33, 33], "35 points (obésité) et 33 points (diabète) par série")
check([[z["id"] for z in p["series"]] for p in D["panels"]] == [["monde", "mauritanie"]] * 2, "ordre de dessin : monde puis Mauritanie")
check([p["xTicks"] for p in D["panels"]] == [[1990, 2000, 2010, 2024], [1990, 2000, 2010, 2022]], "graduations x : …2024 à gauche, …2022 à droite")
check(all(p["xlim"] == [1989, 2036] and p["ylim"] == [0, 32] for p in D["panels"]), "axes : x 1989–2036, y 0–32 pour les deux panneaux")
check(all(t in SVG for t in ["1990", "2000", "2010", "2024", "2022"]) and [int(t) for t in SVG if re.fullmatch(r"\d{1,2}", t)] == [0, 5, 10, 15, 20, 25, 30] * 2,
      "graduations dessinées (SVG) : 0…30 dans chaque panneau")

# 2. valeurs = CSV (recalcul indépendant) et resultats.json
for pid, ind in [("obesity", "obesite_adultes_pct"), ("diabetes", "diabete_prevalence_pct")]:
    for zid, zone in [("mauritanie", "Mauritanie"), ("monde", "Monde")]:
        d = s[(s.indicateur == ind) & (s.zone == zone) & (s.annee >= 1990)].set_index("annee")
        for v in SS[pid][zid]["values"]:
            check(v["value"] == float(d.loc[v["year"], "valeur"]), f"{pid} {zid} {v['year']} : valeur = CSV")
            if zid == "mauritanie":
                check(v["low"] == float(d.loc[v["year"], "borne_basse"]) and v["high"] == float(d.loc[v["year"], "borne_haute"]) and v["low"] < v["value"] < v["high"],
                      f"{pid} {v['year']} : bornes OMS = CSV et low < valeur < high")
check(round(at("obesity", "mauritanie", 1990)["value"], 1) == SA["obesite_1990"] == 6.9, "obésité Mauritanie 1990 = 6,9 %")
check(round(at("obesity", "mauritanie", 2024)["value"], 1) == SA["obesite_2024"] == 24.1, "obésité Mauritanie 2024 = 24,1 %")
check(round(at("obesity", "monde", 2024)["value"], 1) == SA["obesite_monde_2024"] == 16.2, "obésité monde 2024 = 16,2 %")
check(round(at("diabetes", "mauritanie", 1990)["value"], 1) == SA["diabete_1990"] == 5.7, "diabète Mauritanie 1990 = 5,7 %")
check(round(at("diabetes", "mauritanie", 2022)["value"], 1) == SA["diabete_2022"] == 11.6, "diabète Mauritanie 2022 = 11,6 %")
check(round(at("diabetes", "monde", 2022)["value"], 1) == SA["diabete_monde_2022"] == 14.1, "diabète monde 2022 = 14,1 %")
check((round(at("obesity", "mauritanie", 2024)["low"], 1), round(at("obesity", "mauritanie", 2024)["high"], 1)) == (SA["obesite_2024_bas"], SA["obesite_2024_haut"]) == (20.3, 28.2),
      "intervalle OMS obésité 2024 : 20,3–28,2")
check((round(at("diabetes", "mauritanie", 2022)["low"], 1), round(at("diabetes", "mauritanie", 2022)["high"], 1)) == (SA["diabete_2022_bas"], SA["diabete_2022_haut"]) == (5.1, 21.2),
      "intervalle OMS diabète 2022 : 5,1–21,2")

# 3. étiquettes de la figure (relues sur f15 et dans le SVG)
check(SS["obesity"]["mauritanie"]["endLabel"]["figureLines"] == ["Mauritanie", "24,1 %"] and SS["obesity"]["monde"]["endLabel"]["figureLines"] == ["Monde", "16,2 %"], "étiquettes de fin : Mauritanie 24,1 % / Monde 16,2 %")
check(SS["diabetes"]["mauritanie"]["endLabel"]["figureLines"] == ["Mauritanie", "11,6 %"] and SS["diabetes"]["monde"]["endLabel"]["figureLines"] == ["Monde", "14,1 %"], "étiquettes de fin : Mauritanie 11,6 % / Monde 14,1 %")
check(SS["obesity"]["mauritanie"]["startLabel"]["figureText"] == "6,9 %" and SS["diabetes"]["mauritanie"]["startLabel"]["figureText"] == "5,7 %", "étiquettes de départ : 6,9 % et 5,7 %")
check("startLabel" not in SS["obesity"]["monde"] and "startLabel" not in SS["diabetes"]["monde"], "pas d'étiquette de départ pour le monde")
expected_svg = ["Monde", "16,2 %", "Mauritanie", "24,1 %", "6,9 %", "Monde", "14,1 %", "Mauritanie", "11,6 %", "5,7 %", "zone orange : intervalle d'incertitude OMS"]
check(all(t in SVG for t in expected_svg), "toutes les étiquettes sont dans le SVG")
labels_built = []
for p in D["panels"]:
    for z in p["series"]:
        labels_built += z["endLabel"]["figureLines"] + ([z["startLabel"]["figureText"]] if "startLabel" in z else [])
check(sorted(labels_built) == sorted(t for t in SVG if t in labels_built), "aucune étiquette construite en trop ni oubliée vs le SVG")
check(D["panels"][1]["note"]["text"] == "zone orange : intervalle d'incertitude OMS" and "note" not in D["panels"][0], "note « zone orange… » : panneau de droite seulement")
check((D["panels"][1]["note"]["x"], D["panels"][1]["note"]["y"], D["panels"][1]["note"]["fontPt"]) == (1991, 28.5, 9.5), "note en (1991 ; 28,5), 9,5 pt")
check(SS["obesity"]["mauritanie"]["startLabel"]["dy"] == -2.4 and SS["obesity"]["mauritanie"]["startLabel"]["dxYears"] == 0.5 and SS["obesity"]["mauritanie"]["endLabel"]["dxYears"] == 0.8,
      "décalages d'étiquettes : départ (+0,5 an ; −2,4), fin (+0,8 an)")

# 4. titre : « 13 % » et « ×3,5 »
check(D["meta"]["title"] == "Le sucre fournit 13 % de nos calories ; l'obésité adulte a été multipliée par 3,5 depuis 1990", "titre d'origine (05_presentation.py)")
check("de nos calories ; l'obésité adulte a été multipliée par" in (SRC / "05_presentation.py").read_text(encoding="utf-8"), "titre trouvé dans src/05_presentation.py")
check(round(D["facts"]["obesityRatioExact"], 1) == 3.5 == SA["obesite_x_1990_2024"] == D["facts"]["obesityRatio1990_2024"], f"×3,5 = {D['facts']['obesityRatioExact']:.4f}")
check(round(24.1 / 6.9, 1) == 3.5, "×3,5 aussi avec les valeurs arrondies 24,1 / 6,9")
check(round(D["facts"]["diabetesRatioExact"], 1) == 2.1 == SA["diabete_x_1990_2022"], f"diabète ×2,1 (doublé) = {D['facts']['diabetesRatioExact']:.4f}")
check(round(D["calories"]["sugarSharePct"]) == 13 == D["calories"]["sugarSharePctRounded"] == BIL["sucre_part_calories_pct"] and D["calories"]["whoThresholdPct"] == 10,
      f"13 % des calories (FAO 2023 : {D['calories']['sugarSharePct']:.2f} %), seuil OMS 10 %")
check(abs(float(cal.kcal_hab_jour) / float(cal.kcal_total_hab_jour) * 100 - D["calories"]["sugarSharePct"]) < 0.01, "13 % = 377,39 kcal / 2 909,38 kcal")

# 5. encadré d'origine
P_ = D["panelOriginal"]
check(P_["kpi"] == "13 %" and P_["kpiLabel"] == "des calories disponibles viennent du sucre (seuil OMS : 10 %)", "KPI 13 % + seuil OMS 10 %")
check(P_["points"][0]["text"] == "6,9 % → 24,1 % (1990–2024), au-dessus du monde (16,2 %).", "encadré : Obésité")
check(P_["points"][1]["text"] == "5,7 % → 11,6 %, encore sous le monde (14,1 %), mais 16 % seulement des diabétiques traités (monde 40 %).", "encadré : Diabète")
check(round(D["facts"]["treatment2022"]["mauritaniePct"]) == 16 == round(SA["traitement_2022"]) and round(D["facts"]["treatment2022"]["mondePct"]) == 40 == round(SA["traitement_monde_2022"]),
      "traitement 2022 : 16 % (Mauritanie) / 40 % (monde), 30 ans et plus")
check(at("diabetes", "mauritanie", 2022)["value"] < at("diabetes", "monde", 2022)["value"] and at("obesity", "mauritanie", 2024)["value"] > at("obesity", "monde", 2024)["value"],
      "diabète : Mauritanie SOUS le monde ; obésité : Mauritanie AU-DESSUS du monde")
check(all(b["value"] > a["value"] for p in ("obesity", "diabetes") for a, b in zip(SS[p]["mauritanie"]["values"], SS[p]["mauritanie"]["values"][1:])),
      "séries Mauritanie strictement croissantes (comme la figure)")

# 6. styles conformes au code de la figure
check([(z["id"], z["color"], z["widthPt"], z["dash"]) for z in D["panels"][0]["series"]] == [("monde", "#5E5B52", 1.8, [4, 2]), ("mauritanie", "#B9782D", 2.8, None)],
      "couleurs / épaisseurs / pointillé : Monde #5E5B52 1,8 pt (4,2) ; Mauritanie #B9782D 2,8 pt")
check(D["panels"][0]["band"]["color"] == "#E9D3B5" and D["panels"][0]["band"]["alpha"] == 0.6, "bande : #E9D3B5 à 60 %")
check("alpha=0.6, linewidth=0" in SEG and "ax.set_ylim(0, ymax)" in SEG and "ax.set_xlim(a0 - 1, 2036)" in SEG and "d.annee.iloc[-1] + 0.8" in SEG
      and "d.annee.iloc[0] + 0.5, d.valeur.iloc[0] - 2.4" in SEG and "sharey=False" in SEG, "bande, bornes d'axes et décalages d'étiquettes retrouvés dans g_sante")
check(D["meta"]["titleStyle"] == {"fontPt": 12.5, "bold": True, "color": "#171717", "align": "left", "padPt": 10}
      and "ax.set_title(titre, pad=10, fontsize=12.5)" in SEG and '"axes.titleweight": "bold"' in SRC04 and '"axes.titlelocation": "left"' in SRC04, "style des titres de panneau")

print(f"{n_ok} assertions OK pour {ID}")
