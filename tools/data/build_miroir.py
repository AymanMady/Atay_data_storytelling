#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Construit presentation_web/data/miroir.js  (slide Canva 19).

Titre Canva : « La Chine déclare 3 fois plus de thé vendu que la Mauritanie n'en déclare acheté ».
Figure d'origine : figures/f12_the_miroir.png, produite par g_the_miroir() dans src/04_graphiques.py
(haltères par année : valeur du thé déclarée par la Mauritanie (point vert) vs déclarée par les exportateurs,
« données miroirs » (point orange), barre grise = écart ; millions de dollars US courants, 2015-2025*).

Principe : la figure trace valeur_usd / 1e6 et miroir_valeur_usd / 1e6 de data_prep/commerce_annuel.csv (produit
== 'the') sans arrondi, et n'étiquette que 2015, 2020 et 2025 (entier). Ce script garde les valeurs brutes en
millions de dollars (9 décimales = au dollar près) et fabrique les étiquettes avec la même fonction nb(). Il ajoute,
pour les info-bulles, les tonnes, les valeurs unitaires et la part de la Chine (miroir_par_pays.csv) : ces champs
ne sont PAS affichés par la figure.

Le script se termine par des ASSERTIONS qui recoupent les chiffres-clés avec resultats.json (prix_unitaires, facture,
annee_reference), le titre de la slide Canva (ppt/slides/slide19.xml), le code de la figure, la géométrie VECTORIELLE de la figure
(position des 22 points et des 11 barres grises lue dans figures/f12_the_miroir.svg ; boîte des axes sur la slide relue en rejouant g_the_miroir, sans analyse de pixels) et un recalcul
INDÉPENDANT des 22 valeurs annuelles depuis les fichiers Comtrade bruts (data_brut/comtrade/).

