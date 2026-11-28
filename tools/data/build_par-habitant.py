#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Construit presentation_web/data/par-habitant.js  (slide « extra » de la version d'origine, slide 6 :
« Par habitant, rien ne bouge : c'est la démographie qui fait grimper les volumes »).

Reproduit EXACTEMENT la figure d'origine f06_par_habitant (fonction g_par_habitant de src/04_graphiques.py) :
deux panneaux (thé / sucre), kg importés par habitant 2015–2025, et les moyennes 2015–2017 et 2023–2025 en orange.
Sources : data_prep/commerce_annuel.csv (quantite_t, population, import_kg_hab_calc, source_quantite, statut_annee),
data_prep/macro.csv (population), data_prep/resultats.json (croissance_volumes), textes de src/05_presentation.py (slide 6).

Le script se termine par des ASSERTIONS qui recoupent les chiffres avec resultats.json, le titre et les annotations de la slide.

Lancement (depuis n'importe où) :
  /home/mady/Documents/cours/datastory-telling/project/.venv/bin/python \
      /home/mady/Documents/cours/datastory-telling/project/atay-datastory/presentation_web/tools/data/build_par-habitant.py
"""
import datetime
import json
import math
from pathlib import Path

import pandas as pd

ID = "par-habitant"
RACINE = Path(__file__).resolve().parents[3]          # .../atay-datastory
PREP = RACINE / "data_prep"
SRC = RACINE / "src"
OUT = RACINE / "presentation_web" / "data" / f"{ID}.js"


# ---------------------------------------------------------------------------
# Utilitaires
# ---------------------------------------------------------------------------
def nb(x, d=0):
    """Nombre au format français, comme nb() de la figure (formatage Python : 93,26 → « 93 » ; 3,6548 → « 3,65 »)."""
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


# ---------------------------------------------------------------------------
# Lecture des sources
# ---------------------------------------------------------------------------
src04 = (SRC / "04_graphiques.py").read_text(encoding="utf-8")
src05 = (SRC / "05_presentation.py").read_text(encoding="utf-8")
c = pd.read_csv(PREP / "commerce_annuel.csv")
macro = pd.read_csv(PREP / "macro.csv").set_index("annee")
R = json.load(open(PREP / "resultats.json", encoding="utf-8"))
CRO = R["croissance_volumes"]
ANS = list(range(2015, 2026))
the = c[c.produit == "the"].set_index("annee").loc[2015:2025]
suc = c[c.produit == "sucre"].set_index("annee").loc[2015:2025]

# Garde-fous : les paramètres reproduits ici doivent exister tels quels dans le code de la figure
for frag in ['"Thé — kg importés par habitant", 1, 5)', '"Sucre — kg importés par habitant", 0, 130)',
             "for a0, a1 in [(2015, 2017), (2023, 2025)]:", "ax.hlines(m, a0 - 0.3, a1 + 0.3, color=OR, linewidth=3.2, zorder=4)",
             'f"moyenne {a0}–{str(a1)[-2:]}\\n{nb(m, 2 if fmt_d else 0)} kg/hab."', "ax.text((a0 + a1) / 2, ymax * 0.2",
             "ax.vlines((a0 + a1) / 2, ymax * 0.3, m, color=OR, linewidth=0.8, linestyle=\":\")",
             "ax.plot(k.index, k.values, color=coul, linewidth=2.2, marker=\"o\", markersize=5)",
             "(a - ans[0]) % 2 == 0 or a == provisoire"]:
    assert frag in src04, f"fragment introuvable dans src/04_graphiques.py (la figure a changé ?) : {frag}"

TITLE = "Par habitant, rien ne bouge : c'est la démographie qui fait grimper les volumes"
SUBTITLE = "Importations par habitant (kg/hab./an), 2015–2025 ; traits orange : moyennes 2015–2017 et 2023–2025"
SOURCE = ("UN Comtrade, déclarations de la Mauritanie (HS 0902, 1701), consulté le 16/11/2026 ; population : Banque mondiale "
          "(WDI, SP.POP.TOTL). Moyennes triennales calculées par l'auteur.")
for s in (TITLE, SUBTITLE.split(" ; ")[0], "population : Banque mondiale (WDI, SP.POP.TOTL). Moyennes triennales calculées par l'auteur."):
    assert s in src05, f"texte introuvable dans src/05_presentation.py : {s}"

# ---------------------------------------------------------------------------
# Construction des données
# ---------------------------------------------------------------------------
x_tick_labels = [(f"{a}*" if a == 2025 else str(a)) if (a - ANS[0]) % 2 == 0 or a == 2025 else "" for a in ANS]  # label_annee()


def panel(key, df, product, title, role, y_max, y_ticks, decimals):
    k = df.import_kg_hab_calc
    points = []
    for a in ANS:
        points.append({
            "year": a,
            "value": float(k[a]),                              # kg importés par habitant (valeur brute tracée)
            "tonnes": float(df.quantite_t[a]),                 # quantité importée (t)
            "population": int(df.population[a]),               # habitants (Banque mondiale)
            "provisional": str(df.statut_annee[a]).startswith("provisoire"),   # 2025 : astérisque
            "source": "FAOSTAT TCL" if "FAOSTAT" in str(df.source_quantite[a]) else "UN Comtrade",   # sucre 2015 : FAOSTAT
        })
    averages = []
    for a0, a1 in [(2015, 2017), (2023, 2025)]:
        m = float(k.loc[a0:a1].mean())
        xc = (a0 + a1) / 2
        averages.append({
            "from": a0, "to": a1,
            "value": m,                                        # moyenne brute (trait orange)
            "decimals": decimals,
            "title": f"moyenne {a0}–{str(a1)[-2:]}",           # 1re ligne de l'étiquette (tiret demi-cadratin)
            "valueLabel": f"{nb(m, decimals)} kg/hab.",        # 2e ligne de l'étiquette
            "segment": {"x0": round(a0 - 0.3, 6), "x1": round(a1 + 0.3, 6)},          # trait orange épais (3,2 pt)
            "guide": {"x": xc, "y0": round(y_max * 0.3, 6), "y1": m},                  # filet orange pointillé
            "labelAnchor": {"x": xc, "y": round(y_max * 0.2, 6)},                     # étiquette centrée, base de sa 2e ligne à y
        })
    return {"key": key, "product": product, "title": title, "colorRole": role,
            "yAxis": {"min": 0, "max": y_max, "ticks": y_ticks}, "points": points, "averages": averages}


panels = [
    panel("the", the, "Thé (SH 0902)", "Thé — kg importés par habitant", "tea", 5, [0, 1, 2, 3, 4, 5], 2),
    panel("sucre", suc, "Sucre (SH 1701)", "Sucre — kg importés par habitant", "sugar", 130, [0, 20, 40, 60, 80, 100, 120], 0),
]

# Population et croissances de l'encadré d'origine : valeurs EXACTES (non arrondies) + texte affiché
pop = macro.population
p0, p1 = float(pop.loc[2015:2017].mean()), float(pop.loc[2023:2025].mean())
pop_pct = 100 * (p1 / p0 - 1)
pop_tcam = 100 * ((p1 / p0) ** (1 / 8) - 1)
vol = {}
for key, df in (("the", the), ("sucre", suc)):
    q0, q1 = float(df.quantite_t.loc[2015:2017].mean()), float(df.quantite_t.loc[2023:2025].mean())
    vol[key] = {"meanTonnes2015_17": q0, "meanTonnes2023_25": q1, "changePct": 100 * (q1 / q0 - 1)}

data = {
    "meta": {
        "id": ID,
        "tier": "extra",
        "originalSlide": 6,
        "title": TITLE,
        "subtitleOriginal": SUBTITLE,
        "sourceOriginal": SOURCE,
        "unit": "kg importés par habitant et par an",
        "years": [2015, 2025],
        "provisionalYear": 2025,
        "xTickLabels": x_tick_labels,                          # une graduation par année, libellé une année sur deux + « 2025* »
        "xDomain": [2014.17, 2025.83],                         # autoscale matplotlib = [2014,7 ; 2025,3] (traits orange) + 5 % de marge ; mesuré sur f06 : [2014,178 ; 2025,839]
        "geometryNote": "Unités de données. segment = trait orange épais ; guide = filet pointillé de 0,3 × ymax jusqu'à la moyenne ; "
                        "labelAnchor = étiquette centrée sur x dont la ligne du bas (la valeur) a sa base à y (0,2 × ymax). "
                        "Les deux panneaux ont chacun leur échelle y (thé 0–5, sucre 0–130), sans axe de titre.",
        "definition": "Importations (Comtrade, déclarations de la Mauritanie) ÷ population (Banque mondiale). "
                      "Ce ne sont pas les disponibilités alimentaires FAO de la slide the-kg-hab (3,3 kg).",
        "generatedBy": "presentation_web/tools/data/build_par-habitant.py",
    },
    "panels": panels,
    "context": {
        "population": {"meanFrom": p0, "meanTo": p1, "changePct": pop_pct, "display": f"+{pop_pct:.0f} %",
                       "annualPct": pop_tcam, "annualDisplay": "~3 % par an"},
        "volumes": {k: {**v, "display": f"+{v['changePct']:.0f} %"} for k, v in vol.items()},
        "perCapita": {"the": {"from": panels[0]["averages"][0]["valueLabel"].split(" ")[0], "to": panels[0]["averages"][1]["valueLabel"].split(" ")[0]},
                      "sucre": {"from": panels[1]["averages"][0]["valueLabel"].split(" ")[0], "to": panels[1]["averages"][1]["valueLabel"].split(" ")[0]}},
    },
    "panelOriginal": {                                         # encadré « Ce qu'il faut retenir » de la version d'origine (slide 6)
        "inCanva": False,
        "heading": "Ce qu'il faut retenir",
        "kpi": f"+{pop_pct:.0f} %",
        "kpiLabel": "population (moy. 2023–25 vs 2015–17)",
        "points": [
            {"lead": "Volumes :", "text": f"thé +{vol['the']['changePct']:.0f} %, sucre +{vol['sucre']['changePct']:.0f} % sur la même période."},
            {"lead": "Par habitant :", "text": f"thé {panels[0]['averages'][0]['valueLabel'].split(' ')[0]} → {panels[0]['averages'][1]['valueLabel'].split(' ')[0]} kg ; "
                                                 f"sucre {panels[1]['averages'][0]['valueLabel'].split(' ')[0]} → {panels[1]['averages'][1]['valueLabel'].split(' ')[0]} kg."},
            {"lead": "", "text": "Le besoin est structurel : il grandit avec la population (~3 % par an)."},
        ],
    },
}
data = clean(data)

# ---------------------------------------------------------------------------
# Écriture de data/par-habitant.js
# ---------------------------------------------------------------------------
header = f"""/* ATAY — données du graphique « {ID} » (slide « extra » de la version d'origine, slide 6) — FICHIER GÉNÉRÉ, ne pas éditer à la main.
   Script générateur : presentation_web/tools/data/build_{ID}.py        Date : {datetime.date.today().isoformat()}
   Sources :
     data_prep/commerce_annuel.csv   colonnes annee, produit, quantite_t, population, import_kg_hab_calc, source_quantite, statut_annee
     data_prep/macro.csv             colonne population (recoupement)
     data_prep/resultats.json        croissance_volumes (moyennes triennales, +26 % population, +23 % thé, +17 % sucre)
     src/04_graphiques.py  g_par_habitant   géométrie des annotations (moyennes, filets, étiquettes)
     src/05_presentation.py (slide 6)       titre, sous-titre, source, encadré d'origine
   Unités : kg importés par habitant et par an ; tonnes ; habitants. */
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


pt, ps = panels[0], panels[1]
check([p["year"] for p in pt["points"]] == ANS == [p["year"] for p in ps["points"]], "11 années 2015–2025 dans chaque panneau")
check(all(abs(p["value"] - p["tonnes"] * 1000 / p["population"]) < 1e-9 for pn in panels for p in pn["points"]), "kg/hab = tonnes × 1000 ÷ population")
check((the.population == macro.population.loc[2015:2025]).all() and (suc.population == macro.population.loc[2015:2025]).all(),
      "population de commerce_annuel.csv = macro.csv")
# moyennes : resultats.json (arrondies) et étiquettes affichées par la figure
check(round(pt["averages"][0]["value"], 2) == CRO["the"]["kg_hab_2015_2017"] == 3.65 and round(pt["averages"][1]["value"], 2) == CRO["the"]["kg_hab_2023_2025"] == 3.56,
      "moyennes thé 3,65 → 3,56 kg = resultats.json")
check(round(ps["averages"][0]["value"], 2) == CRO["sucre"]["kg_hab_2015_2017"] == 93.26 and round(ps["averages"][1]["value"], 2) == CRO["sucre"]["kg_hab_2023_2025"] == 86.49,
      "moyennes sucre 93,26 → 86,49 kg = resultats.json")
check([a["valueLabel"] for a in pt["averages"]] == ["3,65 kg/hab.", "3,56 kg/hab."], "étiquettes thé lues sur la figure : « 3,65 kg/hab. » et « 3,56 kg/hab. »")
check([a["valueLabel"] for a in ps["averages"]] == ["93 kg/hab.", "86 kg/hab."], "étiquettes sucre lues sur la figure : « 93 kg/hab. » et « 86 kg/hab. » (0 décimale)")
check([a["title"] for a in pt["averages"]] == ["moyenne 2015–17", "moyenne 2023–25"] and "–" in pt["averages"][0]["title"], "titres des étiquettes (tiret demi-cadratin U+2013)")
check([a["labelAnchor"]["y"] for a in pt["averages"]] == [1.0, 1.0] and [a["labelAnchor"]["y"] for a in ps["averages"]] == [26.0, 26.0], "ancrage des étiquettes à 0,2 × ymax (1,0 et 26)")
check([a["guide"]["y0"] for a in pt["averages"]] == [1.5, 1.5] and [a["guide"]["y0"] for a in ps["averages"]] == [39.0, 39.0], "filets pointillés depuis 0,3 × ymax (1,5 et 39)")
check([(a["segment"]["x0"], a["segment"]["x1"]) for a in pt["averages"]] == [(2014.7, 2017.3), (2022.7, 2025.3)], "traits orange : 2014,7→2017,3 et 2022,7→2025,3")
# valeurs de 2024 et 2025 : resultats.json annee_reference
a24, a25 = R["annee_reference"]["2024"], R["annee_reference"]["2025"]
check(round(pt["points"][9]["value"], 2) == a24["the_kg_hab"] == 3.55 and round(ps["points"][9]["value"], 1) == a24["sucre_kg_hab"] == 98.4, "2024 : 3,55 kg thé / 98,4 kg sucre = annee_reference")
check(round(pt["points"][10]["value"], 2) == a25["the_kg_hab"] == 3.69 and round(ps["points"][10]["value"], 1) == a25["sucre_kg_hab"] == 85.5, "2025 : 3,69 kg thé / 85,5 kg sucre = annee_reference")
check(round(pt["points"][0]["value"], 2) == 2.92 and round(ps["points"][2]["value"], 1) == 113.3 and round(ps["points"][1]["value"], 1) == 67.4,
      "points remarquables lus sur la figure : thé 2015 ≈ 2,92 ; sucre 2017 ≈ 113,3 (pic) ; sucre 2016 ≈ 67,4 (creux)")
check(pt["points"][10]["provisional"] and ps["points"][10]["provisional"] and not any(p["provisional"] for p in pt["points"][:10] + ps["points"][:10]), "seule 2025 est provisoire")
check(ps["points"][0]["source"] == "FAOSTAT TCL" and all(p["source"] == "UN Comtrade" for p in pt["points"] + ps["points"][1:]), "sucre 2015 : quantité FAOSTAT ; tout le reste Comtrade")
check(data["meta"]["xTickLabels"] == ["2015", "", "2017", "", "2019", "", "2021", "", "2023", "", "2025*"], "graduations : 2015, 2017, …, 2023, 2025*")
# croissances de l'encadré d'origine
check(round(pop_pct, 1) == CRO["population"]["triennale_pct"] == 26.5, "population +26,5 % (arrondi 1 décimale) = resultats.json")
check(f"{pop_pct:.0f}" == nb(CRO["population"]["triennale_pct"]) == "26", "PIÈGE : « +26 % » (26,45 → 26). 26,5 arrondi à l'entier côté JavaScript donnerait 27")
check(round(vol["the"]["changePct"], 1) == CRO["the"]["triennale_pct"] == 23.0 and round(vol["sucre"]["changePct"], 1) == CRO["sucre"]["triennale_pct"] == 17.2, "volumes thé +23 % / sucre +17 %")
check(round(vol["the"]["meanTonnes2015_17"]) == CRO["the"]["moy_2015_2017_t"] and round(vol["sucre"]["meanTonnes2023_25"]) == CRO["sucre"]["moy_2023_2025_t"], "moyennes triennales en tonnes")
check(round(pop_tcam, 2) == CRO["population"]["tcam_triennal_pct"] == 2.98 and data["context"]["population"]["annualDisplay"] == "~3 % par an", "~3 % par an (2,98 %)")
check(data["panelOriginal"]["kpi"] == "+26 %", "KPI de l'encadré d'origine : +26 %")
check(data["panelOriginal"]["points"][0]["text"] == "thé +23 %, sucre +17 % sur la même période.", "encadré : volumes")
check(data["panelOriginal"]["points"][1]["text"] == "thé 3,65 → 3,56 kg ; sucre 93 → 86 kg.", "encadré : par habitant")
# cohérence du titre « rien ne bouge » avec les chiffres : les moyennes par habitant varient de moins de 10 %
chg_t = pt["averages"][1]["value"] / pt["averages"][0]["value"] - 1
chg_s = ps["averages"][1]["value"] / ps["averages"][0]["value"] - 1
check(abs(chg_t) < 0.10 and abs(chg_s) < 0.10 and pop_pct > 25, f"« rien ne bouge » : moyennes par habitant thé {chg_t:+.1%}, sucre {chg_s:+.1%} ; population {pop_pct:+.1f} %")
check(data["meta"]["title"] == TITLE and TITLE in src05, "titre identique à src/05_presentation.py")

print(f"{n_ok} assertions OK pour {ID}")
print(f"  (information) variation des moyennes par habitant : thé {chg_t:+.2%}, sucre {chg_s:+.2%}")
