import { gsap } from 'gsap';

interface Faisca {
  x: number;
  y: number;
  vx: number;
  vy: number;
  vida: number;
}

/** Faíscas rosa/brancas com gravidade. Só desenha enquanto houver alguma acesa. */
export function criarFaiscas(canvas: HTMLCanvasElement) {
  const cx = canvas.getContext('2d') as CanvasRenderingContext2D;
  const dpr = Math.min(devicePixelRatio, 1.5); // riscos finos e borrados: não pedem mais que isso
  let acesas: Faisca[] = [];
  let ligado = false;

  const limpar = () => cx.clearRect(0, 0, canvas.width, canvas.height);
  const apagar = () => {
    gsap.ticker.remove(quadro);
    ligado = false;
    acesas = [];
    limpar();
  };
  const quadro = () => {
    const d = Math.min(gsap.ticker.deltaRatio(60), 3);
    acesas = acesas.filter((f) => (f.vida -= 0.035 * d) > 0);
    if (!acesas.length) return apagar();
    limpar();
    cx.lineWidth = 1.6 * dpr;
    for (const f of acesas) {
      f.x += f.vx * d;
      f.y += f.vy * d;
      f.vy += 0.25 * d;
      cx.strokeStyle = `rgba(255, ${180 + Math.random() * 60}, 230, ${f.vida})`;
      cx.beginPath();
      cx.moveTo(f.x * dpr, f.y * dpr);
      cx.lineTo((f.x - f.vx * 1.8) * dpr, (f.y - f.vy * 1.8) * dpr);
      cx.stroke();
    }
  };

  return {
    /** tamanho do canvas, em px de CSS */
    medir: (w: number, h: number) => {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    },
    soltar: (x: number, y: number, n: number) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = 2 + Math.random() * 7;
        acesas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, vida: 1 });
      }
      if (ligado) return;
      ligado = true;
      gsap.ticker.add(quadro);
    },
    apagar,
  };
}
