import React, { useEffect, useMemo, useState } from 'react';
import styled from 'styled-components';
import { useNavigate } from 'react-router-dom';
import { ResponsiveContainer, ComposedChart, Area, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine } from 'recharts';
import PlannerPill from '../components/common/PlannerPill';
import { plannerQueue } from '../services/plannerState';
import { FiCheck } from 'react-icons/fi';
import { TbVirus } from 'react-icons/tb';
import { BANDS, RISK } from '../cue/tokens';
import { T } from '../cue/theme';
import { Segmented } from '../cue/glass';
import { actionIcon, diseaseIcon } from '../cue/glass/icons';
import WardShape, { useGeo } from '../cue/WardShape';
import { useReduced } from '../cue/motion';
import { Button, IllustrativeTag, RiskBadge } from '../cue/ui';
import { PageHead, Panel, Section, Lead } from '../cue/Page';
import { recommendationsFor } from '../cue/recommend';
import useWardData from '../cue/useWardData';
import StaticField from '../cue/map/StaticField';
import ScenarioComparison from '../cue/OutbreakReplay';
import { WARDS, wardById, wardName, wardNo, profileOf } from '../cue/map/wardModel';

// Outbreak likelihood (%) per ward and disease. Illustrative.
export const WARD_PREDICTIONS = {
  "Sector-01": { dengue: 72, malaria: 45, gastro: 38, respiratory: 25 },
  "Sector-02": { dengue: 55, malaria: 30, gastro: 62, respiratory: 40 },
  "Sector-03": { dengue: 88, malaria: 55, gastro: 28, respiratory: 20 },
  "Sector-04": { dengue: 35, malaria: 22, gastro: 45, respiratory: 55 },
  "Sector-05": { dengue: 65, malaria: 40, gastro: 52, respiratory: 30 },
  "Sector-06": { dengue: 42, malaria: 28, gastro: 35, respiratory: 48 },
  "Sector-07": { dengue: 78, malaria: 60, gastro: 30, respiratory: 22 },
  "Sector-08": { dengue: 25, malaria: 18, gastro: 28, respiratory: 35 },
  "Sector-09": { dengue: 58, malaria: 35, gastro: 42, respiratory: 40 },
  "Sector-10": { dengue: 82, malaria: 52, gastro: 25, respiratory: 18 },
  "Sector-11": { dengue: 30, malaria: 20, gastro: 55, respiratory: 60 },
  "Sector-12": { dengue: 70, malaria: 48, gastro: 38, respiratory: 28 },
  "Sector-13": { dengue: 45, malaria: 30, gastro: 40, respiratory: 45 },
  "Sector-14": { dengue: 60, malaria: 42, gastro: 48, respiratory: 35 },
  "Sector-15": { dengue: 50, malaria: 32, gastro: 35, respiratory: 42 },
  "Sector-16": { dengue: 38, malaria: 25, gastro: 60, respiratory: 50 },
};

const PRIORITY = ['Sector-03', 'Sector-10', 'Sector-07'];

const generateTimelineData = (disease, sectorId) => {
  const baseValues = { dengue: 12, malaria: 8, gastro: 6, respiratory: 10 };
  const base = baseValues[disease] || 8;
  const ward = WARD_PREDICTIONS[sectorId];
  const riskProb = ward ? ward[disease] / 100 : 0.4;

  const today = new Date();
  const data = [];

  for (let i = -30; i <= 14; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const label = `${d.getDate()}/${d.getMonth() + 1}`;
    const isHistory = i <= 0;
    const seed = Math.sin(i * 0.7 + (sectorId || "").charCodeAt(0) * 0.1) * 0.5 + 0.5;
    const noise = seed * 0.4 - 0.2;

    if (isHistory) {
      const trend = i > -10 ? 1 + (i + 10) * 0.04 * riskProb : 1;
      const val = Math.max(0, Math.round(base * trend * (1 + noise)));
      data.push({ date: label, historical: val, predicted: null, upper: null, lower: null, isToday: i === 0 });
    } else {
      const growth = 1 + i * 0.08 * riskProb;
      const predicted = Math.round(base * growth * (1 + noise * 0.5));
      const upper = Math.round(predicted * 1.25);
      const lower = Math.max(0, Math.round(predicted * 0.75));
      data.push({ date: label, historical: null, predicted, upper, lower, isToday: false });
    }
  }
  return data;
};

const DISEASES = [['all', 'All diseases'], ['dengue', 'Dengue'], ['malaria', 'Malaria'], ['gastro', 'Gastroenteritis'], ['respiratory', 'Respiratory']];
const nameOf = (k) => (k === 'all' ? 'any disease' : DISEASES.find((d) => d[0] === k)[1].toLowerCase());
const probOf = (id, disease, win) => {
  const w = WARD_PREDICTIONS[id]; if (!w) return 40;
  const base = disease === 'all' ? Math.max(w.dengue, w.malaria, w.gastro, w.respiratory) : w[disease];
  return Math.min(95, Math.round(base * (win === '14' ? 1.3 : 1)));
};
const bandOf = (p) => (p < 30 ? 'LOW' : p < 50 ? 'MODERATE' : p < 70 ? 'HIGH' : 'CRITICAL');

