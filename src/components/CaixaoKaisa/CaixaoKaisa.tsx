import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { useLanguage } from '../../i18n/LanguageContext';
import { CELULAR } from '../../hooks/aparelho';
import { aoRedimensionar } from '../../hooks/aoRedimensionar';
import { ensaiar } from '../../hooks/ensaiar';
import { ocioso } from '../../hooks/ocioso';
import { usePerto, useSoltarVideo } from '../../hooks/perto';
import { scrubVideo } from '../../hooks/scrubVideo';
import { criarSequencia, SEQUENCIA, useSequencia } from '../../hooks/sequencia';
import { useVideoInteiro } from '../../hooks/videoInteiro';
import { WEBGL } from '../../hooks/webgl';
import type { Cena, Pose } from './cena';
import styles from './CaixaoKaisa.module.css';

// all-intra, 24fps, 3,6s: Kai'Sa anda pelo palco. O quadro 2,35:1 cobre a tela pela altura: por
// isso o do celular ainda tem 612 linhas
const SRC = matchMedia('(max-width: 899px)').matches
  ? '/media/kaisa/kaisa-mobile.mp4?v=2'
  : '/media/kaisa/kaisa.mp4';
const DURACAO = 3.58;
const SEQ = criarSequencia('/media/kaisa/seq', 86);
// loop de 6s do palco vazio, atrás do caixão
const PALCO = matchMedia('(max-width: 899px)').matches
  ? '/media/caixao/palco-mobile.mp4'
  : '/media/caixao/palco.mp4';

const { clamp, interpolate: lerp } = gsap.utils;

/** posição horizontal da Kai'Sa no quadro (0–1): parada em 0,29 até 1,2s, depois avança até 0,365 */
const kaisaX = (t: number) => lerp(0.29, 0.365, clamp(0, 1, (t - 1.2) / 2.3));
/** altura dela em relação à do quadro */
const KAISA_ALTURA = 0.87;

// imagens que cobrem a tela: em pé, a largura vem da altura e da proporção do quadro
function Poster({ base, proporcao }: { base: string; proporcao: number }) {
  const tamanhos = `max(100vw, ${proporcao * 100}vh)`;
  const srcset = (ext: string) => `${base}-960.${ext} 960w, ${base}-1920.${ext} 1920w`;
  return (
    <picture>
      <source type="image/avif" srcSet={srcset('avif')} sizes={tamanhos} />
      <img
        className={styles.midia}
        src={`${base}-1920.webp`}
        srcSet={srcset('webp')}
        sizes={tamanhos}
        alt=""
        loading="lazy"
        decoding="async"
      />
    </picture>
  );
}

