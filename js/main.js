(function () {
  const root = document.documentElement;
  const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
  const reduce = mqReduce.matches;
  root.classList.toggle('rm', reduce);

  /* ---------- Chuva de código (hero e capa da VSL) ---------- */
  class Rain {
    constructor(canvas, opts) {
      this.c = canvas;
      this.x = canvas.getContext('2d');
      this.o = Object.assign({ size: 14, fade: .085, density: .55, color: '65, 255, 131' }, opts);
      this.resize();
    }
    resize() {
      const d = Math.min(window.devicePixelRatio || 1, 2);
      this.c.width = Math.max(1, this.c.clientWidth * d);
      this.c.height = Math.max(1, this.c.clientHeight * d);
      this.s = this.o.size * d;
      this.cols = Math.ceil(this.c.width / this.s);
      const rows = this.c.height / this.s;
      this.y = Array.from({ length: this.cols }, () => Math.random() * rows * 1.4 - rows * .4);
      this.v = Array.from({ length: this.cols }, () => .12 + Math.random() * .3);
      this.on = Array.from({ length: this.cols }, () => Math.random() < this.o.density);
      this.x.font = `500 ${this.s * .78}px "JetBrains Mono", ui-monospace, monospace`;
      this.x.textBaseline = 'top';
    }
    step() {
      const { x, c, s } = this;
      x.globalCompositeOperation = 'destination-out';
      x.fillStyle = `rgba(0,0,0,${this.o.fade})`;
      x.fillRect(0, 0, c.width, c.height);
      x.globalCompositeOperation = 'source-over';
      for (let i = 0; i < this.cols; i++) {
        if (!this.on[i]) continue;
        const before = Math.floor(this.y[i]);
        this.y[i] += this.v[i];
        const row = Math.floor(this.y[i]);
        if (row !== before && row >= 0) {
          x.fillStyle = `rgba(${this.o.color},.85)`;
          x.fillText(Math.random() < .5 ? '0' : '1', i * s + s * .2, row * s);
        }
        if (row * s > c.height + s * 12) {
          this.y[i] = -Math.random() * 18;
          this.on[i] = Math.random() < this.o.density;
        }
      }
    }
    warm(n) { for (let i = 0; i < n; i++) this.step(); }
  }

  /* ---------- Os rostos ---------- */
  const FACES = [
    { src: 'assets/rostos/rosto-01', exposure: 1.16, yaw: -.08, pitch: .03 },
    { src: 'assets/rostos/rosto-02', exposure: 1.42, yaw: .08, pitch: -.03 },
    { src: 'assets/rostos/rosto-03', exposure: 1.04, yaw: -.05, pitch: .04 },
    { src: 'assets/rostos/rosto-04', exposure: 1.11, yaw: .09, pitch: 0 },
  ];
  const SEG = [
    { k: 'hold', a: 0, len: 1 }, { k: 'morph', a: 0, b: 1, len: .9 },
    { k: 'hold', a: 1, len: 1 }, { k: 'morph', a: 1, b: 2, len: .9 },
    { k: 'hold', a: 2, len: 1 }, { k: 'morph', a: 2, b: 3, len: .9 },
    { k: 'hold', a: 3, len: 1 }, { k: 'gone', a: 3, len: 1.5 },
  ];
  const TOTAL = SEG.reduce((s, x) => s + x.len, 0);
  const pad = n => String(n).padStart(2, '0');

  function sceneAt(p) {
    let u = Math.min(Math.max(p, 0), .99999) * TOTAL;
    for (const s of SEG) {
      if (u <= s.len) {
        const l = u / s.len;
        const sm = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
        if (s.k === 'hold') {
          // o primeiro rosto se monta a partir dos dígitos
          const bin = s.a === 0 ? 1 - sm(.05, .5, l) : 0;
          return { f: FACES[s.a], drift: (l - .5) * .2, scan: bin > .05 ? 1 - l * 2 : -1, glitch: bin * .7, gone: 0, binary: bin, beat: s.a, file: `ROSTO_${pad(s.a + 1)}.BIN`, st: bin > .05 ? 'MONTANDO' : 'ONLINE', pct: Math.round((1 - bin) * 100) };
        }
        if (s.k === 'morph') {
          // vira código, troca de pessoa escondido nos dígitos, volta a ser malha
          const tp = sm(.3, .7, l);
          const bin = sm(0, .28, l) * (1 - sm(.72, 1, l));
          return { f: FACES[l < .5 ? s.a : s.b], drift: .1 - .2 * tp, scan: bin > .4 ? 1 - (l - .2) / .6 : -1, glitch: bin * .8, gone: 0, binary: bin, beat: l < .5 ? s.a : s.b, file: `ROSTO_${pad(s.b + 1)}.BIN`, st: 'DECODIFICANDO', pct: Math.round(l * 100) };
        }
        const bin = sm(0, .3, l);
        const gone = sm(.25, 1, l);
        return { f: FACES[s.a], drift: .1, scan: -1, glitch: bin * .4, gone, binary: bin, beat: l > .22 ? 4 : 3, file: 'SEU_ROSTO.BIN', st: 'OCULTO', pct: Math.round(100 - gone * 100) };
      }
      u -= s.len;
    }
  }

  const faces = document.querySelector('.faces');
  const canvas = document.querySelector('.faces__canvas');
  const beats = [...document.querySelectorAll('.beat')];
  const hudFile = document.querySelector('[data-hud-file]');
  const hudState = document.querySelector('[data-hud-state]');
  const hudPct = document.querySelector('[data-hud-pct]');
  const ring = document.querySelector('.faces__ring');
  const view = document.querySelector('.faces__view');
  let engine = null;
  try {
    engine = new BinaryFace(canvas, { faces: FACES, cell: innerWidth < 700 ? 7 : 9, zoom: 1.025 });
  } catch (e) {
    root.classList.add('no-gl');
    console.warn(e);
  }

  let pTarget = 0, pNow = 0, lastBeat = -1;
  const look = { x: 0, y: 0, tx: 0, ty: 0 };

  function setBeat(i) {
    if (i === lastBeat) return;
    beats.forEach((b, k) => {
      b.classList.toggle('is-on', k === i);
      b.classList.toggle('is-past', k < i);
      b.setAttribute('aria-hidden', k === i ? 'false' : 'true');
    });
    lastBeat = i;
  }

  function apply(sc, time) {
    if (!engine) return;
    const st = engine.state;
    // Um salto de rolagem pode atravessar a faixa binária em um só quadro.
    const jumped = !reduce && st.f !== sc.f && st.binary < 1;
    st.f = sc.f;
    st.yaw = sc.f.yaw + sc.drift + look.x + Math.sin(time * .35) * .05;
    st.pitch = sc.f.pitch + look.y + Math.sin(time * .27) * .025;
    st.scan = sc.scan;
    st.glitch = sc.glitch;
    st.dissolve = sc.gone;
    st.binary = jumped ? 1 : sc.binary;
    st.rain = .2 + sc.gone * .55;
    engine.render(time);
  }

  function hud(sc) {
    hudFile.textContent = sc.file;
    hudState.textContent = sc.st;
    hudPct.textContent = sc.pct + '%';
  }

  function readProgress() {
    const r = faces.getBoundingClientRect();
    const span = r.height - innerHeight;
    pTarget = span > 0 ? Math.min(Math.max(-r.top / span, 0), 1) : 0;
  }

  /* Movimento completo: cena presa, o rosto muda com a rolagem */
  let facesVisible = false, facesScene = null;
  if (!reduce) {
    new IntersectionObserver(es => { facesVisible = es[0].isIntersecting; }, { rootMargin: '10% 0px' }).observe(faces);
    // no celular: cinco frases em dez segundos, cerca de dois segundos cada
    facesScene = CV.scene(faces.querySelector('.faces__stage'), 10000, view);
    if (matchMedia('(hover: hover)').matches) {
      view.addEventListener('pointermove', e => {
        const r = view.getBoundingClientRect();
        look.tx = ((e.clientX - r.left) / r.width - .5) * .5;
        look.ty = ((e.clientY - r.top) / r.height - .5) * .22;
      });
      view.addEventListener('pointerleave', () => { look.tx = 0; look.ty = 0; });
    }
  }

  /* Movimento reduzido: sem cena presa; cada frase troca o rosto, sem transição */
  let redrawStill;
  if (reduce) {
    const narrow = matchMedia('(max-width: 959px)');
    let active = 0;
    const still = i => i < FACES.length
      ? { f: FACES[i], drift: 0, scan: -1, glitch: 0, gone: 0, binary: 0, file: `ROSTO_${pad(i + 1)}.BIN`, st: 'ONLINE', pct: 100 }
      : { f: FACES[3], drift: 0, scan: -1, glitch: 0, gone: .55, binary: 1, file: 'SEU_ROSTO.BIN', st: 'OCULTO', pct: 0 };
    // Em telas estreitas a vista sai da tela. Copie os demais quadros
    // estáticos junto às frases, usando um único contexto WebGL.
    redrawStill = () => {
      if (!engine) return;
      if (narrow.matches) {
        beats.slice(1).forEach((beat, i) => {
          const frame = beat.querySelector('.faces__still') || document.createElement('canvas');
          frame.className = 'faces__still';
          frame.setAttribute('aria-hidden', 'true');
          frame.width = canvas.width;
          frame.height = canvas.height;
          apply(still(i + 1), 1.7);
          frame.getContext('2d').drawImage(canvas, 0, 0);
          if (!frame.parentNode) beat.prepend(frame);
        });
      }
      apply(still(narrow.matches ? 0 : active), 1.7);
    };
    if (engine) engine.ready.then(redrawStill);
    beats.forEach(b => b.classList.add('is-on'));
    const io = new IntersectionObserver(es => {
      es.forEach(e => {
        if (!e.isIntersecting) return;
        active = beats.indexOf(e.target);
        hud(still(active));
        if (!narrow.matches) redrawStill();
      });
    }, { rootMargin: '-45% 0px -45% 0px' });
    beats.forEach(b => io.observe(b));
    hud(still(0));
    redrawStill();
  }

  /* ---------- Hero e VSL ---------- */
  const rains = [];
  const heroRain = document.querySelector('.hero__rain');
  const vslRain = document.querySelector('.vsl__rain');
  if (heroRain) rains.push({ r: new Rain(heroRain, { size: 15, density: .45 }), el: heroRain, vis: true });
  if (vslRain) rains.push({ r: new Rain(vslRain, { size: 12, density: .5, fade: .1 }), el: vslRain, vis: true });
  rains.forEach(o => {
    o.r.warm(140);
    if (!reduce) new IntersectionObserver(es => { o.vis = es[0].isIntersecting; }).observe(o.el);
  });

  const poster = document.querySelector('.vsl__poster');
  const note = document.querySelector('.vsl__note');
  poster.addEventListener('click', () => {
    note.hidden = false;
    poster.classList.add('is-pressed');
  });

  /* ---------- Cabeçalho, barra de capítulos ---------- */
  const bar = document.querySelector('.top__progress');
  const chapNum = document.querySelector('[data-chap-num]');
  const chapLabel = document.querySelector('[data-chap-label]');
  const chapCue = document.querySelector('[data-chap-cue]');
  function onScroll() {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    const cue = scrollY > max - 40 ? 'TOPO ↑' : 'ROLE ↓';
    if (chapCue.textContent !== cue) chapCue.textContent = cue;
    readProgress();
  }
  addEventListener('scroll', onScroll, { passive: true });
  document.querySelectorAll('[data-chapter]').forEach(s => {
    new IntersectionObserver(es => {
      es.forEach(e => {
        if (!e.isIntersecting) return;
        const label = e.target.dataset.label;
        chapNum.textContent = e.target.dataset.chapter;
        if (chapLabel.dataset.final === label) return;
        // a pasta do terminal se decodifica quando o capítulo muda
        if (window.CV && CV.decode) CV.decode(chapLabel, label, 420);
        else { chapLabel.textContent = label; chapLabel.dataset.final = label; }
      });
    }, { rootMargin: '-50% 0px -50% 0px' }).observe(s);
  });

  /* ---------- Laço ---------- */
  let frame = 0;
  const t0 = performance.now();
  function loop(now) {
    const time = (now - t0) / 1000;
    frame++;
    if (!reduce) {
      if (frame % 2 === 0) rains.forEach(o => o.vis && o.r.step());
      if (facesVisible && engine) {
        // se a máquina sofrer, a cabeça passa a ser calculada em resolução menor
        const dt = now - (loop.last || now);
        loop.last = now;
        if (dt > 0 && dt < 200 && document.hasFocus()) {
          loop.avg = (loop.avg || 16) * .95 + dt * .05;
          loop.n = (loop.n || 0) + 1;
          if (loop.n > 90 && loop.avg > 24 && engine.scale > .5) {
            engine.scale -= .15;
            engine.resize();
            loop.n = 0;
          }
        }
        if (facesScene && facesScene.on) pTarget = facesScene.p(now);
        pNow += (pTarget - pNow) * CV.k;
        look.x += (look.tx - look.x) * .06;
        look.y += (look.ty - look.y) * .06;
        const sc = sceneAt(pNow);
        apply(sc, time);
        hud(sc);
        setBeat(sc.beat);
        if (ring) ring.style.transform = `rotate(${pNow * 220}deg)`;
      }
    }
    requestAnimationFrame(loop);
  }

  CV.onResize(() => {
    rains.forEach(o => { o.r.resize(); o.r.warm(140); });
    if (engine) {
      engine.cell = innerWidth < 700 ? 7 : 9;
      engine.resize();
      if (reduce) redrawStill();
    }
    readProgress();
  });

  document.fonts.ready.then(() => {
    if (engine) engine.resize();
    rains.forEach(o => { o.r.resize(); o.r.warm(140); });
    onScroll();
    if (reduce && engine) redrawStill();
  });
  onScroll();
  if (!reduce) setBeat(0);
  requestAnimationFrame(loop);
})();
