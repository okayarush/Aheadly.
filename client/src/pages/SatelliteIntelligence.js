import React, { useEffect, useMemo, useState } from 'react';
import styled from 'styled-components';
import { interpolateRgb } from 'd3';
import { EnvironmentalDataManager } from '../utils/EnvironmentalDataManager';
import { C } from '../cue/tokens';
import { Lead, PageHead, Section, Split, TableWrap, Tabs, Tech } from '../cue/Page';
import { Button, IllustrativeTag, Skeleton } from '../cue/ui';
import StaticField from '../cue/map/StaticField';
import { loadGeo, wardNo } from '../cue/map/wardModel';

// Water index per ward. Not in any source file, so it is always shown as illustrative.
const MNDWI = { 'sector-01': 0.24, 'sector-02': 0.12, 'sector-03': 0.31, 'sector-04': 0.03, 'sector-05': 0.19, 'sector-06': 0.07, 'sector-07': 0.28, 'sector-08': -0.04, 'sector-09': 0.15, 'sector-10': 0.29, 'sector-11': -0.02, 'sector-12': 0.22, 'sector-13': 0.11, 'sector-14': 0.14, 'sector-15': 0.08, 'sector-16': 0.04 };
const WORD = { HIGH: 'High', MODERATE: 'Moderate', MEDIUM: 'Moderate', LOW: 'Low' };

const LAYERS = {
  lst: { t: 'Heat', d: 'Average land surface temperature in °C. Brighter wards are hotter.', src: 'Satellite file, date not recorded', get: (r) => r.lst, fmt: (v) => v.toFixed(1), from: '#4A423B', to: C.orange },
  ndvi: { t: 'Vegetation', d: 'NDVI, from 0 (bare ground) to 1 (dense plants). Brighter wards have fewer plants.', src: 'Satellite file, 2023', get: (r) => r.ndvi, fmt: (v) => v.toFixed(2), from: C.amber, to: '#4A423B' },
  stag: { t: 'Standing water', d: 'Risk level worked out from the vegetation file and ward area. No rain gauge or water sensor is involved.', src: 'Modelled', get: (r) => ({ LOW: 0, MODERATE: 1, MEDIUM: 1, HIGH: 2 }[r.stag]), fmt: (v) => ['Low', 'Mod', 'High'][v], from: '#4A423B', to: C.field },
};
const INDICES = [
  ['NDVI', 'Vegetation', 'NDVI = (NIR − Red) / (NIR + Red)', 'Sentinel-2 bands B8 (842 nm) and B4 (665 nm). Values under 0.25 mean sparse plants and more stored heat.'],
  ['MNDWI', 'Surface water', 'MNDWI = (Green − SWIR) / (Green + SWIR)', 'Sentinel-2 bands B3 (560 nm) and B11 (1610 nm). Values over 0.10 suggest open water.'],
  ['LST', 'Ground heat', 'Thermal infrared radiance, corrected for emissivity', 'ECOSTRESS thermal data. The heat level compares wards with each other, since all of them are over 40°C.'],
];

const Stage = styled.div`display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); background: ${C.ink}; color: ${C.cream}; .map { height: 560px; } .side { padding: 32px 28px; display: flex; flex-direction: column; justify-content: center; } .side h2 { font-size: clamp(34px, 4.6vw, 68px); font-weight: 900; letter-spacing: -0.055em; line-height: .95; margin: 28px 0 0; } .side p { font-size: 17px; line-height: 1.5; margin-top: 14px; max-width: 40ch; color: #D9D1C7; } .side .src { font-size: 14px; font-weight: 700; color: ${C.cream}; margin-top: 18px; }
  @media (max-width: 900px) { grid-template-columns: minmax(0, 1fr); .map { height: 400px; } .side { padding: 8px 16px 32px; } .side h2 { margin-top: 22px; } }`;
const Formula = styled.article`border-top: 2px solid ${C.ink}; padding: 22px 0 26px; display: grid; grid-template-columns: 200px minmax(0, 1fr); gap: 8px 32px; b { font-size: 34px; font-weight: 900; letter-spacing: -0.05em; line-height: 1; display: block; } code { font: 600 17px/1.4 ui-monospace, Menlo, monospace; overflow-wrap: anywhere; } p { font-size: 16px; line-height: 1.5; color: ${C.grey}; margin-top: 6px; max-width: 62ch; } @media (max-width: 700px) { grid-template-columns: minmax(0, 1fr); }`;

