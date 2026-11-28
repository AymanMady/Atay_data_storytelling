#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Construit presentation_web/data/conclusion.js  (slide nouvelle « Boire l'atay, c'est importer le cours mondial du sucre », recette HARVEST R4).

Le texte est LU dans src/05_presentation.py (section « # 18. Conclusion et sources », partie « message clé / pistes / limites »)
avec le module `ast` : rien n'est retapé à la main. On en tire
  • title    : le titre-message (3e argument de cadre(...) de la section) ;
  • message  : le paragraphe « Message clé » ;
  • pistes   : les trois propositions « Pistes (propositions, hors données) » (puce « • » retirée) ;
  • limites  : la phrase « Limites », aussi découpée en cinq éléments (séparateur « ; ») pour les puces de la slide
               (même mots ; première lettre en capitale ; point final retiré).
La moitié « Sources » de la slide d'origine est reprise par la slide `sources` (autre fichier de données).

Le script se termine par des ASSERTIONS : les affirmations du message (facture « presque doublée depuis 2020 », « plus que le blé »,
consommation « stable par habitant ») sont recoupées avec data_prep/resultats.json (un texte ne doit jamais contredire les données) ;
le texte lu est comparé au texte attendu de la slide (aperçu d'origine).

Lancement (depuis n'importe où) :
  /home/mady/Documents/cours/datastory-telling/project/.venv/bin/python \
      /home/mady/Documents/cours/datastory-telling/project/atay-datastory/presentation_web/tools/data/build_conclusion.py
"""
import sys

sys.dont_write_bytecode = True  # ne jamais écrire de .pyc dans src/ (dossier de l'étudiant)

import ast
import datetime
import json
import re
import subprocess
from pathlib import Path

ID = "conclusion"
RACINE = Path(__file__).resolve().parents[3]  # …/atay-datastory
PREP = RACINE / "data_prep"
WEB = RACINE / "presentation_web"
SORTIE = WEB / "data" / f"{ID}.js"
SOURCE_PY = RACINE / "src" / "05_presentation.py"
NBSP, NNBSP = " ", " "

R = json.load(open(PREP / "resultats.json", encoding="utf-8"))
ECHECS, NB_OK = [], 0


def verifier(cond, msg):
    """Enregistre une assertion ; le script se termine en erreur à la fin si l'une d'elles échoue."""
    global NB_OK
    if cond:
        NB_OK += 1
    else:
        ECHECS.append(msg)
        print(f"  ÉCHEC : {msg}")


# ── Lecture du texte dans src/05_presentation.py ─────────────────────────────────────────────────────────────────────────
def lire_section():
    """Renvoie (titre, [(taille, texte), …]) de la section « # 18. Conclusion et sources » (liste `paras` de la 1re moitié)."""
    texte = SOURCE_PY.read_text(encoding="utf-8")
    arbre = ast.parse(texte)
    debut = next(i for i, l in enumerate(texte.splitlines(), 1) if l.startswith("# 18. Conclusion et sources"))

    titre, paras = None, None
    for noeud in ast.walk(arbre):
        if getattr(noeud, "lineno", 0) < debut:
            continue
        # cadre(s, len(slides) + 1, "CONCLUSION ET SOURCES", "<pied>", "<sous-titre>", "<titre>")
        if (isinstance(noeud, ast.Call) and getattr(noeud.func, "id", "") == "cadre" and len(noeud.args) >= 6
                and isinstance(noeud.args[2], ast.Constant) and noeud.args[2].value == "CONCLUSION ET SOURCES"):
            titre = noeud.args[5].value
        # paras = [Para([Run("…", taille, …)], apres=…), …]  — la PREMIÈRE affectation de la section
        if (paras is None and isinstance(noeud, ast.Assign) and isinstance(noeud.targets[0], ast.Name) and noeud.targets[0].id == "paras"
                and isinstance(noeud.value, ast.List)):
            paras = []
            for p in noeud.value.elts:                       # Para([Run(...)], apres=…)
                run = p.args[0].elts[0]                      # Run("texte", taille, couleur, gras, police)
                paras.append((run.args[1].value, run.args[0].value))
    return titre, paras


TITRE, PARAS = lire_section()


def decouper(paras):
    """[(taille, texte)] → message, pistes, limites (les intitulés « Message clé », « Pistes… », « Limites » servent de repères)."""
    textes = [t for _, t in paras]
    i_msg, i_pis, i_lim = textes.index("Message clé"), textes.index("Pistes (propositions, hors données)"), textes.index("Limites")
    message = " ".join(textes[i_msg + 1:i_pis]).strip()
    pistes = [re.sub(r"^•\s*", "", t) for t in textes[i_pis + 1:i_lim]]
    limites = " ".join(textes[i_lim + 1:]).strip()
    return {"label": "Message clé", "text": message}, {"label": textes[i_pis], "items": pistes}, {"label": "Limites", "text": limites}


MESSAGE, PISTES, LIMITES = decouper(PARAS)


def puces_limites(phrase):
    """« A ; b ; c. » → ["A", "B", "C"] : mêmes mots, première lettre en capitale, point final retiré."""
    morceaux = [m.strip() for m in phrase.rstrip(".").split(";")]
    return [m[0].upper() + m[1:] for m in morceaux if m]


LIMITES["items"] = puces_limites(LIMITES["text"])

META = {
    "id": ID,
    "tier": "core",
    "title": TITRE,
    "origin": "src/05_presentation.py, section « # 18. Conclusion et sources » (apercu_slides/slide_21.png) : message clé, pistes, limites ; la moitié « Sources » est reprise par la slide `sources`",
    "generated": datetime.date.today().isoformat(),
}
D = {"meta": META, "message": MESSAGE, "pistes": PISTES, "limites": LIMITES}


# ── Assertions ───────────────────────────────────────────────────────────────────────────────────────────────────────────
def controles():
    verifier(TITRE == "Boire l'atay, c'est importer le cours mondial du sucre", f"titre : {TITRE!r}")
    verifier(MESSAGE["text"].startswith("Notre consommation de thé et de sucre est stable par habitant") and MESSAGE["text"].endswith("plus que le blé."),
             "message clé")
    verifier(len(PISTES["items"]) == 3 and PISTES["items"][0].startswith("Fiabiliser la valorisation douanière")
             and PISTES["items"][1].startswith("Suivre le risque prix du sucre") and PISTES["items"][2].startswith("Sensibiliser à la quantité de sucre"),
             "trois pistes")
    verifier(LIMITES["text"] == "Importations ≠ ingestion ; valeurs douanières incertaines ; pas de données d'enquête ménages ouvertes (EPCV) ; 2025 provisoire ; corrélations sans causalité.",
             "texte des limites")
    verifier(len(LIMITES["items"]) == 5, "cinq limites")
    # les mots des puces = les mots de la phrase d'origine (aucune information retirée ni ajoutée)
    verifier(" ; ".join(i[0].lower() + i[1:] if k else i for k, i in enumerate(LIMITES["items"])) + "." == LIMITES["text"].replace("Importations ≠", "Importations ≠"),
             "les puces des limites reconstituent la phrase d'origine")
    # affirmations du message clé recoupées avec les données
    fa = R["facture"]
    f2020, f2024 = fa["sucre_musd"]["2020"] + fa["the_musd"]["2020"], fa["sucre_musd"]["2024"] + fa["the_musd"]["2024"]
    verifier(1.8 < f2024 / f2020 < 2.0, f"« facture presque doublée depuis 2020 » : ×{f2024 / f2020:.2f}")
    ble = R["poids"]["alim_2024_musd"]["Blé"]
    verifier(f2024 > ble, f"« pèse plus que le blé » : facture {f2024:.1f} M USD > blé {ble:.1f} M USD")
    for nom in ("the", "sucre"):
        c = R["croissance_volumes"][nom]
        var = c["kg_hab_2023_2025"] / c["kg_hab_2015_2017"] - 1
        verifier(abs(var) < 0.10, f"« stable par habitant » ({nom}) : {var:+.1%}")
    verifier(R["decomposition_sucre_2020_2024"]["part_effet_prix_pct"] > 50, "« sous l'effet des prix » : l'effet prix explique plus de la moitié de la hausse")
    verifier(max(R["fournisseurs"]["the"]["cumul_2015_2025_parts_pct"].values()) > 90 and max(R["fournisseurs"]["sucre"]["cumul_2015_2025_parts_pct"].values()) > 60,
             "« dépend de deux fournisseurs » : un fournisseur domine le thé (Chine) et un le sucre (Brésil)")


# ── Écriture ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
ENTETE = f"""/* ATAY — données de la slide « {ID} » (nouvelle, style HARVEST R4) : « {TITRE} »
   Source du contenu : {META['origin']}.
   Généré par tools/data/build_conclusion.py le {META['generated']} — NE PAS ÉDITER À LA MAIN (relancer le script).
   Lecture : message.text = « Message clé » ; pistes.items = les trois propositions (hors données) ; limites.text = la phrase d'origine,
   limites.items = ses cinq éléments (mêmes mots, première lettre en capitale) pour les puces. Aucun chiffre dans ce texte : les affirmations
   (facture presque doublée, plus que le blé, stable par habitant) sont vérifiées par le script contre data_prep/resultats.json. */
"""


def dumps(v, level=0, width=170):
    """JSON lisible : tout conteneur qui tient sur une ligne y reste, les autres sont indentés (JSON pur, valide en JavaScript)."""
    pad = "  " * level
    sc = lambda x: json.dumps(x, ensure_ascii=False, allow_nan=False)  # noqa: E731

    def compact(x):
        if isinstance(x, dict):
            return "{" + ", ".join(f"{sc(k)}: {compact(y)}" for k, y in x.items()) + "}"
        if isinstance(x, list):
            return "[" + ", ".join(compact(y) for y in x) + "]"
        return sc(x)

    court = compact(v)
    if not isinstance(v, (dict, list)) or not v or len(court) + len(pad) <= width:
        return court
    if isinstance(v, dict):
        inner = ",\n".join(f"{pad}  {sc(k)}: {dumps(x, level + 1, width)}" for k, x in v.items())
        return "{\n" + inner + "\n" + pad + "}"
    inner = ",\n".join(f"{pad}  {dumps(x, level + 1, width)}" for x in v)
    return "[\n" + inner + "\n" + pad + "]"


def ecrire():
    corps = dumps(D).replace(NNBSP, "\\u202f").replace(NBSP, "\\u00a0")
    texte_js = (ENTETE + "(window.ATAY = window.ATAY || {}).data = window.ATAY.data || {};  "
                + f"window.ATAY.data['{ID}'] = " + corps + ";\n")
    SORTIE.parent.mkdir(parents=True, exist_ok=True)
    SORTIE.write_text(texte_js, encoding="utf-8")
    print(f"Écrit : {SORTIE.relative_to(RACINE)} ({len(texte_js.encode('utf-8')) / 1024:.1f} Ko)")


def controle_node():
    """Charge le fichier avec node (vm, sans navigateur) et compare à l'objet Python."""
    from shutil import which
    if which("node") is None:
        print("  (node introuvable : relecture JavaScript sautée)")
        return
    js = ("const vm=require('vm'),fs=require('fs');const ctx={window:{}};vm.createContext(ctx);"
          f"vm.runInContext(fs.readFileSync({json.dumps(str(SORTIE))},'utf8'),ctx);"
          f"process.stdout.write(JSON.stringify(ctx.window.ATAY.data[{json.dumps(ID)}]));")
    out = subprocess.run(["node", "-e", js], capture_output=True, text=True)
    verifier(out.returncode == 0, f"node n'a pas pu charger {SORTIE.name} : {out.stderr.strip()[:300]}")
    if out.returncode == 0:
        verifier(json.loads(out.stdout) == json.loads(json.dumps(D)), "le fichier relu par node diffère des données calculées")
        print("  node : data/conclusion.js se charge et correspond exactement aux données calculées")


if __name__ == "__main__":
    controles()
    ecrire()
    controle_node()
    if ECHECS:
        print(f"\nÉCHEC : {len(ECHECS)} assertion(s) en défaut :")
        for e in ECHECS:
            print("  -", e)
        sys.exit(1)
    print(f"\nToutes les assertions sont satisfaites ({NB_OK} vérifications).")
