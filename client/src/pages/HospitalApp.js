import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import toast from 'react-hot-toast';
import { FiCheck, FiFlag, FiPlus } from 'react-icons/fi';
import { TbAlertTriangle, TbAmbulance, TbBabyCarriage, TbBed, TbBell, TbClipboardList, TbDroplet, TbFlask, TbHeartbeat, TbLayoutDashboard, TbPill, TbReportMedical, TbShieldHalf } from 'react-icons/tb';
import { RISK } from '../cue/tokens';
import { T } from '../cue/theme';
import PortalBar, { Pill, PillNav } from '../cue/PortalBar';
import { diseaseIcon } from '../cue/glass/icons';
import { Ring, StockBar } from '../cue/glass/gauges';
import { Choice, Choices, Field, Input, Select, TextArea } from '../cue/Form';
import { Lead, PageHead, Panel, Rows, Section, TableWrap } from '../cue/Page';
import { Button, Dialog, IconButton, IllustrativeTag, RiskBadge, Skeleton } from '../cue/ui';
import { isPresent } from '../cue/present';
import { wardNo } from '../cue/map/wardModel';

const Shell = styled.div`max-width: 1176px; margin: 0 auto; @media (max-width: 940px) { padding-bottom: 96px; }`;
const Row = styled.li`display: flex; flex-wrap: wrap; gap: 14px 22px; align-items: center; > .i { width: 46px; height: 46px; border-radius: 14px; display: grid; place-items: center; flex: none; background: ${T.actionSoft}; color: ${T.action}; } > .i.hot { background: ${T.warn}; color: ${T.ink}; } > .m { flex: 1 1 240px; min-width: 0; } .t { display: flex; flex-wrap: wrap; gap: 4px 12px; align-items: center; }`;
const Banner = styled.div`margin: 16px 28px 0; background: ${T.warn}; box-shadow: inset 0 0 0 1px ${T.warnLine}, var(--t-lift); border-radius: 20px; padding: 15px 18px; display: flex; flex-wrap: wrap; gap: 12px 18px; align-items: center; animation: cueRise 460ms cubic-bezier(.2,.8,.2,1) backwards; > svg { flex: none; } p { flex: 1 1 300px; font-size: 15px; font-weight: 500; line-height: 1.45; } > div { display: flex; flex-wrap: wrap; gap: 9px; } @media (max-width: 640px) { margin: 14px 16px 0; }`;
const Rings = styled.div`display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; > div { background: ${T.surface}; border-radius: 24px; box-shadow: var(--t-lift); padding: 20px 12px 18px; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 4px; min-width: 0; } h3 { font-size: 15px; font-weight: 600; line-height: 1.3; margin: 12px 0 0; } .u { font-size: 14px; color: ${T.grey}; margin-bottom: 7px; } b { font-size: 27px; font-weight: 700; letter-spacing: -.035em; } @media (max-width: 1000px) { grid-template-columns: repeat(2, minmax(0, 1fr)); }`;
const Columns = styled.div`display: flex; align-items: flex-end; gap: ${(p) => p.$gap || 5}px; height: ${(p) => p.$h || 170}px; > div { flex: 1; min-width: 0; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; font-size: 14px; text-align: center; } b { font-size: 17px; font-weight: 650; } i { display: block; border-radius: 7px 7px 3px 3px; background: ${T.action}; opacity: .42; transform-origin: bottom; } i.now { opacity: 1; } i { animation: cueGrow 620ms cubic-bezier(.2,1.15,.3,1) backwards; } @media (prefers-reduced-motion: reduce) { i { animation: none; } }`;
const CaseForm = styled.form`background: ${T.surface}; border-radius: 24px; box-shadow: var(--t-lift-up); padding: 22px; margin: 18px 0 22px; animation: cueSheetIn 380ms cubic-bezier(.2,.9,.25,1) both; .g { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; } .g > div { margin-top: 0; } @media (max-width: 800px) { .g { grid-template-columns: minmax(0, 1fr); } }`;
const Tri = styled.div`display: grid; grid-template-columns: repeat(auto-fit, minmax(min(210px, 100%), 1fr)); gap: 12px; > div { background: ${T.surface}; border-radius: 22px; box-shadow: var(--t-lift); padding: 20px; animation: cueRise 420ms cubic-bezier(.2,.8,.2,1) backwards; } > div:nth-child(2) { animation-delay: 60ms; } > div:nth-child(3) { animation-delay: 120ms; } svg { color: ${T.action}; } b { display: block; font-size: 34px; font-weight: 700; letter-spacing: -.035em; line-height: 1.1; margin: 10px 0 3px; } h3 { font-size: 15px; font-weight: 600; margin: 0; } p { font-size: 14px; color: ${T.grey}; margin-top: 3px; }`;

