import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { criarAmbiente } from '../../hooks/ambiente';
import { densidade } from '../../hooks/aparelho';
import { ocioso } from '../../hooks/ocioso';
import { lerCorte, naDiagonal, type Corte } from './corte';

/** O céu que a lâmina reflete, igual ao cromo dos títulos: rosa embaixo, faixa escura no horizonte, branco
 *  em cima. As caixas são luzes de estúdio e viram os filetes de brilho no fio. */
function pintarCeu() {
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 512;
  // na CPU: na GPU, degradê e desfoque compilam shaders e travam a rolagem na primeira visita
  const cx = cv.getContext('2d', { willReadFrequently: true });
  if (!cx) throw new Error('canvas 2D indisponível');
  const g = cx.createLinearGradient(0, 512, 0, 0);
  const cores: [number, string][] = [
    [0, '#33000f'],
    [0.3, '#f21466'],
    [0.44, '#140308'],
    [0.5, '#000'],
    [0.56, '#050508'],
    [0.66, '#b3b8cc'],
    [0.85, '#fff'],
    [1, '#fff'],
  ];
  for (const [o, c] of cores) g.addColorStop(o, c);
  cx.fillStyle = g;
  cx.fillRect(0, 0, 1024, 512);

  // desfoque pela sombra de um retângulo fora do canvas: o Safari não tem ctx.filter
  const caixa = (x: number, y: number, w: number, h: number, cor: string, blur: number) => {
    cx.shadowColor = cor;
    cx.shadowBlur = 2 * blur;
    cx.shadowOffsetX = 4000;
    cx.fillStyle = '#000';
    cx.fillRect(x - 4000, y, w, h);
  };
  caixa(70, 0, 150, 512, 'rgba(12,4,9,.35)', 18);
  caixa(820, 0, 150, 512, 'rgba(12,4,9,.35)', 18);
  caixa(0, 0, 1024, 200, 'rgba(255,255,255,.18)', 30);
  caixa(0, 30, 34, 300, '#ffffff', 5);
  caixa(992, 30, 32, 300, '#ffffff', 5);
  caixa(240, 70, 26, 220, '#ffffff', 5);
  caixa(770, 50, 20, 240, '#fff2f7', 4);
  caixa(380, 330, 280, 24, '#ff5fae', 8);
  caixa(120, 340, 140, 18, '#ff3d96', 8);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** ponta da lâmina (o vértice de menor x) e a base que leva o modelo aos eixos dela:
 *  u = da ponta ao centro, w = normal (o eixo mais fino) */
function medirLamina(modelo: THREE.Object3D) {
  modelo.updateMatrixWorld(true);
  const ponta = new THREE.Vector3(Infinity, 0, 0);
  const v = new THREE.Vector3();
  let lamina: THREE.Mesh | undefined;
  modelo.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    if (o.name.startsWith('Lamina')) lamina ??= o as THREE.Mesh;
    const pos = (o.geometry as THREE.BufferGeometry).attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      if (v.x < ponta.x) ponta.copy(v);
    }
  });
  if (!lamina) throw new Error('kama.glb sem a malha "Lamina"');

  const caixa = new THREE.Box3().setFromObject(lamina);
  const t = caixa.getSize(new THREE.Vector3());
  const fino = (['x', 'y', 'z'] as const).reduce((a, b) => (t[a] < t[b] ? a : b));
  const w = new THREE.Vector3();
  w[fino] = 1;
  const u = caixa.getCenter(new THREE.Vector3()).sub(ponta).projectOnPlane(w).normalize();
  const base = new THREE.Matrix4().makeBasis(u, new THREE.Vector3().crossVectors(w, u), w).invert();
  return { ponta, base };
}

