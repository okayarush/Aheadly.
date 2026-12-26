import React, { useMemo, useState } from 'react';
import styled from 'styled-components';
import { Link, useNavigate } from 'react-router-dom';
import { FiArrowDown, FiArrowRight, FiArrowUp, FiArrowUpRight, FiCheck, FiDownload, FiMap, FiMinus } from 'react-icons/fi';
import { TbActivityHeartbeat, TbAlertTriangle, TbMessageReport, TbPencil, TbVirus } from 'react-icons/tb';
import { BANDS, RISK } from '../cue/tokens';
import { T } from '../cue/theme';
import { PageHead, Panel, Section, TableWrap } from '../cue/Page';
import { Button, RiskBadge } from '../cue/ui';
import Metric, { MetricGrid } from '../cue/Metric';
import { trendWord } from '../cue/metrics';
import { recommendationsFor } from '../cue/recommend';
import useWardData from '../cue/useWardData';
import StaticField from '../cue/map/StaticField';
import { useGeo } from '../cue/WardShape';
import { actionIcon, diseaseIcon } from '../cue/glass/icons';
import { WARDS, hriValues, profileOf } from '../cue/map/wardModel';

const COLS = [['no', 'Ward'], ['label', 'Locality'], ['hri', 'HRI', 1], [null, 'Risk level'], ['cases', 'Reported cases', 1], ['trend', 'Case trend'], ['reports', 'Reports, 7 days', 1], [null, 'First intervention']];
const STATUS = [
  ['Ward and municipal boundaries', 'In use', 'Boundary files. Survey date not recorded.'], ['Surface temperature', 'In use', 'Satellite file. Date not recorded.'], ['Vegetation', 'In use', 'Satellite file, 2023.'], ['Water stagnation risk', 'In use', 'Modelled from vegetation and ward area.'],
  ['Hospital cases and HRI', 'Illustrative', 'Written for demonstration. No hospital system is connected.'], ['ASHA household surveys', 'Not connected', 'The survey form does not feed this page.'], ['Weather and air quality', 'Not connected', 'No feed is configured.'],
];
const MARK = { 'In use': [FiCheck, T.good], Illustrative: [TbPencil, T.action], 'Not connected': [FiMinus, T.grey] };
const SCORES = hriValues();

const Hero = styled.div`display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 6fr); gap: 12px; .tiles { display: grid; } .tiles > div { grid-template-columns: 1fr 1fr; gap: 12px; } @media (max-width: 1180px) { grid-template-columns: minmax(0, 1fr); } @media (max-width: 340px) { .tiles > div { grid-template-columns: minmax(0, 1fr); } }`;
const MapCard = styled(Panel)`display: flex; flex-direction: column; .map { flex: 1; min-height: 400px; } @media (max-width: 640px) { .map { min-height: 330px; } }`;
const Read = styled.div`display: flex; align-items: center; gap: 13px; min-height: 66px; margin: 0 10px 10px; padding: 10px 14px; border-radius: 14px; background: ${T.fill}; font-size: 14px; line-height: 1.4; .n { width: 42px; height: 42px; flex: none; border-radius: 12px; display: grid; place-items: center; font-size: 16px; font-weight: 650; transition: background 220ms; box-shadow: inset 0 0 0 1px rgba(0,0,0,.12); } b { display: block; font-size: 15px; font-weight: 600; } span { color: ${T.grey}; } .s { margin-left: auto; text-align: right; font-size: 26px; font-weight: 700; letter-spacing: -.03em; color: ${T.ink}; }`;
/* Risk skyline: one bar per ward, tallest first, against the response threshold. */
const Sky = styled.div`position: relative; display: grid; grid-template-columns: repeat(16, minmax(0, 1fr)); gap: clamp(3px, .8vw, 10px); height: 190px; margin-top: 6px; > div { position: relative; display: flex; flex-direction: column; justify-content: flex-end; cursor: pointer; color: ${T.ink}; font-size: 12px; font-weight: 600; text-align: center; font-variant-numeric: tabular-nums; transition: opacity 220ms; } > div.dim { opacity: .28; } i { display: block; border-radius: 8px 8px 4px 4px; transform-origin: bottom; animation: cueGrow 620ms cubic-bezier(.2,.9,.25,1) backwards; box-shadow: inset 0 0 0 1px rgba(0,0,0,.1); transition: filter 160ms; } .hot i { filter: saturate(1.15) brightness(.94); } > div > span { height: 20px; line-height: 20px; } > div > em { font-style: normal; font-weight: 400; color: ${T.grey}; height: 22px; line-height: 24px; } .hot > em { color: ${T.ink}; font-weight: 700; } > p { position: absolute; left: 0; right: 0; bottom: ${22 + 148 * 0.65}px; border-top: 1.5px dashed ${T.ink}; pointer-events: none; opacity: .55; }`;
const Mini = styled.span`display: inline-flex; align-items: center; gap: 9px; b { font-weight: 650; } i { width: 46px; height: 5px; border-radius: 3px; background: ${T.line}; overflow: hidden; } i::before { content: ''; display: block; height: 100%; width: ${(p) => p.$v}%; border-radius: 3px; background: ${(p) => p.$c}; box-shadow: inset 0 0 0 .5px rgba(0,0,0,.35); } @media (max-width: 640px) { i { display: none; } }`;

