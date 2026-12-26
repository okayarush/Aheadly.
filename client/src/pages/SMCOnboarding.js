import React from 'react';
import { useNavigate } from 'react-router-dom';
import Welcome from '../cue/Welcome';

export default function SMCOnboarding() {
  const navigate = useNavigate();
  // The assistant only exists on pages with the sidebar, so open the map first.
  const assistant = () => { navigate('/digital-twin'); setTimeout(() => window.dispatchEvent(new CustomEvent('aheadly-open-copilot')), 500); };
  const tasks = [
    { t: 'Ward map', d: 'See every ward’s score and what is driving it.', go: () => navigate('/digital-twin') },
    { t: 'Action planner', d: 'Choose actions and compare the score before and after.', go: () => navigate('/intervention-planner') },
    { t: 'Forecast and replay', d: 'Check where the next outbreak is likely, or replay one day by day.', go: () => navigate('/FutureOverview') },
    { t: 'Policy brief', d: 'Print one page for one ward, ready for sign-off.', go: () => navigate('/policy-brief') },
    { t: 'Assistant', d: 'Ask about the ward you are looking at.', go: assistant },
    { t: 'Data sources', d: 'Check where each number comes from.', go: () => navigate('/data-sources') },
  ];
  return <Welcome title="Know which ward to help first" text="For municipal health officers, ward officers and city leaders in Solapur." cta="Open the ward map" onEnter={() => navigate('/digital-twin')} tasks={tasks} />;
}
