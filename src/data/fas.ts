import type { PersonagemId } from './personagens';

export type TipoObra = 'arte' | 'cosplay' | 'video';
export type FiltroPersonagem = 'todas' | PersonagemId | 'grupo';

export interface Obra {
  autor: string;
  tipo: TipoObra;
  personagem: PersonagemId | 'grupo' | 'confirmar';
  /** o código do reel: instagram.com/reel/<codigo>/ */
  codigo: string;
}

// prettier-ignore
export const obras: Obra[] = [
  { autor: '@giuhellsing', tipo: 'cosplay', personagem: 'confirmar', codigo: 'DgyTgxTzRw7' },
  { autor: '@jamelmatthias', tipo: 'video', personagem: 'grupo', codigo: 'DhIo77VC6zS' },
  { autor: '@farahrush', tipo: 'cosplay', personagem: 'kaisa', codigo: 'Derv1FFJ7K0' },
  { autor: '@llullabun', tipo: 'arte', personagem: 'grupo', codigo: 'DgO4JQpoc_m' },
  { autor: '@lnesssine', tipo: 'arte', personagem: 'confirmar', codigo: 'DertOYyJSZo' },
  { autor: '@geeolynx', tipo: 'arte', personagem: 'evelynn', codigo: 'DfhP4QVqKVa' },
  { autor: '@plainsundaee', tipo: 'video', personagem: 'confirmar', codigo: 'DfUrWedyuNI' },
  { autor: '@megalcarmen', tipo: 'cosplay', personagem: 'kaisa', codigo: 'Dg7n8fiSpYp' },
  { autor: '@aeonik_', tipo: 'cosplay', personagem: 'kaisa', codigo: 'DgwXaiVTk5h' },
];

export const linkPost = (o: Obra) => `https://www.instagram.com/reel/${o.codigo}/`;
