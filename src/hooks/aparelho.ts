const ua = navigator.userAgent;

/** Safari, e no iPhone qualquer navegador, inclusive os de dentro dos apps: o motor é sempre o WebKit */
export const SAFARI = /iPhone|iPad|iPod/.test(ua) || /^((?!chrome|android).)*safari/i.test(ua);
