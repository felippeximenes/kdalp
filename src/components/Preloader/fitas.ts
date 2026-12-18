// fitas de seda de fogo magenta: 9 faixas onduladas somadas com 'lighter',
// desenhadas a 1/3 da resolução e desfocadas no CSS (blur sai quase de graça na escala menor)
const ESCALA = 1 / 3;
const CORES = ['224,33,138', '224,33,138', '179,18,46', '138,63,252', '247,182,200'];

const FITAS = Array.from({ length: 9 }, (_, i) => ({
  cor: CORES[i % CORES.length],
  base: 0.15 + (i / 8) * 0.7, // altura relativa
  amp: 0.06 + ((i * 37) % 10) / 100,
  freq: 1.2 + ((i * 53) % 7) / 5,
  vel: 0.00008 + ((i * 29) % 5) / 40000,
  fase: i * 1.7,
  largura: 0.05 + ((i * 41) % 6) / 100,
  alfa: 0.22 + ((i * 17) % 4) / 20,
}));

/** Liga a animação no canvas; devolve a função que para o rAF. */
export function desenharFitas(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  let w = 0;
  let h = 0;
  const medir = () => {
    w = canvas.width = Math.ceil(innerWidth * ESCALA);
    h = canvas.height = Math.ceil(innerHeight * ESCALA);
  };
  medir();
  addEventListener('resize', medir);

  let raf = 0;
  const passos = 48;
  const quadro = (t: number) => {
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    for (const f of FITAS) {
      const fase = f.fase + t * f.vel * 6;
      const y = (x: number) =>
        h *
        (f.base +
          f.amp * Math.sin(x * f.freq * Math.PI * 2 + fase) +
          0.03 * Math.sin(x * 7 + fase * 1.3));
      // espessura respira ao longo da fita: parece seda torcendo
      const esp = (x: number) =>
        h * f.largura * (0.3 + 0.7 * Math.abs(Math.sin(x * 3 + fase * 0.7)));
      ctx.beginPath();
      for (let i = 0; i <= passos; i++) {
        const x = i / passos;
        ctx.lineTo(x * w, y(x) - esp(x) / 2);
      }
      for (let i = passos; i >= 0; i--) {
        const x = i / passos;
        ctx.lineTo(x * w, y(x) + esp(x) / 2);
      }
      const g = ctx.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, `rgba(${f.cor},0)`);
      g.addColorStop(0.5, `rgba(${f.cor},${f.alfa})`);
      g.addColorStop(1, `rgba(${f.cor},0)`);
      ctx.fillStyle = g;
      ctx.fill();
    }
    raf = requestAnimationFrame(quadro);
  };
  raf = requestAnimationFrame(quadro);

  return () => {
    cancelAnimationFrame(raf);
    removeEventListener('resize', medir);
  };
}
