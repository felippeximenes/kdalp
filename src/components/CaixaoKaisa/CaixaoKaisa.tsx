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
import { Ficha } from '../Ficha';
import ficha from '../AsQuatro.module.css';
import type { Cena, Pose } from './cena';
import styles from './CaixaoKaisa.module.css';

// all-intra, 60 fps (24 no do celular), 5,5s (50,5 a 56,0 s do clipe): Kai'Sa anda pelo palco, até o close dos óculos. O quadro 2,35:1 cobre a tela pela altura: por
// isso o do celular ainda tem 612 linhas
const SRC = matchMedia('(max-width: 899px)').matches
  ? '/media/kaisa/kaisa-mobile.mp4?v=3'
  : '/media/kaisa/kaisa.mp4?v=3';
const DURACAO = 132 / 24; // o quadro 133, de OCULOS.video
// os cortes de kaisaX, a 60 fps. O quadro inteiro com 1280 linhas teria 15 MB na memória: cada imagem é só o recorte
// 9:16 em volta de kaisaX(i / 60). Se kaisaX mudar, refaça as imagens
const SEQ = criarSequencia('/media/kaisa/seq', 331, { fps: 60, cortes: [241, 316], versao: 8 });
// loop de 6s do palco vazio, atrás do caixão
const PALCO = matchMedia('(max-width: 899px)').matches
  ? '/media/caixao/palco-mobile.mp4'
  : '/media/caixao/palco.mp4';

const RECORTE = 720 / 3012; // a largura das imagens de SEQ, em fração do quadro inteiro

const { clamp, interpolate: lerp } = gsap.utils;

/** posição horizontal da Kai'Sa no quadro (0–1), por plano; os cortes são nos quadros 97 e 127 */
const kaisaX = (t: number) => {
  // a 60 fps, o plano novo entra 0,6 quadro antes: em 96,4 e 126,4. O vídeo arredonda para o quadro mais perto,
  // e lá ele entra em 96,2 e 126,2
  const q = Math.round(t * 24 + (SEQUENCIA ? 0.101 : 0.301));
  const entre = (de: number, ate: number) => clamp(0, 1, (t * 24 - de) / (ate - de));
  if (q < 97) return lerp(0.29, 0.365, entre(29, 84)); // aberto: parada, depois avança
  if (q < 127) return lerp(0.42, 0.37, entre(97, 126)); // meio corpo
  return lerp(0.665, OCULOS.video.x, entre(127, 132)); // close
};
/** altura dela em relação à do quadro */
const KAISA_ALTURA = 0.87;

/** o centro e a largura dos óculos, em fração da imagem: no último quadro do vídeo e no retrato da ficha.
 *  A fusão põe um em cima do outro */
const OCULOS = {
  video: { x: 0.582, y: 0.245, w: 0.1646 },
  retrato: { x: 0.483, y: 0.285, w: 0.696 },
};
const FOCO = 0.12; // o object-position vertical do retrato na ficha

/** onde os óculos do retrato ficam na ficha pronta, em px */
function oculosDaFicha(r: HTMLElement) {
  const k = Math.max(r.offsetWidth / 3, r.offsetHeight / 4); // o cover do retrato 3:4
  const { x, y, w } = OCULOS.retrato;
  return {
    x: r.offsetLeft + (r.offsetWidth - 3 * k) / 2 + 3 * k * x,
    y: r.offsetTop + (r.offsetHeight - 4 * k) * FOCO + 4 * k * y,
    w: 3 * k * w,
  };
}

