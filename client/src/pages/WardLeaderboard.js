import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { FiArrowRight } from 'react-icons/fi';
import CommunityLayout from '../components/layout/CommunityLayout';
import { wardData } from '../data/unifiedHealthData';
import { C } from '../cue/tokens';
import { Lead, Rows, Section, Split } from '../cue/Page';
import { savedWard } from '../cue/Form';
import { Button, IllustrativeTag, NumberTicker } from '../cue/ui';
import { wardById, wardNo } from '../cue/map/wardModel';

const Hero = styled.header`background: ${C.ink}; color: ${C.cream}; padding: 40px 28px 44px; h1 { font-size: clamp(24px, 3vw, 40px); font-weight: 900; letter-spacing: -0.045em; margin: 0; } .n { font-size: clamp(150px, 27vw, 420px); font-weight: 900; letter-spacing: -0.08em; line-height: .76; margin: 30px 0 28px -0.04em; } p { font-size: 18px; line-height: 1.45; max-width: 46ch; color: #D9D1C7; margin-bottom: 16px; } @media (max-width: 640px) { padding: 28px 16px 34px; }`;
const Board = styled.ol`list-style: none; padding: 0; margin: 28px 0 0; li { display: grid; grid-template-columns: 56px minmax(0, 260px) minmax(0, 1fr) 48px; gap: 16px; align-items: center; min-height: 52px; border-top: 1px solid ${C.line}; font-size: 17px; font-weight: 700; } b { font-size: 24px; font-weight: 900; letter-spacing: -0.05em; } i { display: block; height: 14px; background: ${C.grey}; transform-origin: left; animation: g 800ms cubic-bezier(.16,1,.3,1) both; } @keyframes g { from { transform: scaleX(0); } } span:last-child { text-align: right; font-variant-numeric: tabular-nums; } small { display: block; font-size: 14px; font-weight: 500; color: ${C.grey}; } li.me { background: ${C.orange}; padding: 0 12px; margin: 0 -12px; } li.me i { background: ${C.ink}; } li.me small { color: ${C.ink}; } @media (max-width: 640px) { li { grid-template-columns: 40px minmax(0, 1fr) 72px 34px; gap: 10px; font-size: 16px; padding: 8px 0; } }`;

export default function WardLeaderboard() {
  const navigate = useNavigate();
  const userWardId = savedWard();
  // Lower risk means a higher place.
  const ranked = useMemo(() => Object.values(wardData).map((w) => ({ id: w.id, score: Math.round(100 - w.hri.total) })).sort((a, b) => b.score - a.score || a.id.localeCompare(b.id)), []);
  const userRank = ranked.findIndex((w) => w.id === userWardId) + 1;
  const ideas = [['Report garbage and standing water', 'Both raise the risk in your ward.', '/community-sanitation', 'Report a problem'], ['Finish your family’s vaccines', 'Covered homes protect the ones next door.', '/vaccinations', 'See vaccines'], ['Check a fever early', 'Early care stops a cluster from growing.', '/community-symptoms', 'Check symptoms']];
  return (
    <CommunityLayout>
      <Hero><h1>{wardNo(userWardId)} is in place</h1><div className="n"><NumberTicker value={userRank} duration={900} /></div><p>Out of 16 wards, with the lowest health risk first.</p><IllustrativeTag ink>Illustrative ranking</IllustrativeTag></Hero>
      <Section>
        <Split><h2>Move your ward up</h2><Rows>{ideas.map(([a, b, to, c]) => <li key={to}><h3>{a}</h3><p>{b}</p><Button $v="line" style={{ marginTop: 12 }} onClick={() => navigate(to)}>{c} <FiArrowRight aria-hidden="true" /></Button></li>)}</Rows></Split>
      </Section>
      <Section>
        <h2>All 16 wards</h2><Lead>The number is 100 minus the ward&apos;s risk score. Higher is healthier.</Lead>
        <Board>{ranked.map((w, i) => <li key={w.id} className={w.id === userWardId ? 'me' : ''}><b>{i + 1}</b><span>{wardNo(w.id)}<small>{(wardById[w.id] || {}).label}</small></span><i style={{ width: `${w.score}%`, animationDelay: `${i * 30}ms` }} /><span>{w.score}</span></li>)}</Board>
      </Section>
    </CommunityLayout>
  );
}
