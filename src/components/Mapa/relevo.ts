// usado também no worker da malha: nada de window aqui
/** tamanho da imagem de altura, em px; a mesma medida dos marcadores */
export const W = 1200;
export const H = 716;

/** altura (0–1) no ponto u,v do plano, a partir do RGBA do mapa de altura */
export const lerRelevo = (data: Uint8ClampedArray) => (u: number, v: number) =>
  (data[(Math.round((1 - v) * (H - 1)) * W + Math.round(u * (W - 1))) * 4] ?? 0) / 255;
