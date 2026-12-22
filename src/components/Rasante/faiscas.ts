interface Faisca {
  x: number;
  y: number;
  vx: number;
  vy: number;
  vida: number;
}
interface Lasca extends Faisca {
  giro: number;
  vgiro: number;
  w: number;
  h: number;
}

/** Faíscas rosa/brancas com gravidade e lascas de papel, em px de CSS. Quem chama dita o quadro. */
export function criarFaiscas(canvas: HTMLCanvasElement) {
  const cx = canvas.getContext('2d') as CanvasRenderingContext2D;
  const dpr = Math.min(devicePixelRatio, 1.5); // riscos finos e borrados: não pedem mais que isso
  let faiscas: Faisca[] = [];
  let lascas: Lasca[] = [];
  let sujo = false;

  const limpar = () => {
    if (sujo) cx.clearRect(0, 0, canvas.width, canvas.height);
    sujo = false;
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
        faiscas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, vida: 1 });
      }
    },
    /** lascas de papel: caem devagar, girando */
    lascar: (x: number, y: number, n: number) => {
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
        const v = 1 + Math.random() * 3.5;
        lascas.push({
          x,
          y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          vida: 1,
          giro: Math.random() * 6,
          vgiro: (Math.random() - 0.5) * 0.4,
          w: 2 + Math.random() * 5,
          h: 1 + Math.random() * 2.5,
        });
      }
    },
    /** um quadro; `d` = duração em quadros de 60 Hz, `fundo` desenha por baixo */
    desenhar: (d: number, fundo?: (cx: CanvasRenderingContext2D) => void) => {
      limpar();
      faiscas = faiscas.filter((f) => (f.vida -= 0.035 * d) > 0);
      lascas = lascas.filter((l) => (l.vida -= 0.012 * d) > 0);
      if (!fundo && !faiscas.length && !lascas.length) return;
      sujo = true;
      cx.save();
      cx.scale(dpr, dpr);
      fundo?.(cx);
      const atrito = 0.97 ** d;
      for (const l of lascas) {
        l.vx *= atrito;
        l.vy = l.vy * atrito + 0.09 * d;
        l.x += (l.vx + Math.sin(l.giro) * 0.6) * d;
        l.y += l.vy * d;
        l.giro += l.vgiro * d;
        cx.save();
        cx.translate(l.x, l.y);
        cx.rotate(l.giro);
        cx.fillStyle = `rgba(248, 232, 238, ${l.vida})`;
        cx.fillRect(-l.w / 2, -l.h / 2, l.w, l.h);
        cx.restore();
      }
      cx.lineWidth = 1.6;
      for (const f of faiscas) {
        f.x += f.vx * d;
        f.y += f.vy * d;
        f.vy += 0.25 * d;
        cx.strokeStyle = `rgba(255, ${180 + Math.random() * 60}, 230, ${f.vida})`;
        cx.beginPath();
        cx.moveTo(f.x, f.y);
        cx.lineTo(f.x - f.vx * 1.8, f.y - f.vy * 1.8);
        cx.stroke();
      }
      cx.restore();
    },
    apagar: () => {
      faiscas = [];
      lascas = [];
      limpar();
    },
  };
}
