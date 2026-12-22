/** Chama `medir` só quando a largura ou a altura do elemento muda de fato, uma vez por quadro: trocar o
 *  tamanho de um canvas recria os buffers dele na GPU. Devolve a função que para de observar */
export function aoRedimensionar(el: HTMLElement, medir: (w: number, h: number) => void) {
  let { clientWidth: w, clientHeight: h } = el;
  let raf = 0;
  const ro = new ResizeObserver(() => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      if (el.clientWidth === w && el.clientHeight === h) return;
      ({ clientWidth: w, clientHeight: h } = el); // já vêm arredondados
      medir(w, h);
    });
  });
  ro.observe(el);
  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
  };
}
