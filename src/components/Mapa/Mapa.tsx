import { useRef, useState, type PointerEvent } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { useLanguage } from '../../i18n/LanguageContext';
import { personagens } from '../../data/personagens';
import { regioes, type RegiaoId } from '../../data/regioes';
import { ResponsiveImage } from '../ResponsiveImage';
import { ALTURA, LARGURA, caminho, centros, curvas } from './relevo';
import styles from './Mapa.module.css';

const MARCAS = ['jonia', 'shurima'] as const;
const PLANO = curvas.map((c) => caminho(c));

export function Mapa({ reduzido }: { reduzido: boolean }) {
  const { t } = useLanguage();
  const secao = useRef<HTMLElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const cursor = useRef({ x: 0, y: 0, forca: 0 });
  const [aberta, setAberta] = useState<RegiaoId>('jonia');
  const atual = t.mapa.regioes[aberta];

  // as curvas sobem uma a uma quando o mapa entra na tela
  const { contextSafe } = useGSAP(
    () => {
      if (reduzido) return;
      gsap.from('path', {
        y: 14,
        opacity: 0,
        duration: 1.2,
        ease: 'power3.out',
        stagger: 0.025,
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: svg.current, start: 'top 80%' },
      });
    },
    { scope: secao, dependencies: [reduzido], revertOnUpdate: true },
  );

  // relevo interativo: só com mouse. offsetX/Y já vêm no plano inclinado, sem desfazer a perspectiva
  const desenhar = () => {
    const { x, y, forca } = cursor.current;
    svg.current
      ?.querySelectorAll('path')
      .forEach((p, i) => curvas[i] && p.setAttribute('d', caminho(curvas[i], x, y, forca)));
  };
  const elevar = contextSafe((e: PointerEvent<HTMLDivElement>) => {
    if (reduzido || e.pointerType !== 'mouse') return;
    const { offsetX, offsetY } = e.nativeEvent;
    const { clientWidth: w, clientHeight: h } = e.currentTarget;
    gsap.to(cursor.current, {
      x: (offsetX / w) * LARGURA,
      y: (offsetY / h) * ALTURA,
      forca: 1,
      duration: 0.5,
      ease: 'power3.out',
      overwrite: true,
      onUpdate: desenhar,
    });
  });
  const baixar = contextSafe(() => {
    if (!cursor.current.forca) return;
    gsap.to(cursor.current, {
      forca: 0,
      duration: 0.8,
      ease: 'power2.out',
      overwrite: true,
      onUpdate: desenhar,
    });
  });

  return (
    <section ref={secao} className={`secao ${styles.mapa}`} id="mapa" aria-labelledby="mapa-titulo">
      <header className={styles.cabeca} data-revelar>
        <p className="rotulo">{t.mapa.rotulo}</p>
        <h2 className="cromo" id="mapa-titulo">
          {t.mapa.titulo} <em className="cromo-rosa">{t.mapa.tituloEm}</em>
        </h2>
        <p>{t.mapa.texto}</p>
      </header>

      <div className={styles.painel} data-aberta={aberta}>
        <div className={styles.veu} aria-hidden="true" />
        <div className={styles.plano} onPointerMove={elevar} onPointerLeave={baixar}>
          <svg ref={svg} viewBox={`0 0 ${LARGURA} ${ALTURA}`} fill="none" aria-hidden="true">
            {curvas.map((c, i) => (
              <path
                key={i}
                className={`${styles[c.regiao]} ${c.regiao === aberta ? styles.acesa : ''}`}
                d={PLANO[i]}
                strokeWidth={c.nivel ? 1.1 : 1.6}
                strokeOpacity={c.regiao === 'terreno' ? 0.07 : 0.85 - c.nivel * 0.08}
              />
            ))}
          </svg>
          {MARCAS.map((id) => (
            <p
              key={id}
              className={`${styles.marca} ${styles[id]} ${id === aberta ? styles.ativa : ''}`}
              style={{
                left: `${(centros[id][0] / LARGURA) * 100}%`,
                top: `${(centros[id][1] / ALTURA) * 100}%`,
              }}
            >
              <span aria-hidden="true" />
              {t.mapa.marcas[id]}
            </p>
          ))}
        </div>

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
                  sizes="64px"
                />
              ))}
          </div>
          <p className={styles.cartaoNome}>{atual.nome}</p>
          <p className={styles.cartaoQuem}>{atual.quem}</p>
        </div>
      </div>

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
    </section>
  );
}
