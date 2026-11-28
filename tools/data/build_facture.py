#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Construit presentation_web/data/facture.js  (slide Canva 18).

Titre Canva : « La facture thé + sucre a presque doublé entre 2020 et 2024 : 352 M USD ».
Figure d'origine : figures/f10_facture.png, produite par g_facture() dans src/04_graphiques.py
(barres empilées thé + sucre, millions de dollars US courants, 2015-2025*, rupture de série en 2020).

Principe : la figure trace directement les colonnes valeur_usd / 1e6 de data_prep/commerce_annuel.csv (aucun arrondi
avant le tracé) et n'arrondit que les étiquettes de total (2020-2025, entier). Ce script garde les valeurs brutes en
millions de dollars (9 décimales = au dollar près) et fabrique les étiquettes avec la même fonction nb().

ATTENTION : la figure d'origine et l'image Canva n'ont AUCUNE hachure (le code dit « sucre : toujours même couleur,
sans hachures »). Le script oral et la consigne parlent de barres hachurées avant 2020 : c'est un reste d'une
version antérieure. Une assertion détecte tout retour de hachures dans le code de la figure.

Le script se termine par des ASSERTIONS qui recoupent les chiffres-clés avec resultats.json (facture,
decomposition_sucre_2020_2024, annee_reference), le titre de la slide Canva (ppt/slides/slide18.xml), le code de la
figure et le PNG (hauteur de chaque barre relue sur figures/f10_facture.png).

