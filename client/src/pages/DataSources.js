import React, { useState } from 'react';
import styled from 'styled-components';
import { TbActivityHeartbeat, TbFileText, TbFlag, TbSpeakerphone, TbTrendingUp } from 'react-icons/tb';
import { T } from '../cue/theme';
import Composition, { SOURCE_ICON } from '../cue/Composition';
import { PageHead, Panel, Section, TableWrap } from '../cue/Page';
import { IllustrativeTag } from '../cue/ui';

const SOURCES = [
  { id: 'asha', t: 'ASHA household surveys', part: '', d: 'Symptoms and living conditions, household by household.', demo: 'The survey form works, but answers are not saved or scored yet.',
    m: { Origin: 'ASHA workers using the CUE field app.', Purpose: 'Symptoms at the doorstep are the earliest human signal of a cluster. Three or more high-risk households in one ward within 48 hours would raise an alert.', 'Update frequency': 'On every submission.', Processing: 'Survey, remove names, group by ward, show beside the index' },
    h: ['Survey', 'Area', 'Symptoms', 'Risk'], r: [['8921', 'North', 'Fever, rash', 'High'], ['8922', 'South', 'Cough, fatigue', 'Moderate'], ['8923', 'West', 'None', 'Low'], ['8926', 'North', 'Joint pain', 'High']] },
  { id: 'hms', t: 'Hospital case reports', part: 'Recent cases', d: 'Cases, beds and medicine stock.', demo: 'The case form works, but its entries stay in the hospital portal. They do not change the ward score yet.',
    m: { Origin: 'A planned read-only adapter for hospital record systems, using the FHIR R4 standard.', Purpose: 'Admissions confirm what field and satellite signals suggest.', 'Update frequency': 'Planned: beds every 15 minutes, cases on admission.', Processing: 'Hospital system, remove names, convert to FHIR, score' },
    h: ['ICD-10', 'Condition', 'Severity', 'Area'], r: [['A90', 'Dengue fever', 'Severe', 'North'], ['J06.9', 'Acute respiratory infection', 'Moderate', 'East'], ['A09', 'Gastroenteritis', 'Moderate', 'South']] },
  { id: 'nasa', t: 'Satellite observations', part: 'Surface heat', d: 'Surface temperature, vegetation and water stagnation.', demo: 'Saved ward files are used on the map. Vegetation is from 2023. The heat file has no date.',
    m: { Origin: 'ECOSTRESS for surface temperature and Sentinel-2 for vegetation.', Purpose: 'High heat with few plants points to stress, and standing water points to breeding sites.', 'Update frequency': 'Planned: after each satellite pass, every few days.', Processing: 'Image, clip to ward, scale to 0 to 100, score' },
    h: ['Ward', 'Surface °C', 'NDVI', 'Standing water'], r: [['Ward 07', '45.0', '0.17', 'Low'], ['Ward 03', '44.8', '0.17', 'Low'], ['Ward 12', '44.6', '0.21', 'High']] },
  { id: 'community', t: 'Community reports', part: '', d: 'Blocked drains, garbage and symptom checks.', demo: 'Reports from the portal and a Telegram bot appear on the map.',
    m: { Origin: 'The community portal and the Telegram bot.', Purpose: 'A resident can point to the exact drain. Many reports in one ward make a pattern.', 'Update frequency': 'On every submission.', Processing: 'Report, place in a ward, grade severity, show beside the index' },
    h: ['Type', 'Issue', 'Area', 'Status'], r: [['Sanitation', 'Standing water', 'North', 'Pending'], ['Sanitation', 'Open drain', 'South', 'Seen'], ['Symptom', 'Fever, chills', 'West', 'Under review']] },
  { id: 'govt', t: 'Government programmes', part: '', d: 'Vaccine coverage and insurance claims.', demo: 'Not connected. Nothing in the demo uses it yet.',
    m: { Origin: 'Planned: immunisation registry, ABDM health records and PMJAY claims.', Purpose: 'Low vaccine coverage leaves residents of a ward less protected.', 'Update frequency': 'Planned: daily.', Processing: 'Registry, total per ward, find gaps, show beside the index' },
    h: ['Area', 'BCG', 'DPT', 'Measles'], r: [['North', '94%', '91%', '88%'], ['South', '89%', '85%', '76%'], ['West', '98%', '95%', '92%']] },
  { id: 'weather', t: 'Weather', part: 'Moisture', d: 'Rain, humidity, air quality and flood risk.', demo: 'Not connected. Nothing in the demo uses it yet.',
    m: { Origin: 'Planned: IMD weather, OpenAQ air quality and CWC flood monitoring.', Purpose: 'Rain, humidity and heat together suit mosquitoes. Poor air quality raises respiratory illness.', 'Update frequency': 'Planned: hourly for weather, daily for air.', Processing: 'Forecast, estimate per ward, scale to 0 to 100, score' },
    h: ['Area', 'Temp', 'Humidity', 'PM2.5', 'Flood'], r: [['North', '36°C', '85%', '142', 'Low'], ['South', '35°C', '88%', '85', 'Moderate'], ['West', '36°C', '82%', '45', 'Low']] },
];
const SHORT = { asha: 'ASHA', community: 'Residents', govt: 'Programmes' };
const OUT = [['Health Risk Index', 'One value from 0 to 100 for every ward.'], ['Response flag', 'Marks a ward when its index reaches 65.'], ['Ward briefs', 'A printable brief for one ward.'], ['Outbreak forecast', 'Likelihood of an outbreak in the next 7 or 14 days.'], ['Public advisories', 'Health guidance for residents of a ward.']];

