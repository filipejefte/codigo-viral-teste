/* 09 · Iniciar. Fecha o círculo aberto no capítulo 01: o código do portal
   terminava em codigoViral.iniciar(voce); e o fim da página digita essa linha,
   com cores de sintaxe, antes do último botão. */
(function () {
  const sec = document.querySelector('.end');
  if (!sec) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const out = sec.querySelector('[data-end-code]');
  const SEG = [['c-obj', 'codigoViral'], ['c-p', '.'], ['c-fn', 'iniciar'], ['c-p', '('], ['c-arg', 'voce'], ['c-p', ');']];
  const total = SEG.reduce((n, s) => n + s[1].length, 0);

  function render(n) {
    let left = n, html = '';
    for (const [cls, txt] of SEG) {
      if (left <= 0) break;
      html += `<span class="${cls}">${txt.slice(0, left)}</span>`;
      left -= txt.length;
    }
    out.innerHTML = html;
  }

  // links legais ainda sem página: não pular para o topo
  document.querySelectorAll('[data-tbd]').forEach(a => a.addEventListener('click', e => e.preventDefault()));

  if (reduce) { render(total); return; }

  let started = false;
  new IntersectionObserver((es, io) => {
    if (!es[0].isIntersecting || started) return;
    started = true;
    io.disconnect();
    let n = 0;
    const step = () => {
      n++;
      render(n);
      if (n < total) setTimeout(step, 38 + Math.random() * 50);
    };
    setTimeout(step, 250);
  }, { threshold: .45 }).observe(sec);
})();
