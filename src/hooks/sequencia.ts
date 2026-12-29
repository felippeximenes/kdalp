import { useEffect, type RefObject } from 'react';
import { gsap } from 'gsap';
import { emCalma } from './calma';
import { usePerto } from './perto';

/** No celular as cenas de vídeo com rolagem são sequências de imagens num canvas: o seek do Safari do iPhone é
 *  lento demais para acompanhar o dedo. Os quadros saem dos vídeos -mobile, a 24 fps:
 *  ffmpeg -i hero-mobile.mp4 -fps_mode passthrough -vf scale=in_color_matrix=bt709:out_color_matrix=bt601 -c:v libwebp -quality 70 -compression_level 6 hero-seq/%04d.webp
 *  Rasante e caixão vão a 60 fps, com quadros do rife-ncnn-vulkan (rife-v4.6; no Rasante, alguns refeitos com
 *  outros modelos dele porque o rosto derretia). Nos cortes secos, os do meio repetem o do plano novo.
 *  Eles saem do clipe 4K, em 720x1280, com unsharp=5:5:0.6 e -quality 78.
 *  O corte é vertical: tablet deitado fica com o vídeo */
export const SEQUENCIA =
  matchMedia('(max-width: 899px)').matches || /iPhone|iPod/.test(navigator.userAgent);

const DESLIZE = 0.2; // quanto do caminho até a rolagem anda por quadro de 60 Hz
const DOWNLOADS = 12; // ao mesmo tempo
// Decodificado, um quadro ocupa de 2 a 3,7 MB: só ficam os vizinhos do que está na tela
const ADIANTE = 8;
const ATRAS = 3;
const DECODIFICANDO = 4; // ao mesmo tempo

interface Opcoes {
  fps?: number;
  /** o primeiro quadro (a partir de 0) de cada plano novo: ele não se mistura com o anterior */
  cortes?: number[];
  /** o ?v dos arquivos. Ao trocar os quadros, mude (cache de 30 dias, _headers) */
  versao?: number;
}

