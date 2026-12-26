import React, { useState } from 'react';
import styled from 'styled-components';
import { Link } from 'react-router-dom';
import { BANDS, RISK } from '../cue/tokens';
import { T } from '../cue/theme';
import Composition, { SOURCE_ICON } from '../cue/Composition';
import { PageHead, Panel, Rows, Section, Split, TableWrap, Tech } from '../cue/Page';
import Evidence from '../cue/Evidence';
import { FIELD_CHECKS, STREAMS } from '../cue/content';
import { BASIS, METRICS } from '../cue/metrics';

const MEANING = { MINIMAL: 'Routine monitoring.', LOW: 'Routine monitoring.', MODERATE: 'Closer monitoring and preventive work.', HIGH: 'Response needed. Prepare a ward plan.', CRITICAL: 'Immediate response needed.' };
const demo = (m) => (/demonstration/i.test(m.period) ? '' : undefined);
const LIMITS = ['The index values shown are set by the project team. They are not yet calculated from the inputs on this page.', 'The method was tested on districts. It has not been tested on Solapur’s wards or in the field.', 'Projected effects of interventions are planning assumptions.', 'Staff, vehicles and equipment listed for interventions need confirmation by each department.', 'No cost estimates are available.'];

const INPUTS = STREAMS.map((s) => ({ id: s.id, name: s.n, why: s.why, text: s.n, live: s.id === 'nasa' }));
const Scale = styled.div`display: flex; gap: 5px; > div { min-width: 0; } i { display: block; height: 58px; border-radius: 6px; box-shadow: inset 0 0 0 1px rgba(0,0,0,.1); transform-origin: left; animation: wide 620ms cubic-bezier(.2,.9,.25,1) backwards; } > div:first-child i { border-radius: 18px 6px 6px 18px; } > div:last-child i { border-radius: 6px 18px 18px 6px; } b { display: block; font-size: 15px; font-weight: 600; margin-top: 11px; } span { display: block; font-size: 13px; line-height: 1.45; color: ${T.grey}; padding-right: 8px; } @keyframes wide { from { transform: scaleX(0); } }
  @media (max-width: 760px) { display: grid; gap: 12px; > div { display: grid; grid-template-columns: 58px minmax(0, 1fr); gap: 0 14px; } i, > div:first-child i, > div:last-child i { grid-row: 1 / 3; border-radius: 12px; height: 46px; } b { margin-top: 2px; } }`;
const Why = styled.div`display: grid; grid-template-columns: 48px minmax(0, 1fr); gap: 0 16px; align-items: center; margin-top: 14px; padding: 16px; border-radius: 16px; background: ${T.fill}; min-height: 84px; font-size: 15px; line-height: 1.5; .i { width: 48px; height: 48px; border-radius: 14px; display: grid; place-items: center; background: ${T.btn}; color: #fff; } b { font-weight: 600; } span { color: ${T.grey}; }`;
const SPAN = { MINIMAL: 30, LOW: 15, MODERATE: 20, HIGH: 15, CRITICAL: 20 };

export default function Methodology() {
  const [pick, setPick] = useState('hms'); const x = INPUTS.find((s) => s.id === pick); const Icon = SOURCE_ICON[pick];
  return (
    <>
      <PageHead><h1>Methodology</h1><p>How the Health Risk Index is designed, what each level means, and how every metric is defined.</p></PageHead>
      <Section><Panel><header><h2>Risk levels</h2><span style={{ fontSize: 14, color: T.grey }}>The response threshold is 65.</span></header><div className="in">
        <Scale role="list" aria-label="Risk levels, drawn to scale">{BANDS.map((k, i) => <div key={k} role="listitem" style={{ flex: `${SPAN[k]} 1 0` }}><i aria-hidden="true" style={{ background: RISK[k].color, animationDelay: `${i * 70}ms` }} /><b>{RISK[k].word}, {RISK[k].range}</b><span>{MEANING[k]}</span></div>)}</Scale>
      </div></Panel></Section>
      <Section><Panel><header><h2>Index inputs</h2><span style={{ fontSize: 14, color: T.grey }}>Three equal parts.<span data-fine> Striped inputs are not in use yet.</span></span></header><div className="in">
        <Composition items={INPUTS} value={pick} onChange={setPick} label="Index inputs, in equal parts" />
        <Why aria-live="polite"><div className="i"><Icon size={26} aria-hidden="true" /></div><div><b>{x.name}, one third</b><br /><span>{x.why}</span></div></Why>
        <p style={{ marginTop: 14, fontSize: 15, lineHeight: 1.5, maxWidth: '76ch' }}><b style={{ fontWeight: 600 }}>Field checks, not scored.</b> {FIELD_CHECKS.join(', ')}. They help confirm a ward’s risk on the ground. No data was available to test a weight for them.</p>
        <Tech><summary>Formula</summary><div className="in"><p><code>HRI = (recent cases + surface heat + moisture) ÷ 3</code></p><p>Each input is scaled from 0 to 100, then averaged. Past outbreaks and season will be added when ward records are available. Community reports within 500 m of each other form a cluster when there are three or more (DBSCAN).</p></div></Tech>
      </div></Panel></Section>
      <Section><Evidence /></Section>
      <Section><h2 style={{ marginBottom: 12 }}>Metric definitions</h2><TableWrap tabIndex={0} role="region" aria-label="Metric definitions"><table><thead><tr><th scope="col">Metric</th><th scope="col">Definition</th><th scope="col" className="hide-sm">Period</th><th scope="col">Basis</th></tr></thead><tbody>{Object.values(METRICS).map((m) => <tr key={m.name}><th scope="row" className="wrap" style={{ minWidth: 88 }}>{m.name}</th><td className="wrap" >{m.def}<small className="only-sm" data-fine={demo(m)}>Period: {m.period}</small></td><td className="wrap hide-sm" style={{ minWidth: 130 }}><span data-fine={demo(m)}>{m.period}</span></td><td><span data-fine={m.basis === 'Illustrative' ? '' : undefined}>{m.basis}</span></td></tr>)}</tbody></table></TableWrap></Section>
      <Section><Split><h2>Basis of a figure</h2><Rows>{Object.entries(BASIS).map(([a, b]) => <li key={a} data-fine={a === 'Illustrative' ? '' : undefined}><h3>{a}</h3><p>{b}.</p></li>)}</Rows></Split></Section>
      <Section data-fine><Split><h2>Known limitations</h2><div><Rows>{LIMITS.map((l) => <li key={l} style={{ fontSize: 15, lineHeight: 1.5 }}>{l}</li>)}</Rows><p style={{ marginTop: 14 }}><Link to="/problem-statement" style={{ color: T.action }}>View scope and status</Link></p></div></Split></Section>
    </>
  );
}
