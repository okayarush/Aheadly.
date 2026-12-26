import React from 'react';
import { useNavigate } from 'react-router-dom';
import Welcome from '../cue/Welcome';
import { Rows, Section, Split } from '../cue/Page';
import { IllustrativeTag } from '../cue/ui';

const DAY = [
  ['Check your list', 'Your homes for the day, with the urgent ones first.'],
  ['Visit each home', 'Record symptoms, vaccines and living conditions.'],
  ['See the risk', 'The app marks a home as high risk when the signs add up, such as three people with fever and diarrhoea.'],
  ['Pass it on', 'One tap raises a high-risk home for the ward health officer.'],
  ['Track your progress', 'See how many homes are done and how many were flagged.'],
];

export default function ASHAOnboarding() {
  const navigate = useNavigate(); const go = () => navigate('/asha');
  const tasks = [
    { t: 'Home surveys', d: 'Your visits for today.', go },
    { t: 'Risk flags', d: 'Homes that need a second look.', go },
    { t: 'Ward coverage', d: 'Visited, waiting and flagged homes.', go },
    { t: 'My work', d: 'Homes covered and flags raised this month.', go },
  ];
  return (
    <Welcome title="Every door you knock on matters" text="For ASHA health workers. You can see what a satellite cannot: a fever in the family, a missed vaccine, water standing behind the house." cta="Start today’s visits" onEnter={go} tasks={tasks}>
      <Section>
        <Split><div><h2>How your day works</h2><div style={{ marginTop: 20 }}><IllustrativeTag>Demo homes and names</IllustrativeTag></div></div><Rows as="ol">{DAY.map(([a, b]) => <li key={a}><h3>{a}</h3><p>{b}</p></li>)}</Rows></Split>
      </Section>
    </Welcome>
  );
}
