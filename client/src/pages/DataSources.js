import React, { useState } from 'react';
import styled from 'styled-components';
import { C } from '../cue/tokens';
import { PageHead, Rows, Section, TableWrap, Tabs } from '../cue/Page';
import { IllustrativeTag, Micro } from '../cue/ui';

const SOURCES = [
  { id: 'asha', t: 'ASHA surveys', w: 31, d: 'Symptoms and living conditions, household by household.', demo: 'The survey form works, but answers are not saved or scored yet.',
    m: { From: 'ASHA workers using the CUE field app.', Why: 'Symptoms at the doorstep are the earliest human signal of a cluster. Three or more high-risk households in one ward within 48 hours would raise an alert.', 'How often': 'On every submission.', Path: 'Survey, remove names, group by ward, score' },
    h: ['Survey', 'Area', 'Symptoms', 'Risk'], r: [['8921', 'North', 'Fever, rash', 'High'], ['8922', 'South', 'Cough, fatigue', 'Moderate'], ['8923', 'West', 'None', 'Low'], ['8926', 'North', 'Joint pain', 'High']] },
  { id: 'hms', t: 'Hospital reports', w: 24, d: 'Cases, beds and medicine stock.', demo: 'The case form works, but its entries stay in the hospital portal. They do not change the ward score yet.',
    m: { From: 'A planned read-only adapter for hospital record systems, using the FHIR R4 standard.', Why: 'Admissions confirm what field and satellite signals suggest.', 'How often': 'Planned: beds every 15 minutes, cases on admission.', Path: 'Hospital system, remove names, convert to FHIR, score' },
    h: ['ICD-10', 'Condition', 'Severity', 'Area'], r: [['A90', 'Dengue fever', 'Severe', 'North'], ['J06.9', 'Acute respiratory infection', 'Moderate', 'East'], ['A09', 'Gastroenteritis', 'Moderate', 'South']] },
  { id: 'nasa', t: 'Satellite', w: 22, d: 'Ground heat, vegetation and standing water.', demo: 'Saved ward files are used on the map. Vegetation is from 2023. The heat file has no date.',
    m: { From: 'ECOSTRESS for surface temperature and Sentinel-2 for vegetation.', Why: 'High heat with few plants points to stress, and standing water points to breeding sites.', 'How often': 'Planned: after each satellite pass, every few days.', Path: 'Image, clip to ward, scale to 0 to 100, score' },
    h: ['Ward', 'Surface °C', 'NDVI', 'Standing water'], r: [['Ward 07', '45.0', '0.17', 'Low'], ['Ward 03', '44.8', '0.17', 'Low'], ['Ward 12', '44.6', '0.21', 'High']] },
  { id: 'community', t: 'Community reports', w: 14, d: 'Blocked drains, garbage and symptom checks.', demo: 'Reports from the portal and a Telegram bot appear on the map.',
    m: { From: 'The community portal and the Telegram bot.', Why: 'A resident can point to the exact drain. Many reports in one ward make a pattern.', 'How often': 'On every submission.', Path: 'Report, place in a ward, grade severity, score' },
    h: ['Type', 'Issue', 'Area', 'Status'], r: [['Sanitation', 'Standing water', 'North', 'Pending'], ['Sanitation', 'Open drain', 'South', 'Seen'], ['Symptom', 'Fever, chills', 'West', 'Under review']] },
  { id: 'govt', t: 'Government programmes', w: 6, d: 'Vaccine coverage and insurance claims.', demo: 'Not connected. Nothing in the demo uses it yet.',
    m: { From: 'Planned: immunisation registry, ABDM health records and PMJAY claims.', Why: 'Low vaccine coverage raises a ward’s starting risk.', 'How often': 'Planned: daily.', Path: 'Registry, total per ward, find gaps, score' },
    h: ['Area', 'BCG', 'DPT', 'Measles'], r: [['North', '94%', '91%', '88%'], ['South', '89%', '85%', '76%'], ['West', '98%', '95%', '92%']] },
  { id: 'weather', t: 'Weather', w: 3, d: 'Rain, humidity, air quality and flood risk.', demo: 'Not connected. Nothing in the demo uses it yet.',
    m: { From: 'Planned: IMD weather, OpenAQ air quality and CWC flood monitoring.', Why: 'Rain, humidity and heat together suit mosquitoes. Dirty air raises respiratory illness.', 'How often': 'Planned: hourly for weather, daily for air.', Path: 'Forecast, estimate per ward, adjust for season, score' },
    h: ['Area', 'Temp', 'Humidity', 'PM2.5', 'Flood'], r: [['North', '36°C', '85%', '142', 'Low'], ['South', '35°C', '88%', '85', 'Moderate'], ['West', '36°C', '82%', '45', 'Low']] },
];
const OUT = [['Ward score', 'One number from 0 to 100 for every ward.'], ['Outbreak alerts', 'A flag for the city and nearby hospitals at 65 or more.'], ['Policy briefs', 'A printable page for one ward.'], ['Forecasts', 'Chance of an outbreak in the next 7 or 14 days.'], ['Resident notices', 'Plain advice for people in the ward.']];

