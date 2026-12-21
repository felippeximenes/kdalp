import * as THREE from 'three';
import type { RegiaoId } from '../../data/regioes';
import { ALTURA, COR, ALFA, H, PONTOS, W, type Marca } from './pontos';

/** tamanho do plano e altura máxima do relevo, em unidades da cena */
const LX = 3.352;
const LY = 2;
const LZ = 0.085;
const ELEVACAO = THREE.MathUtils.degToRad(56);
/** inclinação máxima seguindo o mouse, em rad */
const GIRO = 0.12;
const INCLINACAO = 0.08;

/** para onde a câmera olha e quanto se aproxima em cada região */
const FOCOS: Record<RegiaoId, { x: number; z: number; zoom: number }> = {
  jonia: { x: 0.12, z: -0.08, zoom: 0.95 },
  shurima: { x: 0.02, z: 0.07, zoom: 0.95 },
  sombra: { x: 0, z: 0, zoom: 1 },
};

/** altura (0–1) no ponto u,v do plano */
function lerRelevo(img: HTMLImageElement) {
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  // lido uma vez na CPU: sem isso o navegador lê o canvas de volta da GPU no meio da rolagem
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('canvas 2D indisponível');
  ctx.drawImage(img, 0, 0, W, H);
  const { data } = ctx.getImageData(0, 0, W, H);
  return (u: number, v: number) =>
    (data[(Math.round((1 - v) * (H - 1)) * W + Math.round(u * (W - 1))) * 4] ?? 0) / 255;
}

interface Opcoes {
  /** recebe o canvas; os marcadores são posicionados em relação a ele */
  palco: HTMLElement;
  /** onde o mouse é ouvido */
  secao: HTMLElement;
  marcas: Record<Marca, HTMLElement | null>;
  aberta: RegiaoId;
  reduzido: boolean;
}

