/* 02 · Demonstração em cinco passos: pesquisa, versões, aula, página, vídeo.
   Computador: uma janela parada no centro. O texto de cada passo rola normalmente e,
   quando chega ao meio da tela, a janela troca de tela e a animação daquele passo toca.
   Celular: cada passo traz a sua janela; ela toca quando aparece e tem o botão "Rever".
   Sem JavaScript ou com movimento reduzido: todas as telas no estado final, em ordem. */
(function () {
  const sec = document.querySelector('.demo__steps');
  const CV = window.CV;
  if (!sec) return;
  const steps = [...sec.querySelectorAll('.step')];
  const copies = steps.map(s => s.querySelector('.step__copy'));
  const wins = steps.map(s => s.querySelector('.win'));
  const frameStep = sec.querySelector('[data-frame-step]');
  const frameReplay = sec.querySelector('[data-frame-replay]');
  const wide = matchMedia('(min-width: 960px)');

  // a chave da aula alterna entre narração sem rosto e aula gravada pelo professor
  sec.querySelectorAll('.mode').forEach(b => b.addEventListener('click', () => {
    b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
  }));

  if (CV.reduce) return;

  const replays = wins.map(w => w.querySelector('.win__replay'));
  const timers = new Map();
  function play(i) {
    const w = wins[i];
    w.classList.remove('is-play');
    void w.offsetWidth; // recomeça as animações
    w.classList.add('is-play');
    if (replays[i]) replays[i].hidden = true;
    clearTimeout(timers.get(w));
    // o botão Rever aparece quando a tela termina
    timers.set(w, setTimeout(() => { if (replays[i] && !wide.matches) replays[i].hidden = false; }, 5600));
  }
  wins.forEach(w => w.classList.add('is-armed'));
  replays.forEach((b, i) => b && b.addEventListener('click', () => play(i)));

  /* computador: o passo do meio da tela manda na janela */
  let active = -1;
  function setActive(i) {
    if (i === active) return;
    active = i;
    steps.forEach((s, k) => s.classList.toggle('is-on', k === i));
    frameStep.textContent = wins[i].dataset.step;
    play(i);
  }
  frameReplay.addEventListener('click', () => { if (active >= 0) play(active); });
  const ioWide = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting && wide.matches) setActive(copies.indexOf(e.target));
  }), { rootMargin: '-48% 0px -48% 0px' });
  copies.forEach(c => ioWide.observe(c));
  // antes do primeiro passo chegar ao meio, a janela já mostra o passo 1
  new IntersectionObserver(es => {
    if (es[0].isIntersecting && wide.matches && active < 0) setActive(0);
  }, { rootMargin: '0px 0px -30% 0px' }).observe(sec);

  /* celular: cada janela toca quando metade dela aparece; rolar de volta para cima
     da janela e descer outra vez também toca de novo */
  const ioNarrow = new IntersectionObserver(es => es.forEach(e => {
    if (wide.matches) return;
    const i = wins.indexOf(e.target);
    if (e.intersectionRatio >= .5) { if (!e.target.classList.contains('is-play')) play(i); }
    else if (!e.isIntersecting && e.boundingClientRect.top > 0) {
      e.target.classList.remove('is-play');
      if (replays[i]) replays[i].hidden = true;
    }
  }), { threshold: [0, .5] });
  wins.forEach(w => ioNarrow.observe(w));

  wide.addEventListener('change', () => {
    active = -1;
    steps.forEach(s => s.classList.remove('is-on'));
    wins.forEach((w, i) => { w.classList.remove('is-play'); if (replays[i]) replays[i].hidden = true; });
    if (wide.matches) {
      // escolhe o passo mais perto do meio da tela
      let best = 0, bd = Infinity;
      copies.forEach((c, i) => { const r = c.getBoundingClientRect(); const d = Math.abs(r.top + r.height / 2 - innerHeight / 2); if (d < bd) { bd = d; best = i; } });
      setActive(best);
    }
  });
})();
