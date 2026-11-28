#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Construit presentation_web/data/the-cafe.js  (slide Canva 12, « Le monde boit du café, la Mauritanie du thé »).

Titre Canva : « Le monde boit du café, la Mauritanie du thé : 13 t de thé importées pour 1 t de café ».
Reproduit EXACTEMENT la figure d'origine f17_the_cafe (fonction g_the_cafe de src/04_graphiques.py), 2 panneaux :
  * à gauche  : tonnes de thé et de café importées par an, 2015–2025, barres appariées, rapports « ×N » en orange ;
                data_prep/the_cafe_annuel.csv (the_t, cafe_t = café en grains HS 0901 + soluble HS 210111-210112) ;
  * à droite  : disponibilité FAO 2023 par habitant, Mauritanie vs médiane mondiale (thé et café) ;
                data_prep/resultats_complements.json (the_cafe.fao_2023), recalculée depuis
                data_prep/comparaison_internationale_2023.csv (thé) et data_brut/fao_fbs_extrait_cafe.csv (café).
ATTENTION : sur le Canva 12, l'image (charts/canva_slide12_chart_image16.png) est RECADRÉE par la forme : seul le panneau de
GAUCHE est visible (fillRect r = −62 383 dans slide12.xml, soit 61,6 % de la largeur). Le panneau de droite est dans le PPTX
mais n'est pas affiché ; ce fichier fournit les deux panneaux (le second sert d'étape « bonus » à valider par l'auteur).

Le script se termine par des ASSERTIONS : resultats_complements.json, titre Canva (« 13 t de thé… »), étiquettes lues sur la figure
(×24 ×20 … ; 3,3 / 0,40 / 0,41 / 2,8 ; « 8 × plus de thé » / « 7 × plus de café »), recadrage Canva, et contrôle des barres sur l'image.

