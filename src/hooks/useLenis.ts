import { useEffect, useRef } from 'react';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/** Scroll suave ligado ao ScrollTrigger. Desligado quando `ativo` é falso (movimento reduzido).
 *  Devolve a instância, ou null enquanto desligado. */
export function useLenis(ativo: boolean) {
  const instancia = useRef<Lenis | null>(null);
  useEffect(() => {
    if (!ativo) return;
    const lenis = new Lenis();
    instancia.current = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33);
      lenis.destroy();
      instancia.current = null;
    };
  }, [ativo]);
  return instancia;
}
