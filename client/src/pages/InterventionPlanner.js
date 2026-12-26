import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import styled from 'styled-components';
import { MapContainer, TileLayer } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { FiArrowRight, FiCheck, FiInfo, FiWind, FiDroplet, FiUsers, FiBell, FiActivity, FiPlusSquare, FiRotateCcw, FiX, FiSend } from 'react-icons/fi';
import { plannerQueue, getSectorDataByName, mapSectorInterventions, calculateImpact } from '../services/plannerState';
import { C, RISK, bandForScore } from '../cue/tokens';
import { Button, Dialog, IllustrativeTag, NumberTicker, RiskBadge } from '../cue/ui';
import LeafletWardField, { DARK_TILES, TILE_CREDIT, FitCity } from '../cue/map/LeafletWardField';
import { WARDS, wardById, wardNo, hriValues, CONTROL_ROOM, loadGeo } from '../cue/map/wardModel';
import { sound } from '../cue/sound';

const CARTO_KEY = process.env.REACT_APP_CARTO_API_KEY || 'cb1_3hlv_1_982b84f1e84c5c6d42d8bd17';
const MARKERS = [CONTROL_ROOM];
const iconFor = (n) => (/fog|spray/i.test(n) ? FiWind : /drain|water|sanit|clean|chlor|larvi|garbage|desilt|pipeline/i.test(n) ? FiDroplet : /asha|worker|survey|survei/i.test(n) ? FiUsers : /alert|advis|aware|messag|campaign/i.test(n) ? FiBell : /camp|clinic|health|screen|vaccin|ors/i.test(n) ? FiPlusSquare : FiActivity);

const Page = styled.div`height: 100%; min-height: 680px; display: flex; flex-direction: column; @media (max-width: 1024px) { height: auto; min-height: 0; }`;
const Header = styled.header`padding: 20px 28px 16px; flex-shrink: 0; h1 { font-size: clamp(28px, 3.1vw, 44px); font-weight: 900; letter-spacing: -0.05em; line-height: 1; margin: 0; } .sub { display: flex; flex-wrap: wrap; gap: 8px 12px; align-items: center; margin-top: 10px; font-size: 14px; color: ${C.grey}; } @media (max-width: 640px) { padding: 18px 16px 14px; }`;
const Loaded = styled.div`display: flex; gap: 8px; padding: 0 28px 16px; overflow-x: auto; flex-shrink: 0; @media (max-width: 640px) { padding: 0 16px 14px; }`;
const Chip = styled.div`display: flex; flex-shrink: 0; background: ${(p) => (p.$on ? C.ink : '#fff')}; color: ${(p) => (p.$on ? C.cream : C.ink)}; box-shadow: inset 0 0 0 1px ${(p) => (p.$on ? C.ink : C.line)};
  button { background: transparent; color: inherit; min-height: 40px; padding: 0 12px; font-size: 13px; font-weight: 700; display: flex; align-items: center; gap: 8px; white-space: nowrap; } button + button { padding: 0 10px 0 2px; } i { width: 9px; height: 9px; display: block; }`;
const Body = styled.div`flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) 440px; border-top: 1px solid ${C.line}; @media (max-width: 1180px) and (min-width: 1025px) { grid-template-columns: minmax(0, 1fr) 380px; } @media (max-width: 1024px) { grid-template-columns: 1fr; }`;
const Stage = styled.div`background: ${C.ink}; color: ${C.cream}; display: flex; flex-direction: column; min-width: 0; min-height: 0;`;
const MapBox = styled.div`flex: 1; min-height: 0; position: relative; @media (max-width: 1024px) { flex: none; height: 50vh; min-height: 340px; }`;
const Score = styled.div`flex-shrink: 0; border-top: 1px solid ${C.inkLine}; padding: 20px 24px 22px; display: grid; grid-template-columns: auto auto auto 1fr; gap: 6px 26px; align-items: end;
  .n { font-size: clamp(64px, 7.4vw, 104px); font-weight: 900; letter-spacing: -0.07em; line-height: .8; } .l { font-size: 13px; font-weight: 600; color: ${C.greyInk}; margin-bottom: 14px; } .ar { font-size: 36px; color: ${C.greyInk}; padding-bottom: 4px; }
  .txt { font-size: 14px; line-height: 1.5; max-width: 40ch; justify-self: end; } @media (max-width: 760px) { padding: 18px 16px; grid-template-columns: auto auto auto; gap: 14px 16px; justify-content: start; .txt { grid-column: 1 / -1; justify-self: start; } }`;
