import { useEffect, type RefObject } from 'react';
import { SAFARI } from './aparelho';

/** um quadro desenhado e folga para a GPU: enquanto compila, ela descarta os quadros seguintes */
const quadro = () => new Promise((ok) => requestAnimationFrame(() => setTimeout(ok, 50)));

/** O Chrome usa um shader por faixa de raio do desfoque (até 0.33, 0.66, 1, 2.33, 3.66 e 4; acima disso ele
 *  reduz a imagem e repete as faixas). As cenas crescem até 6% junto, daí os valores abaixo do limite */
export const DESFOQUES = [0.3, 0.6, 0.8, 1.5, 3, 3.8, 6, 10, 14];

/** vídeo e poster pequenos, só para compilar os efeitos nas cópias */
export const AMOSTRA = '/media/amostra';

const tocar = (v: HTMLVideoElement) =>
  new Promise<void>((pronto) => {
    v.muted = true;
    v.onloadeddata = v.onerror = () => pronto();
    v.src = `${AMOSTRA}.mp4`;
    v.play().catch(() => pronto()); // bloqueado: o ensaio segue sem ele
  });

/** id do Mostruario: enquanto ele está na página, a tela de carregamento a cobre inteira (App) */
export const MOSTRUARIO = 'mostruario';
const coberta = () => !!document.getElementById(MOSTRUARIO);

/** O Chrome compila cada filtro, máscara e recorte na primeira vez que o desenha, e trava a tela enquanto
 *  isso. Aqui uma cópia da cena, com os efeitos ligados, é desenhada quase transparente por alguns
 *  quadros e some: quando a cena de verdade chega, está tudo compilado.
 *  Fora da tela não serve, porque o navegador não desenha o que não aparece.
 *  A transparência vai em cada camada, e não no conjunto: assim elas são compostas direto na tela, como
 *  na cena, e o que compila é o mesmo.
 *  `posar` liga os efeitos na cópia, uma vez por passo (0 a `passos` - 1).
 *  `opaco`: a cópia fica sem a transparência, por baixo da tela de carregamento, enquanto ela cobre a página.
 *  Os cantos arredondados em volta de vídeo só compilam assim.
 *  No Safari não roda: ele não tem essa trava, e no iPhone as cópias da página inteira estouram a memória
 *  durante o carregamento. */
export async function ensaiar(
  secao: HTMLElement,
  passos: number,
  posar: (achar: (classe?: string) => HTMLElement[], passo: number, copia: HTMLElement) => void,
  sinal: AbortSignal,
  opaco = false,
) {
  if (SAFARI) return;
  const palco = document.createElement('div');
  palco.setAttribute('aria-hidden', 'true');
  palco.style.cssText = 'position:fixed;inset:0;opacity:0;overflow:hidden;pointer-events:none';
  const copia = secao.cloneNode(true) as HTMLElement;
  copia.removeAttribute('data-cobre');
  copia.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
  copia.querySelectorAll('iframe').forEach((f) => f.remove()); // um post do Instagram a mais por cópia
  const videos = [...copia.querySelectorAll('video')];
  const [parado, ...resto] = videos.splice(opaco ? 2 : 0); // dois tocam, o terceiro fica no poster
  if (parado && opaco) parado.poster = `${AMOSTRA}.jpg`;
  else parado?.remove();
  resto.forEach((v) => v.remove());
  copia.style.cssText = 'position:absolute;inset:0;height:100%;margin:0;opacity:1;background:none';
  palco.append(copia);
  const achar = (classe?: string) =>
    classe ? [...copia.querySelectorAll<HTMLElement>(`.${classe}`)] : [];

  document.body.append(palco);
  try {
    // sem as imagens, o desenho delas ficaria de fora
    await Promise.allSettled([
      ...[...copia.querySelectorAll('img')].map((img) => img.decode()),
      ...videos.map(tocar),
    ]);
    for (let i = 0; i < passos && !sinal.aborted; i++) {
      posar(achar, i, copia);
      const embaixo = opaco && coberta();
      palco.style.zIndex = embaixo ? '999' : '9999';
      palco.style.opacity = '';
      if (!embaixo)
        for (const camada of copia.children) {
          // display: contents não tem caixa, e a transparência vai nos filhos
          const semCaixa = getComputedStyle(camada).display === 'contents';
          for (const el of semCaixa ? camada.children : [camada])
            (el as HTMLElement).style.opacity = '0.01';
        }
      await quadro();
    }
  } finally {
    videos.forEach((v) => {
      v.removeAttribute('src');
      v.load(); // solta os quadros decodificados
    });
    palco.remove();
  }
}

/** O ensaio das seções sem efeito próprio: a cópia sobe pela tela, cortada embaixo, inteira e cortada em
 *  cima, com o título ora à espera da entrada, ora no meio dela (App) */
export function useEnsaio(secao: RefObject<HTMLElement>, reduzido: boolean) {
  useEffect(() => {
    const el = secao.current;
    if (reduzido || !el) return;
    const ctrl = new AbortController();
    void ensaiar(
      el,
      2 * Math.ceil(el.offsetHeight / innerHeight) + 2,
      (_, i, copia) => {
        Object.assign(copia.style, {
          top: `${70 - 50 * i}%`,
          height: 'max-content',
          margin: '0 auto',
        });
        copia.parentElement
          ?.querySelectorAll<HTMLElement>('.cabecalho, [data-revelar]')
          .forEach((titulo) => {
            const meio = i % 2;
            titulo.style.clipPath = `inset(${meio ? 20 : 100}% -10% -20% -10%)`;
            titulo.style.transform = meio ? 'translate3d(0, 12.4px, 0)' : 'translate(0, 40px)';
          });
      },
      ctrl.signal,
      true,
    );
    return () => ctrl.abort();
  }, [secao, reduzido]);
}
