import { useEffect, useRef, useState } from 'react';

export const scroller = () => document.getElementById('content');

// Progress of a tall section through its sticky viewport, 0 to 1, without re-rendering React.
// `marks` are the start positions of each step; the hook re-renders only when the step changes.
// With reduced motion, progress snaps to `rests` so nothing pans or zooms between steps.
export function useScrub(marks, { reduced = false, rests } = {}) {
  const ref = useRef(null); const prog = useRef({ target: 0, value: 0 }); const [step, setStep] = useState(0);
  const cfg = useRef(); cfg.current = { marks, rests };
  useEffect(() => {
    const sc = scroller(); if (!sc) return undefined;
    const read = () => {
      const el = ref.current; if (!el) return; const r = el.getBoundingClientRect(); const top = sc.getBoundingClientRect().top;
      const p = Math.max(0, Math.min(1, (top - r.top) / Math.max(1, r.height - sc.clientHeight)));
      let i = 0; cfg.current.marks.forEach((m, k) => { if (p >= m) i = k; });
      prog.current.target = reduced && cfg.current.rests ? cfg.current.rests[i] : p; if (reduced) prog.current.value = prog.current.target; setStep(i);
      if (prog.current.poke) prog.current.poke();
    };
    sc.addEventListener('scroll', read, { passive: true }); window.addEventListener('resize', read); read();
    return () => { sc.removeEventListener('scroll', read); window.removeEventListener('resize', read); };
  }, [reduced]);
  return { ref, prog, step };
}

// Eases the raw progress so wheel ticks read as camera movement.
export const settle = (pr, dt) => { const d = pr.target - pr.value; pr.value = Math.abs(d) < 0.00005 ? pr.target : pr.value + d * (1 - Math.exp(-dt / 120)); return pr.value; };

export const jumpTo = (el, p = 0, smoothly = true) => { const sc = scroller(); if (!el || !sc) return; const top = el.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop; sc.scrollTo({ top: top + p * Math.max(0, el.offsetHeight - sc.clientHeight), behavior: smoothly ? 'smooth' : 'auto' }); };
