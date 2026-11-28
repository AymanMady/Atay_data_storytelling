#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Construit presentation_web/data/prix-2020.js  (slide Canva 17).

Titre Canva : « Avant 2020, le sucre était déclaré 2,6 fois moins cher que le cours mondial ».
Figure d'origine : figures/f11_prix_sucre.png, produite par g_prix_sucre() dans src/04_graphiques.py
(prix unitaire déclaré à l'import du sucre vs prix mondial du sucre brut, USD par tonne, 2016-2025).

Principe : la figure d'origine TRACE les valeurs arrondies de resultats.json (prix_unitaires.sucre_vu_usd_t et
sucre_monde_usd_t, entiers en USD/t). Ce script reprend ces valeurs telles quelles (champs `declared_usd_t`,
`world_usd_t` : ce qu'il faut tracer et afficher) et garde à côté les valeurs brutes recalculées depuis les CSV
(`*_raw`) pour les info-bulles et pour la relecture. Les textes de la figure sont fabriqués avec les mêmes
formules que la figure (nb(), arrondis) puis vérifiés par rapport au code source de la figure.

Le script se termine par des ASSERTIONS qui recoupent les chiffres-clés avec resultats.json, le titre de la slide
Canva (ppt/slides/slide17.xml), le code de la figure (textes et absence de hachures) et les PNG (position des
points relue sur figures/f11_prix_sucre.png).

Lancement (depuis n'importe où) :
  /home/mady/Documents/cours/datastory-telling/project/.venv/bin/python \
      /home/mady/Documents/cours/datastory-telling/project/atay-datastory/presentation_web/tools/data/build_prix-2020.py [--strict]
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
from pathlib import Path

import pandas as pd
from lxml import etree

ID = "prix-2020"
CANVA = 17
FIGURE = "f11_prix_sucre"
FONCTION = "g_prix_sucre"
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
TITRE = "Avant 2020, le sucre était déclaré 2,6 fois moins cher que le cours mondial"


# ---------------------------------------------------------------------------
# Utilitaires
# ---------------------------------------------------------------------------
def nb(x, d=0):
    """Nombre au format français, identique à nb() de src/04_graphiques.py (U+202F pour les milliers)."""
    return f"{x:,.{d}f}".replace(",", "\u202f").replace(".", ",")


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


def source_figure():
    return SRC_FIG.read_text(encoding="utf-8")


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
suc = com[com.produit == "sucre"].set_index("annee")
pm = pd.read_csv(PREP / "prix_mondiaux_annuels.csv", index_col=0)
R = json.loads((PREP / "resultats.json").read_text(encoding="utf-8"))
PU, FA = R["prix_unitaires"], R["facture"]

ANS = list(range(2016, 2026))          # la figure commence en 2016 (le prix unitaire de 2015 n'existe pas : null)
PROVISOIRE = 2025
RUPTURE = 2020

# ---------------------------------------------------------------------------
# 2. Lignes annuelles
# ---------------------------------------------------------------------------
rows = []
for a in ANS:
    vu_raw = float(suc.loc[a, "valeur_usd"] / suc.loc[a, "quantite_t"])          # USD par tonne
    pw_raw = float(pm.loc[a, "sucre_monde_usd_kg"]) * 1000                       # USD par tonne
    statut = str(suc.loc[a, "statut_annee"])
    rows.append({
        "year": a,
        "declared_usd_t": int(PU["sucre_vu_usd_t"][str(a)]),     # valeur tracée par la figure (resultats.json)
        "world_usd_t": int(PU["sucre_monde_usd_t"][str(a)]),     # valeur tracée par la figure (resultats.json)
        "declared_usd_t_raw": r(vu_raw, 3),
        "world_usd_t_raw": r(pw_raw, 3),
        "ratio": r(suc.loc[a, "ratio_valeur_unitaire_sur_prix_mondial_calc"], 4),   # déclaré / mondial
        "provisional": a == PROVISOIRE,
        "status": statut,
    })

ratios = suc["ratio_valeur_unitaire_sur_prix_mondial_calc"]
av_raw, ap_raw = float(ratios.loc[2016:2019].mean()), float(ratios.loc[2020:2025].mean())
AV, AP = PU["sucre_ratio_2016_2019"], PU["sucre_ratio_2020_2025"]          # 0.38 et 1.46 (valeurs affichées)

# Textes de la figure (mêmes formules que g_prix_sucre) -------------------------------------------------
labels = {
    "y_axis": "dollars US par tonne",
    "series_world": "prix mondial\ndu sucre brut",
    "series_declared": "prix unitaire déclaré\nà l'import (Mauritanie)",
    "period_before": f"2016–2019 : prix déclaré\n= {nb(AV, 2)} × prix mondial",
    "period_after": f"2020–2025 : {nb(AP, 2)} × prix mondial\n(sucre raffiné + fret + assurance)",
}
# Étiquettes de valeur : la figure n'en porte que deux (2019 et 2023) sur la série « déclaré »
value_labels = [{"year": a, "series": "declared", "text": nb(PU["sucre_vu_usd_t"][str(a)])} for a in (2019, 2023)]

periods = [
    {"id": "before", "from": 2016, "to": 2019, "ratio": AV, "ratio_raw": r(av_raw, 5),
     "inverse": r(1 / AV, 2), "text": labels["period_before"]},
    {"id": "after", "from": 2020, "to": 2025, "ratio": AP, "ratio_raw": r(ap_raw, 5),
     "text": labels["period_after"]},
]

# Texte de la slide d'origine (hors slide Canva) : sous-titre, source et encadré « Ce qu'il faut retenir »
SRC_CT = "UN Comtrade, déclarations de la Mauritanie (HS 0902, 1701), consulté le 16/11/2026"
original = {
    "origin": "livrables/ATAY_presentation.pptx, slide 11 (src/05_presentation.py) ; ABSENT de la slide Canva 17",
    "subtitle": "Prix unitaire à l'importation déclaré (valeur ÷ quantité) et prix mondial du sucre brut, USD par tonne, 2016–2025",
    "source": SRC_CT + " ; prix mondial : Banque mondiale, Pink Sheet, « Sugar, world » (moyenne annuelle). "
              "Prix unitaire = valeur ÷ quantité (calcul de l'auteur).",
    "kpi": {"value": f"× {nb(FA['multiplication_apparente_2019_2024'], 1)}",
            "label": "hausse apparente de la facture du sucre 2019→2024"},
    "points": [
        {"lead": "Un artefact en partie :",
         "text": f"en 2019, {nb(PU['sucre_vu_usd_t']['2019'])} USD/t déclarés pour un cours mondial de "
                 f"{nb(PU['sucre_monde_usd_t']['2019'])} USD/t."},
        {"lead": "Même saut en 2020",
         "text": f"pour l'huile de soja ({nb(PU['soja_2019_musd'])} → {nb(PU['soja_2020_musd'])} M USD) : "
                 "un probable changement de valorisation douanière (non documenté)."},
        {"lead": None, "text": "Règle : ne jamais comparer les valeurs du sucre d'avant et d'après 2020."},
    ],
    "apparent_multiplication_2019_2024": FA["multiplication_apparente_2019_2024"],
    "sugar_value_musd": {"2019": FA["sucre_2019_musd"], "2024": FA["sucre_2024_musd"]},
    "soy_oil_musd": {"2019": PU["soja_2019_musd"], "2020": PU["soja_2020_musd"]},
}

src_fig = source_figure()
code_fig = code_fonction(src_fig, FONCTION)

meta = {
    "id": ID, "canva": CANVA, "figure": FIGURE,
    "title": TITRE,
    "unit": "USD par tonne", "unit_note": "valeur unitaire = valeur importée ÷ quantité importée ; le CSV la donne en USD/kg, la figure en USD/t (× 1000)",
    "years": ANS, "provisional_year": PROVISOIRE, "series_break_year": RUPTURE,
    "axes": {
        "x": {"domain": [2015.6, 2027.6], "tick_labels": label_annee(ANS, PROVISOIRE)},
        "y": {"domain": [0, 900], "ticks": list(range(0, 901, 100))},
    },
    "series": [
        {"id": "world", "field": "world_usd_t", "label": labels["series_world"]},
        {"id": "declared", "field": "declared_usd_t", "label": labels["series_declared"]},
    ],
    "sources": [
        {"file": "data_prep/commerce_annuel.csv", "filter": "produit == 'sucre', annee 2016–2025",
         "columns": ["valeur_usd", "quantite_t", "valeur_unitaire_usd_kg_calc",
                     "ratio_valeur_unitaire_sur_prix_mondial_calc", "statut_annee"]},
        {"file": "data_prep/prix_mondiaux_annuels.csv", "columns": ["sucre_monde_usd_kg"],
         "note": "Banque mondiale, Pink Sheet « Sugar, world », moyenne annuelle"},
        {"file": "data_prep/resultats.json",
         "keys": ["prix_unitaires.sucre_vu_usd_t", "prix_unitaires.sucre_monde_usd_t",
                  "prix_unitaires.sucre_ratio_2016_2019", "prix_unitaires.sucre_ratio_2020_2025",
                  "prix_unitaires.soja_2019_musd", "prix_unitaires.soja_2020_musd",
                  "facture.multiplication_apparente_2019_2024", "facture.sucre_2019_musd", "facture.sucre_2024_musd"]},
    ],
    "notes": [
        "2015 n'est pas tracé : le prix unitaire déclaré de 2015 n'existe pas (quantité issue de FAOSTAT, valeur null).",
        "declared_usd_t / world_usd_t = valeurs arrondies à l'entier utilisées par la figure ; *_raw = valeurs brutes.",
        "Les rapports 0,38 et 1,46 sont des MOYENNES des rapports annuels (2016–2019 et 2020–2025), pas le rapport d'une année.",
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
    "periods": periods,
    "labels": labels,
    "value_labels": value_labels,
    "original": original,
}

# ---------------------------------------------------------------------------
# 3. Écriture de data/prix-2020.js
# ---------------------------------------------------------------------------
ENTETE = f"""/* ATAY — données de la slide « {ID} » (Canva {CANVA}) : {TITRE}
   Figure d'origine : figures/{FIGURE}.png (fonction {FONCTION}() de src/04_graphiques.py).
   Généré par tools/data/build_{ID}.py le {meta['generated']} — NE PAS MODIFIER À LA MAIN (relancer le script).
   Sources et colonnes :
     - data_prep/commerce_annuel.csv (produit == 'sucre', 2016–2025) : valeur_usd, quantite_t, valeur_unitaire_usd_kg_calc,
       ratio_valeur_unitaire_sur_prix_mondial_calc, statut_annee
     - data_prep/prix_mondiaux_annuels.csv : sucre_monde_usd_kg (Banque mondiale, Pink Sheet « Sugar, world »)
     - data_prep/resultats.json : prix_unitaires.{{sucre_vu_usd_t, sucre_monde_usd_t, sucre_ratio_2016_2019, sucre_ratio_2020_2025,
       soja_2019_musd, soja_2020_musd}}, facture.{{multiplication_apparente_2019_2024, sucre_2019_musd, sucre_2024_musd}}
   Lecture : rows[].declared_usd_t et world_usd_t = valeurs TRACÉES par la figure (entiers, USD/t) ; *_raw = valeurs brutes ;
   ratio = déclaré / mondial de l'année ; periods = les deux moyennes affichées (0,38 et 1,46) ; labels = textes exacts de la figure
   (le caractère \\n sépare les lignes) ; original = textes de la slide d'origine absents de la slide Canva.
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
verifier(relu == json.loads(json.dumps(DATA)), "data/prix-2020.js : contenu = JSON pur, relu à l'identique")
verifier(texte.count("(window.ATAY = window.ATAY || {}).data = window.ATAY.data || {};  window.ATAY.data['prix-2020'] = ") == 1,
         "enveloppe exacte du contrat (ATAY.data['prix-2020'])")

# 4.2 couverture et valeurs tracées = resultats.json (et arrondi des valeurs brutes)
verifier([x["year"] for x in rows] == list(range(2016, 2026)), "10 années, 2016 → 2025, sans 2015")
verifier(all(x["declared_usd_t"] == PU["sucre_vu_usd_t"][str(x["year"])] for x in rows),
         "prix déclaré tracé = resultats.json prix_unitaires.sucre_vu_usd_t (10/10)")
verifier(all(x["world_usd_t"] == PU["sucre_monde_usd_t"][str(x["year"])] for x in rows),
         "prix mondial tracé = resultats.json prix_unitaires.sucre_monde_usd_t (10/10)")
verifier(all(abs(x["declared_usd_t_raw"] - x["declared_usd_t"]) <= 0.5 + 1e-9 for x in rows),
         "valeurs brutes déclarées : écart ≤ 0,5 USD/t avec la valeur tracée (arrondi à l'entier)")
verifier(all(abs(x["world_usd_t_raw"] - x["world_usd_t"]) <= 0.5 + 1e-9 for x in rows),
         "valeurs brutes mondiales : écart ≤ 0,5 USD/t avec la valeur tracée")
verifier(all(abs(x["declared_usd_t_raw"] / x["world_usd_t_raw"] - x["ratio"]) < 1e-3 for x in rows),
         "ratio annuel = déclaré brut / mondial brut (CSV ratio_valeur_unitaire_sur_prix_mondial_calc)")
verifier(abs(suc.loc[2019, "valeur_unitaire_usd_kg_calc"] * 1000 - rows[3]["declared_usd_t_raw"]) < 1e-3,
         "valeur_unitaire_usd_kg_calc × 1000 = valeur ÷ quantité (2019)")

# 4.3 chiffres-clés lus sur la figure et dans le titre
d = {x["year"]: x for x in rows}
verifier(d[2019]["declared_usd_t"] == 124 and value_labels[0]["text"] == "124", "étiquette « 124 » = prix déclaré 2019")
verifier(d[2023]["declared_usd_t"] == 796 and value_labels[1]["text"] == "796", "étiquette « 796 » = prix déclaré 2023")
verifier(max(rows, key=lambda x: x["declared_usd_t"])["year"] == 2023, "796 USD/t est bien le maximum (2023)")
verifier(d[2019]["world_usd_t"] == 280 and d[2020]["declared_usd_t"] == 395 and d[2020]["world_usd_t"] == 283,
         "2019 : 124 vs 280 ; 2020 : 395 vs 283 (le saut du prix déclaré passe au-dessus du cours mondial)")
verifier(all(d[a]["declared_usd_t"] < d[a]["world_usd_t"] for a in range(2016, 2020)),
         "2016–2019 : prix déclaré < cours mondial chaque année")
verifier(all(d[a]["declared_usd_t"] > d[a]["world_usd_t"] for a in range(2020, 2026)),
         "2020–2025 : prix déclaré > cours mondial chaque année")
verifier(round(av_raw, 2) == AV == 0.38, f"moyenne des rapports 2016–2019 = {av_raw:.4f} → 0,38 (resultats.json {AV})")
verifier(round(ap_raw, 2) == AP == 1.46, f"moyenne des rapports 2020–2025 = {ap_raw:.4f} → 1,46 (resultats.json {AP})")
verifier(nb(1 / AV, 1) == "2,6" and nb(1 / av_raw, 1) == "2,6", "1 / 0,38 = 2,63 et 1 / 0,3822 = 2,62 → « 2,6 fois moins cher » (titre)")
verifier("2,6" in TITRE and "2020" in TITRE, "titre : « 2,6 » et « 2020 » présents")
verifier(periods[0]["text"] == "2016–2019 : prix déclaré\n= 0,38 × prix mondial", "annotation orange 2016–2019 = texte exact de la figure")
verifier(periods[1]["text"] == "2020–2025 : 1,46 × prix mondial\n(sucre raffiné + fret + assurance)", "annotation grise 2020–2025 = texte exact de la figure")
verifier(FA["multiplication_apparente_2019_2024"] == 5.6 and round(FA["sucre_2024_musd"] / FA["sucre_2019_musd"], 1) == 5.6,
         "× 5,6 (facture du sucre 2019→2024) = 330,4 / 58,6 (texte d'origine)")
verifier((PU["soja_2019_musd"], PU["soja_2020_musd"]) == (46.0, 148.0), "huile de soja 46 → 148 M USD (texte d'origine)")
verifier(suc.loc[2016:2019, "comparabilite_valeur"].str.startswith("non comparable").all()
         and suc.loc[2020:2025, "comparabilite_valeur"].eq("comparable").all(),
         "CSV : valeurs du sucre non comparables jusqu'en 2019, comparables dès 2020 (rupture 2020)")
verifier(str(suc.loc[2025, "statut_annee"]).startswith("provisoire") and rows[-1]["provisional"],
         "2025 provisoire (statut_annee du CSV)")
verifier(pd.isna(suc.loc[2015, "valeur_unitaire_usd_kg_calc"]) and PU["sucre_vu_usd_t"]["2015"] is None,
         "2015 : prix unitaire déclaré absent (null) → 2015 hors figure")

# 4.4 titre de la slide Canva (XML du PPTX) et textes de la figure (code source)
t_ppt = titre_pptx()
if t_ppt is None:
    print("  [ignoré] slide17.xml introuvable : titre Canva non recoupé")
else:
    verifier(t_ppt == TITRE, f"titre = texte de ppt/slides/slide{CANVA}.xml : « {t_ppt} »")
verifier(f"{nb(1 / PU['sucre_ratio_2016_2019'], 1)} fois moins cher" in TITRE,
         "titre = formule de src/05_presentation.py (1 / sucre_ratio_2016_2019, 1 décimale)")
ppt_src = SRC_PPT.read_text(encoding="utf-8")
verifier("Avant 2020, le sucre était déclaré {nb(1 / PU['sucre_ratio_2016_2019'], 1)} fois moins cher que le cours mondial" in ppt_src,
         "titre d'origine présent dans src/05_presentation.py")
for frag in ["prix mondial\\ndu sucre brut", "prix unitaire déclaré\\nà l'import (Mauritanie)",
             "2016–2019 : prix déclaré\\n= {nb(R['prix_unitaires']['sucre_ratio_2016_2019'], 2)} × prix mondial",
             "2020–2025 : {nb(R['prix_unitaires']['sucre_ratio_2020_2025'], 2)} × prix mondial\\n(sucre raffiné + fret + assurance)",
             "dollars US par tonne", "ax.set_ylim(0, 900)", "ax.set_xlim(2015.6, 2027.6)"]:
    verifier(frag in code_fig, f"figure ({FONCTION}) contient « {frag[:58]} »")
verifier("hatch" not in code_fig and "axvspan" not in code_fig and "fill_between" not in code_fig,
         "figure sans hachures NI zone colorée : la « zone orange » du script oral n'existe pas dans la figure (texte orange seul)")
verifier("if a in (2019, 2023)" in code_fig, "étiquettes de valeur : uniquement 2019 et 2023")


# 4.5 lecture des pixels du PNG d'origine : chaque point de données est retrouvé à sa position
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
    olive = (np.abs(A[:, :, :3] - col("#6E963D")).max(axis=2) <= 18) & (A[:, :, 3] > 200)
    gris = (np.abs(A[:, :, :3] - col("#5E5B52")).max(axis=2) <= 18) & (A[:, :, 3] > 200)
    # étalonnage du PNG 1848×1001 mesuré sur la figure : x(année) et y(valeur) en pixels
    X = lambda a: 132.6 + (a - 2015.6) * 141.109
    Y = lambda v: 939.9 - v * 1.0197

    def centre(masque, cx, cy, rayon):
        y0, y1, x0, x1 = int(cy - rayon), int(cy + rayon + 1), int(cx - rayon), int(cx + rayon + 1)
        ys, xs = np.nonzero(masque[y0:y1, x0:x1])
        return None if len(xs) < 10 else (x0 + xs.mean() + 0.5, y0 + ys.mean() + 0.5)

    pire, manques = 0.0, 0
    for x in rows:
        for masque, val, ray in [(olive, x["declared_usd_t"], 12), (gris, x["world_usd_t"], 10)]:
            c = centre(masque, X(x["year"]), Y(val), ray)
            if c is None:
                manques += 1
                continue
            pire = max(pire, abs(c[0] - X(x["year"])), abs(c[1] - Y(val)))
    ok = manques == 0 and pire <= 3.0
    msg = f"PNG {FIGURE}.png : 20/20 points (2 séries × 10 ans) retrouvés à leur position, écart max {pire:.1f} px sur 1848 px"
    if ok:
        verifier(True, msg)
    elif STRICT:
        verifier(False, msg + f" (manquants : {manques})")
    else:
        print(f"  [ATTENTION] {msg} (manquants : {manques}) — la figure a peut-être changé : revoir la spec")


verifier_png()


# 4.6 chargement du fichier dans Node (vm), comme le fera index.html
def charger_avec_node():
    node = shutil.which("node")
    if not node:
        print("  [ignoré] node introuvable : chargement vm non testé")
        return
    code = ("const vm=require('vm'),fs=require('fs');const c={};c.window=c;vm.createContext(c);"
            f"vm.runInContext(fs.readFileSync({json.dumps(str(OUT))},'utf8'),c);"
            f"const d=c.ATAY.data['{ID}'];"
            "console.log(JSON.stringify({rows:d.rows.length,declared_2023:d.rows[7].declared_usd_t,keys:Object.keys(d)}));")
    res = subprocess.run([node, "-e", code], capture_output=True, text=True)
    verifier(res.returncode == 0 and '"declared_2023":796' in res.stdout, "chargement dans Node (vm) : " + (res.stdout.strip() or res.stderr.strip()))


charger_avec_node()

print()
if ECHECS:
    print(f"ÉCHEC : {len(ECHECS)} assertion(s) en défaut :")
    for e in ECHECS:
        print("  -", e)
    sys.exit(1)
print("Toutes les assertions sont satisfaites.")
