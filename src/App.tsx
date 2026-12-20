import { useEffect, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { Fumaca } from './components/Fumaca/Fumaca';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { Manifesto } from './components/Manifesto';
import { Mapa } from './components/Mapa/Mapa';
import { AsQuatro } from './components/AsQuatro';
import { Vozes } from './components/Vozes';
import { LinhaDoTempo } from './components/LinhaDoTempo';
import { OEp } from './components/OEp';
import { Fas } from './components/Fas/Fas';
import { Coracao } from './components/Coracao';
import { AssistaClipe } from './components/AssistaClipe';
import { Rodape } from './components/Rodape';
import { Respiro } from './components/Respiro';
import { Troca } from './components/Troca';
import { CaixaoKaisa } from './components/CaixaoKaisa/CaixaoKaisa';
import { Preloader } from './components/Preloader/Preloader';
import { useLenis } from './hooks/useLenis';
import { useReducedMotion } from './hooks/useReducedMotion';
import { useLanguage } from './i18n/LanguageContext';

export function App() {
  const reduzido = useReducedMotion();
  const { idioma } = useLanguage();
  const [heroSrc, setHeroSrc] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  useLenis(!reduzido && !carregando);

  // loader saiu: a rolagem destrava, recalcula os gatilhos medidos com a página travada
  useEffect(() => {
    if (!carregando) ScrollTrigger.refresh();
  }, [carregando]);

  // entrada das seções: títulos e imagens de tela cheia se revelam de baixo para cima por máscara.
  // A máscara final passa da caixa (o glow dos títulos não é cortado) e sai ao terminar.
  useGSAP(
    () => {
      if (reduzido) return;
      gsap.utils.toArray<HTMLElement>('.cabecalho, #manifesto h2, [data-revelar]').forEach((el) =>
        gsap.fromTo(
          el,
          { clipPath: 'inset(100% -10% -20% -10%)', y: 40 },
          {
            clipPath: 'inset(-20% -10% -20% -10%)',
            y: 0,
            duration: 1.1,
            ease: 'power3.out',
            clearProps: 'clipPath,transform',
            scrollTrigger: { trigger: el, start: 'top 85%' },
          },
        ),
      );
    },
    { dependencies: [reduzido], revertOnUpdate: true },
  );

  // textos mudam de altura ao trocar de idioma: recalcula os gatilhos
  useEffect(() => {
    ScrollTrigger.refresh();
  }, [idioma]);

  return (
    <>
      {carregando && (
        <Preloader
          reduzido={reduzido}
          aoCarregar={setHeroSrc}
          aoSair={() => setCarregando(false)}
        />
      )}
      <Fumaca reduzido={reduzido} />
      <Header />
      <main>
        <Hero reduzido={reduzido} src={heroSrc} />
        <Manifesto reduzido={reduzido} />
        <Mapa reduzido={reduzido} />
        {/* 0:50: o manifesto fala dos caixões; daqui a Kai'Sa sai do dela para o palco */}
        <CaixaoKaisa reduzido={reduzido} />
        {/* 1:11.25: asas de fogo */}
        <Respiro nome="cap2-ignicao" reduzido={reduzido} />
        {/* 1:02: Evelynn dá lugar a Ahri, logo antes do elenco (que abre com a Ahri) */}
        <Troca reduzido={reduzido} />
        <AsQuatro reduzido={reduzido} />
        <Vozes />
        <LinhaDoTempo reduzido={reduzido} />
        <OEp reduzido={reduzido} />
        <Fas reduzido={reduzido} />
        <Coracao reduzido={reduzido} />
        <AssistaClipe />
      </main>
      <Rodape />
    </>
  );
}
