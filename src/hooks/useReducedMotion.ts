import { useEffect, useState } from 'react';

/** acompanha uma media query */
export function useMedia(query: string) {
  const [casa, setCasa] = useState(() => matchMedia(query).matches);

  useEffect(() => {
    const mq = matchMedia(query);
    const onChange = () => setCasa(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [query]);

  return casa;
}

export const useReducedMotion = () => useMedia('(prefers-reduced-motion: reduce)');
