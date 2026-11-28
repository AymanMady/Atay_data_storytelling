#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Construit presentation_web/data/problematique.js  (slide « problematique », style HARVEST R3).

Titre : « Trois verres par jour, des centaines de milliers de tonnes par an ».

Le contenu vient de la slide d'origine (src/05_presentation.py, section « # 2. Introduction et problématique »). Rien n'est retapé :
  * les TEXTES sont lus dans l'arbre syntaxique (ast) du script d'origine : titre, paragraphe d'introduction (f-string évaluée avec la
    même fonction nb() et le même dictionnaire M = resultats.json["moyenne_2023_2025"]), étiquette et question de la problématique,
    liste `qs` des trois verres (étiquette, question, mots-clés), « Fil rouge », niveaux de remplissage des verres (`niveau=…`) ;
  * les CHIFFRES du paragraphe (18 430 t de thé, 447 559 t de sucre) viennent de data_prep/resultats.json (moyenne_2023_2025) ;
    l'info-bulle riche des deux nombres relit les autres champs de cette même feuille (kg par habitant, M USD).
Le paragraphe est stocké en « gabarit » (`{the_t}`, `{sucre_t}`) : le JS remplace les marqueurs par des compteurs animés.

Contrôles en fin de script : chaque texte retrouvé dans la source, gabarit recomposé = texte évalué, fichier relu par node.

Lancement :
  /home/mady/Documents/cours/datastory-telling/project/.venv/bin/python \
      /home/mady/Documents/cours/datastory-telling/project/atay-datastory/presentation_web/tools/data/build_problematique.py
"""
import ast
import datetime
import json
import shutil
import subprocess
import sys
from pathlib import Path

ID = "problematique"
RACINE = Path(__file__).resolve().parents[3]            # .../atay-datastory
WEB = RACINE / "presentation_web"
SRC = RACINE / "src" / "05_presentation.py"
RESULTATS = RACINE / "data_prep" / "resultats.json"
OUT = WEB / "data" / f"{ID}.js"
NNBSP = " "


def nb(x, d=0):
    """Même fonction que src/05_presentation.py : « 18 430 » (espace fine insécable U+202F), virgule décimale, signe moins typographique."""
    s = f"{abs(x):,.{d}f}".replace(",", NNBSP).replace(".", ",")
    return ("−" if x < 0 else "") + s


# ---------------------------------------------------------------------------
# Lecture de la source d'origine par analyse syntaxique
# ---------------------------------------------------------------------------
SOURCE = SRC.read_text(encoding="utf-8")
TREE = ast.parse(SOURCE)
R = json.loads(RESULTATS.read_text(encoding="utf-8"))
M = R["moyenne_2023_2025"]
ENV = {"nb": nb, "M": M}


def evaluer(node, env=None):
    """Évalue une expression de la source (constante, f-string, tuple…) dans un environnement restreint."""
    expr = ast.Expression(body=node)
    ast.fix_missing_locations(expr)
    return eval(compile(expr, str(SRC), "eval"), {"__builtins__": {}}, dict(env or ENV))


def chaines(prefixe):
    """Toutes les chaînes (Constant ou JoinedStr évalué) de la source qui commencent par `prefixe`."""
    trouvees = []
    for n in ast.walk(TREE):
        if isinstance(n, (ast.Constant, ast.JoinedStr)):
            try:
                v = evaluer(n)
            except Exception:
                continue
            if isinstance(v, str) and v.startswith(prefixe):
                trouvees.append(v)
    return trouvees


def une(prefixe):
    t = chaines(prefixe)
    assert t, f"texte introuvable dans {SRC.name} : {prefixe!r}"
    t = sorted(set(t), key=len, reverse=True)      # une f-string contient ses fragments constants : on garde le texte le plus long
    assert all(t[0].startswith(x) for x in t), f"texte ambigu : {prefixe!r} -> {t}"
    return t[0]


def affectation(nom):
    """Valeur littérale de l'affectation de premier niveau `nom = [...]`."""
    for n in TREE.body:
        if isinstance(n, ast.Assign) and any(isinstance(t, ast.Name) and t.id == nom for t in n.targets):
            return evaluer(n.value)
    raise AssertionError(f"affectation « {nom} » introuvable dans {SRC.name}")


# Section « # 2. Introduction et problématique » : les lignes de la source servent de garde-fou (la section doit exister).
assert "# 2. Introduction et problématique" in SOURCE

titre = une("Trois verres par jour")
intro = une("L'atay est un rituel quotidien")
etiquette = une("Problématique")
question = une("Que révèlent les données du commerce extérieur")
fil_rouge = une("Fil rouge :")
verres_src = affectation("qs")                          # [(« 1er verre », question, mots-clés), …]
assert len(verres_src) == 3 and all(len(v) == 3 for v in verres_src)

# Niveaux de remplissage des trois verres : l'expression `niveau=0.35 + 0.2 * i` de la boucle `for i, (v, q, d) in enumerate(qs)`.
niveaux = None
for n in ast.walk(TREE):
    if isinstance(n, ast.For) and isinstance(n.target, ast.Tuple) and isinstance(n.iter, ast.Call) and getattr(n.iter.func, "id", "") == "enumerate":
        if any(isinstance(a, ast.Name) and a.id == "qs" for a in n.iter.args):
            for c in ast.walk(n):
                if isinstance(c, ast.keyword) and c.arg == "niveau":
                    niveaux = [round(float(evaluer(c.value, {"i": i})), 4) for i in range(3)]
assert niveaux and len(niveaux) == 3, "niveaux de remplissage des verres introuvables dans la source"

