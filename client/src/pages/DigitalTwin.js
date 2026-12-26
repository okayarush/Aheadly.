import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import styled, { css, keyframes } from 'styled-components';
import { MapContainer, TileLayer, ImageOverlay, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { useLocation, useNavigate } from 'react-router-dom';
import { FiActivity, FiSun, FiAlertCircle, FiUsers, FiTrash2, FiDroplet, FiAlertTriangle, FiArrowLeft, FiArrowRight, FiFeather, FiSunrise, FiPlayCircle, FiCheck, FiInfo, FiList } from 'react-icons/fi';
import 'leaflet/dist/leaflet.css';
import { DiseaseDataManager } from '../utils/DiseaseDataManager';
import { CommunitySanitationManager } from '../utils/CommunitySanitationManager';
import { CommunityIntelligenceManager } from '../utils/CommunityIntelligenceManager';
import { TelegramReportsManager } from '../utils/TelegramReportsManager';
import { EnvironmentalDataManager } from '../utils/EnvironmentalDataManager';
import { wardVulnerabilityData, wardData } from '../data/unifiedHealthData';
import { formatDiseaseSignalFromData } from '../services/diseaseService';
import { getNDVIStatus, getNDVIReason, getStagnationReason, getHeatRiskReason } from '../utils/RiskCalculator';
import { plannerQueue } from '../services/plannerState';
import { C, RISK } from '../cue/tokens';
import { Button, Dialog, IconButton, IllustrativeTag, Micro, NumberTicker, RiskBadge, Skeleton } from '../cue/ui';
import MorningBrief from '../cue/MorningBrief';
import LeafletWardField, { DARK_TILES, TILE_CREDIT, FitCity } from '../cue/map/LeafletWardField';
import { WARDS, wardById, wardNo, profileOf, actionsFor, hriValues, HOSPITALS, signalSources, loadGeo } from '../cue/map/wardModel';
import { useReduced } from '../cue/motion';
import { sound } from '../cue/sound';

const CARTO_KEY = process.env.REACT_APP_CARTO_API_KEY || 'cb1_3hlv_1_982b84f1e84c5c6d42d8bd17';
const NDVI_BOUNDS = [[17.579895034149004, 75.81045030614305], [17.73157117798467, 75.96217773858825]];
const NONE = [];
const CENTER = [17.6599, 75.9064];

/* ---------- data helpers (unchanged rules) ---------- */
const HEALTH_CONTEXT = {
  'Uncollected Garbage': 'Prolonged garbage accumulation can increase exposure to flies and rodents, which may raise local infection risk if it persists.',
  'Open Drain / Sewage': 'Open drains can help pathogens spread and increase water-borne and vector-related illness in warm or wet periods.',
  'Stagnant Water': 'Stagnant water creates good conditions for mosquito breeding, which can raise vector-borne disease risk.',
  'Overflowing Public Bin': 'Overflowing bins attract pests and animals, which can spread waste and pathogens nearby.',
  'Broken Public Toilet': 'Without working sanitation, open defecation and hygiene-related exposure increase.',
};
const ISSUE_ICON = { 'Uncollected Garbage': FiTrash2, 'Open Drain / Sewage': FiAlertCircle, 'Stagnant Water': FiDroplet, 'Overflowing Public Bin': FiTrash2, 'Broken Public Toilet': FiAlertTriangle };
const issueIcon = Object.fromEntries(Object.entries(ISSUE_ICON).map(([k, Icon]) => [k, L.divIcon({
  className: '', iconSize: [22, 22], iconAnchor: [11, 11], popupAnchor: [0, -11],
  html: renderToStaticMarkup(<div style={{ width: 22, height: 22, background: C.cream, color: C.ink, display: 'grid', placeItems: 'center', boxShadow: `0 0 0 2px ${C.ink}` }}><Icon size={13} /></div>),
})]));
// Four pins per ward at most, one of each issue type first, then the newest.
// Pins that would cover a ward number or another pin wait until the map is zoomed in.
function ReportPins({ all, field }) {
  const map = useMap(); const [, redraw] = useState(0);
  useEffect(() => {
    const f = () => redraw((n) => n + 1); const first = requestAnimationFrame(f);
    map.on('zoomend resize', f); return () => { cancelAnimationFrame(first); map.off('zoomend resize', f); };
  }, [map]);
  const f = field.current; if (!f || !f.wards.length || !f.project) return null;
  const { x, y, k } = f.view;
  const labels = f.wards.map((w) => { const big = w.room * k > 34; return { x: w.c[0] * k + x, y: w.c[1] * k + y, w: big ? 44 : 26, h: big ? 52 : 24 }; });
  const taken = []; const count = {}; const kinds = {}; const shown = [];
  const newest = [...all].sort((a, b) => Number(!!a.isMock) - Number(!!b.isMock) || new Date(b.timestamp) - new Date(a.timestamp));
  [true, false].forEach((fresh) => newest.forEach((r) => {
    if (shown.includes(r) || (count[r.sector] || 0) >= 4 || (fresh && kinds[r.sector + r.issue_type])) return;
    const g = f.project(Number(r.longitude), Number(r.latitude)); const p = { x: g[0] * k + x, y: g[1] * k + y };
    if (labels.some((l) => Math.abs(l.x - p.x) < l.w && Math.abs(l.y - p.y) < l.h) || taken.some((q) => Math.abs(q.x - p.x) < 28 && Math.abs(q.y - p.y) < 28)) return;
    taken.push(p); shown.push(r); count[r.sector] = (count[r.sector] || 0) + 1; kinds[r.sector + r.issue_type] = true;
  }));
  return shown.map((r) => (
    <Marker key={r.id} position={[r.latitude, r.longitude]} icon={issueIcon[r.issue_type] || issueIcon['Uncollected Garbage']} alt={r.issue_type}>
      <Popup minWidth={240} autoPanPaddingTopLeft={[60, 84]} autoPanPaddingBottomRight={[20, 30]}><div style={{ padding: 16 }}><Micro $ink>{r.isMock ? 'Illustrative report' : r.source === 'telegram' ? 'Telegram bot report' : 'Community report'}</Micro>
        <h4 style={{ fontSize: 17, margin: '4px 0 2px' }}>{r.issue_type}</h4><div style={{ color: C.greyInk, fontSize: 13 }}>{wardNo(r.sector)}</div>
        <div style={{ fontSize: 13, marginTop: 10 }}>{HEALTH_CONTEXT[r.issue_type] || 'This issue needs municipal attention.'}</div></div></Popup>
    </Marker>
  ));
}
const INSIGHT = { Outbreak: 'Larviciding, fogging and case isolation recommended now.', Rising: 'Targeted surveillance and source reduction within 48 hours.', Stable: 'Keep monitoring. No immediate action required.' };
const trendKey = (t) => { const s = String(t || '').toLowerCase(); return s.includes('outbreak') || s === 'surge' ? 'Outbreak' : s.includes('rising') ? 'Rising' : 'Stable'; };

const HEAT = { EXTREME: ['CRITICAL', 'Extreme'], HIGH: ['HIGH', 'High'], MODERATE: ['MODERATE', 'Moderate'], LOW: ['LOW', 'Low'] };
const STAG = { HIGH: ['HIGH', 'High'], MEDIUM: ['MODERATE', 'Medium'], LOW: ['LOW', 'Low'] };
const ndviBand = (m) => (m < 0.15 ? ['HIGH', 'Very low'] : m < 0.25 ? ['MODERATE', 'Low'] : ['LOW', 'Healthy']);

const LAYERS = {
  hri: { name: 'Health Risk Index', icon: FiActivity, src: 'Illustrative', note: 'One score per ward, 0 to 100, from disease, heat, water, vegetation and sanitation signals.', legend: [['LOW', 'Low, 0 to 44'], ['MODERATE', 'Moderate, 45 to 64'], ['HIGH', 'High, 65 to 79'], ['CRITICAL', 'Severe, 80 to 100']] },
  disease: { name: 'Disease signals', icon: FiAlertCircle, src: 'Illustrative', note: 'Reported cases by ward. Number shown is active cases of the leading disease.', legend: [['LOW', 'Low'], ['MODERATE', 'Moderate, stable'], ['HIGH', 'High, rising'], ['CRITICAL', 'Outbreak']] },
  community: { name: 'Community reports', icon: FiUsers, src: 'Seeded reports, plus bot submissions', note: 'Sanitation reports in the last 7 days. Clusters can point to breeding sites and contamination. Zoom in to see more pins.', legend: [['LOW', '0 to 2 reports'], ['MODERATE', '3 to 5'], ['HIGH', '6 or more']] },
  heat: { name: 'Urban heat', icon: FiSun, src: 'Satellite, date not recorded', note: 'Mean land surface temperature in °C, combined with vegetation cover.', legend: [['LOW', 'Low'], ['MODERATE', 'Moderate'], ['HIGH', 'High'], ['CRITICAL', 'Extreme']] },
  stagnation: { name: 'Water stagnation', icon: FiDroplet, src: 'Modelled from vegetation and ward size', note: 'How likely water is to pool after rain. Pooled water is where mosquitoes breed.', legend: [['LOW', 'Low'], ['MODERATE', 'Medium'], ['HIGH', 'High']] },
  ndvi: { name: 'Vegetation (NDVI)', icon: FiFeather, src: 'Satellite, 2023', note: 'Green cover by ward. Sparse cover holds heat and drains poorly.', legend: [['LOW', 'Healthy, 0.25 and up'], ['MODERATE', 'Low, 0.15 to 0.25'], ['HIGH', 'Very low, under 0.15']] },
};

/* ---------- layout ---------- */
const Page = styled.div`height: 100%; min-height: 620px; display: flex; flex-direction: column; background: ${C.cream}; @media (max-width: 1024px) { height: auto; min-height: 0; }`;
const Header = styled.header`
  display: flex; align-items: center; justify-content: space-between; gap: 14px 24px; flex-wrap: wrap; padding: 20px 28px 18px; flex-shrink: 0;
  h1 { font-size: clamp(28px, 3.1vw, 44px); font-weight: 900; letter-spacing: -0.05em; line-height: 1; margin: 0; }
  .sub { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; margin-top: 10px; font-size: 14px; color: ${C.grey}; }
  .act { display: flex; gap: 8px; flex-wrap: wrap; }
  @media (max-width: 640px) { padding: 18px 16px; .act { width: 100%; } .act button { flex: 1; padding-left: 10px; padding-right: 10px; } }
`;
const Stage = styled.section`flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) 372px; background: ${C.ink}; color: ${C.cream}; @media (max-width: 1024px) { grid-template-columns: 1fr; }`;
const MapBox = styled.div`position: relative; min-width: 0; min-height: 0; @media (max-width: 1024px) { height: 62vh; min-height: 400px; } @media (max-width: 640px) { height: 54vh; min-height: 360px; }`;
const Side = styled.aside`border-left: 1px solid ${C.inkLine}; overflow-y: auto; min-height: 0; background: ${C.ink2}; @media (max-width: 1024px) { border-left: 0; border-top: 1px solid ${C.inkLine}; overflow: visible; }`;
const Sec = styled.div`padding: 20px 22px; border-bottom: 1px solid ${C.inkLine}; @media (max-width: 640px) { padding: 18px 16px; }`;
const Key = styled.div`
  position: absolute; left: 16px; bottom: 16px; z-index: 800; display: flex; flex-wrap: wrap; gap: 6px 16px; background: ${C.ink}; border: 1px solid ${C.inkLine}; padding: 9px 12px; font-size: 12px; font-weight: 600; color: ${C.cream}; pointer-events: none;
  span { display: inline-flex; align-items: center; gap: 7px; } i { width: 9px; height: 9px; display: block; }
  @media (max-width: 640px) { display: none; }
`;
const LayerBtn = styled.button`
  && { width: 100%; min-height: 44px; display: flex; align-items: center; gap: 12px; padding: 0 12px; background: transparent; color: ${C.cream}; font-size: 14px; font-weight: 600; text-align: left; transition: background 140ms, color 140ms; }
  &&:hover { background: ${C.ink3}; }
  &&[aria-pressed="true"] { background: ${C.orange}; color: ${C.ink}; font-weight: 800; }
  i { margin-left: auto; width: 14px; height: 14px; border: 2px solid currentColor; display: grid; place-items: center; }
  &&[aria-pressed="true"] i::after { content: ''; width: 6px; height: 6px; background: currentColor; }
`;
const Legend = styled.ul`list-style: none; display: grid; grid-template-columns: 1fr 1fr; gap: 9px 14px; margin-top: 14px; font-size: 13px; font-weight: 600; li { display: flex; align-items: center; gap: 9px; } i { width: 14px; height: 14px; flex-shrink: 0; }`;
const TopRow = styled.button`
  && { width: 100%; display: grid; grid-template-columns: 46px 1fr auto; align-items: center; gap: 12px; min-height: 48px; padding: 6px 0; background: transparent; color: ${C.cream}; text-align: left; border-bottom: 1px solid ${C.inkLine}; }
  &&:hover .nm { text-decoration: underline; text-underline-offset: 3px; } .hv { font-size: 24px; font-weight: 900; letter-spacing: -0.05em; } .nm { font-size: 14px; font-weight: 700; } &:last-child { border-bottom: 0; }
`;
const Select = styled.select`&& { width: 100%; min-height: 44px; background: ${C.ink}; color: ${C.cream}; border: 1px solid ${C.inkLine}; font-size: 14px; font-weight: 600; padding: 0 12px; }`;

const slide = keyframes`from { opacity: 0; transform: translateX(24px) } to { opacity: 1; transform: none }`;
const Ward = styled.div`animation: ${slide} 280ms cubic-bezier(.16,1,.3,1);`;
const shake = keyframes`0%,100% { transform: none } 12% { transform: translate(-7px,3px) } 28% { transform: translate(6px,-4px) } 45% { transform: translate(-4px,2px) } 62% { transform: translate(3px,-1px) } 80% { transform: translate(-1px,1px) }`;
const split = keyframes`0% { text-shadow: -10px 0 ${C.red}, 10px 0 #58D6FF } 100% { text-shadow: 0 0 transparent, 0 0 transparent }`;
const Impact = styled.div`
  ${(p) => p.$hit && css`animation: ${shake} 360ms linear; .num { animation: ${split} 380ms cubic-bezier(.16,1,.3,1); }`}
  .num { font-size: 132px; font-weight: 900; letter-spacing: -0.075em; line-height: .82; margin-left: -6px; } .of { font-size: 16px; font-weight: 700; color: ${C.greyInk}; margin-left: 12px; }
`;
const Facts = styled.dl`display: grid; grid-template-columns: 1fr 1fr; gap: 16px 18px; dt { font-size: 12px; font-weight: 600; color: ${C.greyInk}; margin-bottom: 2px; } dd { font-size: 17px; font-weight: 800; letter-spacing: -0.02em; line-height: 1.25; } dd small { font-size: 12px; font-weight: 600; color: ${C.greyInk}; letter-spacing: 0; display: block; }`;
const Acts = styled.ol`list-style: none; li { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 10px 0; border-bottom: 1px solid ${C.inkLine}; font-size: 14px; font-weight: 700; line-height: 1.3; } li:last-child { border: 0; } li span { color: ${C.greyInk}; font-weight: 600; font-size: 12px; white-space: nowrap; }`;
const Para = styled.p`font-size: 14px; line-height: 1.55; color: ${(p) => (p.$light ? C.ink : '#DDD5CA')};`;

const Head = ({ children, right }) => <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 12, flexWrap: 'wrap' }}><h3 aria-level={2} style={{ fontSize: 15, fontWeight: 800, letterSpacing: '-0.02em', margin: 0 }}>{children}</h3>{right}</div>;

