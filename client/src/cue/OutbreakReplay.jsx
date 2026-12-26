import React, { useEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import { FiPause, FiPlay } from 'react-icons/fi';
import { TbAlertTriangle, TbBuildingHospital, TbCircleCheck, TbSatellite, TbUsers, TbUsersGroup } from 'react-icons/tb';
import { RISK, bandForScore } from './tokens';
import { T } from './theme';
import { Button, RiskBadge } from './ui';
import { Panel } from './Page';
import { useMedia } from './glass';
import WardShape from './WardShape';
import { REPLAY_DAYS, REPLAY_WARD, THRESHOLD, PATHS, CASES, EVENTS, at } from './replay';

const Two = styled.div`display: grid; grid-template-columns: 1fr 1fr; gap: 12px; @media (max-width: 620px) { grid-template-columns: minmax(0, 1fr); }`;
const Side = styled.div`display: flex; align-items: center; gap: 16px; padding: 16px; border-radius: 16px; background: ${T.fill}; min-width: 0; h3 { font-size: 14px; font-weight: 600; line-height: 1.35; display: flex; gap: 8px; align-items: center; } .v { display: flex; align-items: baseline; gap: 7px; margin: 4px 0 6px; font-size: 14px; color: ${T.grey}; } .v b { font-size: 40px; font-weight: 700; letter-spacing: -.04em; line-height: 1; color: ${T.ink}; font-variant-numeric: tabular-nums; } p { font-size: 13px; color: ${T.grey}; margin-top: 7px; }`;
const Play = styled.div`display: grid; grid-template-columns: auto minmax(0, 1fr) 62px; gap: 14px; align-items: center; margin-top: 8px; font-size: 14px; font-weight: 600; font-variant-numeric: tabular-nums; && input[type=range] { width: 100%; padding: 0; height: 34px; border: 0; background: none; appearance: none; -webkit-appearance: none; cursor: pointer; } input::-webkit-slider-runnable-track { height: 6px; border-radius: 3px; background: linear-gradient(90deg, ${T.btn} var(--p), ${T.edge} var(--p)); } input::-webkit-slider-thumb { -webkit-appearance: none; width: 24px; height: 24px; margin-top: -9px; border-radius: 50%; border: 0; background: #fff; box-shadow: 0 0 0 .5px rgba(0,0,0,.25), 0 2px 7px rgba(0,0,0,.3); } input::-moz-range-track { height: 6px; border-radius: 3px; background: ${T.edge}; } input::-moz-range-progress { height: 6px; border-radius: 3px; background: ${T.btn}; } input::-moz-range-thumb { width: 24px; height: 24px; border: 0; border-radius: 50%; background: #fff; box-shadow: 0 2px 7px rgba(0,0,0,.3); }`;
const Log = styled.ol`list-style: none; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(250px, 100%), 1fr)); gap: 10px; margin-top: 18px; li { display: grid; grid-template-columns: 38px minmax(0, 1fr); gap: 12px; padding: 13px; border-radius: 15px; border: 1px solid ${T.line}; font-size: 13px; line-height: 1.45; color: ${T.grey}; transition: background 260ms, border-color 260ms; } .i { width: 38px; height: 38px; border-radius: 12px; display: grid; place-items: center; background: ${T.fill}; color: ${T.grey}; transition: background 260ms, color 260ms; } b { display: block; font-size: 14px; font-weight: 600; } li.on { background: ${T.fill}; border-color: transparent; } li.on b { color: ${T.ink}; } li.on .i { background: ${T.btn}; color: #fff; }`;
const ICON = { satellite: TbSatellite, field: TbUsers, alert: TbAlertTriangle, team: TbUsersGroup, hospital: TbBuildingHospital, end: TbCircleCheck };
const PLANS = [['act', 'Response starts on day 7', T.action, ''], ['wait', 'No response until cases are confirmed', T.bad, '7 5']];
const EVERY = [...EVENTS.common.map((e) => ({ ...e, who: 'Both' })), ...EVENTS.act.map((e) => ({ ...e, who: 'Early response' })), ...EVENTS.wait.map((e) => ({ ...e, who: 'No early response' }))].sort((a, b) => a.day - b.day);

// The same outbreak with and without an early response. Playing or dragging the day moves the
// chart, recolours both ward outlines and lights up the events reached so far.
export default function ScenarioComparison() {
  const [day, setDay] = useState(REPLAY_DAYS); const [on, setOn] = useState(false); const narrow = useMedia('(max-width: 640px)'); const svg = useRef(null);
  useEffect(() => { if (!on) return undefined; if (day >= REPLAY_DAYS) { setOn(false); return undefined; } const id = setTimeout(() => setDay(day + 1), 620); return () => clearTimeout(id); }, [on, day]);
  const W = narrow ? 330 : 900; const H = 230; const L = 34; const X = (d) => L + (d / REPLAY_DAYS) * (W - L - 12); const Y = (v) => 10 + (1 - v / 100) * (H - 34);
  const line = (k) => k.map(([d, v], i) => `${i ? 'L' : 'M'}${X(d)} ${Y(v)}`).join('');
  const drag = (e) => { if (e.type === 'pointermove' && !e.buttons) return; const r = svg.current.getBoundingClientRect(); const d = (((e.clientX - r.left) / r.width) * W - L) / (W - L - 12); setOn(false); setDay(Math.max(0, Math.min(REPLAY_DAYS, Math.round(d * REPLAY_DAYS)))); };
  const glide = { transition: 'transform 600ms linear' };
  return (
    <Panel><div className="in" style={{ paddingTop: 20 }}>
      <Two>{PLANS.map(([k, t, c, dash]) => { const v = Math.round(at(PATHS[k], day)); const b = bandForScore(v); const n = Math.round(at(CASES[k], day)); return (
        <Side key={k}><WardShape id={REPLAY_WARD} color={RISK[b].color} size={narrow ? 92 : 124} /><div style={{ minWidth: 0 }}><h3><svg width="20" height="8" aria-hidden="true" style={{ flex: 'none' }}><line x1="0" x2="20" y1="4" y2="4" stroke={c} strokeWidth="3" strokeDasharray={dash && '5 3'} /></svg>{t}</h3><div className="v"><b>{v}</b>out of 100</div><RiskBadge level={b}>{RISK[b].word} risk</RiskBadge><p>{n} confirmed {n === 1 ? 'case' : 'cases'} by day {day}</p></div></Side>); })}</Two>
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Health Risk Index over 14 days. With a response on day 7 it peaks at 74 and falls to 43. Without one it reaches 90." style={{ width: '100%', display: 'block', marginTop: 20, cursor: 'ew-resize', touchAction: 'pan-y' }} onPointerDown={drag} onPointerMove={drag}>
        {[0, 25, 50, 75, 100].map((v) => <g key={v}><line x1={L} x2={W - 12} y1={Y(v)} y2={Y(v)} stroke={T.line} /><text x={L - 8} y={Y(v) + 4} textAnchor="end" fontSize="12" fill={T.grey}>{v}</text></g>)}
        {(narrow ? [0, 7, 14] : [0, 2, 4, 6, 8, 10, 12, 14]).map((d) => <text key={d} x={X(d)} y={H - 4} textAnchor={d === REPLAY_DAYS ? 'end' : 'middle'} fontSize="12" fill={T.grey}>{d || 'Day 0'}</text>)}
        <line x1={L} x2={W - 12} y1={Y(THRESHOLD)} y2={Y(THRESHOLD)} stroke={T.ink} strokeDasharray="2 4" /><text x={L + 6} y={Y(THRESHOLD) - 6} fontSize="12" fill={T.ink}>{narrow ? 'Threshold' : 'Response threshold'}, {THRESHOLD}</text>
        <path d={`${line(PATHS.wait)}${line([...PATHS.act].reverse()).replace('M', 'L')}Z`} fill={T.action} opacity=".09" />
        <line x1="0" x2="0" y1={Y(100)} y2={Y(0)} stroke={T.grey} style={{ transform: `translateX(${X(day)}px)`, ...glide }} />
        {PLANS.map(([k, , c, dash]) => <g key={k}><path d={line(PATHS[k])} fill="none" stroke={c} strokeWidth="3" strokeLinejoin="round" strokeDasharray={dash} /><circle r="6" fill={c} stroke={T.surface} strokeWidth="2.5" style={{ transform: `translate(${X(day)}px, ${Y(at(PATHS[k], day))}px)`, ...glide }} /></g>)}
      </svg>
      <Play><Button type="button" $v="line" style={{ minWidth: 146 }} onClick={() => { if (on) { setOn(false); return; } if (day >= REPLAY_DAYS) setDay(0); setOn(true); }}>{on ? <FiPause size={15} aria-hidden="true" /> : <FiPlay size={15} aria-hidden="true" />}{on ? 'Pause' : 'Play 14 days'}</Button><input type="range" style={{ "--p": `${(day / REPLAY_DAYS) * 100}%` }} min="0" max={REPLAY_DAYS} step="1" value={day} onChange={(e) => { setOn(false); setDay(+e.target.value); }} aria-label="Day of the scenario" aria-valuetext={`Day ${day}`} /><span style={{ textAlign: 'right' }}>Day {day}</span></Play>
      <Log aria-label="Events in the scenario">{EVERY.map((e) => { const I = ICON[e.kind] || TbCircleCheck; const End = e.kind === 'end' && e.who !== 'Early response' ? TbAlertTriangle : I; return <li key={`${e.day}${e.who}`} className={e.day <= day ? 'on' : ''}><span className="i"><End size={20} aria-hidden="true" /></span><div><b>{e.title}</b>Day {e.day}. {e.who === 'Both' ? 'Both scenarios' : e.who}. {e.text}</div></li>; })}</Log>
    </div></Panel>
  );
}
