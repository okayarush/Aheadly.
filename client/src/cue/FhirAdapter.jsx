import React, { useState } from 'react';
import styled, { keyframes } from 'styled-components';
import { TbActivityHeartbeat, TbApi, TbArrowsExchange, TbBuildingBank, TbDatabase, TbFileCode, TbFileSpreadsheet, TbLock, TbPlugConnected, TbServer, TbShieldLock } from 'react-icons/tb';
import { T } from './theme';
import { Choice, Choices } from './Form';
import { Section, TableWrap } from './Page';
import { Button } from './ui';

// The CUE FHIR R4 adapter: how it is put together, what it sends, and how a hospital sets it up.
const SOURCES = [[TbApi, 'FHIR R4 API', 'Bahmni, OpenMRS'], [TbServer, 'Vendor API', 'eHospital, Practo'], [TbDatabase, 'Database view', 'Custom systems'], [TbFileSpreadsheet, 'Scheduled CSV', 'Any system that exports']];
const STAGES = [
  [TbPlugConnected, 'Connect', 'A connector reads from your system. It has no write access.'],
  [TbArrowsExchange, 'Translate', 'Local field names and diagnosis codes become one shared format.'],
  [TbShieldLock, 'Remove identities', 'Each address becomes a ward number. Patient details are dropped and cases are counted.'],
  [TbFileCode, 'Package', 'The ward totals are written as a FHIR R4 MeasureReport.'],
];
const RECEIVES = [[TbLock, 'FHIR endpoint', 'Checks and stores each report.'], [TbActivityHeartbeat, 'Ward risk index', 'Reads cases beside heat, water and field reports.'], [TbBuildingBank, 'Municipal office', 'Sees which wards need a team.']];
const FEEDS = [
  ['New cases by diagnosis', 'Encounter, Condition', 'Cases per ward and ICD-10 code', 'Daily'],
  ['Beds in use', 'Location, Encounter', 'Occupied and total beds per department', 'Every 15 minutes'],
  ['Lab totals', 'Observation', 'Tests done and positive, per ward', 'Daily'],
  ['Medicine and blood stock', 'Stock register', 'Units on hand per item', 'Daily'],
];
const SYSTEMS = [
  { id: 'openmrs', name: 'Bahmni or OpenMRS', route: 'FHIR R4 API', ask: 'Ask your administrator to enable the FHIR module and create a read-only user.', src: 'type: fhir-r4\n  url: https://hms.hospital.local/openmrs/ws/fhir2/R4' },
  { id: 'vendor', name: 'eHospital or Practo', route: 'Vendor API', ask: 'Ask your vendor to approve read access for the adapter. The hospital makes this request.', src: 'type: vendor-api\n  url: https://hms.hospital.local/api' },
  { id: 'custom', name: 'A custom system', route: 'Database view', ask: 'Ask your vendor for a read-only view with admissions, diagnoses and beds.', src: 'type: database\n  view: cue_daily_export' },
  { id: 'csv', name: 'Something else', route: 'Scheduled CSV', ask: 'Schedule a daily export to a folder on your own server.', src: 'type: csv\n  folder: /srv/cue/exports' },
];
const MAP = [['adm_date', 'Encounter.period', 'Counted by day'], ['diag_code', 'Condition.code', 'Matched to ICD-10'], ['pt_address', 'Ward number', 'Address is dropped'], ['pt_name', 'Not read', 'Never leaves your system'], ['bed_status', 'Location.operationalStatus', 'Counted by department']];
const REPORT = `{
  "resourceType": "MeasureReport",
  "status": "complete",
  "type": "summary",
  "measure": "https://example.org/fhir/Measure/daily-cases",
  "reporter": { "reference": "Organization/your-hospital" },
  "period": { "start": "2026-07-14", "end": "2026-07-14" },
  "group": [{
    "code": { "coding": [{
      "system": "http://hl7.org/fhir/sid/icd-10",
      "code": "A90", "display": "Dengue fever"
    }] },
    "stratifier": [{
      "code": [{ "text": "Ward" }],
      "stratum": [{
        "value": { "text": "Ward 12" },
        "population": [{ "code": { "text": "New cases" }, "count": 6 }]
      }]
    }]
  }]
}`;
const STEPS = ['Choose your system', 'Give read-only access', 'Match your fields', 'Review a report', 'Approve and schedule'];

