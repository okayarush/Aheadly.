import React, { useEffect, useRef, useSyncExternalStore } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { LETTERS } from '../cue/Logo';
import { useWardPaths } from '../cue/Backdrop';
import { useAppearance } from '../cue/appearance';
import { prefersReduced } from '../cue/motion';
import { C } from '../cue/tokens';
import { T } from '../cue/theme';
import { clamp, smooth, span, track } from './cityEngine';

// The loading screen between the landing page and a portal. The progress is staged, not measured.
// The portal mounts underneath once the screen is covered, so the logo can land on the real one in its top bar.
const PORTALS = {
  '/smc': { flow: 'steady', steps: ['Syncing ward data to CUE', 'Reading heat and vegetation layers', 'Scoring 16 wards', 'Opening the municipal portal'] },
  '/hospital': { flow: 'pulse', steps: ['Syncing case reports to CUE', 'Checking beds and stock', 'Preparing shift handover', 'Opening the hospital portal'] },
  '/community': { flow: 'scatter', steps: ['Syncing sanitation reports to CUE', 'Finding your ward', 'Loading vaccine schedules', 'Opening the community portal'] },
  '/asha-welcome': { flow: 'walk', steps: ['Syncing household surveys to CUE', 'Loading visit lists', 'Checking escalations', 'Opening the ASHA portal'] },
};

// `bg` matches --t-map in cue/theme.js, which is not set on the landing page.
const LOOK = {
  light: { bg: '#EEF0F2', ink: '#1D1D1F', grey: '#55585F', line: '#5B6E88', dot: '29,60,100' },
  dark: { bg: '#14151A', ink: '#F5F5F7', grey: '#B3B6BE', line: '#8FA6C4', dot: '200,220,245' },
};

// Milliseconds: screen covered, sync finished, hand-off starts, end.
const FULL = { cover: 520, synced: 2550, hand: 3100, end: 3650 };
const SHORT = { cover: 160, synced: 160, hand: 700, end: 900 };
const PROGRESS = [[0, 0], [0.26, 0.29], [0.38, 0.34], [0.62, 0.68], [0.74, 0.74], [1, 1]];
const STEP_AT = [0, 0.3, 0.6, 0.85];
const BOX = { x: 480, y: 198, w: 1114, h: 234 }; // the logo's viewBox
const DOTS = 84;

let run = null; const subs = new Set();
const setRun = (v) => { run = v; subs.forEach((f) => f()); };
const subscribe = (f) => { subs.add(f); return () => subs.delete(f); };

// Click handler for a portal link. Modified clicks keep their normal behaviour, such as opening a new tab.
export function enterPortal(e, to) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault(); if (run) return;
  const r = e.currentTarget.getBoundingClientRect(); const mouse = e.detail > 0;
  setRun({ to, x: mouse ? e.clientX : r.left + r.width / 2, y: mouse ? e.clientY : r.top + r.height / 2 });
}

export default function PortalGate() {
  const now = useSyncExternalStore(subscribe, () => run);
  return now ? createPortal(<Gate key={now.to} {...now} />, document.body) : null;
}

function makeDots(flow) {
  return Array.from({ length: DOTS }, (_, i) => {
    const f = i / DOTS; const r = Math.random();
    const born = { steady: f, pulse: Math.floor(f * 5) / 5 + r * 0.035, scatter: r, walk: f }[flow] * 0.76;
    return { ward: flow === 'walk' ? f : (i * 0.618) % 1, born, life: 0.17 + Math.random() * 0.07, bend: (Math.random() - 0.5) * 0.5, size: 1.4 + Math.random() * 1.6, hot: i % 6 === 0 };
  });
}

