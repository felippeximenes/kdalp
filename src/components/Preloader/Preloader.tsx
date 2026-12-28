import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { gsap } from 'gsap';
import { SAFARI } from '../../hooks/aparelho';
import { useLanguage } from '../../i18n/LanguageContext';
import { carregar, HERO_SRC } from './carregar';
import { desenharFitas } from './fitas';
import styles from './Preloader.module.css';

const MINIMO = 1800; // ms: o brilho aparece ao menos uma vez, mesmo com tudo em cache
const MAXIMO = 12000; // ms: depois disso a página é liberada mesmo assim

const POSTER = '/media/loader/poster.webp';

// VP9 com alfa: o Safari diz que toca VP9 mas ignora a transparência
const TOCA_ALFA =
  !SAFARI && !!document.createElement('video').canPlayType('video/webm; codecs="vp09.00.10.08"');

// símbolos em cromo, acendem a 25/50/75/100%
const SIMBOLOS = ['ahri', 'evelynn', 'akali', 'kaisa'];
const simbolo = (nome: string) => `/media/loader/simbolos/${nome}`;

/** o brilho em CSS recorta a faixa pela silhueta do próprio poster */
const mascara = (poster: string) => ({ '--mascara': `url(${poster})` }) as CSSProperties;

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
  const simbolos = useRef<(HTMLSpanElement | null)[]>([]);
  const acesos = Math.min(4, Math.floor(pct / 25));
  const acesosAntes = useRef(0);
  // fora do efeito: se ele rodar de novo, a porcentagem continua de onde estava
  const inicio = useRef(performance.now());
  const mostrado = useRef(0);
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

  // pulso de cada símbolo ao acender
  useEffect(() => {
    if (!reduzido) {
      simbolos.current
        .slice(acesosAntes.current, acesos)
        .forEach((el) =>
          gsap.fromTo(
            el,
            { scale: 1 },
            { scale: 1.08, duration: 0.3, ease: 'power2.out', yoyo: true, repeat: 1 },
          ),
        );
    }
    acesosAntes.current = acesos;
  }, [acesos, reduzido]);

  // progresso real + mínimo/máximo + saída
  useEffect(() => {
    const ctrl = new AbortController();
    let real = 0;
    let src: string | null = null;
    let raf = 0;
    const ctx = gsap.context(() => {}, raiz);

    carregar((p) => (real = p), ctrl.signal, reduzido)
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
        // espera o último símbolo acender antes de sair
        tl.delay(0.4)
          .to(raiz.current, { autoAlpha: 0, duration: 0.9, ease: 'power3.inOut' }, 0)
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
      const p = Math.min(fim ? 1 : real, (performance.now() - inicio.current) / MINIMO);
      const n = Math.floor(p * 100);
      if (n > mostrado.current) setPct((mostrado.current = n)); // só sobe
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
            <span className={reduzido ? undefined : styles.brilho} style={mascara(POSTER)}>
              <img src={POSTER} alt="" />
            </span>
          )}
        </div>
        <div className={`${styles.simbolos} ${reduzido ? styles.parado : ''}`} aria-hidden="true">
          {SIMBOLOS.map((nome, i) => {
            const poster = `${simbolo(`poster-${nome}`)}.webp`;
            return (
              <span
                key={nome}
                ref={(el) => (simbolos.current[i] = el)}
                className={`${styles.simbolo} ${i < acesos ? styles.aceso : ''}`}
              >
                {alfa ? (
                  <video
                    src={`${simbolo(nome)}.webm`}
                    poster={poster}
                    autoPlay
                    muted
                    loop
                    playsInline
                    onError={() => setAlfa(false)}
                  />
                ) : (
                  <span className={reduzido ? undefined : styles.brilho} style={mascara(poster)}>
                    <img src={poster} alt="" />
                  </span>
                )}
              </span>
            );
          })}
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
