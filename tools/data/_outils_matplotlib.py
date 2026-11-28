# -*- coding: utf-8 -*-
"""Outils communs aux scripts de données qui relisent la GÉOMÉTRIE d'une figure matplotlib de src/04_graphiques.py
(build_fournisseurs.py, build_concentration.py). Module d'import, pas un script : rien à lancer ici.

Idée : plutôt que de mesurer un PNG, on rejoue la fonction g_*() de la figure en remplaçant `sauver` par une capture, puis on
interroge les objets matplotlib (axes, rectangles, textes) avec leurs transformations. Trois précautions :

  1. la mise en page « constrained » de matplotlib dépend de l'historique des rendus : seule la PREMIÈRE passe (celle de savefig)
     redonne le PNG de figures/. `figure_figee` l'exécute donc d'abord, compare au PNG (0 pixel de différence attendu), puis GÈLE la
     mise en page pour que les rendus suivants (lecture des boîtes de texte à 220 dpi) ne la recalculent plus ;
  2. les coordonnées sont converties en POINTS de la figure (1 pt = 1/72 pouce, origine en haut à gauche, y vers le bas) : c'est
     l'espace d'un viewBox SVG « 0 0 largeur_pt hauteur_pt » ;
  3. les lignes de base des textes viennent de la mise en page interne du moteur (Text._get_layout), recoupée avec get_window_extent.
"""
import ast
import hashlib
import importlib.util
import io
import json
import re

import numpy as np
from matplotlib.colors import to_hex
from PIL import Image

DPI = 220                      # résolution d'export des figures (fig.savefig(dpi=220) dans 04_graphiques.sauver)
ESPACES = {" ": "\\u202f", " ": "\\u00a0", "−": "\\u2212", " ": "\\u2028", " ": "\\u2029"}


# ---------------------------------------------------------------------------
# Écriture des fichiers data/<id>.js
# ---------------------------------------------------------------------------
def propre(o):
    """Convertit récursivement les types numpy/pandas en types Python (JSON)."""
    if isinstance(o, dict):
        return {str(k): propre(v) for k, v in o.items()}
    if isinstance(o, (list, tuple)):
        return [propre(v) for v in o]
    if isinstance(o, (np.integer,)):
        return int(o)
    if isinstance(o, (np.floating,)):
        return float(o)
    if isinstance(o, np.ndarray):
        return [propre(v) for v in o.tolist()]
    return o


def r3(x):
    """Arrondi à 3 décimales (0,001 pt = 0,002 px de la figure)."""
    return round(float(x), 3)


def scalaire(o):
    return o is None or isinstance(o, (bool, int, float, str))


def en_json(o):
    """JSON compact d'un objet (séparateurs courts), texte français conservé tel quel."""
    return json.dumps(o, ensure_ascii=False, separators=(", ", ": "), allow_nan=False)


def js_lisible(o, profondeur_max=3, niveau=0, pas=2):
    """JSON lisible : objets développés jusqu'à `profondeur_max`, tableaux de scalaires et petits objets sur une ligne."""
    marge = " " * (pas * niveau)
    marge1 = " " * (pas * (niveau + 1))
    if scalaire(o) or niveau >= profondeur_max:
        return en_json(o)
    if isinstance(o, dict):
        if not o:
            return "{}"
        lignes = [f'{marge1}{json.dumps(str(k), ensure_ascii=False)}: {js_lisible(v, profondeur_max, niveau + 1, pas)}'
                  for k, v in o.items()]
        return "{\n" + ",\n".join(lignes) + f"\n{marge}}}"
    if isinstance(o, list):
        if not o:
            return "[]"
        if all(scalaire(v) for v in o):
            return en_json(o)
        lignes = [f"{marge1}{js_lisible(v, profondeur_max, niveau + 1, pas)}" for v in o]
        return "[\n" + ",\n".join(lignes) + f"\n{marge}]"
    raise TypeError(type(o))


def echapper(texte):
    """Rend visibles les espaces insécables et le signe moins (\\u202f, \\u00a0, \\u2212) dans le fichier JS."""
    for car, seq in ESPACES.items():
        texte = texte.replace(car, seq)
    return texte


