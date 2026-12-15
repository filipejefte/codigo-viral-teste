/* Menu do cabeçalho: lista os capítulos como diretórios.
   Abre e fecha pelo botão, fecha com Esc ou ao escolher um capítulo,
   prende o foco enquanto aberto e marca o capítulo atual. */
(function () {
  const btn = document.querySelector('.menu');
  const panel = document.getElementById('navmenu');
  if (!btn || !panel) return;
  const label = btn.querySelector('[data-menu-label]');
  const links = [...panel.querySelectorAll('a')];
  const items = [...panel.querySelectorAll('.navmenu__list li')];
  items.forEach((li, i) => li.style.setProperty('--i', i));
  const chapNum = document.querySelector('[data-chap-num]');
  let open = false;

  function set(state, focusBack) {
    open = state;
    btn.setAttribute('aria-expanded', String(state));
    btn.setAttribute('aria-label', state ? 'Fechar menu' : 'Abrir menu');
    label.textContent = state ? 'FECHAR' : 'MENU';
    document.documentElement.style.overflow = state ? 'hidden' : '';
    if (state) {
      const cur = chapNum ? chapNum.textContent.trim() : '';
      links.forEach(a => {
        const n = a.querySelector('.navmenu__num');
        if (n && n.textContent === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
      panel.hidden = false;
      requestAnimationFrame(() => panel.classList.add('is-open'));
      links[0].focus({ preventScroll: true });
    } else {
      panel.classList.remove('is-open');
      panel.hidden = true;
      if (focusBack) btn.focus({ preventScroll: true });
    }
  }

  btn.addEventListener('click', () => set(!open, true));
  // escolher um capítulo fecha o menu antes do salto
  links.forEach(a => a.addEventListener('click', () => set(false, false)));

  document.addEventListener('keydown', e => {
    if (!open) return;
    if (e.key === 'Escape') { e.preventDefault(); set(false, true); return; }
    if (e.key !== 'Tab') return;
    // foco preso entre o botão do menu e os links do painel
    const ring = [btn, ...links];
    const i = ring.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); ring[ring.length - 1].focus(); }
    else if (!e.shiftKey && i === ring.length - 1) { e.preventDefault(); ring[0].focus(); }
  });
})();
