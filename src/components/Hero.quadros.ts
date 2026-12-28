import { gsap } from 'gsap';

/** No celular o Hero é uma sequência de imagens num canvas: o seek do Safari do iPhone é lento demais para o
 *  vídeo acompanhar o dedo. Os quadros saem de public/media/hero-mobile.mp4:
 *  ffmpeg -i hero-mobile.mp4 -vf fps=12 -c:v libwebp -quality 70 -compression_level 6 hero-seq/%04d.webp
 *  O corte é vertical: tablet deitado fica com o vídeo */
export const SEQUENCIA =
  matchMedia('(max-width: 899px)').matches || /iPhone|iPod/.test(navigator.userAgent);

const TOTAL = 240;
const FPS = 12;
const ULTIMO = TOTAL - 1;
const DESLIZE = 0.2; // quanto do caminho até a rolagem anda por quadro de 60 Hz
const DOWNLOADS = 6; // ao mesmo tempo
// Decodificado, cada quadro ocupa 2 MB (os 240, 500 MB): só ficam os vizinhos do que está na tela
const ADIANTE = 6;
const VIZINHOS = 9;
const DECODIFICANDO = 3; // ao mesmo tempo

/** os arquivos já baixados, comprimidos: 3,6 MB ao todo */
const arquivos: (Blob | undefined)[] = [];
const pedidos: (Promise<void> | undefined)[] = [];
const aoChegar = new Set<() => void>();

const baixar = (i: number) =>
  (pedidos[i] ??= fetch(`/media/hero-seq/${String(i + 1).padStart(4, '0')}.webp`)
    .then(async (res) => {
      if (!res.ok) throw new Error(String(res.status));
      arquivos[i] = await res.blob();
      aoChegar.forEach((avisar) => avisar());
    })
    .catch(() => {
      pedidos[i] = undefined; // sem ele, aparece o vizinho
    }));

async function baixarEmFila(quais: number[], aoBaixar?: () => void) {
  const fila = [...quais];
  const puxar = async () => {
    for (let i = fila.shift(); i !== undefined; i = fila.shift()) {
      await baixar(i);
      aoBaixar?.();
    }
  };
  await Promise.all(Array.from({ length: DOWNLOADS }, puxar));
}

/** Espera um quadro a cada 4, o bastante para a rolagem já andar, e segue baixando os outros por trás.
 *  Movimento reduzido: só o último */
export async function baixarQuadros(reduzido: boolean, aoProgresso?: (p: number) => void) {
  const todos = Array.from({ length: TOTAL }, (_, i) => i);
  const primeiros = reduzido ? [ULTIMO] : todos.filter((i) => i % 4 === 0 || i === ULTIMO);
  let n = 0;
  await baixarEmFila(primeiros, () => aoProgresso?.(++n / primeiros.length));
  if (!reduzido)
    void baixarEmFila([...todos.filter((i) => i % 4 === 2), ...todos.filter((i) => i % 2)]);
}

/** Desenha no canvas o quadro de `tempo.t` (segundos do vídeo), que o GSAP anima com a rolagem.
 *  Mesmo contrato do scrubVideo */
export function criarSequencia(canvas: HTMLCanvasElement, inicio = 0) {
  const cx = canvas.getContext('2d', { alpha: false });
  const tempo = { t: inicio };
  let atual = inicio;
  let desenhado = -1;
  let ultimoAlvo = 0;
  let sentido = 1;
  let decodificando = 0;
  let limpo = false;
  const imagens = new Map<number, ImageBitmap>();
  const emCurso = new Set<number>();

  const quadroDe = (t: number) => Math.min(Math.max(Math.round(t * FPS), 0), ULTIMO);
  /** o quadro já baixado mais perto de `i`, ou -1 */
  const baixado = (i: number) => {
    for (let d = 0; d < TOTAL; d++) {
      if (arquivos[i - d]) return i - d;
      if (arquivos[i + d]) return i + d;
    }
    return -1;
  };

  const decodificar = (i: number) => {
    const arquivo = arquivos[i];
    if (!arquivo || imagens.has(i) || emCurso.has(i) || decodificando >= DECODIFICANDO) return;
    decodificando++;
    emCurso.add(i);
    createImageBitmap(arquivo)
      .then((img) => {
        if (limpo) img.close();
        else imagens.set(i, img);
      })
      .catch(() => {
        arquivos[i] = undefined; // corrompido: aparece o vizinho
      })
      .finally(() => {
        decodificando--;
        emCurso.delete(i);
        irPara();
      });
  };

  const passo = () => {
    atual += (tempo.t - atual) * (1 - (1 - DESLIZE) ** gsap.ticker.deltaRatio(60));
    if (Math.abs(tempo.t - atual) < 0.5 / FPS) atual = tempo.t;
    const alvo = quadroDe(atual);
    if (alvo !== ultimoAlvo) sentido = Math.sign(alvo - ultimoAlvo);
    ultimoAlvo = alvo;

    const certo = baixado(alvo);
    if (certo < 0) return gsap.ticker.remove(passo); // nada baixou ainda: o próximo que chegar religa
    decodificar(certo);
    for (let k = 1; k <= ADIANTE; k++) decodificar(alvo + k * sentido);

    // o mais perto entre os prontos, se for melhor que o que está na tela
    let melhor = desenhado;
    for (const i of imagens.keys())
      if (melhor < 0 || Math.abs(i - alvo) < Math.abs(melhor - alvo)) melhor = i;
    const img = imagens.get(melhor);
    if (img && melhor !== desenhado) {
      cx?.drawImage(img, 0, 0, canvas.width, canvas.height);
      desenhado = melhor;
    }
    for (const [i, velha] of imagens)
      if (Math.abs(i - alvo) > VIZINHOS) {
        velha.close();
        imagens.delete(i);
      }
    const falta = Math.abs(desenhado - alvo) > Math.abs(certo - alvo);
    if (atual === tempo.t && desenhado >= 0 && !falta) gsap.ticker.remove(passo);
  };
  const irPara = () => {
    if (!limpo) gsap.ticker.add(passo); // já ligado, não duplica
  };
  /** longe da tela: fica só o quadro já desenhado */
  const soltar = () => {
    imagens.forEach((img) => img.close());
    imagens.clear();
  };

  aoChegar.add(irPara);
  irPara();
  return {
    tempo,
    irPara,
    soltar,
    limpar: () => {
      limpo = true;
      aoChegar.delete(irPara);
      gsap.ticker.remove(passo);
      soltar();
    },
  };
}