def ecrire_js(chemin, identifiant, objet, entete, profondeur_max=3):
    """Écrit `entete` + `window.ATAY.data['<identifiant>'] = {…};` puis relit le fichier : le JSON relu doit être identique à l'objet."""
    corps = echapper(js_lisible(propre(objet), profondeur_max))
    contenu = (f"{entete}\n(window.ATAY = window.ATAY || {{}}).data = window.ATAY.data || {{}};  "
               f"window.ATAY.data['{identifiant}'] = {corps};\n")
    chemin.parent.mkdir(parents=True, exist_ok=True)
    chemin.write_text(contenu, encoding="utf-8")
    texte = chemin.read_text(encoding="utf-8")
    debut = texte.index(f"window.ATAY.data['{identifiant}'] = ") + len(f"window.ATAY.data['{identifiant}'] = ")
    relu = json.loads(texte[debut:texte.rindex(";")])
    assert relu == json.loads(json.dumps(propre(objet))), f"{chemin.name} : aller-retour JSON différent"
    return len(contenu.encode("utf-8"))


def typo(texte):
    """Typographie française de la slide : espace insécable avant « % » (ARCHITECTURE §2.7)."""
    return texte.replace(" %", " %")


def normaliser_espaces(texte):
    """Pour comparer deux chaînes : toutes les espaces (fines, insécables) deviennent une espace simple."""
    return re.sub(r"[   ]", " ", texte)


# ---------------------------------------------------------------------------
# Rejeu de la figure d'origine
# ---------------------------------------------------------------------------
def charger_graphiques(chemin_source):
    """Importe src/04_graphiques.py comme module (son code de haut niveau lit les CSV et resultats.json, rien d'autre)."""
    spec = importlib.util.spec_from_file_location("atay_graphiques_04", chemin_source)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def capturer_figure(mod, fonction, nom_figure):
    """Exécute mod.<fonction>() avec `sauver` remplacé : la figure est capturée au lieu d'être écrite (figures/ n'est jamais touché)."""
    prises = {}
    mod.sauver = lambda fig, nom: prises.__setitem__(nom, fig)
    getattr(mod, fonction)()
    return prises[nom_figure]


def empreinte_fonction(chemin_source, nom_fonction):
    """(empreinte de 12 hex du code de la fonction g_*, nœud AST) : détecte une modification de la figure."""
    source = chemin_source.read_text(encoding="utf-8")
    for noeud in ast.parse(source).body:
        if isinstance(noeud, ast.FunctionDef) and noeud.name == nom_fonction:
            segment = ast.get_source_segment(source, noeud)
            return hashlib.sha256(segment.encode("utf-8")).hexdigest()[:12], noeud
    raise RuntimeError(f"{nom_fonction} introuvable dans {chemin_source.name}")


def litteral_de_fonction(noeud_fonction, nom):
    """Valeur littérale (dict, tuple…) affectée à la variable locale `nom` dans une fonction g_* du code source."""
    for n in ast.walk(noeud_fonction):
        if isinstance(n, ast.Assign) and len(n.targets) == 1 and isinstance(n.targets[0], ast.Name) and n.targets[0].id == nom:
            return ast.literal_eval(n.value)
    raise RuntimeError(f"variable `{nom}` introuvable (ou non littérale) dans {noeud_fonction.name}")


def ecart_au_png(fig, chemin_png):
    """Nombre de pixels qui diffèrent entre la figure rendue (savefig à 220 dpi, fond transparent) et le PNG de figures/.
    0 = la géométrie lue ici est bien celle de la figure que l'auteur a sous les yeux ; -1 = dimensions différentes."""
    tampon = io.BytesIO()
    fig.savefig(tampon, dpi=DPI, transparent=True, format="png")
    nouvelle = np.array(Image.open(io.BytesIO(tampon.getvalue())).convert("RGBA")).astype(int)
    ancienne = np.array(Image.open(chemin_png).convert("RGBA")).astype(int)
    if nouvelle.shape != ancienne.shape:
        return -1
    return int((np.abs(nouvelle - ancienne).max(axis=2) > 0).sum())


def figure_figee(mod, fonction, nom_figure, chemin_png):
    """(figure, pixels différents du PNG) : rend la figure une première fois (= le PNG), puis gèle sa mise en page (voir l'en-tête)."""
    fig = capturer_figure(mod, fonction, nom_figure)
    pixels_differents = ecart_au_png(fig, chemin_png)
    fig.set_layout_engine("none")
    return fig, pixels_differents


