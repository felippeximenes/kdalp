import { useLanguage } from '../i18n/LanguageContext';
import { linkExterno } from '../data/links';
import { personagens } from '../data/personagens';
import { vozes } from '../data/vozes';
import { SetaFora } from './SetaFora';
import styles from './Vozes.module.css';

export function Vozes() {
  const { t } = useLanguage();
  return (
    <section
      className={`secao emenda-topo ${styles.vozes}`}
      id="vozes"
      aria-labelledby="vozes-titulo"
    >
      <span className={styles.numero} aria-hidden="true">
        03
      </span>
      <p className={styles.lateral} aria-hidden="true">
        {Array(3).fill(t.vozes.rotulo).join(' — ')}
      </p>

      <header className={styles.topo} data-revelar>
        <p className="rotulo">{t.vozes.rotulo}</p>
        <h2 className="cromo" id="vozes-titulo">
          {t.vozes.titulo} <em className="carmim">{t.vozes.tituloEm}</em>
        </h2>
        <p className={styles.intro}>{t.vozes.texto}</p>
      </header>

      <div className={styles.colagem}>
        {vozes.map((v, i) => {
          const personagem = personagens.find((p) => p.id === v.personagem)?.nome;
          return (
            <article key={v.foto} className={styles.voz}>
              {/* focável: pelo teclado, a foto se endireita e destaca a bio como no mouse */}
              <figure className={styles.foto} tabIndex={0}>
                <img
                  src={`/media/vozes/${v.foto}.webp`}
                  alt={v.nome}
                  width={v.largura}
                  height={v.altura}
                  loading="lazy"
                  decoding="async"
                />
                <span className={`${styles.etiqueta} ${v.desde2018 ? '' : styles.nova}`}>
                  {v.desde2018 ? t.vozes.desde : t.vozes.estreia}
                </span>
                <img
                  className={styles.selo}
                  src={`/media/vozes/${v.personagem}-faixa.webp`}
                  alt=""
                  width={760}
                  height={294}
                  loading="lazy"
                  decoding="async"
                  // o rosto da Evelynn fica à esquerda da arte
                  style={v.personagem === 'evelynn' ? { objectPosition: '25% center' } : undefined}
                />
              </figure>
              <div className={styles.bio}>
                <p className={styles.como}>
                  {String(i + 1).padStart(2, '0')} · {t.vozes.como} {personagem}
                </p>
                <h3 className="cromo">{v.nome}</h3>
                <p>{t.vozes.linhas[v.personagem].join(' ')}</p>
                <a {...linkExterno(v.perfil)} aria-label={`${t.vozes.perfil}: ${v.nome}`}>
                  {t.vozes.perfil}
                  <SetaFora />
                </a>
              </div>
            </article>
          );
        })}
      </div>
      <p className={styles.nota}>{t.vozes.nota}</p>
    </section>
  );
}