export async function criarCena({ palco, secao, marcas, aberta, reduzido }: Opcoes) {
  const texturas = new THREE.TextureLoader();
  const [imgAltura, cor, alfa] = await Promise.all([
    new THREE.ImageLoader().loadAsync(ALTURA),
    texturas.loadAsync(COR),
    texturas.loadAsync(ALFA),
  ]);
  const relevo = lerRelevo(imgAltura);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  // em produção não lê o log de cada shader da GPU (leitura síncrona que trava a página)
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  palco.prepend(canvas);

  const cena = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  const sol = new THREE.DirectionalLight(0xfff0e6, 1.7);
  sol.position.set(-2.5, 3, 1.5);
  const brilho = new THREE.PointLight(0xff4fa3, 2.2, 5, 1.8);
  brilho.position.set(1.6, 0.8, -0.6);
  cena.add(new THREE.HemisphereLight(0xfff6f0, 0x2a0a18, 1), sol, brilho);

  const geometria = new THREE.PlaneGeometry(LX, LY, 600, 358);
  const { position, uv } = geometria.attributes as Record<'position' | 'uv', THREE.BufferAttribute>;
  for (let i = 0; i < position.count; i++) {
    position.setZ(i, relevo(uv.getX(i), uv.getY(i)) * LZ);
  }
  geometria.computeVertexNormals();
  cor.colorSpace = THREE.SRGBColorSpace;
  cor.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const material = new THREE.MeshStandardMaterial({
    map: cor,
    alphaMap: alfa,
    transparent: true,
    roughness: 0.85,
    metalness: 0,
  });
  const terra = new THREE.Mesh(geometria, material);
  terra.rotation.x = -Math.PI / 2;
  // o giro acontece dentro da inclinação
  const giro = new THREE.Group().add(terra);
  const mundo = new THREE.Group().add(giro);
  cena.add(mundo);

  const pontos = (Object.keys(PONTOS) as Marca[]).map((id) => {
    const u = PONTOS[id][0] / W;
    const v = 1 - PONTOS[id][1] / H;
    const p = new THREE.Vector3((u - 0.5) * LX, relevo(u, v) * LZ + 0.01, (0.5 - v) * LY);
    return { p, el: marcas[id] };
  });

  let alvo = FOCOS[aberta];
  const foco = { ...alvo };
  /** posição do mouse na seção, de -1 a 1: onde está e onde a inclinação já chegou */
  const mouse = { x: 0, y: 0 };
  const segue = { x: 0, y: 0 };
  let distancia = 5;
  const v = new THREE.Vector3();

  function desenhar(dt: number, agora: number) {
    const kFoco = reduzido ? 1 : Math.min(1, dt * 3);
    const kMouse = Math.min(1, dt * 7);
    foco.x += (alvo.x - foco.x) * kFoco;
    foco.z += (alvo.z - foco.z) * kFoco;
    foco.zoom += (alvo.zoom - foco.zoom) * kFoco;
    segue.x += (mouse.x - segue.x) * kMouse;
    segue.y += (mouse.y - segue.y) * kMouse;

    giro.rotation.y = segue.x * GIRO;
    mundo.rotation.x = segue.y * INCLINACAO;
    const d = distancia * foco.zoom;
    camera.position.set(
      foco.x + segue.x * 0.075,
      Math.sin(ELEVACAO) * d,
      foco.z + Math.cos(ELEVACAO) * d,
    );
    camera.lookAt(foco.x, 0, foco.z);
    if (!reduzido) brilho.intensity = 2.2 + Math.sin(agora * 0.0013) * 0.6;
    renderer.render(cena, camera);

    // depois do render, com as matrizes deste quadro
    for (const { p, el } of pontos) {
      if (!el) continue;
      giro.localToWorld(v.copy(p)).project(camera);
      const x = canvas.offsetLeft + (v.x * 0.5 + 0.5) * canvas.clientWidth;
      const y = canvas.offsetTop + (0.5 - v.y * 0.5) * canvas.clientHeight;
      el.style.transform = `translate(${x}px, ${y}px)`;
    }
  }

  function redimensionar() {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    // o mapa inteiro cabe na largura e na altura, com folga para a inclinação
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    distancia = Math.max(
      ((LX / 2) * 1.12) / (tan * camera.aspect),
      (((LY * Math.sin(ELEVACAO)) / 2) * 1.32 + LY * Math.cos(ELEVACAO) * 0.22) / tan,
    );
    desenhar(0, performance.now()); // mudar o tamanho apaga o canvas
  }
  // shaders e texturas prontos antes do primeiro quadro: a cena monta a meia tela de distância
  await renderer.compileAsync(cena, camera);
  renderer.initTexture(cor);
  renderer.initTexture(alfa);

  const tamanho = new ResizeObserver(redimensionar);
  tamanho.observe(canvas);
  redimensionar();

  // só desenha com o mapa na tela
  let quadro = 0;
  let antes = 0;
  const laco = (agora: number) => {
    desenhar(Math.min(0.05, (agora - antes) / 1000), agora);
    antes = agora;
    quadro = requestAnimationFrame(laco);
  };
  const visivel = new IntersectionObserver(([e]) => {
    cancelAnimationFrame(quadro);
    if (!e?.isIntersecting) return;
    antes = performance.now();
    quadro = requestAnimationFrame(laco);
  });
  visivel.observe(canvas);

  const mover = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const r = secao.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    mouse.y = ((e.clientY - r.top) / r.height) * 2 - 1;
  };
  const soltar = () => {
    mouse.x = mouse.y = 0;
  };
  if (!reduzido) {
    secao.addEventListener('pointermove', mover);
    secao.addEventListener('pointerleave', soltar);
  }

  return {
    focar(id: RegiaoId) {
      alvo = FOCOS[id];
    },
    dispose() {
      cancelAnimationFrame(quadro);
      visivel.disconnect();
      tamanho.disconnect();
      secao.removeEventListener('pointermove', mover);
      secao.removeEventListener('pointerleave', soltar);
      geometria.dispose();
      material.dispose();
      cor.dispose();
      alfa.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}

export type Cena = Awaited<ReturnType<typeof criarCena>>;
