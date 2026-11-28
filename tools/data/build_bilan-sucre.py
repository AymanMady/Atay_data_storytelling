#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Construit presentation_web/data/bilan-sucre.js  (slide « extra » de la version d'origine, slide 8 :
« Plus de la moitié du sucre importé n'apparaît pas dans l'alimentation »).

Reproduit EXACTEMENT la figure d'origine f07_bilan_sucre (fonction g_bilan de src/04_graphiques.py) :
barres empilées 2010–2023, alimentation humaine (vert olive) + autres usages (orange), annotations 228 kt / 55 % et 188 kt / 45 %.
Sources : data_prep/bilans_alimentaires_fao.csv (produit = sucre ; colonnes annee, alimentation_kt, autres_usages_kt,
disponibilite_interieure_kt, importations_kt, variation_stocks_kt, part_autres_usages_pct_calc, flag_alimentation),
data_prep/resultats.json (bilan_fao_2023), textes de src/05_presentation.py (slide 8).

Le script se termine par des ASSERTIONS qui recoupent les chiffres avec resultats.json, le titre et les annotations de la slide, la
géométrie VECTORIELLE de la figure (28 rectangles lus dans figures/f07_bilan_sucre.svg, sans analyse de pixels), un recalcul INDÉPENDANT
depuis le fichier FAOSTAT brut (data_brut/fao_fbs_tous_pays.zip) et le rechargement de data/bilan-sucre.js avec node (module vm).

