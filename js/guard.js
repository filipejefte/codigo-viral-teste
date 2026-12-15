/* 07 · Garantia. Seção sem trava.
   O anel do selo gira com a rolagem; os dias D1 a D7 acendem conforme a faixa
   sobe pela tela, e no fim o comando de reembolso responde "garantido". */
(function () {
  const sec = document.querySelector('.guard');
  if (!sec) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const spin = sec.querySelector('.seal__spin');
  const num = sec.querySelector('[data-seal-num]');
  const strip = sec.querySelector('.days');
  const days = [...strip.querySelectorAll('.day')];
  const ok = sec.querySelector('[data-guard-ok]');
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

  function fill(p) {
    days.forEach((d, i) => {
      const f = clamp(p * days.length - i);
      d.style.setProperty('--f', f.toFixed(3));
      d.classList.toggle('is-on', f > .55);
    });
    ok.classList.toggle('is-on', p >= 1);
  }

  if (reduce) { fill(1); return; }

  let visible = false, rot = 0, last = scrollY, decoded = false;
  new IntersectionObserver(es => {
    visible = es[0].isIntersecting;
    if (visible && !decoded && window.CV && CV.decode) { decoded = true; CV.decode(num, '7', 700); }
  }, { threshold: .2 }).observe(sec);

  const loop = () => {
    if (visible) {
      // gira devagar sozinho, e mais rápido (nos dois sentidos) quando a página rola
      const dy = scrollY - last;
      last = scrollY;
      rot += .05 + dy * .08;
      spin.style.transform = `rotate(${rot.toFixed(2)}deg)`;
      const r = strip.getBoundingClientRect();
      fill(clamp((innerHeight * .98 - r.top) / (innerHeight * .3)));
    } else {
      last = scrollY;
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
})();