/** A kama da Akali furando a página. Monta em pedaços, cada um numa folga do navegador. */
export async function criarKama(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(densidade(2));
  renderer.toneMapping = THREE.AgXToneMapping;
  // em produção não lê o log de cada shader da GPU (leitura síncrona que trava a página)
  renderer.debug.checkShaderErrors = import.meta.env.DEV;

  const cena = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.z = 10;

  const ceu = pintarCeu();
  const esfera = new THREE.Mesh(
    new THREE.SphereGeometry(10, 32, 32),
    new THREE.MeshBasicMaterial({ map: ceu, side: THREE.BackSide }),
  );
  await ocioso();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const ambiente = await criarAmbiente(renderer, pmrem, new THREE.Scene().add(esfera), 0);
  cena.environment = ambiente;
  ceu.dispose();
  esfera.geometry.dispose();
  esfera.material.dispose();

  const chave = new THREE.DirectionalLight(0xffffff, 2.2);
  chave.position.set(-3, 4, 6);
  const rosa = new THREE.DirectionalLight(0xff5fae, 1.6);
  rosa.position.set(4, -2, 3);
  // o papel da página: não pinta nada, mas esconde o que está atrás dele
  const papel = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 200),
    new THREE.MeshBasicMaterial({ colorWrite: false }),
  );
  papel.renderOrder = -1;
  cena.add(chave, rosa, papel);

  await ocioso();
  const draco = new DRACOLoader().setDecoderPath('/draco/');
  const { scene: modelo } = await new GLTFLoader()
    .setDRACOLoader(draco)
    .loadAsync('/media/rasante/kama.glb');
  draco.dispose();
  await ocioso();
  modelo.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const m = o.material as THREE.MeshStandardMaterial;
    if (m.name !== 'Cromo') return;
    m.metalness = 1;
    m.envMap = ambiente; // no próprio material: o envMapIntensity não vale para o ambiente da cena
    m.envMapIntensity = 1.35;
  });
  const { ponta, base } = medirLamina(modelo);
  modelo.position.sub(ponta);
  const giro = new THREE.Group().add(modelo);
  cena.add(giro);

  let largura = 1;
  let altura = 1;
  const raio = new THREE.Raycaster();
  const pagina = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const ndc = new THREE.Vector2();
  const [U, V, W] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const M = new THREE.Matrix4();
  const q = new THREE.Quaternion();

  const cenaPronta = {
    /** tamanho da tela, em px de CSS; mudar apaga o canvas */
    medir(w: number, h: number) {
      largura = w;
      altura = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    },
    desenhar({ f, fura, corta, sai, s }: Corte) {
      // a ponta segue a diagonal no plano da página: fura, arrasta e volta para trás
      const [x, y] = naDiagonal(s, largura, altura);
      raio.setFromCamera(ndc.set((x / largura) * 2 - 1, 1 - (y / altura) * 2), camera);
      raio.ray.intersectPlane(pagina, giro.position);
      giro.position.z = -0.8 + 2.2 * fura - 2.2 * sai;
      // de frente para a tela, com o corpo para cima e para a direita (de onde veio o golpe) e inclinada
      // para trás: a ponta atravessa o papel e o resto fica escondido atrás dele
      const ang = Math.atan2(1.04 * altura, 0.24 * largura) + 0.1 * corta;
      const th = 0.15;
      U.set(Math.cos(ang) * Math.cos(th), Math.sin(ang) * Math.cos(th), -Math.sin(th));
      W.set(Math.cos(ang) * Math.sin(th), Math.sin(ang) * Math.sin(th), Math.cos(th));
      V.crossVectors(W, U);
      giro.quaternion.setFromRotationMatrix(M.makeBasis(U, V, W).multiply(base));
      // um leve giro no eixo da lâmina para o brilho correr pelo cromo
      giro.quaternion.premultiply(q.setFromAxisAngle(U, 2.25 - 0.4 * f));
      renderer.render(cena, camera);
    },
    dispose() {
      cena.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        (o.geometry as THREE.BufferGeometry).dispose();
        (o.material as THREE.Material).dispose();
      });
      ambiente.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };

  // shaders prontos e um quadro desenhado, ainda longe da tela: o primeiro da rolagem não espera nada
  await ocioso();
  await renderer.compileAsync(cena, camera);
  await ocioso();
  cenaPronta.medir(canvas.clientWidth || 1, canvas.clientHeight || 1);
  cenaPronta.desenhar(lerCorte(0.15));
  return cenaPronta;
}

export type Kama = Awaited<ReturnType<typeof criarKama>>;
