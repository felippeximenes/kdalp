import { useEffect, useRef, useState, type RefObject } from 'react';
import type Lenis from 'lenis';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import type { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useLanguage } from '../i18n/LanguageContext';
import { CELULAR } from '../hooks/aparelho';
import { usePerto, useSoltarVideo } from '../hooks/perto';
import { scrubVideo } from '../hooks/scrubVideo';
import { SEQUENCIA } from '../hooks/sequencia';
import { travarRolagem } from '../hooks/travarRolagem';
import { useVideoInteiro } from '../hooks/videoInteiro';
import { HERO_SEQ, HERO_SRC } from './Preloader/carregar';
import { TituloFumaca } from './TituloFumaca/TituloFumaca';
import { TituloPalavras } from './TituloFumaca/TituloPalavras';
import styles from './Hero.module.css';

// segundos de public/media/hero.mp4 (parte 1 + parte 2 sem o quadro repetido da emenda)
const FIM_PARTE1 = 10; // velório pegando fogo
const ESTOURO = 13.7; // os caixões estouram
const FOGO_TOTAL = 16.3; // a tela toda tomada pelo fogo
const FIM = 19.9;

// a rolagem com o Hero preso, em % da tela. O título se condensa aos 211%. No celular ele fica preso um pouco
// mais: lá a página não espera o título (ver travarRolagem, abaixo)
const ROLAGEM = CELULAR ? 280 : 240;
const TITULO = (0.88 * 240) / ROLAGEM;

interface Props {
  reduzido: boolean;
  src: string | null;
  /** null no celular (rolagem nativa) e enquanto a página carrega */
  lenis: RefObject<Lenis>;
  carregando: boolean;
}

