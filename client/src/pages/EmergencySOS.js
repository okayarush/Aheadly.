import React, { useState } from 'react';
import styled from 'styled-components';
import { FiPhone } from 'react-icons/fi';
import { hospitalData } from '../data/unifiedHealthData';
import CommunityLayout from '../components/layout/CommunityLayout';
import { TbAmbulance, TbBed, TbBuildingHospital, TbMapPin } from 'react-icons/tb';
import { T } from '../cue/theme';
import { PageHead, Panel, Section } from '../cue/Page';
import { savedWard } from '../cue/Form';
import { Button, Dialog, IllustrativeTag } from '../cue/ui';
import { wardNo } from '../cue/map/wardModel';

const nearestHospital = hospitalData.yashwant || { name: 'Yashwantrao Chavan Hospital', general: { available: 5 }, pediatric: { available: 2 }, icu: { available: 1 } };
const availableBeds = nearestHospital.general.available + nearestHospital.pediatric.available;
const icuAvailable = nearestHospital.icu.available;

const Call = styled.a`display: flex; align-items: center; gap: 24px; background: #A3271D; color: #fff; text-decoration: none; padding: clamp(24px, 4vw, 38px); border-radius: 30px; box-shadow: inset 0 1px 0 rgba(255,255,255,.2), var(--t-lift-up); transition: transform 260ms cubic-bezier(.2,.8,.2,1), background 160ms; &:hover { background: #8E2018; transform: translateY(-2px); } &:active { transform: scale(.985); } .i { width: 84px; height: 84px; flex: none; border-radius: 50%; background: #fff; color: #A3271D; display: grid; place-items: center; } b { display: block; font-size: clamp(30px, 5vw, 46px); font-weight: 700; letter-spacing: -.035em; line-height: 1.05; } span { font-size: 17px; } @media (max-width: 640px) { gap: 18px; .i { width: 64px; height: 64px; } }`;
const Demo = styled(Panel)`padding: 24px; h2 { font-size: 21px; font-weight: 650; letter-spacing: -.018em; margin: 14px 0 4px; } p { font-size: 15px; line-height: 1.5; max-width: 68ch; margin-bottom: 18px; color: ${T.grey}; } dl { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr)); gap: 9px; margin: 16px 0 20px; } dl div { background: ${T.fill}; border-radius: 15px; padding: 14px; } dt { font-size: 13px; color: ${T.grey}; display: flex; gap: 7px; align-items: center; svg { color: ${T.action}; } } dd { margin-top: 4px; font-size: 15px; font-weight: 600; line-height: 1.35; }`;

export default function EmergencySOS() {
  const [step, setStep] = useState('idle'); const ward = wardNo(savedWard());
  return (
    <CommunityLayout>
      <PageHead><h1>Emergency contacts</h1><p>In a medical emergency, call 108. The national ambulance service is free at all hours.</p></PageHead>
      <Section><Call href="tel:108"><div className="i"><FiPhone size={36} aria-hidden="true" /></div><div><b>Call 108</b><span>for an ambulance</span></div></Call></Section>
      <Section><Demo aria-live="polite">
        <IllustrativeTag keep>Demo only, nothing is sent</IllustrativeTag>
        {step !== 'sent' ? (
          <><h2>Hospital alert (planned)</h2><p>A completed system would share your location and health record with the nearest hospital. This is a preview.</p><Button $v="line" onClick={() => setStep('confirm')}>Preview hospital alert</Button></>
        ) : (
          <>
            <h2>No alert was sent</h2><p>A completed system would show these details. In a real emergency, call 108.</p>
            <dl><div><dt><TbMapPin size={17} aria-hidden="true" />Your location</dt><dd>{ward}, Solapur</dd></div><div><dt><TbBuildingHospital size={17} aria-hidden="true" />Nearest hospital</dt><dd>{nearestHospital.name}, 1.2 km</dd></div><div><dt><TbBed size={17} aria-hidden="true" />Free beds</dt><dd>{availableBeds} general, {icuAvailable} ICU</dd></div><div><dt><TbAmbulance size={17} aria-hidden="true" />Ambulance</dt><dd>Unit 07, 8 minutes away</dd></div></dl>
            <Button $v="line" onClick={() => setStep('idle')}>Close preview</Button>
          </>
        )}
      </Demo></Section>
      <Dialog open={step === 'confirm'} onClose={() => setStep('idle')} title="Preview a hospital alert" width={480}>
        <div style={{ padding: '20px 24px 26px' }}><p style={{ fontSize: 15, lineHeight: 1.5, marginBottom: 22 }}>This preview does not contact {nearestHospital.name} or call an ambulance.</p><div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}><Button data-autofocus onClick={() => setStep('sent')}>Show preview</Button><Button $v="line" onClick={() => setStep('idle')}>Cancel</Button></div></div>
      </Dialog>
    </CommunityLayout>
  );
}
