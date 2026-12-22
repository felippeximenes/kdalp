import { useEffect, useRef } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ensaiar } from '../hooks/ensaiar';
import { useLanguage } from '../i18n/LanguageContext';
import styles from './Retorno.module.css';

const normalizar = (w: string) => w.toLowerCase().replace(/[^\p{L}]/gu, '');

export function Retorno({ reduzido }: { reduzido: boolean }) {
  const { t, idioma } = useLanguage();
  const secao = useRef<HTMLElement>(null);
  const texto = useRef<HTMLParagraphElement>(null);
  const chaves = t.retorno.palavrasChave.map(normalizar);

  // palavras acendem com o scroll
  useGSAP(
    () => {
      const p = texto.current;
      if (reduzido || !p) return;
      const palavras = [...p.querySelectorAll<HTMLElement>(`.${styles.w}`)];
      ScrollTrigger.create({
        trigger: p,
        start: 'top 75%',
        end: 'bottom 40%',
        scrub: true,
        onUpdate: (s) => {
          const n = Math.round(s.progress * palavras.length);
          palavras.forEach((w, i) => w.classList.toggle(styles.aceso as string, i < n));
        },
      });
    },
    { scope: secao, dependencies: [reduzido, idioma], revertOnUpdate: true },
  );

  // pré-aquece os textos: título pela máscara e palavras acesas, com o brilho carmim
  useEffect(() => {
    if (reduzido || !secao.current) return;
    const ctrl = new AbortController();
    void ensaiar(
      secao.current,
      1,
      (achar) => {
        achar(styles.w).forEach((el, i) => el.classList.toggle(styles.aceso as string, i % 2 > 0));
        achar(styles.kw).forEach((el) => el.classList.add(styles.aceso as string));
        achar('cromo').forEach((el) => (el.style.clipPath = 'inset(20% -10% -20% -10%)'));
      },
      ctrl.signal,
    );
    return () => ctrl.abort();
  }, [reduzido]);

  return (
    <section
      ref={secao}
      className={`emenda-topo ${styles.retorno}`}
      id="retorno"
      aria-labelledby="retorno-titulo"
    >
      <p className={`rotulo ${styles.rotulo}`}>{t.retorno.rotulo}</p>
      <h2 className="cromo" id="retorno-titulo" data-revelar>
        {t.retorno.titulo}
      </h2>
      <p ref={texto} className={styles.texto}>
        {t.retorno.texto.split(/\s+/).map((w, i) => (
          <span key={`${idioma}-${i}`}>
            <span
              className={`${styles.w} ${chaves.includes(normalizar(w)) ? styles.kw : ''} ${reduzido ? styles.aceso : ''}`}
            >
              {w}
            </span>{' '}
          </span>
        ))}
      </p>
      <dl className={styles.numeros}>
        {t.retorno.numeros.map((n) => (
          <div key={n.valor}>
            <dt>{n.legenda}</dt>
            <dd>{n.valor}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