/* ---------- ward panel ---------- */
function HriLanding({ ward, onLand }) {
  const [hit, setHit] = useState(false);
  const landed = useCallback(() => {
    onLand();
    if (ward.level === 'CRITICAL') { setHit(true); setTimeout(() => setHit(false), 420); }
  }, [ward, onLand]);
  return (
    <Impact $hit={hit}>
      <div style={{ display: 'flex', alignItems: 'flex-end', minHeight: 112 }}><span className="num"><NumberTicker value={ward.hri} duration={940} onLand={landed} /></span><span className="of">out of 100</span></div>
    </Impact>
  );
}

function WardPanel({ id, layer, tables, onBack, onLand, onCaseLog, onScience, queued, onQueue, onPlanner }) {
  const w = wardById[id]; const p = profileOf(id); const k = id.toLowerCase();
  const d = tables.disease[id] || {}; const heat = tables.heat[k]; const stag = tables.stag[k]; const ndvi = tables.ndvi[k];
  const wd = wardData[id] || {}; const v = wardVulnerabilityData[id]; const signal = formatDiseaseSignalFromData(id, d); const primary = signal.primary;
  const risk = CommunityIntelligenceManager.getSectorRisk(id); const actions = actionsFor(id).slice(0, 3);
  return (
    <Ward key={id}>
      <Sec>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, margin: '-8px 0 12px -12px' }}><IconButton $ink onClick={onBack} aria-label="Back to layers"><FiArrowLeft size={20} /></IconButton><span style={{ fontSize: 13, fontWeight: 600, color: C.greyInk }}>All wards</span></div>
        <h2 tabIndex={-1} data-ward-title style={{ fontSize: 24, fontWeight: 900, letterSpacing: '-0.04em', marginBottom: 18, outline: 'none', boxShadow: 'none' }}>{w.no}{w.label && <span style={{ color: C.greyInk, fontWeight: 600 }}> {w.label}</span>}</h2>
        <HriLanding ward={w} onLand={onLand} />
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 18 }}><RiskBadge level={w.level}>{RISK[w.level].word} risk</RiskBadge><IllustrativeTag ink /></div>
      </Sec>

      {layer === 'disease' && <Sec><Head right={<RiskBadge level={primary.priority} />}>{primary.displayName || primary.name}</Head><Facts><div><dt>Active cases</dt><dd>{primary.activeCases || 0}</dd></div><div><dt>Trend</dt><dd>{trendKey(primary.trend)}</dd></div></Facts><Para style={{ margin: '14px 0' }}>{INSIGHT[trendKey(primary.trend)]}</Para><Button $v="lineInk" $block onClick={onCaseLog}><FiList size={16} /> Open case log</Button></Sec>}
      {layer === 'heat' && heat && <Sec><Head right={<RiskBadge level={HEAT[heat.risk][0]}>{HEAT[heat.risk][1]}</RiskBadge>}>Surface heat, {heat.meanLst.toFixed(1)}°C</Head><Para>{getHeatRiskReason(heat.risk)}</Para></Sec>}
      {layer === 'stagnation' && stag && <Sec><Head right={<RiskBadge level={STAG[stag.level][0]}>{STAG[stag.level][1]}</RiskBadge>}>Water stagnation</Head><Para>{getStagnationReason(stag.level)}</Para><Facts style={{ margin: '14px 0' }}><div><dt>Mean slope</dt><dd>{stag.slope}°</dd></div><div><dt>Ward area</dt><dd>{stag.totalArea.toFixed(1)} km²</dd></div></Facts><Button $v="lineInk" $block onClick={() => onScience('mndwi')}><FiInfo size={16} /> How water is measured</Button></Sec>}
      {layer === 'ndvi' && ndvi && <Sec><Head right={<RiskBadge level={ndviBand(ndvi.mean)[0]}>{ndviBand(ndvi.mean)[1]}</RiskBadge>}>Vegetation, NDVI {ndvi.mean.toFixed(3)}</Head><Para style={{ marginBottom: 14 }}>{getNDVIReason(getNDVIStatus(ndvi.mean))}</Para><Button $v="lineInk" $block onClick={() => onScience('ndvi')}><FiInfo size={16} /> How vegetation is measured</Button></Sec>}
      {layer === 'community' && <Sec><Head>{risk.count} {risk.count === 1 ? 'report' : 'reports'} in 7 days</Head><Facts><div><dt>Most reported</dt><dd>{risk.dominantIssue}</dd></div></Facts><Para style={{ marginTop: 12 }}>{risk.count >= 3 ? 'Reports are clustering. Inspect sanitation infrastructure here.' : 'Few reports. No field visit needed yet.'}</Para></Sec>}

      <Sec>
        <Head>What is driving it</Head>
        <Facts>
          <div><dt>{p.disease} cases</dt><dd>{p.cases}<small>{trendKey(p.trend)}</small></dd></div>
          <div><dt>Hospital load</dt><dd>{d.total != null ? d.total : p.cases}<small>reported cases, all diseases</small></dd></div>
          <div><dt>Surface heat</dt><dd>{heat ? `${heat.meanLst.toFixed(1)}°C` : 'No data'}<small>{heat ? `${HEAT[heat.risk][1]} heat risk` : ''}</small></dd></div>
          <div><dt>Water stagnation</dt><dd>{stag ? STAG[stag.level][1] : 'No data'}<small>modelled</small></dd></div>
          <div><dt>ASHA flags</dt><dd>{wd.ashaData ? wd.ashaData.flagged : 0}<small>households</small></dd></div>
          <div><dt>Community reports</dt><dd>{risk.count}<small>last 7 days</small></dd></div>
        </Facts>
      </Sec>
      {v && <Sec><Head>Who is most exposed</Head><Facts>
        <div><dt>Vulnerability</dt><dd>{v.vulnerability_multiplier.toFixed(2)}×</dd></div><div><dt>Immunised</dt><dd>{v.vaccination_coverage}%</dd></div>
        <div><dt>Elderly</dt><dd>{v.elderly_percent}%</dd></div><div><dt>Existing conditions</dt><dd>{v.comorbidity_burden}%</dd></div></Facts></Sec>}
      <Sec style={{ borderBottom: 0, paddingBottom: 28 }}>
        <Head>Suggested actions</Head>
        <Acts>{actions.map((a) => <li key={a.id}>{a.name}<span>{a.hriReduction ? `−${a.hriReduction} projected` : ''}</span></li>)}</Acts>
        <div style={{ marginTop: 14 }}>{queued ? <Button $v="lineInk" $block onClick={onPlanner}><FiCheck size={16} /> Added. Open the planner <FiArrowRight size={16} /></Button> : <Button $block onClick={onQueue}>Add to action planner <FiArrowRight size={16} /></Button>}</div>
      </Sec>
    </Ward>
  );
}

