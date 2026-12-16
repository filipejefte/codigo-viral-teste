/* Base da página: chuva de código local, barra de seção, progresso e links ainda sem página.
   A chuva só existe atrás do personagem (abertura, máscara e fechamento), nunca atrás de texto. */
(function () {
  const root = document.documentElement;
  const CV = window.CV = window.CV || {};
  const reduce = root.classList.contains('rm');
  CV.reduce = reduce;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  CV.clamp = clamp;
  CV.sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

  /* ---------- Chuva de código ---------- */
  class Rain {
    constructor(canvas, opts) {
      this.c = canvas;
      this.x = canvas.getContext('2d');
      this.o = Object.assign({ size: 14, fade: .085, density: .55, color: '65,255,131' }, opts);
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
      this.v = Array.from({ length: this.cols }, () => .14 + Math.random() * .3);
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

  const rains = [...document.querySelectorAll('canvas.rain')].map(el => {
    const o = { el, vis: false, r: new Rain(el, { size: innerWidth < 700 ? 12 : 14 }) };
    o.r.warm(140);
    if (!reduce) new IntersectionObserver(es => { o.vis = es[0].isIntersecting; }).observe(el);
    return o;
  });

  /* ---------- Decodificação curta (nome da seção na barra de baixo) ---------- */
  const SCR = '01<>/{}#=+*';
  const any = s => s[(Math.random() * s.length) | 0];
  function decode(el, text, dur = 420) {
    el.dataset.final = text;
    if (reduce) { el.textContent = text; return; }
    const id = (el._dec || 0) + 1;
    el._dec = id;
    const chars = [...text];
    const at = chars.map((c, i) => (i / chars.length) * .6 + Math.random() * .4);
    const t0 = performance.now();
    const tick = now => {
      if (el._dec !== id) return;
      const t = clamp((now - t0) / dur);
      if (t >= 1) { el.textContent = text; return; }
      el.textContent = chars.map((c, i) => (c === ' ' || t >= at[i] ? c : any(SCR))).join('');
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  CV.decode = decode;

  /* ---------- Barra de seção e progresso ---------- */
  const bar = document.querySelector('.top__progress');
  const chapNum = document.querySelector('[data-chap-num]');
  const chapLabel = document.querySelector('[data-chap-label]');
  const chapCue = document.querySelector('[data-chap-cue]');
  function onScroll() {
    const max = root.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    const cue = scrollY > max - 40 ? 'TOPO ↑' : 'ROLE ↓';
    if (chapCue.textContent !== cue) chapCue.textContent = cue;
  }
  addEventListener('scroll', onScroll, { passive: true });
  CV.onResize(onScroll);
  onScroll();
  chapLabel.dataset.final = chapLabel.textContent;
  document.querySelectorAll('[data-chapter]').forEach(s => {
    new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const label = e.target.dataset.label;
      chapNum.textContent = e.target.dataset.chapter;
      if (chapLabel.dataset.final !== label) decode(chapLabel, label);
    }), { rootMargin: '-50% 0px -50% 0px' }).observe(s);
  });

  /* links legais ainda sem página: não pular para o topo */
  document.querySelectorAll('[data-tbd]').forEach(a => a.addEventListener('click', e => e.preventDefault()));

  /* ---------- Laço da chuva ---------- */
  if (!reduce) {
    let n = 0;
    const loop = () => {
      if (++n % 2 === 0) rains.forEach(o => o.vis && o.r.step());
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  const rebuild = () => rains.forEach(o => { o.r.o.size = innerWidth < 700 ? 12 : 14; o.r.resize(); o.r.warm(140); });
  CV.onResize(rebuild);
  document.fonts.ready.then(() => { rebuild(); onScroll(); });
})();
