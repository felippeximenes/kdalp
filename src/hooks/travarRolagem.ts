import type Lenis from 'lenis';

const TECLAS = ['PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End', ' '];
const MAXIMO = 3000; // ms: solta mesmo que ninguém peça (aba em segundo plano, erro na animação)

/** Prende a página em `posicao` até chamar a função devolvida (pode ser chamada mais de uma vez).
 *  A barra de rolagem fica: escondê-la refaz o layout da página inteira. */
export function travarRolagem(lenis: Lenis | null, posicao: () => number) {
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
    lenis?.start(); // retoma da posição atual, sem o embalo de antes
  };
  const limite = setTimeout(soltar, MAXIMO);

  lenis?.stop();
  fixar();

  addEventListener('scroll', fixar, { signal });
  for (const gesto of ['wheel', 'touchmove'])
    addEventListener(gesto, (e) => e.cancelable && e.preventDefault(), { passive: false, signal });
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
