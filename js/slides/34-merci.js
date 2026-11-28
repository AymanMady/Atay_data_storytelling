/* ATAY — slide « merci » — slide NOUVELLE (clôture), recette HARVEST R5 « THANK YOU » : plein olive + cadre blanc + mot géant.
 *
 * Textes (data/merci.js, produit par tools/data/build_merci.py) : « Merci » (premier mot de la dernière phrase du script oral :
 * « Merci, je suis prêt pour vos questions. »), sous-titre « Des questions ? », signature « Béchir Mady · @Data storytelling ·
 * ATAY — Un pays qui carbure au thé et au sucre » (éléments de la couverture Canva).
 *
 * Entrée (ms nominales, ordre de lecture ; l'essentiel est posé par le kit HARVEST) :
 *   le cadre blanc se trace (100) · navigation blanche (350) · les lettres de MERCI montent en cascade avec rebond (650 + 95 par lettre) ·
 *   « Des questions ? » (1650) · le verre de thé s'élève et sa vapeur monte (1250) · la signature (2000) · l'aide « R » (2500) ·
 *   feuilles qui dérivent depuis les coins puis flottent (balancement) à trois profondeurs de parallaxe souris.
 * Interactions :
 *   • clic sur la slide (hors lien et bouton) = gerbe de feuilles là où l'on clique ; clic sur le mot géant = gerbe + vague de lettres (kit) ;
 *   • clic / Entrée sur le verre = bouffée de vapeur ; survol d'un verre ou d'une lettre : ils se soulèvent ;
 *   • touche R (ou bouton « Revenir à la couverture ») = retour à la couverture : engine.go('title') ; la touche n'est liée que tant que la slide est active.
 * Pas d'étape (steps: 0). État final (?print, vignettes, ?test) : tout est visible, immobile, sans vapeur. Mouvement réduit : mêmes états, sans animation. */
