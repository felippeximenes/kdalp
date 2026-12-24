import type { Dicionario } from '../i18n/pt';

/** o álbum FIRESTARTER em cada plataforma de música */
export const PLATAFORMAS_EP = [
  {
    id: 'spotify',
    nome: 'Spotify',
    url: 'https://open.spotify.com/album/1trz2cTNpf94R6DdHciSbS',
  },
  {
    id: 'appleMusic',
    nome: 'Apple Music',
    url: 'https://music.apple.com/us/album/firestarter-ep/6814691428',
  },
  { id: 'deezer', nome: 'Deezer', url: 'https://www.deezer.com/en/album/1125601802' },
] as const;
export type PlataformaId = (typeof PLATAFORMAS_EP)[number]['id'];

export const CRIADOR = {
  nome: 'Felippe Ximenes',
  portfolio: 'https://www.felippeximenes.com/',
  instagram: 'https://www.instagram.com/felippidios/',
  linkedin: 'https://www.linkedin.com/in/felippeximenes/',
  email: 'felippelximenes@outlook.com',
} as const;

const mailto = (assunto: string) =>
  `mailto:${CRIADOR.email}?subject=${encodeURIComponent(assunto)}`;

/** "Fale com a gente" (rodapé): pedido para tirar uma obra do ar */
export const mailtoRemocao = (t: Dicionario) => mailto(t.rodape.assuntoRemocao);

/** "Sua arte aqui" (Feito por fãs): envio de obra */
export const mailtoEnvio = (t: Dicionario) => mailto(t.fas.convite.assunto);

/** atributos de um <a> externo (mailto: não abre aba); sem endereço, vira link desativado que ainda
    recebe foco */
export const linkExterno = (url: string) => {
  if (!url) return { role: 'link', 'aria-disabled': true, tabIndex: 0 };
  if (url.startsWith('mailto:')) return { href: url };
  return { href: url, target: '_blank', rel: 'noopener noreferrer' };
};
