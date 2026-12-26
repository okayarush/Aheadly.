import React, { useEffect, useMemo, useState } from 'react';
import styled from 'styled-components';
import { useLocation } from 'react-router-dom';
import { MotionConfig, motion } from 'framer-motion';
import { FiArrowRight, FiCheck, FiMinus, FiX } from 'react-icons/fi';
import { TbBuildingBank, TbGauge, TbReceipt, TbTool, TbTruck, TbUserCheck, TbUsers } from 'react-icons/tb';
import { plannerQueue, getSectorDataByName, calculateImpact } from '../services/plannerState';
import { RISK, bandForScore } from '../cue/tokens';
import { T } from '../cue/theme';
import { RiskScale, SPRING } from '../cue/glass';
import { LAYER_ICON, actionIcon, diseaseIcon } from '../cue/glass/icons';
import WardShape from '../cue/WardShape';
import { Lead, PageHead, Panel, Section } from '../cue/Page';
import { Button, IconButton, IllustrativeTag, RiskBadge } from '../cue/ui';
import Metric, { MetricGrid } from '../cue/Metric';
import { trendWord } from '../cue/metrics';
import { NOT_SET, recommendationsFor } from '../cue/recommend';
import useWardData from '../cue/useWardData';
import { WARDS, wardById, wardName, wardNo } from '../cue/map/wardModel';

const Grid = styled.div`display: grid; grid-template-columns: minmax(0, 1fr) 366px; gap: 14px; align-items: start; @media (max-width: 1240px) { grid-template-columns: minmax(0, 1fr); } @media print { && { display: grid; grid-template-columns: minmax(0, 1fr); } > section { order: -1; position: static; } article { break-inside: avoid; margin-top: 6px; } .sel li { transform: none !important; opacity: 1 !important; } }`;
const Pick = styled.div`display: flex; flex-wrap: wrap; gap: 10px 14px; align-items: end; label { font-size: 13px; font-weight: 600; display: block; margin-bottom: 6px; } && select { min-height: 44px; padding: 0 14px; font-size: 15px; width: 340px; max-width: 100%; border-radius: 13px; border-color: var(--t-field); }`;
const Chips = styled.div`display: flex; flex-wrap: wrap; gap: 8px; > span { display: inline-flex; align-items: center; border-radius: 13px; background: ${T.surface}; box-shadow: var(--t-lift); overflow: hidden; transition: background 180ms; } > span.on { background: ${T.btn}; } > span.on button { color: #fff; } > span.on button:hover { background: rgba(255,255,255,.16); } span > button:first-child { background: none; min-height: 44px; padding: 0 4px 0 14px; font-size: 14px; color: ${T.ink}; } button:focus-visible { outline-offset: -3px; }`;
const Start = styled.div`display: grid; grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr)); gap: 12px; margin-top: 16px;`;
const Go = styled.button`&& { display: block; width: 100%; padding: 22px; text-align: center; background: ${T.surface}; color: ${T.ink}; border-radius: 24px; box-shadow: var(--t-lift); font: 400 14px/1.45 ${T.font}; transition: transform 280ms cubic-bezier(.2,.8,.2,1), box-shadow 220ms; } &&:hover { transform: translateY(-3px); box-shadow: var(--t-lift-up); } &&:active { transform: scale(.985); } .s { transition: transform 420ms cubic-bezier(.2,.8,.2,1); margin: 0 auto 12px; width: fit-content; } &&:hover .s { transform: scale(1.06); } b { display: block; font-size: 19px; font-weight: 650; letter-spacing: -.015em; } .m { color: ${T.grey}; } .g { display: inline-flex; align-items: center; gap: 6px; margin-top: 12px; color: ${T.action}; font-weight: 600; }`;
const Rec = styled(Panel)`transition: box-shadow 220ms; & + & { margin-top: 12px; } &.on { box-shadow: 0 0 0 2px ${T.action}, var(--t-lift); } @media print { &.on { box-shadow: none; border: 1px solid #0B62CC; } } > header { align-items: flex-start; padding-top: 20px; } .ic { width: 46px; height: 46px; flex: none; border-radius: 14px; display: grid; place-items: center; background: ${T.actionSoft}; color: ${T.action}; transition: background 220ms, color 220ms; } &.on .ic { background: ${T.btn}; color: #fff; } .d { font-size: 14px; line-height: 1.5; color: ${T.grey}; margin-top: 2px; max-width: 66ch; } .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 20px 32px; } h4 { font-size: 13px; font-weight: 600; color: ${T.grey}; margin: 0 0 8px; } .ev { list-style: none; display: grid; gap: 10px; font-size: 14px; line-height: 1.45; } .ev li { display: grid; grid-template-columns: 22px minmax(0, 1fr); gap: 9px; } .ev .k { width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; background: ${T.fill}; } .ev small { font-size: 13px; color: ${T.grey}; display: block; }
  dl { display: grid; grid-template-columns: 116px minmax(0, 1fr); gap: 7px 12px; font-size: 14px; line-height: 1.45; } dt { color: ${T.grey}; } dt svg { vertical-align: -3px; margin-right: 6px; color: ${T.action}; } dd { margin: 0; } .no { color: ${T.grey}; font-style: italic; } .out { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(170px, 100%), 1fr)); gap: 10px 20px; font-size: 13px; color: ${T.grey}; margin: 0 8px 8px; padding: 13px 14px; border-radius: 13px; background: ${T.fill}; } .out b { display: block; font-size: 15px; font-weight: 600; color: ${T.ink}; } details { margin-top: 16px; font-size: 14px; } summary { cursor: pointer; color: ${T.action}; font-weight: 600; } details ol { padding: 8px 0 0 20px; display: grid; gap: 4px; }
  @media (max-width: 760px) { .cols { grid-template-columns: minmax(0, 1fr); } dl { grid-template-columns: 112px minmax(0, 1fr); } }`;
