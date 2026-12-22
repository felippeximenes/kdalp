import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ocioso } from '../../hooks/ocioso';

/** o que a rolagem controla; graus e unidades da cena */
export interface Pose {
  /** deslocamento vertical da entrada */
  y: number;
  /** 0 = lado direito, 1 = lado esquerdo */
  trajeto: number;
  /** 0 = frente para a câmera, 90 = de perfil, com a tampa para a direita */
  giro: number;
  tampa: number;
  /** 0–1: luz magenta de dentro */
  luz: number;
}

/** centro e tamanho da abertura na tela, em px do canvas */
export interface Abertura {
  x: number;
  y: number;
  w: number;
  h: number;
}

const FOV = 30;
const DISTANCIA = 7;
const rad = THREE.MathUtils.degToRad;
/** meia altura visível a uma unidade da câmera */
const TAN = Math.tan(rad(FOV / 2));
/** Onde o caixão pisa (altura da tela, no plano dele) e o tamanho. Com a perspectiva, em qualquer giro e
 *  com a porta aberta ele ocupa ~18–81% da tela (celular: ~20–73%, acima do texto), sempre abaixo das
 *  luzes do vídeo. */
const PALCO = { chao: 0.785, escala: 1.035 };
const PALCO_CELULAR = { chao: 0.715, escala: 0.88 };
/** base e altura do caixão no espaço do modelo, com a moldura */
const BASE = -0.025;
const ALTURA = 1.95;
/** névoa na frente da base: centro em relação ao chão e altura (0–1 da tela), profundidade, opacidade e deriva (larguras/s) */
const NEVOAS = [
  { z: 1, dy: -0.015, h: 0.2, opacidade: 0.2, deriva: 0.012 },
  { z: 1.4, dy: 0.03, h: 0.2, opacidade: 0.18, deriva: -0.018 },
  { z: 1.8, dy: 0.07, h: 0.26, opacidade: 0.15, deriva: 0.026 },
];
// abertura frontal do corpo (espaço do modelo: x ±0,33, y 0–1,9, frente em z 0,64)
const ABERTURA = [
  [-0.29, 1.86],
  [0.29, 1.86],
  [0.29, 0.04],
  [-0.29, 0.04],
].map(([x, y]) => new THREE.Vector3(x, y, 0.64));

function textura(w: number, h: number, desenhar: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  // desenha na CPU: na GPU, os degradês compilam shaders e travam a rolagem na primeira visita
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  if (ctx) desenhar(ctx);
  return new THREE.CanvasTexture(cv);
}

/** manchas macias em alfa; emendam na horizontal para a textura correr sem costura */
function texturaNevoa() {
  const t = textura(512, 128, (c) => {
    for (let i = 0; i < 55; i++) {
      const r = 18 + Math.random() * 46;
      const x = Math.random() * 512;
      const y = Math.random() * 128;
      for (const dx of [-512, 0, 512]) {
        const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
        g.addColorStop(0, 'rgb(255 255 255 / 0.9)');
        g.addColorStop(1, 'rgb(255 255 255 / 0)');
        c.setTransform(1.8, 0, 0, 0.7, x + dx, y);
        c.fillStyle = g;
        c.fillRect(-r, -r, 2 * r, 2 * r);
      }
    }
  });
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

/** esfuma a névoa em cima e embaixo */
const texturaBorda = () =>
  textura(1, 64, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, '#000');
    g.addColorStop(0.5, '#fff');
    g.addColorStop(1, '#000');
    c.fillStyle = g;
    c.fillRect(0, 0, 1, 64);
  });

/** Material do reflexo: grava cor × alfa direto no canvas (premultiplicado), sem blending. Assim o teste
 *  de profundidade vale como em material opaco e as faces de dentro não vazam pelas da frente. */
function materialReflexo(
  original: THREE.MeshStandardMaterial,
  uniforms: Record<'uChao' | 'uSome', THREE.IUniform<number>>,
) {
  const m = original.clone();
  m.blending = THREE.NoBlending;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace('void main() {', 'varying float vY;\nvoid main() {')
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvY = (modelMatrix * vec4(transformed, 1.0)).y;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        'void main() {',
        'varying float vY;\nuniform float uChao;\nuniform float uSome;\nvoid main() {',
      )
      .replace(
        '#include <dithering_fragment>',
        `#include <dithering_fragment>
        float fundo = (uChao - vY) / uSome;
        if (fundo < 0.0 || fundo > 1.0) discard;
        gl_FragColor *= 0.18 * (1.0 - fundo);`,
      );
  };
  return m;
}

/** o que o PMREMGenerator só monta dentro do fromScene (three fixo na 0.171) */
interface PmremInterno {
  _setSize(lado: number): void;
  _allocateTargets(): THREE.WebGLRenderTarget;
  _blurMaterial: THREE.Material;
}

