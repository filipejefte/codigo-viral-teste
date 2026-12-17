/* 05 · Divulgação.
   A rolagem conduz a cena: a aula "Os planetas" se divide em três celulares,
   cada vídeo é renderizado a partir de código, as redes se conectam e os
   horários 09h00, 14h00 e 19h00 são agendados, trazendo cada vídeo para a frente.
   Um toque num horário ou num celular (ou um arraste no leque) traz aquele
   vídeo para a frente. */
(function () {
  const sec = document.querySelector('.post');
  if (!sec) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const view = sec.querySelector('.post__view');
  const src = sec.querySelector('.post__src');
  const phones = [...sec.querySelectorAll('.phone')];
  const renders = phones.map(p => p.querySelector('.phone__render'));
  const barsTop = phones.map(p => p.querySelector('.phone__bar i'));
  const nets = phones.map(p => p.querySelector('.phone__net'));
  const slots = [...sec.querySelectorAll('.slot')];
  const stateEl = sec.querySelector('[data-post-state]');
  const pctEl = sec.querySelector('[data-post-pct]');
  const GL = '01{}<>/#=+*';
  const PW = 200, PH = 410;

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;

  // onda de áudio do cartão da aula
  const wave = src.querySelector('.lesson__wave');
  const waveBars = Array.from({ length: 14 }, () => wave.appendChild(document.createElement('i')));

  const SCHED = [.62, .73, .84];
  const RENDER = [.3, .35, .4];

  let W = 0, H = 0, s = 1, spread = 0, cx = 0, cy = 0, narrow = false;
  function layout() {
    W = view.clientWidth;
    H = view.clientHeight;
    narrow = W < 600;
    s = narrow ? Math.min((H - 70) / PH, (W * .62) / PW, 1) : Math.min((H - 70) / PH, 1.15);
    s = Math.max(.45, s);
    spread = Math.min(PW * s * (narrow ? .62 : .78), (W - PW * s) / 2.4);
    cx = W / 2;
    cy = H / 2 + (narrow ? 18 : 10);
    renders.forEach(c => {
      const d = Math.min(devicePixelRatio || 1, 2);
      c.width = Math.round((PW - 14) * d * .5);
      c.height = Math.round((PH - 14) * d * .5);
    });
  }

  // chuva miúda dentro da tela de cada celular enquanto o vídeo é gerado
  const cols = renders.map(c => Array.from({ length: 18 }, () => Math.random() * 40));
  function rainIn(k) {
    const c = renders[k], g = c.getContext('2d');
    const n = cols[k].length, cw = c.width / n;
    g.fillStyle = 'rgba(2,4,2,.22)';
    g.fillRect(0, 0, c.width, c.height);
    g.font = `500 ${Math.round(cw * .9)}px "JetBrains Mono", monospace`;
    g.textAlign = 'center';
    g.textBaseline = 'top';
    cols[k].forEach((y, i) => {
      g.fillStyle = Math.random() < .15 ? '#d8ffe6' : 'rgba(65, 255, 131,.8)';
      g.fillText(GL[(Math.random() * GL.length) | 0], i * cw + cw / 2, y * cw);
      cols[k][i] = y * cw > c.height ? -Math.random() * 8 : y + .7;
    });
  }

  let manual = null, manualAt = 0, fN = 1;
  const decoded = phones.map(() => false);

  function focusFor(p) {
    if (manual !== null) return manual;
    const a = sm(.5, .58, p), b = sm(.6, .84, p), back = sm(.9, .97, p);
    return (1 - a) + 2 * b - back;
  }

  function draw(p, t, ease) {
    const fT = focusFor(p);
    fN = ease ? fN + (fT - fN) * .12 : fT;

    // cartão da aula: aparece, falha como um sinal ruim e se divide
    const split = sm(.12, .3, p);
    const so = sm(0, .06, p) * (1 - sm(.14, .24, p));
    const glitch = sm(.1, .14, p) * (1 - sm(.2, .24, p));
    const jx = glitch ? Math.sin(t * 70) * 6 * glitch : 0;
    const sw = src.offsetWidth, sh = src.offsetHeight;
    src.style.opacity = so.toFixed(3);
    src.style.transform = `translate3d(${(cx - sw / 2 + jx).toFixed(1)}px, ${(cy - sh / 2).toFixed(1)}px, 0) scale(${(1 - .1 * split).toFixed(3)})`;
    waveBars.forEach((b, j) => { b.style.transform = `scaleY(${(.2 + .8 * Math.abs(Math.sin(t * 5 + j * .8) * Math.sin(t * 2.1 + j * .4))).toFixed(3)})`; });

    // celulares em leque
    phones.forEach((el, k) => {
      const d = (k - fN) * split;
      el.style.pointerEvents = split > .5 ? '' : 'none';
      const ad = Math.abs(d);
      const grow = lerp(.32, 1, split);
      const sc = s * grow * (1 - Math.min(ad, 1.4) * .1);
      const x = cx - PW / 2 + ((k - 1) - (fN - 1) * (narrow ? 1 : .3)) * split * spread;
      const y = cy - PH * .55 + Math.min(ad, 1.5) * 18 * s;
      el.style.opacity = sm(.12, .22, p).toFixed(3);
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${(d * 8).toFixed(2)}deg) scale(${sc.toFixed(4)})`;
      el.style.zIndex = String(10 - Math.round(ad * 3));

      // vídeo: revelado de cima para baixo por uma varredura
      const r = sm(RENDER[k], RENDER[k] + .12, p);
      renders[k].style.clipPath = `inset(${(r * 100).toFixed(2)}% 0 0 0)`;
      renders[k].style.display = r >= 1 ? 'none' : '';
      if (r < 1 && !reduce) rainIn(k);
      barsTop[k].style.transform = `scaleX(${r >= 1 ? ((t * .07 + k * .31) % 1).toFixed(3) : 0})`;

      // redes conectadas: o nome da rede se decodifica
      if (!decoded[k] && p > .46 + k * .03 && window.CV && CV.decode && !reduce) { decoded[k] = true; CV.decode(nets[k], null, 500); }
      el.classList.toggle('is-sched', p > SCHED[k]);
    });

    slots.forEach((b, k) => {
      b.classList.toggle('is-done', p > SCHED[k]);
      b.setAttribute('aria-pressed', String(split > .9 && Math.round(fN) === k && (manual !== null || p > .58)));
    });

    let st, pct;
    if (p < .12) { st = 'AULA SELECIONADA'; pct = 100; }
    else if (p < .3) { st = 'CORTANDO EM 3 VÍDEOS'; pct = Math.round(split * 100); }
    else if (p < .52) { st = 'GERANDO VÍDEOS'; pct = Math.round(sm(.3, .52, p) * 100); }
    else if (p < SCHED[0]) { st = 'REDES CONECTADAS'; pct = 100; }
    else if (p <= SCHED[2]) { st = 'AGENDANDO'; pct = Math.round(clamp((p - .58) / (SCHED[2] - .58)) * 100); }
    else { st = '3 POSTS AGENDADOS'; pct = 100; }
    stateEl.textContent = st;
    pctEl.textContent = pct + '%';
  }

  let pT = 0, pN = 0, visible = false;
  function readProgress() {
    const r = sec.getBoundingClientRect();
    const span = r.height - innerHeight;
    pT = span > 0 ? clamp(-r.top / span) : 0;
    // rolar de novo devolve o comando para a rolagem
    if (manual !== null && !reduce && !CV.short && Math.abs(pT - manualAt) > .05) manual = null;
  }
  const still = () => draw(1, 2, false);

  function pick(k) {
    manual = clamp(k, 0, phones.length - 1);
    manualAt = pT;
    if (reduce) still();
  }
  slots.forEach((b, k) => b.addEventListener('click', () => pick(k)));
  phones.forEach((el, k) => el.addEventListener('click', () => pick(k)));
  // arraste para os lados no leque
  let downX = null;
  view.addEventListener('pointerdown', e => { downX = e.clientX; });
  view.addEventListener('pointerup', e => {
    if (downX === null) return;
    const dx = e.clientX - downX;
    downX = null;
    if (Math.abs(dx) > 40) pick(Math.round(fN) + (dx < 0 ? 1 : -1));
  });
  view.addEventListener('pointercancel', () => { downX = null; });

  layout();
  if (reduce) {
    manual = 1;
    still();
  } else {
    readProgress();
    pN = pT;
    draw(pN, 0, false);
    addEventListener('scroll', readProgress, { passive: true });
    new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { rootMargin: '10% 0px' }).observe(sec);
    const S = CV.scene(sec.querySelector('.post__stage'), 6000, sec.querySelector('.post__copy'));
    const t0 = performance.now();
    const loop = now => {
      if (visible) {
        if (S.on) {
          const was = pT;
          pT = S.p(now);
          // tocar de novo devolve o comando para a animação
          if (manual !== null && pT < was - .05) manual = null;
        }
        pN += (pT - pN) * CV.k;
        draw(pN, (now - t0) / 1000, true);
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  CV.onResize(() => { layout(); if (reduce) still(); else readProgress(); });
  document.fonts.ready.then(() => { layout(); if (reduce) still(); });
})();
