import React, { useEffect, useRef } from 'react';
import styled from 'styled-components';
import { FiCheck, FiMap } from 'react-icons/fi';
import { C } from './tokens';
import { T } from './theme';
import { BASIS, METRICS } from './metrics';
import { usePresent } from './present';

export const MetricGrid = styled.div`display: grid; grid-template-columns: repeat(auto-fit, minmax(${(p) => p.$min || '200px'}, 1fr)); gap: var(--t-grid-gap, 1px); background: var(--t-grid-bg, ${C.line}); border: var(--t-grid-border, 1px solid ${C.line}); border-radius: 4px; overflow: var(--t-grid-of, hidden);`;
const Box = styled.div`box-shadow: var(--t-card-shadow, none); background: var(--t-tile, #fff); border-radius: var(--t-tile-r, 0); padding: 12px 14px; min-width: 0; .l { font-size: 13px; font-weight: 600; color: ${T.grey}; line-height: 1.35; } .v { font-size: ${(p) => (p.$lg ? '34px' : 'var(--t-metric, 18px)')}; letter-spacing: -.02em; font-weight: 650; line-height: 1.3; margin-top: 2px; font-variant-numeric: tabular-nums; } .v small { font-size: 13px; font-weight: 400; color: ${T.grey}; } .n { font-size: 13px; line-height: 1.45; margin-top: 2px; }
  details { margin-top: 6px; font-size: 13px; line-height: 1.5; color: ${T.grey}; } summary { cursor: pointer; } summary:hover { color: ${T.ink}; } details p { margin-top: 6px; color: ${T.ink}; }
  &.art { position: relative; display: flex; flex-direction: column; transition: background 160ms, box-shadow 160ms; .top { display: flex; gap: 8px; justify-content: space-between; } .top > div:first-child { min-width: 0; } .g { flex: none; margin: 1px 0 4px; } .l svg { display: inline-block; vertical-align: -3px; margin-right: 6px; } details { position: relative; z-index: 1; margin-top: auto; padding-top: 6px; } }
  &.art:has(.show:hover), &.art[data-on="true"] { background: ${T.actionSoft}; } &.art[data-on="true"] { box-shadow: inset 0 0 0 1.5px ${T.action}; }
  && .show { display: flex; align-items: center; gap: 5px; min-height: 28px; margin-top: 4px; padding: 0; background: none; color: ${T.action}; font: 600 13px/1.3 ${T.font}; text-align: left; } && .show::after { content: ''; position: absolute; inset: 0; border-radius: var(--t-tile-r, 0); } && .show:focus-visible { outline: none; } && .show:focus-visible::after { outline: 2px solid var(--t-focus, ${C.action}); outline-offset: -2px; } @media (pointer: coarse) { && .show { min-height: 44px; } }`;

// art, Icon and map are optional: a graphic of the value (wide art also sits beside the note), a label icon, and a control that shows
// the metric on the map ({ on, name, toggle, preview }). Moving a mouse onto the tile previews it;
// a tile that merely appears or scrolls under a still mouse does not.
// Label, value with unit, what the value means, and its basis and period. The definition opens in place.
export default function Metric({ k, value, note, name, unit, large, art, wide, Icon, extra, map, children }) {
  const m = METRICS[k]; const plain = usePresent() && m.basis === 'Illustrative'; const wait = useRef(0); const over = useRef(false);
  const leave = () => { clearTimeout(wait.current); wait.current = 0; if (over.current) { over.current = false; map.preview(null); } };
  useEffect(() => () => clearTimeout(wait.current), []);
  const hover = map && map.preview ? { onPointerMove: (e) => { if (e.pointerType !== 'mouse' || wait.current) return; wait.current = setTimeout(() => { over.current = true; map.preview(true); }, 140); }, onPointerLeave: leave } : {};
  return (
    <Box $lg={large} className={art || Icon || map ? 'art' : undefined} data-on={map ? map.on : undefined} {...hover}>
      <div className="top"><div>
      <div className="l">{Icon && <Icon size={17} aria-hidden="true" />}{name || m.name}</div>
      <div className="v">{value} {value !== 'No data' && <small>{unit != null ? unit : value === 1 ? m.unit.replace(/s$/, '') : m.unit}</small>}</div>
      {wide && note && <div className="n">{note}</div>}
      </div>{art && <div className="g">{art}</div>}</div>
      {!wide && note && <div className="n">{note}</div>}
      {children}
      {map && <button type="button" className="show" aria-pressed={map.on} aria-label={map.aria || `Show ${map.name} on map`} onClick={map.toggle}>{map.on ? <FiCheck size={14} aria-hidden="true" /> : <FiMap size={14} aria-hidden="true" />}{map.on ? map.done || 'Shown on map' : map.label || 'Show on map'}</button>}
      <details><summary>{plain ? 'About this figure' : `${m.basis}. ${m.period}`}</summary><p>{m.def}</p>{extra && <p>{extra}</p>}<p data-fine={plain ? '' : undefined}>Source: {m.source}. {m.basis}: {BASIS[m.basis].toLowerCase()}.</p></details>
    </Box>
  );
}
