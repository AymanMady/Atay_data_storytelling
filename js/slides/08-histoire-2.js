/* ATAY — slide « histoire-2 » — Canva 6 — 2. L'arrivée en Mauritanie — XIXe siècle
 * Composition, animations et interaction « regarder la photo » : js/slides/_shared-histoire.js (ATAY.histoire.slide).
 * Ce fichier ne porte que ce qui est propre à la slide : textes (ceux du PPTX), photo et recadrage Canva,
 * direction du Ken Burns, géométrie du titre et du texte.
 */
ATAY.defineSlide(ATAY.histoire.slide({
  id: "histoire-2",
  n: 2,                                   // chapitre 2 sur 5 (point courant)
  title: "2. L'arrivée en Mauritanie — XIXe siècle",
  short: "L'arrivée",
  transition: "slide",
  titleClass: 'ts-hist-title-2',
  body: "Au XIXe siècle, le thé arrive en Mauritanie depuis le Maroc grâce aux caravanes commerciales du Sahara.",
  photo: {
    file: "hist-caravane.jpg",
    alt: "Photographie d'archive : caravane de chameaux dans le désert",
    crop: { left:0, top:-60.382, width:100, height:220.764 }   // <img> en % de la carte (fillRect de Canva)
  },
  kb: { x: 0.7, y: -0.5 },                          // direction du Ken Burns (−1…1)
  css: `
#slide-histoire-2 .ts-hist-title-2 { font-family:'Vidaloka', serif; font-size:84.29px; line-height:94.41px; color:#FFFFFF; }
#slide-histoire-2 .hist-title { left:247.55px; top:250.16px; width:1011.6px; margin-top:-3.05px; }
#slide-histoire-2 .hist-body { left:247.55px; top:555.24px; width:795.28px; margin-top:4.82px; }
`
}));
