import { BufferAttribute, PlaneGeometry } from 'three';
import { lerRelevo } from './relevo';

/** Monta a malha do relevo fora da thread principal: são 215 mil vértices com normais, ~80 ms de conta. */
export interface PedidoMalha {
  /** RGBA do mapa de altura, W × H */
  data: Uint8ClampedArray;
  /** tamanho do plano e altura máxima */
  lado: [x: number, y: number, z: number];
}
export type Malha = Record<'position' | 'normal' | 'uv', Float32Array> & { index: Uint32Array };

self.onmessage = ({ data: pedido }: MessageEvent<PedidoMalha>) => {
  const [x, y, z] = pedido.lado;
  const relevo = lerRelevo(pedido.data);
  const g = new PlaneGeometry(x, y, 600, 358);
  const { position, uv } = g.attributes as Record<'position' | 'uv', BufferAttribute>;
  for (let i = 0; i < position.count; i++) {
    position.setZ(i, relevo(uv.getX(i), uv.getY(i)) * z);
  }
  g.computeVertexNormals();
  const malha = {
    position: position.array,
    normal: g.attributes.normal?.array,
    uv: uv.array,
    index: g.index?.array,
  } as Malha;
  self.postMessage(malha, { transfer: Object.values(malha).map((a) => a.buffer) });
};
