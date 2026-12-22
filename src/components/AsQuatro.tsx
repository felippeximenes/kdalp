import { Fragment, useRef, type CSSProperties } from 'react';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { useLanguage } from '../i18n/LanguageContext';
import { linkClipe, personagens, tempo } from '../data/personagens';
import { CaixaoKaisa } from './CaixaoKaisa/CaixaoKaisa';
import { ResponsiveImage } from './ResponsiveImage';
import { Troca } from './Troca';
import styles from './AsQuatro.module.css';

export function AsQuatro({ reduzido }: { reduzido: boolean }) {
  const { t } = useLanguage();
  const secao = useRef<HTMLElement>(null);

  // rack focus: o retrato entra desfocado e já está nítido antes de chegar ao meio da tela
  // (antes ia até 35%: no celular, o retrato de 70svh passava quase todo desfocado)
  useGSAP(
    () => {
      if (reduzido) return;
      gsap.utils.toArray<HTMLElement>(`.${styles.retrato}`).forEach((r) =>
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

  return (
    <section ref={secao} className={styles.quatro} id="as-quatro" aria-labelledby="quatro-titulo">
      <header className={`cabecalho emenda-base ${styles.cabeca}`}>
        <p className="rotulo">{t.quatro.rotulo}</p>
        <h2 className="cromo" id="quatro-titulo">
          {t.quatro.titulo}
        </h2>
      </header>

      {personagens.map((p, i) => {
        const txt = t.quatro.personagens[p.id];
        const cores = {
          '--bg': p.cores.bg,
          '--a1': p.cores.a1,
          '--a2': p.cores.a2,
          '--fg': p.cores.fg,
          '--foco': p.foco,
        } as CSSProperties;
        return (
          <Fragment key={p.id}>
            {/* 1:02: a chama passa da Evelynn para a Ahri */}
            {p.id === 'ahri' && <Troca reduzido={reduzido} />}
            {/* 0:50: o caixão se abre e revela a Kai’Sa */}
            {p.id === 'kaisa' && <CaixaoKaisa reduzido={reduzido} />}
            <article className={`${styles.ficha} ${i % 2 ? styles.direita : ''}`} style={cores}>
              <div className={styles.retrato}>
                <ResponsiveImage
                  nome={`retrato-${p.id}`}
                  formato="retrato"
                  alt={txt.retratoAlt}
                  sizes="(min-width: 900px) 55vw, 100vw"
                  loading="eager"
                />
              </div>
              <div className={styles.info}>
                <p className="rotulo">
                  {String(i + 1).padStart(2, '0')} · {txt.papel}
                </p>
                <h3 className="cromo">{p.nome}</h3>
                <p className={styles.gancho}>{txt.gancho}</p>
                <p className={styles.bio}>{txt.historia}</p>
                <dl className={styles.linhas}>
                  <div className={styles.fogo}>
                    <dt className="rotulo">{t.quatro.rotulos.fogo}</dt>
                    <dd>{txt.fogo}</dd>
                  </div>
                  <div className={styles.jogo}>
                    <dt className="rotulo">{t.quatro.rotulos.jogo}</dt>
                    <dd>{txt.jogo}</dd>
                  </div>
                </dl>
                <p className={styles.voz}>{txt.voz}</p>
                <a
                  className="pilula"
                  href={linkClipe(p.momento)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {t.verNoClipe} · {tempo(p.momento)}
                </a>
              </div>
            </article>
          </Fragment>
        );
      })}
    </section>
  );
}