const Grid = styled.div`display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); background: ${C.ink}; color: ${C.cream}; @media (max-width: 1024px) { grid-template-columns: minmax(0, 1fr); }`;
const List = styled.div`display: flex; flex-direction: column; border-right: 1px solid ${C.inkLine};
  button { flex: 1; min-height: 84px; display: grid; grid-template-columns: 92px minmax(0, 1fr); gap: 16px; align-items: center; text-align: left; padding: 12px 28px; background: none; border: 0; border-bottom: 1px solid ${C.inkLine}; color: ${C.cream}; cursor: pointer; transition: background 160ms, color 160ms; } button:hover { background: ${C.ink3}; } b { font-size: 40px; font-weight: 900; letter-spacing: -0.06em; line-height: 1; } strong { display: block; font-size: 20px; font-weight: 800; letter-spacing: -0.03em; } span span { font-size: 15px; line-height: 1.35; color: ${C.greyInk}; } button[aria-pressed="true"] { background: ${C.orange}; color: ${C.ink}; } button[aria-pressed="true"] span span { color: ${C.ink}; }
  @media (max-width: 640px) { button { padding: 12px 16px; grid-template-columns: 72px minmax(0, 1fr); min-height: 72px; } b { font-size: 32px; } }`;
const Panel = styled.div`padding: 36px 32px 44px; min-width: 0; scroll-margin-top: 0; h2 { font-size: clamp(34px, 4.6vw, 68px); font-weight: 900; letter-spacing: -0.055em; line-height: .95; margin: 0; } .demo { font-size: 18px; line-height: 1.45; font-weight: 600; margin: 16px 0 28px; max-width: 46ch; } dl { margin: 20px 0 0; } dl div { border-top: 1px solid ${C.inkLine}; padding: 14px 0; } dt { font-size: 14px; font-weight: 700; color: ${C.greyInk}; } dd { margin: 4px 0 0; font-size: 16px; line-height: 1.5; max-width: 58ch; } @media (max-width: 640px) { padding: 28px 16px 36px; }`;

export default function DataSources() {
  const [id, setId] = useState('asha'); const [tab, setTab] = useState('sample');
  const s = SOURCES.find((x) => x.id === id);
  const pick = (next) => { setId(next); if (window.innerWidth <= 1024) requestAnimationFrame(() => document.getElementById('source').scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })); };
  return (
    <>
      <PageHead><h1>Six sources feed the score</h1><p>The percentage is each source&apos;s proposed share. Pick one to see what it adds and how much of it works today.</p></PageHead>
      <Grid>
        <List role="group" aria-label="Sources">{SOURCES.map((x) => <button key={x.id} type="button" aria-pressed={id === x.id} onClick={() => pick(x.id)}><b>{x.w}%</b><span><strong>{x.t}</strong><span>{x.d}</span></span></button>)}</List>
        <Panel id="source">
          <h2>{s.t}</h2><p className="demo">{s.demo}</p>
          <Tabs $ink role="group" aria-label="View"><button type="button" aria-pressed={tab === 'sample'} onClick={() => setTab('sample')}>Sample rows</button><button type="button" aria-pressed={tab === 'method'} onClick={() => setTab('method')}>Method</button></Tabs>
          {tab === 'sample' ? (
            <>
              <TableWrap $ink style={{ marginTop: 20 }} tabIndex={0} role="region" aria-label={`Sample rows for ${s.t}`}><table><thead><tr>{s.h.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{s.r.map((r) => <tr key={r.join()}>{r.map((c, i) => <td key={i}>{i ? c : <b>{c}</b>}</td>)}</tr>)}</tbody></table></TableWrap>
              <div style={{ marginTop: 20 }}>{s.id === 'nasa' ? <Micro $ink>From the saved ward files</Micro> : <IllustrativeTag ink>Illustrative rows</IllustrativeTag>}</div>
            </>
          ) : <dl>{Object.entries(s.m).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
        </Panel>
      </Grid>
      <Section>
        <h2 style={{ marginBottom: 32 }}>What comes out</h2>
        <Rows>{OUT.map(([a, b]) => <li key={a} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '4px 32px' }}><b style={{ fontSize: 22, fontWeight: 900, letterSpacing: '-0.035em' }}>{a}</b><p>{b}</p></li>)}</Rows>
      </Section>
    </>
  );
}
