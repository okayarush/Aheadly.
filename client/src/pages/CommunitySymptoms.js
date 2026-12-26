import React, { useEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import { FiPhone } from 'react-icons/fi';
import CommunityLayout from '../components/layout/CommunityLayout';
import { C } from '../cue/tokens';
import { PageHead, Section } from '../cue/Page';
import { Choice, Choices } from '../cue/Form';
import { Button } from '../cue/ui';

const SYMPTOMS = [['fever', 'Fever'], ['cough', 'Cough'], ['diarrhea', 'Diarrhoea'], ['rash', 'Rash'], ['joint', 'Joint pain'], ['breathing', 'Trouble breathing']];
const TONE = { Red: [C.redDeep, '#fff', 'Emergency'], Yellow: [C.amber, C.ink, 'See a clinic'], Green: [C.slate, C.ink, 'Rest at home'] };
const Result = styled.div`margin-top: 28px; padding: 28px; background: ${(p) => p.$t[0]}; color: ${(p) => p.$t[1]}; outline-offset: 4px; animation: hit 380ms cubic-bezier(.16,1,.3,1); @keyframes hit { from { transform: translateY(24px); opacity: 0; } } .k { font-size: 15px; font-weight: 700; } h2 { font-size: clamp(30px, 4.6vw, 64px); font-weight: 900; letter-spacing: -0.055em; line-height: .96; margin: 6px 0 14px; } p { font-size: 18px; line-height: 1.5; max-width: 54ch; } @media (max-width: 640px) { padding: 22px 18px; }`;

export default function CommunitySymptoms() {
  const [selected, setSelected] = useState([]); const [result, setResult] = useState(null); const out = useRef(null);
  const toggleSymptom = (id) => { setSelected((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id])); setResult(null); };
  const getTriageResult = () => {
    if (selected.includes('breathing') && selected.includes('fever')) return { level: 'Red', msg: 'Get emergency care now', desc: 'Fever with trouble breathing can be a severe chest infection. Call 108 or go to the nearest hospital.' };
    if (selected.includes('diarrhea') && selected.includes('fever')) return { level: 'Yellow', msg: 'This may come from unsafe water', desc: 'Drink plenty of clean water or ORS and visit a clinic within 24 hours.' };
    if (selected.includes('fever') && selected.includes('joint') && selected.includes('rash')) return { level: 'Yellow', msg: 'These signs can point to dengue', desc: 'Do not treat it yourself. Ask a clinic for a blood test today.' };
    return { level: 'Green', msg: 'Rest and keep watch', desc: 'Drink water, rest and check again over the next 24 to 48 hours. See a doctor if it does not improve.' };
  };
  useEffect(() => { if (result && out.current) { out.current.focus({ preventScroll: true }); out.current.scrollIntoView({ block: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } }, [result]);
  return (
    <CommunityLayout>
      <PageHead><h1>How do you feel?</h1><p>Pick everything that applies. You get general advice from fixed rules, not a diagnosis.</p></PageHead>
      <Section $tight>
        <Choices $min="210px" role="group" aria-label="Symptoms">{SYMPTOMS.map(([id, t]) => <Choice as="label" key={id}><input type="checkbox" checked={selected.includes(id)} onChange={() => toggleSymptom(id)} />{t}</Choice>)}</Choices>
        <Button style={{ marginTop: 24, minHeight: 56, padding: '0 28px', fontSize: 17 }} onClick={() => setResult(getTriageResult())} disabled={!selected.length}>Get advice</Button>
        {result && (
          <Result $t={TONE[result.level]} ref={out} tabIndex={-1} role="status">
            <div className="k">{TONE[result.level][2]}</div><h2>{result.msg}</h2><p>{result.desc}</p>
            {result.level === 'Red' && <Button as="a" href="tel:108" style={{ marginTop: 20 }}><FiPhone aria-hidden="true" /> Call 108</Button>}
          </Result>
        )}
        <p style={{ marginTop: 28, fontSize: 15, lineHeight: 1.5, color: C.grey, maxWidth: '60ch' }}>This tool cannot diagnose you. In an emergency, call 108 or go to the nearest hospital.</p>
      </Section>
    </CommunityLayout>
  );
}
