import { SAFARI } from './aparelho';

const FPS = 24;

/** Liga o currentTime do vídeo a `tempo.t`, que o GSAP anima com a rolagem.
 *  Chame dentro do useGSAP: passe `irPara` no onUpdate da timeline e rode `limpar` na saída.
 *  Um seek por vez: o que a rolagem pedir enquanto o vídeo busca um quadro espera o 'seeked', e só o
 *  pedido mais recente vale.
 *  O Safari do iPhone só baixa e desenha os quadros de um vídeo que já tocou: lá, cada fonte nova toca e
 *  pausa antes do primeiro seek. */
export function scrubVideo(v: HTMLVideoElement, inicio = 0) {
  const tempo = { t: inicio };
  let pedido = -1;
  let aplicado = -1;
  let limpo = false;
  let preparando = false;

  const aplicar = () => {
    if (preparando || v.seeking || pedido === aplicado) return;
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

  // quem anda o vídeo é a rolagem: tocando, só pode ser o preparo, que acaba aqui. Também no 'timeupdate',
  // porque às vezes o play() não avisa que começou
  const parar = () => {
    if (v.paused) return;
    v.pause();
    preparando = false;
    carregou();
  };
  const preparar = () => {
    removeEventListener('touchend', preparar);
    preparando = true; // um seek agora atrapalha o play()
    v.muted = true;
    v.play().then(parar, (e: unknown) => {
      preparando = false;
      carregou();
      // no modo de pouca energia o play() só vale dentro de um toque
      if (e instanceof DOMException && e.name === 'NotAllowedError' && !limpo)
        addEventListener('touchend', preparar, { once: true });
    });
  };

  v.addEventListener('loadedmetadata', carregou);
  v.addEventListener('seeked', aplicar);
  if (SAFARI) {
    v.addEventListener('loadstart', preparar);
    v.addEventListener('timeupdate', parar);
    if (v.currentSrc) preparar(); // a fonte chegou antes
  }
  irPara();
  return {
    tempo,
    irPara,
    limpar: () => {
      limpo = true;
      removeEventListener('touchend', preparar);
      v.removeEventListener('loadstart', preparar);
      v.removeEventListener('timeupdate', parar);
      v.removeEventListener('loadedmetadata', carregou);
      v.removeEventListener('seeked', aplicar);
    },
  };
}
