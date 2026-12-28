const ua = navigator.userAgent;

/** Safari, e no iPhone qualquer navegador, inclusive os de dentro dos apps: o motor é sempre o WebKit */
export const SAFARI = /iPhone|iPad|iPod/.test(ua) || /^((?!chrome|android).)*safari/i.test(ua);

/** celular e tablet: pouca memória. O Safari recarrega a página quando ela passa do limite */
export const CELULAR = matchMedia(
  '(max-width: 899px), (hover: none) and (pointer: coarse)',
).matches;

/** densidade do canvas das cenas 3D: no celular, no máximo 1,5 */
export const densidade = (maxima: number) =>
  Math.min(devicePixelRatio, CELULAR ? Math.min(maxima, 1.5) : maxima);
