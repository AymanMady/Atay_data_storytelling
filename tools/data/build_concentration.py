#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Données du graphique « concentration » (slide « extra » de la version d'origine, n° 10 ; pas de slide Canva).

Titre : « Après une diversification, le sucre redevient brésilien à 92 % en 2024 ».
Figure d'origine : figures/f09_fournisseurs_sucre.png, produite par g_composition_sucre() dans src/04_graphiques.py
(barres empilées à 100 % : part de chaque pays d'origine dans les TONNES de sucre importées, 2016–2025*, Brésil en bas ;
le Brésil de 2019 (point bas, 20 %) et de 2024 (point haut, 92 %) est peint en orange).

Produit : presentation_web/data/concentration.js   →   ATAY.data['concentration']

Principe : rien n'est recopié à la main.
  * Les parts viennent de data_prep/fournisseurs_par_pays.csv (colonne part_quantite_pct_calc, sucre, 2016–2025 ; 2015 n'a pas de
    quantités par partenaire) regroupées exactement comme la figure : Brésil / Guatemala / Algérie / autres pays.
  * L'indice HHI vient de resultats.json (fournisseurs.sucre.hhi_par_an) et est RECALCULÉ ici depuis tous les partenaires.
  * La géométrie (cadre du tracé, graduations, légende, étiquettes) est lue dans la figure que fabrique réellement g_composition_sucre
    (voir tools/data/_outils_matplotlib.py) ; le script vérifie que cette figure est identique au PNG de figures/.

Le script se termine par des ASSERTIONS : titre, étiquettes lues sur la figure, années en orange (min et max du Brésil), HHI,
chiffres de l'encadré d'origine, somme des parts = 100 %.

