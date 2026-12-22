/** um quadro desenhado e folga para a GPU: enquanto compila, ela descarta os quadros seguintes */
const quadro = () => new Promise((ok) => requestAnimationFrame(() => setTimeout(ok, 50)));

/** O Chrome usa um shader por faixa de raio do desfoque: a escada passa por todas, até o maior do site */
export const DESFOQUES = [0.3, 0.6, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 8, 10, 12, 14];

/** O Chrome compila cada filtro, máscara e recorte na primeira vez que o desenha, e trava a tela enquanto
 *  isso. Aqui uma cópia da cena, com os efeitos ligados, é desenhada quase transparente por alguns
 *  quadros e some: quando a cena de verdade chega, está tudo compilado.
 *  Fora da tela não serve, porque o navegador não desenha o que não aparece.
 *  A transparência vai em cada camada, e não no conjunto: assim elas são compostas direto na tela, como
 *  na cena, e o que compila é o mesmo.
 *  `posar` liga os efeitos na cópia, uma vez por passo (0 a `passos` - 1). */
export async function ensaiar(
  secao: HTMLElement,
  passos: number,
  posar: (achar: (classe?: string) => HTMLElement[], passo: number) => void,
  sinal: AbortSignal,
) {
  const palco = document.createElement('div');
  palco.setAttribute('aria-hidden', 'true');
  palco.style.cssText = 'position:fixed;inset:0;z-index:9999;overflow:hidden;pointer-events:none';
  const copia = secao.cloneNode(true) as HTMLElement;
  copia.removeAttribute('data-cobre');
  copia.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
  copia.querySelectorAll('video').forEach((v) => v.remove());
  copia.style.cssText = 'position:absolute;inset:0;height:100%;margin:0;opacity:1;background:none';
  palco.append(copia);
  const achar = (classe?: string) =>
    classe ? [...copia.querySelectorAll<HTMLElement>(`.${classe}`)] : [];

  document.body.append(palco);
  try {
    // sem as imagens, o desenho delas ficaria de fora
    await Promise.allSettled([...copia.querySelectorAll('img')].map((img) => img.decode()));
    for (let i = 0; i < passos && !sinal.aborted; i++) {
      posar(achar, i);
      for (const camada of copia.children) (camada as HTMLElement).style.opacity = '0.01';
      await quadro();
    }
  } finally {
    palco.remove();
  }
}
