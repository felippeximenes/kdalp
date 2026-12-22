import { AMOSTRA, DESFOQUES, MOSTRUARIO } from '../../hooks/ensaiar';
import styles from './Mostruario.module.css';

const Foto = () => <img src={`${AMOSTRA}.jpg`} alt="" />;
const Video = () => <video src={`${AMOSTRA}.mp4`} autoPlay muted loop playsInline />;

/** Uma peça de cada efeito que as seções usam ao entrar: recorte, canto arredondado, máscara e
 *  transparência, em foto, vídeo, texto e gradiente. O Chrome compila cada combinação na primeira vez que a
 *  desenha e trava a tela por até 100 ms. Parado sob a tela de carregamento, o mostruário deixa todas
 *  prontas. O que é próprio de uma cena fica no ensaio dela (hooks/ensaiar.ts). */
export function Mostruario() {
  return (
    <div id={MOSTRUARIO} className={styles.mostruario} aria-hidden="true">
      {/* cortadas em cima, inteiras e cortadas embaixo: na borda da tela o shader é outro */}
      {[styles.topo, styles.meio, styles.base].map((lugar) => (
        <div key={lugar} className={`${styles.fila} ${lugar}`}>
          {/* no pixel inteiro e fora dele, como no meio de uma animação */}
          {['', styles.solta].map((modo) => [
            <div key={`redondo${modo}`} className={`${styles.redondo} ${modo}`}>
              <Foto />
              <b className="cromo">K/DA</b>
            </div>,
            <div key={`cor${modo}`} className={`${styles.redondo} ${styles.cor} ${modo}`}>
              <Foto />
            </div>,
          ])}
          <div className={styles.radial}>
            <div className={styles.moldura}>
              <Foto />
            </div>
          </div>
          <div className={styles.meia}>
            <Foto />
            <b className="cromo">K/DA</b>
          </div>
          <div className={styles.disco} />
        </div>
      ))}
      {/* o vídeo e o gradiente cobrem o canto arredondado ou ficam 1px aquém: dois shaders */}
      <div className={`${styles.fila} ${styles.videos}`}>
        {['', styles.aquem].map((modo) => [
          <div key={`redondo${modo}`} className={`${styles.redondo} ${modo}`}>
            <Video />
          </div>,
          <div key={`cor${modo}`} className={`${styles.redondo} ${styles.cor} ${modo}`}>
            <Video />
          </div>,
        ])}
        <div className={`${styles.redondo} ${styles.aquem}`} />
        <div className={styles.solta}>
          <Video />
        </div>
        <div className={styles.meia}>
          <Video />
        </div>
      </div>
      <div className={`${styles.fila} ${styles.desfoques}`}>
        {DESFOQUES.map((raio) => (
          <div key={raio} style={{ filter: `blur(${raio}px)` }}>
            <Foto />
          </div>
        ))}
      </div>
      {/* a capa do EP: texto sombreado sobre o vídeo */}
      <div className={`${styles.redondo} ${styles.cartao}`}>
        <Video />
        <b className="cromo">K/DA</b>
      </div>
    </div>
  );
}
