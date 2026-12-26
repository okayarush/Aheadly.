import React, { useState } from 'react';
import styled from 'styled-components';
import toast from 'react-hot-toast';
import CommunityLayout from '../components/layout/CommunityLayout';
import { C } from '../cue/tokens';
import { Section, Split } from '../cue/Page';
import { Switch } from '../cue/Form';
import { IllustrativeTag } from '../cue/ui';
import { wardNo } from '../cue/map/wardModel';

const DEMO_PROFILE = { name: 'Rahul Patil', age: 38, gender: 'Male', bloodGroup: 'B+', ward: 'Sector-12', allergies: 'None', conditions: 'Hypertension', emergency: 'Aditi Patil, 98765-XXXXX' };
const VACCINATIONS = [{ name: 'COVID-19 booster', status: 'done', date: 'December 2024' }, { name: 'Hepatitis B', status: 'done', date: 'Complete' }, { name: 'Influenza', status: 'due', date: 'Due April 2026' }];

const Card = styled.header`background: ${C.orange}; color: ${C.ink}; padding: 40px 28px 40px; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 28px 40px; align-items: end; h1 { font-size: clamp(48px, 10vw, 168px); font-weight: 900; letter-spacing: -0.07em; line-height: .84; margin: 20px 0 0; } p { font-size: 18px; font-weight: 700; margin-top: 22px; } .b { font-size: clamp(72px, 12vw, 190px); font-weight: 900; letter-spacing: -0.08em; line-height: .76; } .b small { display: block; font-size: 15px; font-weight: 700; letter-spacing: 0; line-height: 1.3; margin-bottom: 14px; } @media (max-width: 720px) { grid-template-columns: minmax(0, 1fr); padding: 26px 16px 30px; }`;
const Facts = styled.dl`margin: 0; div { border-top: 1px solid ${C.line}; padding: 16px 0; } div:first-child { border-top: 2px solid ${C.ink}; } dt { font-size: 15px; font-weight: 600; color: ${C.grey}; } dd { margin: 4px 0 0; font-size: 22px; font-weight: 800; letter-spacing: -0.03em; } .due { color: ${C.redDeep}; }`;

export default function HealthPassport() {
  const [shareConditions, setShareConditions] = useState(true); const [shareVaccinations, setShareVaccinations] = useState(true); const [shareEmergency, setShareEmergency] = useState(false);
  const handleToggle = (label, val, setter) => { setter(!val); toast(!val ? `${label}: shared` : `${label}: private`); };
  const P = DEMO_PROFILE;
  return (
    <CommunityLayout>
      <Card>
        <div><IllustrativeTag>Sample person</IllustrativeTag><h1>{P.name}</h1><p>{P.age} years, {P.gender.toLowerCase()}, {wardNo(P.ward)}</p></div>
        <div className="b"><small>Blood group</small>{P.bloodGroup}</div>
      </Card>
      <Section><Split><h2>In an emergency</h2><Facts><div><dt>Allergies</dt><dd>{P.allergies}</dd></div><div><dt>Conditions</dt><dd>{P.conditions}</dd></div><div><dt>Call</dt><dd>{P.emergency}</dd></div></Facts></Split></Section>
      <Section><Split><h2>Vaccines</h2><Facts>{VACCINATIONS.map((v) => <div key={v.name}><dt className={v.status === 'due' ? 'due' : ''}>{v.date}</dt><dd>{v.name}</dd></div>)}</Facts></Split></Section>
      <Section><Split>
        <h2>Who can see it</h2>
        <div>
          {[['Conditions and history', 'Doctors treating you', shareConditions, setShareConditions], ['Vaccine records', 'Clinics and hospitals', shareVaccinations, setShareVaccinations], ['Emergency contact', 'Only in an emergency', shareEmergency, setShareEmergency]].map(([label, hint, val, setter]) => (
            <Switch key={label} type="button" role="switch" aria-checked={val} onClick={() => handleToggle(label, val, setter)}><span>{label}<small>{hint}</small></span><i aria-hidden="true" /></Switch>
          ))}
        </div>
      </Split></Section>
      <Section><Split>
        <div><h2>Show this at a clinic</h2><p style={{ color: C.grey }}>A sample code. No clinic can read it yet.</p></div>
        <div><img src="https://api.qrserver.com/v1/create-qr-code/?size=440x440&data=HP_RAHUL&color=14110F&bgcolor=FCF8F3" alt="Sample QR code" width="220" height="220" style={{ display: 'block' }} /></div>
      </Split></Section>
    </CommunityLayout>
  );
}
