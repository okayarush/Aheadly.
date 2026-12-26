// Small graphics for the indicator tiles. Each one draws the tile's own value, animates once
// when it appears and then stays still. The number beside it carries the meaning, so all are
// hidden from screen readers.
import React, { useId } from 'react';
import { motion } from 'framer-motion';
import { useReduced } from '../motion';

const clamp = (v) => Math.max(0, Math.min(1, v));
const SETTLE = { type: 'spring', stiffness: 70, damping: 15, delay: 0.18 };

/* Liquid or leaf fill: a clipped shape whose level rises to f (0 to 1). */
function Filled({ shape, f, color, w = 43, h = 51, wave = 0, top, bottom, children }) {
  const id = useId(); const r = useReduced(); const y = bottom - clamp(f) * (bottom - top);
  const surface = `M-34 0${` q8.5 ${-wave * 2} 17 0 t17 0`.repeat(3)} V60 H-34 Z`;
  return (
    <svg width={w} height={h} viewBox="0 0 34 40" aria-hidden="true" style={{ display: 'block' }}>
      <clipPath id={id}><path d={shape} /></clipPath>
      <path d={shape} fill="var(--t-fill)" />
      <g clipPath={`url(#${id})`}><motion.path d={surface} fill={color} initial={r ? false : { x: -26, y: bottom + 4 }} animate={{ x: 0, y }} transition={r ? { duration: 0 } : SETTLE} /></g>
      <path d={shape} fill="none" stroke="var(--t-grey)" strokeWidth="1.5" strokeLinejoin="round" />{children}
    </svg>
  );
}
const DROP = 'M17 2.5C17 2.5 4 16.5 4 25.5a13 13 0 0 0 26 0C30 16.5 17 2.5 17 2.5Z';
const LEAF = 'M17 2C8 8 4 15 4 22.5C4 29.5 9.5 34 17 34S30 29.5 30 22.5C30 15 26 8 17 2Z';
export const Droplet = ({ level }) => <Filled shape={DROP} top={2.5} bottom={38.5} wave={1.4} color="var(--t-water)" f={{ LOW: 0.24, MEDIUM: 0.5, HIGH: 0.78 }[level]} />;
export const Leaf = ({ value }) => <Filled shape={LEAF} top={2} bottom={34} color="var(--t-leaf)" f={value}><path d="M17 38.5V13M17 21l-5-4.5M17 27l6-5.5" fill="none" stroke="var(--t-grey)" strokeWidth="1.5" strokeLinecap="round" /></Filled>;

/* Thermometer. The tick beside it marks the average across wards. */
export function Thermometer({ value, min, max, mean, color }) {
  const id = useId(); const r = useReduced(); const at = (v) => 43 - clamp((v - min) / (max - min)) * 37; const tube = 'M9 7a5 5 0 0 1 10 0V41.5a8.5 8.5 0 1 1-10 0Z';
  return (
    <svg width="34" height="60" viewBox="0 0 34 60" aria-hidden="true" style={{ display: 'block' }}>
      <clipPath id={id}><path d={tube} /></clipPath><path d={tube} fill="var(--t-fill)" />
      <g clipPath={`url(#${id})`}><motion.rect x="0" width="28" height="70" fill={color} initial={r ? false : { y: 43 }} animate={{ y: at(value) }} transition={r ? { duration: 0 } : SETTLE} /></g>
      <path d={tube} fill="none" stroke="var(--t-grey)" strokeWidth="1.5" /><path d={`M22.5 ${at(mean)}h8`} stroke="var(--t-ink)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/* Daily counts as bars that grow in from the oldest day to the latest. Days without cases keep a faint base. */
export function DayBars({ data, color }) {
  const r = useReduced(); if (!data || !data.length) return null; const H = 46; const top = Math.max(1, ...data);
  return (
    <svg width={data.length * 4.6} height={H} viewBox={`0 0 ${data.length * 4.6} ${H}`} aria-hidden="true" style={{ display: 'block' }}>
      {data.map((v, i) => { const h = v ? Math.max(5, (v / top) * H) : 2; return <motion.rect key={i} x={i * 4.6 + 0.6} y={H - h} width="3.4" height={h} rx={v ? 1.7 : 1} fill={v ? color : 'var(--t-edge)'} style={{ originY: 1 }} initial={r ? false : { scaleY: 0 }} animate={{ scaleY: 1 }} transition={r ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 20, delay: 0.12 + i * 0.018 }} />; })}
    </svg>
  );
}

/* Occupancy ring. The caller prints the status in words beside or below it. */
export function Ring({ value, color, size = 116, children }) {
  const r = useReduced(); const R = 50; const C = 2 * Math.PI * R;
  return (
    <div style={{ position: 'relative', width: size, height: size, flex: 'none' }}>
      <svg width={size} height={size} viewBox="0 0 116 116" aria-hidden="true" style={{ display: 'block', transform: 'rotate(-90deg)' }}>
        <circle cx="58" cy="58" r={R} fill="none" stroke="var(--t-fill)" strokeWidth="12" />
        <motion.circle cx="58" cy="58" r={R} fill="none" stroke={color} strokeWidth="12" strokeLinecap="round" strokeDasharray={C} initial={r ? false : { strokeDashoffset: C }} animate={{ strokeDashoffset: C * (1 - clamp(value)) }} transition={r ? { duration: 0 } : { type: 'spring', stiffness: 60, damping: 16, delay: 0.1 }} />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center' }}>{children}</div>
    </div>
  );
}

/* Stock level against its reorder point. */
export function StockBar({ value, limit, color }) {
  const r = useReduced(); const max = Math.max(value, limit) * 1.08;
  return (
    <div aria-hidden="true" style={{ position: 'relative', height: 10, borderRadius: 5, background: 'var(--t-fill)', margin: '10px 0 4px' }}>
      <motion.div style={{ height: '100%', borderRadius: 5, background: color, transformOrigin: 'left', width: `${(value / max) * 100}%`, boxShadow: 'inset 0 0 0 .5px rgba(0,0,0,.25)' }} initial={r ? false : { scaleX: 0 }} animate={{ scaleX: 1 }} transition={r ? { duration: 0 } : SETTLE} />
      <span style={{ position: 'absolute', left: `${(limit / max) * 100}%`, top: -4, height: 18, width: 2, borderRadius: 1, background: 'var(--t-ink)' }} />
    </div>
  );
}