/** `src` vem do Preloader (o vídeo já baixado); até lá o vídeo fica vazio para não baixar duas vezes */
export function Hero({ reduzido, src, lenis, carregando }: Props) {
  const { t } = useLanguage();
  const secao = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [chegou, setChegou] = useState(false);
  const ativo = reduzido || chegou;

  // no celular, longe do Hero os quadros decodificados são soltos; no tablet, o vídeo do Preloader, que na
  // volta baixa de novo
  const perto = usePerto(secao, 2);
  const [solto, setSolto] = useState(false);
  useEffect(() => {
    if (!CELULAR || !src || perto) return;
    if (SEQUENCIA) return HERO_SEQ.soltar();
    setSolto(true);
    URL.revokeObjectURL(src);
  }, [src, perto]);
  const deNovo = useVideoInteiro(secao, HERO_SRC, solto);
  const fonte = solto ? deNovo : src;
  useSoltarVideo(video, fonte);

  // na primeira vez, a página espera o título se condensar. Menos no celular: lá nada segura um gesto já
  // começado, e puxar a página de volta contra o dedo soltava o Hero do lugar e fazia o título pular
  const jaTravou = useRef(false);
  const soltar = useRef<() => void>();
  const pronto = useRef(false);
  useEffect(() => {
    pronto.current = !carregando;
  }, [carregando]);
  // trocar de idioma no meio mostra o título pronto, sem animar: não há o que esperar
  useEffect(() => () => soltar.current?.(), [t, reduzido]);

  useGSAP(
    () => {
      // movimento reduzido: quadro fixo, o último de fogo
      const inicio = reduzido ? FIM : 0;
      // o Preloader já baixou; aqui é para quem desliga o movimento reduzido com a página aberta
      if (SEQUENCIA && pronto.current && !reduzido) void HERO_SEQ.baixar();
      const sequencia = canvas.current ? HERO_SEQ.ligar(canvas.current, inicio) : undefined;
      const cena = sequencia ?? (video.current && scrubVideo(video.current, inicio));
      if (!cena) return;
      const { tempo, irPara, limpar } = cena;
      if (reduzido) return limpar;
      let noTitulo = false;
      const ponto = (st: ScrollTrigger) => Math.ceil(st.start + TITULO * (st.end - st.start));

      // 240vh; a rolagem anda o vídeo por trechos: parte 1 até 45%, estouro em 60%, fogo total em 80%, e daí o
      // título sobre as chamas. No celular o fogo para quando o título entra, e o quadro parado cresce devagar
      const tl = gsap
        .timeline({
          defaults: { ease: 'none' },
          onUpdate: irPara,
          scrollTrigger: {
            trigger: secao.current,
            start: 'top top',
            end: `+=${ROLAGEM}%`,
            pin: true,
            scrub: true,
            // some um pouco antes de onde aparece: parado na borda, não fica trocando
            onUpdate: (st) => {
              const p = st.progress;
              const antes = noTitulo;
              noTitulo = p >= TITULO || (antes && p >= TITULO - 0.04);
              setChegou(noTitulo);
              // recarregada já abaixo do título, a sequência ainda vai até o quadro certo
              if (noTitulo !== antes && (pronto.current || !noTitulo)) sequencia?.segurar(noTitulo);
              if (p < TITULO || jaTravou.current || CELULAR) return;
              jaTravou.current = true;
              // a página ainda está carregando: foi recarregada já abaixo do título
              if (!pronto.current) return;
              soltar.current = travarRolagem(lenis.current, () => ponto(st));
            },
          },
        })
        .to(tempo, { t: FIM_PARTE1, duration: 0.45 }, 0)
        .to(tempo, { t: ESTOURO, duration: 0.15 }, 0.45)
        .to(tempo, { t: FOGO_TOTAL, duration: 0.2 }, 0.6)
        .to(tempo, { t: FIM, duration: 0.2 }, 0.8)
        .to(`.${styles.dica}`, { autoAlpha: 0, duration: 0.15 }, 0)
        .to(`.${styles.rotulo}`, { autoAlpha: 0, duration: 0.1 }, 0.45)
        .from(`.${styles.sombra}`, { opacity: 0, duration: 0.06 }, 0.78)
        .set({}, {}, ROLAGEM / 240);
      if (canvas.current)
        tl.fromTo(
          canvas.current,
          { scale: 1 },
          { scale: 1.04, duration: ROLAGEM / 240 - 0.88 },
          0.88,
        );

      // a rolagem do End é do navegador e passaria direto pela trava, sem dar para interromper
      const irAoTitulo = (e: KeyboardEvent) => {
        const st = tl.scrollTrigger;
        if (e.key !== 'End' || jaTravou.current || !pronto.current || !st) return;
        e.preventDefault();
        scrollTo({ top: ponto(st), behavior: 'smooth' });
      };
      addEventListener('keydown', irAoTitulo);

      return () => {
        removeEventListener('keydown', irAoTitulo);
        limpar();
      };
    },
    { scope: secao, dependencies: [reduzido], revertOnUpdate: true },
  );

  return (
    <section ref={secao} data-cobre className={`vinheta ${styles.hero}`} id="inicio">
      {SEQUENCIA ? (
        <canvas ref={canvas} className={styles.video} width={540} height={960} aria-hidden="true" />
      ) : (
        <video
          ref={video}
          className={styles.video}
          src={fonte ?? undefined}
          muted
          playsInline
          preload="auto"
          aria-hidden="true"
        />
      )}
      <div className={styles.sombra} aria-hidden="true" />
      <p className={`rotulo ${styles.rotulo}`}>{t.hero.rotulo}</p>
      <div className={styles.titulo}>
        {CELULAR && !reduzido ? (
          <TituloPalavras
            linha1={t.hero.titulo}
            linha2={t.hero.tituloEm}
            ativo={ativo}
            aoTerminar={() => soltar.current?.()}
          />
        ) : (
          <TituloFumaca
            linha1={t.hero.titulo}
            linha2={t.hero.tituloEm}
            ativo={ativo}
            reduzido={reduzido}
            aoTerminar={() => soltar.current?.()}
          />
        )}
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
