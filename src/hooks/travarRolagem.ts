import type Lenis from 'lenis';

const TECLAS = ['PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End', ' '];
const MAXIMO = 5000; // ms: solta mesmo que ninguém peça (aba em segundo plano, erro na animação)

/** Prende a página em `posicao` até chamar a função devolvida (pode ser chamada mais de uma vez).
 *  Parado, o Lenis já cancela a roda e o toque. */
export function travarRolagem(lenis: Lenis, posicao: () => number) {
  const html = document.documentElement;
  const ctrl = new AbortController();
  const { signal } = ctrl;

  // o que passou do ponto, por embalo ou gesto em andamento, volta antes de o quadro ser desenhado
  const fixar = () => {
    if (Math.abs(scrollY - posicao()) > 1) scrollTo({ top: posicao(), behavior: 'instant' });
  };
  const soltar = () => {
    if (signal.aborted) return;
    ctrl.abort();
    clearTimeout(limite);
    html.style.overflow = '';
    html.style.scrollbarGutter = '';
    lenis.start(); // retoma da posição atual, sem o embalo de antes
  };
  const limite = setTimeout(soltar, MAXIMO);

  // guarda o lugar da barra de rolagem: sem ela, a página alargaria
  if (innerWidth > html.clientWidth) html.style.scrollbarGutter = 'stable';
  html.style.overflow = 'hidden';
  lenis.stop();
  fixar();

  addEventListener('scroll', fixar, { signal });
  addEventListener(
    'keydown',
    (e) => {
      // espaço num botão é clique
      if (e.key === ' ' && e.target instanceof Element && e.target.closest('button, a')) return;
      if (TECLAS.includes(e.key)) e.preventDefault();
    },
    { signal },
  );
  // foco ou âncora que leva a outro ponto da página: solta na hora
  addEventListener(
    'focusin',
    (e) => e.target instanceof Element && e.target.closest('main, footer') && soltar(),
    { signal },
  );
  addEventListener('hashchange', soltar, { signal });
  return soltar;
}
