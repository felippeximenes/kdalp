const FPS = 24;

/** Liga o currentTime do vídeo a `tempo.t`, que o GSAP anima com a rolagem.
 *  Chame dentro do useGSAP: passe `irPara` no onUpdate da timeline e rode `limpar` na saída.
 *  Um seek por vez: o que a rolagem pedir enquanto o vídeo busca um quadro espera o 'seeked', e só o
 *  pedido mais recente vale. */
export function scrubVideo(v: HTMLVideoElement, inicio = 0) {
  const tempo = { t: inicio };
  let pedido = -1;
  let aplicado = -1;

  const aplicar = () => {
    if (v.seeking || pedido === aplicado) return;
    aplicado = pedido;
    v.currentTime = pedido;
  };
  const irPara = () => {
    if (!v.duration) return;
    pedido = Math.min(Math.round(tempo.t * FPS) / FPS, v.duration - 0.05);
    aplicar();
  };
  // vídeo recém-carregado começa do zero, mesmo que o quadro pedido não tenha mudado
  const carregou = () => {
    aplicado = -1;
    irPara();
  };

  v.addEventListener('loadedmetadata', carregou);
  v.addEventListener('seeked', aplicar);
  irPara();
  return {
    tempo,
    irPara,
    limpar: () => {
      v.removeEventListener('loadedmetadata', carregou);
      v.removeEventListener('seeked', aplicar);
    },
  };
}
