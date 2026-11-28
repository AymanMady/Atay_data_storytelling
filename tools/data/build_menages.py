#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Construit presentation_web/data/menages.js  (slide « extra » menages = slide 16 de la version d'origine à 21 slides).

Graphique : figures/f14_menages_prix  (fonction g_menages de src/04_graphiques.py) — trois courbes en indices base 2019 = 100,
2016–2025 : prix de détail du sucre (PAM, orange), cours mondial converti en MRU (pointillé gris), inflation IPC (vert sauge).

Règles suivies :
  * les valeurs TRACÉES sont celles de resultats.json (menages.indices_base_2019 : indices arrondis à l'entier, exactement
    ce que lit la figure) ; les niveaux bruts (MRU/kg, IPC) viennent des CSV de data_prep/ et ne servent qu'aux info-bulles ;
  * les constantes de style (couleurs, épaisseurs, pointillés, décalages d'étiquettes) sont lues par `ast` dans
    src/04_graphiques.py::g_menages : aucune recopie à la main ;
  * le texte des étiquettes est reconstruit comme la figure puis recoupé avec les textes réellement dessinés dans
    figures/f14_menages_prix.svg (matplotlib y laisse chaque chaîne en commentaire <!-- ... -->).

Le script se termine par des ASSERTIONS (recoupements resultats.json / CSV / titre / annotations / figure) puis recharge
data/menages.js avec node (module vm) pour vérifier que le fichier se charge et contient les mêmes données.

Lancement (depuis n'importe où) :
  /home/mady/Documents/cours/datastory-telling/project/.venv/bin/python \
      /home/mady/Documents/cours/datastory-telling/project/atay-datastory/presentation_web/tools/data/build_menages.py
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

ID = "menages"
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
    """Nombre formaté EXACTEMENT comme nb() de src/04_graphiques.py (U+202F pour les milliers, pas de vrai signe moins : « -17 »)."""
    return f"{x:,.{d}f}".replace(",", NNBSP).replace(".", ",")


def fr(x, d=0):
    """Nombre au format français recommandé (ARCHITECTURE §2.7) : U+202F, virgule, vrai signe moins U+2212."""
    return (MINUS if x < 0 else "") + f"{abs(x):,.{d}f}".replace(",", NNBSP).replace(".", ",")


def clean(v):
    """Convertit récursivement numpy/NaN en types JSON purs (NaN interdit)."""
    if isinstance(v, dict):
        return {k: clean(x) for k, x in v.items()}
    if isinstance(v, (list, tuple)):
        return [clean(x) for x in v]
    if hasattr(v, "item") and not isinstance(v, (str, bytes)):
        v = v.item()
    if isinstance(v, float) and math.isnan(v):
        raise ValueError("NaN dans les données")
    if isinstance(v, float) and v.is_integer():          # 25.0 → 25 : même valeur, JSON plus propre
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


def assigned(fn, var, env):
    """Valeur de `var = <littéral>` dans la fonction `fn` (accepte `var = {...}[k]` : renvoie alors le dict)."""
    for sub in ast.walk(fn):
        if isinstance(sub, ast.Assign) and any(isinstance(t, ast.Name) and t.id == var for t in sub.targets):
            node = sub.value.value if isinstance(sub.value, ast.Subscript) else sub.value
            return ev(node, env)
    raise KeyError(var)


def call_args(fn, attr, env):
    """Arguments positionnels littéraux du premier appel `x.<attr>(...)` dans `fn`."""
    for sub in ast.walk(fn):
        if isinstance(sub, ast.Call) and isinstance(sub.func, ast.Attribute) and sub.func.attr == attr:
            return [ev(a, env) for a in sub.args]
    raise KeyError(attr)


# ---------------------------------------------------------------------------
# Lecture des sources
# ---------------------------------------------------------------------------
PAL = palette()
FN = function("g_menages")
SEG = ast.get_source_segment(SRC04, FN)

R_ALL = json.load(open(PREP / "resultats.json", encoding="utf-8"))
ME = R_ALL["menages"]
BIL = R_ALL["bilan_fao_2023"]
IDX = ME["indices_base_2019"]                         # {"detail": {"2016": 111.0, ...}, "monde_mru": ..., "ipc": ...}

da = pd.read_csv(PREP / "prix_detail_sucre_annuel.csv", index_col=0)      # sucre_detail_mru_kg_mediane (médiane de 6 marchés PAM)
pa = pd.read_csv(PREP / "prix_mondiaux_annuels.csv", index_col=0)         # sucre_monde_mru_kg_calc (USD/kg × change annuel)
mac = pd.read_csv(PREP / "macro.csv", index_col=0)                        # ipc_2010_100 (WDI)
YEARS = list(range(2016, 2026))

RAW = {"detail": da.sucre_detail_mru_kg_mediane, "monde_mru": pa.sucre_monde_mru_kg_calc, "ipc": mac.ipc_2010_100}

# Style : lu dans g_menages  (clé, couleur, libellé, style de trait, épaisseur) — ordre = ordre de dessin (le dernier est au-dessus)
SERIES_SRC = assigned(FN, "series", PAL)
DY = assigned(FN, "dy", PAL)                                                # décalage vertical de l'étiquette directe (unités de l'axe)
YLIM, XLIM = call_args(FN, "set_ylim", PAL), call_args(FN, "set_xlim", PAL)
BASELINE = call_args(FN, "axhline", PAL)[0]                                 # ligne horizontale de référence (100)
ANNOT_POS = None
for sub in ast.walk(FN):                                                    # texte d'annotation : (x, y) = 2 premiers arguments
    if isinstance(sub, ast.Call) and isinstance(sub.func, ast.Attribute) and sub.func.attr == "text" and isinstance(sub.args[2], ast.JoinedStr) \
            and "cours mondial" in ast.unparse(sub.args[2]):
        ANNOT_POS = (ev(sub.args[0], PAL), ev(sub.args[1], PAL))

NAMES = {"monde_mru": ("monde", "Prix mondial du sucre (converti en MRU)", "MRU/kg",
                       "prix_mondiaux_annuels.csv : sucre_monde_mru_kg_calc (moyenne annuelle du cours mensuel USD/kg × change annuel)"),
         "ipc": ("ipc", "Inflation (indice des prix à la consommation)", "indice (2010 = 100)", "macro.csv : ipc_2010_100 (WDI)"),
         "detail": ("detail", "Prix de détail du sucre (marchés PAM)", "MRU/kg",
                    "prix_detail_sucre_annuel.csv : sucre_detail_mru_kg_mediane (médiane annuelle d'un panel fixe de 6 marchés)")}

# Textes d'origine (src/05_presentation.py, slide « Ménages ») — mêmes f-strings, typographie française recommandée
SUBTITLE = "Indices base 2019 = 100 : prix de détail du sucre (MRU/kg), prix mondial converti en MRU, indice des prix à la consommation, 2016–2025"
SOURCE = ("PAM/WFP (via HDX), prix de détail du sucre, médiane de 6 marchés suivis sans interruption ; Banque mondiale (Pink Sheet, WDI : IPC) ; "
          "FAOSTAT (change). Indices calculés par l'auteur.")
TITLE = f"Au marché, le kilo de sucre est passé de {fr(ME['detail_2019'])} à {fr(ME['detail_2024'])} MRU et n'a pas baissé avec le cours mondial"

# ---------------------------------------------------------------------------
# Construction des données
# ---------------------------------------------------------------------------
series = []
for order, (key, color, lab, ls, lw) in enumerate(SERIES_SRC):
    sid, name, raw_unit, raw_src = NAMES[key]
    vals = []
    for y in YEARS:
        v = IDX[key][str(y)]
        assert v == int(v), f"indice non entier : {key} {y} = {v}"
        vals.append({"year": y, "index": int(v), "raw": float(RAW[key][y])})
    last = vals[-1]["index"]
    lines = (lab + f" : {last:.0f}").split("\n")                       # étiquette directe, exactement comme la figure
    series.append({
        "id": sid, "source": key, "name": name, "order": order,
        "color": color,
        "labelColor": "#6F8A55" if key == "ipc" else color,            # le texte de l'étiquette IPC est un vert plus foncé que la courbe
        "widthPt": lw,
        "dash": list(ls[1]) if isinstance(ls, tuple) else None,         # (4, 2) = trait 4 × épaisseur, vide 2 × épaisseur ; None = trait plein
        "markerPt": 6 if key == "detail" else 4,                        # taille de marqueur matplotlib (points), cercles pleins
        "labelBold": key == "detail",
        "labelDy": DY[key],                                             # y de l'étiquette = dernière valeur + labelDy (unités de l'axe)
        "labelLines": lines,
        "labelText": " ".join(lines),
        "rawUnit": raw_unit, "rawSource": raw_src,
        "values": vals,
        "last": {"year": 2025, "index": last},
    })
by = {s["id"]: s for s in series}

monde_var, detail_var = ME["monde_var_2024_2025_pct"], ME["detail_var_2024_2025_pct"]
retail_2025 = ME["detail_2025"]
fig_annotation = f"2024 → 2025 : cours mondial {nb_fig(monde_var)} %, prix au marché {nb_fig(detail_var)} % (40 MRU/kg)"   # texte EXACT de la figure
annotation = (f"2024 → 2025 : cours mondial {fr(monde_var)}{NBSP}%, prix au marché {fr(detail_var)}{NBSP}% "
              f"({fr(retail_2025)} MRU/kg)")                                                                              # version typographique

data = {
    "meta": {
        "id": ID,
        "canva": None,
        "originalDeckSlide": 16,
        "tier": "extra",
        "title": TITLE,
        "subtitleOriginal": SUBTITLE,
        "sourceOriginal": SOURCE,
        "unit": "indice, 2019 = 100",
        "baseYear": 2019,
        "years": [YEARS[0], YEARS[-1]],
        "figure": {"file": "figures/f14_menages_prix", "generator": "src/04_graphiques.py::g_menages",
                   "sizePx": [1848, 1001], "sizeIn": [8.4, 4.55], "dpi": 220},
        "definition": "Les trois séries sont rapportées à 2019 = 100 (indice = 100 × valeur / valeur 2019, arrondi à l'entier : c'est cet entier qui est tracé). "
                      "Prix de détail = médiane de 6 marchés PAM suivis sans interruption ; cours mondial = sucre brut (Pink Sheet) × change MRU/USD ; "
                      "inflation = IPC Banque mondiale.",
        "styleUnits": "widthPt = épaisseur de trait en points matplotlib (figure à 220 dpi : 1 pt = 3,06 px) ; dash = [trait, vide] en multiples de l'épaisseur "
                      "de trait ; markerPt = diamètre du marqueur en points (cercle plein de la couleur de la courbe) ; labelDy en unités de l'axe y.",
        "generatedBy": "presentation_web/tools/data/build_menages.py",
    },
    "axis": {
        "x": {"min": XLIM[0], "max": XLIM[1], "ticks": YEARS, "tickLabels": [str(y) if (y - YEARS[0]) % 2 == 0 else "" for y in YEARS],
              "note": "la figure étire l'axe jusqu'à 2028,4 pour loger les étiquettes directes à droite ; 2025 n'a pas de graduation (provisoire=None)"},
        "y": {"min": YLIM[0], "max": YLIM[1], "ticks": list(range(YLIM[0], YLIM[1] + 1, 20)), "label": "indice, 2019 = 100", "grid": True},
    },
    "baseline": {"value": BASELINE, "color": PAL["GRIS"], "widthPt": 0.8, "note": "axhline : toutes les séries valent 100 en 2019 par construction"},
    "series": series,                                      # ordre de dessin : monde (pointillé) → ipc → detail (au-dessus)
    "annotation": {
        "from": 2024, "to": 2025,
        "figureText": fig_annotation,                      # exact (le « -17 » de la figure est un trait d'union ASCII)
        "text": annotation,                                # recommandé : vrai signe moins, espace insécable avant %
        "worldChangePct": monde_var, "retailChangePct": detail_var, "retailMruKg2025": retail_2025,
        "color": PAL["OR"], "bold": True,
        "pos": {"x": ANNOT_POS[0], "y": ANNOT_POS[1], "anchor": "middle"},
    },
    "facts": {                                             # chiffres du titre et de l'encadré d'origine (info-bulles, panneau)
        "retailMruKg2019": ME["detail_2019"], "retailMruKg2024": ME["detail_2024"], "retailMruKg2025": retail_2025,
        "retailRisePct2019_2024": ME["detail_hausse_2019_2024_pct"],
        "inflationRisePct2019_2024": ME["ipc_hausse_2019_2024_pct"],
        "worldRisePct2019_2024": ME["monde_hausse_2019_2024_pct"],
        "correlationR": ME["correlation_niveaux_r"], "correlationLagMonths": ME["correlation_niveaux_meilleur_decalage_mois"],
        "correlationMonths": ME["nb_mois_correlation"],
        "importCostSharePct2024": ME["part_cout_import_dans_prix_detail_2024_pct"],
        "importCostSharePct2025": ME["part_cout_import_dans_prix_detail_2025_pct"],
        "spendMruPerPersonYear": ME["depense_sucre_mru_par_personne_an"], "sugarKgPerCapita2023": BIL["sucre_kg_hab"],
        "panelMarkets": ME["panel_marches"],
    },
    "panelOriginal": {                                     # encadré « Ce qu'il faut retenir » de la version d'origine (aucune slide Canva)
        "inCanva": False,
        "heading": "Ce qu'il faut retenir",
        "kpi": f"+{fr(ME['detail_hausse_2019_2024_pct'])}{NBSP}%", "kpiValue": ME["detail_hausse_2019_2024_pct"],
        "kpiLabel": f"prix du sucre au détail 2019→2024 (inflation : +{fr(ME['ipc_hausse_2019_2024_pct'])}{NBSP}%)",
        "points": [
            {"lead": "Transmission :",
             "text": f"corrélation r = {fr(ME['correlation_niveaux_r'], 2)} avec le cours mondial décalé de {ME['correlation_niveaux_meilleur_decalage_mois']} mois "
                     f"({ME['nb_mois_correlation']} mois) — à la hausse, pas à la baisse."},
            {"lead": "Marge :",
             "text": f"le coût déclaré à l'import pèse {fr(ME['part_cout_import_dans_prix_detail_2024_pct'])}{NBSP}% du prix de détail en 2024, "
                     f"{fr(ME['part_cout_import_dans_prix_detail_2025_pct'])}{NBSP}% en 2025."},
            {"lead": "Budget :",
             "text": f"≈ {fr(ME['depense_sucre_mru_par_personne_an'])} MRU par personne et par an pour {fr(BIL['sucre_kg_hab'], 1)} kg (calcul)."},
        ],
    },
}
data = clean(data)


# ---------------------------------------------------------------------------
# Écriture de data/menages.js
# ---------------------------------------------------------------------------
header = f"""/* ATAY — données du graphique « {ID} » (slide extra, n° 16 de la version d'origine) — FICHIER GÉNÉRÉ, ne pas éditer à la main.
   Script générateur : presentation_web/tools/data/build_{ID}.py        Date : {datetime.date.today().isoformat()}
   Sources :
     data_prep/resultats.json                  menages.indices_base_2019 {{detail, monde_mru, ipc}} (valeurs TRACÉES, entiers), variations 2024→2025,
                                               correlation_*, part_cout_import_*, depense_sucre_*  ; bilan_fao_2023.sucre_kg_hab
     data_prep/prix_detail_sucre_annuel.csv    sucre_detail_mru_kg_mediane  (niveau brut, MRU/kg)
     data_prep/prix_mondiaux_annuels.csv       sucre_monde_mru_kg_calc      (niveau brut, MRU/kg)
     data_prep/macro.csv                       ipc_2010_100                 (niveau brut, base 2010 = 100)
     src/04_graphiques.py  g_menages           couleurs, épaisseurs, pointillés, décalages d'étiquettes, bornes d'axes (lus par ast / vérifiés dans le code)
     src/05_presentation.py (slide « Ménages »)  titre, sous-titre, source, encadré d'origine
   Figure d'origine : figures/f14_menages_prix.png / .svg   (texte des étiquettes recoupé avec le SVG).
   Unités : indice base 2019 = 100 (entiers) ; « raw » = niveau d'origine (MRU/kg ; IPC base 2010). */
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


S = {s["id"]: s for s in D["series"]}
val = lambda sid, y, k="index": next(p[k] for p in S[sid]["values"] if p["year"] == y)

# 1. structure
check([s["id"] for s in D["series"]] == ["monde", "ipc", "detail"], "ordre de dessin : monde (pointillé), ipc, detail au-dessus")
check(all([p["year"] for p in s["values"]] == YEARS for s in D["series"]), "10 années 2016…2025 pour chaque série")
check(D["axis"]["y"]["ticks"] == [60, 80, 100, 120, 140, 160, 180, 200] and D["axis"]["y"]["min"] == 60 and D["axis"]["y"]["max"] == 200, "axe y 60–200, pas de 20")
check(D["axis"]["x"]["min"] == 2015.6 and D["axis"]["x"]["max"] == 2028.4, "axe x 2015,6–2028,4")
check([t for t in D["axis"]["x"]["tickLabels"] if t] == ["2016", "2018", "2020", "2022", "2024"], "graduations x : 2016, 2018, 2020, 2022, 2024 (pas de 2025)")

# 2. valeurs tracées = resultats.json (30 valeurs) et recalcul depuis les CSV
for key, sid in [("detail", "detail"), ("monde_mru", "monde"), ("ipc", "ipc")]:
    for y in YEARS:
        check(val(sid, y) == ME["indices_base_2019"][key][str(y)], f"{sid} {y} : indice tracé = resultats.json")
        recalc = round(float(100 * RAW[key][y] / RAW[key][2019]), 0)
        check(val(sid, y) == recalc, f"{sid} {y} : indice recalculé depuis le CSV ({recalc})")
        check(val(sid, y, "raw") == float(RAW[key][y]), f"{sid} {y} : niveau brut = CSV")
check(all(val(s, 2019) == 100 for s in S), "les trois séries valent 100 en 2019 (base)")

# 3. valeurs-clés lues sur la figure (relecture visuelle de f14)
check([val("detail", y) for y in YEARS] == [111, 120, 100, 100, 100, 117, 160, 156, 160, 160], "orange : 111,120,100,100,100,117,160,156,160,160")
check([val("monde", y) for y in YEARS] == [137, 123, 96, 100, 102, 137, 147, 183, 173, 144], "pointillé gris : 137,123,96,100,102,137,147,183,173,144")
check([val("ipc", y) for y in YEARS] == [93, 95, 98, 100, 102, 106, 116, 122, 125, 127], "vert sauge : 93,95,98,100,102,106,116,122,125,127")
check(max(p["index"] for p in S["monde"]["values"]) == 183 and val("monde", 2023) == 183, "pic du cours mondial : 183 en 2023")

# 4. étiquettes directes (160 / 144 / 127) = dernière valeur, texte identique à la figure (SVG)
SVG = svg_texts("f14_menages_prix")
check(S["detail"]["labelLines"] == ["prix au détail du sucre", "(marchés PAM) : 160"], "étiquette orange")
check(S["monde"]["labelLines"] == ["prix mondial du sucre", "(converti en MRU) : 144"], "étiquette pointillé gris")
check(S["ipc"]["labelLines"] == ["inflation (IPC) : 127"], "étiquette inflation")
check([S[k]["last"]["index"] for k in ("detail", "monde", "ipc")] == [160, 144, 127], "valeurs finales 160 / 144 / 127")
for s in D["series"]:
    check(all(line in SVG for line in s["labelLines"]), f"textes de l'étiquette « {s['id']} » présents dans le SVG de la figure")
check(D["annotation"]["figureText"] in SVG, f"annotation identique à celle du SVG : {D['annotation']['figureText']!r}")
check(D["annotation"]["figureText"] == "2024 → 2025 : cours mondial -17 %, prix au marché 0 % (40 MRU/kg)", "annotation : texte exact")
check(D["annotation"]["text"] == "2024 → 2025 : cours mondial −17 %, prix au marché 0 % (40 MRU/kg)", "annotation : version typographique")
check("indice, 2019 = 100" in SVG and D["axis"]["y"]["label"] == "indice, 2019 = 100", "libellé de l'axe y")
check(sorted(t for t in SVG if re.fullmatch(r"\d{4}", t)) == ["2016", "2018", "2020", "2022", "2024"], "années dessinées sur l'axe x (SVG)")
check([int(t) for t in SVG if re.fullmatch(r"\d{2,3}", t)] == [60, 80, 100, 120, 140, 160, 180, 200], "graduations y dessinées (SVG)")

# 5. annotation 2024 → 2025 : −17 % / 0 % / 40 MRU/kg recalculés
m24, m25 = float(RAW["monde_mru"][2024]), float(RAW["monde_mru"][2025])
d24, d25 = float(RAW["detail"][2024]), float(RAW["detail"][2025])
check(round(100 * (m25 / m24 - 1)) == -17 == ME["monde_var_2024_2025_pct"] == D["annotation"]["worldChangePct"], f"cours mondial 2024→2025 = −17 % (recalcul : {100 * (m25 / m24 - 1):.2f} %)")
check(round(100 * (d25 / d24 - 1)) == 0 == ME["detail_var_2024_2025_pct"] == D["annotation"]["retailChangePct"], "prix au marché 2024→2025 = 0 %")
check(d25 == 40.0 == ME["detail_2025"] == D["annotation"]["retailMruKg2025"], "« 40 MRU/kg » de l'annotation = prix PAM 2025")
check("(40 MRU/kg)" in SEG, "le « 40 MRU/kg » est écrit en dur dans g_menages (et vaut bien detail_2025)")
check(round(100 * (val("monde", 2025) / val("monde", 2024) - 1)) == -17, "−17 % retrouvé aussi sur les indices tracés (144 / 173)")

# 6. titre : « de 25 à 40 MRU »
check(D["meta"]["title"] == "Au marché, le kilo de sucre est passé de 25 à 40 MRU et n'a pas baissé avec le cours mondial", "titre d'origine (05_presentation.py)")
check("n'a pas baissé avec le cours mondial" in (SRC / "05_presentation.py").read_text(encoding="utf-8"), "titre trouvé tel quel dans src/05_presentation.py")
check(float(RAW["detail"][2019]) == 25.0 == D["facts"]["retailMruKg2019"], "25 MRU/kg en 2019")
check(d24 == 40.0 == D["facts"]["retailMruKg2024"], "40 MRU/kg en 2024")
check(val("detail", 2024) == 160 == round(100 * d24 / 25.0), "indice 2024 = 160 = 100 × 40 / 25")

# 7. encadré d'origine (+60 %, +25 %, r = 0,88 …)
P_ = D["panelOriginal"]
check(P_["kpi"] == "+60 %" and P_["kpiValue"] == 60 == val("detail", 2024) - 100, "KPI +60 % = indice 2024 − 100")
check(P_["kpiLabel"] == "prix du sucre au détail 2019→2024 (inflation : +25 %)" and val("ipc", 2024) - 100 == 25 == ME["ipc_hausse_2019_2024_pct"], "inflation +25 % = IPC 2024 − 100")
check(val("monde", 2024) - 100 == 73 == D["facts"]["worldRisePct2019_2024"], "cours mondial +73 % 2019→2024")
check(P_["points"][0]["text"] == "corrélation r = 0,88 avec le cours mondial décalé de 5 mois (119 mois) — à la hausse, pas à la baisse.", "encadré : Transmission")
check(P_["points"][1]["text"] == "le coût déclaré à l'import pèse 64 % du prix de détail en 2024, 53 % en 2025.", "encadré : Marge")
check(P_["points"][2]["text"] == "≈ 1 499 MRU par personne et par an pour 37,5 kg (calcul).", "encadré : Budget")
check(round(37.48 * d24) == 1499 == ME["depense_sucre_mru_par_personne_an"], "1 499 MRU = 37,48 kg × 40 MRU/kg")
vu = ME["vu_import_mru_kg"]
check(round(100 * vu["2024"] / d24) == 64 and round(100 * vu["2025"] / d25) == 53, "marge : 25,7/40 = 64 % ; 21,2/40 = 53 %")
check(D["facts"]["panelMarkets"] == ["Barkéol", "Mbagne", "Ndiago", "Ouadane", "Ould Yenge", "Twil"] and "médiane de 6 marchés" in D["meta"]["sourceOriginal"], "panel de 6 marchés PAM")

# 8. style : conforme au code de la figure
check([(s["id"], s["color"], s["widthPt"], s["dash"], s["markerPt"]) for s in D["series"]] ==
      [("monde", "#5E5B52", 2, [4, 2], 4), ("ipc", "#AFC49A", 2.4, None, 4), ("detail", "#B9782D", 3.2, None, 6)], "couleurs / épaisseurs / pointillé / marqueurs")
check([s["labelDy"] for s in D["series"]] == [-2, -6, 10] and S["ipc"]["labelColor"] == "#6F8A55" and S["detail"]["labelBold"], "décalages et couleurs des étiquettes")
check("markersize=4 if k != \"detail\" else 6" in SEG and "\"#6F8A55\"" in SEG and "ax.set_ylim(60, 200)" in SEG and "ax.set_xlim(2015.6, 2028.4)" in SEG,
      "marqueurs, vert d'étiquette IPC et bornes d'axes retrouvés dans g_menages")
check(D["annotation"]["pos"] == {"x": 2020.5, "y": 72, "anchor": "middle"} and D["baseline"]["value"] == 100 and D["baseline"]["color"] == "#A7A396", "annotation (2020,5 ; 72), ligne 100")

print(f"{n_ok} assertions OK pour {ID}")
