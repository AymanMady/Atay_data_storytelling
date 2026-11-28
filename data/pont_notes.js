/* ATAY — notes de l'orateur des 5 slides-passerelles (pont-histoire, pont-sucre, pont-prix, pont-personnes, pont-verres).
   Écrit à la main (petit). Les phrases reprennent les mots du script oral (src/script_oral.py, champ « transition » / « a_dire ») quand ils existent ;
   le seul chiffre (« 24 kg de sucre ») est lu dans ATAY.data['pont'] (data/pont.js, généré par tools/data/build_pont.py), jamais retapé.
   NOM DU FICHIER : data/notes.js définit ATAY.notes = {…} (remplace l'objet) et tools/build_index.py charge data/*.js par ordre alphabétique :
   « notes-ponts.js » passerait AVANT « notes.js » ('-' < '.') et serait écrasé ; « pont_notes.js » passe après notes.js ET après pont.js. */
(function () {
  'use strict';
  const A = (window.ATAY = window.ATAY || {});
  A.notes = A.notes || {};
  const NB = ' ', S = A.data && A.data['pont'] && A.data['pont'].sucre;
  const sucre = S ? 'Pour 1' + NB + 'kg de thé importé, la Mauritanie importe ' + S.ratio + NB + 'kg de sucre (moyenne ' + S.period + ').' : '';

  A.notes['pont-histoire'] = {
    duree: 10,
    a_dire: 'Et aujourd\'hui' + NB + '? Combien de thé entre dans le pays' + NB + '?\nOn passe du récit aux chiffres' + NB + ': les tonnes importées, de 2015 à 2025.',
    graphique: 'À gauche, la photo du rituel ; à droite, la courbe des importations de thé de 2015 à 2025 (tonnes), qui se trace en dernier.',
    interpretation: '',
    transition: '',
    origine: 'neutre'
  };
  A.notes['pont-sucre'] = {
    duree: 10,
    a_dire: 'Le thé n\'arrive pas seul' + NB + ': le sucre l\'accompagne.\n' + sucre,
    graphique: 'Le jeton « 1 kg de thé », le verre au centre, puis la pile de cubes de sucre qui tombent (le compteur « × 24 » suit).',
    interpretation: 'Rapport en tonnes importées, moyenne 2023–2025 (UN Comtrade) : texte d\'origine « 24 kg de sucre pour 1 kg de thé ».',
    transition: '',
    origine: 'neutre'
  };
  A.notes['pont-prix'] = {
    duree: 10,
    a_dire: 'Nous savons qui nous fournit. Combien cela nous coûte-t-il' + NB + '?\nOn passe des routes commerciales à la facture, en dollars courants.',
    graphique: 'La carte du monde avec les deux routes (Chine pour le thé, Brésil pour le sucre) puis l\'étiquette de prix en dollars.',
    interpretation: '',
    transition: '« Concentrés, d\'accord. Mais combien cela nous coûte-t-il' + NB + '? »',
    origine: 'script_oral (adapté)'
  };
  A.notes['pont-personnes'] = {
    duree: 10,
    a_dire: 'Derrière les pourcentages, il y a des personnes.\nCombien d\'adultes vivent avec le diabète en Mauritanie' + NB + '?',
    graphique: 'Un « % » qui devient une grille de silhouettes (illustration : aucun nombre, aucune proportion).',
    interpretation: '',
    transition: '« Un pourcentage, c\'est abstrait. Combien de personnes cela représente-t-il' + NB + '? »',
    origine: 'script_oral (coupé)'
  };
  A.notes['pont-verres'] = {
    duree: 10,
    a_dire: 'Vidons maintenant nos trois verres.\nTrois questions, trois réponses.',
    graphique: 'Les trois verres, chacun avec sa question ; ils se vident l\'un après l\'autre.',
    interpretation: '',
    transition: '« Vidons maintenant nos trois verres.' + NB + '»',
    origine: 'script_oral (coupé)'
  };
})();
