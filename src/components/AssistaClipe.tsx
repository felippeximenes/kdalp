import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { useLanguage } from '../i18n/LanguageContext';
import { CLIPE_ID } from '../data/personagens';
import { aoRedimensionar } from '../hooks/aoRedimensionar';
import { ocioso } from '../hooks/ocioso';
import { WEBGL } from '../hooks/webgl';
import type { FogoCena } from './AssistaClipe.cena';
import { VideoLoop } from './VideoLoop';
import styles from './AssistaClipe.module.css';

// 1:28 a 1:30 do clipe: as quatro à frente da onda de fogo. Em pé, corte vertical com o próprio poster
const EM_PE = matchMedia('(max-aspect-ratio: 3/4)').matches;
const SUFIXO = EM_PE ? '-mobile' : '';

const ACENDER = 1.6; // segundos

/** a pílula com o contorno de chamas; sem WebGL, fica só a pílula */
function BotaoFogo({ reduzido, aoClicar }: { reduzido: boolean; aoClicar: () => void }) {
  const { t } = useLanguage();
  const canvas = useRef<HTMLCanvasElement>(null);
  const forte = useRef({ mouse: false, foco: false });

  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    let vivo = true;
    let cena: FogoCena | undefined;
    let aceso = false;
    let tempo = 0;
    let fase = 0;
    let forca = 0;

    const quadro = () => {
      // acende quando o botão já está inteiro na tela
      aceso ||= cv.getBoundingClientRect().bottom < innerHeight;
      if (!cena || !aceso) return;
      const passo = Math.min(gsap.ticker.deltaRatio(60), 3);
      const alvo = forte.current.mouse || forte.current.foco ? 1 : 0;
      forca += (alvo - forca) * (1 - 0.92 ** passo);
      tempo += passo / 60;
      fase += (passo / 60) * (1.8 + forca);
      cena.desenhar({ tempo, fase, forca, acende: 1.2 * Math.min(1, tempo / ACENDER) });
    };

    // só desenha com o botão na tela
    const visivel = new IntersectionObserver(([e]) => {
      gsap.ticker.remove(quadro);
      if (e?.isIntersecting && !reduzido) gsap.ticker.add(quadro);
    });
    const pararDeMedir = aoRedimensionar(cv, (w, h) => cena?.medir(w, h));
    // o three.js e a cena vêm antes de o coração entrar na tela, para não pesar no empurrão dele
    const perto = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return;
        perto.disconnect();
        ocioso()
          .then(() => import('./AssistaClipe.cena'))
          .then(async ({ criarFogo, ACESO }) => {
            if (!vivo) return;
            const c = await criarFogo(cv);
            if (!vivo) return c.dispose();
            cena = c;
            if (reduzido) c.desenhar(ACESO); // um quadro só
            visivel.observe(cv);
          })
          .catch((erro: unknown) => console.error('fogo do botão:', erro));
      },
      { rootMargin: '450% 0px' },
    );
    perto.observe(cv);
    return () => {
      vivo = false;
      for (const o of [perto, visivel]) o.disconnect();
      pararDeMedir();
      gsap.ticker.remove(quadro);
      cena?.dispose();
    };
  }, [reduzido]);

  return (
    <div className={styles.lugar}>
      {WEBGL && (
        <canvas
          key={String(reduzido)} // o contexto descartado não volta no mesmo canvas
          ref={canvas}
          className={styles.fogo}
          aria-hidden="true"
        />
      )}
      <button
        type="button"
        className={styles.botao}
        onClick={aoClicar}
        onPointerEnter={() => (forte.current.mouse = true)}
        onPointerLeave={() => (forte.current.mouse = false)}
        onFocus={(e) => (forte.current.foco = e.currentTarget.matches(':focus-visible'))}
        onBlur={() => (forte.current.foco = false)}
      >
        <span className={styles.play} aria-hidden="true">
          <svg viewBox="0 0 12 14">
            <path d="M0 0l12 7-12 7z" />
          </svg>
        </span>
        <span>
          {t.assista.botao} <em>{t.assista.botaoEm}</em>
        </span>
      </button>
    </div>
  );
}

export function AssistaClipe({ reduzido }: { reduzido: boolean }) {
  const { t } = useLanguage();
  const [carregado, setCarregado] = useState(false); // o YouTube só carrega no clique

  return (
    <section className={styles.assista} id="assista" aria-labelledby="assista-titulo">
      <header className={`cabecalho emenda-base ${styles.cabeca}`}>
        <p className="rotulo">{t.assista.rotulo}</p>
        <h2 className="cromo" id="assista-titulo">
          {t.assista.titulo}
        </h2>
        <p className={styles.apoio}>{t.assista.apoio}</p>
      </header>
      {/* sem [data-revelar]: o recorte dele sobre o vídeo travava a rolagem na entrada */}
      <div className={styles.player}>
        {carregado ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${CLIPE_ID}?autoplay=1`}
            title="Firestarter"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
        ) : (
          <>
            <VideoLoop
              base={`/media/assista/assista${SUFIXO}`}
              poster={`/media/assista/poster${SUFIXO}.webp`}
              reduzido={reduzido}
              className={styles.fundo}
            />
            <div className={styles.sombra} aria-hidden="true" />
            <BotaoFogo reduzido={reduzido} aoClicar={() => setCarregado(true)} />
          </>
        )}
      </div>
    </section>
  );
}
