import type { PersonagemId } from './personagens';

export type TipoObra = 'arte' | 'cosplay' | 'video';
export type FiltroPersonagem = 'todas' | PersonagemId | 'grupo';

export interface Obra {
  /** também o nome do loop e do poster em public/media/fas (trechos do clipe, não da obra) */
  id: string;
  autor: string;
  tipo: TipoObra;
  personagem: PersonagemId | 'grupo' | 'confirmar';
  url: string;
  /** altura do cartão no mosaico, em px na tela de 1440 */
  altura: number;
}

const insta = (caminho: string) => `https://www.instagram.com/${caminho}/`;

// prettier-ignore
export const obras: Obra[] = [
  { id: 'giu', autor: '@giuhellsing', tipo: 'cosplay', personagem: 'confirmar', altura: 270, url: insta('giuhellsing/reel/DgyTgxTzRw7') },
  { id: 'jamel', autor: '@jamelmatthias', tipo: 'video', personagem: 'grupo', altura: 213, url: insta('jamelmatthias/reel/DhIo77VC6zS') },
  { id: 'farah', autor: '@farahrush', tipo: 'cosplay', personagem: 'kaisa', altura: 295, url: insta('farahrush/reel/Derv1FFJ7K0') },
  { id: 'llulla', autor: '@llullabun', tipo: 'arte', personagem: 'grupo', altura: 205, url: insta('llullabun/reel/DgO4JQpoc_m') },
  { id: 'lness', autor: '@lnesssine', tipo: 'arte', personagem: 'confirmar', altura: 229, url: insta('lnesssine/reel/DertOYyJSZo') },
  { id: 'geeo', autor: '@geeolynx', tipo: 'arte', personagem: 'evelynn', altura: 245, url: insta('geeolynx/reel/DfhP4QVqKVa') },
  { id: 'plain', autor: '@plainsundaee', tipo: 'video', personagem: 'confirmar', altura: 188, url: insta('plainsundaee/reel/DfUrWedyuNI') },
  { id: 'megal', autor: '@megalcarmen', tipo: 'cosplay', personagem: 'kaisa', altura: 237, url: insta('megalcarmen/reel/Dg7n8fiSpYp') },
  { id: 'aeon', autor: '@aeonik_', tipo: 'cosplay', personagem: 'kaisa', altura: 205, url: insta('aeonik_/reel/DgwXaiVTk5h') },
];
