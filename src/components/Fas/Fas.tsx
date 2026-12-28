import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { CRIADOR, linkExterno, mailtoEnvio } from '../../data/links';
import { linkPost, obras, type Obra } from '../../data/fas';
import { CELULAR } from '../../hooks/aparelho';
import { useEnsaio } from '../../hooks/ensaiar';
import styles from './Fas.module.css';

const INSTAGRAM = 'https://www.instagram.com';

// no celular: quantos iframes existem ao mesmo tempo, e até quantas telas de distância
const MAXIMO = 4;
const ALCANCE = 1.5;

// no celular, os primeiros posts; o resto vem no botão
const PRIMEIROS = matchMedia('(max-width: 899px)').matches ? 4 : obras.length;

// o embed que não carrega também dispara o load: falhou é não avisar a altura nesse tempo
const LIMITE = 12000;

/** O post do Instagram. O lugar dele já tem o tamanho do embed, com um esqueleto até ele chegar */
function Post({ obra, vivo }: { obra: Obra; vivo: boolean }) {
  const { t } = useLanguage();
  const frame = useRef<HTMLIFrameElement>(null);
  /** a que o embed avisou: sem o iframe, o cartão continua do mesmo tamanho */
  const [altura, setAltura] = useState<number>();
  const [estado, setEstado] = useState<'carregando' | 'pronto' | 'falhou'>('carregando');

  // o embed avisa a altura do post (MEASURE, o mesmo aviso que o embed.js usa): o iframe fica do
  // tamanho dele, sem cortar cabeçalho, legenda nem rodapé
  useEffect(() => {
    if (!vivo) return;
    setEstado('carregando');
    const limite = setTimeout(() => setEstado('falhou'), LIMITE);
    const medir = (e: MessageEvent) => {
      if (e.origin !== INSTAGRAM || e.source !== frame.current?.contentWindow) return;
      let msg: { type?: string; details?: { height?: unknown } };
      try {
        msg = JSON.parse(String(e.data));
      } catch {
        return;
      }
      const h = msg?.details?.height;
      if (msg?.type !== 'MEASURE' || typeof h !== 'number' || !(h > 0)) return;
      clearTimeout(limite);
      setAltura(Math.ceil(h));
      setEstado('pronto'); // mesmo atrasado, depois do limite
    };
    addEventListener('message', medir);
    return () => {
      clearTimeout(limite);
      removeEventListener('message', medir);
    };
  }, [vivo]);

  return (
    <div
      className={styles.post}
      data-post={obra.codigo}
      data-tipo={obra.tipo ?? 'reel'}
      data-estado={vivo ? estado : 'carregando'}
      style={{ height: altura }}
    >
      {vivo && (
        <iframe
          ref={frame}
          src={`${linkPost(obra)}embed/`}
          title={`${t.fas.postDe} ${obra.autor}`}
          scrolling="no"
        />
      )}
      {vivo && estado === 'falhou' ? (
        <div className={styles.falha}>
          <p>{obra.autor}</p>
          <a className="botao" href={linkPost(obra)} target="_blank" rel="noopener noreferrer">
            {t.fas.verNoInstagram}
          </a>
        </div>
      ) : (
        (!vivo || estado === 'carregando') && (
          <div className={styles.esqueleto} aria-hidden="true" />
        )
      )}
    </div>
  );
}

export function Fas({ reduzido }: { reduzido: boolean }) {
  const { t } = useLanguage();
  const secao = useRef<HTMLElement>(null);
  const grade = useRef<HTMLDivElement>(null);
  const enviar = useRef<HTMLAnchorElement>(null);
  /** os posts com iframe agora */
  const [vivos, setVivos] = useState<ReadonlySet<string>>(new Set());
  const [todos, setTodos] = useState(PRIMEIROS >= obras.length);
  const conferir = useRef<() => void>();
  const abriu = useRef(false);

  useEnsaio(secao, reduzido);

  // o botão some ao abrir: o foco vai para o primeiro post novo, e as seções de baixo mudaram de lugar
  useEffect(() => {
    if (!todos || !abriu.current) return;
    grade.current
      ?.querySelectorAll<HTMLAnchorElement>('[data-post] + div > a')
      [PRIMEIROS]?.focus({ preventScroll: true });
    ScrollTrigger.refresh();
    conferir.current?.();
  }, [todos]);

  // Os posts nascem perto da tela, um por quadro: cada iframe do Instagram custa um quadro longo. No
  // computador, depois que a rolagem para, e ficam. No celular, sem esperar ela parar, para chegarem antes
  // dela: os primeiros 4 juntos e, com a lista aberta, só os 4 mais próximos, senão o Safari recarrega a
  // página por falta de memória.
  useEffect(() => {
    const el = grade.current;
    if (!el) return;
    let agora = new Set<string>();
    let espera = 0;
    let quadro = 0;
    const distancia = (e: Element) => {
      const { top, bottom } = e.getBoundingClientRect();
      return Math.max(0, top - innerHeight, -bottom) / innerHeight;
    };
    const escolher = () => {
      if (!CELULAR) return distancia(el) <= 1 ? obras.map((o) => o.codigo) : [];
      const posts = [...el.querySelectorAll<HTMLElement>('[data-post]')];
      if (posts.length <= MAXIMO)
        return distancia(el) <= ALCANCE ? posts.map((p) => p.dataset.post ?? '') : [];
      return posts
        .map((p) => ({ codigo: p.dataset.post ?? '', d: distancia(p) }))
        .filter(({ d }) => d <= ALCANCE)
        .sort((a, b) => a.d - b.d)
        .slice(0, MAXIMO)
        .map(({ codigo }) => codigo);
    };
    const ajustar = () => {
      const alvos = escolher();
      const [novo, ...faltam] = alvos.filter((c) => !agora.has(c));
      const ficam = CELULAR ? alvos.filter((c) => agora.has(c)) : [...agora];
      if (!novo && ficam.length === agora.size) return;
      agora = new Set(novo ? [...ficam, novo] : ficam);
      setVivos(agora);
      if (faltam.length) quadro = requestAnimationFrame(ajustar);
    };
    const aguardar = () => {
      if (CELULAR && espera) return;
      cancelAnimationFrame(quadro);
      clearTimeout(espera);
      espera = window.setTimeout(() => {
        espera = 0;
        ajustar();
      }, 150);
    };
    conferir.current = aguardar;
    aguardar();
    addEventListener('scroll', aguardar, { passive: true });
    return () => {
      removeEventListener('scroll', aguardar);
      cancelAnimationFrame(quadro);
      clearTimeout(espera);
    };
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
        {obras.slice(0, todos ? undefined : PRIMEIROS).map((o) => {
          const nome = o.autor.slice(1);
          return (
            <article key={o.codigo} className={styles.carta}>
              <Post obra={o} vivo={vivos.has(o.codigo)} />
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
        {!todos && (
          <button
            type="button"
            className={`botao ${styles.mais}`}
            onClick={() => {
              abriu.current = true;
              setTodos(true);
            }}
          >
            {t.fas.verMais}
          </button>
        )}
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
