import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import { geoMercator } from 'd3';
import { loadGeo } from './map/wardModel';

// Solapur's ward lines, drawn faintly behind every page. Still, decorative and never printed.
const Box = styled.div`position: absolute; inset: 0; overflow: hidden; pointer-events: none; z-index: 0; svg { position: absolute; width: min(1180px, 120vw); right: -190px; top: -150px; fill: none; stroke: var(--t-contour); stroke-width: 1.5; stroke-linejoin: round; } @media (max-width: 1024px) { svg { right: -40vw; top: -8vw; } } @media print { display: none; }`;
let cached = null;
// Ward outlines as SVG paths in a 1000 by 1000 box, or null until the geometry has loaded.
export function useWardPaths() {
  const [d, setD] = useState(cached);
  useEffect(() => {
    if (cached) return undefined; let on = true;
    loadGeo().then((g) => {
      const polys = (m) => (m.type === 'MultiPolygon' ? m.coordinates : [m.coordinates]);
      const proj = geoMercator().fitExtent([[10, 10], [990, 990]], { type: 'MultiPoint', coordinates: polys(g.boundary).flat(2) });
      cached = g.features.map((f) => polys(f.geometry).map((p) => p.map((r) => `M${r.map((c) => proj(c).map((n) => n.toFixed(1)).join(' ')).join('L')}Z`).join('')).join('')); if (on) setD(cached);
    }).catch(() => {});
    return () => { on = false; };
  }, []);
  return d;
}
export default function Backdrop() {
  const d = useWardPaths();
  return <Box data-backdrop aria-hidden="true">{d && <svg viewBox="0 0 1000 1000">{d.map((p, i) => <path key={i} d={p} vectorEffect="non-scaling-stroke" />)}</svg>}</Box>;
}
