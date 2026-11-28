/* ATAY — boot.js : démarrage (dernier script chargé).
   1. attend les 5 faces de police (document.fonts.load) pour que les mesures de texte des slides soient justes ;
   2. initialise le moteur (URL, préférences, ordre) et construit, hors écran, la slide de départ ;
   3. attend le décodage de ses images ;
   4. démarre le moteur (la scène devient visible, la première slide joue son entrée).
   Délai total maximal : 3 s (une police ou une image manquante ne bloque jamais la présentation).
   Les paramètres d'URL (?test, ?embed, ?version, ?mode, ?quiz, #/slide/étape…) sont lus par le moteur. */
(function () {
  'use strict';
  const A = window.ATAY;
  const TIMEOUT = 3000;
  /** Les 5 faces du deck (assets/fonts/) : Vidaloka 400, Work Sans 400 / 500 / 700, Oswald 700. */
  const FACES = ['400 1em "Vidaloka"', '400 1em "Work Sans"', '500 1em "Work Sans"', '700 1em "Work Sans"', '700 1em "Oswald"'];

  function fonts() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all(FACES.map(f => document.fonts.load(f, 'ATAY Thé 0123456789').catch(() => null)))
      .then(() => (document.fonts.ready || null));
  }
  function images(root) {
    if (!root) return Promise.resolve();
    const list = Array.from(root.querySelectorAll('img'));
    return Promise.all(list.map(img => (img.decode ? img.decode().catch(() => null) : Promise.resolve())));
  }
  /** Course contre la montre : résout dans tous les cas (échec ou délai dépassé = on continue). */
  function within(promise, ms) {
    return new Promise(resolve => {
      const t = setTimeout(resolve, Math.max(0, ms));
      Promise.resolve(promise).then(() => { clearTimeout(t); resolve(); }, () => { clearTimeout(t); resolve(); });
    });
  }
  function fatal(err) {
    console.error('[ATAY] Démarrage impossible :', err);
    const v = document.getElementById('viewport');
    if (v) {
      v.innerHTML = '<div style="position:absolute;inset:0;display:grid;place-items:center;padding:24px;color:#fff;font:18px/1.5 system-ui,sans-serif;text-align:center">' +
        '<div><h1 style="font-size:28px;margin:0 0 12px">La présentation n’a pas pu démarrer</h1><p style="margin:0;opacity:.8">Ouvrez la console du navigateur (F12) pour voir l’erreur.</p></div></div>';
    }
    document.documentElement.classList.add('is-started');
  }

  function boot() {
    if (!A || !A.engine) { fatal(new Error('moteur absent (js/core/engine.js)')); return; }
    const t0 = performance.now();
    const left = () => TIMEOUT - (performance.now() - t0);
    within(fonts(), TIMEOUT)
      .then(() => {
        const first = A.engine.prepare();                    // init + create() de la slide de départ (hors écran)
        return within(images(first && first.root), left());
      })
      .then(() => A.engine.start())
      .catch(fatal);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
