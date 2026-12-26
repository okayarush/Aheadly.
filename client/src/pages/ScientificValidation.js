import React from 'react';
import styled from 'styled-components';
import { FiArrowUpRight } from 'react-icons/fi';
import { TbBuildingHospital, TbRipple, TbSunHigh, TbUsers } from 'react-icons/tb';
import { T } from '../cue/theme';
import { Mosquito } from '../cue/glass/icons';
import Evidence from '../cue/Evidence';
import { Lead, PageHead, Panel, Rows, Section, Split } from '../cue/Page';

const EVIDENCE = [
  { t: 'Weather changes precede dengue by 1 to 16 weeks', f: 'Temperature and rainfall change before dengue cases do.', m: 'Warm, wet weather speeds up Aedes larvae and helps adult mosquitoes live longer.', u: 'https://www.diva-portal.org/smash/get/diva2:615782/FULLTEXT02.pdf', s: 'DIVA Portal: Climate and dengue fever' },
  { t: 'Urban conditions determine where mosquitoes establish', f: 'Standing water, vegetation and heat shape where Aedes mosquitoes establish.', m: 'A place has to suit the mosquito first. The disease follows.', u: 'https://www.emro.who.int/emhj-volume-31-2025/volume-31-issue-3/factors-influencing-establishment-of-dengue-fever-vectors-in-urban-areas.html', s: 'WHO EMRO: Dengue vector establishment' },
  { t: 'Climate variation raises epidemic potential', f: 'Climate variation across place and time increases dengue epidemic potential.', m: 'Temperature swings change how well mosquitoes transmit the virus.', u: 'https://agupubs.onlinelibrary.wiley.com/doi/full/10.1029/2019GH000186', s: 'AGU Publications: Spatial and temporal environmental factors' },
  { t: 'Satellite indices help estimate mosquito numbers', f: 'Vegetation and water indices help estimate Aedes abundance.', m: 'Plant cover and surface water stand in for larval habitat.', u: 'https://elischolar.library.yale.edu/cgi/viewcontent.cgi?article=2564&context=ysphtdl', s: 'Yale EliScholar: Dengue forecasting with remote sensing' },
  { t: 'Climate signals can forecast outbreaks early', f: 'Temperature and rain patterns can point to dengue outbreaks ahead of clinical reports.', m: 'Seasonal signals look further ahead than hospital reporting can.', u: 'https://www.diva-portal.org/smash/get/diva2:615782/FULLTEXT02.pdf', s: 'DIVA Portal: Climate-based dengue prediction' },
];
const CHAIN = [['Environmental change', 'Heat, rainfall, standing water and vegetation shift.'], ['Breeding sites increase', 'More places suit mosquito larvae.'], ['Mosquito numbers rise', 'More adult Aedes mosquitoes.'], ['Transmission rises', 'More contact between mosquitoes and people.'], ['Hospitals report cases', 'Weeks after the first change.']];

const BY = ['Satellite observations', 'Water stagnation, community reports', 'Not measured', 'ASHA household surveys', 'Hospital case reports'];
const ICONS = [TbSunHigh, TbRipple, Mosquito, TbUsers, TbBuildingHospital];
/* Five stages on one line. The line is dashed where CUE has no input. */
const Chain = styled.ol`list-style: none; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 16px; li { position: relative; font-size: 14px; line-height: 1.45; } li:not(:last-child)::after { content: ''; position: absolute; left: 68px; right: -10px; top: 28px; border-top: 2px solid ${T.action}; opacity: .5; } li.gap::after, li:has(+ .gap)::after { border-top-style: dashed; } .i { width: 58px; height: 58px; border-radius: 18px; display: grid; place-items: center; background: ${T.btn}; color: #fff; margin-bottom: 14px; } .gap .i { background: transparent; color: ${T.grey}; border: 2px dashed ${T.grey}; } b { display: block; font-size: 16px; font-weight: 600; line-height: 1.3; } p { color: ${T.grey}; margin-top: 3px; } .by { font-size: 13px; font-weight: 500; margin-top: 8px; }
  @media (max-width: 1100px) { grid-template-columns: minmax(0, 1fr); gap: 20px; li { padding-left: 76px; min-height: 60px; } .i { position: absolute; left: 0; top: 0; } li:not(:last-child)::after { left: 28px; right: auto; top: 64px; bottom: -16px; border-top: 0; border-left: 2px solid ${T.action}; } li.gap::after, li:has(+ .gap)::after { border-left-style: dashed !important; } }`;
const Study = styled.a`display: flex; flex-direction: column; padding: 20px; border-radius: 20px; background: ${T.surface}; box-shadow: var(--t-lift); text-decoration: none; transition: transform 280ms cubic-bezier(.2,.8,.2,1), box-shadow 220ms; &:hover { transform: translateY(-3px); box-shadow: var(--t-lift-up); } b { font-size: 17px; font-weight: 650; letter-spacing: -.012em; line-height: 1.3; } p { font-size: 14px; line-height: 1.5; color: ${T.grey}; margin: 8px 0 18px; } .s { margin-top: auto; display: flex; gap: 8px; align-items: flex-start; justify-content: space-between; font-size: 13px; font-weight: 500; line-height: 1.4; color: ${T.action}; svg { flex: none; margin-top: 1px; transition: transform 220ms; } } &:hover .s svg { transform: translate(2px, -2px); }`;

const ScientificValidation = () => (
  <>
    <PageHead><h1>Research basis</h1><p>Our test of the Health Risk Index method, and the published studies behind its design.</p></PageHead>
    <Section><Panel><header><h2>How an outbreak develops</h2><span data-fine style={{ fontSize: 14, color: T.grey }}>The dashed stage is not measured by CUE.</span></header><div className="in" style={{ paddingTop: 20 }}><Chain>{CHAIN.map(([a, b], i) => { const I = ICONS[i]; return <li key={a} className={i === 2 ? 'gap' : ''}><span className="i"><I size={29} aria-hidden="true" /></span><b>{a}</b><p>{b}</p><div className="by" data-fine={i === 2 ? '' : undefined}>{i === 2 ? 'Not measured by CUE' : `CUE input: ${BY[i].toLowerCase().replace('asha', 'ASHA')}`}</div></li>; })}</Chain></div></Panel></Section>
    <Section><Evidence /></Section>
    <Section><h2>Studies</h2><Lead style={{ marginBottom: 14 }}>Findings are summarised by the project team. Each card opens the source in a new tab.</Lead><div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(300px, 100%), 1fr))', gap: 12 }}>{EVIDENCE.map((e) => <Study key={e.t} href={e.u} target="_blank" rel="noopener noreferrer"><b>{e.t}</b><p>{e.f} {e.m}</p><span className="s"><span>{e.s}<span className="sr-only"> (opens in a new tab)</span></span><FiArrowUpRight size={17} aria-hidden="true" /></span></Study>)}</div></Section>
    <Section data-fine><Split><h2>Limitations</h2><Rows><li><p style={{ color: 'inherit' }}>These studies cover other places and methods. Our own test covers districts. CUE has not measured its lead time or accuracy in Solapur.</p></li><li><p style={{ color: 'inherit' }}>That requires past case records for each ward and at least one season of field testing.</p></li></Rows></Split></Section>
  </>
);

export default ScientificValidation;
