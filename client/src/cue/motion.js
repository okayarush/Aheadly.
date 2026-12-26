import { useEffect, useRef, useState } from 'react';

const query = '(prefers-reduced-motion: reduce)';
export const prefersReduced = () =>
  typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia(query).matches;

export function useReduced() {
  const [r, setR] = useState(prefersReduced);
  useEffect(() => {
    const m = window.matchMedia(query);
    const on = () => setR(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return r;
}

const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

// Writes straight to the DOM node so a ticking number never re-renders React.
export function useTicker(value, { duration = 900, delay = 0, decimals = 0, onLand } = {}) {
  const ref = useRef(null);
  const from = useRef(0);
  const land = useRef(onLand);
  land.current = onLand;
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const put = (v) => { el.textContent = v.toFixed(decimals); };
    if (prefersReduced()) {
      put(value); from.current = value; if (land.current) land.current();
      return undefined;
    }
    let raf; let t0;
    const start = from.current;
    put(start);
    const step = (now) => {
      if (t0 === undefined) t0 = now + delay;
      const p = Math.max(0, Math.min(1, (now - t0) / duration));
      const v = start + (value - start) * easeOutExpo(p);
      put(v);
      from.current = v;
      if (p < 1) raf = requestAnimationFrame(step);
      else if (land.current) land.current();
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, duration, delay, decimals]);
  return ref;
}
