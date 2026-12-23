export interface Obra {
  autor: string;
  /** o código do reel: instagram.com/reel/<codigo>/ */
  codigo: string;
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
];

export const linkPost = (o: Obra) => `https://www.instagram.com/reel/${o.codigo}/`;
