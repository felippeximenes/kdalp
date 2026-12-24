export interface Obra {
  autor: string;
  /** o código do post: instagram.com/<tipo>/<codigo>/ */
  codigo: string;
  /** 'p' para post de imagens; sem nada, é reel */
  tipo?: 'reel' | 'p';
}

// prettier-ignore
export const obras: Obra[] = [
  { autor: '@giuhellsing', codigo: 'DgyTgxTzRw7' },
  { autor: '@jamelmatthias', codigo: 'DhIo77VC6zS' },
  { autor: '@farahrush', codigo: 'Derv1FFJ7K0' },
  { autor: '@llullabun', codigo: 'DgO4JQpoc_m' },
  { autor: '@lnesssine', codigo: 'DertOYyJSZo' },
  { autor: '@geeolynx', codigo: 'DfhP4QVqKVa' },
  { autor: '@plainsundaee', codigo: 'DfUrWedyuNI' },
  { autor: '@megalcarmen', codigo: 'Dg7n8fiSpYp' },
  { autor: '@aeonik_', codigo: 'DgwXaiVTk5h' },
  { autor: '@dannyisonfiree', codigo: 'DglANkUFTSN', tipo: 'p' },
  { autor: '@xoxo._.jo0', codigo: 'DeuDQwehijB' },
];

export const linkPost = (o: Obra) => `https://www.instagram.com/${o.tipo ?? 'reel'}/${o.codigo}/`;