Lancement (depuis n'importe où) :
  /home/mady/Documents/cours/datastory-telling/project/.venv/bin/python \
      /home/mady/Documents/cours/datastory-telling/project/atay-datastory/presentation_web/tools/data/build_bilan-sucre.py
"""
import csv
import datetime
import importlib.util
import io
import json
import math
import re
import shutil
import subprocess
import zipfile
from pathlib import Path

import pandas as pd
from lxml import etree

ID = "bilan-sucre"
RACINE = Path(__file__).resolve().parents[3]          # .../atay-datastory
PREP = RACINE / "data_prep"
SRC = RACINE / "src"
OUT = RACINE / "presentation_web" / "data" / f"{ID}.js"
FIG = RACINE / "figures"


# ---------------------------------------------------------------------------
# Utilitaires
# ---------------------------------------------------------------------------
def nb(x, d=0):
    """Nombre au format français, comme nb() de la figure (formatage Python)."""
    return f"{x:,.{d}f}".replace(",", " ").replace(".", ",")


def clean(v):
    if isinstance(v, dict):
        return {k: clean(x) for k, x in v.items()}
    if isinstance(v, (list, tuple)):
        return [clean(x) for x in v]
    if hasattr(v, "item") and not isinstance(v, (str, bytes)):
        v = v.item()
    if isinstance(v, float) and math.isnan(v):
        return None
    return v


def dumps(v, level=0, width=210):
    """JSON lisible : objets/tableaux de scalaires courts sur une ligne, le reste en retrait (JSON pur)."""
    pad = "  " * level
    sc = lambda x: json.dumps(x, ensure_ascii=False)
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


SVG_NS = {"s": "http://www.w3.org/2000/svg"}


def svg_rects(name):
    """Rectangles remplis (barres) du SVG de la figure et boîte des axes, en points, y vers le bas : [(fill, x0, x1, y0, y1)], boîte."""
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
    return rects, box


def geometrie_png(fonction):
    """Rejoue g_* de src/04_graphiques.py exactement comme sauver() (Agg, 220 dpi) mais en mémoire.
    Renvoie (largeur, hauteur, boîte des axes en px du PNG [x0, x1, y_haut, y_bas], octets du PNG obtenu).
    (La mise en page du SVG diffère de quelques px de celle du PNG : c'est celle du PNG qui compte pour caler une slide.)"""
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


def fao_brut_mauritanie_sucre():
    """Bilan du sucre de la Mauritanie (code article 2542 « Sugar (Raw Equivalent) ») relu dans le fichier FAOSTAT brut : {élément: {année: (valeur, flag)}}."""
    archive = RACINE / "data_brut" / "fao_fbs_tous_pays.zip"
    if not archive.exists():
        return None
    out = {}
    with zipfile.ZipFile(archive) as zf, zf.open(next(n for n in zf.namelist() if "Normalized" in n)) as f:
        lecteur = csv.reader(io.TextIOWrapper(f, encoding="latin-1"))
        tete = next(lecteur)
        i_zone, i_art, i_elt, i_an, i_val, i_flag = (tete.index(c) for c in ("Area", "Item Code", "Element", "Year", "Value", "Flag"))
        for r in lecteur:
            if r[i_zone] == "Mauritania" and r[i_art] == "2542":
                out.setdefault(r[i_elt], {})[int(r[i_an])] = (float(r[i_val]) if r[i_val] else None, r[i_flag])
    return out


# ---------------------------------------------------------------------------
# Lecture des sources
# ---------------------------------------------------------------------------
src04 = (SRC / "04_graphiques.py").read_text(encoding="utf-8")
src05 = (SRC / "05_presentation.py").read_text(encoding="utf-8")
b = pd.read_csv(PREP / "bilans_alimentaires_fao.csv")
b = b[b.produit == "sucre"].set_index("annee")                       # même filtre que g_bilan
R = json.load(open(PREP / "resultats.json", encoding="utf-8"))
BIL = R["bilan_fao_2023"]
YEARS = list(range(2010, 2024))

TITLE = "Plus de la moitié du sucre importé n'apparaît pas dans l'alimentation"
SUBTITLE = "Disponibilité intérieure de sucre = importations − exportations ± stocks (production nulle), milliers de tonnes, 2010–2023"
SOURCE = ("FAOSTAT, bilans alimentaires 2010–2023 (sucre, équivalent brut) ; valeurs 2023 imputées par la FAO (flag I). "
          "Parts calculées par l'auteur.")
YLABEL = "milliers de tonnes (équivalent sucre brut)"
LEG_OTHER = "autres usages non alimentaires"
LEG_NOTE = "(écart importations − alimentation, non expliqué)"       # « − » = U+2212, comme dans la figure
LEG_FOOD = "alimentation humaine (disponibilité alimentaire)"

# Garde-fous : textes et géométrie de la figure retrouvés tels quels dans le code d'origine
for frag in [f'ax.text(2010.6, 470, "{LEG_OTHER}"', f'ax.text(2010.6, 435, "{LEG_NOTE}"', f'ax.text(2010.6, 395, "{LEG_FOOD}"',
             f'ax.set_ylabel("{YLABEL}")', "ax.set_xlim(2009.4, 2024.4)", "ax.set_ylim(0, 540)",
             "ax.text(a + 0.45, b.alimentation_kt[a] / 2", "ax.text(a + 0.45, b.alimentation_kt[a] + b.autres_usages_kt[a] / 2",
             "ax.bar(b.index, b.alimentation_kt, color=VO, width=0.7", "bottom=b.alimentation_kt, color=OR, width=0.7",
             'str(x) if x in (2010, 2023) else str(x)[-2:] for x in range(2010, 2024)']:
    assert frag in src04, f"fragment introuvable dans src/04_graphiques.py (la figure a changé ?) : {frag}"
for s in (TITLE, SUBTITLE, "valeurs 2023 imputées par la FAO (flag I). Parts calculées par l'auteur."):
    assert s in src05, f"texte introuvable dans src/05_presentation.py : {s}"

# ---------------------------------------------------------------------------
# Construction des données
# ---------------------------------------------------------------------------
bars = []
for a in YEARS:
    r = b.loc[a]
    food, other = float(r.alimentation_kt), float(r.autres_usages_kt)
    bars.append({
        "year": a,
        "tickLabel": str(a) if a in (2010, 2023) else str(a)[-2:],          # « 2010 », « 11 », …, « 22 », « 2023 »
        "foodKt": food,                                                     # alimentation humaine (vert olive, bas de la pile)
        "otherKt": other,                                                   # autres usages (orange, haut de la pile)
        "stackKt": food + other,                                            # hauteur réelle de la barre dans la figure
        "supplyKt": float(r.disponibilite_interieure_kt),                   # disponibilité intérieure FAO (peut différer de ±1 kt : arrondis)
        "importsKt": float(r.importations_kt),                              # importations (info-bulle : « écart importations − alimentation »)
        "stockVarKt": float(r.variation_stocks_kt),                         # variation de stocks (> 0 = stocks en hausse ⇒ moins de disponibilité)
        "otherSharePct": float(r.part_autres_usages_pct_calc),              # part des autres usages (base : disponibilité FAO), brute
    })

a23 = b.loc[2023]
food23, other23 = float(a23.alimentation_kt), float(a23.autres_usages_kt)
pct_food23 = nb(BIL["sucre_part_alimentation_pct"])                          # « 45 »
pct_other23 = nb(BIL["sucre_part_autres_pct"])                               # « 55 »
W_PNG, H_PNG, AX_PNG, PNG_NEUF = geometrie_png("g_bilan")                    # mise en page du PNG d'origine (px du PNG, origine en haut à gauche)

data = {
    "meta": {
        "id": ID,
        "tier": "extra",
        "originalSlide": 8,
        "title": TITLE,
        "subtitleOriginal": SUBTITLE,
        "sourceOriginal": SOURCE,
        "unit": "milliers de tonnes (équivalent sucre brut)",
        "figure": {"file": "figures/f07_bilan_sucre", "generator": "src/04_graphiques.py::g_bilan", "sizePx": [W_PNG, H_PNG], "dpi": 220,
                   "axesPx": {"x0": round(AX_PNG[0], 2), "x1": round(AX_PNG[1], 2), "yTop": round(AX_PNG[2], 2), "yBottom": round(AX_PNG[3], 2)},
                   "note": "boîte des axes en px du PNG (origine en haut à gauche) : x(année) = x0 + (année − 2009,4) × (x1 − x0) / 15 ; y(kt) = yBottom − kt × (yBottom − yTop) / 540 ; "
                           "1 pt de la figure = 220 / 72 = 3,0556 px du PNG. Pas de slide Canva : ni image PPTX ni position sur la scène."},
        "years": [2010, 2023],
        "faoFlag": "I",
        "faoFlagMeaning": "valeur imputée par la FAO (toutes les années 2010–2023 de la série ont le flag I)",
        "definition": "Barre = alimentation humaine + autres usages = disponibilité intérieure FAO (≈ importations − exportations − variation de stocks, "
                      "production nulle). « Autres usages » est un poste d'équilibrage de la méthode FAO, pas une mesure.",
        "stackNote": "La hauteur de barre est alimentation + autres usages ; elle diffère de ±1 kt de la disponibilité FAO en 2012, 2016, 2018, 2019, 2020, 2021 (arrondis).",
        "exportsNote": "Exportations nulles ou non renseignées sur toute la période (champ non repris).",
        "generatedBy": "presentation_web/tools/data/build_bilan-sucre.py",
    },
    "axis": {
        "x": {"min": 2009.4, "max": 2024.4, "tickLabels": [x["tickLabel"] for x in bars], "barWidth": 0.7},
        "y": {"min": 0, "max": 540, "ticks": [0, 100, 200, 300, 400, 500], "label": YLABEL, "grid": True},
    },
    "bars": bars,
    "annotations": {
        "endLabels": [                                   # étiquettes de 2023, à DROITE de la barre (x = 2023 + 0,45), 2 lignes, gras
            {"key": "other", "role": "other", "x": 2023.45, "y": round(food23 + other23 / 2, 6), "align": "start", "valign": "middle",
             "lines": [f"{nb(other23)} kt", f"{pct_other23} %"]},
            {"key": "food", "role": "food", "x": 2023.45, "y": round(food23 / 2, 6), "align": "start", "valign": "middle",
             "lines": [f"{nb(food23)} kt", f"{pct_food23} %"]},
        ],
        "legend": [                                      # légende directe dans le graphique (pas de cadre) ; y = ligne de base du texte
            {"key": "other", "role": "other", "x": 2010.6, "y": 470, "text": LEG_OTHER, "weight": "bold"},
            {"key": "otherNote", "role": "other", "x": 2010.6, "y": 435, "text": LEG_NOTE, "weight": "normal"},
            {"key": "food", "role": "food", "x": 2010.6, "y": 395, "text": LEG_FOOD, "weight": "bold"},
        ],
    },
    "facts": {                                           # chiffres de l'encadré d'origine (slide 8)
        "year": 2023,
        "foodKt": BIL["sucre_alimentation_kt"], "otherKt": BIL["sucre_autres_usages_kt"], "supplyKt": BIL["sucre_dispo_kt"],
        "foodPct": BIL["sucre_part_alimentation_pct"], "otherPct": BIL["sucre_part_autres_pct"],
        "foodKgPerCapita": BIL["sucre_kg_hab"], "foodGramsPerDay": BIL["sucre_g_jour"],
        "otherKt2013": BIL["autres_usages_2013_kt"], "otherKt2022": BIL["autres_usages_2022_kt"],
        "otherSharePctAvg2019_2023": BIL["part_autres_moy_2019_2023_pct"],
        "foodCagr2010_2023Pct": BIL["alimentation_tcam_2010_2023_pct"],
        "yearsOtherAbove50": [int(a) for a in b.index[b.part_autres_usages_pct_calc > 50]],
    },
    "panelOriginal": {                                   # encadré « Ce qu'il faut retenir » de la version d'origine (slide 8)
        "inCanva": False,
        "heading": "Ce qu'il faut retenir",
        "kpi": f"{nb(BIL['sucre_part_autres_pct'])} %",
        "kpiLabel": "du sucre disponible classé en « autres usages » (2023)",
        "points": [
            {"lead": "Dans l'assiette :", "text": f"{nb(BIL['sucre_alimentation_kt'])} kt, soit {nb(BIL['sucre_kg_hab'], 1)} kg/hab./an ≈ {nb(BIL['sucre_g_jour'])} g par jour."},
            {"lead": "L'écart :", "text": f"{nb(BIL['autres_usages_2013_kt'])} kt en 2013, {nb(BIL['sucre_autres_usages_kt'])} kt en 2023."},
            {"lead": "Hypothèses à vérifier :", "text": "réexportations informelles vers les voisins, usages industriels, stocks. "
                                                         "Les données ne permettent pas de trancher."},
        ],
    },
}
data = clean(data)

# ---------------------------------------------------------------------------
# Écriture de data/bilan-sucre.js
# ---------------------------------------------------------------------------
header = f"""/* ATAY — données du graphique « {ID} » (slide « extra » de la version d'origine, slide 8) — FICHIER GÉNÉRÉ, ne pas éditer à la main.
   Script générateur : presentation_web/tools/data/build_{ID}.py        Date : {datetime.date.today().isoformat()}
   Sources :
     data_prep/bilans_alimentaires_fao.csv   (produit = sucre) annee, alimentation_kt, autres_usages_kt, disponibilite_interieure_kt,
                                             importations_kt, variation_stocks_kt, part_autres_usages_pct_calc, flag_alimentation
     data_prep/resultats.json                bilan_fao_2023 (188 kt, 228 kt, 45 %, 55 %, 37,5 kg/hab., 103 g/jour, 25 kt en 2013)
     src/04_graphiques.py  g_bilan           annotations (positions des étiquettes et de la légende directe)
     src/05_presentation.py (slide 8)        titre, sous-titre, source, encadré d'origine
   Figure d'origine : figures/f07_bilan_sucre.png / .svg ; meta.figure.axesPx = boîte des axes du PNG (relue en rejouant g_bilan avec Agg à 220 dpi).
   Recalcul indépendant (assertions du script) : data_brut/fao_fbs_tous_pays.zip (FAOSTAT, bilans alimentaires, Mauritanie, sucre « équivalent brut »).
   Unités : milliers de tonnes (kt), équivalent sucre brut.
   Spécification complète : tools/reference/chart_specs/bilan-sucre.md */
"""
js = (header + "(window.ATAY = window.ATAY || {}).data = window.ATAY.data || {};  "
      f"window.ATAY.data['{ID}'] = {dumps(data)};\n")
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(js, encoding="utf-8")
print(f"écrit {OUT.relative_to(RACINE)} ({len(js)} octets)")

# ---------------------------------------------------------------------------
# ASSERTIONS : recoupements avec resultats.json, le titre et les annotations de la slide
# ---------------------------------------------------------------------------
n_ok = 0


def check(cond, msg):
    global n_ok
    assert cond, "ÉCHEC : " + msg
    n_ok += 1


bb = {x["year"]: x for x in data["bars"]}
check([x["year"] for x in data["bars"]] == YEARS and len(YEARS) == 14, "14 barres 2010–2023")
check(data["axis"]["x"]["tickLabels"] == ["2010", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20", "21", "22", "2023"], "graduations : 2010, 11 … 22, 2023")
check(all(x["foodKt"] + x["otherKt"] == x["stackKt"] for x in data["bars"]), "pile = alimentation + autres usages")
check(all(abs(x["stackKt"] - x["supplyKt"]) <= 1 for x in data["bars"]), "pile = disponibilité intérieure FAO à ±1 kt près")
check([a for a in YEARS if bb[a]["stackKt"] != bb[a]["supplyKt"]] == [2012, 2016, 2018, 2019, 2020, 2021], "années où la pile diffère de la disponibilité (±1 kt)")
check(all(abs(x["supplyKt"] - (x["importsKt"] - x["stockVarKt"])) <= 1 for x in data["bars"]), "disponibilité ≈ importations − variation de stocks (exportations nulles), ±1 kt")
check(b.exportations_kt.fillna(0).abs().sum() == 0, "exportations nulles ou vides sur toute la période")
check((b.flag_alimentation == "I").all() and BIL["flags"] == "I", "flag FAO « I » sur toute la série (la source de la slide ne cite que 2023)")
# 2023 : chiffres de la figure vs resultats.json
check(bb[2023]["foodKt"] == BIL["sucre_alimentation_kt"] == 188.0 and bb[2023]["otherKt"] == BIL["sucre_autres_usages_kt"] == 228.0, "2023 : 188 kt + 228 kt")
check(bb[2023]["stackKt"] == bb[2023]["supplyKt"] == bb[2023]["importsKt"] == BIL["sucre_dispo_kt"] == BIL["sucre_importations_kt"] == 416.0,
      "2023 : pile = disponibilité = importations = 416 kt")
check(round(100 * 188 / 416) == 45 == BIL["sucre_part_alimentation_pct"] and round(bb[2023]["otherSharePct"]) == 55 == BIL["sucre_part_autres_pct"], "2023 : 45 % / 55 %")
check(data["annotations"]["endLabels"][0]["lines"] == ["228 kt", "55 %"] and data["annotations"]["endLabels"][1]["lines"] == ["188 kt", "45 %"],
      "annotations lues sur la figure : « 228 kt / 55 % » et « 188 kt / 45 % »")
check(data["annotations"]["endLabels"][0]["y"] == 302.0 and data["annotations"]["endLabels"][1]["y"] == 94.0, "ancrages des annotations : y = 302 (188 + 228/2) et 94 (188/2)")
check(BIL["sucre_kg_hab"] == 37.5 and round(b.loc[2023, "alimentation_kg_hab_an"], 1) == 37.5 and BIL["sucre_g_jour"] == 103.0, "37,5 kg/hab./an ≈ 103 g par jour")
check(bb[2013]["otherKt"] == BIL["autres_usages_2013_kt"] == 25.0 and bb[2022]["otherKt"] == BIL["autres_usages_2022_kt"] == 295.0, "autres usages : 25 kt (2013), 295 kt (2022)")
check(max(x["stackKt"] for x in data["bars"]) == bb[2022]["stackKt"] == 496.0 and bb[2022]["foodKt"] == 201.0, "barre la plus haute : 2022 = 201 + 295 = 496 kt (< ymax 540)")
check(min(x["stackKt"] for x in data["bars"]) == bb[2013]["stackKt"] == 164.0, "barre la plus basse : 2013 = 164 kt")
check(max(x["stackKt"] for x in data["bars"]) < 540 and 470 < 540, "tout tient dans l'axe 0–540 (légende comprise)")
# titre : « plus de la moitié »
check(bb[2023]["otherSharePct"] > 50 and BIL["part_autres_moy_2019_2023_pct"] == 54.0 and round(b.loc[2019:2023, "part_autres_usages_pct_calc"].mean()) == 54,
      "« plus de la moitié » : 55 % en 2023, 54 % en moyenne 2019–2023")
check(data["facts"]["yearsOtherAbove50"] == [2019, 2020, 2022, 2023], "PIÈGE : la part dépasse 50 % seulement en 2019, 2020, 2022, 2023 (2021 : 44 % ; 2010–2018 : 15–37 %)")
check(round(b.part_autres_usages_pct_calc.min()) == 15 and round(b.part_autres_usages_pct_calc.max()) == 61, "part des autres usages : de 15 % (2013) à 61 % (2020)")
check(data["panelOriginal"]["kpi"] == "55 %", "KPI de l'encadré d'origine : 55 %")
check(data["panelOriginal"]["points"][0]["text"] == "188 kt, soit 37,5 kg/hab./an ≈ 103 g par jour.", "encadré : dans l'assiette")
check(data["panelOriginal"]["points"][1]["text"] == "25 kt en 2013, 228 kt en 2023.", "encadré : l'écart")
check(data["meta"]["title"] == TITLE and TITLE in src05, "titre identique à src/05_presentation.py")
check("−" in LEG_NOTE and "−" in LEG_NOTE, "légende : signe moins typographique U+2212 conservé")

# géométrie : les 28 rectangles du SVG (14 verts « alimentation » + 14 orange « autres usages ») = les données
rects, (_, bx0, bx1, by0, by1) = svg_rects("f07_bilan_sucre")
x_of = lambda p: data["axis"]["x"]["min"] + (p - bx0) / (bx1 - bx0) * (data["axis"]["x"]["max"] - data["axis"]["x"]["min"])     # points → années
y_of = lambda p: data["axis"]["y"]["min"] + (by1 - p) / (by1 - by0) * (data["axis"]["y"]["max"] - data["axis"]["y"]["min"])     # points → kt
verts = sorted([r for r in rects if r[0] == "#6e963d"], key=lambda r: r[1])
oranges = sorted([r for r in rects if r[0] == "#b9782d"], key=lambda r: r[1])
check(len(rects) == 28 and len(verts) == len(oranges) == 14, "le SVG contient 28 rectangles remplis : 14 verts #6E963D (alimentation) + 14 orange #B9782D (autres usages)")
check(all(abs(x_of((v[1] + v[2]) / 2) - a) < 1e-4 and abs(x_of(v[2]) - x_of(v[1]) - 0.7) < 1e-4 and abs(x_of((o[1] + o[2]) / 2) - a) < 1e-4
          for v, o, a in zip(verts, oranges, YEARS)), "SVG : chaque barre est centrée sur son année et large de 0,7 an")
check(all(abs(y_of(v[4])) < 1e-4 and abs(y_of(v[3]) - bb[a]["foodKt"]) < 1e-3 for v, a in zip(verts, YEARS)), "SVG : segment vert = de 0 à alimentation (14/14)")
check(all(abs(y_of(o[4]) - bb[a]["foodKt"]) < 1e-3 and abs(y_of(o[3]) - bb[a]["stackKt"]) < 1e-3 for o, a in zip(oranges, YEARS)),
      "SVG : segment orange = de alimentation à alimentation + autres usages (14/14) : le vert est en BAS, l'orange au-dessus")
check([W_PNG, H_PNG] == [1848, 1001] and PNG_NEUF == (FIG / "f07_bilan_sucre.png").read_bytes(), "le PNG du dépôt (1 848 × 1 001) est IDENTIQUE à celui que produit le code actuel de g_bilan (figure à jour)")
check(data["meta"]["figure"]["axesPx"] == {"x0": 132.72, "x1": 1838.83, "yTop": 9.17, "yBottom": 940.52}, f"boîte des axes du PNG : {data['meta']['figure']['axesPx']}")

# recalcul INDÉPENDANT depuis le fichier FAOSTAT brut (sans passer par data_prep/)
fao = fao_brut_mauritanie_sucre()
if fao is None:
    print("AVERTISSEMENT : data_brut/fao_fbs_tous_pays.zip absent, recalcul brut ignoré")
else:
    for element, cle in [("Food", "foodKt"), ("Other uses (non-food)", "otherKt"), ("Domestic supply quantity", "supplyKt"), ("Import quantity", "importsKt")]:
        check(all(fao[element][a][0] == bb[a][cle] for a in YEARS), f"recalcul brut FAOSTAT : « {element} » = {cle} pour les 14 années")
    check(all(fao["Stock Variation"][a][0] == bb[a]["stockVarKt"] for a in YEARS), "recalcul brut FAOSTAT : « Stock Variation » = stockVarKt (14 années)")
    check(all(fao["Residuals"][a][0] == 0 for a in YEARS), "FAOSTAT : poste « Residuals » nul toute la période (« autres usages » porte tout l'écart)")
    check({fao[e][a][1] for e in ("Food", "Other uses (non-food)", "Import quantity") for a in YEARS} == {"I"},
          "FAOSTAT : flag « I » (valeur imputée) sur toute la série 2010–2023 pour alimentation, autres usages et importations — pas seulement 2023")


# rechargement avec node (module vm), comme le fera index.html
def charger_avec_node():
    node = shutil.which("node")
    if not node:
        print("AVERTISSEMENT : node introuvable, vérification vm ignorée")
        return None
    code = ("const vm=require('vm'),fs=require('fs');const ctx={window:{}};vm.createContext(ctx);"
            f"vm.runInContext(fs.readFileSync({json.dumps(str(OUT))},'utf8'),ctx);"
            f"process.stdout.write(JSON.stringify(ctx.window.ATAY.data[{json.dumps(ID)}]));")
    return json.loads(subprocess.run([node, "-e", code], capture_output=True, text=True, check=True).stdout)


charge = charger_avec_node()
check(charge is None or charge == json.loads(json.dumps(data)), "data/bilan-sucre.js se charge dans node (vm) et redonne exactement les données calculées")

print(f"{n_ok} assertions OK pour {ID}")
