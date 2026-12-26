import React from 'react';
import { useNavigate } from 'react-router-dom';
import { TbClipboardList, TbFlag, TbHomeHeart, TbReport, TbRoute } from 'react-icons/tb';
import Welcome from '../cue/Welcome';
import { Rows, Section, Split } from '../cue/Page';
import { IllustrativeTag } from '../cue/ui';

const DAY = [
  ['Review the visit list', 'Your homes for the day, with the urgent ones first.'],
  ['Visit each home', 'Record symptoms, vaccines and living conditions.'],
  ['Review the risk result', 'The app marks a home as high risk when several signs appear together, such as three people with fever and diarrhoea.'],
  ['Refer the home', 'High-risk homes are referred to the ward health officer.'],
  ['Review progress', 'Homes visited, pending and flagged.'],
];

export default function ASHAOnboarding() {
  const navigate = useNavigate(); const go = () => navigate('/asha');
  const tasks = [
    { Icon: TbClipboardList, t: 'Household surveys', d: 'Your visits for today.', go },
    { Icon: TbFlag, t: 'Risk flags', d: 'Homes that need a follow-up visit.', go },
    { Icon: TbRoute, t: 'Ward coverage', d: 'Visited, waiting and flagged homes.', go },
    { Icon: TbReport, t: 'Work record', d: 'Homes covered and referrals made this month.', go },
  ];
  return (
    <Welcome Icon={TbHomeHeart} title="ASHA field portal" text="For ASHA health workers. Complete household surveys, record symptoms and refer high-risk homes to the ward health officer." cta="Open today’s visits" onEnter={go} tasks={tasks}>
      <Section>
        <Split><div><h2>Daily workflow</h2><div style={{ marginTop: 20 }}><IllustrativeTag>Sample homes and names</IllustrativeTag></div></div><Rows as="ol">{DAY.map(([a, b]) => <li key={a}><h3>{a}</h3><p>{b}</p></li>)}</Rows></Split>
      </Section>
    </Welcome>
  );
}
