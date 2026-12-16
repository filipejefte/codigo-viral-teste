/* 02 · Passagem para a demonstração.
   O personagem some e o círculo de luz dele vira uma máscara: cresce até cobrir a tela
   e revela a planilha do projeto com o título "Uma frase vira uma oferta.".
   Computador: anda com a rolagem (cena presa curta). Celular: toca sozinha quando
   aparece (CV.scene), sem prender a rolagem. Movimento reduzido: só o estado final. */
(function () {
  const sec = document.querySelector('.mask');
  const CV = window.CV;
  if (!sec || CV.reduce) return;
  const stage = sec.querySelector('.mask__stage');
  const reveal = sec.querySelector('.mask__reveal');
  const svg = sec.querySelector('.mascot--mask');
  const fig = svg.querySelector('.mascot__fig');
  const disc = svg.querySelector('.mascot__disc');
  const ticks = svg.querySelector('.mascot__ticks');
  const { clamp, sm } = CV;
  const G = { cx: 0, cy: 0, r0: 0, rmax: 0 };

  function build() {
    const st = stage.getBoundingClientRect();
    const r = svg.getBoundingClientRect();
    const k = r.width / 200;
    G.cx = r.left - st.left + 100 * k;
    G.cy = r.top - st.top + 100 * k;
    G.r0 = 78 * k;
    G.rmax = Math.hypot(Math.max(G.cx, st.width - G.cx), Math.max(G.cy, st.height - G.cy)) + 6;
  }

  function draw(p) {
    const a = sm(0, .26, p);
    fig.style.opacity = (1 - a).toFixed(3);
    fig.style.transform = `translateY(${(a * 16).toFixed(1)}px)`;
    disc.style.opacity = (1 - sm(.1, .32, p)).toFixed(3);
    ticks.style.opacity = (1 - sm(.24, .5, p)).toFixed(3);
    const g = sm(.2, .9, p);
    const r = G.r0 + (G.rmax - G.r0) * g;
    reveal.style.clipPath = `circle(${r.toFixed(1)}px at ${G.cx.toFixed(1)}px ${G.cy.toFixed(1)}px)`;
    svg.style.visibility = p > .6 ? 'hidden' : '';
  }

  let pT = 0, pN = 0, vis = false;
  function read() {
    const r = sec.getBoundingClientRect();
    const span = r.height - innerHeight;
    pT = span > 0 ? clamp(-r.top / span) : 0;
  }

  // no celular, dois segundos e meio, sem botão Rever (rolar de volta toca de novo)
  const scene = CV.scene(stage, 2600, null, 1);
  new IntersectionObserver(es => { vis = es[0].isIntersecting; }, { rootMargin: '10% 0px' }).observe(sec);
  addEventListener('scroll', () => { if (!CV.short) read(); }, { passive: true });

  const loop = now => {
    if (vis) {
      if (scene.on) pT = scene.p(now);
      pN += (pT - pN) * CV.k;
      if (Math.abs(pT - pN) < .0005) pN = pT;
      draw(pN);
    }
    requestAnimationFrame(loop);
  };

  build();
  read();
  pN = CV.short ? 0 : pT;
  draw(pN);
  requestAnimationFrame(loop);
  CV.onResize(() => { build(); if (!CV.short) read(); draw(pN); });
  document.fonts.ready.then(() => { build(); draw(pN); });
})();