const cross = keyframes`0% { transform: translateX(0); opacity: 0; } 15%, 80% { opacity: 1; } 100% { transform: translateX(var(--run)); opacity: 0; }`;
const Intro = styled.div`max-width: 760px; margin: 18px 0 28px; && h2 { font-size: clamp(28px, 4vw, 42px); font-weight: 700; letter-spacing: -.032em; line-height: 1.08; text-wrap: balance; } p { font-size: 17px; line-height: 1.5; color: ${T.grey}; margin-top: 12px; max-width: 64ch; }`;
const Sub = styled.div`margin: 44px 0 16px; h3 { font-size: 21px; font-weight: 650; letter-spacing: -.018em; line-height: 1.25; } p { font-size: 15px; line-height: 1.5; color: ${T.grey}; margin-top: 4px; max-width: 72ch; }`;
const Arch = styled.div`display: grid; grid-template-columns: minmax(0, 1fr) 124px minmax(0, 270px); align-items: stretch;
  .zone { background: ${T.surface}; border-radius: 22px; box-shadow: var(--t-lift); padding: 22px; min-width: 0; } h4 { font-size: 16px; font-weight: 650; letter-spacing: -.01em; margin: 0 0 18px; }
  .inside { display: grid; grid-template-columns: minmax(0, 220px) 34px minmax(0, 1fr); align-items: center; }
  ul, ol { list-style: none; margin: 0; padding: 0; } li { display: grid; grid-template-columns: 24px minmax(0, 1fr); gap: 12px; font-size: 14px; line-height: 1.45; } li svg { color: ${T.action}; margin-top: 1px; } li b { display: block; font-weight: 600; font-size: 15px; } li span { color: ${T.grey}; } li + li { margin-top: 20px; }
  .join { height: 2px; background: ${T.edge}; margin: 0 6px; } .adapter { background: ${T.btn}; color: #fff; border-radius: 16px; padding: 20px; } .adapter li span, .adapter li svg { color: #fff; }
  .cross { display: flex; flex-direction: column; justify-content: center; gap: 10px; padding: 0 12px; text-align: center; font-size: 13px; font-weight: 600; line-height: 1.35; } .wire { --run: 92px; position: relative; height: 2px; background: ${T.edge}; } .wire i { position: absolute; left: 0; top: -4px; width: 10px; height: 10px; border-radius: 50%; background: ${T.btn}; animation: ${cross} 2.8s cubic-bezier(.2,.8,.2,1) infinite; }
  @media (max-width: 980px) { grid-template-columns: minmax(0, 1fr); .cross { flex-direction: row; align-items: center; padding: 16px 22px; justify-content: flex-start; text-align: left; } .wire { width: 92px; flex: none; } }
  @media (max-width: 640px) { .zone { padding: 18px; } .inside { grid-template-columns: minmax(0, 1fr); } .join { width: 2px; height: 26px; margin: 8px 0 8px 11px; } .adapter { padding: 18px; } }
  @media (prefers-reduced-motion: reduce) { .wire i { animation: none; left: calc(50% - 5px); } }`;
const Setup = styled.div`display: grid; grid-template-columns: minmax(0, 270px) minmax(0, 1fr); background: ${T.surface}; border-radius: 22px; box-shadow: var(--t-lift); overflow: hidden;
  ol { list-style: none; margin: 0; padding: 14px; background: ${T.fill}; } && ol button { width: 100%; min-height: 48px; display: flex; align-items: center; gap: 12px; padding: 8px 12px; border-radius: 13px; background: none; color: ${T.ink}; font: 500 15px/1.3 ${T.font}; text-align: left; } && ol button:hover { background: ${T.fill}; } && ol button[aria-current] { background: ${T.surface}; font-weight: 650; box-shadow: var(--t-lift); } ol i { width: 26px; height: 26px; flex: none; border-radius: 50%; display: grid; place-items: center; font: 650 13px/1 ${T.font}; background: ${T.actionSoft}; color: ${T.action}; } ol [aria-current] i { background: ${T.btn}; color: #fff; }
  .pane { padding: 26px; min-width: 0; min-height: 440px; display: flex; flex-direction: column; } .pane h4 { font-size: 19px; font-weight: 650; letter-spacing: -.015em; margin: 0; } .pane p { font-size: 15px; line-height: 1.5; color: ${T.grey}; margin: 6px 0 18px; max-width: 66ch; } .next { margin-top: auto; padding-top: 22px; display: flex; gap: 10px; }
  pre { background: ${T.fill}; color: ${T.ink}; border-radius: 13px; padding: 16px; margin: 0; font: 500 13px/1.6 ui-monospace, Menlo, monospace; overflow: auto; } td code { font: 500 13px/1.5 ui-monospace, Menlo, monospace; white-space: nowrap; } .pane > div { --t-card-shadow: none; --t-card-line: 1px solid ${T.line}; }
  @media (max-width: 800px) { grid-template-columns: minmax(0, 1fr); ol { display: flex; gap: 6px; } ol li { flex: 1; } && ol button { justify-content: center; padding: 8px 0; } ol button span { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); } .pane { padding: 20px 16px; min-height: 0; } }`;

