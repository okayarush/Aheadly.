import React, { useEffect, useMemo, useState } from 'react';
import StaticField from './map/StaticField';
import { loadGeo } from './map/wardModel';

export function useGeo() {
  const [geo, set] = useState(null);
  useEffect(() => { let on = true; loadGeo().then((g) => on && set(g)).catch((e) => console.error('Ward boundaries failed to load', e)); return () => { on = false; }; }, []);
  return geo;
}
// One ward's real outline. When its colour changes, the fill eases to the new one.
export default function WardShape({ id, color, size = 96, style }) {
  const geo = useGeo(); const values = useMemo(() => ({ [id]: { color, label: '' } }), [id, color]);
  return <div className="no-print" aria-hidden="true" style={{ width: size, height: size, flex: 'none', filter: 'drop-shadow(0 6px 10px rgba(20,25,40,.18))', ...style }}><StaticField geo={geo} only={id} values={values} labels={false} pad={5} /></div>;
}
