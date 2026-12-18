/** Liga o currentTime do vídeo a `tempo.t`, que o GSAP anima com a rolagem.
 *  Chame dentro do useGSAP: passe `irPara` no onUpdate da timeline e rode `limpar` na saída.
 *  Funciona bem com vídeos all-intra (todo quadro é keyframe), em que o seek é instantâneo. */
export function scrubVideo(v: HTMLVideoElement, inicio = 0) {
  const tempo = { t: inicio };
  const irPara = () => {
    if (v.duration) v.currentTime = Math.min(tempo.t, v.duration - 0.05);
  };
  v.addEventListener('loadedmetadata', irPara);
  irPara();
  return { tempo, irPara, limpar: () => v.removeEventListener('loadedmetadata', irPara) };
}
