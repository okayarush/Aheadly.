import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import WardField from './WardField';
import { useReduced } from '../motion';

// Mounts the WardField canvas inside a Leaflet pane and keeps it locked to pan and zoom.
export default function LeafletWardField({ geo, values, markers, selected, onSelect, showWards = true, showBoundary = true, fillAlpha = 0.8, tip, fieldRef, onReady, live = false, theme = 'light', font }) {
  const map = useMap();
  const reduced = useReduced();
  const own = useRef(null);
  const cb = useRef({}); cb.current = { onSelect, onReady, tip };
  const init = useRef({}); init.current = { selected, values, markers, theme, live, font };

  useEffect(() => {
    if (!geo) return undefined;
    const pane = map.getPane('wardfield') || map.createPane('wardfield');
    pane.style.zIndex = 410; pane.style.pointerEvents = 'none';
    const canvas = document.createElement('canvas');
    canvas.style.position = 'absolute'; canvas.setAttribute('aria-hidden', 'true');
    pane.appendChild(canvas);
    // An invisible element that Leaflet's own zoom transition moves by 100px. Reading it each
    // frame gives the exact progress of the tiles, so wards and streets zoom together.
    const probe = document.createElement('i'); probe.className = 'leaflet-zoom-animated'; probe.setAttribute('aria-hidden', 'true'); probe.style.cssText = 'position:absolute;width:0;height:0;visibility:hidden;transform:translateX(0px)'; pane.appendChild(probe);
    let mark = 0; const probeAt = () => new DOMMatrixReadOnly(getComputedStyle(probe).transform).m41;
    const note = document.createElement('div'); note.className = 'cue-tip'; note.hidden = true; note.setAttribute('aria-hidden', 'true'); map.getContainer().appendChild(note);
    const field = new WardField(canvas, { live: init.current.live, theme: init.current.theme, font: init.current.font }); field.reduced = reduced;
    own.current = field; if (fieldRef) fieldRef.current = field;

    let base; let origin; let anim = null;
    const place = () => {
      L.DomUtil.setPosition(canvas, map.containerPointToLayerPoint([0, 0]));
      if (anim) {
        const e = Math.min(1, Math.abs(probeAt() - anim.start) / 100);
        const a = anim.from; const b = anim.to;
        field.view = { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, k: a.k + (b.k - a.k) * e };
        field.wake();
        return;
      }
      const s = map.getZoomScale(map.getZoom(), base); const min = map.getPixelBounds().min;
      field.view = { x: origin.x * s - min.x, y: origin.y * s - min.y, k: s };
    };
    const build = () => {
      anim = null; base = map.getZoom(); origin = map.project(map.getCenter(), base);
      field.setProjection((lng, lat) => { const p = map.project([lat, lng], base); return [p.x - origin.x, p.y - origin.y]; });
      field.draw();
    };
    const size = () => { const s = map.getSize(); field.resize(s.x, s.y); };
    const onZoomAnim = (e) => {
      if (reduced) return;
      const s = map.getZoomScale(e.zoom, base); const min = map.project(e.center, e.zoom).subtract(map.getSize().divideBy(2));
      const start = probeAt(); mark = mark ? 0 : 100; probe.style.transform = `translateX(${mark}px)`; anim = { start, from: { ...field.view }, to: { x: origin.x * s - min.x, y: origin.y * s - min.y, k: s } }; field.wake();
    };
    field.onFrame = place;
    size(); field.setWards(geo.features); field.setBoundary(geo.boundary);
    field.setMarkers(init.current.markers || []); field.setValues(init.current.values || {}); field.setSelected(init.current.selected);
    build();

    const hit = (e) => field.hitTest(e.containerPoint.x, e.containerPoint.y);
    const move = (e) => { const id = field.showWards ? hit(e) : null; field.setHover(id); const text = id && cb.current.tip ? cb.current.tip(id) : ''; note.hidden = !text; if (text) { note.textContent = text; const w = map.getSize().x; note.style.left = `${Math.min(e.containerPoint.x + 14, w - note.offsetWidth - 8)}px`; note.style.top = `${e.containerPoint.y + 16}px`; } map.getContainer().style.cursor = id ? 'pointer' : ''; };
    const out = () => { field.setHover(null); note.hidden = true; };
    const click = (e) => { const id = field.showWards ? hit(e) : null; if (cb.current.onSelect) cb.current.onSelect(id); };
    const redraw = () => field.drawNow();
    const onResize = () => { size(); build(); };
    map.on('zoomend viewreset', build); map.on('zoomanim', onZoomAnim); map.on('move', redraw); map.on('resize', onResize);
    map.on('mousemove', move); map.on('mouseout', out); map.on('click', click);
    if (cb.current.onReady) cb.current.onReady(field);
    return () => {
      map.off('zoomend viewreset', build); map.off('zoomanim', onZoomAnim); map.off('move', redraw); map.off('resize', onResize);
      map.off('mousemove', move); map.off('mouseout', out); map.off('click', click);
      field.destroy(); canvas.remove(); probe.remove(); note.remove(); own.current = null; if (fieldRef) fieldRef.current = null;
    };
  }, [map, geo, reduced, fieldRef]);

  useEffect(() => { if (own.current && values) own.current.setValues(values); }, [values]);
  useEffect(() => { if (own.current) own.current.setMarkers(markers || []); }, [markers]);
  useEffect(() => { if (own.current) own.current.setSelected(selected); }, [selected]);
  useEffect(() => { if (own.current) own.current.setTheme(theme); }, [theme]);
  useEffect(() => { const f = own.current; if (f) { f.showWards = showWards; f.showBoundary = showBoundary; f.fillAlpha = fillAlpha; f.wake(); } }, [showWards, showBoundary, fillAlpha, geo]);
  return null;
}

