import React, { useState } from 'react';
import styled from 'styled-components';
import toast from 'react-hot-toast';
import CommunityLayout from '../components/layout/CommunityLayout';
import { TbAlertTriangle, TbCalendarDue, TbCheck } from 'react-icons/tb';
import { T } from '../cue/theme';
import { PageHead, Rows, Section, Split } from '../cue/Page';
import { Button, IllustrativeTag } from '../cue/ui';
import { isPresent } from '../cue/present';

const Dose = styled.li`display: grid; grid-template-columns: 42px minmax(0, 1fr) auto; gap: 4px 15px; align-items: center; font-size: 15px; && { padding: 13px 0; } i { width: 42px; height: 42px; border-radius: 13px; display: grid; place-items: center; background: ${(p) => (p.$kind === 'done' ? T.actionSoft : p.$late ? T.bad : T.warn)}; color: ${(p) => (p.$kind === 'done' ? T.action : p.$late ? T.surface : T.ink)}; } b { font-weight: 600; } .d { font-size: 14px; font-weight: 500; color: ${(p) => (p.$late ? T.bad : T.ink)}; } .s { font-size: 13px; line-height: 1.45; color: ${T.grey}; } .k { font-size: 13px; font-weight: 500; } @media (max-width: 560px) { .k { grid-column: 2; } }`;
const Who = styled.button`&& { width: 100%; padding: 22px; border-radius: 24px; background: ${T.surface}; color: ${T.ink}; box-shadow: var(--t-lift); text-align: left; font: 400 14px/1.45 ${T.font}; transition: transform 280ms cubic-bezier(.2,.8,.2,1), box-shadow 220ms; } &&:hover { transform: translateY(-3px); box-shadow: var(--t-lift-up); } .t { display: flex; align-items: center; gap: 15px; } .a { width: 56px; height: 56px; border-radius: 50%; display: grid; place-items: center; background: ${T.btn}; color: #fff; font-size: 20px; font-weight: 650; } b { display: block; font-size: 19px; font-weight: 650; letter-spacing: -.015em; } .m { color: ${T.grey}; } .bar { display: flex; gap: 4px; margin: 20px 0 9px; } .bar i { flex: 1; height: 9px; border-radius: 5px; background: ${T.good}; } .bar i.due { background: none; box-shadow: inset 0 0 0 1.5px ${T.bad}; } .g { display: flex; justify-content: space-between; gap: 12px; font-weight: 500; } .g span:last-child { color: ${T.action}; font-weight: 600; }`;
const STATUS = { verified: 'Confirmed', pending: 'Not confirmed', scheduled: 'Scheduled' };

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

function Doses({ title, list, kind }) {
  if (!list.length) return null;
  return (
    <Section><Split><h2>{title}</h2><Rows>
      {list.map((v) => { const late = v.date.startsWith('Overdue'); const I = kind === 'done' ? TbCheck : late ? TbAlertTriangle : TbCalendarDue; return <Dose key={v.name} $kind={kind} $late={late}><i><I size={22} aria-hidden="true" /></i><div><b>{v.name}</b><div className="d">{v.date}</div>{v.source && <div className="s">{v.source}</div>}</div><span className="k">{STATUS[v.status]}</span></Dose>; })}
    </Rows></Split></Section>
  );
}

export default function VaccinationTracker() {
  const [selectedMember, setSelectedMember] = useState(null);
  const soon = (t) => toast(isPresent() ? `${t} is not available yet.` : `${t} is not available in this demonstration.`);
  const m = selectedMember;
  return (
    <CommunityLayout>
      {!m ? (
        <>
          <PageHead><h1>Vaccination records</h1><p>Doses received, due and overdue for each family member.</p><div className="tags"><IllustrativeTag>Sample family</IllustrativeTag></div></PageHead>
          <Section>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(320px, 100%), 1fr))', gap: 12 }}>{MOCK_FAMILY.map((x) => { const d = x.vaccines.completed.length; const u = x.vaccines.due.length; return <Who key={x.id} type="button" aria-label={`View record for ${x.name}, ${x.age}. ${d} received, ${u} due or overdue.`} onClick={() => setSelectedMember(x)}><div className="t"><span className="a">{x.name.split(' ').map((n) => n[0]).join('')}</span><div><b>{x.name}</b><span className="m">{x.age}</span></div></div><div className="bar" aria-hidden="true">{Array.from({ length: d + u }, (_, i) => <i key={i} className={i < d ? '' : 'due'} />)}</div><div className="g"><span>{d} received, {u} due or overdue</span><span>View record</span></div></Who>; })}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 18 }}><Button $v="line" onClick={() => soon('Adding a family member')}>Add family member</Button><Button $v="line" onClick={() => soon('The vaccination centre search')}>Find a vaccination centre</Button></div>
          </Section>
        </>
      ) : (
        <>
          <PageHead><Button $v="line" style={{ marginBottom: 14 }} onClick={() => setSelectedMember(null)}>Back to family list</Button><h1>{m.name}</h1><p>{m.age}</p><div className="tags"><IllustrativeTag>Sample record</IllustrativeTag></div></PageHead>
          <Doses title="Due or overdue" list={m.vaccines.due} /><Doses title="Upcoming" list={m.vaccines.upcoming} /><Doses kind="done" title="Received" list={m.vaccines.completed} />
        </>
      )}
    </CommunityLayout>
  );
}
