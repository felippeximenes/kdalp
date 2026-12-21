import { useEffect, useRef } from 'react';
import { WEBGL } from '../../hooks/webgl';
import styles from './Fumaca.module.css';

const FRACO = innerWidth <= 768 && navigator.hardwareConcurrency <= 4;

/** fumaça de fundo da página inteira: anda com a rolagem e quase para quando ela para */
/** `ligar`: o vídeo do hero já baixou. O three.js vem depois dele, e o shader compila ainda sob o preloader,
 *  que leva mais de 1 s para sair: a compilação não cai no meio da rolagem nem atrasa o download do hero */
export function Fumaca({ reduzido, ligar }: { reduzido: boolean; ligar: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const parada = reduzido || !WEBGL || FRACO;

  useEffect(() => {
    const cv = canvas.current;
    if (parada || !ligar || !cv) return;
    let vivo = true;
    let limpar: (() => void) | undefined;
    import('./cena')
      .then(async ({ criarFumaca }) => {
        const desligar = await criarFumaca(cv);
        if (vivo) limpar = desligar;
        else desligar();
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
