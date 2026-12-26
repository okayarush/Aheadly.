import React, { useEffect, useRef } from 'react';
import { geoMercator } from 'd3';
import WardField from './WardField';
import { useReduced } from '../motion';

// WardField without a tile map. `camera` is a ref: { ward: id|null, k: zoom, dx, dy } eased every frame.
export default function StaticField({ geo, values, markers, selected, onSelect, camera, fieldRef, labels = true, ambient = false, fillAlpha = 0.95, pad = 28, label = 'Map of 16 wards', style }) {
  const box = useRef(null); const own = useRef(null); const reduced = useReduced();
  const live = useRef({}); live.current = { values, markers, onSelect, selected };
  useEffect(() => {
    if (!geo) return undefined;
    const host = box.current; const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); cv.style.display = 'block'; host.appendChild(cv);
    const f = new WardField(cv, { reduced, labels, ambient }); own.current = f; if (fieldRef) fieldRef.current = f;
    f.fillAlpha = fillAlpha; f.setWards(geo.features); f.setBoundary(geo.boundary); f.setMarkers(live.current.markers || []); f.setValues(live.current.values || {}); f.setSelected(live.current.selected);
    // Fit on raw points: d3's polygon fit depends on ring winding, which this file does not follow.
    const pts = { type: 'MultiPoint', coordinates: geo.boundary.coordinates.flat(geo.boundary.type === 'MultiPolygon' ? 2 : 1) };
    const fit = () => {
      const w = host.clientWidth; const h = host.clientHeight; if (!w || !h) return;
      const p = typeof pad === 'function' ? pad(w, h) : { l: pad, r: pad, t: pad, b: pad };
      f.resize(w, h);
      const proj = geoMercator().fitExtent([[p.l, p.t], [w - p.r, h - p.b]], pts); f.setProjection((lng, lat) => proj([lng, lat]));
      f.home = [(p.l + w - p.r) / 2, (p.t + h - p.b) / 2]; f.camNow = null;
    };
    f.onFrame = (now, dt) => {
      const c = camera && camera.current; if (!c || !f.home) return;
      const w = c.ward && f.byId[c.ward]; const k = c.k || 1; const at = w ? w.c : f.home;
      const to = { x: f.home[0] + (c.dx || 0) * f.w - at[0] * k, y: f.home[1] + (c.dy || 0) * f.h - at[1] * k, k };
      if (!f.camNow || reduced) f.camNow = to; else { const e = 1 - Math.exp(-dt / 320); ['x', 'y', 'k'].forEach((q) => { f.camNow[q] += (to[q] - f.camNow[q]) * e; }); }
      f.view = f.camNow;
    };
    fit(); let rz = 0; const ro = new ResizeObserver(() => { cancelAnimationFrame(rz); rz = requestAnimationFrame(fit); }); ro.observe(host);
    const at = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const move = (e) => { const [x, y] = at(e); const id = f.hitTest(x, y); f.setHover(id, x, y); cv.style.cursor = id && live.current.onSelect ? 'pointer' : ''; };
    const out = () => f.setHover(null); const click = (e) => { const [x, y] = at(e); const id = f.hitTest(x, y); if (id && live.current.onSelect) live.current.onSelect(id); };
    cv.addEventListener('pointermove', move); cv.addEventListener('pointerleave', out); cv.addEventListener('click', click);
    return () => { ro.disconnect(); cancelAnimationFrame(rz); f.destroy(); cv.remove(); own.current = null; if (fieldRef) fieldRef.current = null; };
  }, [geo, reduced, labels, ambient, fillAlpha, camera, fieldRef]);
  useEffect(() => { if (own.current && values) own.current.setValues(values); }, [values]);
  useEffect(() => { if (own.current) own.current.setSelected(selected); }, [selected]);
  return <div ref={box} role="img" aria-label={label} style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', ...style }} />;
}
