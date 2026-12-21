import type { RegiaoId } from '../../data/regioes';

export const COR = '/media/mapa/runeterra-cor.jpg';
/** relevo em cinza: preto = mar */
export const ALTURA = '/media/mapa/runeterra-altura.png';
/** transparência em cinza (sem canal alfa): branco = terra */
export const ALFA = '/media/mapa/runeterra-alfa.png';

export type Marca = Exclude<RegiaoId, 'sombra'>;

/** tamanho da imagem do mapa e onde fica cada marcador nela, em px */
export const W = 1200;
export const H = 716;
export const PONTOS: Record<Marca, [number, number]> = {
  jonia: [930, 140],
  shurima: [620, 520],
};
