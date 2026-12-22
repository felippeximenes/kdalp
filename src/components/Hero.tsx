import { useRef, useState } from 'react';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { useLanguage } from '../i18n/LanguageContext';
import { scrubVideo } from '../hooks/scrubVideo';
import { TituloFumaca } from './TituloFumaca/TituloFumaca';
import styles from './Hero.module.css';

// segundos de public/media/hero.mp4 (parte 1 + parte 2 sem o quadro repetido da emenda)
const FIM_PARTE1 = 10; // velório pegando fogo
const ESTOURO = 13.7; // os caixões estouram
const FOGO_TOTAL = 16.3; // a tela toda tomada pelo fogo
const FIM = 19.9;

/** `src` vem do Preloader (o vídeo já baixado); até lá o vídeo fica vazio para não baixar duas vezes */
export function Hero({ reduzido, src }: { reduzido: boolean; src: string | null }) {
  const { t } = useLanguage();
  const secao = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [chegou, setChegou] = useState(false);
  const ativo = reduzido || chegou;

  useGSAP(
    () => {
      const v = video.current;
      if (!v) return;
      // movimento reduzido: quadro fixo, o último de fogo
      const { tempo, irPara, limpar } = scrubVideo(v, reduzido ? FIM : 0);
      if (reduzido) return limpar;

      // 450vh fixado; a rolagem anda o vídeo por trechos: parte 1 até 45%, estouro em 60%,
      // fogo total em 80%, e daí o título sobre as chamas
      gsap
        .timeline({
          defaults: { ease: 'none' },
          onUpdate: irPara,
          scrollTrigger: {
            trigger: secao.current,
            start: 'top top',
            end: '+=450%',
            pin: true,
            scrub: true,
            // some um pouco antes de onde aparece: parado na borda, não fica trocando
            onUpdate: ({ progress: p }) => setChegou((a) => p >= 0.8 || (a && p >= 0.76)),
          },
        })
        .to(tempo, { t: FIM_PARTE1, duration: 0.45 }, 0)
        .to(tempo, { t: ESTOURO, duration: 0.15 }, 0.45)
        .to(tempo, { t: FOGO_TOTAL, duration: 0.2 }, 0.6)
        .to(tempo, { t: FIM, duration: 0.2 }, 0.8)
        .to(`.${styles.dica}`, { autoAlpha: 0, duration: 0.15 }, 0)
        .to(`.${styles.rotulo}`, { autoAlpha: 0, duration: 0.1 }, 0.45)
        .from(`.${styles.sombra}`, { opacity: 0, duration: 0.06 }, 0.78);

      return limpar;
    },
    { scope: secao, dependencies: [reduzido], revertOnUpdate: true },
  );

  return (
    <section ref={secao} data-cobre className={`vinheta ${styles.hero}`} id="inicio">
      <video
        ref={video}
        className={styles.video}
        src={src ?? undefined}
        muted
        playsInline
        preload="auto"
        aria-hidden="true"
      />
      <div className={styles.sombra} aria-hidden="true" />
      <p className={`rotulo ${styles.rotulo}`}>{t.hero.rotulo}</p>
      <div className={styles.titulo}>
        <TituloFumaca
          linha1={t.hero.titulo}
          linha2={t.hero.tituloEm}
          ativo={ativo}
          reduzido={reduzido}
        />
        <p className={`${styles.subtitulo} ${ativo ? styles.mostra : ''}`}>{t.hero.subtitulo}</p>
      </div>
      {!reduzido && (
        <p className={`rotulo ${styles.dica}`} aria-hidden="true">
          {t.hero.dica}
        </p>
      )}
    </section>
  );
}
