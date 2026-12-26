import React, { useState } from 'react';
import styled from 'styled-components';
import { FiPhone } from 'react-icons/fi';
import { hospitalData } from '../data/unifiedHealthData';
import CommunityLayout from '../components/layout/CommunityLayout';
import { C } from '../cue/tokens';
import { savedWard } from '../cue/Form';
import { Button, Dialog, IllustrativeTag } from '../cue/ui';
import { wardNo } from '../cue/map/wardModel';

const nearestHospital = hospitalData.yashwant || { name: 'Yashwantrao Chavan Hospital', general: { available: 5 }, pediatric: { available: 2 }, icu: { available: 1 } };
const availableBeds = nearestHospital.general.available + nearestHospital.pediatric.available;
const icuAvailable = nearestHospital.icu.available;

const Call = styled.a`display: flex; align-items: center; justify-content: space-between; gap: 24px; background: ${C.redDeep}; color: #fff; text-decoration: none; padding: clamp(36px, 9vh, 96px) 28px; transition: background 160ms; &:hover { background: #a01b15; } &:active span { transform: translateY(3px); } span { display: block; font-size: clamp(76px, 19vw, 300px); font-weight: 900; letter-spacing: -0.075em; line-height: .78; transition: transform 90ms; } p { font-size: clamp(18px, 2vw, 26px); font-weight: 700; margin-top: 28px; line-height: 1.3; } svg { width: clamp(48px, 10vw, 150px); height: auto; flex: none; } @media (max-width: 640px) { padding: 36px 16px; }`;
const Demo = styled.section`padding: 36px 28px 44px; max-width: 900px; h2 { font-size: clamp(28px, 4vw, 52px); font-weight: 900; letter-spacing: -0.055em; line-height: .98; margin: 14px 0 12px; } p { font-size: 17px; line-height: 1.5; max-width: 54ch; margin-bottom: 22px; } dl { margin: 24px 0; } dl div { border-top: 1px solid ${C.line}; padding: 14px 0; display: grid; grid-template-columns: 180px minmax(0, 1fr); gap: 4px 20px; } dt { font-size: 15px; font-weight: 600; color: ${C.grey}; } dd { margin: 0; font-size: 18px; font-weight: 800; letter-spacing: -0.02em; } @media (max-width: 640px) { padding: 28px 16px 36px; dl div { grid-template-columns: minmax(0, 1fr); } }`;

export default function EmergencySOS() {
  const [step, setStep] = useState('idle'); const ward = wardNo(savedWard());
  return (
    <CommunityLayout>
      <h1 className="sr-only">Emergency</h1>
      <Call href="tel:108" aria-label="Call 108, the national ambulance service"><div><span>108</span><p>Tap to call an ambulance. Free, day and night.</p></div><FiPhone aria-hidden="true" /></Call>
      <Demo aria-live="polite">
        <IllustrativeTag>Demo only, nothing is sent</IllustrativeTag>
        {step !== 'sent' ? (
          <><h2>One tap to alert a hospital</h2><p>A finished version would share your location and health profile with the nearest hospital. This one shows how it would look.</p><Button $v="line" onClick={() => setStep('confirm')}>Try the demo alert</Button></>
        ) : (
          <>
            <h2>No alert was sent</h2><p>In a finished version, you would see this. In a real emergency, call 108.</p>
            <dl><div><dt>Your location</dt><dd>{ward}, Solapur</dd></div><div><dt>Nearest hospital</dt><dd>{nearestHospital.name}, 1.2 km</dd></div><div><dt>Free beds</dt><dd>{availableBeds} general, {icuAvailable} ICU</dd></div><div><dt>Ambulance</dt><dd>Unit 07, 8 minutes away</dd></div></dl>
            <Button $v="line" onClick={() => setStep('idle')}>Start again</Button>
          </>
        )}
      </Demo>
      <Dialog open={step === 'confirm'} onClose={() => setStep('idle')} title="Send a demo alert?" width={480}>
        <div style={{ padding: '20px 24px 26px' }}><p style={{ fontSize: 17, lineHeight: 1.5, marginBottom: 22 }}>This is practice. It does not contact {nearestHospital.name} or call an ambulance.</p><div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}><Button data-autofocus onClick={() => setStep('sent')}>Send demo alert</Button><Button $v="line" onClick={() => setStep('idle')}>Cancel</Button></div></div>
      </Dialog>
    </CommunityLayout>
  );
}