(function () {
  'use strict';
  const A = (window.ATAY = window.ATAY || {});
  const H = A.shared && A.shared.harvest;
  const ID = 'merci';

  /* ── Chorégraphie des éléments ajoutés au kit (ms nominales) ── */
  const T = {
    glass: 1250, steam: 2100, signature: 2000, hint: 2500,
    leaves: { a: 900, b: 1050, c: 1200, d: 1350 }
  };
  const STEAM = { count: 4, width: 130, height: 130, rise: 110, color: 'rgba(255,255,255,.7)' };

  const css = `
#slide-${ID} { background: var(--olive); }
/* la barre de navigation du kit (1920 × 130 px) reçoit la souris sur toute sa surface : transparente aux clics (les confettis partent de partout), seuls ses liens restent actifs */
#slide-${ID} .h-nav { pointer-events: none; }
/* feuilles : petites, dans le cadre, plus une grande qui déborde sur le trait blanc (en bas à gauche) ; positions propres à la slide */
#slide-${ID} .m-leaf-bl { left: -60px; top: 740px; width: 280px; height: 367px; rotate: 23.65deg; scale: -1 1; z-index: 12; }
#slide-${ID} .m-leaf-tl { left: 150px; top: 150px; width: 128px; height: 168px; rotate: -34deg; z-index: 4; }
#slide-${ID} .m-leaf-tr { left: 1664px; top: 168px; width: 150px; height: 197px; rotate: 31deg; scale: -1 1; z-index: 4; }
#slide-${ID} .m-leaf-br { left: 1486px; top: 612px; width: 104px; height: 136px; rotate: -52deg; z-index: 4; }
/* verre de thé : bas droite du cadre, vapeur au-dessus */
#slide-${ID} .m-glass { position: absolute; z-index: 5; left: 1630px; top: 700px; width: 148px; height: 227px; margin: 0; padding: 0; border: 0; background: transparent; cursor: pointer;
  filter: drop-shadow(0 12px 18px rgba(3, 40, 20, .28)); transition: translate .4s var(--ease-spring); }
#slide-${ID} .m-glass img { display: block; width: 100%; height: 100%; pointer-events: none; -webkit-user-drag: none; }
#slide-${ID} .m-glass:hover, #slide-${ID} .m-glass:focus-visible { translate: 0 -8px; }
#slide-${ID} .m-glass:focus-visible, #slide-${ID} .m-back:focus-visible { outline: 3px solid #fff; outline-offset: 6px; border-radius: 12px; }
#slide-${ID} .m-steam { position: absolute; z-index: 5; left: 1630px; top: 706px; width: 148px; height: 0; pointer-events: none; }
/* signature et aide */
#slide-${ID} .m-sign { position: absolute; z-index: 6; left: 200px; top: 852px; width: 1520px; margin: 0; text-align: center; font: 500 30px/1.3 var(--font-text); color: #fff; }
#slide-${ID} .m-sign b { font-weight: 700; }
#slide-${ID} .m-sign .m-dot { display: inline-block; margin: 0 .15em; opacity: .75; }
#slide-${ID} .m-back { position: absolute; z-index: 6; left: 760px; top: 906px; width: 400px; margin: 0; padding: 8px 0; border: 0; background: transparent; cursor: pointer;
  font: 700 22px/1.2 var(--font-text); color: #fff; transition: opacity .25s ease, translate .3s var(--ease-spring); }   /* gras : texte « large » (contraste blanc / olive 3,95:1 ≥ 3:1) */
#slide-${ID} .m-back:hover, #slide-${ID} .m-back:focus-visible { translate: 0 -2px; }
#slide-${ID} .m-back kbd { display: inline-block; min-width: 1.5em; margin-right: .5em; padding: .12em .45em; border: 2px solid rgba(255, 255, 255, .8); border-radius: 8px; font: 700 .95em/1.2 var(--font-text); text-align: center; }
`;

  /** Feuille ajoutée au décor du kit (mêmes attributs que les feuilles du kit : le moteur la fait entrer, le kit lui donne sa dérive d'entrée). */
  const leaf = (cls, delay, from, parallax, amp, phase) =>
    `<div class="h-leaf ${cls}" aria-hidden="true" data-anim="fade" data-delay="${delay}" data-dur="1" data-fx="leaf" data-fx-from="${from}" ` +
    `data-loop="sway" data-loop-amp="${amp}" data-loop-phase="${phase}" data-parallax="${parallax}"><img src="${A.kit.asset('img/leaf.webp')}" alt="" draggable="false"></div>`;

  ATAY.defineSlide({
    id: ID,
    title: 'Merci — Des questions ?',
    short: 'Merci',
    steps: 0,
    transition: 'wipe',
    css,
    create(ctx) {
      const D = ctx.data && ctx.data[ID];
      if (!H || !D) throw new Error('Slide « merci » : kit HARVEST ou data/merci.js manquant.');
      const root = ctx.root, esc = ctx.kit.esc, S = D.signature;

      /* ── 1. Décor et mot géant : kit R5 (cadre qui se trace, navigation blanche, lettres en cascade, sous-titre) ── */
      root.innerHTML = H.r5({ id: ID, word: D.word.toLocaleUpperCase('fr-FR'), sub: D.sub, leaves: [], label: D.word + ' — ' + D.sub });   // « MERCI » en capitales, comme « THANK YOU »
      const scene = root.querySelector('.h-scene');
      root.setAttribute('data-no-nav', '');                    // un clic sur la slide = confettis, pas « slide précédente » (la nav du kit et la touche ← restent)

      /* ── 2. Ajouts : feuilles à trois profondeurs, verre + vapeur, signature, aide « R » ── */
      scene.insertAdjacentHTML('beforeend',
        leaf('m-leaf-bl', T.leaves.a, 'bl', 0.09, 2.4, 0) +
        leaf('m-leaf-tl', T.leaves.b, 'tl', 0.05, 3.2, 0.35) +
        leaf('m-leaf-tr', T.leaves.c, 'tr', 0.065, 2.8, 0.7) +
        leaf('m-leaf-br', T.leaves.d, 'br', 0.035, 3.4, 0.15) +
        `<div class="m-steam" aria-hidden="true"></div>` +
        `<button type="button" class="m-glass" aria-label="Verre de thé : cliquer pour une bouffée de vapeur" data-anim="rise" data-delay="${T.glass}" data-dur="900" data-ease="spring" data-parallax="0.018">` +
          `<img src="${A.kit.asset('img/glass.webp')}" alt="" draggable="false"></button>` +
        `<p class="m-sign" data-anim="rise" data-delay="${T.signature}" data-dur="800"><b>${esc(S.author)}</b> <span class="m-dot" aria-hidden="true">·</span> ${esc(S.handle)}` +
          ` <span class="m-dot" aria-hidden="true">·</span> ${esc(S.project)} — ${esc(S.tagline)}</p>` +
        `<button type="button" class="m-back" data-go="title" data-anim="fade" data-delay="${T.hint}" aria-label="Revenir à la couverture (touche R)"><kbd aria-hidden="true">R</kbd>Revenir à la couverture</button>`);
      const steamHost = root.querySelector('.m-steam'), glass = root.querySelector('.m-glass');

      const kitHandle = H.activate(root, ctx);

      /* ── 3. Vapeur du verre : démarre quand le verre est posé (entrée animée) ou tout de suite (retour arrière) ; aucune en mouvement réduit ── */
      let steam = null, steamTimer = 0, off = null;
      function startSteam(delay) {
        stopSteam();
        if (ctx.reduced) return;
        const go = () => { steamTimer = 0; steam = A.anim.steam(steamHost, STEAM); };
        if (delay > 0) steamTimer = ctx.timer(go, delay); else go();
      }
      function stopSteam() {
        if (steamTimer) { ctx.clearTimer(steamTimer); steamTimer = 0; }
        const s = steam; steam = null;
        if (s) s.stop();
      }
      /** Bouffée de vapeur au clic : une volute de plus, plus large, qui monte puis disparaît. */
      function puff() {
        if (ctx.reduced || !glass.animate) return;
        const layer = document.createElement('div');
        layer.className = 'atay-steam';
        steamHost.appendChild(layer);
        for (let i = 0; i < 3; i++) {
          const w = document.createElement('i');
          w.className = 'atay-wisp';
          w.style.cssText = `left:${30 + i * 20}%;width:150px;height:150px;margin-left:-75px;background:radial-gradient(ellipse at 50% 55%,rgba(255,255,255,.85) 0%,rgba(255,255,255,0) 68%)`;
          layer.appendChild(w);
          w.animate([{ translate: '0 0', scale: '.5', opacity: 0 }, { offset: .3, opacity: .75 }, { translate: `${(i - 1) * 26}px -190px`, scale: '1.7', opacity: 0 }],
            { duration: A.anim.ms(1500), delay: A.anim.ms(i * 140), easing: 'ease-out', fill: 'both' });
        }
        ctx.timer(() => layer.remove(), 2200);
      }
      glass.addEventListener('click', e => {
        puff();
        const p = A.kit.stagePoint(e);
        A.anim.confetti(root, { x: p.x, y: p.y - 40, count: 18, spread: 70, size: 26 });
      });
      // clic ailleurs sur la slide : gerbe de feuilles (le mot géant a déjà la sienne dans le kit ; liens, boutons et verre : leur propre action)
      root.addEventListener('click', e => {
        if (e.target.closest('a, button, .h-hero, .hv-nav')) return;
        const p = A.kit.stagePoint(e);
        A.anim.confetti(root, { x: p.x, y: p.y, count: 30, spread: 100, size: 28 });
      });

      return {
        enter(opts) {
          opts = opts || {};
          // touche R : retour à la couverture (liée seulement pendant que la slide est active, pas pour le rendu d'impression)
          if (!opts.final && A.engine && A.engine.keys) {
            if (off) off();
            off = A.engine.keys.bind('r', () => ctx.go('title'), { label: 'Revenir à la couverture (slide « Merci »)', group: 'Navigation' });
          }
          startSteam(opts.animate ? T.steam : 0);
        },
        leave() { stopSteam(); if (off) { off(); off = null; } },
        final() { stopSteam(); },
        destroy() { stopSteam(); if (off) { off(); off = null; } kitHandle.destroy(); }
      };
    }
  });
})();
