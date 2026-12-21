export type EraId = 'pop' | 'more' | 'fogo';

/** um marco por era; os textos estão no i18n (`tempo.marcos`), na mesma ordem */
export const marcos: { ano: string; era: EraId }[] = [
  { ano: '2018', era: 'pop' },
  { ano: '2020', era: 'more' },
  { ano: '2026', era: 'fogo' },
];

/** arquivo de cada era em public/media/eras */
export const videos: Record<EraId, string> = {
  pop: 'era-popstars',
  more: 'era-more',
  fogo: 'era-firestarter',
};
