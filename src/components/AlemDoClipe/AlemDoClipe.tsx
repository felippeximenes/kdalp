import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { linkExterno } from '../../data/links';
import { eras, type Era, type Video, type VideoId } from '../../data/videos';
import { usePerto } from '../../hooks/perto';
import { useLanguage } from '../../i18n/LanguageContext';
import { SetaFora } from '../SetaFora';
import styles from './AlemDoClipe.module.css';

const QUALIDADES = ['maxresdefault', 'hqdefault'];
const SAIDA = 140; // ms: o mesmo do .saindo
const doisDigitos = (n: number) => String(n).padStart(2, '0');
/** o teclado passa para o vídeo que acabou de abrir */
const focar = (el: HTMLIFrameElement | null) => el?.focus({ preventScroll: true });

const urlCapa = (id: VideoId, qualidade: string) => `https://i.ytimg.com/vi/${id}/${qualidade}.jpg`;
// sem a capa pedida, o YouTube pode responder com uma imagem cinza de 120 px, que não dá erro
const existe = (img: HTMLImageElement) => img.naturalWidth > 120;

/** as capas já baixadas e decodificadas, com a posição da qualidade em QUALIDADES */
const capas = new Map<VideoId, { img: HTMLImageElement; tentativa: number }>();
async function preCarregar(id: VideoId) {
  if (capas.has(id)) return;
  for (const [tentativa, qualidade] of QUALIDADES.entries()) {
    const img = new Image();
    img.src = urlCapa(id, qualidade);
    const veio = await img.decode().then(
      () => existe(img),
      () => false,
    );
    if (veio) return void capas.set(id, { img, tentativa });
  }
}

/** Capa do YouTube. Se nenhuma qualidade existir, fica o fundo carmim de quem a contém */
function Capa({ id, alt, ja }: { id: VideoId; alt: string; ja: boolean }) {
  const [tentativa, setTentativa] = useState(() => capas.get(id)?.tentativa ?? 0);
  const [pronta, setPronta] = useState(false);
  const qualidade = QUALIDADES[tentativa];
  if (!qualidade) return null;
  const proxima = () => setTentativa((n) => n + 1);
  return (
    <img
      src={urlCapa(id, qualidade)}
      alt={alt}
      width={1280}
      height={720}
      loading={ja ? 'eager' : 'lazy'}
      decoding="async"
      className={pronta ? styles.pronta : undefined}
      onError={proxima}
      onLoad={(e) => (existe(e.currentTarget) ? setPronta(true) : proxima())}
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
  const [anterior, setAnterior] = useState<Video>(); // a capa que fica embaixo enquanto a nova surge
  const [exibido, setExibido] = useState<Video>(video); // o vídeo cujo texto está na ficha

  // com a seção por perto, as capas de todas as eras: a troca não espera a rede
  const perto = usePerto(secao, 2);
  useEffect(() => {
    if (perto) eras.forEach((e) => e.videos.forEach((v) => void preCarregar(v.id)));
  }, [perto]);

  const videos: readonly Video[] = era.videos;
  const nomeCompleto = (v: Video) => `${v.nome}, ${t.videos.tipos[v.tipo]}`;

  const mostrar = (v: Video) => {
    if (v !== video) setAnterior(video);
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

  // o texto antigo sai antes de o novo entrar; a capa antiga sai mesmo que a nova não venha
  useEffect(() => {
    const texto = setTimeout(() => setExibido(video), SAIDA);
    const capa = setTimeout(() => setAnterior(undefined), 1500);
    return () => {
      clearTimeout(texto);
      clearTimeout(capa);
    };
  }, [video]);
  const naFicha = reduzido ? video : exibido;
  const daFicha: readonly Video[] =
    eras.find((e) => (e.videos as readonly Video[]).includes(naFicha))?.videos ?? videos;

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
  }, [video, naFicha]);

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
                {anterior && anterior !== video && (
                  <Capa key={anterior.id} id={anterior.id} alt="" ja />
                )}
                <Capa key={video.id} id={video.id} alt={nomeCompleto(video)} ja={perto} />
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
          <div
            key={naFicha.id}
            className={`${styles.ficha} ${naFicha === video ? '' : styles.saindo}`}
          >
            <p className={styles.num}>
              <b>{doisDigitos(daFicha.indexOf(naFicha) + 1)}</b> / {doisDigitos(daFicha.length)}
            </p>
            <h3>{naFicha.nome}</h3>
            <p className={`carmim ${styles.tipo}`}>{t.videos.tipos[naFicha.tipo]}</p>
            <p className={styles.quem}>
              <strong>{t.videos.quemCanta}</strong> {t.videos.itens[naFicha.id].quem}
            </p>
            <p className={styles.nota}>{t.videos.itens[naFicha.id].nota}</p>
            <div className={styles.acoes}>
              <button type="button" className={`botao ${styles.assistir}`} onClick={tocar}>
                {t.videos.assistir}
              </button>
              <a
                {...linkExterno(`https://www.youtube.com/watch?v=${naFicha.id}`)}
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
                <Capa id={v.id} alt={nomeCompleto(v)} ja={perto} />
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