/** Luz ambiente do caixão. O fromScene compila os shaders na hora e trava a página à espera de cada um:
 *  aqui eles compilam antes, em paralelo, com os mesmos parâmetros (alvo linear, sem tone mapping). */
async function criarAmbiente(renderer: THREE.WebGLRenderer, pmrem: THREE.PMREMGenerator) {
  const sala = new RoomEnvironment();
  const fundo = new THREE.Mesh(
    new THREE.BoxGeometry(),
    new THREE.MeshBasicMaterial({
      name: 'PMREM.Background',
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
    }),
  );
  const interno = pmrem as unknown as PmremInterno;
  interno._setSize(256);
  const alvo = interno._allocateTargets();
  const camera = new THREE.PerspectiveCamera();

  const tom = renderer.toneMapping;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setRenderTarget(alvo);
  sala.add(fundo);
  const prontos = [
    renderer.compileAsync(sala, camera),
    renderer.compileAsync(new THREE.Mesh(fundo.geometry, interno._blurMaterial), camera),
  ];
  sala.remove(fundo);
  renderer.setRenderTarget(null);
  renderer.toneMapping = tom;
  await Promise.all(prontos);
  await ocioso();

  const { texture } = pmrem.fromScene(sala, 0.04);
  alvo.dispose();
  fundo.geometry.dispose();
  fundo.material.dispose();
  sala.dispose();
  return texture;
}

/** O que fica sob o chão não aparece. É o mesmo corte do clippingPlanes, mas dentro do shader: com o
 *  clippingPlanes o compileAsync prepara outra variante, e o primeiro quadro recompila travando a página. */
function cortarNoChao(m: THREE.Material, uChao: THREE.IUniform<number>) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uChao = uChao;
    s.vertexShader = s.vertexShader
      .replace('void main() {', 'varying float vY;\nvoid main() {')
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvY = (modelMatrix * vec4(transformed, 1.0)).y;',
      );
    s.fragmentShader = s.fragmentShader.replace(
      'void main() {',
      'varying float vY;\nuniform float uChao;\nvoid main() {\nif (vY < uChao) discard;',
    );
  };
}

