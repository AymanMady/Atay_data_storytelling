#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Construit presentation_web/data/sucre-importations.js  (slide Canva 14, « Sucre : des importations en dents de scie »).

Titre Canva : « Sucre : des importations en dents de scie, record de 509 000 tonnes en 2024 ».
Reproduit EXACTEMENT les chiffres du graphique Canva (tools/reference/charts/canva_slide14_chart_image18.png) et de la figure
d'origine fc2_courbe_importations_sucre (fonction _courbe_importations de src/04_graphiques.py) :
  * sucre : data_prep/commerce_annuel.csv (produit == 'sucre' ; quantite_t, source_quantite, var_quantite_pct_calc, statut_annee) ;
  * 2015 = ESTIMATION FAOSTAT : la quantité 2015 n'est pas renseignée dans UN Comtrade (poids net 0, unité −1 : data_brut/comtrade/
    mrt_world_2015.json) ; src/02_preparer.py (l. 93–102) la complète avec FAOSTAT TCL « Import quantity », produits 162 (sucre brut)
    + 164 (sucre raffiné), soit 393 055,48 t (colonne source_quantite = « FAOSTAT TCL (flags X) ») ;
  * moyennes sur 3 ans (bandes de la figure d'origine, absentes du Canva) : recalculées, recoupées avec resultats.json ;
  * titre et position de l'image : ppt/slides/slide14.xml.

Le script se termine par des ASSERTIONS : resultats.json, titre Canva (« 509 000 tonnes »), étiquettes Canva (« 275 240 t », « +73 % »…),
étiquettes de la figure d'origine (« 393 (FAOSTAT) », « 509 »…), journal de nettoyage, et contrôle des points sur l'image Canva.

Lancement (depuis n'importe où) :
  /home/mady/Documents/cours/datastory-telling/project/.venv/bin/python \
      /home/mady/Documents/cours/datastory-telling/project/atay-datastory/presentation_web/tools/data/build_sucre-importations.py
"""
import datetime
import json
import math
import sys
from pathlib import Path

import pandas as pd
from lxml import etree

ID = "sucre-importations"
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


def t_label(x):
    return f"{nb(x)}{NBSP}t"                               # « 275 240 t »


def pct_label(x):
    return f"{'+' if x > 0 else MINUS}{nb(abs(x))}{NBSP}%"  # « +73 % », « −23 % »


def pct1_label(x):
    return f"{'+' if x > 0 else MINUS}{nb(abs(x), 1)}{NBSP}%"  # « +73,4 % », « −22,6 % » (info-bulle : 1 décimale)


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
    """Titre d'une slide Canva = la zone de texte en Vidaloka (police des titres) de ppt/slides/slideN.xml, runs concaténés.
    (Sur la slide 14, un « 02 » blanc en Work Sans Bold, reste du modèle, est plus grand que le titre : d'où le filtre sur la police.)"""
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
suc = c[c.produit == "sucre"].set_index("annee").loc[2015:2025]
R = json.load(open(PREP / "resultats.json", encoding="utf-8"))
journal = pd.read_csv(PREP / "journal_nettoyage.csv")
src04 = (SRC / "04_graphiques.py").read_text(encoding="utf-8")
src02 = (SRC / "02_preparer.py").read_text(encoding="utf-8")
q, var = suc.quantite_t, suc.var_quantite_pct_calc
CT = R["croissance_volumes"]
VS = R["variations_annuelles_quantite"]["sucre"]               # variations arrondies à 0,1 % (source des étiquettes du Canva, voir etiq_var)
raw2015 = next(r for r in json.load(open(BRUT / "comtrade" / "mrt_world_2015.json", encoding="utf-8"))["data"]
               if r["cmdCode"] == "1701" and r["flowCode"] == "M")          # enregistrement Comtrade du sucre importé en 2015
j2015 = journal[journal.jeu_de_donnees == "UN Comtrade sucre 2015"].iloc[0]

TITRE = titre_canva(14)                                       # texte Canva exact
RECT14, VX14, VY14 = image_canva(14, "image18.png")

# ---------------------------------------------------------------------------
# Construction des données
# ---------------------------------------------------------------------------
COULEURS = {"sugar": "#6E963D", "accent": "#B9782D", "text": "#5E5B52", "sage": "#AFC49A", "grid": "#AFC49A", "white": "#FFFFFF"}


def ligne(texte, role, poids, couleur):
    return {"text": texte, "role": role, "weight": poids, "color": couleur}


def marque(a):
    if a == 2015:
        return "ring-estimate"                               # anneau creux sauge + trait pointillé sauge vers 2016
    if a == PROVISOIRE:
        return "ring-provisional"                            # anneau creux vert + trait pointillé depuis 2024
    return "dot-record" if a == int(q.idxmax()) else "dot"   # 2024 : disque orange (record)


#   label    = tonnes arrondies, texte prêt pour l'info-bulle (« 477 171 t ») ; varLabel = variation à 1 décimale (« +73,4 % »), None en 2015
#              (variation 2015/2014 calculée avec l'estimation, hors période affichée : ne pas la montrer).
sugar = [{"year": a, "tonnes": r6(q[a]), "label": t_label(q[a]), "varPct": r6(var[a]), "varLabel": None if a == 2015 else pct1_label(var[a]),
          "provisional": a == PROVISOIRE,
          "estimated": a == 2015, "qtySource": "FAOSTAT" if suc.source_quantite[a].startswith("FAOSTAT") else "Comtrade",
          "varUsesEstimate": a in (2015, 2016), "mark": marque(a)} for a in ANS]

def etiq_var(a, placement):
    """Étiquette de variation du Canva : le Canva arrondit la valeur À 0,1 % de resultats.json (43,5) puis à l'entier (« +44 % »).
    Pour 2022 ce double arrondi donne +44 % alors que la valeur exacte (+43,46 %) s'arrondit à +43 % : le texte Canva est conservé dans
    `text` (fidélité), l'arrondi exact est fourni dans `exactText` lorsqu'il diffère (à trancher par l'auteur : voir chart_specs)."""
    ligne_v = ligne(pct_label(VS["serie"][str(a)]), "value", "bold", "sugar")
    if pct_label(var[a]) != ligne_v["text"]:
        ligne_v["exactText"] = pct_label(var[a])
    return {"id": f"var-{a}", "year": a, "step": 0, "kind": "variation", "placement": placement, "lines": [ligne_v]}


annotations = [   # étiquettes du graphique Canva (texte EXACT lu sur l'image) ; placement = côté du marqueur
    {"id": "estimate-2015", "year": 2015, "step": 0, "kind": "estimate", "placement": "above",
     "lines": [ligne(t_label(q[2015]), "value", "bold", "text"), ligne("estimation FAOSTAT", "caption", "regular", "text")]},
    {"id": "min", "year": 2016, "step": 0, "kind": "extreme", "placement": "below",
     "lines": [ligne(t_label(q[2016]), "value", "bold", "sugar"), ligne("minimum", "caption", "regular", "text")]},
    etiq_var(2017, "above"), etiq_var(2018, "below"), etiq_var(2021, "below"), etiq_var(2022, "above"),
    {"id": "max", "year": 2024, "step": 1, "kind": "extreme", "placement": "above",
     "lines": [ligne(t_label(q[2024]), "value", "bold", "accent"), ligne("maximum", "caption", "regular", "text")]},
    {"id": "last", "year": 2025, "step": 0, "kind": "value", "placement": "below", "lines": [ligne(t_label(q[2025]), "value", "bold", "sugar")]},
]

segments = [   # tracés : 3 chemins distincts sur le Canva
    {"from": 2015, "to": 2016, "style": "estimate", "color": "sage", "dash": [27, 10]},
    {"from": 2016, "to": 2024, "style": "solid", "color": "sugar"},
    {"from": 2024, "to": 2025, "style": "provisional", "color": "sugar", "dash": [27, 10]},
]

moyennes = []   # bandes « moyenne sur 3 ans » de la figure d'origine fc2 (ABSENTES du graphique Canva)
for a0, a1 in [(2015, 2017), (2023, 2025)]:
    m = float(q.loc[a0:a1].mean())
    moyennes.append({"from": a0, "to": a1, "tonnes": r6(m), "label": f"moyenne {a0}–{str(a1)[-2:]}", "valueLabel": nb(m / 1000, 0)})

mirror2015 = float(suc.miroir_quantite_t[2015])
v_apres = var.loc[2017:]                                      # 2016 exclue : calculée contre l'estimation 2015
hausses = v_apres.sort_values(ascending=False)
point_labels = [nb(q[a] / 1000, 0) + (" (FAOSTAT)" if a == 2015 else "") for a in ANS]   # étiquettes de la figure d'origine (kt)

data = {
    "meta": {
        "id": ID,
        "canva": 14,
        "title": TITRE,                                       # titre Canva, caractère pour caractère
        "steps": 1,                                           # recommandation : état 0 = tout sauf le record ; état 1 = le point 2024 devient orange + « 508 802 t maximum »
        "states": [{"step": 0, "canva": 14, "annotations": "tous sauf « max »"}, {"step": 1, "canva": 14, "annotations": "tous (= Canva 14)"}],
        "unit": "t",
        "unitLabel": "tonnes importées par an",
        "provisionalYear": PROVISOIRE,
        "provisionalNote": "2025* provisoire (publication récente, révisable)",
        "series": {"sugar": {"name": "sucre", "hs": "1701", "color": "sugar",
                             "note": "sucre de canne ou de betterave (SH 1701)",
                             "source": "UN Comtrade, importations déclarées par la Mauritanie, consulté le 16/11/2026 ; 2015 : FAOSTAT "
                                       "(quantité non renseignée dans Comtrade)"}},
        "estimate2015": {
            "year": 2015,
            "tonnes": r6(q[2015]),
            "label": "estimation FAOSTAT",
            "source": suc.source_quantite[2015],              # « FAOSTAT TCL (flags X) » (colonne source_quantite de commerce_annuel.csv)
            "method": "FAOSTAT TCL « Import quantity » 2015, produits 162 (sucre brut) + 164 (sucre raffiné), somme = 393 055,48 t "
                      "(src/02_preparer.py, l. 93–102 ; journal_nettoyage.csv, « UN Comtrade sucre 2015 »)",
            "why": "UN Comtrade 2015 : poids net = 0 et unité de quantité = −1 (non renseignée) → valeur manquante, pas un vrai zéro",
            "comtrade2015": {"netWgt": raw2015["netWgt"], "qtyUnitCode": raw2015["qtyUnitCode"], "valueUsd": r6(raw2015["primaryValue"])},
            "mirrorTonnes2015": r6(mirror2015),               # déclarations des partenaires : 393 050 t, à 5 t près identique (recoupement)
            "unitPriceNotComputed": "valeur Comtrade (29,3 M USD) et quantité FAOSTAT incohérentes (≈ 75 USD/t) : pas de prix unitaire 2015",
        },
        "axis": {
            "y": {"min": 0, "max": 600000, "step": 100000, "ticks": list(range(0, 600001, 100000)),
                  "tickLabels": [nb(v) for v in range(0, 600001, 100000)], "grid": True, "title": None},
            "x": {"kind": "points centrés dans 11 bandes égales", "tickLabels": {str(a): (f"{a}*" if a == PROVISOIRE else str(a)) for a in ANS}},
        },
        "colors": COULEURS,
        "colorNotes": {"canvaGrayMeasured": "#6B6B63",   # gris réellement mesuré sur l'image Canva (textes, graduations)
                       "recommendation": "utiliser les jetons ATAY ci-dessus (text = #5E5B52) : même gris, meilleur contraste"},
        "style": {   # px de scène 1920×1080, mesurés sur l'image Canva (±1 px)
            "lineWidth": 6, "dotDiameter": 19, "recordDotDiameter": 24, "ringDiameter": 18, "ringStroke": 3, "dash": [27, 10],
            "fontPx": {"tick": 24, "value": 27, "caption": 24},
            "labelOffsetPx": {"above1": -27, "below1": 24, "above2": [-51, -23], "below2": [23, 51]},
        },
        "canvaImage": [{"canva": 14, "file": "tools/reference/charts/canva_slide14_chart_image18.png", **RECT14, "visibleX": VX14, "visibleY": VY14,
                        "note": "les zones de texte blanc « Lorem ipsum… » et « 02 » au bas de la slide Canva 14 sont des restes du modèle : ne pas les reproduire"}],
        "generatedBy": f"presentation_web/tools/data/build_{ID}.py",
    },
    "years": ANS,
    "sugar": sugar,
    "segments": segments,
    "annotations": annotations,
    "facts": {
        "min": {"year": int(q.idxmin()), "tonnes": r6(q.min())},
        "max": {"year": int(q.idxmax()), "tonnes": r6(q.max()), "roundedThousandTonnes": int(round(q.max(), -3))},   # « 509 000 tonnes » du titre
        "last": {"year": PROVISOIRE, "tonnes": r6(q[PROVISOIRE]), "provisional": True},
        "labelledVariations": [2017, 2018, 2021, 2022],       # 2 plus fortes hausses et 2 plus fortes baisses (2016 exclue : calculée contre l'estimation 2015)
        "doubleRounding": {"year": 2022, "exactPct": r6(var[2022]), "oneDecimalPct": VS["serie"]["2022"],
                           "canvaLabel": pct_label(VS["serie"]["2022"]), "exactLabel": pct_label(var[2022]),
                           "note": "le Canva affiche +44 % (43,46 → 43,5 → 44) ; arrondi exact : +43 %. Les 3 autres étiquettes de variation sont identiques "
                                   "dans les deux arrondis. Au survol, afficher « +43,5 % » (1 décimale) reste cohérent avec +44 %."},
        "varPctNote": "varPct = variation annuelle des tonnes (var_quantite_pct_calc). 2015 (+17,7 % vs 2014) et 2016 (−30,0 % vs l'estimation 2015) "
                      "dépendent de l'estimation FAOSTAT : NON affichées sur le Canva (le −30 % de resultats.json n'est pas sur le graphique).",
    },
    "originalFigure": {   # figure fc2 d'origine (figures/fc2_courbe_importations_sucre.png) : éléments ABSENTS du Canva
        "inCanva": False,
        "title": f"Les importations de sucre oscillent fortement, de {nb(q.min() / 1000)} 000 à {nb(q.max() / 1000)} 000 t par an",
        "subtitle": ["Sucre de canne ou de betterave (SH 1701), milliers de tonnes importées par an, 2015–2025 ; bandes vertes : moyennes sur 3 ans.",
                     f"Tendance de fond modeste (+{nb(CT['sucre']['triennale_pct'])} % entre les moyennes) : les à-coups reflètent cargaisons et stocks."],
        "source": ["Source : UN Comtrade, importations déclarées par la Mauritanie, consulté le 16/11/2026 ; 2015 : FAOSTAT (quantité non renseignée dans Comtrade).",
                   "* 2025 provisoire (pointillé). Calculs et graphique : B. Mady."],
        "yLabel": "milliers de tonnes importées",
        "pointLabelsKt": point_labels,
        "threeYearMeans": moyennes,
        "threeYearGrowthPct": CT["sucre"]["triennale_pct"],
        "extremeLabels": {"min": "minimum", "max": "maximum"},
    },
}
data = clean(data)

# ---------------------------------------------------------------------------
# Écriture de data/sucre-importations.js
# ---------------------------------------------------------------------------
header = f"""/* ATAY — données du graphique « {ID} » (slide Canva 14) — FICHIER GÉNÉRÉ, ne pas éditer à la main.
   Script générateur : presentation_web/tools/data/build_{ID}.py        Date : {datetime.date.today().isoformat()}
   Sources :
     data_prep/commerce_annuel.csv      produit == 'sucre' : annee, quantite_t, source_quantite, var_quantite_pct_calc, statut_annee, miroir_quantite_t
     data_prep/resultats.json           croissance_volumes, descriptif_volumes_2015_2025, variations_annuelles_quantite, annee_reference
     data_prep/journal_nettoyage.csv    « UN Comtrade sucre 2015 » (origine de l'estimation FAOSTAT)
     data_brut/comtrade/mrt_world_2015.json   sucre 2015 : netWgt 0, qtyUnitCode −1 (quantité non renseignée)
     src/02_preparer.py (l. 93–102) · src/04_graphiques.py (_courbe_importations, fc2) · ppt/slides/slide14.xml (titre)
   Unités : tonnes importées par an (valeurs brutes, 6 décimales max) ; varPct en % ; 2015 = estimation FAOSTAT ; 2025 provisoire.
   Les chaînes `text` sont les étiquettes EXACTES du Canva (U+202F milliers, U+00A0 avant t et %, U+2212 moins). */
"""
js = (header + "(window.ATAY = window.ATAY || {}).data = window.ATAY.data || {};  "
      f"window.ATAY.data['{ID}'] = {dumps(data)};\n")
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(js, encoding="utf-8")
print(f"écrit {OUT.relative_to(RACINE)} ({len(js)} octets)")

# ---------------------------------------------------------------------------
# ASSERTIONS : resultats.json, titre et annotations de la slide, journal, figure d'origine, image Canva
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

# titre : « record de 509 000 tonnes en 2024 »
check(plat(TITRE) == "Sucre : des importations en dents de scie, record de 509 000 tonnes en 2024", f"titre Canva : {TITRE!r}")
check(int(q.idxmax()) == 2024 and int(round(q.max(), -3)) == 509000 and data["facts"]["max"]["roundedThousandTonnes"] == 509000,
      "record 2024 : 508 801,7 t → « 509 000 tonnes » (titre)")
# structure
check([s["year"] for s in sugar] == ANS and all(s["tonnes"] is not None for s in sugar), "11 années 2015–2025 sans valeur manquante")
check(all(suc.statut_annee[a] == "définitif" for a in ANS[:-1]) and suc.statut_annee[2025].startswith("provisoire"), "seule 2025 est provisoire")
check([s["mark"] for s in sugar] == ["ring-estimate"] + ["dot"] * 8 + ["dot-record", "ring-provisional"], "marqueurs : 2015 anneau (estimation), 2024 disque orange, 2025 anneau")
# extrêmes et années de référence (resultats.json)
D = R["descriptif_volumes_2015_2025"]["sucre"]
check(int(q.idxmin()) == D["annee_min"] == 2016 and round(q.min()) == D["quantite_min_t"] == 275240, "minimum : 275 240 t en 2016 (resultats.json)")
check(int(q.idxmax()) == D["annee_max"] == 2024 and round(q.max()) == D["quantite_max_t"] == 508802, "maximum : 508 802 t en 2024 (resultats.json)")
check(R["annee_reference"]["2024"]["sucre_t"] == 508802.0 and R["annee_reference"]["2025"]["sucre_t"] == 454498.0, "annee_reference 2024 = 508 802 t, 2025 = 454 498 t")
# estimation 2015 : provenance
check(suc.source_quantite[2015] == "FAOSTAT TCL (flags X)" and all(suc.source_quantite[a] == "UN Comtrade (déclaration MRT)" for a in ANS[1:]),
      "seule 2015 provient de FAOSTAT (source_quantite)")
check(raw2015["netWgt"] == 0.0 and raw2015["qty"] == 0.0 and raw2015["qtyUnitCode"] == -1, "Comtrade 2015 : poids net 0 et unité −1 (quantité non renseignée) dans data_brut/comtrade/mrt_world_2015.json")
check(abs(q[2015] - 393055.48) < 1e-6 and "FAOSTAT TCL" in j2015.decision and "393,055" in j2015.decision, "journal de nettoyage : « sucre brut + raffiné = 393,055 t » (FAOSTAT TCL)")
check("isin([162, 164])" in src02 and '"Import quantity"' in src02 and "FAOSTAT TCL (flags" in src02, "src/02_preparer.py : FAOSTAT TCL, produits 162 + 164, « Import quantity »")
check(abs(mirror2015 - q[2015]) < 6 and abs(mirror2015 - 393050.160027) < 1e-6, "recoupement : quantité miroir 2015 = 393 050 t (écart 5 t = 0,001 %)")
check(pd.isna(suc.valeur_unitaire_usd_kg_calc[2015]) and 74 < suc.valeur_usd[2015] / q[2015] < 76,
      "prix unitaire 2015 non calculé (valeur ÷ quantité ≈ 74,5 USD/t, incohérent), comme dit dans le journal")
# variations
check(all(round(var[a], 1) == VS["serie"][str(a)] for a in ANS[1:]), "variations annuelles arrondies à 0,1 % = resultats.json (2016–2025)")
check(int(hausses.index[0]) == 2017 and int(hausses.index[1]) == 2022 and VS["annee_hausse_max"] == 2017, "plus fortes hausses : 2017 (+73,4 %) puis 2022 (+43,5 %)")
check(list(v_apres.sort_values().index[:2]) == [2021, 2018], "plus fortes baisses (hors 2016) : 2021 (−24,2 %) puis 2018 (−22,6 %)")
check(sorted(data["facts"]["labelledVariations"]) == sorted(a["year"] for a in data["annotations"] if a["kind"] == "variation"),
      "les 4 variations étiquetées sur le Canva = 2 plus fortes hausses + 2 plus fortes baisses (hors 2016)")
check(VS["annee_baisse_max"] == 2016 and VS["baisse_max_pct"] == -30.0 and not any(a["year"] == 2016 and a["kind"] == "variation" for a in data["annotations"]),
      "resultats.json donne −30 % en 2016 (contre l'estimation 2015) : cette variation n'est PAS étiquetée sur le Canva")
# étiquettes du Canva (texte lu sur canva_slide14_chart_image18.png)
check(txt("estimate-2015") == "393 055 t" and txt("estimate-2015", 1) == "estimation FAOSTAT", "étiquette Canva « 393 055 t / estimation FAOSTAT »")
check(txt("min") == "275 240 t" and txt("min", 1) == "minimum", "étiquette Canva « 275 240 t / minimum »")
check([txt(k) for k in ("var-2017", "var-2018", "var-2021", "var-2022")] == ["+73 %", "−23 %", "−24 %", "+44 %"], "étiquettes Canva « +73 % », « −23 % », « −24 % », « +44 % »")
check([pct_label(var[a]) == by[f"var-{a}"]["lines"][0]["text"] for a in (2017, 2018, 2021)] == [True, True, True]
      and "exactText" not in by["var-2017"]["lines"][0] and plat(by["var-2022"]["lines"][0]["exactText"]) == "+43 %"
      and round(var[2022], 1) == 43.5 and 43.4 < var[2022] < 43.5,
      "écart signalé : +44 % (Canva) vient du double arrondi 43,46 → 43,5 → 44 ; l'arrondi exact serait +43 % (les 3 autres étiquettes sont identiques)")
check(txt("max") == "508 802 t" and txt("max", 1) == "maximum", "étiquette Canva « 508 802 t / maximum » (en orange)")
check(txt("last") == "454 498 t", "étiquette Canva « 454 498 t » (2025*)")
# étiquettes prêtes à l'emploi (info-bulles) : tonnes arrondies et variation à 1 décimale
check([plat(s["label"]) for s in sugar] == ["393 055 t", "275 240 t", "477 171 t", "369 474 t", "471 929 t", "415 328 t", "314 995 t", "451 891 t", "379 377 t", "508 802 t", "454 498 t"],
      "sugar[].label : 393 055 t … 454 498 t")
check([None if s["varLabel"] is None else plat(s["varLabel"]) for s in sugar]
      == [None, "−30,0 %", "+73,4 %", "−22,6 %", "+27,7 %", "−12,0 %", "−24,2 %", "+43,5 %", "−16,0 %", "+34,1 %", "−10,7 %"],
      "sugar[].varLabel : −30,0 % (2016, contre l'estimation) … −10,7 % (2025), aucune pour 2015 ; +43,5 % (2022) cohérent avec « +44 % »")
check(sugar[0]["label"] == by["estimate-2015"]["lines"][0]["text"] and sugar[1]["label"] == by["min"]["lines"][0]["text"]
      and sugar[9]["label"] == by["max"]["lines"][0]["text"] and sugar[10]["label"] == by["last"]["lines"][0]["text"],
      "sugar[].label cohérents avec les étiquettes exactes du Canva (393 055 t, 275 240 t, 508 802 t, 454 498 t)")
check(by["max"]["lines"][0]["color"] == "accent" and by["max"]["step"] == 1 and all(a["step"] == 0 for k, a in by.items() if k != "max"),
      "record en orange, révélé à l'état 1 ; tout le reste à l'état 0")
check(data["meta"]["axis"]["y"]["tickLabels"] == ["0", "100 000", "200 000", "300 000", "400 000", "500 000", "600 000"],
      "graduations de l'axe Y du Canva : 0, 100 000, … 600 000")
# figure d'origine fc2
check(round(float(q.loc[2015:2017].mean())) == CT["sucre"]["moy_2015_2017_t"] == 381822 and round(float(q.loc[2023:2025].mean())) == CT["sucre"]["moy_2023_2025_t"] == 447559,
      "moyennes sur 3 ans 381 822 t et 447 559 t (resultats.json)")
check(round(100 * (moyennes[1]["tonnes"] / moyennes[0]["tonnes"] - 1), 1) == CT["sucre"]["triennale_pct"] == 17.2, "croissance entre moyennes : +17,2 %")
check([m["valueLabel"] for m in moyennes] == ["382", "448"], "étiquettes des bandes de la figure : « 382 » et « 448 »")
check(point_labels == ["393 (FAOSTAT)", "275", "477", "369", "472", "415", "315", "452", "379", "509", "454"],
      "étiquettes de la figure d'origine (kt) lues sur fc2 : 393 (FAOSTAT) 275 477 369 472 415 315 452 379 509 454")
check(data["originalFigure"]["title"] == "Les importations de sucre oscillent fortement, de 275 000 à 509 000 t par an"
      and data["originalFigure"]["subtitle"][1].startswith("Tendance de fond modeste (+17 % entre les moyennes)"), "titre et sous-titre de la figure d'origine")
check('note_2015="2015 : quantité FAOSTAT"' in src04 and '" (FAOSTAT)" if note_2015 and a == 2015' in src04, "src/04_graphiques.py : étiquette « (FAOSTAT) » pour 2015")
# géométrie Canva (XML)
check((RECT14["x"], RECT14["y"], RECT14["w"], RECT14["h"]) == (235, 322, 1439, 593) and VX14 == VY14 == 1.0, "Canva 14 : image du graphique en (235, 322) 1439×593, non rognée")


# --- contrôle indépendant sur l'image Canva : le centre de chaque marqueur est à la hauteur de la valeur de data/*.js
def controle_image():
    try:
        import numpy as np
        from PIL import Image
    except ImportError:
        print("PIL/numpy absents : contrôle de l'image Canva sauté")
        return

    im = Image.open(CHARTS / "canva_slide14_chart_image18.png").convert("RGBA")
    fond = Image.new("RGBA", im.size, (255, 255, 255, 255))
    fond.alpha_composite(im)
    a = np.array(fond.convert("RGB")).astype(int)
    sage = (a[..., 1] > 170) & (a[..., 1] > a[..., 0] + 5) & (a[..., 1] > a[..., 2] + 8) & (a[..., 0] > 150)
    groupes = []
    for y in np.where(sage.mean(axis=1) > 0.5)[0]:
        if groupes and y - groupes[-1][-1] <= 1:
            groupes[-1].append(y)
        else:
            groupes.append([y])
    ys = [float(np.mean(g)) for g in groupes]                   # 600 000 … 0 (haut → bas)
    assert len(ys) == 7, f"{len(ys)} lignes de grille détectées au lieu de 7"
    xs = np.where(sage[int(ys[0]) - 1:int(ys[0]) + 2].any(axis=0))[0]
    gauche, droite = int(xs.min()), int(xs.max())
    bande = (droite - gauche) / 11
    # repères de la spec (§6) en px de scène : grille x 372 → 1647, y(600 000) = 358,0, y(0) = 851,0
    k = RECT14["w"] / a.shape[1]
    box = (RECT14["x"] + gauche * k, RECT14["x"] + droite * k, RECT14["y"] + ys[0] * k, RECT14["y"] + ys[-1] * k)
    check(all(abs(m - r) < 2.5 for m, r in zip(box, (372, 1647, 358.0, 851.0))),
          f"repères de la spec (§6) : grille Canva 14 en px de scène x {box[0]:.0f} → {box[1]:.0f}, y(600 000) = {box[2]:.1f}, y(0) = {box[3]:.1f} (spec : 372 → 1647 ; 358,0 ; 851,0)")

    def lire(an, couleur, tol, demi_l, demi_h):
        xc = gauche + (ANS.index(an) + 0.5) * bande
        yc = ys[-1] - q[an] / 600000 * (ys[-1] - ys[0])
        y0, x0 = int(round(yc - demi_h)), int(round(xc - demi_l))
        sub = a[y0:y0 + 2 * demi_h + 1, x0:x0 + 2 * demi_l + 1]
        yy, _ = np.where(np.abs(sub - np.array(couleur)).max(axis=2) < tol)
        assert len(yy) >= 8, f"marqueur {an} introuvable"
        return (ys[-1] - (yy.mean() + y0)) / (ys[-1] - ys[0]) * 600000

    erreurs = {an: abs(lire(an, (110, 150, 61), 30, 10, 12) - q[an]) for an in range(2016, 2024)}
    erreurs[2024] = abs(lire(2024, (185, 120, 45), 30, 14, 16) - q[2024])
    check(max(erreurs.values()) < 2400, f"image Canva 14 : 9 points (2016–2024, dont le record orange) lus à ±{max(erreurs.values()):.0f} t des valeurs de data/*.js (tolérance 2 400 t = 0,4 % de l'axe)")


controle_image()
print(f"{n_ok} assertions OK pour {ID}")
