import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { densidade } from '../hooks/aparelho';
import { ocioso } from '../hooks/ocioso';

const VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`;

// em todas as malhas, vUv.x corre ao longo do traço: 0 na ponta de baixo, 1 no encontro dos lobos
const TRACO = /* glsl */ `
uniform float uProg, uTempo, uBrilho;
varying vec2 vUv;
void main() {
  float u = vUv.x;
  if (u > uProg) discard;
  float core = 1. - abs(vUv.y - .5) * 2.;
  float tr = .95 + .05 * sin(u * 40. - uTempo * 9.); // tremula ao longo do traço
  float cabeca = smoothstep(.06, 0., uProg - u) * step(uProg, .999);
  vec3 c = mix(vec3(1., .08, .42), vec3(1., .95, .98), smoothstep(.3, .8, core));
  float a = smoothstep(0., .35, core) * tr;
  c *= (1.25 + cabeca * 2.) * uBrilho;
  gl_FragColor = vec4(c * a, a);
}`;

const HALO = /* glsl */ `
uniform float uProg, uTempo, uBrilho;
varying vec2 vUv;
void main() {
  float u = vUv.x;
  float f = 1. - smoothstep(uProg - .04, uProg, u);
  if (f <= 0.) discard;
  float core = 1. - abs(vUv.y - .5) * 2.;
  float a = pow(core, 1.9) * .95 * f * smoothstep(0., .1, u) * (1. - smoothstep(.88, 1., u))
    * (.92 + .08 * sin(uTempo * 3. + u * 20.));
  gl_FragColor = vec4(vec3(1., .1, .45) * uBrilho * a, a);
}`;

/** o ruído das chamas, o mesmo no coração e no botão do clipe */
export const RUIDO = /* glsl */ `
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float a = .5, s = 0.;
  for (int i = 0; i < 4; i++) { s += a * n(p); p *= 2.03; a *= .5; }
  return s;
}`;

const FOGO = /* glsl */ `
uniform float uFogo, uTempo;
varying vec2 vUv;
${RUIDO}
void main() {
  float u = vUv.x, v = 1. - vUv.y, t = uTempo; // o glTF inverte o V da UV
  float acende = 1. - smoothstep(uFogo - .12, uFogo, u);
  if (acende <= 0.) discard;
  // línguas de fogo correndo para fora
  vec2 q = vec2(u * 22., v * 3.2 - t * 1.9);
  float base = fbm(q + vec2(fbm(q * .7 + t * .3) * 1.4, 0.));
  float campo = base * 1.2 + (1. - v) * .85 - .74 - (1. - acende) * .6;
  float chama = smoothstep(0., .05, campo);
  if (chama <= 0.) discard;
  float meio = smoothstep(.22, .27, campo);
  float miolo = smoothstep(.5, .55, campo);
  // embaixo laranja e ouro, em cima rosa e carmim, como no clipe
  float baixo = 1. - smoothstep(.15, .55, u);
  vec3 borda = mix(vec3(.75, .04, .28), vec3(.95, .25, .12), baixo);
  vec3 corpo = mix(vec3(.95, .18, .5), vec3(1., .45, .14), baixo);
  vec3 ouro = mix(vec3(1., .58, .76), vec3(1., .78, .38), baixo);
  vec3 c = mix(mix(borda, corpo, meio), ouro, miolo);
  float a = chama * (.5 + .4 * meio) * acende * smoothstep(.04, .22, v);
  gl_FragColor = vec4(c * a * .9, a);
}`;

const FAISCA = /* glsl */ `
uniform float uProg, uTempo, uBrilho;
varying vec2 vUv;
void main() {
  float u = vUv.x, vida = uProg - u;
  if (vida < 0.) discard;
  float seed = fract(u * 913.7);
  // acende quando o traço passa e depois pisca baixinho
  float pisca = .25 + .35 * max(0., sin(uTempo * (6. + seed * 9.) + seed * 40.));
  float a = clamp(exp(-vida * 9.) * 1.4 + pisca * step(.999, uProg), 0., 1.);
  float core = 1. - abs(vUv.y - .5) * 2.;
  vec3 c = mix(vec3(1., .15, .5), vec3(1., .85, .92), core) * 1.6 * uBrilho;
  gl_FragColor = vec4(c * a, a);
}`;

/** prefixo do nome da malha no .glb → shader e ordem de desenho. O que não está aqui é ignorado */
const MALHAS: [prefixo: string, frag: string, ordem: number][] = [
  ['Chama', FOGO, -1],
  ['Halo', HALO, 0],
  ['Faiscas', FAISCA, 0],
  ['Traco', TRACO, 2],
];

const MEIA_ALTURA = 2.35;
const FAGULHAS = 90;

export interface Quadro {
  /** segundos: move o tremor, as chamas e o pisca */
  tempo: number;
  /** quanto do neon está desenhado, 0–1 */
  traco: number;
  /** até onde o fogo subiu, 0–1,15 */
  fogo: number;
  brilho: number;
  escala: number;
  /** inclinação do coração, em radianos */
  giro: [x: number, y: number, z: number];
  /** opacidade das fagulhas que sobem */
  fagulhas: number;
  /** quanto as fagulhas andam, em quadros de 60 Hz */
  passo: number;
}

/** O coração pronto e parado, com o fogo aceso */
export const PRONTO: Quadro = {
  tempo: 0,
  traco: 1,
  fogo: 1.15,
  brilho: 1,
  escala: 1,
  giro: [0, 0, 0],
  fagulhas: 0,
  passo: 0,
};

/** O coração do charme da Ahri. O fundo é preto opaco: quem o mistura com a página é o CSS, em `screen`. */
export async function criarCoracao(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: false, antialias: true });
  renderer.setPixelRatio(densidade(1.5));
  renderer.setClearColor(0x000000, 1);
  // em produção não lê o log de cada shader da GPU (leitura síncrona que trava a página)
  renderer.debug.checkShaderErrors = import.meta.env.DEV;

  const cena = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 50);
  camera.position.z = 5;

  const uniforms = {
    uProg: { value: 0 },
    uTempo: { value: 0 },
    uBrilho: { value: 1 },
    uFogo: { value: 0 },
  };
  const { scene: modelo } = await new GLTFLoader().loadAsync('/media/coracao/coracao-ahri.glb');
  const grupo = new THREE.Group();
  for (const [prefixo, fragmentShader, ordem] of MALHAS) {
    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: VERT,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    for (const o of modelo.children.filter((m) => m.name.startsWith(prefixo))) {
      if (!(o instanceof THREE.Mesh)) continue;
      o.material = material;
      o.renderOrder = ordem;
      // o coração foi feito no plano XY do Blender, e o glTF troca Z por Y: gira de volta
      o.rotation.x = Math.PI / 2;
      o.position.y = 0.12;
      grupo.add(o);
    }
  }
  cena.add(grupo);

  const pos = new Float32Array(FAGULHAS * 3);
  const nasce = (i: number, y: number) => {
    pos[i * 3] = (Math.random() - 0.5) * 2.2;
    pos[i * 3 + 1] = y;
  };
  const vel = Array.from({ length: FAGULHAS }, (_, i) => {
    nasce(i, -1.2 + Math.random() * 2.4);
    return [(Math.random() - 0.5) * 0.004, 0.002 + Math.random() * 0.006] as const;
  });
  const geo = new THREE.BufferGeometry();
  const posicoes = new THREE.BufferAttribute(pos, 3);
  geo.setAttribute('position', posicoes);
  const brasa = new THREE.PointsMaterial({
    color: 0xff6f9f,
    size: 1, // em câmera ortográfica o tamanho é em px, não em unidades da cena
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const pontos = new THREE.Points(geo, brasa);
  pontos.frustumCulled = false;
  cena.add(pontos);

  let ultimo: Quadro | undefined;
  const coracao = {
    /** tamanho da tela, em px de CSS; mudar apaga o canvas, então redesenha */
    medir(w: number, h: number) {
      const a = w / h;
      const meia = a < 1 ? (MEIA_ALTURA / a) * 0.9 : MEIA_ALTURA; // em pé, abre para caber na largura
      renderer.setSize(w, h, false);
      camera.left = -meia * a;
      camera.right = meia * a;
      camera.top = meia;
      camera.bottom = -meia;
      camera.updateProjectionMatrix();
      if (ultimo) this.desenhar({ ...ultimo, passo: 0 });
    },
    desenhar(q: Quadro) {
      ultimo = q;
      uniforms.uTempo.value = q.tempo;
      uniforms.uProg.value = q.traco;
      uniforms.uFogo.value = q.fogo;
      uniforms.uBrilho.value = q.brilho;
      grupo.scale.setScalar(q.escala);
      grupo.rotation.set(...q.giro);
      brasa.opacity = q.fagulhas;
      vel.forEach(([vx, vy], i) => {
        pos[i * 3] = (pos[i * 3] ?? 0) + vx * q.passo;
        const y = (pos[i * 3 + 1] ?? 0) + vy * q.passo;
        if (y > 1.3) nasce(i, -1.3);
        else pos[i * 3 + 1] = y;
      });
      posicoes.needsUpdate = true;
      renderer.render(cena, camera);
    },
    dispose() {
      cena.traverse((o) => {
        if (!(o instanceof THREE.Mesh || o instanceof THREE.Points)) return;
        (o.geometry as THREE.BufferGeometry).dispose();
        (o.material as THREE.Material).dispose();
      });
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };

  // shaders prontos e um quadro inteiro desenhado, ainda longe da tela: o primeiro da rolagem não espera nada
  await ocioso();
  await renderer.compileAsync(cena, camera);
  await ocioso();
  coracao.medir(canvas.clientWidth || 1, canvas.clientHeight || 1);
  coracao.desenhar({ ...PRONTO, fagulhas: 0.5 });
  renderer.clear();
  ultimo = undefined;
  return coracao;
}

export type CoracaoCena = Awaited<ReturnType<typeof criarCoracao>>;
