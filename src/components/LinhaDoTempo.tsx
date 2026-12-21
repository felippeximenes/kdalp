import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { marcos, videos } from '../data/marcos';
import { useMedia } from '../hooks/useReducedMotion';
import { VideoLoop } from './VideoLoop';
import styles from './LinhaDoTempo.module.css';

export function LinhaDoTempo({ reduzido }: { reduzido: boolean }) {
  const { t } = useLanguage();
  const lista = useRef<HTMLDivElement>(null);
  const largo = useMedia('(min-width: 900px)');
  /** a era com o vídeo tocando; em tela larga, também a coluna aberta */
  const [aberta, setAberta] = useState(marcos.length - 1);

  // celular: as três ficam abertas, e toca a que cruza o meio da tela
  useEffect(() => {
    const eras = [...(lista.current?.children ?? [])];
    if (largo || !eras.length) return;
    const io = new IntersectionObserver(
      (entradas) => entradas.forEach((e) => e.isIntersecting && setAberta(eras.indexOf(e.target))),
      { rootMargin: '-50% 0px' },
    );
    eras.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [largo]);

  return (
    <section className={styles.tempo} id="linha-do-tempo" aria-labelledby="tempo-titulo">
      <header className={styles.topo} data-revelar>
        <div>
          <p className="rotulo">{t.tempo.rotulo}</p>
          <h2 className="cromo" id="tempo-titulo">
            {t.tempo.titulo} <em className="cromo-rosa">{t.tempo.tituloEm}</em>
          </h2>
        </div>
        <p className={styles.apoio}>{largo ? t.tempo.apoio : t.tempo.apoioToque}</p>
      </header>

      <div ref={lista} className={styles.eras}>
        {marcos.map((m, i) => {
          const txt = t.tempo.marcos[i];
          if (!txt) return null;
          const abrir = () => setAberta(i);
          return (
            <article
              key={m.era}
              className={styles.era}
              data-era={m.era}
              data-aberta={!largo || i === aberta}
              onMouseEnter={largo ? abrir : undefined}
            >
              <VideoLoop
                base={`/media/eras/${videos[m.era]}`}
                reduzido={reduzido}
                ativo={i === aberta}
              />
              <span className={`cromo ${styles.ano}`} aria-hidden="true">
                {m.ano}
              </span>
              <span className={styles.nome} aria-hidden="true">
                {t.tempo.eras[m.era]}
              </span>
              <div className={styles.corpo} id={`era-${m.era}`}>
                <p className={styles.data}>{txt.data}</p>
                <h3 className="cromo">{txt.titulo}</h3>
                <p>{txt.texto}</p>
              </div>
              <button
                type="button"
                aria-label={t.tempo.eras[m.era]}
                aria-expanded={!largo || i === aberta}
                aria-controls={`era-${m.era}`}
                onFocus={largo ? abrir : undefined}
                onClick={(e) =>
                  largo
                    ? abrir()
                    : // já está aberta: o toque só a leva para o meio da tela, onde o vídeo toca
                      e.currentTarget.scrollIntoView({
                        block: 'center',
                        behavior: reduzido ? 'auto' : 'smooth',
                      })
                }
              />
            </article>
          );
        })}
      </div>
    </section>
  );
}
