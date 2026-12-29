import { useEffect, useRef, useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { emCalma } from '../hooks/calma';
import { observarSecoes, SECOES, useNomesDasSecoes } from '../hooks/secoes';
import { useLanguage, type Idioma } from '../i18n/LanguageContext';
import styles from './Header.module.css';

const OPCOES: Idioma[] = ['pt', 'en'];

// px seguidos para esconder e para mostrar; acima de TOPO ele não some
const DESCER = 48;
const SUBIR = 64;
const TOPO = 160;

interface Props {
  /** menos de 900px: no lugar do Trilho, o nome da seção e a linha de progresso */
  estreito: boolean;
  reduzido: boolean;
}

export function Header({ estreito, reduzido }: Props) {
  const { idioma, setIdioma, t } = useLanguage();
  const [oculto, setOculto] = useState(false);
  const linha = useRef<HTMLDivElement>(null);
  const [atual, setAtual] = useState(-1);
  const nomes = useNomesDasSecoes();
  const secao = estreito ? SECOES[atual] : undefined;

  // com as cenas refeitas (`reduzido`), os gatilhos também são
  useEffect(() => {
    if (!estreito) return;
    let vivo = true;
    let ultima = -1;
    const parar = observarSecoes((nova) => {
      ultima = nova;
      const espera = emCalma(); // o título do Hero está se condensando: o nome troca depois
      if (!espera) return setAtual(nova);
      void espera.then(() => vivo && setAtual(ultima));
    });
    return () => {
      vivo = false;
      parar();
    };
  }, [estreito, reduzido]);

  // some ao rolar para baixo, volta ao rolar para cima. Só conta distância seguida na mesma
  // direção: no começo da página o scrollY do iPhone treme alguns px para os dois lados
  useEffect(() => {
    let ultimo = scrollY;
    let andado = 0; // positivo descendo, negativo subindo
    let sentido = 0;
    let escondido = false;
    let quadro = 0;

    const mudar = (valor: boolean) => {
      if (valor === escondido) return;
      escondido = valor;
      setOculto(valor);
    };
    const ler = () => {
      quadro = 0;
      const y = scrollY;
      const fim = document.documentElement.scrollHeight - innerHeight;
      if (linha.current)
        linha.current.style.transform = `scaleX(${Math.min(Math.max(y / fim, 0), 1)})`;
      // quique elástico do iOS, no topo e no fim
      if (y < 0 || y > fim) return;
      const passo = y - ultimo;
      ultimo = y;
      if (passo) {
        // o passo que vira a direção não conta: a trava do título do hero puxa a página
        // de volta num quadro só, e isso não é o leitor subindo
        andado = passo * sentido < 0 ? 0 : andado + passo;
        sentido = passo;
      }
      if (andado >= DESCER && y > TOPO) mudar(true);
      // no topo de tudo ele nunca fica escondido
      else if (andado <= -SUBIR || y === 0) mudar(false);
    };
    const onScroll = () => {
      quadro ||= requestAnimationFrame(ler);
    };
    // a página mudou de lugar sem gesto (refresh das cenas presas, barra do Safari)
    const ressincronizar = () => {
      ultimo = scrollY;
    };

    addEventListener('scroll', onScroll, { passive: true });
    ScrollTrigger.addEventListener('refreshInit', ressincronizar);
    ScrollTrigger.addEventListener('refresh', ressincronizar);
    window.visualViewport?.addEventListener('resize', ressincronizar);
    return () => {
      cancelAnimationFrame(quadro);
      removeEventListener('scroll', onScroll);
      ScrollTrigger.removeEventListener('refreshInit', ressincronizar);
      ScrollTrigger.removeEventListener('refresh', ressincronizar);
      window.visualViewport?.removeEventListener('resize', ressincronizar);
    };
  }, []);

  return (
    <>
      {estreito && <div ref={linha} className={styles.progresso} aria-hidden="true" />}
      <header className={`${styles.topo} ${oculto ? styles.oculto : ''}`}>
        <span className={`rotulo ${styles.marca}`}>
          Firestarter
          {secao && (
            // a chave refaz o elemento, e o fade recomeça a cada troca
            <span key={secao} className={styles.secao}>
              {nomes[secao]}
            </span>
          )}
        </span>
        <div className={styles.idioma} role="group" aria-label={t.idiomaRotulo}>
          {OPCOES.map((op) => (
            <button
              key={op}
              type="button"
              aria-pressed={idioma === op}
              onClick={() => setIdioma(op)}
            >
              {op.toUpperCase()}
            </button>
          ))}
        </div>
      </header>
    </>
  );
}
