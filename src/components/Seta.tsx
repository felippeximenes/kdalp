/** seta dos botões de anterior e próximo */
export const Seta = ({ para }: { para: 'esquerda' | 'direita' }) => (
  <svg
    aria-hidden="true"
    width="18"
    height="18"
    viewBox="0 0 18 18"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
  >
    <path d={para === 'esquerda' ? 'M11 3L5 9l6 6' : 'M7 3l6 6-6 6'} />
  </svg>
);
