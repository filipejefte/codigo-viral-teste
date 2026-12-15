/* 08 · Dúvidas. Uma pergunta aberta por vez (atributo name dos <details>).
   Cada pergunta aberta pela primeira vez conta como "resolvida": o contador
   decodifica o número novo e a barra avança. */
(function () {
  const sec = document.querySelector('.faq');
  if (!sec) return;
  const items = [...sec.querySelectorAll('.qa')];
  const count = sec.querySelector('[data-faq-count]');
  const bar = sec.querySelector('.faq__bar');
  const seen = new Set();
  const total = items.length;
  count.textContent = `0/${total}`;

  items.forEach((d, i) => {
    d.addEventListener('toggle', () => {
      if (!d.open) return;
      // navegadores sem o atributo name: fecha as outras à mão
      items.forEach(o => { if (o !== d && o.open && !('name' in HTMLDetailsElement.prototype)) o.open = false; });
      if (seen.has(i)) return;
      seen.add(i);
      const text = `${seen.size}/${total}`;
      if (window.CV && CV.decode) CV.decode(count, text, 360); else count.textContent = text;
      bar.style.setProperty('--done', (seen.size / total).toFixed(3));
    });
  });
})();
