import React from 'react';
import styled from 'styled-components';
import { FiExternalLink } from 'react-icons/fi';
import { C } from '../cue/tokens';
import { Lead, PageHead, Rise, Section, Split } from '../cue/Page';

const EVIDENCE = [
  { t: 'Weather leads dengue by 1 to 16 weeks', f: 'Temperature and rainfall change before dengue cases do.', m: 'Warm, wet weather speeds up Aedes larvae and helps adult mosquitoes live longer.', u: 'https://www.diva-portal.org/smash/get/diva2:615782/FULLTEXT02.pdf', s: 'DIVA Portal: Climate and dengue fever' },
  { t: 'City conditions decide where mosquitoes settle', f: 'Standing water, vegetation and heat shape where Aedes mosquitoes establish.', m: 'A place has to suit the mosquito first. The disease follows.', u: 'https://www.emro.who.int/emhj-volume-31-2025/volume-31-issue-3/factors-influencing-establishment-of-dengue-fever-vectors-in-urban-areas.html', s: 'WHO EMRO: Dengue vector establishment' },
  { t: 'Unstable climate raises epidemic potential', f: 'Climate variation across place and time increases dengue epidemic potential.', m: 'Temperature swings change how well mosquitoes transmit the virus.', u: 'https://agupubs.onlinelibrary.wiley.com/doi/full/10.1029/2019GH000186', s: 'AGU Publications: Spatial and temporal environmental factors' },
  { t: 'Satellites can hint at mosquito numbers', f: 'Vegetation and water indices help estimate Aedes abundance.', m: 'Plant cover and surface water stand in for larval habitat.', u: 'https://elischolar.library.yale.edu/cgi/viewcontent.cgi?article=2564&context=ysphtdl', s: 'Yale EliScholar: Dengue forecasting with remote sensing' },
  { t: 'Climate signals can forecast outbreaks early', f: 'Temperature and rain patterns can point to dengue outbreaks ahead of clinical reports.', m: 'Seasonal signals look further ahead than hospital reporting can.', u: 'https://www.diva-portal.org/smash/get/diva2:615782/FULLTEXT02.pdf', s: 'DIVA Portal: Climate-based dengue prediction' },
];
const CHAIN = [['The environment shifts', 'Heat, rain, water, vegetation'], ['Breeding sites multiply', 'More places for larvae'], ['Mosquitoes multiply', 'More adult Aedes'], ['Transmission rises', 'More contact with people'], ['Hospitals see cases', 'Weeks after the first change']];

const Chain = styled.ol`list-style: none; padding: 0; margin: 44px 0 0; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 0;
  li { position: relative; padding: 24px 18px 0 0; border-top: 8px solid ${C.ink3}; } li:nth-child(-n+4) { border-color: ${C.orange}; } li::before { content: ''; position: absolute; top: -16px; left: 0; width: 24px; height: 24px; background: ${C.orange}; border: 5px solid ${C.ink}; } li:last-child::before { background: ${C.cream}; } b { display: block; font-size: clamp(18px, 1.7vw, 24px); font-weight: 900; letter-spacing: -0.04em; line-height: 1.08; } span { display: block; margin-top: 8px; font-size: 15px; line-height: 1.4; color: ${C.greyInk}; }
  @media (max-width: 800px) { grid-template-columns: 1fr; li { border-top: 0; border-left: 8px solid ${C.orange}; padding: 0 0 26px 24px; } li:last-child { border-left-color: transparent; padding-bottom: 0; } li::before { top: 0; left: -16px; } }`;
const Item = styled.article`border-top: 2px solid ${C.ink}; padding: 26px 0 34px; a { display: inline-flex; gap: 8px; align-items: center; min-height: 44px; font-size: 15px; font-weight: 700; color: ${C.ink}; margin-top: 8px; text-underline-offset: 4px; }`;

const ScientificValidation = () => (
  <>
    <PageHead>
      <h1>The weather moves first</h1>
      <p>Published studies find that heat, rain and standing water change before dengue cases rise. CUE is built on that gap.</p>
    </PageHead>
    <Section $ink>
      <h2>How an outbreak builds</h2>
      <Lead $ink>CUE watches the orange steps. Hospital reports only show the last one.</Lead>
      <Chain>{CHAIN.map(([a, b]) => <li key={a}><b>{a}</b><span>{b}</span></li>)}</Chain>
    </Section>
    <Section>
      <h2 style={{ marginBottom: 36 }}>What the studies say</h2>
      {EVIDENCE.map((e) => (
        <Rise key={e.t}><Item><Split>
          <h3 style={{ fontSize: 'clamp(22px, 2.5vw, 34px)', fontWeight: 900, letterSpacing: '-0.045em', lineHeight: 1.04 }}>{e.t}</h3>
          <div><p>{e.f}</p><p style={{ color: C.grey }}>{e.m}</p><a href={e.u} target="_blank" rel="noopener noreferrer">{e.s} <FiExternalLink aria-hidden="true" /><span className="sr-only">(opens in a new tab)</span></a></div>
        </Split></Item></Rise>
      ))}
    </Section>
    <Section>
      <Split>
        <h2>What we have not proven</h2>
        <div><p>These studies cover other places and other methods. CUE has not measured its own lead time or accuracy in Solapur.</p><p>That needs past case records for each ward and a season of field testing.</p></div>
      </Split>
    </Section>
  </>
);

export default ScientificValidation;
