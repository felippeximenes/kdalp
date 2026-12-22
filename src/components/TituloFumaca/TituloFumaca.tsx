import { Fragment, useEffect, useId, useRef } from 'react';
import { aoRedimensionar } from '../../hooks/aoRedimensionar';
import { ensaiar } from '../../hooks/ensaiar';
import styles from './TituloFumaca.module.css';

const DUR = 900; // ms de cada letra
const STAG = 110; // de uma letra para a próxima
const ATRASO = 250;
const VOLTA = 500; // a fumaça se desfaz inteira nesse tempo

interface Letra {
  el: HTMLElement;
  tinta: HTMLElement;
  fumo: HTMLElement;
  filtro: string;
  turb: Element;
  desl: Element;
  blur: Element;
  inicio: number;
  alvo: number;
  sopro: number;
}
interface Nuvem {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  vida: number;
}

const lim = (x: number) => Math.min(1, Math.max(0, x));

/** Move letras e nuvens. O rAF só roda enquanto algo se mexe. */
function criarMotor(
  h1: HTMLElement,
  svg: Element,
  canvas: HTMLCanvasElement,
  aoTerminar?: () => void,
) {
  const cx = canvas.getContext('2d') as CanvasRenderingContext2D;
  const dpr = Math.min(devicePixelRatio, 2);
  const filtros = svg.querySelectorAll('filter');
  const letras = [...h1.querySelectorAll<HTMLElement>(`.${styles.letra}`)].flatMap((el, i) => {
    const [tinta, fumo] = el.children;
    const filtro = filtros[i];
    const [turb, desl, blur] = filtro?.children ?? [];
    if (!(tinta instanceof HTMLElement && fumo instanceof HTMLElement)) return [];
    if (!filtro || !turb || !desl || !blur) return [];
    const inicio = ATRASO + i * STAG;
    const l: Letra = {
      ...{ el, tinta, fumo, turb, desl, blur, inicio },
      ...{ filtro: `url("#${filtro.id}")`, alvo: 0, sopro: 0 },
    };
    return [l];
  });
  const total = ATRASO + (letras.length - 1) * STAG + DUR;
  let nuvens: Nuvem[] = [];
  let ativo: boolean | null = null;
  let relogio = 0; // ms da condensação: anda para a frente ou, mais rápido, para trás
  let ultimo = 0;
  let raf = 0;

  const medir = () => {
    canvas.width = canvas.clientWidth * dpr;
    canvas.height = canvas.clientHeight * dpr;
  };

  /** nuvens macias subindo da letra */
  const soprar = ({ el }: Letra, n: number) => {
    const r = el.getBoundingClientRect();
    const c = canvas.getBoundingClientRect();
    for (let k = 0; k < n; k++)
      nuvens.push({
        x: (r.left - c.left + r.width * (0.2 + Math.random() * 0.6)) * dpr,
        y: (r.top - c.top + r.height * (0.3 + Math.random() * 0.6)) * dpr,
        r: r.height * (0.25 + Math.random() * 0.35) * dpr,
        vx: (Math.random() - 0.3) * 0.6 * dpr,
        vy: -(0.4 + Math.random() * 0.9) * dpr,
        vida: 0.55 + Math.random() * 0.3,
      });
  };

  /** e: 0 = fumaça, 1 = letra pronta */
  const pintar = (l: Letra, e: number, t: number) => {
    const s = 1 - e;
    l.el.style.visibility = e > 0 ? 'visible' : 'hidden';
    l.el.style.transform = s ? `translate(${0.18 * s}em, ${0.32 * s}em) rotate(${11 * s}deg)` : '';
    l.el.style.filter = s ? l.filtro : 'none'; // pronta: sem custo de filtro
    l.el.style.opacity = String(Math.min(1, e ** 0.6 * 1.15));
    l.fumo.style.opacity = lim(1 - e * 1.25).toFixed(3);
    l.tinta.style.opacity = lim((e - 0.25) / 0.6).toFixed(3);
    // os 4 de tremor somem no fim, para a letra não pular ao assentar
    l.desl.setAttribute('scale', (70 * s * s + 4 * Math.min(1, s / 0.02)).toFixed(2));
    l.blur.setAttribute('stdDeviation', (9 * s * s).toFixed(2));
    const fx = 0.018 + 0.004 * Math.sin(t / 700 + l.inicio);
    const fy = 0.05 + 0.01 * Math.cos(t / 900 + l.inicio);
    l.turb.setAttribute('baseFrequency', `${fx.toFixed(4)} ${fy.toFixed(4)}`);
  };

  /** um quadro; `d` = duração em quadros de 60 Hz. Devolve se ainda há algo se mexendo */
  const desenhar = (agora: number, d: number) => {
    let vivo = relogio !== (ativo ? total : 0);
    for (const l of letras) {
      const e = 1 - (1 - lim((relogio - l.inicio) / DUR)) ** 3;
      if (d && e > 0 && e < 0.6 && Math.random() < 0.35 * d) soprar(l, 1);
      // o sopro do mouse sobe e assenta devagar
      l.alvo *= 0.985 ** d;
      l.sopro += (l.alvo - l.sopro) * (1 - 0.955 ** d);
      if (l.alvo < 0.002 && l.sopro < 0.002) l.alvo = l.sopro = 0;
      else vivo = true;
      pintar(l, Math.max(0, e - l.sopro * 0.7), agora);
    }
    cx.clearRect(0, 0, canvas.width, canvas.height);
    nuvens = nuvens.filter((n) => (n.vida -= 0.008 * d) > 0);
    for (const n of nuvens) {
      n.x += n.vx * d;
      n.y += n.vy * d;
      n.r += 0.35 * dpr * d;
      const g = cx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
      g.addColorStop(0, `rgba(255, 111, 143, ${0.16 * n.vida})`);
      g.addColorStop(1, 'rgba(255, 111, 143, 0)');
      cx.fillStyle = g;
      cx.beginPath();
      cx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      cx.fill();
    }
    return vivo || nuvens.length > 0;
  };

  const quadro = (agora: number) => {
    const dt = Math.max(0, agora - ultimo);
    ultimo = agora;
    const antes = relogio;
    relogio = ativo ? Math.min(total, relogio + dt) : Math.max(0, relogio - (dt * total) / VOLTA);
    raf = desenhar(agora, Math.min(dt / (1000 / 60), 3)) ? requestAnimationFrame(quadro) : 0;
    if (antes < total && relogio === total) aoTerminar?.();
  };
  const ligar = () => {
    if (raf) return;
    ultimo = performance.now();
    raf = requestAnimationFrame(quadro);
  };

  const fim = new AbortController();
  const { signal } = fim;
  if (matchMedia('(hover: hover)').matches)
    for (const l of letras)
      l.el.addEventListener(
        'pointerenter',
        () => {
          if (!ativo) return;
          l.alvo = Math.min(0.75, l.alvo + 0.5);
          soprar(l, 2);
          ligar();
        },
        { signal },
      );
  medir();
  const pararDeMedir = aoRedimensionar(canvas, medir);

  return {
    ir(novo: boolean) {
      if (ativo === null) {
        // montou ou trocou de idioma: vai direto ao estado, sem animar
        ativo = novo;
        relogio = novo ? total : 0;
        desenhar(performance.now(), 0);
      } else if (novo !== ativo) {
        ativo = novo;
        ligar();
      }
    },
    /** pinta um momento da condensação, de 0 a 1, sem animar */
    posar(p: number) {
      ativo = true;
      relogio = p * total;
      desenhar(performance.now(), 1);
    },
    parar() {
      cancelAnimationFrame(raf);
      fim.abort();
      pararDeMedir();
    },
  };
}

