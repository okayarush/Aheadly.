import React from 'react';
import styled from 'styled-components';
import { T } from './theme';
import { Panel } from './Page';
import { TESTED } from './content';

const Grid = styled.div`display: grid; grid-template-columns: minmax(0, 250px) minmax(0, 1fr); gap: 20px 40px; align-items: center; .n { font-size: 68px; font-weight: 700; letter-spacing: -.045em; line-height: 1; font-variant-numeric: tabular-nums; } .n + p { font-size: 15px; line-height: 1.5; margin-top: 8px; color: ${T.grey}; } @media (max-width: 860px) { grid-template-columns: minmax(0, 1fr); }`;
const Bars = styled.ul`list-style: none; display: grid; gap: 13px; li { font-size: 14px; line-height: 1.4; } .t { display: flex; justify-content: space-between; gap: 14px; } .t b { font-weight: 650; font-variant-numeric: tabular-nums; } small { font-size: 13px; color: ${T.grey}; } .on .t span { font-weight: 650; } .bar { height: 10px; margin-top: 5px; border-radius: 5px; background: ${T.fill}; box-shadow: inset 0 0 0 1px ${T.line}; overflow: hidden; } .bar i { display: block; height: 100%; border-radius: 5px; background: ${T.grey}; } .on .bar i { background: ${T.action}; }`;
const Note = styled.p`margin-top: 18px; padding-top: 14px; border-top: 1px solid ${T.line}; font-size: 14px; line-height: 1.55; max-width: 90ch; a { color: ${T.action}; }`;

// The limits stay visible in demo mode: without them the district result reads as a Solapur result.
export default function Evidence() {
  return <Panel><header><h2>Tested on {TESTED.districts} Indian districts</h2><span style={{ fontSize: 14, color: T.grey }}>Dengue outbreaks reported within 4 weeks</span></header><div className="in">
    <Grid><div><div className="n">{TESTED.districts}</div><p>districts. The comparison learned from {TESTED.train} and was scored on {TESTED.test}.</p></div>
      <Bars aria-label="Test scores out of 100">{TESTED.scores.map((x) => <li key={x.n} className={x.on ? 'on' : ''}><div className="t"><span>{x.n} <small>({x.note.toLowerCase()})</small></span><b>{x.v}</b></div><div className="bar" aria-hidden="true"><i style={{ width: `${x.v}%` }} /></div></li>)}</Bars></Grid>
    <Note>The score is how often, out of 100, the method ranks a district with an outbreak ahead above one without. Guessing scores 50.</Note>
    <Note style={{ marginTop: 12 }}><b style={{ fontWeight: 650 }}>What this does not show.</b> The test covers districts and dengue only. Solapur’s wards have not been tested, and the ward scores in this app are demonstration values. The equal split was chosen after seeing these results, so it needs a fresh test. Data: <a href={TESTED.url} target="_blank" rel="noopener noreferrer">EpiClim outbreak reports<span className="sr-only"> (opens in a new tab)</span></a> and NASA POWER weather.</Note>
  </div></Panel>;
}