/* ---------- dialogs ---------- */
const Table = styled.table`width: 100%; border-collapse: collapse; font-size: 13px; th, td { text-align: left; padding: 7px 0; border-bottom: 1px solid ${C.line}; } th { color: ${C.grey}; font-weight: 600; }`;
function CaseLog({ id, disease, onClose }) {
  const s = id ? formatDiseaseSignalFromData(id, disease[id] || {}) : null;
  return (
    <Dialog open={!!id} onClose={onClose} title={`${wardNo(id)}: cases, last 30 days`} width={640}>
      {s && <div style={{ padding: 24, maxHeight: '70vh', overflowY: 'auto' }}>
        <IllustrativeTag>Illustrative case data</IllustrativeTag>
        {s.profile && s.profile.map((x) => (
          <section key={x.name} style={{ marginTop: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}><h3 style={{ fontSize: 17 }}>{x.name}</h3><b>{x.activeCases ? `${x.activeCases} active` : 'None'}</b></div>
            {x.activeCases > 0 && <><p style={{ fontSize: 13, color: C.grey, margin: '2px 0 8px' }}>{x.trend}, {String(x.type).toLowerCase()}</p>
              <div style={{ maxHeight: 180, overflowY: 'auto' }} tabIndex={0} role="region" aria-label={`${x.name} timeline`}><Table><thead><tr><th>Date</th><th>Cases</th><th>Status</th></tr></thead><tbody>{(x.timeline || []).map((r, i) => <tr key={i}><td>{r.date}</td><td><b>{r.cases}</b></td><td>{r.status}</td></tr>)}</tbody></Table></div></>}
          </section>
        ))}
      </div>}
    </Dialog>
  );
}
const SCIENCE = {
  mndwi: { t: 'How water is measured', p: 'The Modified Normalized Difference Water Index separates surface water from built-up land.', f: 'MNDWI = (Green − SWIR) / (Green + SWIR)', b: 'Sentinel-2 bands B3 (560 nm) and B11 (1610 nm)', n: 'Values above 0.10 indicate surface water. The ward levels on this map are a simpler model based on vegetation and ward size.' },
  ndvi: { t: 'How vegetation is measured', p: 'The Normalized Difference Vegetation Index estimates how dense and healthy plant cover is.', f: 'NDVI = (NIR − Red) / (NIR + Red)', b: 'Sentinel-2 bands B8 (842 nm) and B4 (665 nm)', n: 'Values under 0.25 go with sparse canopy and more retained surface heat.' },
};
function Science({ topic, onClose }) {
  const s = SCIENCE[topic];
  return <Dialog open={!!s} onClose={onClose} title={s ? s.t : ''}>{s && <div style={{ padding: 24, display: 'grid', gap: 16 }}><p>{s.p}</p><div style={{ background: C.ink, color: C.cream, padding: '20px 18px' }}><div style={{ fontWeight: 800, fontSize: 17 }}>{s.f}</div><div style={{ color: C.greyInk, fontSize: 13, marginTop: 6 }}>{s.b}</div></div><p>{s.n}</p><Button $v="ink" onClick={onClose}>Close</Button></div>}</Dialog>;
}
const Grid = styled.div`display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 16px; padding: 20px 24px 28px; max-height: 68vh; overflow-y: auto;`;
function Reports({ open, onClose, reports, onClear }) {
  const [f, setF] = useState('All');
  const real = reports.filter((r) => !r.isMock); const tg = real.filter((r) => r.source === 'telegram');
  const shown = (f === 'Telegram' ? tg : f === 'Portal' ? real.filter((r) => r.source !== 'telegram') : real).slice().sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  return (
    <Dialog open={open} onClose={onClose} title="Submitted reports" width={980}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, padding: '16px 24px 0', alignItems: 'center' }}>
        {['All', 'Telegram', 'Portal'].map((x) => <Button key={x} $v={f === x ? 'ink' : 'line'} aria-pressed={f === x} onClick={() => setF(x)}>{x}</Button>)}
        {tg.length > 0 && <Button $v="line" style={{ marginLeft: 'auto' }} onClick={onClear}><FiTrash2 size={15} /> Hide Telegram reports</Button>}
      </div>
      <Grid>
        {shown.map((r) => (
          <article key={r.id} style={{ border: `1px solid ${C.line}`, background: '#fff' }}>
            {r.photo_path && <img src={r.photo_path} alt={`Submitted with report: ${r.issue_type}`} loading="lazy" style={{ width: '100%', height: 170, objectFit: 'cover', display: 'block' }} onError={(e) => { e.target.style.display = 'none'; }} />}
            <div style={{ padding: 14 }}><h3 style={{ fontSize: 16 }}>{r.issue_type || r.classification || 'Report'}</h3>
              <p style={{ fontSize: 13, color: C.grey, marginTop: 6 }}>{wardNo(r.sector)}, via {r.source === 'telegram' ? 'Telegram bot' : 'community portal'}<br />{new Date(r.timestamp).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
              {r.note && !/mock|automated/i.test(r.note) && <p style={{ fontSize: 13, marginTop: 8 }}>{r.note}</p>}</div>
          </article>
        ))}
        {!shown.length && <p style={{ color: C.grey, padding: '28px 0' }}>No submitted reports yet. Send one from the community portal or the Telegram bot.</p>}
      </Grid>
    </Dialog>
  );
}