const Plan = styled(Panel)`position: sticky; top: 14px; .now { display: flex; align-items: center; gap: 16px; margin-bottom: 4px; } .now .v { font-size: 50px; font-weight: 700; letter-spacing: -.045em; line-height: 1; font-variant-numeric: tabular-nums; } .now span { font-size: 13px; color: ${T.grey}; display: block; margin-bottom: 3px; } .r { display: flex; justify-content: space-between; gap: 16px; padding: 9px 0; border-bottom: 1px solid ${T.line}; font-size: 14px; } .r span:first-child { color: ${T.grey}; } .r b { font-weight: 600; text-align: right; } h3 { font-size: 14px; font-weight: 600; margin: 18px 0 7px; } ul { padding-left: 18px; font-size: 14px; line-height: 1.5; } ul.sel { list-style: none; padding: 0; display: grid; gap: 7px; } .sel li { display: grid; grid-template-columns: 34px minmax(0, 1fr) auto; gap: 11px; align-items: center; padding: 7px 12px 7px 7px; border-radius: 13px; background: ${T.fill}; line-height: 1.3; font-weight: 500; } .sel i { width: 34px; height: 34px; border-radius: 10px; display: grid; place-items: center; background: ${T.btn}; color: #fff; } .sel em { font-style: normal; color: ${T.grey}; font-size: 13px; font-variant-numeric: tabular-nums; } p { font-size: 13px; line-height: 1.5; color: ${T.grey}; } @media (max-width: 1240px) { position: static; }`;

const val = (v) => v || <span className="no" data-none>{NOT_SET}</span>;
const OK = { true: [FiCheck, T.good, 'Supports'], false: [FiX, T.bad, 'Does not support'], null: [FiMinus, T.grey, 'No data'] };

