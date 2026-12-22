import type { PersonagemId } from './personagens';

export interface Voz {
  nome: string;
  /** personagem que ela canta; também o nome da faixa em public/media/vozes */
  personagem: PersonagemId;
  foto: string;
  /** dimensões do arquivo da foto, em px */
  largura: number;
  altura: number;
  desde2018: boolean;
  perfil: string;
}

export const vozes: Voz[] = [
  {
    nome: 'MIYEON',
    personagem: 'ahri',
    foto: 'miyeon',
    largura: 620,
    altura: 662,
    desde2018: true,
    perfil: 'https://www.instagram.com/noodle.zip/',
  },
  {
    nome: 'SOYEON',
    personagem: 'akali',
    foto: 'soyeon',
    largura: 900,
    altura: 1200,
    desde2018: true,
    perfil: 'https://www.instagram.com/tiny.pretty.j/',
  },
  {
    nome: 'Sophie Powers',
    personagem: 'evelynn',
    foto: 'sophie',
    largura: 900,
    altura: 1200,
    desde2018: false,
    perfil: 'https://www.instagram.com/sophiep0wers/',
  },
  {
    nome: 'Mimi Webb',
    personagem: 'kaisa',
    foto: 'mimi',
    largura: 620,
    altura: 662,
    desde2018: false,
    perfil: 'https://www.instagram.com/mimiiiwebb/',
  },
];