const RANGE = { LOW: 'under 30%', MODERATE: '30 to 49%', HIGH: '50 to 69%', CRITICAL: '70% and above' };
const Stage = styled.div`display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px; margin-top: 12px; @media (max-width: 1100px) { grid-template-columns: minmax(0, 1fr); }`;
const MapBox = styled.div`height: 430px; @media (max-width: 640px) { height: 330px; }`;
const Keys = styled.div`display: flex; flex-wrap: wrap; gap: 6px 18px; font-size: 13px; span { display: inline-flex; gap: 7px; align-items: center; } i { display: block; } .sw { width: 16px; height: 16px; border-radius: 5px; box-shadow: inset 0 0 0 1px rgba(0,0,0,.22); }`;
const Tip = styled.div`background: rgba(29,29,31,.92); color: #fff; border-radius: 11px; padding: 8px 12px; font-size: 13px; line-height: 1.5;`;
const ChartTip = ({ active, payload, label }) => { if (!active || !payload || !payload.length) return null; const d = payload[0].payload; return <Tip>{label}<br />{d.historical != null ? `${d.historical} cases reported` : `${d.predicted} cases forecast (range ${d.lower} to ${d.upper})`}</Tip>; };
const useInPlan = () => { const [s, set] = useState(() => plannerQueue.items.map((i) => i.sector)); useEffect(() => plannerQueue.subscribe((items) => set(items.map((i) => i.sector))), []); return s; };
const First = styled.div`display: grid; grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr)); gap: 12px;`;
const Prep = styled(Panel)`display: flex; flex-direction: column; padding: 18px; .top { display: flex; gap: 14px; align-items: center; } h3 { font-size: 17px; font-weight: 650; letter-spacing: -.012em; line-height: 1.3; } .top p { font-size: 13px; color: ${T.grey}; } .top b { display: block; font-size: 34px; font-weight: 700; letter-spacing: -.04em; line-height: 1.1; } ul { list-style: none; margin: 14px 0 18px; display: grid; gap: 9px; font-size: 14px; line-height: 1.35; } li { display: grid; grid-template-columns: 20px minmax(0, 1fr); gap: 10px; } li svg { color: ${T.action}; } > :last-child { margin-top: auto; }`;
const DIS_ICON = { all: TbVirus, dengue: diseaseIcon('dengue'), malaria: diseaseIcon('malaria'), gastro: diseaseIcon('diarrhoea'), respiratory: diseaseIcon('respiratory') };

