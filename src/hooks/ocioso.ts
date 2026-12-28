import { emCalma } from './calma';

/** Espera o navegador ter folga entre um quadro e outro. Com a página ocupada, no máximo 500 ms. */
export const ocioso = async () => {
  await emCalma();
  await new Promise<void>((pronto) => {
    if ('requestIdleCallback' in window) requestIdleCallback(() => pronto(), { timeout: 500 });
    else setTimeout(pronto, 50); // Safari
  });
  await emCalma(); // o título pode ter começado durante a espera
};
