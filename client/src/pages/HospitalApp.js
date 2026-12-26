import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import toast from 'react-hot-toast';
import { FiArrowRight, FiCheck, FiFlag, FiPlus } from 'react-icons/fi';
import { C } from '../cue/tokens';
import Logo from '../cue/Logo';
import { Choice, Choices, Field, Input, Select } from '../cue/Form';
import { Lead, Rows, Section, Split, TableWrap } from '../cue/Page';
import { Button, Dialog, IconButton, IllustrativeTag, NumberTicker, RiskBadge, Skeleton } from '../cue/ui';
import { wardNo } from '../cue/map/wardModel';

const Top = styled.header`position: sticky; top: 0; z-index: 50; background: ${C.cream}; border-bottom: 1px solid ${C.line}; .a { height: 68px; padding: 0 28px; display: flex; align-items: center; gap: 24px; } .a b { font-size: 16px; font-weight: 800; letter-spacing: -0.02em; line-height: 1.2; } .a .r { margin-left: auto; font-size: 14px; font-weight: 700; color: ${C.ink}; padding: 12px 0; text-underline-offset: 4px; white-space: nowrap; }
  nav { display: flex; overflow-x: auto; padding: 0 16px; scrollbar-width: none; } nav::-webkit-scrollbar { display: none; } nav button { flex: none; min-height: 48px; padding: 0 14px; background: none; border: 0; cursor: pointer; font-size: 15px; font-weight: 700; color: ${C.ink}; display: flex; align-items: center; gap: 8px; transition: background 140ms; } nav button:hover { background: ${C.cream2}; } nav button[aria-pressed="true"] { background: ${C.ink}; color: ${C.cream}; } nav i { font-style: normal; background: ${C.orange}; color: ${C.ink}; min-width: 22px; height: 22px; display: grid; place-items: center; font-size: 13px; font-weight: 900; }
  @media (max-width: 640px) { .a { padding: 0 16px; gap: 14px; height: 62px; } nav { padding: 0 4px; } .a b { font-size: 14px; } }`;
const Banner = styled.div`background: ${C.orange}; color: ${C.ink}; padding: 20px 28px; display: flex; flex-wrap: wrap; gap: 14px 28px; align-items: center; justify-content: space-between; p { font-size: 19px; font-weight: 800; letter-spacing: -0.025em; line-height: 1.25; max-width: 52ch; } div { display: flex; gap: 10px; flex-wrap: wrap; } @media (max-width: 640px) { padding: 18px 16px; }`;
const Hero = styled.section`background: ${C.ink}; color: ${C.cream}; padding: 40px 28px 44px; display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 32px 64px; align-items: end; .n { font-size: clamp(130px, 21vw, 320px); font-weight: 900; letter-spacing: -0.08em; line-height: .76; margin-left: -.04em; white-space: nowrap; } .n small { font-size: .42em; letter-spacing: -.04em; } h1 { font-size: clamp(24px, 3vw, 40px); font-weight: 900; letter-spacing: -0.045em; margin: 0 0 30px; line-height: 1; } @media (max-width: 900px) { grid-template-columns: minmax(0, 1fr); padding: 28px 16px 34px; }`;
const Bars = styled.div`display: grid; gap: 20px; > div > span { display: flex; justify-content: space-between; font-size: 16px; font-weight: 700; margin-bottom: 8px; font-variant-numeric: tabular-nums; } .t { height: 18px; background: ${(p) => (p.$ink ? C.ink3 : C.line)}; } .t i { display: block; height: 100%; background: ${(p) => (p.$ink ? C.cream : C.ink)}; transform-origin: left; transition: transform 800ms cubic-bezier(.16,1,.3,1); } .t i.hot { background: ${C.orange}; }`;
const Columns = styled.div`display: flex; align-items: flex-end; gap: 4px; height: 180px; border-bottom: 2px solid ${C.ink}; margin-top: 28px; > div { flex: 1; min-width: 0; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; font-size: 15px; font-weight: 800; } i { display: block; background: ${C.ink}; transform-origin: bottom; animation: gr 620ms cubic-bezier(.16,1,.3,1) both; } i.now { background: ${C.orange}; } @keyframes gr { from { transform: scaleY(0); } }`;
const Panel = styled.form`background: ${C.cream2}; padding: 26px 24px 28px; margin: 20px 0 32px; .g { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; } .g > div { margin-top: 0; } @media (max-width: 800px) { padding: 20px 16px; .g { grid-template-columns: minmax(0, 1fr); gap: 16px; } }`;
const Area = styled.textarea`width: 100%; min-height: 110px; padding: 14px; font: 500 17px/1.5 inherit; background: #fff; color: ${C.ink}; border: 1.5px solid ${C.grey}; border-radius: 0; resize: vertical; font-family: inherit;`;

