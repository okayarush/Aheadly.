import React, { useState } from 'react';
import styled from 'styled-components';
import toast from 'react-hot-toast';
import { FiArrowLeft, FiArrowRight, FiCheck, FiClock, FiMapPin, FiUserPlus } from 'react-icons/fi';
import CommunityLayout from '../components/layout/CommunityLayout';
import { C } from '../cue/tokens';
import { PageHead, Section, Split } from '../cue/Page';
import { Button, IllustrativeTag, NumberTicker } from '../cue/ui';

const Sum = styled.button`&& { width: 100%; background: ${C.ink}; color: ${C.cream}; border: 0; text-align: left; cursor: pointer; padding: 40px 28px; display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 24px 40px; align-items: end; } .n { font-size: clamp(120px, 20vw, 300px); font-weight: 900; letter-spacing: -0.08em; line-height: .76; } .t { font-size: clamp(20px, 2.4vw, 34px); font-weight: 800; letter-spacing: -0.04em; line-height: 1.1; } .bar { display: flex; gap: 4px; margin-top: 20px; } .bar i { flex: 1; height: 16px; background: ${C.ink3}; } .bar i.on { background: ${C.orange}; } svg { width: 34px; height: 34px; transition: transform 260ms cubic-bezier(.16,1,.3,1); } &:hover svg { transform: translateX(6px); } @media (max-width: 700px) { && { grid-template-columns: minmax(0, 1fr) auto; padding: 28px 16px; } .t { grid-column: 1 / -1; grid-row: 2; } }`;
const Person = styled.button`&& { width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 20px; padding: 24px 0; min-height: 88px; background: none; border: 0; border-top: 2px solid ${C.ink}; text-align: left; cursor: pointer; color: ${C.ink}; transition: background 160ms, padding 240ms cubic-bezier(.16,1,.3,1); } &&:hover { background: ${C.cream2}; padding-left: 14px; padding-right: 14px; } b { display: block; font-size: clamp(26px, 4vw, 54px); font-weight: 900; letter-spacing: -0.055em; line-height: 1; } span span { display: block; font-size: 16px; color: ${C.grey}; margin-top: 8px; } svg { width: 26px; height: 26px; flex: none; }`;
const Dose = styled.li`display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 4px 20px; align-items: start; padding: 18px 0; border-top: 1px solid ${C.line}; b { font-size: 20px; font-weight: 800; letter-spacing: -0.03em; line-height: 1.2; } .d { font-size: 16px; font-weight: 700; margin-top: 4px; color: ${(p) => (p.$late ? C.redDeep : C.ink)}; } .s { font-size: 15px; line-height: 1.45; color: ${C.grey}; margin-top: 3px; } .k { display: inline-flex; align-items: center; gap: 6px; font-size: 14px; font-weight: 700; padding: 6px 9px; border: 1.5px solid ${C.ink}; } .k.verified { background: ${C.ink}; color: ${C.cream}; }`;
const STATUS = { verified: ['Confirmed', FiCheck], pending: ['Not confirmed', FiClock], scheduled: ['Planned', FiClock] };

const MOCK_FAMILY = [
  {
    id: 'priya',
    name: 'Priya Deshmukh',
    age: '34 yrs',
    vaccines: {
      completed: [
        { name: 'COVID-19 Booster (3rd Dose)', date: '18 Jan 2025', status: 'verified', source: 'PHC Hadapsar, synced via ABHA' },
        { name: 'Hepatitis B (Series Complete)', date: '04 Mar 2024', status: 'verified', source: 'Sassoon General Hospital' },
        { name: 'MMR (Adult)', date: '11 Aug 2022', status: 'pending', source: 'Self-reported, Awaiting clinic confirmation' },
        { name: 'COVID-19 (2nd Dose)', date: '09 Sep 2021', status: 'verified', source: 'PHC Wanowrie, CoWIN synced' },
      ],
      due: [
        { name: 'Tdap (Tetanus-Diphtheria-Pertussis)', date: 'Due in 14 days', status: 'scheduled', source: 'Reminder set by ASHA worker Sunita Kadam' },
      ],
      upcoming: [
        { name: 'Annual Influenza (Flu) Vaccine', date: 'Oct 2026', status: 'scheduled', source: 'Recommended by NHP seasonal schedule' },
        { name: 'Hepatitis A (Booster)', date: 'Mar 2027', status: 'scheduled', source: 'Recommended, 3-yr cycle' },
      ]
    }
  },
  {
    id: 'ananya',
    name: 'Ananya Deshmukh',
    age: '6 yrs',
    vaccines: {
      completed: [
        { name: 'BCG (Birth Dose)', date: '02 Sep 2019', status: 'verified', source: 'KEM Hospital, linked to birth record' },
        { name: 'OPV (Pulse Polio)', date: '15 Jan 2020', status: 'verified', source: 'Anganwadi Centre #47, Bibwewadi' },
        { name: 'DPT Primary Series', date: '10 Mar 2020', status: 'verified', source: 'PHC Bibwewadi, HMIS synced' },
        { name: 'MMR (1st Dose)', date: '22 Sep 2020', status: 'verified', source: 'PHC Bibwewadi' },
        { name: 'Typhoid (3yr dose)', date: '05 Dec 2022', status: 'pending', source: 'Self-reported, Parent log, Unverified' },
      ],
      due: [
        { name: 'Typhoid (6yr booster)', date: 'Due in 6 weeks', status: 'scheduled', source: 'ASHA worker follow-up pending' },
        { name: 'DPT Booster (5–6 yr)', date: 'Overdue by 2 yrs', status: 'pending', source: 'Missed, no clinic record found' },
      ],
      upcoming: [
        { name: 'Varicella Booster (2nd Dose)', date: 'Sep 2025', status: 'scheduled', source: 'Recommended, IAP 2025 schedule' },
        { name: 'HPV (11–12 yr, 1st Dose)', date: 'Sep 2031', status: 'scheduled', source: 'NHP adolescent schedule' },
      ]
    }
  }
];