Lancement (depuis n'importe où) :
  /home/mady/Documents/cours/datastory-telling/project/.venv/bin/python \
      /home/mady/Documents/cours/datastory-telling/project/atay-datastory/presentation_web/tools/data/build_the-cafe.py
"""
import datetime
import json
import math
import sys
from pathlib import Path

import pandas as pd
from lxml import etree

ID = "the-cafe"
RACINE = Path(__file__).resolve().parents[3]          # .../atay-datastory
PREP = RACINE / "data_prep"
SRC = RACINE / "src"
BRUT = RACINE / "data_brut"
WEB = RACINE / "presentation_web"
OUT = WEB / "data" / f"{ID}.js"
PPTX = WEB / "tools" / "reference" / "pptx_unzipped" / "ppt" / "slides"
CHARTS = WEB / "tools" / "reference" / "charts"

NNBSP, NBSP, MINUS = " ", " ", "−"      # milliers / avant t, %, × / signe moins typographique
ANS = list(range(2015, 2026))
PROVISOIRE = 2025
NS = {"a": "http://schemas.openxmlformats.org/drawingml/2006/main",
      "p": "http://schemas.openxmlformats.org/presentationml/2006/main",
      "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships"}


# ---------------------------------------------------------------------------
# Utilitaires
# ---------------------------------------------------------------------------
def nb(x, d=0):
    """Nombre au format français, même règle que nb() de src/04_graphiques.py (U+202F, virgule) + signe − typographique."""
    s = f"{abs(x):,.{d}f}".replace(",", NNBSP).replace(".", ",")
    return (MINUS if x < 0 else "") + s


def plat(s):
    """Espaces fines/insécables → espace ordinaire (pour comparer à un texte lu sur une image)."""
    return s.replace(NNBSP, " ").replace(NBSP, " ")


def r6(x):
    """Valeur brute des CSV arrondie à 6 décimales : supprime le bruit binaire, sans effet à l'affichage."""
    return None if x is None or (isinstance(x, float) and math.isnan(x)) else round(float(x), 6)


def clean(v):
    """numpy/NaN → types JSON purs."""
    if isinstance(v, dict):
        return {k: clean(x) for k, x in v.items()}
    if isinstance(v, (list, tuple)):
        return [clean(x) for x in v]
    if hasattr(v, "item") and not isinstance(v, (str, bytes)):
        v = v.item()
    if isinstance(v, float) and math.isnan(v):
        return None
    return v


def dumps(v, level=0, width=170):
    """JSON lisible (JSON pur) : objets/tableaux courts sur une ligne, le reste en retrait. U+202F et U+00A0 sont écrits en \\uXXXX."""
    pad = "  " * level

    def sc(x):
        return json.dumps(x, ensure_ascii=False).replace(NNBSP, "\\u202f").replace(NBSP, "\\u00a0")

    if isinstance(v, dict):
        if not v:
            return "{}"
        s = "{" + ", ".join(f"{sc(k)}: {dumps(x, level + 1, width)}" for k, x in v.items()) + "}"
        if "\n" not in s and len(s) + len(pad) <= width:
            return s
        inner = ",\n".join(f"{pad}  {sc(k)}: {dumps(x, level + 1, width)}" for k, x in v.items())
        return "{\n" + inner + "\n" + pad + "}"
    if isinstance(v, list):
        if not v:
            return "[]"
        s = "[" + ", ".join(dumps(x, level + 1, width) for x in v) + "]"
        if "\n" not in s and len(s) + len(pad) <= width:
            return s
        inner = ",\n".join(f"{pad}  {dumps(x, level + 1, width)}" for x in v)
        return "[\n" + inner + "\n" + pad + "]"
    return sc(v)


def titre_canva(n):
    """Titre d'une slide Canva = la zone de texte en Vidaloka (police des titres) de ppt/slides/slideN.xml, runs concaténés."""
    for sp in etree.parse(str(PPTX / f"slide{n}.xml")).getroot().iter("{%s}sp" % NS["p"]):
        runs = [r for r in sp.findall(".//a:r", NS) if r.find("a:rPr/a:latin", NS) is not None and r.find("a:rPr/a:latin", NS).get("typeface") == "Vidaloka"]
        if runs:
            return "".join(r.find("a:t", NS).text or "" for r in runs)
    raise KeyError(f"titre Vidaloka introuvable sur la slide {n}")


def image_canva(n, media):
    """Rectangle (px de scène 1920×1080) de la forme qui porte l'image `media` sur la slide Canva n, et part visible (recadrage)."""
    rels = {r.get("Id"): r.get("Target") for r in etree.parse(str(PPTX / "_rels" / f"slide{n}.xml.rels")).getroot()}
    for sp in etree.parse(str(PPTX / f"slide{n}.xml")).getroot().iter("{%s}sp" % NS["p"]):
        blip = sp.find(".//a:blipFill/a:blip", NS)
        if blip is None or not rels[blip.get("{%s}embed" % NS["r"])].endswith("/" + media):
            continue
        xf, fr = sp.find("./p:spPr/a:xfrm", NS), sp.find(".//a:blipFill/a:stretch/a:fillRect", NS)
        off, ext = xf.find("a:off", NS), xf.find("a:ext", NS)
        e = 9525.0
        rect = {"x": round(int(off.get("x")) / e), "y": round(int(off.get("y")) / e),
                "w": round(int(ext.get("cx")) / e), "h": round(int(ext.get("cy")) / e)}
        crop = {k: int(fr.get(k)) for k in "ltrb"}     # fillRect négatif = l'image dépasse de la forme (rognée), en 1/1000 de %
        vis_x = 1 / (1 + (-crop["r"] - crop["l"]) / 100000) if (crop["r"] < 0 or crop["l"] < 0) else 1.0
        vis_y = 1 / (1 + (-crop["b"] - crop["t"]) / 100000) if (crop["b"] < 0 or crop["t"] < 0) else 1.0
        return rect, round(vis_x, 4), round(vis_y, 4)
    raise KeyError(media)


# ---------------------------------------------------------------------------
# Lecture des sources
# ---------------------------------------------------------------------------
c = pd.read_csv(PREP / "commerce_annuel.csv")
the = c[c.produit == "the"].set_index("annee").loc[2015:2025]
tc = pd.read_csv(PREP / "the_cafe_annuel.csv", index_col=0).loc[2015:2025]
RC = json.load(open(PREP / "resultats_complements.json", encoding="utf-8"))
R_INT = json.load(open(PREP / "resultats.json", encoding="utf-8"))["international_2023"]   # rang et nombre de pays du thé (slide the-kg-hab)
TC = RC["the_cafe"]
FAO = TC["fao_2023"]
src04 = (SRC / "04_graphiques.py").read_text(encoding="utf-8")
src05 = (SRC / "05_presentation.py").read_text(encoding="utf-8")

# FAO 2023 : valeurs brutes recalculées exactement comme src/03b_complements.py (puis comparées à resultats_complements.json)
comp = pd.read_csv(PREP / "comparaison_internationale_2023.csv", index_col=0).the_kg_hab_an.dropna()
fbs = pd.read_csv(BRUT / "fao_fbs_extrait_cafe.csv")
cafe_fao = fbs[(fbs.Year == 2023) & (fbs.Element == "Food supply quantity (kg/capita/yr)") & (fbs["Area Code"] < 5000)].set_index("Area").Value
mrt_cafe_flag = fbs[(fbs.Year == 2023) & (fbs.Element == "Food supply quantity (kg/capita/yr)") & (fbs.Area == "Mauritania")].Flag.iloc[0]
the_mrt, the_med = float(comp["Mauritania"]), float(comp.median())
cafe_mrt, cafe_med = float(cafe_fao["Mauritania"]), float(cafe_fao.median())
rang_the = int(comp.rank(ascending=False, method="min")["Mauritania"])      # rang mondial du thé (méthode « min », comme src/02_preparer.py)

TITRE = titre_canva(12)                                       # texte Canva exact
RECT12, VX12, VY12 = image_canva(12, "image16.png")

# ---------------------------------------------------------------------------
# Construction des données
# ---------------------------------------------------------------------------
COULEURS = {"tea": "#086536", "coffee": "#5E5B52", "accent": "#B9782D", "text": "#5E5B52", "title": "#171717",
            "grid": "#DEDACB", "axis": "#A7A396", "white": "#FFFFFF"}   # couleurs de la figure f17 (celles de la charte ATAY)

imports = []
for a in ANS:
    ratio = float(tc.the_t[a] / tc.cafe_t[a])
    imports.append({"year": a, "teaT": r6(tc.the_t[a]), "cafeT": r6(tc.cafe_t[a]), "ratio": r6(ratio),
                    "ratioLabel": f"×{ratio:.0f}",               # étiquette orange de la figure (f"×{ratio:.0f}")
                    "teaLabel": f"{nb(tc.the_t[a])}{NBSP}t", "cafeLabel": f"{nb(tc.cafe_t[a])}{NBSP}t",    # tonnes arrondies, pour l'info-bulle
                    "ratioText": nb(ratio, 2),                    # rapport à 2 décimales, pour l'info-bulle (« 18,55 » ; l'étiquette dit ×19). 1 décimale donnerait
                                                                  # « 20,5 » à côté de ×20 (2016) et « 14,5 » à côté de ×14 (2018) : faux air d'arrondi incohérent
                    "cafeGrainsT": r6(tc.cafe_grains_t[a]), "cafeSolubleT": r6(tc.cafe_soluble_t[a]), "provisional": a == PROVISOIRE})

m_the, m_cafe = float(tc.the_t.loc[2023:2025].mean()), float(tc.cafe_t.loc[2023:2025].mean())
m_the0, m_cafe0 = float(tc.the_t.loc[2015:2017].mean()), float(tc.cafe_t.loc[2015:2017].mean())


def groupe(id_, label, lignes, the_v, cafe_v, nb_the, callout_lignes, kind, ratio, ratio_json):
    return {"id": id_, "label": label, "labelLines": lignes, "teaKg": r6(the_v), "coffeeKg": r6(cafe_v),
            "teaLabel": nb(the_v, 1 if the_v >= 1 else 2), "coffeeLabel": nb(cafe_v, 1 if cafe_v >= 1 else 2),
            "callout": {"lines": callout_lignes, "kind": kind, "ratio": r6(ratio), "ratioJson": ratio_json}}


F = FAO
groups = [
    groupe("mauritanie", "Mauritanie", ["Mauritanie"], the_mrt, cafe_mrt, None,
           [f"{nb(F['mrt_ratio_the_cafe'], 0)}{NBSP}× plus", "de thé"], "tea", the_mrt / cafe_mrt, F["mrt_ratio_the_cafe"]),
    groupe("mediane", "Médiane mondiale", ["Médiane", "mondiale"], the_med, cafe_med, None,
           [f"{nb(F['monde_ratio_cafe_the'], 0)}{NBSP}× plus", "de café"], "coffee", cafe_med / the_med, F["monde_ratio_cafe_the"]),
]

point = lambda x: nb(x, 1)  # noqa: E731
panel_original = {   # encadré « Ce qu'il faut retenir » de la version d'origine (src/05_presentation.py) : ABSENT du Canva
    "inCanva": False,
    "heading": "Ce qu'il faut retenir",
    "kpi": f"×{NBSP}{nb(TC['ratio_the_cafe_moy_2023_2025'])}",
    "kpiLabel": "tonnes de thé pour 1 tonne de café importée (moy. 2023–2025)",
    "points": [
        {"lead": "Miroir du monde :", "text": f"la médiane mondiale est de {nb(F['monde_cafe_mediane'], 2)} kg de café pour {nb(F['monde_the_mediane'], 2)} kg de thé ; "
                                              f"ici, {nb(F['mrt_the_kg_hab'], 1)} kg de thé pour {nb(F['mrt_cafe_kg_hab'], 1)} kg de café."},
        {"lead": "Le café progresse :", "text": f"+{nb(TC['cafe_hausse_triennale_pct'])} % de tonnes entre 2015–17 et 2023–25 (thé +{nb(TC['the_hausse_triennale_pct'])} %), "
                                                f"porté par le soluble ({nb(TC['soluble_part_cafe_2025_pct'])} % du café en 2025*)."},
        {"lead": "Mais :", "text": f"{nb(TC['cafe_musd_moy_2023_2025'], 1)} M USD de café par an contre {nb(TC['the_musd_moy_2023_2025'], 1)} M USD de thé."},
    ],
    "source": ("UN Comtrade, déclarations de la Mauritanie (HS 0902 thé ; 0901 café en grains ; 210111-210112 café soluble), consulté le 22/11/2026 ; "
               f"FAOSTAT FBS 2023 (café : {F['nb_pays_cafe']} pays, thé : {F['nb_pays_the']} pays ; estimations FAO). Calculs de l'auteur."),
    "subtitle": "À gauche : tonnes importées par an, 2015–2025 (2025* provisoire) ; à droite : kg disponibles par habitant en 2023, Mauritanie et médiane mondiale (FAO)",
}

data = {
    "meta": {
        "id": ID,
        "canva": 12,
        "title": TITRE,                                       # titre Canva, caractère pour caractère
        "steps": 1,                                           # recommandation : 0 = panneau gauche (= Canva 12) ; 1 = + panneau FAO (rogné sur le Canva, à valider)
        "states": [{"step": 0, "canva": 12, "panels": ["imports"]},
                   {"step": 1, "canva": None, "panels": ["imports", "fao"], "bonus": True,
                    "note": "le panneau FAO est dans l'image du PPTX mais RECADRÉ hors de la slide Canva 12 : étape bonus, décision de l'auteur"}],
        "provisionalYear": PROVISOIRE,
        "provisionalNote": "2025* provisoire (publication récente, révisable)",
        "series": {
            "tea": {"name": "thé", "hs": "0902", "color": "tea"},
            "coffee": {"name": "café", "hs": "0901 + 210111 + 210112", "color": "coffee",
                       "note": "café tous types confondus : grains (SH 0901) + soluble (SH 210111-210112)"},
        },
        "source": panel_original["source"],
        "colors": COULEURS,
        "colorNotes": {"recommendation": "couleurs = celles de la figure f17 et de la charte ATAY (vert #086536, gris café #5E5B52, orange #B9782D)"},
        "canvaImage": {"canva": 12, "file": "tools/reference/charts/canva_slide12_chart_image16.png", **RECT12, "visibleX": VX12, "visibleY": VY12,
                       "rightPanelVisible": False,
                       "note": "l'image fait 1664×901 px, affichée à l'échelle 0,8257 (hauteur 744 px) ; seule la partie gauche (61,6 % de la largeur) est visible : "
                               "le panneau FAO commence à x = 1133 px de l'image, au-delà de la zone visible (1024 px)"},
        "style": {"scaleImageToScene": 0.8257, "pairBarWidthPx": 26, "fontPxCanva": {"tick": 26, "title": 27, "legend": 25, "ratio": 22, "note": 22, "value": 24},
                  "fontPxWebMin": {"tick": 24, "annotation": 24, "strongLabel": 26}},
        "generatedBy": f"presentation_web/tools/data/build_{ID}.py",
    },
    "years": ANS,
    "imports": imports,
    "panels": {
        "left": {
            "title": "Importations, 2015–2025",
            "yLabel": "milliers de tonnes importées",
            "axis": {"y": {"min": 0, "max": 26, "ticks": [0, 5, 10, 15, 20, 25], "tickLabels": ["0", "5", "10", "15", "20", "25"], "divisor": 1000, "grid": True},
                     "x": {"min": 2014.4, "max": 2025.6,
                           "tickLabels": {str(a): ((f"{a}*" if a == PROVISOIRE else str(a)) if (a - 2015) % 2 == 0 or a == PROVISOIRE else "") for a in ANS},
                           "tickLabelsAll": {str(a): (f"{a}*" if a == PROVISOIRE else str(a)) for a in ANS}}},
            "legend": [{"label": "thé", "color": "tea"}, {"label": "café", "color": "coffee"}],
            "note": "en orange : tonnes de thé pour 1 tonne de café",
        },
        "right": {
            "title": "Disponibilité (FAO), 2023",
            "yLabel": "kg par habitant et par an (2023)",
            "axis": {"y": {"min": 0, "max": 4.5, "ticks": [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5],
                           "tickLabels": [nb(v, 1) for v in (0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5)], "grid": True}},
            "groups": groups,
            "year": 2023,
            "countries": {"tea": F["nb_pays_the"], "coffee": F["nb_pays_cafe"]},
            "coffeeFlagMauritania": mrt_cafe_flag,
            "coffeeRankMauritania": F["mrt_rang_cafe"],
            "teaRankMauritania": rang_the,                        # 17e sur 175 (même chiffre que la slide the-kg-hab)
        },
    },
    "titleFacts": {   # d'où vient le « 13 » du titre
        "ratioMeans2023_2025": {"teaTMean": r6(m_the), "cafeTMean": r6(m_cafe), "ratio": r6(m_the / m_cafe), "label": nb(m_the / m_cafe),
                                "json": TC["ratio_the_cafe_moy_2023_2025"]},
        "ratioMeans2015_2017": {"teaTMean": r6(m_the0), "cafeTMean": r6(m_cafe0), "ratio": r6(m_the0 / m_cafe0), "label": nb(m_the0 / m_cafe0),
                                "json": TC["ratio_the_cafe_moy_2015_2017"]},
        "note": "le « 13 » du titre est le rapport des MOYENNES 2023–2025 (18 430 t ÷ 1 384 t = 13,3), pas une étiquette de barre ; "
                "les étiquettes ×19, ×11, ×12 de 2023, 2024, 2025 sont les rapports annuels.",
    },
    "crossCheckPerCapita2023": {   # les deux panneaux ne mesurent pas la même chose : ne pas les recouper (voir chart_specs/the-cafe.md §10, point 3)
        "comtradeImportsKgPerCapita": {"tea": r6(tc.the_kg_hab_calc[2023]), "coffee": r6(tc.cafe_kg_hab_calc[2023])},
        "faoFoodSupplyKgPerCapita": {"tea": r6(the_mrt), "coffee": r6(cafe_mrt)},
        "coffeeFaoOverComtrade": r6(cafe_mrt / float(tc.cafe_kg_hab_calc[2023])),
        "note": "panneau gauche = tonnes importées (Comtrade, café en tonnes brutes) ; panneau droit = disponibilité alimentaire estimée par la FAO (flag E pour le café) : "
                "le café FAO (0,40 kg par habitant) vaut ≈ 2,2 × le café importé par habitant d'après Comtrade (0,19 kg en 2023) ; pour le thé l'écart est faible (3,45 contre 3,3 kg).",
    },
    "panelOriginal": panel_original,
}
data = clean(data)

# ---------------------------------------------------------------------------
# Écriture de data/the-cafe.js
# ---------------------------------------------------------------------------
header = f"""/* ATAY — données du graphique « {ID} » (slide Canva 12) — FICHIER GÉNÉRÉ, ne pas éditer à la main.
   Script générateur : presentation_web/tools/data/build_{ID}.py        Date : {datetime.date.today().isoformat()}
   Sources :
     data_prep/the_cafe_annuel.csv                    annee, the_t, cafe_t, cafe_grains_t, cafe_soluble_t, ratio_the_sur_cafe_t_calc (UN Comtrade)
     data_prep/resultats_complements.json             the_cafe (ratios, fao_2023) ; recalculé depuis comparaison_internationale_2023.csv (thé)
                                                      et data_brut/fao_fbs_extrait_cafe.csv (café : « Food supply quantity (kg/capita/yr) », 2023)
     src/04_graphiques.py  g_the_cafe                 figure d'origine f17 ; src/05_presentation.py : encadré d'origine ; titre : ppt/slides/slide12.xml
   Unités : imports = tonnes par an ; panneau droit = kg par habitant et par an (FAOSTAT FBS 2023) ; ratio = tonnes de thé par tonne de café.
   Les chaînes `lines`/`label` sont les étiquettes EXACTES de la figure (U+202F milliers, U+2212 moins ; U+00A0 avant « × » : la figure a une espace
   ordinaire, rendue insécable ici pour éviter une coupure de ligne, rendu identique). */
"""
js = (header + "(window.ATAY = window.ATAY || {}).data = window.ATAY.data || {};  "
      f"window.ATAY.data['{ID}'] = {dumps(data)};\n")
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(js, encoding="utf-8")
print(f"écrit {OUT.relative_to(RACINE)} ({len(js)} octets)")

# ---------------------------------------------------------------------------
# ASSERTIONS : resultats_complements.json, titre, étiquettes de la figure, recadrage Canva, image
# ---------------------------------------------------------------------------
n_ok = 0


def check(cond, msg):
    global n_ok
    assert cond, "ÉCHEC : " + msg
    n_ok += 1
    if "-v" in sys.argv:                                           # -v : affiche chaque assertion vérifiée
        print("  ok :", msg)


g = {x["id"]: x for x in groups}
# titre : « 13 t de thé importées pour 1 t de café »
check(plat(TITRE) == "Le monde boit du café, la Mauritanie du thé : 13 t de thé importées pour 1 t de café", f"titre Canva : {TITRE!r}")
check(round(m_the / m_cafe) == TC["ratio_the_cafe_moy_2023_2025"] == 13 and data["titleFacts"]["ratioMeans2023_2025"]["label"] == "13",
      "« 13 t de thé pour 1 t de café » = 18 430 t ÷ 1 384 t = 13,3 (moyennes 2023–2025, resultats_complements.json)")
check(round(m_the) == TC["the_t_moy_2023_2025"] == 18430 and round(m_cafe) == TC["cafe_t_moy_2023_2025"] == 1384, "moyennes 2023–2025 : thé 18 430 t, café 1 384 t")
check(round(m_the0 / m_cafe0) == TC["ratio_the_cafe_moy_2015_2017"] == 21 and round(m_cafe0) == TC["cafe_t_moy_2015_2017"] == 706, "2015–2017 : ×21 (café 706 t)")
check("Le monde boit du café, la Mauritanie du thé : {nb(TC['ratio_the_cafe_moy_2023_2025'])} t de thé importées pour 1 t de café" in src05,
      "src/05_presentation.py : même formule de titre (le 13 vient de ratio_the_cafe_moy_2023_2025)")
# structure
check([i["year"] for i in imports] == ANS and all(i["teaT"] is not None and i["cafeT"] is not None for i in imports), "11 années 2015–2025 sans valeur manquante")
check(all(abs(tc.the_t[a] - the.quantite_t[a]) < 1e-6 for a in ANS), "tonnes de thé : the_cafe_annuel.csv = commerce_annuel.csv")
check(all(abs(tc.cafe_t[a] - tc.cafe_grains_t[a] - tc.cafe_soluble_t[a]) < 1e-6 for a in ANS), "café = grains + soluble (« tous types confondus »)")
check(all(abs(i["ratio"] - tc.ratio_the_sur_cafe_t_calc[i["year"]]) < 1e-5 for i in imports), "ratio = colonne ratio_the_sur_cafe_t_calc du CSV")
# étiquettes ×N lues sur la figure f17 / image16 : 2015 … 2025
check([i["ratioLabel"] for i in imports] == ["×24", "×20", "×20", "×14", "×18", "×15", "×12", "×22", "×19", "×11", "×12"],
      "étiquettes orange lues sur la figure : ×24 ×20 ×20 ×14 ×18 ×15 ×12 ×22 ×19 ×11 ×12")
check([round(i["teaT"]) for i in imports] == [11579, 16164, 17218, 17453, 18580, 15806, 18659, 17424, 17327, 18339, 19625]
      and [round(i["cafeT"]) for i in imports] == [486, 789, 844, 1205, 1014, 1037, 1618, 778, 934, 1609, 1608],
      "tonnes de thé et de café (arrondies) = Canva 10/11 (11 579…19 625 ; café 486 … 1 608)")
check(data["panels"]["left"]["axis"]["x"]["tickLabels"] == {"2015": "2015", "2016": "", "2017": "2017", "2018": "", "2019": "2019", "2020": "",
                                                           "2021": "2021", "2022": "", "2023": "2023", "2024": "", "2025": "2025*"},
      "graduations X de la figure : une année sur deux + « 2025* »")
# étiquettes prêtes à l'emploi (info-bulles) : tonnes arrondies et rapport à 1 décimale
check([plat(i["teaLabel"]) for i in imports] == ["11 579 t", "16 164 t", "17 218 t", "17 453 t", "18 580 t", "15 806 t", "18 659 t", "17 424 t", "17 327 t", "18 339 t", "19 625 t"]
      and [plat(i["cafeLabel"]) for i in imports] == ["486 t", "789 t", "844 t", "1 205 t", "1 014 t", "1 037 t", "1 618 t", "778 t", "934 t", "1 609 t", "1 608 t"],
      "imports[].teaLabel / cafeLabel : 11 579 t … 19 625 t ; 486 t … 1 608 t")
check([i["ratioText"] for i in imports] == ["23,85", "20,49", "20,41", "14,48", "18,33", "15,24", "11,53", "22,41", "18,55", "11,40", "12,20"]
      and all(int(float(i["ratioText"].replace(",", ".")) + 0.5) == int(i["ratioLabel"][1:]) for i in imports),
      "imports[].ratioText (2 décimales : 23,85 … 12,20) cohérent avec l'étiquette ×N (arrondi usuel : 18,55 → ×19)")
check(not any(abs(i["ratio"] % 1 - 0.5) < 1e-6 for i in imports),
      "aucun rapport annuel exactement sur un 0,5 : l'arrondi de Python (f\"{ratio:.0f}\") = l'arrondi usuel de JavaScript")
check("f\"×{ratio:.0f}\"" in src04 and "en orange : tonnes de thé pour 1 tonne de café" in src04 and 'ax.set_title("Importations, 2015–2025"' in src04,
      "textes du panneau gauche retrouvés dans src/04_graphiques.py")
# panneau droit : FAO 2023
check((the_mrt, cafe_mrt, the_med, cafe_med) == (3.3, 0.4, 0.41, 2.75), "FAO 2023 brut : Mauritanie thé 3,3 / café 0,4 ; médianes thé 0,41 / café 2,75")
check((round(the_mrt, 2), round(cafe_mrt, 2), round(the_med, 2), round(cafe_med, 2)) == (FAO["mrt_the_kg_hab"], FAO["mrt_cafe_kg_hab"], FAO["monde_the_mediane"], FAO["monde_cafe_mediane"]),
      "valeurs FAO recalculées = resultats_complements.json fao_2023")
check((len(comp), len(cafe_fao)) == (FAO["nb_pays_the"], FAO["nb_pays_cafe"]) == (175, 177) and int(cafe_fao.rank(ascending=False)["Mauritania"]) == FAO["mrt_rang_cafe"] == 147,
      "175 pays (thé), 177 pays (café), Mauritanie 147e en café")
check(mrt_cafe_flag == "E" and FAO["flag_cafe_mrt"].startswith("E"), "café Mauritanie : estimation FAO (flag E)")
check(data["panels"]["right"]["teaRankMauritania"] == rang_the == R_INT["the_rang"] == 17 and len(comp) == R_INT["the_nb_pays"] == 175
      and round(the_mrt / the_med) == round(R_INT["the_x_mediane"]) == 8,
      "thé Mauritanie : 17e sur 175 pays (resultats.json, même chiffre que la slide the-kg-hab) ; 3,3 ÷ 0,41 ≈ 8 fois la médiane")
cc = data["crossCheckPerCapita2023"]
check(round(cc["comtradeImportsKgPerCapita"]["tea"], 2) == 3.45 and round(cc["comtradeImportsKgPerCapita"]["coffee"], 2) == 0.19
      and round(cc["coffeeFaoOverComtrade"], 1) == 2.2,
      "recoupement par habitant 2023 : Comtrade thé 3,45 kg / café 0,19 kg ; FAO café 0,40 kg = 2,2 × Comtrade (les deux panneaux ne sont pas interchangeables)")
check([g[k]["teaLabel"] for k in g] == ["3,3", "0,41"] and [g[k]["coffeeLabel"] for k in g] == ["0,40", "2,8"],
      "étiquettes de barres lues sur la figure : 3,3 / 0,40 (Mauritanie) ; 0,41 / 2,8 (médiane) — 2,75 s'affiche « 2,8 »")
check([g[k]["callout"]["lines"] for k in g] == [["8 × plus", "de thé"], ["7 × plus", "de café"]],
      "bulles orange lues sur la figure : « 8 × plus de thé » (Mauritanie), « 7 × plus de café » (médiane)")
check(abs(g["mauritanie"]["callout"]["ratio"] - 8.25) < 1e-6 and g["mauritanie"]["callout"]["ratioJson"] == 8.2 and abs(g["mediane"]["callout"]["ratio"] - 6.707317) < 1e-6
      and g["mediane"]["callout"]["ratioJson"] == 6.7, "rapports FAO : 3,3 ÷ 0,4 = 8,25 (resultats_complements.json : 8,2, erreur flottante) ; 2,75 ÷ 0,41 = 6,7")
check(data["panels"]["right"]["axis"]["y"]["tickLabels"] == ["0,0", "0,5", "1,0", "1,5", "2,0", "2,5", "3,0", "3,5", "4,0", "4,5"],
      "graduations Y du panneau droit en français (la figure écrit « 0.0 », « 0.5 »…)")
check('"Disponibilité (FAO), 2023"' in src04 and "kg par habitant et par an (2023)" in src04 and '"Médiane\\nmondiale"' in src04 and "× plus\\nde thé" in src04,
      "textes du panneau droit retrouvés dans src/04_graphiques.py")
# encadré d'origine (absent du Canva)
check(panel_original["kpi"] == "× 13" and panel_original["points"][0]["text"] == "la médiane mondiale est de 2,75 kg de café pour 0,41 kg de thé ; ici, 3,3 kg de thé pour 0,4 kg de café.",
      "encadré d'origine : « × 13 » et « Miroir du monde » (2,75 kg / 0,41 kg ; 3,3 kg / 0,4 kg)")
check(panel_original["points"][1]["text"] == "+96 % de tonnes entre 2015–17 et 2023–25 (thé +23 %), porté par le soluble (76 % du café en 2025*)."
      and panel_original["points"][2]["text"] == "0,7 M USD de café par an contre 22,2 M USD de thé.", "encadré d'origine : +96 % / +23 % / 76 % ; 0,7 M USD / 22,2 M USD")
check(round(100 * (m_cafe / m_cafe0 - 1)) == TC["cafe_hausse_triennale_pct"] == 96 and round(100 * (m_the / m_the0 - 1)) == TC["the_hausse_triennale_pct"] == 23,
      "café +96 %, thé +23 % entre moyennes 2015–17 et 2023–25")
check(round(100 * tc.cafe_soluble_t[2025] / tc.cafe_t[2025]) == TC["soluble_part_cafe_2025_pct"] == 76, "soluble = 76 % du café en 2025")
# recadrage Canva (XML)
check((RECT12["x"], RECT12["y"], RECT12["w"], RECT12["h"]) == (548, 254, 846, 744) and VY12 == 1.0 and abs(VX12 - 0.6158) < 0.001,
      "Canva 12 : image en (548, 254), forme 846×744, recadrée à 61,6 % de la largeur → seul le panneau GAUCHE est visible")


# --- contrôle indépendant sur l'image Canva (image16 = figure f17 réduite) : hauteur des barres = valeurs de data/*.js
def controle_image():
    try:
        import numpy as np
        from PIL import Image
    except ImportError:
        print("PIL/numpy absents : contrôle de l'image Canva sauté")
        return

    im = Image.open(CHARTS / "canva_slide12_chart_image16.png").convert("RGBA")
    fond = Image.new("RGBA", im.size, (255, 255, 255, 255))
    fond.alpha_composite(im)
    a = np.array(fond.convert("RGB")).astype(int)
    h_img, w_img = a.shape[:2]
    gris = a.mean(axis=2)

    def groupes_de_lignes(mask_lignes):
        gs = []
        for y in np.where(mask_lignes)[0]:
            if gs and y - gs[-1][-1] <= 3:
                gs[-1].append(y)
            else:
                gs.append([y])
        return [float(np.mean(g_)) for g_ in gs]

    # repères : axe du bas (ligne la plus « grise foncée »), axe gauche, fin de l'axe du bas du panneau gauche
    y0 = int(((gris[:, 90:1030] > 140) & (gris[:, 90:1030] < 195)).sum(axis=1).argmax())
    x_left = int(((gris[60:900, :1060] > 140) & (gris[60:900, :1060] < 195)).sum(axis=0).argmax())
    x_right = x_left
    while gris[y0, x_right + 1] < 200:
        x_right += 1
    clair = (gris > 200) & (gris < 245)
    y25 = groupes_de_lignes(clair[:, 120:1000].sum(axis=1) > 500)[0]                 # ligne « 25 » du panneau gauche
    y45 = groupes_de_lignes(clair[:, 1140:1650].sum(axis=1) > 400)[0]                # ligne « 4,5 » du panneau droit
    assert 790 < y0 < 820 and 60 < y25 < 110 and 40 < y45 < 70, (y0, y25, y45)
    # repères de la spec (§6) en px de scène (image posée à (548, 254), échelle = hauteur de la forme / hauteur de l'image)
    k = RECT12["h"] / h_img
    sc = (RECT12["x"] + x_left * k, RECT12["y"] + y0 * k, RECT12["y"] + y25 * k, (x_right - x_left) * k / 11.2)
    check(all(abs(m - r) < 2.5 for m, r in zip(sc, (632.2, 920.1, 323.2, 67.27))),
          f"repères de la spec (§6) : axe Y x = {sc[0]:.1f}, ligne de base y = {sc[1]:.1f}, graduation 25 y = {sc[2]:.1f}, {sc[3]:.2f} px par année "
          f"(spec : 632,2 ; 920,1 ; 323,2 ; 67,27)")

    def haut_de_barre(x, couleur, tol):
        y = y0 - 4
        while np.abs(a[y - 1, x] - np.array(couleur)).max() < tol:
            y -= 1
        return y

    px_unit = (x_right - x_left) / 11.2
    vert, cafe_c = (8, 101, 54), (94, 91, 82)
    err = 0.0
    for an in ANS:
        for dec, couleur, tol, cle in [(-0.19, vert, 25, "teaT"), (0.19, cafe_c, 14, "cafeT")]:
            x = int(round(x_left + (an + dec - 2014.4) * px_unit))
            lu = (y0 - haut_de_barre(x, couleur, tol) + 0.5) / (y0 - y25) * 25          # milliers de tonnes
            ref = next(i[cle] for i in imports if i["year"] == an) / 1000
            err = max(err, abs(lu - ref))
    check(err < 0.12, f"image Canva 12 (panneau gauche) : 22 barres lues à ±{err:.3f} millier de t des valeurs de data/*.js (tolérance 0,12)")
    # panneau droit : 4 barres, repérées sur la ligne y0 − 4
    ligne = a[y0 - 4]
    barres = []
    for nom, couleur, tol in [("thé", vert, 25), ("café", cafe_c, 14)]:
        m = (np.abs(ligne - np.array(couleur)).max(axis=1) < tol)
        m[:1135] = False
        run = None
        for x in np.where(m)[0]:
            if run and x - run[1] <= 1:
                run[1] = x
            else:
                if run and run[1] - run[0] > 30:
                    barres.append((run[0], run[1], nom, couleur, tol))
                run = [x, x]
        if run and run[1] - run[0] > 30:
            barres.append((run[0], run[1], nom, couleur, tol))
    barres.sort()
    assert [b[2] for b in barres] == ["thé", "café", "thé", "café"], barres
    attendu = [the_mrt, cafe_mrt, the_med, cafe_med]
    err_r = 0.0
    for (x0, x1, nom, couleur, tol), ref in zip(barres, attendu):
        lu = (y0 - haut_de_barre((x0 + x1) // 2, couleur, tol) + 0.5) / (y0 - y45) * 4.5
        err_r = max(err_r, abs(lu - ref))
    check(err_r < 0.04, f"image Canva 12 (panneau droit, rogné à l'écran) : 4 barres lues à ±{err_r:.3f} kg de 3,3 / 0,4 / 0,41 / 2,75 (tolérance 0,04)")
    # recadrage : le panneau droit commence au-delà de la partie visible de l'image
    visible_px = RECT12["w"] / (RECT12["h"] / h_img)
    check(barres[0][0] > visible_px and x_right < visible_px, f"panneau droit (dès x = {barres[0][0]} px) hors de la zone visible ({visible_px:.0f} px) ; panneau gauche entièrement visible")


controle_image()
print(f"{n_ok} assertions OK pour {ID}")
