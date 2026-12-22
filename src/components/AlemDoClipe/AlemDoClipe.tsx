import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { linkExterno } from '../../data/links';
import { eras, type Era, type Video, type VideoId } from '../../data/videos';
import { useLanguage } from '../../i18n/LanguageContext';
import { SetaFora } from '../SetaFora';
import styles from './AlemDoClipe.module.css';

const QUALIDADES = ['maxresdefault', 'hqdefault'];
const doisDigitos = (n: number) => String(n).padStart(2, '0');
/** o teclado passa para o vídeo que acabou de abrir */
const focar = (el: HTMLIFrameElement | null) => el?.focus({ preventScroll: true });

/** Capa do YouTube. Se nenhuma qualidade existir, fica o fundo carmim de quem a contém */
function Capa({ id, alt, saindo = false }: { id: VideoId; alt: string; saindo?: boolean }) {
  const [tentativa, setTentativa] = useState(0);
  const [pronta, setPronta] = useState(false);
  const qualidade = QUALIDADES[tentativa];
  if (!qualidade) return null;
  const proxima = () => setTentativa((n) => n + 1);
  return (
    <img
      src={`https://i.ytimg.com/vi/${id}/${qualidade}.jpg`}
      alt={alt}
      width={1280}
      height={720}
      loading="lazy"
      decoding="async"
      className={pronta && !saindo ? styles.pronta : undefined}
      onError={proxima}
      // sem a capa pedida, o YouTube pode responder com uma imagem cinza de 120 px, que não dá erro
      onLoad={(e) => (e.currentTarget.naturalWidth > 120 ? setPronta(true) : proxima())}
    />
  );
}

