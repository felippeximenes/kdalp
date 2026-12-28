import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { useLanguage } from '../i18n/LanguageContext';
import { ensaiar } from '../hooks/ensaiar';
import { useSoltarVideo } from '../hooks/perto';
import { scrubVideo } from '../hooks/scrubVideo';
import { criarSequencia, SEQUENCIA, useSequencia } from '../hooks/sequencia';
import { useVideoInteiro } from '../hooks/videoInteiro';
import styles from './Troca.module.css';

// all-intra, 24fps, 101 quadros: Evelynn dá lugar a Ahri. Celular: corte vertical 9:16
const MOBILE = matchMedia('(max-width: 899px)').matches;
const SRC = MOBILE ? '/media/troca/troca-mobile.mp4?v=2' : '/media/troca/troca.mp4';
const DURACAO = 4.2;
const SEQ = criarSequencia('/media/troca/seq', 101);
// o zoom segue os rostos: da Evelynn de perfil até a Ahri revelada.
// No celular o próprio corte do vídeo já os acompanha, então o foco fica parado
const FOCO = MOBILE
  ? { de: { '--x': '50%', '--y': '40%' }, ate: { '--x': '50%', '--y': '40%' } }
  : { de: { '--x': '42%', '--y': '45%' }, ate: { '--x': '50%', '--y': '40%' } };
// o vídeo tem 1920px: acima disso, menos zoom para não borrar
const ZOOM = innerWidth > 1920 ? 1.2 : 1.28;

/** primeiro ou último quadro do vídeo em tela cheia, AVIF/WebP, recorte vertical no celular */
export function Poster({ base }: { base: string }) {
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
  const canvasVideo = useRef<HTMLCanvasElement>(null);
  const [tocando, setTocando] = useState(false);

  // até o vídeo chegar inteiro, o poster
  const inteiro = useVideoInteiro(secao, SRC, !reduzido && !SEQUENCIA);
  useSequencia(secao, SEQ, !reduzido && SEQUENCIA);
  useSoltarVideo(video, reduzido ? SRC : inteiro);

  // 250vh em tela cheia: o zoom aproxima o tempo todo (0–100%) e o vídeo anda com a rolagem (0–85%);
  // no fim, a Ahri revelada
  useGSAP(
    () => {
      const v = video.current;
      const cv = canvasVideo.current;
      if (reduzido) return;
      const cena = cv ? SEQ.ligar(cv) : v && scrubVideo(v);
      if (!cena) return;
      const { tempo, irPara, limpar } = cena;
      gsap
        .timeline({
          defaults: { ease: 'none' },
          onUpdate: irPara,
          scrollTrigger: {
            trigger: secao.current,
            start: 'top top',
            end: '+=150%',
            pin: true,
            scrub: true,
          },
        })
        .fromTo(
          `.${styles.zoom}`,
          { scale: 1, ...FOCO.de },
          { scale: ZOOM, ...FOCO.ate, duration: 1, ease: 'power1.inOut' },
          0,
        )
        .fromTo(tempo, { t: 0 }, { t: DURACAO, duration: 0.85 }, 0);
      return limpar;
    },
    { scope: secao, dependencies: [reduzido], revertOnUpdate: true },
  );

  // pré-aquece os efeitos da cena: zoom sob a vinheta
  useEffect(() => {
    if (reduzido || !secao.current) return;
    const ctrl = new AbortController();
    void ensaiar(
      secao.current,
      1,
      (achar) => achar(styles.zoom).forEach((el) => (el.style.transform = 'scale(1.1)')),
      ctrl.signal,
    );
    return () => ctrl.abort();
  }, [reduzido]);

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
      data-cobre
      className={styles.troca}
      aria-labelledby="troca-titulo"
      aria-describedby="troca-descricao"
    >
      <h2 id="troca-titulo" className="sr-only">
        {t.troca.titulo}
      </h2>
      <p id="troca-descricao" className="sr-only">
        {t.troca.descricao}
      </p>
      <div className={`vinheta ${styles.tela}`}>
        <div className={styles.zoom}>
          <Poster base={`/media/troca/${reduzido ? 'fim' : 'poster'}`} />
          {SEQUENCIA && !reduzido && (
            <canvas
              ref={canvasVideo}
              className={styles.midia}
              width={540}
              height={960}
              aria-hidden="true"
            />
          )}
          {(reduzido ? tocando : !SEQUENCIA) && (
            <video
              ref={video}
              className={styles.midia}
              src={reduzido ? SRC : inteiro}
              muted
              playsInline
              preload="auto"
              autoPlay={reduzido}
              aria-hidden="true"
            />
          )}
        </div>
      </div>
      {reduzido && (
        <button type="button" className={styles.tocar} onClick={tocar}>
          {t.troca.tocar}
        </button>
      )}
    </section>
  );
}
