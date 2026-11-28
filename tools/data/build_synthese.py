#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Construit presentation_web/data/synthese.js  (slide nouvelle « Trois verres, trois réponses », recette HARVEST R2).

Contenu repris MOT POUR MOT de la slide 17 de la version d'origine (src/05_presentation.py, section « # 17. Synthèse »,
aperçu apercu_slides/slide_20.png) : titre, sous-titre, question de chaque verre, 3 lignes « chiffre + libellé » par verre,
bandeau de conclusion en bas de colonne, ligne de source.

Aucun chiffre n'est retapé : tout nombre affiché est lu dans data_prep/resultats.json / resultats_complements.json
(mêmes expressions que le script d'origine). Le script se termine par des ASSERTIONS qui recoupent
  • les nombres affichés avec la figure d'origine (apercu_slides/slide_20.png, transcription des 9 chiffres) ;
  • les affirmations qualitatives du texte (« stable », « presque doublé », « plus que le blé », « sans baisse en 2025 »)
    avec les données (un texte ne doit jamais contredire resultats*.json).

Forme du fichier (pour js/slides/31-synthese.js) :
  meta    {id, title, subtitle, source{before, link, after}}
  columns [{n, go, title, level, rows[{parts, text, label}], banner}]
    n        1, 2, 3 (le verre) ; go = id de la slide-verre ; level = n/3 (remplissage du verre de l'en-tête)
    parts    éléments du chiffre : {"t": "texte"} ou {"n": nombre, "d": décimales} (compteur animé au format français)
    text     le chiffre tel qu'il s'affiche à l'état final (lu par les tests)
    label    le libellé, déjà au format français (espaces insécables avant « : », « % », « × »)
    banner   le bandeau de conclusion de la colonne

Lancement (depuis n'importe où) :
  /home/mady/Documents/cours/datastory-telling/project/.venv/bin/python \
      /home/mady/Documents/cours/datastory-telling/project/atay-datastory/presentation_web/tools/data/build_synthese.py
"""
import sys

sys.dont_write_bytecode = True  # ne jamais écrire de .pyc dans src/ (dossier de l'étudiant)

import datetime
import json
import re
import subprocess
from pathlib import Path

ID = "synthese"
RACINE = Path(__file__).resolve().parents[3]  # …/atay-datastory
PREP = RACINE / "data_prep"
WEB = RACINE / "presentation_web"
SORTIE = WEB / "data" / f"{ID}.js"
NBSP, NNBSP = " ", " "

R = json.load(open(PREP / "resultats.json", encoding="utf-8"))
RC = json.load(open(PREP / "resultats_complements.json", encoding="utf-8"))

ECHECS, NB_OK = [], 0


def verifier(cond, msg):
    """Enregistre une assertion ; le script se termine en erreur à la fin si l'une d'elles échoue."""
    global NB_OK
    if cond:
        NB_OK += 1
    else:
        ECHECS.append(msg)
        print(f"  ÉCHEC : {msg}")


def nb(x, d=0):
    """Nombre au format français (comme nb() du script d'origine, mais avec l'espace fine insécable U+202F des milliers)."""
    s = f"{abs(x):,.{d}f}".replace(",", NNBSP).replace(".", ",")
    return ("−" if x < 0 else "") + s


# ── Valeurs lues dans les résultats (mêmes expressions que src/05_presentation.py, section 17) ────────────────────────────
A24 = R["annee_reference"]["2024"]
FA = R["facture"]
M = R["moyenne_2023_2025"]
BIL = R["bilan_fao_2023"]
INT = R["international_2023"]
FO = R["fournisseurs"]
DEC = R["decomposition_sucre_2020_2024"]
PU = R["prix_unitaires"]
ME = R["menages"]
BU, DI = RC["budgets"], RC["diabete"]
BRESIL_2024 = R["bresil_part_quantite_sucre"]["2024"]

chine_pct = FO["the"]["cumul_2015_2025_parts_pct"]["Chine"]
facture_2024 = A24["sucre_musd"] + A24["the_musd"]
facture_2020 = FA["sucre_musd"]["2020"] + FA["the_musd"]["2020"]
ratio_miroir = PU["the_ratio_miroir_moy_2015_2025"]
ratio_sante = BU["ratio_facture_sante"]["2024"]
sucre_milliers_t = round(M["sucre_t"] / 1000) * 1000          # « 448 000 t » (447 559 t arrondies au millier)
diabetiques = round(DI["nb_2022"] / 1000) * 1000              # « 248 000 »


def compteur(n, d=0, suffix="", prefix=""):
    """Chiffre animé : [préfixe texte] + compteur + [suffixe texte]. text = rendu final français."""
    parts = []
    if prefix:
        parts.append({"t": prefix})
    parts.append({"n": n, "d": d})
    if suffix:
        parts.append({"t": suffix})
    return {"parts": parts, "text": prefix + nb(n, d) + suffix}


def texte(t):
    return {"parts": [{"t": t}], "text": t}


def plage(a, b):
    """« 25→40 » : deux compteurs reliés par une flèche."""
    return {"parts": [{"n": a, "d": 0}, {"t": "→"}, {"n": b, "d": 0}], "text": f"{nb(a)}→{nb(b)}"}


def ligne(valeur, label):
    return {"parts": valeur["parts"], "text": valeur["text"], "label": label}


PCT, TIMES = NBSP + "%", "×" + NBSP

COLUMNS = [
    {"n": 1, "go": "verre-1", "title": "1er verre — Combien ?", "level": 1 / 3,
     "rows": [
         ligne(compteur(INT["the_kg_hab"], 1, NBSP + "kg"),
               f"de thé par habitant et par an : {nb(INT['the_x_mediane'])}{NBSP}× la médiane mondiale"),
         ligne(compteur(sucre_milliers_t, 0, NBSP + "t"),
               f"de sucre importées par an ; {nb(BIL['sucre_part_autres_pct'])}{PCT} hors alimentation (FAO)"),
         ligne(texte("stable"), "par habitant depuis 2015 : la population fait le volume"),
     ],
     "banner": "Une consommation massive et structurelle."},
    {"n": 2, "go": "verre-2", "title": "2e verre — Qui et combien ?", "level": 2 / 3,
     "rows": [
         ligne(compteur(round(chine_pct), 0, PCT),
               f"du thé vient de Chine ; {nb(BRESIL_2024)}{PCT} du sucre du Brésil (2024)"),
         ligne(compteur(round(facture_2024), 0, NBSP + "M" + NBSP + "USD"),
               f"en 2024, presque doublé depuis 2020 ({nb(DEC['part_effet_prix_pct'])}{PCT} effet prix)"),
         ligne(compteur(ratio_miroir, 1, prefix=TIMES), "écart entre valeur chinoise et valeur déclarée du thé"),
     ],
     "banner": "Une dépendance concentrée, chère et mal mesurée."},
    {"n": 3, "go": "verre-3", "title": "3e verre — Quel impact ?", "level": 3 / 3,
     "rows": [
         ligne(compteur(ratio_sante, 1, prefix=TIMES),
               "le budget de la Santé : c'est la facture thé + sucre (2024), plus que le blé"),
         ligne(plage(round(ME["detail_2019"]), round(ME["detail_2024"])),
               f"MRU le kilo au marché (+{nb(ME['detail_hausse_2019_2024_pct'])}{PCT}), sans baisse en 2025"),
         ligne(compteur(diabetiques, 0),
               f"adultes diabétiques, × {nb(DI['x_nb_1990_2022'])} depuis 1990 ; sucre = {nb(BIL['sucre_part_calories_pct'])}{PCT} des calories"),
     ],
     "banner": "Un poids sur la balance commerciale, les ménages et la santé."},
]

META = {
    "id": ID,
    "tier": "core",
    "title": "Trois verres, trois réponses",
    "subtitle": "Les résultats majeurs de l'enquête, un verre après l'autre",
    "source": {
        "before": "Sources : UN Comtrade, FAOSTAT, Banque mondiale, PAM, OMS, ONU WPP, Lois de finances — ",
        "link": "voir la slide Sources",
        "after": ". Chiffres calculés par l'auteur à partir de ces sources.",
    },
    "origin": "src/05_presentation.py, section « # 17. Synthèse » (apercu_slides/slide_20.png) ; nombres lus dans data_prep/resultats.json et resultats_complements.json",
    "generated": datetime.date.today().isoformat(),
}
D = {"meta": META, "columns": COLUMNS}


# ── Assertions ───────────────────────────────────────────────────────────────────────────────────────────────────────────
def controles():
    # 1. Les 9 chiffres de la figure d'origine (apercu_slides/slide_20.png, lus à l'œil sur l'image)
    attendu = [
        ["3,3 kg", "448 000 t", "stable"],
        ["98 %", "352 M USD", "× 3,2"],
        ["× 2,5", "25→40", "248 000"],
    ]
    norm = lambda s: s.replace(NBSP, " ").replace(NNBSP, " ")  # noqa: E731
    for col, att in zip(COLUMNS, attendu):
        for row, a in zip(col["rows"], att):
            verifier(norm(row["text"]) == norm(a), f"chiffre « {row['text']} » ≠ figure d'origine « {a} »")
    # 2. Libellés : fragments de nombres de la figure d'origine
    flat = " ".join(norm(r["label"]) for c in COLUMNS for r in c["rows"])
    for frag in ["8 × la médiane", "55 % hors alimentation", "92 % du sucre du Brésil", "(78 % effet prix)", "(+60 %)", "× 6 depuis 1990", "sucre = 13 % des calories"]:
        verifier(norm(frag) in flat.replace(NBSP, " "), f"fragment de libellé absent : « {frag} »")
    # 3. Titres et bandeaux (texte exact de l'original)
    verifier([c["title"].replace(NBSP, " ") for c in COLUMNS] == ["1er verre — Combien ?", "2e verre — Qui et combien ?", "3e verre — Quel impact ?"], "titres de colonnes")
    verifier([c["banner"] for c in COLUMNS] == ["Une consommation massive et structurelle.", "Une dépendance concentrée, chère et mal mesurée.",
                                                "Un poids sur la balance commerciale, les ménages et la santé."], "bandeaux de conclusion")
    # 4. Affirmations qualitatives du texte, recoupées avec les données
    the_hab = R["croissance_volumes"]["the"]; su_hab = R["croissance_volumes"]["sucre"]
    for nom, c in (("thé", the_hab), ("sucre", su_hab)):
        var = c["kg_hab_2023_2025"] / c["kg_hab_2015_2017"] - 1
        verifier(abs(var) < 0.10, f"« stable par habitant » : {nom} varie de {var:+.1%} (kg/hab 2015–2017 → 2023–2025)")
    verifier(1.8 < facture_2024 / facture_2020 < 2.0, f"« presque doublé depuis 2020 » : facture ×{facture_2024 / facture_2020:.2f}")
    ble_2024 = R["poids"]["alim_2024_musd"]["Blé"]
    verifier(facture_2024 > ble_2024, f"« plus que le blé » : facture {facture_2024:.1f} M USD > blé {ble_2024:.1f} M USD")
    verifier(ME["detail_var_2024_2025_pct"] >= 0, "« sans baisse en 2025 » : le prix de détail ne baisse pas")
    verifier(abs(round(BRESIL_2024) - 92) == 0, "92 % du sucre du Brésil en 2024 (valeur de l'original)")
    verifier(abs(DEC["part_effet_prix_pct"] - 78) < 0.5 and abs(DI["x_nb_1990_2022"] - 6) < 0.5, "78 % effet prix ; × 6 depuis 1990")
    # 5. Cohérence avec la slide « budgets » (× 2,5 en 2024) et « diabete » (≈ 248 000)
    verifier(ratio_sante == 2.5 and diabetiques == 248000, "× 2,5 (budgets) et 248 000 (diabete)")
    verifier([c["level"] for c in COLUMNS] == [1 / 3, 2 / 3, 1.0], "niveaux de remplissage 1/3, 2/3, 3/3")


# ── Écriture ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
ENTETE = f"""/* ATAY — données de la slide « {ID} » (nouvelle, style HARVEST R2) : « {META['title']} »
   Source du contenu : {META['origin']}.
   Généré par tools/data/build_synthese.py le {META['generated']} — NE PAS ÉDITER À LA MAIN (relancer le script).
   Lecture : columns[] = les 3 verres ; rows[].parts = chiffre (« n » = compteur animé, « t » = texte) ; rows[].text = chiffre final ;
   rows[].label = libellé (espaces insécables déjà posées) ; banner = bandeau de conclusion ; level = remplissage du verre (1/3, 2/3, 3/3).
   Chaque nombre vient de data_prep/resultats.json (international_2023, moyenne_2023_2025, bilan_fao_2023, fournisseurs, annee_reference,
   decomposition_sucre_2020_2024, prix_unitaires, menages, bresil_part_quantite_sucre) ou de resultats_complements.json (budgets, diabete). */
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
    corps = dumps(D).replace(NNBSP, "\\u202f").replace(NBSP, "\\u00a0")  # espaces insécables rendues visibles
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
        print("  node : data/synthese.js se charge et correspond exactement aux données calculées")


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