Lancement (depuis n'importe où) :
  /home/mady/Documents/cours/datastory-telling/project/.venv/bin/python \
      /home/mady/Documents/cours/datastory-telling/project/atay-datastory/presentation_web/tools/data/build_miroir.py
"""
import datetime
import hashlib
import importlib.util
import io
import json
import math
import re
import shutil
import subprocess
import sys
from decimal import ROUND_HALF_UP, Decimal
from pathlib import Path

import pandas as pd
from lxml import etree

ID = "miroir"
CANVA = 19
FIGURE = "f12_the_miroir"
FONCTION = "g_the_miroir"
RACINE = Path(__file__).resolve().parents[3]          # .../atay-datastory
PREP = RACINE / "data_prep"
WEB = RACINE / "presentation_web"
OUT = WEB / "data" / f"{ID}.js"
SLIDE_XML = WEB / "tools" / "reference" / "pptx_unzipped" / "ppt" / "slides" / f"slide{CANVA}.xml"
SRC_FIG = RACINE / "src" / "04_graphiques.py"
SRC_PPT = RACINE / "src" / "05_presentation.py"
SVG = RACINE / "figures" / f"{FIGURE}.svg"
IMAGE_PPTX = "image22.png"                             # image du graphique dans slide19.xml (= figures/f12_the_miroir.png redimensionnée)
EMU_PX = 9525                                          # 1 px de scène (1920×1080) = 9525 EMU

# Texte du titre exactement comme dans la slide Canva (vérifié par assertion contre le XML du PPTX)
TITRE = "La Chine déclare 3 fois plus de thé vendu que la Mauritanie n'en déclare acheté"


# ---------------------------------------------------------------------------
# Utilitaires
# ---------------------------------------------------------------------------
def nb(x, d=0):
    """Nombre au format français, identique à nb() de src/04_graphiques.py (U+202F pour les milliers)."""
    return f"{x:,.{d}f}".replace(",", "\u202f").replace(".", ",")


def demi_sup(x, d=0):
    """Arrondi « moitié vers le haut » sur la valeur décimale (comportement d'Intl.NumberFormat / toLocaleString)."""
    return float(Decimal(repr(float(x))).quantize(Decimal(1).scaleb(-d), rounding=ROUND_HALF_UP))


def r(x, n):
    """Arrondi technique des valeurs brutes (NaN -> None)."""
    return None if x is None or (isinstance(x, float) and math.isnan(x)) else round(float(x), n)


def label_annee(ans, provisoire=2025):
    """Même règle que label_annee() de la figure : une année sur deux + l'année provisoire suivie de « * »."""
    return [{"year": a, "text": f"{a}*" if a == provisoire else str(a)}
            for a in ans if (a - ans[0]) % 2 == 0 or a == provisoire]


def dumps(v, level=0, width=200):
    """JSON pur lisible : objets/tableaux de scalaires courts sur une ligne, le reste en retrait."""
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


def code_fonction(src, nom):
    """Texte de la fonction g_* (de « def nom( » jusqu'à la bannière ou la fonction suivante)."""
    m = re.search(rf"^def {nom}\(.*?(?=^# -{{20,}}|^def |\Z)", src, re.S | re.M)
    return m.group(0) if m else ""


def titre_pptx():
    """Texte de la slide Canva (les 'runs' du XML sont recollés : « …que la Mau » + « ritanie… »)."""
    if not SLIDE_XML.exists():
        return None
    t = etree.parse(str(SLIDE_XML))
    return "".join(x.text or "" for x in t.iter("{http://schemas.openxmlformats.org/drawingml/2006/main}t"))


NS_PPT = {"a": "http://schemas.openxmlformats.org/drawingml/2006/main", "p": "http://schemas.openxmlformats.org/presentationml/2006/main",
          "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships"}
NS_SVG = {"s": "http://www.w3.org/2000/svg"}


def boite_image_canva():
    """Position et taille de l'image du graphique sur la slide Canva (px de scène 1920×1080), lues dans slide19.xml (EMU ÷ 9525)."""
    rels = {r.get("Id"): r.get("Target") for r in etree.parse(str(SLIDE_XML.parent / "_rels" / f"slide{CANVA}.xml.rels")).getroot()}
    for sp in etree.parse(str(SLIDE_XML)).xpath("//p:sp", namespaces=NS_PPT):
        rid = sp.xpath(".//a:blip/@r:embed", namespaces=NS_PPT)
        if rid and rels[rid[0]].endswith(IMAGE_PPTX):
            off, ext = sp.xpath(".//a:xfrm/a:off", namespaces=NS_PPT)[0], sp.xpath(".//a:xfrm/a:ext", namespaces=NS_PPT)[0]
            return {"x": round(int(off.get("x")) / EMU_PX, 2), "y": round(int(off.get("y")) / EMU_PX, 2),
                    "w": round(int(ext.get("cx")) / EMU_PX, 2), "h": round(int(ext.get("cy")) / EMU_PX, 2)}
    raise AssertionError(f"image {IMAGE_PPTX} introuvable dans slide{CANVA}.xml")


def nombres(d):
    """Tous les nombres d'un attribut `d` de chemin SVG, deux par deux : [(x, y), …]."""
    v = [float(t) for t in re.findall(r"-?\d+\.?\d*(?:e-?\d+)?", d)]
    return list(zip(v[0::2], v[1::2]))


def geometrie_svg():
    """Géométrie VECTORIELLE de la figure (points, y vers le bas) : largeur du viewBox, boîte des axes, barres grises, points orange et verts."""
    racine = etree.parse(str(SVG)).getroot()
    axes = racine.xpath("//s:g[@id='axes_1']", namespaces=NS_SVG)[0]
    xy = nombres(axes.xpath("./s:g[@id='patch_2']/s:path/@d", namespaces=NS_SVG)[0])
    boite = (min(x for x, _ in xy), max(x for x, _ in xy), min(y for _, y in xy), max(y for _, y in xy))      # x0, x1, y_haut, y_bas
    barres = [nombres(d) for d in axes.xpath("./s:g[@id='LineCollection_1']/s:path/@d", namespaces=NS_SVG)]
    largeur_trait = {re.search(r"stroke-width:\s*([\d.]+)", st).group(1) for st in axes.xpath("./s:g[@id='LineCollection_1']/s:path/@style", namespaces=NS_SVG)}
    points = {nom: [(float(u.get("x")), float(u.get("y"))) for u in axes.xpath(f"./s:g[@id='{gid}']//s:use", namespaces=NS_SVG)]
              for nom, gid in (("orange", "PathCollection_1"), ("vert", "PathCollection_2"))}
    return float(racine.get("viewBox").split()[2]), boite, barres, largeur_trait, points


def geometrie_png(fonction):
    """Rejoue g_* de src/04_graphiques.py exactement comme sauver() (Agg, 220 dpi) mais en mémoire.
    Renvoie (largeur, hauteur, boîte des axes en px du PNG [x0, x1, y_haut, y_bas], octets du PNG obtenu).
    C'est la mise en page du PNG que Canva affiche ; celle du SVG diffère de quelques px, d'où cette relecture."""
    spec = importlib.util.spec_from_file_location("graphiques_atay", SRC_FIG)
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


# ---------------------------------------------------------------------------
# 1. Lecture des sources
# ---------------------------------------------------------------------------
com = pd.read_csv(PREP / "commerce_annuel.csv")
the = com[com.produit == "the"].set_index("annee")
mir = pd.read_csv(PREP / "miroir_par_pays.csv")
mir_the = mir[mir.produit == "the"]
R = json.loads((PREP / "resultats.json").read_text(encoding="utf-8"))
PU, FA, A24 = R["prix_unitaires"], R["facture"], R["annee_reference"]["2024"]

ANS = list(range(2015, 2026))
PROVISOIRE = 2025
ANNEES_ETIQUETEES = (2015, 2020, 2025)     # la figure n'étiquette que ces trois années (les deux points)

# ---------------------------------------------------------------------------
# 2. Lignes annuelles (millions de dollars US courants)
# ---------------------------------------------------------------------------
rows = []
for a in ANS:
    vd, vm = float(the.loc[a, "valeur_usd"]) / 1e6, float(the.loc[a, "miroir_valeur_usd"]) / 1e6
    chine = float(mir_the[(mir_the.pays == "Chine") & (mir_the.annee == a)].valeur_usd.sum()) / 1e6
    ligne = {
        "year": a,
        "declared_musd": r(vd, 9),                       # point vert : déclaré par la Mauritanie (importations, CAF)
        "mirror_musd": r(vm, 9),                         # point orange : déclaré par les exportateurs (miroir, FOB)
        "gap_musd": r(vm - vd, 9),                       # barre grise
        "ratio": r(float(the.loc[a, "ratio_miroir_sur_declare_calc"]), 4),     # miroir / déclaré, de l'année
        "declared_label": nb(vd) if a in ANNEES_ETIQUETEES else None,
        "mirror_label": nb(vm) if a in ANNEES_ETIQUETEES else None,
        "declared_t": r(float(the.loc[a, "quantite_t"]), 3),
        "mirror_t": r(float(the.loc[a, "miroir_quantite_t"]), 3),
        "declared_usd_kg": r(float(the.loc[a, "valeur_unitaire_usd_kg_calc"]), 4),
        "mirror_usd_kg": r(float(the.loc[a, "miroir_valeur_unitaire_usd_kg_calc"]), 4),
        "china_musd": r(chine, 6),
        "china_share_pct": r(100 * chine / vm, 1),
        "note": None,
        "provisional": a == PROVISOIRE,
        "status": str(the.loc[a, "statut_annee"]),
    }
    if a == 2016:
        ligne["note"] = ("quantité miroir 2016 aberrante (3 673 t, contre 12 872 à 20 447 t les autres années) : "
                         "la valeur unitaire miroir (16,63 USD/kg) n'est pas significative")
    rows.append(ligne)
d = {x["year"]: x for x in rows}

vd_tot, vm_tot = sum(x["declared_musd"] for x in rows), sum(x["mirror_musd"] for x in rows)
china_tot = sum(x["china_musd"] for x in rows)
ratios = [x["ratio"] for x in rows]
ratio_moy = float(the.loc[2015:2025, "ratio_miroir_sur_declare_calc"].mean())

summary = {
    "ratio_mean_2015_2025": PU["the_ratio_miroir_moy_2015_2025"],           # 3,2 : valeur affichée par la figure
    "ratio_mean_raw": r(ratio_moy, 4),
    "ratio_min": PU["the_ratio_miroir_min"], "ratio_min_year": min(rows, key=lambda x: x["ratio"])["year"],
    "ratio_max": PU["the_ratio_miroir_max"], "ratio_max_year": max(rows, key=lambda x: x["ratio"])["year"],
    "ratio_of_cumulative": r(vm_tot / vd_tot, 3),
    "cumulative_declared_musd": PU["the_declare_cumul_2015_2025_musd"],      # 225
    "cumulative_mirror_musd": PU["the_miroir_cumul_2015_2025_musd"],         # 725
    "cumulative_gap_musd": PU["the_ecart_cumul_2015_2025_musd"],             # 499 (≠ 725 − 225 : arrondis)
    "cumulative_declared_musd_raw": r(vd_tot, 3), "cumulative_mirror_musd_raw": r(vm_tot, 3),
    "cumulative_gap_musd_raw": r(vm_tot - vd_tot, 3),
    "china_cumulative_share_pct": r(100 * china_tot / vm_tot, 1),
    "china_ratio_of_cumulative": r(china_tot / vd_tot, 3),
    "year_2024_range_musd": {"declared": A24["the_musd"], "mirror": PU["the_miroir_musd"]["2024"]},
}

labels = {
    "y_axis": "millions de dollars US courants",
    "series_mirror": "déclaré par les\nexportateurs (Chine…)",
    "series_declared": "déclaré par la\nMauritanie",
    "gap": f"Écart moyen 2015–2025 : valeur × {nb(PU['the_ratio_miroir_moy_2015_2025'], 1)}",
}

# Texte de la slide d'origine (hors slide Canva) : sous-titre, source et encadré « Ce qu'il faut retenir »
original = {
    "origin": "livrables/ATAY_presentation.pptx, slide 12 (src/05_presentation.py) ; ABSENT de la slide Canva 19",
    "subtitle": "Valeur du thé échangé avec la Mauritanie selon le déclarant, millions USD courants, 2015–2025 (2025* provisoire)",
    "source": "UN Comtrade : importations déclarées par la Mauritanie (CAF) et exportations déclarées par les partenaires vers la "
              "Mauritanie (FOB, « données miroirs »), HS 0902. Calculs de l'auteur.",
    "kpi": {"value": f"{nb(PU['the_ecart_cumul_2015_2025_musd'])} M", "label": "USD d'écart cumulé 2015–2025 (miroir − déclaré)"},
    "points": [
        {"lead": "Mêmes tonnes, pas même prix :",
         "text": f"2024 : {nb(A24['the_t'])} t déclarées ici, {nb(PU['chine_miroir_quantite_2024_t'])} t côté chinois ; "
                 f"{nb(PU['the_vu_moy_2015_2025'], 1)} USD/kg déclarés contre ≈ {nb(PU['chine_miroir_vu_moy_2015_2025'], 1)} USD/kg côté chinois."},
        {"lead": "Anomalie :", "text": "une valeur CAF (à l'arrivée) devrait dépasser la valeur FOB (au départ)."},
        {"lead": "Conséquence :",
         "text": f"la facture réelle du thé 2024 se situe entre {nb(A24['the_musd'])} et {nb(PU['the_miroir_musd']['2024'])} M USD."},
    ],
}

src_fig = SRC_FIG.read_text(encoding="utf-8")
code_fig = code_fonction(src_fig, FONCTION)

CHART_BOX = boite_image_canva()
W_PNG, H_PNG, AX_PNG, PNG_NEUF = geometrie_png(FONCTION)
SX, SY = CHART_BOX["w"] / W_PNG, CHART_BOX["h"] / H_PNG   # px de scène par px du PNG (≈ 0,7433)
K_PX = SX * 220 / 72                                      # px de scène par point de la figure (≈ 2,2713)
PLOT_BOX = {"x0": round(CHART_BOX["x"] + AX_PNG[0] * SX, 1), "x1": round(CHART_BOX["x"] + AX_PNG[1] * SX, 1),
            "yTop": round(CHART_BOX["y"] + AX_PNG[2] * SY, 1), "yBottom": round(CHART_BOX["y"] + AX_PNG[3] * SY, 1)}

meta = {
    "id": ID, "canva": CANVA, "figure": FIGURE,
    "title": TITRE,
    "canvaChartBox": CHART_BOX,                        # position/taille de l'image sur la slide (px de scène 1920×1080)
    "canvaPlotBox": PLOT_BOX,                          # boîte des axes sur la slide : x0→x1 = 2014,5→2027,8 ; yBottom = 0 ; yTop = 100 (M USD) ; relue sur le PNG
    "ptToScenePx": round(K_PX, 4),                     # 1 pt de la figure = 2,2713 px de scène (tailles de police : pt × ptToScenePx)
    "unit": "millions de dollars US courants (M USD)",
    "years": ANS, "provisional_year": PROVISOIRE, "labelled_years": list(ANNEES_ETIQUETEES),
    "axes": {
        "x": {"domain": [2014.5, 2027.8], "tick_labels": label_annee(ANS, PROVISOIRE)},
        "y": {"domain": [0, 100], "ticks": [0, 20, 40, 60, 80, 100]},
    },
    "series": [
        {"id": "mirror", "field": "mirror_musd", "label": labels["series_mirror"]},
        {"id": "declared", "field": "declared_musd", "label": labels["series_declared"]},
    ],
    "sources": [
        {"file": "data_prep/commerce_annuel.csv", "filter": "produit == 'the', annee 2015–2025",
         "columns": ["valeur_usd", "miroir_valeur_usd", "quantite_t", "miroir_quantite_t", "valeur_unitaire_usd_kg_calc",
                     "miroir_valeur_unitaire_usd_kg_calc", "ratio_miroir_sur_declare_calc", "statut_annee"]},
        {"file": "data_prep/miroir_par_pays.csv", "filter": "produit == 'the', pays == 'Chine'", "columns": ["valeur_usd"],
         "note": "part de la Chine dans la valeur miroir (champs china_*, non affichés par la figure)"},
        {"file": "data_prep/resultats.json",
         "keys": ["prix_unitaires.the_ratio_miroir_moy_2015_2025", "prix_unitaires.the_ratio_miroir_min", "prix_unitaires.the_ratio_miroir_max",
                  "prix_unitaires.the_miroir_musd", "prix_unitaires.the_miroir_cumul_2015_2025_musd",
                  "prix_unitaires.the_declare_cumul_2015_2025_musd", "prix_unitaires.the_ecart_cumul_2015_2025_musd",
                  "facture.the_musd", "annee_reference.2024.{the_t, the_musd}"]},
    ],
    "notes": [
        "Le ratio de la figure (× 3,2) porte sur la VALEUR en dollars, pas sur les tonnes : les tonnes sont du même ordre de grandeur.",
        "« Chine… » : la Chine fournit 97 à 99 % de la valeur miroir chaque année ; mirror_musd cumule tous les exportateurs.",
        "L'écart cumulé de 499 M USD est calculé sur les valeurs exactes : ne pas le recalculer avec 725 − 225 (= 500).",
        "2016 : la quantité miroir (3 673 t) est aberrante ; ne pas afficher la valeur unitaire miroir de 2016.",
        "Seules les années 2015, 2020 et 2025 portent des étiquettes de valeur dans la figure.",
        "2025 est provisoire (publication récente, révisable) : la figure ne le signale que par « 2025* » sur l'axe.",
    ],
    "generated": datetime.date.today().isoformat(),
    "script": f"tools/data/build_{ID}.py",
    "figure_code": {"file": "src/04_graphiques.py", "function": FONCTION,
                    "sha256_12": hashlib.sha256(code_fig.encode("utf-8")).hexdigest()[:12]},
}

DATA = {
    "meta": meta,
    "rows": rows,
    "summary": summary,
    "labels": labels,
    "original": original,
}

# ---------------------------------------------------------------------------
# 3. Écriture de data/miroir.js
# ---------------------------------------------------------------------------
ENTETE = f"""/* ATAY — données de la slide « {ID} » (Canva {CANVA}) : {TITRE}
   Figure d'origine : figures/{FIGURE}.png (fonction {FONCTION}() de src/04_graphiques.py).
   Généré par tools/data/build_{ID}.py le {meta['generated']} — NE PAS MODIFIER À LA MAIN (relancer le script).
   Sources et colonnes :
     - data_prep/commerce_annuel.csv (produit == 'the', 2015–2025) : valeur_usd (déclaré par la Mauritanie), miroir_valeur_usd
       (déclaré par les partenaires), quantite_t, miroir_quantite_t, valeur_unitaire_usd_kg_calc, miroir_valeur_unitaire_usd_kg_calc,
       ratio_miroir_sur_declare_calc, statut_annee
     - data_prep/miroir_par_pays.csv (produit == 'the', pays == 'Chine') : valeur_usd
     - data_prep/resultats.json : prix_unitaires.{{the_ratio_miroir_moy_2015_2025, the_ratio_miroir_min/max, the_miroir_musd,
       the_miroir_cumul_2015_2025_musd, the_declare_cumul_2015_2025_musd, the_ecart_cumul_2015_2025_musd}}, facture.the_musd,
       annee_reference['2024'].{{the_t, the_musd}}
   Lecture : rows[] = une année (declared_musd = point vert, mirror_musd = point orange, gap_musd = barre grise, valeurs brutes en
   M USD) ; declared_label / mirror_label = étiquettes de la figure (2015, 2020, 2025 seulement, null ailleurs) ; ratio = miroir /
   déclaré de l'année ; declared_t…china_share_pct = compléments d'info-bulle (NON affichés par la figure) ; summary = moyennes et
   cumuls ; labels = textes exacts de la figure (le caractère \\n sépare les lignes) ; original = textes de la slide d'origine
   absents de la slide Canva ; meta.canvaChartBox (image sur la slide, lue dans slide19.xml), meta.canvaPlotBox (boîte des axes
   sur la slide, px de scène, relue en rejouant g_the_miroir avec Agg à 220 dpi = mise en page du PNG de Canva) et meta.ptToScenePx.
   Recalcul indépendant (assertions du script) : data_brut/comtrade/mrt_world_*.json et miroir_*.json (HS 0902).
   Spécification complète : tools/reference/chart_specs/{ID}.md */
"""
CORPS = (f"(window.ATAY = window.ATAY || {{}}).data = window.ATAY.data || {{}};  "
         f"window.ATAY.data['{ID}'] = {dumps(DATA)};\n")
CORPS = CORPS.replace("\u202f", "\\u202f").replace("\u00a0", "\\u00a0")
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(ENTETE + CORPS, encoding="utf-8")
print(f"écrit : {OUT.relative_to(RACINE)}  ({OUT.stat().st_size} octets)")

# ---------------------------------------------------------------------------
# 4. ASSERTIONS
# ---------------------------------------------------------------------------
ECHECS = []


def verifier(cond, msg):
    """Enregistre et affiche une assertion ; le script se termine en erreur si l'une d'elles échoue."""
    if not cond:
        ECHECS.append(msg)
    print(("  [OK]     " if cond else "  [ÉCHEC]  ") + msg)


print("Assertions :")
# 4.1 le fichier écrit est du JSON pur et se relit à l'identique
texte = OUT.read_text(encoding="utf-8")
m = re.search(r"window\.ATAY\.data\['" + re.escape(ID) + r"'\] = (\{.*\});\s*$", texte, re.S)
relu = json.loads(m.group(1)) if m else None
verifier(relu == json.loads(json.dumps(DATA)), "data/miroir.js : contenu = JSON pur, relu à l'identique")
verifier(texte.count("(window.ATAY = window.ATAY || {}).data = window.ATAY.data || {};  window.ATAY.data['miroir'] = ") == 1,
         "enveloppe exacte du contrat (ATAY.data['miroir'])")

# 4.2 valeurs : recoupement avec resultats.json
verifier([x["year"] for x in rows] == list(range(2015, 2026)), "11 années, 2015 → 2025")
verifier(all(round(d[a]["declared_musd"], 1) == FA["the_musd"][str(a)] for a in ANS),
         "déclaré par la Mauritanie (M USD, 1 décimale) = resultats.json facture.the_musd (11/11)")
verifier(all(round(d[a]["mirror_musd"], 1) == PU["the_miroir_musd"][str(a)] for a in ANS),
         "déclaré par les exportateurs (M USD, 1 décimale) = resultats.json prix_unitaires.the_miroir_musd (11/11)")
verifier(all(abs(d[a]["declared_musd"] * 1e6 - float(the.loc[a, "valeur_usd"])) < 0.01
             and abs(d[a]["mirror_musd"] * 1e6 - float(the.loc[a, "miroir_valeur_usd"])) < 0.01 for a in ANS),
         "valeurs brutes : M USD × 1e6 = CSV au centime près (22/22)")
verifier(all(abs(d[a]["mirror_musd"] / d[a]["declared_musd"] - d[a]["ratio"]) < 1e-3 for a in ANS),
         "ratio annuel = miroir / déclaré (CSV ratio_miroir_sur_declare_calc, 11/11)")
verifier(all(d[a]["mirror_musd"] > d[a]["declared_musd"] for a in ANS) and all(abs(d[a]["gap_musd"] - (d[a]["mirror_musd"] - d[a]["declared_musd"])) < 1e-6 for a in ANS),
         "miroir > déclaré chaque année ; gap = miroir − déclaré")

# 4.3 étiquettes lues sur la figure : 15, 19, 23 (vert) et 56, 61, 85 (orange)
verifier([d[a]["declared_label"] for a in ANNEES_ETIQUETEES] == ["15", "19", "23"], "étiquettes vertes 2015, 2020, 2025 = 15, 19, 23")
verifier([d[a]["mirror_label"] for a in ANNEES_ETIQUETEES] == ["56", "61", "85"], "étiquettes orange 2015, 2020, 2025 = 56, 61, 85")
verifier(all(d[a]["declared_label"] is None and d[a]["mirror_label"] is None for a in ANS if a not in ANNEES_ETIQUETEES),
         "aucune autre étiquette de valeur (8 autres années)")
verifier(all(demi_sup(d[a]["declared_musd"], 0) == float(d[a]["declared_label"]) and demi_sup(d[a]["mirror_musd"], 0) == float(d[a]["mirror_label"])
             for a in ANNEES_ETIQUETEES), "arrondi Python = arrondi JavaScript (moitié vers le haut) pour les 6 étiquettes")
verifier(all(demi_sup(d[a]["declared_musd"], 1) == round(d[a]["declared_musd"], 1) and demi_sup(d[a]["mirror_musd"], 1) == round(d[a]["mirror_musd"], 1)
             for a in ANS), "arrondi à 1 décimale identique en Python et en JavaScript (info-bulles)")

# 4.4 titre : « 3 fois », « × 3,2 »
verifier(round(ratio_moy, 1) == PU["the_ratio_miroir_moy_2015_2025"] == 3.2, f"écart moyen = {ratio_moy:.4f} → × 3,2 (resultats.json 3.2)")
verifier(nb(PU["the_ratio_miroir_moy_2015_2025"], 0) == "3" and "3 fois" in TITRE, "titre « 3 fois » = nb(3,2 ; 0 décimale)")
verifier(labels["gap"] == "Écart moyen 2015–2025 : valeur × 3,2", "annotation noire = texte exact de la figure")
verifier(round(min(ratios), 1) == PU["the_ratio_miroir_min"] == 2.5 and round(max(ratios), 1) == PU["the_ratio_miroir_max"] == 3.7,
         "écart annuel min 2,5 (2022) et max 3,7 (2015 : 3,72 ; 2025 : 3,74)")
verifier(summary["ratio_min_year"] == 2022 and summary["ratio_max_year"] == 2025, "année du min (2022) et du max (2025)")
verifier(round(vd_tot) == 225 == PU["the_declare_cumul_2015_2025_musd"] and round(vm_tot) == 725 == PU["the_miroir_cumul_2015_2025_musd"],
         "cumuls 2015–2025 : déclaré 225 M USD, miroir 725 M USD")
verifier(round(vm_tot - vd_tot) == 499 == PU["the_ecart_cumul_2015_2025_musd"] and 725 - 225 == 500,
         "écart cumulé = 499 M USD (valeurs exactes) ; 725 − 225 = 500 serait FAUX (arrondis)")
verifier(round(summary["ratio_of_cumulative"], 1) == 3.2, "rapport des cumuls 724,6 / 225,3 = 3,2 (cohérent avec la moyenne des rapports)")

# 4.5 « La Chine » : part de la Chine dans la valeur miroir
somme_pays = mir_the.groupby("annee").valeur_usd.sum()
verifier(all(abs(somme_pays[a] - float(the.loc[a, "miroir_valeur_usd"])) < 1.0 for a in ANS),
         "miroir_valeur_usd = somme des pays de miroir_par_pays.csv (11/11, à 1 USD près)")
verifier(all(97.0 <= d[a]["china_share_pct"] <= 99.5 for a in ANS),
         f"Chine = {min(x['china_share_pct'] for x in rows)} à {max(x['china_share_pct'] for x in rows)} % de la valeur miroir chaque année")
verifier(round(summary["china_ratio_of_cumulative"], 1) == 3.2 and nb(summary["china_ratio_of_cumulative"], 0) == "3",
         f"Chine seule : {summary['china_ratio_of_cumulative']} × la valeur déclarée par la Mauritanie → « 3 fois plus » (titre) reste vrai")

# 4.6 tonnes, valeurs unitaires et texte d'origine
verifier(round(float(mir_the[(mir_the.pays == "Chine") & (mir_the.annee == 2024)].quantite_t.sum())) == PU["chine_miroir_quantite_2024_t"] == 15860,
         "2024 : 15 860 t côté chinois (miroir_par_pays.csv)")
verifier(round(d[2024]["declared_t"]) == 18339 == round(A24["the_t"]), "2024 : 18 339 t déclarées par la Mauritanie")
hors_2016 = [x["mirror_t"] / x["declared_t"] for x in rows if x["year"] != 2016]
verifier(0.7 <= min(hors_2016) and max(hors_2016) <= 1.15 and d[2016]["mirror_t"] / d[2016]["declared_t"] < 0.3,
         f"tonnes comparables (miroir/déclaré {min(hors_2016):.2f}–{max(hors_2016):.2f}) sauf 2016 ({d[2016]['mirror_t'] / d[2016]['declared_t']:.2f}) : « mêmes tonnes, pas même prix »")
verifier(d[2016]["note"] is not None and d[2016]["mirror_usd_kg"] > 10 and all(d[a]["mirror_usd_kg"] < 4.6 for a in ANS if a != 2016),
         "2016 : valeur unitaire miroir 16,63 USD/kg aberrante, signalée par `note` ; autres années 4,16–4,47")
verifier(original["points"][0]["text"] == "2024 : 18\u202f339 t déclarées ici, 15\u202f860 t côté chinois ; 1,2 USD/kg déclarés contre ≈ 4,3 USD/kg côté chinois.",
         "encadré d'origine : « Mêmes tonnes, pas même prix »")
verifier(original["points"][2]["text"] == "la facture réelle du thé 2024 se situe entre 21 et 67 M USD." and original["kpi"]["value"] == "499 M",
         "encadré d'origine : « entre 21 et 67 M USD » et « 499 M »")
verifier(d[2025]["provisional"] and d[2025]["status"].startswith("provisoire") and not d[2024]["provisional"],
         "2025 provisoire (statut_annee du CSV), 2024 définitif")

# 4.7 titre de la slide Canva (XML du PPTX) et code de la figure
t_ppt = titre_pptx()
if t_ppt is None:
    print("  [ignoré] slide19.xml introuvable : titre Canva non recoupé")
else:
    verifier(t_ppt == TITRE, f"titre = texte de ppt/slides/slide{CANVA}.xml : « {t_ppt} »")
ppt_src = SRC_PPT.read_text(encoding="utf-8")
verifier("La Chine déclare {nb(PU['the_ratio_miroir_moy_2015_2025'], 0)} fois plus de thé vendu que la Mauritanie n'en déclare acheté" in ppt_src,
         "titre d'origine présent dans src/05_presentation.py (formule nb(3,2 ; 0))")
for frag in ["déclaré par les\\nexportateurs (Chine…)", "déclaré par la\\nMauritanie", "Écart moyen 2015–2025 : valeur × {nb(R['prix_unitaires']['the_ratio_miroir_moy_2015_2025'], 1)}",
             "millions de dollars US courants", "ax.set_ylim(0, 100)", "ax.set_xlim(2014.5, 2027.8)", "for a in [2015, 2020, 2025]",
             "ax.vlines(ANS, vd, vm, color=GRIS_CL, linewidth=6, zorder=1)", "ax.scatter(ANS, vm, color=OR, s=90, zorder=3)",
             "ax.scatter(ANS, vd, color=VF, s=90, zorder=3)"]:
    verifier(frag in code_fig, f"figure ({FONCTION}) contient « {frag[:70]} »")


# 4.8 géométrie VECTORIELLE de la figure (SVG matplotlib, sans analyse de pixels) : 22 points et 11 barres grises = les données
_, (bx0, bx1, by_haut, by_bas), barres_svg, largeur_trait, points_svg = geometrie_svg()
x_annee = lambda px: meta["axes"]["x"]["domain"][0] + (px - bx0) / (bx1 - bx0) * (meta["axes"]["x"]["domain"][1] - meta["axes"]["x"]["domain"][0])
y_valeur = lambda py: meta["axes"]["y"]["domain"][0] + (by_bas - py) / (by_bas - by_haut) * (meta["axes"]["y"]["domain"][1] - meta["axes"]["y"]["domain"][0])
verifier(len(points_svg["orange"]) == len(points_svg["vert"]) == len(barres_svg) == 11, "SVG : 11 points orange, 11 points verts, 11 barres grises")
verifier(all(abs(x_annee(px) - a) < 1e-4 and abs(y_valeur(py) - d[a]["mirror_musd"]) < 1e-3 for (px, py), a in zip(points_svg["orange"], ANS)),
         "SVG : les 11 points orange sont sur (année ; valeur des exportateurs), écart < 0,001 M USD")
verifier(all(abs(x_annee(px) - a) < 1e-4 and abs(y_valeur(py) - d[a]["declared_musd"]) < 1e-3 for (px, py), a in zip(points_svg["vert"], ANS)),
         "SVG : les 11 points verts sont sur (année ; valeur déclarée par la Mauritanie), écart < 0,001 M USD")
verifier(all(abs(x_annee(b[0][0]) - a) < 1e-4 and abs(y_valeur(b[0][1]) - d[a]["declared_musd"]) < 1e-3 and abs(y_valeur(b[1][1]) - d[a]["mirror_musd"]) < 1e-3
             for b, a in zip(barres_svg, ANS)), "SVG : chaque barre grise va du point vert au point orange de son année")
verifier(largeur_trait == {"6"}, "SVG : barres grises de 6 pt d'épaisseur (13,6 px de scène)")
verifier([W_PNG, H_PNG] == [1848, 1001] and PNG_NEUF == (RACINE / "figures" / f"{FIGURE}.png").read_bytes(),
         f"le PNG du dépôt (1 848 × 1 001) est IDENTIQUE à celui que produit le code actuel de {FONCTION} (figure à jour)")
verifier(PLOT_BOX == {"x0": 387.7, "x1": 1604.6, "yTop": 221.0, "yBottom": 904.0} and abs(K_PX - 2.2713) < 1e-4,
         f"boîte du tracé sur la slide (relue sur le PNG) : {PLOT_BOX} (1 pt = {K_PX:.4f} px) ; image {CHART_BOX}")


# 4.9 recalcul INDÉPENDANT depuis les fichiers Comtrade bruts (sans passer par data_prep/)
def comtrade_brut(motif):
    lignes = []
    for f in sorted((RACINE / "data_brut" / "comtrade").glob(motif)):
        lignes += json.loads(f.read_text(encoding="utf-8"))["data"]
    return pd.DataFrame(lignes)


brut_decl = comtrade_brut("mrt_world_*.json")
brut_decl = brut_decl[(brut_decl.cmdCode == "0902") & (brut_decl.flowCode == "M")].groupby("refYear").primaryValue.sum() / 1e6     # CAF, déclaré par la Mauritanie
brut_mir = comtrade_brut("miroir_*.json")
brut_mir = brut_mir[(brut_mir.cmdCode == "0902") & (brut_mir.flowCode == "X")].groupby("refYear").primaryValue.sum() / 1e6          # FOB, déclaré par les partenaires
verifier(all(abs(brut_decl[a] - d[a]["declared_musd"]) < 1e-6 and abs(brut_mir[a] - d[a]["mirror_musd"]) < 1e-6 for a in ANS),
         "recalcul brut (Comtrade, HS 0902) : valeur déclarée par la Mauritanie et valeur miroir = data/miroir.js pour les 11 années (22/22, écart < 1e-6 M USD)")
verifier(round(float((brut_mir.loc[2015:2025] / brut_decl.loc[2015:2025]).mean()), 1) == 3.2 and round(float(brut_mir.loc[2015:2025].sum() / brut_decl.loc[2015:2025].sum()), 1) == 3.2,
         "recalcul brut : moyenne des rapports annuels = 3,2 et rapport des cumuls = 3,2")
verifier(round(float(brut_mir.loc[2015:2025].sum() - brut_decl.loc[2015:2025].sum())) == 499, "recalcul brut : écart cumulé 2015–2025 = 499 M USD")


# 4.10 chargement du fichier dans Node (vm), comme le fera index.html
def charger_avec_node():
    node = shutil.which("node")
    if not node:
        print("  [ignoré] node introuvable : chargement vm non testé")
        return
    code = ("const vm=require('vm'),fs=require('fs');const c={};c.window=c;vm.createContext(c);"
            f"vm.runInContext(fs.readFileSync({json.dumps(str(OUT))},'utf8'),c);"
            f"const d=c.ATAY.data['{ID}'];"
            "console.log(JSON.stringify({rows:d.rows.length,mirror_label_2025:d.rows[10].mirror_label,keys:Object.keys(d)}));")
    res = subprocess.run([node, "-e", code], capture_output=True, text=True)
    verifier(res.returncode == 0 and '"mirror_label_2025":"85"' in res.stdout, "chargement dans Node (vm) : " + (res.stdout.strip() or res.stderr.strip()))


charger_avec_node()

print()
if ECHECS:
    print(f"ÉCHEC : {len(ECHECS)} assertion(s) en défaut :")
    for e in ECHECS:
        print("  -", e)
    sys.exit(1)
print("Toutes les assertions sont satisfaites.")
