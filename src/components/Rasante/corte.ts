export type Ponto = [x: number, y: number];

const lim = (x: number, a: number, b: number) => Math.min(1, Math.max(0, (x - a) / (b - a)));
const suave = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/** Tudo o que a kama, a fenda e as lascas precisam saber num quadro, a partir do progresso da cena */
export interface Corte {
  /** 0–1 dentro do trecho da kama */
  f: number;
  /** a ponta atravessa a página, arrasta pela diagonal e volta para trás */
  fura: number;
  corta: number;
  sai: number;
  /** onde a ponta está na diagonal (0 = topo, 1 = base) */
  s: number;
  /** até onde a página está rasgada: 0 = inteira */
  rasgo: number;
  /** meia-largura da fenda, em px */
  vao: number;
  /** opacidade das bordas do papel: somem quando as metades se separam */
  bordas: number;
}

export function lerCorte(p: number): Corte {
  const f = lim(p, 0.03, 0.27);
  const fura = suave(lim(f, 0, 0.22));
  const corta = suave(lim(f, 0.22, 0.8));
  const sai = suave(lim(f, 0.8, 1));
  const s = 0.18 + 0.82 * corta;
  const furou = f > 0 && f < 1 && fura > 0.35;
  return {
    f,
    fura,
    corta,
    sai,
    s,
    rasgo: furou ? s : p > 0.2 ? 1 : 0,
    vao: 6 * (1 - lim(p, 0.2, 0.24)) + 6,
    bordas: 1 - lim(p, 0.2, 0.25),
  };
}

/** ponto `s` da diagonal do corte, de (62%, -2%) a (38%, 102%) */
export const naDiagonal = (s: number, w: number, h: number): Ponto => [
  w * (0.62 - 0.24 * s),
  h * (-0.02 + 1.04 * s),
];

/** A fenda em px: cada borda vai do topo até a ponta e fecha nela. `fora` aponta para a metade direita. */
export function lerFenda({ rasgo, vao }: Corte, w: number, h: number) {
  const [dx, dy] = [-0.24 * w, 1.04 * h];
  const d = Math.hypot(dx, dy);
  const fora: Ponto = [dy / d, -dx / d];
  const borda = (lado: number) =>
    Array.from({ length: 13 }, (_, k): Ponto => {
      const t = (rasgo * k) / 12;
      const g = lado * vao * Math.min(1, (rasgo - t) / 0.22);
      const [x, y] = naDiagonal(t, w, h);
      return [x + fora[0] * g, y + fora[1] * g];
    });
  return { fora, esquerda: borda(-1), direita: borda(1), ponta: naDiagonal(rasgo, w, h) };
}
export type Fenda = ReturnType<typeof lerFenda>;

const poligono = (pts: Ponto[]) =>
  `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})`;

/** recorte das duas metades da ficha: separadas até a ponta, inteiras dali para baixo */
export function recortes({ esquerda, direita, ponta }: Fenda, w: number, h: number) {
  const fim = naDiagonal(1, w, h);
  // 1px por baixo da outra metade onde a página está inteira: sem fio de antialias na emenda
  const sob = ([x, y]: Ponto): Ponto => [x + 1, y];
  return [
    poligono([[0, 0], ...esquerda, sob(ponta), sob(fim), [0, h]]),
    poligono([[w, 0], ...direita, ponta, fim, [w, h]]),
  ] as const;
}

/** bordas do papel cortado, a sombra da aba que levanta e o calor perto da ponta */
export function desenharFenda(
  cx: CanvasRenderingContext2D,
  c: Corte,
  fenda: Fenda,
  w: number,
  h: number,
) {
  const { fora, esquerda, direita, ponta } = fenda;
  const linha = (pts: Ponto[], cor: string | CanvasGradient, largura: number) => {
    cx.beginPath();
    for (const [x, y] of pts) cx.lineTo(x, y);
    cx.lineTo(...ponta);
    cx.strokeStyle = cor;
    cx.lineWidth = largura;
    cx.stroke();
  };
  cx.save();
  cx.globalAlpha = c.bordas;
  cx.lineJoin = 'round';
  cx.shadowBlur = 8;
  cx.shadowColor = 'rgba(0,0,0,.6)';
  linha(
    direita.map(([x, y]) => [x + fora[0] * 3, y + fora[1] * 3]),
    'rgba(0,0,0,.45)',
    6,
  );
  cx.shadowColor = 'transparent';
  linha(esquerda, 'rgba(255,240,245,.9)', 1.3);
  linha(direita, 'rgba(255,240,245,.75)', 1.1);

  const inicio = naDiagonal(Math.max(0, c.rasgo - 0.12), w, h);
  const calor = cx.createLinearGradient(...inicio, ...ponta);
  calor.addColorStop(0, 'rgba(255,79,163,0)');
  calor.addColorStop(1, 'rgba(255,170,210,1)');
  cx.shadowBlur = 18;
  cx.shadowColor = '#ff4fa3';
  linha([inicio], calor, 2.5);
  cx.restore();
}
