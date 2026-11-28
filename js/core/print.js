/* ATAY — print.js : mode IMPRIMER (?print, ajouter « ?print » à l'adresse ; avec ?version=courte pour la version courte).
   Le moteur (engine.js, startPrint) construit toutes les slides de la version en ÉTAT FINAL, sans animation (renderFinal : dernière étape, final()),
   les empile (html.is-print, une page 1920×1080 par slide : @page + sauts de page dans base.css) et pose body[data-ready=1] quand tout est prêt.
   Ce module ajoute ce que le moteur ne sait pas faire : attendre le DÉCODAGE des images et des polices (sans cela, page.pdf() ou l'impression
   du navigateur pourraient partir avant qu'une photo soit affichée), nommer le document (nom du PDF proposé par le navigateur) et afficher,
   À L'ÉCRAN SEULEMENT, un petit bandeau d'aide (« Imprimer / Enregistrer en PDF » + réglages conseillés). Rien de tout cela n'est imprimé.
   Aucune interface (HUD, rail, notes…) n'existe en ?print : les modules chrome / overview / notes / scroll s'arrêtent d'eux-mêmes. */
(function () {
  'use strict';
  const A = (window.ATAY = window.ATAY || {});
  const icon = n => (A.icons && A.icons[n]) || '';

  A.engine && A.engine.use('print', function (engine) {
    if (!engine.config.print) return;
    const kit = A.kit;

    /** Court-circuite un délai : résout toujours (image cassée, police absente… ne bloquent jamais l'export). */
    const within = (p, ms) => new Promise(res => { const t = setTimeout(res, ms); Promise.resolve(p).then(() => { clearTimeout(t); res(); }, () => { clearTimeout(t); res(); }); });

    engine.onPrint(function () {
      const imgs = Array.from(document.querySelectorAll('#stage img'));
      imgs.forEach(i => { i.loading = 'eager'; i.decoding = 'sync'; });
      const decoded = Promise.all(imgs.map(i => (i.decode ? i.decode().catch(() => null) : null)));
      const fonts = document.fonts && document.fonts.ready ? document.fonts.ready : null;
      return within(Promise.all([decoded, fonts]), 6000);
    });

    /* Nom du document = nom du PDF proposé par le navigateur. */
    const c = engine.counts(), short = engine.version === 'courte';
    document.title = 'ATAY — Un pays qui carbure au thé et au sucre (version ' + (short ? 'courte, ' + c.courte : 'complète, ' + c.complete) + ' slides)';

    /* Bandeau d'aide, visible à l'écran uniquement (masqué à l'impression par chrome.css). */
    function bar() {
      const n = engine.flow().length, other = short ? 'complete' : 'courte';
      const b = document.createElement('div');
      b.className = 'atay-ui print-bar';
      b.setAttribute('role', 'region'); b.setAttribute('aria-label', 'Impression et export PDF');
      b.innerHTML =
        '<div class="pb-txt"><b>Mode impression · ' + n + ' slides</b>' +
        '<span>Chaque slide occupe une page 1920 × 1080. Dans la fenêtre d’impression : destination « Enregistrer au format PDF », marges « Aucune », « Graphiques d’arrière-plan » activé.</span></div>' +
        '<div class="pb-act"><button type="button" class="pb-go" data-print>' + icon('print') + 'Imprimer / PDF</button>' +
        '<a class="pb-alt" href="' + kit.esc(location.pathname + '?print&version=' + other) + '">Version ' + (other === 'courte' ? 'courte' : 'complète') + '</a>' +
        '<a class="pb-alt" href="' + kit.esc(location.pathname) + '">Quitter</a></div>';
      document.body.appendChild(b);
      b.querySelector('[data-print]').addEventListener('click', () => window.print());
    }
    engine.on('ready', bar);
  });
})();
