import React, { useEffect, useMemo, useState } from 'react';
import styled from 'styled-components';
import { interpolateRgb } from 'd3';
import { EnvironmentalDataManager } from '../utils/EnvironmentalDataManager';
import { TbLeaf, TbRipple, TbTemperature } from 'react-icons/tb';
import { T } from '../cue/theme';
import { Segmented } from '../cue/glass';
import { Lead, PageHead, Panel, Section, Split, TableWrap, Tech } from '../cue/Page';
import { Button, IllustrativeTag, Skeleton } from '../cue/ui';
import StaticField from '../cue/map/StaticField';
import { loadGeo, wardNo } from '../cue/map/wardModel';

// Water index per ward. Not in any source file, so it is always shown as illustrative.
const MNDWI = { 'sector-01': 0.24, 'sector-02': 0.12, 'sector-03': 0.31, 'sector-04': 0.03, 'sector-05': 0.19, 'sector-06': 0.07, 'sector-07': 0.28, 'sector-08': -0.04, 'sector-09': 0.15, 'sector-10': 0.29, 'sector-11': -0.02, 'sector-12': 0.22, 'sector-13': 0.11, 'sector-14': 0.14, 'sector-15': 0.08, 'sector-16': 0.04 };
const WORD = { HIGH: 'High', MODERATE: 'Moderate', MEDIUM: 'Moderate', LOW: 'Low' };

const LAYERS = {
  lst: { t: 'Surface temperature', s: 'Temperature', Icon: TbTemperature, d: 'Average land surface temperature in °C. Darker wards are hotter.', src: 'Measured. Satellite file, date not recorded', get: (r) => r.lst, fmt: (v) => v.toFixed(1), from: '#FBE9D6', to: '#C4561F' },
  ndvi: { t: 'Vegetation', s: 'Vegetation', Icon: TbLeaf, d: 'NDVI, from 0 (bare ground) to 1 (dense plants). Darker wards have more plant cover.', src: 'Measured. Satellite file, 2023', get: (r) => r.ndvi, fmt: (v) => v.toFixed(2), from: '#F3E6C4', to: '#5E9468' },
  stag: { t: 'Water stagnation risk', s: 'Stagnation', Icon: TbRipple, d: 'Risk level calculated from the vegetation file and ward area. No rain gauge or water sensor is involved.', src: 'Modelled', get: (r) => ({ LOW: 0, MODERATE: 1, MEDIUM: 1, HIGH: 2 }[r.stag]), fmt: (v) => ['Low', 'Mod', 'High'][v], from: '#E3ECF5', to: '#5B8FC0' },
};
const INDICES = [
  ['NDVI', 'Vegetation', 'NDVI = (NIR − Red) / (NIR + Red)', 'Sentinel-2 bands B8 (842 nm) and B4 (665 nm). Values under 0.25 mean sparse plants and more stored heat.'],
  ['MNDWI', 'Surface water', 'MNDWI = (Green − SWIR) / (Green + SWIR)', 'Sentinel-2 bands B3 (560 nm) and B11 (1610 nm). Values over 0.10 suggest open water.'],
  ['LST', 'Ground heat', 'Thermal infrared radiance, corrected for emissivity', 'ECOSTRESS thermal data. The heat level compares wards with each other, since all of them are over 40°C.'],
];

const Stage = styled.div`display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); .map { height: 470px; padding: 10px; } .side { padding: 24px 26px 26px; display: flex; flex-direction: column; } .side h2 { font-size: 28px; font-weight: 700; letter-spacing: -.025em; line-height: 1.15; margin-top: 24px; } .side p { font-size: 15px; line-height: 1.5; margin-top: 8px; } .side .src { font-size: 13px; color: ${T.grey}; } @media (max-width: 1100px) { grid-template-columns: minmax(0, 1fr); .map { height: 350px; } .side { padding: 4px 18px 20px; } }`;
const Ramp = styled.div`position: relative; margin-top: auto; padding-top: 34px; .bar { height: 16px; border-radius: 8px; box-shadow: inset 0 0 0 1px rgba(0,0,0,.14); } .ends { display: flex; justify-content: space-between; font-size: 13px; color: ${T.grey}; margin-top: 7px; font-variant-numeric: tabular-nums; } .pin { position: absolute; top: 0; transform: translateX(-50%); font-size: 13px; font-weight: 600; white-space: nowrap; padding: 3px 9px; border-radius: 8px; background: ${T.ink}; color: ${T.surface}; transition: left 260ms cubic-bezier(.2,.9,.25,1); } @media (max-width: 1100px) { margin-top: 12px; }`;
const Index = styled(Panel)`padding: 20px; .t { display: flex; align-items: center; gap: 12px; margin-bottom: 14px; font-size: 14px; color: ${T.grey}; } .i { width: 44px; height: 44px; border-radius: 13px; display: grid; place-items: center; background: ${T.actionSoft}; color: ${T.action}; } b { display: block; font-weight: 650; font-size: 17px; color: ${T.ink}; } code { display: block; font: 13px/1.5 ui-monospace, Menlo, monospace; overflow-wrap: anywhere; background: ${T.fill}; border-radius: 11px; padding: 11px 13px; } p { font-size: 14px; line-height: 1.5; color: ${T.grey}; margin-top: 12px; }`;
const INDEX_ICON = { NDVI: TbLeaf, MNDWI: TbRipple, LST: TbTemperature };

