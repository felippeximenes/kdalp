import { useEffect, useRef, useState } from 'react';

interface Props {
  /** caminho sem extensão: espera <base>.mp4 e, sem `poster`, <base>.jpg */
  base: string;
  poster?: string;
  reduzido: boolean;
  /** falso = parado no poster, sem baixar o vídeo */
  ativo?: boolean;
  className?: string;
  /** sem rótulo, o vídeo é decorativo */
  rotulo?: string;
}

/** loop mudo: baixa perto da tela e só toca enquanto aparece; com movimento reduzido fica no poster */
export function VideoLoop({
  base,
  poster = `${base}.jpg`,
  reduzido,
  ativo = true,
  className,
  rotulo,
}: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const [perto, setPerto] = useState(false);
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const aproximar = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return;
        setPerto(true);
        aproximar.disconnect();
      },
      { rootMargin: '100% 0px' },
    );
    const mostrar = new IntersectionObserver(([e]) => setVisivel(e?.isIntersecting ?? false));
    aproximar.observe(v);
    mostrar.observe(v);
    return () => {
      aproximar.disconnect();
      mostrar.disconnect();
    };
  }, []);

  const tocar = perto && visivel && ativo && !reduzido;
  useEffect(() => {
    const v = ref.current;
    if (!v || !tocar) return;
    v.muted = true; // o React não reflete o atributo, e sem ele o navegador bloqueia o play
    v.play().catch(() => {}); // bloqueado ou interrompido: fica o poster
    return () => v.pause();
  }, [tocar]);

  // sem src, o load() descarta o quadro em que parou e volta ao poster
  useEffect(() => {
    if (!ativo) ref.current?.load();
  }, [ativo]);

  return (
    <video
      ref={ref}
      className={className}
      src={perto && ativo && !reduzido ? `${base}.mp4` : undefined}
      poster={perto ? poster : undefined}
      muted
      loop
      playsInline
      preload={perto ? 'auto' : 'none'}
      {...(rotulo ? { role: 'img', 'aria-label': rotulo } : { 'aria-hidden': true })}
    />
  );
}
