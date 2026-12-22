import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { LINK_CONTATO, linkExterno } from '../../data/links';
import { obras, type FiltroPersonagem, type TipoObra } from '../../data/fas';
import { useEnsaio } from '../../hooks/ensaiar';
import { VideoLoop } from '../VideoLoop';
import { Janela } from './Janela';
import styles from './Fas.module.css';

const PERSONAGENS: FiltroPersonagem[] = ['todas', 'ahri', 'evelynn', 'akali', 'kaisa', 'grupo'];
const TIPOS: (TipoObra | 'todos')[] = ['todos', 'arte', 'cosplay', 'video'];

export function Fas({ reduzido }: { reduzido: boolean }) {
  const { t } = useLanguage();
  const secao = useRef<HTMLElement>(null);
  const filtros = useRef<HTMLDivElement>(null);
  const [personagem, setPersonagem] = useState<FiltroPersonagem>('todas');
  const [tipo, setTipo] = useState<TipoObra | 'todos'>('todos');
  const [aberta, setAberta] = useState<string | null>(null);

  const visiveis = obras.filter(
    (o) =>
      (personagem === 'todas' || o.personagem === personagem) &&
      (tipo === 'todos' || o.tipo === tipo),
  );
  const obra = obras.find((o) => o.id === aberta);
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

  const navegar = (passo: -1 | 1) => {
    const i = visiveis.findIndex((o) => o.id === aberta);
    setAberta(visiveis[(i + passo + visiveis.length) % visiveis.length]?.id ?? null);
  };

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

      {obras.length > 0 && (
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
      )}

      <div className={styles.mosaico}>
        {obras.map((o) => {
          const descricao = `${t.fas.tipos[o.tipo]} · ${t.fas.personagens[o.personagem]}`;
          return (
            <button
              key={o.id}
              type="button"
              className={styles.obra}
              style={{ '--altura': o.altura } as CSSProperties}
              // fora do filtro a obra fica apagada no lugar, para o mosaico não pular
              disabled={!visiveis.includes(o)}
              aria-label={`${t.fas.abrirPostagem} ${o.autor}: ${descricao}`}
              onClick={() => setAberta(o.id)}
            >
              <VideoLoop base={`/media/fas/${o.id}`} reduzido={reduzido} />
              <span className={styles.tag}>{descricao}</span>
              <span className={styles.selo}>Reel</span>
              <span className={styles.play}>
                <svg width="18" height="18" viewBox="0 0 14 14" fill="currentColor">
                  <path d="M4 2v10l8-5z" />
                </svg>
              </span>
              <span className={styles.autor}>{o.autor}</span>
              <span className={styles.ver}>{t.fas.ver}</span>
            </button>
          );
        })}
        {obras.length === 0 && <p className={styles.vazio}>{t.fas.vazio}</p>}
        <div className={styles.convite}>
          <h3>{t.fas.convite.titulo}</h3>
          <p>{t.fas.convite.texto}</p>
          <a {...linkExterno(LINK_CONTATO)}>{t.fas.convite.botao}</a>
        </div>
      </div>

      {obra && <Janela obra={obra} aoFechar={() => setAberta(null)} aoNavegar={navegar} />}
    </section>
  );
}
