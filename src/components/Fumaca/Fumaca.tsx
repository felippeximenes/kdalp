import { useEffect, useRef, useState } from 'react';
import { WEBGL } from '../../hooks/webgl';
import styles from './Fumaca.module.css';

const FRACO = innerWidth <= 768 && navigator.hardwareConcurrency <= 4;

/** fumaça de fundo da página inteira: anda com a rolagem e quase para quando ela para */
export function Fumaca({ reduzido }: { reduzido: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const parada = reduzido || !WEBGL || FRACO;
  const [ligar, setLigar] = useState(false);

  // o shader (e o three.js) só baixa quando o hero, que cobre a tela, já está pela metade
  useEffect(() => {
    if (parada || ligar) return;
    const conferir = () => {
      if (scrollY > innerHeight * 2) setLigar(true);
    };
    conferir();
    addEventListener('scroll', conferir, { passive: true });
    return () => removeEventListener('scroll', conferir);
  }, [parada, ligar]);

  useEffect(() => {
    const cv = canvas.current;
    if (parada || !ligar || !cv) return;
    let vivo = true;
    let limpar: (() => void) | undefined;
    import('./cena')
      .then(({ criarFumaca }) => {
        if (vivo) limpar = criarFumaca(cv);
      })
      .catch((erro: unknown) => console.error('fumaça:', erro));
    return () => {
      vivo = false;
      limpar?.();
    };
  }, [parada, ligar]);

  return (
    <div className={styles.fumaca} aria-hidden="true">
      {!parada && <canvas ref={canvas} />}
    </div>
  );
}
