import type { RegiaoId } from '../../data/regioes';

/** no celular o canvas tem menos de 1000 px de largura: a de 2048 dá o mesmo desenho com 1/4 da memória */
export const COR = matchMedia('(max-width: 899px)').matches
  ? '/media/mapa/runeterra-cor-2048.jpg'
  : '/media/mapa/runeterra-cor.jpg';
/** relevo em cinza: preto = mar */
export const ALTURA = '/media/mapa/runeterra-altura.png';
/** transparência em cinza (sem canal alfa): branco = terra */
export const ALFA = '/media/mapa/runeterra-alfa.png';

export type Marca = Exclude<RegiaoId, 'sombra'>;

/** onde fica cada marcador na imagem do mapa, em px (de W × H) */
export const PONTOS: Record<Marca, [number, number]> = {
  jonia: [930, 140],
  shurima: [620, 520],
};