// Load bands: over 85% is severe, over 70% is high.
const load = (p) => (p > 0.85 ? ['CRITICAL', 'Nearly full'] : p > 0.7 ? ['HIGH', 'Busy'] : ['LOW', 'Has room']);
const STOCK = { OK: ['LOW', 'Enough'], LOW: ['HIGH', 'Low'], CRITICAL: ['CRITICAL', 'Very low'] };
const SEV = { Mild: 'LOW', Moderate: 'MODERATE', Severe: 'CRITICAL' };
const INC_SURGE = [
  { disease: 'Dengue', code: 'A90', level: 'CRITICAL', strength: 'Strong signal', source: '4 hospital cases, 9 symptom reports and high surface heat', trend: 'Rising' },
  { disease: 'Typhoid', code: 'A01.0', level: 'MODERATE', strength: 'Moderate signal', source: '3 hospital cases and 2 resident reports', trend: 'Steady' },
  { disease: 'Respiratory', code: 'J12.9', level: 'LOW', strength: 'Weak signal', source: '5 resident reports and a change in weather', trend: 'Rising' },
];
const HOURS = [2, 4, 3, 6, 8, 12, 15, 10, 8, 14, 18, 22, 25, 20, 15, 10, 12];
const WEEK = [['Dengue', 45], ['Typhoid', 20], ['Respiratory', 65], ['Other', 30]];
const TABS = [['Overview', 'Today'], ['Beds', 'Beds'], ['Disease', 'Cases'], ['Stock', 'Medicine'], ['Handover', 'Handover'], ['Alerts', 'City alerts']];

const INITIAL_DEPARTMENTS = [
  { id: 'd1', name: 'General Medicine Wing', general: [45, 60], icu: [0, 0], iso: [0,0], ped: [0,0], mat: [0,0] },
  { id: 'd2', name: 'ICU Block A', general: [0,0], icu: [22, 24], iso: [0,0], ped: [0,0], mat: [0,0] },
  { id: 'd3', name: 'ICU Block B', general: [0,0], icu: [15, 20], iso: [0,0], ped: [0,0], mat: [0,0] },
  { id: 'd4', name: 'Isolation Ward', general: [0,0], icu: [0,0], iso: [8, 15], ped: [0,0], mat: [0,0] },
  { id: 'd5', name: 'Pediatric Ward', general: [0,0], icu: [0,0], iso: [0,0], ped: [25, 30], mat: [0,0] },
  { id: 'd6', name: 'Maternity & Gynecology', general: [0,0], icu: [0,0], iso: [0,0], ped: [0,0], mat: [18, 25] },
  { id: 'd7', name: 'Emergency & Trauma', general: [12, 15], icu: [4, 5], iso: [0,0], ped: [0,0], mat: [0,0] },
  { id: 'd8', name: 'Surgical Ward', general: [28, 40], icu: [0,0], iso: [0,0], ped: [0,0], mat: [0,0] }
];

const INITIAL_ALERTS = [
  { id: 1, type: 'OUTBREAK', title: 'Dengue cases are rising', desc: 'A sharp rise in cases from Ward 12. Prepare isolation beds.', source: 'City health office', wards: ['Sector-12'], time: '10 minutes ago', status: 'pending' },
  { id: 2, type: 'AI_PREDICTION', title: 'More typhoid likely', desc: 'The forecast shows more typhoid admissions this week.', source: 'Forecast', wards: ['Sector-04', 'Sector-05'], time: '2 hours ago', status: 'pending' }
];

