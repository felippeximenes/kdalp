import { useEffect, useRef } from 'react';
import { pedirCalma } from '../../hooks/calma';
import { ATRASO, DUR, STAG, VOLTA } from './tempos';
import styles from './TituloFumaca.module.css';

/** nuvens: posição no título (%), tamanho (em) e início (ms) */
const NUVENS = [
  { x: 24, y: 40, em: 1.1, ms: 60 },
  { x: 44, y: 22, em: 0.9, ms: 140 },
  { x: 66, y: 38, em: 1.2, ms: 220 },
  { x: 14, y: 76, em: 1, ms: 300 },
  { x: 36, y: 68, em: 1.3, ms: 380 },
  { x: 58, y: 80, em: 1.1, ms: 470 },
  { x: 78, y: 70, em: 1.2, ms: 560 },
  { x: 92, y: 78, em: 0.9, ms: 640 },
];

/** Só opacity e transform, em camadas já pintadas: o navegador anima sem redesenhar nada */
function criarMotor(h1: HTMLElement, letras: number[], aoTerminar: () => void) {
  const total = ATRASO + (letras.reduce((a, b) => a + b) - 1) * STAG + DUR;
  let ativo: boolean | null = null;
  let anims: Animation[] = [];

  /** cada palavra leva o tempo que as letras dela levariam, uma a uma */
  const criar = () =>
    [...h1.querySelectorAll<HTMLElement>(`.${styles.palavra}`)].flatMap((palavra, i) => {
      const [nitida, fumo] = palavra.children;
      const antes = letras.slice(0, i).reduce((a, b) => a + b, 0);
      const delay = ATRASO + antes * STAG;
      const duration = ((letras[i] ?? 1) - 1) * STAG + DUR;
      const tempo = { delay, duration, endDelay: total - delay - duration, fill: 'both' } as const;
      return [
        palavra.animate(
          { transform: ['translate(0.1em, 0.24em) rotate(3deg) scale(0.97)', 'none'] },
          { ...tempo, easing: 'cubic-bezier(0.33, 1, 0.68, 1)' },
        ),
        nitida?.animate({ opacity: [0, 0, 1, 1], offset: [0, 0.12, 0.65, 1] }, tempo),
        fumo?.animate(
          {
            opacity: [0, 0.9, 0, 0],
            transform: ['scale(0.96)', 'scale(1)', 'scale(1.08)', 'scale(1.08)'],
            offset: [0, 0.18, 0.75, 1],
          },
          tempo,
        ),
      ].filter((a) => a !== undefined);
    });
  const soprar = () =>
    h1.querySelectorAll(`.${styles.nuvem}`).forEach((el, i) =>
      el.animate(
        {
          opacity: [0, 1, 0],
          transform: [
            'translate(0, 0.2em) scale(0.6)',
            'translate(0.05em, -0.1em) scale(1)',
            'translate(0.12em, -0.7em) scale(1.35)',
          ],
          offset: [0, 0.3, 1],
        },
        { delay: NUVENS[i]?.ms, duration: 1000 },
      ),
    );

  const assentar = () => {
    h1.classList.toggle(styles.pronta as string, !!ativo);
    anims.forEach((a) => a.cancel());
    anims = [];
    pedirCalma(false);
  };

  return {
    ir(novo: boolean) {
      if (novo === ativo) return;
      const montou = ativo === null;
      ativo = novo;
      if (montou) return assentar(); // ou trocou de idioma: vai direto ao estado, sem animar
      pedirCalma(true);
      if (!anims.length) {
        anims = criar();
        if (!novo) anims.forEach((a) => (a.currentTime = total));
      }
      h1.classList.remove(styles.pronta as string);
      if (!novo && !anims[0]?.currentTime) return assentar(); // desistiu antes do primeiro quadro
      anims.forEach((a) => {
        a.playbackRate = novo ? 1 : -total / VOLTA;
        a.play();
      });
      soprar();
      const [primeira] = anims; // todas acabam juntas
      if (primeira)
        primeira.onfinish = () => {
          assentar();
          if (ativo) aoTerminar();
        };
    },
    parar() {
      ativo = null;
      assentar();
    },
  };
}

interface Props {
  linha1: string;
  linha2: string;
  ativo: boolean;
  aoTerminar: () => void;
}

/** TituloFumaca no celular: palavra por palavra e sem filtros. Lá, refazer os filtros de cada letra a cada
 *  quadro derruba a animação para poucos quadros por segundo */
export function TituloPalavras({ linha1, linha2, ativo, aoTerminar }: Props) {
  const h1 = useRef<HTMLHeadingElement>(null);
  const motor = useRef<ReturnType<typeof criarMotor> | null>(null);
  const terminar = useRef(aoTerminar);
  terminar.current = aoTerminar;

  useEffect(() => {
    if (!h1.current) return;
    const m = criarMotor(h1.current, [linha1.length, linha2.length], () => terminar.current());
    motor.current = m;
    return () => {
      m.parar();
      motor.current = null;
    };
  }, [linha1, linha2]);

  useEffect(() => motor.current?.ir(ativo), [ativo, linha1, linha2]);

  const palavra = (texto: string, tinta: string) => (
    <span className={styles.palavra}>
      <span className={styles.nitida} data-texto={texto}>
        <span className={`${styles.tinta} ${tinta}`}>{texto}</span>
      </span>
      <span className={styles.fumo}>{texto}</span>
    </span>
  );
  return (
    <h1
      ref={h1}
      className={`${styles.titulo} ${styles.palavras}`}
      aria-label={`${linha1} ${linha2}`}
    >
      {NUVENS.map(({ x, y, em }) => (
        <span
          key={x}
          className={styles.nuvem}
          style={{ left: `${x}%`, top: `${y}%`, width: `${em}em`, height: `${em}em` }}
          aria-hidden="true"
        />
      ))}
      <span className={styles.linha} aria-hidden="true">
        {palavra(linha1, 'cromo')}
      </span>{' '}
      <span className={`${styles.linha} ${styles.italico}`} aria-hidden="true">
        {palavra(linha2, 'carmim')}
      </span>
    </h1>
  );
}
