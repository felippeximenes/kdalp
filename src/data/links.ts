// TODO: preencher os endereços que faltam. Vazio = o link aparece, mas fica desativado.

/** perfil ou página oficial do EP nas plataformas de música */
export const LINK_EP = '';
/** e-mail (mailto:) ou formulário: "Fale com a gente" (rodapé) e "Enviar obra" (Feito por fãs) */
export const LINK_CONTATO = '';

/** atributos de um <a> externo; sem endereço, vira link desativado que ainda recebe foco */
export const linkExterno = (url: string) =>
  url
    ? { href: url, target: '_blank', rel: 'noopener noreferrer' }
    : { role: 'link', 'aria-disabled': true, tabIndex: 0 };
