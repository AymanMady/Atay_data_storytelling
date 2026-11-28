#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Données de la carte « fournisseurs » (slide Canva 16) et fond de carte monde.

Produit :
  presentation_web/data/fournisseurs.js   ATAY.data['fournisseurs']   flux, étiquettes, géométrie de la figure d'origine
  presentation_web/data/world.js          ATAY.data.world             pays Natural Earth 110m (GeoJSON, lon/lat à 2 décimales)

Principe : rien n'est recopié à la main.
  * Les chiffres viennent de data_prep/fournisseurs_par_pays.csv (cumul 2020–2025, seuil 10 M USD), recoupés avec resultats.json.
  * La géométrie (position des points, courbes des flux, étiquettes, zone cartographique) est lue dans la figure que fabrique
    réellement src/04_graphiques.py::g_carte : le module est chargé, `sauver` est remplacé pour CAPTURER la figure au lieu de
    l'écrire (aucun fichier de figures/ n'est touché), puis les objets matplotlib sont interrogés (transformations incluses).
  * Le script vérifie que cette figure est identique au pixel près à figures/f08_carte_fournisseurs.png (dérive du code ?) :
    avertissement par défaut, erreur avec --strict. La mise en page « constrained » de matplotlib dépend de l'historique des rendus ;
    la figure est donc rendue une première fois (= le PNG), puis sa mise en page est gelée avant de lire les boîtes de texte.
  * ATTENTION, deux versions de la carte coexistent : figures/f08_carte_fournisseurs.png (code actuel de g_carte : pays fournisseurs et
    Mauritanie seulement, sans fond de carte) et l'image de la slide Canva (même figure AVEC le fond de carte monde beige). Les
    données couvrent les deux : data/world.js fournit le fond, colors.world / countryOutline en donnent le style. La position de
    l'image Canva (rognage haut, échelle) a été recalée UNE FOIS sur tools/reference/slides/ref-16.png (écart max 2,3 px de scène) ;
    aucune analyse de pixels n'est rejouée ici.

