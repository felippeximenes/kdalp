import { useEffect, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { Fumaca } from './components/Fumaca/Fumaca';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { Retorno } from './components/Retorno';
import { Mapa } from './components/Mapa/Mapa';
import { AsQuatro } from './components/AsQuatro';
import { Vozes } from './components/Vozes';
import { LinhaDoTempo } from './components/LinhaDoTempo';
import { OEp } from './components/OEp';
import { AlemDoClipe } from './components/AlemDoClipe/AlemDoClipe';
import { Fas } from './components/Fas/Fas';
import { Coracao } from './components/Coracao';
import { AssistaClipe } from './components/AssistaClipe';
import { Rodape } from './components/Rodape';
import { Mostruario } from './components/Mostruario/Mostruario';
import { Trilho } from './components/Trilho/Trilho';
import { Preloader } from './components/Preloader/Preloader';
import { CELULAR, SAFARI } from './hooks/aparelho';
import { useLenis } from './hooks/useLenis';
import { useMedia, useReducedMotion } from './hooks/useReducedMotion';
import { useLanguage } from './i18n/LanguageContext';

export function App() {
  const reduzido = useReducedMotion();
  const largo = useMedia('(min-width: 900px)');
  const { idioma } = useLanguage();
  const [heroSrc, setHeroSrc] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  // no celular, a rolagem é a do sistema
  const lenis = useLenis(!reduzido && !carregando && !CELULAR);

  // loader saiu: a rolagem destrava, recalcula os gatilhos medidos com a página travada
  useEffect(() => {
    if (!carregando) ScrollTrigger.refresh();
  }, [carregando]);

  // entrada das seções: títulos e imagens de tela cheia se revelam de baixo para cima por máscara.
  // A máscara final passa da caixa (o glow dos títulos não é cortado) e sai ao terminar.
  useGSAP(
    () => {
      if (reduzido) return;
      const revelar = (el: HTMLElement, como: gsap.TweenVars) =>
        gsap.fromTo(
          el,
          { clipPath: 'inset(100% -10% -20% -10%)', y: 40 },
          {
            clipPath: 'inset(-20% -10% -20% -10%)',
            y: 0,
            ease: 'power3.out',
            clearProps: 'clipPath,transform',
            ...como,
          },
        );
      const alvos = gsap.utils.toArray<HTMLElement>('.cabecalho, [data-revelar]');
      if (!CELULAR) {
        alvos.forEach((el) =>
          revelar(el, { duration: 1.1, scrollTrigger: { trigger: el, start: 'top 85%' } }),
        );
        return;
      }
      // No celular, começa assim que entra por baixo e é curta. Se a rolagem já passou, vai direto ao fim.
      // IntersectionObserver, e não ScrollTrigger: olha onde o título está agora, e não uma posição medida
      // antes, que muda quando a altura de alguma seção muda
      const entradas = new Map<Element, gsap.core.Tween>(
        alvos.map((el) => [el, revelar(el, { duration: 0.4, paused: true })]),
      );
      const observar = (margem: string, chegou: (tween: gsap.core.Tween) => void) => {
        const io = new IntersectionObserver(
          (es) =>
            es.forEach(({ target, isIntersecting, boundingClientRect }) => {
              if (!isIntersecting && boundingClientRect.top > 0) return; // ainda embaixo
              io.unobserve(target);
              const tween = entradas.get(target);
              if (tween) chegou(tween);
            }),
          { rootMargin: `0px 0px ${margem} 0px` },
        );
        alvos.forEach((el) => io.observe(el));
        return io;
      };
      const ios = [
        observar('40px', (tween) => tween.play()), // os 40px que ele ainda vai subir
        observar('-40%', (tween) => tween.progress(1)),
      ];
      return () => ios.forEach((io) => io.disconnect());
    },
    { dependencies: [reduzido], revertOnUpdate: true },
  );

  // textos mudam de altura ao trocar de idioma: recalcula os gatilhos
  useEffect(() => {
    ScrollTrigger.refresh();
  }, [idioma]);

  return (
    <>
      {/* sai pouco antes de a tela de carregamento começar a sair */}
      {!heroSrc && !reduzido && !SAFARI && <Mostruario />}
      {carregando && (
        <Preloader
          reduzido={reduzido}
          aoCarregar={setHeroSrc}
          aoSair={() => setCarregando(false)}
        />
      )}
      <Fumaca reduzido={reduzido} ligar={heroSrc !== null} />
      <Header estreito={!largo} reduzido={reduzido} />
      {largo && <Trilho reduzido={reduzido} ligar={heroSrc !== null} lenis={lenis} />}
      <main>
        <Hero reduzido={reduzido} src={heroSrc} lenis={lenis} carregando={carregando} />
        <Retorno reduzido={reduzido} />
        <Mapa reduzido={reduzido} ligar={heroSrc !== null} />
        <AsQuatro reduzido={reduzido} />
        <Vozes />
        <LinhaDoTempo reduzido={reduzido} />
        <OEp reduzido={reduzido} />
        <AlemDoClipe reduzido={reduzido} />
        <Fas reduzido={reduzido} />
        <Coracao reduzido={reduzido} />
        <AssistaClipe reduzido={reduzido} />
      </main>
      <Rodape />
    </>
  );
}