const ICD10_LIST = [ "A90 Dengue", "A01.0 Typhoid", "J12.9 Pneumonia", "A09 Diarrhoea", "B54 Malaria", "A97 Dengue Haemorrhagic", "J18.9 Pneumonia unspecified", "A15 Tuberculosis", "B24 HIV", "J11 Influenza", "K29 Gastritis", "A06 Amoebiasis", "B05 Measles", "A36 Diphtheria", "A33 Neonatal Tetanus", "Z23 Vaccination encounter", "J00 Common Cold", "A77 Spotted fever", "B50 Falciparum Malaria", "A92 Other mosquito-borne fever" ];

const MEDICINES = [
  { id: 1, name: 'Paracetamol IV 100ml', cat: 'Antipyretic', stock: 120, unit: 'vials', thresh: 200, status: 'LOW' },
  { id: 2, name: 'Ceftriaxone 1g', cat: 'Antibiotic', stock: 450, unit: 'vials', thresh: 150, status: 'OK' },
  { id: 3, name: 'Oseltamivir 75mg', cat: 'Antiviral', stock: 15, unit: 'strips', thresh: 50, status: 'CRITICAL' },
  { id: 4, name: 'Dengue NS1 Antigen Kits', cat: 'Diagnostic', stock: 8, unit: 'kits', thresh: 20, status: 'CRITICAL' },
  { id: 5, name: 'Ringer Lactate 500ml', cat: 'IV Fluid', stock: 600, unit: 'bags', thresh: 300, status: 'OK' }
];