// Load bands: over 85% is severe, over 70% is high.
const load = (p) => (p > 0.85 ? ['CRITICAL', 'Nearly full'] : p > 0.7 ? ['HIGH', 'Busy'] : ['LOW', 'Available']);
const STOCK = { OK: ['LOW', 'Sufficient'], LOW: ['HIGH', 'Low'], CRITICAL: ['CRITICAL', 'Very low'] };
const SEV = { Mild: 'LOW', Moderate: 'MODERATE', Severe: 'CRITICAL' };
const INC_SURGE = [
  { disease: 'Dengue', code: 'A90', level: 'CRITICAL', strength: 'Strong signal', source: '4 hospital cases, 9 symptom reports and high surface heat', trend: 'Rising' },
  { disease: 'Typhoid', code: 'A01.0', level: 'MODERATE', strength: 'Moderate signal', source: '3 hospital cases and 2 resident reports', trend: 'Steady' },
  { disease: 'Respiratory', code: 'J12.9', level: 'LOW', strength: 'Weak signal', source: '5 resident reports and a change in weather', trend: 'Rising' },
];
const HOURS = [2, 4, 3, 6, 8, 12, 15, 10, 8, 14, 18, 22, 25, 20, 15, 10, 12];
const WEEK = [['Dengue', 45], ['Typhoid', 20], ['Respiratory', 65], ['Other', 30]];
const TABS = [['Overview', 'Overview', TbLayoutDashboard], ['Beds', 'Beds', TbBed], ['Disease', 'Cases', TbReportMedical], ['Stock', 'Medicine stock', TbPill], ['Handover', 'Handover', TbClipboardList], ['Alerts', 'City alerts', TbBell]];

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
  const [done, setDone] = useState({}); // demo-only button feedback
  const act = (key, text) => { setDone((p) => ({ ...p, [key]: true })); if (!isPresent()) toast(text); };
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
    toast.success('Case added to this register');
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
  const kinds = [['General', totals.gen, TbBed], ['ICU', totals.icu, TbHeartbeat], ['Isolation', totals.iso, TbShieldHalf], ['Children and maternity', totals.ped, TbBabyCarriage]];
  const F = (k) => ({ id: `hf-${k}`, value: manualForm[k], onChange: (e) => setManualForm({ ...manualForm, [k]: e.target.value }) });
  const rings = <Rings>{kinds.map(([t, [o, n], I]) => { const [lv, w] = load(o / n); return <div key={t}><Ring value={o / n} color={RISK[lv].color}><div><I size={20} aria-hidden="true" /><br /><b>{Math.round((o / n) * 100)}%</b></div></Ring><h3>{t}</h3><span className="u">{o} of {n} in use</span><RiskBadge level={lv}>{w}</RiskBadge></div>; })}</Rings>;
  const cell = ([o, n]) => (n > 0 ? `${o} / ${n}` : <span aria-label="None">-</span>);

  return (
    <Shell>
      <PortalBar title="Solapur Civil Hospital" right={<Link to="/overview">City overview</Link>}>
        <PillNav className="tabs" aria-label="Hospital">{TABS.map(([k, t, I]) => <button key={k} type="button" className={activeTab === k ? 'on' : ''} aria-pressed={activeTab === k} onClick={() => { setActiveTab(k); window.scrollTo(0, 0); }}>{activeTab === k && <Pill id="hospital-tab" />}<I size={21} aria-hidden="true" /><span>{t}{k === 'Alerts' && pending > 0 && <span aria-label={`${pending} new`}> ({pending})</span>}</span></button>)}</PillNav>
      </PortalBar>

      {activeTab === 'Overview' && (
        <>
          {showBanner && <Banner role="status"><TbAlertTriangle size={26} aria-hidden="true" /><p>{hasOutbreak ? 'Dengue is rising in Ward 12.' : ''} ICU is {icuPct}% full. Review the surge checklist.</p><div><Button $v="ink" onClick={() => setShowSurgePlan(true)}>Open surge checklist</Button><Button $v="line" onClick={() => setDismissSurgeBanner(true)}>Dismiss</Button></div></Banner>}
          <PageHead><h1>Hospital overview</h1><p>Bed occupancy, likely demand and admissions for Solapur Civil Hospital.</p><div className="tags"><IllustrativeTag>Illustrative hospital data</IllustrativeTag></div></PageHead>
          <Section><h2 style={{ marginBottom: 14 }}>Bed occupancy</h2>{rings}</Section>
          <Section><h2>Expected demand</h2><Lead style={{ marginBottom: 14 }}>Diseases that may increase admissions from nearby wards.</Lead>
            <Rows>{INC_SURGE.map((s) => <Row key={s.disease}><span className="i">{React.createElement(diseaseIcon(s.disease), { size: 25, 'aria-hidden': true })}</span><div className="m"><div className="t"><h3>{s.disease}, {s.trend.toLowerCase()}</h3><RiskBadge level={s.level}>{s.strength}</RiskBadge></div><p>{s.source}</p></div><Button $v="line" disabled={done[s.disease]} onClick={() => act(s.disease, `Demo only. No order was placed for ${s.disease.toLowerCase()} stock.`)}>{done[s.disease] ? 'Request noted' : 'Request stock'}</Button></Row>)}</Rows></Section>
          <Section><Panel><header><h2>Admissions today</h2></header><div className="in"><Lead style={{ margin: '0 0 18px' }}>Admissions per hour. The peak hour, 25 admissions, is darker.</Lead><Columns role="img" aria-label="Admissions by hour, peaking at 25">{HOURS.map((v, i) => <div key={i}><i className={v === 25 ? 'now' : ''} style={{ height: `${(v / 25) * 100}%`, animationDelay: `${i * 22}ms` }} /></div>)}</Columns></div></Panel></Section>
        </>
      )}

      {activeTab === 'Beds' && (
        <>
          <PageHead><h1>Bed occupancy</h1><div className="tags"><IllustrativeTag>Illustrative, changes every 30 seconds</IllustrativeTag></div></PageHead>
          <Section>{rings}</Section>
          <Section><h2 style={{ marginBottom: 14 }}>By department</h2>
            <TableWrap tabIndex={0} role="region" aria-label="Beds by department"><table><thead><tr>{['Department', 'General', 'ICU', 'Isolation', 'Children, maternity', 'In use', 'Status'].map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead><tbody>
              {depts.map((d) => { const all = [d.general, d.icu, d.iso, d.ped, d.mat]; const o = all.reduce((n, x) => n + x[0], 0); const t = all.reduce((n, x) => n + x[1], 0); const p = t ? o / t : 0; const [lv, w] = load(p); return <tr key={d.id}><td><b>{d.name}</b></td><td>{cell(d.general)}</td><td>{cell(d.icu)}</td><td>{cell(d.iso)}</td><td>{cell([d.ped[0] + d.mat[0], d.ped[1] + d.mat[1]])}</td><td><b>{Math.round(p * 100)}%</b></td><td><RiskBadge level={lv}>{w}</RiskBadge></td></tr>; })}
            </tbody></table></TableWrap></Section>
          <Section><h2 style={{ marginBottom: 14 }}>Transfer requests</h2><Rows><Row><span className="i"><TbAmbulance size={25} aria-hidden="true" /></span><div className="m"><h3>Patient aged 60 to 70, needs ICU</h3><p>Coming from the District Hospital.</p></div>{done.transfer ? <b>{done.transfer === true ? 'Answered' : ''}</b> : <div style={{ display: 'flex', gap: 10 }}><Button onClick={() => act('transfer', 'Accepted in this demo. No hospital was told.')}>Accept transfer</Button><Button $v="line" onClick={() => act('transfer', 'Declined in this demo. No hospital was told.')}>Decline transfer</Button></div>}</Row></Rows></Section>
        </>
      )}

      {activeTab === 'Disease' && (
        <>
          <PageHead className="row"><div><h1>Case register</h1><p>Cases you add stay in this list until you leave the page.</p></div><div className="act"><Button onClick={() => setShowManualForm(!showManualForm)} aria-expanded={showManualForm}><FiPlus aria-hidden="true" /> Record a case</Button></div></PageHead>
          <Section>
            {showManualForm && (
              <CaseForm onSubmit={handleManualSubmit}>
                <div className="g">
                  <Field><label htmlFor="hf-code">Diagnosis (required)</label><Select required {...F('code')}><option value="">Choose</option>{ICD10_LIST.map((c) => <option key={c}>{c}</option>)}</Select></Field>
                  <Field><label htmlFor="hf-dept">Department (required)</label><Select required {...F('dept')}><option value="">Choose</option>{INITIAL_DEPARTMENTS.map((d) => <option key={d.id}>{d.name}</option>)}</Select></Field>
                  <Field><label htmlFor="hf-sdate">Symptoms began</label><Input type="date" {...F('sdate')} /></Field>
                  <Field><label htmlFor="hf-ptype">Patient</label><Select {...F('ptype')}>{['Infant', 'Child', 'Adult', 'Senior'].map((o) => <option key={o}>{o}</option>)}</Select></Field>
                  <Field><label htmlFor="hf-visit">Visit</label><Select {...F('visit')}>{['Admission', 'OPD', 'Emergency'].map((o) => <option key={o}>{o}</option>)}</Select></Field>
                  <Field><label htmlFor="hf-severity">Severity</label><Select {...F('severity')}>{['Mild', 'Moderate', 'Severe'].map((o) => <option key={o}>{o}</option>)}</Select></Field>
                </div>
                <Button type="submit" style={{ marginTop: 22, minHeight: 44 }}>Add case to register</Button>
              </CaseForm>
            )}
            <TableWrap tabIndex={0} role="region" aria-label="Cases"><table><thead><tr>{['Time', 'Diagnosis', 'Department', 'Patient', 'Visit', 'Severity', 'Source', 'Notify city'].map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead><tbody>
              {cases.map((c) => <tr key={c.id}><td>{c.time}</td><td><b>{c.code}</b></td><td>{c.dept}</td><td>{c.type}</td><td>{c.visit}</td><td><RiskBadge level={SEV[c.severity]}>{c.severity}</RiskBadge></td><td>{c.source === 'manual' ? 'You' : <span data-fine>Sample</span>}</td><td><IconButton aria-label={`Flag ${c.code} for the city`} aria-pressed={!!done[c.id]} onClick={() => act(c.id, 'Flagged in this demo. The city was not told.')} style={done[c.id] ? { background: T.action } : undefined}>{done[c.id] ? <FiCheck size={20} /> : <FiFlag size={20} />}</IconButton></td></tr>)}
            </tbody></table></TableWrap>
          </Section>
          <Section><Panel><header><h2>This week</h2><IllustrativeTag>Illustrative counts</IllustrativeTag></header><div className="in"><Columns $h={240} $gap={18}>{WEEK.map(([t, v]) => <div key={t}><b>{v}</b><span style={{ margin: '2px 0 8px', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t}</span><i className={v === 65 ? 'now' : ''} style={{ height: `${v}%` }} /></div>)}</Columns></div></Panel></Section>
        </>
      )}

      {activeTab === 'Stock' && (
        <><PageHead><h1>Medicine stock</h1><p>The mark on each bar is the reorder level.</p><div className="tags"><IllustrativeTag>Illustrative stock</IllustrativeTag></div></PageHead>
          <Section><Rows>{[...meds].sort((a, b) => a.stock / a.thresh - b.stock / b.thresh).map((m) => <Row key={m.id}><span className={m.status === 'OK' ? 'i' : 'i hot'}>{React.createElement({ Diagnostic: TbFlask, 'IV Fluid': TbDroplet }[m.cat] || TbPill, { size: 25, 'aria-hidden': true })}</span><div className="m"><div className="t"><h3>{m.name}</h3><RiskBadge level={STOCK[m.status][0]}>{STOCK[m.status][1]}</RiskBadge></div><StockBar value={m.stock} limit={m.thresh} color={RISK[STOCK[m.status][0]].color} /><p>{m.stock} {m.unit} left. Reorder at {m.thresh}.</p></div>{m.status !== 'OK' && <Button $v={m.status === 'CRITICAL' ? 'primary' : 'line'} disabled={done[`m${m.id}`]} onClick={() => act(`m${m.id}`, 'Demo only. No order was placed.')}>{done[`m${m.id}`] ? 'Request noted' : 'Request restock'}</Button>}</Row>)}</Rows></Section></>
      )}

      {activeTab === 'Handover' && (
        <><PageHead><h1>Shift handover</h1></PageHead><Section>
          <Choices $min="230px" role="group" aria-label="Shift">{['Morning, 6 am to 2 pm', 'Afternoon, 2 pm to 10 pm', 'Night, 10 pm to 6 am'].map((s) => <Choice key={s} type="button" aria-pressed={handoverShift === s} onClick={() => setHandoverShift(s)}>{s}</Choice>)}</Choices>
          <Button style={{ marginTop: 18, minHeight: 44, fontSize: 15 }} onClick={generateHandover} disabled={handoverLoading}>Prepare handover summary</Button>
          <div aria-live="polite" style={{ marginTop: 36 }}>
            {handoverLoading && <div role="status" aria-label="Writing the summary">{[70, 90, 50].map((w) => <div key={w} style={{ marginBottom: 14 }}><Skeleton $h={26} $w={`${w}%`} /></div>)}</div>}
            {handoverData && !handoverLoading && (
              <>
                <Tri><div><TbBed size={26} aria-hidden="true" /><b>{parseInt(handoverData.beds, 10)}</b><h3>beds in use</h3><p>{handoverData.critical}</p></div><div><TbReportMedical size={26} aria-hidden="true" /><b>{handoverData.cases}</b><h3>cases this shift</h3><p>{handoverData.severe} severe</p></div><div><TbBell size={26} aria-hidden="true" /><b>{handoverData.alerts}</b><h3>city alerts not yet seen</h3><p>Check the City alerts tab.</p></div></Tri>
                <Field style={{ marginTop: 22 }}><label htmlFor="ho">Note for the next shift</label><TextArea id="ho" /></Field>
                <Button $v="ink" style={{ marginTop: 16 }} disabled={done.handover} onClick={() => act('handover', 'Marked as done in this demo. Nothing was saved.')}>{done.handover ? 'Done' : 'Complete handover'}</Button>
              </>
            )}
          </div>
        </Section></>
      )}

      {activeTab === 'Alerts' && (
        <><PageHead><h1>City alerts</h1><div className="tags"><IllustrativeTag>Illustrative alerts</IllustrativeTag></div></PageHead>
          <Section><Rows>{alerts.map((a) => <Row key={a.id}><span className={a.status === 'pending' ? 'i hot' : 'i'}>{React.createElement(diseaseIcon(a.title.includes('Dengue') ? 'Dengue' : 'Typhoid'), { size: 25, 'aria-hidden': true })}</span><div className="m"><h3>{a.title}</h3><p style={{ color: T.ink, maxWidth: '56ch' }}>{a.desc}</p><p>{a.source}, {a.wards.map(wardNo).join(' and ')}. {a.time}.</p></div>{a.status === 'pending' ? <Button onClick={() => setAlerts(alerts.map((x) => (x.id === a.id ? { ...x, status: 'acknowledged' } : x)))}>Acknowledge alert</Button> : <b style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}><FiCheck aria-hidden="true" /> Seen</b>}</Row>)}</Rows></Section></>
      )}

      <Dialog open={showSurgePlan} onClose={() => setShowSurgePlan(false)} title="Surge checklist" width={560}>
        <div style={{ padding: '20px 24px 26px' }}><Choices $min="100%">{['Turn the isolation wing into extra ICU beds', 'Pause planned surgery', 'Call in chest specialists', 'Ask the city for dengue test kits'].map((t) => <Choice as="label" key={t}><input type="checkbox" />{t}</Choice>)}</Choices><Button $block style={{ marginTop: 20, minHeight: 44 }} onClick={() => { setShowSurgePlan(false); setDismissSurgeBanner(true); }}>Close checklist</Button></div>
      </Dialog>
    </Shell>
  );
}