export default function SatelliteIntelligence() {
  const [rows, setRows] = useState([]); const [geo, setGeo] = useState(null);
  const [layer, setLayer] = useState('lst'); const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    let live = true;
    loadGeo().then((g) => live && setGeo(g)).catch(() => {});
    EnvironmentalDataManager.initialize().then(() => {
      const heat = EnvironmentalDataManager.getAllHeatData(); if (!heat || !live) return;
      setRows(Object.keys(heat).map((k) => {
        const s = EnvironmentalDataManager.getStagnationRecord(k);
        return { key: k, id: k.charAt(0).toUpperCase() + k.slice(1), lst: heat[k].meanLst, ndvi: heat[k].ndviMean, heat: heat[k].heatLevel, stag: (s && s.level) || 'LOW', mndwi: MNDWI[k] };
      }).sort((a, b) => b.lst - a.lst));
    });
    return () => { live = false; };
  }, []);
  const L = LAYERS[layer];
  const values = useMemo(() => {
    if (!rows.length) return {};
    const v = rows.map(L.get); const lo = layer === 'stag' ? 0 : Math.min(...v); const hi = layer === 'stag' ? 2 : Math.max(...v); const mix = interpolateRgb(L.from, L.to);
    const hex = (c) => `#${c.match(/\d+/g).slice(0, 3).map((n) => (+n).toString(16).padStart(2, '0')).join('')}`;
    return Object.fromEntries(rows.map((r) => [r.id, { color: hex(mix((L.get(r) - lo) / (hi - lo || 1))), label: L.fmt(L.get(r)), level: 'LOW' }]));
  }, [rows, layer, L]);
  const shown = expanded ? rows : rows.slice(0, 5);

  return (
    <>
      <PageHead><h1>The city from above</h1><p>Heat, plants and standing water for each ward. These are the first signs CUE looks for.</p></PageHead>
      <Stage>
        <div className="map"><StaticField geo={geo} values={values} pad={28} label={`Map of ${L.t.toLowerCase()} by ward. The table below has the same values.`} /></div>
        <div className="side">
          <Tabs $ink role="group" aria-label="Map layer">{Object.entries(LAYERS).map(([k, l]) => <button key={k} type="button" aria-pressed={layer === k} onClick={() => setLayer(k)}>{l.t}</button>)}</Tabs>
          <h2>{L.t}</h2><p aria-live="polite">{L.d}</p><p className="src">{L.src}</p>
        </div>
      </Stage>
      <Section>
        <div className="sechead"><h2>Ward values</h2><Lead>Hottest wards first.</Lead></div>
        <TableWrap style={{ marginTop: 24 }} tabIndex={0} role="region" aria-label="Ward values">
          <table>
            <thead><tr><th scope="col">Ward</th><th scope="col">Surface °C</th><th scope="col">Heat</th><th scope="col">NDVI</th><th scope="col">Standing water</th><th scope="col">MNDWI <IllustrativeTag /></th></tr></thead>
            <tbody>
              {!rows.length && [0, 1, 2, 3, 4].map((i) => <tr key={i}><td colSpan={6}><Skeleton $h={18} /></td></tr>)}
              {shown.map((r) => <tr key={r.key}><td><b>{wardNo(r.id)}</b></td><td><b>{r.lst.toFixed(1)}</b></td><td>{WORD[r.heat] || r.heat}</td><td>{r.ndvi.toFixed(2)}</td><td>{WORD[r.stag]}</td><td>{r.mndwi > 0 ? '+' : ''}{r.mndwi.toFixed(2)}</td></tr>)}
            </tbody>
          </table>
        </TableWrap>
        <Button $v="line" style={{ marginTop: 20 }} aria-expanded={expanded} onClick={() => setExpanded((v) => !v)}>{expanded ? 'Show the top 5' : 'Show all 16 wards'}</Button>
      </Section>
      <Section>
        <h2 style={{ marginBottom: 32 }}>How each index is made</h2>
        {INDICES.map(([a, b, f, d]) => <Formula key={a}><div><b>{a}</b>{b}</div><div><code>{f}</code><p>{d}</p></div></Formula>)}
      </Section>
      <Section>
        <Split>
          <h2>What this page is not</h2>
          <div>
            <p>The files here are saved copies, not a live satellite feed. A deployed version would refresh them after each satellite pass.</p>
            <Tech><summary>Planned processing steps</summary><div className="in"><p>Download ECOSTRESS (about 70 m) and Sentinel-2 (10 to 20 m) scenes.</p><p>Clip to ward boundaries with GDAL and compute each index per pixel.</p><p>Average per ward, scale to 0 to 100 and pass to the score.</p></div></Tech>
          </div>
        </Split>
      </Section>
    </>
  );
}
