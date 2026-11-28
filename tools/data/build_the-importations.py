#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Construit presentation_web/data/the-importations.js  (slides Canva 10 et 11 : UNE slide web, 2 états).

Titre Canva : « Thé : un bond en 2016, puis une hausse lente jusqu'au record provisoire de 2025 ».
  état 0 = Canva 10 : courbe du thé 2015–2025* (étiquettes « 11 579 t minimum », « +40 % », « −15 % », « +18 % », « 19 625 t record* ») ;
  état 1 = Canva 11 : la même courbe + la courbe du CAFÉ (étiquettes « café : 486 t » et « 1 608 t »).

Reproduit EXACTEMENT les chiffres du graphique Canva (tools/reference/charts/canva_slide10_chart_image14.png et
canva_slide11_chart_image15.png) et de la figure d'origine fc1_courbe_importations_the (fonction _courbe_importations de
src/04_graphiques.py) :
  * thé  : data_prep/commerce_annuel.csv (produit == 'the' ; quantite_t, var_quantite_pct_calc, statut_annee) ;
  * café : data_prep/the_cafe_annuel.csv (cafe_t = café en grains HS 0901 + café soluble HS 210111-210112) ;
  * moyennes sur 3 ans (bandes de la figure d'origine, absentes du Canva) : recalculées, recoupées avec resultats.json ;
  * titre : lu dans ppt/slides/slide10.xml et slide11.xml ; position de l'image du graphique : même XML.

Le script se termine par des ASSERTIONS : recoupements avec resultats.json / resultats_complements.json, titre Canva,
étiquettes Canva et étiquettes de la figure d'origine (lues sur le PNG), et contrôle des points sur les images Canva.

Lancement (depuis n'importe où) :
  /home/mady/Documents/cours/datastory-telling/project/.venv/bin/python \
      /home/mady/Documents/cours/datastory-telling/project/atay-datastory/presentation_web/tools/data/build_the-importations.py
"""
import datetime
import json
import math
import sys
from pathlib import Path

import pandas as pd
from lxml import etree

ID = "the-importations"
RACINE = Path(__file__).resolve().parents[3]          # .../atay-datastory
PREP = RACINE / "data_prep"
SRC = RACINE / "src"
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


def t_label(x):
    return f"{nb(x)}{NBSP}t"                               # « 11 579 t »


def pct_label(x):
    return f"{'+' if x > 0 else MINUS}{nb(abs(x))}{NBSP}%"  # « +40 % », « −15 % »


def pct1_label(x):
    return f"{'+' if x > 0 else MINUS}{nb(abs(x), 1)}{NBSP}%"  # « +39,6 % », « −14,9 % » (info-bulle : 1 décimale)


def plat(s):
    """Espaces fines/insécables → espace ordinaire (pour comparer à un texte lu sur une image)."""
    return s.replace(NNBSP, " ").replace(NBSP, " ")


def r6(x):
    """Valeur brute des CSV arrondie à 6 décimales : supprime le bruit binaire (843.6179999999999 → 843.618), sans effet à l'affichage."""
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
    """Titre d'une slide Canva = la zone de texte en Vidaloka (police des titres) de ppt/slides/slideN.xml, runs concaténés.
    (Sur la slide 14, un « 02 » blanc en Work Sans Bold, reste du modèle, est plus grand que le titre : d'où le filtre sur la police.)"""
    for sp in etree.parse(str(PPTX / f"slide{n}.xml")).getroot().iter("{%s}sp" % NS["p"]):
        runs = [r for r in sp.findall(".//a:r", NS) if r.find("a:rPr/a:latin", NS) is not None and r.find("a:rPr/a:latin", NS).get("typeface") == "Vidaloka"]
        if runs:
            return "".join(r.find("a:t", NS).text or "" for r in runs)
    raise KeyError(f"titre Vidaloka introuvable sur la slide {n}")


def image_canva(n, media):
    """Rectangle (px de scène 1920×1080) de la forme qui porte l'image `media` sur la slide Canva n, et recadrage (fillRect)."""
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
        # fillRect négatif = l'image dépasse de la forme (donc est rognée) : r/b en 1/1000 de %
        crop = {k: int(fr.get(k)) for k in "ltrb"}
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
R = json.load(open(PREP / "resultats.json", encoding="utf-8"))
RC = json.load(open(PREP / "resultats_complements.json", encoding="utf-8"))
src04 = (SRC / "04_graphiques.py").read_text(encoding="utf-8")
q, var, cafe = the.quantite_t, the.var_quantite_pct_calc, tc.cafe_t
CT = R["croissance_volumes"]
VS = R["variations_annuelles_quantite"]["the"]                  # variations arrondies à 0,1 % (source des étiquettes du Canva, voir etiq_var)

TITRE = titre_canva(10)                                       # texte Canva exact (slides 10 et 11 identiques)
RECT10, VX10, VY10 = image_canva(10, "image14.png")
RECT11, VX11, VY11 = image_canva(11, "image15.png")

# ---------------------------------------------------------------------------
# Construction des données
# ---------------------------------------------------------------------------
COULEURS = {"tea": "#086536", "coffee": "#5E5B52", "accent": "#B9782D", "text": "#5E5B52", "grid": "#AFC49A", "white": "#FFFFFF"}


def ligne(texte, role, poids, couleur):
    return {"text": texte, "role": role, "weight": poids, "color": couleur}


# mark : « ring-provisional » = anneau creux (2025 du thé sur le Canva 10, segment 2024→2025 en pointillé) ; « dot » = disque plein
#   label    = tonnes arrondies, texte prêt pour l'info-bulle (« 16 164 t ») ; varLabel = variation à 1 décimale (« +39,6 % »), None en 2015
#              (la variation 2015/2014 sort de la période affichée : ne pas la montrer).
tea = [{"year": a, "tonnes": r6(q[a]), "label": t_label(q[a]), "varPct": r6(var[a]), "varLabel": None if a == 2015 else pct1_label(var[a]),
        "provisional": a == PROVISOIRE, "mark": "ring-provisional" if a == PROVISOIRE else "dot"} for a in ANS]
coffee = [{"year": a, "tonnes": r6(cafe[a]), "label": t_label(cafe[a]), "grainsT": r6(tc.cafe_grains_t[a]), "solubleT": r6(tc.cafe_soluble_t[a]),
           "provisional": a == PROVISOIRE, "mark": "dot"} for a in ANS]   # Canva 11 : le café reste un disque plein, trait continu

def etiq_var(a, placement):
    """Étiquette de variation du Canva : valeur À 0,1 % de resultats.json puis arrondie à l'entier (double arrondi du Canva).
    Pour le thé, ce double arrondi donne le même texte que l'arrondi exact (+40 %, −15 %, +18 %) ; `exactText` n'apparaît que s'il diffère."""
    ligne_v = ligne(pct_label(VS["serie"][str(a)]), "value", "bold", "tea")
    if pct_label(var[a]) != ligne_v["text"]:
        ligne_v["exactText"] = pct_label(var[a])
    return {"id": f"var-{a}", "series": "tea", "year": a, "step": 0, "kind": "variation", "placement": placement, "lines": [ligne_v]}


annotations = [   # étiquettes du graphique Canva (texte EXACT lu sur les images) ; placement = côté du marqueur
    {"id": "min", "series": "tea", "year": 2015, "step": 0, "kind": "extreme", "placement": "below",
     "lines": [ligne(t_label(q[2015]), "value", "bold", "tea"), ligne("minimum", "caption", "regular", "text")]},
    etiq_var(2016, "above"), etiq_var(2020, "below"), etiq_var(2021, "above"),
    {"id": "record", "series": "tea", "year": 2025, "step": 0, "kind": "extreme", "placement": "above",
     "lines": [ligne(t_label(q[2025]), "value", "bold", "accent"), ligne("record*", "caption", "regular", "text")]},
    {"id": "cafe-2015", "series": "coffee", "year": 2015, "step": 1, "kind": "value", "placement": "above",
     "lines": [ligne(f"café : {t_label(cafe[2015])}", "caption", "regular", "text")]},
    {"id": "cafe-2025", "series": "coffee", "year": 2025, "step": 1, "kind": "value", "placement": "above",
     "lines": [ligne(t_label(cafe[2025]), "caption", "regular", "text")]},
]

moyennes = []   # bandes « moyenne sur 3 ans » de la figure d'origine fc1 (ABSENTES du graphique Canva)
for a0, a1 in [(2015, 2017), (2023, 2025)]:
    m = float(q.loc[a0:a1].mean())
    moyennes.append({"from": a0, "to": a1, "tonnes": r6(m), "label": f"moyenne {a0}–{str(a1)[-2:]}", "valueLabel": nb(m / 1000, 1)})

hausses = var.loc[2016:].sort_values(ascending=False)
y_max_avant_prov = int(q.loc[:2024].idxmax())

data = {
    "meta": {
        "id": ID,
        "canva": [10, 11],
        "title": TITRE,                                       # titre Canva, caractère pour caractère
        "steps": 1,                                           # états supplémentaires : 0 = Canva 10 (thé), 1 = Canva 11 (thé + café)
        "states": [{"step": 0, "canva": 10, "series": ["tea"]}, {"step": 1, "canva": 11, "series": ["tea", "coffee"]}],
        "unit": "t",
        "unitLabel": "tonnes importées par an",
        "provisionalYear": PROVISOIRE,
        "provisionalNote": "2025* provisoire (publication récente, révisable)",
        "series": {
            "tea": {"name": "thé", "hs": "0902", "color": "tea",
                    "source": "UN Comtrade, importations déclarées par la Mauritanie (SH 0902), consulté le 16/11/2026"},
            "coffee": {"name": "café", "hs": "0901 + 210111 + 210112", "color": "coffee",
                       "note": "café tous types confondus : grains (SH 0901) + soluble (SH 210111-210112)",
                       "source": "UN Comtrade, importations déclarées par la Mauritanie (SH 0901, 210111-210112), consulté le 22/11/2026"},
        },
        "axis": {
            "y": {"min": 0, "max": 24000, "step": 4000, "ticks": list(range(0, 24001, 4000)),
                  "tickLabels": [nb(v) for v in range(0, 24001, 4000)], "grid": True, "title": None},
            "x": {"kind": "points centrés dans 11 bandes égales", "tickLabels": {str(a): (f"{a}*" if a == PROVISOIRE else str(a)) for a in ANS}},
        },
        "colors": COULEURS,
        "colorNotes": {"canvaGrayMeasured": "#6B6B63",   # gris réellement mesuré sur les images Canva (textes, graduations, courbe du café)
                       "recommendation": "utiliser les jetons ATAY ci-dessus (text et coffee = #5E5B52) : même gris, meilleur contraste"},
        "style": {   # px de scène 1920×1080, mesurés sur les images Canva (±1 px)
            "lineWidth": 6, "dotDiameter": 19, "ringDiameterTea2025": 26, "ringStroke": 3, "dash": [24, 15],
            "fontPx": {"tick": 24, "value": 27, "caption": 24},
            "labelOffsetPx": {"above1": -28, "below1": 25, "above2": [-54, -27], "below2": [25, 55]},
        },
        "canvaImage": [
            {"canva": 10, "file": "tools/reference/charts/canva_slide10_chart_image14.png", **RECT10, "visibleX": VX10, "visibleY": VY10},
            {"canva": 11, "file": "tools/reference/charts/canva_slide11_chart_image15.png", **RECT11, "visibleX": VX11, "visibleY": VY11,
             "note": "image rognée en bas (visibleY ≈ 0,91) : les années 2015…2025* n'apparaissent pas sur le Canva 11 ; à afficher quand même",
             "differencesFromCanva10": [   # écarts de mise en forme du Canva 11 : à NE PAS reproduire (voir chart_specs/the-importations.md §5)
                 "image basse résolution (851×351 px, agrandie ×1,95)",
                 "graduations à l'anglaise « 24,000 » (séparateur français attendu : « 24 000 »)",
                 "étiquettes du thé en gris normal (pas en vert gras) ; « 19 625 t » et « record* » en gris clair sur la feuille",
                 "thé 2025 : disque plein et trait continu (pas d'anneau orange ni de pointillé : le statut provisoire a disparu)",
                 "années 2015…2025* rognées ; grille x 362→1848 et y 332,0→901,5 (Canva 10 : x 354→1741, y 344,5→874,5)"]},
        ],
        "generatedBy": f"presentation_web/tools/data/build_{ID}.py",
    },
    "years": ANS,
    "tea": tea,
    "coffee": coffee,
    "annotations": annotations,
    "facts": {
        "min": {"year": int(q.idxmin()), "tonnes": r6(q.min())},
        "max": {"year": int(q.idxmax()), "tonnes": r6(q.max()), "provisional": True},
        "maxBeforeProvisional": {"year": y_max_avant_prov, "tonnes": r6(q[y_max_avant_prov])},
        "largestRise": {"year": int(hausses.index[0]), "pct": r6(hausses.iloc[0])},
        "largestFall": {"year": int(hausses.index[-1]), "pct": r6(hausses.iloc[-1])},
        "varPctNote": "varPct = variation annuelle des tonnes (var_quantite_pct_calc) ; pour 2015 elle est calculée par rapport à 2014 (hors période "
                      "affichée) et n'est pas montrée sur le Canva. Seules 2016, 2020 et 2021 sont étiquetées sur le Canva.",
    },
    "originalFigure": {   # figure fc1 d'origine (figures/fc1_courbe_importations_the.png) : éléments ABSENTS du Canva
        "inCanva": False,
        "title": f"Les importations de thé ont progressé de {nb(CT['the']['triennale_pct'])} % en dix ans, jusqu'à un record en 2025*",
        "subtitle": ["Thé (SH 0902), milliers de tonnes importées par an, 2015–2025 ; bandes vertes : moyennes sur 3 ans.",
                     f"Sur la même période, la population a augmenté de {nb(CT['population']['triennale_pct'])} % : par habitant, le niveau est stable."],
        "source": ["Source : UN Comtrade, importations déclarées par la Mauritanie, consulté le 16/11/2026.",
                   "* 2025 provisoire (pointillé). Calculs et graphique : B. Mady."],
        "yLabel": "milliers de tonnes importées",
        "pointLabelsKt": [nb(q[a] / 1000, 1) for a in ANS],
        "threeYearMeans": moyennes,
        "threeYearGrowthPct": CT["the"]["triennale_pct"],
        "extremeLabels": {"min": "minimum", "max": "maximum (provisoire)"},
    },
}
data = clean(data)

# ---------------------------------------------------------------------------
# Écriture de data/the-importations.js
# ---------------------------------------------------------------------------
header = f"""/* ATAY — données du graphique « {ID} » (slides Canva 10 et 11) — FICHIER GÉNÉRÉ, ne pas éditer à la main.
   Script générateur : presentation_web/tools/data/build_{ID}.py        Date : {datetime.date.today().isoformat()}
   Sources :
     data_prep/commerce_annuel.csv      produit == 'the' : annee, quantite_t, var_quantite_pct_calc, statut_annee (UN Comtrade, SH 0902)
     data_prep/the_cafe_annuel.csv      annee, cafe_t, cafe_grains_t, cafe_soluble_t (UN Comtrade, SH 0901 + 210111/210112)
     data_prep/resultats.json           croissance_volumes, descriptif_volumes_2015_2025, variations_annuelles_quantite (recoupements)
     src/04_graphiques.py               _courbe_importations / g_courbes_importations (figure d'origine fc1) ; titre : ppt/slides/slide10.xml
   Unités : tonnes importées par an (valeurs brutes, 6 décimales max) ; varPct en % ; 2025 provisoire.
   Les chaînes `text` sont les étiquettes EXACTES du Canva (U+202F milliers, U+00A0 avant t et %, U+2212 moins). */
"""
js = (header + "(window.ATAY = window.ATAY || {}).data = window.ATAY.data || {};  "
      f"window.ATAY.data['{ID}'] = {dumps(data)};\n")
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(js, encoding="utf-8")
print(f"écrit {OUT.relative_to(RACINE)} ({len(js)} octets)")

# ---------------------------------------------------------------------------
# ASSERTIONS : resultats*.json, titre et annotations de la slide, figure d'origine, images Canva
# ---------------------------------------------------------------------------
n_ok = 0


def check(cond, msg):
    global n_ok
    assert cond, "ÉCHEC : " + msg
    n_ok += 1
    if "-v" in sys.argv:                                           # -v : affiche chaque assertion vérifiée
        print("  ok :", msg)


by = {a["id"]: a for a in data["annotations"]}
txt = lambda id_, i=0: plat(by[id_]["lines"][i]["text"])       # noqa: E731

# titre
check(titre_canva(11) == TITRE, "les slides Canva 10 et 11 ont le même titre")
check(TITRE == "Thé : un bond en 2016, puis une hausse lente jusqu'au record provisoire de 2025", f"titre Canva : {TITRE!r}")
# structure
check([t["year"] for t in tea] == ANS and [t["year"] for t in coffee] == ANS and all(t["tonnes"] is not None for t in tea + coffee),
      "11 années 2015–2025 pour le thé et pour le café, sans valeur manquante")
check(all(the.statut_annee[a] == "définitif" for a in ANS[:-1]) and the.statut_annee[2025].startswith("provisoire"), "seule 2025 est provisoire")
check(all(abs(tc.the_t[a] - q[a]) < 1e-6 for a in ANS), "tonnes de thé : commerce_annuel.csv = the_cafe_annuel.csv")
check(all(abs(tc.cafe_t[a] - tc.cafe_grains_t[a] - tc.cafe_soluble_t[a]) < 1e-6 for a in ANS), "café = grains + soluble")
check([t["mark"] for t in tea] == ["dot"] * 10 + ["ring-provisional"] and all(t["mark"] == "dot" for t in coffee), "marqueurs : anneau creux pour le thé 2025 seulement (Canva 10)")
# extrêmes : minimum 2015, record provisoire 2025 (titre : « record provisoire de 2025 »)
D = R["descriptif_volumes_2015_2025"]["the"]
check(int(q.idxmin()) == D["annee_min"] == 2015 and round(q.min()) == D["quantite_min_t"] == 11579, "minimum : 11 579 t en 2015 (resultats.json)")
check(int(q.idxmax()) == D["annee_max"] == 2025 and round(q.max()) == D["quantite_max_t"] == 19625, "record : 19 625 t en 2025 (resultats.json)")
check(R["annee_reference"]["2025"]["the_t"] == 19625.0 and R["annee_reference"]["2024"]["the_t"] == 18339.0, "annee_reference 2024 / 2025")
check(data["facts"]["maxBeforeProvisional"] == {"year": 2021, "tonnes": 18659.337}, "avant 2025, le maximum était 2021 (18 659 t) : « record provisoire » justifié")
# variations
check(all(round(var[a], 1) == VS["serie"][str(a)] for a in ANS[1:]), "variations annuelles arrondies à 0,1 % = resultats.json (2016–2025)")
check(int(hausses.index[0]) == VS["annee_hausse_max"] == 2016 and int(hausses.index[-1]) == VS["annee_baisse_max"] == 2020,
      "plus forte hausse 2016 (+39,6 %), plus forte baisse 2020 (−14,9 %)")
check(list(hausses.index[:2]) == [2016, 2021], "les deux plus fortes hausses sont 2016 et 2021 (étiquetées +40 % et +18 %)")
check(all(pct_label(var[a]) == by[f"var-{a}"]["lines"][0]["text"] and "exactText" not in by[f"var-{a}"]["lines"][0] for a in (2016, 2020, 2021)),
      "étiquettes de variation : arrondi exact = arrondi du Canva (+40 %, −15 %, +18 %) : aucun écart de double arrondi pour le thé")
# étiquettes du Canva (texte lu sur canva_slide10_chart_image14.png / canva_slide11_chart_image15.png)
check(txt("min") == "11 579 t" and txt("min", 1) == "minimum", "étiquette Canva « 11 579 t / minimum » (2015)")
check(txt("var-2016") == "+40 %" and txt("var-2020") == "−15 %" and txt("var-2021") == "+18 %", "étiquettes Canva « +40 % », « −15 % », « +18 % »")
check(txt("record") == "19 625 t" and txt("record", 1) == "record*", "étiquette Canva « 19 625 t / record* » (2025)")
check(txt("cafe-2015") == "café : 486 t" and txt("cafe-2025") == "1 608 t", "étiquettes Canva 11 « café : 486 t » et « 1 608 t »")
check(by["cafe-2015"]["step"] == by["cafe-2025"]["step"] == 1 and all(by[k]["step"] == 0 for k in ("min", "var-2016", "var-2020", "var-2021", "record")),
      "étiquettes du thé à l'état 0, étiquettes du café à l'état 1")
# étiquettes prêtes à l'emploi (info-bulles) : tonnes arrondies et variation à 1 décimale
check([plat(t["label"]) for t in tea] == ["11 579 t", "16 164 t", "17 218 t", "17 453 t", "18 580 t", "15 806 t", "18 659 t", "17 424 t", "17 327 t", "18 339 t", "19 625 t"],
      "tea[].label : 11 579 t … 19 625 t (15 805,6285 → « 15 806 t »)")
check([plat(c["label"]) for c in coffee] == ["486 t", "789 t", "844 t", "1 205 t", "1 014 t", "1 037 t", "1 618 t", "778 t", "934 t", "1 609 t", "1 608 t"],
      "coffee[].label : 486 t … 1 608 t")
check([None if t["varLabel"] is None else plat(t["varLabel"]) for t in tea]
      == [None, "+39,6 %", "+6,5 %", "+1,4 %", "+6,5 %", "−14,9 %", "+18,1 %", "−6,6 %", "−0,6 %", "+5,8 %", "+7,0 %"],
      "tea[].varLabel : +39,6 % (2016) … +7,0 % (2025), aucune pour 2015 (variation vs 2014, hors période)")
check(tea[0]["label"] == by["min"]["lines"][0]["text"] and tea[-1]["label"] == by["record"]["lines"][0]["text"]
      and coffee[-1]["label"] == by["cafe-2025"]["lines"][0]["text"] and by["cafe-2015"]["lines"][0]["text"] == f"café : {coffee[0]['label']}",
      "tea[].label / coffee[].label cohérents avec les étiquettes exactes du Canva (11 579 t, 19 625 t, 486 t, 1 608 t)")
check(data["meta"]["axis"]["y"]["tickLabels"] == ["0", "4 000", "8 000", "12 000", "16 000", "20 000", "24 000"],
      "graduations de l'axe Y du Canva : 0, 4 000, … 24 000 (séparateur français)")
# café : recoupement resultats_complements.json
K = RC["the_cafe"]
check(round(float(cafe.loc[2023:2025].mean())) == K["cafe_t_moy_2023_2025"] == 1384 and round(float(q.loc[2023:2025].mean())) == K["the_t_moy_2023_2025"] == 18430,
      "moyennes 2023–2025 : café 1 384 t, thé 18 430 t (resultats_complements.json)")
check(round(float(cafe.loc[2015:2017].mean())) == K["cafe_t_moy_2015_2017"] == 706, "moyenne café 2015–2017 : 706 t")
# figure d'origine fc1 : moyennes, croissance, étiquettes de points (lues sur le PNG)
check(round(float(q.loc[2015:2017].mean())) == CT["the"]["moy_2015_2017_t"] == 14987 and round(float(q.loc[2023:2025].mean())) == CT["the"]["moy_2023_2025_t"] == 18430,
      "moyennes sur 3 ans 14 987 t et 18 430 t (resultats.json)")
check(round(100 * (moyennes[1]["tonnes"] / moyennes[0]["tonnes"] - 1), 1) == CT["the"]["triennale_pct"] == 23.0, "croissance entre moyennes : +23,0 %")
check([m["valueLabel"] for m in moyennes] == ["15,0", "18,4"], "étiquettes des bandes de la figure : « 15,0 » et « 18,4 »")
check(data["originalFigure"]["pointLabelsKt"] == ["11,6", "16,2", "17,2", "17,5", "18,6", "15,8", "18,7", "17,4", "17,3", "18,3", "19,6"],
      "étiquettes de la figure d'origine (kt) lues sur fc1 : 11,6 16,2 17,2 17,5 18,6 15,8 18,7 17,4 17,3 18,3 19,6")
check(data["originalFigure"]["title"] == "Les importations de thé ont progressé de 23 % en dix ans, jusqu'à un record en 2025*"
      and "la population a augmenté de 26 % : par habitant" in data["originalFigure"]["subtitle"][1],
      "titre et sous-titre de la figure d'origine (23 % ; population 26 %)")
check("ont progressé de {nb(ct['the']['triennale_pct'])} % en dix ans" in src04 and '"maximum" + (" (provisoire)" if hi == 2025 else "")' in src04,
      "textes de la figure (titre, « maximum (provisoire) ») retrouvés dans src/04_graphiques.py")
# géométrie Canva (XML)
check((RECT10["x"], RECT10["y"], RECT10["w"], RECT10["h"]) == (222, 307, 1548, 638) and VX10 == VY10 == 1.0, "Canva 10 : image du graphique en (222, 307) 1548×638, non rognée")
check((RECT11["x"], RECT11["y"], RECT11["w"], RECT11["h"]) == (222, 292, 1661, 624) and VX11 == 1.0 and abs(VY11 - 0.911) < 0.001,
      "Canva 11 : image du graphique en (222, 292) 1661×624, rognée en bas (années non visibles)")


# --- contrôle indépendant sur les images Canva : le centre de chaque marqueur est à la hauteur de la valeur de data/*.js
def controle_images():
    try:
        import numpy as np
        from PIL import Image
    except ImportError:
        print("PIL/numpy absents : contrôle des images Canva sauté")
        return 0

    def aplatir(chemin):
        im = Image.open(chemin).convert("RGBA")
        fond = Image.new("RGBA", im.size, (255, 255, 255, 255))
        fond.alpha_composite(im)
        return np.array(fond.convert("RGB")).astype(int)

    def reperes(a, n_grad):
        """Lignes de grille (sauge) → ordonnées des graduations (haut → bas) et étendue horizontale de la grille."""
        sage = (a[..., 1] > 170) & (a[..., 1] > a[..., 0] + 5) & (a[..., 1] > a[..., 2] + 8) & (a[..., 0] > 150)
        groupes = []
        for y in np.where(sage.mean(axis=1) > 0.5)[0]:
            if groupes and y - groupes[-1][-1] <= 1:
                groupes[-1].append(y)
            else:
                groupes.append([y])
        ys = [float(np.mean(g)) for g in groupes]
        assert len(ys) == n_grad, f"{len(ys)} lignes de grille détectées au lieu de {n_grad}"
        xs = np.where(sage[int(ys[0]) - 1:int(ys[0]) + 2].any(axis=0))[0]
        return ys, (int(xs.min()), int(xs.max()))

    def lire(a, ys, vmax, xspan, couleur, tol, valeurs, demi_l, demi_h):
        """Valeur lue = barycentre des pixels de la couleur de la série autour de la position attendue du marqueur."""
        gauche, droite = xspan
        bande = (droite - gauche) / 11
        out = {}
        for i, an in enumerate(ANS):
            if an not in valeurs:
                continue
            xc, yc = gauche + (i + 0.5) * bande, ys[-1] - valeurs[an] / vmax * (ys[-1] - ys[0])
            sub = a[int(round(yc - demi_h)):int(round(yc + demi_h)) + 1, int(round(xc - demi_l)):int(round(xc + demi_l)) + 1]
            yy, _ = np.where(np.abs(sub - np.array(couleur)).max(axis=2) < tol)
            assert len(yy) >= 8, f"marqueur {an} introuvable"
            out[an] = (ys[-1] - (yy.mean() + int(round(yc - demi_h)))) / (ys[-1] - ys[0]) * vmax
        return out

    def boite_scene(a, ys, xs, rect):
        """Repères de la grille (image) → px de scène : (x gauche, x droit, y de la graduation 24 000, y de la graduation 0)."""
        k = rect["w"] / a.shape[1]
        return (rect["x"] + xs[0] * k, rect["x"] + xs[1] * k, rect["y"] + ys[0] * k, rect["y"] + ys[-1] * k)

    n = 0
    a = aplatir(CHARTS / "canva_slide10_chart_image14.png")
    ys, xs = reperes(a, 7)
    v = {an: float(q[an]) for an in ANS[:-1]}
    lu = lire(a, ys, 24000, xs, (8, 101, 54), 30, v, 11, 14)
    err = max(abs(lu[k] - v[k]) for k in v)
    check(err < 100, f"image Canva 10 : 10 points du thé lus à ±{err:.0f} t des valeurs de data/*.js (tolérance 100 t = 0,4 % de l'axe)")
    b10 = boite_scene(a, ys, xs, RECT10)
    check(all(abs(m - r) < 2.5 for m, r in zip(b10, (354, 1741, 344.5, 874.5))),
          f"repères de la spec (§6) : grille Canva 10 en px de scène x {b10[0]:.0f} → {b10[1]:.0f}, y(24 000) = {b10[2]:.1f}, y(0) = {b10[3]:.1f} (spec : 354 → 1741 ; 344,5 ; 874,5)")
    n += 1
    a = aplatir(CHARTS / "canva_slide11_chart_image15.png")
    ys, xs = reperes(a, 7)
    b11 = boite_scene(a, ys, xs, RECT11)
    check(all(abs(m - r) < 2.5 for m, r in zip(b11, (362, 1848, 332.0, 901.5))),
          f"repères de la spec (§5-6) : grille Canva 11 en px de scène x {b11[0]:.0f} → {b11[1]:.0f}, y(24 000) = {b11[2]:.1f}, y(0) = {b11[3]:.1f} (spec : 362 → 1848 ; 332,0 ; 901,5)")
    v = {an: float(q[an]) for an in ANS}
    lu = lire(a, ys, 24000, xs, (8, 101, 54), 30, v, 5, 7)
    err_t = max(abs(lu[k] - v[k]) for k in v)
    w = {an: float(cafe[an]) for an in ANS}
    lu = lire(a, ys, 24000, xs, (107, 107, 99), 18, w, 5, 6)
    err_c = max(abs(lu[k] - w[k]) for k in w)
    check(err_t < 100 and err_c < 100, f"image Canva 11 : 11 points du thé (±{err_t:.0f} t) et 11 points du café (±{err_c:.0f} t) conformes à data/*.js")
    return n + 1


controle_images()
print(f"{n_ok} assertions OK pour {ID}")
