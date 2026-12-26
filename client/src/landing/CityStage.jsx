import React, { useEffect, useRef } from 'react';
import { City } from './cityEngine';
import { settle } from './scrub';

// Hosts one City on a canvas. `frame({ p, t, dt, w, h, city })` returns the state to draw.
// Runs only while on screen; with reduced motion it draws on demand.
export default function CityStage({ features, prog, frame, reduced, label, onPick, onHover, onTurn, poke }) {
  const box = useRef(null); const live = useRef({}); live.current = { frame, onPick, onHover, onTurn };
  useEffect(() => {
    if (!features) return undefined;
    const host = box.current; const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); host.appendChild(cv);
    const c = cv.getContext('2d'); const city = new City(features); let raf = 0; let on = false; let last = 0; let w = 0; let h = 0; let d = 1; let dead = false;
    const paint = (now, dt) => { if (!w || !h) return; const p = prog ? settle(prog.current, reduced ? 1e6 : dt) : 0; c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h); city.draw(c, live.current.frame({ p, t: reduced ? 0 : now, dt: reduced ? 1e6 : dt, w, h, city })); };
    const loop = (now) => { if (!on || dead) return; paint(now, last ? Math.min(60, now - last) : 16); last = now; raf = requestAnimationFrame(loop); };
    const once = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame((n) => !dead && paint(n, 16)); };
    const kick = () => { if (reduced) once(); };
    if (prog) prog.current.poke = kick; if (poke) poke.current = kick;
    const fit = () => { w = host.clientWidth; h = host.clientHeight; d = Math.min(window.devicePixelRatio || 1, 2); cv.width = Math.round(w * d); cv.height = Math.round(h * d); cv.style.width = `${w}px`; cv.style.height = `${h}px`; paint(performance.now(), 0); };
    const ro = new ResizeObserver(fit); ro.observe(host);
    const io = new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting && !reduced; if (on && !was) { last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); } }); io.observe(host);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => !dead && kick());
    let drag = null;
    const at = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const move = (e) => { const L = live.current; if (drag) { const dx = e.clientX - drag.x; if (Math.abs(e.clientX - drag.x0) > 4) drag.moved = true; drag.x = e.clientX; if (L.onTurn) { L.onTurn(dx * 0.35); kick(); } return; } if (!L.onHover) return; const id = city.hit(...at(e)); L.onHover(id, ...at(e)); cv.style.cursor = id ? 'pointer' : 'grab'; kick(); };
    const down = (e) => { if (!live.current.onPick) return; drag = { x: e.clientX, x0: e.clientX, moved: false }; cv.setPointerCapture(e.pointerId); };
    const up = (e) => { if (drag && !drag.moved) { const id = city.hit(...at(e)); if (id) live.current.onPick(id); } drag = null; kick(); };
    const leave = () => { if (live.current.onHover) { live.current.onHover(null); kick(); } }; const cancel = () => { drag = null; };
    if (onPick) { cv.style.touchAction = 'pan-y'; cv.addEventListener('pointermove', move); cv.addEventListener('pointerdown', down); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', cancel); cv.addEventListener('pointerleave', leave); }
    return () => { dead = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); cv.remove(); };
  }, [features, prog, reduced, poke]);
  return <div ref={box} className="city" role="img" aria-label={label} />;
}
