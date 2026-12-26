import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import { useNavigate } from 'react-router-dom';
import CommunityLayout from '../components/layout/CommunityLayout';
import { wardData } from '../data/unifiedHealthData';
import { RISK } from '../cue/tokens';
import { TbAlertTriangle, TbId, TbMap2, TbMessageReport, TbPhoneCall, TbStethoscope, TbVaccine } from 'react-icons/tb';
import { T } from '../cue/theme';
import PortalBar from '../cue/PortalBar';
import WardShape from '../cue/WardShape';
import { RiskScale } from '../cue/glass';
import { Tile, Tiles } from '../cue/Welcome';
import { Choice, Choices, Field, Input, Select } from '../cue/Form';
import { PageHead, Panel, Section } from '../cue/Page';
import { Button, IllustrativeTag, RiskBadge } from '../cue/ui';
import { wardById, wardName, wardNo } from '../cue/map/wardModel';

const Full = styled.div`min-height: 100%; form { max-width: 520px; width: calc(100% - 32px); margin: clamp(28px, 9vh, 96px) auto 40px; padding: 30px; border-radius: 28px; background: ${T.surface}; box-shadow: var(--t-lift-up); animation: cueRise 520ms cubic-bezier(.2,.8,.2,1) backwards; } h1 { font-size: 30px; font-weight: 700; letter-spacing: -.028em; margin: 4px 0 22px; } .prog { display: flex; gap: 5px; margin-bottom: 20px; i { flex: 1; height: 5px; border-radius: 3px; background: ${T.line}; transition: background 260ms; } i.on { background: ${T.btn}; } } .step { font-size: 14px; color: ${T.grey}; } .in { animation: cueRise 340ms cubic-bezier(.2,.8,.2,1) backwards; } .note { font-size: 14px; line-height: 1.5; color: ${T.grey}; margin-top: 9px; } .go { display: flex; gap: 10px; margin-top: 26px; } .go > :last-child { flex: 1; } @media (max-width: 640px) { form { padding: 22px 18px; } }`;
const Alert = styled.div`background: ${T.warn}; box-shadow: inset 0 0 0 1px ${T.warnLine}; border-radius: 18px; padding: 14px 18px; font-size: 15px; line-height: 1.45; display: flex; flex-wrap: wrap; gap: 8px 14px; align-items: center; margin-top: 12px; > span:nth-child(2) { flex: 1 1 260px; font-weight: 500; }`;
const Mine = styled(Panel)`display: flex; flex-wrap: wrap; align-items: center; gap: 12px 34px; padding: 22px 28px; border-radius: 26px; .m { flex: 1 1 320px; min-width: 0; } .l { font-size: 15px; font-weight: 600; } .v { display: flex; align-items: baseline; gap: 9px; margin-top: 4px; font-size: 15px; color: ${T.grey}; } .v b { font-size: 60px; font-weight: 700; letter-spacing: -.05em; line-height: 1; color: ${T.ink}; } .v > :last-child { align-self: center; margin-left: auto; } .p { font-size: 14px; line-height: 1.5; color: ${T.grey}; margin-top: 34px; } @media (max-width: 640px) { padding: 18px; }`;

const SERVICES = [['/community-sanitation', 'Report a sanitation issue', 'Garbage, open drains or standing water.', TbMessageReport], ['/community-symptoms', 'Symptom guidance', 'General advice on when to visit a clinic.', TbStethoscope], ['/vaccinations', 'Vaccination records', 'Doses received, due and overdue.', TbVaccine], ['/leaderboard', 'Ward health status', 'Risk level for every ward.', TbMap2], ['/health-passport', 'Health record', 'Personal details and sharing permissions.', TbId], ['/sos', 'Emergency contacts', 'Call 108 for an ambulance.', TbPhoneCall]];
const LANGS = [['mr', 'मराठी'], ['hi', 'हिंदी'], ['en', 'English']];
const HEAD = ['Your name', 'Your ward', 'Preferred language'];

export default function CommunityOnboarding() {
  const navigate = useNavigate();
  const [userProfile, setUserProfile] = useState(null);
  const [step, setStep] = useState(1);
  const [name, setName] = useState(''); const [ward, setWard] = useState('Sector-12'); const [lang, setLang] = useState('');

  useEffect(() => { const saved = localStorage.getItem('aheadly_community_user'); if (saved) setUserProfile(JSON.parse(saved)); }, []);

  const handleComplete = () => { const profile = { name, ward, lang }; localStorage.setItem('aheadly_community_user', JSON.stringify(profile)); setUserProfile(profile); };
  const ready = step === 1 ? !!name.trim() : step === 2 ? true : !!lang;
  const next = (e) => { e.preventDefault(); if (!ready) return; if (step < 3) setStep(step + 1); else handleComplete(); };

  if (!userProfile) {
    return (
      <Full>
        <PortalBar />
          <form onSubmit={next}>
            <div className="prog" aria-hidden="true">{[1, 2, 3].map((n) => <i key={n} className={n <= step ? 'on' : ''} />)}</div><div className="in" key={step}><p className="step">Step {step} of 3</p><h1>{HEAD[step - 1]}</h1>
            {step === 1 && <Field><label htmlFor="cu-name">First name</label><Input id="cu-name" type="text" autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} autoFocus /><p className="note">Saved only in this browser.</p></Field>}
            {step === 2 && <Field><label htmlFor="cu-ward">Ward</label><Select id="cu-ward" value={ward} onChange={(e) => setWard(e.target.value)}>{Object.values(wardData).map((w) => <option key={w.id} value={w.id}>{wardNo(w.displayName || w.name)}</option>)}</Select></Field>}
            {step === 3 && <Field role="group" aria-label="Language"><Choices>{LANGS.map(([k, t]) => <Choice key={k} type="button" lang={k} aria-pressed={lang === k} onClick={() => setLang(k)}>{t}</Choice>)}</Choices><p className="note">These pages are currently in English only.</p></Field>}
            </div><div className="go">{step > 1 && <Button type="button" $v="line" onClick={() => setStep(step - 1)}>Back</Button>}<Button type="submit" disabled={!ready}>{step < 3 ? 'Continue' : 'Save and open portal'}</Button></div>
          </form>
      </Full>
    );
  }

  const w = wardById[userProfile.ward] || wardById['Sector-12'];
  const hot = w.hri >= 65;
  return (
    <CommunityLayout>
      <PageHead><h1>Residents’ portal</h1><p>Services for {userProfile.name.trim().split(' ')[0]} in {wardName(w.id)}.</p></PageHead>
      <Section>
        <Mine as="div"><WardShape id={w.id} color={RISK[w.level].color} size={176} /><div className="m"><div className="l">Health Risk Index, {w.no}</div><div className="v"><b>{w.hri}</b>out of 100<RiskBadge level={w.level}>{RISK[w.level].word} risk</RiskBadge></div><RiskScale value={w.hri} level={w.level} /><p className="p">Lower is better.<span data-fine> This is an illustrative figure, not a live record.</span></p></div></Mine>
        {hot && <Alert role="note"><TbAlertTriangle size={24} aria-hidden="true" /><span>Dengue risk in {w.no} is high. Empty and cover any standing water at home.</span><IllustrativeTag>Illustrative notice</IllustrativeTag></Alert>}
        <h2 style={{ margin: '30px 0 14px' }}>Services</h2>
        <Tiles>{SERVICES.map(([to, t, d, I]) => <Tile key={to} Icon={I} title={t} text={d} bad={to === '/sos'} onClick={() => navigate(to)} />)}</Tiles>
      </Section>
    </CommunityLayout>
  );
}
