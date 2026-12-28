let espera: Promise<void> | undefined;
let soltar: (() => void) | undefined;

/** Enquanto o título do Hero se condensa no celular, nada pesado roda junto: as montagens 3D (ocioso) e os
 *  quadros das cenas (sequencia, scrubVideo) esperam acabar */
export function pedirCalma(sim: boolean) {
  if (sim) espera ??= new Promise((ok) => (soltar = ok));
  else {
    soltar?.();
    espera = soltar = undefined;
  }
}
export const emCalma = () => espera;
