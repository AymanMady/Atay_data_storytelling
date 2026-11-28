/* ATAY — données des slides-passerelles (pont-histoire, pont-sucre, pont-prix, pont-personnes, pont-verres) — FICHIER GÉNÉRÉ, ne pas éditer à la main.
   Script générateur : presentation_web/tools/data/build_pont.py        Date : 2026-11-27
   Sources :
     data_prep/resultats.json   moyenne_2023_2025.{the_t, sucre_t, ratio_sucre_the_tonnes} → sucre.* (« × 24 ») ;
                                annee_reference.2024.{the_musd, sucre_musd} → prix.factureMusd ;
                                fournisseurs.{the,sucre}.cumul_2020_2025_parts_pct → prix.chinaTeaSharePct / brazilSugarSharePct
     src/script_oral.py         phrases reprises par les passerelles (origins), vérifiées par le script
     premier_verre/src/p3_slides.py   texte d'origine « 24 kg de sucre pour 1 kg de thé »
   La courbe de pont-histoire et la carte de pont-prix lisent ATAY.data['the-importations'] et ATAY.data['world'|'fournisseurs'] : rien n'est recopié ici. */
(window.ATAY = window.ATAY || {}).data = window.ATAY.data || {};  window.ATAY.data['pont'] = {
 "sucre": {
  "period": "2023–2025",
  "theT": 18430.0,
  "sucreT": 447559.0,
  "ratioExact": 24.284,
  "ratio": 24,
  "ratioKey": 24.0,
  "originalText": "24 kg de sucre pour 1 kg de thé"
 },
 "prix": {
  "year": 2024,
  "theMusd": 21.4,
  "sucreMusd": 330.4,
  "factureMusd": 352,
  "period": "2020–2025",
  "chinaTeaSharePct": 98.1,
  "brazilSugarSharePct": 69.3
 },
 "origins": {
  "pont-prix": {
   "phrase": "« Concentrés, d'accord. Mais combien cela nous coûte-t-il ? »",
   "source": "transition de la slide « concentration » (adaptée en « Nous savons qui nous fournit. Combien cela nous coûte-t-il ? »)"
  },
  "pont-personnes": {
   "phrase": "Derrière les pourcentages, il y a des personnes.",
   "source": "a_dire de la slide « diabete »"
  },
  "pont-verres": {
   "phrase": "« Vidons maintenant nos trois verres. »",
   "source": "transition de la slide « simulation »"
  }
 }
};