const Head = styled.div`display: flex; align-items: center; gap: 16px; margin: 20px 0 18px; .i { width: 56px; height: 56px; flex: none; border-radius: 17px; display: grid; place-items: center; background: ${T.btn}; color: #fff; } h3 { font-size: 22px; font-weight: 700; letter-spacing: -.02em; line-height: 1.2; } p { font-size: 14px; color: ${T.grey}; margin-top: 2px; } > :last-child { margin-left: auto; } @media (max-width: 640px) { flex-wrap: wrap; > div:nth-child(2) { flex: 1; min-width: 0; } > :last-child { margin-left: 72px; margin-top: -10px; } }`;
const Two = styled.div`display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 20px 32px; animation: cueRise 380ms cubic-bezier(.2,.8,.2,1) backwards; @media (max-width: 1100px) { grid-template-columns: minmax(0, 1fr); }`;
const Defs = styled.dl`display: grid; grid-template-columns: 130px minmax(0, 1fr); gap: 11px 16px; font-size: 14px; line-height: 1.5; align-content: start; dt { color: ${T.grey}; } @media (max-width: 560px) { grid-template-columns: minmax(0, 1fr); gap: 2px; dd { margin-bottom: 10px; } }`;
const Flow = styled.ol`list-style: none; display: flex; flex-wrap: wrap; gap: 8px; li { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 500; } li span { padding: 8px 13px; border-radius: 11px; background: ${T.fill}; } li + li::before { content: ''; width: 7px; height: 7px; border: solid ${T.grey}; border-width: 1.5px 1.5px 0 0; transform: rotate(45deg); }`;
const planned = (v) => (/^(a )?planned/i.test(v) ? '' : undefined);
const OUT_ICON = [TbActivityHeartbeat, TbFlag, TbFileText, TbTrendingUp, TbSpeakerphone];
const STATUS = { asha: 'Not connected', hms: 'Not connected', nasa: 'In use, saved files', community: 'In use', govt: 'Planned', weather: 'Planned' };

const group = (scored) => SOURCES.filter((x) => !!x.part === scored).map((x) => ({ id: x.id, name: x.t, text: x.part || SHORT[x.id], live: STATUS[x.id].startsWith('In use') }));
const Groups = styled.div`display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px 24px; h3 { font-size: 14px; font-weight: 600; margin: 0 0 8px; } button { font-size: 13px !important; } @media (max-width: 1100px) { grid-template-columns: minmax(0, 1fr); }`;

export default function DataSources() {
  const [id, setId] = useState('hms'); const s = SOURCES.find((x) => x.id === id); const Icon = SOURCE_ICON[id];
  const { Processing, ...facts } = s.m; const steps = Processing.split(', ').map((x) => x.replace(/^./, (c) => c.toUpperCase()));
  return (
    <>
      <PageHead><h1>Data sources</h1><p>Three scored inputs and three field checks for the Health Risk Index<span data-fine>, with their connection status and sample records</span>.</p></PageHead>
      <Section><Panel id="source"><header><h2>Inputs</h2><span style={{ fontSize: 14, color: T.grey }}>Select an input.<span data-fine> Striped ones are not connected yet.</span></span></header><div className="in">
        <Groups><div><h3>Scored, one third each</h3><Composition items={group(true)} value={id} onChange={setId} label="Scored inputs" /></div><div><h3>Field checks, not scored</h3><Composition items={group(false)} value={id} onChange={setId} label="Field checks" /></div></Groups>
        <div aria-live="polite"><Head><div className="i"><Icon size={30} aria-hidden="true" /></div><div><h3>{s.t}</h3><p>{s.d}</p></div><IllustrativeTag>{STATUS[s.id]}</IllustrativeTag></Head></div>
        <Two key={id}>
          <Defs><dt data-fine>Status today</dt><dd data-fine>{s.demo}</dd>{Object.entries(facts).map(([k, v]) => <React.Fragment key={k}><dt data-fine={planned(v)}>{k}</dt><dd data-fine={planned(v)}>{v}</dd></React.Fragment>)}</Defs>
          <div style={{ minWidth: 0 }}><h3 style={{ fontSize: 14, margin: '0 0 8px' }}><span data-fine>Sample records ({s.id === 'nasa' ? 'from the saved ward files' : 'illustrative'})</span><span data-only-present>Records</span></h3>
            <TableWrap tabIndex={0} role="region" aria-label={`Sample records for ${s.t}`}><table><thead><tr>{s.h.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{s.r.map((r) => <tr key={r.join()}>{r.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody></table></TableWrap></div>
          <div style={{ gridColumn: '1 / -1' }}><h3 style={{ fontSize: 14, margin: '0 0 8px' }}>Processing steps</h3><Flow>{steps.map((x) => <li key={x}><span>{x}</span></li>)}</Flow></div>
        </Two>
      </div></Panel></Section>
      <Section><h2 style={{ marginBottom: 12 }}>What the inputs produce</h2><div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(200px, 100%), 1fr))', gap: 12 }}>{OUT.map(([a, b], i) => { const I = OUT_ICON[i]; return <Panel key={a} style={{ padding: 18 }}><I size={26} color={T.action} aria-hidden="true" /><h3 style={{ fontSize: 16, margin: '10px 0 3px' }}>{a}</h3><p style={{ fontSize: 14, lineHeight: 1.45, color: T.grey }}>{b}</p></Panel>; })}</div></Section>
    </>
  );
}
