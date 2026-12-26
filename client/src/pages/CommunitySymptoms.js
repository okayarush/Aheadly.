import React, { useEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import { FiPhone } from 'react-icons/fi';
import CommunityLayout from '../components/layout/CommunityLayout';
import { TbAmbulance, TbBone, TbDroplet, TbHandStop, TbHome2, TbLungs, TbMoodSick, TbStethoscope, TbTemperature } from 'react-icons/tb';
import { C } from '../cue/tokens';
import { T } from '../cue/theme';
import { PageHead, Section } from '../cue/Page';
import { Choice, Choices } from '../cue/Form';
import { Button } from '../cue/ui';

const SYMPTOMS = [['fever', 'Fever', TbTemperature], ['cough', 'Cough', TbMoodSick], ['diarrhea', 'Diarrhoea', TbDroplet], ['rash', 'Rash', TbHandStop], ['joint', 'Joint pain', TbBone], ['breathing', 'Trouble breathing', TbLungs]];
const TONE = { Red: [T.bad, T.surface, 'Emergency', TbAmbulance], Yellow: [C.amber, C.ink, 'See a clinic', TbStethoscope], Green: [T.good, T.surface, 'Home care', TbHome2] };
const Result = styled.div`display: grid; grid-template-columns: 62px minmax(0, 1fr); gap: 0 20px; margin-top: 22px; padding: 24px; max-width: 760px; background: ${T.surface}; border-radius: 24px; box-shadow: var(--t-lift-up); animation: cueSheetIn 460ms cubic-bezier(.2,1.1,.3,1) both; .i { width: 62px; height: 62px; border-radius: 19px; display: grid; place-items: center; background: ${(p) => p.$t[0]}; color: ${(p) => p.$t[1]}; } .k { font-size: 14px; font-weight: 600; color: ${T.grey}; } && h2 { font-size: 24px; font-weight: 700; letter-spacing: -.024em; line-height: 1.2; margin: 2px 0 7px; } p { font-size: 16px; line-height: 1.5; } @media (max-width: 560px) { grid-template-columns: minmax(0, 1fr); gap: 14px; padding: 20px; }`;

export default function CommunitySymptoms() {
  const [selected, setSelected] = useState([]); const [result, setResult] = useState(null); const out = useRef(null);
  const toggleSymptom = (id) => { setSelected((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id])); setResult(null); };
  const getTriageResult = () => {
    if (selected.includes('breathing') && selected.includes('fever')) return { level: 'Red', msg: 'Get emergency care now', desc: 'Fever with trouble breathing can be a severe chest infection. Call 108 or go to the nearest hospital.' };
    if (selected.includes('diarrhea') && selected.includes('fever')) return { level: 'Yellow', msg: 'This may come from unsafe water', desc: 'Drink plenty of clean water or ORS and visit a clinic within 24 hours.' };
    if (selected.includes('fever') && selected.includes('joint') && selected.includes('rash')) return { level: 'Yellow', msg: 'These signs can point to dengue', desc: 'Do not treat it yourself. Ask a clinic for a blood test today.' };
    return { level: 'Green', msg: 'Rest and monitor symptoms', desc: 'Drink water, rest and check again over the next 24 to 48 hours. See a doctor if it does not improve.' };
  };
  useEffect(() => { if (result && out.current) { out.current.focus({ preventScroll: true }); out.current.scrollIntoView({ block: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } }, [result]);
  return (
    <CommunityLayout>
      <PageHead><h1>Symptom guidance</h1><p>Select every symptom that applies. Guidance follows fixed rules and is not a diagnosis.</p></PageHead>
      <Section $tight>
        <Choices $min="290px" role="group" aria-label="Symptoms">{SYMPTOMS.map(([id, t, I]) => <Choice as="label" key={id} style={{ minHeight: 62 }}><I size={25} aria-hidden="true" /><input type="checkbox" checked={selected.includes(id)} onChange={() => toggleSymptom(id)} />{t}</Choice>)}</Choices>
        <Button style={{ marginTop: 24, minHeight: 44, padding: '0 28px' }} onClick={() => setResult(getTriageResult())} disabled={!selected.length}>Show guidance</Button>
        {result && (
          <Result $t={TONE[result.level]} ref={out} tabIndex={-1} role="status">
            <span className="i">{React.createElement(TONE[result.level][3], { size: 32, 'aria-hidden': true })}</span><div><div className="k">{TONE[result.level][2]}</div><h2>{result.msg}</h2><p>{result.desc}</p>
            {result.level === 'Red' && <Button as="a" href="tel:108" style={{ marginTop: 20 }}><FiPhone aria-hidden="true" /> Call 108</Button>}</div>
          </Result>
        )}
        <p style={{ marginTop: 28, fontSize: 15, lineHeight: 1.5, color: T.grey, maxWidth: '60ch' }}>This tool cannot diagnose you. In an emergency, call 108 or go to the nearest hospital.</p>
      </Section>
    </CommunityLayout>
  );
}