const Items = ({ as: As = 'ul', items }) => <As>{items.map(([Icon, t, d]) => <li key={t}><Icon size={24} aria-hidden="true" /><div><b>{t}</b><span>{d}</span></div></li>)}</As>;

export default function FhirAdapter() {
  const [step, setStep] = useState(0); const [sysId, setSys] = useState('openmrs');
  const sys = SYSTEMS.find((s) => s.id === sysId);
  return (
    <Section id="adapter" aria-labelledby="adapter-h">
      <Intro><h2 id="adapter-h">CUE FHIR R4 Adapter</h2><p>Our core innovation for hospital data collection. It is designed to plug into the hospital management system you already run, and to share totals without sharing a single patient record.</p></Intro>
      <Arch>
        <div className="zone"><h4>Inside your hospital</h4><div className="inside"><Items items={SOURCES} /><div className="join" aria-hidden="true" /><div className="adapter"><h4>CUE adapter</h4><Items as="ol" items={STAGES} /></div></div></div>
        <div className="cross"><div className="wire" aria-hidden="true"><i /></div><span>Only totals leave, encrypted</span></div>
        <div className="zone"><h4>CUE</h4><Items as="ol" items={RECEIVES} /></div>
      </Arch>

      <Sub><h3>What it reads and what it sends</h3><p>Patient records are read and counted on your own server. Very small counts are grouped to protect identities.</p></Sub>
      <TableWrap><table><thead><tr><th scope="col">Feed</th><th scope="col" className="hide-sm">Read inside the hospital</th><th scope="col">Sent to CUE</th><th scope="col">How often</th></tr></thead><tbody>{FEEDS.map(([a, b, c, d]) => <tr key={a}><th scope="row">{a}</th><td className="hide-sm">{b}</td><td>{c}</td><td>{d}</td></tr>)}</tbody></table></TableWrap>

      <Sub id="adapter-setup" tabIndex={-1} style={{ scrollMarginTop: 90 }}><h3>How setup works</h3><p>Five steps for your IT team. Your current system stays as it is.</p></Sub>
      <Setup>
        <ol>{STEPS.map((s, i) => <li key={s}><button type="button" aria-current={i === step ? 'step' : undefined} onClick={() => setStep(i)}><i>{i + 1}</i><span>{s}</span></button></li>)}</ol>
        <div className="pane">
          <h4>{STEPS[step]}</h4>
          {step === 0 && <><p>Your system decides which connector the adapter uses.</p><Choices $min="220px">{SYSTEMS.map((s) => <Choice key={s.id} type="button" aria-pressed={s.id === sysId} onClick={() => setSys(s.id)}>{s.name}</Choice>)}</Choices><p style={{ marginTop: 18 }}>Connector for this system: <b style={{ color: T.ink }}>{sys.route}</b></p></>}
          {step === 1 && <><p>{sys.ask}</p><pre tabIndex={0} aria-label="Adapter settings">{`source:\n  ${sys.src}\n  access: read-only\n\nprivacy:\n  never_read: [name, phone, patient_id]\n  convert: address to ward\n  minimum_count: 5`}</pre></>}
          {step === 2 && <><p>Match each field once. Yours may have different names from the ones shown here.</p><TableWrap><table><thead><tr><th scope="col">Your field</th><th scope="col">Becomes</th><th scope="col" className="hide-sm">What happens</th></tr></thead><tbody>{MAP.map(([a, b, c]) => <tr key={a}><td><code>{a}</code></td><td style={{ overflowWrap: 'anywhere' }}>{b}<div className="only-sm">{c}</div></td><td className="hide-sm">{c}</td></tr>)}</tbody></table></TableWrap></>}
          {step === 3 && <><p>Read the exact file before any data is shared. This one says six new dengue cases in Ward 12, and nothing about who they are.</p><pre tabIndex={0} aria-label="Example FHIR R4 report">{REPORT}</pre></>}
          {step === 4 && <><p>The hospital signs a data-sharing agreement, chooses its feeds and sets the schedule. It remains the owner of its data and can stop a feed at any time.</p><pre tabIndex={0} aria-label="Schedule settings">{'send:\n  cases: daily at 06:00\n  beds: every 15 minutes\n  lab_totals: daily at 06:00\n  stock: daily at 06:00\n\napproved_by: medical superintendent'}</pre></>}
          <div className="next">{step > 0 && <Button $v="line" onClick={() => setStep(step - 1)}>Back</Button>}{step < 4 && <Button onClick={() => setStep(step + 1)}>Next: {STEPS[step + 1].toLowerCase()}</Button>}</div>
        </div>
      </Setup>
    </Section>
  );
}
