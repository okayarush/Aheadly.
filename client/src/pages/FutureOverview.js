import React, { useEffect, useMemo, useState } from 'react';
import styled from 'styled-components';
import { useNavigate } from 'react-router-dom';
import { ResponsiveContainer, ComposedChart, Area, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine } from 'recharts';
import { toast } from 'react-hot-toast';
import { FiArrowRight, FiCheck, FiSend, FiMap } from 'react-icons/fi';
import PlannerPill from '../components/common/PlannerPill';
import { plannerQueue } from '../services/plannerState';
import { C, RISK } from '../cue/tokens';
import { Button, IllustrativeTag, NumberTicker, RiskBadge } from '../cue/ui';
import { PageHead, Section, Lead, Tabs } from '../cue/Page';
import StaticField from '../cue/map/StaticField';
import OutbreakReplay from '../cue/OutbreakReplay';
import { REPLAY_WARD } from '../cue/replay';
import { WARDS, wardById, wardNo, profileOf, loadGeo } from '../cue/map/wardModel';
import { useReduced } from '../cue/motion';

// Outbreak likelihood (%) per ward and disease. Illustrative.
const WARD_PREDICTIONS = {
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

const ALERTS = [
  {
    ward: "Sector-03",
    disease: "Dengue",
    risk: "CRITICAL",
    probability: 88,
    days: 7,
    actions: ["Deploy fogging within 48h", "Issue boil-water advisory", "Alert ASHA workers"],
  },
  {
    ward: "Sector-10",
    disease: "Dengue",
    risk: "HIGH",
    probability: 82,
    days: 7,
    actions: ["Drain desilting priority", "Targeted fogging", "Community advisory"],
  },
  {
    ward: "Sector-07",
    disease: "Dengue",
    risk: "HIGH",
    probability: 78,
    days: 7,
    actions: ["Source reduction campaign", "Mobile health camp"],
  },
];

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

const DISEASES = [['all', 'All'], ['dengue', 'Dengue'], ['malaria', 'Malaria'], ['gastro', 'Gastro'], ['respiratory', 'Respiratory']];
const probOf = (id, disease, win) => {
  const w = WARD_PREDICTIONS[id]; if (!w) return 40;
  const base = disease === 'all' ? Math.max(w.dengue, w.malaria, w.gastro, w.respiratory) : w[disease];
  return Math.min(95, Math.round(base * (win === '14' ? 1.3 : 1)));
};
const bandOf = (p) => (p < 30 ? 'LOW' : p < 50 ? 'MODERATE' : p < 70 ? 'HIGH' : 'CRITICAL');

const Stage = styled.div`display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); background: ${C.ink}; color: ${C.cream}; margin-top: 24px; @media (max-width: 1024px) { grid-template-columns: 1fr; }`;
const MapBox = styled.div`height: 540px; @media (max-width: 640px) { height: 360px; }`;
const Info = styled.div`padding: 28px; min-width: 0; border-left: 1px solid ${C.inkLine}; h3 { font-size: 24px; font-weight: 900; letter-spacing: -0.04em; margin: 0; } .p { font-size: 84px; font-weight: 900; letter-spacing: -0.07em; line-height: .85; margin: 18px 0 12px -4px; } .p small { font-size: 34px; letter-spacing: -0.04em; } @media (max-width: 1024px) { border-left: 0; border-top: 1px solid ${C.inkLine}; } @media (max-width: 640px) { padding: 22px 16px; }`;
const Keys = styled.div`display: flex; flex-wrap: wrap; gap: 6px 18px; font-size: 13px; font-weight: 600; span { display: inline-flex; gap: 8px; align-items: center; } i { display: block; }`;
const Alerts = styled.div`margin-top: 26px; border-top: 2px solid ${C.ink};`;
const Row = styled.article`display: grid; grid-template-columns: 110px minmax(0, 1fr) auto; gap: 8px 28px; align-items: center; padding: 22px 0; border-bottom: 1px solid ${C.line}; .p { font-size: 54px; font-weight: 900; letter-spacing: -0.06em; line-height: 1; } h3 { font-size: 20px; margin: 0; } p { font-size: 15px; color: ${C.grey}; margin-top: 4px; } .b { display: flex; gap: 8px; flex-wrap: wrap; } @media (max-width: 860px) { grid-template-columns: 84px minmax(0, 1fr); .b { grid-column: 1 / -1; } .p { font-size: 42px; } }`;
const Tip = styled.div`background: ${C.cream}; color: ${C.ink}; padding: 9px 12px; font-size: 13px; font-weight: 700; line-height: 1.5;`;
const ChartTip = ({ active, payload, label }) => { if (!active || !payload || !payload.length) return null; const d = payload[0].payload; return <Tip>{label}<br />{d.historical != null ? `${d.historical} cases` : `${d.predicted} forecast, ${d.lower} to ${d.upper}`}</Tip>; };

const useInPlan = () => { const [s, set] = useState(() => plannerQueue.items.map((i) => i.sector)); useEffect(() => plannerQueue.subscribe((items) => set(items.map((i) => i.sector))), []); return s; };

const FutureOverview = () => {
  const [geo, setGeo] = useState(null);
  const [disease, setDisease] = useState('dengue');
  const [win, setWin] = useState('7');
  const [ward, setWard] = useState('Sector-03');
  const nav = useNavigate(); const reduced = useReduced(); const inPlan = useInPlan();
  useEffect(() => { let on = true; loadGeo().then((g) => on && setGeo(g)).catch((e) => console.error('Ward boundaries failed to load', e)); return () => { on = false; }; }, []);

  const values = useMemo(() => Object.fromEntries(WARDS.map((w) => { const p = probOf(w.id, disease, win); const b = bandOf(p); return [w.id, { color: RISK[b].color, level: b, label: `${p}%`, word: RISK[b].word }]; })), [disease, win]);
  const line = disease === 'all' ? 'dengue' : disease;
  const data = useMemo(() => generateTimelineData(line, ward).map((d) => ({ ...d, band: d.lower == null ? null : [d.lower, d.upper] })), [line, ward]);
  const today = (data.find((d) => d.isToday) || {}).date;
  const p = probOf(ward, disease, win);
  const add = (id) => plannerQueue.add(profileOf(id));

  return (
    <>
      <PageHead>
        <h1 style={{ maxWidth: 'none' }}>See it before the hospitals do</h1>
        <p>Watch how separate signals add up to an outbreak, then check which wards are likely to be next.</p>
      </PageHead>
      <OutbreakReplay geo={geo} reduced={reduced} actions={<>
        <Button onClick={() => (inPlan.includes(REPLAY_WARD) ? nav('/intervention-planner') : add(REPLAY_WARD))}>{inPlan.includes(REPLAY_WARD) ? <><FiCheck /> In the planner. Open it</> : `Add ${wardNo(REPLAY_WARD)} to the planner`} <FiArrowRight /></Button>
        <Button $v="lineInk" onClick={() => nav('/digital-twin', { state: { ward: REPLAY_WARD, t: Date.now() } })}><FiMap /> See it on the ward map</Button></>} />

      <Section>
        <div className="sechead"><h2>Where the next outbreak is likely</h2><Lead>Chance of an outbreak by ward. Pick a disease and a window, then choose a ward.</Lead></div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, marginTop: 20, alignItems: 'center' }}>
          <Tabs role="group" aria-label="Disease">{DISEASES.map(([k, t]) => <button key={k} aria-pressed={disease === k} onClick={() => setDisease(k)}>{t}</button>)}</Tabs>
          <Tabs role="group" aria-label="Forecast window">{['7', '14'].map((w) => <button key={w} aria-pressed={win === w} onClick={() => setWin(w)}>{w} days</button>)}</Tabs>
          <IllustrativeTag>Illustrative forecast</IllustrativeTag>
        </div>
        <Stage>
          <MapBox><StaticField geo={geo} values={values} selected={ward} onSelect={setWard} pad={22} label="Outbreak likelihood by ward. Use the ward list to choose a ward." /></MapBox>
          <Info>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}><h3>{wardNo(ward)}{wardById[ward].label && <span style={{ color: C.greyInk, fontWeight: 600 }}> {wardById[ward].label}</span>}</h3>
              <select aria-label="Choose a ward" value={ward} onChange={(e) => setWard(e.target.value)} style={{ background: C.ink2, color: C.cream, borderColor: C.inkLine, minHeight: 44, padding: '0 10px', fontSize: 14, fontWeight: 700 }}>{Object.keys(WARD_PREDICTIONS).map((s) => <option key={s} value={s}>{wardNo(s)}</option>)}</select></div>
            <div className="p"><NumberTicker value={p} duration={600} /><small>%</small></div>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', fontSize: 14, fontWeight: 700, marginBottom: 22 }}><RiskBadge level={bandOf(p)} /><span>{disease === 'all' ? 'any disease' : disease}, next {win} days</span><span style={{ color: C.greyInk }}>Health risk index {wardById[ward].hri}</span></div>
            <Keys style={{ marginBottom: 8 }}><span><i style={{ width: 18, height: 3, background: C.cream }} />Cases, last 30 days</span><span><i style={{ width: 18, height: 0, borderTop: `3px dashed ${C.orange}` }} />Forecast</span><span><i style={{ width: 14, height: 12, background: '#5A3D16' }} />Range</span></Keys>
            <div style={{ height: 220 }} role="img" aria-label={`${line} cases in ${wardNo(ward)}: 30 days of history and a 14 day forecast`}>
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={data} margin={{ top: 18, right: 4, bottom: 0, left: -26 }}>
                  <CartesianGrid vertical={false} stroke={C.inkLine} />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: C.greyInk }} interval={8} tickLine={false} axisLine={{ stroke: C.inkLine }} />
                  <YAxis tick={{ fontSize: 12, fill: C.greyInk }} tickLine={false} axisLine={false} />
                  <Tooltip content={<ChartTip />} cursor={{ stroke: C.greyInk }} />
                  <ReferenceLine x={today} stroke={C.greyInk} strokeDasharray="3 4" label={{ value: 'Today', position: 'top', fontSize: 12, fill: C.cream, fontWeight: 700 }} />
                  <Area dataKey="band" stroke="none" fill="#5A3D16" isAnimationActive={!reduced} /><Line dataKey="historical" stroke={C.cream} strokeWidth={2.5} dot={false} isAnimationActive={!reduced} /><Line dataKey="predicted" stroke={C.orange} strokeWidth={3} strokeDasharray="6 5" dot={false} isAnimationActive={!reduced} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </Info>
        </Stage>
      </Section>

      <Section>
        <div className="sechead"><h2>Wards to act on this week</h2></div>
        <Alerts>
          {ALERTS.map((a) => {
            const added = inPlan.includes(a.ward);
            return (
              <Row key={a.ward}>
                <div className="p">{a.probability}%</div>
                <div><h3>{wardNo(a.ward)}, {a.disease.toLowerCase()} within {a.days} days</h3><p>{a.actions.join('. ')}.</p></div>
                <div className="b"><Button onClick={() => (added ? nav('/intervention-planner') : add(a.ward))}>{added ? <><FiCheck /> In the planner</> : 'Send to planner'}</Button><Button $v="line" onClick={() => toast(`Demo only. No alert was sent for ${wardNo(a.ward)}.`)}><FiSend size={15} /> Try an alert</Button></div>
              </Row>
            );
          })}
        </Alerts>
      </Section>
      <Section>
        <div className="sechead"><h2>How the forecast works</h2></div>
        <Lead style={{ marginBottom: 14 }}>The forecast design combines four inputs. In this prototype the values are illustrative and no model is running.</Lead>
        <ul style={{ paddingLeft: 20, display: 'grid', gap: 10, maxWidth: '68ch' }}><li><b>Satellite.</b> Surface temperature and vegetation show heat build-up and thin plant cover.</li><li><b>Environment.</b> Rainfall, drains and pooled water show where mosquitoes can breed.</li><li><b>Residents.</b> Located reports confirm what the satellite suggests.</li><li><b>Convergence.</b> When four or more signals rise together, the score crosses the alert line.</li></ul>
      </Section>
      <PlannerPill />
    </>
  );
};
export default FutureOverview;
