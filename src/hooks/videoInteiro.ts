import { useEffect, useState, type RefObject } from 'react';
import { SAFARI } from './aparelho';

/** Baixa o vídeo inteiro quando a seção chega a 2,5 telas de distância e devolve a URL do blob: com ele
 *  na memória, o seek da rolagem não espera a rede. Até lá, undefined; se o download falhar, a URL normal.
 *  No Safari, sempre a URL normal: lá o vídeo em blob não abre. */
export function useVideoInteiro(secao: RefObject<HTMLElement>, url: string, ativo: boolean) {
  const [src, setSrc] = useState<string>();

  useEffect(() => {
    if (!ativo || !secao.current) return;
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
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return;
        io.disconnect();
        if (SAFARI) setSrc(url);
        else void baixar();
      },
      { rootMargin: '250% 0px' },
    );
    io.observe(secao.current);
    return () => {
      io.disconnect();
      ctrl.abort();
      if (blobUrl) URL.revokeObjectURL(blobUrl);
      setSrc(undefined);
    };
  }, [secao, url, ativo]);

  return src;
}
