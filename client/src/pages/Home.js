import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { BANDS, C, RISK } from '../cue/tokens';
import Logo from '../cue/Logo';
import { Button } from '../cue/ui';
import { Rows, Split } from '../cue/Page';
import { Foot, TopBar, Wrap } from '../cue/Welcome';
import StaticField from '../cue/map/StaticField';
import { hriValues, loadGeo } from '../cue/map/wardModel';

const VALUES = hriValues();
const Intro = styled.header`background: ${C.cream2}; border-bottom: 1px solid ${C.line}; padding: 44px 0; .g { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 32px 56px; align-items: center; } h1 { font-size: 32px; font-weight: 600; line-height: 1.25; } p { font-size: 17px; line-height: 1.55; margin: 12px 0 20px; max-width: 56ch; } .map { height: 380px; } .key { display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: 13px; margin-top: 8px; } .key span { display: inline-flex; gap: 6px; align-items: center; } .key i { width: 14px; height: 10px; border: 1px solid #5B6B7B; } @media (max-width: 900px) { padding: 28px 0; .g { grid-template-columns: minmax(0, 1fr); } h1 { font-size: 26px; } .map { height: 300px; } }`;
const Portals = styled.div`display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 14px; margin-top: 14px; a { display: block; border: 1px solid ${C.line}; border-radius: 4px; padding: 18px; text-decoration: none; } a:hover { border-color: ${C.action}; } b { font-size: 16px; font-weight: 600; color: ${C.action}; display: block; } span { font-size: 14px; line-height: 1.5; color: ${C.grey}; }`;
const PORTALS = [['/smc', 'Municipal officers', 'Commissioners, health officers and ward officers'], ['/hospital', 'Hospitals', 'Administrators, laboratory and records staff'], ['/asha-welcome', 'ASHA field staff', 'Household surveys, in Marathi and English'], ['/community', 'Residents', 'Sanitation reports, symptoms and vaccination']];
const DOES = [['Identify', 'Rank wards by a Health Risk Index from 0 to 100, with the indicators behind it.'], ['Decide', 'Review the evidence, lead department and resources for each recommended intervention.'], ['Document', 'Prepare a ward plan or a one-page brief for approval.']];

export default function Home() {
  const [geo, setGeo] = useState(null);
  useEffect(() => { let on = true; loadGeo().then((g) => on && setGeo(g)).catch(() => {}); return () => { on = false; }; }, []);
  return (
    <div>
      <TopBar><div><Link to="/" aria-label="CUE home"><Logo height={24} color="#fff" /></Link><Link to="/dashboard">Methodology</Link></div></TopBar>
      <Intro><Wrap className="g">
        <div><h1>A health risk score for every city ward</h1><p>CUE brings health, environment and sanitation indicators together for each ward, so municipal officers can decide where to act first and why.</p><div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}><Button as={Link} to="/smc">Open the officers’ portal</Button><Button as={Link} to="/data-sources" $v="line">Review data sources</Button></div></div>
        <div><div className="map"><StaticField geo={geo} values={VALUES} pad={6} label="Solapur's 16 wards coloured by illustrative Health Risk Index" /></div><div className="key">{BANDS.map((k) => <span key={k}><i style={{ background: RISK[k].color }} />{RISK[k].word}</span>)}</div><div style={{ fontSize: 13, color: C.grey, marginTop: 4 }}>Health Risk Index, Solapur wards.<span data-fine> Illustrative values.</span></div></div>
      </Wrap></Intro>
      <Wrap style={{ paddingTop: 32, paddingBottom: 36 }}><h2>Select your portal</h2><Portals>{PORTALS.map(([to, t, d]) => <Link key={to} to={to}><b>{t}</b><span>{d}</span></Link>)}</Portals></Wrap>
      <Wrap style={{ paddingBottom: 40 }}><Split><h2>What the platform supports</h2><Rows>{DOES.map(([a, b]) => <li key={a}><h3>{a}</h3><p>{b}</p></li>)}</Rows></Split></Wrap>
      <Wrap data-fine style={{ paddingBottom: 44 }}><Split><h2>Current status</h2><div><p>This is a prototype. Health scores, cases and forecasts are illustrative. Surface temperature and vegetation come from saved satellite files. No hospital, weather or government system is connected.</p><p><Link to="/problem-statement" style={{ color: C.action }}>View scope and status</Link></p></div></Split></Wrap>
      <Foot />
    </div>
  );
}
