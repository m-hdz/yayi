import { useCallback, useEffect, useRef, useState } from 'react';

/** Keeps the little loading veil visible long enough to feel intentional. */
export function useDelayedReady(delay = 520): [boolean, () => void] {
  const [ready, setReady] = useState(false);
  const timer = useRef<number | null>(null);
  const fired = useRef(false);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  const markReady = useCallback(() => {
    if (fired.current) return;
    fired.current = true;
    timer.current = window.setTimeout(() => setReady(true), delay);
  }, [delay]);

  return [ready, markReady];
}