export function AlemDoClipe({ reduzido }: { reduzido: boolean }) {
  const { t } = useLanguage();
  const secao = useRef<HTMLElement>(null);
  const abas = useRef<HTMLDivElement>(null);
  const tela = useRef<HTMLDivElement>(null);
  const altura = useRef(0);
  const [era, setEra] = useState<Era>(eras[0]);
  const [video, setVideo] = useState<Video>(eras[0].videos[0]);
  const [tocando, setTocando] = useState(false); // o YouTube só carrega no clique
  const [capa, setCapa] = useState<Video>(video);

  const videos: readonly Video[] = era.videos;
  const nomeCompleto = (v: Video) => `${v.nome}, ${t.videos.tipos[v.tipo]}`;

  const mostrar = (v: Video) => {
    setVideo(v);
    setTocando(false);
  };
  // no celular a fita e o botão ficam bem abaixo da tela: se ela já passou, volta até ela
  const verTela = () => {
    if ((tela.current?.getBoundingClientRect().top ?? 0) < 0)
      tela.current?.scrollIntoView({ behavior: reduzido ? 'instant' : 'smooth' });
  };
  const tocar = () => {
    setTocando(true);
    verTela();
  };
  const abrirEra = (e: Era) => {
    if (e === era) return;
    setEra(e);
    mostrar(e.videos[0]);
  };

  const aoTeclar = (ev: KeyboardEvent<HTMLDivElement>) => {
    const i = eras.indexOf(era);
    const n = eras.length;
    const destino = { ArrowRight: i + 1, ArrowLeft: i - 1 + n, Home: 0, End: n - 1 }[ev.key];
    const nova = destino === undefined ? undefined : eras[destino % n];
    if (!nova) return;
    ev.preventDefault();
    abrirEra(nova);
    abas.current?.querySelector<HTMLElement>(`#aba-${nova.id}`)?.focus();
  };

  // a capa antiga some antes de a nova entrar
  useEffect(() => {
    const espera = setTimeout(() => setCapa(video), 220);
    return () => clearTimeout(espera);
  }, [video]);
  const naTela = reduzido ? video : capa;

  // o marcador desliza até a aba ativa; mede de novo se o idioma ou a fonte mudar as larguras
  useLayoutEffect(() => {
    const lista = abas.current;
    if (!lista) return;
    const medir = () => {
      const b = lista.querySelector<HTMLElement>('[aria-selected="true"]');
      if (!b) return;
      lista.style.setProperty('--x', `${b.offsetLeft}px`);
      lista.style.setProperty('--y', `${b.offsetTop + b.offsetHeight}px`); // no celular há duas linhas
      lista.style.setProperty('--w', `${b.offsetWidth}px`);
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(lista);
    lista.querySelectorAll('button').forEach((b) => ro.observe(b));
    return () => ro.disconnect();
  }, [era]);

  // a altura muda com a era e com o texto do vídeo: recalcula os gatilhos das seções de baixo
  useEffect(() => {
    const h = secao.current?.offsetHeight ?? 0;
    if (altura.current && altura.current !== h) ScrollTrigger.refresh();
    altura.current = h;
  }, [video]);

  return (
    <section
      ref={secao}
      className={`secao ${styles.alem}`}
      id="alem-do-clipe"
      aria-labelledby="videos-titulo"
    >
      <header className="secao-topo" data-revelar>
        <div>
          <p className="rotulo">{t.videos.rotulo}</p>
          <h2 className="cromo" id="videos-titulo">
            {t.videos.titulo} <em className="carmim">{t.videos.tituloEm}</em>
          </h2>
        </div>
        <p>{t.videos.texto}</p>
      </header>

      <div
        ref={abas}
        className={styles.eras}
        role="tablist"
        aria-label={t.videos.eras}
        onKeyDown={aoTeclar}
      >
        {eras.map((e) => (
          <button
            key={e.id}
            type="button"
            role="tab"
            id={`aba-${e.id}`}
            aria-selected={e === era}
            aria-controls="videos-painel"
            tabIndex={e === era ? 0 : -1}
            onClick={() => abrirEra(e)}
          >
            {t.tempo.eras[e.id]} <span>{e.ano}</span>
          </button>
        ))}
      </div>

      <div role="tabpanel" id="videos-painel" aria-labelledby={`aba-${era.id}`}>
        <div className={styles.palco}>
          <div ref={tela} className={styles.tela}>
            {tocando ? (
              <iframe
                ref={focar}
                src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&rel=0`}
                title={video.nome}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin" // sem isto o YouTube dá "Erro 153"
              />
            ) : (
              <>
                <Capa
                  key={naTela.id}
                  id={naTela.id}
                  alt={nomeCompleto(naTela)}
                  saindo={naTela !== video}
                />
                <span className={styles.selo} aria-hidden="true">
                  {t.videos.tipos[video.tipo]}
                </span>
                <button
                  type="button"
                  className={styles.play}
                  aria-label={`${t.videos.assistir}: ${video.nome}`}
                  onClick={tocar}
                >
                  <svg viewBox="0 0 24 28" aria-hidden="true">
                    <path d="M0 0l24 14L0 28z" />
                  </svg>
                </button>
              </>
            )}
          </div>

          {/* a key refaz a ficha a cada vídeo: a animação de entrada toca de novo */}
          <div key={video.id} className={styles.ficha}>
            <p className={styles.num}>
              <b>{doisDigitos(videos.indexOf(video) + 1)}</b> / {doisDigitos(videos.length)}
            </p>
            <h3>{video.nome}</h3>
            <p className={`carmim ${styles.tipo}`}>{t.videos.tipos[video.tipo]}</p>
            <p className={styles.quem}>
              <strong>{t.videos.quemCanta}</strong> {t.videos.itens[video.id].quem}
            </p>
            <p className={styles.nota}>{t.videos.itens[video.id].nota}</p>
            <div className={styles.acoes}>
              <button type="button" className={`botao ${styles.assistir}`} onClick={tocar}>
                {t.videos.assistir}
              </button>
              <a
                {...linkExterno(`https://www.youtube.com/watch?v=${video.id}`)}
                className={styles.link}
              >
                {t.videos.abrir} <SetaFora />
              </a>
            </div>
          </div>
        </div>

        {videos.length > 1 && (
          <div className={styles.fita}>
            {videos.map((v, i) => (
              <button
                key={v.id}
                type="button"
                className={styles.carta}
                aria-label={nomeCompleto(v)}
                aria-current={v === video}
                onClick={() => {
                  mostrar(v);
                  verTela();
                }}
              >
                <Capa id={v.id} alt={nomeCompleto(v)} />
                <span className={styles.legenda}>
                  <span className={styles.ordem}>{doisDigitos(i + 1)}</span>
                  <span className={styles.nome}>{v.nome}</span>
                  <span className={styles.categoria}>{t.videos.tipos[v.tipo]}</span>
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
