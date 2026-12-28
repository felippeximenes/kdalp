import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
  type RefObject,
} from 'react';
import type Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ocioso } from '../../hooks/ocioso';
import { WEBGL } from '../../hooks/webgl';
import { useLanguage } from '../../i18n/LanguageContext';
import type { BrasaCena } from './cena';
import styles from './Trilho.module.css';

const SECOES = [
  'retorno',
  'mapa',
  'as-quatro',
  'vozes',
  'linha-do-tempo',
  'ep',
  'alem-do-clipe',
  'feito-por-fas',
  'coracao',
  'assista',
] as const;

// por quadro de 60 fps: a gota desce devagar e sobe mais rápido
const DESCE = 0.035;
const SOBE = 0.07;

const suave = gsap.parseEase('power2.inOut');

interface Props {
  reduzido: boolean;
  /** a tela de carregamento está saindo: hora de trazer o three.js */
  ligar: boolean;
  lenis: RefObject<Lenis>;
}

/** Navegação lateral: um traço por seção e uma gota de metal em chamas que desliza até a atual */
export function Trilho({ reduzido, ligar, lenis }: Props) {
  const { t } = useLanguage();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [atual, setAtual] = useState(-1); // -1: no Hero, o trilho fica escondido
  const alvo = useRef(-1);
  const acordar = useRef<() => void>();
  const ligado = atual >= 0;

  const nomes: Record<(typeof SECOES)[number], string> = {
    retorno: t.retorno.rotulo,
    mapa: t.mapa.rotulo,
    'as-quatro': t.navegacao.quatro,
    vozes: t.navegacao.vozes,
    'linha-do-tempo': t.navegacao.tempo,
    ep: t.navegacao.ep,
    'alem-do-clipe': t.videos.rotulo,
    'feito-por-fas': t.navegacao.fas,
    coracao: t.coracao.rotulo,
    assista: t.assista.rotulo,
  };

  // A atual é a última seção cujo topo passou do meio da tela. O ScrollTrigger mede os topos uma vez, já com
  // o espaço das cenas presas: por isso useEffect, que roda depois de elas criarem os gatilhos delas
  useEffect(() => {
    const topos = SECOES.map((id) =>
      ScrollTrigger.create({ trigger: `#${id}`, start: 'top center' }),
    );
    const conferir = () => {
      alvo.current = topos.filter((st) => scrollY >= st.start).length - 1;
      setAtual(alvo.current);
      acordar.current?.();
    };
    const pagina = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: conferir,
      onRefresh: conferir,
    });
    return () => [...topos, pagina].forEach((st) => st.kill());
  }, [reduzido]);

  useEffect(() => {
    const cv = canvas.current;
    if (!ligar || !cv) return;
    let vivo = true;
    let cena: BrasaCena | undefined;
    let pos = Math.max(0, alvo.current);
    let tempo = 0;
    let forca = 0;
    let giro = 0;
    let estica = 0; // 0–0,35: alonga como gota caindo
    let passo = 0;
    let acordada = false;

    const mover = () => cv.style.setProperty('--pos', `${pos}`);

    const quadro = () => {
      passo += gsap.ticker.deltaRatio(60);
      const destino = alvo.current < 0 ? pos : alvo.current; // escondida, para onde está
      const quieta = pos === destino && estica < 0.002;
      if (quieta && alvo.current < 0) {
        gsap.ticker.remove(quadro);
        acordada = false;
        return;
      }
      if (quieta && passo < 1.9) return; // parada, o fogo vai a 30 fps
      passo = Math.min(passo, 3);
      tempo += passo / 60;

      const ritmo = (k: number) => 1 - (1 - k) ** passo;
      const antes = pos;
      pos += (destino - pos) * ritmo(destino > pos ? DESCE : SOBE);
      if (Math.abs(destino - pos) < 0.002) pos = destino;
      if (pos !== antes) mover();
      const vel = (pos - antes) / passo;
      forca += (Math.min(1, Math.abs(vel) * 6) - forca) * ritmo(0.15);
      giro += (-vel * 1.5 - giro) * ritmo(0.12); // inclina contra o movimento
      estica += (Math.min(0.35, Math.abs(vel) * 5) - estica) * ritmo(0.15);
      cena?.desenhar({
        tempo,
        forca,
        giro,
        escala: [1 - estica * 0.35, 1 + estica],
        passo,
      });
      passo = 0;
    };

    acordar.current = () => {
      if (!cena || alvo.current < 0) return;
      if (reduzido || !acordada) {
        pos = alvo.current; // aparece já no lugar
        mover();
      }
      if (reduzido || acordada) return;
      acordada = true;
      gsap.ticker.add(quadro);
    };

    mover();
    ocioso()
      .then(() => import('./cena'))
      .then(async ({ criarBrasa }) => {
        if (!vivo) return;
        const c = await criarBrasa(cv);
        if (!vivo) return c.dispose();
        cena = c;
        acordar.current?.();
      })
      .catch((erro: unknown) => console.error('brasa do trilho:', erro));
    return () => {
      vivo = false;
      acordar.current = undefined;
      gsap.ticker.remove(quadro);
      cena?.dispose();
    };
  }, [ligar, reduzido]);

  const ir = (e: MouseEvent, id: string) => {
    const secao = document.getElementById(id);
    if (!secao || e.ctrlKey || e.metaKey || e.shiftKey) return; // nova aba é com o navegador
    e.preventDefault(); // o endereço fica como está
    if (lenis.current) lenis.current.scrollTo(secao, { duration: 1.6, easing: suave });
    else secao.scrollIntoView({ behavior: reduzido ? 'auto' : 'smooth' });
    // como numa âncora comum, o Tab seguinte continua de dentro da seção
    secao.tabIndex = -1;
    secao.focus({ preventScroll: true });
  };

  // no celular, o nome da atual some sozinho (CSS); tocar no trilho o traz de volta
  const mostrarNome = (e: PointerEvent<HTMLElement>) =>
    e.currentTarget.getAnimations({ subtree: true }).forEach((a) => {
      if (a instanceof CSSAnimation) a.currentTime = 0;
    });

  return (
    <>
      <nav
        className={`${styles.trilho} ${ligado ? styles.ligado : ''}`}
        aria-label={t.navegacao.rotulo}
        onPointerDown={mostrarNome}
      >
        {SECOES.map((id, i) => (
          <a
            key={id}
            href={`#${id}`}
            className={i === atual ? styles.atual : undefined}
            aria-current={i === atual ? 'true' : undefined}
            onClick={(e) => ir(e, id)}
          >
            <span>{nomes[id]}</span>
          </a>
        ))}
      </nav>
      {/* fora do nav: a opacidade e o translate dele isolariam a mistura do canvas */}
      {WEBGL && (
        <canvas
          key={String(reduzido)} // o contexto descartado não volta no mesmo canvas
          ref={canvas}
          className={`${styles.brasa} ${ligado ? styles.ligado : ''}`}
          aria-hidden="true"
        />
      )}
    </>
  );
}
