/* ATAY — _shared-intro.js : outils partagés par les deux slides d'introduction (title, plan).
 *   ATAY.intro.splitLetters(host, texte)  découpe un mot en lettres animables SANS changer sa mise en page (crénage conservé)
 *   ATAY.intro.letterCss(idSlide)         CSS commun de ces lettres, à inclure dans le `css` de la slide
 *   ATAY.intro.player(ctx)                lance des animations Web Animations sur des éléments, toutes annulables d'un coup
 *   ATAY.intro.LEAF_HULL / LEAF_TIP       contour et bout de la feuille (zone de survol précise de la couverture)
 * Rien ici n'est visible par lui-même : le fichier ne fait que fournir des fonctions (aucun effet à l'état final). */
(function () {
  'use strict';
  const A = (window.ATAY = window.ATAY || {});
  const anim = A.anim;

  /** Enveloppe convexe des pixels opaques de assets/img/leaf.webp (en % de l'image, 14 sommets) : zone de survol/clic de la feuille.
      L'ombre portée et les coins transparents de l'image n'en font pas partie (calcul : seuil alpha > 200 sur l'image 495×648). */
  const LEAF_HULL = 'polygon(12.5% 1.9%, 14.1% 0.9%, 49.7% 10.2%, 58.2% 13.9%, 70.1% 22.2%, 76.2% 28.7%, 83% 39.8%, 99% 84.3%, ' +
    '96.4% 84.3%, 56% 67.6%, 41.6% 61.1%, 32.1% 54.6%, 21.6% 43.5%, 14.3% 27.8%)';
  /** Bout de la feuille (là où elle « regarde »), en fraction de l'image : sert à la tourner vers la souris. */
  const LEAF_TIP = { x: 0.125, y: 0.019 };

  /** CSS commun des lettres (préfixé par la slide) :
      .ia-word = mot visible (lettres .ia-ch en inline-block pour pouvoir être animées) ; .ia-ms = gabarit de mesure invisible. */
  function letterCss(id) {
    const s = '#slide-' + id;
    return `
${s} .ia-word { white-space: pre; }
${s} .ia-ch { display: inline-block; white-space: pre; }
${s} .ia-ms { position: absolute; left: 0; top: 0; visibility: hidden; pointer-events: none; white-space: pre; }
${s} .ia-ms i { display: inline-block; font-style: normal; }
`;
  }

  function node(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  /** Découpe `text` en lettres <span class="ia-ch"> dans `host` (un <p>) : lisible par les lecteurs d'écran via un
      <span class="sr-only"> (les lettres sont aria-hidden).
      PIÈGE : une lettre en inline-block perd le crénage avec sa voisine (« ATAY » s'élargirait de 49 px). fit() mesure donc, dans
      un gabarit invisible, l'avance de chaque lettre dans le mot intact et la compare à la largeur de la lettre isolée ; l'écart
      est reporté en marge négative : la mise en page est identique à celle du texte d'origine. fit() est rappelée quand les
      polices sont prêtes (document.fonts.ready) : sans effet visible si elles l'étaient déjà.
      @returns {{spans: HTMLElement[], word: HTMLElement, fit: Function}} */
  function splitLetters(host, text) {
    const chars = Array.from(text);
    host.textContent = '';
    const sr = node('span', 'sr-only', text);
    const word = node('span', 'ia-word');
    word.setAttribute('aria-hidden', 'true');
    const spans = chars.map(ch => word.appendChild(node('span', 'ia-ch', ch)));
    const ms = node('span', 'ia-ms');                       // gabarit : le mot intact, puis chaque lettre seule
    ms.setAttribute('aria-hidden', 'true');
    const whole = node('span', null, text);
    const parts = node('span');
    chars.forEach(ch => parts.appendChild(node('i', null, ch)));
    ms.append(whole, document.createElement('br'), parts);
    host.append(sr, word, ms);

    function fit() {
      const stage = document.getElementById('stage');
      const s = stage ? stage.getBoundingClientRect().width / 1920 : 1;       // échelle de la scène (les rects sont en px d'écran)
      if (!(s > 0)) return;
      const t = whole.firstChild, r = document.createRange();
      const xs = chars.map((c, i) => { r.setStart(t, i); r.setEnd(t, i + 1); return r.getBoundingClientRect().left; });
      const ws = Array.from(parts.children).map(i => i.getBoundingClientRect().width);
      spans.forEach((sp, i) => { sp.style.marginLeft = i ? ((xs[i] - xs[i - 1] - ws[i - 1]) / s).toFixed(3) + 'px' : ''; });
    }
    fit();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit, () => {});
    return { spans, word, fit };
  }

  /** Lanceur d'animations d'une slide : player(ctx).run(el, imagesCles, {delay, dur, ease, composite}) → Animation | null.
      • fill « backwards » : pendant son retard, l'élément reste à sa première image (déjà masqué si elle est transparente) ;
        l'état naturel (CSS) est l'état final : une animation annulée ou terminée = élément à sa place ;
      • durées et retards nominaux (ms) passent par anim.ms() : ils suivent ?speed ; rien n'est lancé en mouvement réduit ;
      • composite « replace » (défaut) ; « add » pour que translate / rotate s'ajoutent à la rotation statique et à la parallaxe de
        l'élément (mais jamais pour opacity : 1 + 0 ne s'efface pas — d'où deux animations pour une feuille qui dérive ET apparaît).
      cancel() annule tout (nouvelle entrée de la slide). */
  function player(ctx) {
    const list = [];
    return {
      run(el, keyframes, o) {
        if (!el || ctx.reduced || !el.animate) return null;
        o = o || {};
        const a = el.animate(keyframes, {
          duration: Math.max(1, anim.ms(o.dur === undefined ? 700 : o.dur)),
          delay: anim.ms(o.delay || 0),
          easing: anim.easing(o.ease || 'out'),
          fill: 'backwards',
          composite: o.composite || 'replace'
        });
        list.push(a);
        return a;
      },
      cancel() { list.splice(0).forEach(a => { try { a.cancel(); } catch (e) { /* ignoré */ } }); },
      get count() { return list.length; }
    };
  }

  A.intro = { LEAF_HULL, LEAF_TIP, letterCss, splitLetters, player };
})();
