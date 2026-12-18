import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { useLanguage } from '../../i18n/LanguageContext';
import { carregar, HERO_SRC } from './carregar';
import { desenharFitas } from './fitas';
import styles from './Preloader.module.css';

const MINIMO = 1800; // ms: o brilho aparece ao menos uma vez, mesmo com tudo em cache
const MAXIMO = 12000; // ms: depois disso a página é liberada mesmo assim

const POSTER = '/media/loader/poster.webp';

// VP9 com alfa: o Safari diz que toca VP9 mas ignora a transparência
const TOCA_ALFA =
  !!document.createElement('video').canPlayType('video/webm; codecs="vp09.00.10.08"') &&
  !/^((?!chrome|android).)*safari/i.test(navigator.userAgent);

// losango, espada, coração, figura pontiaguda
const NAIPES = [
  'M12 2 21 12 12 22 3 12Z',
  'M12 2C9 6 3 9.5 3 14a4 4 0 0 0 7 2.6L9 22h6l-1-5.4A4 4 0 0 0 21 14c0-4.5-6-8-9-12Z',
  'M12 21C5 15.5 2 12 2 8.5a5 5 0 0 1 10-1.5 5 5 0 0 1 10 1.5C22 12 19 15.5 12 21Z',
  'M12 1l2.5 8.5L23 12l-8.5 2.5L12 23l-2.5-8.5L1 12l8.5-2.5Z',
];

interface Props {
  reduzido: boolean;
  /** recebe o vídeo do hero já baixado (objectURL), ou a URL normal se o download falhou */
  aoCarregar: (heroSrc: string) => void;
  /** a saída terminou: pode desmontar */
  aoSair: () => void;
}

export function Preloader({ reduzido, aoCarregar, aoSair }: Props) {
  const { t } = useLanguage();
  const [pct, setPct] = useState(0);
  const [alfa, setAlfa] = useState(TOCA_ALFA && !reduzido);
  const raiz = useRef<HTMLDivElement>(null);
  const palco = useRef<HTMLDivElement>(null);
  const letreiro = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const callbacks = useRef({ aoCarregar, aoSair });
  callbacks.current = { aoCarregar, aoSair };

  // trava a rolagem nativa (o Lenis só liga depois que o loader sai)
  useEffect(() => {
    const html = document.documentElement;
    html.style.overflow = 'hidden';
    return () => {
      html.style.overflow = '';
    };
  }, []);

  // fitas de fogo no fundo; para o rAF ao desmontar
  useEffect(() => {
    if (reduzido || !canvas.current) return;
    return desenharFitas(canvas.current);
  }, [reduzido]);

  // progresso real + mínimo/máximo + saída
  useEffect(() => {
    const ctrl = new AbortController();
    const inicio = performance.now();
    let real = 0;
    let src: string | null = null;
    let mostrado = -1;
    let raf = 0;
    const ctx = gsap.context(() => {}, raiz);

    carregar((p) => (real = p), ctrl.signal)
      .then((s) => (src = s))
      .catch(() => {}); // só cai aqui se abortado
    const limite = setTimeout(() => {
      ctrl.abort();
      src ??= HERO_SRC;
    }, MAXIMO);

    const sair = (heroSrc: string) => {
      callbacks.current.aoCarregar(heroSrc);
      ctx.add(() => {
        const tl = gsap.timeline({ onComplete: () => callbacks.current.aoSair() });
        if (reduzido) {
          tl.to(raiz.current, { autoAlpha: 0, duration: 0.5, ease: 'none' });
          return;
        }
        tl.to(raiz.current, { autoAlpha: 0, duration: 0.9, ease: 'power3.inOut' }, 0)
          .to(palco.current, { scale: 0.94, duration: 0.9, ease: 'power3.inOut' }, 0)
          .to(
            letreiro.current,
            { yPercent: -60, scale: 1.08, duration: 0.9, ease: 'power3.inOut' },
            0,
          );
      });
    };

    const tick = () => {
      // o número nunca corre na frente do tempo mínimo, para os naipes acenderem em sequência
      const fim = src !== null;
      const p = Math.min(fim ? 1 : real, (performance.now() - inicio) / MINIMO);
      const n = Math.floor(p * 100);
      if (n !== mostrado) setPct((mostrado = n));
      if (src !== null && p >= 1) return sair(src);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      ctrl.abort();
      clearTimeout(limite);
      cancelAnimationFrame(raf);
      ctx.revert();
    };
  }, [reduzido]);

  return (
    <div ref={raiz} className={styles.preloader}>
      {!reduzido && <canvas ref={canvas} className={styles.fitas} aria-hidden="true" />}
      <div ref={palco} className={styles.palco}>
        <div ref={letreiro} className={styles.letreiro}>
          {alfa ? (
            <video
              src="/media/loader/cromo.webm"
              poster={POSTER}
              autoPlay
              muted
              loop
              playsInline
              aria-hidden="true"
              onError={() => setAlfa(false)}
            />
          ) : (
            <span className={reduzido ? undefined : styles.brilho}>
              <img src={POSTER} alt="" />
            </span>
          )}
        </div>
        <div className={styles.naipes} aria-hidden="true">
          {NAIPES.map((d, i) => (
            <svg
              key={i}
              viewBox="0 0 24 24"
              className={pct >= (i + 1) * 25 ? styles.aceso : undefined}
            >
              <path d={d} />
            </svg>
          ))}
        </div>
        <p className={styles.texto} aria-hidden="true">
          {t.carregando} {pct}%
        </p>
        {/* leitor de tela: avisa de 25 em 25, sem narrar cada número */}
        <p className="sr-only" role="status" aria-live="polite">
          {t.carregando} {Math.floor(pct / 25) * 25}%
        </p>
      </div>
    </div>
  );
}
