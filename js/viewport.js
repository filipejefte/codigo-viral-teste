/* Viewport e toque: o que muda quando a página roda num celular.
   Carrega antes das cenas; elas usam CV.onResize, CV.k e CV.scene. */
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

  /* Celular: cenas curtas que tocam sozinhas.
     No computador cada cena fica presa na tela e anda com a rolagem. No celular isso
     prendia o dedo por várias telas; aqui cada cena ocupa uma tela, a página rola
     normal e a animação toca no tempo quando a cena aparece (o CSS solta as travas
     na mesma largura). Termina no quadro final e fica parada; "Rever" toca de novo.
     Rolar de volta para cima da cena e descer outra vez também toca de novo.
     end: até onde a cena vai (algumas terminam numa passagem para a próxima, que
     no celular não faz sentido: elas param antes, no último quadro com texto). */
  const mqShort = matchMedia('(max-width: 959px)');
  CV.short = mqShort.matches;
  const scenes = [];
  mqShort.addEventListener('change', e => { CV.short = e.matches; scenes.forEach(s => s.reset()); });

  CV.scene = (el, dur, host, end = 1) => {
    let t0 = -1, btn = null;
    const s = {
      get on() { return CV.short; },
      p(now) {
        if (t0 < 0) return 0;
        const x = Math.min((now - t0) / dur, 1);
        if (x >= 1 && btn && btn.hidden) btn.hidden = false;
        // sai devagar e chega devagar, como a mão que rola
        return end * (x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
      },
      play() { t0 = performance.now(); if (btn) btn.hidden = true; },
      reset() { t0 = -1; if (btn) btn.hidden = true; }
    };
    new IntersectionObserver(es => es.forEach(e => {
      if (!CV.short) return;
      if (e.intersectionRatio >= .55) { if (t0 < 0) s.play(); }
      else if (!e.isIntersecting && e.boundingClientRect.top > 0) s.reset();
    }), { threshold: [0, .55] }).observe(el);
    if (host) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'replay';
      btn.hidden = true;
      btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5"/></svg>Rever';
      btn.addEventListener('click', () => s.play());
      host.classList.add('replay-host');
      host.appendChild(btn);
    }
    scenes.push(s);
    return s;
  };
})();
