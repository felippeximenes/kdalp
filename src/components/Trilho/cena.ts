import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { densidade } from '../../hooks/aparelho';
import { ocioso } from '../../hooks/ocioso';
import { RUIDO } from '../Coracao.cena';

const VERT = /* glsl */ `
varying vec2 vUv;
varying float vX;
varying vec2 vP;
void main() {
  vUv = uv;
  vX = (modelMatrix * vec4(position, 1.)).x;
  vec4 p = modelViewMatrix * vec4(position, 1.);
  vP = p.xy;
  gl_Position = projectionMatrix * p;
}`;

const FOGO = /* glsl */ `
uniform float uTempo, uForca;
varying vec2 vUv;
varying float vX;
${RUIDO}
void main() {
  float u = vUv.x, v = 1. - vUv.y, t = uTempo; // o glTF inverte o V da UV
  float respira = .12 * sin(t * 2.3) + .08 * sin(t * 5.7 + u * 6.);
  // cada lado com seu próprio ruído: não ficam espelhados
  vec2 q = vec2(u * 11. + step(0., vX) * 31.7, v * 2.2 - t * (3.1 + uForca * 2.));
  float b = fbm(q + vec2(fbm(q * .8 + t * .4) * 1.2, 0.));
  float campo = b * 1.35 + (1. - v) * (.9 + respira + uForca * .4) - .86
    - smoothstep(.78, 1., u) * .45; // na ponta as duas metades se cruzariam
  float chama = smoothstep(0., .06, campo);
  if (chama <= 0.) discard;
  float meio = smoothstep(.22, .28, campo);
  float miolo = smoothstep(.48, .54, campo);
  vec3 c = mix(mix(vec3(.9, .12, .4), vec3(1., .4, .22), meio), vec3(1., .86, .6), miolo);
  float a = chama * (.55 + .4 * meio) * (.9 + .1 * sin(t * 17. + u * 9.));
  gl_FragColor = vec4(c * a * .93, a);
}`;

// a gota de metal: vUv.y vale 1 no centro e 0 na borda
const METAL = /* glsl */ `
uniform float uTempo;
varying vec2 vUv;
varying vec2 vP;
vec3 cromo(float g) {
  vec3 c = mix(vec3(1.), vec3(.945, .93, .957), smoothstep(0., .2, g));
  c = mix(c, vec3(.81, .784, .84), smoothstep(.2, .42, g));
  c = mix(c, vec3(.36, .3, .4), smoothstep(.42, .53, g));
  c = mix(c, vec3(.62, .5, .6), smoothstep(.53, .62, g));
  c = mix(c, vec3(.95, .88, .92), smoothstep(.62, .8, g));
  return mix(c, vec3(1.), smoothstep(.8, 1., g));
}
void main() {
  float k = clamp(vUv.y, 0., 1.);
  float bojo = sqrt(1. - (1. - k) * (1. - k)); // finge a curvatura: as faixas dobram perto da borda
  float g = 1. - clamp((vP.y + .5) / 1.25, 0., 1.);
  g = mix(.5, g, .55 + .45 * bojo) + vP.x * .14 * (1. - bojo);
  vec3 c = cromo(clamp(g, 0., 1.));
  // o fogo de baixo se reflete na metade inferior
  float baixo = smoothstep(.45, 1., g);
  c = mix(c, c * vec3(1., .62, .66) + vec3(.12, .02, .04), baixo * .55);
  // brilho fixo (luz de cima à esquerda) e o reflexo que passa
  vec2 luz = vP - vec2(-.17, .22);
  c += vec3(1.) * exp(-dot(luz, luz) * 90.) * .9;
  float faixa = (vP.x * .8 + vP.y * .6 - (fract(uTempo * .3) * 3.4 - 1.2)) * 7.;
  c += vec3(1., .95, .97) * exp(-faixa * faixa) * .45 * bojo;
  // a borda pega o fogo, com um fio claro por dentro
  c = mix(vec3(1., .38, .48), c, smoothstep(.02, .3, k));
  c += vec3(1., .8, .85) * smoothstep(.12, .18, k) * (1. - smoothstep(.18, .26, k)) * .35;
  gl_FragColor = vec4(c, smoothstep(0., .08, k));
}`;

/** px de CSS, iguais aos do .brasa */
const LARGURA = 56;
const ALTURA = 100;
const FAGULHAS = 13;