function Gate({ to, x, y }) {
  const { flow, steps } = PORTALS[to]; const look = LOOK[useAppearance()]; const wards = useWardPaths();
  const navigate = useNavigate(); const { pathname } = useLocation();
  const live = useRef({}); live.current = { navigate, pathname, look };
  const el = useRef({}); const ref = (k) => (n) => { el.current[k] = n; };

  useEffect(() => {
    const n = el.current; const reduced = prefersReduced(); const M = reduced ? SHORT : FULL; const dots = makeDots(flow); const cx = n.dots.getContext('2d');
    let raf = 0; let t = 0; let last = 0; let sent = false; let arrived = false; let waited = 0; let target = null; let step = -1; let pct = -1; let map = null; let vw = 0; let vh = 0; let logo = null;

    const fit = () => {
      vw = window.innerWidth; vh = window.innerHeight; map = null;
      const w = Math.min(vw * 0.66, 540); const h = (w * BOX.h) / BOX.w; logo = { w, h, x: (vw - w) / 2, y: vh * 0.44 - h / 2 };
      Object.assign(n.logo.style, { width: `${w}px`, height: `${h}px`, left: `${logo.x}px`, top: `${logo.y}px` });
      n.tag.style.top = `${logo.y + h + 22}px`; n.status.style.top = `${logo.y + h + 78}px`;
      const d = Math.min(window.devicePixelRatio || 1, 2); n.dots.width = vw * d; n.dots.height = vh * d; cx.setTransform(d, 0, 0, d, 0, 0);
    };

    // The map starts centred behind the logo and ends exactly on the portal's own backdrop.
    const placeMap = () => {
      const svg = document.querySelector('[data-backdrop] svg'); if (!svg || !n.map.firstChild) return;
      const r = svg.getBoundingClientRect(); if (!r.width) return;
      const size = Math.min(vw * 1.1, vh * 1.06); map = { x: r.left, y: r.top, w: r.width, k: size / r.width, dx: (vw - size) / 2 - r.left, dy: (vh - size) / 2 - r.top };
      Object.assign(n.map.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.width}px` });
      map.from = [...n.map.children].map((p) => { const b = p.getBBox(); const at = (o, c, half) => o + ((c + half / 2) / 1000) * size; return [at((vw - size) / 2, b.x, b.width), at((vh - size) / 2, b.y, b.height)]; });
    };

    const drawDots = (s, front) => {
      cx.clearRect(0, 0, vw, vh); if (!map || s <= 0 || s >= 1) return;
      const ex = logo.x + front * logo.w; const ey = logo.y + logo.h / 2;
      dots.forEach((o) => {
        const u = (s - o.born) / o.life; if (u <= 0 || u >= 1) return;
        const [ax, ay] = map.from[Math.floor(o.ward * map.from.length)]; const mx = (ax + ex) / 2 - (ey - ay) * o.bend; const my = (ay + ey) / 2 + (ex - ax) * o.bend;
        const e = u * u * (1.6 - 0.6 * u); const q = 1 - e; const alpha = Math.min(1, u * 6, (1 - u) * 5);
        cx.fillStyle = o.hot ? `rgba(254,145,6,${alpha})` : `rgba(${live.current.look.dot},${alpha * 0.7})`;
        cx.beginPath(); cx.arc(q * q * ax + 2 * q * e * mx + e * e * ex, q * q * ay + 2 * q * e * my + e * e * ey, o.size, 0, 7); cx.fill();
      });
    };

    const done = () => { cancelAnimationFrame(raf); setRun(null); };
    const paint = () => {
      const s = reduced ? 1 : clamp((t - M.cover) / (M.synced - M.cover)); const p = track(s, PROGRESS); const out = span(t, M.hand, M.end); const fade = 1 - span(t, M.hand, M.hand + (M.end - M.hand) * 0.45);

      // Cover: an orange square opens from the click, with the stage just behind it.
      if (reduced) { n.root.style.opacity = span(t, 0, M.cover) * (1 - out); } else {
        const open = (e) => `inset(${y * (1 - e)}px ${(vw - x) * (1 - e)}px ${(vh - y) * (1 - e)}px ${x * (1 - e)}px)`;
        const lead = clamp(t / (M.cover * 0.82)); const seed = 1 - (1 - 0.02) * (1 - lead ** 3);
        n.flash.style.clipPath = open(t < M.cover ? seed : 1); n.flash.style.opacity = t < M.cover ? 1 : 0;
        n.stage.style.clipPath = open(clamp((t - M.cover * 0.18) / (M.cover * 0.82)) ** 3); n.stage.style.opacity = 1 - out;
      }

      // Sync: letters fill left to right while the square rides above the leading edge, then drops into place.
      const front = (p * 1005) / BOX.w; const fall = reduced ? 1 : clamp((t - M.synced) / 260); const drop = fall < 0.6 ? (fall / 0.6) ** 2 : 1 - 0.1 * Math.sin(((fall - 0.6) / 0.4) * Math.PI);
      n.fill.setAttribute('width', p * 1005);
      const beat = reduced ? 0 : Math.sin(clamp((t - M.synced - 260) / 260) * Math.PI) * 0.16; const slide = smooth(clamp(fall / 0.6));
      const sx = p < 1 ? 482 + p * 926 : 1408 + 105 * slide; const sy = 88 + 263 * drop;
      n.square.setAttribute('transform', `translate(${sx + 39.5} ${sy + 39}) scale(${1 + beat})`); n.square.style.opacity = reduced ? 1 : span(t, M.cover * 0.8, M.cover);
      n.word.style.opacity = reduced ? 1 : span(t, M.cover * 0.6, M.cover);
      if (!reduced) drawDots(s, front);
      const i = STEP_AT.filter((a) => p >= a).length - 1; if (i !== step) { step = i; n.step.textContent = steps[i]; if (!reduced && n.step.animate) n.step.animate([{ opacity: 0, transform: 'translateY(7px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'ease-out' }); }
      const v = Math.round(p * 100); if (v !== pct) { pct = v; n.pct.textContent = `${v}%`; }
      n.status.style.opacity = (reduced ? 1 : span(t, M.cover * 0.8, M.cover + 120)) * fade; n.tag.style.opacity = (reduced ? 1 : span(t, M.synced - 120, M.synced + 160)) * fade;

      // Hand off: the logo and the ward lines travel to where the portal already has them.
      if (map && !reduced) {
        const k = map.k + (1 - map.k) * out; n.map.style.transform = `translate(${map.dx * (1 - out)}px, ${map.dy * (1 - out)}px) scale(${k})`; n.map.style.opacity = 0.42 * (1 - out);
        [...n.map.children].forEach((c, j, all) => { c.style.strokeDashoffset = 1 - span(s, (j / all.length) * 0.3, 0.35 + (j / all.length) * 0.3); });
      }
      if (target && !reduced) { const r = target.getBoundingClientRect(); n.logo.style.transform = `translate(${(r.left - logo.x) * out}px, ${(r.top - logo.y) * out}px) scale(${1 + (r.width / logo.w - 1) * out})`; } else if (!reduced) n.logo.style.opacity = 1 - out;
    };

    const tick = (time) => {
      // Long frames, such as the portal mounting, pause the animation instead of skipping part of it.
      const dt = last ? Math.min(40, time - last) : 0; last = time; t += dt;
      // Flushed, so the landing page's listeners are gone before the browser reports its removal to them.
      if (!sent && t >= M.cover) { sent = true; flushSync(() => live.current.navigate(to)); }
      if (live.current.pathname === to) arrived = true; else if (arrived) { done(); return; } // left with the back button
      if (arrived && !map) placeMap();
      if (t >= M.hand && !target) {
        target = arrived ? document.querySelector('a[aria-label="CUE home"] svg') : null;
        if (target) { if (!reduced) target.style.visibility = 'hidden'; } else if (waited < 800) { waited += dt; t = M.hand; }
      }
      if (t >= M.end) { done(); return; }
      paint(); raf = requestAnimationFrame(tick);
    };

    const skip = () => { t = Math.max(t, M.hand); };
    const key = (e) => { if (!['Escape', 'Enter', ' ', 'Tab'].includes(e.key)) return; e.preventDefault(); e.stopPropagation(); if (!e.repeat) skip(); };
    const root = n.root; fit(); paint(); raf = requestAnimationFrame(tick);
    window.addEventListener('resize', fit); window.addEventListener('keydown', key, true); root.addEventListener('click', skip);
    return () => { cancelAnimationFrame(raf); if (target) target.style.visibility = ''; window.removeEventListener('resize', fit); window.removeEventListener('keydown', key, true); root.removeEventListener('click', skip); };
  }, [to, x, y, flow, steps]);

  const full = { position: 'absolute', inset: 0 }; const row = { position: 'absolute', left: 0, right: 0, textAlign: 'center', opacity: 0, textShadow: Array(4).fill(`0 0 5px ${look.bg}`).join(', ') };
  return (
    <div ref={ref('root')} data-portal-gate style={{ position: 'fixed', inset: 0, zIndex: 10000, overflow: 'hidden', fontFamily: T.font, color: look.ink, cursor: 'default', userSelect: 'none' }}>
      <div ref={ref('flash')} style={{ ...full, background: C.orange, clipPath: 'inset(50%)' }} />
      <div ref={ref('stage')} style={{ ...full, background: look.bg }} />
      <svg ref={ref('map')} viewBox="0 0 1000 1000" aria-hidden="true" style={{ position: 'absolute', opacity: 0, transformOrigin: '0 0', fill: 'none', stroke: look.line, strokeWidth: 1.5, strokeLinejoin: 'round', overflow: 'visible' }}>{(wards || []).map((d, i) => <path key={i} d={d} pathLength="1" strokeDasharray="1" strokeDashoffset="1" />)}</svg>
      <canvas ref={ref('dots')} aria-hidden="true" style={{ ...full, width: '100%', height: '100%' }} />
      <svg ref={ref('logo')} viewBox={`${BOX.x} ${BOX.y} ${BOX.w} ${BOX.h}`} aria-hidden="true" style={{ position: 'absolute', transformOrigin: '0 0', overflow: 'visible' }}>
        <defs><clipPath id="gate-fill"><rect ref={ref('fill')} x="481" y="198" width="0" height="234" /></clipPath></defs>
        <g ref={ref('word')} fill={look.ink}><g opacity="0.13">{LETTERS.map((d) => <path key={d} d={d} />)}</g><g clipPath="url(#gate-fill)">{LETTERS.map((d) => <path key={d} d={d} />)}</g></g>
        <rect ref={ref('square')} x="-39.5" y="-39" width="79" height="78" fill={C.orange} />
      </svg>
      <div ref={ref('tag')} style={{ ...row, fontSize: 'clamp(15px, 1.5vw, 19px)', fontWeight: 500 }}>Made in the world of <b style={{ fontWeight: 700 }}>ARVA</b></div>
      <div ref={ref('status')} style={{ ...row, fontSize: 15, color: look.grey, padding: '0 20px' }}><div ref={ref('step')} role="status" /><div ref={ref('pct')} aria-hidden="true" style={{ marginTop: 6, fontSize: 13, fontVariantNumeric: 'tabular-nums' }} /></div>
    </div>
  );
}