const Side = styled.div`overflow-y: auto; min-height: 0; background: ${C.cream}; @media (max-width: 1024px) { overflow: visible; }`;
const Sec = styled.section`padding: 22px 24px; border-bottom: 1px solid ${C.line}; h2 { font-size: 22px; font-weight: 900; letter-spacing: -0.04em; margin: 0; } h3 { font-size: 15px; font-weight: 800; letter-spacing: -0.02em; margin: 0 0 12px; } @media (max-width: 640px) { padding: 20px 16px; }`;
const Act = styled.li`display: grid; grid-template-columns: 40px 1fr; gap: 4px 14px; padding: 16px 0; border-top: 1px solid ${C.line};
  .ic { width: 40px; height: 40px; display: grid; place-items: center; background: ${(p) => (p.$done ? C.teal : C.ink)}; color: ${(p) => (p.$done ? C.ink : C.cream)}; transition: background 300ms; } h4 { font-size: 16px; font-weight: 800; letter-spacing: -0.02em; margin: 0; line-height: 1.25; } p { font-size: 14px; color: ${C.grey}; line-height: 1.45; margin-top: 3px; } .row { grid-column: 2; display: flex; gap: 8px; margin-top: 10px; flex-wrap: wrap; } .row button { min-height: 40px !important; }`;
const Bar = styled.div`height: 8px; background: ${C.line}; margin: 6px 0 4px; i { display: block; height: 100%; width: 100%; background: ${C.ink}; transform-origin: left; transform: scaleX(${(p) => p.$v}); transition: transform 700ms cubic-bezier(.16,1,.3,1); }`;
const Blank = styled.span.attrs({ role: 'img', 'aria-label': 'No score yet' })`display: inline-block; width: 1.15em; height: .74em; border: 2px dashed ${C.inkLine};`;
const Select = styled.select`&& { width: 100%; min-height: 44px; font-size: 14px; font-weight: 700; padding: 0 10px; background: #fff; }`;

