import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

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
// abertura frontal do corpo (espaço do modelo: x ±0,33, y 0–1,9, frente em z 0,64)
const ABERTURA = [
  [-0.29, 1.86],
  [0.29, 1.86],
  [0.29, 0.04],
  [-0.29, 0.04],
].map(([x, y]) => new THREE.Vector3(x, y, 0.64));

export async function criarCena(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));

  const cena = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const ambiente = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  cena.environment = ambiente;
  cena.environmentIntensity = 0.35;

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 50);
  camera.position.z = DISTANCIA;

  // chave branca suave de cima/direita, recorte magenta da esquerda, na lateral do caixão
  const chave = new THREE.DirectionalLight(0xffffff, 1.3);
  chave.position.set(3, 4, 5);
  const recorte = new THREE.DirectionalLight(0xe0218a, 4);
  recorte.position.set(-5, 4, 2);
  cena.add(chave, recorte);

  const draco = new DRACOLoader().setDecoderPath('/draco/');
  const gltf = await new GLTFLoader().setDRACOLoader(draco).loadAsync('/media/caixao/caixao.glb');
  draco.dispose();
  const modelo = gltf.scene;
  const dobradica = modelo.getObjectByName('dobradica');
  if (!dobradica) throw new Error('caixao.glb sem o nó "dobradica"');

  // o estanho e os espinhos refletem mais que a madeira
  modelo.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const m = o.material as THREE.MeshStandardMaterial;
    m.envMapIntensity = m.name === 'metal' ? 2.2 : 0.6;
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
    const meia = DISTANCIA * Math.tan(rad(FOV / 2)) * camera.aspect;
    trajeto =
      largura < 900
        ? { ini: 0.45 * meia, fim: -0.3 * meia, y: 0.4, escala: 0.85 } // direita → centro-esquerda, texto embaixo
        : { ini: 0.5 * meia, fim: -0.5 * meia, y: 0, escala: 1.3 };
  }
  redimensionar();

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
      dentro.intensity = p.luz * 9;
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
      modelo.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        const m = o.material as THREE.MeshStandardMaterial;
        m.map?.dispose();
        m.normalMap?.dispose();
        m.dispose();
      });
      ambiente.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

export type Cena = Awaited<ReturnType<typeof criarCena>>;
