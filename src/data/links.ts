// TODO: preencher os endereços que faltam. Vazio = o link aparece, mas fica desativado.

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

/** e-mail (mailto:) ou formulário: "Fale com a gente" (rodapé) e "Enviar obra" (Feito por fãs) */
export const LINK_CONTATO = '';

/** atributos de um <a> externo; sem endereço, vira link desativado que ainda recebe foco */
export const linkExterno = (url: string) =>
  url
    ? { href: url, target: '_blank', rel: 'noopener noreferrer' }
    : { role: 'link', 'aria-disabled': true, tabIndex: 0 };
