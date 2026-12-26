import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { FiArrowLeft, FiArrowRight, FiArrowUpRight } from 'react-icons/fi';
import CommunityLayout from '../components/layout/CommunityLayout';
import { wardData } from '../data/unifiedHealthData';
import { C } from '../cue/tokens';
import Logo from '../cue/Logo';
import { Choice, Choices, Field, Input, Select } from '../cue/Form';
import { Button, IllustrativeTag, NumberTicker, RiskBadge } from '../cue/ui';
import { wardById, wardNo } from '../cue/map/wardModel';

const Full = styled.div`min-height: 100%; background: ${C.cream}; padding: 0 28px 40px; display: flex; flex-direction: column; .bar { height: 72px; display: flex; align-items: center; justify-content: space-between; a:last-child { color: ${C.ink}; font-size: 14px; font-weight: 700; padding: 12px 0; text-underline-offset: 4px; } } .steps { height: 6px; background: ${C.line}; } .steps i { display: block; height: 100%; background: ${C.orange}; transform-origin: left; transition: transform 520ms cubic-bezier(.16,1,.3,1); }
  form { flex: 1; max-width: 640px; width: 100%; padding-top: 9vh; } h1 { font-size: clamp(42px, 8vw, 104px); font-weight: 900; letter-spacing: -0.065em; line-height: .9; margin: 0 0 32px; } .note { font-size: 15px; line-height: 1.5; color: ${C.grey}; margin-top: 12px; } .go { display: flex; gap: 10px; margin-top: 32px; }
  @media (max-width: 640px) { padding: 0 16px 32px; }`;
const Top = styled.header`background: ${C.ink}; color: ${C.cream}; padding: 40px 28px 44px; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 28px 48px; align-items: end; h1 { font-size: clamp(42px, 7.6vw, 112px); font-weight: 900; letter-spacing: -0.065em; line-height: .9; margin: 0; overflow-wrap: anywhere; } p { font-size: 18px; line-height: 1.45; color: #D9D1C7; margin-top: 18px; max-width: 42ch; } .score { display: flex; align-items: flex-end; gap: 16px; } .n { font-size: clamp(96px, 12vw, 180px); font-weight: 900; letter-spacing: -0.08em; line-height: .76; } .m { display: grid; gap: 8px; justify-items: start; font-size: 14px; font-weight: 700; } @media (max-width: 800px) { grid-template-columns: minmax(0, 1fr); padding: 28px 16px 32px; }`;
const Alert = styled.div`background: ${C.orange}; color: ${C.ink}; padding: 18px 28px; display: flex; flex-wrap: wrap; gap: 8px 20px; align-items: center; justify-content: space-between; font-size: 17px; font-weight: 700; line-height: 1.35; @media (max-width: 800px) { padding: 16px; }`;
const Act = styled.button`&& { width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 20px; padding: 26px 28px; min-height: 84px; background: none; border: 0; border-bottom: 1px solid ${C.line}; text-align: left; cursor: pointer; color: ${C.ink}; font-size: clamp(28px, 4vw, 60px); font-weight: 900; letter-spacing: -0.055em; line-height: 1; transition: background 160ms, padding 260ms cubic-bezier(.16,1,.3,1); } &&:hover { background: ${C.ink}; color: ${C.cream}; padding-left: 40px; } &&.sos { color: ${C.redDeep}; } &&.sos:hover { background: ${C.redDeep}; color: #fff; } svg { width: 30px; height: 30px; flex: none; } @media (max-width: 800px) { && { padding: 20px 16px; } }`;

const LANGS = [['mr', 'मराठी'], ['hi', 'हिंदी'], ['en', 'English']];
const HEAD = ['What is your name?', 'Where do you live?', 'Which language?'];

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
        <div className="bar"><Link to="/" aria-label="CUE home"><Logo height={26} /></Link><Link to="/">Change role</Link></div>
        <div className="steps" role="progressbar" aria-label="Setup" aria-valuemin={1} aria-valuemax={3} aria-valuenow={step}><i style={{ transform: `scaleX(${step / 3})` }} /></div>
        <AnimatePresence mode="wait">
          <motion.form key={step} onSubmit={next} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}>
            <h1>{HEAD[step - 1]}</h1>
            {step === 1 && <Field><label htmlFor="cu-name">First name is enough</label><Input id="cu-name" type="text" autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} autoFocus /><p className="note">Saved only in this browser.</p></Field>}
            {step === 2 && <Field><label htmlFor="cu-ward">Ward</label><Select id="cu-ward" value={ward} onChange={(e) => setWard(e.target.value)}>{Object.values(wardData).map((w) => <option key={w.id} value={w.id}>{wardNo(w.displayName || w.name)}</option>)}</Select></Field>}
            {step === 3 && <Field role="group" aria-label="Language"><Choices>{LANGS.map(([k, t]) => <Choice key={k} type="button" lang={k} aria-pressed={lang === k} onClick={() => setLang(k)}>{t}</Choice>)}</Choices><p className="note">We save your choice. These pages are in English only for now.</p></Field>}
            <div className="go">{step > 1 && <Button type="button" $v="line" onClick={() => setStep(step - 1)}><FiArrowLeft aria-hidden="true" /> Back</Button>}<Button type="submit" disabled={!ready}>{step < 3 ? 'Next' : 'Finish'} <FiArrowRight aria-hidden="true" /></Button></div>
          </motion.form>
        </AnimatePresence>
      </Full>
    );
  }

  const w = wardById[userProfile.ward] || wardById['Sector-12'];
  const hot = w.hri >= 65;
  return (
    <CommunityLayout>
      <Top>
        <div><h1>Hello, {userProfile.name.trim().split(' ')[0]}</h1><p>{w.no}{w.label && `, ${w.label}`}. The score shows how much health risk your ward faces. Lower is better.</p></div>
        <div className="score"><span className="n"><NumberTicker value={w.hri} duration={800} /></span><span className="m">out of 100<RiskBadge level={w.level} /><IllustrativeTag ink /></span></div>
      </Top>
      {hot && <Alert role="note"><span>Dengue risk is up in {w.no}. Empty any standing water at home today.</span><IllustrativeTag>Illustrative alert</IllustrativeTag></Alert>}
      <Act type="button" onClick={() => navigate('/community-sanitation')}>Report a problem <FiArrowUpRight aria-hidden="true" /></Act>
      <Act type="button" onClick={() => navigate('/community-symptoms')}>Check symptoms <FiArrowUpRight aria-hidden="true" /></Act>
      <Act type="button" onClick={() => navigate('/vaccinations')}>Family vaccines <FiArrowUpRight aria-hidden="true" /></Act>
      <Act type="button" className="sos" onClick={() => navigate('/sos')}>Emergency <FiArrowUpRight aria-hidden="true" /></Act>
    </CommunityLayout>
  );
}
