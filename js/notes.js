/* Ponto 4 do briefing: dois blocos de terminal.
   - Divulgação: "$ codigo-viral --so-videos" é digitado quando o bloco aparece
     (quem já tem produto ou canal pode começar pelos vídeos).
   - Acesso: o log do projeto mostra as linhas uma a uma, terminando em
     "projeto retomado de onde parou" (o projeto fica salvo de um dia para o outro).
   Sem JavaScript ou com movimento reduzido, tudo aparece pronto. */
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const blocks = [...document.querySelectorAll('[data-term]')];
  if (reduce || !blocks.length) return;

  blocks.forEach(b => {
    const typed = b.querySelector('[data-term-type]');
    const full = typed ? typed.textContent : '';
    b.classList.add('is-armed');
    if (typed) typed.textContent = '';
    let done = false;
    new IntersectionObserver((es, io) => {
      if (done || !es[0].isIntersecting) return;
      done = true;
      io.disconnect();
      b.classList.add('is-on');
      if (!typed) return;
      let n = 0;
      const step = () => {
        typed.textContent = full.slice(0, ++n);
        if (n < full.length) setTimeout(step, 45 + Math.random() * 45);
      };
      setTimeout(step, 300);
    }, { threshold: .6 }).observe(b);
  });
})();
