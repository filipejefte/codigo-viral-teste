/* 35 · Medição. Lê js/config.js; sem códigos preenchidos, nada é carregado.
   Eventos separados, cada um uma vez por visita:
     visita              → Meta: PageView
     início da demonstração (rolou até a pesquisa ou tocou no vídeo) → Meta: InicioDemonstracao (personalizado)
     visualização da oferta (o preço apareceu na tela)              → Meta: ViewContent
     clique em "Quero o Código Viral"                               → Meta: InitiateCheckout
   A compra confirmada NÃO é disparada aqui: quem registra é a Kiwify (pixel e UTMify configurados lá),
   para que cada compra conte uma vez só.
   Para conferir: abra a página com ?debug=1 e veja o console. */
(function () {
  const C = window.CV_CONFIG || {};
  const val = k => (typeof C[k] === 'string' ? C[k].trim() : '');
  const debug = /[?&]debug=1\b/.test(location.search);
  const PRICE = { value: 97, currency: 'BRL', content_name: 'Código Viral' };

  // parâmetros de origem: guardados na visita para chegar até o checkout
  const KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'src', 'sck', 'fbclid'];
  let origin = {};
  try { origin = JSON.parse(sessionStorage.getItem('cv-origin') || '{}'); } catch (e) {}
  const q = new URLSearchParams(location.search);
  KEYS.forEach(k => { if (q.get(k)) origin[k] = q.get(k); });
  try { sessionStorage.setItem('cv-origin', JSON.stringify(origin)); } catch (e) {}

  function load(src, attrs) {
    const s = document.createElement('script');
    s.async = true;
    s.src = src;
    Object.entries(attrs || {}).forEach(([k, v]) => s.setAttribute(k, v));
    document.head.appendChild(s);
  }

  // Meta Pixel (o mesmo carregador oficial, sem o <noscript>)
  const pixel = val('metaPixelId');
  if (pixel) {
    const f = window.fbq = function () { f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments); };
    if (!window._fbq) window._fbq = f;
    f.push = f; f.loaded = true; f.version = '2.0'; f.queue = [];
    load('https://connect.facebook.net/en_US/fbevents.js');
    f('init', pixel);
  }

  // UTMify (confira os dois códigos com o painel da UTMify antes de ligar)
  const utmPixel = val('utmifyPixelId');
  if (utmPixel) { window.pixelId = utmPixel; load('https://cdn.utmify.com.br/scripts/pixel/pixel.js', { defer: '' }); }
  if (C.utmifyUtms === true) load('https://cdn.utmify.com.br/scripts/utms/latest.js', { defer: '', 'data-utmify-prevent-subids': '' });

  window.dataLayer = window.dataLayer || [];
  const sent = new Set();
  function track(name, metaEvent, custom, data) {
    if (sent.has(name)) return;
    sent.add(name);
    window.dataLayer.push(Object.assign({ event: name }, data || {}));
    if (pixel) window.fbq(custom ? 'trackCustom' : 'track', metaEvent, data || {});
    if (debug) console.info('[medição]', name, metaEvent, data || '', pixel ? '' : '(sem pixel: só registrado na página)');
  }

  track('visita', 'PageView');

  function once(el, threshold, fn) {
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(es => {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      fn();
    }, { threshold });
    io.observe(el);
  }
  const demo = () => track('inicio_demonstracao', 'InicioDemonstracao', true);
  once(document.getElementById('pesquisa'), 0.15, demo);
  const poster = document.querySelector('.vsl__poster');
  if (poster) poster.addEventListener('click', demo, { once: true });
  once(document.getElementById('oferta'), 0.4, () => track('visualizou_oferta', 'ViewContent', false, PRICE));

  // checkout: com o link preenchido, todos os botões de compra levam até ele com a origem da visita
  const checkout = val('checkoutUrl');
  const buttons = [...document.querySelectorAll('[data-checkout]')];
  if (checkout) {
    let href = checkout;
    if (C.utmifyUtms !== true) {
      try {
        const u = new URL(checkout);
        Object.entries(origin).forEach(([k, v]) => { if (k !== 'fbclid' && !u.searchParams.has(k)) u.searchParams.set(k, v); });
        href = u.toString();
      } catch (e) {}
    }
    buttons.forEach(b => { b.href = href; });
  }
  buttons.forEach(b => b.addEventListener('click', () => track('clique_compra', 'InitiateCheckout', false, PRICE)));
})();
