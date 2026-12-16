/* Seções interativas acrescentadas pelo briefing (pontos 11 a 21).
   Tudo funciona sem JavaScript no estado inicial; aqui só entram as trocas. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // botões do tipo "escolha um" (role=radio): marca um, desmarca os outros
  function radio(btns, onPick) {
    btns.forEach((b, i) => b.addEventListener('click', () => {
      btns.forEach(o => o.setAttribute('aria-checked', String(o === b)));
      onPick(b, i);
    }));
  }

  // 17 · catálogo: abas acessíveis (setas trocam de aba)
  $$('[data-tabs]').forEach(root => {
    const tabs = $$('[role=tab]', root);
    const show = t => {
      tabs.forEach(o => {
        const on = o === t;
        o.setAttribute('aria-selected', String(on));
        o.tabIndex = on ? 0 : -1;
        document.getElementById(o.getAttribute('aria-controls')).hidden = !on;
      });
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => show(t));
      t.addEventListener('keydown', e => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        const n = tabs[(i + d + tabs.length) % tabs.length];
        show(n); n.focus();
      });
    });
  });

  // 13 · versões
  $$('[data-choice]').forEach(root => {
    const out = $('[data-choice-out]', root);
    radio($$('.vers__opt', root), b => { out.textContent = b.dataset.pick; });
  });

  // 14 · gabarito do exercício
  $$('[data-sky-btn]').forEach(btn => {
    const fig = btn.closest('.pilot__task');
    btn.addEventListener('click', () => {
      const on = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', String(on));
      btn.textContent = on ? 'Esconder gabarito' : 'Mostrar gabarito';
      $('[data-sky]', fig).classList.toggle('is-solved', on);
      $('[data-sky-ans]', fig).hidden = !on;
    });
  });

  // 14 · narração sem rosto × aula gravada
  $$('[data-mode]').forEach(root => {
    const views = $$('[data-mode-view]', root);
    radio($$('[data-mode-btn]', root), b => {
      views.forEach(v => { v.hidden = v.dataset.modeView !== b.dataset.modeBtn; });
    });
  });

  // 18 · prévia editável
  $$('[data-edit]').forEach(root => {
    const view = $('[data-edit-view]', root);
    const title = $('[data-edit-title]', root);
    const log = $('[data-edit-log]', root);
    const titles = ['Aprenda a ler o céu.', 'Sua primeira noite de estrelas.', 'O céu, sem telescópio.'];
    let t = 0, c = 0, a = 0;
    const acts = {
      cor() { c = (c + 1) % 3; view.dataset.theme = c; return 'cor trocada'; },
      titulo() { t = (t + 1) % titles.length; title.textContent = titles[t]; return 'título trocado'; },
      imagem() { a = (a + 1) % 2; view.dataset.art = a; return 'imagem trocada'; },
    };
    $$('[data-edit-btn]', root).forEach(b => b.addEventListener('click', () => {
      log.textContent = `${acts[b.dataset.editBtn]()} · ainda é prévia, nada foi publicado`;
      view.classList.remove('is-flash'); void view.offsetWidth; view.classList.add('is-flash');
    }));
  });

  // 19 · onde receber
  $$('.pub__pay').forEach(root => {
    const recs = $$('[data-payrec]', root);
    radio($$('[data-paytype]', root), b => {
      recs.forEach(r => { r.hidden = r.dataset.payrec !== b.dataset.paytype; });
    });
  });

  // 16 · partes do vídeo
  $$('[data-vid]').forEach(list => {
    const box = list.closest('.vid__one');
    const cap = $('[data-vid-cap]', box);
    const bar = $('[data-vid-bar]', box);
    const btns = $$('button', list);
    btns.forEach((b, i) => b.addEventListener('click', () => {
      btns.forEach(o => o.setAttribute('aria-pressed', String(o === b)));
      cap.textContent = b.dataset.cap;
      bar.style.transform = `scaleX(${[.14, .7, 1][i]})`;
    }));
  });

  // 20 · calendário
  $$('[data-cal]').forEach(cal => {
    const sum = cal.parentElement.querySelector('[data-cal-n]');
    const count = () => { sum.textContent = $$('button[aria-pressed=true]', cal).length; };
    $$('button', cal).forEach(b => b.addEventListener('click', () => {
      b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
      count();
    }));
  });

  // 21 · controle
  $$('[data-ctrl]').forEach(root => {
    const log = $('[data-ctrl-log]', root);
    const pause = $('[data-ctrl-btn=pausar]', root);
    const msg = {
      lote: 'lote de 6 vídeos em produção · chegam para revisão',
      revisar: '6 vídeos aguardando sua revisão',
      agendar: 'agendamento pede sua autorização antes de ir ao ar',
    };
    $$('[data-ctrl-btn]', root).forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.ctrlBtn;
      if (k === 'pausar') {
        const on = pause.getAttribute('aria-pressed') !== 'true';
        pause.setAttribute('aria-pressed', String(on));
        pause.textContent = on ? 'Retomar' : 'Pausar';
        log.textContent = on ? 'publicações pausadas · nada sai até você retomar' : 'publicações retomadas';
        return;
      }
      log.textContent = msg[k];
    }));
  });
})();