Lancement (depuis n'importe où) :
  /home/mady/Documents/cours/datastory-telling/project/.venv/bin/python \
      /home/mady/Documents/cours/datastory-telling/project/atay-datastory/presentation_web/tools/data/build_facture.py [--strict]
  (--strict : une divergence de position sur le PNG devient une erreur au lieu d'un simple avertissement)
"""
import datetime
import hashlib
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

ID = "facture"
CANVA = 18
FIGURE = "f10_facture"
FONCTION = "g_facture"
RACINE = Path(__file__).resolve().parents[3]          # .../atay-datastory
PREP = RACINE / "data_prep"
WEB = RACINE / "presentation_web"
OUT = WEB / "data" / f"{ID}.js"
SLIDE_XML = WEB / "tools" / "reference" / "pptx_unzipped" / "ppt" / "slides" / f"slide{CANVA}.xml"
SRC_FIG = RACINE / "src" / "04_graphiques.py"
SRC_PPT = RACINE / "src" / "05_presentation.py"
PNG = RACINE / "figures" / f"{FIGURE}.png"
STRICT = "--strict" in sys.argv

# Texte du titre exactement comme dans la slide Canva (vérifié par assertion contre le XML du PPTX)
TITRE = "La facture thé + sucre a presque doublé entre 2020 et 2024 : 352 M USD"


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
    """Texte de la slide Canva (les 'runs' du XML sont recollés)."""
    if not SLIDE_XML.exists():
        return None
    t = etree.parse(str(SLIDE_XML))
    return "".join(x.text or "" for x in t.iter("{http://schemas.openxmlformats.org/drawingml/2006/main}t"))


# ---------------------------------------------------------------------------
# 1. Lecture des sources
# ---------------------------------------------------------------------------
com = pd.read_csv(PREP / "commerce_annuel.csv")
the = com[com.produit == "the"].set_index("annee")
suc = com[com.produit == "sucre"].set_index("annee")
R = json.loads((PREP / "resultats.json").read_text(encoding="utf-8"))
FA, DEC, A24 = R["facture"], R["decomposition_sucre_2020_2024"], R["annee_reference"]["2024"]

ANS = list(range(2015, 2026))
PROVISOIRE = 2025
RUPTURE = 2020          # la figure trace la rupture à x = 2019,5 (entre 2019 et 2020)

# ---------------------------------------------------------------------------
# 2. Lignes annuelles (millions de dollars US courants)
# ---------------------------------------------------------------------------
rows = []
for a in ANS:
    vt, vs = float(the.loc[a, "valeur_usd"]) / 1e6, float(suc.loc[a, "valeur_usd"]) / 1e6
    etiquette = nb(vt + vs) if a >= RUPTURE else None        # la figure n'étiquette que 2020-2025
    rows.append({
        "year": a,
        "tea_musd": r(vt, 9),
        "sugar_musd": r(vs, 9),
        "total_musd": r(vt + vs, 9),
        "total_label": etiquette,
        "total_label_bold": a == 2024,
        "sugar_comparable": str(suc.loc[a, "comparabilite_valeur"]) == "comparable",
        "provisional": a == PROVISOIRE,
        "status": str(suc.loc[a, "statut_annee"]),
    })
tot = {x["year"]: x["total_musd"] for x in rows}

labels = {
    "y_axis": "millions de dollars US courants",
    "break": "rupture de série\nen 2020",
    "caveat": "valeurs du sucre\nsous-évaluées\n(non comparables)",
    "tea": "thé",
    "sugar": "sucre",
}

growth = {"from_year": 2020, "to_year": 2024,
          "total_from_musd": tot[2020], "total_to_musd": tot[2024],
          "ratio": r(tot[2024] / tot[2020], 4), "increase_pct": r(100 * (tot[2024] / tot[2020] - 1), 3)}
decomposition = {
    "total_change_musd": DEC["variation_totale_musd"], "volume_effect_musd": DEC["effet_volume_musd"],
    "price_effect_musd": DEC["effet_prix_musd"], "price_share_pct": DEC["part_effet_prix_pct"],
    "volume_change_pct": DEC["variation_volume_pct"], "unit_price_change_pct": DEC["variation_prix_unitaire_pct"],
    "method": DEC["methode"],
}
mru_2024 = {"tea_mds": A24["the_mds_mru"], "sugar_mds": A24["sucre_mds_mru"],
            "total_mds": round(A24["the_mds_mru"] + A24["sucre_mds_mru"], 2)}
cumul = {"sugar_musd": FA["sucre_cumul_2020_2025_musd"], "tea_musd": FA["the_cumul_2020_2025_musd"],
         "sugar_x_tea": FA["sucre_x_the_2020_2025"]}

# Texte de la slide d'origine (hors slide Canva) : sous-titre, source et encadré « Ce qu'il faut retenir »
SRC_CT = "UN Comtrade, déclarations de la Mauritanie (HS 0902, 1701), consulté le 16/11/2026"
original = {
    "origin": "livrables/ATAY_presentation.pptx, slide 10 (src/05_presentation.py) ; ABSENT de la slide Canva 18",
    "subtitle": "Valeur des importations de thé et de sucre, millions USD courants, 2015–2025 (2025* provisoire) ; "
                "avant 2020 : valeurs du sucre non comparables",
    "source": SRC_CT + " (valeurs CAF déclarées, USD courants) ; conversion en MRU : taux FAOSTAT. "
              "Décomposition volume/prix calculée par l'auteur.",
    "kpi": {"value": f"{nb(DEC['part_effet_prix_pct'])} %", "label": "de la hausse du sucre 2020→2024 due aux prix"},
    "points": [
        {"lead": "2024 :", "text": f"{nb(A24['sucre_mds_mru'] + A24['the_mds_mru'], 1)} milliards de MRU, "
                                   f"dont {nb(A24['sucre_musd'])} M USD pour le sucre."},
        {"lead": "Effets :", "text": f"volume +{nb(DEC['variation_volume_pct'])} %, prix unitaire "
                                     f"+{nb(DEC['variation_prix_unitaire_pct'])} % "
                                     f"(+{nb(DEC['effet_prix_musd'])} M USD sur +{nb(DEC['variation_totale_musd'])})."},
        {"lead": "Cumul 2020–2025 :", "text": f"sucre {nb(FA['sucre_cumul_2020_2025_musd'])} M USD, "
                                              f"{nb(FA['sucre_x_the_2020_2025'])} × la facture du thé."},
    ],
}

src_fig = SRC_FIG.read_text(encoding="utf-8")
code_fig = code_fonction(src_fig, FONCTION)

meta = {
    "id": ID, "canva": CANVA, "figure": FIGURE,
    "title": TITRE,
    "unit": "millions de dollars US courants (M USD)",
    "years": ANS, "provisional_year": PROVISOIRE, "series_break_year": RUPTURE, "series_break_x": 2019.5,
    "axes": {
        "x": {"domain": [2013.9, 2025.6], "tick_labels": label_annee(ANS, PROVISOIRE), "bar_width": 0.7},
        "y": {"domain": [0, 380], "ticks": list(range(0, 351, 50))},
    },
    "series": [
        {"id": "tea", "field": "tea_musd", "label": labels["tea"], "stack_order": 0},
        {"id": "sugar", "field": "sugar_musd", "label": labels["sugar"], "stack_order": 1},
    ],
    "sources": [
        {"file": "data_prep/commerce_annuel.csv", "filter": "produit in ('the','sucre'), annee 2015–2025",
         "columns": ["valeur_usd", "comparabilite_valeur", "statut_annee"]},
        {"file": "data_prep/resultats.json",
         "keys": ["facture.sucre_cumul_2020_2025_musd", "facture.the_cumul_2020_2025_musd", "facture.sucre_x_the_2020_2025",
                  "decomposition_sucre_2020_2024.*", "annee_reference.2024.{the_musd, sucre_musd, the_mds_mru, sucre_mds_mru}"]},
    ],
    "notes": [
        "Barres empilées : thé en bas (#086536), sucre au-dessus (#6E963D), du zéro ; AUCUNE hachure dans la figure d'origine.",
        "Les étiquettes de total n'existent que pour 2020–2025 ; seule celle de 2024 (352) est en gras.",
        "Avant 2020 (rupture de série), les valeurs du sucre sont sous-évaluées : sugar_comparable = false.",
        "2025 est provisoire (publication récente, révisable) : la figure ne le signale que par « 2025* » sur l'axe.",
        "total_musd = tea_musd + sugar_musd (valeurs brutes) ; 2020 : 183,73 ; 2024 : 351,83 ; rapport 1,915 (« presque doublé », +91,5 %).",
    ],
    "generated": datetime.date.today().isoformat(),
    "script": f"tools/data/build_{ID}.py",
    "figure_code": {"file": "src/04_graphiques.py", "function": FONCTION,
                    "sha256_12": hashlib.sha256(code_fig.encode("utf-8")).hexdigest()[:12]},
}

DATA = {
    "meta": meta,
    "rows": rows,
    "labels": labels,
    "details": {"growth_2020_2024": growth, "decomposition_sucre_2020_2024": decomposition,
                "mru_2024_mds": mru_2024, "cumul_2020_2025": cumul},
    "original": original,
}

# ---------------------------------------------------------------------------
# 3. Écriture de data/facture.js
# ---------------------------------------------------------------------------
ENTETE = f"""/* ATAY — données de la slide « {ID} » (Canva {CANVA}) : {TITRE}
   Figure d'origine : figures/{FIGURE}.png (fonction {FONCTION}() de src/04_graphiques.py).
   Généré par tools/data/build_{ID}.py le {meta['generated']} — NE PAS MODIFIER À LA MAIN (relancer le script).
   Sources et colonnes :
     - data_prep/commerce_annuel.csv (produit == 'the' puis 'sucre', 2015–2025) : valeur_usd (÷ 1e6 = millions USD),
       comparabilite_valeur, statut_annee
     - data_prep/resultats.json : facture.{{sucre_cumul_2020_2025_musd, the_cumul_2020_2025_musd, sucre_x_the_2020_2025}},
       decomposition_sucre_2020_2024.*, annee_reference['2024'].{{the_musd, sucre_musd, the_mds_mru, sucre_mds_mru}}
   Lecture : rows[] = une barre par année (tea_musd en bas, sugar_musd au-dessus, total_musd = somme ; valeurs brutes en M USD) ;
   total_label = étiquette de la figure (2020–2025, entier, null avant) ; sugar_comparable = false avant la rupture de 2020 ;
   labels = textes exacts de la figure (le caractère \\n sépare les lignes) ; details = chiffres de l'encadré d'origine (absents de
   la slide Canva, utiles aux info-bulles) ; original = textes de la slide d'origine absents de la slide Canva.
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
verifier(relu == json.loads(json.dumps(DATA)), "data/facture.js : contenu = JSON pur, relu à l'identique")
verifier(texte.count("(window.ATAY = window.ATAY || {}).data = window.ATAY.data || {};  window.ATAY.data['facture'] = ") == 1,
         "enveloppe exacte du contrat (ATAY.data['facture'])")

# 4.2 couverture, valeurs et recoupement avec resultats.json
d = {x["year"]: x for x in rows}
verifier([x["year"] for x in rows] == list(range(2015, 2026)), "11 années, 2015 → 2025")
verifier(all(round(d[a]["tea_musd"], 1) == FA["the_musd"][str(a)] for a in ANS),
         "thé (M USD, 1 décimale) = resultats.json facture.the_musd (11/11)")
verifier(all(round(d[a]["sugar_musd"], 1) == FA["sucre_musd"][str(a)] for a in ANS),
         "sucre (M USD, 1 décimale) = resultats.json facture.sucre_musd (11/11)")
verifier(all(abs(d[a]["total_musd"] - d[a]["tea_musd"] - d[a]["sugar_musd"]) < 1e-6 for a in ANS), "total = thé + sucre")
verifier(all(abs(d[a]["tea_musd"] * 1e6 - float(the.loc[a, "valeur_usd"])) < 0.01 for a in ANS)
         and all(abs(d[a]["sugar_musd"] * 1e6 - float(suc.loc[a, "valeur_usd"])) < 0.01 for a in ANS),
         "valeurs brutes : M USD × 1e6 = valeur_usd du CSV au centime près")

# 4.3 étiquettes de total lues sur la figure : 184, 190, 320, 324, 352 (gras), 265
attendu = {2020: "184", 2021: "190", 2022: "320", 2023: "324", 2024: "352", 2025: "265"}
verifier({a: d[a]["total_label"] for a in range(2020, 2026)} == attendu,
         "étiquettes 2020–2025 = 184, 190, 320, 324, 352, 265 (figure et image Canva)")
verifier(all(d[a]["total_label"] is None for a in range(2015, 2020)), "aucune étiquette de total avant 2020")
verifier([a for a in ANS if d[a]["total_label_bold"]] == [2024], "seule l'étiquette 2024 est en gras")
verifier(all(demi_sup(d[a]["total_musd"], 0) == float(d[a]["total_label"]) for a in range(2020, 2026)),
         "arrondi Python = arrondi JavaScript (moitié vers le haut) pour les 6 étiquettes : pas de risque de décalage")
verifier(all(demi_sup(d[a]["tea_musd"], 1) == round(d[a]["tea_musd"], 1) and demi_sup(d[a]["sugar_musd"], 1) == round(d[a]["sugar_musd"], 1)
             for a in ANS), "arrondi à 1 décimale identique en Python et en JavaScript (info-bulles)")

# 4.4 titre : 352 M USD et « presque doublé »
verifier(nb(A24["sucre_musd"] + A24["the_musd"]) == "352" and nb(tot[2024]) == "352" and "352 M USD" in TITRE,
         "titre « 352 M USD » = 330,4 + 21,4 (resultats.json) = 351,83 (brut)")
verifier(1.8 < growth["ratio"] < 2.0 and growth["increase_pct"] > 85,
         f"« presque doublé » : 351,83 / 183,73 = {growth['ratio']} (+{growth['increase_pct']} %)")
verifier(round(growth["increase_pct"]) == 91 and round(growth["increase_pct"], 1) == 91.5,
         "+91,487 % : arrondi à l'entier = 91 % (mais « 91,5 » arrondi ensuite à l'entier donnerait 92 : calculer depuis total_musd, jamais depuis une valeur déjà arrondie)")
verifier(nb(tot[2020]) == "184" and nb(tot[2024]) == "352", "2020 : 184 ; 2024 : 352 (début et fin de la comparaison du titre)")
verifier(max(tot, key=tot.get) == 2024 and tot[2025] < tot[2024], "2024 est le maximum de la série ; 2025* (provisoire) est plus bas : 265")
verifier(all(tot[a] < 80 for a in range(2015, 2020)), "avant 2020 : totaux < 80 M USD (barres basses, non comparables)")

# 4.5 décomposition volume/prix et chiffres de l'encadré d'origine
q0, q1 = float(suc.loc[2020, "quantite_t"]) * 1000, float(suc.loc[2024, "quantite_t"]) * 1000
u0, u1 = float(suc.loc[2020, "valeur_unitaire_usd_kg_calc"]), float(suc.loc[2024, "valeur_unitaire_usd_kg_calc"])
dv, dp = (q1 - q0) * u0 / 1e6, (u1 - u0) * q1 / 1e6
verifier(round(dv + dp, 1) == DEC["variation_totale_musd"] == round(d[2024]["sugar_musd"] - d[2020]["sugar_musd"], 1),
         f"effet volume ({dv:.1f}) + effet prix ({dp:.1f}) = variation du sucre 2020→2024 ({DEC['variation_totale_musd']} M USD)")
verifier(round(dv, 1) == DEC["effet_volume_musd"] and round(dp, 1) == DEC["effet_prix_musd"],
         "effets volume 37,0 et prix 129,2 recalculés depuis le CSV")
verifier(round(100 * dp / (dv + dp)) == DEC["part_effet_prix_pct"] == 78, "part de l'effet prix = 78 % (KPI d'origine)")
verifier(round(100 * (q1 / q0 - 1)) == DEC["variation_volume_pct"] == 23 and round(100 * (u1 / u0 - 1)) == DEC["variation_prix_unitaire_pct"] == 64,
         "volume +23 %, prix unitaire +64 % recalculés depuis le CSV")
verifier(round(float(suc.loc[2020:2025, "valeur_usd"].sum()) / 1e6) == FA["sucre_cumul_2020_2025_musd"] == 1503
         and round(float(the.loc[2020:2025, "valeur_usd"].sum()) / 1e6) == FA["the_cumul_2020_2025_musd"] == 133,
         "cumul 2020–2025 : sucre 1 503 M USD, thé 133 M USD recalculés depuis le CSV")
verifier(FA["sucre_x_the_2020_2025"] == 11 and round(1503 / 133) == 11, "sucre = 11 × la facture du thé sur 2020–2025")
verifier(nb(mru_2024["total_mds"], 1) == "13,9", "2024 : 13,9 milliards de MRU (0,85 + 13,09) (texte d'origine et script oral)")
verifier(original["points"][0]["text"] == "13,9 milliards de MRU, dont 330 M USD pour le sucre.", "encadré d'origine : ligne « 2024 »")
verifier(original["points"][1]["text"] == "volume +23 %, prix unitaire +64 % (+129 M USD sur +166).", "encadré d'origine : ligne « Effets »")
verifier(original["points"][2]["text"] == "sucre 1\u202f503 M USD, 11 × la facture du thé.", "encadré d'origine : ligne « Cumul 2020–2025 »")

# 4.6 comparabilité (rupture de série) et statut provisoire
verifier(all(not d[a]["sugar_comparable"] for a in range(2015, 2020)) and all(d[a]["sugar_comparable"] for a in range(2020, 2026)),
         "CSV : sucre non comparable 2015–2019, comparable 2020–2025")
verifier(the["comparabilite_valeur"].loc[2015:2025].eq("comparable").all(), "CSV : thé comparable sur toute la période")
verifier(d[2025]["provisional"] and d[2025]["status"].startswith("provisoire") and not d[2024]["provisional"],
         "2025 provisoire (statut_annee du CSV), 2024 définitif")

# 4.7 titre de la slide Canva (XML du PPTX) et code de la figure
t_ppt = titre_pptx()
if t_ppt is None:
    print("  [ignoré] slide18.xml introuvable : titre Canva non recoupé")
else:
    verifier(t_ppt == TITRE, f"titre = texte de ppt/slides/slide{CANVA}.xml : « {t_ppt} »")
ppt_src = SRC_PPT.read_text(encoding="utf-8")
verifier("La facture thé + sucre a presque doublé entre 2020 et 2024 : {nb(A24['sucre_musd'] + A24['the_musd'])} M USD" in ppt_src,
         "titre d'origine présent dans src/05_presentation.py (formule 330,4 + 21,4)")
for frag in ["rupture de série\\nen 2020", "valeurs du sucre\\nsous-évaluées\\n(non comparables)", '"sucre"', '"thé"',
             "millions de dollars US courants", "ax.set_ylim(0, 380)", "ax.set_xlim(2013.9, 2025.6)",
             "ax.axvline(2019.5", "for a in range(2020, 2026)", 'fontweight="bold" if a == 2024', "width=0.7"]:
    verifier(frag in code_fig, f"figure ({FONCTION}) contient « {frag} »")
verifier("hatch" not in code_fig and "sans hachures" in code_fig,
         "figure SANS hachures (le script oral et la consigne parlent de hachures : reste d'une version antérieure)")


# 4.8 lecture des pixels du PNG d'origine : hauteur de chaque barre (thé puis total)
def verifier_png():
    try:
        import numpy as np
        from PIL import Image
    except ImportError:
        print("  [ignoré] Pillow/numpy absents : contrôle sur le PNG non fait")
        return
    if not PNG.exists():
        print("  [ignoré] PNG introuvable : contrôle non fait")
        return
    A = np.asarray(Image.open(PNG).convert("RGBA")).astype(int)
    col = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)])
    the_m = (np.abs(A[:, :, :3] - col("#086536")).max(axis=2) <= 10) & (A[:, :, 3] > 200)
    suc_m = (np.abs(A[:, :, :3] - col("#6E963D")).max(axis=2) <= 10) & (A[:, :, 3] > 200)
    # étalonnage du PNG 1848×1001 mesuré sur la figure : centre des barres et ordonnées en pixels
    X = lambda a: 292.25 + (a - 2015) * 145.877
    Y = lambda v: 940.06 - 2.4491 * v
    pire, manques = 0.0, 0
    for a in ANS:
        c = int(round(X(a) - 38))                     # colonne dans la barre, à l'écart du libellé blanc « sucre »
        yt, ys = np.where(the_m[:, c])[0], np.where(suc_m[:, c])[0]
        if len(yt) == 0 or len(ys) == 0:
            manques += 1
            continue
        pire = max(pire, abs(yt.min() - Y(d[a]["tea_musd"])), abs(ys.min() - Y(d[a]["total_musd"])))
    ok = manques == 0 and pire <= 2.0
    msg = f"PNG {FIGURE}.png : 22/22 hauteurs (thé et total de 11 barres) retrouvées, écart max {pire:.1f} px sur 1001 px"
    if ok:
        verifier(True, msg)
    elif STRICT:
        verifier(False, msg + f" (manquants : {manques})")
    else:
        print(f"  [ATTENTION] {msg} (manquants : {manques}) — la figure a peut-être changé : revoir la spec")


verifier_png()


# 4.9 chargement du fichier dans Node (vm), comme le fera index.html
def charger_avec_node():
    node = shutil.which("node")
    if not node:
        print("  [ignoré] node introuvable : chargement vm non testé")
        return
    code = ("const vm=require('vm'),fs=require('fs');const c={};c.window=c;vm.createContext(c);"
            f"vm.runInContext(fs.readFileSync({json.dumps(str(OUT))},'utf8'),c);"
            f"const d=c.ATAY.data['{ID}'];"
            "console.log(JSON.stringify({rows:d.rows.length,label_2024:d.rows[9].total_label,keys:Object.keys(d)}));")
    res = subprocess.run([node, "-e", code], capture_output=True, text=True)
    verifier(res.returncode == 0 and '"label_2024":"352"' in res.stdout, "chargement dans Node (vm) : " + (res.stdout.strip() or res.stderr.strip()))


charger_avec_node()

print()
if ECHECS:
    print(f"ÉCHEC : {len(ECHECS)} assertion(s) en défaut :")
    for e in ECHECS:
        print("  -", e)
    sys.exit(1)
print("Toutes les assertions sont satisfaites.")
