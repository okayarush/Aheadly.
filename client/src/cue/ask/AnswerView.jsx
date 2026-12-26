// The one visual that goes with an answer. Every figure is read from the app's own tables, not from the model.
import React from 'react';
import styled from 'styled-components';
import { motion } from 'framer-motion';
import { FiChevronRight } from 'react-icons/fi';
import { RISK } from '../tokens';
import { T } from '../theme';
import { RiskScale, SPRING } from '../glass';
import { actionIcon } from '../glass/icons';
import { wardById } from '../map/wardModel';
import { recommendationsFor } from '../recommend';
import { hospitalData } from '../../data/unifiedHealthData';
import { MEASURES, driversOf, idOf, showMeasure } from './knowledge';

const place = (w) => w.label || w.no;
const Tile = styled.i`flex: none; width: ${(p) => p.$s || 32}px; height: ${(p) => p.$s || 32}px; border-radius: ${(p) => Math.round((p.$s || 32) * 0.29)}px; display: grid; place-items: center; font-style: normal; font-size: 13px; font-weight: 650; background: ${(p) => RISK[p.$l].color}; color: ${(p) => RISK[p.$l].on}; box-shadow: inset 0 0 0 1px rgba(0,0,0,.12);`;
const Box = styled.div`margin-top: 18px; font-size: 14px; color: ${T.ink};`;
const Score = styled.div`display: flex; align-items: center; gap: 12px; b { font-size: 15px; font-weight: 600; } span { display: block; font-size: 13px; color: ${T.grey}; } strong { margin-left: auto; font-size: 32px; line-height: 1; font-weight: 700; letter-spacing: -.035em; font-variant-numeric: tabular-nums; } small { flex: none; font-size: 13px; color: ${T.grey}; }`;
const Bars = styled.dl`display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 10px 14px; align-items: center; margin: 34px 0 0; dd { margin: 0; } .n { font-weight: 600; font-variant-numeric: tabular-nums; text-align: right; small { font-weight: 400; font-size: 13px; color: ${T.grey}; } }`;
const Track = styled.div`height: 8px; border-radius: 4px; background: ${T.fill}; overflow: hidden;`;
const Fill = styled(motion.div)`height: 100%; border-radius: 4px; transform-origin: 0 50%; background: ${(p) => (p.$c || T.action)};`;
const List = styled.ol`list-style: none; margin: 0 -8px; padding: 0; && button { width: 100%; display: flex; align-items: center; gap: 12px; padding: 7px 8px; min-height: 46px; border-radius: 12px; background: none; color: ${T.ink}; text-align: left; font: 400 14px/1.35 var(--t-font); transition: background 140ms; } && button:hover { background: ${T.fill}; } && button:focus-visible { outline-offset: -2px; } b { display: block; font-weight: 600; } .s { font-size: 13px; color: ${T.grey}; } .v { margin-left: auto; font-size: 17px; font-weight: 600; letter-spacing: -.02em; font-variant-numeric: tabular-nums; white-space: nowrap; } svg { flex: none; color: ${T.grey}; }`;
const Cap = styled.p`&& { font-size: 13px; color: ${T.grey}; margin: 0 0 6px; }`;
const Table = styled.table`width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; th, td { padding: 9px 0 9px 12px; text-align: right; border-top: 1px solid ${T.line}; vertical-align: top; } thead th { border: 0; font-weight: 600; font-size: 14px; } tbody th { padding-left: 0; text-align: left; font-weight: 400; color: ${T.grey}; font-size: 13px; } td { font-weight: 600; } thead i { margin: 0 0 6px auto; }`;
const Acts = styled.ol`list-style: none; margin: 0; padding: 0; border-radius: 14px; background: var(--t-tile); li { display: grid; grid-template-columns: 34px minmax(0, 1fr) auto; gap: 1px 12px; align-items: center; padding: 11px 14px; font-size: 13px; color: ${T.grey}; } li + li { border-top: 1px solid ${T.line}; } i { grid-row: 1 / 3; width: 34px; height: 34px; border-radius: 10px; display: grid; place-items: center; background: ${T.actionSoft}; color: ${T.action}; } b, em { font-style: normal; font-size: 14px; font-weight: 600; color: ${T.ink}; }`;