function Doses({ title, list }) {
  if (!list.length) return null;
  return (
    <Section><Split><h2>{title}</h2><ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
      {list.map((v) => { const [t, I] = STATUS[v.status]; return <Dose key={v.name} $late={v.date.startsWith('Overdue')}><div><b>{v.name}</b><div className="d">{v.date}</div>{v.source && <div className="s">{v.source}</div>}</div><span className={`k ${v.status}`}><I aria-hidden="true" />{t}</span></Dose>; })}
    </ul></Split></Section>
  );
}

export default function VaccinationTracker() {
  const [view, setView] = useState('landing'); const [selectedMember, setSelectedMember] = useState(MOCK_FAMILY[0]);
  const handleMemberSelect = (member) => { setSelectedMember(member); setView('timeline'); };
  const soon = (t) => toast(`${t} is not part of this demo yet`);
  return (
    <CommunityLayout>
      {view !== 'timeline' && <PageHead><h1>Never miss a dose</h1><p>See what your family has had, what is due and what comes next.</p><div className="tags"><IllustrativeTag>Sample family</IllustrativeTag></div></PageHead>}
      {view === 'landing' && <Sum type="button" onClick={() => setView('members')}><span className="n"><NumberTicker value={4} duration={700} /></span><span className="t">of 6 recommended vaccines are up to date. See the family.<span className="bar" aria-hidden="true">{[1, 2, 3, 4, 5, 6].map((n) => <i key={n} className={n <= 4 ? 'on' : ''} />)}</span></span><FiArrowRight aria-hidden="true" /></Sum>}
      {view === 'members' && (
        <Section $tight>
          <Button $v="line" style={{ marginBottom: 24 }} onClick={() => setView('landing')}><FiArrowLeft aria-hidden="true" /> Summary</Button>
          {MOCK_FAMILY.map((m) => <Person key={m.id} type="button" onClick={() => handleMemberSelect(m)}><span><b>{m.name}</b><span>{m.age}, {m.vaccines.due.length} due</span></span><FiArrowRight aria-hidden="true" /></Person>)}
          <Button $v="line" style={{ marginTop: 20 }} onClick={() => soon('Adding a person')}><FiUserPlus aria-hidden="true" /> Add a person</Button>
        </Section>
      )}
      {view === 'timeline' && (
        <>
          <PageHead><Button $v="line" style={{ marginBottom: 24 }} onClick={() => setView('members')}><FiArrowLeft aria-hidden="true" /> Family</Button><h1>{selectedMember.name}</h1><p>{selectedMember.age}</p><div className="tags"><IllustrativeTag>Sample record</IllustrativeTag></div></PageHead>
          <Doses title="Due or overdue" list={selectedMember.vaccines.due} /><Doses title="Coming up" list={selectedMember.vaccines.upcoming} /><Doses title="Done" list={selectedMember.vaccines.completed} />
        </>
      )}
      <Section $tight><Button $v="ink" onClick={() => soon('The centre finder')}><FiMapPin aria-hidden="true" /> Find a vaccination centre</Button></Section>
    </CommunityLayout>
  );
}