/* All 16 wards in one strip, so a city total also shows how it is spread. */
const Strip = styled.div`flex: 1 1 auto; display: grid; grid-template-columns: repeat(16, minmax(0, 1fr)); gap: 3px; align-items: end; min-height: 44px; max-height: 84px; margin: 10px 0 4px; i { display: block; border-radius: 3px; min-height: 5px; transform-origin: bottom; animation: cueGrow 560ms cubic-bezier(.2,.9,.25,1) backwards; box-shadow: inset 0 0 0 .5px rgba(0,0,0,.22); transition: opacity 180ms; } i.off { opacity: .3; }`;
const Spread = ({ rows, k, on, hot }) => { const s = [...rows].sort((a, b) => b[k] - a[k]); const max = s[0][k] || 1; return <Strip aria-hidden="true">{s.map((x, i) => <i key={x.id} className={(hot ? hot === x.id : on.includes(x)) ? '' : 'off'} style={{ height: `${Math.max(8, (x[k] / max) * 100)}%`, background: k === 'hri' ? RISK[x.level].color : T.action, animationDelay: `${i * 18}ms` }} />)}</Strip>; };

export default function CityOverview() {
  const t = useWardData(); const nav = useNavigate(); const geo = useGeo();
  const [sort, setSort] = useState(['hri', -1]); const [pin, setPin] = useState(null); const [peek, setPeek] = useState(null); const [hot, setHot] = useState(null);
  const rows = useMemo(() => WARDS.map((w) => { const p = profileOf(w.id); const r = recommendationsFor(w.id, t)[0]; return { ...w, disease: p.disease, cases: p.cases, trend: trendWord(p.trend), reports: (t.reports[w.id] || {}).count || 0, first: r ? r.title : 'Routine monitoring', firstName: r ? r.name : '' }; }), [t]);
  const shown = useMemo(() => { const [k, d] = sort; return [...rows].sort((a, b) => (typeof a[k] === 'number' ? a[k] - b[k] : String(a[k]).localeCompare(String(b[k]))) * d || b.hri - a.hri); }, [rows, sort]);
  const groups = useMemo(() => ({ flagged: rows.filter((w) => w.hri >= 65), severe: rows.filter((w) => w.hri >= 80), rising: rows.filter((w) => w.trend !== 'Stable'), reports: rows.filter((w) => w.reports >= 6) }), [rows]);
  const { flagged, severe, rising } = groups;
  const group = peek || pin; const focus = useMemo(() => (group ? groups[group].map((w) => w.id) : null), [group, groups]);
  const link = (k, what) => ({ on: pin === k, label: 'Highlight wards', done: 'Highlighted', aria: `Highlight ${what} on the map`, toggle: () => { setPin(pin === k ? null : k); setPeek(null); }, preview: (x) => setPeek(x ? k : null) });
  const open = (id) => nav('/digital-twin', { state: { ward: id, t: Date.now() } });
  const by = (k) => setSort(([c, d]) => (c === k ? [k, -d] : [k, ['hri', 'cases', 'reports'].includes(k) ? -1 : 1]));
  const csv = () => {
    const q = (v) => `"${String(v).replace(/"/g, '""')}"`;
    const out = [['Demonstration data. Not for operational use.'], ['Ward', 'Locality', 'HRI (0 to 100)', 'Risk level', 'Leading disease', 'Reported cases', 'Case trend', 'Community reports (7 days)', 'First recommended intervention'], ...shown.map((w) => [w.no, w.label, w.hri, RISK[w.level].word, w.disease, w.cases, w.trend, w.reports, w.first])];
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([`\ufeff${out.map((r) => r.map(q).join(',')).join('\r\n')}`], { type: 'text/csv' })); a.download = 'cue-ward-table-demonstration.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const w = rows.find((x) => x.id === hot) || rows.reduce((a, b) => (b.hri > a.hri ? b : a));
  const hover = (id) => ({ onMouseEnter: () => setHot(id), onMouseLeave: () => setHot(null) });
  return (
    <>
      <PageHead className="row"><div><h1>City overview</h1><p>Public health risk across Solapur&apos;s 16 wards, ranked by need for a response.</p></div><div className="act no-print"><Button $v="line" onClick={csv}><FiDownload size={16} aria-hidden="true" />Download ward table (CSV)</Button><Button as={Link} to="/digital-twin"><FiMap size={16} aria-hidden="true" />Open ward risk map</Button></div></PageHead>
      <Section>
        <Hero>
          <MapCard>
            <header><h2>Health Risk Index by ward</h2></header>
            <div className="map"><StaticField geo={geo} values={SCORES} focus={focus} hover={hot} onHover={setHot} onSelect={open} pad={18} label="Map of 16 wards coloured by Health Risk Index. The table below has the same values." /></div>
            <Read><div className="n" style={{ background: RISK[w.level].color, color: RISK[w.level].on }}>{w.no.slice(-2)}</div><div><b>{w.label || w.no}</b><span>{hot ? '' : 'Highest index. '}{RISK[w.level].word} risk. {w.cases} {w.disease.toLowerCase()} {w.cases === 1 ? 'case' : 'cases'}</span></div><div className="s">{w.hri}</div></Read>
          </MapCard>
          <div className="tiles"><MetricGrid>
            <Metric large k="hri" Icon={TbActivityHeartbeat} name="Wards needing a response" value={flagged.length} unit={`of ${rows.length} wards`} note="HRI of 65 or above" map={link('flagged', 'wards needing a response')}><Spread rows={rows} k="hri" on={flagged} hot={hot} /></Metric>
            <Metric large k="hri" Icon={TbAlertTriangle} name="Wards at severe risk" value={severe.length} unit={`of ${rows.length} wards`} note={severe.map((x) => x.no).join(', ')} map={link('severe', 'wards at severe risk')}><Spread rows={rows} k="hri" on={severe} hot={hot} /></Metric>
            <Metric large k="cases" Icon={TbVirus} name="Reported cases, all wards" value={rows.reduce((n, x) => n + x.cases, 0)} note={`Rising in ${rising.length} of ${rows.length} wards`} map={link('rising', 'wards with rising cases')}><Spread rows={rows} k="cases" on={rising} hot={hot} /></Metric>
            <Metric large k="reports" Icon={TbMessageReport} name="Community reports, all wards" value={rows.reduce((n, x) => n + x.reports, 0)} note={`6 or more in ${groups.reports.length} wards`} map={link('reports', 'wards with 6 or more reports')}><Spread rows={rows} k="reports" on={groups.reports} hot={hot} /></Metric>
          </MetricGrid></div>
        </Hero>
      </Section>
      <Section>
        <Panel><header><h2>Wards against the response threshold</h2><span style={{ fontSize: 13, color: T.grey, display: 'inline-flex', gap: 8, alignItems: 'center' }}><i style={{ width: 22, borderTop: `1.5px dashed ${T.ink}` }} />Response threshold, 65</span></header><div className="in">
          <Sky role="img" aria-label="Health Risk Index for each ward, highest first. The table below has the same values.">{[...rows].sort((a, b) => b.hri - a.hri).map((x, i) => <div key={x.id} title={`${x.no}${x.label ? `, ${x.label}` : ''}`} className={`${hot === x.id ? 'hot' : ''} ${focus && !focus.includes(x.id) ? 'dim' : ''}`} onClick={() => open(x.id)} {...hover(x.id)}><span>{x.hri}</span><i style={{ height: 148 * (x.hri / 100), background: RISK[x.level].color, animationDelay: `${120 + i * 24}ms` }} /><em>{x.no.slice(-2)}</em></div>)}<p /></Sky>
        </div></Panel>
      </Section>
      <Section>
        <div className="sechead" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 24px', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}><h2>Ward priority table</h2><div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{BANDS.slice().reverse().map((k) => <RiskBadge key={k} level={k}>{RISK[k].word}: {RISK[k].range}</RiskBadge>)}</div></div>
        <TableWrap tabIndex={0} role="region" aria-label="Ward priority table">
          <table><thead><tr>{COLS.map(([k, h, n]) => <th key={h} scope="col" className={`${n ? 'num' : ''} ${k === 'label' ? 'hide-sm' : ''}`} aria-sort={k && sort[0] === k ? (sort[1] > 0 ? 'ascending' : 'descending') : undefined}>{k ? <button type="button" onClick={() => by(k)}>{h}{sort[0] === k && (sort[1] > 0 ? <FiArrowUp size={13} aria-hidden="true" /> : <FiArrowDown size={13} aria-hidden="true" />)}</button> : h}</th>)}</tr></thead>
            <tbody>{shown.map((x) => { const D = diseaseIcon(x.disease); const A = actionIcon(x.firstName); const Up = x.trend === 'Stable' ? FiArrowRight : FiArrowUpRight; return <tr key={x.id} className={hot === x.id ? 'hot' : ''} {...hover(x.id)}><th scope="row"><Link to="/digital-twin" state={{ ward: x.id, t: x.id }} style={{ color: T.action }}>{x.no}</Link></th><td className="wrap hide-sm" style={{ minWidth: 120 }}>{x.label || 'Not named'}</td><td className="num"><Mini $v={x.hri} $c={RISK[x.level].color}><i aria-hidden="true" /><b>{x.hri}</b></Mini></td><td><RiskBadge level={x.level} /></td><td className="num"><span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>{x.cases} {x.disease.toLowerCase()}<D size={16} aria-hidden="true" /></span></td><td><span style={{ display: 'inline-flex', gap: 5, alignItems: 'center' }}>{x.trend}<Up size={15} aria-hidden="true" color={x.trend === 'Stable' ? T.grey : 'var(--t-severe)'} /></span></td><td className="num">{x.reports}</td><td className="wrap" style={{ minWidth: 170 }}><span style={{ display: 'flex', gap: 8, alignItems: 'center' }}><A size={17} aria-hidden="true" color={T.action} style={{ flex: 'none' }} />{x.first}</span></td></tr>; })}</tbody></table>
        </TableWrap>
      </Section>
      <Section>
        <Panel><header><h2>Data status</h2><Link to="/data-sources" style={{ color: T.action, fontSize: 14 }}>View data sources</Link></header><TableWrap style={{ border: 0, marginTop: 10 }} tabIndex={0} role="region" aria-label="Data status"><table><thead><tr><th scope="col">Dataset</th><th scope="col">Status</th><th scope="col">Detail</th></tr></thead><tbody>{STATUS.map(([a, b, c]) => { const [I, col] = MARK[b]; return <tr key={a} data-fine={b === 'In use' ? undefined : ''}><th scope="row">{a}</th><td><span style={{ display: 'inline-flex', gap: 7, alignItems: 'center' }}><I size={16} color={col} aria-hidden="true" />{b}</span></td><td className="wrap">{c}</td></tr>; })}</tbody></table></TableWrap></Panel>
      </Section>
    </>
  );
}