# ---------------------------------------------------------------------------
# Gabarit du paragraphe : on remplace les nombres formatés par des marqueurs, puis on vérifie la recomposition.
# ---------------------------------------------------------------------------
the_txt, sucre_txt = nb(M["the_t"]), nb(M["sucre_t"])
assert intro.count(the_txt) == 1 and intro.count(sucre_txt) == 1
gabarit = intro.replace(the_txt, "{the_t}").replace(sucre_txt, "{sucre_t}")
assert gabarit.replace("{the_t}", the_txt).replace("{sucre_t}", sucre_txt) == intro
periode = "2023–2025"
assert f"({periode})" in intro

# « Fil rouge : … » = étiquette + corps (le JS souligne quatre expressions du corps ; elles doivent exister mot pour mot).
assert fil_rouge.startswith("Fil rouge : ")
corps_fil = fil_rouge[len("Fil rouge : "):]
SOULIGNES = ["stable en volume", "de plus en plus chère", "concentrée", "mal mesurée"]
for s in SOULIGNES:
    assert s in corps_fil, f"expression à souligner absente du fil rouge : {s!r}"

# ---------------------------------------------------------------------------
# Données
# ---------------------------------------------------------------------------
verres = []
for i, (lab, q, mots) in enumerate(verres_src):
    verres.append({"n": i + 1, "label": lab, "question": q, "keywords": mots, "to": f"verre-{i + 1}", "level": niveaux[i]})

data = {
    "meta": {
        "id": ID,
        "tier": "extra",
        "generated": datetime.date.today().isoformat(),
        "sources": ["src/05_presentation.py (section « # 2. Introduction et problématique »)",
                    "data_prep/resultats.json → moyenne_2023_2025"],
        "recipe": "R3 · collage de photos (HARVEST « Moments Shared Over Tea »)",
    },
    "title": titre,
    "intro": {
        "template": gabarit,                      # « … {the_t} t de thé et {sucre_t} t de sucre par an (2023–2025). »
        "text": intro,                            # texte complet, nombres formatés (contrôle)
        "period": periode,
        "the_t": M["the_t"], "sucre_t": M["sucre_t"],
        "the_kg_hab": M["the_kg_hab"], "sucre_kg_hab": M["sucre_kg_hab"],
        "the_musd": M["the_musd"], "sucre_musd": M["sucre_musd"],
        "ratio_sucre_the_tonnes": M["ratio_sucre_the_tonnes"],
    },
    "problematique": {"label": etiquette, "question": question},
    "verres": verres,
    "filRouge": {"label": "Fil rouge", "text": corps_fil, "full": fil_rouge, "highlights": SOULIGNES},
}

# ---------------------------------------------------------------------------
# Écriture
# ---------------------------------------------------------------------------
entete = f"""/* ATAY — données de la slide « problematique » — FICHIER GÉNÉRÉ, ne pas éditer à la main.
   Script générateur : presentation_web/tools/data/build_problematique.py        Date : {datetime.date.today().isoformat()}
   Sources :
     src/05_presentation.py (# 2. Introduction et problématique)   titre, paragraphe (f-string évaluée avec nb() et M), « Problématique »,
                                                                   les trois verres (liste qs : étiquette, question, mots-clés), « Fil rouge »,
                                                                   niveaux de remplissage des verres (niveau=0.35 + 0.2 * i)
     data_prep/resultats.json → moyenne_2023_2025                  the_t, sucre_t (paragraphe) ; the_kg_hab, sucre_kg_hab, the_musd, sucre_musd (info-bulle)
   Le paragraphe est un gabarit : {{the_t}} et {{sucre_t}} sont remplacés par des compteurs animés (format français, U+202F). */
"""
corps = "(window.ATAY = window.ATAY || {}).data = window.ATAY.data || {};  window.ATAY.data['" + ID + "'] = " + json.dumps(data, ensure_ascii=False, indent=2) + ";\n"
OUT.write_text(entete + corps, encoding="utf-8")
print("écrit :", OUT.relative_to(RACINE))

# ---------------------------------------------------------------------------
# Contrôles : le fichier se recharge avec node et contient les mêmes valeurs ; les textes sont bien dans la source.
# ---------------------------------------------------------------------------
# Les textes viennent de l'arbre syntaxique : une chaîne écrite sur plusieurs lignes (concaténation implicite) n'apparaît pas telle quelle
# dans le fichier ; on vérifie donc le début de chaque texte (30 premiers caractères) et chaque mot-clé de verre en entier.
for t in (titre, etiquette, question, corps_fil):
    assert t[:30] in SOURCE, f"texte absent de la source : {t[:30]!r}"
for _, q, mots in verres_src:
    assert q in SOURCE and mots in SOURCE

node = shutil.which("node")
if node:
    js = ("const vm=require('vm'),fs=require('fs');const w={};vm.createContext(w);w.window=w;"
          f"vm.runInContext(fs.readFileSync({json.dumps(str(OUT))},'utf8'),w);"
          f"const d=w.ATAY.data['{ID}'];"
          "console.log(JSON.stringify({t:d.title,n:d.verres.length,the:d.intro.the_t,sucre:d.intro.sucre_t,niv:d.verres.map(v=>v.level)}));")
    r = subprocess.run([node, "-e", js], capture_output=True, text=True)
    assert r.returncode == 0, r.stderr
    lu = json.loads(r.stdout)
    assert lu["t"] == titre and lu["n"] == 3 and lu["the"] == M["the_t"] and lu["sucre"] == M["sucre_t"]
    print("relu par node :", r.stdout.strip())
else:
    print("node introuvable : relecture ignorée", file=sys.stderr)
print("OK")
