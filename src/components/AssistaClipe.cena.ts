import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { densidade } from '../hooks/aparelho';
import { ocioso } from '../hooks/ocioso';
import { RUIDO } from './Coracao.cena';

const VERT = /* glsl */ `
varying vec2 vUv;
varying float vX;
void main() {
  vUv = uv;
  vX = (modelMatrix * vec4(position, 1.)).x;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`;

// vUv.x vai da base da pílula (0) ao topo (1), de cada lado
const FOGO = /* glsl */ `
uniform float uTempo, uFase, uAcende, uForca;
varying vec2 vUv;
varying float vX;
${RUIDO}
void main() {
  float u = vUv.x, v = 1. - vUv.y, t = uTempo; // o glTF inverte o V da UV
  float acende = 1. - smoothstep(uAcende - .15, uAcende, u);
  if (acende <= 0.) discard;
  // cada lado com seu próprio ruído: não ficam espelhados
  vec2 q = vec2(u * 30. + step(0., vX) * 57.3, v * 3. - uFase);
  float base = fbm(q + vec2(fbm(q * .7 + t * .3) * 1.4, 0.));
  float campo = base * 1.2 + (1. - v) * (.8 + uForca * .35) - .74 - (1. - acende) * .6;
  float chama = smoothstep(0., .05, campo);
  if (chama <= 0.) discard;
  float meio = smoothstep(.22, .27, campo);
  float miolo = smoothstep(.5, .55, campo);
  // como a onda de fogo do trecho: corpo laranja e ouro, ponta rosa
  vec3 c = mix(mix(vec3(.9, .14, .42), vec3(1., .42, .2), meio), vec3(1., .84, .55), miolo);
  float a = chama * (.5 + .4 * meio) * acende * smoothstep(.02, .2, v);
  gl_FragColor = vec4(c * a * (.9 + uForca * .3), a);
}`;

/** O canvas em relação ao botão: folga para as chamas, mais em cima. O CSS (.fogo) usa os mesmos números */
const ALTURA = 4.2;
const SOBE = 0.9;

export interface Chamas {
  /** segundos: entorta as chamas */
  tempo: number;
  /** quanto as chamas já correram para fora. Acumulada, para acelerar sem salto */
  fase: number;
  /** até onde o fogo subiu pela pílula, 0–1,2 */
  acende: number;
  /** quanto o fogo cresce, 0–1 */
  forca: number;
}

/** Aceso e parado */
export const ACESO: Chamas = { tempo: 3, fase: 5.4, acende: 1.2, forca: 0 };

/** O contorno de fogo do botão. Fundo preto opaco, misturado em `screen` pelo CSS, como o coração */
export async function criarFogo(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: false, antialias: true });
  renderer.setPixelRatio(densidade(1.5));
  renderer.setClearColor(0x000000, 1);
  renderer.debug.checkShaderErrors = import.meta.env.DEV;

  const cena = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  camera.position.z = 5;
  const uniforms = {
    uTempo: { value: 0 },
    uFase: { value: 0 },
    uAcende: { value: 0 },
    uForca: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: VERT,
    fragmentShader: FOGO,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const { scene: modelo } = await new GLTFLoader().loadAsync('/media/assista/botao-fogo.glb');
  modelo.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.material = material;
    o.rotation.x = Math.PI / 2; // feito no plano XY do Blender
  });
  cena.add(modelo);

  let ultimo: Chamas | undefined;
  const fogo = {
    /** tamanho do canvas, em px de CSS; mudar apaga o canvas, então redesenha */
    medir(w: number, h: number) {
      renderer.setSize(w, h, false);
      // 1 unidade = altura do botão
      const meia = (ALTURA * w) / h / 2;
      camera.left = -meia;
      camera.right = meia;
      camera.top = ALTURA / 2 + SOBE;
      camera.bottom = -ALTURA / 2 + SOBE;
      camera.updateProjectionMatrix();
      if (ultimo) this.desenhar(ultimo);
    },
    desenhar(c: Chamas) {
      ultimo = c;
      uniforms.uTempo.value = c.tempo;
      uniforms.uFase.value = c.fase;
      uniforms.uAcende.value = c.acende;
      uniforms.uForca.value = c.forca;
      renderer.render(cena, camera);
    },
    dispose() {
      modelo.traverse((o) => {
        if (o instanceof THREE.Mesh) (o.geometry as THREE.BufferGeometry).dispose();
      });
      material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };

  // shaders prontos e um quadro desenhado, ainda longe da tela
  await ocioso();
  await renderer.compileAsync(cena, camera);
  await ocioso();
  fogo.medir(canvas.clientWidth || 1, canvas.clientHeight || 1);
  fogo.desenhar(ACESO);
  renderer.clear();
  ultimo = undefined;
  return fogo;
}

export type FogoCena = Awaited<ReturnType<typeof criarFogo>>;
