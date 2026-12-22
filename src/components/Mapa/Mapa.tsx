import { useEffect, useRef, useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ensaiar } from '../../hooks/ensaiar';
import { useLanguage } from '../../i18n/LanguageContext';
import { personagens } from '../../data/personagens';
import { regioes, type RegiaoId } from '../../data/regioes';
import { ResponsiveImage } from '../ResponsiveImage';
import { Runeterra3D } from './Runeterra3D';
import styles from './Mapa.module.css';

export function Mapa({ reduzido, ligar }: { reduzido: boolean; ligar: boolean }) {
  const { t } = useLanguage();
  const [aberta, setAberta] = useState<RegiaoId>('jonia');
  const atual = t.mapa.regioes[aberta];
  const secao = useRef<HTMLElement>(null);

  // pré-aquece textos, sombras, rostos, marcadores e a máscara do título
  useEffect(() => {
    if (reduzido || !secao.current) return;
    const ctrl = new AbortController();
    void ensaiar(
      secao.current,
      3, // o pulso dos marcadores muda a sombra a cada quadro
      (achar) => {
        achar(styles.cabeca).forEach((el) => (el.style.clipPath = 'inset(20% -10% -20% -10%)'));
        achar(styles.palco).forEach((el) => el.classList.add(styles.pronto as string));
        achar(styles.marca).forEach((el) => {
          el.style.transition = 'none';
          el.style.transform = 'translate(400px, 300px)';
        });
      },
      ctrl.signal,
    );
    return () => ctrl.abort();
  }, [reduzido]);

  return (
    <section ref={secao} className={`secao ${styles.mapa}`} id="mapa" aria-labelledby="mapa-titulo">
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
        <Runeterra3D aberta={aberta} reduzido={reduzido} ligar={ligar} />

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
