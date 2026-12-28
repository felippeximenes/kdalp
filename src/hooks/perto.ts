import { useEffect, useState, type RefObject } from 'react';
import { CELULAR } from './aparelho';

/** Se o elemento está a até `telas` telas de distância. No computador, uma vez perto, fica perto: nada é
 *  desmontado. No celular a memória é pouca: no máximo 2 telas, e volta a falso meia tela depois disso */
export function usePerto(alvo: RefObject<Element>, telas: number) {
  const [perto, setPerto] = useState(false);

  useEffect(() => {
    const el = alvo.current;
    if (!el) return;
    const entra = CELULAR ? Math.min(telas, 2) : telas;
    const chegar = new IntersectionObserver(
      (es) => {
        if (!es.at(-1)?.isIntersecting) return;
        setPerto(true);
        if (!CELULAR) chegar.disconnect();
      },
      { rootMargin: `${entra * 100}% 0px` },
    );
    const afastar = new IntersectionObserver(
      (es) => {
        if (!es.at(-1)?.isIntersecting) setPerto(false);
      },
      { rootMargin: `${entra * 100 + 50}% 0px` },
    );
    chegar.observe(el);
    if (CELULAR) afastar.observe(el);
    return () => {
      chegar.disconnect();
      afastar.disconnect();
    };
  }, [alvo, telas]);

  return perto;
}

/** Tirar o src não basta: o navegador só solta o arquivo e os quadros decodificados com um load() */
export function useSoltarVideo(video: RefObject<HTMLVideoElement>, src: string | null | undefined) {
  useEffect(() => {
    const v = video.current;
    if (src || !v || v.networkState === HTMLMediaElement.NETWORK_EMPTY) return;
    v.pause();
    v.load();
  }, [video, src]);
}