// imagens que cobrem a tela: em pé, a largura vem da altura e da proporção do quadro
function Poster({ base, proporcao, v = '' }: { base: string; proporcao: number; v?: string }) {
  const tamanhos = `max(100vw, ${proporcao * 100}vh)`;
  const srcset = (ext: string) => `${base}-960.${ext}${v} 960w, ${base}-1920.${ext}${v} 1920w`;
  return (
    <picture>
      <source type="image/avif" srcSet={srcset('avif')} sizes={tamanhos} />
      <img
        className={styles.midia}
        src={`${base}-1920.webp${v}`}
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
  const copia = useRef<HTMLDivElement>(null);
  const lentes = useRef<HTMLDivElement>(null);
  const pose = useRef<Pose & { video: number; tempo: number; fusao: number; folga: number }>({
    y: -0.12,
    trajeto: 0,
    giro: -25,
    tampa: 0,
    luz: 0,
    video: 0,
    tempo: 0,
    fusao: 0,
    folga: 1.2,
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
    if (p.video < 1) c?.render(p); // depois o vídeo cobre tudo
    if (!el || !q || !c) return;
    const { clientWidth: w, clientHeight: h } = el;
    const { offsetWidth: W, offsetHeight: H } = q;
    const porta = c.abertura();
    const k = p.video;
    const a = Math.min(1, k / 0.6); // ela chega ao lugar final antes de a máscara cobrir tudo

    const u = kaisaX(p.tempo) * W;
    if (canvasVideo.current)
      canvasVideo.current.style.transform = `translateX(${u - (W * RECORTE) / 2}px)`;
    const fim = clamp(w - W, 0, w * (w < 900 ? 0.5 : 0.42) - u) + u;
    const escala = lerp(Math.min(1, porta.h / (KAISA_ALTURA * H)), 1, a);
    const x = lerp(porta.x, fim, a);
    const y = lerp(porta.y, h / 2, a);
    q.style.transform = `translate(${x - u * escala}px, ${y - (H * escala) / 2}px) scale(${escala})`;

    // fusão: os óculos do close vão até os do retrato, um pouco maiores (folga), e daí os dois recuam juntos
    // até o tamanho da ficha. Com a folga, nenhuma borda aparece enquanto um troca pelo outro
    const r = copia.current?.querySelector<HTMLElement>(`.${ficha.retrato}`);
    const img = r?.querySelector('img');
    if (r && img && lentes.current) {
      const ate = oculosDaFicha(r);
      const { x: ox, y: oy, w: ow } = OCULOS.video;
      const f = p.fusao;
      const s = ((p.folga * ate.w) / (ow * W)) ** f;
      const X = lerp(x + (ox * W - u) * escala, ate.x, f);
      const Y = lerp(y + (oy - 0.5) * H * escala, ate.y, f);
      if (f > 0)
        q.style.transform = `translate(${X - ox * W * s}px, ${Y - oy * H * s}px) scale(${s})`;
      img.style.transformOrigin = `${ate.x - r.offsetLeft}px ${ate.y - r.offsetTop}px`;
      img.style.transform = p.folga > 1 ? `scale(${p.folga})` : '';
      lentes.current.style.transform = `translate(${X}px, ${Y}px)`;
    }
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

  // 450vh: o caixão entra à direita (0–10%), travessia até ficar de perfil (10–50%), a tampa abre e a luz
  // acende (50–64%); com a porta aberta a Kai'Sa aparece nela e o vídeo toma a tela, com o palco por baixo (64–86%);
  // no fim (85–100%) o preto cobre a cena sob o vídeo.
  // Depois, até 650vh, o vídeo segue até o close (114%) e, nos últimos 20% da rolagem, vira a ficha: os óculos do
  // close vão até os do retrato, que já vem aparecendo por cima, com um brilho só em volta das lentes. A ficha de
  // verdade espera escondida, uma tela para cima, e ao soltar está exatamente embaixo da cópia
  useGSAP(
    () => {
      const v = video.current;
      const cv = canvasVideo.current;
      if (estatico || !(v || cv)) return;
      const p = pose.current;
      const real = secao.current?.nextElementSibling; // guardada antes do pin, que embrulha a cena
      if (!(real instanceof HTMLElement)) return;
      const largo = matchMedia('(min-width: 900px)').matches;
      // a posição da Kai'Sa na tela segue o quadro do vídeo, que no celular desliza até o da rolagem
      const aoDeslizar = (t: number) => {
        p.tempo = t;
        atualizar();
      };
      const quadros = cv ? SEQ.ligar(cv, 0, aoDeslizar) : v && scrubVideo(v, 0, aoDeslizar, 60);
      if (!quadros) return;
      const { tempo, irPara, limpar } = quadros;
      // a névoa deriva com a rolagem parada: com a seção presa, desenha os quadros que a rolagem não desenhou
      const nevoa = () => {
        if (p.video < 1 && desenhado.current !== gsap.ticker.frame) cena.current?.render(p);
      };
      real.style.marginTop = 'calc(-1 * var(--palco))';
      // o palco acende assim que a seção entra por baixo, antes de ela prender
      gsap.fromTo(
        `.${styles.palco}`,
        { opacity: 0 },
        {
          opacity: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: secao.current,
            start: 'top bottom',
            end: 'top 70%',
            scrub: true,
          },
        },
      );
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
            end: '+=500%', // 350% por unidade da timeline
            pin: true,
            scrub: true,
            onToggle: ({ isActive }) => {
              real.style.visibility = isActive ? 'hidden' : '';
              if (isActive) gsap.ticker.add(nevoa);
              else gsap.ticker.remove(nevoa);
            },
          },
        })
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
        .fromTo(tempo, { t: 0 }, { t: DURACAO, duration: 0.5 }, 0.64)
        // enquanto o vídeo é translúcido, o que está atrás atravessa a Kai'Sa: o caixão recua antes de sumir
        .to(camada.current, { opacity: 0.4, duration: 0.15 }, 0.7)
        // o palco escurece atrás dos últimos restos de transparência
        .fromTo(`.${styles.preto}`, { opacity: 0 }, { opacity: 1, duration: 0.15 }, 0.85)
        .fromTo(p, { fusao: 0 }, { fusao: 1, duration: 0.13, ease: 'power1.inOut' }, 1.14)
        .fromTo(p, { folga: 1.2 }, { folga: 1, duration: 0.12, ease: 'sine.inOut' }, 1.27)
        .fromTo(
          `.${styles.brilho}`,
          { scale: 0.3 },
          { scale: 2, duration: 0.14, ease: 'power1.out' },
          1.14,
        )
        .fromTo(`.${styles.brilho}`, { autoAlpha: 0 }, { autoAlpha: 0.55, duration: 0.08 }, 1.14)
        .fromTo(copia.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.13 }, 1.17)
        .to(`.${styles.brilho}`, { autoAlpha: 0, duration: 0.12, ease: 'power1.inOut' }, 1.26)
        .fromTo(
          `.${ficha.info}`,
          { autoAlpha: 0 },
          { autoAlpha: 1, duration: 0.08, ease: 'power1.in' },
          1.32,
        )
        .fromTo(
          `.${ficha.info} > *`,
          largo ? { x: -90 } : { y: 70 },
          { x: 0, y: 0, duration: 0.09, stagger: 0.002, ease: 'power2.out' },
          1.32,
        )
        .set({}, {}, 500 / 350);
      return () => {
        real.style.marginTop = real.style.visibility = '';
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

  // parado, no celular: o recorte acompanha a Kai'Sa nos três planos
  useEffect(() => {
    const v = video.current;
    if (!estatico || !tocando || !v) return;
    const seguir = () => {
      const { clientWidth: w, clientHeight: h } = v;
      const W = (h * 1920) / 816;
      if (w >= 900 || W <= w) return;
      const foco = clamp(0, 1, (kaisaX(v.currentTime) * W - w / 2) / (W - w));
      v.style.objectPosition = `${foco * 100}% 50%`;
    };
    seguir();
    gsap.ticker.add(seguir);
    return () => gsap.ticker.remove(seguir);
  }, [estatico, tocando]);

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
        <div
          ref={quadro}
          className={`${styles.quadro} ${SEQUENCIA && !estatico ? styles.recortado : ''}`}
        >
          <Poster
            base={`/media/kaisa/${estatico ? 'fim' : 'poster'}`}
            proporcao={2.35}
            v={estatico ? '?v=2' : ''}
          />
          {SEQUENCIA && !estatico && (
            <canvas
              ref={canvasVideo}
              className={styles.recorte}
              width={720}
              height={1280}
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
      {!estatico && (
        <>
          <div ref={copia} className={styles.ficha} aria-hidden="true">
            <Ficha id="kaisa" copia />
          </div>
          <div ref={lentes} className={styles.lentes} aria-hidden="true">
            <div className={styles.brilho} />
          </div>
        </>
      )}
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
