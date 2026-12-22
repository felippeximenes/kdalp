import { useRef, useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { PLATAFORMAS_EP, linkExterno } from '../data/links';
import { useEnsaio } from '../hooks/ensaiar';
import { IconePlataforma } from './IconePlataforma';
import { ResponsiveImage } from './ResponsiveImage';
import { VideoLoop } from './VideoLoop';
import styles from './OEp.module.css';

export function OEp({ reduzido }: { reduzido: boolean }) {
  const { t } = useLanguage();
  const [ativa, setAtiva] = useState(0);
  const secao = useRef<HTMLElement>(null);
  useEnsaio(secao, reduzido);

  return (
    <section ref={secao} className={`secao ${styles.ep}`} id="ep" aria-labelledby="ep-titulo">
      <div className={styles.palco}>
        <div className={styles.anel} aria-hidden="true">
          <svg viewBox="-12 -12 604 604">
            <path id="ep-volta" d="M20 290a270 270 0 1 1 540 0a270 270 0 1 1 -540 0" fill="none" />
            <text>
              {/* 1696 = a volta inteira: o texto fecha o círculo sem sobra */}
              <textPath href="#ep-volta" textLength="1690">
                {'FIRESTARTER · EP · 21.10.2026 · '.repeat(3)}
              </textPath>
            </text>
          </svg>
        </div>
        <div className={styles.disco} aria-hidden="true">
          {/* 1:11: asas de fogo, no selo do vinil */}
          <ResponsiveImage nome="cap2-ignicao" alt="" sizes="(min-width: 900px) 12vw, 25vw" />
        </div>
        <div className={styles.capa}>
          {/* 2:24 a 2:27 do clipe, em vai e volta */}
          <VideoLoop base="/media/ep/capa-ep" reduzido={reduzido} rotulo={t.ep.capaAlt} />
          <p aria-hidden="true">
            <span className="cromo">
              Fire
              <br />
              starter
            </span>
            <small>EP · 2026</small>
          </p>
        </div>
      </div>

      <div className={styles.info}>
        <header data-revelar>
          <p className="rotulo">{t.ep.rotulo}</p>
          <h2 className="cromo" id="ep-titulo">
            {t.ep.titulo} <em className="carmim">{t.ep.tituloEm}</em>
          </h2>
          <p>{t.ep.texto}</p>
        </header>

        <ol className={styles.faixas}>
          {t.ep.faixas.map((f, i) => (
            <li key={f.nome}>
              <button type="button" aria-pressed={i === ativa} onClick={() => setAtiva(i)}>
                <span className={styles.numero}>{String(i + 1).padStart(2, '0')}</span>
                <span className={styles.faixa}>
                  <span className={styles.nome}>{f.nome}</span>{' '}
                  <span className={styles.quem}>{f.quem}</span>
                  <span className={styles.notaFaixa}>{f.nota}</span>
                </span>
                {i === ativa && (
                  <span className={styles.equalizador} aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </span>
                )}
              </button>
            </li>
          ))}
        </ol>

        <div className={styles.ouvir}>
          <p className="rotulo">{t.ep.ouca}</p>
          <div className={styles.plataformas}>
            {PLATAFORMAS_EP.map(({ id, nome, url }) => (
              <a key={id} {...linkExterno(url)} aria-label={`${t.ep.ouvirNo} ${nome}`}>
                <IconePlataforma id={id} />
                {nome}
              </a>
            ))}
          </div>
          <p className={styles.notaLinks}>{t.ep.nota}</p>
        </div>
      </div>
    </section>
  );
}
