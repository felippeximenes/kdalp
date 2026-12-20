import type { PersonagemId } from './personagens';

export type RegiaoId = 'jonia' | 'shurima' | 'sombra';

/** na ordem da lista do mapa; `rostos` são os retratos do cartão da região */
export const regioes: { id: RegiaoId; rostos: PersonagemId[] }[] = [
  { id: 'jonia', rostos: ['ahri', 'akali'] },
  { id: 'shurima', rostos: ['kaisa'] },
  { id: 'sombra', rostos: ['evelynn'] },
];
