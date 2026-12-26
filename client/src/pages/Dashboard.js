import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { FiArrowRight } from 'react-icons/fi';
import { C, RISK } from '../cue/tokens';
import { Lead, PageHead, Rise, Rows, Section, Split, Tech } from '../cue/Page';
import { Button, IllustrativeTag, NumberTicker } from '../cue/ui';
import { STREAMS } from '../cue/content';

const FLOW = ['Signals', 'Score', 'Alert', 'Action'];
const Flow = styled.ol`list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(4, 1fr); background: ${C.ink}; color: ${C.cream};
  li { position: relative; padding: 30px 28px; font-size: clamp(26px, 4vw, 60px); font-weight: 900; letter-spacing: -0.055em; line-height: 1; border-right: 1px solid ${C.inkLine}; overflow: hidden; } li:last-child { background: ${C.orange}; color: ${C.ink}; } li::after { content: ''; position: absolute; left: 0; bottom: 0; height: 6px; width: 100%; background: ${C.orange}; transform-origin: left; animation: run 5.6s cubic-bezier(.6,0,.2,1) infinite; animation-delay: calc(var(--i) * 1.1s); transform: scaleX(0); } @keyframes run { 0% { transform: scaleX(0); } 20%, 82% { transform: scaleX(1); } 100% { transform: scaleX(1); opacity: 0; } }
  @media (max-width: 640px) { grid-template-columns: 1fr 1fr; li { padding: 22px 16px; border-bottom: 1px solid ${C.inkLine}; } } @media (prefers-reduced-motion: reduce) { li::after { animation: none; transform: none; } }`;
const Mix = styled.div`button { width: 100%; display: grid; grid-template-columns: minmax(120px, 200px) minmax(0, 1fr) 64px; gap: 16px; align-items: center; min-height: 58px; background: none; border: 0; border-top: 1px solid ${C.line}; text-align: left; cursor: pointer; font-size: 17px; font-weight: 700; color: ${C.ink}; } button:hover, button[aria-pressed="true"] { background: ${C.cream2}; } i { height: 24px; background: ${C.ink}; transform-origin: left; transform: scaleX(0); transition: transform 900ms cubic-bezier(.16,1,.3,1), background 160ms; } .in i { transform: none; } button[aria-pressed="true"] i { background: ${C.orange}; } b { font-size: 24px; font-weight: 900; letter-spacing: -0.05em; } button b { text-align: right; } .why { min-height: 76px; border-top: 2px solid ${C.ink}; padding-top: 16px; font-size: 19px; font-weight: 600; letter-spacing: -0.015em; line-height: 1.4; }
  @media (max-width: 640px) { button { grid-template-columns: minmax(0, 1fr) 90px 52px; font-size: 15px; gap: 10px; } }`;
const Scale = styled.div`display: grid; grid-template-columns: 45fr 20fr 15fr 20fr; margin-top: 28px; div { padding: 14px 12px; min-height: 92px; display: flex; flex-direction: column; justify-content: space-between; font-size: 14px; font-weight: 700; } b { font-size: clamp(22px, 2.6vw, 36px); font-weight: 900; letter-spacing: -0.05em; line-height: 1; } @media (max-width: 640px) { grid-template-columns: 1fr 1fr; }`;
const Clock = styled.ol`list-style: none; padding: 0; margin: 40px 0 0; li { display: grid; grid-template-columns: 150px minmax(0, 1fr); gap: 4px 28px; padding: 18px 0; border-top: 1px solid ${C.inkLine}; align-items: baseline; } b { font-size: clamp(24px, 2.8vw, 40px); font-weight: 900; letter-spacing: -0.05em; line-height: 1; } span { font-size: 18px; line-height: 1.45; max-width: 56ch; } li.hot { color: ${C.orange}; } li.act { color: ${C.teal}; } @media (max-width: 640px) { li { grid-template-columns: minmax(0, 1fr); } }`;

const CLOCK = [
  ['0:00', 'A resident reports standing water in Ward 12.'],
  ['0:02', 'The satellite layer for the ward already shows high standing water.'],
  ['0:15', 'A hospital reports two new dengue admissions from the ward.'],
  ['0:18', 'ASHA workers have flagged four high-risk households this week.'],
  ['0:19', 'The score moves from 54 to 79 and the ward is flagged.', 'hot'],
  ['0:35', 'Nearby hospitals are told to stock dengue test kits.'],
  ['4:00', 'A fogging team reaches the ward.', 'act'],
];
const BANDS = [['LOW', '0 to 44'], ['MODERATE', '45 to 64'], ['HIGH', '65 to 79'], ['CRITICAL', '80 to 100']];

function Score() {
  const ref = useRef(null); const [on, setOn] = useState(false);
  useEffect(() => { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { threshold: 0.4 }); io.observe(ref.current); return () => io.disconnect(); }, []);
  return <div ref={ref} style={{ fontSize: 'clamp(140px, 21vw, 320px)', fontWeight: 900, letterSpacing: '-0.08em', lineHeight: 0.78, marginTop: 36, marginLeft: '-0.04em' }}><NumberTicker value={on ? 73 : 0} duration={1000} /></div>;
}

