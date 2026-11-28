#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Construit presentation_web/data/diabete.js  (slide Canva 22 : « Environ 248 000 adultes vivent avec le diabète, 6 fois plus qu'en 1990 »).

Graphique : figures/f19_diabete_nombre  (fonction g_diabete de src/04_graphiques.py) — 33 barres 1990–2022 (milliers d'adultes
diabétiques de 18 ans et plus), 2022 en orange, repères 42 000 / 67 000 / 112 000 / 248 000, annotation « × 6 en 32 ans ».

ATTENTION — écart découvert : la version ACTUELLE de la figure (src/04_graphiques.py et figures/f19 modifiés le 26/11/2026 à 19:06)
ne dessine PAS de zone d'incertitude OMS ; l'ancienne version (apercu_slides/slide_18.png) en avait une, et le sous-titre / le script
oral d'origine en parlent encore. La slide Canva 22 (image identique à f19) n'en a pas non plus. Les bornes OMS sont fournies dans les
données (champs low / high) mais NE SONT PAS dessinées par défaut (meta.uncertainty.drawn = false) ; l'assertion finale échouera si
la figure se remet à dessiner une zone (fill_between), pour obliger à relire la spécification.

Règles suivies :
  * valeurs brutes de data_prep/diabete_nombre.csv (diabetiques_18_plus_calc, en personnes) : la figure n'arrondit que l'affichage
    des 4 repères (« 42 000 » = 41 547 arrondi au millier) ;
  * titre et géométrie (position de l'image sur la slide) : lus dans ppt/slides/slide22.xml ;
  * repères, axes, styles, textes d'annotation : lus par `ast` dans src/04_graphiques.py::g_diabete ;
  * texte des étiquettes recoupé avec les textes dessinés dans figures/f19_diabete_nombre.svg.

Le script se termine par des ASSERTIONS (resultats_complements.json / CSV / titre Canva / annotations / figure / géométrie des 33 barres
lue dans le SVG / recalcul indépendant prévalence OMS × population ONU depuis data_brut/) après avoir rechargé data/diabete.js avec
node (module vm) pour vérifier qu'il se charge et contient les mêmes données.

Lancement (depuis n'importe où) :
  /home/mady/Documents/cours/datastory-telling/project/.venv/bin/python \
      /home/mady/Documents/cours/datastory-telling/project/atay-datastory/presentation_web/tools/data/build_diabete.py
"""
import ast
import datetime
import html
import importlib.util
import io
import json
import math
import re
import shutil
import subprocess
from pathlib import Path

import pandas as pd
from lxml import etree

ID = "diabete"
RACINE = Path(__file__).resolve().parents[3]          # .../atay-datastory
PREP = RACINE / "data_prep"
SRC = RACINE / "src"
FIG = RACINE / "figures"
WEB = RACINE / "presentation_web"
OUT = WEB / "data" / f"{ID}.js"
PPTX = WEB / "tools" / "reference" / "pptx_unzipped" / "ppt"

NNBSP, NBSP, MINUS = " ", " ", "−"
EMU_PX = 9525                                          # 1 px de scène (1920×1080) = 9525 EMU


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


def call_args(fn, attr, env):
    """Arguments positionnels littéraux du premier appel `x.<attr>(...)` dans `fn`."""
    for sub in ast.walk(fn):
        if isinstance(sub, ast.Call) and isinstance(sub.func, ast.Attribute) and sub.func.attr == attr:
            return [ev(a, env) for a in sub.args]
    raise KeyError(attr)


def text_call(fn, needle):
    """Appel `ax.text(x, y, f"…")` dont le 3e argument (f-string) contient `needle` : renvoie (x, y, mots-clés littéraux)."""
    for sub in ast.walk(fn):
        if isinstance(sub, ast.Call) and isinstance(sub.func, ast.Attribute) and sub.func.attr == "text" and len(sub.args) >= 3 \
                and needle in ast.unparse(sub.args[2]):
            return ev(sub.args[0], PAL), ev(sub.args[1], PAL), {k.arg: ev(k.value, PAL) for k in sub.keywords}
    raise KeyError(needle)


# ---------------------------------------------------------------------------
# Lecture des sources
# ---------------------------------------------------------------------------
PAL = palette()
FN = function("g_diabete")
SEG = ast.get_source_segment(SRC04, FN)

RC = json.load(open(PREP / "resultats_complements.json", encoding="utf-8"))
DI = RC["diabete"]
dia = pd.read_csv(PREP / "diabete_nombre.csv", index_col=0)
YEARS = list(range(1990, 2023))
assert list(dia.index) == YEARS, "diabete_nombre.csv doit couvrir 1990–2022 sans trou"

XLIM, YLIM = call_args(FN, "set_xlim", PAL), call_args(FN, "set_ylim", PAL)
XTICKS = call_args(FN, "set_xticks", PAL)[0]
YLABEL = call_args(FN, "set_ylabel", PAL)[0]
LABELLED = next(ev(sub.iter, PAL) for sub in ast.walk(FN) if isinstance(sub, ast.For) and isinstance(sub.target, ast.Name) and isinstance(sub.iter, ast.List))
BAR_WIDTH = next(ev(k.value, PAL) for sub in ast.walk(FN) if isinstance(sub, ast.Call) and isinstance(sub.func, ast.Attribute) and sub.func.attr == "bar"
                 for k in sub.keywords if k.arg == "width")
HX, HY, HKW = text_call(FN, "en 32 ans")                     # titre d'annotation : « × 6 en 32 ans »
DX, DYY, DKW = text_call(FN, "population adulte")            # détail : « population adulte × 2,6 … »

# Slide Canva 22 : titre et boîte de l'image du graphique (EMU → px de scène)
ns = {"a": "http://schemas.openxmlformats.org/drawingml/2006/main", "p": "http://schemas.openxmlformats.org/presentationml/2006/main",
      "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships"}
sld = etree.parse(str(PPTX / "slides" / "slide22.xml"))
rels = {r.get("Id"): r.get("Target") for r in etree.parse(str(PPTX / "slides" / "_rels" / "slide22.xml.rels")).getroot()}
TITLE_CANVA = "".join(sld.xpath("//a:t/text()", namespaces=ns)).strip()
CHART_BOX = None
for sp in sld.xpath("//p:sp", namespaces=ns):
    rid = sp.xpath(".//a:blip/@r:embed", namespaces=ns)
    if rid and rels[rid[0]].endswith("image24.png"):
        off, ext = sp.xpath(".//a:xfrm/a:off", namespaces=ns)[0], sp.xpath(".//a:xfrm/a:ext", namespaces=ns)[0]
        CHART_BOX = {"x": round(int(off.get("x")) / EMU_PX, 2), "y": round(int(off.get("y")) / EMU_PX, 2),
                     "w": round(int(ext.get("cx")) / EMU_PX, 2), "h": round(int(ext.get("cy")) / EMU_PX, 2)}
assert CHART_BOX, "image du graphique (image24.png) introuvable dans slide22.xml"

# Géométrie du tracé sur la slide Canva. Le SVG (coordonnées en points) sert à relire les marques ; mais c'est le PNG que Canva affiche, et sa mise en
# page (constrained layout du moteur Agg) diffère de celle du SVG de quelques pixels : la boîte des axes est donc relue en REJOUANT g_diabete avec
# Agg à 220 dpi, sans rien écrire (aucune mesure sur les pixels).
SVG_NS = {"s": "http://www.w3.org/2000/svg"}


def svg_geometry(name):
    """(boîte des axes, rectangles remplis) lus dans le SVG de la figure ; boîtes = (fill, x0, x1, y0, y1) en points, y vers le bas."""
    root = etree.parse(str(FIG / f"{name}.svg")).getroot()
    axes = root.xpath("//s:g[@id='axes_1']", namespaces=SVG_NS)[0]
    box, rects = None, []
    for path in axes.xpath(".//s:g[starts-with(@id,'patch_')]/s:path", namespaces=SVG_NS):
        nums = [float(v) for v in re.findall(r"-?\d+\.?\d*(?:e-?\d+)?", path.get("d"))]
        fill = (re.search(r"fill:\s*(#[0-9a-fA-F]{6}|none)", path.get("style") or "") or [None, "none"])[1].lower()
        rect = (fill, min(nums[0::2]), max(nums[0::2]), min(nums[1::2]), max(nums[1::2]))
        if fill == "none" and box is None:
            box = rect                                    # premier patch des axes = fond du tracé
        elif fill != "none":
            rects.append(rect)
    return box, rects


def geometrie_png(fonction):
    """Rejoue g_* de src/04_graphiques.py exactement comme sauver() (Agg, 220 dpi) mais en mémoire.
    Renvoie (largeur, hauteur, boîte des axes en px du PNG [x0, x1, y_haut, y_bas], octets du PNG obtenu)."""
    spec = importlib.util.spec_from_file_location("graphiques_atay", SRC / "04_graphiques.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    prise = {}

    def prendre(fig, nom):                                              # remplace sauver() : même savefig, mais vers la mémoire
        flux = io.BytesIO()
        fig.savefig(flux, format="png", dpi=220, transparent=True)
        larg, haut = (int(round(v * 220)) for v in fig.get_size_inches())
        pos = fig.axes[0].get_position()                                # fractions de la figure fixées par la mise en page à 220 dpi
        prise.update(png=flux.getvalue(), taille=(larg, haut), boite=tuple(float(v) for v in (pos.x0 * larg, pos.x1 * larg, haut * (1 - pos.y1), haut * (1 - pos.y0))))

    mod.sauver = prendre
    getattr(mod, fonction)()
    return prise["taille"][0], prise["taille"][1], prise["boite"], prise["png"]


AX_BOX, SVG_RECTS = svg_geometry("f19_diabete_nombre")
W_PNG, H_PNG, AX_PNG, PNG_NEUF = geometrie_png("g_diabete")
SX, SY = CHART_BOX["w"] / W_PNG, CHART_BOX["h"] / H_PNG   # px de scène par px du PNG (≈ 0,7433)
K_PX = SX * 220 / 72                                       # px de scène par point de la figure (≈ 2,2713)
PLOT_BOX = {"x0": round(CHART_BOX["x"] + AX_PNG[0] * SX, 1), "x1": round(CHART_BOX["x"] + AX_PNG[1] * SX, 1),
            "yTop": round(CHART_BOX["y"] + AX_PNG[2] * SY, 1), "yBottom": round(CHART_BOX["y"] + AX_PNG[3] * SY, 1)}

# Textes de la version d'origine (src/05_presentation.py, slide « Nombre d'adultes diabétiques ») — NON repris dans Canva
SUBTITLE = "Nombre estimé d'adultes diabétiques (18 ans et plus), 1990–2022, en milliers ; zone orange : intervalle d'incertitude de l'OMS"
SOURCE = ("OMS, Global Health Observatory (NCD-RisC) : prévalence brute du diabète (18 ans +) et traitement (30 ans +), 1990–2022 ; "
          "ONU, WPP 2024 (population par âge). Nombre = prévalence × population adulte (calcul de l'auteur).")

# ---------------------------------------------------------------------------
# Construction des données
# ---------------------------------------------------------------------------
rows = [{"year": int(a), "count": float(r.diabetiques_18_plus_calc), "prevalencePct": float(r.prevalence_brute_18_pct),
         "population18Plus": float(r.population_18_plus), "low": float(r.diabetiques_bas_calc), "high": float(r.diabetiques_haut_calc)}
        for a, r in dia.iterrows()]
row = {r["year"]: r for r in rows}

labels = []
for a in LABELLED:                                                   # [1990, 2000, 2010, 2022] : repères lus dans g_diabete
    v = row[a]["count"] / 1e3                                       # la figure travaille en milliers
    star = a == 2022
    labels.append({"year": a, "count": row[a]["count"],
                   "figureText": f"{nb_fig(round(v))} 000",          # « 42 000 » : arrondi au millier, espace ASCII avant « 000 »
                   "text": f"{fr(round(v))}{NNBSP}000",
                   "dy": 8, "fontPt": 11 if star else 10.5, "bold": star, "color": PAL["OR"] if star else PAL["GRIS_TXT"]})

x_nb, x_pop, x_prev = (row[2022]["count"] / row[1990]["count"], row[2022]["population18Plus"] / row[1990]["population18Plus"],
                       row[2022]["prevalencePct"] / row[1990]["prevalencePct"])
years_span = 2022 - 1990
fig_line1 = f"population adulte × {nb_fig(DI['x_pop_adulte_1990_2022'], 1)}   ×   prévalence brute × {nb_fig(DI['x_prevalence_1990_2022'], 1)}"
fig_line2 = f"({nb_fig(DI['prevalence_brute_1990'], 1)} % → {nb_fig(DI['prevalence_brute_2022'], 1)} % des 18 ans et plus)"

data = {
    "meta": {
        "id": ID,
        "canva": 22,
        "tier": "core",
        "title": TITLE_CANVA,                                                                  # texte exact du XML Canva (espaces ordinaires)
        "titleTypo": TITLE_CANVA.replace("248 000", f"248{NNBSP}000"),                          # variante typographique (pas de coupure dans le nombre)
        "unit": "adultes diabétiques de 18 ans et plus (nombre estimé) ; axe en milliers",
        "definition": "Nombre estimé = prévalence BRUTE OMS (18 ans et plus, NCD-RisC) × population de 18 ans et plus (ONU WPP 2024, 1er juillet ; "
                      "18–19 ans = 2/5 du groupe 15–19). Calcul de l'auteur, estimation modélisée : d'où « environ ».",
        "figure": {"file": "figures/f19_diabete_nombre", "generator": "src/04_graphiques.py::g_diabete", "sizePx": [1848, 1001], "sizeIn": [8.4, 4.55], "dpi": 220,
                   "canvaImage": "tools/reference/charts/canva_slide22_chart_image24.png"},
        "canvaChartBox": CHART_BOX,                                                            # position/taille de l'image sur la slide (px de scène 1920×1080)
        "canvaPlotBox": PLOT_BOX,                                                              # boîte des axes sur la slide : x0→x1 = 1989,2→2022,8 ; yBottom = 0 ; yTop = 480 (milliers)
        "ptToScenePx": round(K_PX, 4),                                                         # 1 pt de la figure = 2,2713 px de scène (tailles de police : fontPt × ptToScenePx)
        "uncertainty": {"drawn": False, "fields": "bars[].low / bars[].high",
                        "note": "La figure ACTUELLE (et la slide Canva 22) ne dessine pas la zone d'incertitude OMS ; l'ancienne version (apercu_slides/slide_18.png) "
                                "la dessinait. Ne pas la dessiner par défaut : bornes fournies pour une info-bulle ou une étape facultative."},
        "styleUnits": "fontPt en points matplotlib (figure à 220 dpi : 1 pt = 3,06 px) ; dy = décalage au-dessus du sommet de la barre en milliers ; "
                      "x, y des annotations en unités des axes (années ; milliers).",
        "generatedBy": "presentation_web/tools/data/build_diabete.py",
    },
    "axis": {
        "x": {"min": XLIM[0], "max": XLIM[1], "ticks": XTICKS, "tickLabels": [str(t) for t in XTICKS]},
        "y": {"min": YLIM[0], "max": YLIM[1], "ticks": [0, 100, 200, 300, 400], "unitDivisor": 1000, "label": YLABEL, "grid": True,
              "note": "les barres sont tracées en milliers (count / 1000) ; la graduation 500 n'est pas dessinée (ylim 480)"},
    },
    "bars": {
        "widthYears": BAR_WIDTH, "color": PAL["VS"], "highlightYear": 2022, "highlightColor": PAL["OR"],
        "rows": rows,                                                                           # count = personnes ; low / high = bornes OMS (non dessinées)
    },
    "labels": labels,                                                                           # 4 repères : 1990, 2000, 2010 (gris) et 2022 (orange, gras)
    "annotation": {
        "headline": {"figureText": f"× {nb_fig(DI['x_nb_1990_2022'], 0)} en {years_span} ans", "text": f"×{NBSP}{fr(DI['x_nb_1990_2022'])} en {years_span} ans",
                     "factor": DI["x_nb_1990_2022"], "years": years_span, "x": HX, "y": HY, "fontPt": HKW["fontsize"], "bold": HKW["fontweight"] == "bold",
                     "color": HKW["color"]},
        "detail": {"figureLines": [fig_line1, fig_line2],
                   "lines": [f"population adulte ×{NBSP}{fr(DI['x_pop_adulte_1990_2022'], 1)}   ×   prévalence brute ×{NBSP}{fr(DI['x_prevalence_1990_2022'], 1)}",
                             f"({fr(DI['prevalence_brute_1990'], 1)}{NBSP}% → {fr(DI['prevalence_brute_2022'], 1)}{NBSP}% des 18 ans et plus)"],
                   "factors": [{"label": "population adulte", "x": DI["x_pop_adulte_1990_2022"]}, {"label": "prévalence brute", "x": DI["x_prevalence_1990_2022"]}],
                   "prevalenceFromPct": DI["prevalence_brute_1990"], "prevalenceToPct": DI["prevalence_brute_2022"],
                   "x": DX, "y": DYY, "fontPt": DKW["fontsize"], "color": DKW["color"], "anchorV": DKW["va"], "lineSpacing": DKW["linespacing"]},
    },
    "facts": {
        "count1990": DI["nb_1990"], "count2000": DI["nb_2000"], "count2010": DI["nb_2010"], "count2022": DI["nb_2022"],
        "factorCount": DI["x_nb_1990_2022"], "factorCountExact": x_nb,
        "factorPopulation": DI["x_pop_adulte_1990_2022"], "factorPopulationExact": x_pop,
        "factorPrevalence": DI["x_prevalence_1990_2022"], "factorPrevalenceExact": x_prev,
        "prevalenceShareOfRisePct": DI["part_hausse_prevalence_pct"],
        "adultPopulation1990": DI["pop_adulte_1990"], "adultPopulation2022": DI["pop_adulte_2022"],
        "interval2022": {"low": DI["nb_2022_bas"], "high": DI["nb_2022_haut"], "drawn": False},
        "over30": {"count2022": DI["nb_30_plus_2022"], "treatedPct": DI["traitement_30_plus_2022_pct"], "untreated2022": DI["non_traites_30_plus_2022"]},
        "yearlyIncrease2010_2022": DI["hausse_annuelle_moy_2010_2022"],
    },
    "panelOriginal": {                                   # encadré de la version d'origine (slide 18) : ABSENT de la slide Canva 22
        "inCanva": False,
        "subtitleOriginal": SUBTITLE,
        "sourceOriginal": SOURCE,
        "heading": "Ce qu'il faut retenir",
        "kpi": f"≈ {fr(DI['nb_2022'] / 1000)}{NBSP}000", "kpiValue": DI["nb_2022"],
        "kpiLabel": f"adultes diabétiques en 2022 (OMS : {fr(DI['nb_2022_bas'] / 1000)}{NBSP}000 à {fr(DI['nb_2022_haut'] / 1000)}{NBSP}000)",
        "points": [
            {"lead": "Deux moteurs :",
             "text": f"population adulte ×{NBSP}{fr(DI['x_pop_adulte_1990_2022'], 1)}, prévalence ×{NBSP}{fr(DI['x_prevalence_1990_2022'], 1)} : "
                     "la hausse vient pour moitié de la démographie, pour moitié du risque."},
            {"lead": "Sans traitement :",
             "text": f"≈ {fr(DI['non_traites_30_plus_2022'] / 1000)}{NBSP}000 des {fr(DI['nb_30_plus_2022'] / 1000)}{NBSP}000 diabétiques de 30 ans et plus "
                     f"({fr(DI['traitement_30_plus_2022_pct'])}{NBSP}% traités)."},
            {"lead": "Rythme :", "text": f"≈ {fr(DI['hausse_annuelle_moy_2010_2022'])} malades de plus par an depuis 2010."},
        ],
    },
}
data = clean(data)


# ---------------------------------------------------------------------------
# Écriture de data/diabete.js
# ---------------------------------------------------------------------------
header = f"""/* ATAY — données du graphique « {ID} » (slide Canva 22) — FICHIER GÉNÉRÉ, ne pas éditer à la main.
   Script générateur : presentation_web/tools/data/build_{ID}.py        Date : {datetime.date.today().isoformat()}
   Sources :
     data_prep/diabete_nombre.csv              annee ; diabetiques_18_plus_calc (= prévalence brute × population, personnes) → bars.rows[].count ;
                                               prevalence_brute_18_pct, population_18_plus ; diabetiques_bas_calc / diabetiques_haut_calc → low / high (NON dessinés)
     data_prep/resultats_complements.json      diabete.* (repères 42 000 / 67 000 / 112 000 / 248 000, ×6, ×2,6, ×2,3, 4,4 % → 10,1 %, intervalle 102 000–471 000, encadré)
     src/04_graphiques.py  g_diabete           repères, axes, largeur des barres, textes et positions d'annotation (lus par ast)
     ppt/slides/slide22.xml (pptx_unzipped)    titre Canva exact ; position et taille de l'image du graphique (canvaChartBox, px de scène)
     src/05_presentation.py (slide « diabétiques »)  sous-titre, source, encadré d'origine (absents de Canva)
   Figure d'origine : figures/f19_diabete_nombre.png / .svg (identique à l'image Canva image24.png) — texte des étiquettes recoupé avec le SVG ;
   meta.canvaPlotBox (boîte des axes sur la slide Canva, px de scène) et meta.ptToScenePx : relus en rejouant g_diabete avec Agg à 220 dpi
   (même mise en page que le PNG affiché par Canva ; celle du SVG diffère de quelques px).
   Recalcul indépendant (assertions du script) : data_brut/oms_NCD_DIABETES_PREVALENCE_CRUDE.json × data_brut/wpp2024_population_age5_MRT.csv.
   Unités : count = nombre d'adultes (personnes) ; la figure trace count / 1000 (milliers).
   Spécification complète : tools/reference/chart_specs/diabete.md */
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
# ASSERTIONS : recoupements avec resultats_complements.json, le CSV, le titre Canva, les annotations et la figure
# ---------------------------------------------------------------------------
n_ok = 0


def check(cond, msg):
    global n_ok
    assert cond, "ÉCHEC : " + msg
    n_ok += 1


B = {r["year"]: r for r in D["bars"]["rows"]}
SVG = svg_texts("f19_diabete_nombre")
th = lambda y: B[y]["count"] / 1e3                       # hauteur de barre dans la figure (milliers)

# 1. structure
check(sorted(B) == YEARS and len(D["bars"]["rows"]) == 33, "33 barres : 1990…2022, une par année")
check(D["bars"]["widthYears"] == 0.72 and D["bars"]["color"] == "#AFC49A" and D["bars"]["highlightColor"] == "#B9782D" and D["bars"]["highlightYear"] == 2022,
      "barres larges de 0,72 an, sauge #AFC49A, 2022 orange #B9782D")
check("cols = [OR if a == 2022 else VS for a in d.index]" in SEG, "seule la barre 2022 est orange (code de la figure)")
check(D["axis"]["x"]["ticks"] == [1990, 1995, 2000, 2005, 2010, 2015, 2022], "graduations x : 1990, 1995, 2000, 2005, 2010, 2015, 2022")
check(D["axis"]["x"]["min"] == 1989.2 and D["axis"]["x"]["max"] == 2022.8 and D["axis"]["y"]["min"] == 0 and D["axis"]["y"]["max"] == 480, "axes : x 1989,2–2022,8 ; y 0–480")
check(D["axis"]["y"]["label"] == "milliers d'adultes diabétiques (18 ans +)" and D["axis"]["y"]["label"] in SVG, "libellé de l'axe y")
check([int(t) for t in SVG if re.fullmatch(r"\d{1,3}", t)] == [0, 100, 200, 300, 400], "graduations y dessinées (SVG) : 0…400 (pas de 500)")
check([t for t in SVG if re.fullmatch(r"\d{4}", t)] == ["1990", "1995", "2000", "2005", "2010", "2015", "2022"], "années dessinées sur l'axe x (SVG)")

# 2. valeurs = CSV ; repères = resultats_complements.json
for a in YEARS:
    check(B[a]["count"] == float(dia.loc[a, "diabetiques_18_plus_calc"]) and B[a]["low"] < B[a]["count"] < B[a]["high"], f"{a} : count = CSV, low < count < high")
    check(abs(B[a]["count"] - B[a]["prevalencePct"] / 100 * B[a]["population18Plus"]) < 1e-6, f"{a} : count = prévalence brute × population 18+")
check(all(B[b]["count"] > B[a]["count"] for a, b in zip(YEARS, YEARS[1:])), "nombre strictement croissant 1990 → 2022")
check([l["year"] for l in D["labels"]] == [1990, 2000, 2010, 2022], "repères étiquetés : 1990, 2000, 2010, 2022")
check([l["figureText"] for l in D["labels"]] == ["42 000", "67 000", "112 000", "248 000"], "repères : 42 000 / 67 000 / 112 000 / 248 000 (lus sur la figure)")
check([l["text"] for l in D["labels"]] == ["42 000", "67 000", "112 000", "248 000"], "repères : version typographique (U+202F)")
check(all(t in SVG for t in ["42 000", "67 000", "112 000", "248 000"]), "les 4 repères sont dessinés dans le SVG de la figure")
check([round(th(y)) * 1000 for y in (1990, 2000, 2010, 2022)] == [DI["nb_1990"], DI["nb_2000"], DI["nb_2010"], DI["nb_2022"]] == [42000, 67000, 112000, 248000],
      "arrondi au millier des barres = resultats_complements.json (42 000 / 67 000 / 112 000 / 248 000)")
check([round(B[y]["count"]) for y in (1990, 2000, 2010, 2022)] == [41547, 66756, 112306, 248328], "valeurs exactes : 41 547 / 66 756 / 112 306 / 248 328")
check(D["labels"][3]["bold"] and D["labels"][3]["color"] == "#B9782D" and D["labels"][3]["fontPt"] == 11 and not any(l["bold"] for l in D["labels"][:3]), "repère 2022 en orange gras 11 pt, les autres en gris")

# 3. annotation « × 6 en 32 ans » et décomposition ×2,6 × ×2,3
A = D["annotation"]
check(A["headline"]["figureText"] == "× 6 en 32 ans" and A["headline"]["figureText"] in SVG, "annotation « × 6 en 32 ans »")
check(2022 - 1990 == A["headline"]["years"] == 32, "32 ans")
check(round(D["facts"]["factorCountExact"], 1) == 6.0 == D["facts"]["factorCount"] == A["headline"]["factor"], f"×6 = 248 328 / 41 547 = {D['facts']['factorCountExact']:.3f}")
check(A["detail"]["figureLines"] == ["population adulte × 2,6   ×   prévalence brute × 2,3", "(4,4 % → 10,1 % des 18 ans et plus)"], "annotation : 2 lignes exactes")
check(all(l in SVG for l in A["detail"]["figureLines"]), "annotation détaillée présente telle quelle dans le SVG")
check(round(D["facts"]["factorPopulationExact"], 1) == 2.6 and round(D["facts"]["factorPrevalenceExact"], 1) == 2.3, "×2,6 (population) et ×2,3 (prévalence) recalculés depuis le CSV")
check(round(B[1990]["prevalencePct"], 1) == 4.4 == DI["prevalence_brute_1990"] and round(B[2022]["prevalencePct"], 1) == 10.1 == DI["prevalence_brute_2022"], "prévalence brute 4,4 % → 10,1 %")
check(abs(D["facts"]["factorPopulationExact"] * D["facts"]["factorPrevalenceExact"] - D["facts"]["factorCountExact"]) < 1e-9, "×6 = ×2,6 × ×2,3 (identité exacte : nombre = prévalence × population)")
check(round(2.6 * 2.3, 1) == 6.0, "2,6 × 2,3 = 5,98 ≈ 6")
check((A["headline"]["x"], A["headline"]["y"], A["headline"]["fontPt"], A["headline"]["bold"], A["headline"]["color"]) == (1990.6, 420, 15, True, "#B9782D"), "« × 6 en 32 ans » : (1990,6 ; 420), 15 pt, gras, orange")
check((A["detail"]["x"], A["detail"]["y"], A["detail"]["fontPt"], A["detail"]["color"], A["detail"]["anchorV"], A["detail"]["lineSpacing"]) == (1990.6, 385, 10.5, "#5E5B52", "top", 1.4),
      "détail : (1990,6 ; 385), 10,5 pt, gris, ancré en haut, interligne 1,4")

# 4. titre Canva + slide
check(D["meta"]["title"] == "Environ 248 000 adultes vivent avec le diabète, 6 fois plus qu'en 1990", "titre Canva exact (slide22.xml)")
check(D["meta"]["title"] == f"Environ {nb_fig(DI['nb_2022'] / 1000)} 000 adultes vivent avec le diabète, {nb_fig(DI['x_nb_1990_2022'])} fois plus qu'en 1990",
      "titre Canva = titre reconstruit depuis les chiffres (resultats_complements.json)")
check("adultes vivent avec le diabète" in (SRC / "05_presentation.py").read_text(encoding="utf-8"), "titre d'origine trouvé dans src/05_presentation.py")
check(D["meta"]["titleTypo"] == "Environ 248 000 adultes vivent avec le diabète, 6 fois plus qu'en 1990", "variante typographique du titre")
check(D["meta"]["canvaChartBox"] == {"x": 313.05, "y": 227.64, "w": 1373.67, "h": 744.36},
      f"boîte de l'image sur la slide Canva (EMU 2981805, 2168283, 13084230, 7090017 ÷ 9525) : {D['meta']['canvaChartBox']}")
check(abs(D["meta"]["canvaChartBox"]["w"] / D["meta"]["canvaChartBox"]["h"] - 1848 / 1001) < 0.002, "rapport largeur/hauteur de l'image Canva = celui de la figure (1848×1001)")

# 5. zone d'incertitude : NON dessinée dans la figure actuelle (écart avec le sous-titre / script oral d'origine)
check("fill_between" not in SEG and "axvspan" not in SEG, "g_diabete ne dessine PAS de zone d'incertitude (sinon : relire la spécification !)")
check(not D["meta"]["uncertainty"]["drawn"] and "zone orange" not in " ".join(SVG), "aucun texte « zone orange » dans la figure actuelle")
check(round(B[2022]["low"], -3) == DI["nb_2022_bas"] == 102000 and round(B[2022]["high"], -3) == DI["nb_2022_haut"] == 471000, "intervalle OMS 2022 : 102 000 – 471 000 (non dessiné)")

# 6. encadré d'origine (absent de Canva)
P_ = D["panelOriginal"]
check(P_["inCanva"] is False and P_["kpi"] == "≈ 248 000" and P_["kpiLabel"] == "adultes diabétiques en 2022 (OMS : 102 000 à 471 000)", "encadré : KPI ≈ 248 000 (OMS : 102 000 à 471 000)")
check(P_["points"][0]["text"] == "population adulte × 2,6, prévalence × 2,3 : la hausse vient pour moitié de la démographie, pour moitié du risque.", "encadré : Deux moteurs")
check(P_["points"][1]["text"] == "≈ 156 000 des 182 000 diabétiques de 30 ans et plus (14 % traités).", "encadré : Sans traitement")
check(P_["points"][2]["text"] == "≈ 11 300 malades de plus par an depuis 2010.", "encadré : Rythme (≈ 11 300)")
check(round((B[2022]["count"] - B[2010]["count"]) / 12, -2) == 11300 == DI["hausse_annuelle_moy_2010_2022"], "≈ 11 300 malades de plus par an (2010–2022)")
check(round(100 * math.log(D["facts"]["factorPrevalenceExact"]) / math.log(D["facts"]["factorCountExact"])) == 46 == DI["part_hausse_prevalence_pct"],
      "part de la hausse due à la prévalence : 46 % (décomposition logarithmique) ⇒ « pour moitié »")
check(round(float(dia.loc[2022, "diabetiques_30_plus_calc"]), -3) == 182000 and round(float(dia.loc[2022, "non_traites_30_plus_calc"]), -3) == 156000, "30 ans et plus : 182 000 dont 156 000 non traités")

# 7. géométrie : les 33 rectangles du SVG de la figure (années, largeurs, hauteurs, couleurs) = les données
bx0, bx1, by0, by1 = AX_BOX[1:]
x_of = lambda p: D["axis"]["x"]["min"] + (p - bx0) / (bx1 - bx0) * (D["axis"]["x"]["max"] - D["axis"]["x"]["min"])   # points → années
y_of = lambda p: D["axis"]["y"]["min"] + (by1 - p) / (by1 - by0) * (D["axis"]["y"]["max"] - D["axis"]["y"]["min"])   # points → milliers
bars_svg = sorted(SVG_RECTS, key=lambda r: r[1])
check(len(bars_svg) == 33, f"le SVG contient exactement 33 rectangles remplis (barres) : {len(bars_svg)}")
check([r[0] for r in bars_svg] == ["#afc49a"] * 32 + ["#b9782d"], "couleurs des barres dans le SVG : 32 sauge #AFC49A puis 2022 orange #B9782D")
check(all(abs(x_of((r[1] + r[2]) / 2) - a) < 1e-4 and abs(x_of(r[2]) - x_of(r[1]) - 0.72) < 1e-4 for r, a in zip(bars_svg, YEARS)),
      "SVG : chaque barre est centrée sur son année et large de 0,72 an")
check(all(abs(y_of(r[4])) < 1e-4 and abs(y_of(r[3]) - B[a]["count"] / 1e3) < 1e-3 for r, a in zip(bars_svg, YEARS)),
      "SVG : chaque barre part de 0 et monte à count ÷ 1 000 (écart < 1 personne, 33/33)")
check([W_PNG, H_PNG] == D["meta"]["figure"]["sizePx"] == [1848, 1001], "taille du PNG rejoué = 1 848 × 1 001 px")
check(PNG_NEUF == (FIG / "f19_diabete_nombre.png").read_bytes(), "le PNG du dépôt est IDENTIQUE à celui que produit le code actuel de g_diabete (figure à jour)")
check(PLOT_BOX == {"x0": 411.7, "x1": 1663.9, "yTop": 234.5, "yBottom": 927.0} and abs(D["meta"]["ptToScenePx"] - 2.2713) < 1e-4,
      f"boîte du tracé sur la slide (relue sur le PNG) : {PLOT_BOX} (1 pt = {D['meta']['ptToScenePx']} px)")

# 8. recalcul INDÉPENDANT depuis les sources brutes (sans passer par data_prep/) : prévalence brute OMS × population ONU 18 ans et plus
who = json.load(open(RACINE / "data_brut" / "oms_NCD_DIABETES_PREVALENCE_CRUDE.json", encoding="utf-8"))["value"]
prev_who = {r["TimeDim"]: r for r in who if r["SpatialDim"] == "MRT" and r["Dim1"] == "SEX_BTSX" and r["Dim2"] == "AGEGROUP_YEARS18-PLUS"}
wpp = pd.read_csv(RACINE / "data_brut" / "wpp2024_population_age5_MRT.csv")
wpp = wpp[wpp.Variant == "Medium"]


def adultes_18_plus(annee):
    """Population de 18 ans et plus (personnes) : groupes de 20 ans et plus + 2/5 du groupe 15–19 ans (WPP : milliers)."""
    s = wpp[wpp.Time == annee]
    return (s[s.AgeGrpStart >= 20].PopTotal.sum() + 0.4 * s[s.AgeGrp == "15-19"].PopTotal.sum()) * 1000


check(sorted(prev_who) == YEARS, "OMS (brut) : prévalence brute 18 ans et plus, Mauritanie, les deux sexes, 1990–2022 sans trou")
check(all(abs(prev_who[a]["NumericValue"] / 100 * adultes_18_plus(a) - B[a]["count"]) < 1e-6 for a in YEARS),
      "recalcul brut OMS × ONU WPP = count de la figure pour les 33 années (écart < 1e-6 personne)")
check(all(abs(prev_who[a]["Low"] / 100 * adultes_18_plus(a) - B[a]["low"]) < 1e-6 and abs(prev_who[a]["High"] / 100 * adultes_18_plus(a) - B[a]["high"]) < 1e-6 for a in YEARS),
      "recalcul brut : bornes d'incertitude OMS (low / high) identiques pour les 33 années")
check(round(adultes_18_plus(2022) / adultes_18_plus(1990), 1) == 2.6 and round(prev_who[2022]["NumericValue"] / prev_who[1990]["NumericValue"], 1) == 2.3,
      "recalcul brut : population adulte × 2,6 et prévalence brute × 2,3")

print(f"{n_ok} assertions OK pour {ID}")
