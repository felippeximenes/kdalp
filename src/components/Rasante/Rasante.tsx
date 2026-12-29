import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { useLanguage } from '../../i18n/LanguageContext';
import { DESFOQUES, ensaiar } from '../../hooks/ensaiar';
import { CELULAR } from '../../hooks/aparelho';
import { ocioso } from '../../hooks/ocioso';
import { usePerto, useSoltarVideo } from '../../hooks/perto';
import { scrubVideo } from '../../hooks/scrubVideo';
import { criarSequencia, SEQUENCIA, useSequencia } from '../../hooks/sequencia';
import { useVideoInteiro } from '../../hooks/videoInteiro';
import { WEBGL } from '../../hooks/webgl';
import { Ficha } from '../Ficha';
import { Poster } from '../Troca';
import { desenharFenda, lerCorte, lerFenda, recortes } from './corte';
import { criarFaiscas } from './faiscas';
import type { Kama } from './kama';
import troca from '../Troca.module.css';
import styles from './Rasante.module.css';

// all-intra, 3 s: Akali passa de skate e estende a mão. Computador: 60 fps. Celular: corte vertical 9:16, 24 fps,
// só para quem pede menos movimento (com a rolagem, são as imagens de SEQ)
const SRC = matchMedia('(max-width: 899px)').matches
  ? '/media/rasante/rasante-mobile.mp4?v=2'
  : '/media/rasante/rasante.mp4?v=2';
const DURACAO = 2.9;
const SEQ = criarSequencia('/media/rasante/seq', 178, { fps: 60, versao: 8 });

