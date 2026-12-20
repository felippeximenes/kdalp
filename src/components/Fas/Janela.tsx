import { useEffect, useRef, type KeyboardEvent } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import type { Obra } from '../../data/fas';
import { Seta } from '../Seta';
import { SetaFora } from '../SetaFora';
import styles from './Janela.module.css';

declare global {
  interface Window {
    instgrm?: { Embeds: { process: () => void } };
  }
}

/** o script do Instagram só é baixado na primeira vez que a janela abre */
let embed: Promise<void> | undefined;
const carregarEmbed = () =>
  (embed ??= new Promise<void>((pronto, falhou) => {
    const s = document.createElement('script');
    s.src = 'https://www.instagram.com/embed.js';
    s.async = true;
    s.onload = () => pronto();
    s.onerror = () => {
      embed = undefined; // tenta de novo na próxima abertura
      s.remove();
      falhou(new Error('embed.js do Instagram não carregou'));
    };
    document.body.append(s);
  }));

/** o embed só aceita /reel/<id>/: com o nome do perfil no caminho, o Instagram devolve a página comum */
const linkCurto = (url: string) => url.replace(/(instagram\.com)\/[^/]+(\/reel\/)/, '$1$2');

interface Props {
  obra: Obra;
  aoFechar: () => void;
  /** -1 = anterior, 1 = próxima */
  aoNavegar: (passo: -1 | 1) => void;
}

export function Janela({ obra, aoFechar, aoNavegar }: Props) {
  const { t } = useLanguage();
  const dialogo = useRef<HTMLDialogElement>(null);
  const postagem = useRef<HTMLDivElement>(null);

  // <dialog> modal: o navegador prende o foco, fecha no Esc e devolve o foco ao cartão
  useEffect(() => {
    const html = document.documentElement;
    dialogo.current?.showModal();
    html.style.overflow = 'hidden';
    return () => {
      html.style.overflow = '';
    };
  }, []);

  // o embed.js troca o blockquote por um iframe: este nó fica fora do controle do React
  useEffect(() => {
    const caixa = postagem.current;
    if (!caixa) return;
    const bloco = document.createElement('blockquote');
    bloco.className = 'instagram-media';
    bloco.dataset.instgrmPermalink = linkCurto(obra.url);
    bloco.dataset.instgrmVersion = '14';
    // enquanto carrega, ou se o script for bloqueado, fica o link
    const link = document.createElement('a');
    link.href = obra.url;
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = obra.autor;
    bloco.append(link);
    caixa.replaceChildren(bloco);
    caixa.scrollTop = 0;
    carregarEmbed()
      .then(() => bloco.isConnected && window.instgrm?.Embeds.process())
      .catch((erro: unknown) => console.warn(erro));
  }, [obra]);

  const teclas = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft') aoNavegar(-1);
    if (e.key === 'ArrowRight') aoNavegar(1);
  };

  return (
    <dialog
      ref={dialogo}
      className={styles.janela}
      aria-label={`${t.fas.janela}: ${obra.autor}`}
      data-lenis-prevent
      onClose={aoFechar}
      onKeyDown={teclas}
      onClick={(e) => e.target === e.currentTarget && dialogo.current?.close()}
    >
      <button
        type="button"
        className={`botao-seta ${styles.anterior}`}
        aria-label={t.fas.anterior}
        onClick={() => aoNavegar(-1)}
      >
        <Seta para="esquerda" />
      </button>
      <div className={styles.quadro}>
        <div ref={postagem} className={styles.postagem} />
        <div className={styles.ficha} aria-live="polite">
          <header>
            <span className={styles.arroba} aria-hidden="true">
              @
            </span>
            <p>
              <strong>{obra.autor}</strong>
              <small>Instagram</small>
            </p>
            <button
              type="button"
              className={styles.fechar}
              aria-label={t.fas.fechar}
              onClick={() => dialogo.current?.close()}
            >
              <svg
                aria-hidden="true"
                width="18"
                height="18"
                viewBox="0 0 18 18"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path d="M4 4l10 10M14 4L4 14" />
              </svg>
            </button>
          </header>
          <p className={styles.etiquetas}>
            <span>{t.fas.personagens[obra.personagem]}</span>
            <span>{t.fas.tipos[obra.tipo]}</span>
          </p>
          <p className={styles.nota}>{t.fas.nota}</p>
          <a className="botao" href={obra.url} target="_blank" rel="noopener">
            {t.fas.abrirNo}
            <SetaFora />
          </a>
        </div>
      </div>
      <button
        type="button"
        className={`botao-seta ${styles.proxima}`}
        aria-label={t.fas.proxima}
        onClick={() => aoNavegar(1)}
      >
        <Seta para="direita" />
      </button>
    </dialog>
  );
}
