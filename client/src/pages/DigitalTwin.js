import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import styled from 'styled-components';
import { MapContainer, TileLayer, ImageOverlay, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { useLocation, useNavigate } from 'react-router-dom';
import { LayoutGroup, MotionConfig, motion } from 'framer-motion';
import { FiArrowRight, FiArrowUpRight, FiCheck, FiChevronLeft, FiChevronRight, FiCrosshair, FiLayers, FiMap, FiMinus, FiMoon, FiPlus, FiSearch, FiSun, FiTable, FiTrash2, FiX } from 'react-icons/fi';
import 'leaflet/dist/leaflet.css';
import { CommunitySanitationManager } from '../utils/CommunitySanitationManager';
import { CommunityIntelligenceManager } from '../utils/CommunityIntelligenceManager';
import { TelegramReportsManager } from '../utils/TelegramReportsManager';
import { wardVulnerabilityData } from '../data/unifiedHealthData';
import { formatDiseaseSignalFromData } from '../services/diseaseService';
import { getNDVIStatus, getNDVIReason, getStagnationReason, getHeatRiskReason } from '../utils/RiskCalculator';
import { plannerQueue } from '../services/plannerState';
import { BANDS, RISK } from '../cue/tokens';
import { Button, Dialog, IllustrativeTag, Micro, RiskBadge, Skeleton } from '../cue/ui';
import { TableWrap } from '../cue/Page';
import { T, glass } from '../cue/theme';
import { BottomSheet, RiskScale, Segmented, SPRING, useMedia } from '../cue/glass';
import Metric, { MetricGrid } from '../cue/Metric';
import { ISSUE_ICONS, LAYER_ICON, VULN_ICON, actionIcon, diseaseIcon } from '../cue/glass/icons';
import { DayBars, Droplet, Leaf, Thermometer } from '../cue/glass/gauges';
import { trendWord } from '../cue/metrics';
import { recommendationsFor } from '../cue/recommend';
import { toggleAppearance, useAppearance } from '../cue/appearance';
import useWardData from '../cue/useWardData';
import LeafletWardField, { MAP_TILES, TILE_CREDIT, MapCamera } from '../cue/map/LeafletWardField';
import { WARDS, wardById, wardName, wardNo, profileOf, hriValues, HOSPITALS, loadGeo } from '../cue/map/wardModel';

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
const issueIcon = Object.fromEntries(Object.entries(ISSUE_ICONS).map(([k, Icon]) => [k, L.divIcon({
  className: '', iconSize: [22, 22], iconAnchor: [11, 11], popupAnchor: [0, -11],
  html: renderToStaticMarkup(<div style={{ width: 22, height: 22, background: '#fff', color: '#1D1D1F', borderRadius: 11, display: 'grid', placeItems: 'center', boxShadow: '0 0 0 1px rgba(0,0,0,.35), 0 2px 6px rgba(0,0,0,.3)' }}><Icon size={13} /></div>),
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
      <Popup minWidth={240} autoPanPaddingTopLeft={[60, 84]} autoPanPaddingBottomRight={[20, 30]}><div style={{ padding: 16 }}><Micro data-fine={r.isMock ? '' : undefined}>{r.isMock ? 'Illustrative report' : r.source === 'telegram' ? 'Telegram bot report' : 'Community report'}</Micro>
        <h4 style={{ fontSize: 17, margin: '4px 0 2px' }}>{r.issue_type}</h4><div style={{ color: T.grey, fontSize: 13 }}>{wardNo(r.sector)}</div>
        <div style={{ fontSize: 13, marginTop: 10 }}>{HEALTH_CONTEXT[r.issue_type] || 'This issue needs municipal attention.'}</div></div></Popup>
    </Marker>
  ));
}

const HEAT = { EXTREME: ['CRITICAL', 'Extreme'], HIGH: ['HIGH', 'High'], MODERATE: ['MODERATE', 'Moderate'], LOW: ['LOW', 'Low'] };
const STAG = { HIGH: ['HIGH', 'High'], MEDIUM: ['MODERATE', 'Medium'], LOW: ['LOW', 'Low'] };
const ndviBand = (m) => (m < 0.15 ? ['HIGH', 'Very low'] : m < 0.25 ? ['MODERATE', 'Low'] : ['LOW', 'Adequate']);

const LAYERS = {
  hri: { name: 'Health Risk Index', short: 'Risk index', src: 'Illustrative', note: 'Overall public health risk per ward, 0 (lowest) to 100 (highest). Wards at 65 or above need a response.', legend: BANDS.slice().reverse().map((k) => [k, `${RISK[k].word}, ${RISK[k].range}`]) },
  disease: { name: 'Reported disease', short: 'Disease', src: 'Illustrative. Sample hospital records, current week', note: 'Active cases of the leading disease in each ward. Colour shows priority: rising counts rank higher.', legend: [['CRITICAL', 'Severe, rapidly rising'], ['HIGH', 'High, rising'], ['MODERATE', 'Moderate, stable'], ['LOW', 'Low']] },
  community: { name: 'Community reports', short: 'Reports', src: 'Sample reports, plus reports submitted here', note: 'Sanitation problems reported by residents in the last 7 days. Zoom in to see more individual reports.', legend: [['HIGH', '6 or more reports'], ['MODERATE', '3 to 5 reports'], ['LOW', '0 to 2 reports']] },
  heat: { name: 'Surface temperature', short: 'Temperature', src: 'Measured. Satellite file, date not recorded', note: 'Average land surface temperature in °C. The risk level also considers vegetation cover.', legend: [['CRITICAL', 'Extreme'], ['HIGH', 'High'], ['MODERATE', 'Moderate'], ['LOW', 'Low']] },
  stagnation: { name: 'Water stagnation risk', short: 'Stagnation', src: 'Modelled from vegetation and ward area', note: 'Likelihood that water collects after rain, which allows mosquitoes to breed.', legend: [['HIGH', 'High'], ['MODERATE', 'Medium'], ['LOW', 'Low']] },
  ndvi: { name: 'Vegetation (NDVI)', short: 'Vegetation', src: 'Measured. Satellite file, 2023', note: 'Density of plant cover, 0 to 1. Sparse cover retains heat.', legend: [['HIGH', 'Very low, under 0.15'], ['MODERATE', 'Low, 0.15 to 0.25'], ['LOW', 'Adequate, 0.25 and above']] },
};

/* ---------- layout: a full-window map with floating panels ---------- */
const SIDE = 392; const NAV_W = 244; const GAP = 12;
const Page = styled.div`position: relative; height: 100%; overflow: hidden; isolation: isolate; font-family: var(--t-font); color: ${T.ink}; background: var(--t-map); -webkit-font-smoothing: antialiased;
  h2 { font-size: 26px; font-weight: 700; letter-spacing: -.022em; line-height: 1.15; } h3 { font-size: 17px; font-weight: 650; letter-spacing: -.012em; line-height: 1.3; margin: 0 0 10px; } p { font-size: 14px; line-height: 1.5; }`;
const MapBox = styled.div`position: absolute; inset: 0; isolation: isolate; z-index: 0; .leaflet-bottom.leaflet-right { right: ${(p) => p.$right}px; bottom: ${(p) => p.$bottom}px; transition: right 300ms, bottom 300ms; }`;
const Bar = styled.div`position: absolute; z-index: 900; top: ${GAP}px; left: ${NAV_W + GAP}px; right: ${(p) => p.$right}px; display: flex; gap: 8px; justify-content: space-between; pointer-events: none; > * { pointer-events: auto; ${glass} border-radius: 14px; } > *:only-child { margin-left: auto; } @media (max-width: 1024px) { top: 68px; left: 8px; right: 8px; }`;
const Side = styled(motion.aside)`position: absolute; z-index: 1000; right: ${GAP}px; top: ${GAP}px; bottom: ${GAP}px; width: ${SIDE - GAP}px; overflow-y: auto; overscroll-behavior: contain; ${glass} background: var(--t-panel); border-radius: 20px;`;
const Pad = styled.div`padding: 20px 20px 8px; @media (max-width: 1024px) { padding: 4px 18px 8px; }`;
const Tools = styled.div`position: absolute; z-index: 900; right: ${(p) => p.$right}px; bottom: ${GAP + 26}px; display: grid; gap: 8px; justify-items: end; @media (max-width: 1024px) { right: 8px; top: 126px; bottom: auto; }`;
const Stack = styled.div`display: grid; ${glass} border-radius: 14px; overflow: hidden; button { width: 42px; height: 42px; padding: 0; display: grid; place-items: center; background: none; color: ${T.ink}; border-bottom: 1px solid ${T.line}; transition: background 140ms; } button:last-child { border-bottom: 0; } button:hover { background: ${T.fill}; } button:active svg { transform: scale(.88); } svg { transition: transform 140ms; } button:focus-visible { outline-offset: -3px; } @media (pointer: coarse) { button { width: 44px; height: 44px; } }`;
const Menu = styled(motion.div)`position: absolute; right: 52px; top: 0; width: 230px; padding: 6px; ${glass} background: var(--t-panel); border-radius: 14px; transform-origin: 100% 40px; label { display: flex; align-items: center; gap: 10px; min-height: 40px; padding: 0 10px; border-radius: 9px; font-size: 14px; cursor: pointer; } label:hover { background: ${T.fill}; } input { width: 17px; height: 17px; padding: 0; margin: 0; accent-color: ${T.btn}; }`;
const Key = styled.div`font-size: 13px; line-height: 1.4; b { font-weight: 600; display: block; } small { display: block; font-size: 12px; color: ${T.grey}; margin-bottom: 9px; } ul { list-style: none; display: grid; gap: 6px; } li { display: flex; align-items: center; gap: 9px; } i { width: 16px; height: 16px; border-radius: 5px; flex: none; box-shadow: inset 0 0 0 1px rgba(0,0,0,.22); } .h { width: 16px; height: 16px; border-radius: 50%; background: #fff; color: #1D1D1F; border: 1.4px solid #1D1D1F; display: grid; place-items: center; font: 700 9px var(--t-font); }
  &.map { position: absolute; z-index: 800; left: ${NAV_W + GAP}px; bottom: ${GAP}px; @media (max-width: 1500px) { bottom: 100px; } max-width: 250px; padding: 13px 16px; ${glass} border-radius: 16px; pointer-events: none; } &.side { margin: 14px 0 4px; ul { grid-template-columns: 1fr 1fr; } }`;
const Find = styled.div`position: relative; margin: 16px 0 8px; svg { position: absolute; left: 12px; top: 50%; margin-top: -8px; color: ${T.grey}; pointer-events: none; } && input { width: 100%; height: 40px; border: 0; border-radius: 11px; padding: 0 12px 0 36px; font: 400 15px var(--t-font); background: ${T.fill}; color: ${T.ink}; } input::placeholder { color: ${T.grey}; opacity: 1; } @media (pointer: coarse) { && input { height: 44px; font-size: 16px; } }`;
const List = styled.ul`list-style: none; margin: 0 -10px;`;
const Row = styled.button`&& { width: 100%; display: grid; grid-template-columns: 38px minmax(0, 1fr) auto 16px; align-items: center; gap: 12px; padding: 9px 10px; border-radius: 13px; background: none; color: ${T.ink}; text-align: left; font: 400 13px/1.35 var(--t-font); transition: background 140ms, transform 160ms; } &&:hover { background: ${T.fill}; } &&:active { transform: scale(.985); } &&:focus-visible { outline-offset: -2px; } b { display: block; font-size: 15px; font-weight: 600; letter-spacing: -.01em; } .m { color: ${T.grey}; } .v { font-size: 17px; font-weight: 600; letter-spacing: -.02em; font-variant-numeric: tabular-nums; text-align: right; } > svg { color: ${T.grey}; }`;
const Tile = styled(motion.span)`display: grid; place-items: center; width: ${(p) => p.$s}px; height: ${(p) => p.$s}px; border-radius: ${(p) => Math.round(p.$s * 0.29)}px; background: ${(p) => p.$c}; color: ${(p) => p.$on}; font-size: ${(p) => Math.round(p.$s * 0.38)}px; font-weight: 650; letter-spacing: -.02em; box-shadow: inset 0 0 0 1px rgba(0,0,0,.12); transition: background 320ms;`;
const Back = styled.button`&& { display: inline-flex; align-items: center; gap: 3px; margin: -4px 0 12px -6px; padding: 4px 8px 4px 2px; min-height: 32px; border-radius: 9px; background: none; color: ${T.action}; font: 500 15px var(--t-font); } &&:hover { background: ${T.fill}; } @media (pointer: coarse) { && { min-height: 44px; } }`;
const Score = styled.div`margin-top: 18px; display: flex; align-items: baseline; gap: 8px; b { font-size: 44px; font-weight: 700; letter-spacing: -.04em; line-height: 1; font-variant-numeric: tabular-nums; } span { font-size: 15px; color: ${T.grey}; } > :last-child { margin-left: auto; align-self: center; color: ${T.ink}; }`;
const Block = styled.section`padding: 20px 0 4px; .tiles > div > div:first-child:nth-last-child(odd) { grid-column: 1 / -1; }`;
const Steps = styled.ol`list-style: none; border-radius: 14px; background: var(--t-tile); li > i { grid-row: 1 / 3; width: 36px; height: 36px; border-radius: 11px; display: grid; place-items: center; background: ${T.actionSoft}; color: ${T.action}; } li { display: grid; grid-template-columns: 36px minmax(0, 1fr) auto; align-items: center; gap: 2px 12px; padding: 12px 14px; font-size: 13px; color: ${T.grey}; } li + li { border-top: 1px solid ${T.line}; } b { font-size: 14px; font-weight: 600; color: ${T.ink}; } em { font-style: normal; font-size: 14px; font-weight: 600; color: ${T.ink}; font-variant-numeric: tabular-nums; }`;
const Dock = styled.div`position: sticky; bottom: 0; z-index: 2; padding: 12px 20px 16px; @media (max-width: 1024px) { &::after { content: ''; position: absolute; left: 0; right: 0; top: 100%; height: 100vh; background: var(--t-surface); } } background: linear-gradient(to top, var(--t-surface) 70%, transparent); && button { min-height: 46px; border-radius: 13px; font-size: 15px; }`;
const Cell = styled.button`&& { background: none; padding: 0; color: ${T.action}; font: inherit; font-weight: 600; text-align: left; min-height: 24px; } &&:hover { text-decoration: underline; }`;
const Sheet = styled(motion.section)`position: absolute; z-index: 850; left: ${NAV_W + GAP}px; top: 66px; bottom: ${GAP}px; right: ${(p) => p.$right}px; display: flex; flex-direction: column; border-radius: 20px; overflow: hidden; background: ${T.surface}; box-shadow: var(--t-shadow); header { padding: 20px 22px 14px; p { color: ${T.grey}; margin-top: 4px; } } @media (max-width: 1024px) { left: 8px; right: 8px; top: 126px; bottom: 8px; header { padding: 16px 16px 12px; } }`;
const Cover = styled.div`position: absolute; inset: 0; z-index: 950; display: grid; place-items: center; background: var(--t-map); padding: 24px; text-align: center;`;
const Kinds = styled.ul`list-style: none; display: flex; flex-wrap: wrap; gap: 4px 10px; margin-top: 8px; li { display: inline-flex; align-items: center; gap: 4px; font-size: 13px; font-weight: 600; font-variant-numeric: tabular-nums; } svg { color: ${T.grey}; }`;
const Arrow = styled.span`display: inline-flex; vertical-align: -3px; margin-left: 5px; color: ${(p) => (p.$up ? 'var(--t-severe)' : T.grey)};`;
// Reports from the last 7 days in one ward, counted by problem. Same window and sources as the ward total.
const reportKinds = (id) => {
  const from = Date.now() - 7 * 864e5; const n = {};
  [...CommunitySanitationManager.getAllReports(), ...TelegramReportsManager.getAll().filter((r) => r.type === 'sanitation')].forEach((r) => { if (r.sector === id && new Date(r.timestamp) >= from) n[r.issue_type] = (n[r.issue_type] || 0) + 1; });
  return Object.entries(n).filter(([k]) => ISSUE_ICONS[k]).sort((a, b) => b[1] - a[1]);
};
const place = (w) => w.label || w.no;

/* ---------- ward panel ---------- */
function WardPanel({ id, layer, tables, onLayer, onPreview, onBack, onCaseLog, onScience, queued, onQueue, onPlanner }) {
  const w = wardById[id]; const p = profileOf(id); const k = id.toLowerCase(); const heat = tables.heat[k]; const stag = tables.stag[k]; const ndvi = tables.ndvi[k];
  const v = wardVulnerabilityData[id]; const risk = CommunityIntelligenceManager.getSectorRisk(id); const recs = recommendationsFor(id, tables);
  const temps = Object.values(tables.heat).map((h) => h.meanLst); const mean = temps.reduce((a, b) => a + b, 0) / (temps.length || 1); const low = Math.floor(Math.min(...temps)) - 1; const high = Math.ceil(Math.max(...temps)) + 1;
  const gap = heat ? Math.round((heat.meanLst - mean) * 10) / 10 : 0; const lead = formatDiseaseSignalFromData(id, tables.disease[id] || {}).primary; const days = lead.activeCases ? lead.timeline.map((d) => d.cases).reverse() : null;
  const word = trendWord(p.trend); const kinds = reportKinds(id); const Trend = word === 'Stable' ? FiArrowRight : FiArrowUpRight;
  const on = (k, name) => ({ on: layer === k, name, toggle: () => onLayer(layer === k ? 'hri' : k), preview: onPreview && ((x) => onPreview(x ? k : null)) });
  const rise = (n) => ({ initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { ...SPRING, delay: 0.04 * n } });
  return (
    <>
      <Pad>
        <Back type="button" onClick={onBack}><FiChevronLeft size={20} aria-hidden="true" />All wards</Back>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <Tile layoutId={`ward-${id}`} transition={SPRING} $s={52} $c={RISK[w.level].color} $on={RISK[w.level].on} aria-hidden="true">{id.slice(-2)}</Tile>
          <motion.div {...rise(0)} style={{ minWidth: 0 }}><h2 tabIndex={-1} data-ward-title style={{ outline: 'none' }}>{place(w)}</h2><div style={{ fontSize: 14, color: T.grey, marginTop: 2 }}>{w.label ? `${w.no}, Solapur` : 'Solapur'}</div></motion.div>
        </div>
        <motion.div {...rise(1)}>
          <Score><b>{w.hri}</b><span>out of 100</span><RiskBadge level={w.level}>{RISK[w.level].word} risk</RiskBadge></Score>
          <RiskScale key={id} value={w.hri} level={w.level} />
          <p style={{ marginTop: 32 }}><b style={{ fontWeight: 600 }}>Health Risk Index.</b> {w.hri >= 65 ? 'Above the response threshold, so this ward needs a response.' : 'Below the response threshold. Continue routine monitoring.'}<span data-fine> Illustrative.</span></p>
        </motion.div>
        <Block as={motion.section} {...rise(2)}>
          <h3>Current indicators</h3>
          <div className="tiles"><MetricGrid $min="145px">
            <Metric k="cases" name={`Reported ${p.disease.toLowerCase()} cases`} value={p.cases} Icon={diseaseIcon(p.disease)} map={on('disease', 'reported disease')} note={<>Trend: {word.toLowerCase()}<Arrow $up={word !== 'Stable'}><Trend size={16} aria-hidden="true" /></Arrow></>}
              wide art={days && <><DayBars data={days} color={word === 'Stable' ? 'var(--t-action)' : 'var(--t-severe)'} /><div style={{ fontSize: 12, color: T.grey, marginTop: 4, textAlign: 'right' }}>Daily, last 30 days</div></>} />
            <Metric k="lst" name="Surface temperature" value={heat ? heat.meanLst.toFixed(1) : 'No data'} map={heat && on('heat', 'surface temperature')} note={heat && `${HEAT[heat.risk][1]} heat risk, ${gap ? `${Math.abs(gap).toFixed(1)}° ${gap > 0 ? 'above' : 'below'}` : 'equal to'} the ward average`}
              art={heat && <Thermometer value={heat.meanLst} min={low} max={high} mean={mean} color={RISK[HEAT[heat.risk][0]].color} />} extra={heat && `The thermometer runs from ${low} to ${high} °C. Its tick marks the average of the ${temps.length} wards, ${mean.toFixed(1)} °C.`} /><Metric k="stag" value={stag ? STAG[stag.level][1] : 'No data'} map={stag && on('stagnation', 'water stagnation risk')} art={stag && <Droplet level={stag.level} />} extra="The droplet shows the level, low, medium or high. It is not a water depth." />
            <Metric k="reports" value={risk.count} Icon={LAYER_ICON.community} map={on('community', 'community reports')} note={risk.count ? `Most common: ${String(risk.dominantIssue).toLowerCase()}` : 'None received'}>
              {kinds.length > 0 && <Kinds aria-label="Reports by problem">{kinds.map(([t, n]) => { const I = ISSUE_ICONS[t]; return <li key={t} title={t}><I size={17} aria-hidden="true" />{n}<span className="sr-only"> {t}</span></li>; })}</Kinds>}
            </Metric><Metric k="ndvi" unit="of 1" value={ndvi ? ndvi.mean.toFixed(2) : 'No data'} map={ndvi && on('ndvi', 'vegetation')} note={ndvi && `${ndviBand(ndvi.mean)[1]} cover`} art={ndvi && <Leaf value={ndvi.mean} />} extra="The leaf fills from 0 at the bottom to 1 at the top." />
          </MetricGrid></div>
          {layer === 'heat' && heat && <p style={{ marginTop: 12 }}>{getHeatRiskReason(heat.risk)}</p>}
          {layer === 'stagnation' && stag && <p style={{ marginTop: 12 }}>{getStagnationReason(stag.level)} Mean slope {stag.slope}°, ward area {stag.totalArea.toFixed(1)} km².</p>}
          {layer === 'ndvi' && ndvi && <p style={{ marginTop: 12 }}>{getNDVIReason(getNDVIStatus(ndvi.mean))}</p>}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}><Button $v="line" onClick={onCaseLog}>View case history</Button>{(layer === 'stagnation' || layer === 'ndvi') && <Button $v="line" onClick={() => onScience(layer === 'ndvi' ? 'ndvi' : 'mndwi')}>View measurement method</Button>}</div>
        </Block>
        <Block as={motion.section} {...rise(3)}>
          <h3>Recommended interventions</h3>
          <Steps>{recs.slice(0, 3).map((a) => { const I = actionIcon(a.name); return <li key={a.id}><i><I size={20} aria-hidden="true" /></i><b>{a.title}</b><em>{a.hriReduction ? `−${a.hriReduction} points` : ''}</em><span>{a.lead || <span data-fine>Lead department not yet specified</span>}</span></li>; })}</Steps>
          <p style={{ color: T.grey, fontSize: 13, marginTop: 10 }}>Points show the projected change in the Health Risk Index<span data-fine>, an untested planning assumption</span>. Evidence and resources are in intervention planning.</p>
        </Block>
        {v && <Block as={motion.section} {...rise(4)}><h3>Population vulnerability</h3><MetricGrid $min="145px"><Metric k="vuln" Icon={VULN_ICON.vuln} value={v.vulnerability_multiplier.toFixed(2)} /><Metric k="vacc" Icon={VULN_ICON.vacc} value={v.vaccination_coverage} /><Metric k="elderly" Icon={VULN_ICON.elderly} value={v.elderly_percent} /><Metric k="comorbid" Icon={VULN_ICON.comorbid} value={v.comorbidity_burden} /></MetricGrid></Block>}
      </Pad>
      <Dock>{queued ? <Button $block onClick={onPlanner}><FiCheck size={17} aria-hidden="true" />Open {w.no} plan</Button> : <Button $block onClick={onQueue}>Add {w.no} to intervention planning</Button>}</Dock>
    </>
  );
}

/* ---------- all wards ---------- */
const RANK = { CRITICAL: 0, HIGH: 1, MODERATE: 2, LOW: 3, MINIMAL: 4 };
function WardList({ layer, values, onPick, onPoint, children }) {
  const [q, setQ] = useState(''); const info = LAYERS[layer];
  const rows = useMemo(() => [...WARDS].sort((a, b) => { if (layer === 'hri') return b.hri - a.hri; const x = values[a.id]; const y = values[b.id]; const d = (parseFloat(y.label) || 0) - (parseFloat(x.label) || 0); return RANK[x.level] - RANK[y.level] || (layer === 'ndvi' ? -d : d) || a.id.localeCompare(b.id); }), [layer, values]);
  const s = q.trim().toLowerCase(); const shown = rows.filter((w) => !s || `${w.no} ${w.label}`.toLowerCase().includes(s));
  const meta = (w) => { const v = values[w.id]; if (layer === 'hri') return `${RISK[w.level].word} risk`; if (layer === 'disease') return v.word.replace('active cases, ', ''); if (layer === 'community') return `${v.label === 1 ? 'Report' : 'Reports'} in 7 days`; if (layer === 'heat') return v.word.replace('°C, ', '').replace(/^./, (c) => c.toUpperCase()); if (layer === 'ndvi') return v.word.replace('NDVI, ', '').replace(/^./, (c) => c.toUpperCase()); return 'Stagnation risk'; };
  return (
    <Pad style={{ paddingBottom: 14 }}>
      <h2>Solapur wards</h2>
      <p style={{ color: T.grey, marginTop: 6 }}>{info.note}</p>
      {children}
      <Find><FiSearch size={16} aria-hidden="true" /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a ward" aria-label="Find a ward by number or name" /></Find>
      <List aria-label={`Wards, highest concern first, by ${info.name.toLowerCase()}`}>
        {shown.map((w) => { const v = values[w.id]; const r = RISK[v.level || 'LOW']; return (
          <motion.li key={w.id} layout="position" transition={SPRING}>
            <Row type="button" onClick={() => onPick(w.id)} onMouseEnter={() => onPoint(w.id)} onMouseLeave={() => onPoint(null)} onFocus={() => onPoint(w.id)} onBlur={() => onPoint(null)}>
              <Tile layoutId={`ward-${w.id}`} transition={SPRING} $s={38} $c={v.color} $on={r.on}>{w.id.slice(-2)}</Tile>
              <span><b>{place(w)}</b><span className="m">{w.label ? `${w.no}. ` : ''}{layer === 'disease' && React.createElement(diseaseIcon(v.word), { size: 15, 'aria-hidden': true, style: { display: 'inline-block', verticalAlign: '-3px', marginRight: 4 } })}{meta(w)}</span></span><span className="v">{v.label}{layer === 'heat' && '°'}</span><FiChevronRight size={16} aria-hidden="true" />
            </Row>
          </motion.li>); })}
      </List>
      {!shown.length && <p role="status" style={{ color: T.grey, padding: '12px 0' }}>No ward matches “{q}”.</p>}
    </Pad>
  );
}

function WardTable({ tables, onPick }) {
  return (
    <TableWrap tabIndex={0} role="region" aria-label="Ward indicators" style={{ border: 0, borderRadius: 0, flex: 1, minHeight: 0, overflow: 'auto' }}>
      <table><thead><tr>{['Ward', 'Locality', 'HRI', 'Risk level', 'Disease', 'Cases', 'Temp. (°C)', 'NDVI', 'Stagnation', 'Reports'].map((h, i) => <th key={h} scope="col" className={[2, 5, 6, 7, 9].includes(i) ? 'num' : ''}>{h}</th>)}</tr></thead>
        <tbody>{WARDS.map((w) => { const p = profileOf(w.id); const k = w.id.toLowerCase(); const h = tables.heat[k]; const n = tables.ndvi[k]; const s = tables.stag[k]; return <tr key={w.id}><th scope="row" style={{ whiteSpace: 'nowrap' }}><Cell type="button" onClick={() => onPick(w.id)}>{w.no}</Cell></th><td>{w.label || 'Not named'}</td><td className="num">{w.hri}</td><td><RiskBadge level={w.level} /></td><td>{p.disease}</td><td className="num">{p.cases}</td><td className="num">{h ? h.meanLst.toFixed(1) : 'No data'}</td><td className="num">{n ? n.mean.toFixed(2) : 'No data'}</td><td>{s ? STAG[s.level][1] : 'No data'}</td><td className="num">{(tables.reports[w.id] || {}).count || 0}</td></tr>; })}</tbody></table>
    </TableWrap>
  );
}

/* ---------- dialogs ---------- */
const Table = styled.table`width: 100%; border-collapse: collapse; font-size: 13px; th, td { text-align: left; padding: 7px 0; border-bottom: 1px solid ${T.line}; } th { color: ${T.grey}; font-weight: 600; }`;
function CaseLog({ id, disease, onClose }) {
  const s = id ? formatDiseaseSignalFromData(id, disease[id] || {}) : null;
  return (
    <Dialog open={!!id} onClose={onClose} title={`${wardNo(id)}: cases, last 30 days`} width={640}>
      {s && <div style={{ padding: 24, maxHeight: '70vh', overflowY: 'auto' }}>
        <IllustrativeTag>Illustrative case data</IllustrativeTag>
        {s.profile && s.profile.map((x) => (
          <section key={x.name} style={{ marginTop: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}><h3 style={{ fontSize: 17 }}>{x.name}</h3><b>{x.activeCases ? `${x.activeCases} active` : 'None'}</b></div>
            {x.activeCases > 0 && <><p style={{ fontSize: 13, color: T.grey, margin: '2px 0 8px' }}>{x.trend}, {String(x.type).toLowerCase()}</p>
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
  return <Dialog open={!!s} onClose={onClose} title={s ? s.t : ''}>{s && <div style={{ padding: 24, display: 'grid', gap: 16 }}><p>{s.p}</p><div style={{ background: T.fill, padding: '14px 16px', borderRadius: 14 }}><div style={{ fontWeight: 600, fontSize: 17 }}>{s.f}</div><div style={{ color: T.grey, fontSize: 13, marginTop: 6 }}>{s.b}</div></div><p>{s.n}</p></div>}</Dialog>;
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
          <article key={r.id} style={{ border: `1px solid ${T.line}`, background: T.surface, borderRadius: 14, overflow: 'hidden' }}>
            {r.photo_path && <img src={r.photo_path} alt={`Submitted with report: ${r.issue_type}`} loading="lazy" style={{ width: '100%', height: 170, objectFit: 'cover', display: 'block' }} onError={(e) => { e.target.style.display = 'none'; }} />}
            <div style={{ padding: 14 }}><h3 style={{ fontSize: 16 }}>{r.issue_type || r.classification || 'Report'}</h3>
              <p style={{ fontSize: 13, color: T.grey, marginTop: 6 }}>{wardNo(r.sector)}, via {r.source === 'telegram' ? 'Telegram bot' : 'community portal'}<br />{new Date(r.timestamp).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
              {r.note && !/mock|automated/i.test(r.note) && <p style={{ fontSize: 13, marginTop: 8 }}>{r.note}</p>}</div>
          </article>
        ))}
        {!shown.length && <p style={{ color: T.grey, padding: '28px 0' }}>No submitted reports yet. Send one from the community portal or the Telegram bot.</p>}
      </Grid>
    </Dialog>
  );
}

/* ---------- page ---------- */
const DigitalTwin = () => {
  const tables = useWardData();
  const [geo, setGeo] = useState(null);
  const [failed, setFailed] = useState(false);
  const [community, setCommunity] = useState([]);
  const [telegram, setTelegram] = useState([]);
  const [chosen, setLayer] = useState('hri'); const [preview, setPreview] = useState(null); const layer = preview || chosen; // layer is what the map shows now
  const [view, setView] = useState('map');
  const [showWards, setShowWards] = useState(true);
  const [showCity, setShowCity] = useState(true);
  const [ward, setWard] = useState(null);
  const [queued, setQueued] = useState(() => plannerQueue.items.map((i) => i.sector));
  const [caseLog, setCaseLog] = useState(null);
  const [science, setScience] = useState(null);
  const [reportsOpen, setReportsOpen] = useState(false);
  const [map, setMap] = useState(null); const [menu, setMenu] = useState(false); const [snap, setSnap] = useState('half');
  const theme = useAppearance();
  const small = useMedia('(max-width: 1024px)'); const page = useRef(null); const [height, setHeight] = useState(800);
  const [bright, setBright] = useState(null); // wards named in the current Ask CUE answer
  const field = useRef(null); const wardRef = useRef(null); const side = useRef(null);
  const nav = useNavigate(); const loc = useLocation();
  wardRef.current = ward;

  useEffect(() => {
    let on = true;
    loadGeo().then((g) => on && setGeo(g)).catch(() => on && setFailed(true));
    CommunitySanitationManager.initializeData(); setCommunity(CommunitySanitationManager.getAllReports());
    const readBot = () => TelegramReportsManager.fetchAndSync().then((all) => on && setTelegram((all || []).filter((r) => r.type === 'sanitation' && r.latitude && r.longitude)));
    readBot(); const poll = setInterval(readBot, 30000);
    return () => { on = false; clearInterval(poll); };
  }, []);

  useLayoutEffect(() => { const el = page.current; const f = () => setHeight(el.clientHeight); f(); const ro = new ResizeObserver(f); ro.observe(el); return () => ro.disconnect(); }, []);
  const tools = useRef(null);
  useEffect(() => {
    if (!menu) return undefined;
    const away = (e) => { if (e.type === 'keydown' ? e.key === 'Escape' : !tools.current.contains(e.target)) setMenu(false); };
    document.addEventListener('pointerdown', away); document.addEventListener('keydown', away); return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', away); };
  }, [menu]);

  const values = useMemo(() => {
    if (layer === 'hri') return hriValues();
    const mk = (lvl, word, label) => ({ color: RISK[lvl].color, level: lvl, word, label }); const none = { color: '#E9EDF1', level: 'LOW', word: 'No data', label: '' };
    return Object.fromEntries(WARDS.map(({ id }) => {
      const k = id.toLowerCase();
      if (layer === 'disease') { const p = formatDiseaseSignalFromData(id, tables.disease[id] || {}).primary; return [id, mk(p.priority || 'LOW', `active cases, ${p.displayName || p.name}`, p.activeCases || 0)]; }
      if (layer === 'heat') { const h = tables.heat[k]; return [id, h ? mk(HEAT[h.risk][0], `°C, ${HEAT[h.risk][1].toLowerCase()} heat risk`, h.meanLst.toFixed(1)) : none]; }
      if (layer === 'stagnation') { const s = tables.stag[k]; return [id, s ? mk(STAG[s.level][0], 'stagnation risk', STAG[s.level][1]) : none]; }
      if (layer === 'ndvi') { const n = tables.ndvi[k]; if (!n) return [id, none]; const b = ndviBand(n.mean); return [id, mk(b[0], `NDVI, ${b[1].toLowerCase()} cover`, n.mean.toFixed(2))]; }
      const r = tables.reports[id] || { count: 0, level: 'LOW' }; return [id, mk(STAG[r.level][0], r.count === 1 ? 'report in 7 days' : 'reports in 7 days', r.count)];
    }));
  }, [layer, tables]);
  const tip = (id) => { const v = values[id]; return v ? `${wardName(id)}: ${layer === 'hri' ? `HRI ${v.label}, ${v.word.toLowerCase()} risk` : `${v.label} ${v.word}`.trim()}` : ''; };

  const select = useCallback((id) => {
    setWard(id); setPreview(null);
    if (!id) { window.dispatchEvent(new CustomEvent('aheadly-ward-deselected')); return; }
    window.dispatchEvent(new CustomEvent('aheadly-ward-selected', { detail: { wardId: id } }));
    if (side.current) side.current.scrollTop = 0; setSnap((x) => (x === 'peek' ? 'half' : x));
  }, []);
  const onMapPick = useCallback((id) => { setBright(null); if (id) select(id); else if (wardRef.current) select(null); }, [select]);
  useEffect(() => { if (ward && side.current) { const h = side.current.querySelector('[data-ward-title]'); if (h) h.focus({ preventScroll: true }); } }, [ward]);

  // Requests from search, the overview and other pages arrive as router state.
  const asked = loc.state && loc.state.t;
  useEffect(() => { const f = (e) => { const d = e.detail; setBright(d ? d.wards : null); if (d && d.wards.length > 1) { setWard(null); window.dispatchEvent(new CustomEvent('aheadly-ward-deselected')); setView('map'); if (d.layer) setLayer(d.layer); } }; window.addEventListener('cue-ask-focus', f); return () => window.removeEventListener('cue-ask-focus', f); }, []);
  useEffect(() => { if (field.current) field.current.setFocus(bright && bright.length < WARDS.length ? bright : null); }, [bright, geo, map]);
  useEffect(() => { const s = loc.state || {}; if (s.layer) { setLayer(s.layer); setWard(null); setView('map'); } if (s.focus) setBright(s.focus); if (s.ward) { setBright(null); select(s.ward); } }, [asked]);

  const queue = (id) => { const p = profileOf(id); if (p) { plannerQueue.add(p); setQueued((q) => [...q, id]); } };
  const all = useMemo(() => [...community, ...telegram], [community, telegram]); const info = LAYERS[layer];
  const legend = (cls) => <Key className={cls}><b>{info.name}</b><small data-fine={/illustrative|sample/i.test(info.src) ? '' : undefined}>{info.src}</small><ul>{info.legend.map(([l, t]) => <li key={t}><i style={{ background: RISK[l].color }} />{t}</li>)}{(layer === 'hri' || layer === 'disease') && <li><span className="h" aria-hidden="true">H</span>Hospital, when zoomed in</li>}</ul></Key>;
  const table = view === 'table'; const panel = !table || !!ward; const right = !small && panel ? SIDE + GAP : GAP;
  const sheet = snap === 'peek' ? 150 : Math.round(height * 0.44);
  const insets = small ? { left: 14, top: 130, right: 14, bottom: Math.min(sheet, height * 0.44) + 24 } : { left: NAV_W + GAP + 8, top: 74, right: right + 58, bottom: 34 };
  const point = (id) => field.current && field.current.setHover(id);
  const body = ward
    ? <WardPanel key={ward} id={ward} layer={chosen} tables={tables} onLayer={(k) => { setLayer(k); setPreview(null); setView('map'); setSnap('half'); }} onPreview={small || table ? null : setPreview} onBack={() => select(null)} onCaseLog={() => setCaseLog(ward)} onScience={setScience} queued={queued.includes(ward)} onQueue={() => queue(ward)} onPlanner={() => nav('/intervention-planner', { state: { ward, t: Date.now() } })} />
    : <WardList layer={layer} values={values} onPick={select} onPoint={point}>{small && legend('side')}{layer === 'community' && <Button $v="line" style={{ marginTop: 12 }} onClick={() => setReportsOpen(true)}>View submitted reports ({all.filter((r) => !r.isMock).length})</Button>}</WardList>;
  const label = ward ? 'Ward details' : 'All wards';

  return (
    <MotionConfig reducedMotion="user">
      <Page ref={page}>
        <h1 className="sr-only">Ward risk map</h1>
        <div className="sr-only" role="status">{ward ? `${wardById[ward].no} selected. Health Risk Index ${wardById[ward].hri} out of 100, ${RISK[wardById[ward].level].word}.` : ''}</div>

        <MapBox $right={small ? 0 : right - 6} $bottom={small ? (table ? 0 : sheet) : 4} inert={table ? '' : undefined}>
          <MapContainer ref={setMap} center={CENTER} zoom={12} zoomSnap={0.25} zoomDelta={0.5} minZoom={10} zoomControl={false} style={{ height: '100%', width: '100%' }} attributionControl>
            <TileLayer key={theme} url={MAP_TILES(CARTO_KEY, theme === 'dark' ? 'dark_all' : 'light_all')} attribution={TILE_CREDIT} />
            {layer === 'ndvi' && <ImageOverlay url="/SOLAPURNDVI.png" bounds={NDVI_BOUNDS} opacity={0.85} className="cue-fade" />}
            <LeafletWardField live theme={theme} font="-apple-system, BlinkMacSystemFont, Inter, sans-serif" geo={geo} values={values} tip={tip} markers={layer === 'hri' || layer === 'disease' ? HOSPITALS : NONE} selected={ward} onSelect={onMapPick} showWards={showWards} showBoundary={showCity} fillAlpha={layer === 'ndvi' ? 0.45 : 0.82} fieldRef={field} />
            <MapCamera geo={geo} selected={ward} insets={insets} />
            {layer === 'community' && geo && <ReportPins all={all} field={field} />}
          </MapContainer>
        </MapBox>
        {!geo && !failed && <Cover role="status"><div style={{ width: 240 }}><Skeleton $h={6} style={{ borderRadius: 3 }} /><p style={{ marginTop: 14, color: T.grey }}>Loading ward boundaries</p></div></Cover>}
        {failed && <Cover role="alert"><div><p style={{ marginBottom: 14 }}>The ward boundaries could not be loaded.</p><Button onClick={() => { setFailed(false); loadGeo().then(setGeo).catch(() => setFailed(true)); }}>Try again</Button></div></Cover>}

        <Bar $right={right}>
          {!table && <Segmented label="Indicator shown on the map" value={layer} onChange={(k) => { setLayer(k); setPreview(null); }} items={Object.entries(LAYERS).map(([k, l]) => { const I = LAYER_ICON[k]; return [k, <><I className="ic" size={17} aria-hidden="true" />{l.short}</>]; })} />}
          <Segmented label="View" value={view} onChange={setView} style={{ flex: 'none' }} items={[['map', <FiMap size={16} aria-hidden="true" />, 'Map view'], ['table', <FiTable size={16} aria-hidden="true" />, 'Table view']]} />
        </Bar>

        {!table && (
          <Tools ref={tools} $right={right}>
            <div style={{ position: 'relative' }}>
              {menu && <Menu id="map-areas" role="group" aria-label="Areas shown" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={SPRING}><label><input type="checkbox" checked={showWards} onChange={() => setShowWards(!showWards)} />Ward areas</label><label><input type="checkbox" checked={showCity} onChange={() => setShowCity(!showCity)} />Municipal boundary</label></Menu>}
              <Stack>
                <button type="button" aria-label="Choose areas shown" title="Areas shown" aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? <FiX size={18} /> : <FiLayers size={18} />}</button>
                <button type="button" aria-label={ward ? 'Centre the map on this ward' : 'Centre the map on the city'} title="Centre map" onClick={() => map && map.fire('cue:recentre')}><FiCrosshair size={18} /></button>
                <button type="button" aria-label={theme === 'dark' ? 'Use light appearance' : 'Use dark appearance'} title="Appearance" onClick={toggleAppearance}>{theme === 'dark' ? <FiSun size={18} /> : <FiMoon size={18} />}</button>
              </Stack>
            </div>
            {!small && <Stack><button type="button" aria-label="Zoom in" title="Zoom in" onClick={() => map && map.zoomIn()}><FiPlus size={19} /></button><button type="button" aria-label="Zoom out" title="Zoom out" onClick={() => map && map.zoomOut()}><FiMinus size={19} /></button></Stack>}
          </Tools>
        )}
        {!table && !small && legend('map')}

        {table && <Sheet $right={right} initial={{ opacity: 0, y: 18, scale: 0.985 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={SPRING} aria-label="Ward table"><header><h2>All indicators by ward</h2><p>HRI runs from 0 to 100. Cases cover the current week and reports the last 7 days. Select a ward for details.</p></header><WardTable tables={tables} onPick={select} /></Sheet>}

        <LayoutGroup>
          {panel && (small ? <BottomSheet height={height} snap={table ? 'full' : snap} onSnap={setSnap} scrollRef={side} label={label}>{body}</BottomSheet>
            : <Side ref={side} layoutScroll aria-label={label} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={SPRING}>{body}</Side>)}
        </LayoutGroup>

        <CaseLog id={caseLog} disease={tables.disease} onClose={() => setCaseLog(null)} />
        <Science topic={science} onClose={() => setScience(null)} />
        <Reports open={reportsOpen} onClose={() => setReportsOpen(false)} reports={all} onClear={() => setTelegram([])} />
      </Page>
    </MotionConfig>
  );
};
export default DigitalTwin;