Usage (depuis n'importe où) :
  /home/mady/Documents/cours/datastory-telling/project/.venv/bin/python presentation_web/tools/data/build_concentration.py [--strict]
"""
import datetime
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from matplotlib.patches import Rectangle

from _outils_matplotlib import (Geometrie, charger_graphiques, decrire_texte, ecrire_js, empreinte_fonction, figure_figee, normaliser_espaces,
                                r3, typo)

ID = "concentration"
FIGURE = "f09_fournisseurs_sucre"
FONCTION = "g_composition_sucre"
RACINE = Path(__file__).resolve().parents[3]          # .../atay-datastory
WEB = RACINE / "presentation_web"
SORTIE = WEB / "data" / f"{ID}.js"
SRC_GRAPHIQUES = RACINE / "src" / "04_graphiques.py"
SRC_PRESENTATION = RACINE / "src" / "05_presentation.py"
CSV_FOURNISSEURS = RACINE / "data_prep" / "fournisseurs_par_pays.csv"
JSON_RESULTATS = RACINE / "data_prep" / "resultats.json"
GEOJSON_MONDE = RACINE / "data_brut" / "ne_110m_pays.geojson"
FIGURE_PNG = RACINE / "figures" / f"{FIGURE}.png"
STRICT = "--strict" in sys.argv     # --strict : une dérive de la figure par rapport au PNG devient une erreur

ANNEES = list(range(2016, 2026))
ANNEE_PROVISOIRE = 2025
GROUPES = ["Brésil", "Guatemala", "Algérie", "Autres"]           # ordre d'empilement, du bas vers le haut
CLES = {"Brésil": "brazil", "Guatemala": "guatemala", "Algérie": "algeria", "Autres": "others"}
LIBELLES = {"Brésil": "Brésil", "Guatemala": "Guatemala", "Algérie": "Algérie", "Autres": "autres pays"}   # légende de la figure


def nb(x, d=0):
    """Nombre au format français, identique à nb() de src/04_graphiques.py (U+202F pour les milliers, virgule décimale)."""
    return f"{x:,.{d}f}".replace(",", " ").replace(".", ",")


def hhi(parts_pct):
    """Indice de Herfindahl-Hirschman sur l'échelle 0–1 : somme des carrés des parts (même définition que 03_analyser.py)."""
    s = parts_pct.dropna() / 100
    return float((s ** 2).sum())


def main():
    mod = charger_graphiques(SRC_GRAPHIQUES)
    empreinte, _ = empreinte_fonction(SRC_GRAPHIQUES, FONCTION)
    couleurs_code = {"brazil": mod.VO, "guatemala": mod.VS, "algeria": "#CDBF98", "others": mod.GRIS_CL}
    resultats = json.loads(JSON_RESULTATS.read_text(encoding="utf-8"))
    ref_sucre = resultats["fournisseurs"]["sucre"]
    noms_fr = {f["properties"]["ADM0_A3"]: f["properties"]["NAME_FR"]
               for f in json.loads(GEOJSON_MONDE.read_text(encoding="utf-8"))["features"]}

    # ------------------------------------------------------------------------------------------------------------------
    # 1. Chiffres : mêmes regroupements que g_composition_sucre
    # ------------------------------------------------------------------------------------------------------------------
    four = pd.read_csv(CSV_FOURNISSEURS)
    f = four[(four.produit == "sucre") & four.annee.between(ANNEES[0], ANNEES[-1])].copy()
    f["groupe"] = f.pays.where(f.pays.isin(["Brésil", "Guatemala", "Algérie"]), "Autres")
    parts = f.pivot_table(index="annee", columns="groupe", values="part_quantite_pct_calc", aggfunc="sum").fillna(0)[GROUPES]
    tonnes = f.pivot_table(index="annee", columns="groupe", values="quantite_t", aggfunc="sum").fillna(0)[GROUPES]
    hhi_exact = f.groupby("annee").part_quantite_pct_calc.apply(hhi)
    assert list(parts.index) == ANNEES and not f.part_quantite_pct_calc.isna().any()

    # ------------------------------------------------------------------------------------------------------------------
    # 2. Figure d'origine : géométrie et textes
    # ------------------------------------------------------------------------------------------------------------------
    fig, pixels_differents = figure_figee(mod, FONCTION, FIGURE, FIGURE_PNG)
    geo = Geometrie(fig)
    ax = geo.ax
    e = ax.get_window_extent(geo.rendu)
    x0, y1 = geo.pt(e.x0, e.y0)
    x1, y0 = geo.pt(e.x1, e.y1)
    cadre = {"x": r3(x0), "y": r3(y0), "w": r3(x1 - x0), "h": r3(y1 - y0)}
    (xmin, xmax), (ymin, ymax) = ax.get_xlim(), ax.get_ylim()
    assert (xmin, xmax, ymin, ymax) == (2015.5, 2025.5, 0, 100)
    pt_par_annee, pt_par_pct = cadre["w"] / (xmax - xmin), cadre["h"] / (ymax - ymin)

    rectangles = [p for p in ax.patches if isinstance(p, Rectangle)]
    assert len(rectangles) == 4 * len(ANNEES) + 2, "10 années × 4 groupes + 2 rectangles orange"
    largeur_barre = {round(r.get_width(), 6) for r in rectangles}
    assert largeur_barre == {0.72}
    barres_orange = [r for r in rectangles[-2:]]
    annees_orange = [int(round(r.get_x() + r.get_width() / 2)) for r in barres_orange]
    traits = {(tuple(np.round(r.get_edgecolor(), 4)), r.get_linewidth()) for r in rectangles}
    assert len(traits) == 1 and next(iter(traits))[1] == 0.8            # tous les segments : contour BEIGE de 0,8 pt

    # étiquettes du Brésil lues sur la figure (la légende vient après : 4 textes de plus)
    textes = list(ax.texts)
    etiquettes_figure = textes[:len(ANNEES)]
    etiquettes_orange = textes[len(ANNEES):len(ANNEES) + 2]
    textes_legende = textes[len(ANNEES) + 2:]
    assert [t.get_text() for t in textes_legende] == [LIBELLES[g] for g in GROUPES]
    marqueurs = [c for c in ax.collections if type(c).__name__ == "PathCollection"]
    assert len(marqueurs) == 4 and all(not c.get_clip_on() for c in marqueurs)

    # ------------------------------------------------------------------------------------------------------------------
    # 3. Lignes de données
    # ------------------------------------------------------------------------------------------------------------------
    lignes = []
    for a in ANNEES:
        du_jour = f[f.annee == a]
        premier = du_jour.sort_values("part_quantite_pct_calc", ascending=False).iloc[0]
        autres = du_jour[du_jour.groupe == "Autres"].sort_values("part_quantite_pct_calc", ascending=False).head(3)
        brut = float(parts.loc[a, "Brésil"])
        lignes.append({
            "year": a,
            "provisional": a == ANNEE_PROVISOIRE,
            "brazil_pct": brut,
            "guatemala_pct": float(parts.loc[a, "Guatemala"]),
            "algeria_pct": float(parts.loc[a, "Algérie"]),
            "others_pct": float(parts.loc[a, "Autres"]),
            "brazil_label": typo(f"{nb(brut)} %"),
            "accent": a in annees_orange,
            "hhi": ref_sucre["hhi_par_an"][str(a)],
            "hhi_exact": round(float(hhi_exact[a]), 4),
            "tonnes": {CLES[g]: round(float(tonnes.loc[a, g]), 3) for g in GROUPES} | {"total": round(float(tonnes.loc[a].sum()), 3)},
            "partners": int(du_jour.pays.nunique()),
            "leader": {"country": premier.pays, "pct": float(premier.part_quantite_pct_calc)},
            "others_top": [{"country": noms_fr.get(r.iso3) or r.pays, "iso3": None if pd.isna(r.iso3) else r.iso3,
                            "pct": float(r.part_quantite_pct_calc), "tonnes": float(r.quantite_t)} for r in autres.itertuples()],
        })
    par_annee = {l["year"]: l for l in lignes}

    # ------------------------------------------------------------------------------------------------------------------
    # 4. Légende et étiquettes : positions de la figure (unités de donnée, y = 106 hors du tracé) et en pt
    # ------------------------------------------------------------------------------------------------------------------
    legende = []
    for g, marqueur, texte in zip(GROUPES, marqueurs, textes_legende):
        xm, ym = marqueur.get_offsets()[0]
        taille_pt2 = float(marqueur.get_sizes()[0])
        legende.append({
            "id": CLES[g], "label": texte.get_text(), "color": couleurs_code[CLES[g]].upper(),
            "weight": "bold" if texte.get_fontweight() == "bold" else "normal", "textColor": decrire_texte(geo, texte)["color"],
            "fontPt": float(texte.get_fontsize()),
            "marker": {"shape": "square", "x": r3(xm), "y": float(ym), "sidePt": r3(taille_pt2 ** 0.5),
                       "xyPt": [r3(v) for v in geo.donnees_vers_pt((xm, ym))]},
            "text": {"x": r3(texte.get_position()[0]), "y": float(texte.get_position()[1]), "anchor": "start", "baselineMiddle": True,
                     "xyPt": [r3(v) for v in geo.donnees_vers_pt(texte.get_position())], "bboxPt": geo.etendue_pt(texte)},
        })
    etiquettes = []
    for t, ligne in zip(etiquettes_figure, lignes):
        d = decrire_texte(geo, t)
        etiquettes.append({"year": ligne["year"], "text": d["lines"][0], "x": float(t.get_position()[0]), "y": r3(t.get_position()[1]),
                           "yRule": "moitié du segment Brésil (valeur / 2)", "color": d["color"], "fontPt": d["fontPt"], "weight": d["weight"],
                           "anchor": d["anchor"], "bboxPt": d["bboxPt"]})
    ticks_x = [{"year": int(t.get_position()[0]), "text": t.get_text()} for t in ax.get_xticklabels() if t.get_text()]
    ticks_y = [{"value": int(v), "text": t.get_text()} for v, t in zip(ax.get_yticks(), ax.get_yticklabels())]
    ylabel = decrire_texte(geo, ax.yaxis.label)
    couleur_texte = decrire_texte(geo, ax.get_xticklabels()[0])

    # ------------------------------------------------------------------------------------------------------------------
    # 5. Textes d'origine de la slide (version à 21 slides) : mêmes formules que src/05_presentation.py
    # ------------------------------------------------------------------------------------------------------------------
    hh = ref_sucre["hhi_par_an"]
    bresil_2024 = resultats["bresil_part_quantite_sucre"]["2024"]
    titre = typo(f"Après une diversification, le sucre redevient brésilien à {nb(bresil_2024)} % en 2024")
    algerie_cumul = ref_sucre["cumul_quantite_2016_2025_parts_pct"]["Algérie"]
    original = {
        "subtitle": "Répartition des tonnes de sucre importées par pays d'origine, 2016–2025 (%) ; en orange : part du Brésil au plus bas (2019) et au plus haut (2024)",
        "source": "UN Comtrade, déclarations de la Mauritanie (HS 0902, 1701), consulté le 16/11/2026 ; parts en tonnes (comparables sur toute la période). HHI calculé par l'auteur.",
        "kpi": {"value": nb(hh["2024"], 2), "label": "indice de concentration HHI en 2024 (1 = un seul fournisseur)"},
        "bullets": [
            {"title": "Méthode :", "text": "HHI = somme des carrés des parts ; au-delà de 0,25, un marché est très concentré."},
            {"title": "Évolution :", "text": f"{nb(hh['2016'], 2)} en 2016, {nb(hh['2019'], 2)} en 2019 (Brésil, Guatemala, Algérie, Thaïlande…), {nb(hh['2024'], 2)} en 2024."},
            {"title": "Algérie :", "text": typo(f"{nb(algerie_cumul)} % des tonnes sur 2016–2025, presque absente en 2024–2025.")},
        ],
        "note": "Textes de la version d'origine (21 slides) ; cette slide n'existe pas dans le Canva : elle est reprise dans la version complète (tier extra).",
    }
    alt = typo(
        "Barres empilées à 100 % : part de chaque pays d'origine dans les tonnes de sucre importées par la Mauritanie, de 2016 à 2025 (2025 provisoire). "
        f"Part du Brésil : {nb(par_annee[2016]['brazil_pct'])} % en 2016, {nb(par_annee[2019]['brazil_pct'])} % en 2019 (point bas, en orange), "
        f"{nb(par_annee[2024]['brazil_pct'])} % en 2024 (point haut, en orange), {nb(par_annee[2025]['brazil_pct'])} % en 2025. "
        f"Indice de concentration HHI : {nb(hh['2019'], 2)} en 2019, {nb(hh['2024'], 2)} en 2024.")

    # ------------------------------------------------------------------------------------------------------------------
    # 6. Structure du fichier
    # ------------------------------------------------------------------------------------------------------------------
    series = [{"id": CLES[g], "field": f"{CLES[g]}_pct", "label": LIBELLES[g], "color": couleurs_code[CLES[g]].upper(), "stack_order": i,
               "contour": "#F4F2E8 0,8 pt"} for i, g in enumerate(GROUPES)]
    donnees = {
        "meta": {
            "id": ID, "canva": None, "tier": "extra", "originalSlide": 10,
            "figure": FIGURE,
            "title": titre,
            "unit": "part des tonnes de sucre importées, en % (somme = 100 % chaque année)",
            "years": ANNEES, "provisionalYear": ANNEE_PROVISOIRE,
            "orangeYears": annees_orange,
            "orangeRule": "part du Brésil la plus basse (2019) et la plus haute (2024) de 2016–2025 : rectangle orange dessiné par-dessus le segment olive, étiquette blanche",
            "axes": {
                "x": {"domain": [xmin, xmax], "tickLabels": ticks_x, "barWidth": 0.72,
                      "rule": "une année sur deux à partir de 2016, plus l'année provisoire suivie de « * » (label_annee de la figure)"},
                "y": {"domain": [ymin, ymax], "ticks": [t["value"] for t in ticks_y], "label": ylabel["lines"][0], "labelRotation": 90,
                      "grid": False},
            },
            "series": series,
            "colors": {"brazil": couleurs_code["brazil"].upper(), "guatemala": couleurs_code["guatemala"].upper(),
                       "algeria": "#CDBF98", "others": couleurs_code["others"].upper(), "accent": mod.OR.upper(),
                       "segmentOutline": mod.BEIGE.upper(), "segmentOutlinePt": 0.8,
                       "barLabel": mod.BLANC.upper(), "axis": mod.GRIS.upper(), "text": mod.GRIS_TXT.upper(), "legendBrazil": mod.NOIR.upper()},
            "alt": alt,
            "original": original,
            "sources": [
                {"file": "data_prep/fournisseurs_par_pays.csv", "filter": "produit == 'sucre', annee 2016–2025 (2015 : quantités par partenaire non renseignées)",
                 "columns": ["pays", "iso3", "quantite_t", "part_quantite_pct_calc"]},
                {"file": "data_prep/resultats.json", "keys": ["fournisseurs.sucre.hhi_par_an", "fournisseurs.sucre.cumul_quantite_2016_2025_parts_pct",
                                                              "bresil_part_quantite_sucre"]},
                {"file": "src/04_graphiques.py", "function": FONCTION, "what": "regroupement Brésil / Guatemala / Algérie / autres, couleurs, étiquettes, légende"},
                {"file": "src/05_presentation.py", "what": "titre, sous-titre, source et encadré de la slide d'origine (n° 10)"},
            ],
            "generated": datetime.date.today().isoformat(), "script": f"tools/data/build_{ID}.py",
        },
        "figure": {
            "file": f"figures/{FIGURE}.png", "dpi": 220, "sizePt": [r3(geo.largeur_pt), r3(geo.hauteur_pt)], "sizePx": [int(fig.bbox.width), int(fig.bbox.height)],
            "space": "pt de la figure : origine en haut à gauche, y vers le bas ; = viewBox « 0 0 604.8 327.6 »",
            "axesPt": cadre,
            "marginsFraction": {"left": r3(cadre["x"] / geo.largeur_pt), "top": r3(cadre["y"] / geo.hauteur_pt),
                                "right": r3((geo.largeur_pt - cadre["x"] - cadre["w"]) / geo.largeur_pt),
                                "bottom": r3((geo.hauteur_pt - cadre["y"] - cadre["h"]) / geo.hauteur_pt)},
            "scale": {"ptPerYear": r3(pt_par_annee), "ptPerPercent": r3(pt_par_pct),
                      "formula": "x_pt = axesPt.x + (année − 2015,5)·ptPerYear ; y_pt = axesPt.y + axesPt.h − pct·ptPerPercent ; largeur de barre = 0,72·ptPerYear"},
            "barWidthPt": r3(0.72 * pt_par_annee),
            "tickFontPt": float(couleur_texte["fontPt"]), "axisLabelFontPt": ylabel["fontPt"], "axisLabelBboxPt": ylabel["bboxPt"],
            "figureCode": {"file": "src/04_graphiques.py", "function": FONCTION, "sha256_12": empreinte},
            "driftCheck": {"pixelsDifferentFromPng": pixels_differents},
        },
        "rows": lignes,
        "labels": {"barLabels": etiquettes, "legend": legende, "yAxis": ylabel["lines"][0],
                   "note": "les étiquettes de barre n'existent que pour le Brésil (aucune pour Guatemala, Algérie, autres pays) ; blanc gras 10,5 pt ; les deux années orange ont la même étiquette"},
        "details": {
            "hhi": {"byYear": {str(a): hh[str(a)] for a in ANNEES}, "scale": "0–1 (1 = un seul fournisseur)", "veryConcentratedAbove": 0.25,
                    "computedOn": "tonnes, tous les partenaires (pas seulement les 4 groupes tracés)"},
            "brazil": {"min": {"year": 2019, "pct": par_annee[2019]["brazil_pct"]}, "max": {"year": 2024, "pct": par_annee[2024]["brazil_pct"]},
                       "first": {"year": 2016, "pct": par_annee[2016]["brazil_pct"]}, "last": {"year": 2025, "pct": par_annee[2025]["brazil_pct"]}},
            "algeriaCumulPct2016_2025": algerie_cumul,
            "note2019": "en 2019 le premier fournisseur est le Guatemala (29,6 %), suivi de la Thaïlande (24,8 %, dans « autres pays »), puis du Brésil (20,3 %)",
        },
    }

    # ======================================================================================================================
    # ASSERTIONS : recoupement avec resultats.json, le titre, les étiquettes lues sur la figure et l'encadré d'origine
    # ======================================================================================================================
    # (1) chaque année, les 4 groupes font 100 % ; les étiquettes du Brésil = part arrondie
    for l in lignes:
        total = l["brazil_pct"] + l["guatemala_pct"] + l["algeria_pct"] + l["others_pct"]
        assert abs(total - 100) < 1e-6, f"{l['year']} : somme {total}"
        assert abs(l["tonnes"]["total"] - sum(l["tonnes"][c] for c in CLES.values())) < 1e-2
    # (2) part du Brésil de resultats.json (1 décimale) = part recalculée ; 2024 = 92 % (titre) ; 2019 = 20 %
    for a in ANNEES:
        assert round(par_annee[a]["brazil_pct"], 1) == resultats["bresil_part_quantite_sucre"][str(a)], f"{a} : Brésil ≠ resultats.json"
    assert nb(bresil_2024) == "92" and nb(par_annee[2024]["brazil_pct"]) == "92" and nb(par_annee[2019]["brazil_pct"]) == "20"
    assert titre == "Après une diversification, le sucre redevient brésilien à 92 % en 2024"
    assert "{nb(R['bresil_part_quantite_sucre']['2024'])} % en 2024" in SRC_PRESENTATION.read_text(encoding="utf-8")
    # (3) années orange = minimum et maximum de la part du Brésil sur 2016–2025 (sous-titre d'origine : « au plus bas (2019) et au plus haut (2024) »)
    serie_bresil = {a: par_annee[a]["brazil_pct"] for a in ANNEES}
    assert min(serie_bresil, key=serie_bresil.get) == 2019 and max(serie_bresil, key=serie_bresil.get) == 2024
    assert sorted(annees_orange) == [2019, 2024] and [l["year"] for l in lignes if l["accent"]] == [2019, 2024]
    assert all(tuple(np.round(r.get_facecolor(), 4)) == tuple(np.round(__import__("matplotlib").colors.to_rgba(mod.OR), 4)) for r in barres_orange)
    # (4) étiquettes lues sur la figure = étiquettes recalculées (texte et position verticale = moitié du segment)
    lu = [t.get_text() for t in etiquettes_figure]
    assert lu == ["85 %", "49 %", "43 %", "20 %", "44 %", "48 %", "64 %", "66 %", "92 %", "83 %"] == [normaliser_espaces(l["brazil_label"]) for l in lignes]
    for t, l in zip(etiquettes_figure, lignes):
        assert abs(t.get_position()[1] - l["brazil_pct"] / 2) < 1e-9 and t.get_position()[0] == l["year"]
        assert t.get_color().upper() == "#FFFFFF" and t.get_fontweight() == "bold" and l["brazil_pct"] > 12       # règle « blanc si > 12 »
    assert [t.get_text() for t in etiquettes_orange] == ["20 %", "92 %"]
    # (5) HHI : resultats.json = recalcul depuis tous les partenaires ; valeurs citées dans l'encadré d'origine (0,74 → 0,21 → 0,85)
    for a in ANNEES:
        assert round(hhi_exact[a], 2) == ref_sucre["hhi_par_an"][str(a)], f"{a} : HHI recalculé {hhi_exact[a]:.4f}"
    assert (nb(hh["2016"], 2), nb(hh["2019"], 2), nb(hh["2024"], 2)) == ("0,74", "0,21", "0,85")
    assert min(hh.values()) == hh["2019"] == 0.21 and max(hh.values()) == hh["2024"] == 0.85
    assert original["kpi"]["value"] == "0,85" and original["bullets"][1]["text"].startswith("0,74 en 2016, 0,21 en 2019")
    # (6) Algérie : 13 % des tonnes sur 2016–2025 ; « presque absente en 2024–2025 » (moins de 1 %)
    assert nb(algerie_cumul) == "13" and original["bullets"][2]["text"].startswith("13 % des tonnes")
    assert par_annee[2024]["algeria_pct"] < 1 and par_annee[2025]["algeria_pct"] < 1
    # (7) 2019 : le Guatemala est premier ; la Thaïlande (dans « autres pays ») est deuxième
    assert par_annee[2019]["leader"]["country"] == "Guatemala" and par_annee[2019]["others_top"][0]["country"] == "Thaïlande"
    assert round(par_annee[2019]["leader"]["pct"], 1) == 29.6 and round(par_annee[2019]["others_top"][0]["pct"], 1) == 24.8
    # (8) légende : ordre, textes et couleurs lus sur la figure
    assert [x["label"] for x in legende] == ["Brésil", "Guatemala", "Algérie", "autres pays"]
    assert [x["color"] for x in legende] == ["#6E963D", "#AFC49A", "#CDBF98", "#DEDACB"]
    assert [x["weight"] for x in legende] == ["bold", "normal", "normal", "normal"]
    # (9) axes : graduations, libellés de l'axe x (2016, 2018, 2020, 2022, 2024, 2025*) et de l'axe y
    assert [t["text"] for t in ticks_x] == ["2016", "2018", "2020", "2022", "2024", "2025*"]
    assert [t["value"] for t in ticks_y] == [0, 20, 40, 60, 80, 100] and ylabel["lines"][0] == "part des tonnes importées (%)"
    # (10) figure : mêmes dimensions que le PNG, pas de dérive
    assert abs(geo.largeur_pt - 604.8) < 1e-9 and abs(geo.hauteur_pt - 327.6) < 1e-9
    if pixels_differents != 0:
        message = (f"la figure reconstruite par {FONCTION} diffère de figures/{FIGURE}.png ({pixels_differents} pixels) "
                   "— régénérer la figure (src/04_graphiques.py) ou revoir ce script")
        assert not STRICT, message
        print("ATTENTION :", message, file=sys.stderr)

    # ------------------------------------------------------------------------------------------------------------------
    # Écriture
    # ------------------------------------------------------------------------------------------------------------------
    entete = (f"/* ATAY — données de la slide « {ID} » (slide « extra » n° 10 de la version d'origine, sans équivalent Canva) : {titre}\n"
              f"   Figure d'origine : figures/{FIGURE}.png (fonction {FONCTION}() de src/04_graphiques.py).\n"
              f"   Généré par tools/data/build_{ID}.py le {donnees['meta']['generated']} — NE PAS MODIFIER À LA MAIN (relancer le script).\n"
              "   Sources et colonnes :\n"
              "     - data_prep/fournisseurs_par_pays.csv (produit == 'sucre', 2016–2025) : pays, iso3, quantite_t, part_quantite_pct_calc\n"
              "       (parts en TONNES ; 2015 absent : quantités par partenaire non renseignées)\n"
              "     - data_prep/resultats.json : fournisseurs.sucre.hhi_par_an, fournisseurs.sucre.cumul_quantite_2016_2025_parts_pct,\n"
              "       bresil_part_quantite_sucre (recoupements et chiffres de l'encadré d'origine)\n"
              "     - src/04_graphiques.py::g_composition_sucre : regroupement, couleurs, étiquettes, légende — lus dans la figure elle-même\n"
              "   Lecture : rows[] = une barre par année 2016–2025 ; brazil_pct / guatemala_pct / algeria_pct / others_pct = parts en % (somme 100, valeurs\n"
              "   brutes à tracer, empilées dans cet ordre du bas vers le haut) ; brazil_label = étiquette blanche de la figure ; accent = année peinte en\n"
              "   orange (2019 et 2024) ; hhi = indice de concentration (resultats.json), hhi_exact = recalcul à 4 décimales ; leader et others_top = détail\n"
              "   pour les info-bulles (« autres pays » = tous les partenaires hors Brésil, Guatemala, Algérie). meta.axes / figure.axesPt / labels.legend =\n"
              "   cadre, graduations et légende de la figure (pt, viewBox 0 0 604.8 327.6, y vers le bas). original = textes de la slide d'origine.\n"
              f"   Spécification complète : tools/reference/chart_specs/{ID}.md */")
    taille = ecrire_js(SORTIE, ID, donnees, entete, profondeur_max=3)

    print(f"{ID}.js :", SORTIE.relative_to(RACINE), f"({taille} octets)")
    print(f"figure identique au PNG du dépôt : {pixels_differents} pixel(s) différent(s) ; cadre du tracé (pt) {cadre}")
    for l in lignes:
        print(f"  {l['year']}{'*' if l['provisional'] else ' '} Brésil {l['brazil_pct']:6.2f}  Guatemala {l['guatemala_pct']:6.2f}  Algérie {l['algeria_pct']:6.2f}  "
              f"autres {l['others_pct']:6.2f}  HHI {l['hhi']:.2f} ({l['hhi_exact']:.4f})  {l['brazil_label']}{'  [orange]' if l['accent'] else ''}")
    print("OK — toutes les assertions sont passées.")


if __name__ == "__main__":
    main()
