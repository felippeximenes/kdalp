import { useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useLanguage } from '../../i18n/LanguageContext';
import { personagens } from '../../data/personagens';
import { regioes, type RegiaoId } from '../../data/regioes';
import { ResponsiveImage } from '../ResponsiveImage';
import { Runeterra3D } from './Runeterra3D';
import styles from './Mapa.module.css';

export function Mapa({ reduzido }: { reduzido: boolean }) {
  const { t } = useLanguage();
  const [aberta, setAberta] = useState<RegiaoId>('jonia');
  const atual = t.mapa.regioes[aberta];

  return (
    <section className={`secao ${styles.mapa}`} id="mapa" aria-labelledby="mapa-titulo">
      <header className={styles.cabeca} data-revelar>
        <p className="rotulo">{t.mapa.rotulo}</p>
        <h2 className="cromo" id="mapa-titulo">
          {t.mapa.titulo} <em className="cromo-rosa">{t.mapa.tituloEm}</em>
        </h2>
        <p>{t.mapa.texto}</p>
      </header>

      <div className={styles.lista}>
        {regioes.map(({ id }) => {
          const r = t.mapa.regioes[id];
          const ativa = id === aberta;
          return (
            <div key={id} className={styles.regiao}>
              <h3>
                <button
                  type="button"
                  aria-expanded={ativa}
                  aria-controls={`regiao-${id}`}
                  onClick={() => setAberta(id)}
                >
                  {r.nome} <span>{r.quem}</span>
                </button>
              </h3>
              {/* a altura da página muda: os gatilhos das seções abaixo são medidos de novo */}
              <div
                id={`regiao-${id}`}
                className={`${styles.dobra} ${ativa ? styles.aberta : ''}`}
                onTransitionEnd={(e) => {
                  if (ativa && e.propertyName === 'grid-template-rows') ScrollTrigger.refresh();
                }}
              >
                <p>{r.texto}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className={styles.painel}>
        <Runeterra3D aberta={aberta} reduzido={reduzido} />

        <div className={styles.cartao}>
          <div>
            {regioes
              .find((r) => r.id === aberta)
              ?.rostos.map((id) => (
                <ResponsiveImage
                  key={id}
                  nome={`retrato-${id}`}
                  formato="retrato"
                  alt={personagens.find((p) => p.id === id)?.nome ?? ''}
                  sizes="88px"
                />
              ))}
          </div>
          <p className={styles.cartaoNome}>{atual.nome}</p>
          <p className={styles.cartaoQuem}>{atual.quem}</p>
        </div>
      </div>
    </section>
  );
}