function Recommendation({ a, n, ward, on, onToggle }) {
  const base = wardById[ward].hri; const Icon = actionIcon(a.name);
  return (
    <Rec as="article" className={on ? 'on' : 'no-print'}>
      <header><span className="ic no-print"><Icon size={24} aria-hidden="true" /></span><div style={{ flex: '1 1 300px' }}><h3>{n}. {a.title}</h3><p className="d">{a.description}</p></div><Button className="no-print" $v={on ? 'line' : 'primary'} onClick={onToggle} aria-label={`${on ? 'Remove' : 'Add'} ${a.title} ${on ? 'from' : 'to'} ${wardNo(ward)} plan`}>{on ? <><FiCheck size={16} aria-hidden="true" />Remove from plan</> : `Add to ${wardNo(ward)} plan`}</Button></header>
      <div className="in">
        <div className="cols">
          <div><h4>Evidence in this ward</h4><ul className="ev">{a.evidence.map((e) => { const [I, c, w] = OK[e.ok]; return <li key={e.key} data-fine={e.basis === 'No data' ? '' : undefined}><span className="k"><I size={14} color={c} aria-hidden="true" /></span><span><span className="sr-only">{w}: </span>{e.text}<small>{w}.<span data-fine={e.basis === 'Illustrative' ? '' : undefined}> {e.basis === 'No data' ? 'Not measured' : e.basis}.</span></small></span></li>; })}</ul></div>
          <div><h4>Resources{a.assumed && <span data-fine> (planning assumption, to be confirmed by department)</span>}</h4><dl><dt><TbUserCheck size={16} aria-hidden="true" />Lead</dt><dd>{val(a.lead)}</dd><dt><TbUsers size={16} aria-hidden="true" />Staff</dt><dd>{val(a.staff)}</dd><dt><TbTruck size={16} aria-hidden="true" />Vehicles</dt><dd>{val(a.vehicles)}</dd><dt><TbTool size={16} aria-hidden="true" />Equipment</dt><dd>{val(a.equipment)}</dd><dt><TbBuildingBank size={16} aria-hidden="true" />Funding head</dt><dd>{a.costCategory}</dd><dt><TbReceipt size={16} aria-hidden="true" />Estimated cost</dt><dd>{val(null)}</dd><dt><TbGauge size={16} aria-hidden="true" />Effort</dt><dd>{a.effort}</dd></dl></div>
        </div>
        <details><summary>Procedure, schedule and success measure</summary><ol>{a.executionSteps.map((s) => <li key={s}>{s}</li>)}</ol><dl style={{ marginTop: 12 }}><dt>Schedule</dt><dd>{a.schedule ? a.schedule.map((s) => <div key={s}>{s}</div>) : val(null)}</dd><dt>Target</dt><dd>{val(a.target)}</dd><dt>Success measure</dt><dd>{val(a.success)}</dd></dl></details>
      </div>
      <div className="out"><span>Projected HRI: <b>{a.hriReduction ? `${base} to ${Math.max(15, base - a.hriReduction)} (−${Math.min(a.hriReduction, base - 15)} points)` : 'Not quantified'}</b></span><span>Projected case reduction: <b>{a.caseReductionPct ? `${a.caseReductionPct}%` : 'Not quantified'}</b></span><span data-fine={a.hriReduction ? undefined : ''}>Time to effect: <b>{a.hriReduction ? 'About 14 days if used alone' : NOT_SET}</b></span></div>
    </Rec>
  );
}

