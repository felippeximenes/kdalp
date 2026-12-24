import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { CRIADOR, linkExterno, mailtoEnvio } from '../../data/links';
import { linkPost, obras } from '../../data/fas';
import { useEnsaio } from '../../hooks/ensaiar';
import styles from './Fas.module.css';

const INSTAGRAM = 'https://www.instagram.com';

export function Fas({ reduzido }: { reduzido: boolean }) {
  const { t } = useLanguage();
  const secao = useRef<HTMLElement>(null);
  const grade = useRef<HTMLDivElement>(null);
  const enviar = useRef<HTMLAnchorElement>(null);
  /** quantos iframes já existem, na ordem de `obras` */
  const [criados, setCriados] = useState(0);
  const [prontos, setProntos] = useState<ReadonlySet<string>>(new Set());

  useEnsaio(secao, reduzido);

  // Os posts nascem a uma tela da seção, depois que a rolagem para, um por quadro: cada iframe do
  // Instagram custa um quadro longo, e no meio da rolagem ele seria um tranco.
  useEffect(() => {
    const el = grade.current;
    if (!el) return;
    let perto = false;
    let n = 0;
    let espera = 0;
    let quadro = 0;
    const criar = () => {
      setCriados(++n);
      if (n < obras.length) quadro = requestAnimationFrame(criar);
      else parar();
    };
    const aguardar = () => {
      cancelAnimationFrame(quadro);
      clearTimeout(espera);
      if (perto) espera = window.setTimeout(criar, 150);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting || perto) return;
        perto = true;
        aguardar();
      },
      { rootMargin: '100% 0px' },
    );
    const parar = () => {
      io.disconnect();
      removeEventListener('scroll', aguardar);
    };
    io.observe(el);
    addEventListener('scroll', aguardar, { passive: true });
    return () => {
      parar();
      cancelAnimationFrame(quadro);
      clearTimeout(espera);
    };
  }, []);

  // o embed avisa a altura do post (MEASURE, o mesmo aviso que o embed.js usa): o iframe fica do
  // tamanho dele, sem cortar cabeçalho, legenda nem rodapé
  useEffect(() => {
    const medir = (e: MessageEvent) => {
      if (e.origin !== INSTAGRAM || typeof e.data !== 'string') return;
      let msg: { type?: string; details?: { height?: unknown } };
      try {
        msg = JSON.parse(e.data);
      } catch {
        return;
      }
      const altura = msg?.details?.height;
      if (msg?.type !== 'MEASURE' || typeof altura !== 'number' || !(altura > 0)) return;
      const frame = [...(grade.current?.querySelectorAll('iframe') ?? [])].find(
        (f) => f.contentWindow === e.source,
      );
      if (frame) frame.style.height = `${Math.ceil(altura)}px`;
    };
    addEventListener('message', medir);
    return () => removeEventListener('message', medir);
  }, []);

  return (
    <section ref={secao} className="secao" id="feito-por-fas" aria-labelledby="fas-titulo">
      <header className="secao-topo" data-revelar>
        <div>
          <p className="rotulo">{t.fas.rotulo}</p>
          <h2 className="cromo" id="fas-titulo">
            {t.fas.titulo} <em className="carmim">{t.fas.tituloEm}</em>
          </h2>
        </div>
        <p>{t.fas.texto}</p>
      </header>

      <div ref={grade} className={styles.grade}>
        {obras.map((o, i) => {
          const nome = o.autor.slice(1);
          return (
            <article key={o.codigo} className={styles.carta}>
              <div className={styles.post}>
                {!prontos.has(o.codigo) && (
                  <span className={styles.carregando}>{t.fas.carregando}</span>
                )}
                {i < criados && (
                  <iframe
                    src={`${linkPost(o)}embed/`}
                    title={`${t.fas.postDe} ${o.autor}`}
                    scrolling="no"
                    onLoad={() => setProntos((s) => new Set(s).add(o.codigo))}
                  />
                )}
              </div>
              <div className={styles.corpo}>
                <a
                  href={linkPost(o)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.autor}
                  style={{ '--k': Math.min(1, 11 / nome.length).toFixed(2) } as CSSProperties}
                  aria-label={t.fas.abrirPost(o.autor)}
                >
                  <span>@</span>
                  {nome}
                  <span className={styles.seta}>↗</span>
                </a>
              </div>
            </article>
          );
        })}
        <div className={`${styles.carta} ${styles.convite}`}>
          <span className={styles.topo}>
            <span className={styles.tipo}>{t.fas.convite.selo}</span>
          </span>
          <span className={styles.corpo}>
            <span className={styles.autor}>{t.fas.convite.titulo}</span>
            <span className={styles.texto}>{t.fas.convite.texto}</span>
            {/* fora do link, que não deixa selecionar texto; o clique sem seleção abre o link */}
            <span
              className={styles.email}
              onClick={() => getSelection()?.isCollapsed && enviar.current?.click()}
            >
              {CRIADOR.email}
            </span>
            {/* a área do link cobre o cartão inteiro */}
            <a ref={enviar} {...linkExterno(mailtoEnvio(t))} className={styles.ver}>
              <span>{t.fas.convite.botao}</span>
              <span>↗</span>
            </a>
          </span>
        </div>
      </div>
      <p className={styles.nota}>{t.fas.nota}</p>
    </section>
  );
}
