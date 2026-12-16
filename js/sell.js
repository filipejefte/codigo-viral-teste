/* 04 · Vendas.
   A rolagem conduz a cena: a página do curso nasce como esqueleto de código na
   camada escura; uma linha de varredura sobe e, atrás dela, tudo vira o mundo
   real (tema claro) com a página pronta; o cartão de pagamento sobe e marca
   Pix e Cartão; no fim, uma faixa de código binário desce e devolve o escuro. */
(function () {
  const sec = document.querySelector('.sell');
  if (!sec) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage = sec.querySelector('.sell__stage');
  const light = sec.querySelector('.sell__layer--light');
  const line = sec.querySelector('.sell__line');
  const bits = sec.querySelector('.sell__bits');
  const pay = light.querySelector('.pay');
  const payItems = [...pay.querySelectorAll('[data-pay]')];
  const payStates = payItems.map(li => li.querySelector('[data-pay-state]'));

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

  // Camada escura: a mesma página, como esqueleto. Clonada para não repetir o HTML.
  let dark = null, wires = [];
  if (!reduce) {
    dark = light.cloneNode(true);
    dark.className = 'sell__layer sell__layer--dark';
    dark.setAttribute('aria-hidden', 'true');
    dark.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
    dark.querySelector('.pay').remove();
    dark.querySelector('.browser').classList.add('is-wire');
    stage.insertBefore(dark, light);
    wires = ['.browser__bar', '.site__logo', '.site__links', '.site__kicker', '.site__h', '.site__p', '.site__btn', '.site__art', '.site__row']
      .map(s => dark.querySelector(s));
    wires.forEach(w => w.setAttribute('data-w', ''));
    bits.textContent = Array.from({ length: 360 }, () => (Math.random() < .5 ? '0' : '1')).join('');
  }
  const hud = layer => layer && { st: layer.querySelector('[data-sell-state]'), pct: layer.querySelector('[data-sell-pct]') };
  const hudL = hud(light), hudD = hud(dark);

  let W = 0, H = 0, SH = 0, narrow = false;
  function layout() {
    const view = light.querySelector('.sell__view');
    W = view.clientWidth;
    H = view.clientHeight;
    SH = stage.clientHeight;
    narrow = W < 600;
    const ph = pay.offsetHeight || 190, pw = pay.offsetWidth || 264;
    let s, by;
    if (narrow) {
      s = Math.min((W - 4) / 560, (H - ph * .62 - 30) / 400, 1);
      by = 6 + 200 * s;
    } else {
      s = Math.min((W - 60) / 560, (H - 90) / 400, 1.2);
      by = H / 2 - 16;
    }
    s = Math.max(.4, s);
    sec.style.setProperty('--s', s.toFixed(4));
    sec.style.setProperty('--by', `${by.toFixed(1)}px`);
    const bw = 560 * s, bh = 400 * s;
    let x, y;
    if (narrow) {
      x = (W - pw) / 2;
      y = Math.min(by + bh / 2 - 34, H - ph - 30);
    } else {
      x = Math.min(W / 2 + bw / 2 - pw * .7, W - pw - 4);
      y = Math.min(by + bh / 2 - ph * .6, H - ph - 26);
    }
    pay.style.left = `${x.toFixed(1)}px`;
    pay.style.top = `${y.toFixed(1)}px`;
  }

  function draw(p) {
    // esqueleto se monta
    const wire = sm(0, .16, p);
    wires.forEach((w, i) => w.classList.toggle('is-in', wire * wires.length > i + .2));

    // varredura: sobe revelando o claro; no fim, desce devolvendo o escuro
    const rise = sm(.18, .38, p), fall = sm(.88, 1, p);
    const T = fall > 0 ? fall * 100 : (1 - rise) * 100;
    light.style.clipPath = `inset(${T.toFixed(2)}% 0 0 0)`;
    const moving = (rise > 0 && rise < 1) || (fall > 0 && fall < 1);
    line.style.opacity = moving ? '1' : '0';
    line.style.transform = `translateY(${(SH * T / 100).toFixed(1)}px)`;
    line.classList.toggle('is-bits', fall > 0);
    // o mundo real não tem linhas de monitor
    document.documentElement.style.setProperty('--scan', (fall > 0 ? fall : 1 - rise).toFixed(3));

    // pagamento
    const up = sm(.44, .54, p);
    pay.style.opacity = up.toFixed(3);
    pay.style.transform = `translateY(${((1 - up) * 46).toFixed(1)}px)`;
    const on = [p > .6, p > .7];
    payItems.forEach((li, i) => {
      li.classList.toggle('is-on', on[i]);
      const busy = !on[i] && up > .9 && (i === 0 || on[i - 1]);
      payStates[i].textContent = on[i] ? (li.dataset.payDone || 'Conectado') : busy ? 'Conferindo…' : 'Aguardando';
    });

    // painéis
    if (hudD) {
      hudD.st.textContent = rise > 0 ? 'RENDERIZANDO' : 'GERANDO PÁGINA';
      hudD.pct.textContent = Math.round(rise > 0 ? 100 : wire * 100) + '%';
    }
    let st, pct;
    if (p < .44) { st = 'PÁGINA PRONTA'; pct = 100; }
    else if (!on[1]) { st = 'CONECTANDO PAGAMENTO'; pct = Math.round(clamp((p - .44) / .26) * 100); }
    else { st = 'PÁGINA NO AR'; pct = 100; }
    hudL.st.textContent = st;
    hudL.pct.textContent = pct + '%';
  }

  let pT = 0, pN = 0, visible = false;
  function readProgress() {
    const r = sec.getBoundingClientRect();
    const span = r.height - innerHeight;
    pT = span > 0 ? clamp(-r.top / span) : 0;
  }
  function still() {
    layout();
    pay.style.opacity = '1';
    payItems.forEach((li, i) => { li.classList.add('is-on'); payStates[i].textContent = li.dataset.payDone || 'Conectado'; });
    hudL.st.textContent = 'PÁGINA NO AR';
    hudL.pct.textContent = '100%';
  }

  if (reduce) {
    still();
    // sem varredura: as linhas de monitor somem enquanto o tema claro ocupa o meio da tela
    new IntersectionObserver(es => {
      document.documentElement.style.setProperty('--scan', es[0].isIntersecting ? '0' : '1');
    }, { rootMargin: '-40% 0px -40% 0px' }).observe(sec);
  } else {
    layout();
    readProgress();
    pN = pT;
    draw(pN);
    addEventListener('scroll', readProgress, { passive: true });
    new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { rootMargin: '10% 0px' }).observe(sec);
    // no celular: para com a página pronta e o pagamento conectado, antes de o escuro voltar
    const S = CV.scene(stage, 4500, light.querySelector('.sell__copy'), .8);
    const loop = now => {
      if (visible && S.on) pT = S.p(now);
      if (visible && Math.abs(pT - pN) > .0003) {
        pN += (pT - pN) * CV.k;
        draw(pN);
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  CV.onResize(() => { if (reduce) still(); else { layout(); readProgress(); draw(pN); } });
  document.fonts.ready.then(() => { if (reduce) still(); else { layout(); draw(pN); } });
})();
