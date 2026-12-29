import { gsap } from 'gsap';
import { CELULAR, SAFARI } from './aparelho';
import { emCalma } from './calma';

const DESLIZE = 0.2; // celular: quanto do caminho até a rolagem o vídeo anda por quadro de 60 Hz

/** Liga o currentTime do vídeo a `tempo.t`, que o GSAP anima com a rolagem.
 *  Chame dentro do useGSAP: passe `irPara` no onUpdate da timeline e rode `limpar` na saída.
 *  `fps` é o do arquivo: o pedido cai sempre num quadro inteiro.
 *  Um seek por vez: o que a rolagem pedir enquanto o vídeo busca um quadro espera o 'seeked', e só o
 *  pedido mais recente vale.
 *  No celular o vídeo desliza até o ponto da rolagem em vez de pular para ele, e cada quadro buscado tem ao
 *  menos um quadro de tela para aparecer. `aoDeslizar` recebe o tempo a cada passo.
 *  O Safari do iPhone só baixa e desenha os quadros de um vídeo que já tocou: lá, cada fonte nova toca e
 *  pausa antes do primeiro seek. */
export function scrubVideo(
  v: HTMLVideoElement,
  inicio = 0,
  aoDeslizar?: (t: number) => void,
  fps = 24,
) {
  const tempo = { t: inicio };
  let pedido = -1;
  let aplicado = -1;
  let limpo = false;
  let preparando = false;
  let atual = inicio;

  const aplicar = () => {
    if (preparando || v.seeking || pedido === aplicado) return;
    aplicado = pedido;
    v.currentTime = pedido;
  };
  const pedir = (t: number) => {
    if (!v.duration) return;
    pedido = Math.min(Math.round(t * fps) / fps, v.duration - 0.05);
    aplicar();
  };
  const deslizar = () => {
    if (emCalma()) return; // segue ligado e retoma depois
    atual += (tempo.t - atual) * (1 - (1 - DESLIZE) ** gsap.ticker.deltaRatio(60));
    if (Math.abs(tempo.t - atual) < 0.5 / fps) atual = tempo.t;
    aoDeslizar?.(atual);
    pedir(atual);
    // chegou e não há seek esperando o anterior
    if (atual === tempo.t && (pedido === aplicado || !v.duration)) gsap.ticker.remove(deslizar);
  };
  const irPara = () => {
    if (CELULAR)
      gsap.ticker.add(deslizar); // já ligado, não duplica
    else pedir(tempo.t);
  };
  // vídeo recém-carregado começa do zero, mesmo que o quadro pedido não tenha mudado
  const carregou = () => {
    aplicado = -1;
    atual = tempo.t;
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
  if (!CELULAR) v.addEventListener('seeked', aplicar); // no celular, quem pede o próximo é o deslizar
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
      gsap.ticker.remove(deslizar);
      removeEventListener('touchend', preparar);
      v.removeEventListener('loadstart', preparar);
      v.removeEventListener('timeupdate', parar);
      v.removeEventListener('loadedmetadata', carregou);
      v.removeEventListener('seeked', aplicar);
    },
  };
}