function Drivers({ id }) {
  const w = wardById[id];
  return (
    <Box>
      <Score><Tile $s={40} $l={w.level} aria-hidden="true">{id.slice(-2)}</Tile><div><b>{place(w)}</b><span>{RISK[w.level].word} risk</span></div><strong>{w.hri}</strong><small>of 100</small></Score>
      <div style={{ paddingTop: 6 }}><RiskScale value={w.hri} level={w.level} /></div>
      <Bars aria-label="Points each cause adds to the risk score">{driversOf(id).map((d, i) => <React.Fragment key={d.name}><dt>{d.name}</dt><dd aria-hidden="true"><Track><Fill initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ ...SPRING, stiffness: 180, delay: 0.05 * i }} style={{ width: `${Math.min(100, d.value * 4)}%`, opacity: i < 2 ? 1 : 0.5 }} /></Track></dd><dd className="n">{d.value}<small> points</small></dd></React.Fragment>)}</Bars>
    </Box>
  );
}

function Ranking({ ids, metric, tables, onWard }) {
  const m = MEASURES[metric]; const val = (id) => m.get(id, tables); const known = ids.filter((id) => val(id) != null); if (!known.length) return null;
  const up = val(known[0]) < val(known[known.length - 1]); const rows = [...known].sort((a, b) => (up ? val(a) - val(b) : val(b) - val(a)));
  return (
    <Box><Cap>{m.name}{metric === 'hri' ? ', out of 100' : ''}</Cap>
      <List>{rows.map((id, i) => { const w = wardById[id]; return <motion.li key={id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: Math.min(0.04 * i, 0.24) }}><button type="button" onClick={() => onWard(id)}><Tile $l={w.level} aria-hidden="true">{id.slice(-2)}</Tile><span><b>{place(w)}</b><span className="s">{w.label ? `${w.no}. ` : ''}{metric === 'hri' ? `${RISK[w.level].word} risk` : `Risk score ${w.hri}`}</span></span><span className="v">{showMeasure(metric, id, tables)}</span><FiChevronRight size={16} aria-hidden="true" /></button></motion.li>; })}</List>
    </Box>
  );
}

function Compare({ ids, metric, tables }) {
  const keys = [...new Set(['hri', metric, 'cases', 'reports', 'temperature', 'stagnation'])].slice(0, 6);
  return (
    <Box><div style={{ overflowX: 'auto' }}><Table><thead><tr><td style={{ border: 0 }} />{ids.map((id) => <th key={id} scope="col"><Tile $l={wardById[id].level} aria-hidden="true">{id.slice(-2)}</Tile>{place(wardById[id])}</th>)}</tr></thead>
      <tbody>{keys.map((k) => <tr key={k}><th scope="row">{MEASURES[k].name}</th>{ids.map((id) => <td key={id}>{showMeasure(k, id, tables)}</td>)}</tr>)}</tbody></Table></div></Box>
  );
}

function Actions({ id, tables }) {
  const recs = recommendationsFor(id, tables).slice(0, 4);
  return <Box><Acts>{recs.map((a) => { const I = actionIcon(a.name); return <li key={a.id}><i><I size={19} aria-hidden="true" /></i><b>{a.title}</b><em>{a.hriReduction ? `−${a.hriReduction} points` : ''}</em><span>{a.lead || <span data-fine>Lead department not yet specified</span>}</span></li>; })}</Acts><Cap style={{ marginTop: 8 }}>Projected change in the Health Risk Index<span data-fine>, an untested planning assumption</span>.</Cap></Box>;
}

function Hospitals() {
  const rows = Object.values(hospitalData).map((h) => ({ ...h, free: h.totalBeds - h.occupied })).sort((a, b) => b.icu.available - a.icu.available || b.free - a.free);
  return <Box><Table><thead><tr><th scope="col" style={{ textAlign: 'left', paddingLeft: 0 }}>Hospital</th><th scope="col">Free ICU</th><th scope="col">Free beds</th></tr></thead><tbody>{rows.map((h) => <tr key={h.id}><th scope="row"><b style={{ display: 'block', fontWeight: 600, fontSize: 14, color: T.ink }}>{h.name}</b>Ward {h.ward.slice(-2)}</th><td>{h.icu.available}</td><td>{h.free}</td></tr>)}</tbody></Table></Box>;
}

export default function AnswerView({ a, tables, onWard }) {
  if (a.view === 'hospitals') return <Hospitals />;
  const ids = a.wards.map(idOf).filter((id) => wardById[id]); if (!ids.length) return null;
  if (a.view === 'drivers') return <Drivers id={ids[0]} />;
  if (a.view === 'actions') return <Actions id={ids[0]} tables={tables} />;
  if (a.view === 'compare' && ids.length > 1) return <Compare ids={ids.slice(0, 3)} metric={a.metric} tables={tables} />;
  if (a.view === 'ranking' || a.view === 'compare') return <Ranking ids={ids} metric={a.metric} tables={tables} onWard={onWard} />;
  return null;
}