const FutureOverview = () => {
  const geo = useGeo(); const [disease, setDisease] = useState('dengue'); const [win, setWin] = useState('7'); const [ward, setWard] = useState('Sector-03'); const [hot, setHot] = useState(null);
  const nav = useNavigate(); const inPlan = useInPlan(); const tables = useWardData(); const still = useReduced();
  const values = useMemo(() => Object.fromEntries(WARDS.map((w) => { const p = probOf(w.id, disease, win); return [w.id, { color: RISK[bandOf(p)].color, label: `${p}%` }]; })), [disease, win]);
  const line = disease === 'all' ? 'dengue' : disease;
  const data = useMemo(() => generateTimelineData(line, ward).map((d) => ({ ...d, band: d.lower == null ? null : [d.lower, d.upper] })), [line, ward]);
  const today = (data.find((d) => d.isToday) || {}).date; const p = probOf(ward, disease, win); const h = hot && hot !== ward ? hot : null;
  const planBtn = (id, v, block) => (inPlan.includes(id) ? <Button $v="line" $block={block} onClick={() => nav('/intervention-planner', { state: { ward: id, t: Date.now() } })}><FiCheck size={16} aria-hidden="true" />Open {wardNo(id)} plan</Button> : <Button $v={v} $block={block} onClick={() => plannerQueue.add(profileOf(id))}>Add {wardNo(id)} to planning</Button>);
  const draw = { isAnimationActive: !still, animationDuration: 650, animationEasing: 'ease-out' };

  return (
    <>
      <PageHead><h1>Outbreak forecast</h1><p>Likelihood of an outbreak in each ward over the next 7 or 14 days.<span data-fine> No forecasting model is running; all values are illustrative.</span></p></PageHead>
      <Section>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <Segmented inset label="Disease" value={disease} onChange={setDisease} items={DISEASES.map(([k, t]) => { const I = DIS_ICON[k]; return [k, <><I className="ic" size={17} aria-hidden="true" />{t}</>]; })} />
          <Segmented inset label="Forecast period" value={win} onChange={setWin} items={[['7', 'Next 7 days'], ['14', 'Next 14 days']]} />
        </div>
        <Stage>
          <Panel><header><h2>Outbreak likelihood by ward</h2><IllustrativeTag /></header><div className="in"><MapBox><StaticField geo={geo} values={values} selected={ward} onSelect={setWard} hover={hot} onHover={setHot} pad={16} label="Outbreak likelihood by ward. Use the ward menu to choose a ward." /></MapBox><div style={{ fontSize: 14, minHeight: 24, textAlign: 'center', color: T.grey }}>{h ? `${wardName(h)}: ${probOf(h, disease, win)}%. Select to compare.` : 'Select a ward to see its forecast.'}</div><Keys style={{ marginTop: 10, justifyContent: 'center' }}>{BANDS.slice(1).map((k) => <span key={k}><i className="sw" style={{ background: RISK[k].color }} />{RISK[k].word}, {RANGE[k]}</span>)}</Keys></div></Panel>
          <Panel>
            <header><h2>{wardName(ward)}</h2><select aria-label="Select a ward" value={ward} onChange={(e) => setWard(e.target.value)} style={{ minHeight: 40, padding: '0 12px', fontSize: 14, borderRadius: 11, borderColor: 'var(--t-field)' }}>{Object.keys(WARD_PREDICTIONS).map((s) => <option key={s} value={s}>{wardNo(s)}</option>)}</select></header>
            <div className="in">
              <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginBottom: 14 }}>
                <WardShape id={ward} color={RISK[bandOf(p)].color} size={112} />
                <div style={{ minWidth: 0 }}><div style={{ fontSize: 14, color: T.grey, lineHeight: 1.4 }}>Likelihood of an outbreak of {nameOf(disease)}, next {win} days</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 14px', alignItems: 'center', margin: '4px 0' }}><span style={{ fontSize: 46, fontWeight: 700, letterSpacing: '-.045em', lineHeight: 1.05, fontVariantNumeric: 'tabular-nums' }}>{p}%</span><RiskBadge level={bandOf(p)}>{RISK[bandOf(p)].word} likelihood</RiskBadge></div>
                  <div style={{ fontSize: 14 }}>Health Risk Index today: {wardById[ward].hri} out of 100</div></div>
              </div>
              <h3 style={{ fontSize: 14, marginBottom: 6 }}>Daily {nameOf(line)} cases</h3>
              <Keys><span><i style={{ width: 18, height: 3, borderRadius: 2, background: T.ink }} />Reported, last 30 days</span><span><i style={{ width: 18, height: 0, borderTop: `3px dashed ${T.action}` }} />Forecast</span><span><i className="sw" style={{ background: 'var(--t-water)', opacity: 0.4 }} />Forecast range, ±25%</span></Keys>
              <div style={{ height: 230, marginTop: 8 }} role="img" aria-label={`${nameOf(line)} cases in ${wardNo(ward)}: 30 days of history and a 14 day forecast`}>
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={data} margin={{ top: 20, right: 6, bottom: 0, left: -24 }}>
                    <CartesianGrid vertical={false} stroke={T.line} /><XAxis dataKey="date" tick={{ fontSize: 12, fill: T.grey }} interval={8} tickLine={false} axisLine={{ stroke: T.edge }} /><YAxis tick={{ fontSize: 12, fill: T.grey }} tickLine={false} axisLine={false} />
                    <Tooltip content={<ChartTip />} cursor={{ stroke: T.grey }} /><ReferenceLine x={today} stroke={T.grey} strokeDasharray="3 3" label={{ value: 'Today', position: 'top', fontSize: 12, fill: T.ink }} />
                    <Area dataKey="band" type="monotone" stroke="none" fill="var(--t-water)" fillOpacity={0.24} {...draw} /><Line dataKey="historical" type="monotone" stroke={T.ink} strokeWidth={2.5} dot={false} {...draw} /><Line dataKey="predicted" type="monotone" stroke={T.action} strokeWidth={2.5} strokeDasharray="6 4" dot={false} {...draw} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
              <div style={{ marginTop: 16 }}>{planBtn(ward, 'primary', true)}</div>
            </div>
          </Panel>
        </Stage>
      </Section>

      <Section>
        <h2>Wards to prepare first</h2><Lead style={{ marginBottom: 14 }}>Highest dengue likelihood in the next 7 days.</Lead>
        <First>{PRIORITY.map((id) => { const q = WARD_PREDICTIONS[id].dengue; return (
          <Prep as="article" key={id}><div className="top"><WardShape id={id} color={RISK[bandOf(q)].color} size={88} /><div><h3>{wardName(id)}</h3><b>{q}%</b><p>Dengue likelihood. HRI today: {wardById[id].hri}</p></div></div>
            <ul aria-label="Recommended interventions">{recommendationsFor(id, tables).slice(0, 3).map((a) => { const I = actionIcon(a.name); return <li key={a.id}><I size={19} aria-hidden="true" />{a.title}</li>; })}</ul>{planBtn(id, 'line', true)}</Prep>); })}</First>
      </Section>
      <Section><h2>Effect of an early response</h2><Lead style={{ marginBottom: 14 }}>One <span data-fine>illustrative </span>dengue outbreak in Ward 12, with a response on day 7 and without one.</Lead><ScenarioComparison /></Section>
      <Section data-fine><h2>Forecast method</h2><Lead>The proposed model would combine surface temperature, vegetation, water stagnation and located community reports. It needs past case records for each ward before it can be trained and tested.</Lead></Section>
      <PlannerPill />
    </>
  );
};
export default FutureOverview;
