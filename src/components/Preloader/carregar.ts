import { SAFARI } from '../../hooks/aparelho';
import { criarSequencia, SEQUENCIA } from '../../hooks/sequencia';

export const HERO_SRC = '/media/hero.mp4';
/** no celular, no lugar do vídeo */
export const HERO_SEQ = criarSequencia('/media/hero-seq', 479);

// peso de cada parte no progresso total
const PESO_VIDEO = 0.8;
const PESO_FONTES = 0.1;
const PESO_IMAGENS = 0.1;

/** Baixa o vídeo do hero lendo o stream e devolve um objectURL dele; soma fontes e imagens acima da dobra.
 *  `aoProgresso` recebe 0–1. Em falha do fetch, devolve a URL normal e o navegador baixa sozinho.
 *  No Safari também: lá o vídeo em blob não abre.
 *  No celular o Hero não tem vídeo: espera a primeira metade da sequência (com movimento
 *  reduzido, só o último quadro). */
export async function carregar(
  aoProgresso: (p: number) => void,
  signal: AbortSignal,
  reduzido: boolean,
) {
  let video = 0;
  let fontes = 0;
  let imagens = 0;
  const avisar = () =>
    aoProgresso(video * PESO_VIDEO + fontes * PESO_FONTES + imagens * PESO_IMAGENS);

  const baixarVideo = async () => {
    if (SEQUENCIA) {
      const progresso = (p: number) => {
        video = p;
        avisar();
      };
      const { total, baixar } = HERO_SEQ;
      const metade = Math.ceil(total / 2);
      await (reduzido ? baixar(total - 1, total, progresso) : baixar(0, metade, progresso));
      if (!reduzido) void baixar(metade);
      return HERO_SRC;
    }
    if (SAFARI) {
      video = 1;
      avisar();
      return HERO_SRC;
    }
    try {
      const res = await fetch(HERO_SRC, { signal });
      if (!res.ok || !res.body) throw new Error(String(res.status));
      const total = Number(res.headers.get('Content-Length')) || 0;
      const leitor = res.body.getReader();
      const pedacos: Uint8Array[] = [];
      let recebido = 0;
      for (;;) {
        const { done, value } = await leitor.read();
        if (done) break;
        pedacos.push(value);
        recebido += value.length;
        // sem Content-Length: avança estimado, tendendo a 90% sem nunca chegar
        video = total ? recebido / total : 0.9 * (1 - Math.exp(-recebido / 8e6));
        avisar();
      }
      video = 1;
      avisar();
      return URL.createObjectURL(new Blob(pedacos, { type: 'video/mp4' }));
    } catch (e) {
      if (signal.aborted) throw e;
      video = 1;
      avisar();
      return HERO_SRC;
    }
  };

  // as do título do Hero são pedidas pelo nome: ready só espera as que o navegador já começou a baixar
  const titulo = ['800 72px "Big Shoulders"', 'italic 400 64px "DM Serif Display"'];
  const esperarFontes = Promise.allSettled([
    document.fonts.ready,
    ...titulo.map((f) => document.fonts.load(f)),
  ]).then(() => {
    fontes = 1;
    avisar();
  });

  const acima = [...document.images].filter(
    (img) => !img.complete && img.getBoundingClientRect().top < innerHeight,
  );
  let prontas = 0;
  if (!acima.length) imagens = 1;
  const esperarImagens = Promise.all(
    acima.map((img) =>
      img
        .decode()
        .catch(() => {})
        .then(() => {
          imagens = ++prontas / acima.length;
          avisar();
        }),
    ),
  );

  const [src] = await Promise.all([baixarVideo(), esperarFontes, esperarImagens]);
  return src;
}
