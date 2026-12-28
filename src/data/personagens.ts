export type PersonagemId = 'ahri' | 'evelynn' | 'akali' | 'kaisa';

export interface Personagem {
  id: PersonagemId;
  nome: string;
  cores: { bg: string; a1: string; a2: string; fg: string };
  /** object-position vertical do retrato (o topo da cabeça encosta no quadro em algumas) */
  foco?: string;
  /** outro retrato, só na ficha: src/assets/images/<nome>-<largura> */
  retratoFicha?: string;
}

export const CLIPE_ID = 'Mmw-PpWhKFg';
export const linkClipe = () => `https://www.youtube.com/watch?v=${CLIPE_ID}`;

/** na ordem da página */
export const personagens: Personagem[] = [
  {
    id: 'evelynn',
    nome: 'Evelynn',
    cores: { bg: '#2B1838', a1: '#E0218A', a2: '#B9A3E3', fg: '#F4EEF8' },
  },
  {
    id: 'ahri',
    nome: 'Ahri',
    cores: { bg: '#14070A', a1: '#B3122E', a2: '#FFC94A', fg: '#E8DCC8' },
    foco: '0%', // orelhas encostam no topo do quadro
    retratoFicha: 'retrato-ahri-troca', // o último quadro da Troca, que vira a ficha
  },
  {
    id: 'akali',
    nome: 'Akali',
    cores: { bg: '#0F0B0E', a1: '#E5407F', a2: '#C9CED6', fg: '#F7EEF2' },
  },
  {
    id: 'kaisa',
    nome: 'Kai’Sa',
    cores: { bg: '#2A0F5C', a1: '#8A3FFC', a2: '#FFD54A', fg: '#FFF6DA' },
  },
];
