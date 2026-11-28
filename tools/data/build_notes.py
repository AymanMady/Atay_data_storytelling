#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Notes de l'orateur : ../src/script_oral.py  ->  data/notes.js  (ATAY.notes['<id>']).

Les notes ne sont JAMAIS recopiées à la main. Ce script IMPORTE le script oral de l'étudiant
(dictionnaires `_BASE` et `_AJOUTS`) : ses chiffres sont calculés par lui depuis
data_prep/resultats.json et data_prep/resultats_complements.json, donc ils restent ceux des résultats.

Usage (depuis presentation_web/ ; Python 3 standard, aucune bibliothèque tierce) :
    python3 tools/data/build_notes.py            génère data/notes.js, contrôle, affiche le tableau
    python3 tools/data/build_notes.py --check    n'écrit rien ; échoue si data/notes.js n'est pas à jour
    python3 tools/data/build_notes.py --details  ajoute la provenance (feuille JSON) de chaque chiffre calculé
    (avec l'environnement du projet : ../../.venv/bin/python tools/data/build_notes.py)

Forme produite, pour CHAQUE id de js/order.js, dans l'ordre de js/order.js :
    ATAY.notes['<id>'] = { duree (s, entier), a_dire, graphique, interpretation, transition, origine }

Règles de correspondance (clé du script d'origine -> id du deck) :
    1 title · 2 problematique · 3 methode · 4 the-kg-hab · 6 par-habitant · 'cafe' the-cafe · 7 bilan-sucre
    8 fournisseurs · 9 concentration · 10 facture · 11 prix-2020 · 12 miroir · 13 poids · 'budget' budgets
    14 menages · 15 sante · 'diabete' diabete · 16 simulation · 17 synthese                    (origine 'script_oral')
    5  -> the-importations + sucre-importations : texte coupé à « Le sucre arrive en dents de scie… »,
          chaque slide reçoit sa moitié (pas de duplication du texte dit) ; la durée est partagée ;
          `interpretation` et `transition` (qui parlent du sucre et mènent à « par habitant ») vont à
          sucre-importations ; `graphique` (barres orange, 2025 hachurée) vaut pour les deux séries.
    18 -> conclusion (texte avant « Merci… ») · merci (« Merci, je suis prêt pour vos questions. » + « Fin — questions. »)
          · sources (partie « sources/limites » : graphique + interpretation, rien à dire)  (origine 'script_oral (coupé)')
    plan                : dernière partie de la note de 'problematique' (« J'y réponds en trois verres… ») + sa transition.
                          'problematique' garde son texte complet (reprise, pas déplacement).
    verre-1/2/3         : a_dire = `transition` de la slide du script qui PRÉCÈDE la première slide de ce verre
                          (3 -> verre 1, 7 -> verre 2, 12 -> verre 3) ; sinon phrase neutre construite avec la seule
                          question du verre (origine 'neutre').
    histoire-intro / histoire-1…5 : a_dire = texte exact de la slide Canva (ppt/slides/slideN.xml, N = `canva` de
                          js/order.js), titre puis paragraphe séparés par un saut de ligne ; graphique = « Photo d'archive » ;
                          autres champs vides (origine 'slide').

Durées (secondes) : « 40 s » du script ; durée partagée proportionnellement à la longueur du texte dit quand un
texte est coupé en plusieurs slides (le total du script est conservé) ; DUREE_DEFAUT_S pour les slides sans durée
propre dans le script.

Contrôle des chiffres (voir « Contrôle des chiffres » plus bas) — par analyse AST du script oral :
    • nombres CALCULÉS ({…} des f-strings) : chacun ne lit que des feuilles numériques de resultats*.json (chemins résolus) ;
    • nombres ÉCRITS EN DUR (les seuls qui peuvent devenir faux) : chacun est épinglé sur la valeur JSON qui le fonde
      (arrondie à la précision écrite) ; un nombre non épinglé ou périmé fait échouer le contrôle ;
    • affirmations en toutes lettres vérifiables (« six marchés », « diabète a doublé »…), journal de nettoyage.
"""
from __future__ import annotations

import argparse
import ast
import csv
import hashlib
import importlib.util
import json
import math
import re
import shutil
import subprocess
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

# ---------------------------------------------------------------------------
# Chemins
# ---------------------------------------------------------------------------
WEB = Path(__file__).resolve().parents[2]                  # presentation_web/
RACINE = WEB.parent                                        # racine du projet ATAY
SCRIPT_ORAL = RACINE / "src" / "script_oral.py"
ORDER_JS = WEB / "js" / "order.js"
RESULTATS = RACINE / "data_prep" / "resultats.json"
COMPLEMENTS = RACINE / "data_prep" / "resultats_complements.json"
JOURNAL = RACINE / "data_prep" / "journal_nettoyage.csv"
SLIDES_CANVA = WEB / "tools" / "reference" / "pptx_unzipped" / "ppt" / "slides"
SORTIE = WEB / "data" / "notes.js"

# ---------------------------------------------------------------------------
# Paramètres de la mission
# ---------------------------------------------------------------------------
DUREE_DEFAUT_S = 20            # slides sans durée propre dans le script (consigne de la mission)
CIBLE_COMPLETE_S = (13 * 60, 15 * 60)   # plage indicative annoncée pour la version complète
CIBLE_COURS_S = (10 * 60, 12 * 60)      # consigne du cours (projet.pdf) : présentation orale de 10–12 minutes
CHAMPS = ("duree", "a_dire", "graphique", "interpretation", "transition", "origine")
CHAMPS_TEXTE = ("a_dire", "graphique", "interpretation", "transition")
ORIGINES = ("script_oral", "script_oral (coupé)", "slide", "neutre")
SANS_A_DIRE = {"sources"}      # seule slide dont il n'y a rien à dire à voix haute (limites montrées si question)

# Correspondance directe : clé du script d'origine -> id du deck (1 slide du script = 1 slide web)
DIRECT = {
    1: "title", 2: "problematique", 3: "methode", 4: "the-kg-hab", 6: "par-habitant",
    "cafe": "the-cafe", 7: "bilan-sucre", 8: "fournisseurs", 9: "concentration", 10: "facture",
    11: "prix-2020", 12: "miroir", 13: "poids", "budget": "budgets", 14: "menages", 15: "sante",
    "diabete": "diabete", 16: "simulation", 17: "synthese",
}
# Premier / dernier id web qui reprend une clé du script (le dernier porte la transition ; sert au contrôle des enchaînements)
ENTREE = {**DIRECT, 5: "the-importations", 18: "conclusion"}
SORTIE_ID = {**DIRECT, 5: "sucre-importations", 18: "merci"}
# Ids web qui reprennent une clé du script (affichage du contrôle des chiffres)
IDS_DE = {**{k: [v] for k, v in DIRECT.items()}, 2: ["problematique", "plan"],
          5: ["the-importations", "sucre-importations"], 18: ["conclusion", "merci", "sources"]}

MARQUEUR_SUCRE = "Le sucre arrive en dents de scie"     # coupe de la slide 5 (thé | sucre)
MARQUEUR_MERCI = "Merci, je suis prêt pour vos questions."   # coupe de la slide 18 (conclusion | merci)
MARQUEUR_PLAN = "J'y réponds en trois verres"            # dernière partie de la note 'problematique'
GRAPHIQUE_HISTOIRE = "Photo d'archive"
PREFIXES_VERRE = ("1er verre", "2e verre", "3e verre")    # début des titres du script pour les slides de chaque verre


# ---------------------------------------------------------------------------
# Lecture des sources
# ---------------------------------------------------------------------------
def charger_script_oral():
    """Importe src/script_oral.py par son chemin, sans écrire de __pycache__ chez l'étudiant."""
    ancien = sys.dont_write_bytecode
    sys.dont_write_bytecode = True
    try:
        spec = importlib.util.spec_from_file_location("script_oral_atay", SCRIPT_ORAL)
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
    except Exception as e:                             # une clé de resultats*.json a disparu, une erreur de syntaxe…
        raise SystemExit(f"ERREUR : src/script_oral.py ne s'exécute plus ({type(e).__name__}: {e}).")
    finally:
        sys.dont_write_bytecode = ancien
    for nom in ("_BASE", "_AJOUTS", "ORDRE"):
        if not hasattr(module, nom):
            raise SystemExit(f"ERREUR : {SCRIPT_ORAL.name} n'expose plus `{nom}` (structure du script oral modifiée).")
    return module


def lire_order_js():
    """Lit sections et slides dans js/order.js (source unique de l'enchaînement). Contrôlé ensuite par Node."""
    src = ORDER_JS.read_text(encoding="utf-8")
    sections = {}
    for m in re.finditer(r"\{\s*n:\s*(\d+)\s*,\s*label:\s*'((?:[^'\\]|\\.)*)'(?:\s*,\s*q:\s*'((?:[^'\\]|\\.)*)')?\s*\}", src):
        sections[int(m.group(1))] = {"label": m.group(2).replace("\\'", "'"),
                                     "q": (m.group(3) or "").replace("\\'", "'")}
    slides = []
    for m in re.finditer(r"\{\s*id:\s*'([^']+)'\s*,\s*section:\s*(\d+)\s*,\s*tier:\s*'(\w+)'\s*,\s*kind:\s*'(\w+)'\s*,"
                         r"\s*canva:\s*(\d+|null)\s*\}", src):
        slides.append({"id": m.group(1), "section": int(m.group(2)), "tier": m.group(3), "kind": m.group(4),
                       "canva": None if m.group(5) == "null" else int(m.group(5))})
    attendu = len(re.findall(r"\bid:\s*'", src))
    if not slides or len(slides) != attendu:
        raise SystemExit(f"ERREUR : js/order.js lu partiellement ({len(slides)} slides reconnues sur {attendu} `id:`).")
    return sections, slides


def texte_slide_canva(numero):
    """Texte exact d'une slide Canva : chaque zone de texte (ordre du document), paragraphes séparés par « \\n »."""
    ns_a = "{http://schemas.openxmlformats.org/drawingml/2006/main}"
    ns_p = "{http://schemas.openxmlformats.org/presentationml/2006/main}"
    racine = ET.parse(SLIDES_CANVA / f"slide{numero}.xml").getroot()
    blocs = []
    for forme in racine.iter(ns_p + "sp"):
        paragraphes = []
        for para in forme.iter(ns_a + "p"):
            morceaux = []
            for noeud in para:
                if noeud.tag in (ns_a + "r", ns_a + "fld"):
                    t = noeud.find(ns_a + "t")
                    morceaux.append((t.text or "") if t is not None else "")
                elif noeud.tag == ns_a + "br":
                    morceaux.append("\n")
            ligne = "".join(morceaux).strip()
            if ligne:
                paragraphes.append(ligne)
        if paragraphes:
            blocs.append("\n".join(paragraphes))
    return "\n".join(blocs)


def nb_decisions_journal():
    """Nombre de décisions tracées dans le journal de nettoyage (lignes du CSV)."""
    with JOURNAL.open(encoding="utf-8", newline="") as f:
        return sum(1 for _ in csv.DictReader(f))


def empreinte(chemin):
    return hashlib.sha256(Path(chemin).read_bytes()).hexdigest()[:12]


# ---------------------------------------------------------------------------
# Outils de texte
# ---------------------------------------------------------------------------
def typo_fr(texte):
    """Typographie du deck (ARCHITECTURE §2.7) : espace insécable avant « % » (jamais de « % » orphelin en bout de ligne)."""
    return re.sub(r"(?<=\d) %", "\u00a0%", texte)


def normaliser(texte):
    """Forme comparable : espaces insécables -> espace, espaces multiples réduits."""
    return re.sub(r"\s+", " ", texte.replace("\u00a0", " ").replace("\u202f", " ")).strip()


def sans_guillemets(texte):
    """« Phrase » -> Phrase (une transition se lit à voix haute : les guillemets sont la marque du script)."""
    m = re.fullmatch(r"«\s*(.*?)\s*»", texte.strip(), flags=re.S)
    return m.group(1) if m else texte.strip()


def secondes(duree_script):
    m = re.fullmatch(r"\s*(\d+)\s*s\s*", duree_script)
    if not m:
        raise SystemExit(f"ERREUR : durée illisible dans le script oral : {duree_script!r}")
    return int(m.group(1))


def couper(texte, marqueur):
    """Coupe `texte` juste avant `marqueur` (qui doit apparaître une seule fois). Renvoie (avant, à partir du marqueur)."""
    if texte.count(marqueur) != 1:
        raise SystemExit(f"ERREUR : le marqueur {marqueur!r} doit apparaître une fois exactement ({texte.count(marqueur)}).")
    i = texte.index(marqueur)
    return texte[:i].strip(), texte[i:].strip()


def repartir(total, poids):
    """Répartit l'entier `total` proportionnellement à `poids` (plus grand reste, chaque part >= 1 s) : la somme est conservée."""
    somme = sum(poids)
    brut = [total * p / somme for p in poids]
    parts = [int(b) for b in brut]
    for i in sorted(range(len(poids)), key=lambda k: brut[k] - parts[k], reverse=True)[: total - sum(parts)]:
        parts[i] += 1
    for i in range(len(parts)):
        if parts[i] < 1:
            j = max(range(len(parts)), key=lambda k: parts[k])
            parts[i] += 1
            parts[j] -= 1
    return parts


def mmss(s):
    return f"{s // 60}:{s % 60:02d}"


# ---------------------------------------------------------------------------
# Corrections pilotées par les données
# ---------------------------------------------------------------------------
# Nombres écrits EN DUR dans le script oral dont la valeur de référence est une donnée du projet qui peut évoluer.
# (clé du script, id web, champ, motif dont le GROUPE 1 est le nombre écrit, fonction qui donne la valeur de référence, raison)
# Le script oral d'origine dit « 19 décisions de nettoyage » alors que data_prep/journal_nettoyage.csv en compte 21 et que le
# livrable d'origine (ATAY_presentation.pptx, slide « Données et méthodologie ») affiche « 21 décisions tracées » (calcul en
# direct). La note est donc alignée sur les données ; la correction est dite partout (en-tête de notes.js, sortie, rapport).
# Si l'étudiant corrige son script, la règle devient sans effet.
CORRECTIONS = [
    (3, "methode", "interpretation", r"(\d+)(?= décisions de nettoyage)", nb_decisions_journal,
     "data_prep/journal_nettoyage.csv (une ligne = une décision tracée)"),
]


def appliquer_corrections(notes):
    """Aligne sur les données les nombres de CORRECTIONS qui les contredisent. Renvoie les corrections appliquées."""
    appliquees = []
    for cle, ident, champ, motif, reference, source in CORRECTIONS:
        texte = notes[ident][champ]
        trouves = list(re.finditer(motif, texte))
        if len(trouves) > 1:
            raise SystemExit(f"ERREUR : correction ambiguë dans {ident}.{champ} ({motif!r} trouvé {len(trouves)} fois)")
        if not trouves or int(trouves[0].group(1)) == reference():
            continue                                   # affirmation absente ou déjà exacte : rien à corriger
        m, valeur = trouves[0], reference()
        contexte = texte[m.start():m.end() + len(" décisions de nettoyage")]
        notes[ident][champ] = texte[:m.start(1)] + str(valeur) + texte[m.end(1):]
        appliquees.append({"cle": cle, "id": ident, "champ": champ, "ancien": m.group(1), "nouveau": str(valeur),
                           "avant": contexte, "apres": contexte.replace(m.group(1), str(valeur), 1),
                           "raison": f"{source} donne {valeur} ; le script oral écrit « {m.group(1)} » en dur"})
    return appliquees


# ---------------------------------------------------------------------------
# Construction des notes
# ---------------------------------------------------------------------------
def construire(so, sections, slides):
    """Renvoie (notes, meta, corrections). notes : id -> entrée, dans l'ordre de js/order.js ; meta : id -> infos de contrôle."""
    def script(cle):
        return so._AJOUTS[cle] if isinstance(cle, str) else so._BASE[cle]

    notes, meta = {}, {}

    def ajouter(ident, duree, source_duree, origine, a_dire="", graphique="", interpretation="", transition=""):
        champs = {"a_dire": a_dire, "graphique": graphique, "interpretation": interpretation, "transition": transition}
        if origine != "slide":                       # le texte exact des slides Canva n'est pas retouché
            champs = {k: typo_fr(v) for k, v in champs.items()}
        notes[ident] = {"duree": duree, **champs, "origine": origine}
        meta[ident] = {"source_duree": source_duree}

    # 1) un texte du script = une slide du deck
    for cle, ident in DIRECT.items():
        e = script(cle)
        ajouter(ident, secondes(e["duree"]), "script", "script_oral",
                e["a_dire"], e["graphique"], e["interpretation"], e["transition"])

    # 2) slide 5 : le thé puis le sucre -> deux slides, chacune sa moitié du texte dit
    e5 = script(5)
    texte_the, texte_sucre = couper(e5["a_dire"], MARQUEUR_SUCRE)
    d_the, d_sucre = repartir(secondes(e5["duree"]), [len(texte_the), len(texte_sucre)])
    ajouter("the-importations", d_the, "partagée", "script_oral (coupé)", texte_the, e5["graphique"])
    ajouter("sucre-importations", d_sucre, "partagée", "script_oral (coupé)", texte_sucre, e5["graphique"],
            e5["interpretation"], e5["transition"])

    # 3) slide 18 : conclusion | merci | sources
    e18 = script(18)
    texte_conclusion, texte_merci = couper(e18["a_dire"], MARQUEUR_MERCI)
    d_conclusion, d_merci = repartir(secondes(e18["duree"]), [len(texte_conclusion), len(texte_merci)])
    ajouter("conclusion", d_conclusion, "partagée", "script_oral (coupé)", texte_conclusion)
    ajouter("merci", d_merci, "partagée", "script_oral (coupé)", texte_merci, transition=e18["transition"])
    ajouter("sources", DUREE_DEFAUT_S, "défaut", "script_oral (coupé)", "", e18["graphique"], e18["interpretation"])

    # 4) plan : dernière partie de la note de 'problematique' + sa transition
    e2 = script(2)
    _, fin_problematique = couper(e2["a_dire"], MARQUEUR_PLAN)
    ajouter("plan", DUREE_DEFAUT_S, "défaut", "script_oral (coupé)", fin_problematique, transition=e2["transition"])

    # 5) annonces des trois verres : transition de la slide du script qui précède la première slide du verre
    ordre_script = list(so.ORDRE)
    for n, prefixe in enumerate(PREFIXES_VERRE, start=1):
        premiere = next((k for k in ordre_script if script(k)["titre"].startswith(prefixe)), None)
        rang = ordre_script.index(premiere) if premiere is not None else 0
        transition = script(ordre_script[rang - 1])["transition"] if rang > 0 else ""
        if transition.strip():
            ajouter(f"verre-{n}", DUREE_DEFAUT_S, "défaut", "script_oral (coupé)", sans_guillemets(transition))
        else:                                         # repli : phrase neutre, construite avec la seule question du verre
            s = sections[n]
            ajouter(f"verre-{n}", DUREE_DEFAUT_S, "défaut", "neutre", f"{s['label']}. {s['q']}")

    # 6) histoire du thé : texte exact des slides Canva
    for s in slides:
        if s["id"].startswith("histoire-"):
            if s["canva"] is None:
                raise SystemExit(f"ERREUR : {s['id']} n'a pas de numéro Canva dans js/order.js.")
            ajouter(s["id"], DUREE_DEFAUT_S, "défaut", "slide", texte_slide_canva(s["canva"]), GRAPHIQUE_HISTOIRE)

    corrections = appliquer_corrections(notes)        # 7) corrections pilotées par les données

    ids = [s["id"] for s in slides]
    manquants = [i for i in ids if i not in notes]
    if manquants:
        raise SystemExit(f"ERREUR : aucune règle pour {manquants} (ajouter la correspondance dans build_notes.py).")
    en_trop = [i for i in notes if i not in ids]
    if en_trop:
        raise SystemExit(f"ERREUR : ids absents de js/order.js : {en_trop}.")
    return {i: notes[i] for i in ids}, meta, corrections


# ---------------------------------------------------------------------------
# Contrôle des chiffres
# ---------------------------------------------------------------------------
# Nombres ÉCRITS EN DUR dans le script oral (clé du script, nombre tel qu'écrit) -> source qui le fonde.
#   ("json", doc, chemin)   valeur du JSON, arrondie à la précision écrite (si la donnée change, le nombre devient « périmé »)
#   ("cle", doc, chemin)    le nombre fait partie du nom de la clé (paramètre de la simulation : « hausse de 10 % »)
#   ("externe", pourquoi)   hors des données du projet (convention ou constante citée par l'étudiant)
# Ignorés par règle : les années (présentes dans les JSON), les âges (« 30 ans »), « CM 1 », les entiers < 10 non listés ici.
# Le nombre de « décisions de nettoyage » n'a pas besoin d'épingle : il est comparé au journal (voir CORRECTIONS).
# Tout autre nombre écrit en dur et non listé fait échouer le contrôle : il faut l'épingler ici.
LITTERAUX = {
    (4, "0,41"): ("json", "resultats", "international_2023.the_mediane"),
    (6, "3"): ("json", "resultats", "croissance_volumes.population.tcam_triennal_pct"),
    (9, "85"): ("json", "resultats", "bresil_part_quantite_sucre.2016"),
    (9, "13"): ("json", "resultats", "fournisseurs.sucre.cumul_quantite_2016_2025_parts_pct.Algérie"),
    (9, "0,25"): ("externe", "seuil conventionnel de forte concentration (HHI > 0,25), cité par l'étudiant"),
    (14, "100"): ("json", "resultats", "menages.indices_base_2019.detail.2019"),
    (15, "10"): ("json", "resultats", "sante.seuil_oms_pct_calories"),
    (16, "10"): ("cle", "resultats", "simulation_2030.sensibilite_10pct_prix_musd"),
    ("cafe", "21"): ("json", "complements", "the_cafe.ratio_the_cafe_moy_2015_2017"),
    ("cafe", "13"): ("json", "complements", "the_cafe.ratio_the_cafe_moy_2023_2025"),
    ("cafe", "2,6"): ("externe", "facteur de conversion café soluble -> grain (1 kg ≈ 2,6 kg), cité par l'étudiant"),
    ("cafe", "86"): ("json", "resultats", "croissance_volumes.sucre.kg_hab_2023_2025"),
    ("diabete", "10,1"): ("json", "complements", "diabete.prevalence_brute_2022"),
    ("diabete", "11,6"): ("json", "resultats", "sante.diabete_2022"),
}

MOTS_NOMBRES = {"un": 1, "une": 1, "deux": 2, "trois": 3, "quatre": 4, "cinq": 5, "six": 6, "sept": 7, "huit": 8,
                "neuf": 9, "dix": 10}


def _mot(m, plus=0.0):
    """Valeur du nombre écrit en toutes lettres dans le groupe 1 de la correspondance (None si le mot est inconnu)."""
    v = MOTS_NOMBRES.get(m.group(1).lower())
    return None if v is None else v + plus


def _nb_produits_non_nuls(d):
    return sum(1 for v in d["resultats"]["poids"]["alim_moy_2023_2025_musd"].values() if v > 0)


def _facture_2024_sur_2020(d):
    f = d["resultats"]["facture"]
    return (f["sucre_musd"]["2024"] + f["the_musd"]["2024"]) / (f["sucre_musd"]["2020"] + f["the_musd"]["2020"])


def _annees_ou_la_chine_n_est_pas_premiere(d):
    premiers = d["resultats"]["fournisseurs"]["the"]["premier_par_an"]
    return sum(1 for v in premiers.values() if v and v[0] != "Chine")


# Affirmations en toutes lettres que les données permettent de vérifier :
# (id, champ, motif cherché dans la note, valeur affirmée d'après la correspondance, valeur observée dans les données,
#  tolérance, source). Motif introuvable (phrase retouchée) -> avertissement ; valeur écartée -> erreur.
AFFIRMATIONS = [
    ("menages", "a_dire", r"les (\w+) marchés suivis", _mot,
     lambda d: len(d["resultats"]["menages"]["panel_marches"]), 0, "menages.panel_marches"),
    ("poids", "interpretation", r"(\w+) grands produits alimentaires", _mot,
     _nb_produits_non_nuls, 0, "poids.alim_moy_2023_2025_musd (produits non nuls : la figure écarte la farine de blé, à 0)"),
    ("facture", "a_dire", r"(presque) le double de 2020", lambda m: 2.0,
     _facture_2024_sur_2020, 0.15, "facture : (sucre + thé) 2024 / 2020"),
    ("prix-2020", "a_dire", r"environ (une) fois et demie le cours", lambda m: _mot(m, 0.5),
     lambda d: d["resultats"]["prix_unitaires"]["sucre_ratio_2020_2025"], 0.1, "prix_unitaires.sucre_ratio_2020_2025"),
    ("fournisseurs", "a_dire", r"(premier) fournisseur chaque année", lambda m: 0,
     _annees_ou_la_chine_n_est_pas_premiere, 0, "fournisseurs.the.premier_par_an (années où la Chine n'est pas première)"),
    ("sante", "a_dire", r"Le diabète a (\w+)\b", lambda m: {"doublé": 2.0, "triplé": 3.0, "quadruplé": 4.0}.get(m.group(1)),
     lambda d: d["resultats"]["sante"]["diabete_x_1990_2022"], 0.3, "sante.diabete_x_1990_2022"),
    ("synthese", "a_dire", r"(\w+) fois et demie le budget de la Santé", lambda m: _mot(m, 0.5),
     lambda d: d["complements"]["budgets"]["ratio_facture_sante"]["2024"], 0.05, "budgets.ratio_facture_sante.2024"),
    ("synthese", "a_dire", r"multiplié par (\w+) depuis 1990", _mot,
     lambda d: d["complements"]["diabete"]["x_nb_1990_2022"], 0.5, "diabete.x_nb_1990_2022"),
]

RE_NOMBRE = re.compile(r"(?<![\w.,])(?P<signe>[−+])?(?P<entier>\d{1,3}(?:[\u202f\u00a0 ]\d{3})+|\d+)(?:,(?P<dec>\d+))?")
RE_PLAGE_ANNEES = re.compile(r"(?<!\d)((?:19|20)\d{2})\s*[–\-]\s*((?:19|20)?\d{2})(?!\d)")
RE_COURS = re.compile(r"\bCM\s*\d+\b")
TROU = "\u0001"                                       # emplacement d'une valeur calculée {…} dans un texte reconstitué


def lire_json(chemin):
    return json.loads(Path(chemin).read_text(encoding="utf-8"))


def valeur_json(docs, doc, chemin):
    """Valeur du JSON `doc` au chemin « a.b.c » (None si le chemin n'existe pas)."""
    cur = docs[doc]
    for cle in chemin.split("."):
        if isinstance(cur, dict) and cle in cur:
            cur = cur[cle]
        else:
            return None
    return cur


def _aplatir(affectation):
    """(cible, valeur) d'une affectation, y compris `a, b = x, y`."""
    cible, valeur = affectation.targets[0], affectation.value
    if isinstance(cible, ast.Tuple) and isinstance(valeur, ast.Tuple) and len(cible.elts) == len(valeur.elts):
        return list(zip(cible.elts, valeur.elts))
    return [(cible, valeur)]


def _chemin_json(noeud, noms):
    """Si `noeud` est une chaîne d'indexations constantes sur un nom issu d'un JSON : (doc, [clés]) ; sinon None."""
    if isinstance(noeud, ast.Name):
        return noms.get(noeud.id)
    if isinstance(noeud, ast.Subscript) and isinstance(noeud.slice, ast.Constant):
        base = _chemin_json(noeud.value, noms)
        if base is not None:
            return base[0], base[1] + [str(noeud.slice.value)]
    return None


def _feuilles(noeud, noms):
    """Feuilles JSON lues par une expression de f-string ({nb(A24['x'] + A24['y'])}…). Lève ValueError si l'expression
    lit autre chose que des feuilles de resultats*.json, des constantes numériques et nb()/abs()."""
    chemin = _chemin_json(noeud, noms)
    if chemin is not None and isinstance(noeud, ast.Subscript):
        return [chemin]
    if isinstance(noeud, ast.Constant) and isinstance(noeud.value, (int, float)):
        return []
    if isinstance(noeud, ast.BinOp):
        return _feuilles(noeud.left, noms) + _feuilles(noeud.right, noms)
    if isinstance(noeud, ast.UnaryOp):
        return _feuilles(noeud.operand, noms)
    if isinstance(noeud, ast.Call) and isinstance(noeud.func, ast.Name) and noeud.func.id in ("nb", "abs") and noeud.args:
        return _feuilles(noeud.args[0], noms)           # le 2e argument de nb() est le nombre de décimales
    raise ValueError(f"expression non analysable : {ast.unparse(noeud)}")


def analyser_script(chemin_source):
    """Analyse AST du script oral. Renvoie (calcules, ecrits).

    calcules : [{cle, champ, expr, feuilles: [(doc, "a.b.c")]}]   une entrée par {…} des f-strings
    ecrits   : [{cle, champ, brut, valeur, decimales, genre}]      nombres tapés dans le texte (hors {…})
    """
    arbre = ast.parse(Path(chemin_source).read_text(encoding="utf-8"))
    noms = {}                                          # nom -> (doc, chemin) pour les variables issues des JSON
    for n in arbre.body:
        if isinstance(n, ast.Assign):
            for cible, valeur in _aplatir(n):
                if not isinstance(cible, ast.Name):
                    continue
                source = ast.unparse(valeur)
                if isinstance(valeur, ast.Call) and "json.load" in source and "resultats_complements.json" in source:
                    noms[cible.id] = ("complements", [])
                elif isinstance(valeur, ast.Call) and "json.load" in source and "resultats.json" in source:
                    noms[cible.id] = ("resultats", [])
                elif _chemin_json(valeur, noms) is not None:
                    noms[cible.id] = _chemin_json(valeur, noms)
    calcules, ecrits = [], []
    for n in arbre.body:
        if not (isinstance(n, ast.Assign) and isinstance(n.targets[0], ast.Name)
                and n.targets[0].id in ("_BASE", "_AJOUTS") and isinstance(n.value, ast.Dict)):
            continue
        for cle_noeud, entree in zip(n.value.keys, n.value.values):
            for kw in entree.keywords:
                if kw.arg not in CHAMPS_TEXTE:
                    continue
                valeur = kw.value
                morceaux = [valeur] if isinstance(valeur, ast.Constant) else valeur.values
                texte = ""
                for p in morceaux:
                    if isinstance(p, ast.Constant):
                        texte += str(p.value)
                    else:                              # FormattedValue
                        texte += TROU
                        try:
                            feuilles = _feuilles(p.value, noms)
                        except ValueError as e:
                            raise SystemExit(f"ERREUR : {cle_noeud.value}.{kw.arg} : {e}")
                        calcules.append({"cle": cle_noeud.value, "champ": kw.arg, "expr": ast.unparse(p.value),
                                         "feuilles": [(d, ".".join(c)) for d, c in feuilles]})
                for nombre in extraire_nombres(texte):
                    ecrits.append({"cle": cle_noeud.value, "champ": kw.arg, **nombre})
    return calcules, ecrits


def extraire_nombres(texte):
    """Nombres d'un texte français. genre : année | âge | journal (« N décisions de nettoyage ») | petit (entier < 10) | nombre.
    Les plages d'années (2015–17) donnent deux années."""
    trouves = []
    for m in RE_PLAGE_ANNEES.finditer(texte):
        a, b = m.group(1), m.group(2)
        for brut, valeur in ((a, int(a)), (b, int(a[:2] + b if len(b) == 2 else b))):
            trouves.append({"brut": brut, "valeur": float(valeur), "decimales": 0, "genre": "année"})
    reste = RE_COURS.sub(" ", RE_PLAGE_ANNEES.sub(" ", texte))
    for m in RE_NOMBRE.finditer(reste):
        entier, dec = re.sub(r"\D", "", m.group("entier")), m.group("dec") or ""
        valeur = float(f"{entier}.{dec}") if dec else float(entier)
        groupe = bool(re.search(r"[\u202f\u00a0 ]", m.group("entier")))
        if re.match(r"\s+ans\b", reste[m.end():]):
            genre = "âge"
        elif re.match(r"\s+décisions de nettoyage", reste[m.end():]):
            genre = "journal"
        elif not dec and not groupe and len(entier) == 4 and 1900 <= valeur <= 2100:
            genre = "année"
        elif not dec and valeur < 10:
            genre = "petit"
        else:
            genre = "nombre"
        brut = (m.group("entier") + ("," + dec if dec else "")).replace("\u202f", " ")
        trouves.append({"brut": brut, "valeur": valeur, "decimales": len(dec), "genre": genre})
    return trouves


def annees_connues(docs):
    """Années citées comme clés ou valeurs dans resultats*.json (« 2024 », « diabete_1990 »…)."""
    annees = set()

    def parcourir(o):
        if isinstance(o, dict):
            for k, v in o.items():
                annees.update(int(a) for a in re.findall(r"(?<!\d)((?:19|20)\d{2})(?!\d)", str(k)))
                parcourir(v)
        elif isinstance(o, list):
            for v in o:
                parcourir(v)
        elif isinstance(o, (int, float)) and not isinstance(o, bool) and float(o).is_integer() and 1900 <= o <= 2100:
            annees.add(int(o))
    for d in docs.values():
        parcourir(d)
    return annees


def verifier_chiffres(docs, corrections):
    """Contrôle des chiffres du script oral. Renvoie (erreurs, avertissements, rapport)."""
    erreurs, avertissements = [], []
    calcules, ecrits = analyser_script(SCRIPT_ORAL)
    # 1) nombres calculés : chaque feuille lue existe dans le JSON et est un nombre fini
    feuilles = {}
    for c in calcules:
        for doc, chemin in c["feuilles"]:
            v = valeur_json(docs, doc, chemin)
            if not (isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v)):
                erreurs.append(f"{c['cle']}.{c['champ']} : {{{c['expr']}}} lit {doc}.{chemin} = {v!r} (nombre attendu)")
            feuilles[(doc, chemin)] = v
    # 2) nombres écrits en dur : épinglés sur leur valeur JSON
    annees = annees_connues(docs)
    statuts = []                                       # (cle, champ, brut, verdict, détail)
    ignores = {"année": 0, "âge": 0, "petit": 0}
    vus = set()
    cles_corrigees = {c["cle"] for c in corrections}
    for e in ecrits:
        cle, brut, ou = e["cle"], e["brut"], f"{e['cle']}.{e['champ']}"
        if e["genre"] == "journal":                    # « N décisions de nettoyage » : comparé au journal
            n = nb_decisions_journal()
            if int(e["valeur"]) == n:
                statuts.append((cle, e["champ"], brut, "ok", f"journal_nettoyage.csv = {n} lignes"))
            elif cle in cles_corrigees:
                statuts.append((cle, e["champ"], brut, "corrigé", f"journal_nettoyage.csv = {n} lignes ; la note est corrigée (voir CORRECTION)"))
            else:
                erreurs.append(f"{ou} : « {brut} décisions de nettoyage » mais le journal en compte {n}")
            continue
        epingle = LITTERAUX.get((cle, brut))
        if epingle is None:
            if e["genre"] == "année":
                ignores["année"] += 1
                if int(e["valeur"]) not in annees:
                    erreurs.append(f"{ou} : année {brut} absente de resultats*.json")
            elif e["genre"] in ("âge", "petit"):
                ignores[e["genre"]] += 1
            else:
                erreurs.append(f"{ou} : nombre écrit en dur « {brut} » non épinglé (l'épingler dans LITTERAUX de build_notes.py)")
            continue
        vus.add((cle, brut))
        type_, *args = epingle
        if type_ == "externe":
            statuts.append((cle, e["champ"], brut, "externe", args[0]))
        elif type_ == "cle":                           # le nombre est dans le nom de la clé
            existe = valeur_json(docs, args[0], args[1]) is not None
            dans_nom = re.search(rf"(?<!\d){re.escape(brut)}(?!\d)", args[1].split(".")[-1]) is not None
            if existe and dans_nom:
                statuts.append((cle, e["champ"], brut, "ok", f"clé {args[0]}.{args[1]}"))
            else:
                erreurs.append(f"{ou} : « {brut} » ne correspond plus à la clé {args[0]}.{args[1]}")
        else:                                          # "json"
            valeur, source = valeur_json(docs, args[0], args[1]), f"{args[0]}.{args[1]}"
            if not isinstance(valeur, (int, float)) or isinstance(valeur, bool):
                erreurs.append(f"{ou} : « {brut} » épinglé sur {source} qui n'existe pas")
            elif float(f"{valeur:.{e['decimales']}f}") == e["valeur"]:
                statuts.append((cle, e["champ"], brut, "ok", f"{source} = {valeur:g}"))
            else:
                erreurs.append(f"{ou} : « {brut} » écrit en dur mais {source} = {valeur:g} (nombre périmé ?)")
    for (cle, brut) in sorted(set(LITTERAUX) - vus, key=str):
        avertissements.append(f"épingle inutilisée : ({cle!r}, {brut!r}) n'apparaît plus dans le script oral (à retirer de LITTERAUX)")
    return erreurs, avertissements, {"calcules": calcules, "feuilles": feuilles, "ecrits": statuts, "ignores": ignores}


def verifier_affirmations(notes, docs):
    """Affirmations en toutes lettres des notes, comparées aux données. Renvoie (erreurs, avertissements, lignes_ok)."""
    erreurs, avertissements, ok = [], [], []
    for ident, champ, motif, affirme, observe, tolerance, source in AFFIRMATIONS:
        m = re.search(motif, notes[ident][champ])
        if not m:
            avertissements.append(f"affirmation introuvable dans {ident}.{champ} : « {motif} » (phrase retouchée ? à revérifier à la main)")
            continue
        dit, vrai = affirme(m), observe(docs)
        if dit is None:
            erreurs.append(f"{ident}.{champ} : nombre en toutes lettres inconnu dans « {m.group(0)} »")
        elif abs(dit - vrai) <= tolerance:
            ok.append(f"{ident} : « {m.group(0)} » ↔ {source} = {vrai:g}")
        else:
            erreurs.append(f"{ident}.{champ} : « {m.group(0)} » dit {dit:g} mais {source} = {vrai:g} (tolérance {tolerance:g})")
    n = nb_decisions_journal()
    m = re.search(r"(\d+) décisions de nettoyage", notes["methode"]["interpretation"])
    if m and int(m.group(1)) == n:
        ok.append(f"methode : « {n} décisions de nettoyage » ↔ journal_nettoyage.csv ({n} lignes)")
    else:
        erreurs.append(f"methode : « décisions de nettoyage » = {m.group(1) if m else '?'} ≠ {n} lignes du journal")
    return erreurs, avertissements, ok


# ---------------------------------------------------------------------------
# Contrôle d'ensemble
# ---------------------------------------------------------------------------
def verifier_structure(so, notes, meta, corrections, slides):
    erreurs = []
    if list(notes) != [s["id"] for s in slides]:
        erreurs.append("l'ordre ou l'ensemble des ids diffère de js/order.js")
    for ident, e in notes.items():
        if tuple(e) != CHAMPS:
            erreurs.append(f"{ident} : champs {tuple(e)} ≠ {CHAMPS}")
            continue
        if not (isinstance(e["duree"], int) and not isinstance(e["duree"], bool) and e["duree"] > 0):
            erreurs.append(f"{ident} : duree doit être un entier > 0 ({e['duree']!r})")
        for champ in CHAMPS_TEXTE:
            if not isinstance(e[champ], str):
                erreurs.append(f"{ident}.{champ} : doit être une chaîne")
                continue
            if e[champ] != e[champ].strip():
                erreurs.append(f"{ident}.{champ} : espaces en début ou fin")
            if re.search(r"\bNone\b|\bnan\b|\binf\b|[{}\u0001]", e[champ]):
                erreurs.append(f"{ident}.{champ} : reste d'une valeur manquante ou d'un gabarit non résolu")
        if e["origine"] not in ORIGINES:
            erreurs.append(f"{ident} : origine {e['origine']!r} inconnue")
        if not e["a_dire"] and ident not in SANS_A_DIRE:
            erreurs.append(f"{ident} : a_dire vide")
        if "  " in e["a_dire"] or (e["a_dire"].count("«") != e["a_dire"].count("»")):
            erreurs.append(f"{ident} : a_dire mal formé (espaces doubles ou guillemets déséquilibrés)")

    def script(cle):
        return so._AJOUTS[cle] if isinstance(cle, str) else so._BASE[cle]

    # coupes sans perte ni doublon
    if normaliser(notes["the-importations"]["a_dire"] + " " + notes["sucre-importations"]["a_dire"]) != normaliser(script(5)["a_dire"]):
        erreurs.append("slide 5 : the-importations + sucre-importations ≠ texte d'origine")
    if MARQUEUR_SUCRE in notes["the-importations"]["a_dire"]:
        erreurs.append("slide 5 : le sucre est aussi dans the-importations (doublon)")
    if normaliser(notes["conclusion"]["a_dire"] + " " + notes["merci"]["a_dire"]) != normaliser(script(18)["a_dire"]):
        erreurs.append("slide 18 : conclusion + merci ≠ texte d'origine")
    if normaliser(notes["problematique"]["a_dire"]) != normaliser(script(2)["a_dire"]):
        erreurs.append("problematique : texte complet de la slide 2 attendu")
    if normaliser(notes["plan"]["a_dire"]) not in normaliser(script(2)["a_dire"]):
        erreurs.append("plan : doit être extrait de la note de problematique")
    # textes directs identiques au script (typographie et corrections de données mises à part)
    corriges = {(c["id"], c["champ"]) for c in corrections}
    for cle, ident in DIRECT.items():
        for champ in CHAMPS_TEXTE:
            if (ident, champ) not in corriges and normaliser(notes[ident][champ]) != normaliser(script(cle)[champ]):
                erreurs.append(f"{ident}.{champ} : différent du script oral")
    # histoire : texte exact des slides Canva, rien d'inventé
    for s in slides:
        if s["id"].startswith("histoire-"):
            n = notes[s["id"]]
            if n["a_dire"] != texte_slide_canva(s["canva"]):
                erreurs.append(f"{s['id']} : a_dire ≠ texte de slide{s['canva']}.xml")
            if n["interpretation"] or n["transition"] or n["graphique"] != GRAPHIQUE_HISTOIRE:
                erreurs.append(f"{s['id']} : champ inventé (interpretation et transition doivent rester vides)")
    # durées : le total du script est conservé (ni doublon de temps, ni perte)
    total_script = sum(secondes(script(k)["duree"]) for k in so.ORDRE)
    issues_du_script = sum(e["duree"] for i, e in notes.items() if meta[i]["source_duree"] in ("script", "partagée"))
    if issues_du_script != total_script:
        erreurs.append(f"durées issues du script : {issues_du_script} s ≠ {total_script} s du script oral")
    return erreurs, total_script


def enchainements(so, slides, tier=None):
    """Transitions du script dont la cible d'origine n'est plus la slide suivante du deck (ordre Canva ≠ ordre du script).

    Séparateurs de verre ignorés ; les annonces de verre (3 -> 4, 7 -> 8, 12 -> 13) sont portées par la slide de séparation.
    `tier` = 'core' pour la version courte. La note 'plan' reprend la transition de la slide 2 (qui visait 'methode').
    Résultat : liste (id web, slide suivante du deck, slide visée par la transition d'origine).
    """
    def verre_de(cle):                                 # 0, 1 ou 2 si la slide du script appartient à un verre, sinon None
        titre = (so._AJOUTS[cle] if isinstance(cle, str) else so._BASE[cle])["titre"]
        return next((n for n, prefixe in enumerate(PREFIXES_VERRE) if titre.startswith(prefixe)), None)

    ordre_script = list(so.ORDRE)
    deck = [s["id"] for s in slides if s["kind"] != "divider" and (tier is None or s["tier"] == tier)]
    debuts_de_verre = {ENTREE[k] for i, k in enumerate(ordre_script)
                       if verre_de(k) is not None and (i == 0 or verre_de(ordre_script[i - 1]) != verre_de(k))}
    paires = [(SORTIE_ID[k], ENTREE[ordre_script[i + 1]]) for i, k in enumerate(ordre_script[:-1])]
    paires.append(("plan", ENTREE[3]))
    sorties = []
    for ident, visee in paires:
        if ident not in deck or visee in debuts_de_verre:
            continue                                   # slide absente de cette version, ou annonce de verre
        rang = deck.index(ident) + 1
        suivante = deck[rang] if rang < len(deck) else None
        if suivante != visee:
            sorties.append((ident, suivante, visee))
    return sorties


# ---------------------------------------------------------------------------
# Sortie notes.js
# ---------------------------------------------------------------------------
def entete(notes, slides, total_script, corrections):
    complet = sum(e["duree"] for e in notes.values())
    courte = sum(notes[s["id"]]["duree"] for s in slides if s["tier"] == "core")
    sources = [
        ("src/script_oral.py", SCRIPT_ORAL), ("data_prep/resultats.json", RESULTATS),
        ("data_prep/resultats_complements.json", COMPLEMENTS), ("data_prep/journal_nettoyage.csv", JOURNAL),
        ("presentation_web/js/order.js", ORDER_JS),
    ] + [(f"…/pptx_unzipped/ppt/slides/slide{s['canva']}.xml", SLIDES_CANVA / f"slide{s['canva']}.xml")
         for s in slides if s["id"].startswith("histoire-")]
    lignes = [
        "/* ATAY — Notes de l'orateur (script oral).  FICHIER GÉNÉRÉ : ne pas modifier à la main.",
        "",
        "   Provenance : les textes sont importés de src/script_oral.py (dictionnaires _BASE et _AJOUTS) ; ses chiffres sont",
        "   calculés depuis data_prep/resultats.json et resultats_complements.json. Les notes « histoire » reprennent le texte",
        "   exact des slides Canva 4 à 9 (ppt/slides/slideN.xml). Les ids et leur ordre viennent de js/order.js.",
        "   Pour changer un texte : modifier src/script_oral.py, puis régénérer.",
        "",
        "   Régénération (depuis presentation_web/) :   python3 tools/data/build_notes.py",
        "   Vérifier que ce fichier est à jour :         python3 tools/data/build_notes.py --check",
        "",
        "   Forme : ATAY.notes['<id>'] = { duree (secondes), a_dire, graphique, interpretation, transition, origine }",
        "   origine : 'script_oral' | 'script_oral (coupé)' | 'slide' | 'neutre'. Les champs sans texte d'origine restent vides ('').",
        "   a_dire des slides « histoire » : titre puis paragraphe séparés par un saut de ligne (\\n).",
        "",
        f"   Durées : version complète {mmss(complet)} ({len(notes)} slides) ; version courte {mmss(courte)} ; "
        f"slides issues du script {mmss(total_script)}.",
        f"   Les slides sans durée propre dans le script (plan, verres, histoire, sources) reçoivent {DUREE_DEFAUT_S} s ; un texte",
        "   coupé en plusieurs slides (slide 5, slide 18) partage sa durée proportionnellement à la longueur du texte dit.",
    ]
    if corrections:
        lignes += ["", "   Correction pilotée par les données (le script oral contient encore l'ancienne valeur) :"]
        lignes += [f"     • {c['id']}.{c['champ']} : « {c['avant']} » -> « {c['apres']} » ({c['raison']})" for c in corrections]
    lignes += ["", "   Empreintes des sources (sha256, 12 premiers caractères) :"]
    lignes += [f"     {nom:<58} {empreinte(chemin)}" for nom, chemin in sources]
    lignes += ["*/"]
    return "\n".join(lignes)


def serialiser(notes, entete_js):
    """Le JSON reste lisible ; les espaces insécables et les séparateurs de ligne sont échappés pour être visibles."""
    corps = json.dumps(notes, ensure_ascii=False, indent=2)
    for brut, echappe in (("\u202f", "\\u202f"), ("\u00a0", "\\u00a0"), ("\u2028", "\\u2028"), ("\u2029", "\\u2029")):
        corps = corps.replace(brut, echappe)
    return f"{entete_js}\n(window.ATAY = window.ATAY || {{}}).notes = {corps};\n"


def valider_avec_node(notes, slides):
    """Charge order.js puis notes.js dans un contexte vm Node et compare au contenu Python. Renvoie (erreurs, message)."""
    node = shutil.which("node")
    if node is None:
        return [], "Node absent : validation du JS ignorée"
    code = (
        "const vm = require('vm'), fs = require('fs');"
        "const [o, n] = process.argv.slice(1);"
        "const ctx = vm.createContext({ window: {} });"
        "vm.runInContext(fs.readFileSync(o, 'utf8'), ctx, { filename: o });"
        "vm.runInContext(fs.readFileSync(n, 'utf8'), ctx, { filename: n });"
        "const A = ctx.window.ATAY;"
        "process.stdout.write(JSON.stringify({ order: A.order.map(x => x.id), keys: Object.keys(A.notes), notes: A.notes }));"
    )
    r = subprocess.run([node, "-e", code, str(ORDER_JS), str(SORTIE)], capture_output=True, text=True, encoding="utf-8")
    if r.returncode != 0:
        return [f"Node a refusé le JS : {r.stderr.strip()[:300]}"], ""
    lu = json.loads(r.stdout)
    erreurs = []
    if lu["order"] != [s["id"] for s in slides]:
        erreurs.append("Node : les ids de js/order.js diffèrent de ceux lus par ce script")
    if lu["keys"] != list(notes):
        erreurs.append("Node : clés de ATAY.notes ≠ ids de js/order.js (ordre compris)")
    if lu["notes"] != notes:
        erreurs.append("Node : le contenu de ATAY.notes diffère des données Python")
    version = subprocess.run([node, "--version"], capture_output=True, text=True).stdout.strip()
    return erreurs, f"Node {version} : ATAY.notes chargé dans un contexte vm, {len(lu['keys'])} entrées, contenu identique aux données"


# ---------------------------------------------------------------------------
# Rapport
# ---------------------------------------------------------------------------
def afficher_tableau(notes, meta, slides, sections):
    print(f"{'#':>2}  {'id':<19} {'niv.':<5} {'durée':>5} {'a_dire':>6} {'total':>6}  {'origine':<20} {'durée issue de':<15} section")
    print("-" * 112)
    for i, s in enumerate(slides, start=1):
        e = notes[s["id"]]
        total = sum(len(e[c]) for c in CHAMPS_TEXTE)
        print(f"{i:>2}  {s['id']:<19} {s['tier']:<5} {mmss(e['duree']):>5} {len(e['a_dire']):>6} {total:>6}  "
              f"{e['origine']:<20} {meta[s['id']]['source_duree']:<15} {sections[s['section']]['label']}")
    print("-" * 112)


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--check", action="store_true", help="n'écrit rien ; échoue si data/notes.js n'est pas à jour")
    ap.add_argument("--details", action="store_true", help="affiche la provenance (feuilles JSON) de chaque chiffre calculé")
    args = ap.parse_args()

    so = charger_script_oral()
    sections, slides = lire_order_js()
    notes, meta, corrections = construire(so, sections, slides)
    docs = {"resultats": lire_json(RESULTATS), "complements": lire_json(COMPLEMENTS)}

    erreurs, total_script = verifier_structure(so, notes, meta, corrections, slides)
    err_chiffres, av_chiffres, rapport = verifier_chiffres(docs, corrections)
    err_aff, av_aff, ok_aff = verifier_affirmations(notes, docs)
    erreurs += err_chiffres + err_aff
    avertissements = av_chiffres + av_aff

    texte = serialiser(notes, entete(notes, slides, total_script, corrections))
    if args.check:
        actuel = SORTIE.read_text(encoding="utf-8") if SORTIE.exists() else None
        if actuel != texte:
            erreurs.append(f"{SORTIE.relative_to(WEB)} n'est pas à jour : relancer python3 tools/data/build_notes.py")
    else:
        SORTIE.parent.mkdir(parents=True, exist_ok=True)
        SORTIE.write_text(texte, encoding="utf-8", newline="\n")
    msg_node = ""
    if SORTIE.exists():
        err_node, msg_node = valider_avec_node(notes, slides)
        erreurs += err_node

    afficher_tableau(notes, meta, slides, sections)
    complet = sum(e["duree"] for e in notes.values())
    courte = sum(notes[s["id"]]["duree"] for s in slides if s["tier"] == "core")
    nb_courte = sum(1 for s in slides if s["tier"] == "core")
    par_defaut = [i for i in notes if meta[i]["source_duree"] == "défaut"]
    ajoutees = sum(notes[i]["duree"] for i in par_defaut)
    print(f"Slides issues du script oral : {mmss(total_script)} ({total_script} s) = total de src/script_oral.py ✔")
    print(f"Version complète : {len(notes)} slides, {mmss(complet)} ({complet} s) = {mmss(total_script)} du script "
          f"+ {mmss(ajoutees)} pour {len(par_defaut)} slides à durée par défaut ({DUREE_DEFAUT_S} s)")
    print(f"Version courte   : {nb_courte} slides, {mmss(courte)} ({courte} s)")
    print(f"Cibles : version complète indicative {mmss(CIBLE_COMPLETE_S[0])}–{mmss(CIBLE_COMPLETE_S[1])} ; "
          f"cours (projet.pdf) {mmss(CIBLE_COURS_S[0])}–{mmss(CIBLE_COURS_S[1])}")
    if not CIBLE_COMPLETE_S[0] <= complet <= CIBLE_COMPLETE_S[1]:
        print(f"  AVERTISSEMENT : la version complète ({mmss(complet)}) sort de la plage indicative "
              f"{mmss(CIBLE_COMPLETE_S[0])}–{mmss(CIBLE_COMPLETE_S[1])} à cause des {len(par_defaut)} slides à {DUREE_DEFAUT_S} s par défaut "
              f"(+{mmss(ajoutees)}) ; abaisser DUREE_DEFAUT_S pour réduire.")
    if not CIBLE_COURS_S[0] <= courte <= CIBLE_COURS_S[1]:
        print(f"  AVERTISSEMENT : la version courte ({mmss(courte)}) sort de la consigne du cours "
              f"{mmss(CIBLE_COURS_S[0])}–{mmss(CIBLE_COURS_S[1])}.")

    c, ecrits, ign = rapport["calcules"], rapport["ecrits"], rapport["ignores"]
    print(f"\nChiffres cités (analyse AST de src/script_oral.py) :")
    print(f"  calculés  : {len(c)} valeurs {{…}} lisent {len(rapport['feuilles'])} feuilles distinctes de resultats*.json, "
          f"toutes numériques et finies ✔")
    print(f"  écrits en dur : {len(ecrits)} épinglés sur une valeur du projet ou déclarés externes ; "
          f"ignorés par règle : {ign['année']} années (toutes présentes dans resultats*.json), {ign['âge']} âges, {ign['petit']} entiers < 10")
    for cle, champ, brut, verdict, detail in ecrits:
        pastille = {"ok": "✔", "externe": "ℹ", "corrigé": "✎"}[verdict]
        ids = ", ".join(IDS_DE.get(cle, []))
        print(f"    {pastille} « {brut} » ({cle}.{champ} -> {ids}) : {detail}")
    if args.details:
        for x in c:
            print(f"    {x['cle']}.{x['champ']:<15} {{{x['expr']}}} <- " + ", ".join(f"{d}.{p}" for d, p in x["feuilles"]))
    for ligne in ok_aff:
        print(f"  affirmation ✔ {ligne}")
    for corr in corrections:
        print(f"CORRECTION appliquée : {corr['id']}.{corr['champ']} « {corr['avant']} » -> « {corr['apres']} » ({corr['raison']})")

    complets = enchainements(so, slides)
    courts = [x for x in enchainements(so, slides, "core") if x not in complets]
    if complets or courts:
        print(f"\nEnchaînements à revoir (l'ordre Canva diffère de l'ordre du script oral) :")
        print(f"  version complète : {len(complets)} transitions d'origine ne mènent plus à la slide suivante")
        for ident, suivante, visee in complets:
            print(f"    {ident:<19} suivante dans le deck : {suivante or '(fin)':<19} ; la transition du script visait : {visee}")
        print(f"  version courte : {len(courts)} transitions de plus (la slide visée est une slide « extra » absente de cette version)")
        for ident, suivante, visee in courts:
            print(f"    {ident:<19} suivante dans le deck : {suivante or '(fin)':<19} ; la transition du script visait : {visee}")
    for a in avertissements:
        print(f"AVERTISSEMENT : {a}")
    if msg_node:
        print(f"\n{msg_node}")
    if erreurs:
        print(f"\n{len(erreurs)} ERREUR(S) :")
        for e in erreurs:
            print("  ✘", e)
        return 1
    print(f"\nOK : {SORTIE.relative_to(WEB)} {'à jour' if args.check else 'écrit'} ({len(notes)} notes, aucune erreur).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
