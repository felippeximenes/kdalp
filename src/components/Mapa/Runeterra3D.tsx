import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import type { RegiaoId } from '../../data/regioes';
import { WEBGL } from '../../hooks/webgl';
import type { Cena } from './cena';
import { ALFA, COR, H, PONTOS, W, type Marca } from './pontos';
import styles from './Mapa.module.css';

const MARCAS = Object.keys(PONTOS) as Marca[];

export function Runeterra3D({ aberta, reduzido }: { aberta: RegiaoId; reduzido: boolean }) {
  const { t } = useLanguage();
  const palco = useRef<HTMLDivElement>(null);
  const marcas = useRef<Record<Marca, HTMLElement | null>>({ jonia: null, shurima: null });
  const cena = useRef<Cena | null>(null);
  const regiao = useRef(aberta);
  const [perto, setPerto] = useState(false);
  const [pronto, setPronto] = useState(false);
  const [plano, setPlano] = useState(!WEBGL); // sem WebGL: a imagem recortada, sem relevo

  useEffect(() => {
    regiao.current = aberta;
    cena.current?.focar(aberta);
  }, [aberta]);

  // o three.js e as texturas só são baixados com o mapa a meia tela de distância
  useEffect(() => {
    if (plano || !palco.current) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return;
        setPerto(true);
        io.disconnect();
      },
      { rootMargin: '50% 0px' },
    );
    io.observe(palco.current);
    return () => io.disconnect();
  }, [plano]);

  useEffect(() => {
    const el = palco.current;
    const secao = el?.closest('section');
    if (plano || !perto || !el || !secao) return;
    let vivo = true;
    import('./cena')
      .then(async ({ criarCena }) => {
        if (!vivo) return;
        const c = await criarCena({
          palco: el,
          secao,
          marcas: marcas.current,
          aberta: regiao.current,
          reduzido,
        });
        if (!vivo) return c.dispose();
        cena.current = c;
        c.focar(regiao.current); // pode ter mudado durante o carregamento
        setPronto(true);
      })
      .catch((erro: unknown) => {
        console.error('mapa 3D:', erro);
        if (vivo) setPlano(true);
      });
    return () => {
      vivo = false;
      cena.current?.dispose();
      cena.current = null;
      setPronto(false);
    };
  }, [plano, perto, reduzido]);

  const rotulos = MARCAS.map((id) => (
    <p
      key={id}
      ref={(el) => {
        marcas.current[id] = el;
      }}
      className={`${styles.marca} ${styles[id]} ${aberta === id || aberta === 'sombra' ? styles.ativa : ''}`}
      style={
        plano
          ? { left: `${(PONTOS[id][0] / W) * 100}%`, top: `${(PONTOS[id][1] / H) * 100}%` }
          : undefined
      }
    >
      <span aria-hidden="true" />
      {t.mapa.marcas[id]}
    </p>
  ));

  return (
    <div ref={palco} className={`${styles.palco} ${pronto || plano ? styles.pronto : ''}`}>
      {plano ? (
        <div className={styles.plano}>
          <img src={COR} alt="" loading="lazy" style={{ maskImage: `url(${ALFA})` }} />
          {rotulos}
        </div>
      ) : (
        rotulos
      )}
    </div>
  );
}
