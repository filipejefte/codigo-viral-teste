/* 01 · Início. A primeira frase vira um projeto.
   Uma linha digitada em verde, a pergunta do Código Viral, a resposta, e o título do
   projeto muda para "Excel para processos seletivos". O olhar do personagem acompanha
   o cursor enquanto a frase é digitada. "Rever" toca de novo.
   O HTML já traz o estado final: sem JavaScript ou com movimento reduzido, o texto
   inteiro aparece parado. */
(function () {
  const term = document.querySelector('.term');
  if (!term) return;
  const CV = window.CV;
  const lines = [...term.querySelectorAll('[data-type]')];
  const rows = lines.map(l => l.closest('p'));
  const proj = term.querySelector('.term__proj');
  const titleEl = term.querySelector('[data-term-title]');
  const fileEl = term.querySelector('[data-term-file]');
  const replay = term.querySelector('[data-term-replay]');
  const mascot = document.querySelector('.mascot--hero');
  const look = mascot && mascot.querySelector('.mascot__look');

  // cada linha guarda o espaço do texto final (CSS: [data-full]) e ganha um miolo .tt
  const wrap = el => {
    const full = el.textContent;
    el.dataset.full = full;
    el.textContent = '';
    const tt = document.createElement('span');
    tt.className = 'tt';
    tt.textContent = full;
    el.appendChild(tt);
    return { full, tt };
  };
  const L = lines.map(wrap);
  const T = wrap(titleEl);
  const FILE = fileEl.textContent;
  const START_TITLE = 'Curso de Excel';
  const START_FILE = 'novo-projeto';

  proj.classList.add('is-new');
  if (CV.reduce) return;

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  let run = 0;

  // olhos: 5 unidades para o lado, 3,5 para baixo, na direção do ponto olhado
  function lookAt(el, atEnd = true) {
    if (!look) return;
    const m = mascot.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const ex = m.left + m.width * .5, ey = m.top + m.height * 104 / 210;
    const dx = (atEnd ? r.right : r.left + r.width / 2) - ex;
    const dy = r.top + r.height / 2 - ey;
    const d = Math.hypot(dx, dy) || 1;
    look.style.transform = `translate(${(dx / d * 5).toFixed(2)}px, ${(Math.max(-.4, dy / d) * 3.5).toFixed(2)}px)`;
  }

  async function type(i, cps, id) {
    const { full, tt } = L[i];
    rows[i].classList.remove('is-wait');
    tt.textContent = '';
    tt.classList.add('is-typing');
    await sleep(260);
    for (let k = 1; k <= full.length; k++) {
      if (id !== run) return false;
      tt.textContent = full.slice(0, k);
      lookAt(tt);
      const ch = full[k - 1];
      await sleep((1000 / cps) * (ch === ' ' ? 1.7 : .7 + Math.random() * .6));
    }
    tt.classList.remove('is-typing');
    return id === run;
  }

  // começo da cena: linhas vazias, título antigo. Já no carregamento, para a caixa
  // não aparecer pronta e depois se apagar quando a animação começa.
  function reset() {
    replay.hidden = true;
    rows.forEach(r => r.classList.add('is-wait'));
    L.forEach(l => { l.tt.textContent = ''; l.tt.classList.remove('is-typing', 'is-caret'); });
    proj.classList.remove('is-new');
    T.tt.textContent = START_TITLE;
    fileEl.textContent = START_FILE;
  }
  reset();

  async function play() {
    const id = ++run;
    reset();

    await sleep(450);
    if (!(await type(0, 20, id))) return;
    await sleep(550);
    if (!(await type(1, 44, id))) return;
    await sleep(650);
    if (!(await type(2, 17, id))) return;
    await sleep(450);
    if (id !== run) return;
    // a resposta muda o projeto
    lookAt(T.tt, false);
    CV.decode(T.tt, T.full, 520);
    CV.decode(fileEl, FILE, 520);
    proj.classList.add('is-new');
    L[2].tt.classList.add('is-caret');
    await sleep(900);
    if (id !== run) return;
    replay.hidden = false;
  }

  replay.addEventListener('click', play);

  let started = false;
  const io = new IntersectionObserver(es => {
    if (started || !es[0].isIntersecting) return;
    started = true;
    io.disconnect();
    document.fonts.ready.then(play);
  }, { threshold: .5 });
  io.observe(term);
})();
