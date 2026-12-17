/* Camada "dentro da máquina".
   1. Chuva de código no fundo da página inteira: acelera com a rolagem e sobe
      quando a pessoa rola para cima.
   2. Abertura em terminal, uma vez por visita. Qualquer tecla, toque ou rolagem pula.
   3. Entrada no código-fonte: o código se digita, a linha "rosto: 0" é
      selecionada e a câmera entra no zero até ficar dentro da chuva.
   4. Títulos que se decodificam quando entram na tela. */
(function () {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const any = s => s[(Math.random() * s.length) | 0];
  const MONO = '"JetBrains Mono", ui-monospace, monospace';

  /* ---------- 4. Decodificação de textos ---------- */
  const SCR = '01<>/{}#=+*';
  const runs = new WeakMap();
  const scramble = s => [...s].map(c => (c === ' ' ? c : any(SCR))).join('');
  function decode(el, text, dur = 620) {
    const final = text != null ? text : el.dataset.final != null ? el.dataset.final : el.textContent;
    el.dataset.final = final;
    if (reduce) { el.textContent = final; return; }
    const id = (runs.get(el) || 0) + 1;
    runs.set(el, id);
    const chars = [...final];
    const at = chars.map((c, i) => (i / chars.length) * .6 + Math.random() * .4);
    const t0 = performance.now();
    let last = 0;
    el.classList.add('is-dec');
    const tick = now => {
      if (runs.get(el) !== id) return;
      const t = clamp((now - t0) / dur);
      if (t >= 1) { el.textContent = final; el.classList.remove('is-dec'); return; }
      if (now - last > 45) {
        last = now;
        el.textContent = chars.map((c, i) => (c === ' ' || t >= at[i] ? c : any(SCR))).join('');
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  window.CV = Object.assign(window.CV || {}, { decode });

  const heads = [...document.querySelectorAll('[data-decode]')].map(h => {
    const lines = [...h.querySelectorAll('.l1, .l2')];
    const parts = lines.length ? lines : [h];
    h.setAttribute('aria-label', parts.map(p => p.textContent.trim()).join(' '));
    parts.forEach(p => {
      p.dataset.final = p.textContent;
      if (!reduce) p.textContent = scramble(p.textContent);
    });
    return { h, parts };
  });

  /* ---------- 2. Abertura em terminal ---------- */
  let bootDone;
  const booted = new Promise(r => { bootDone = r; });
  const boot = document.querySelector('.boot');
  if (boot && root.classList.contains('booting')) {
    try { sessionStorage.setItem('cv-boot', '1'); } catch (e) {}
    const log = boot.querySelector('.boot__log');
    const TEXT = 'codigo_viral // terminal\n\n> estabelecendo conexão ........ ok\n> abrindo o código-fonte ........ ok\n> acesso liberado.';
    const CPS = 200; // ponto 34: a abertura dura menos de um segundo
    const EV = ['keydown', 'pointerdown', 'wheel', 'touchstart'];
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      EV.forEach(ev => removeEventListener(ev, finish));
      log.textContent = TEXT;
      boot.classList.add('is-out');
      bootDone();
      setTimeout(() => root.classList.remove('booting'), 560);
    };
    EV.forEach(ev => addEventListener(ev, finish, { passive: true }));
    const t0 = performance.now();
    const type = now => {
      if (done) return;
      const n = Math.floor((now - t0) / 1000 * CPS);
      log.textContent = TEXT.slice(0, n);
      if (n < TEXT.length) requestAnimationFrame(type);
      else setTimeout(finish, 180);
    };
    requestAnimationFrame(type);
    // se a aba abrir em segundo plano, o quadro não chega: não prenda a página
    setTimeout(finish, 1800);
  } else {
    bootDone();
  }

  booted.then(() => {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const hd = heads.find(x => x.h === e.target);
      hd.parts.forEach((p, i) => setTimeout(() => decode(p), i * 150));
    }), { threshold: .45 });
    heads.forEach(x => io.observe(x.h));
  });

  /* ---------- 1. Chuva de código ---------- */
  const mx = document.querySelector('.matrix');
  const RG = '01010101010{}<>/=;:+*#ABCDEFHKLMNPRSTUXZ';
  const TRAIL = 'rgba(65, 255, 131,.78)';
  const R = { ctx: mx.getContext('2d'), cols: [], cell: 18, W: 0, H: 0, rows: 0, dir: 1, speed: 1, inten: .4, target: .4, boost: 0, boostI: 0 };

  function rainBuild() {
    const W = mx.clientWidth, H = mx.clientHeight;
    R.W = mx.width = Math.max(1, W);
    R.H = mx.height = Math.max(1, H);
    R.cell = W < 700 ? 15 : 18;
    R.rows = H / R.cell;
    R.cols = Array.from({ length: Math.ceil(W / R.cell) }, () => ({
      y: Math.random() * R.rows * 1.3 - R.rows * .3, v: .28 + Math.random() * .5, on: Math.random() < .5, hr: null, hc: '',
    }));
    const c = R.ctx;
    c.font = `500 ${Math.round(R.cell * .78)}px ${MONO}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
  }
  function paint(i, r, ch, color) {
    const c = R.ctx, s = R.cell;
    c.clearRect(i * s, r * s, s, s);
    c.fillStyle = color;
    c.fillText(ch, i * s + s / 2, r * s + s / 2);
  }
  function rainStep() {
    const c = R.ctx;
    c.globalCompositeOperation = 'destination-out';
    c.fillStyle = 'rgba(0,0,0,.075)';
    c.fillRect(0, 0, R.W, R.H);
    c.globalCompositeOperation = 'source-over';
    for (let i = 0; i < R.cols.length; i++) {
      const col = R.cols[i];
      const from = Math.floor(col.y);
      col.y += col.v * R.speed * R.dir;
      const to = Math.floor(col.y);
      if (col.on && to !== from) {
        const st = to > from ? 1 : -1;
        if (col.hr !== null) paint(i, col.hr, col.hc, TRAIL);
        // em rolagem rápida a coluna pula linhas: preencha o caminho
        for (let r = from + st, n = 0; r !== to && n < 6; r += st, n++) paint(i, r, any(RG), TRAIL);
        col.hr = to;
        col.hc = any(RG);
        paint(i, to, col.hc, '#d8ffe6');
      }
      if ((R.dir > 0 && to > R.rows + 18) || (R.dir < 0 && to < -18)) {
        col.y = R.dir > 0 ? -Math.random() * 12 : R.rows + Math.random() * 12;
        col.on = Math.random() < .5;
        col.v = .28 + Math.random() * .5;
        col.hr = null;
      }
    }
    // alguns caracteres do rastro trocam de lugar, como código sendo reescrito
    for (let k = 0; k < R.cols.length * .06; k++) {
      const i = (Math.random() * R.cols.length) | 0, col = R.cols[i];
      if (!col.on || col.hr === null) continue;
      paint(i, col.hr - R.dir * (2 + ((Math.random() * 10) | 0)), any(RG), 'rgba(65, 255, 131,.5)');
    }
  }
  function rainWarm(n) { for (let i = 0; i < n; i++) rainStep(); }

  // Cada seção pede uma intensidade (data-rain): forte no início, fraca sob os textos longos.
  document.querySelectorAll('[data-rain]').forEach(s => {
    new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) R.target = parseFloat(e.target.dataset.rain) || .3;
    }), { rootMargin: '-50% 0px -50% 0px' }).observe(s);
  });

  /* ---------- 3. Entrada no código-fonte ---------- */
  const portal = document.querySelector('.portal');
  const P = portal && {
    stage: portal.querySelector('.portal__stage'),
    canvas: portal.querySelector('.portal__canvas'),
    copy: portal.querySelector('.portal__copy'),
    slot: portal.querySelector('.portal__slot'),
  };
  // [texto, tipo]: c comentário, k palavra-chave, v nome, p pontuação, n valor, f função, z zero desenhado, T o zero alvo
  const CODE = [
    [['// voce.js', 'c']],
    [['const ', 'k'], ['voce', 'v'], [' = {', 'p']],
    [['  ideia', 'v'], [': ', 'p'], ['null', 'n'], [',', 'p']],
    [['  produto', 'v'], [': ', 'p'], ['null', 'n'], [',', 'p']],
    [['  rosto', 'v'], [': ', 'p'], ['0', 'T'], [',', 'p'], ['   // ninguém vê', 'c']],
    [['  vendas', 'v'], [': ', 'p'], ['0', 'z'], [',', 'p']],
    [['};', 'p']],
    [],
    [['codigoViral', 'v'], ['.', 'p'], ['iniciar', 'f'], ['(', 'p'], ['voce', 'v'], [');', 'p']],
  ];
  const HL = 4;
  const COLOR = { c: '#5f7d59', k: '#8dffb6', v: '#c6cfc1', p: '#7f8c7a', n: '#41ff83', f: '#f1f5ec', z: '#41ff83', T: '#41ff83' };
  const L = { W: 0, H: 0, dpr: 1, F: 16, a: 9.6, lh: 28, lines: [], total: 0, panel: null, zero: null, zmax: 100 };

  function portalBuild() {
    if (!P) return;
    const ctx = P.canvas.getContext('2d');
    L.dpr = Math.min(devicePixelRatio || 1, 2);
    L.W = P.stage.clientWidth;
    L.H = P.stage.clientHeight;
    P.canvas.width = Math.max(1, Math.round(L.W * L.dpr));
    P.canvas.height = Math.max(1, Math.round(L.H * L.dpr));
    const sr = P.slot.getBoundingClientRect(), st = P.stage.getBoundingClientRect();
    const sx = sr.left - st.left, sy = sr.top - st.top, sw = sr.width, sh = sr.height;
    ctx.font = `500 100px ${MONO}`;
    const ratio = ctx.measureText('0').width / 100 || .6;
    const cols = 4 + Math.max(...CODE.map(l => l.reduce((n, t) => n + t[0].length, 0))) + 1;
    const narrow = L.W < 960;
    const pw = Math.min(sw, 660);
    let F = Math.min(narrow ? 15 : 23, (pw - 2 * 18) / (cols * ratio));
    F = Math.max(10, F);
    const padX = F * 1.15, padY = F * 1.0, bar = Math.round(F * 2.1);
    let lh = F * 1.75;
    let ph = bar + padY * 2 + lh * CODE.length;
    if (ph > sh && sh > 0) { lh = Math.max(F * 1.35, (sh - bar - padY * 2) / CODE.length); ph = bar + padY * 2 + lh * CODE.length; }
    const a = F * ratio;
    const px = narrow ? sx : sx + (sw - pw) / 2;
    const py = narrow ? sy : sy + Math.max(0, (sh - ph) / 2);
    L.F = F; L.a = a; L.lh = lh;
    // medidas do "0" de verdade da fonte, para o zero desenhado casar com os outros dígitos
    ctx.font = `500 ${F}px ${MONO}`;
    ctx.textBaseline = 'middle';
    const m = ctx.measureText('0');
    const gw = (m.actualBoundingBoxLeft + m.actualBoundingBoxRight) || F * .5;
    const gh = (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) || F * .73;
    const lw = Math.max(1, gw * .17);
    L.zg = { rx: gw / 2 - lw / 2, ry: gh / 2 - lw / 2, lw, dy: ((m.actualBoundingBoxDescent || 0) - (m.actualBoundingBoxAscent || 0)) / 2 };
    L.panel = { x: px, y: py, w: pw, h: ph, bar };
    const x0 = px + padX + a * 4;
    let k = 0;
    L.lines = CODE.map((toks, i) => {
      const y = py + bar + padY + lh * i + lh / 2;
      let x = x0;
      const out = toks.map(([text, type]) => {
        const t = { text, type, x, start: k };
        if (type === 'T') L.zero = { x: x + a / 2, y };
        x += text.length * a;
        k += text.length;
        return t;
      });
      const line = { y, toks: out, start: out.length ? out[0].start : k, end: x, num: i + 1 };
      k += 2; // a quebra de linha custa uma pausa curta na digitação
      return line;
    });
    L.total = k;
    L.gx = px + padX + a * 2.6;
    // zoom final: o miolo do zero precisa cobrir a tela inteira
    const rx = (L.zg.rx - L.zg.lw / 2) * .92, ry = (L.zg.ry - L.zg.lw / 2) * .92;
    L.zmax = 1.12 * Math.hypot(L.W / 2 / rx, L.H / 2 / ry);
  }

  function zeroPath(ctx, z, inner) {
    const g = L.zg, k = inner ? g.lw / 2 : 0;
    ctx.beginPath();
    ctx.ellipse(z.x, z.y + g.dy, g.rx - k, g.ry - k, 0, 0, Math.PI * 2);
  }

  function portalDraw(p, t) {
    if (!P || !L.zero) return;
    const ctx = P.canvas.getContext('2d');
    const { W, H, dpr, F, a, lh, panel: pn, zero } = L;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const typed = Math.floor(clamp(p / .3) * L.total);
    const hl = sm(.3, .4, p);
    const zt = clamp((p - .42) / .52);
    const ze = zt * zt * (3 - 2 * zt);
    const s = Math.pow(L.zmax, ze);
    const mv = sm(.42, .72, p);
    const zy = zero.y + L.zg.dy;
    const cx = zero.x + (W / 2 - zero.x) * mv, cy = zy + (H / 2 - zy) * mv;
    const tx = cx - s * zero.x, ty = cy - s * zy;
    ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * tx, dpr * ty);
    const vis = (x0, x1, y) => {
      const X0 = tx + s * x0, X1 = tx + s * x1, Y = ty + s * y, h = s * lh;
      return X1 > -10 && X0 < W + 10 && Y + h > -10 && Y - h < H + 10;
    };

    // painel do editor
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(pn.x, pn.y, pn.w, pn.h, 14); else ctx.rect(pn.x, pn.y, pn.w, pn.h);
    ctx.fillStyle = 'rgba(4,10,4,.9)';
    ctx.fill();
    ctx.lineWidth = 1 / s;
    ctx.strokeStyle = 'rgba(65, 255, 131,.28)';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(pn.x, pn.y + pn.bar);
    ctx.lineTo(pn.x + pn.w, pn.y + pn.bar);
    ctx.strokeStyle = 'rgba(255,255,255,.07)';
    ctx.stroke();
    ctx.font = `500 ${F * .8}px ${MONO}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#8e9a89';
    ctx.fillText('voce.js', pn.x + F * 1.15, pn.y + pn.bar / 2);
    ctx.fillStyle = '#41ff83';
    ctx.fillRect(pn.x + pn.w - F * 1.6, pn.y + pn.bar / 2 - F * .2, F * .4, F * .4);

    // linha selecionada
    const hlLine = L.lines[HL];
    if (hl > 0) {
      const x0 = pn.x + 1 / s, x1 = hlLine.end + a * .5;
      ctx.fillStyle = `rgba(65, 255, 131,${(.2 * hl).toFixed(3)})`;
      ctx.fillRect(x0, hlLine.y - lh / 2, (x1 - x0) * hl, lh);
    }

    // o miolo do zero é um furo: por ele se vê a chuva de trás
    if (ze > 0) {
      ctx.globalCompositeOperation = 'destination-out';
      zeroPath(ctx, zero, true);
      ctx.fillStyle = '#000'; // apaga por inteiro: o alfa da cor decide quanto some
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }

    // código
    ctx.font = `500 ${F}px ${MONO}`;
    let cur = null;
    for (const line of L.lines) {
      if (typed > line.start || (line.toks.length === 0 && typed >= line.start)) {
        if (vis(pn.x, L.gx, line.y)) {
          ctx.textAlign = 'right';
          ctx.fillStyle = line === hlLine && hl > .5 ? '#41ff83' : 'rgba(142,154,137,.55)';
          ctx.fillText(String(line.num), L.gx, line.y);
        }
      }
      ctx.textAlign = 'left';
      for (const tk of line.toks) {
        const n = clamp(typed - tk.start, 0, tk.text.length);
        if (n <= 0) continue;
        if (n < tk.text.length || tk.start + n >= typed) cur = { x: tk.x + n * a, y: line.y };
        if (!vis(tk.x, tk.x + n * a, line.y)) continue;
        if (tk.type === 'T' || tk.type === 'z') {
          const z = tk.type === 'T' ? zero : { x: tk.x + a / 2, y: line.y };
          zeroPath(ctx, z, false);
          ctx.lineWidth = L.zg.lw;
          ctx.strokeStyle = COLOR[tk.type];
          ctx.stroke();
          continue;
        }
        ctx.fillStyle = COLOR[tk.type];
        ctx.fillText(tk.text.slice(0, n), tk.x, line.y);
      }
      if (!line.toks.length && typed >= line.start && typed < line.start + 2) cur = { x: L.lines[0].toks[0].x, y: line.y };
    }
    if (typed >= L.total) {
      const last = L.lines[L.lines.length - 1];
      cur = { x: last.end, y: last.y };
    }

    // cursor: fixo enquanto digita, piscando quando para, some ao entrar no zero
    if (cur && ze < .02 && (typed < L.total || (t * 1.1) % 1 < .55)) {
      ctx.fillStyle = '#41ff83';
      ctx.fillRect(cur.x + 1, cur.y - F * .62, a * .9, F * 1.24);
    }

    // o texto da esquerda sai quando a câmera começa a entrar
    const out = sm(.4, .5, p);
    P.copy.style.opacity = (1 - out).toFixed(3);
    P.copy.style.transform = out > 0 ? `translateY(${(-24 * out).toFixed(1)}px)` : '';

    // dentro do zero, a chuva toma conta da tela
    R.boostI = .9 * sm(.5, .9, p) * (1 - sm(.97, 1, p));
    R.boost = sm(.6, .95, p) * (1 - sm(.97, 1, p));
  }

  let pT = 0, pN = 0, portalVis = false;
  function portalProgress() {
    if (!P) return;
    const r = portal.getBoundingClientRect();
    const span = r.height - innerHeight;
    pT = span > 0 ? clamp(-r.top / span) : 0;
  }

  /* ---------- Laço e montagem ---------- */
  function setup() {
    rainBuild();
    rainWarm(reduce ? 220 : 160);
    portalBuild();
    if (reduce) portalDraw(.4, 0);
  }
  setup();

  let portalScene = null;
  if (!reduce) {
    if (P) {
      // no celular o código se monta e para com o texto na tela: a passagem para
      // dentro do código (o texto some) só existe na versão presa do computador
      portalScene = CV.scene(P.stage, 3000, null, .4);
      new IntersectionObserver(es => {
        portalVis = es[0].isIntersecting;
        if (!portalVis) { R.boost = 0; R.boostI = 0; }
      }, { rootMargin: '10% 0px' }).observe(portal);
      addEventListener('scroll', portalProgress, { passive: true });
      portalProgress();
      pN = pT;
    }
    let lastY = scrollY, vel = 0, n = 0;
    const t0 = performance.now();
    const loop = now => {
      const dy = scrollY - lastY;
      lastY = scrollY;
      vel += (dy - vel) * .25;
      if (vel < -2) R.dir = -1; else if (vel > -.4) R.dir = 1;
      const sp = 1 + Math.min(Math.abs(vel) * .07, 3.5) + R.boost * 2.5;
      R.speed += (sp - R.speed) * .2;
      R.inten += (Math.max(R.target, R.boostI) - R.inten) * .06;
      mx.style.opacity = R.inten.toFixed(3);
      if (++n % 2 === 0) rainStep();
      if (portalVis) {
        if (portalScene && portalScene.on) pT = portalScene.p(now);
        pN += (pT - pN) * CV.k;
        portalDraw(pN, (now - t0) / 1000);
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  } else {
    mx.style.opacity = '.3';
  }

  // a barra do navegador no celular não chega aqui: CV.onResize só avisa mudança de verdade
  CV.onResize(() => {
    rainBuild();
    rainWarm(160);
    portalBuild();
    if (reduce) portalDraw(.4, 0); else portalProgress();
  });
  document.fonts.ready.then(() => {
    setup();
  });
})();
