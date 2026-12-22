import type { EraId } from './marcos';

export type TipoVideo = 'lyric' | 'visualizer' | 'concept' | 'oficial' | 'clipe';

/** Vídeos de cada era, na ordem das abas. `id` é o do YouTube; os nomes das faixas não traduzem */
export const eras = [
  {
    id: 'fogo',
    ano: '2026',
    videos: [
      { id: 'R-JywodifoE', nome: 'WATCH ME', tipo: 'lyric' },
      { id: 'WZpcuRYP26E', nome: 'NEVER GOING BACK', tipo: 'visualizer' },
      { id: 'xl307wZk41E', nome: 'GIRLS', tipo: 'oficial' },
    ],
  },
  {
    id: 'more', // ALL OUT
    ano: '2020',
    videos: [
      { id: 'RkID8_gnTxw', nome: 'THE BADDEST', tipo: 'lyric' },
      { id: '3VTkBuxU4yk', nome: 'MORE', tipo: 'clipe' },
      { id: 'xoWxv2yZXLQ', nome: 'VILLAIN', tipo: 'concept' },
      { id: 'E_PbH5y70Tc', nome: 'DRUM GO DUM', tipo: 'concept' },
      { id: 'WW1BpABbzHs', nome: 'I’LL SHOW YOU', tipo: 'concept' },
    ],
  },
  {
    id: 'pop',
    ano: '2018',
    videos: [{ id: 'UOxkGD8qRB4', nome: 'POP/STARS', tipo: 'clipe' }],
  },
] as const satisfies readonly {
  id: EraId;
  ano: string;
  videos: readonly { id: string; nome: string; tipo: TipoVideo }[];
}[];

export type Era = (typeof eras)[number];
export type Video = Era['videos'][number];
export type VideoId = Video['id'];
