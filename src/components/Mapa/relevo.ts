import type { RegiaoId } from '../../data/regioes';

/** plano do mapa, em unidades do viewBox */
export const LARGURA = 800;
export const ALTURA = 680;
const PONTOS = 48;
/** quanto as curvas sobem sob o cursor, e o raio da elevação */
const SUBIDA = 34;
const RAIO = 95;

export interface Curva {
  regiao: RegiaoId | 'terreno';
  /** 0 = cume da região */
  nivel: number;
  pontos: [number, number][];
}

interface Morro {
  regiao: Curva['regiao'];
  x: number;
  y: number;
  curvas: number;
  passo: number;
  fase: number;
}

// relevo inventado para o site: não segue o mapa oficial
export const centros = { jonia: [560, 250], shurima: [330, 470], sombra: [170, 210] } as const;
const MORROS: Morro[] = [
  { regiao: 'terreno', x: 400, y: 340, curvas: 14, passo: 37, fase: 1.4 },
  { regiao: 'jonia', x: 560, y: 250, curvas: 9, passo: 21, fase: 0 },
  { regiao: 'shurima', x: 330, y: 470, curvas: 8, passo: 22, fase: 2.1 },
  { regiao: 'sombra', x: 170, y: 210, curvas: 5, passo: 21, fase: 4 },
];

/** curvas de nível: anéis deformados por três ondas que giram devagar de um nível para o outro */
export const curvas: Curva[] = MORROS.flatMap(({ regiao, x, y, curvas: n, passo, fase }) =>
  Array.from({ length: n }, (_, nivel) => {
    const raio = passo * (nivel + 1.3);
    const giro = fase + nivel * 0.16;
    const pontos = Array.from({ length: PONTOS }, (_, i): [number, number] => {
      const a = (i / PONTOS) * Math.PI * 2;
      const r =
        raio *
        (1 +
          0.16 * Math.sin(2 * a + giro) +
          0.12 * Math.sin(3 * a - giro * 1.7) +
          0.05 * Math.sin(7 * a + giro * 2.3));
      return [x + r * Math.cos(a), y + r * 0.86 * Math.sin(a)];
    });
    return { regiao, nivel, pontos };
  }),
);

/** `d` da curva, elevada em volta do cursor; `forca` de 0 (plano) a 1 */
export function caminho({ pontos }: Curva, cx = 0, cy = 0, forca = 0) {
  const p = pontos.map(([x, y]) => {
    const sobe = forca
      ? forca * SUBIDA * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * RAIO ** 2))
      : 0;
    return `${x.toFixed(1)} ${(y - sobe).toFixed(1)}`;
  });
  return `M${p.join('L')}Z`;
}