Usage (depuis n'importe où) :
  /home/mady/Documents/cours/datastory-telling/project/.venv/bin/python presentation_web/tools/data/build_fournisseurs.py [--strict]
"""
import datetime
import json
import math
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from lxml import etree
from matplotlib.patches import FancyArrowPatch
from matplotlib.path import Path as MplPath
from pyproj import Transformer

from _outils_matplotlib import (DPI, Geometrie, charger_graphiques, decrire_texte, ecrire_js, empreinte_fonction, echapper, figure_figee,
                                litteral_de_fonction, normaliser_espaces, r3, typo)

# ---------------------------------------------------------------------------
# Chemins (relatifs à RACINE = dossier du projet atay-datastory)
# ---------------------------------------------------------------------------
RACINE = Path(__file__).resolve().parents[3]
WEB = RACINE / "presentation_web"
SORTIE_FOURNISSEURS = WEB / "data" / "fournisseurs.js"
SORTIE_WORLD = WEB / "data" / "world.js"
SRC_GRAPHIQUES = RACINE / "src" / "04_graphiques.py"
CSV_FOURNISSEURS = RACINE / "data_prep" / "fournisseurs_par_pays.csv"
JSON_RESULTATS = RACINE / "data_prep" / "resultats.json"
GEOJSON_MONDE = RACINE / "data_brut" / "ne_110m_pays.geojson"
FIGURE_PNG = RACINE / "figures" / "f08_carte_fournisseurs.png"
XML_SLIDE16 = WEB / "tools/reference/pptx_unzipped/ppt/slides/slide16.xml"
IMG_CANVA = "tools/reference/charts/canva_slide16_chart_image19.png"

CRS_FIGURE = "EPSG:8857"       # Equal Earth (Greenwich) : projection de la carte
EMU_PAR_PX = 9525              # 1 px de scène = 9525 EMU (ARCHITECTURE §4)
# Rognage du haut de l'image PPTX, en pt de la figure : mesuré une fois par recalage de la figure sur l'image Canva et sur ref-16.png
# (728 px de large = figure entière réduite de 728/1848 ; décalage vertical 51,5 px d'image, soit 130,7 px de figure = 42,78 pt).
CANVA_ROGNAGE_HAUT_PT = 42.78
STRICT = "--strict" in sys.argv     # --strict : une dérive de la figure par rapport au PNG devient une erreur

# Fond de carte de l'image Canva (absent de la figure f08 actuelle, voir chart_specs/fournisseurs.md)
COULEUR_FOND_MONDE = "#DEDACB"
COULEUR_CONTOUR = "#F4F2E8"


def svg_du_chemin(geo, chemin):
    """Chemin matplotlib (coordonnées données) -> chaîne SVG « M x,y Q cx,cy x,y » en pt de la figure, et liste des sommets."""
    d, sommets = [], []
    for seg, code in chemin.iter_segments(simplify=False, curves=True):
        pts = [geo.donnees_vers_pt(seg[k:k + 2]) for k in range(0, len(seg), 2)]
        sommets += [[r3(x), r3(y)] for x, y in pts]
        if code == MplPath.MOVETO:
            d.append("M%.3f,%.3f" % pts[0])
        elif code == MplPath.LINETO:
            d.append("L%.3f,%.3f" % pts[0])
        elif code == MplPath.CURVE3:
            d.append("Q%.3f,%.3f %.3f,%.3f" % (pts[0] + pts[1]))
        else:
            raise ValueError(f"code de chemin inattendu : {code}")
    return " ".join(d), sommets


# ---------------------------------------------------------------------------
# 2. Chiffres : cumul 2020–2025 par fournisseur (même calcul que g_carte)
# ---------------------------------------------------------------------------
def calculer_flux():
    four = pd.read_csv(CSV_FOURNISSEURS)
    periode = four[four.annee.between(2020, 2025)]
    cumul = periode.groupby(["produit", "pays", "iso3"]).valeur_usd.sum().reset_index()
    totaux = cumul.groupby("produit").valeur_usd.sum()
    retenus = cumul[cumul.valeur_usd > 10e6].sort_values("valeur_usd", ascending=False).reset_index(drop=True)
    annuel = (periode.groupby(["produit", "iso3", "annee"]).valeur_usd.sum().unstack("annee").fillna(0.0))
    rang_produit = cumul.assign(rang=cumul.groupby("produit").valeur_usd.rank(ascending=False, method="first").astype(int))
    return four, cumul, totaux, retenus, annuel, rang_produit


# ---------------------------------------------------------------------------
# 3. Ajustement d.3 (Equal Earth sphérique) sur la projection exacte EPSG:8857
# ---------------------------------------------------------------------------
A1, A2, A3, A4 = 1.340264, -0.081106, 0.000893, 0.003796     # constantes de d3.geoEqualEarthRaw
M_EQ = math.sqrt(3) / 2


def equal_earth_brut(lam, phi):
    """d3.geoEqualEarthRaw (sphère unité) ; lam, phi en radians ; y vers le haut."""
    l = np.arcsin(M_EQ * np.sin(phi))
    l2 = l * l
    l6 = l2 ** 3
    x = lam * np.cos(l) / (M_EQ * (A1 + 3 * A2 * l2 + l6 * (7 * A3 + 9 * A4 * l2)))
    y = l * (A1 + A2 * l2 + l6 * (A3 + A4 * l2))
    return x, y


def ajuster_d3(passage_pt, cadre_m, transformeur):
    """Cherche (scale, tx, ty) tels que d3.geoEqualEarth().scale(scale).translate([tx, ty]) reproduise, en pt de la figure,
    la projection EPSG:8857 de matplotlib/pyproj (qui est ellipsoïdale, d3 est sphérique : écart de quelques km)."""
    lon, lat = np.meshgrid(np.arange(-175, 180.1, 1.5), np.arange(-60, 84.1, 1.5))
    lon, lat = lon.ravel(), lat.ravel()
    X, Y = transformeur.transform(lon, lat)
    marge = 0.02 * (cadre_m[1] - cadre_m[0])
    dedans = (X > cadre_m[0] - marge) & (X < cadre_m[1] + marge) & (Y > cadre_m[2] - marge) & (Y < cadre_m[3] + marge)
    lon, lat, X, Y = lon[dedans], lat[dedans], X[dedans], Y[dedans]
    xp, yp = passage_pt(X, Y)
    bx, by = equal_earth_brut(np.radians(lon), np.radians(lat))
    # xp = tx + s*bx ; yp = ty - s*by
    A = np.zeros((2 * len(bx), 3))
    A[: len(bx), 0], A[: len(bx), 1] = bx, 1.0
    A[len(bx):, 0], A[len(bx):, 2] = -by, 1.0
    cible = np.r_[xp, yp]
    (s, tx, ty), *_ = np.linalg.lstsq(A, cible, rcond=None)
    ecart = np.hypot(tx + s * bx - xp, ty - s * by - yp)
    return float(s), float(tx), float(ty), float(ecart.max()), float(np.sqrt((ecart ** 2).mean())), int(len(bx))


# ---------------------------------------------------------------------------
# 4. Fond de carte monde (Natural Earth 110m) -> data/world.js
# ---------------------------------------------------------------------------
def aire_signee(anneau):
    return sum(x1 * y2 - x2 * y1 for (x1, y1), (x2, y2) in zip(anneau[:-1], anneau[1:])) / 2


def arrondir_anneau(anneau):
    """Arrondit à 2 décimales, supprime les doublons consécutifs ; renvoie None si l'anneau devient dégénéré."""
    pts = []
    for x, y in anneau:
        p = [round(x, 2) + 0.0, round(y, 2) + 0.0]      # + 0.0 : évite « -0.0 »
        if not pts or p != pts[-1]:
            pts.append(p)
    if len(pts) >= 2 and pts[0] != pts[-1]:
        pts.append(list(pts[0]))
    if len(pts) < 4 or abs(aire_signee(pts)) < 1e-4:
        return None
    return pts


def construire_monde():
    brut = json.loads(GEOJSON_MONDE.read_text(encoding="utf-8"))
    entites, exclus, nb_points, nb_points_brut = [], [], 0, 0
    surcharge_noms = {"CHN": "Chine"}      # NAME_FR de Natural Earth : « République populaire de Chine » ; la figure dit « Chine »
    for f in sorted(brut["features"], key=lambda f: f["properties"]["ADM0_A3"]):
        p = f["properties"]
        iso3 = p["ADM0_A3"]
        geom = f["geometry"]
        polys = [geom["coordinates"]] if geom["type"] == "Polygon" else geom["coordinates"]
        nb_points_brut += sum(len(r) for poly in polys for r in poly)
        if iso3 == "ATA":                  # Antarctique : exclu comme dans g_carte (hors cadre de toute façon)
            exclus.append(iso3)
            continue
        nouveaux = []
        for poly in polys:
            anneaux = [arrondir_anneau(r) for r in poly]
            if anneaux[0] is None:         # île minuscule dont l'extérieur disparaît à 2 décimales : on l'abandonne
                continue
            nouveaux.append([a for a in anneaux if a is not None])
        assert nouveaux, f"{iso3} : plus aucun polygone"
        # orientation attendue par d3 : anneau extérieur horaire (aire signée < 0 pour y vers le haut), trous antihoraires
        for poly in nouveaux:
            assert aire_signee(poly[0]) < 0, f"{iso3} : anneau extérieur non horaire"
            for trou in poly[1:]:
                assert aire_signee(trou) > 0, f"{iso3} : trou non antihoraire"
        nb_points += sum(len(r) for poly in nouveaux for r in poly)
        geometrie = ({"type": "Polygon", "coordinates": nouveaux[0]} if len(nouveaux) == 1
                     else {"type": "MultiPolygon", "coordinates": nouveaux})
        nom = surcharge_noms.get(iso3, p["NAME_FR"] or p["NAME"])
        entites.append({"type": "Feature", "id": iso3, "properties": {"iso3": iso3, "name": nom}, "geometry": geometrie})
    return entites, exclus, nb_points, nb_points_brut


def ecrire_world(entites, exclus, nb_points, nb_points_brut):
    meta = {
        "id": "world",
        "title": "Fond de carte du monde (Natural Earth 1:110m, pays)",
        "source": "Natural Earth, Admin 0 – Countries, échelle 1:110m (domaine public), via data_brut/ne_110m_pays.geojson",
        "crs": "WGS84 (EPSG:4326) : coordonnées [longitude, latitude] en degrés",
        "precision": "2 décimales (≈ 1 km) ; points consécutifs identiques supprimés ; aucune simplification géométrique supplémentaire",
        "winding": "anneaux extérieurs horaires, trous antihoraires : convention de d3-geo (ne pas inverser)",
        "excluded": exclus,
        "nameOverrides": {"CHN": "Chine"},
        "featureCount": len(entites),
        "pointCount": nb_points,
        "pointCountRaw": nb_points_brut,
        "usage": "d3.geoPath(d3.geoEqualEarth().scale(s).translate(t))(feature) ; paramètres de la figure : ATAY.data.fournisseurs.projection.d3",
        "generated": datetime.date.today().isoformat(),
        "script": "tools/data/build_fournisseurs.py",
    }
    entete = ("/* ATAY — fond de carte monde (Natural Earth 1:110m) pour la slide « fournisseurs » — FICHIER GÉNÉRÉ, ne pas éditer à la main.\n"
              f"   Script générateur : presentation_web/tools/data/build_fournisseurs.py        Date : {meta['generated']}\n"
              "   Source : data_brut/ne_110m_pays.geojson (Natural Earth, domaine public) — propriétés ADM0_A3 (code ISO3 utilisé par la figure)\n"
              "   et NAME_FR (nom français ; « Chine » au lieu de « République populaire de Chine »). Antarctique exclu comme dans g_carte.\n"
              "   Format : GeoJSON FeatureCollection directement consommable par d3.geoPath ; coordonnées [lon, lat] arrondies à 2 décimales.\n"
              "   Spécification : tools/reference/chart_specs/fournisseurs.md */")
    corps_features = ",\n".join("    " + json.dumps(f, ensure_ascii=False, separators=(",", ":")) for f in entites)
    meta_json = json.dumps(meta, ensure_ascii=False, separators=(", ", ": "))
    texte = (f"{entete}\n(window.ATAY = window.ATAY || {{}}).data = window.ATAY.data || {{}};  window.ATAY.data['world'] = {{\n"
             f"  \"meta\": {meta_json},\n  \"type\": \"FeatureCollection\",\n  \"features\": [\n{corps_features}\n  ]\n}};\n")
    texte = echapper(texte)
    SORTIE_WORLD.write_text(texte, encoding="utf-8")
    debut = texte.index("window.ATAY.data['world'] = ") + len("window.ATAY.data['world'] = ")
    relu = json.loads(texte[debut:texte.rindex(";")])
    assert relu["features"] == json.loads(json.dumps(entites)), "world.js : aller-retour JSON différent"
    return len(texte.encode("utf-8"))


# ---------------------------------------------------------------------------
# 5. Slide Canva 16 : lecture du XML (titre et boîte de l'image)
# ---------------------------------------------------------------------------
def lire_slide_canva():
    ns = {"p": "http://schemas.openxmlformats.org/presentationml/2006/main",
          "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
          "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships"}
    arbre = etree.parse(str(XML_SLIDE16))
    image = titre = None
    for sp in arbre.iterfind(".//p:sp", ns):
        off, ext = sp.find(".//a:xfrm/a:off", ns), sp.find(".//a:xfrm/a:ext", ns)
        blip = sp.find(".//a:blip", ns)
        boite = {"x": int(off.get("x")) / EMU_PAR_PX, "y": int(off.get("y")) / EMU_PAR_PX,
                 "w": int(ext.get("cx")) / EMU_PAR_PX, "h": int(ext.get("cy")) / EMU_PAR_PX}
        if blip is not None and blip.get("{%s}embed" % ns["r"]) == "rId3":
            fr = sp.find(".//a:fillRect", ns)
            image = {"box": boite, "cropBottomPct": -int(fr.get("b")) / 1000.0}
        texte = "".join(t.text for t in sp.iterfind(".//a:t", ns))
        if texte:
            run = sp.find(".//a:rPr", ns)
            ppr = sp.find(".//a:pPr", ns)
            titre = {"text": texte, "box": boite, "fontPx": int(run.get("sz")) / 100 * 4 / 3,
                     "lineHeightPx": int(ppr.find("a:lnSpc/a:spcPts", ns).get("val")) / 100 * 4 / 3,
                     "align": {"ctr": "center", "l": "left", "r": "right"}[ppr.get("algn")],
                     "font": run.find("a:latin", ns).get("typeface"),
                     "color": "#" + run.find("a:solidFill/a:srgbClr", ns).get("val")}
    assert image and titre, "slide16.xml : image ou titre introuvable"
    return image, titre


# ---------------------------------------------------------------------------
# 6. Programme principal
# ---------------------------------------------------------------------------
def main():
    mod = charger_graphiques(SRC_GRAPHIQUES)
    nb = mod.nb                                           # même formateur que la figure (U+202F, virgule)
    empreinte, noeud_g_carte = empreinte_fonction(SRC_GRAPHIQUES, "g_carte")
    pts_ancrage = litteral_de_fonction(noeud_g_carte, "pts")        # {iso3: (lon, lat)} : points d'ancrage des flux
    etiquettes_code = litteral_de_fonction(noeud_g_carte, "lab")     # {iso3: (nom affiché, produit, décalage pt, ha)}
    resultats = json.loads(JSON_RESULTATS.read_text(encoding="utf-8"))

    # --- chiffres -----------------------------------------------------------------------------------------------------
    four, cumul, totaux, retenus, annuel, rang_produit = calculer_flux()
    assert len(retenus) == 9, f"9 flux attendus, {len(retenus)} trouvés"
    vmax = retenus.valeur_usd.max()

    # --- figure d'origine -----------------------------------------------------------------------------------------------
    # Première passe de mise en page = le PNG de figures/ (contrôle de dérive) ; puis mise en page gelée (voir _outils_matplotlib.py).
    fig, pixels_differents = figure_figee(mod, "g_carte", "f08_carte_fournisseurs", FIGURE_PNG)
    geo = Geometrie(fig)
    ax = geo.ax

    proj_inverse = Transformer.from_crs(CRS_FIGURE, "EPSG:4326", always_xy=True)
    proj_directe = Transformer.from_crs("EPSG:4326", CRS_FIGURE, always_xy=True)

    arcs = [p for p in ax.patches if isinstance(p, FancyArrowPatch)]
    points = [c for c in ax.collections if type(c).__name__ == "PathCollection"]
    annotations = {}
    note_txt = None
    mrt_annot = None
    for t in ax.texts:
        if type(t).__name__ == "Annotation":
            annotations[tuple(np.round(t.xy, 3))] = t
        else:
            note_txt = t
    assert len(arcs) == len(points) == len(retenus), "arcs / points / flux : effectifs différents"

    # position de la Mauritanie = extrémité commune des flux (point d'ancrage « MRT » du code)
    mrt_xy = np.array(proj_directe.transform(*pts_ancrage["MRT"]))
    mrt_annot = annotations[tuple(np.round(mrt_xy, 3))]
    mrt_pt = geo.donnees_vers_pt(mrt_xy)

    # transformation affine m -> pt (aspect égal) : x_pt = x0 + (X - xmin)·k ; y_pt = y_haut + (ymax - Y)·k
    (xmin, xmax), (ymin, ymax) = ax.get_xlim(), ax.get_ylim()
    boite_axes = ax.get_window_extent(geo.rendu)
    ax_x0, ax_y0 = geo.pt(boite_axes.x0, boite_axes.y1)
    ax_w, ax_h = boite_axes.width * geo.s, boite_axes.height * geo.s
    k_pt_par_m = ax_w / (xmax - xmin)
    assert abs(ax_h / (ymax - ymin) - k_pt_par_m) < 1e-9, "aspect non égal"

    def metres_vers_pt(X, Y):
        return ax_x0 + (np.asarray(X) - xmin) * k_pt_par_m, ax_y0 + (ymax - np.asarray(Y)) * k_pt_par_m

    for iso, (lon, lat) in pts_ancrage.items():                     # l'analytique doit coller à transData
        X, Y = proj_directe.transform(lon, lat)
        px, py = metres_vers_pt(X, Y)
        qx, qy = geo.donnees_vers_pt((X, Y))
        assert abs(px - qx) < 1e-3 and abs(py - qy) < 1e-3, f"{iso} : transformation affine ≠ transData"

    s_d3, tx_d3, ty_d3, ecart_max, ecart_rms, n_ajust = ajuster_d3(metres_vers_pt, (xmin, xmax, ymin, ymax), proj_directe)

    # --- couleurs, produits -----------------------------------------------------------------------------------------------
    VF, VO, VS, OR = mod.VF, mod.VO, mod.VS, mod.OR
    NOIR, GRIS_TXT = mod.NOIR, mod.GRIS_TXT
    couleur_produit = {"the": VF.upper(), "sucre": VO.upper()}
    cle_produit = {"the": "tea", "sucre": "sugar"}

    # --- flux ---------------------------------------------------------------------------------------------------------
    flux = []
    for i, (ligne, arc, pts_coll) in enumerate(zip(retenus.itertuples(), arcs, points)):
        iso = ligne.iso3
        lon, lat = pts_ancrage[iso]
        X, Y = proj_directe.transform(lon, lat)
        decalage = np.array(pts_coll.get_offsets()[0], dtype=float)
        assert np.allclose(decalage, [X, Y], atol=1e-3), f"{iso} : point de la figure ≠ point recalculé"
        largeur = 0.8 + 9 * ligne.valeur_usd / vmax
        assert abs(arc.get_linewidth() - largeur) < 1e-9, f"{iso} : épaisseur du trait"
        rad = float(arc.get_connectionstyle().rad)
        assert rad == (0.25 if X > mrt_xy[0] else -0.25), f"{iso} : courbure"
        # chemin exact (après raccourcissement de 2 pt aux deux bouts par FancyArrowPatch) et chemin nominal arc3
        d_svg, sommets = svg_du_chemin(geo, arc.get_path())
        a_pt = geo.donnees_vers_pt((X, Y))
        dx, dy = mrt_pt[0] - a_pt[0], mrt_pt[1] - a_pt[1]
        # arc3 en pt (y vers le bas) : ctrl = milieu + (-rad·dy, +rad·dx)
        ctrl_nominal = [r3((a_pt[0] + mrt_pt[0]) / 2 - rad * dy), r3((a_pt[1] + mrt_pt[1]) / 2 + rad * dx)]
        # contrôle : les deux bouts du chemin exact (raccourci de 2 pt) doivent être sur la courbe nominale
        t = np.linspace(0, 1, 4001)[:, None]
        courbe = (1 - t) ** 2 * np.array(a_pt) + 2 * t * (1 - t) * np.array(ctrl_nominal) + t ** 2 * np.array(mrt_pt)
        for sommet in (sommets[0], sommets[-1]):
            assert np.min(np.hypot(*(courbe - np.array(sommet)).T)) < 0.05, f"{iso} : chemin exact hors de la courbe arc3 nominale"
        # étiquette éventuelle
        etiquette = None
        ann = annotations.get(tuple(np.round([X, Y], 3)))
        if ann is not None:
            etiquette = decrire_texte(geo, ann)
            etiquette["offsetPt"] = [float(ann.xyann[0]), float(-ann.xyann[1])]      # (dx, dy) en pt, y vers le bas
        valeur_musd = ligne.valeur_usd / 1e6
        part = 100 * ligne.valeur_usd / totaux[ligne.produit]
        rang_p = int(rang_produit[(rang_produit.produit == ligne.produit) & (rang_produit.iso3 == iso)].rang.iloc[0])
        annees = annuel.loc[(ligne.produit, iso)]
        flux.append({
            "rank": i + 1,
            "iso3": iso, "country": ligne.pays, "product": cle_produit[ligne.produit], "productCsv": ligne.produit,
            "valueUsd": float(ligne.valeur_usd), "valueMusd": float(valeur_musd), "sharePct": float(part),
            "productRank": rang_p,
            "origin": {"lon": float(lon), "lat": float(lat), "xyMeters": [round(float(X), 2), round(float(Y), 2)]},
            "xy": [r3(a_pt[0]), r3(a_pt[1])],
            "curve": {
                "rad": rad, "d": d_svg, "points": sommets, "nominalControl": ctrl_nominal,     # lecture : figure.curves
            },
            "stroke": {"widthPt": r3(largeur), "alpha": float(arc.get_alpha()), "cap": arc.get_capstyle(),
                       "color": couleur_produit[ligne.produit]},
            "dot": {"rPt": r3(math.sqrt(pts_coll.get_sizes()[0]) / 2 + pts_coll.get_linewidths()[0] / 2),
                    "fillRadiusPt": r3(math.sqrt(pts_coll.get_sizes()[0]) / 2), "strokeWidthPt": float(pts_coll.get_linewidths()[0]),
                    "color": couleur_produit[ligne.produit]},
            "label": etiquette,
            "yearlyUsd": {str(int(a)): float(v) for a, v in annees.items()},
        })

    # --- Mauritanie -------------------------------------------------------------------------------------------------------
    mrt_label = decrire_texte(geo, mrt_annot)
    mrt_label["offsetPt"] = [float(mrt_annot.xyann[0]), float(-mrt_annot.xyann[1])]
    mauritanie = {
        "iso3": "MRT", "country": "Mauritanie",
        "origin": {"lon": float(pts_ancrage["MRT"][0]), "lat": float(pts_ancrage["MRT"][1]),
                   "xyMeters": [round(float(mrt_xy[0]), 2), round(float(mrt_xy[1]), 2)]},
        "xy": [r3(mrt_pt[0]), r3(mrt_pt[1])],
        "color": OR.upper(),
        "label": mrt_label,
    }

    # --- note de bas de carte ------------------------------------------------------------------------------------------------
    note = decrire_texte(geo, note_txt)
    note["axesFraction"] = [float(note_txt.get_position()[0]), float(note_txt.get_position()[1])]

    # --- autres fournisseurs (sous le seuil) : pour les info-bulles, absents de la figure ------------------------------------
    # Le CSV garde quelques noms anglais (« Jordan », « Greece »…) : on prend le nom français de Natural Earth quand il existe.
    noms_fr = {f["properties"]["ADM0_A3"]: f["properties"]["NAME_FR"] for f in json.loads(GEOJSON_MONDE.read_text(encoding="utf-8"))["features"]}
    affiches = set(zip(retenus.produit, retenus.iso3))
    autres = {}
    for prod in ("the", "sucre"):
        reste = cumul[(cumul.produit == prod) & ~cumul.apply(lambda r: (r.produit, r.iso3) in affiches, axis=1)]
        autres[cle_produit[prod]] = {
            "valueUsd": float(reste.valeur_usd.sum()), "valueMusd": float(reste.valeur_usd.sum() / 1e6),
            "sharePct": float(100 * reste.valeur_usd.sum() / totaux[prod]), "countries": int(len(reste)),
            "largest": [{"country": noms_fr.get(r.iso3) or r.pays, "iso3": r.iso3, "valueMusd": float(r.valeur_usd / 1e6),
                         "sharePct": float(100 * r.valeur_usd / totaux[prod])}
                        for r in reste.sort_values("valeur_usd", ascending=False).head(3).itertuples()],
        }

    # --- slide Canva 16 ------------------------------------------------------------------------------------------------------
    image, titre_canva = lire_slide_canva()
    box = image["box"]
    echelle = box["w"] / geo.largeur_pt
    visible_h_pt = box["h"] / echelle
    canva = {
        "slide": 16,
        "title": {**titre_canva, "box": {k: round(v, 2) for k, v in titre_canva["box"].items()},
                  "fontPx": round(titre_canva["fontPx"], 2), "lineHeightPx": round(titre_canva["lineHeightPx"], 2)},
        "picture": {
            "image": IMG_CANVA, "imagePx": [728, 343],
            "boxPx": {k: round(v, 2) for k, v in box.items()},
            "cropBottomPct": image["cropBottomPct"],
            "pxPerPt": round(echelle, 4),
            "cropTopPt": CANVA_ROGNAGE_HAUT_PT,
            "viewBoxPt": [0, CANVA_ROGNAGE_HAUT_PT, r3(geo.largeur_pt), r3(visible_h_pt)],
            "transform": "x_slide = boxPx.x + pxPerPt·x_pt ; y_slide = boxPx.y + pxPerPt·(y_pt − cropTopPt)   (précision ≈ 1,5 px)",
            "note": "L'image PPTX est la figure ENTIÈRE réduite à 728 px de large, rognée de ≈ 42,8 pt en haut (marge transparente) ; "
                    "la forme n'en montre que les 84,95 % supérieurs (cropBottomPct = 17,709 % de dépassement en bas).",
        },
    }

    # --- projection ----------------------------------------------------------------------------------------------------------
    projection = {
        "name": "Equal Earth (Greenwich)", "crs": CRS_FIGURE, "d3Equivalent": "d3.geoEqualEarth",
        "frameMeters": {"xmin": xmin, "xmax": xmax, "ymin": ymin, "ymax": ymax},
        "ptPerMeter": float(f"{k_pt_par_m:.9g}"),
        "d3": {
            "scale": round(s_d3, 4), "translate": [round(tx_d3, 4), round(ty_d3, 4)],
            "usage": "d3.geoEqualEarth().scale(scale).translate(translate)([lon, lat]) → pt de la figure (viewBox 604,8 × 327,6)",
            "maxErrorPt": round(ecart_max, 3), "rmsErrorPt": round(ecart_rms, 3), "fitPoints": n_ajust,
            "note": f"d3 est sphérique, EPSG:8857 ellipsoïdal : écart max {ecart_max:.2f} pt (≈ {ecart_max * echelle:.1f} px de slide) dans le cadre ; "
                    "les ancres (xy) des flux et des étiquettes sont, elles, EXACTES (lues dans matplotlib).",
        },
    }

    # --- figure --------------------------------------------------------------------------------------------------------------
    figure = {
        "file": "figures/f08_carte_fournisseurs.png", "dpi": DPI,
        "sizePt": [r3(geo.largeur_pt), r3(geo.hauteur_pt)], "sizePx": [int(fig.bbox.width), int(fig.bbox.height)],
        "space": "pt de la figure : origine en haut à gauche, y vers le bas ; 1 pt = 220/72 px du PNG ; = unités du viewBox « 0 0 604.8 327.6 »",
        "axesPt": {"x": r3(ax_x0), "y": r3(ax_y0), "w": r3(ax_w), "h": r3(ax_h)},
        "clip": "polygones, flux et points sont écrêtés au rectangle axesPt ; les étiquettes et la note ne le sont pas",
        "curves": "flows[].curve.d = chemin exact dessiné par matplotlib (courbe de Bézier quadratique « M x,y Q cx,cy x,y » raccourcie de 2 pt à chaque bout) ; "
                  "curve.nominalControl = point de contrôle arc3 avant raccourcissement : milieu + (−rad·dy, +rad·dx) en pt, y vers le bas ; "
                  "rad = +0,25 si l'origine est à l'est de la Mauritanie, −0,25 sinon",
        "figureCode": {"file": "src/04_graphiques.py", "function": "g_carte", "sha256_12": empreinte},
        "driftCheck": {"pixelsDifferentFromPng": pixels_differents},
    }

    couleurs = {
        "tea": VF.upper(), "sugar": VO.upper(), "supplierCountry": VS.upper(), "mauritania": OR.upper(),
        "world": COULEUR_FOND_MONDE, "countryOutline": COULEUR_CONTOUR, "outlineWidthPt": 0.4,
        "text": NOIR.upper(), "note": GRIS_TXT.upper(),
    }

    totals = {
        "tea": {"valueUsd": float(totaux["the"]), "valueMusd": float(totaux["the"] / 1e6)},
        "sugar": {"valueUsd": float(totaux["sucre"]), "valueMusd": float(totaux["sucre"] / 1e6)},
        "note": "Dénominateur des parts : valeur totale importée du produit sur 2020–2025, TOUS fournisseurs (pas seulement ceux > 10 M USD)",
    }

    titre = titre_canva["text"]
    subtitle_original = ("Valeur importée cumulée 2020–2025 par pays d'origine (millions USD et part du total), "
                         "fournisseurs de plus de 10 M USD")
    source_originale = ("UN Comtrade, déclarations de la Mauritanie (HS 0902, 1701), consulté le 16/11/2026 ; valeurs cumulées 2020–2025 "
                        "(période comparable). Fond de carte : Natural Earth. Parts calculées par l'auteur.")
    f_s = resultats["fournisseurs"]["sucre"]["cumul_2020_2025_parts_pct"]
    trois = f_s["Brésil"] + f_s["Guatemala"] + f_s["Algérie"]
    kpi_chine = resultats["fournisseurs"]["the"]["cumul_2015_2025_parts_pct"]["Chine"]
    original = {
        "subtitle": subtitle_original,
        "source": source_originale,
        "kpi": {"value": typo(f"{nb(kpi_chine)} %"), "label": "du thé importé vient de Chine (valeur, 2015–2025)"},
        "bullets": [
            {"title": "Thé :", "text": typo("la Chine est le premier fournisseur chaque année depuis 2013 ; tous les autres pays réunis : moins de 2 % sur 2015–2025.")},
            {"title": "Sucre :", "text": typo(f"Brésil {nb(f_s['Brésil'])} %, Guatemala {nb(f_s['Guatemala'])} %, Algérie {nb(f_s['Algérie'])} % : "
                                              f"3 pays = {nb(trois)} % de la facture.")},
            {"title": None, "text": "Nos deux produits du quotidien viennent de l'autre bout du monde."},
        ],
        "note": "Textes de la version d'origine (21 slides) ; la slide Canva 16 ne garde que le titre et l'image de la carte.",
    }

    f_by = {f["iso3"]: f for f in flux}
    alt = typo("Carte du monde : flux d'importation vers la Mauritanie, valeur cumulée 2020–2025, épaisseur du trait proportionnelle à la valeur. "
           f"Thé : Chine, {nb(f_by['CHN']['valueMusd'])} millions de dollars, {nb(f_by['CHN']['sharePct'])} % du thé importé. "
           f"Sucre : Brésil, {nb(f_by['BRA']['valueMusd'])} millions de dollars, {nb(f_by['BRA']['sharePct'])} % ; "
           f"Guatemala {nb(f_by['GTM']['sharePct'])} % ; Algérie {nb(f_by['DZA']['sharePct'])} % ; Inde {nb(f_by['IND']['sharePct'])} % ; "
           f"France {nb(f_by['FRA']['sharePct'])} % ; Émirats arabes unis {nb(f_by['ARE']['sharePct'])} % ; "
           f"Pologne {nb(f_by['POL']['sharePct'])} % ; Nicaragua {nb(f_by['NIC']['sharePct'])} % (fournisseurs de plus de 10 millions de dollars).")

    meta = {
        "id": "fournisseurs", "canva": 16, "figure": "f08_carte_fournisseurs",
        "title": titre,
        "unit": "millions de dollars US courants (M USD), valeur importée cumulée 2020–2025 (valeurs déclarées par la Mauritanie)",
        "shareDefinition": "part = valeur du fournisseur / valeur totale importée du même produit sur 2020–2025 (tous fournisseurs), en %",
        "period": {"from": 2020, "to": 2025, "provisionalYear": 2025},
        "thresholdMusd": 10, "thresholdRule": "fournisseur retenu si valeur cumulée > 10 000 000 USD (strict) ; Maroc (9,94 M USD, sucre) est exclu",
        "products": {"tea": {"label": "thé", "hs": "0902", "csv": "the", "color": VF.upper()},
                     "sugar": {"label": "sucre", "hs": "1701", "csv": "sucre", "color": VO.upper()}},
        "colors": couleurs,
        "drawOrder": ["fond de carte monde (variante Canva seulement : #DEDACB, contour #F4F2E8 0,4 pt)",
                      "pays fournisseurs (#AFC49A, même contour)", "Mauritanie (#B9782D, même contour)",
                      "flux, du plus grand au plus petit (zorder 3 ; alpha 0,85, bouts ronds)",
                      "étiquettes puis note (texte, zorder 3, dessinés après les flux)",
                      "points d'origine (zorder 4 : AU-DESSUS des flux et des étiquettes)"],
        "variants": {
            "figurePng": "figures/f08_carte_fournisseurs.png (code actuel de g_carte) : pays fournisseurs et Mauritanie seulement, SANS fond de carte, fond transparent",
            "canvaImage": "image de la slide Canva 16 : même figure AVEC le fond de carte monde (pays #DEDACB, contour #F4F2E8) ; c'est ce que voit l'auteur",
            "recommended": "canvaImage : la slide web reproduit la slide Canva (fond de carte compris)",
        },
        "alt": alt,
        "original": original,
        "sources": [
            {"file": "data_prep/fournisseurs_par_pays.csv", "filter": "annee 2020–2025, groupé par (produit, pays, iso3)",
             "columns": ["valeur_usd"]},
            {"file": "data_prep/resultats.json", "keys": ["fournisseurs.*.cumul_2020_2025_musd", "fournisseurs.*.cumul_2020_2025_parts_pct",
                                                         "fournisseurs.the.cumul_2015_2025_parts_pct", "facture.*_cumul_2020_2025_musd"]},
            {"file": "src/04_graphiques.py", "function": "g_carte", "what": "géométrie : ancres, étiquettes, courbes, épaisseurs"},
            {"file": "tools/reference/pptx_unzipped/ppt/slides/slide16.xml", "what": "titre et boîte de l'image sur la slide Canva"},
        ],
        "generated": datetime.date.today().isoformat(), "script": "tools/data/build_fournisseurs.py",
    }

    donnees = {
        "meta": meta, "figure": figure, "projection": projection, "canva": canva,
        "totals": totals, "mauritania": mauritanie, "flows": flux, "others": autres, "note": note,
    }

    # ======================================================================================================================
    # ASSERTIONS : recoupement avec resultats.json, avec le titre et avec les étiquettes de la slide
    # ======================================================================================================================
    ref_f = resultats["fournisseurs"]
    nom_json = {"BRA": "Brésil", "GTM": "Guatemala", "DZA": "Algérie", "IND": "Inde", "FRA": "France",
                "ARE": "Émirats arabes unis", "NIC": "Nicaragua", "POL": "Pologne"}
    # (1) cumuls en M USD et parts de resultats.json (arrondis à 0,1) = valeurs recalculées
    for iso, nom in nom_json.items():
        f = f_by[iso]
        assert round(f["valueMusd"], 1) == ref_f["sucre"]["cumul_2020_2025_musd"][nom], f"{iso} : M USD ≠ resultats.json"
        assert round(f["sharePct"], 1) == ref_f["sucre"]["cumul_2020_2025_parts_pct"][nom], f"{iso} : part ≠ resultats.json"
        assert f["product"] == "sugar"
    assert round(f_by["CHN"]["valueMusd"], 1) == ref_f["the"]["cumul_2020_2025_musd"]["Chine"] == 130.5
    assert round(f_by["CHN"]["sharePct"], 1) == ref_f["the"]["cumul_2020_2025_parts_pct"]["Chine"] == 98.1
    # (2) les 8 fournisseurs de sucre de resultats.json (top 8) sont exactement nos 8 flux de sucre (seuil 10 M USD)
    assert set(ref_f["sucre"]["cumul_2020_2025_musd"]) == set(nom_json.values())
    assert [f["country"] for f in flux if f["product"] == "tea"] == ["Chine"]
    # (3) totaux = facture de resultats.json (arrondie à 1 M USD)
    assert round(totaux["sucre"] / 1e6) == resultats["facture"]["sucre_cumul_2020_2025_musd"] == 1503
    assert round(totaux["the"] / 1e6) == resultats["facture"]["the_cumul_2020_2025_musd"] == 133
    # (4) titre de la slide : Chine = 1er fournisseur de thé, Brésil = 1er fournisseur de sucre
    assert f_by["CHN"]["productRank"] == 1 and f_by["BRA"]["productRank"] == 1
    assert titre == "Deux fournisseurs dominent : la Chine pour le thé, le Brésil pour le sucre"
    assert "Chine" in titre and "thé" in titre and "Brésil" in titre and "sucre" in titre
    # (5) étiquettes : règle de g_carte appliquée aux données = texte de la figure = texte lu sur f08_carte_fournisseurs.png
    lu_sur_la_figure = {
        "CHN": "Chine — thé\n131 M USD · 98 %",
        "BRA": "Brésil — sucre\n1 041 M USD · 69 %",
        "GTM": "Guatemala — sucre\n185 M USD · 12 %",
        "DZA": "Algérie 8 %", "IND": "Inde 3 %", "FRA": "France 2 %", "ARE": "É.A.U. 2 %", "POL": "Pologne 1 %",
    }
    assert set(etiquettes_code) == set(lu_sur_la_figure), "ensemble d'étiquettes différent de g_carte"
    for iso, texte_lu in lu_sur_la_figure.items():
        f = f_by[iso]
        nom_affiche = etiquettes_code[iso][0]
        detaillee = iso in ("CHN", "BRA", "GTM")           # règle de g_carte : 3 étiquettes avec valeur en M USD
        recalcule = (f"{nom_affiche}\n{nb(f['valueMusd'])} M USD · {nb(f['sharePct'])} %" if detaillee
                     else f"{nom_affiche} {nb(f['sharePct'])} %")
        dans_la_figure = "\n".join(f["label"]["lines"])
        assert normaliser_espaces(dans_la_figure) == normaliser_espaces(recalcule) == normaliser_espaces(texte_lu), \
            f"{iso} : figure {dans_la_figure!r} / recalculé {recalcule!r} / lu {texte_lu!r}"
    assert f_by["NIC"]["label"] is None, "le Nicaragua n'a pas d'étiquette dans la figure"
    assert mauritanie["label"]["lines"] == ["Mauritanie"] and note["lines"] == [
        "Épaisseur du trait proportionnelle à la valeur importée 2020–2025 (fournisseurs > 10 M USD)",
        "vert foncé = thé · vert olive = sucre"]
    # (6) arrondis qui piègent : 130,53 → 131 (et non 130,5) ; 0,77 → 1 % ; 2,86 → 3 %
    assert nb(f_by["CHN"]["valueMusd"]) == "131" and nb(f_by["POL"]["sharePct"]) == "1" and nb(f_by["IND"]["sharePct"]) == "3"
    # (7) seuil strict : le Maroc (9,94 M USD) est exclu, le Nicaragua (11,8) et la Pologne (11,6) sont retenus
    maroc = cumul[(cumul.produit == "sucre") & (cumul.iso3 == "MAR")].valeur_usd.iloc[0]
    assert maroc < 10e6 and f_by["NIC"]["valueUsd"] > 10e6 and f_by["POL"]["valueUsd"] > 10e6
    # (8) épaisseurs : max = 9,8 pt (Brésil) ; formule 0,8 + 9·v/vmax
    assert f_by["BRA"]["stroke"]["widthPt"] == 9.8 and min(f["stroke"]["widthPt"] for f in flux) > 0.9
    # (9) tri : valeur décroissante = ordre de dessin
    assert [f["valueUsd"] for f in flux] == sorted((f["valueUsd"] for f in flux), reverse=True)
    # (10) somme des flux + autres = totaux (rien n'est perdu)
    for prod, cle in (("the", "tea"), ("sucre", "sugar")):
        somme = sum(f["valueUsd"] for f in flux if f["productCsv"] == prod) + autres[cle]["valueUsd"]
        assert abs(somme - totaux[prod]) < 1e-3, f"{prod} : flux + autres ≠ total"
    # (11) annuel : somme 2020–2025 = cumul
    for f in flux:
        assert abs(sum(f["yearlyUsd"].values()) - f["valueUsd"]) < 1e-3, f"{f['iso3']} : détail annuel ≠ cumul"
    # (12) texte de l'encadré d'origine : « 98 % », « 3 pays = 90 % » (somme exacte 89,9 ; attention 69 + 12 + 8 = 89 en arrondis)
    assert original["kpi"]["value"] == "98\u00a0%" and "3 pays = 90\u00a0%" in original["bullets"][1]["text"]
    # (13) géométrie : zone cartographique, projection d3, dérive
    assert abs(geo.largeur_pt - 604.8) < 1e-9 and abs(geo.hauteur_pt - 327.6) < 1e-9
    assert ecart_max < 0.5, f"ajustement d3 trop imprécis : {ecart_max:.3f} pt"
    if pixels_differents != 0:      # la figure du dépôt n'est plus celle que fabrique g_carte (code modifié, version de matplotlib…)
        message = (f"la figure reconstruite par g_carte diffère de figures/f08_carte_fournisseurs.png ({pixels_differents} pixels) "
                   "— régénérer la figure (src/04_graphiques.py) ou revoir ce script")
        assert not STRICT, message
        print("ATTENTION :", message, file=sys.stderr)

    # --- fond de carte ---------------------------------------------------------------------------------------------------
    entites, exclus, nb_points, nb_points_brut = construire_monde()
    ids_monde = {e["id"] for e in entites}
    assert {f["iso3"] for f in flux} | {"MRT"} <= ids_monde, "un pays de la carte manque dans world.js"
    assert "ATA" not in ids_monde and len(entites) == 176
    taille_world = ecrire_world(entites, exclus, nb_points, nb_points_brut)
    assert taille_world <= 250 * 1024, f"world.js trop gros : {taille_world} octets"

    # --- écriture de fournisseurs.js -----------------------------------------------------------------------------------------
    entete = ("/* ATAY — données de la slide « fournisseurs » (Canva 16) : " + titre + "\n"
              "   Figure d'origine : figures/f08_carte_fournisseurs.png (fonction g_carte() de src/04_graphiques.py) ; image PPTX : " + IMG_CANVA + ".\n"
              f"   Généré par tools/data/build_fournisseurs.py le {meta['generated']} — NE PAS MODIFIER À LA MAIN (relancer le script).\n"
              "   Sources et colonnes :\n"
              "     - data_prep/fournisseurs_par_pays.csv : annee, produit, pays, iso3, valeur_usd (cumul 2020–2025 par produit/pays, seuil > 10 M USD)\n"
              "     - data_prep/resultats.json : fournisseurs.{the,sucre}.cumul_2020_2025_{musd,parts_pct}, fournisseurs.the.cumul_2015_2025_parts_pct,\n"
              "       facture.{the,sucre}_cumul_2020_2025_musd (recoupements)\n"
              "     - src/04_graphiques.py::g_carte : points d'ancrage (lon, lat), courbes arc3, épaisseurs, étiquettes — lus dans la figure elle-même\n"
              "     - tools/reference/pptx_unzipped/ppt/slides/slide16.xml : titre et boîte de l'image sur la slide Canva\n"
              "   Lecture : flows[] = un flux par fournisseur > 10 M USD, du plus grand au plus petit (= ordre de dessin) ; valueUsd = valeur brute,\n"
              "   sharePct = part du total du produit (tous fournisseurs) ; xy / curve.d / label.* sont en POINTS de la figure (viewBox 0 0 604.8 327.6,\n"
              "   y vers le bas) ; projection.d3 donne scale/translate pour projeter le fond de carte (ATAY.data.world) dans le même espace ;\n"
              "   canva.picture.viewBoxPt = portion de la figure visible sur la slide Canva. label.lines = textes exacts de la figure (U+00A0 avant %,\n"
              "   U+202F milliers). original = textes de la version d'origine absents de la slide Canva (utiles aux info-bulles).\n"
              "   Spécification complète : tools/reference/chart_specs/fournisseurs.md */")
    taille = ecrire_js(SORTIE_FOURNISSEURS, "fournisseurs", donnees, entete, profondeur_max=4)

    # --- compte rendu ----------------------------------------------------------------------------------------------------
    print("fournisseurs.js :", SORTIE_FOURNISSEURS.relative_to(RACINE), f"({taille} octets)")
    print("world.js        :", SORTIE_WORLD.relative_to(RACINE), f"({taille_world} octets, {len(entites)} pays, {nb_points} points sur {nb_points_brut})")
    print(f"figure identique au PNG du dépôt : {pixels_differents} pixel(s) différent(s)")
    print(f"d3.geoEqualEarth().scale({s_d3:.4f}).translate([{tx_d3:.4f}, {ty_d3:.4f}]) : écart max {ecart_max:.3f} pt, rms {ecart_rms:.3f} pt")
    for f in flux:
        etiq = " / ".join(f["label"]["lines"]) if f["label"] else "(pas d'étiquette)"
        print(f"  {f['rank']} {f['iso3']} {f['product']:5s} {f['valueMusd']:9.3f} M USD  {f['sharePct']:6.2f} %  trait {f['stroke']['widthPt']:.3f} pt  {etiq}")
    print("OK — toutes les assertions sont passées.")


if __name__ == "__main__":
    main()