export const MAP_TILES = (key, style = 'light_all') => `https://{s}.basemaps.cartocdn.com/${style}/{z}/{x}/{y}{r}.png${key ? `?key=${key}` : ''}`;
export const TILE_CREDIT = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>';

// Keeps the city, or the selected ward, centred in the part of the map that no panel covers.
// insets: { left, top, right, bottom } in pixels.
export function MapCamera({ geo, selected, insets }) {
  const map = useMap(); const reduced = useReduced(); const now = useRef({}); now.current = { selected, insets };
  const go = useRef(() => {});
  go.current = (animate) => {
    const { selected: id, insets: i } = now.current; if (!geo) return; const f = id && geo.features.find((x) => x.id === id);
    const opt = { paddingTopLeft: [i.left, i.top], paddingBottomRight: [i.right, i.bottom], maxZoom: 14 }; const b = L.geoJSON(f ? f.geometry : geo.boundary).getBounds();
    if (animate && !reduced) map.flyToBounds(f ? b.pad(0.5) : b, { ...opt, duration: 0.85, easeLinearity: 0.22 }); else map.fitBounds(f ? b.pad(0.5) : b, { ...opt, animate: false });
  };
  const first = useRef(true);
  useEffect(() => { if (!geo) return; map.invalidateSize({ animate: false }); go.current(!first.current); first.current = false; }, [map, geo, selected, insets.left, insets.top, insets.right, insets.bottom]);
  useEffect(() => {
    if (!geo) return undefined; let size = `${map.getContainer().clientWidth}x${map.getContainer().clientHeight}`;
    const ro = new ResizeObserver(() => { const n = `${map.getContainer().clientWidth}x${map.getContainer().clientHeight}`; if (n === size) return; size = n; map.invalidateSize({ animate: false }); go.current(false); });
    const again = () => go.current(true); map.on('cue:recentre', again); ro.observe(map.getContainer()); return () => { ro.disconnect(); map.off('cue:recentre', again); };
  }, [map, geo]);
  return null;
}
