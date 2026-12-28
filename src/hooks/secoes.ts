import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useLanguage } from '../i18n/LanguageContext';

/** as seções depois do Hero, na ordem da página: o Trilho no computador, o cabeçalho no celular */
export const SECOES = [
  'retorno',
  'mapa',
  'as-quatro',
  'vozes',
  'linha-do-tempo',
  'ep',
  'alem-do-clipe',
  'feito-por-fas',
  'coracao',
  'assista',
] as const;

export function useNomesDasSecoes(): Record<(typeof SECOES)[number], string> {
  const { t } = useLanguage();
  return {
    retorno: t.retorno.rotulo,
    mapa: t.mapa.rotulo,
    'as-quatro': t.navegacao.quatro,
    vozes: t.navegacao.vozes,
    'linha-do-tempo': t.navegacao.tempo,
    ep: t.navegacao.ep,
    'alem-do-clipe': t.videos.rotulo,
    'feito-por-fas': t.navegacao.fas,
    coracao: t.coracao.rotulo,
    assista: t.assista.rotulo,
  };
}

/** Avisa a cada rolagem qual é a seção atual (-1 no Hero).
 *  A atual é a última seção cujo topo passou do meio da tela. O ScrollTrigger mede os topos uma vez, já com
 *  o espaço das cenas presas: por isso, chame num useEffect, que roda depois de elas criarem os gatilhos delas */
export function observarSecoes(aoRolar: (atual: number) => void) {
  const topos = SECOES.map((id) =>
    ScrollTrigger.create({ trigger: `#${id}`, start: 'top center' }),
  );
  const conferir = () => aoRolar(topos.filter((st) => scrollY >= st.start).length - 1);
  const pagina = ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: conferir,
    onRefresh: conferir,
  });
  return () => [...topos, pagina].forEach((st) => st.kill());
}
