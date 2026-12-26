import React, { useEffect, useId, useRef, useState } from 'react';
import styled from 'styled-components';
import { animate, motion, useDragControls, useMotionValue, useTransform } from 'framer-motion';
import { RISK } from '../tokens';
import { useReduced } from '../motion';

export const SPRING = { type: 'spring', stiffness: 420, damping: 36, mass: 0.9 };

export function useMedia(query) {
  const [on, set] = useState(() => window.matchMedia(query).matches);
  useEffect(() => { const m = window.matchMedia(query); const f = () => set(m.matches); f(); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, [query]);
  return on;
}

/* Segmented switch whose thumb slides to the chosen segment. Scrolls sideways when space is short. */
const Track = styled(motion.div)`display: flex; min-width: 0; overflow-x: auto; scrollbar-width: none; padding: 3px; border-radius: 12px; &::-webkit-scrollbar { display: none; }
  button { position: relative; flex: 1 0 auto; min-height: 34px; padding: 0 13px; background: none; border-radius: 9px; font: 500 13px/1 var(--t-font); color: var(--t-ink); white-space: nowrap; display: grid; place-items: center; transition: transform 140ms; }
  button:active { transform: scale(.96); } button[aria-pressed="true"] { font-weight: 600; } button:focus-visible { outline-offset: -2px; }
  button > i { position: absolute; inset: 0; border-radius: 9px; background: var(--t-thumb); box-shadow: var(--t-thumb-shadow); } button > span { position: relative; display: flex; align-items: center; gap: 6px; } button > span > .ic { margin: -4px 0; } @media (max-width: 1399px) { button > span > .ic { display: none; } } @media (max-width: 480px) { button > span > svg { display: none; } } @media (pointer: coarse) { button { min-height: 40px; } }`;
export function Segmented({ items, value, onChange, label, style, inset }) {
  const id = useId(); const ref = useRef(null);
  useEffect(() => { const t = ref.current; const b = t && t.querySelector('[aria-pressed="true"]'); if (b && t.scrollWidth > t.clientWidth) t.scrollTo({ left: b.offsetLeft - (t.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' }); }, [value]);
  return <Track ref={ref} layoutScroll role="group" aria-label={label} style={inset ? { background: 'var(--t-fill)', maxWidth: '100%', width: 'fit-content', ...style } : style}>{items.map(([k, t, aria]) => <button key={k} type="button" aria-pressed={value === k} aria-label={aria} title={aria} onClick={() => onChange(k)}>{value === k && <motion.i layoutId={id} transition={SPRING} />}<span>{t}</span></button>)}</Track>;
}

/* Risk scale: five bands to scale, with a marker that settles on the ward's score.
   from: an earlier score, kept as a hollow ring while the marker moves away from it. */
const Bar = styled.div`position: relative; margin: 12px 0 24px; height: 10px; display: flex; gap: 2px; > i { display: block; height: 100%; } > i:first-child { border-radius: 5px 0 0 5px; } > i:nth-child(5) { border-radius: 0 5px 5px 0; }
  > b { position: absolute; top: 50%; width: 20px; height: 20px; margin: -10px 0 0 -10px; border-radius: 50%; background: #fff; box-shadow: 0 0 0 .5px rgba(0,0,0,.25), 0 2px 7px rgba(0,0,0,.3); display: grid; place-items: center; } > b::after { content: ''; width: 10px; height: 10px; border-radius: 50%; background: ${(p) => p.$c}; box-shadow: inset 0 0 0 .5px rgba(0,0,0,.3); }
  > u { position: absolute; top: 50%; width: 14px; height: 14px; margin: -7px 0 0 -7px; border-radius: 50%; border: 2.5px solid var(--t-ink); background: var(--t-surface); text-decoration: none; }
  > span { position: absolute; left: 65%; top: -3px; height: 16px; width: 2px; margin-left: -1px; border-radius: 1px; background: var(--t-ink); } > em { position: absolute; left: 65%; top: 16px; transform: translateX(-50%); font: 500 12px/1.3 var(--t-font); color: var(--t-grey); white-space: nowrap; }`;
const PARTS = [['MINIMAL', 30], ['LOW', 15], ['MODERATE', 20], ['HIGH', 15], ['CRITICAL', 20]];
export const RiskScale = ({ value, level, from }) => { const reduced = useReduced(); return <Bar aria-hidden="true" $c={RISK[level].color}>{PARTS.map(([k, w]) => <i key={k} style={{ flex: w, background: RISK[k].color }} />)}<span /><em>Response threshold 65</em>{from != null && from !== value && <u style={{ left: `${from}%` }} />}<motion.b initial={reduced ? false : { left: `${from != null ? from : 0}%` }} animate={{ left: `${value}%` }} transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 130, damping: 19, delay: 0.08 }} /></Bar>; };

/* Bottom sheet for phones and tablets: drag the handle, or press it to step between sizes. */
const SheetBox = styled(motion.aside)`position: absolute; bottom: 0; left: 0; right: 0; margin: 0 auto; max-width: 620px; z-index: 1000; display: flex; flex-direction: column; border-radius: 22px 22px 0 0; background: var(--t-panel); -webkit-backdrop-filter: blur(30px) saturate(180%); backdrop-filter: blur(30px) saturate(180%); box-shadow: inset 0 .5px 0 var(--t-rim), var(--t-shadow); color: var(--t-ink);
  > button { flex: none; width: 100%; height: 28px; padding: 0; background: none; display: grid; place-items: center; touch-action: none; cursor: grab; border-radius: 22px 22px 0 0; } > button::before { content: ''; width: 38px; height: 5px; border-radius: 3px; background: var(--t-grey); opacity: .55; } > button:focus-visible { outline-offset: -4px; }`;
export function BottomSheet({ height, snap, onSnap, scrollRef, label, children }) {
  const reduced = useReduced(); const controls = useDragControls(); const moved = useRef(false);
  const full = Math.max(200, height - 116); const sizes = { peek: Math.min(150, full), half: Math.round(height * 0.44), full }; const target = full - sizes[snap];
  const y = useMotionValue(target); const pad = useTransform(y, (n) => Math.max(0, n) + 28);
  useEffect(() => { if (reduced) { y.set(target); return undefined; } const a = animate(y, target, { type: 'spring', stiffness: 360, damping: 36 }); return () => a.stop(); }, [target, reduced, y]);
  const end = (e, info) => { const at = y.get() + info.velocity.y * 0.16; const next = Object.keys(sizes).reduce((a, b) => (Math.abs(full - sizes[b] - at) < Math.abs(full - sizes[a] - at) ? b : a)); if (next === snap) animate(y, target, SPRING); onSnap(next); };
  return (
    <SheetBox aria-label={label} style={{ y, height: full }} drag="y" dragControls={controls} dragListener={false} dragConstraints={{ top: 0, bottom: full - sizes.peek }} dragElastic={0.08} dragMomentum={false} onDragStart={() => { moved.current = true; }} onDragEnd={end}
      onFocus={(e) => { if (snap !== 'full' && scrollRef.current && scrollRef.current.contains(e.target) && !e.target.hasAttribute('data-ward-title') && e.target.matches(':focus-visible')) onSnap('full'); }}>
      <button type="button" aria-label={snap === 'full' ? 'Make panel smaller' : 'Expand panel'} aria-expanded={snap === 'full'} onPointerDown={(e) => { moved.current = false; controls.start(e); }} onClick={() => { if (!moved.current) onSnap(snap === 'full' ? 'half' : snap === 'half' ? 'full' : 'half'); }} />
      <motion.div ref={scrollRef} style={{ flex: 1, minHeight: 0, overflowY: 'auto', overscrollBehavior: 'contain', paddingBottom: pad }}>{children}</motion.div>
    </SheetBox>
  );
}
