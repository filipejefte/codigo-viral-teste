/* Viewport e toque: o que muda quando a página roda num celular.
   Carrega antes das cenas; elas usam CV.onResize e CV.k. */
(function () {
  const CV = window.CV = window.CV || {};
  const touch = matchMedia('(pointer: coarse)').matches;
  CV.touch = touch;

  /* Redimensionar.
     No celular a barra de endereço some e volta enquanto a pessoa rola, e o navegador
     avisa "resize" a cada vez. Os palcos usam 100svh e a chuva 100lvh, que não mudam
     com a barra; então reconstruir as cenas nessa hora só trava a rolagem.
     Reconstrói quando muda a largura (girar o celular, janela do computador) ou,
     no toque, quando a altura muda mais do que a barra explicaria. */
  const subs = [];
  let w = innerWidth, h = innerHeight, t;
  addEventListener('resize', () => {
    clearTimeout(t);
    t = setTimeout(() => {
      const sameW = innerWidth === w;
      if (touch && sameW && Math.abs(innerHeight - h) < 160) return;
      w = innerWidth; h = innerHeight;
      subs.forEach(fn => fn());
    }, 150);
  });
  CV.onResize = fn => { subs.push(fn); };

  /* Quanto a cena anda, por quadro, na direção da rolagem.
     A roda do mouse chega aos saltos, então a cena desliza atrás dela (10% por quadro a 60 Hz).
     No dedo o navegador já faz a inércia: a cena acompanha quase colada (35%), senão ela
     continua andando depois que o dedo parou.
     O valor é corrigido pelo tempo do quadro, para dar o mesmo resultado em telas de 60 e 120 Hz. */
  const base = touch ? .35 : .1;
  let last = 0;
  CV.k = base;
  const tick = now => {
    const dt = last ? Math.min(now - last, 100) : 16.7;
    last = now;
    CV.k = 1 - Math.pow(1 - base, dt / 16.7);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();
