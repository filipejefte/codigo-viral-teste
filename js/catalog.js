/* 03 · O que você quer vender? Quatro opções tocáveis.
   Trocar de opção troca a ideia, a entrega e o próximo passo. Os painéis ocupam o mesmo
   lugar e a caixa tem a altura do maior: trocar não mexe na posição de leitura.
   Teclado: setas, Home e End entre as opções. Sem JavaScript, os quatro aparecem em lista. */
(function () {
  const tabs = [...document.querySelectorAll('.cat__tab')];
  if (!tabs.length) return;
  const panels = tabs.map(t => document.getElementById(t.getAttribute('aria-controls')));

  function select(i, focus) {
    tabs.forEach((t, k) => {
      const on = k === i;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      panels[k].classList.toggle('is-on', on);
    });
    if (focus) tabs[i].focus();
  }

  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(i, false));
    t.addEventListener('keydown', e => {
      const n = tabs.length;
      let j = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % n;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i - 1 + n) % n;
      else if (e.key === 'Home') j = 0;
      else if (e.key === 'End') j = n - 1;
      if (j === null) return;
      e.preventDefault();
      select(j, true);
    });
  });
})();