interface Props {
  /** em cromo */
  linha1: string;
  /** carmim, em itálico */
  linha2: string;
  /** true condensa as letras; false desfaz em fumaça */
  ativo: boolean;
  reduzido: boolean;
  /** a última letra acabou de se condensar */
  aoTerminar?: () => void;
}

/** Título que se condensa letra por letra a partir de fumaça carmim; o mouse levanta a fumaça de novo */
export function TituloFumaca({ linha1, linha2, ativo, reduzido, aoTerminar }: Props) {
  const id = useId();
  const h1 = useRef<HTMLHeadingElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const motor = useRef<ReturnType<typeof criarMotor> | null>(null);
  const terminar = useRef(aoTerminar);
  terminar.current = aoTerminar;

  useEffect(() => {
    if (reduzido || !h1.current || !svg.current || !canvas.current) return;
    const m = criarMotor(h1.current, svg.current, canvas.current, () => terminar.current?.());
    motor.current = m;
    return () => {
      m.parar();
      motor.current = null;
    };
  }, [linha1, linha2, reduzido]);

  // pré-aquece os filtros e as nuvens sob a tela de carregamento: na primeira vez o Chrome trava ao compilar
  useEffect(() => {
    const bloco = h1.current?.parentElement;
    if (reduzido || !bloco) return;
    const ctrl = new AbortController();
    let m: ReturnType<typeof criarMotor> | undefined;
    void ensaiar(
      bloco,
      8,
      (achar, i) => {
        if (!m) {
          const [titulo] = achar(styles.titulo);
          const [filtros] = achar(styles.filtros);
          const [nuvens] = achar(styles.nuvens);
          if (!titulo || !filtros || !(nuvens instanceof HTMLCanvasElement)) return;
          filtros.querySelectorAll('filter').forEach((f, k) => (f.id = `ensaio-fumaca-${k}`));
          m = criarMotor(titulo, filtros, nuvens);
        }
        m.posar(Math.min(0.995, (i + 1) / 8)); // em 1 o filtro já saiu; quase lá, o shader é outro
      },
      ctrl.signal,
      true,
    ).finally(() => m?.parar());
    return () => ctrl.abort();
  }, [reduzido]);

  useEffect(() => motor.current?.ir(ativo), [ativo, linha1, linha2, reduzido]);

  const linhas = [
    { texto: linha1, classe: styles.linha, tinta: 'cromo' },
    { texto: linha2, classe: `${styles.linha} ${styles.italico}`, tinta: 'carmim' },
  ];
  return (
    <>
      {!reduzido && (
        <>
          <canvas ref={canvas} className={styles.nuvens} aria-hidden="true" />
          <svg ref={svg} className={styles.filtros} aria-hidden="true">
            {[...(linha1 + linha2)].map((_, i) => (
              <filter key={i} id={`${id}${i}`} x="-60%" y="-60%" width="220%" height="220%">
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.018 0.05"
                  numOctaves="2"
                  seed={i * 7 + 3}
                  result="n"
                />
                <feDisplacementMap
                  in="SourceGraphic"
                  in2="n"
                  scale="0"
                  xChannelSelector="R"
                  yChannelSelector="G"
                  result="d"
                />
                <feGaussianBlur in="d" stdDeviation="0" />
              </filter>
            ))}
          </svg>
        </>
      )}
      <h1
        ref={h1}
        className={styles.titulo}
        aria-label={`${linha1} ${linha2}`}
        onCopy={(e) => {
          // as duas linhas saem como uma frase só, sem as maiúsculas do CSS nem as cópias em fumaça
          const selecao = getSelection();
          if (!selecao?.rangeCount) return;
          const trecho = selecao.getRangeAt(0);
          if (!e.currentTarget.contains(trecho.commonAncestorContainer)) return;
          const texto = trecho.cloneContents();
          texto.querySelectorAll(`.${styles.fumo}`).forEach((el) => el.remove());
          e.clipboardData.setData('text/plain', texto.textContent ?? '');
          e.preventDefault();
        }}
      >
        {linhas.map(({ texto, classe, tinta }, n) => (
          <Fragment key={tinta}>
            {n > 0 && ' '}
            <span className={classe} aria-hidden="true">
              {reduzido ? (
                <span className={`${styles.tinta} ${tinta}`}>{texto}</span>
              ) : (
                [...texto].map((letra, i) => (
                  <span key={i} className={styles.letra}>
                    <span
                      className={`${styles.tinta} ${tinta}`}
                      style={{ animationDelay: `${i * 0.12}s` }}
                    >
                      {letra}
                    </span>
                    <span className={styles.fumo} aria-hidden="true">
                      {letra}
                    </span>
                  </span>
                ))
              )}
            </span>
          </Fragment>
        ))}
      </h1>
    </>
  );
}
