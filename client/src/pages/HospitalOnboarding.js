import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { FiCheck } from 'react-icons/fi';
import Welcome from '../cue/Welcome';
import { C } from '../cue/tokens';
import { Choice, Choices, Field, Input, Select } from '../cue/Form';
import { Rows, Section, Split, Tech } from '../cue/Page';
import { Button, Dialog, IllustrativeTag } from '../cue/ui';
import { WARDS } from '../cue/map/wardModel';

const HMS = [{ id: 'bahmni', name: 'Bahmni or OpenMRS' }, { id: 'ehospital', name: 'eHospital' }, { id: 'practo', name: 'Practo Instinct' }, { id: 'manual', name: 'None, we enter it by hand' }];
const CHAIN = [['You report one dengue case', 'From Ward 12.'], ['CUE checks the ward', 'Surface heat, standing water and resident reports nearby.'], ['The score goes up', 'When several signs agree, the ward is flagged.'], ['The city is told', 'A team can go before more people fall ill.']];
const SYNC = ['Beds in use', 'New admissions by diagnosis', 'Discharges', 'Medicine stock', 'Blood bank units', 'Lab totals'];
const CONSENT = [['c1', 'Share only counts per ward. No names.'], ['c2', 'Follow FHIR R4 and ABDM standards.'], ['c3', 'The hospital stays the data owner under the DPDP Act 2023.']];
const STEPS = ['Your hospital', 'Your system', 'Connect', 'Consent', 'Done'];
const Steps = styled.div`display: flex; gap: 4px; padding: 0 24px; margin-top: 18px; i { flex: 1; height: 8px; background: ${C.line}; } i.on { background: ${C.orange}; }`;
const Body = styled.div`padding: 22px 24px 28px; p { font-size: 16px; line-height: 1.5; margin-bottom: 18px; } pre { background: ${C.ink}; color: ${C.cream}; padding: 16px; font: 500 14px/1.6 ui-monospace, Menlo, monospace; overflow-x: auto; margin: 0 0 16px; } .two { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 22px; } .two > div { margin-top: 0; } @media (max-width: 560px) { .two { grid-template-columns: minmax(0, 1fr); } }`;

