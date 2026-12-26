import React, { useEffect, useMemo, useRef, useState } from 'react';
import { C } from '../cue/tokens';
import { PATHS, REPLAY_DAYS, THRESHOLD, at } from '../cue/replay';
import { settle } from './scrub';
import { clamp, span } from './cityEngine';

// Calls fn(p) with eased scroll progress while the host is on screen.
export function useFrame(host, prog, fn, reduced, key) {
  const f = useRef(fn); f.current = fn;
  useEffect(() => {
    let raf = 0; let on = false; let last = 0;
    if (reduced) { f.current(1, 0); return undefined; }
    const loop = (n) => { if (!on) return; f.current(prog ? settle(prog.current, last ? Math.min(60, n - last) : 16) : 0, n); last = n; raf = requestAnimationFrame(loop); };
    const io = new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) { last = 0; raf = requestAnimationFrame(loop); } }); io.observe(host.current);
    return () => { on = false; cancelAnimationFrame(raf); io.disconnect(); };
  }, [host, prog, reduced, key]);
}

// Two schematic curves, offset by the published 2 to 5 month lag.
const bell = (x, m, s) => Math.exp(-((x - m) ** 2) / (2 * s * s));
const H = 420; const Y = (v) => H - 40 - v * (H - 90);
const line = (X, m, s, k) => Array.from({ length: 121 }, (_, i) => { const x = (i / 120) * 9; return `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(bell(x, m, s) * k).toFixed(1)}`; }).join('');
export function LagChart({ prog, reduced }) {
  const box = useRef(null); const el = useRef({}); const set = (k) => (n) => { if (n) el.current[k] = n; };
  const [W, setW] = useState(() => (window.innerWidth < 700 ? 480 : 1200)); // redraw narrower on phones so labels stay readable
  useEffect(() => { const on = () => setW(window.innerWidth < 700 ? 480 : 1200); window.addEventListener('resize', on); return () => window.removeEventListener('resize', on); }, []);
  const X = (m) => (m / 9) * W; const [ENV, DIS] = useMemo(() => { const x = (m) => (m / 9) * W; return [line(x, 2.2, 1.05, 0.94), line(x, 5.7, 1.05, 0.86)]; }, [W]);
  useFrame(box, prog, (p) => {
    const e = el.current; const a = span(p, 0.04, 0.36); const b = span(p, 0.4, 0.72); const g = span(p, 0.74, 0.92);
    e.ca.setAttribute('width', W * a); e.cb.setAttribute('width', W * b);
    e.la.style.opacity = span(p, 0.2, 0.3); e.lb.style.opacity = span(p, 0.58, 0.7); e.gap.style.opacity = g; e.gr.setAttribute('width', (X(5.7) - X(2.2)) * g);
  }, reduced, W);
  return (
    <div ref={box} style={{ height: '100%' }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Schematic: environmental stress peaks first, dengue follows two to five months later. The gap between them is the time available to act.">
        <defs><clipPath id="lag-a"><rect ref={set('ca')} width="0" height={H} /></clipPath><clipPath id="lag-b"><rect ref={set('cb')} width="0" height={H} /></clipPath></defs>
        <rect ref={set('gr')} x={X(2.2)} y={Y(0.94)} width="0" height={Y(0) - Y(0.94)} fill={C.actionSoft || '#E8F0F8'} />
        <g clipPath="url(#lag-a)"><path d={`${ENV}L${W} ${Y(0)}L0 ${Y(0)}Z`} fill="#E8894A" opacity=".16" /><path d={ENV} fill="none" stroke="#D8702D" strokeWidth="4" /></g>
        <g clipPath="url(#lag-b)"><path d={`${DIS}L${W} ${Y(0)}L0 ${Y(0)}Z`} fill="#B3372C" opacity=".12" /><path d={DIS} fill="none" stroke="#B3372C" strokeWidth="4" /></g>
        <line x1="0" x2={W} y1={Y(0)} y2={Y(0)} stroke={C.ink} strokeWidth="1.5" />
        {Array.from({ length: 9 }, (_, i) => <text key={i} x={i ? X(i + 0.5) : 0} y={H - 12} textAnchor={i ? 'middle' : 'start'} fontSize="17" fill={C.grey}>{i === 0 ? 'Month 1' : i + 1}</text>)}
        <text ref={set('la')} x={X(2.2)} y={Y(0.94) - 18} textAnchor="middle" fontSize="22" fontWeight="600" fill="#A8501A">Heat and rain shift</text>
        <text ref={set('lb')} x={X(5.7) + 60} y={Y(0.94) - 18} textAnchor="middle" fontSize="22" fontWeight="600" fill="#9E2B21">Dengue peaks</text>
        <g ref={set('gap')}><line x1={X(2.2)} x2={X(5.7)} y1={Y(0.42)} y2={Y(0.42)} stroke={C.ink} strokeWidth="2" />{[2.2, 5.7].map((m) => <line key={m} x1={X(m)} x2={X(m)} y1={Y(0.42) - 9} y2={Y(0.42) + 9} stroke={C.ink} strokeWidth="2" />)}
          <text x={X(3.95)} y={Y(0.42) - 20} textAnchor="middle" fontSize="30" fontWeight="600" letterSpacing="-.6" fill={C.ink}>Time to act</text></g>
      </svg>
    </div>
  );
}

// Many signals in, one score, a few decisions out. Particles carry the meaning; labels are drawn beside them.
const IN = ['Satellite', 'Hospitals', 'ASHA', 'Residents', 'Weather']; const OUT = ['Ward map', 'Planner', 'Field teams', 'Policy brief'];
export function Flow({ reduced }) {
  const box = useRef(null); const cv = useRef(null); const size = useRef([0, 0, 1]);
  const paint = useRef(() => {});
  paint.current = (t) => {
    const [w, h, d] = size.current; const c = cv.current.getContext('2d'); if (!w) return; c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h);
    const tall = w < 700; const fs = tall ? 13 : 17; const hub = [w / 2, h / 2]; const R = tall ? 46 : 64;
    const pos = (i, n, out) => (tall ? [((i + 0.5) / n) * w, out ? h - 26 : 26] : [out ? w - 130 : 110, ((i + 0.5) / n) * h]);
    const curve = (a, b) => (u) => { const v = 1 - u; const m1 = tall ? [a[0], (a[1] + b[1]) / 2] : [(a[0] + b[0]) / 2, a[1]]; const m2 = tall ? [b[0], (a[1] + b[1]) / 2] : [(a[0] + b[0]) / 2, b[1]]; return [0, 1].map((k) => v * v * v * a[k] + 3 * v * v * u * m1[k] + 3 * v * u * u * m2[k] + u * u * u * b[k]); };
    const wire = (f, col, seed, n, fill) => {
      c.strokeStyle = '#C3CEDA'; c.lineWidth = 1.25; c.beginPath(); for (let i = 0; i <= 40; i++) { const q = f(i / 40); if (i) c.lineTo(...q); else c.moveTo(...q); } c.stroke();
      for (let i = 0; i < n; i++) { const u = reduced ? (i + 0.5) / n : ((t / 5200 + i / n + seed) % 1); const q = f(u); c.globalAlpha = Math.min(1, u * 8, (1 - u) * 8); c.fillStyle = col; c.beginPath(); c.arc(q[0], q[1], fill, 0, 7); c.fill(); } c.globalAlpha = 1;
    };
    c.textBaseline = 'middle'; c.font = `600 ${fs}px Archivo, sans-serif`;
    IN.forEach((s, i) => { const a = pos(i, IN.length, false); wire(curve(a, hub), '#D8702D', i * 0.37, 5, 3.2); c.fillStyle = C.ink; c.textAlign = tall ? 'center' : 'right'; c.fillText(s, a[0] - (tall ? 0 : 14), a[1] - (tall ? 16 : 0)); });
    OUT.forEach((s, i) => { const a = pos(i, OUT.length, true); wire(curve(hub, a), C.action || '#1D5A96', i * 0.29, 4, 4.2); c.fillStyle = C.ink; c.textAlign = tall ? 'center' : 'left'; c.fillText(s, a[0] + (tall ? 0 : 14), a[1] + (tall ? 16 : 0)); });
    c.fillStyle = C.ink; c.beginPath(); c.arc(...hub, R, 0, 7); c.fill(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = `600 ${tall ? 24 : 34}px Archivo, sans-serif`; c.fillText('HRI', hub[0], hub[1] - 6); c.font = '500 13px Archivo, sans-serif'; c.fillText('per ward', hub[0], hub[1] + (tall ? 14 : 20));
  };
  useEffect(() => { const fit = () => { const h = box.current; const d = Math.min(window.devicePixelRatio || 1, 2); size.current = [h.clientWidth, h.clientHeight, d]; cv.current.width = h.clientWidth * d; cv.current.height = h.clientHeight * d; cv.current.style.width = '100%'; cv.current.style.height = '100%'; paint.current(0); }; const ro = new ResizeObserver(fit); ro.observe(box.current); document.fonts.ready.then(() => cv.current && paint.current(0)); return () => ro.disconnect(); }, []);
  useFrame(box, null, (p, t) => paint.current(t), reduced);
  return <div ref={box} className="flow" role="img" aria-label={`${IN.join(', ')} feed one Health Risk Index per ward, which feeds the ${OUT.join(', ')}.`}><canvas ref={cv} /></div>;
}

// HRI over the 14 day scenario. Draws both futures up to the current day.
const FW = 520; const FH = 210; const fx = (d) => (d / REPLAY_DAYS) * (FW - 96); const fy = (s) => FH - 26 - (s / 100) * (FH - 40);
const trace = (keys, to) => { const pts = keys.filter(([d]) => d < to).concat([[to, at(keys, to)]]); return pts.map(([d, s], i) => `${i ? 'L' : 'M'}${fx(d).toFixed(1)} ${fy(s).toFixed(1)}`).join(''); };
export const Fork = React.forwardRef(function Fork(_, ref) {
  const a = useRef(null); const b = useRef(null); const la = useRef(null); const lb = useRef(null);
  React.useImperativeHandle(ref, () => ({ set(d) {
    if (!a.current) return; const day = clamp(d, 0.001, REPLAY_DAYS); a.current.setAttribute('d', trace(PATHS.act, day)); b.current.setAttribute('d', day > 6 ? trace(PATHS.wait.filter(([k]) => k >= 6), day) : '');
    [[la, PATHS.act], [lb, PATHS.wait]].forEach(([r, k]) => { r.current.setAttribute('transform', `translate(${fx(day) + 10} ${fy(at(k, day)) + 5})`); r.current.style.opacity = clamp((day - 8.5) / 1.5); });
  } }), []);
  return (
    <div className="fork"><svg viewBox={`0 0 ${FW} ${FH}`} role="img" aria-label="Ward 12 HRI over 14 days. It reaches 73 on day 6. With teams sent on day 7 it falls to 43. Without action it rises to 90.">
      <line x1="0" x2={FW - 96} y1={fy(THRESHOLD)} y2={fy(THRESHOLD)} stroke="#fff" strokeOpacity=".5" strokeDasharray="5 5" /><text x="0" y={fy(THRESHOLD) - 8} fill="#A6B6C5">Action line, 65</text>
      <line x1="0" x2={FW - 96} y1={fy(0)} y2={fy(0)} stroke="#93A6B8" strokeOpacity=".5" />{[0, 7, 14].map((d) => <text key={d} x={fx(d)} y={FH - 6} textAnchor={d ? 'middle' : 'start'} fill="#A6B6C5">Day {d}</text>)}
      <path ref={b} fill="none" stroke="#E46A5E" strokeWidth="2.5" strokeDasharray="6 5" /><path ref={a} fill="none" stroke="#fff" strokeWidth="3" />
      <text ref={la} fill="#fff" fontWeight="600">Act</text><text ref={lb} fill="#F09A91" fontWeight="600">Wait</text>
    </svg></div>
  );
});