/** monta em pedaços, cada um numa folga do navegador, para não competir com a rolagem */
export async function criarCena(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  // em produção não lê o log de cada shader da GPU (leitura síncrona que trava a página)
  renderer.debug.checkShaderErrors = import.meta.env.DEV;

  const cena = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const ambiente = await criarAmbiente(renderer, pmrem);
  await ocioso();
  cena.environment = ambiente;
  cena.environmentIntensity = 0.2;

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 50);
  camera.position.z = DISTANCIA;

  // chave branca-rosada de cima; os dois recortes magenta saem dos cones do vídeo, no alto e atrás
  const chave = new THREE.DirectionalLight(0xffd6e6, 1.3);
  chave.position.set(0.5, 6, 4);
  const recortes = [-1, 1].map(() => new THREE.PointLight(0xe0218a, 9, 0, 0));
  cena.add(chave, ...recortes);

  const draco = new DRACOLoader().setDecoderPath('/draco/');
  const gltf = await new GLTFLoader().setDRACOLoader(draco).loadAsync('/media/caixao/caixao.glb');
  draco.dispose();
  await ocioso();
  const modelo = gltf.scene;
  const dobradica = modelo.getObjectByName('dobradica');
  if (!dobradica) throw new Error('caixao.glb sem o nó "dobradica"');

  // os espinhos de baixo passam da base: o que fica sob o chão não aparece
  const chao = { uChao: { value: 0 }, uSome: { value: 1 } };

  // o estanho e os espinhos refletem mais que a madeira
  modelo.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const m = o.material as THREE.MeshStandardMaterial;
    m.envMapIntensity = m.name === 'metal' ? 2.2 : 0.6;
    cortarNoChao(m, chao.uChao);
  });

  // luz magenta dentro do corpo, que acende quando a tampa abre
  const dentro = new THREE.PointLight(0xe0218a, 0, 0, 2);
  dentro.position.set(0, 0.95, 0.42);
  modelo.add(dentro);

  // pivô no centro do caixão: gira no próprio eixo
  modelo.position.set(0, -0.95, -0.32);
  const pivo = new THREE.Group();
  pivo.add(modelo);
  cena.add(pivo);

  // reflexo: cópia espelhada pela base, dentro do mesmo pivô (giro e posição vêm de graça)
  const reflexo = modelo.clone(true);
  reflexo.remove(...reflexo.children.filter((o) => o instanceof THREE.PointLight));
  reflexo.scale.y = -1;
  reflexo.position.y += 2 * BASE;
  const espelhados = new Map<THREE.Material, THREE.Material>();
  reflexo.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const m = o.material as THREE.MeshStandardMaterial;
    const copia = espelhados.get(m) ?? materialReflexo(m, chao);
    espelhados.set(m, copia);
    o.material = copia;
  });
  const dobradicaReflexo = reflexo.getObjectByName('dobradica');
  pivo.add(reflexo);

  const ruido = texturaNevoa();
  const borda = texturaBorda();
  const nevoas = NEVOAS.map((n, i) => {
    const map = ruido.clone();
    map.offset.x = i * 0.37;
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map,
        alphaMap: borda,
        color: 0xb9a0f0,
        opacity: n.opacidade,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    s.renderOrder = 1 + i;
    cena.add(s);
    return { ...n, s, map, x0: map.offset.x };
  });

  let largura = 1;
  let altura = 1;
  let trajeto = { ini: 0, fim: 0, y: 0, escala: 1 };

  function redimensionar() {
    largura = canvas.clientWidth || 1;
    altura = canvas.clientHeight || 1;
    renderer.setSize(largura, altura, false);
    camera.aspect = largura / altura;
    camera.updateProjectionMatrix();
    // meia largura visível no plano do caixão
    const meia = DISTANCIA * TAN * camera.aspect;
    const { chao: alturaChao, escala } = largura < 900 ? PALCO_CELULAR : PALCO;
    // a base pisa no chão do vídeo
    const y = (1 - 2 * alturaChao) * DISTANCIA * TAN + (0.95 - BASE) * escala;
    trajeto =
      largura < 900
        ? { ini: 0.4 * meia, fim: -0.3 * meia, y, escala } // direita → centro-esquerda, texto embaixo
        : { ini: 0.5 * meia, fim: -0.5 * meia, y, escala };
    chao.uSome.value = 0.3 * ALTURA * escala;

    // cones do vídeo: 25% e 75% da largura, no topo da tela, atrás do caixão
    const z = -1.5;
    const alto = (DISTANCIA - z) * TAN;
    recortes.forEach((l, i) => l.position.set((i - 0.5) * alto * camera.aspect, alto, z));

    for (const n of nevoas) {
      const h = 2 * (DISTANCIA - n.z) * TAN;
      n.s.scale.set(h * camera.aspect, h * n.h, 1);
      n.s.position.set(0, h * (0.5 - alturaChao - n.dy), n.z);
      // a mancha mantém o tamanho em qualquer tela: no celular aparece só um trecho da textura
      n.map.repeat.x = camera.aspect / 1.78;
    }
  }
  redimensionar();

  // shaders e texturas prontos antes do primeiro quadro
  await ocioso();
  await renderer.compileAsync(cena, camera);
  const texturas = new Set<THREE.Texture>([...nevoas.map((n) => n.map), borda]);
  modelo.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const { map, normalMap } = o.material as THREE.MeshStandardMaterial;
    if (map) texturas.add(map);
    if (normalMap) texturas.add(normalMap);
  });
  for (const t of texturas) {
    await ocioso();
    renderer.initTexture(t);
  }
  await ocioso();

  return {
    redimensionar,
    render(p: Pose) {
      pivo.position.set(
        THREE.MathUtils.lerp(trajeto.ini, trajeto.fim, p.trajeto),
        trajeto.y + p.y,
        0,
      );
      pivo.scale.setScalar(trajeto.escala);
      // relativo ao olhar: fora do centro, a perspectiva mostraria outro ângulo do caixão
      pivo.rotation.y = rad(p.giro) + Math.atan2(-pivo.position.x, DISTANCIA);
      dobradica.rotation.y = rad(p.tampa); // positivo: a tampa abre para a frente/direita
      if (dobradicaReflexo) dobradicaReflexo.rotation.y = dobradica.rotation.y;
      chao.uChao.value = pivo.position.y + (BASE - 0.95) * trajeto.escala;
      dentro.intensity = p.luz * 9;
      const t = performance.now() / 1000;
      for (const n of nevoas) n.map.offset.x = (n.x0 + t * n.deriva) % 1;
      renderer.render(cena, camera);
    },
    abertura(): Abertura {
      cena.updateMatrixWorld();
      const p = ABERTURA.map((c) => modelo.localToWorld(c.clone()).project(camera));
      const xs = p.map((v) => ((v.x + 1) / 2) * largura);
      const ys = p.map((v) => ((1 - v.y) / 2) * altura);
      const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
      const [y0, y1] = [Math.min(...ys), Math.max(...ys)];
      return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
    },
    dispose() {
      pivo.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        const m = o.material as THREE.MeshStandardMaterial;
        m.map?.dispose();
        m.normalMap?.dispose();
        m.dispose();
      });
      for (const n of nevoas) {
        n.map.dispose();
        n.s.material.dispose();
      }
      borda.dispose();
      ambiente.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

export type Cena = Awaited<ReturnType<typeof criarCena>>;