class Geometrie:
    """Passage des coordonnées d'affichage matplotlib (px à 220 dpi, origine en bas) aux points de la figure
    (1 pt = 1/72 in ; origine en haut à gauche ; y vers le bas) : l'espace du viewBox de la figure."""

    def __init__(self, fig):
        fig.set_dpi(DPI)
        fig.canvas.draw()
        self.fig = fig
        self.ax = fig.axes[0]
        self.rendu = fig.canvas.get_renderer()
        self.s = 72.0 / DPI
        self.hauteur_px = fig.bbox.height
        self.largeur_pt = fig.bbox.width * self.s
        self.hauteur_pt = fig.bbox.height * self.s

    def pt(self, x_px, y_px):
        return (x_px * self.s, (self.hauteur_px - y_px) * self.s)

    def donnees_vers_pt(self, xy):
        return self.pt(*self.ax.transData.transform(xy))

    def etendue_pt(self, texte):
        """Boîte [x0, y0, x1, y1] d'un texte, en pt de la figure (y vers le bas)."""
        e = texte.get_window_extent(self.rendu)
        x0, y1 = self.pt(e.x0, e.y0)
        x1, y0 = self.pt(e.x1, e.y1)
        return [r3(x0), r3(y0), r3(x1), r3(y1)]

    def lignes_de_base_pt(self, texte):
        """Ordonnée (pt, y vers le bas) de la ligne de base de chaque ligne d'un texte matplotlib.
        Lue dans la mise en page même du moteur (Text._get_layout : API privée, mais c'est elle que matplotlib utilise pour dessiner),
        puis recoupée avec la boîte publique get_window_extent : le bas de la dernière ligne (base + descente) doit coller au bas de la boîte."""
        boite, lignes, _ = texte._get_layout(self.rendu)
        e = texte.get_window_extent(self.rendu)
        ys = []
        for ligne in lignes:
            (_, h, d), *position = ligne[1:]            # (texte, (largeur, hauteur, descente), (x, y)) ou (…, x, y) selon la version
            y = position[0][1] if len(position) == 1 else position[1]
            ys.append(e.y1 + (y - boite.y1))            # ordonnée d'affichage (px, y vers le haut) de la ligne de base
        assert abs((ys[-1] - d) - e.y0) < 0.05, "mise en page du texte : lecture des lignes de base obsolète"
        return [r3((self.hauteur_px - y) * self.s) for y in ys]

    def x_alignement_pt(self, texte):
        """Abscisse (pt) du point d'alignement horizontal du texte (bord gauche, centre ou bord droit selon `ha`)."""
        e = texte.get_window_extent(self.rendu)
        x = {"left": e.x0, "right": e.x1, "center": (e.x0 + e.x1) / 2}[texte.get_ha()]
        return r3(x * self.s)


def decrire_texte(geo, t):
    """Un texte matplotlib en pt de la figure : lignes, abscisse d'alignement, lignes de base, ancrage, corps, graisse, couleur, boîte."""
    poids = t.get_fontweight()
    if float(t.get_rotation()) % 360:       # texte pivoté (libellé de l'axe y) : la mise en page interne n'est pas pivotée, on ne garde que la boîte
        return {"lines": [typo(l) for l in t.get_text().split("\n")], "rotation": float(t.get_rotation()), "fontPt": float(t.get_fontsize()),
                "weight": "bold" if str(poids) in ("bold", "700", "600", "800", "900") else "normal",
                "color": to_hex(t.get_color()).upper(), "bboxPt": geo.etendue_pt(t)}
    bases = geo.lignes_de_base_pt(t)
    return {
        "lines": [typo(l) for l in t.get_text().split("\n")],
        "x": geo.x_alignement_pt(t),
        "baselines": bases,
        "anchor": {"left": "start", "center": "middle", "right": "end"}[t.get_ha()],
        "fontPt": float(t.get_fontsize()),
        "weight": "bold" if str(poids) in ("bold", "700", "600", "800", "900") else "normal",
        "color": to_hex(t.get_color()).upper(),
        "linePitchPt": r3(bases[1] - bases[0]) if len(bases) > 1 else None,
        "bboxPt": geo.etendue_pt(t),
    }