export interface Brasa {
  /** segundos */
  tempo: number;
  /** quanto o fogo cresce com o movimento, 0–1 */
  forca: number;
  /** radianos */
  giro: number;
  escala: [x: number, y: number];
  /** quadros de 60 fps desde o último desenho: anda as fagulhas. 0 as esconde */
  passo: number;
}

/** O quadro do movimento reduzido, que também aquece os shaders */
export const PARADA: Brasa = { tempo: 2, forca: 0, giro: 0, escala: [1, 1], passo: 0 };

/** A gota de metal em chamas. Fundo preto opaco, misturado em `screen` pelo CSS, como o coração */
export async function criarBrasa(canvas: HTMLCanvasElement) {
  const { scene: modelo } = await new GLTFLoader().loadAsync('/media/nav/brasa.glb');
  await ocioso();

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: false, antialias: true });
  renderer.setPixelRatio(densidade(2));
  renderer.setSize(LARGURA, ALTURA, false);
  renderer.setClearColor(0x000000, 1);
  renderer.debug.checkShaderErrors = import.meta.env.DEV;

  const cena = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-0.82, 0.82, 2.35, -0.75, 0.1, 10);
  camera.position.z = 5;
  const uniforms = { uTempo: { value: 0 }, uForca: { value: 0 } };
  const material = (fragmentShader: string, blending: THREE.Blending) =>
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: VERT,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      blending,
      side: THREE.DoubleSide,
    });
  const fogo = material(FOGO, THREE.AdditiveBlending);
  const metal = material(METAL, THREE.NormalBlending);
  modelo.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const miolo = o.name.startsWith('Miolo');
    o.material = miolo ? metal : fogo;
    o.renderOrder = miolo ? 2 : 1;
    o.rotation.x = Math.PI / 2; // feito no plano XY do Blender
  });
  cena.add(modelo);

  const pos = new Float32Array(FAGULHAS * 3);
  const vel = new Float32Array(FAGULHAS * 2);
  const soltar = (i: number, y = 0) => {
    pos[i * 3] = (Math.random() - 0.5) * 0.5;
    pos[i * 3 + 1] = 0.45 + Math.random() * 0.3 + y;
    vel[i * 2] = (Math.random() - 0.5) * 0.006;
    vel[i * 2 + 1] = 0.008 + Math.random() * 0.014;
  };
  for (let i = 0; i < FAGULHAS; i++) soltar(i, Math.random() * 1.5);
  const atributo = new THREE.BufferAttribute(pos, 3);
  const pontos = new THREE.Points(
    new THREE.BufferGeometry().setAttribute('position', atributo),
    new THREE.PointsMaterial({
      color: 0xffb27a,
      size: 1.2,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  pontos.frustumCulled = false; // as posições mudam sempre
  cena.add(pontos);

  const brasa = {
    desenhar({ tempo, forca, giro, escala, passo }: Brasa) {
      uniforms.uTempo.value = tempo;
      uniforms.uForca.value = forca;
      modelo.rotation.z = giro;
      modelo.scale.set(...escala, 1);
      pontos.visible = passo > 0;
      for (let i = 0; i < FAGULHAS && passo; i++) {
        const x = i * 3;
        pos[x] = (pos[x] ?? 0) + ((vel[i * 2] ?? 0) + Math.sin(tempo * 3 + i) * 0.0015) * passo;
        pos[x + 1] = (pos[x + 1] ?? 0) + (vel[i * 2 + 1] ?? 0) * passo;
        if ((pos[x + 1] ?? 0) > 2.3) soltar(i);
      }
      atributo.needsUpdate = passo > 0;
      renderer.render(cena, camera);
    },
    dispose() {
      modelo.traverse((o) => {
        if (o instanceof THREE.Mesh) (o.geometry as THREE.BufferGeometry).dispose();
      });
      for (const o of [fogo, metal, pontos.geometry, pontos.material]) o.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };

  // shaders prontos antes de o trilho aparecer
  await renderer.compileAsync(cena, camera);
  await ocioso();
  brasa.desenhar({ ...PARADA, passo: 0.01 });
  brasa.desenhar(PARADA);
  return brasa;
}

export type BrasaCena = Awaited<ReturnType<typeof criarBrasa>>;
