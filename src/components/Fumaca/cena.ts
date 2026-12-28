import * as THREE from 'three';
import { aoRedimensionar } from '../../hooks/aoRedimensionar';

const DPR_MAXIMO = 1.5;
/** a fumaça é macia: desenha na metade da resolução e o navegador amplia */
const ESCALA = 0.5;
/** avanço do tempo do shader: por segundo parado e por tela rolada */
const DERIVA = 0.012;
const POR_TELA = 0.16;

const vertexShader = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

// tecido dobrado: um campo de ruído distorcido por ele mesmo (domain warp), cortado em faixas. Cada faixa
// tem uma borda viva e se apaga para um lado só, como luz rasante numa dobra de seda
const fragmentShader = `
uniform float uTempo;
uniform float uProporcao;
varying vec2 vUv;

vec2 grad(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return fract(sin(p) * 43758.5453) * 2.0 - 1.0;
}
float ruido(vec2 p) {
  vec2 i = floor(p);
  vec2 f = p - i;
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(
    mix(dot(grad(i), f), dot(grad(i + vec2(1, 0)), f - vec2(1, 0)), u.x),
    mix(dot(grad(i + vec2(0, 1)), f - vec2(0, 1)), dot(grad(i + vec2(1, 1)), f - vec2(1, 1)), u.x),
    u.y
  );
}
float fbm(vec2 p) {
  return ruido(p) + 0.35 * ruido(p * 2.03 + 7.1);
}

vec3 paleta(float v) {
  vec3 c = mix(vec3(0.039, 0.012, 0.031), vec3(0.133, 0.016, 0.063), smoothstep(0.0, 0.18, v)); // #0a0308 #220410
  c = mix(c, vec3(0.345, 0.008, 0.102), smoothstep(0.14, 0.42, v)); // #58021a
  c = mix(c, vec3(0.588, 0.047, 0.227), smoothstep(0.4, 0.68, v)); // #960c3a
  c = mix(c, vec3(0.843, 0.235, 0.451), smoothstep(0.68, 0.9, v)); // #d73c73
  return mix(c, vec3(0.98, 0.784, 0.843), smoothstep(0.9, 1.0, v)); // #fac8d7
}

void main() {
  vec2 p = (vUv - 0.5) * vec2(uProporcao, 1.0) * 0.95;
  float t = uTempo;
  vec2 q = vec2(fbm(p + vec2(0.0, -t)), fbm(p + vec2(5.2, 1.3 - t * 0.7)));
  vec2 r = vec2(fbm(p + 1.6 * q + vec2(1.7, 9.2 - t)), fbm(p + 1.6 * q + vec2(8.3, 2.8 + t * 0.5)));
  // a rampa inclinada abre as dobras: sem ela, o ruído puro fecha manchas redondas
  float h = dot(p, vec2(0.45, 0.75)) + 1.5 * fbm(p * 0.7 + 1.2 * r + vec2(0.0, -t * 0.6)) - t * 0.35;

  float faixa = h * 1.5;
  float s = fract(faixa);
  float borda = clamp(fwidth(faixa) * 2.0, 0.006, 0.2);
  float dobra = pow(s, 2.8) * (1.0 - smoothstep(1.0 - borda, 1.0, s));
  // a luz só pega em parte do tecido; o resto fica no escuro
  float luz = smoothstep(-0.05, 0.55, fbm(p * 1.1 + r * 0.9 + vec2(3.1, t * 0.4)));
  // a curva segura os brilhos: o rosa claro fica só na beira da dobra
  float v = 1.0 - exp(-1.9 * (dobra * (0.1 + 1.1 * luz) + 0.07 * luz));

  gl_FragColor = vec4(paleta(v), 1.0);
}`;

/** liga a fumaça no canvas, com o shader já compilado; devolve a função que desliga */
export async function criarFumaca(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, powerPreference: 'low-power' });
  // em produção não lê o log de cada shader da GPU (leitura síncrona que trava a página)
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  const uniforms = { uTempo: { value: 3 }, uProporcao: { value: 1 } };
  const geometria = new THREE.PlaneGeometry(2, 2);
  const material = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms });
  const cena = new THREE.Scene();
  const plano = new THREE.Mesh(geometria, material);
  plano.frustumCulled = false;
  cena.add(plano);
  const camera = new THREE.Camera();

  const redimensionar = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    renderer.setPixelRatio(Math.min(devicePixelRatio, DPR_MAXIMO) * ESCALA);
    renderer.setSize(w, h, false);
    uniforms.uProporcao.value = w / h;
  };
  redimensionar();
  const pararDeMedir = aoRedimensionar(canvas, redimensionar);
  // compila sem travar a página e desenha um quadro, ainda sob o preloader: o primeiro quadro na rolagem já sai pronto
  await renderer.compileAsync(cena, camera);
  renderer.render(cena, camera);

  // seções opacas de tela cheia (hero, A troca, caixão) escondem a fumaça: não gasta GPU com elas
  const cobrindo = new Set<Element>();
  const io = new IntersectionObserver(
    (entradas) =>
      entradas.forEach((e) =>
        e.intersectionRect.height > 0.99 * innerHeight
          ? cobrindo.add(e.target)
          : cobrindo.delete(e.target),
      ),
    // o palco é mais alto que a tela enquanto a barra do navegador aparece: a parte visível não chega a 1
    { threshold: Array.from({ length: 61 }, (_, i) => 0.7 + i / 200) },
  );
  document.querySelectorAll('[data-cobre]').forEach((el) => io.observe(el));

  let y = scrollY;
  let antes = performance.now();
  let impulso = 0;
  let raf = requestAnimationFrame(function quadro(agora) {
    raf = requestAnimationFrame(quadro);
    const dt = Math.min((agora - antes) / 1000, 0.1);
    antes = agora;
    impulso += Math.min(Math.abs(scrollY - y) / innerHeight, 0.5) * POR_TELA;
    y = scrollY;
    const passo = impulso * (1 - Math.exp(-dt * 5)); // a rolagem empurra e a fumaça desacelera
    impulso -= passo;
    uniforms.uTempo.value += passo + dt * DERIVA;
    if (!cobrindo.size) renderer.render(cena, camera);
  });

  return () => {
    cancelAnimationFrame(raf);
    io.disconnect();
    pararDeMedir();
    geometria.dispose();
    material.dispose();
    renderer.dispose();
  };
}
