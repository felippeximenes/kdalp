export type EraId = 'pop' | 'more' | 'fogo';

export const eras: { id: EraId; video: string }[] = [
  { id: 'pop', video: 'era-popstars' },
  { id: 'more', video: 'era-more' },
  { id: 'fogo', video: 'era-firestarter' },
];

/** os textos de cada marco estão no i18n (`tempo.marcos`), na mesma ordem */
export const marcos: { ano: string; era: EraId }[] = [
  { ano: '2018', era: 'pop' },
  { ano: '2020', era: 'more' },
  { ano: '2020', era: 'more' },
  { ano: '2021', era: 'more' },
  { ano: '2022', era: 'pop' },
  { ano: '2026', era: 'fogo' },
  { ano: '2026', era: 'fogo' },
];
