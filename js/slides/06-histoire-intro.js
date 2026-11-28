/* ATAY — slide « histoire-intro » — Canva 4 — L'histoire du thé mauritanien
 * Composition, animations et interaction « regarder la photo » : js/slides/_shared-histoire.js (ATAY.histoire.slide).
 * Ce fichier ne porte que ce qui est propre à la slide : textes (ceux du PPTX), photo et recadrage Canva,
 * direction du Ken Burns, géométrie du titre.
 */
ATAY.defineSlide(ATAY.histoire.slide({
  id: "histoire-intro",
  n: 0,                                   // intro (aucun point courant)
  title: "L'histoire du thé mauritanien",
  short: "Histoire du thé",
  transition: "wipe",
  photo: {
    file: "hist-intro.jpg",
    alt: "Un homme verse le thé dans des verres alignés sur un plateau, sous une tente",
    crop: { left:0, top:-28.877, width:100, height:157.754 }   // <img> en % de la carte (fillRect de Canva)
  },
  kb: { x: 0.7, y: 0.6 },                          // direction du Ken Burns (−1…1)
  css: `
#slide-histoire-intro .hist-title { left:247.55px; top:251.16px; width:841.31px; margin-top:-4.2px; }
`
}));
