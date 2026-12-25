import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { useLanguage } from '../i18n/LanguageContext';
import { aoRedimensionar } from '../hooks/aoRedimensionar';
import { ensaiar } from '../hooks/ensaiar';
import { ocioso } from '../hooks/ocioso';
import { WEBGL } from '../hooks/webgl';
import type { CoracaoCena } from './Coracao.cena';
import styles from './Coracao.module.css';

const HOVER = matchMedia('(hover: hover)').matches;

// tempos do desenho, em segundos: o neon fecha o coração e o fogo sobe da ponta até o topo
const TRACO = 1.1;
const FOGO_INICIO = 1;
const FOGO = 2.4;

const { clamp } = gsap.utils;
const desacelera = (x: number) => 1 - (1 - clamp(0, 1, x)) ** 3;
/** o smoothstep do GLSL */
const suave = (a: number, b: number, v: number) => {
  const x = clamp(0, 1, (v - a) / (b - a));
  return x * x * (3 - 2 * x);
};

/** interlúdio: o coração do charme da Ahri se desenha no ar, pega fogo e dispara contra a tela */
export function Coracao({ reduzido }: { reduzido: boolean }) {
  const { t } = useLanguage();
  const estatico = reduzido || !WEBGL;
  const secao = useRef<HTMLElement>(null);
  const rotulo = useRef<HTMLParagraphElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const clarao = useRef<HTMLDivElement>(null);
  const frase = useRef<HTMLParagraphElement>(null);
  const cena = useRef<CoracaoCena | null>(null);
  const [perto, setPerto] = useState(false);

  // o three.js e a cena vêm algumas telas antes, para a montagem não cair na chegada
  useEffect(() => {
    if (!WEBGL || !secao.current) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return;
        setPerto(true);
        io.disconnect();
      },
      { rootMargin: '300% 0px' },
    );
    io.observe(secao.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const cv = canvas.current;
    if (!perto || !cv) return;
    let vivo = true;
    const pararDeMedir = aoRedimensionar(cv, (w, h) => cena.current?.medir(w, h));
    ocioso()
      .then(() => import('./Coracao.cena'))
      .then(async ({ criarCoracao, PRONTO }) => {
        const c = await criarCoracao(cv);
        if (!vivo) return c.dispose();
        cena.current = c;
        if (reduzido) c.desenhar(PRONTO); // um quadro só
      })
      .catch((erro: unknown) => console.error('coração 3D:', erro));
    return () => {
      vivo = false;
      pararDeMedir();
      cena.current?.dispose();
      cena.current = null;
    };
  }, [perto, reduzido]);

  useGSAP(
    () => {
      const [r, cv, cl, f] = [rotulo.current, canvas.current, clarao.current, frase.current];
      if (estatico || !r || !cv || !cl || !f) return;
      const rolagem = { p: 0 };
      const mouse = { x: 0, y: 0 };
      const inclina = { x: 0, y: 0 };
      let entrou = false;
      let tempo = 0;
      let idade = 0; // segundos desde que o traço começou

      const quadro = () => {
        const { p } = rolagem;
        const passo = Math.min(gsap.ticker.deltaRatio(60), 3);
        // recua um pouco (a mão puxando) e depois dispara contra a tela
        const ida = clamp(0, 1, (p - 0.18) / 0.7);

        r.style.opacity = `${1 - suave(0.04, 0.2, p)}`;
        cl.style.opacity = `${suave(0.5, 0.8, p) * (1 - suave(0.84, 0.98, p))}`;
        f.style.opacity = `${Math.max(1 - suave(0.04, 0.2, p), suave(0.86, 0.98, p))}`;
        // invisível no meio do caminho, a frase muda de lugar: volta no centro
        f.toggleAttribute('data-centro', p > 0.5);
        f.style.scale = p > 0.5 ? `${1.1 - 0.1 * suave(0.86, 1, p)}` : '';
        const visivel = 1 - suave(0.86, 0.97, p);
        cv.style.opacity = `${visivel}`;

        const c = cena.current;
        if (!c) return;
        tempo += passo / 60;
        if (entrou || p > 0) {
          // rolou antes de o traço fechar: completa na hora. Só falta o fogo: no empurrão ele se apressa
          if (p > 0.05 && idade < TRACO) idade = FOGO_INICIO + FOGO;
          const pressa = ida > 0 && idade < FOGO_INICIO + FOGO ? 4 : 1;
          idade += (passo / 60) * pressa;
        }
        if (!visivel) return;
        const ritmo = 1 - 0.95 ** passo;
        inclina.x += (mouse.y * 0.35 - inclina.x) * ritmo;
        inclina.y += (mouse.x * 0.5 - inclina.y) * ritmo;
        const recuo = 1 - 0.08 * Math.sin(Math.PI * suave(0.05, 0.22, p));
        const pulso = idade < TRACO ? 1 : 1 + 0.08 * Math.sin(idade * 3.2);
        c.desenhar({
          tempo,
          traco: desacelera(idade / TRACO),
          fogo: 1.15 * desacelera((idade - FOGO_INICIO) / FOGO),
          brilho: pulso * (1 + ida * 0.6),
          escala:
            recuo * 7.5 ** (ida * ida * (1.6 - 0.6 * ida)) * (1 + 0.015 * Math.sin(tempo * 2.1)),
          giro: [inclina.x * (1 - ida), inclina.y * (1 - ida), -0.25 * ida ** 1.5],
          fagulhas: clamp(0, 0.9, idade - 0.6),
          passo,
        });
      };

      const aoMover = (e: PointerEvent) => {
        mouse.x = e.clientX / innerWidth - 0.5;
        mouse.y = e.clientY / innerHeight - 0.5;
      };
      if (HOVER) addEventListener('pointermove', aoMover, { passive: true });

      // 0–1 enquanto o palco está preso
      gsap.to(rolagem, {
        p: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: secao.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: true,
        },
      });
      gsap.timeline({
        scrollTrigger: {
          trigger: secao.current,
          start: 'top 50%',
          onEnter: () => (entrou = true),
        },
      });
      // só desenha com a seção na tela
      gsap.timeline({
        scrollTrigger: {
          trigger: secao.current,
          start: 'top bottom',
          end: 'bottom top',
          onToggle: ({ isActive }) =>
            isActive ? gsap.ticker.add(quadro) : gsap.ticker.remove(quadro),
        },
      });
      return () => {
        gsap.ticker.remove(quadro);
        removeEventListener('pointermove', aoMover);
        for (const el of [r, cv, cl, f]) el.removeAttribute('style');
        f.removeAttribute('data-centro');
      };
    },
    { scope: secao, dependencies: [estatico], revertOnUpdate: true },
  );

  // pré-aquece sob o preloader a mistura do palco com a página e o clarão
  useEffect(() => {
    if (estatico || !secao.current) return;
    const ctrl = new AbortController();
    void ensaiar(
      secao.current,
      2,
      (achar) => achar(styles.clarao).forEach((el) => (el.style.opacity = '0.5')),
      ctrl.signal,
    );
    return () => ctrl.abort();
  }, [estatico]);

  return (
    <section
      ref={secao}
      className={`${styles.coracao} ${estatico ? styles.parado : ''}`}
      id="coracao"
    >
      <div className={styles.palco}>
        {WEBGL && <canvas ref={canvas} className={styles.canvas} aria-hidden="true" />}
        {!estatico && <div ref={clarao} className={styles.clarao} aria-hidden="true" />}
        <p ref={rotulo} className={`rotulo ${styles.rotulo}`}>
          {t.coracao.rotulo}
        </p>
        {/* antes do empurrão aparece a primeira; depois do clarão, a segunda (parado: as duas juntas) */}
        <p ref={frase} className={styles.frase}>
          <span className={styles.antes}>{t.coracao.fraseAntes}</span>{' '}
          <span className={styles.depois}>{t.coracao.fraseDepois}</span>
        </p>
      </div>
    </section>
  );
}