export default function HospitalOnboarding() {
  const navigate = useNavigate(); const enter = () => navigate('/hospital-reporting');
  const [wizardStep, setWizardStep] = useState(0); const [hms, setHms] = useState('');
  const [consents, setConsents] = useState({ c1: false, c2: false, c3: false }); const [signature, setSignature] = useState('');
  const [testingConnection, setTestingConnection] = useState(false); const [connectionSuccess, setConnectionSuccess] = useState(false);
  const nextStep = () => setWizardStep((s) => s + 1);
  const handleTestConnection = () => { setTestingConnection(true); setTimeout(() => { setTestingConnection(false); setConnectionSuccess(true); }, 1200); };
  const signed = consents.c1 && consents.c2 && consents.c3 && signature.trim().length > 3;
  const next = (label, disabled) => <Button $block style={{ marginTop: 24, minHeight: 54 }} disabled={disabled} onClick={nextStep}>{label}</Button>;

  return (
    <Welcome title="One case can warn a whole ward" text="For hospital administrators, lab staff and records officers." cta="Open the hospital portal" onEnter={enter}
      tasks={[{ t: 'Report cases', d: 'Log a diagnosis, department and severity.', go: enter }, { t: 'Track beds and stock', d: 'See what is full and what is running out.', go: enter }, { t: 'Connect your system', d: 'Walk through how automatic reporting would be set up.', go: () => setWizardStep(1) }]}>
      <Section $ink><Split><div><h2>What one report should do</h2><div style={{ marginTop: 20 }}><IllustrativeTag ink>Planned design</IllustrativeTag></div></div><Rows $ink as="ol">{CHAIN.map(([a, b]) => <li key={a}><h3>{a}</h3><p>{b}</p></li>)}</Rows></Split></Section>
      <Section><Split>
        <div><h2>No typing twice</h2><p>The plan is a small adapter that reads from your hospital system and sends totals to CUE. It is not built yet.</p><Button style={{ marginTop: 22 }} onClick={() => setWizardStep(1)}>Try the setup demo</Button></div>
        <div><Rows>{SYNC.map((s) => <li key={s}><h3 style={{ margin: 0 }}>{s}</h3></li>)}</Rows>
          <Tech><summary>Data rules and format</summary><div className="in"><p>Read-only access. Names are removed inside the hospital. Data is used only for public health.</p><p><code>{'POST /api/v1/facility/sync  { "resourceType": "Bundle", "type": "collection", "facility_id": "IN-MH-SOL-001" }'}</code></p></div></Tech></div>
      </Split></Section>

      <Dialog open={wizardStep > 0} onClose={() => setWizardStep(0)} title={STEPS[wizardStep - 1] || ''} width={640}>
        <Steps role="progressbar" aria-label="Setup" aria-valuemin={1} aria-valuemax={5} aria-valuenow={wizardStep}>{STEPS.map((s, i) => <i key={s} className={i < wizardStep ? 'on' : ''} />)}</Steps>
        <Body key={wizardStep}>
          <div style={{ marginBottom: 18 }}><IllustrativeTag>Setup demo, nothing is sent</IllustrativeTag></div>
          {wizardStep === 1 && <>
            <Field><label htmlFor="w-n">Hospital name</label><Input id="w-n" type="text" /></Field>
            <div className="two"><Field><label htmlFor="w-t">Type</label><Select id="w-t">{['District hospital', 'Primary health centre', 'Diagnostic lab', 'Private clinic'].map((o) => <option key={o}>{o}</option>)}</Select></Field><Field><label htmlFor="w-w">Ward</label><Select id="w-w">{[...WARDS].sort((a, b) => a.id.localeCompare(b.id)).map((w) => <option key={w.id}>{w.no}</option>)}</Select></Field></div>
            <div className="two"><Field><label htmlFor="w-c">Contact name</label><Input id="w-c" type="text" /></Field><Field><label htmlFor="w-e">Contact email</label><Input id="w-e" type="email" /></Field></div>
            {next('Next')}
          </>}
          {wizardStep === 2 && <><p>Which record system do you use?</p><Choices $min="220px">{HMS.map((o) => <Choice key={o.id} type="button" aria-pressed={hms === o.id} onClick={() => setHms(o.id)}>{o.name}</Choice>)}</Choices>{next('Next', !hms)}</>}
          {wizardStep === 3 && <>
            {hms === 'manual' ? <p>You would enter cases and beds in the hospital portal each day. There is nothing to connect.</p> : <><p>Your IT team would run an adapter next to your system. These commands are examples and do not work.</p><pre>{'npm install -g cue-adapter\ncue-adapter init --facility YOUR-ID --key YOUR-KEY'}</pre>
              <div role="status">{connectionSuccess ? <b style={{ display: 'flex', gap: 8, alignItems: 'center' }}><FiCheck aria-hidden="true" /> Practice check passed</b> : <Button $v="line" onClick={handleTestConnection} disabled={testingConnection}>{testingConnection ? 'Checking' : 'Run a practice check'}</Button>}</div></>}
            {next('Next', !connectionSuccess && hms !== 'manual')}
          </>}
          {wizardStep === 4 && <><Choices $min="100%">{CONSENT.map(([k, t]) => <Choice as="label" key={k}><input type="checkbox" checked={consents[k]} onChange={(e) => setConsents({ ...consents, [k]: e.target.checked })} />{t}</Choice>)}</Choices><Field><label htmlFor="w-s">Type your full name to sign</label><Input id="w-s" type="text" value={signature} onChange={(e) => setSignature(e.target.value)} /></Field>{next('Finish', !signed)}</>}
          {wizardStep === 5 && <><p style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.25 }}>That is the whole setup. In a finished version, your beds and cases would now flow in on their own.</p><Button $block style={{ minHeight: 54 }} onClick={enter}>Open the hospital portal</Button></>}
        </Body>
      </Dialog>
    </Welcome>
  );
}