export default function SatelliteIntelligence() {
  const [rows, setRows] = useState([]); const [geo, setGeo] = useState(null);
  const [layer, setLayer] = useState('lst'); const [expanded, setExpanded] = useState(false); const [hot, setHot] = useState(null);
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
  const all = rows.map(L.get); const lo = layer === 'stag' ? 0 : Math.min(...all); const hi = layer === 'stag' ? 2 : Math.max(...all);
  const at = rows.find((r) => r.id === hot) || rows.reduce((a, b) => (!a || L.get(b) > L.get(a) ? b : a), null);
  const shown = expanded ? rows : rows.slice(0, 5);

  return (
    <>
      <PageHead><h1>Satellite data</h1><p>Surface temperature, vegetation and modelled water stagnation for each ward.</p></PageHead>
      <Section><Panel><Stage>
        <div className="map"><StaticField geo={geo} values={values} hover={hot} onHover={setHot} pad={22} label={`Map of ${L.t.toLowerCase()} by ward. The table below has the same values.`} /></div>
        <div className="side">
          <Segmented inset label="Map layer" value={layer} onChange={setLayer} items={Object.entries(LAYERS).map(([k, l]) => { const I = l.Icon; return [k, <><I size={17} aria-hidden="true" />{l.s}</>]; })} />
          <h2>{L.t}</h2><p aria-live="polite">{L.d}</p><p className="src">{L.src}</p>
          {rows.length > 0 && <Ramp aria-hidden="true"><span className="pin" style={{ left: `${Math.max(16, Math.min(84, ((L.get(at) - lo) / (hi - lo || 1)) * 100))}%` }}>{wardNo(at.id)}: {L.fmt(L.get(at))}</span><div className="bar" style={{ background: `linear-gradient(90deg, ${L.from}, ${L.to})` }} /><div className="ends"><span>{L.fmt(lo)}</span><span>{L.fmt(hi)}</span></div></Ramp>}
        </div>
      </Stage></Panel></Section>
      <Section>
        <div className="sechead"><h2>Ward values</h2><Lead>Sorted by surface temperature, highest first.</Lead></div>
        <TableWrap style={{ marginTop: 14 }} tabIndex={0} role="region" aria-label="Ward values">
          <table>
            <thead><tr><th scope="col">Ward</th><th scope="col">Surface temp. (°C)</th><th scope="col">Heat level</th><th scope="col">NDVI</th><th scope="col">Stagnation risk</th><th scope="col">MNDWI <IllustrativeTag /></th></tr></thead>
            <tbody>
              {!rows.length && [0, 1, 2, 3, 4].map((i) => <tr key={i}><td colSpan={6}><Skeleton $h={18} /></td></tr>)}
              {shown.map((r) => <tr key={r.key} className={hot === r.id ? 'hot' : ''} onMouseEnter={() => setHot(r.id)} onMouseLeave={() => setHot(null)}><td><b>{wardNo(r.id)}</b></td><td><b>{r.lst.toFixed(1)}</b></td><td>{WORD[r.heat] || r.heat}</td><td>{r.ndvi.toFixed(2)}</td><td>{WORD[r.stag]}</td><td>{r.mndwi > 0 ? '+' : ''}{r.mndwi.toFixed(2)}</td></tr>)}
            </tbody>
          </table>
        </TableWrap>
        <Button $v="line" style={{ marginTop: 20 }} aria-expanded={expanded} onClick={() => setExpanded((v) => !v)}>{expanded ? 'Show 5 hottest wards' : 'Show all 16 wards'}</Button>
      </Section>
      <Section>
        <h2 style={{ marginBottom: 14 }}>How each index is calculated</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: 12 }}>{INDICES.map(([a, b, f, d]) => { const I = INDEX_ICON[a]; return <Index as="article" key={a}><div className="t"><span className="i"><I size={24} aria-hidden="true" /></span><div><b>{a}</b>{b}</div></div><code>{f}</code><p>{d}</p></Index>; })}</div>
      </Section>
      <Section data-fine>
        <Split>
          <h2>Limitations</h2>
          <div>
            <p>The files here are saved copies, not a continuous satellite feed. A deployed version would refresh them after each satellite pass.</p>
            <Tech><summary>Planned processing steps</summary><div className="in"><p>Download ECOSTRESS (about 70 m) and Sentinel-2 (10 to 20 m) scenes.</p><p>Clip to ward boundaries with GDAL and compute each index per pixel.</p><p>Average per ward, scale to 0 to 100 and pass to the score.</p></div></Tech>
          </div>
        </Split>
      </Section>
    </>
  );
}
