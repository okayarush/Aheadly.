import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import WardField from './WardField';
import { useReduced } from '../motion';

// Mounts the WardField canvas inside a Leaflet pane and keeps it locked to pan and zoom.
export default function LeafletWardField({ geo, values, markers, selected, onSelect, showWards = true, showBoundary = true, fillAlpha = 0.82, ambient = true, fieldRef, onReady }) {
  const map = useMap();
  const reduced = useReduced();
  const own = useRef(null);
  const cb = useRef({}); cb.current = { onSelect, onReady };
  const init = useRef({}); init.current = { values, markers };

  useEffect(() => {
    if (!geo) return undefined;
    const pane = map.getPane('wardfield') || map.createPane('wardfield');
    pane.style.zIndex = 410; pane.style.pointerEvents = 'none';
    const canvas = document.createElement('canvas');
    canvas.style.position = 'absolute'; canvas.setAttribute('aria-hidden', 'true');
    pane.appendChild(canvas);
    const field = new WardField(canvas, { reduced, ambient });
    own.current = field; if (fieldRef) fieldRef.current = field;

    let base; let origin; let anim = null;
    const place = () => {
      L.DomUtil.setPosition(canvas, map.containerPointToLayerPoint([0, 0]));
      if (anim) {
        const t = Math.min(1, (performance.now() - anim.t0) / 250); const e = 1 - Math.pow(1 - t, 3);
        const a = anim.from; const b = anim.to;
        field.view = { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, k: a.k + (b.k - a.k) * e };
        return;
      }
      const s = map.getZoomScale(map.getZoom(), base); const min = map.getPixelBounds().min;
      field.view = { x: origin.x * s - min.x, y: origin.y * s - min.y, k: s };
    };
    const build = () => {
      anim = null; base = map.getZoom(); origin = map.project(map.getCenter(), base);
      field.setProjection((lng, lat) => { const p = map.project([lat, lng], base); return [p.x - origin.x, p.y - origin.y]; });
      place(); field.draw(performance.now(), 0);
    };
    const size = () => { const s = map.getSize(); field.resize(s.x, s.y); };
    const onZoomAnim = (e) => {
      if (reduced) return;
      const s = map.getZoomScale(e.zoom, base); const min = map.project(e.center, e.zoom).subtract(map.getSize().divideBy(2));
      anim = { t0: performance.now(), from: { ...field.view }, to: { x: origin.x * s - min.x, y: origin.y * s - min.y, k: s } };
    };
    field.onFrame = place;
    size(); field.setWards(geo.features); field.setBoundary(geo.boundary);
    field.setMarkers(init.current.markers || []); field.setValues(init.current.values || {}, { instant: false });
    build();

    const hit = (e) => field.hitTest(e.containerPoint.x, e.containerPoint.y);
    const move = (e) => { const id = field.showWards ? hit(e) : null; field.setHover(id, e.containerPoint.x, e.containerPoint.y); map.getContainer().style.cursor = id ? 'pointer' : ''; };
    const out = () => field.setHover(null);
    const click = (e) => { const id = field.showWards ? hit(e) : null; if (cb.current.onSelect) cb.current.onSelect(id); };
    const redraw = () => field.wake();
    const onResize = () => { size(); build(); };
    map.on('zoomend viewreset', build); map.on('zoomanim', onZoomAnim); map.on('move', redraw); map.on('resize', onResize);
    map.on('mousemove', move); map.on('mouseout', out); map.on('click', click);
    if (cb.current.onReady) cb.current.onReady(field);
    return () => {
      map.off('zoomend viewreset', build); map.off('zoomanim', onZoomAnim); map.off('move', redraw); map.off('resize', onResize);
      map.off('mousemove', move); map.off('mouseout', out); map.off('click', click);
      field.destroy(); canvas.remove(); own.current = null; if (fieldRef) fieldRef.current = null;
    };
  }, [map, geo, reduced, ambient, fieldRef]);

  useEffect(() => { if (own.current && values) own.current.setValues(values); }, [values]);
  useEffect(() => { if (own.current) own.current.setMarkers(markers || []); }, [markers]);
  useEffect(() => { if (own.current) own.current.setSelected(selected); }, [selected]);
  useEffect(() => { const f = own.current; if (f) { f.showWards = showWards; f.showBoundary = showBoundary; f.fillAlpha = fillAlpha; f.wake(); } }, [showWards, showBoundary, fillAlpha, geo]);
  return null;
}

export const DARK_TILES = (key) => `https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png${key ? `?key=${key}` : ''}`;
export const TILE_CREDIT = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>';

export function FitCity({ geo, pad = 24 }) {
  const map = useMap();
  useEffect(() => {
    if (!geo) return undefined;
    const b = L.geoJSON(geo.boundary).getBounds();
    const fit = () => { map.invalidateSize({ animate: false }); map.fitBounds(b, { padding: [pad, pad], animate: false }); };
    fit();
    const ro = new ResizeObserver(() => fit()); ro.observe(map.getContainer());
    return () => ro.disconnect();
  }, [map, geo, pad]);
  return null;
}
