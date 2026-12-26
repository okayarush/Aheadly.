import React, { useState } from 'react';
import styled from 'styled-components';
import toast from 'react-hot-toast';
import CommunityLayout from '../components/layout/CommunityLayout';
import { TbAlertCircle, TbCalendarDue, TbHeartbeat, TbPhoneCall, TbVaccine } from 'react-icons/tb';
import { T } from '../cue/theme';
import WardShape from '../cue/WardShape';
import { PageHead, Panel, Section } from '../cue/Page';
import { Switch } from '../cue/Form';
import { IllustrativeTag } from '../cue/ui';
import { wardNo } from '../cue/map/wardModel';

const DEMO_PROFILE = { name: 'Rahul Patil', age: 38, gender: 'Male', bloodGroup: 'B+', ward: 'Sector-12', allergies: 'None', conditions: 'Hypertension', emergency: 'Aditi Patil, 98765-XXXXX' };
const VACCINATIONS = [{ name: 'COVID-19 booster', status: 'done', date: 'December 2024' }, { name: 'Hepatitis B', status: 'done', date: 'Complete' }, { name: 'Influenza', status: 'due', date: 'Due April 2026' }];

/* A pass, like the ones people keep in a phone wallet. */
const Pass = styled.article`position: relative; overflow: hidden; border-radius: 28px; padding: 26px; color: #fff; background: #0B4DA2; box-shadow: inset 0 1px 0 rgba(255,255,255,.22), var(--t-lift-up); display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 24px; align-items: end; > .w { position: absolute; right: -40px; top: -70px; opacity: .2; pointer-events: none; } > * { position: relative; } h2 { font-size: 34px !important; font-weight: 700 !important; letter-spacing: -.032em !important; line-height: 1.08 !important; margin: 40px 0 18px !important; } .k { font-size: 14px; font-weight: 600; } dl { display: flex; flex-wrap: wrap; gap: 12px 34px; } dt { font-size: 13px; color: #D6E6FA; } dd { font-size: 17px; font-weight: 600; } .qr { background: #fff; border-radius: 17px; padding: 11px; text-align: center; font-size: 12px; line-height: 1.35; color: #1D1D1F; } @media (max-width: 640px) { > .w { opacity: .12; top: auto; bottom: -110px; right: -150px; } grid-template-columns: minmax(0, 1fr); padding: 20px; .qr { justify-self: start; } }`;
const Pair = styled.div`display: grid; grid-template-columns: repeat(auto-fit, minmax(min(340px, 100%), 1fr)); gap: 12px;`;
const Facts = styled.ul`list-style: none; li { display: grid; grid-template-columns: 40px minmax(0, 1fr); gap: 14px; align-items: center; padding: 11px 0; font-size: 15px; font-weight: 500; line-height: 1.35; } li + li { border-top: 1px solid ${T.line}; } i { width: 40px; height: 40px; border-radius: 12px; display: grid; place-items: center; background: ${T.actionSoft}; color: ${T.action}; } i.due { background: ${T.warn}; color: ${T.ink}; } small { display: block; font-size: 13px; font-weight: 400; color: ${T.grey}; }`;

export default function HealthPassport() {
  const [shareConditions, setShareConditions] = useState(true); const [shareVaccinations, setShareVaccinations] = useState(true); const [shareEmergency, setShareEmergency] = useState(false);
  const handleToggle = (label, val, setter) => { setter(!val); toast(!val ? `${label}: shared` : `${label}: private`); };
  const P = DEMO_PROFILE;
  return (
    <CommunityLayout>
      <PageHead><h1>Health record</h1><p>Personal details, vaccinations and sharing permissions.</p><div className="tags"><IllustrativeTag>Sample person</IllustrativeTag></div></PageHead>
      <Section><Pass aria-label="Sample health record"><div className="w"><WardShape id={P.ward} color="#FFFFFF" size={420} style={{ filter: 'none' }} /></div>
        <div><div className="k">CUE health record<span data-fine>, sample</span></div><h2>{P.name}</h2><dl>{[['Age', `${P.age} years`], ['Gender', P.gender], ['Ward', wardNo(P.ward)], ['Blood group', P.bloodGroup]].map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl></div>
        <div className="qr"><img src="https://api.qrserver.com/v1/create-qr-code/?size=440x440&data=HP_RAHUL&color=16283A&bgcolor=FFFFFF" alt="Sample QR code" width="124" height="124" style={{ display: 'block', margin: '0 auto 6px' }} /><span data-fine>Sample code. Clinics<br />cannot read it.</span></div></Pass></Section>
      <Section><Pair>
        <Panel><header><h2>Emergency information</h2></header><div className="in"><Facts>{[[TbAlertCircle, 'Allergies', P.allergies], [TbHeartbeat, 'Conditions', P.conditions], [TbPhoneCall, 'Emergency contact', P.emergency]].map(([I, a, b]) => <li key={a}><i><I size={21} aria-hidden="true" /></i><span><small>{a}</small>{b}</span></li>)}</Facts></div></Panel>
        <Panel><header><h2>Vaccinations</h2></header><div className="in"><Facts>{VACCINATIONS.map((v) => <li key={v.name}><i className={v.status}>{v.status === 'due' ? <TbCalendarDue size={21} aria-hidden="true" /> : <TbVaccine size={21} aria-hidden="true" />}</i><span>{v.name}<small>{v.date}</small></span></li>)}</Facts></div></Panel>
      </Pair></Section>
      <Section><Panel><header><h2>Sharing permissions</h2></header><div className="in" style={{ paddingTop: 6, paddingBottom: 8 }}>
        {[['Conditions and history', 'Doctors treating you', shareConditions, setShareConditions], ['Vaccine records', 'Clinics and hospitals', shareVaccinations, setShareVaccinations], ['Emergency contact', 'Only in an emergency', shareEmergency, setShareEmergency]].map(([label, hint, val, setter]) => (
          <Switch key={label} type="button" role="switch" aria-checked={val} onClick={() => handleToggle(label, val, setter)}><span>{label}<small>{hint}</small></span><i aria-hidden="true" /></Switch>
        ))}
      </div></Panel></Section>
    </CommunityLayout>
  );
}
