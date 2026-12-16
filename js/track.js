/* Medição e checkout (briefing, página 8).
   Eventos separados: início da demonstração, oferta vista e clique no botão de compra.
   A visita é o PageView do próprio Meta Pixel, e a compra confirmada vem da Kiwify.
   Os eventos vão para window.dataLayer e, se o Pixel estiver instalado, para fbq.
   Nenhum Pixel nem UTMify está instalado nesta prévia.

   Checkout: o link fica na <meta name="cv:checkout"> do index.html. Vazio = prévia:
   o botão da oferta mostra o aviso (js/access.js) e o do fechamento leva até a oferta.
   Com link, os parâmetros de origem da visita (utm_*, src, sck, fbclid...) seguem
   junto para a Kiwify. */
(function () {
  const CV = window.CV = window.CV || {};
  const sent = new Set();
  CV.track = (name, data = {}, once = false) => {
    if (once) { if (sent.has(name)) return; sent.add(name); }
    (window.dataLayer = window.dataLayer || []).push(Object.assign({ event: 'cv_' + name }, data));
    if (typeof window.fbq === 'function') window.fbq('trackCustom', name, data);
  };

  const seen = (sel, name, threshold) => {
    const el = document.querySelector(sel);
    if (!el) return;
    const io = new IntersectionObserver(es => {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      CV.track(name, {}, true);
    }, { threshold });
    io.observe(el);
  };
  seen('#entrar', 'demo_start', .3);
  seen('#oferta .offer__card', 'offer_view', .35);

  const meta = document.querySelector('meta[name="cv:checkout"]');
  const url = meta ? meta.content.trim() : '';
  const KEEP = /^(utm_|src$|sck$|fbclid$|gclid$|ttclid$)/;
  function withOrigin(u) {
    try {
      const out = new URL(u);
      new URLSearchParams(location.search).forEach((v, k) => { if (KEEP.test(k) && !out.searchParams.has(k)) out.searchParams.set(k, v); });
      return out.toString();
    } catch (e) { return u; }
  }

  document.querySelectorAll('[data-checkout]').forEach(a => {
    if (url) a.href = withOrigin(url);
    a.addEventListener('click', () => {
      const sec = a.closest('section');
      CV.track('checkout_click', { place: sec ? sec.id : '' });
    });
  });
})();