const InterventionPlanner = () => {
  const [geo, setGeo] = useState(null);
  const [ward, setWard] = useState(null);
  const [tabs, setTabs] = useState([]);
  const [plans, setPlans] = useState({});      // actions chosen per ward
  const [landed, setLanded] = useState({});    // actions whose teams have arrived
  const [detail, setDetail] = useState(null);
  const [logs, setLogs] = useState([]);
  const field = useRef(null);

  useEffect(() => { let on = true; loadGeo().then((g) => on && setGeo(g)).catch((e) => console.error('Ward boundaries failed to load', e)); return () => { on = false; }; }, []);

  // Wards queued from the map, brief or forecast load straight in, highest score first.
  useEffect(() => {
    const pull = () => {
      const q = plannerQueue.getUnconsumed(); if (!q.length) return;
      const ids = q.map((i) => i.sector);
      setTabs((t) => [...new Set([...t, ...ids])].sort((a, b) => (wardById[b]?.hri || 0) - (wardById[a]?.hri || 0)));
      setWard((w) => w || [...ids].sort((a, b) => (wardById[b]?.hri || 0) - (wardById[a]?.hri || 0))[0]);
      ids.forEach((id) => plannerQueue.markConsumed(id));
    };
    pull(); return plannerQueue.subscribe(pull);
  }, []);

  useEffect(() => { if (ward) window.dispatchEvent(new CustomEvent('aheadly-ward-selected', { detail: { wardId: ward } })); }, [ward]);
  useEffect(() => () => { window.dispatchEvent(new CustomEvent('aheadly-ward-deselected')); }, []);

  const impactOf = useCallback((id, ids) => {
    if (!ids || !ids.length) return null;
    const names = mapSectorInterventions(id).filter((a) => ids.includes(a.id)).map((a) => a.name);
    return calculateImpact(id, names);
  }, []);

  const values = useMemo(() => {
    const over = {};
    Object.entries(landed).forEach(([id, ids]) => { const im = impactOf(id, ids); if (im) over[id] = { level: 'ACTED', score: im.projectedHRI }; });
    const v = hriValues(over); Object.keys(over).forEach((id) => { v[id].word = 'Projected'; }); return v;
  }, [landed, impactOf]);

  const data = ward ? getSectorDataByName(ward) : null;
  const actions = useMemo(() => (ward ? mapSectorInterventions(ward) : []), [ward]);
  const mine = (ward && plans[ward]) || [];
  const done = (ward && landed[ward]) || [];
  const impact = ward ? impactOf(ward, done) : null;
  const item = actions.find((a) => a.id === detail);

  const send = useCallback((id, list) => {
    if (!list.length) return;
    setPlans((p) => ({ ...p, [id]: [...new Set([...(p[id] || []), ...list.map((a) => a.id)])] }));
    const at = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setLogs((l) => [...list.map((a) => ({ k: `${Date.now()}${a.id}`, t: `${at}  ${a.name}, ${wardNo(id)}` })), ...l]);
    sound.play('tick');
    const f = field.current;
    const land = (a) => setLanded((p) => ({ ...p, [id]: [...new Set([...(p[id] || []), a.id])] }));
    if (!f) { list.forEach(land); return; }
    list.forEach((a, i) => f.dispatch([CONTROL_ROOM.lng, CONTROL_ROOM.lat], id, { delay: i * 420, onArrive: () => { sound.play('cool'); f.cool(id, C.teal, { onDone: () => land(a) }); } }));
  }, []);
  const undo = (aid) => { const drop = (p) => ({ ...p, [ward]: (p[ward] || []).filter((x) => x !== aid) }); setPlans(drop); setLanded(drop); };
  const pick = useCallback((id) => { if (id) { setWard(id); setDetail(null); } }, []);

  return (
    <Page>
      <Header>
        <h1>Send teams. See the ward cool.</h1>
        <div className="sub"><span>Choose actions for a ward and compare its score before and after.</span><IllustrativeTag>Projected, illustrative</IllustrativeTag></div>
      </Header>
      {tabs.length > 0 && (
        <Loaded aria-label="Wards in this plan">
          {tabs.map((id) => <Chip key={id} $on={id === ward}><button aria-pressed={id === ward} onClick={() => pick(id)}><i style={{ background: (landed[id] || []).length ? C.teal : RISK[wardById[id]?.level || 'LOW'].color }} />{wardNo(id)}{(landed[id] || []).length > 0 && ', team sent'}</button><button aria-label={`Remove ${wardNo(id)} from plan`} onClick={() => setTabs((t) => t.filter((x) => x !== id))}><FiX size={14} /></button></Chip>)}
        </Loaded>
      )}
      <Body>
        <Stage>
          <MapBox>
            <MapContainer center={[17.6599, 75.9064]} zoom={12} zoomSnap={0.25} zoomDelta={0.5} minZoom={10} style={{ height: '100%', width: '100%' }}>
              <TileLayer className="cue-tiles" url={DARK_TILES(CARTO_KEY)} attribution={TILE_CREDIT} />
              <FitCity geo={geo} pad={16} />
              <LeafletWardField geo={geo} values={values} markers={MARKERS} selected={ward} onSelect={pick} fieldRef={field} ambient={false} />
            </MapContainer>
          </MapBox>
          <Score aria-live="polite">
            <div><div className="l">{ward ? `${wardNo(ward)} now` : 'Score now'}</div><div className="n">{ward ? <NumberTicker key={ward} value={wardById[ward].hri} duration={500} /> : <Blank />}</div></div>
            <FiArrowRight className="ar" aria-hidden="true" />
            <div><div className="l">Projected</div><div className="n" style={{ color: impact ? C.teal : C.inkLine }}>{impact ? <NumberTicker value={impact.projectedHRI} duration={800} /> : <Blank />}</div></div>
            <div className="txt">{impact ? <><b>{impact.reduction} points lower within {impact.timelineDays} days.</b> {impact.caseReduction}% fewer cases projected with {impact.appliedCount} of {impact.totalInterventions} actions. This is a model estimate, not a measured result.</> : ward ? 'Send a team to see the projected score.' : 'Pick a ward on the map or from the list.'}</div>
          </Score>
        </Stage>
        <Side>
          <Sec>
            <Select aria-label="Choose a ward" value={ward || ''} onChange={(e) => pick(e.target.value)}><option value="" disabled>Choose a ward</option>{[...WARDS].sort((a, b) => a.id.localeCompare(b.id)).map((w) => <option key={w.id} value={w.id}>{w.no}{w.label && `, ${w.label}`}: {w.hri}, {RISK[w.level].word}</option>)}</Select>
            {!ward && <div style={{ marginTop: 20 }}><h3 aria-level={2}>Start with the highest scores</h3>{WARDS.slice(0, 3).map((w) => <Button key={w.id} $v="line" $block style={{ marginTop: 8, justifyContent: 'space-between' }} onClick={() => pick(w.id)}><span>{w.no}, {w.label}</span><span>{w.hri}</span></Button>)}</div>}
          </Sec>
          {ward && data && (
            <>
              <Sec>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 14 }}><h2>Actions for {wardNo(ward)}</h2><RiskBadge level={bandForScore(data.hri)} /></div>
                {actions.filter((a) => !mine.includes(a.id)).length > 1 && <Button $block onClick={() => send(ward, actions.filter((a) => !mine.includes(a.id)))}><FiSend size={16} /> Send all {actions.filter((a) => !mine.includes(a.id)).length} teams</Button>}
                <ul style={{ listStyle: 'none', marginTop: 16 }}>
                  {actions.map((a) => {
                    const Icon = iconFor(a.name); const sent = mine.includes(a.id); const arrived = done.includes(a.id);
                    return (
                      <Act key={a.id} $done={arrived}>
                        <span className="ic">{arrived ? <FiCheck size={20} /> : <Icon size={19} />}</span>
                        <div><h4>{a.name}</h4><p>{a.description}</p></div>
                        <div className="row">
                          {!sent && <Button $v="ink" onClick={() => send(ward, [a])}>Send team{a.hriReduction ? `, −${a.hriReduction}` : ''}</Button>}
                          {sent && <Button $v="line" disabled={!arrived} onClick={() => undo(a.id)}>{arrived ? <><FiRotateCcw size={15} /> Undo</> : 'On the way'}</Button>}
                          <Button $v="line" onClick={() => setDetail(a.id)} aria-label={`Details for ${a.name}`}><FiInfo size={15} /> Details</Button>
                        </div>
                      </Act>
                    );
                  })}
                </ul>
              </Sec>
              <Sec>
                <h3 aria-level={2}>What is driving the score</h3>
                {[...(data.contributors || [])].sort((a, b) => (b.score || 0) - (a.score || 0)).map((c) => <div key={c.source} style={{ marginBottom: 14 }}><div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 14, fontWeight: 700 }}><span>{c.source}</span><span>{(c.score || 0).toFixed(1)} of {(c.max || 0).toFixed(1)}</span></div><Bar $v={c.max ? Math.min(1, (c.score || 0) / c.max) : 0}><i /></Bar><div style={{ fontSize: 13, color: C.grey }}>{c.note}</div></div>)}
                <h3 style={{ marginTop: 22 }}>Main reasons</h3>
                <ul style={{ paddingLeft: 18, fontSize: 14, lineHeight: 1.5 }}>{(data.primaryRiskDrivers || []).map((t) => <li key={t} style={{ marginBottom: 8 }}>{t}</li>)}</ul>
              </Sec>
            </>
          )}
          {logs.length > 0 && <Sec><h3 aria-level={2}>Activity in this session</h3><ul style={{ listStyle: 'none', fontSize: 13, color: C.grey }}>{logs.map((l) => <li key={l.k} style={{ padding: '6px 0' }}>{l.t}</li>)}</ul></Sec>}
        </Side>
      </Body>

      <Dialog open={!!item} onClose={() => setDetail(null)} title={item ? item.name : ''} width={600}>
        {item && <div style={{ padding: 24, display: 'grid', gap: 20, maxHeight: '72vh', overflowY: 'auto' }}>
          <p>{item.description}</p>
          <div><h3 style={{ fontSize: 16, marginBottom: 8 }}>Steps</h3><ol style={{ paddingLeft: 20 }}>{(item.executionSteps || []).map((s) => <li key={s} style={{ marginBottom: 6 }}>{s}</li>)}</ol></div>
          <div><h3 style={{ fontSize: 16, marginBottom: 8 }}>Why this ward</h3><ul style={{ paddingLeft: 20 }}>{item.riskDrivers.map((s) => <li key={s} style={{ marginBottom: 6 }}>{s}</li>)}</ul></div>
          <div style={{ background: C.ink, color: C.cream, padding: 18, fontWeight: 700 }}>{String(item.expectedHealthImpact || '').replace('→ ~', 'to about ')}</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}><div><div style={{ fontSize: 13, color: C.grey }}>Effort</div><b>{item.effort}</b></div><div><div style={{ fontSize: 13, color: C.grey }}>Paid from</div><b>{item.costCategory}</b></div></div>
          {!mine.includes(item.id) ? <Button data-autofocus onClick={() => { setDetail(null); send(ward, [item]); }}>Send team <FiArrowRight /></Button> : <Button $v="ink" onClick={() => setDetail(null)}>Close</Button>}
        </div>}
      </Dialog>
    </Page>
  );
};
export default InterventionPlanner;