export function CaixaoKaisa({ reduzido }: { reduzido: boolean }) {
  const { t } = useLanguage();
  const estatico = reduzido || !WEBGL;
  const secao = useRef<HTMLElement>(null);
  const camada = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const tela = useRef<HTMLDivElement>(null);
  const quadro = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const canvasVideo = useRef<HTMLCanvasElement>(null);
  const videoPalco = useRef<HTMLVideoElement>(null);
  const cena = useRef<Cena | null>(null);
  const pose = useRef<Pose & { video: number; tempo: number }>({
    y: -0.12,
    trajeto: 0,
    giro: -25,
    tampa: 0,
    luz: 0,
    video: 0,
    tempo: 0,
  });
  const desenhado = useRef(-1);
  const [chegou, setChegou] = useState(false);
  const perto = usePerto(secao, 2);
  const montar = chegou && (perto || !CELULAR);
  // o loop do palco só toca com a seção a ~1,5 tela de distância
  const palco = usePerto(secao, 1.5) ? PALCO : undefined;
  const [tocando, setTocando] = useState(false);
  const inteiro = useVideoInteiro(secao, SRC, !estatico && !SEQUENCIA);
  useSequencia(secao, SEQ, !estatico && SEQUENCIA);
  useSoltarVideo(video, estatico ? SRC : inteiro);
  useSoltarVideo(videoPalco, palco);

  // aplica a pose: desenha o caixão e faz o vídeo nascer da abertura dele.
  // A Kai'Sa começa do tamanho da porta e cresce até o vídeo cobrir a tela; a máscara cresce junto
  const atualizar = () => {
    desenhado.current = gsap.ticker.frame;
    const c = cena.current;
    const el = tela.current;
    const q = quadro.current;
    const p = pose.current;
    c?.render(p);
    if (!el || !q || !c) return;
    const { clientWidth: w, clientHeight: h } = el;
    const { offsetWidth: W, offsetHeight: H } = q;
    const porta = c.abertura();
    const k = p.video;
    const a = Math.min(1, k / 0.6); // ela chega ao lugar final antes de a máscara cobrir tudo

    const u = kaisaX(p.tempo) * W;
    const fim = clamp(w - W, 0, w * (w < 900 ? 0.5 : 0.42) - u) + u;
    const escala = lerp(Math.min(1, porta.h / (KAISA_ALTURA * H)), 1, a);
    const x = lerp(porta.x, fim, a);
    const y = lerp(porta.y, h / 2, a);
    q.style.transform = `translate(${x - u * escala}px, ${y - (H * escala) / 2}px) scale(${escala})`;
    // esfuma as bordas do próprio quadro enquanto ele é menor que a tela
    q.style.setProperty('--borda', `${14 * Math.sqrt(1 - a)}%`);

    // crescimento geométrico: a máscara abre em ritmo constante aos olhos. 0.25 = parte opaca (ver CSS)
    const R = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) / 0.25;
    const raio = (r0: number) => r0 * (R / r0) ** k;
    el.style.setProperty('--x', `${x}px`);
    el.style.setProperty('--y', `${y}px`);
    el.style.setProperty('--rx', `${raio(porta.w)}px`);
    el.style.setProperty('--ry', `${raio(porta.h * 0.75)}px`);
  };

  // o caixão começa a ser montado quando "As quatro" entra na tela: bem antes do Rasante, para o trabalho
  // da GPU não cair no meio dele. No celular, só enquanto a seção está perto
  useEffect(() => {
    const quatro = secao.current?.closest('#as-quatro');
    if (estatico || !quatro) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return;
      setChegou(true);
      io.disconnect();
    });
    io.observe(quatro);
    return () => io.disconnect();
  }, [estatico]);

  useEffect(() => {
    const cv = canvas.current;
    if (estatico || !montar || !cv) return;
    let vivo = true;
    const pararDeMedir = aoRedimensionar(cv, () => {
      cena.current?.redimensionar();
      atualizar();
    });
    ocioso()
      .then(() => import('./cena'))
      .then(({ criarCena }) => criarCena(cv))
      .then((c) => {
        if (!vivo) return c.dispose();
        cena.current = c;
        atualizar();
      })
      .catch((erro: unknown) => console.error('caixão 3D:', erro));
    return () => {
      vivo = false;
      pararDeMedir();
      cena.current?.dispose();
      cena.current = null;
    };
  }, [estatico, montar]);

  // 450vh: o fundo vira o palco e o caixão entra à direita (0–10%), travessia até ficar de perfil (10–50%), a tampa abre e a luz
  // acende (50–64%); com a porta aberta a Kai'Sa aparece nela e o vídeo toma a tela, com o palco por baixo (64–86%);
  // no fim (85–100%) o preto cobre a cena sob o vídeo
  useGSAP(
    () => {
      const v = video.current;
      const cv = canvasVideo.current;
      if (estatico || !(v || cv)) return;
      const p = pose.current;
      // a posição da Kai'Sa na tela segue o quadro do vídeo, que no celular desliza até o da rolagem
      const aoDeslizar = (t: number) => {
        p.tempo = t;
        atualizar();
      };
      const quadros = cv ? SEQ.ligar(cv, 0, aoDeslizar) : v && scrubVideo(v, 0, aoDeslizar);
      if (!quadros) return;
      const { tempo, irPara, limpar } = quadros;
      // a névoa deriva com a rolagem parada: com a seção presa, desenha os quadros que a rolagem não desenhou
      const nevoa = () => {
        if (desenhado.current !== gsap.ticker.frame) cena.current?.render(p);
      };
      gsap
        .timeline({
          defaults: { ease: 'none' },
          onUpdate: () => {
            if (!CELULAR && !SEQUENCIA) p.tempo = tempo.t;
            irPara();
            atualizar();
          },
          scrollTrigger: {
            trigger: secao.current,
            start: 'top top',
            end: '+=350%',
            pin: true,
            scrub: true,
            onToggle: ({ isActive }) =>
              isActive ? gsap.ticker.add(nevoa) : gsap.ticker.remove(nevoa),
          },
        })
        .fromTo(`.${styles.palco}`, { opacity: 0 }, { opacity: 1, duration: 0.08 }, 0)
        .fromTo(camada.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.1 }, 0)
        .fromTo(p, { y: -0.12 }, { y: 0, duration: 0.1, ease: 'back.out(3)' }, 0)
        .fromTo(
          p,
          { trajeto: 0, giro: -25 },
          { trajeto: 1, giro: 425, duration: 0.4, ease: 'power1.inOut' },
          0.1,
        )
        .fromTo(
          `.${styles.texto}`,
          { autoAlpha: 0, x: 40 },
          { autoAlpha: 1, x: 0, duration: 0.2, ease: 'power2.out' },
          0.35,
        )
        .fromTo(p, { tampa: 0 }, { tampa: 100, duration: 0.14, ease: 'power1.inOut' }, 0.5)
        .fromTo(p, { luz: 0 }, { luz: 1, duration: 0.14, ease: 'power1.in' }, 0.5)
        .fromTo(tela.current, { autoAlpha: 0 }, { autoAlpha: 0.7, duration: 0.04 }, 0.62)
        // translúcido no começo, o palco e o caixão aparecem através dele; opaco quando a máscara cobre tudo
        .to(tela.current, { autoAlpha: 1, duration: 0.24, ease: 'power1.in' }, 0.7)
        .fromTo(p, { video: 0 }, { video: 1, duration: 0.22, ease: 'power1.inOut' }, 0.64)
        .fromTo(tempo, { t: 0 }, { t: DURACAO, duration: 0.36 }, 0.64)
        // enquanto o vídeo é translúcido, o que está atrás atravessa a Kai'Sa: o caixão recua antes de sumir
        .to(camada.current, { opacity: 0.4, duration: 0.15 }, 0.7)
        // o palco escurece atrás dos últimos restos de transparência
        .fromTo(`.${styles.preto}`, { opacity: 0 }, { opacity: 1, duration: 0.15 }, 0.85);
      return () => {
        gsap.ticker.remove(nevoa);
        limpar();
      };
    },
    { scope: secao, dependencies: [estatico], revertOnUpdate: true },
  );

  // pré-aquece os efeitos da cena sob o preloader: o vídeo nascendo pela máscara, por cima do caixão
  useEffect(() => {
    if (estatico || !secao.current) return;
    const ctrl = new AbortController();
    void ensaiar(
      secao.current,
      2,
      (achar, i) => {
        achar(styles.canvas).forEach((el) => (el.style.visibility = 'inherit'));
        achar(styles.tela).forEach((el) => {
          el.style.visibility = 'inherit';
          for (const [v, px] of Object.entries({ x: 500, y: 400, rx: 300, ry: 400 }))
            el.style.setProperty(`--${v}`, `${px * (1 + i)}px`);
        });
        achar(styles.quadro).forEach((el) => {
          el.style.transform = 'translate(-100px, 50px) scale(0.8)';
          el.style.setProperty('--borda', `${i ? 0 : 10}%`);
        });
        achar(styles.texto).forEach((el) =>
          Object.assign(el.style, { visibility: 'inherit', transform: 'translateX(20px)' }),
        );
      },
      ctrl.signal,
    );
    return () => ctrl.abort();
  }, [estatico]);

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
      className={styles.caixao}
      aria-labelledby="caixao-titulo"
      aria-describedby="caixao-descricao"
    >
      <p id="caixao-descricao" className="sr-only">
        {t.caixao.descricao}
      </p>
      <div className={styles.palco} aria-hidden="true">
        <Poster base="/media/caixao/poster" proporcao={1.78} />
        {!estatico && (
          <video
            ref={videoPalco}
            className={styles.midia}
            src={palco}
            autoPlay
            muted
            loop
            playsInline
          />
        )}
      </div>
      {!estatico && (
        <>
          {/* a rolagem anima a camada; o canvas é trocado a cada montagem, porque o contexto descartado não
              volta no mesmo */}
          <div ref={camada} className={styles.canvas} aria-hidden="true">
            <canvas key={String(montar)} ref={canvas} />
          </div>
          <div className={styles.preto} aria-hidden="true" />
        </>
      )}
      <div
        ref={tela}
        className={`vinheta ${styles.tela} ${estatico ? styles.parado : styles.funde}`}
      >
        <div ref={quadro} className={styles.quadro}>
          <Poster base={`/media/kaisa/${estatico ? 'fim' : 'poster'}`} proporcao={2.35} />
          {SEQUENCIA && !estatico && (
            <canvas
              ref={canvasVideo}
              className={styles.midia}
              width={1440}
              height={612}
              aria-hidden="true"
            />
          )}
          {(estatico ? tocando : !SEQUENCIA) && (
            <video
              ref={video}
              className={styles.midia}
              src={estatico ? SRC : inteiro}
              muted
              playsInline
              preload="auto"
              autoPlay={estatico}
              aria-hidden="true"
            />
          )}
        </div>
      </div>
      {/* sem minutagem nem título na tela, como nas outras passagens: o título fica só para leitores de tela */}
      <h2 id="caixao-titulo" className="sr-only">
        {t.caixao.titulo}
      </h2>
      <div className={styles.texto}>
        {estatico && (
          <button type="button" className={styles.tocar} onClick={tocar}>
            {t.troca.tocar}
          </button>
        )}
      </div>
    </section>
  );
}