export function Rasante({ reduzido }: { reduzido: boolean }) {
  const { t } = useLanguage();
  const secao = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const canvasVideo = useRef<HTMLCanvasElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const canvasKama = useRef<HTMLCanvasElement>(null);
  const kama = useRef<Kama | null>(null);
  const [chegou, setChegou] = useState(false);
  const perto = usePerto(secao, 2);
  const montar = chegou && (perto || !CELULAR);
  const [tocando, setTocando] = useState(false);
  const inteiro = useVideoInteiro(secao, SRC, !reduzido && !SEQUENCIA);
  useSequencia(secao, SEQ, !reduzido && SEQUENCIA);
  useSoltarVideo(video, reduzido ? SRC : inteiro);

  // a cena fica por cima do fim da ficha da Ahri e do começo da ficha da Akali (margens negativas no
  // CSS) e só aparece enquanto presa: nas duas pontas a cópia coincide com a ficha real embaixo dela
  useGSAP(
    () => {
      const v = video.current;
      const el = secao.current;
      const cv = canvasVideo.current;
      if (reduzido || !(v || cv) || !el || !canvas.current) return;
      const cena = cv ? SEQ.ligar(cv) : v && scrubVideo(v, 0, undefined, 60);
      if (!cena) return;
      const { tempo, irPara, limpar } = cena;
      // guardadas antes do pin, que embrulha a cena e a separa das vizinhas
      const fichas = [el.previousElementSibling, el.nextElementSibling];
      const mostrarFichas = (sim: boolean) =>
        fichas.forEach((f) => {
          if (f instanceof HTMLElement) f.style.visibility = sim ? '' : 'hidden';
        });
      const faiscas = criarFaiscas(canvas.current);
      const borda = el.querySelector(`.${styles.borda}`);
      let largura = 0;
      let altura = 0;
      const [metadeA, metadeB] = [styles.esquerda, styles.direita].map((c) =>
        el.querySelector<HTMLElement>(`.${c}`),
      );
      let ultimo = -1;
      let kamaDesenhada: Kama | null = null;

      // Um só estado por quadro para a kama, a fenda e as lascas, lido depois que a rolagem andou (o tick do
      // Lenis entra antes na fila): com relógios separados, a lâmina pulava em relação ao rasgo
      const quadro = () => {
        const p = tl.progress();
        const c = lerCorte(p);
        const d = Math.min(gsap.ticker.deltaRatio(60), 3);
        const fenda = lerFenda(c, largura, altura);
        const k = kama.current;
        if (p !== ultimo || k !== kamaDesenhada) {
          const [a, b] = c.rasgo > 0 ? recortes(fenda, largura, altura) : ['', ''];
          if (metadeA) metadeA.style.clipPath = a;
          if (metadeB) metadeB.style.clipPath = b;
          const aparece = c.f > 0 && c.f < 1;
          if (aparece) k?.desenhar(c);
          if (canvasKama.current) canvasKama.current.style.opacity = aparece ? '1' : '0';
          kamaDesenhada = k;
        }
        if (p !== ultimo) {
          if (c.rasgo > 0 && c.rasgo < 1) {
            faiscas.soltar(...fenda.ponta, 3);
            faiscas.lascar(...fenda.ponta, 3);
          } else if (p > 0.86 && p < 0.96) {
            const x = (Number(gsap.getProperty(borda, 'xPercent')) / 100) * largura;
            faiscas.soltar(x, Math.random() * altura, 4);
          }
          // por baixo da kama no corte, por cima da ficha da Akali na varredura
          if (canvas.current) canvas.current.style.zIndex = p > 0.8 ? '1' : '';
        }
        faiscas.desenhar(
          d,
          c.rasgo > 0 && c.bordas > 0
            ? (cx) => desenharFenda(cx, c, fenda, largura, altura)
            : undefined,
        );
        ultimo = p;
      };
      const parar = () => {
        gsap.ticker.remove(quadro);
        faiscas.apagar();
        ultimo = -1;
      };

      const tl = gsap
        .timeline({
          defaults: { ease: 'none' },
          onUpdate: irPara,
          scrollTrigger: {
            trigger: el,
            start: 'top top',
            end: '+=320%',
            pin: true,
            scrub: true,
            invalidateOnRefresh: true, // os vw/vh viram px: recalcula ao redimensionar
            onRefresh: () => {
              if (el.offsetWidth === largura && el.offsetHeight === altura) return;
              largura = el.offsetWidth;
              altura = el.offsetHeight;
              faiscas.medir(largura, altura);
              kama.current?.medir(largura, altura);
              ultimo = -1; // medir apaga os canvas: desenha de novo
            },
            onToggle: ({ isActive }) => {
              el.toggleAttribute('data-presa', isActive);
              // a cena é transparente (a fumaça passa): presa, as fichas reais da Ahri e da Akali rolariam
              // por baixo dela. Nas duas pontas coincidem com as cópias, então somem sem salto
              mostrarFichas(!isActive);
              if (isActive) gsap.ticker.add(quadro);
              else parar();
            },
          },
        })
        .fromTo(`.${styles.flash}`, { opacity: 0 }, { opacity: 0.35, duration: 0.04 }, 0.18)
        .fromTo(
          `.${styles.flash}`,
          { opacity: 0.35 },
          { opacity: 0, duration: 0.04, immediateRender: false },
          0.22,
        )
        // a cópia da Ahri é transparente como a ficha real (a fumaça passa por ela): o vídeo só aparece
        // no corte, sob o flash, e as metades ganham fundo para o skate não vazar por elas
        .fromTo(`.${styles.video}`, { opacity: 0 }, { opacity: 1, duration: 0.02 }, 0.19)
        .fromTo(
          `.${styles.metade}`,
          { backgroundColor: 'rgba(20, 10, 18, 0)' },
          { backgroundColor: 'rgba(20, 10, 18, 1)', duration: 0.02 },
          0.18,
        )
        // as metades se separam e revelam o skate
        .fromTo(
          `.${styles.esquerda}`,
          { x: 0, y: 0, rotation: 0 },
          { x: '-70vw', y: '-14vh', rotation: -6, duration: 0.16, ease: 'power2.in' },
          0.2,
        )
        .fromTo(
          `.${styles.direita}`,
          { x: 0, y: 0, rotation: 0 },
          { x: '70vw', y: '14vh', rotation: 6, duration: 0.16, ease: 'power2.in' },
          0.2,
        )
        .fromTo(tempo, { t: 0 }, { t: DURACAO, duration: 0.64 }, 0.22)
        // chicote: a ficha da Akali varre a tela da direita para a esquerda
        .fromTo(
          `.${styles.video}`,
          { filter: 'blur(0px)', x: 0, scale: 1 },
          { filter: 'blur(14px)', x: '-12vw', scale: 1.06, duration: 0.1 },
          0.86,
        )
        .fromTo(
          `.${styles.akali}`,
          { clipPath: 'inset(0% 0% 0% 100%)' },
          { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.1, ease: 'power2.out' },
          0.86,
        )
        .fromTo(
          `.${styles.akali} > *`,
          { x: '6vw' },
          { x: 0, duration: 0.1, ease: 'power2.out' },
          0.86,
        )
        .fromTo(borda, { xPercent: 100 }, { xPercent: 0, duration: 0.1, ease: 'power2.out' }, 0.86)
        // a Akali entra com fundo; depois o vídeo e esse fundo somem juntos e fica a fumaça, igual à ficha real
        .fromTo(
          `.${styles.akali}`,
          { backgroundColor: 'rgba(20, 10, 18, 1)' },
          { backgroundColor: 'rgba(20, 10, 18, 0)', duration: 0.04 },
          0.92,
        )
        .to(`.${styles.video}`, { opacity: 0, duration: 0.04 }, 0.92)
        .fromTo(borda, { opacity: 0 }, { opacity: 1, duration: 0.002 }, 0.86)
        .fromTo(borda, { opacity: 1 }, { opacity: 0, duration: 0.01, immediateRender: false }, 0.95)
        .set({}, {}, 1); // 0,96–1: parado na Akali
      return () => {
        el.removeAttribute('data-presa');
        mostrarFichas(true);
        parar();
        limpar();
      };
    },
    { scope: secao, dependencies: [reduzido], revertOnUpdate: true },
  );

  // a kama é montada quando "As quatro" entra na tela, como o caixão: algumas cenas antes desta.
  // No celular, só enquanto a cena está perto
  useEffect(() => {
    const quatro = secao.current?.closest('#as-quatro');
    if (reduzido || !WEBGL || !quatro) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return;
      setChegou(true);
      io.disconnect();
    });
    io.observe(quatro);
    return () => io.disconnect();
  }, [reduzido]);

  useEffect(() => {
    const cv = canvasKama.current;
    if (reduzido || !montar || !cv) return;
    let vivo = true;
    ocioso()
      .then(() => import('./kama'))
      .then(({ criarKama }) => criarKama(cv))
      .then((k) => {
        if (vivo) kama.current = k;
        else k.dispose();
      })
      .catch((erro: unknown) => console.error('kama 3D:', erro)); // sem ela, a página rasga do mesmo jeito
    return () => {
      vivo = false;
      kama.current?.dispose();
      kama.current = null;
    };
  }, [reduzido, montar]);

  // pré-aquece os efeitos da cena: página rasgada, flash, desfoque do chicote e a varredura
  useEffect(() => {
    if (reduzido || !secao.current) return;
    const ctrl = new AbortController();
    void ensaiar(
      secao.current,
      DESFOQUES.length,
      (achar, i) => {
        const por = (classe: string | undefined, estilo: Partial<CSSStyleDeclaration>) =>
          achar(classe).forEach((el) => Object.assign(el.style, estilo));
        // página rasgada até o meio e depois inteira, com a fenda, as faíscas e as lascas desenhadas
        const [w, h] = [innerWidth, innerHeight];
        const c = lerCorte(i % 2 ? 0.21 : 0.13 + i * 0.002);
        const fenda = lerFenda(c, w, h);
        const [clipA, clipB] = recortes(fenda, w, h);
        por(styles.esquerda, { clipPath: clipA });
        por(styles.direita, { clipPath: clipB });
        const [cv] = achar(styles.canvas);
        if (cv instanceof HTMLCanvasElement) {
          const f = criarFaiscas(cv);
          f.medir(w, h);
          f.soltar(...fenda.ponta, 6);
          f.lascar(...fenda.ponta, 6);
          f.desenhar(1, (cx) => desenharFenda(cx, c, fenda, w, h));
        }
        por(styles.esquerda, { transform: 'translate(-6vw, -2vh) rotate(-1deg)' });
        por(styles.direita, { transform: 'translate(6vw, 2vh) rotate(1deg)' });
        por(styles.flash, { opacity: '0.2' });
        por(styles.video, {
          filter: `blur(${DESFOQUES[i]}px)`,
          transform: 'translateX(-6vw) scale(1.03)',
        });
        por(styles.akali, { clipPath: `inset(0% 0% 0% ${80 - i * 4}%)` });
        achar(styles.akali).forEach((el) => {
          if (el.firstElementChild instanceof HTMLElement)
            el.firstElementChild.style.transform = `translateX(${(4 - i * 0.25).toFixed(2)}vw)`;
        });
        por(styles.borda, { transform: `translateX(${80 - i * 4}%)`, opacity: '1' });
      },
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
      className={`${styles.rasante} ${reduzido ? '' : styles.sobreposta}`}
      aria-labelledby="rasante-titulo"
      aria-describedby="rasante-descricao"
    >
      <h2 id="rasante-titulo" className="sr-only">
        {t.rasante.titulo}
      </h2>
      <p id="rasante-descricao" className="sr-only">
        {t.rasante.descricao}
      </p>
      <div className={`vinheta ${styles.camada} ${styles.video}`}>
        <Poster base={`/media/rasante/${reduzido ? 'fim' : 'poster'}`} />
        {SEQUENCIA && !reduzido && (
          <canvas
            ref={canvasVideo}
            className={troca.midia}
            width={720}
            height={1280}
            aria-hidden="true"
          />
        )}
        {(reduzido ? tocando : !SEQUENCIA) && (
          <video
            ref={video}
            className={troca.midia}
            src={reduzido ? SRC : inteiro}
            muted
            playsInline
            preload="auto"
            autoPlay={reduzido}
            aria-hidden="true"
          />
        )}
      </div>
      {reduzido && (
        <button type="button" className={troca.tocar} onClick={tocar}>
          {t.rasante.tocar}
        </button>
      )}
      {!reduzido && (
        <div className={`${styles.camada} ${styles.frente}`} aria-hidden="true">
          <div className={`${styles.camada} ${styles.metade} ${styles.esquerda}`}>
            <Ficha id="ahri" copia />
          </div>
          <div className={`${styles.camada} ${styles.metade} ${styles.direita}`}>
            <Ficha id="ahri" copia />
          </div>
          <canvas ref={canvas} className={`${styles.camada} ${styles.canvas}`} />
          <canvas
            key={String(montar)} // o contexto descartado não volta no mesmo canvas
            ref={canvasKama}
            className={`${styles.camada} ${styles.canvas} ${styles.kama}`}
          />
          <div className={`${styles.camada} ${styles.akali}`}>
            <Ficha id="akali" copia />
          </div>
          <div className={`${styles.camada} ${styles.borda}`} />
          <div className={`${styles.camada} ${styles.flash}`} />
        </div>
      )}
    </section>
  );
}
