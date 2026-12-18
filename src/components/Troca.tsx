import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { useLanguage } from '../i18n/LanguageContext';
import { scrubVideo } from '../hooks/scrubVideo';
import styles from './Troca.module.css';

// all-intra, 24fps, 101 quadros: Evelynn dá lugar a Ahri. Celular: corte vertical 9:16
const MOBILE = matchMedia('(max-width: 899px)').matches;
const SRC = MOBILE ? '/media/troca/troca-mobile.mp4' : '/media/troca/troca.mp4';
const DURACAO = 4.2;
// card inicial: ~62vw × 62vh (celular ~86vw × 70vh)
const CARD = MOBILE ? { y: 15, x: 7 } : { y: 19, x: 19 };
const RAIO = 28;

/** primeiro quadro (Evelynn) ou último (Ahri revelada), AVIF/WebP, recorte vertical no celular */
function Poster({ nome }: { nome: 'poster' | 'fim' }) {
  const base = `/media/troca/${nome}`;
  const srcset = (ext: string) => `${base}-1280.${ext} 1280w, ${base}-1920.${ext} 1920w`;
  return (
    <picture>
      <source media="(max-width: 899px)" type="image/avif" srcSet={`${base}-mobile-720.avif`} />
      <source media="(max-width: 899px)" type="image/webp" srcSet={`${base}-mobile-720.webp`} />
      <source type="image/avif" srcSet={srcset('avif')} sizes="100vw" />
      <img
        className={styles.midia}
        src={`${base}-1920.webp`}
        srcSet={srcset('webp')}
        sizes="100vw"
        alt=""
        loading="lazy"
        decoding="async"
      />
    </picture>
  );
}

export function Troca({ reduzido }: { reduzido: boolean }) {
  const { t } = useLanguage();
  const secao = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [perto, setPerto] = useState(false);
  const [tocando, setTocando] = useState(false);

  // só baixa o vídeo quando a seção estiver a ~1 tela de distância; até lá, o poster
  useEffect(() => {
    if (reduzido || !secao.current) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return;
        setPerto(true);
        io.disconnect();
      },
      { rootMargin: '100% 0px' },
    );
    io.observe(secao.current);
    return () => io.disconnect();
  }, [reduzido]);

  // 300vh: o card cresce até a tela cheia (0–65%) com zoom lento no conteúdo,
  // o vídeo anda com a rolagem (0–85%) e o título entra com a Ahri revelada (85–100%)
  useGSAP(
    () => {
      const v = video.current;
      if (reduzido || !v) return;
      const { tempo, irPara, limpar } = scrubVideo(v);
      const card = `inset(${CARD.y}% ${CARD.x}% round ${RAIO}px)`;
      gsap
        .timeline({
          defaults: { ease: 'none' },
          onUpdate: irPara,
          scrollTrigger: {
            trigger: secao.current,
            start: 'top top',
            end: '+=200%',
            pin: true,
            scrub: true,
          },
        })
        .fromTo(
          `.${styles.card}`,
          { clipPath: card },
          { clipPath: 'inset(0% 0% round 0px)', duration: 0.65 },
          0,
        )
        .fromTo(
          `.${styles.moldura}`,
          {
            top: `${CARD.y}%`,
            bottom: `${CARD.y}%`,
            left: `${CARD.x}%`,
            right: `${CARD.x}%`,
            borderRadius: RAIO,
            opacity: 1,
          },
          { top: 0, bottom: 0, left: 0, right: 0, borderRadius: 0, opacity: 0, duration: 0.65 },
          0,
        )
        .fromTo(`.${styles.zoom}`, { scale: 1.18 }, { scale: 1, duration: 0.65 }, 0)
        .fromTo(tempo, { t: 0 }, { t: DURACAO, duration: 0.85 }, 0)
        .fromTo(
          `.${styles.texto}`,
          { autoAlpha: 0, y: 30 },
          { autoAlpha: 1, y: 0, duration: 0.15, ease: 'power2.out' },
          0.85,
        );
      return limpar;
    },
    { scope: secao, dependencies: [reduzido], revertOnUpdate: true },
  );

  const tocar = () => {
    setTocando(true);
    const v = video.current;
    if (!v) return; // primeira vez: o vídeo monta já com autoplay
    v.currentTime = 0;
    void v.play();
  };

  return (
    <section
      ref={secao}
      className={styles.troca}
      aria-labelledby="troca-titulo"
      aria-describedby="troca-descricao"
    >
      <p id="troca-descricao" className="sr-only">
        {t.troca.descricao}
      </p>
      <div className={`vinheta ${styles.card}`}>
        <div className={styles.zoom}>
          <Poster nome={reduzido ? 'fim' : 'poster'} />
          {(!reduzido || tocando) && (
            <video
              ref={video}
              className={styles.midia}
              src={reduzido || perto ? SRC : undefined}
              muted
              playsInline
              preload="auto"
              autoPlay={reduzido}
              aria-hidden="true"
            />
          )}
        </div>
      </div>
      {!reduzido && <div className={styles.moldura} aria-hidden="true" />}
      <div className={styles.texto}>
        <p className="rotulo">1:02</p>
        <h2 id="troca-titulo">{t.troca.titulo}</h2>
        {reduzido && (
          <button type="button" className={styles.tocar} onClick={tocar}>
            {t.troca.tocar}
          </button>
        )}
      </div>
    </section>
  );
}
