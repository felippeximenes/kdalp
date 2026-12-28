import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { useLanguage } from '../i18n/LanguageContext';
import { ensaiar } from '../hooks/ensaiar';
import { useSoltarVideo } from '../hooks/perto';
import { scrubVideo } from '../hooks/scrubVideo';
import { criarSequencia, SEQUENCIA, useSequencia } from '../hooks/sequencia';
import { useVideoInteiro } from '../hooks/videoInteiro';
import { Ficha } from './Ficha';
import ficha from './AsQuatro.module.css';
import styles from './Troca.module.css';

// all-intra, 24fps, 101 quadros: Evelynn dá lugar a Ahri. Celular: corte vertical 9:16
const MOBILE = matchMedia('(max-width: 899px)').matches;
const SRC = MOBILE ? '/media/troca/troca-mobile.mp4?v=2' : '/media/troca/troca.mp4';
// a sequência para no quadro 100, o mesmo do retrato da ficha; o vídeo já parava nele
const DURACAO = SEQUENCIA ? 99 / 24 : 4.2;
const SEQ = criarSequencia('/media/troca/seq', 101);
// o zoom segue os rostos: da Evelynn de perfil até a Ahri revelada.
// No celular o próprio corte do vídeo já os acompanha, então o foco fica parado
const FOCO = MOBILE
  ? { de: { '--x': '50%', '--y': '40%' }, ate: { '--x': '50%', '--y': '40%' } }
  : { de: { '--x': '42%', '--y': '45%' }, ate: { '--x': '50%', '--y': '40%' } };
// o vídeo tem 1920px: acima disso, menos zoom para não borrar
const ZOOM = innerWidth > 1920 ? 1.2 : 1.28; // no celular, repetido em .continua (AsQuatro.module.css)

/** em px do clipe em 4K (3840 × 1632): o quadro que a cena mostra e, dentro dele, o retrato da ficha da Ahri */
const QUADRO = SEQUENCIA || MOBILE ? { x: 1465, w: 918 } : { x: 0, w: 3840 };
const ALTURA = 1632;
const RETRATO = { x: 1363, y: 136, w: 1122, h: 1496 };

/** o transform do .zoom que põe o quadro exatamente em cima do retrato da ficha */
function encaixe(palco: HTMLElement, img: HTMLElement) {
  const p = palco.getBoundingClientRect();
  const r = img.getBoundingClientRect();
  // o object-fit: cover do retrato, com o object-position da ficha
  const k = Math.max(r.width / RETRATO.w, r.height / RETRATO.h);
  const [, foco = '0'] = getComputedStyle(img).objectPosition.split(' ');
  const x = r.left - p.left + (r.width - k * RETRATO.w) / 2;
  const y = r.top - p.top + ((r.height - k * RETRATO.h) * parseFloat(foco)) / 100;
  // o cover do quadro na cena, antes do zoom
  const base = Math.max(p.width / QUADRO.w, p.height / ALTURA);
  const scale = k / base;
  // onde o canto do quadro tem de cair, menos onde a escala em volta de 50% 40% o deixa
  const canto = (tela: number, lado: number, origem: number) =>
    origem * tela + scale * ((tela - base * lado) / 2 - origem * tela);
  return {
    scale,
    x: x - k * (RETRATO.x - QUADRO.x) - canto(p.width, QUADRO.w, 0.5),
    y: y - k * RETRATO.y - canto(p.height, ALTURA, 0.4),
  };
}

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

  // 300vh em tela cheia. Nos primeiros 150% de rolagem (0–1), o zoom aproxima e o vídeo anda (0–0,85) até a
  // Ahri revelada. Nos últimos 50%, o quadro parado vira a ficha dela: o fundo da ficha escurece em volta, o
  // quadro vai até o lugar do retrato (no celular já está nele) e o texto entra. A ficha de verdade espera
  // escondida, uma tela para cima, e ao soltar está exatamente embaixo da cópia
  useGSAP(
    () => {
      const v = video.current;
      const cv = canvasVideo.current;
      if (reduzido) return;
      const cena = cv ? SEQ.ligar(cv) : v && scrubVideo(v);
      if (!cena) return;
      const { tempo, irPara, limpar } = cena;
      const el = secao.current;
      const real = el?.nextElementSibling; // guardada antes do pin, que embrulha a cena
      const retrato = el?.querySelector<HTMLElement>(`.${ficha['so-imagem']} img`);
      if (!el || !retrato || !(real instanceof HTMLElement)) return limpar;
      real.style.marginTop = 'calc(-1 * var(--palco))';
      const final = (eixo: 'x' | 'y' | 'scale') => () => encaixe(el, retrato)[eixo];
      const largo = matchMedia('(min-width: 900px)').matches;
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
            invalidateOnRefresh: true, // o encaixe depende do tamanho da tela
            onToggle: ({ isActive }) => {
              real.style.visibility = isActive ? 'hidden' : '';
            },
          },
        })
        .fromTo(
          `.${styles.zoom}`,
          { scale: 1, ...FOCO.de },
          { scale: ZOOM, ...FOCO.ate, duration: 1, ease: 'power1.inOut' },
          0,
        )
        .fromTo(tempo, { t: 0 }, { t: DURACAO, duration: 0.85 }, 0)
        .to(
          `.${styles.zoom}`,
          {
            x: final('x'),
            y: final('y'),
            scale: final('scale'),
            duration: 0.24,
            ease: 'power2.inOut',
          },
          1,
        )
        .fromTo(`.${ficha.veu}`, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.24 }, 1)
        .fromTo(`.${styles.tela}`, { '--vinheta': 1 }, { '--vinheta': 0, duration: 0.24 }, 1)
        .fromTo(
          `.${ficha['so-texto']}`,
          { autoAlpha: 0 },
          { autoAlpha: 1, duration: 0.14, ease: 'power1.in' },
          1.06,
        )
        .fromTo(
          `.${ficha['so-texto']} .${ficha.info} > *`,
          largo ? { x: -90 } : { y: 70 },
          { x: 0, y: 0, duration: 0.2, stagger: 0.008, ease: 'power2.out' },
          1.06,
        )
        // o retrato nítido por cima do quadro do vídeo, já no mesmo lugar
        .fromTo(`.${ficha['so-imagem']}`, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.06 }, 1.25)
        .set({}, {}, 4 / 3);
      return () => {
        real.style.marginTop = real.style.visibility = '';
        limpar();
      };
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
      {!reduzido &&
        [ficha.veu, ficha['so-imagem'], ficha['so-texto']].map((camada) => (
          <div key={camada} className={`${styles.camada} ${camada}`} aria-hidden="true">
            <Ficha id="ahri" copia />
          </div>
        ))}
      {reduzido && (
        <button type="button" className={styles.tocar} onClick={tocar}>
          {t.troca.tocar}
        </button>
      )}
    </section>
  );
}
