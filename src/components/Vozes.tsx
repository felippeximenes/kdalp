import { useLanguage } from '../i18n/LanguageContext';
import { linkExterno } from '../data/links';
import { personagens } from '../data/personagens';
import { vozes } from '../data/vozes';
import { SetaFora } from './SetaFora';
import styles from './Vozes.module.css';

export function Vozes() {
  const { t } = useLanguage();
  return (
    <section className="secao emenda-topo" id="vozes" aria-labelledby="vozes-titulo">
      <header className="secao-topo" data-revelar>
        <div>
          <p className="rotulo">{t.vozes.rotulo}</p>
          <h2 className="cromo" id="vozes-titulo">
            {t.vozes.titulo} <em className="cromo-rosa">{t.vozes.tituloEm}</em>
          </h2>
        </div>
        <p>{t.vozes.texto}</p>
      </header>

      <div className={styles.grade}>
        {vozes.map((v) => {
          const personagem = personagens.find((p) => p.id === v.personagem)?.nome;
          const [linha1, linha2] = t.vozes.linhas[v.personagem];
          return (
            <article key={v.foto} className={styles.cartao}>
              <div className={styles.foto}>
                <img
                  src={`/media/vozes/${v.foto}.webp`}
                  alt={v.nome}
                  width={620}
                  height={662}
                  loading="lazy"
                  decoding="async"
                />
                <span className={`${styles.selo} ${v.desde2018 ? '' : styles.nova}`}>
                  {v.desde2018 ? t.vozes.desde : t.vozes.estreia}
                </span>
              </div>
              {/* o rosto da Evelynn fica à esquerda da arte: a legenda vai para o outro lado */}
              <div
                className={`${styles.faixa} ${v.personagem === 'evelynn' ? styles.direita : ''}`}
              >
                <img
                  src={`/media/vozes/${v.personagem}-faixa.webp`}
                  alt=""
                  width={760}
                  height={294}
                  loading="lazy"
                  decoding="async"
                />
                <p>
                  <span>{t.vozes.como}</span> {personagem}
                </p>
              </div>
              <div className={styles.texto}>
                <h3>{v.nome}</h3>
                <p>{linha1}</p>
                <p>{linha2}</p>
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
