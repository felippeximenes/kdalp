import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { personagens, type PersonagemId } from '../data/personagens';
import { ResponsiveImage } from './ResponsiveImage';
import styles from './AsQuatro.module.css';

/** A ficha de tela cheia. `copia`: só para os olhos, usada nas camadas das cenas */
export function Ficha({ id, copia = false }: { id: PersonagemId; copia?: boolean }) {
  const { t } = useLanguage();
  const retrato = useRef<HTMLDivElement>(null);
  const [pronto, setPronto] = useState(false);

  // decodifica o retrato ao carregar e de novo antes de ele entrar na tela, porque o navegador pode ter jogado
  // fora: a 4,5 telas (na Kai'Sa, no começo da cena do caixão) e a 1
  useEffect(() => {
    const el = retrato.current;
    const img = el?.querySelector('img');
    if (!el || !img) return;
    const decodificar = () => img.decode().catch(() => {});
    void decodificar().then(() => setPronto(true));
    if (copia) return;
    const ios = [450, 100].map((margem) => {
      const io = new IntersectionObserver(
        ([e]) => {
          if (e?.isIntersecting) void decodificar();
        },
        { rootMargin: `${margem}% 0px` },
      );
      io.observe(el);
      return io;
    });
    return () => ios.forEach((io) => io.disconnect());
  }, [copia]);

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
  const classes = [
    styles.ficha,
    i % 2 ? styles.direita : '',
    id === 'ahri' || id === 'kaisa' ? styles.continua : '',
    p.retratoFicha ? styles['do-clipe'] : '',
  ];
  return (
    <article className={classes.join(' ')} style={cores} aria-hidden={copia || undefined}>
      <div ref={retrato} className={`${styles.retrato} ${pronto ? '' : styles.esperando}`}>
        <ResponsiveImage
          nome={p.retratoFicha ?? `retrato-${id}`}
          formato="retrato"
          alt={copia ? '' : txt.retratoAlt}
          sizes={`(min-width: 900px) 55vw, ${p.retratoFicha ? '88vh' : '100vw'}`}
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
      </div>
    </article>
  );
}
