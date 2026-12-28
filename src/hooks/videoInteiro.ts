import { useEffect, useState, type RefObject } from 'react';
import { SAFARI } from './aparelho';
import { usePerto } from './perto';

/** Baixa o vídeo inteiro quando a seção chega a 2,5 telas de distância e devolve a URL do blob: com ele
 *  na memória, o seek da rolagem não espera a rede. Até lá, undefined; se o download falhar, a URL normal.
 *  No Safari, sempre a URL normal: lá o vídeo em blob não abre.
 *  No celular, longe da seção o vídeo é solto (usePerto) e volta a undefined. */
export function useVideoInteiro(secao: RefObject<HTMLElement>, url: string, ativo: boolean) {
  const [src, setSrc] = useState<string>();
  const perto = usePerto(secao, 2.5);

  useEffect(() => {
    if (!ativo || !perto) return;
    const ctrl = new AbortController();
    let blobUrl: string | undefined;
    const baixar = async () => {
      try {
        const res = await fetch(url, { signal: ctrl.signal });
        if (!res.ok) throw new Error(String(res.status));
        const blob = await res.blob();
        if (ctrl.signal.aborted) return;
        blobUrl = URL.createObjectURL(blob);
        setSrc(blobUrl);
      } catch {
        if (!ctrl.signal.aborted) setSrc(url);
      }
    };
    if (SAFARI) setSrc(url);
    else void baixar();
    return () => {
      ctrl.abort();
      if (blobUrl) URL.revokeObjectURL(blobUrl);
      setSrc(undefined);
    };
  }, [url, ativo, perto]);

  return src;
}
