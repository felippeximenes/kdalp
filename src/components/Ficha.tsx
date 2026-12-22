import type { CSSProperties } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { linkClipe, personagens, tempo, type PersonagemId } from '../data/personagens';
import { ResponsiveImage } from './ResponsiveImage';
import styles from './AsQuatro.module.css';

/** A ficha de tela cheia. `copia`: só para os olhos, usada nas camadas do Rasante */
export function Ficha({ id, copia = false }: { id: PersonagemId; copia?: boolean }) {
  const { t } = useLanguage();
  const i = personagens.findIndex((x) => x.id === id);
  const p = personagens[i];
  if (!p) return null;
  const txt = t.quatro.personagens[id];
  const cores = {
    '--bg': p.cores.bg,
    '--a1': p.cores.a1,
    '--a2': p.cores.a2,
    '--fg': p.cores.fg,
    '--foco': p.foco,
  } as CSSProperties;
  return (
    <article
      className={`${styles.ficha} ${i % 2 ? styles.direita : ''}`}
      style={cores}
      aria-hidden={copia || undefined}
    >
      <div className={styles.retrato}>
        <ResponsiveImage
          nome={`retrato-${id}`}
          formato="retrato"
          alt={copia ? '' : txt.retratoAlt}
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
          tabIndex={copia ? -1 : undefined}
        >
          {t.verNoClipe} · {tempo(p.momento)}
        </a>
      </div>
    </article>
  );
}