export default function InterventionPlanner() {
  const tables = useWardData(); const loc = useLocation();
  const [ward, setWard] = useState(null); const [tabs, setTabs] = useState([]);
  const [plans, setPlans] = useState({}); const [logs, setLogs] = useState([]);
  const top = (ids) => [...new Set(ids)].sort((a, b) => (wardById[b]?.hri || 0) - (wardById[a]?.hri || 0));

  // Wards added on the map or forecast load straight in, highest index first.
  useEffect(() => {
    const pull = () => { const ids = plannerQueue.getUnconsumed().map((i) => i.sector); if (!ids.length) return; setTabs((t) => top([...t, ...ids])); setWard((w) => w || top(ids)[0]); ids.forEach((id) => plannerQueue.markConsumed(id)); };
    pull(); return plannerQueue.subscribe(pull);
  }, []);
  const pick = (id) => { if (!id) return; setWard(id); setTabs((t) => top([...t, id])); };
  const asked = loc.state && loc.state.t; useEffect(() => { if (loc.state && loc.state.ward) pick(loc.state.ward); }, [asked]);
  // A printed plan carries the full procedure, so open those sections while printing.
  useEffect(() => {
    let opened = [];
    const before = () => { opened = [...document.querySelectorAll('article.on details:not([open])')]; opened.forEach((d) => { d.open = true; }); };
    const after = () => { opened.forEach((d) => { d.open = false; }); opened = []; };
    window.addEventListener('beforeprint', before); window.addEventListener('afterprint', after);
    return () => { window.removeEventListener('beforeprint', before); window.removeEventListener('afterprint', after); };
  }, []);
  useEffect(() => { if (ward) window.dispatchEvent(new CustomEvent('aheadly-ward-selected', { detail: { wardId: ward } })); }, [ward]);
  useEffect(() => () => { window.dispatchEvent(new CustomEvent('aheadly-ward-deselected')); }, []);

  const recs = useMemo(() => (ward ? recommendationsFor(ward, tables) : []), [ward, tables]);
  const data = ward ? getSectorDataByName(ward) : null; const mine = (ward && plans[ward]) || []; const chosen = recs.filter((a) => mine.includes(a.id));
  const impact = chosen.some((a) => a.hriReduction) ? calculateImpact(ward, chosen.map((a) => a.name)) : null;
  const shownHri = impact ? impact.projectedHRI : data ? data.hri : 0;
  const toggle = (a) => {
    const on = mine.includes(a.id); setPlans((p) => ({ ...p, [ward]: on ? mine.filter((x) => x !== a.id) : [...mine, a.id] }));
    setLogs((l) => [{ k: `${Date.now()}${a.id}`, t: `${new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}: ${a.title} ${on ? 'removed from' : 'added to'} ${wardNo(ward)} plan` }, ...l]);
  };
  const leads = [...new Set(chosen.map((a) => a.lead).filter(Boolean))]; const unset = chosen.filter((a) => !a.lead).length;

  return (
    <>
      <PageHead className="row no-print"><div><h1>Intervention planning</h1><p>Compare recommended interventions for a ward, check the evidence and resources, and prepare a plan for approval.</p></div></PageHead>
      <Section className="no-print" style={{ paddingTop: 8 }}>
        <Pick>
          <div style={{ maxWidth: '100%', minWidth: 0 }}><label htmlFor="pl-ward">Ward</label><select id="pl-ward" value={ward || ''} onChange={(e) => pick(e.target.value)}><option value="" disabled>Select a ward</option>{WARDS.map((w) => <option key={w.id} value={w.id}>{wardName(w.id)} (HRI {w.hri}, {RISK[w.level].word.toLowerCase()})</option>)}</select></div>
          {tabs.length > 0 && <Chips role="group" aria-label="Wards in planning">{tabs.map((id) => <span key={id} className={id === ward ? 'on' : ''}><button type="button" aria-pressed={id === ward} onClick={() => setWard(id)}>{wardNo(id)}, {(plans[id] || []).length} selected</button><IconButton aria-label={`Remove ${wardNo(id)} from planning`} onClick={() => { const rest = tabs.filter((x) => x !== id); setTabs(rest); setPlans((p) => ({ ...p, [id]: [] })); if (id === ward) setWard(rest[0] || null); }}><FiX size={14} /></IconButton></span>)}</Chips>}
        </Pick>
      </Section>

      {!ward && <Section><h2>No ward selected</h2><Lead>Select any ward above, or start with one of the three highest on the Health Risk Index.</Lead><Start>{WARDS.slice(0, 3).map((w) => <Go key={w.id} type="button" onClick={() => pick(w.id)}><div className="s"><WardShape id={w.id} color={RISK[w.level].color} size={170} /></div><b>{w.label || w.no}</b><span className="m">{w.no}. HRI {w.hri}, {RISK[w.level].word.toLowerCase()} risk</span><br /><span className="g">Plan for {w.no}<FiArrowRight size={16} aria-hidden="true" /></span></Go>)}</Start></Section>}

      {ward && data && (
        <Section>
          <Grid>
            <div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', marginBottom: 12 }}><h2 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-.022em' }}>{wardName(ward)}</h2><RiskBadge level={bandForScore(data.hri)}>{RISK[bandForScore(data.hri)].word} risk</RiskBadge></div>
              <MetricGrid $min="180px" style={{ marginBottom: 24 }}><Metric k="hri" Icon={LAYER_ICON.hri} value={data.hri} note={data.hri >= 65 ? 'Above the response threshold of 65' : 'Below the response threshold of 65'} /><Metric k="cases" name={`Reported ${data.disease.toLowerCase()} cases`} Icon={diseaseIcon(data.disease)} value={data.cases} note={`Trend: ${trendWord(data.trend).toLowerCase()}`} /><Metric k="reports" Icon={LAYER_ICON.community} value={(tables.reports[ward] || {}).count || 0} /></MetricGrid>
              <h2 style={{ fontSize: 21, letterSpacing: '-.018em' }}><span className="no-print">Recommended</span><span className="only-print">Selected</span> interventions</h2><Lead data-fine style={{ marginBottom: 14 }}>Projected effects are planning assumptions set by the project team. They have not been tested in Solapur.</Lead>
              {recs.map((a, i) => <Recommendation key={a.id} a={a} n={i + 1} ward={ward} on={mine.includes(a.id)} onToggle={() => toggle(a)} />)}
            </div>
            <Plan>
              <header><h2>{wardName(ward)}: draft intervention plan</h2><IllustrativeTag>Illustrative. Not for operational use</IllustrativeTag></header>
              <div className="in" aria-live="polite">
                <div className="no-print"><div className="now"><WardShape id={ward} color={RISK[bandForScore(shownHri)].color} size={104} /><div><span>{impact ? 'Projected HRI with this plan' : 'HRI today'}</span><div className="v">{shownHri}</div>{impact && <span style={{ margin: '5px 0 0' }}>Today: {data.hri}</span>}</div></div>
                <RiskScale key={ward} value={shownHri} from={data.hri} level={bandForScore(shownHri)} /><div style={{ height: 14 }} /></div>
                {!chosen.length ? <p>No interventions selected. Add an intervention to see its combined effect and requirements.</p> : (
                  <>
                    <div className="r"><span>Interventions</span><b>{chosen.length} of {recs.length}</b></div>
                    <div className="r"><span>HRI today</span><b>{data.hri}, {RISK[bandForScore(data.hri)].word.toLowerCase()}</b></div>
                    <div className="r"><span>Projected HRI</span><b>{impact ? `${impact.projectedHRI}, ${RISK[bandForScore(impact.projectedHRI)].word.toLowerCase()}` : 'Not quantified'}</b></div>
                    <div className="r"><span>Projected case reduction</span><b>{impact ? `${impact.caseReduction}%` : 'Not quantified'}</b></div>
                    <div className="r"><span>Time to effect</span><b>{impact ? `About ${impact.timelineDays} days` : NOT_SET}</b></div>
                    <h3>Selected interventions</h3><MotionConfig reducedMotion="user"><ul className="sel">{chosen.map((a) => { const I = actionIcon(a.name); return <motion.li key={a.id} layout="position" initial={{ opacity: 0, x: -26, scale: 0.94 }} animate={{ opacity: 1, x: 0, scale: 1 }} transition={SPRING}><i><I size={19} aria-hidden="true" /></i>{a.title}<em>{a.hriReduction ? `−${a.hriReduction}` : ''}</em></motion.li>; })}</ul></MotionConfig>
                    <h3>Departments to notify</h3><ul>{leads.map((d) => <li key={d}>{d}</li>)}{unset > 0 && <li>{unset} {unset === 1 ? 'intervention has' : 'interventions have'} no lead department yet</li>}</ul>
                    <h3>Before approval</h3><ul style={{ marginBottom: 14 }}><li>Confirm staff and equipment with each department</li><li>Obtain a cost estimate</li></ul>
                    <Button className="no-print" $block onClick={() => window.print()}>Print {wardNo(ward)} plan</Button>
                  </>
                )}
                <p style={{ marginTop: 12 }}>This is a draft for review. It does not issue a work order or notify any department, and it is cleared when the page is reloaded.</p>
              </div>
            </Plan>
          </Grid>
          {logs.length > 0 && <Panel className="no-print" style={{ marginTop: 24 }}><header><h2>Changes in this session</h2></header><ul className="in" style={{ listStyle: 'none', fontSize: 14, color: T.grey, display: 'grid', gap: 6 }}>{logs.map((l) => <li key={l.k}>{l.t}</li>)}</ul></Panel>}
        </Section>
      )}
    </>
  );
}