export default function HospitalApp() {
  const navigate = useNavigate();
  const [done, setDone] = useState({}); // demo-only button feedback
  const act = (key, text) => { setDone((p) => ({ ...p, [key]: true })); toast(text); };
  const [activeTab, setActiveTab] = useState('Overview');
  const [depts, setDepts] = useState(INITIAL_DEPARTMENTS);
  const [alerts, setAlerts] = useState(INITIAL_ALERTS);
  const [dismissSurgeBanner, setDismissSurgeBanner] = useState(false);
  const [showSurgePlan, setShowSurgePlan] = useState(false);
  
  const [meds] = useState(MEDICINES);
  
  // Handover state
  const [handoverShift, setHandoverShift] = useState('Morning, 6 am to 2 pm');
  const [handoverLoading, setHandoverLoading] = useState(false);
  const [handoverData, setHandoverData] = useState(null);

  // Case Feed
  const [cases, setCases] = useState([
    { id: 101, time: '10:45 AM', code: 'A90 Dengue', dept: 'Isolation Ward', type: 'Adult', visit: 'Admission', severity: 'Severe', source: 'sample' },
    { id: 102, time: '10:12 AM', code: 'J12.9 Pneumonia', dept: 'Pediatric Ward', type: 'Child', visit: 'Admission', severity: 'Moderate', source: 'sample' },
    { id: 103, time: '09:30 AM', code: 'A01.0 Typhoid', dept: 'General Medicine Wing', type: 'Senior', visit: 'OPD', severity: 'Mild', source: 'sample' }
  ]);
  const [showManualForm, setShowManualForm] = useState(false);
  const [manualForm, setManualForm] = useState({ code: '', dept: '', ptype: 'Adult', visit: 'Admission', sdate: '', severity: 'Mild', notes: '' });

  // Fluctuate Beds
  useEffect(() => {
    const bedInt = setInterval(() => {
      setDepts(prev => prev.map(d => {
        const next = { ...d };
        ['general', 'icu', 'iso', 'ped', 'mat'].forEach(k => {
          const [used, all] = d[k];
          if (all > 0) next[k] = [Math.max(0, Math.min(all, used + Math.floor(Math.random() * 3) - 1)), all];
        });
        return next;
      }));
    }, 30000);
    return () => clearInterval(bedInt);
  }, []);

  // Recalculate Totals
  const getTotals = () => {
    const t = { gen: [0,0], icu: [0,0], iso: [0,0], ped: [0,0] };
    depts.forEach(d => {
      t.gen[0]+=d.general[0]; t.gen[1]+=d.general[1];
      t.icu[0]+=d.icu[0]; t.icu[1]+=d.icu[1];
      t.iso[0]+=d.iso[0]; t.iso[1]+=d.iso[1];
      t.ped[0]+=d.ped[0]+d.mat[0]; t.ped[1]+=d.ped[1]+d.mat[1];
    });
    return t;
  };
  const totals = getTotals();

  const isICUCritical = (totals.icu[0] / totals.icu[1]) > 0.85;
  const hasOutbreak = alerts.some(a => a.type === 'OUTBREAK' && a.status === 'pending');
  const showBanner = (isICUCritical || hasOutbreak) && !dismissSurgeBanner;

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (!manualForm.code || !manualForm.dept) return;
    setCases([{ id: Date.now(), time: 'Just now', code: manualForm.code, dept: manualForm.dept, type: manualForm.ptype, visit: manualForm.visit, severity: manualForm.severity, source: 'manual' }, ...cases]);
    setShowManualForm(false);
    toast.success('Case added to this list');
  };

  const generateHandover = () => {
    setHandoverLoading(true); setHandoverData(null);
    setTimeout(() => {
      setHandoverLoading(false);
      setHandoverData({
        beds: `${totals.gen[0]+totals.icu[0]+totals.iso[0]+totals.ped[0]} occupied`,
        critical: isICUCritical ? 'ICU is over 85% full' : 'ICU is within limits',
        cases: cases.length,
        severe: cases.filter(c => c.severity === 'Severe').length,
        alerts: alerts.filter(a => a.status === 'pending').length
      });
    }, 900);
  };

  const pending = alerts.filter((a) => a.status === 'pending').length;
  const icuPct = Math.round((totals.icu[0] / totals.icu[1]) * 100);
  const kinds = [['General', totals.gen], ['ICU', totals.icu], ['Isolation', totals.iso], ['Children and maternity', totals.ped]];
  const F = (k) => ({ id: `hf-${k}`, value: manualForm[k], onChange: (e) => setManualForm({ ...manualForm, [k]: e.target.value }) });
  const bedBars = (ink) => <Bars $ink={ink}>{kinds.map(([t, [o, n]]) => <div key={t}><span>{t}<span>{o} of {n} in use</span></span><div className="t"><i className={o / n > 0.7 ? 'hot' : ''} style={{ transform: `scaleX(${o / n})` }} /></div></div>)}</Bars>;
  const cell = ([o, n]) => (n > 0 ? `${o} / ${n}` : <span aria-label="None">-</span>);

  return (
    <div>
      <Top>
        <div className="a"><Link to="/" aria-label="CUE home"><Logo height={24} /></Link><b>Solapur Civil Hospital</b><Link className="r" to="/dashboard" onClick={(e) => { e.preventDefault(); navigate('/dashboard'); }}>City portal</Link></div>
        <nav aria-label="Hospital">{TABS.map(([k, t]) => <button key={k} type="button" aria-pressed={activeTab === k} onClick={() => setActiveTab(k)}>{t}{k === 'Alerts' && pending > 0 && <i aria-label={`${pending} new`}>{pending}</i>}</button>)}</nav>
      </Top>

      {activeTab === 'Overview' && (
        <>
          {showBanner && <Banner role="status"><p>{hasOutbreak ? 'Dengue is rising in Ward 12.' : ''} ICU is {icuPct}% full. Get the surge plan ready.</p><div><Button $v="ink" onClick={() => setShowSurgePlan(true)}>Open the plan</Button><Button $v="line" onClick={() => setDismissSurgeBanner(true)}>Dismiss</Button></div></Banner>}
          <Hero><div><h1>ICU beds in use</h1><div className="n"><NumberTicker value={icuPct} duration={900} /><small>%</small></div><div style={{ marginTop: 28 }}><IllustrativeTag ink>Illustrative hospital data</IllustrativeTag></div></div>{bedBars(true)}</Hero>
          <Section><Split><div><h2>What may come next</h2><p style={{ color: C.grey }}>Signals from nearby wards that could bring patients here.</p></div>
            <Rows>{INC_SURGE.map((s) => <li key={s.disease} style={{ display: 'flex', flexWrap: 'wrap', gap: '12px 24px', justifyContent: 'space-between', alignItems: 'center' }}><div><h3>{s.disease}, {s.trend.toLowerCase()}</h3><p>{s.source}</p><div style={{ marginTop: 10 }}><RiskBadge level={s.level}>{s.strength}</RiskBadge></div></div><Button $v="line" disabled={done[s.disease]} onClick={() => act(s.disease, `Demo only. No order was placed for ${s.disease.toLowerCase()} stock.`)}>{done[s.disease] ? 'Marked' : 'Stock up'}</Button></li>)}</Rows></Split></Section>
          <Section><h2>Admissions today</h2><Lead>Each bar is one hour. The peak hour is orange.</Lead><Columns role="img" aria-label="Admissions by hour, peaking at 25">{HOURS.map((v, i) => <div key={i}><i className={v === 25 ? 'now' : ''} style={{ height: `${(v / 25) * 100}%`, animationDelay: `${i * 22}ms` }} /></div>)}</Columns></Section>
        </>
      )}

      {activeTab === 'Beds' && (
        <>
          <Section><h1 style={{ fontSize: 'clamp(40px, 7vw, 96px)', fontWeight: 900, letterSpacing: '-0.06em', lineHeight: 0.92, margin: '0 0 36px' }}>Beds</h1>{bedBars(false)}<div style={{ marginTop: 24 }}><IllustrativeTag>Illustrative, changes every 30 seconds</IllustrativeTag></div></Section>
          <Section><h2 style={{ marginBottom: 20 }}>By department</h2>
            <TableWrap tabIndex={0} role="region" aria-label="Beds by department"><table><thead><tr>{['Department', 'General', 'ICU', 'Isolation', 'Children, maternity', 'In use', 'Status'].map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead><tbody>
              {depts.map((d) => { const all = [d.general, d.icu, d.iso, d.ped, d.mat]; const o = all.reduce((n, x) => n + x[0], 0); const t = all.reduce((n, x) => n + x[1], 0); const p = t ? o / t : 0; const [lv, w] = load(p); return <tr key={d.id}><td><b>{d.name}</b></td><td>{cell(d.general)}</td><td>{cell(d.icu)}</td><td>{cell(d.iso)}</td><td>{cell([d.ped[0] + d.mat[0], d.ped[1] + d.mat[1]])}</td><td><b>{Math.round(p * 100)}%</b></td><td><RiskBadge level={lv}>{w}</RiskBadge></td></tr>; })}
            </tbody></table></TableWrap></Section>
          <Section><Split><h2>Waiting for a transfer</h2><Rows><li style={{ display: 'flex', flexWrap: 'wrap', gap: '12px 24px', justifyContent: 'space-between', alignItems: 'center' }}><div><h3>Patient aged 60 to 70, needs ICU</h3><p>Coming from the District Hospital.</p></div>{done.transfer ? <b>{done.transfer === true ? 'Answered' : ''}</b> : <div style={{ display: 'flex', gap: 10 }}><Button onClick={() => act('transfer', 'Accepted in this demo. No hospital was told.')}>Accept</Button><Button $v="line" onClick={() => act('transfer', 'Declined in this demo. No hospital was told.')}>Decline</Button></div>}</li></Rows></Split></Section>
        </>
      )}

      {activeTab === 'Disease' && (
        <>
          <Section>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, justifyContent: 'space-between', alignItems: 'end' }}><div><h1 style={{ fontSize: 'clamp(40px, 7vw, 96px)', fontWeight: 900, letterSpacing: '-0.06em', lineHeight: 0.92, margin: 0 }}>Cases</h1><Lead>Cases you add stay in this list until you leave the page.</Lead></div><Button onClick={() => setShowManualForm(!showManualForm)} aria-expanded={showManualForm}><FiPlus aria-hidden="true" /> Add a case</Button></div>
            {showManualForm && (
              <Panel onSubmit={handleManualSubmit}>
                <div className="g">
                  <Field><label htmlFor="hf-code">Diagnosis (required)</label><Select required {...F('code')}><option value="">Choose</option>{ICD10_LIST.map((c) => <option key={c}>{c}</option>)}</Select></Field>
                  <Field><label htmlFor="hf-dept">Department (required)</label><Select required {...F('dept')}><option value="">Choose</option>{INITIAL_DEPARTMENTS.map((d) => <option key={d.id}>{d.name}</option>)}</Select></Field>
                  <Field><label htmlFor="hf-sdate">Symptoms began</label><Input type="date" {...F('sdate')} /></Field>
                  <Field><label htmlFor="hf-ptype">Patient</label><Select {...F('ptype')}>{['Infant', 'Child', 'Adult', 'Senior'].map((o) => <option key={o}>{o}</option>)}</Select></Field>
                  <Field><label htmlFor="hf-visit">Visit</label><Select {...F('visit')}>{['Admission', 'OPD', 'Emergency'].map((o) => <option key={o}>{o}</option>)}</Select></Field>
                  <Field><label htmlFor="hf-severity">Severity</label><Select {...F('severity')}>{['Mild', 'Moderate', 'Severe'].map((o) => <option key={o}>{o}</option>)}</Select></Field>
                </div>
                <Button type="submit" style={{ marginTop: 22, minHeight: 52 }}>Save the case</Button>
              </Panel>
            )}
            <TableWrap style={{ marginTop: 28 }} tabIndex={0} role="region" aria-label="Cases"><table><thead><tr>{['Time', 'Diagnosis', 'Department', 'Patient', 'Visit', 'Severity', 'Source', 'Tell the city'].map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead><tbody>
              {cases.map((c) => <tr key={c.id}><td>{c.time}</td><td><b>{c.code}</b></td><td>{c.dept}</td><td>{c.type}</td><td>{c.visit}</td><td><RiskBadge level={SEV[c.severity]}>{c.severity}</RiskBadge></td><td>{c.source === 'manual' ? 'You' : 'Sample'}</td><td><IconButton aria-label={`Flag ${c.code} for the city`} aria-pressed={!!done[c.id]} onClick={() => act(c.id, 'Flagged in this demo. The city was not told.')} style={done[c.id] ? { background: C.orange } : undefined}>{done[c.id] ? <FiCheck size={20} /> : <FiFlag size={20} />}</IconButton></td></tr>)}
            </tbody></table></TableWrap>
          </Section>
          <Section><h2>This week</h2><div style={{ marginTop: 12 }}><IllustrativeTag>Illustrative counts</IllustrativeTag></div><Columns style={{ height: 240, gap: 20 }}>{WEEK.map(([t, v]) => <div key={t}><span style={{ fontSize: 'clamp(28px, 4vw, 54px)', fontWeight: 900, letterSpacing: '-0.06em', lineHeight: 1 }}>{v}</span><span style={{ margin: '2px 0 8px', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t}</span><i className={v === 65 ? 'now' : ''} style={{ height: `${v * 0.95}%` }} /></div>)}</Columns></Section>
        </>
      )}

      {activeTab === 'Stock' && (
        <Section><h1 style={{ fontSize: 'clamp(40px, 7vw, 96px)', fontWeight: 900, letterSpacing: '-0.06em', lineHeight: 0.92, margin: 0 }}>Medicine</h1><div style={{ margin: '18px 0 28px' }}><IllustrativeTag>Illustrative stock</IllustrativeTag></div>
          <Rows>{[...meds].sort((a, b) => a.stock / a.thresh - b.stock / b.thresh).map((m) => <li key={m.id} style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', gap: '12px 24px', alignItems: 'center' }}><div><h3>{m.name}</h3><p>{m.stock} {m.unit} left. Reorder at {m.thresh}.</p><div style={{ marginTop: 10 }}><RiskBadge level={STOCK[m.status][0]}>{STOCK[m.status][1]}</RiskBadge></div></div>{m.status !== 'OK' && <Button $v={m.status === 'CRITICAL' ? 'primary' : 'line'} disabled={done[`m${m.id}`]} onClick={() => act(`m${m.id}`, 'Demo only. No order was placed.')}>{done[`m${m.id}`] ? 'Marked' : 'Order more'}</Button>}</li>)}</Rows></Section>
      )}

      {activeTab === 'Handover' && (
        <Section style={{ maxWidth: 900 }}><h1 style={{ fontSize: 'clamp(40px, 7vw, 96px)', fontWeight: 900, letterSpacing: '-0.06em', lineHeight: 0.92, margin: '0 0 30px' }}>Hand over the shift</h1>
          <Choices $min="230px" role="group" aria-label="Shift">{['Morning, 6 am to 2 pm', 'Afternoon, 2 pm to 10 pm', 'Night, 10 pm to 6 am'].map((s) => <Choice key={s} type="button" aria-pressed={handoverShift === s} onClick={() => setHandoverShift(s)}>{s}</Choice>)}</Choices>
          <Button style={{ marginTop: 18, minHeight: 56, fontSize: 17 }} onClick={generateHandover} disabled={handoverLoading}>Write the summary</Button>
          <div aria-live="polite" style={{ marginTop: 36 }}>
            {handoverLoading && <div role="status" aria-label="Writing the summary">{[70, 90, 50].map((w) => <div key={w} style={{ marginBottom: 14 }}><Skeleton $h={26} $w={`${w}%`} /></div>)}</div>}
            {handoverData && !handoverLoading && (
              <>
                <Rows><li><h3>{handoverData.beds.replace('occupied', 'beds in use')}</h3><p>{handoverData.critical}</p></li><li><h3>{handoverData.cases} cases this shift</h3><p>{handoverData.severe} severe</p></li><li><h3>{handoverData.alerts} city alerts not yet seen</h3><p>Check the City alerts tab.</p></li></Rows>
                <Field><label htmlFor="ho">Note for the next shift</label><Area id="ho" /></Field>
                <Button $v="ink" style={{ marginTop: 16 }} disabled={done.handover} onClick={() => act('handover', 'Marked as done in this demo. Nothing was saved.')}>{done.handover ? 'Done' : 'Finish handover'}</Button>
              </>
            )}
          </div>
        </Section>
      )}

      {activeTab === 'Alerts' && (
        <Section><h1 style={{ fontSize: 'clamp(40px, 7vw, 96px)', fontWeight: 900, letterSpacing: '-0.06em', lineHeight: 0.92, margin: 0 }}>City alerts</h1><div style={{ margin: '18px 0 28px' }}><IllustrativeTag>Illustrative alerts</IllustrativeTag></div>
          <Rows>{alerts.map((a) => <li key={a.id} style={{ display: 'flex', flexWrap: 'wrap', gap: '14px 32px', justifyContent: 'space-between', alignItems: 'center', opacity: 1 }}><div><h3 style={{ fontSize: 26, letterSpacing: '-0.04em' }}>{a.title}</h3><p style={{ color: C.ink, maxWidth: '56ch' }}>{a.desc}</p><p>{a.source}, {a.wards.map(wardNo).join(' and ')}. {a.time}.</p></div>{a.status === 'pending' ? <Button onClick={() => setAlerts(alerts.map((x) => (x.id === a.id ? { ...x, status: 'acknowledged' } : x)))}>Mark as seen</Button> : <b style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}><FiCheck aria-hidden="true" /> Seen</b>}</li>)}</Rows></Section>
      )}

      <Dialog open={showSurgePlan} onClose={() => setShowSurgePlan(false)} title="Surge plan" width={560}>
        <div style={{ padding: '20px 24px 26px' }}><Choices $min="100%">{['Turn the isolation wing into extra ICU beds', 'Pause planned surgery', 'Call in chest specialists', 'Ask the city for dengue test kits'].map((t) => <Choice as="label" key={t}><input type="checkbox" />{t}</Choice>)}</Choices><Button $block style={{ marginTop: 20, minHeight: 54 }} onClick={() => { setShowSurgePlan(false); setDismissSurgeBanner(true); }}>Start the plan <FiArrowRight aria-hidden="true" /></Button></div>
      </Dialog>
    </div>
  );
}
