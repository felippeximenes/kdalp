import * as THREE from 'three';
import { ocioso } from './ocioso';

/** o que o PMREMGenerator só monta dentro do fromScene (three fixo na 0.171) */
interface PmremInterno {
  _setSize(lado: number): void;
  _allocateTargets(): THREE.WebGLRenderTarget;
  _blurMaterial: THREE.Material;
}

/** Luz ambiente a partir de uma sala. O fromScene compila os shaders na hora e trava a página à espera de
 *  cada um: aqui eles compilam antes, em paralelo, com os mesmos parâmetros (alvo linear, sem tone mapping). */
export async function criarAmbiente(
  renderer: THREE.WebGLRenderer,
  pmrem: THREE.PMREMGenerator,
  sala: THREE.Scene,
  desfoque: number,
) {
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

  const { texture } = pmrem.fromScene(sala, desfoque);
  alvo.dispose();
  fundo.geometry.dispose();
  fundo.material.dispose();
  return texture;
}