export default function HowItWorks() {
  const [pick, setPick] = useState(0);
  return (
    <>
      <PageHead><h1>How CUE works</h1><p>Small signs of trouble go in. One score per ward comes out. The city sends help where the score is highest.</p></PageHead>
      <Flow>{FLOW.map((f, i) => <li key={f} style={{ '--i': i }}>{f}</li>)}</Flow>

      <Section>
        <Split>
          <div><h2>One number per ward</h2><p>The health risk index runs from 0 to 100. Higher means the ward needs help sooner. At 65 it is flagged.</p><Score /><div style={{ marginTop: 28 }}><IllustrativeTag>Illustrative, Ward 12</IllustrativeTag></div></div>
          <Mix>
            <h3 style={{ marginBottom: 16 }}>What goes into it</h3>
            <Rise>{STREAMS.map((s, i) => <button key={s.n} type="button" aria-pressed={pick === i} onClick={() => setPick(i)} onMouseEnter={() => setPick(i)} onFocus={() => setPick(i)}>{s.n}<i style={{ width: `${(s.w / 31) * 100}%`, transitionDelay: `${i * 60}ms` }} /><b>{s.w}%</b></button>)}</Rise>
            <p className="why" aria-live="polite">{STREAMS[pick].why}</p>
            <Scale>{BANDS.map(([k, r]) => <div key={k} style={{ background: RISK[k].color, color: RISK[k].on }}><b>{RISK[k].word}</b>{r}</div>)}</Scale>
            <Tech><summary>The formula</summary><div className="in"><p><code>score = sum of (weight × source score) × season factor</code></p><p>Each source is scaled to 0 to 100 first. The season factor runs from 1.0 to 1.4 and is highest in monsoon and summer.</p><p>This is the proposed design. The scores in this demo are written by hand and the weights are not yet tested in the field.</p></div></Tech>
          </Mix>
        </Split>
      </Section>

      <Section><Rise><Split>
        <h2>Health workers hear it first</h2>
        <div><p>ASHA workers visit homes and note fevers, joint pain and standing water nearby. A cluster of high-risk homes in one ward is the strongest early sign.</p>
          <Rows style={{ marginTop: 24 }}><li><h3>Day 1</h3><p>Two high-risk homes in a ward.</p></li><li><h3>Day 2</h3><p>Five high-risk homes. The cluster is marked.</p></li><li><h3>Day 3</h3><p>The city is told a dengue cluster may be forming.</p></li></Rows>
          <div style={{ marginTop: 8 }}><IllustrativeTag>Illustrative example</IllustrativeTag></div></div>
      </Split></Rise></Section>

      <Section><Rise><Split>
        <h2>Residents point to the drain</h2>
        <div><p>One report of standing water is a complaint. Fourteen from the same ward in a week is a health risk.</p>
          <Tech><summary>How reports would be grouped</summary><div className="in"><p>Reports within 500 m of each other form a cluster once there are three or more (DBSCAN).</p><p>Symptom counts are compared with the same ward over the past year.</p></div></Tech></div>
      </Split></Rise></Section>

      <Section><Rise><Split>
        <h2>Satellites see the conditions</h2>
        <div><p>Hot ground, few plants and pooled water show where disease can take hold, even before anyone falls ill.</p><Button as={Link} to="/satellite-intelligence" $v="line" style={{ marginTop: 22 }}>See the satellite layers <FiArrowRight aria-hidden="true" /></Button></div>
      </Split></Rise></Section>

      <Section><Rise><Split>
        <h2>Hospitals confirm it</h2>
        <div><p>Confirmed cases are the surest signal. In this demo, staff can log them in the hospital portal, but they do not feed the map yet. The plan is a read-only link to each hospital&apos;s own system, so nobody types anything twice.</p>
          <Tech><summary>The planned hospital link</summary><div className="in"><p>Uses the FHIR R4 health data standard and follows India&apos;s ABDM guidance.</p><p>Names are removed inside the hospital. Only age group, ward and diagnosis code leave it.</p><p>Works with systems such as Bahmni, OpenMRS and eHospital.</p></div></Tech></div>
      </Split></Rise></Section>

      <Section $ink>
        <h2 style={{ fontSize: 'clamp(38px, 6.6vw, 104px)', letterSpacing: '-0.06em', lineHeight: 0.93, maxWidth: '13ch' }}>From a puddle to a fogging team</h2>
        <Lead $ink style={{ fontSize: 18, marginTop: 20 }}>How one afternoon could go, in hours and minutes.</Lead>
        <div style={{ marginTop: 16 }}><IllustrativeTag ink>Illustrative scenario</IllustrativeTag></div>
        <Clock>{CLOCK.map(([t, x, k]) => <li key={t} className={k}><b>{t}</b><span>{x}</span></li>)}</Clock>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 36 }}><Button as={Link} to="/digital-twin">Open the ward map <FiArrowRight aria-hidden="true" /></Button><Button as={Link} to="/FutureOverview" $v="lineInk">Watch the outbreak replay</Button></div>
      </Section>
    </>
  );
}
