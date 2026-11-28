#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Construit presentation_web/data/the-kg-hab.js  (slide Canva 13, « le Mauritanien dispose de 3,3 kg de thé par an »).

Reproduit EXACTEMENT la figure d'origine f04_the_international (fonction g_international de src/04_graphiques.py) :
  * la sélection de pays et leur traduction française sont lues par `ast` dans src/04_graphiques.py (aucune recopie) ;
  * les valeurs viennent de data_prep/comparaison_internationale_2023.csv ; la médiane de resultats.json ;
  * les étiquettes sont arrondies comme la figure (formatage Python, 1 décimale, virgule française).

Le script se termine par des ASSERTIONS qui recoupent les chiffres avec resultats.json, resultats_complements.json,
le titre Canva (ppt/slides/slide13.xml), le titre d'origine (src/05_presentation.py) et les étiquettes lues sur la figure.

Lancement (depuis n'importe où) :
  /home/mady/Documents/cours/datastory-telling/project/.venv/bin/python \
      /home/mady/Documents/cours/datastory-telling/project/atay-datastory/presentation_web/tools/data/build_the-kg-hab.py
"""
import ast
import datetime
import json
import math
from pathlib import Path

import pandas as pd
from lxml import etree

ID = "the-kg-hab"
RACINE = Path(__file__).resolve().parents[3]          # .../atay-datastory
PREP = RACINE / "data_prep"
SRC = RACINE / "src"
WEB = RACINE / "presentation_web"
OUT = WEB / "data" / f"{ID}.js"
PPTX_SLIDE13 = WEB / "tools" / "reference" / "pptx_unzipped" / "ppt" / "slides" / "slide13.xml"


# ---------------------------------------------------------------------------
# Utilitaires (identiques à ceux de la figure d'origine)
# ---------------------------------------------------------------------------
def nb(x, d=0):
    """Nombre au format français, comme nb() de src/04_graphiques.py (1 décimale ⇒ « 2,5 »)."""
    return f"{x:,.{d}f}".replace(",", " ").replace(".", ",")


def clean(v):
    """Convertit récursivement numpy/NaN en types JSON purs (NaN → null)."""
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


def literal_in_function(tree, func, var):
    """Valeur littérale affectée à `var` dans la fonction `func` du module analysé (ex. le dict `sel` de g_international)."""
    for node in tree.body:
        if isinstance(node, ast.FunctionDef) and node.name == func:
            for sub in ast.walk(node):
                if isinstance(sub, ast.Assign) and any(isinstance(t, ast.Name) and t.id == var for t in sub.targets):
                    return ast.literal_eval(sub.value)
    raise KeyError(f"{var} introuvable dans {func}")


# ---------------------------------------------------------------------------
# Lecture des sources
# ---------------------------------------------------------------------------
src04 = (SRC / "04_graphiques.py").read_text(encoding="utf-8")
tree04 = ast.parse(src04)
SEL = literal_in_function(tree04, "g_international", "sel")           # nom FAO (anglais) → nom français affiché

comp = pd.read_csv(PREP / "comparaison_internationale_2023.csv", index_col=0)
R = json.load(open(PREP / "resultats.json", encoding="utf-8"))
RC = json.load(open(PREP / "resultats_complements.json", encoding="utf-8"))
INT = R["international_2023"]
MED = INT["the_mediane"]                                              # la figure trace la ligne à cette valeur (0,41)

present = [k for k in SEL if k in comp.index]                         # même filtre que la figure
absent = [k for k in SEL if k not in comp.index]                      # ⇒ « Mali » : absent des données, donc de la figure
d = comp.loc[present, "the_kg_hab_an"].rename(index=SEL).sort_values()  # croissant : France (0) … Mauritanie (11)
en_name = {fr: en for en, fr in SEL.items()}

# Titre : Canva 13 (XML) et version d'origine (05_presentation.py, mêmes f-strings)
ns = {"a": "http://schemas.openxmlformats.org/drawingml/2006/main"}
xml = etree.parse(str(PPTX_SLIDE13))
TITLE_CANVA = "".join(xml.xpath("//a:t/text()", namespaces=ns)).strip()
TITLE_ORIG = f"Le Mauritanien dispose de {nb(INT['the_kg_hab'], 1)} kg de thé par an : {nb(INT['the_x_mediane'])} fois la médiane mondiale"
SUBTITLE = "Thé disponible pour l'alimentation, kg par habitant et par an, 2023 — pays producteurs de thé ou de maté non représentés"
SOURCE = ("FAOSTAT, bilans alimentaires (FBS), 2023, 175 pays ; « thé » inclut le maté (convention FAO) ; "
          "valeurs estimées par la FAO (flag E). Calculs de l'auteur.")
XLABEL = "Thé disponible pour l'alimentation, kg par habitant et par an (2023)"

# ---------------------------------------------------------------------------
# Construction des données
# ---------------------------------------------------------------------------
n_rows = len(d)
countries = []
for order, (name, v) in enumerate(d.sort_values(ascending=False).items()):   # order 0 = en haut (Mauritanie)
    v = float(v)
    countries.append({
        "name": name,                                       # libellé affiché (français)
        "sourceName": en_name[name],                        # nom FAO d'origine (traçabilité dans le CSV)
        "value": v,                                         # kg/hab/an, 2 décimales comme dans le CSV
        "label": nb(v, 1),                                  # étiquette EXACTE de la figure (« 2,5 », « 0,5 », …)
        "order": order,                                     # 0 = ligne du haut
        "row": n_rows - 1 - order,                          # indice matplotlib (0 = ligne du bas) ; sert de coordonnée y
        "role": "highlight" if name == "Mauritanie" else "peer",
        "rank": int(comp.loc[en_name[name], "rang_the"]),   # rang mondial (sur 175), pour l'info-bulle
        "xMedian": round(v / MED, 1),                       # valeur ÷ médiane (dérivé, info-bulle uniquement)
    })

ahead_names = {"Sri Lanka": "Sri Lanka", "Kenya": "Kenya", "China, mainland": "Chine", "Türkiye": "Turquie"}  # cités dans l'encadré d'origine
ahead = [{"name": ahead_names[k], "sourceName": k, "value": float(comp.loc[k, "the_kg_hab_an"]), "rank": int(comp.loc[k, "rang_the"])}
         for k in ahead_names]

data = {
    "meta": {
        "id": ID,
        "canva": 13,
        "title": TITLE_CANVA,
        "subtitleOriginal": SUBTITLE,
        "sourceOriginal": SOURCE,
        "xLabel": XLABEL,
        "unit": "kg par habitant et par an",
        "year": 2023,
        "highlight": "Mauritanie",
        "worldCountries": int(comp.the_kg_hab_an.notna().sum()),
        "faoFlag": "E",
        "definition": "Disponibilité alimentaire de thé (y compris maté), FAOSTAT FBS 2023, « Food supply quantity (kg/capita/yr) » : "
                      "ce n'est PAS une quantité importée.",
        "selectionNote": "12 pays non producteurs de thé ni de maté. « Mali » figure dans la liste du script d'origine mais est absent "
                         "des données FAO : il n'est pas dans la figure et ne doit pas être ajouté.",
        "generatedBy": "presentation_web/tools/data/build_the-kg-hab.py",
    },
    "median": {
        "value": MED,
        "label": f"médiane mondiale : {nb(MED, 2)} kg",     # texte exact de la figure
        "n": int(comp.the_kg_hab_an.notna().sum()),
        "labelPos": {"x": round(MED + 0.05, 4), "row": -0.75},   # position du texte dans la figure (x en kg, y en indices de ligne)
    },
    "axis": {
        "x": {"min": 0, "max": 3.9, "ticks": [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5],
              "tickLabels": ["0,0", "0,5", "1,0", "1,5", "2,0", "2,5", "3,0", "3,5"],   # la figure écrit « 0.0 » : version française recommandée
              "label": XLABEL, "grid": True},
        "y": {"min": -1.1, "max": n_rows - 0.5, "unit": "indice de ligne (0 = ligne du bas = France)"},
    },
    "countries": countries,                                  # trié du haut (Mauritanie) vers le bas (France), comme la figure
    "facts": {                                               # chiffres de l'encadré d'origine (absents du Canva 13) — info-bulles / étapes optionnelles
        "rank": INT["the_rang"],
        "ofCountries": INT["the_nb_pays"],
        "xMedian": INT["the_x_mediane"],
        "xMorocco": INT["the_x_maroc"],
        "xUnitedKingdom": INT["the_x_royaume_uni"],
        "xSenegal": INT["the_x_senegal"],
        "aheadCount": INT["the_rang"] - 1,
        "aheadNamed": ahead,
        "sugar": {"kgPerCapita": INT["sucre_kg_hab"], "rank": INT["sucre_rang"], "ofCountries": INT["sucre_nb_pays"],
                  "median": INT["sucre_mediane"], "xMedian": INT["sucre_x_mediane"]},
    },
    "panelOriginal": {                                       # encadré « Ce qu'il faut retenir » de la version d'origine (slide 4)
        "inCanva": False,
        "heading": "Ce qu'il faut retenir",
        "kpi": f"{INT['the_rang']}e / {INT['the_nb_pays']}",
        "kpiLabel": "rang mondial du thé disponible par habitant (2023)",
        "points": [
            {"lead": "Devant nous :", "text": "presque uniquement des pays producteurs (Sri Lanka, Kenya, Chine, Turquie…)."},
            {"lead": "Thé :", "text": f"{nb(INT['the_x_maroc'], 1)} × le Maroc, {nb(INT['the_x_royaume_uni'], 1)} × le Royaume-Uni."},
            {"lead": "Sucre :", "text": f"{nb(INT['sucre_kg_hab'], 1)} kg/hab., {INT['sucre_rang']}e sur {INT['sucre_nb_pays']}, "
                                         f"{nb(INT['sucre_x_mediane'], 1)} × la médiane mondiale."},
        ],
    },
}
data = clean(data)


# ---------------------------------------------------------------------------
# Écriture de data/the-kg-hab.js
# ---------------------------------------------------------------------------
header = f"""/* ATAY — données du graphique « {ID} » (slide Canva 13) — FICHIER GÉNÉRÉ, ne pas éditer à la main.
   Script générateur : presentation_web/tools/data/build_{ID}.py        Date : {datetime.date.today().isoformat()}
   Sources :
     data_prep/comparaison_internationale_2023.csv   colonnes Area, the_kg_hab_an, rang_the
     data_prep/resultats.json                        international_2023 (médiane 0,41 ; rang 17/175 ; ratios)
     src/04_graphiques.py  g_international           sélection des pays + traduction française (lue par ast)
     src/05_presentation.py (slide 4)                sous-titre, source, encadré d'origine ; titre : ppt/slides/slide13.xml
   Unités : kg de thé disponible pour l'alimentation par habitant et par an (FAOSTAT FBS 2023). */
"""
js = (header + "(window.ATAY = window.ATAY || {}).data = window.ATAY.data || {};  "
      f"window.ATAY.data['{ID}'] = {dumps(data)};\n")
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(js, encoding="utf-8")
print(f"écrit {OUT.relative_to(RACINE)} ({len(js)} octets)")


# ---------------------------------------------------------------------------
# ASSERTIONS : recoupements avec resultats*.json, le titre et les annotations de la slide
# ---------------------------------------------------------------------------
n_ok = 0


def check(cond, msg):
    global n_ok
    assert cond, "ÉCHEC : " + msg
    n_ok += 1


by = {c["name"]: c for c in data["countries"]}
check(absent == ["Mali"], f"seul « Mali » doit être absent des données (absents : {absent})")
check(len(data["countries"]) == 12, "12 pays dans la figure")
check([c["name"] for c in data["countries"]] ==
      ["Mauritanie", "Libye", "Irak", "Maroc", "Irlande", "Royaume-Uni", "Arabie saoudite", "Égypte", "Sénégal", "Tunisie", "Algérie", "France"],
      "ordre du haut vers le bas identique à la figure")
check([c["label"] for c in data["countries"]] == ["3,3", "2,5", "2,1", "1,6", "1,5", "1,2", "1,0", "0,8", "0,6", "0,5", "0,5", "0,2"],
      "étiquettes identiques à celles lues sur la figure f04 (dont les deux « 0,5 » et les arrondis 2,45→2,5 et 0,55→0,6)")
check([c["value"] for c in data["countries"]] == [3.3, 2.45, 2.07, 1.62, 1.46, 1.23, 1.01, 0.76, 0.55, 0.5, 0.46, 0.21],
      "valeurs brutes (2 décimales) identiques au CSV")
check(all(c["row"] == len(d) - 1 - c["order"] for c in data["countries"]) and by["France"]["row"] == 0 and by["Mauritanie"]["row"] == 11,
      "indices de ligne : France = 0 (bas), Mauritanie = 11 (haut)")
check(by["Mauritanie"]["value"] == INT["the_kg_hab"] == 3.3 == RC["the_cafe"]["fao_2023"]["mrt_the_kg_hab"],
      "Mauritanie 3,3 kg = resultats.json international_2023 = resultats_complements.json fao_2023")
check(by["Mauritanie"]["role"] == "highlight" and sum(c["role"] == "highlight" for c in data["countries"]) == 1, "une seule couleur d'accent (Mauritanie)")
check(MED == round(float(comp.the_kg_hab_an.median()), 2) == 0.41 == RC["the_cafe"]["fao_2023"]["monde_the_mediane"],
      "médiane mondiale 0,41 recalculée sur le CSV = resultats.json = resultats_complements.json")
check(data["median"]["label"] == "médiane mondiale : 0,41 kg", "texte de l'étiquette de la médiane")
check(data["meta"]["worldCountries"] == INT["the_nb_pays"] == RC["the_cafe"]["fao_2023"]["nb_pays_the"] == 175, "175 pays")
check(by["Mauritanie"]["rank"] == INT["the_rang"] == 17 == 1 + int((comp.the_kg_hab_an > 3.3).sum()), "rang 17e sur 175 recalculé")
check(round(3.3 / MED) == 8 and INT["the_x_mediane"] == 8.0 and by["Mauritanie"]["xMedian"] == 8.0,
      "« 8 fois la médiane » : 3,3 / 0,41 = 8,05")
check("8 fois" in TITLE_CANVA and "3,3 kg" in TITLE_CANVA, "titre Canva : 3,3 kg et 8 fois")
check(TITLE_CANVA == TITLE_ORIG, f"titre Canva == titre reconstruit depuis 05_presentation.py ({TITLE_CANVA!r} / {TITLE_ORIG!r})")
check(round(3.3 / by["Maroc"]["value"], 1) == INT["the_x_maroc"] == 2.0, "× Maroc = 2,0")
check(round(3.3 / by["Royaume-Uni"]["value"], 1) == INT["the_x_royaume_uni"] == 2.7, "× Royaume-Uni = 2,7")
check(round(3.3 / by["Sénégal"]["value"], 1) == INT["the_x_senegal"] == 6.0, "× Sénégal = 6,0")
check(by["Maroc"]["value"] == RC["the_cafe"]["fao_2023"]["maroc_the"] and by["Sénégal"]["value"] == RC["the_cafe"]["fao_2023"]["senegal_the"]
      and by["France"]["value"] == RC["the_cafe"]["fao_2023"]["france_the"], "Maroc 1,62 / Sénégal 0,55 / France 0,21 = resultats_complements.json")
check(data["panelOriginal"]["kpi"] == "17e / 175", "KPI de l'encadré d'origine")
check(data["panelOriginal"]["points"][1]["text"] == "2,0 × le Maroc, 2,7 × le Royaume-Uni.", "encadré : « 2,0 × le Maroc, 2,7 × le Royaume-Uni. »")
check(data["panelOriginal"]["points"][2]["text"] == "37,5 kg/hab., 21e sur 176, 1,5 × la médiane mondiale.", "encadré : ligne sucre")
check(all(a["value"] > 3.3 for a in data["facts"]["aheadNamed"]) and data["facts"]["aheadCount"] == 16, "les pays cités « devant nous » ont bien > 3,3 kg")
check(SEL["United Kingdom of Great Britain and Northern Ireland"] == "Royaume-Uni" and SEL["Saudi Arabia"] == "Arabie saoudite",
      "traductions lues dans src/04_graphiques.py")
check("médiane mondiale : {nb(med, 2)} kg" in src04 and "Thé disponible pour l'alimentation, kg par habitant et par an (2023)" in src04,
      "textes de la figure retrouvés tels quels dans src/04_graphiques.py")
check("ax.set_xlim(0, 3.9)" in src04 and "ax.set_ylim(-1.1, len(d) - 0.5)" in src04 and "ax.text(v + 0.07, i" in src04 and "med + 0.05, -0.75" in src04,
      "géométrie (xlim 0–3,9 ; ylim −1,1…n−0,5 ; étiquettes à v+0,07 ; texte médiane à med+0,05, y=−0,75) conforme au code d'origine")

print(f"{n_ok} assertions OK pour {ID}")
