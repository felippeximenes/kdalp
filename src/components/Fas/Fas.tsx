import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { LINK_CONTATO, linkExterno } from '../../data/links';
import { linkPost, obras, type FiltroPersonagem, type Obra, type TipoObra } from '../../data/fas';
import { useEnsaio } from '../../hooks/ensaiar';
import styles from './Fas.module.css';

const PERSONAGENS: FiltroPersonagem[] = ['todas', 'ahri', 'evelynn', 'akali', 'kaisa', 'grupo'];
const TIPOS: (TipoObra | 'todos')[] = ['todos', 'arte', 'cosplay', 'video'];

/** o tom de cada cartão */
const COR: Record<Obra['personagem'], string> = {
  ahri: '#ff4d6d',
  evelynn: '#b9a3e3',
  akali: '#ff5fae',
  kaisa: '#c9a2ff',
  grupo: '#ff8aa5',
  confirmar: '#8d8590',
};

const INSTAGRAM = 'https://www.instagram.com';

export function Fas({ reduzido }: { reduzido: boolean }) {
  const { t } = useLanguage();
  const secao = useRef<HTMLElement>(null);
  const filtros = useRef<HTMLDivElement>(null);
  const grade = useRef<HTMLDivElement>(null);
  const [personagem, setPersonagem] = useState<FiltroPersonagem>('todas');
  const [tipo, setTipo] = useState<TipoObra | 'todos'>('todos');
  /** quantos iframes já existem, na ordem de `obras` */
  const [criados, setCriados] = useState(0);
  const [prontos, setProntos] = useState<ReadonlySet<string>>(new Set());

  const visiveis = obras.filter(
    (o) =>
      (personagem === 'todas' || o.personagem === personagem) &&
      (tipo === 'todos' || o.tipo === tipo),
  );
  useEnsaio(secao, reduzido);

  // a pílula desliza até o filtro ativo; mede de novo se o idioma ou a fonte mudar as larguras
  useLayoutEffect(() => {
    const grupo = filtros.current;
    if (!grupo) return;
    const medir = () => {
      const b = grupo.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (!b) return;
      grupo.style.setProperty('--x', `${b.offsetLeft}px`);
      grupo.style.setProperty('--w', `${b.offsetWidth}px`);
    };
    medir();
    const ro = new ResizeObserver(medir);
    grupo.querySelectorAll('button').forEach((b) => ro.observe(b));
    return () => ro.disconnect();
  }, [personagem]);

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

      <div className={styles.filtros}>
        <div
          ref={filtros}
          className={styles.personagens}
          role="group"
          aria-label={t.fas.filtrarPersonagem}
        >
          {PERSONAGENS.map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={p === personagem}
              onClick={() => setPersonagem(p)}
            >
              {t.fas.personagens[p]}
            </button>
          ))}
        </div>
        <div className={styles.tipos} role="group" aria-label={t.fas.filtrarTipo}>
          {TIPOS.map((x) => (
            <button key={x} type="button" aria-pressed={x === tipo} onClick={() => setTipo(x)}>
              {t.fas.tipos[x]}
            </button>
          ))}
        </div>
      </div>

      <div ref={grade} className={styles.grade} aria-live="polite">
        {visiveis.length === 0 && <p className={styles.vazio}>{t.fas.vazio}</p>}
        {obras.map((o, i) => {
          // fora do filtro o cartão só se esconde: o post não carrega de novo ao voltar
          const pos = visiveis.indexOf(o);
          const nome = o.autor.slice(1);
          const quem = t.fas.personagens[o.personagem];
          const link = {
            href: linkPost(o),
            target: '_blank',
            rel: 'noopener noreferrer',
          };
          return (
            <article
              key={o.codigo}
              className={styles.carta}
              hidden={pos < 0}
              style={{ '--cor': COR[o.personagem] } as CSSProperties}
            >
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
              <div className={styles.topo}>
                <span className={styles.tipo}>{t.fas.tipos[o.tipo]}</span>
                <span className={styles.num}>{String(pos + 1).padStart(2, '0')}</span>
              </div>
              <div className={styles.corpo}>
                <a
                  {...link}
                  className={styles.autor}
                  style={{ '--k': Math.min(1, 11 / nome.length).toFixed(2) } as CSSProperties}
                  aria-label={`${t.fas.tipos[o.tipo]} ${t.fas.de} ${o.autor}, ${quem}. ${t.fas.abrirNo}`}
                >
                  <span>@</span>
                  {nome}
                </a>
                <p className={styles.quem}>
                  <span className={styles.selo} aria-hidden="true">
                    {quem[0]}
                  </span>
                  <em>{quem}</em>
                </p>
                {/* o mesmo destino do @: fora do Tab e do leitor de tela, para não repetir */}
                <a {...link} className={styles.ver} tabIndex={-1} aria-hidden="true">
                  <span>{t.fas.verNo}</span>
                  <span>↗</span>
                </a>
              </div>
            </article>
          );
        })}
        <a
          {...linkExterno(LINK_CONTATO)}
          className={`${styles.carta} ${styles.convite}`}
          style={{ '--cor': COR.grupo } as CSSProperties}
        >
          <span className={styles.topo}>
            <span className={styles.tipo}>{t.fas.convite.selo}</span>
          </span>
          <span className={styles.corpo}>
            <span className={styles.autor}>{t.fas.convite.titulo}</span>
            <span className={styles.texto}>{t.fas.convite.texto}</span>
            <span className={styles.ver}>
              <span>{t.fas.convite.botao}</span>
              <span>↗</span>
            </span>
          </span>
        </a>
      </div>
      <p className={styles.nota}>{t.fas.nota}</p>
    </section>
  );
}
