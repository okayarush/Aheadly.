import React, { useEffect, useRef } from 'react';
import { geoMercator } from 'd3';
import WardField from './WardField';
import { useAppearance } from '../appearance';
import { useReduced } from '../motion';

// Ward polygons without a street map underneath. Colours ease between values.
// focus: ward ids to keep bright. hover / onHover link the map to a list or chart beside it.
// only: draw a single ward, fitted to the box.
export default function StaticField({ geo, values, selected, onSelect, focus, hover, onHover, only, labels = true, fillAlpha = 1, pad = 20, label = 'Map of 16 wards', style }) {
  const box = useRef(null); const own = useRef(null); const now = useRef({}); now.current = { values, onSelect, onHover, selected, focus };
  const theme = useAppearance(); const reduced = useReduced(); const tone = useRef(theme); tone.current = theme;
  useEffect(() => {
    if (!geo) return undefined;
    const host = box.current; const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); cv.style.display = 'block'; host.appendChild(cv);
    const f = new WardField(cv, { labels, live: true, theme: tone.current, font: '-apple-system, BlinkMacSystemFont, Inter, sans-serif' }); f.reduced = reduced; f.keep = true; own.current = f; f.fillAlpha = fillAlpha;
    const one = only && geo.features.find((x) => x.id === only); f.setWards(one ? [one] : geo.features); if (!one) f.setBoundary(geo.boundary); f.setValues(now.current.values || {}); f.setSelected(now.current.selected); f.setFocus(now.current.focus);
    // Fit on raw points: d3's polygon fit depends on ring winding, which this file does not follow.
    const g = one ? one.geometry : geo.boundary; const pts = { type: 'MultiPoint', coordinates: g.coordinates.flat(g.type === 'MultiPolygon' ? 2 : 1) };
    const fit = () => { const w = host.clientWidth; const h = host.clientHeight; if (!w || !h) return; f.resize(w, h); const proj = geoMercator().fitExtent([[pad, pad], [w - pad, h - pad]], pts); f.setProjection((lng, lat) => proj([lng, lat])); };
    fit(); let rz = 0; const ro = new ResizeObserver(() => { cancelAnimationFrame(rz); rz = requestAnimationFrame(fit); }); ro.observe(host);
    const hit = (e) => { const r = cv.getBoundingClientRect(); return f.hitTest(e.clientX - r.left, e.clientY - r.top); }; let last = null;
    const tell = (id) => { if (id === last) return; last = id; if (now.current.onHover) now.current.onHover(id); };
    const move = (e) => { const id = hit(e); const on = now.current.onSelect || now.current.onHover; f.setHover(on ? id : null); cv.style.cursor = id && now.current.onSelect ? 'pointer' : ''; tell(id); };
    const out = () => { f.setHover(null); tell(null); }; const click = (e) => { const id = hit(e); if (id && now.current.onSelect) now.current.onSelect(id); };
    cv.addEventListener('pointermove', move); cv.addEventListener('pointerleave', out); cv.addEventListener('click', click);
    return () => { ro.disconnect(); cancelAnimationFrame(rz); f.destroy(); cv.remove(); own.current = null; };
  }, [geo, labels, fillAlpha, pad, only, reduced]);
  useEffect(() => { if (own.current && values) own.current.setValues(values); }, [values]);
  useEffect(() => { if (own.current) own.current.setSelected(selected); }, [selected]);
  useEffect(() => { if (own.current) own.current.setFocus(focus); }, [focus]);
  useEffect(() => { if (own.current) own.current.setHover(hover || null); }, [hover]);
  useEffect(() => { if (own.current) own.current.setTheme(theme); }, [theme]);
  return <div ref={box} role="img" aria-label={label} style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', ...style }} />;
}
