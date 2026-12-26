import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FiClipboard, FiFileText, FiGrid, FiMap, FiMessageSquare, FiTrendingUp } from 'react-icons/fi';
import { TbBuildingCommunity } from 'react-icons/tb';
import Welcome from '../cue/Welcome';
import { openAsk } from '../cue/ask/open';

export default function SMCOnboarding() {
  const navigate = useNavigate(); const to = (p) => () => navigate(p);
  // The assistant only exists on pages with the sidebar, so open the overview first.
  const assistant = () => { navigate('/overview'); openAsk(); };
  return <Welcome Icon={TbBuildingCommunity} title="Municipal officers’ portal" text="For municipal commissioners, health officers and ward officers. Monitor health risk by ward, plan interventions and prepare briefs for approval." cta="Open city overview" onEnter={to('/overview')} tasks={[
    { Icon: FiGrid, t: 'City overview', d: 'All 16 wards ranked by health risk, with reported cases and data status.', go: to('/overview') },
    { Icon: FiMap, t: 'Ward risk map', d: 'Health, environment and sanitation indicators on a ward map.', go: to('/digital-twin') },
    { Icon: FiTrendingUp, t: 'Outbreak forecast', d: 'Likelihood of an outbreak by ward over 7 or 14 days.', go: to('/FutureOverview') },
    { Icon: FiClipboard, t: 'Intervention planning', d: 'Evidence, resources and projected outcome for each recommended intervention.', go: to('/intervention-planner') },
    { Icon: FiFileText, t: 'Ward briefs', d: 'A printable brief for one ward, and public advisories.', go: to('/policy-brief') },
    { Icon: FiMessageSquare, t: 'Ask CUE', d: 'Ask anything and get a short answer, with the ward data behind it.', go: assistant },
  ]} />;
}
