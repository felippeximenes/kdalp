import { useEffect, useRef, useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { useLanguage } from '../i18n/LanguageContext';
import { eras, marcos } from '../data/marcos';
import { useMedia } from '../hooks/useReducedMotion';
import { Seta } from './Seta';
import { VideoLoop } from './VideoLoop';
import styles from './LinhaDoTempo.module.css';

const ULTIMO = marcos.length - 1;

export function LinhaDoTempo({ reduzido }: { reduzido: boolean }) {
  const { t } = useLanguage();
  const secao = useRef<HTMLElement>(null);
  const trilho = useRef<HTMLOListElement>(null);
  const gatilho = useRef<ScrollTrigger | null>(null);
  const largo = useMedia('(min-width: 900px)');
  // fixa na tela, a rolagem move o trilho; senão, rolagem lateral com snap
  const fixa = largo && !reduzido;
  const [ativo, setAtivo] = useState(0);
  /** marco sob o mouse ou com foco: só troca a era, não move o trilho */
  const [apontado, setApontado] = useState<number | null>(null);
  const era = marcos[apontado ?? ativo]?.era ?? 'pop';

  // o trilho andou: volta a valer a era do marco ativo
  useEffect(() => setApontado(null), [ativo]);

  useGSAP(
    () => {
      if (!fixa) return;
      gatilho.current = ScrollTrigger.create({
        trigger: secao.current,
        start: 'top top',
        end: `+=${ULTIMO * 55}%`,
        pin: true,
        onUpdate: (s) => setAtivo(Math.round(s.progress * ULTIMO)),
      });
      // criado depois (ao girar o tablet), precisa voltar à ordem da página para os pins abaixo somarem certo
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
      return () => {
        gatilho.current = null;
      };
    },
    { scope: secao, dependencies: [fixa], revertOnUpdate: true },
  );

  const irPara = (i: number) => {
    const k = Math.max(0, Math.min(ULTIMO, i));
    const s = gatilho.current;
    if (s) return scrollTo({ top: s.start + (s.end - s.start) * (k / ULTIMO) + 1 });
    const ol = trilho.current;
    const item = ol?.children[k] as HTMLElement | undefined;
    if (ol && item)
      ol.scrollTo({
        left: item.offsetLeft - ol.offsetLeft,
        behavior: reduzido ? 'auto' : 'smooth',
      });
  };

  // rolagem lateral: o marco ativo é o que está encaixado na borda
  const aoRolar = () => {
    const ol = trilho.current;
    const passo = (ol?.children[1] as HTMLElement | undefined)?.offsetLeft;
    const inicio = (ol?.children[0] as HTMLElement | undefined)?.offsetLeft;
    if (fixa || !ol || passo === undefined || inicio === undefined) return;
    const noFim = ol.scrollLeft >= ol.scrollWidth - ol.clientWidth - 2;
    setAtivo(noFim ? ULTIMO : Math.min(ULTIMO, Math.round(ol.scrollLeft / (passo - inicio))));
  };

  return (
    <section
      ref={secao}
      className={`${styles.tempo} ${fixa ? styles.fixa : ''}`}
      id="linha-do-tempo"
      data-era={era}
      aria-labelledby="tempo-titulo"
    >
      {eras.map((e) => (
        <div key={e.id} className={styles.era} data-era={e.id} data-acesa={e.id === era}>
          <VideoLoop base={`/media/eras/${e.video}`} reduzido={reduzido} ativo={e.id === era} />
        </div>
      ))}

      <header className={styles.topo} data-revelar>
        <div>
          <p className="rotulo">{t.tempo.rotulo}</p>
          <h2 className="cromo" id="tempo-titulo">
            {t.tempo.titulo} <em className="cromo-rosa">{t.tempo.tituloEm}</em>
          </h2>
          <p className={styles.nomeEra}>{t.tempo.eras[era]}</p>
        </div>
        <div className={styles.setas}>
          <button
            type="button"
            className="botao-seta"
            aria-label={t.tempo.anterior}
            disabled={ativo === 0}
            onClick={() => irPara(ativo - 1)}
          >
            <Seta para="esquerda" />
          </button>
          <button
            type="button"
            className="botao-seta"
            aria-label={t.tempo.proximo}
            disabled={ativo === ULTIMO}
            onClick={() => irPara(ativo + 1)}
          >
            <Seta para="direita" />
          </button>
        </div>
      </header>

      <ol
        ref={trilho}
        className={styles.trilho}
        style={fixa ? { translate: `calc(${-ativo} * var(--passo)) 0` } : undefined}
        onScroll={aoRolar}
        onPointerLeave={() => setApontado(null)}
      >
        {marcos.map((m, i) => {
          const txt = t.tempo.marcos[i];
          if (!txt) return null;
          const perto = i === ativo || i === apontado;
          return (
            <li
              key={txt.data}
              data-era={i === ativo ? era : m.era}
              className={perto ? undefined : i === ativo + 1 ? styles.proximo : styles.longe}
              aria-current={i === ativo ? 'step' : undefined}
              onPointerMove={() => setApontado(i)}
              onClick={() => setApontado(i)}
            >
              <span className={styles.ano} aria-hidden="true">
                {m.ano}
              </span>
              <p className={styles.data}>{txt.data}</p>
              <h3>{txt.titulo}</h3>
              <p>{txt.texto}</p>
            </li>
          );
        })}
      </ol>

      <nav className={styles.linha} aria-label={t.tempo.navRotulo}>
        <span
          className={styles.progresso}
          style={{ scale: `${ativo / ULTIMO} 1` }}
          aria-hidden="true"
        />
        {marcos.map((m, i) => {
          const txt = t.tempo.marcos[i];
          return (
            <button
              key={txt?.data}
              type="button"
              data-era={i === ativo ? era : m.era}
              data-passou={i <= ativo}
              aria-current={i === ativo ? 'step' : undefined}
              aria-label={`${txt?.data}: ${txt?.titulo}`}
              onClick={() => irPara(i)}
              onPointerMove={() => setApontado(i)}
              onPointerLeave={() => setApontado(null)}
              onFocus={() => setApontado(i)}
              onBlur={() => setApontado(null)}
            >
              <span>{txt?.data}</span>
            </button>
          );
        })}
      </nav>
    </section>
  );
}