/* ---------- page ---------- */
const DigitalTwin = () => {
  const [geo, setGeo] = useState(null);
  const [failed, setFailed] = useState(false);
  const [tables, setTables] = useState({ disease: {}, heat: {}, stag: {}, ndvi: {} });
  const [community, setCommunity] = useState([]);
  const [telegram, setTelegram] = useState([]);
  const [riskTable, setRiskTable] = useState({});
  const [layer, setLayer] = useState('hri');
  const [showWards, setShowWards] = useState(true);
  const [showCity, setShowCity] = useState(true);
  const [ward, setWard] = useState(null);
  const [queued, setQueued] = useState(() => plannerQueue.getUnconsumed().map((i) => i.sector));
  const [caseLog, setCaseLog] = useState(null);
  const [science, setScience] = useState(null);
  const [reportsOpen, setReportsOpen] = useState(false);
  const [brief, setBrief] = useState(false);
  const field = useRef(null); const wardRef = useRef(null); const side = useRef(null);
  const nav = useNavigate(); const loc = useLocation(); const reduced = useReduced();
  wardRef.current = ward;

  useEffect(() => {
    let live = true;
    loadGeo().then((g) => live && setGeo(g)).catch(() => live && setFailed(true));
    CommunitySanitationManager.initializeData();
    CommunityIntelligenceManager.refresh(); // the planner caches this table before the seed exists
    setCommunity(CommunitySanitationManager.getAllReports());
    setRiskTable(CommunityIntelligenceManager.getRiskTable());
    const readDisease = () => setTables((t) => ({ ...t, disease: DiseaseDataManager.getWardAggregates() }));
    readDisease();
    EnvironmentalDataManager.initialize().then(() => live && setTables((t) => ({ ...t, heat: EnvironmentalDataManager.getAllHeatData() || {}, stag: EnvironmentalDataManager.getAllStagnationData() || {}, ndvi: EnvironmentalDataManager.getAllNDVIData() || {} })));
    const readBot = () => TelegramReportsManager.fetchAndSync().then((all) => live && setTelegram((all || []).filter((r) => r.type === 'sanitation' && r.latitude && r.longitude)));
    readBot();
    const poll = setInterval(readBot, 30000);
    window.addEventListener('urbanome-data-update', readDisease);
    return () => { live = false; clearInterval(poll); window.removeEventListener('urbanome-data-update', readDisease); };
  }, []);

  const values = useMemo(() => {
    if (layer === 'hri' || !layer) {
      const v = hriValues();
      if (!layer) Object.keys(v).forEach((k) => { v[k] = { ...v[k], color: '#3A332D', label: k.slice(-2), word: '', level: 'LOW' }; });
      return v;
    }
    const mk = (lvl, word, label) => ({ color: RISK[lvl].color, level: lvl, word, label });
    return Object.fromEntries(WARDS.map(({ id }) => {
      const k = id.toLowerCase();
      if (layer === 'disease') { const p = formatDiseaseSignalFromData(id, tables.disease[id] || {}).primary; return [id, mk(p.priority || 'LOW', p.displayName || p.name, p.activeCases || 0)]; }
      if (layer === 'heat') { const h = tables.heat[k]; return [id, h ? mk(HEAT[h.risk][0], HEAT[h.risk][1], `${h.meanLst.toFixed(1)}°`) : mk('LOW', '', '')]; }
      if (layer === 'stagnation') { const s = tables.stag[k]; return [id, s ? mk(STAG[s.level][0], STAG[s.level][1], STAG[s.level][1][0]) : mk('LOW', '', '')]; }
      if (layer === 'ndvi') { const n = tables.ndvi[k]; if (!n) return [id, mk('LOW', '', '')]; const b = ndviBand(n.mean); return [id, mk(b[0], b[1], n.mean.toFixed(2))]; }
      const r = riskTable[id] || { count: 0, level: 'LOW' }; return [id, mk(STAG[r.level][0], r.count === 1 ? 'report' : 'reports', r.count)];
    }));
  }, [layer, tables, riskTable]);

  const select = useCallback((id) => {
    setWard(id);
    if (!id) { window.dispatchEvent(new CustomEvent('aheadly-ward-deselected')); return; }
    window.dispatchEvent(new CustomEvent('aheadly-ward-selected', { detail: { wardId: id } }));
    sound.play('tick');
    const f = field.current;
    if (f) f.converge(id, signalSources(id, f), () => sound.play('arrive'));
    if (side.current) { side.current.scrollTop = 0; if (window.innerWidth <= 1024) setTimeout(() => side.current && side.current.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' }), 900); }
  }, [reduced]);
  const onMapPick = useCallback((id) => { if (id) select(id); else if (wardRef.current) select(null); }, [select]);
  const onLand = useCallback(() => { const id = wardRef.current; if (!id) return; if (field.current) field.current.land(id, wardById[id].level); sound.play('land'); }, []);
  useEffect(() => { if (ward && side.current) { const h = side.current.querySelector('[data-ward-title]'); if (h) h.focus({ preventScroll: true }); } }, [ward]);

  const closeBrief = useCallback(() => { setBrief(false); try { sessionStorage.setItem('cue_brief_seen', '1'); } catch (e) { /* storage blocked */ } }, []);
  // Requests from the command palette arrive as router state.
  const asked = loc.state && loc.state.t;
  useEffect(() => {
    const s = loc.state || {};
    if (s.brief) setBrief(true);
    if (s.layer) { setLayer(s.layer); setWard(null); }
    if (s.ward) { closeBrief(); const t = setTimeout(() => select(s.ward), 350); return () => clearTimeout(t); }
    return undefined;
  }, [asked]);
  useEffect(() => {
    let seen = false; try { seen = sessionStorage.getItem('cue_brief_seen') === '1'; } catch (e) { /* storage blocked */ }
    if (seen || (loc.state && (loc.state.ward || loc.state.layer))) return undefined;
    const t = setTimeout(() => setBrief(true), 1500); return () => clearTimeout(t);
  }, []);

  const queue = (id) => { const p = profileOf(id); if (p) { plannerQueue.add(p); setQueued((q) => [...q, id]); sound.play('tick'); } };
  const planFive = () => { WARDS.slice(0, 5).forEach((w) => plannerQueue.add(profileOf(w.id))); closeBrief(); nav('/intervention-planner'); };

  const all = useMemo(() => [...community, ...telegram], [community, telegram]);
  const info = LAYERS[layer];
  const elevated = WARDS.filter((w) => w.hri >= 65).length;

  return (
    <Page>
      <Header>
        <div>
          <h1>Solapur, ward by ward</h1>
          <div className="sub"><span>{elevated} of {WARDS.length} wards are at high or severe risk</span><IllustrativeTag>Illustrative data</IllustrativeTag></div>
        </div>
        <div className="act">
          <Button $v="line" onClick={() => nav('/FutureOverview')}><FiPlayCircle size={17} /> Outbreak replay</Button>
          <Button onClick={() => setBrief(true)}><FiSunrise size={17} /> Morning brief</Button>
        </div>
      </Header>

      <Stage aria-label="Ward map and details">
        <MapBox>
          <MapContainer center={CENTER} zoom={12} zoomSnap={0.25} zoomDelta={0.5} minZoom={10} style={{ height: '100%', width: '100%' }} attributionControl>
            <TileLayer className="cue-tiles" url={DARK_TILES(CARTO_KEY)} attribution={TILE_CREDIT} />
            {layer === 'ndvi' && <ImageOverlay url="/SOLAPURNDVI.png" bounds={NDVI_BOUNDS} opacity={0.85} />}
            <FitCity geo={geo} />
            <LeafletWardField geo={geo} values={values} markers={layer === 'hri' || layer === 'disease' ? HOSPITALS : NONE} selected={ward} onSelect={onMapPick} showWards={showWards} showBoundary={showCity} fillAlpha={layer === 'ndvi' ? 0.4 : 0.84} ambient={layer === 'hri'} fieldRef={field} />
            {layer === 'community' && geo && <ReportPins all={all} field={field} />}
          </MapContainer>
          {!geo && !failed && <div style={{ position: 'absolute', inset: 0, zIndex: 900, display: 'grid', placeItems: 'center', background: C.ink }} role="status"><div style={{ width: 260 }}><Skeleton $ink $h={12} /><div style={{ height: 8 }} /><Skeleton $ink $h={12} $w="70%" /><p style={{ marginTop: 12, fontSize: 14, color: C.greyInk }}>Drawing 16 wards</p></div></div>}
          {failed && <div style={{ position: 'absolute', inset: 0, zIndex: 900, display: 'grid', placeItems: 'center', background: C.ink, padding: 24, textAlign: 'center' }} role="alert"><div><p style={{ marginBottom: 14 }}>The ward boundaries did not load.</p><Button onClick={() => { setFailed(false); loadGeo().then(setGeo).catch(() => setFailed(true)); }}>Try again</Button></div></div>}
          {layer === 'community' && <Button style={{ position: 'absolute', top: 16, right: 16, zIndex: 800 }} onClick={() => setReportsOpen(true)}><FiUsers size={16} /> Submitted reports ({all.filter((r) => !r.isMock).length})</Button>}
          {layer === 'hri' && <Key aria-hidden="true"><span><i style={{ background: C.cream }} /> Satellite signal</span><span><i style={{ background: '#FF8F80', clipPath: 'polygon(35% 0,65% 0,65% 35%,100% 35%,100% 65%,65% 65%,65% 100%,35% 100%,35% 65%,0 65%,0 35%,35% 35%)' }} /> Hospital signal</span><span><i style={{ background: C.field, borderRadius: '50%' }} /> Field signal</span><span style={{ color: C.greyInk }}>Signals simulated</span></Key>}
        </MapBox>

        <Side ref={side} aria-label={ward ? 'Ward details' : 'Map layers'}>
          <div className="sr-only" role="status">{ward ? `${wardById[ward].no} selected. Health risk ${wardById[ward].hri} out of 100, ${RISK[wardById[ward].level].word}.` : ''}</div>
          {ward ? (
            <WardPanel id={ward} layer={layer} tables={tables} onBack={() => select(null)} onLand={onLand} onCaseLog={() => setCaseLog(ward)} onScience={setScience} queued={queued.includes(ward)} onQueue={() => queue(ward)} onPlanner={() => nav('/intervention-planner')} />
          ) : (
            <>
              <Sec>
                <Head>Find a ward</Head>
                <Select aria-label="Choose a ward" value="" onChange={(e) => e.target.value && select(e.target.value)}><option value="">Choose from 16 wards</option>{[...WARDS].sort((a, b) => a.id.localeCompare(b.id)).map((w) => <option key={w.id} value={w.id}>{w.no}{w.label && `, ${w.label}`}: {w.hri}, {RISK[w.level].word}</option>)}</Select>
              </Sec>
              <Sec>
                <Head>Map layers</Head>
                <div style={{ margin: '0 -12px' }}>{Object.entries(LAYERS).map(([k, l]) => <LayerBtn key={k} aria-pressed={layer === k} onClick={() => { setLayer(layer === k ? null : k); sound.play('tick'); }}><l.icon size={17} aria-hidden="true" />{l.name}<i aria-hidden="true" /></LayerBtn>)}</div>
                {info && <div style={{ marginTop: 16 }}><Para>{info.note}</Para><p style={{ fontSize: 12, color: C.greyInk, marginTop: 6 }}>Source: {info.src}</p><Legend>{info.legend.map(([l, t]) => <li key={t}><i style={{ background: l === 'CRITICAL' ? `repeating-linear-gradient(135deg, ${RISK[l].color} 0 3px, ${C.ink} 3px 4.5px)` : RISK[l].color }} />{t}</li>)}</Legend></div>}
              </Sec>
              <Sec>
                <Head right={<IllustrativeTag ink />}>Highest risk</Head>
                {WARDS.slice(0, 5).map((w) => <TopRow key={w.id} onClick={() => select(w.id)}><span className="hv">{w.hri}</span><span className="nm">{w.no}{w.label && `, ${w.label}`}</span><RiskBadge level={w.level} /></TopRow>)}
              </Sec>
              <Sec style={{ borderBottom: 0 }}>
                <Head>Outlines</Head>
                <div style={{ margin: '0 -12px' }}><LayerBtn aria-pressed={showWards} onClick={() => setShowWards(!showWards)}>Wards<i aria-hidden="true" /></LayerBtn><LayerBtn aria-pressed={showCity} onClick={() => setShowCity(!showCity)}>City limit<i aria-hidden="true" /></LayerBtn></div>
              </Sec>
            </>
          )}
        </Side>
      </Stage>

      <CaseLog id={caseLog} disease={tables.disease} onClose={() => setCaseLog(null)} />
      <Science topic={science} onClose={() => setScience(null)} />
      <Reports open={reportsOpen} onClose={() => setReportsOpen(false)} reports={all} onClear={() => setTelegram([])} />
      <MorningBrief open={brief} onClose={closeBrief} onPick={(id) => { closeBrief(); setLayer('hri'); setTimeout(() => select(id), 200); }} onPlan={planFive} />
    </Page>
  );
};
export default DigitalTwin;
