import { Fragment, useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { DESFOQUES, ensaiar, useEnsaio } from '../hooks/ensaiar';
import { useLanguage } from '../i18n/LanguageContext';
import { personagens } from '../data/personagens';
import { CaixaoKaisa } from './CaixaoKaisa/CaixaoKaisa';
import { Ficha } from './Ficha';
import { Rasante } from './Rasante/Rasante';
import { Troca } from './Troca';
import styles from './AsQuatro.module.css';

export function AsQuatro({ reduzido }: { reduzido: boolean }) {
  const { t } = useLanguage();
  const secao = useRef<HTMLElement>(null);
  const cabeca = useRef<HTMLElement>(null);
  useEnsaio(cabeca, reduzido);

  // rack focus: o retrato entra desfocado e já está nítido antes de chegar ao meio da tela
  // (antes ia até 35%: no celular, o retrato de 70svh passava quase todo desfocado)
  // só as fichas de verdade: as cópias do Rasante já nascem nítidas
  useGSAP(
    () => {
      if (reduzido) return;
      gsap.utils
        .toArray<HTMLElement>(`.${styles.quatro} > .${styles.ficha} > .${styles.retrato}`)
        // a da Ahri continua a Troca e a da Akali entra pelo Rasante: as duas já nascem nítidas
        .filter((_, i) => !['ahri', 'akali'].includes(personagens[i]?.id ?? ''))
        .forEach((r) =>
          gsap.from(r, {
            filter: 'blur(10px)',
            scale: 1.06,
            ease: 'none',
            scrollTrigger: { trigger: r, start: 'top bottom', end: 'top 65%', scrub: true },
          }),
        );
    },
    { scope: secao, dependencies: [reduzido], revertOnUpdate: true },
  );

  // pré-aquece esse desfoque sob o preloader (a compilação serve para todas as fichas)
  useEffect(() => {
    const ficha = secao.current?.querySelector<HTMLElement>(`.${styles.ficha}`);
    if (reduzido || !ficha) return;
    const ctrl = new AbortController();
    void ensaiar(
      ficha,
      DESFOQUES.length,
      (achar, i) =>
        achar(styles.retrato).forEach((el) =>
          Object.assign(el.style, { filter: `blur(${DESFOQUES[i]}px)`, transform: 'scale(1.03)' }),
        ),
      ctrl.signal,
    );
    return () => ctrl.abort();
  }, [reduzido]);

  return (
    <section ref={secao} className={styles.quatro} id="as-quatro" aria-labelledby="quatro-titulo">
      <header ref={cabeca} className={`cabecalho emenda-base ${styles.cabeca}`}>
        <p className="rotulo">{t.quatro.rotulo}</p>
        <h2 className="cromo" id="quatro-titulo">
          {t.quatro.titulo}
        </h2>
      </header>

      {personagens.map((p) => (
        <Fragment key={p.id}>
          {/* 1:02: a chama passa da Evelynn para a Ahri */}
          {p.id === 'ahri' && <Troca reduzido={reduzido} />}
          {/* 1:55: Akali passa de skate e corta a ficha da Ahri */}
          {p.id === 'akali' && <Rasante reduzido={reduzido} />}
          {/* 0:50: o caixão se abre e revela a Kai’Sa */}
          {p.id === 'kaisa' && <CaixaoKaisa reduzido={reduzido} />}
          <Ficha id={p.id} />
        </Fragment>
      ))}
    </section>
  );
}
