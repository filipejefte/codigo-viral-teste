/* 06 · Acesso.
   As quatro etapas da página compilam uma a uma. Os dígitos do código
   convergem e desenham a marca, que vira um logo 3D extrudado, verde-cromo,
   com a etiqueta "SISTEMA PRONTO". A oferta vem depois, em fluxo normal. */
(function () {
  const sec = document.querySelector('.access');
  if (!sec) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const pin = sec.querySelector('.access__pin');
  const stage = sec.querySelector('.access__stage');
  const view = sec.querySelector('.access__view');
  const cv = sec.querySelector('.access__canvas');
  const g = cv.getContext('2d');
  const logo = sec.querySelector('.logo3d');
  const body = sec.querySelector('.logo3d__body');
  const tag = sec.querySelector('.access__tag');
  const tagTxt = sec.querySelector('[data-access-tag]');
  const lines = [...sec.querySelectorAll('.build__line')];
  const sts = lines.map(l => l.querySelector('.build__st'));
  const stateEl = sec.querySelector('[data-access-state]');
  const pctEl = sec.querySelector('[data-access-pct]');

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;

  const PATHS = ['M11 3 3 12l8 9', 'M29 3l8 9-8 9', 'M14.5 12.5l4 4.5L26 5'];
  const NS = 'http://www.w3.org/2000/svg';
  const LAYERS = 18;

  // camadas do logo: a da frente em cromo verde, as de trás escurecendo
  const stops = [];
  for (let i = LAYERS - 1; i >= 0; i--) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 40 24');
    if (i === 0) {
      svg.classList.add('logo3d__front');
      const defs = document.createElementNS(NS, 'defs');
      const lg = document.createElementNS(NS, 'linearGradient');
      lg.id = 'cv-chrome';
      lg.setAttribute('x1', '0'); lg.setAttribute('y1', '0'); lg.setAttribute('x2', '1'); lg.setAttribute('y2', '1');
      [['0', '#3f9f16'], ['.35', '#b9ff8a'], ['.5', '#eafff2'], ['.65', '#a6ff6b'], ['1', '#2f8a0c']].forEach(([o, c]) => {
        const st = document.createElementNS(NS, 'stop');
        st.setAttribute('offset', o);
        st.setAttribute('stop-color', c);
        lg.appendChild(st);
        stops.push(st);
      });
      defs.appendChild(lg);
      svg.appendChild(defs);
    }
    const t = i / (LAYERS - 1);
    const col = i === 0 ? 'url(#cv-chrome)' : `rgb(${Math.round(lerp(70, 8, t))},${Math.round(lerp(150, 34, t))},${Math.round(lerp(28, 6, t))})`;
    PATHS.forEach(d => {
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', d);
      p.setAttribute('stroke', col);
      svg.appendChild(p);
    });
    svg.dataset.z = String(i);
    body.appendChild(svg);
  }
  const layerEls = [...body.querySelectorAll('svg')];

  let W = 0, H = 0, lw = 320, lh = 192, lx = 0, ly = 0, dpr = 1, narrow = false;
  let pts = [];
  function layout() {
    W = view.clientWidth;
    H = view.clientHeight;
    narrow = W < 600;
    lw = Math.round(Math.min(W * (narrow ? .74 : .6), H * .46 * (40 / 24), 440));
    lh = lw * 24 / 40;
    lx = W / 2;
    ly = H * .44;
    view.style.setProperty('--lw', lw + 'px');
    const depth = lw * .09;
    layerEls.forEach(el => { el.style.transform = `translateZ(${(-+el.dataset.z / (LAYERS - 1) * depth).toFixed(2)}px)`; });
    dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    sample();
  }

  // pontos da marca: desenhada fora da tela e amostrada em grade
  function sample() {
    const off = document.createElement('canvas');
    off.width = Math.ceil(lw);
    off.height = Math.ceil(lh);
    const o = off.getContext('2d');
    const k = lw / 40;
    o.scale(k, k);
    o.lineWidth = 3.4;
    o.lineCap = 'round';
    o.lineJoin = 'round';
    o.strokeStyle = '#fff';
    PATHS.forEach(d => o.stroke(new Path2D(d)));
    const data = o.getImageData(0, 0, off.width, off.height).data;
    const step = Math.max(5, Math.round(lw / 46));
    pts = [];
    for (let y = step / 2; y < off.height; y += step) {
      for (let x = step / 2; x < off.width; x += step) {
        if (data[((y | 0) * off.width + (x | 0)) * 4 + 3] > 128) {
          pts.push({
            tx: lx - lw / 2 + x, ty: ly - lh / 2 + y,
            sx: Math.random() * W, sy: Math.random() * H,
            d: Math.random(), g: Math.random() < .5 ? '0' : '1', f: Math.random() * 6,
          });
        }
      }
    }
    fs = Math.max(9, Math.round(step * 1.25));
  }
  let fs = 11;

  function drawDots(p, t) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const a = sm(.06, .18, p) * (1 - sm(.62, .72, p));
    if (a <= 0) return;
    g.font = `500 ${fs}px "JetBrains Mono", monospace`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    pts.forEach(q => {
      const c = sm(.2 + q.d * .14, .46 + q.d * .14, p);
      const e = 1 - Math.pow(1 - c, 3);
      const fall = (1 - c) * ((t * 40 + q.f * 60) % 60 - 30);
      const x = lerp(q.sx, q.tx, e);
      const y = lerp(q.sy, q.ty, e) + fall;
      if (Math.random() < .04) q.g = q.g === '0' ? '1' : '0';
      g.globalAlpha = a * (c > .98 ? 1 : .55 + .45 * c);
      g.fillStyle = c > .98 ? '#d8ffe6' : '#41ff83';
      g.fillText(q.g, x, y);
    });
    g.globalAlpha = 1;
  }

  let tiltX = 0, tiltY = 0, tX = 0, tY = 0;
  const tagDone = { v: false };
  const lineDone = lines.map(() => false);

  function draw(p, t) {
    // as quatro etapas compilam
    lines.forEach((l, i) => {
      const busy = p > .04 + i * .065, done = p > .1 + i * .065;
      l.classList.toggle('is-busy', busy && !done);
      l.classList.toggle('is-done', done);
      sts[i].textContent = done ? '[ ok ]' : busy ? `[ ${'.'.repeat(1 + (Math.floor(t * 6) % 3)).padEnd(3)}]` : '[    ]';
      if (done && !lineDone[i]) lineDone[i] = true;
    });

    if (!reduce) drawDots(p, t);

    const show = sm(.58, .68, p);
    const turn = sm(.62, .92, p);
    const idle = reduce ? 0 : Math.sin(t * .7) * 4 * turn;
    const ry = -22 * turn + idle + tY;
    const rx = 9 * turn + tX;
    logo.style.opacity = show.toFixed(3);
    logo.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${(.94 + .06 * show).toFixed(4)})`;
    // reflexo do cromo acompanha a rotação
    const sh = clamp(.5 - ry / 70, .18, .82);
    stops[1].setAttribute('offset', (sh - .15).toFixed(3));
    stops[2].setAttribute('offset', sh.toFixed(3));
    stops[3].setAttribute('offset', (sh + .15).toFixed(3));

    const ta = sm(.7, .76, p);
    tag.style.opacity = ta.toFixed(3);
    tag.style.transform = `translateY(${((1 - ta) * 10).toFixed(1)}px)`;
    if (ta > 0 && !tagDone.v) { tagDone.v = true; if (window.CV && CV.decode && !reduce) CV.decode(tagTxt, null, 600); }
    if (ta === 0 && tagDone.v) tagDone.v = false;

    const ready = p >= .66;
    stateEl.textContent = ready ? 'SISTEMA PRONTO' : 'COMPILANDO SISTEMA';
    pctEl.textContent = (ready ? 100 : Math.round(sm(0, .66, p) * 100)) + '%';
  }

  let pT = 0, pN = 0, visible = false;
  function readProgress() {
    const r = pin.getBoundingClientRect();
    const span = r.height - innerHeight;
    pT = span > 0 ? clamp(-r.top / span) : 0;
  }

  if (fine && !reduce) {
    stage.addEventListener('pointermove', e => {
      const r = view.getBoundingClientRect();
      tiltY = ((e.clientX - r.left) / r.width - .5) * 16;
      tiltX = -((e.clientY - r.top) / r.height - .5) * 12;
    });
    stage.addEventListener('pointerleave', () => { tiltX = 0; tiltY = 0; });
  }

  // o link de compra ainda não existe: o botão avisa em vez de levar a lugar nenhum
  const buy = sec.querySelector('[data-checkout]');
  const msg = sec.querySelector('[data-checkout-msg]');
  buy.addEventListener('click', e => {
    if (buy.getAttribute('href') !== '#acesso') return;
    e.preventDefault();
    const text = 'Prévia · o link de compra da Kiwify entra quando o checkout for definido';
    if (window.CV && CV.decode) CV.decode(msg, text, 520); else msg.textContent = text;
  });

  layout();
  if (reduce) {
    draw(1, 0);
  } else {
    readProgress();
    pN = pT;
    addEventListener('scroll', readProgress, { passive: true });
    new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { rootMargin: '10% 0px' }).observe(pin);
    const S = CV.scene(stage, 5000, sec.querySelector('.access__copy'));
    const t0 = performance.now();
    const loop = now => {
      if (visible) {
        if (S.on) pT = S.p(now);
        pN += (pT - pN) * CV.k;
        tX += (tiltX - tX) * .08;
        tY += (tiltY - tY) * .08;
        draw(pN, (now - t0) / 1000);
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  CV.onResize(() => { layout(); if (reduce) draw(1, 0); else readProgress(); });
  document.fonts.ready.then(() => { layout(); if (reduce) draw(1, 0); });
})();