/** `pasta`: 0001.webp a `total`.webp */
export function criarSequencia(
  pasta: string,
  total: number,
  { fps = 24, cortes = [], versao = 5 }: Opcoes = {},
) {
  const ultimo = total - 1;
  /** os arquivos já baixados, comprimidos */
  const arquivos: (Blob | undefined)[] = [];
  const pedidos: (Promise<void> | undefined)[] = [];
  /** os decodificados */
  const imagens = new Map<number, HTMLImageElement>();
  let acordar: (() => void) | undefined; // o canvas montado
  let longe = false;

  const baixarUm = (i: number) =>
    (pedidos[i] ??= fetch(`${pasta}/${String(i + 1).padStart(4, '0')}.webp?v=${versao}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        arquivos[i] = await res.blob();
        if (!longe) acordar?.();
      })
      .catch(() => {
        pedidos[i] = undefined; // sem ele, aparece o vizinho
      }));

  /** Do quadro `de` até antes do `ate`: primeiro um a cada 4, e depois os do meio */
  const baixar = async (de = 0, ate = total, aoProgresso?: (p: number) => void) => {
    longe = false;
    const todos = Array.from({ length: ate - de }, (_, k) => de + k);
    const fila = [0, 2, 1, 3].flatMap((resto) => todos.filter((i) => i % 4 === resto));
    let n = 0;
    const puxar = async () => {
      for (let i = fila.shift(); i !== undefined; i = fila.shift()) {
        await baixarUm(i);
        aoProgresso?.(++n / todos.length);
      }
    };
    await Promise.all(Array.from({ length: DOWNLOADS }, puxar));
  };

  /** longe da tela: ficam só os arquivos e o quadro já desenhado */
  const soltar = () => {
    longe = true;
    imagens.clear();
  };

  /** o quadro já baixado mais perto de `i`, ou -1 */
  const baixado = (i: number) => {
    for (let d = 0; d < total; d++) {
      if (arquivos[i - d]) return i - d;
      if (arquivos[i + d]) return i + d;
    }
    return -1;
  };

  /** Desenha no canvas o quadro de `tempo.t` (segundos do vídeo), que o GSAP anima com a rolagem. Entre dois
   *  quadros, mistura os dois: na rolagem lenta, a pose não anda aos saltos.
   *  Mesmo contrato do scrubVideo */
  const ligar = (canvas: HTMLCanvasElement, inicio = 0, aoDeslizar?: (t: number) => void) => {
    const cx = canvas.getContext('2d');
    const tempo = { t: inicio };
    let atual = inicio;
    let desenhado = -1; // com fração: 3,25 é o quadro 3 com 25% do 4 por cima
    let ultimoAlvo = 0;
    let passada = 1; // quadros por tela, com o sentido: rolando rápido, decodifica salteado
    let limpo = false;
    let parado = false;
    const emCurso = new Set<number>();

    const decodificar = (i: number) => {
      const arquivo = arquivos[i];
      if (!arquivo || imagens.has(i) || emCurso.has(i) || emCurso.size >= DECODIFICANDO) return;
      emCurso.add(i);
      // decode(), e não createImageBitmap(): no Safari, só ele decodifica sem travar a página
      const img = new Image();
      const url = URL.createObjectURL(arquivo);
      img.src = url;
      img
        .decode()
        .then(() => {
          if (!limpo && !longe) imagens.set(i, img);
        })
        .catch(() => {
          arquivos[i] = undefined; // corrompido: aparece o vizinho
        })
        .finally(() => {
          URL.revokeObjectURL(url);
          emCurso.delete(i);
          if (!longe) irPara();
        });
    };

    const passo = () => {
      if (parado) return gsap.ticker.remove(passo);
      if (emCalma()) return; // segue ligado e retoma depois
      atual += (tempo.t - atual) * (1 - (1 - DESLIZE) ** gsap.ticker.deltaRatio(60));
      if (Math.abs(tempo.t - atual) < 0.02 / fps) atual = tempo.t;
      aoDeslizar?.(atual);
      // a folga evita que 5,9999 vire o quadro 5
      const pos = Math.min(Math.max(atual * fps + 1e-3, 0), ultimo);
      const alvo = Math.floor(pos);
      const fracao = cortes.includes(alvo + 1) || pos - alvo < 0.01 ? 0 : pos - alvo;
      if (alvo !== ultimoAlvo) passada = alvo - ultimoAlvo;
      ultimoAlvo = alvo;

      const certo = baixado(alvo);
      if (certo < 0) return gsap.ticker.remove(passo); // nada baixou ainda: o próximo que chegar religa
      decodificar(certo);
      if (fracao) decodificar(alvo + 1);
      for (let k = 1; k <= ADIANTE; k++) decodificar(alvo + k * passada);

      const de = imagens.get(alvo);
      const ate = imagens.get(alvo + 1);
      if (cx && de && (ate || !fracao)) {
        if (desenhado !== alvo + fracao) {
          cx.drawImage(de, 0, 0, canvas.width, canvas.height);
          if (ate && fracao) {
            cx.globalAlpha = fracao;
            cx.drawImage(ate, 0, 0, canvas.width, canvas.height);
            cx.globalAlpha = 1;
          }
          desenhado = alvo + fracao;
        }
      } else {
        // falta um dos dois: o mais perto entre os prontos, se for melhor que o que está na tela
        const ponto = alvo + fracao;
        let melhor = desenhado;
        for (const i of imagens.keys())
          if (melhor < 0 || Math.abs(i - ponto) < Math.abs(melhor - ponto)) melhor = i;
        const img = imagens.get(melhor);
        if (img && melhor !== desenhado) {
          cx?.drawImage(img, 0, 0, canvas.width, canvas.height);
          desenhado = melhor;
        }
      }
      for (const i of imagens.keys()) {
        const d = (i - alvo) * Math.sign(passada);
        if (d < -ATRAS || d > ADIANTE * Math.abs(passada)) imagens.delete(i);
      }
      // parado: o que ainda falta baixar ou decodificar religa ao chegar
      if (atual === tempo.t) gsap.ticker.remove(passo);
    };
    const irPara = () => {
      if (limpo) return;
      longe = false;
      gsap.ticker.add(passo); // já ligado, não duplica
    };

    acordar = irPara;
    irPara();
    return {
      tempo,
      irPara,
      /** Para no quadro que está na tela, sem desenhar nem decodificar outros; solto, desliza até o da rolagem */
      segurar: (sim: boolean) => {
        parado = sim;
        if (!sim) irPara();
      },
      limpar: () => {
        limpo = true;
        if (acordar === irPara) acordar = undefined;
        gsap.ticker.remove(passo);
        imagens.clear();
      },
    };
  };

  return { total, baixar, soltar, ligar };
}

/** Baixa a sequência quando a seção chega perto; longe dela, solta os quadros decodificados */
export function useSequencia(
  secao: RefObject<HTMLElement>,
  sequencia: ReturnType<typeof criarSequencia>,
  ativo: boolean,
) {
  const perto = usePerto(secao, 2);
  useEffect(() => {
    if (!ativo) return;
    if (perto) void sequencia.baixar();
    else sequencia.soltar();
  }, [sequencia, ativo, perto]);
}
