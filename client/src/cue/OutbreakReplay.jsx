import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import styled from 'styled-components';
import { FiPlay, FiPause, FiRotateCcw } from 'react-icons/fi';
import { C, RISK, bandForScore } from './tokens';
import { IconButton, IllustrativeTag, RiskBadge } from './ui';
import { Tabs } from './Page';
import StaticField from './map/StaticField';
import { WARDS, wardNo } from './map/wardModel';
import { REPLAY_WARD, REPLAY_DAYS, THRESHOLD, PATHS, CASES, EVENTS, at } from './replay';
import { sound } from './sound';

const Wrap = styled.section`background: ${C.ink}; color: ${C.cream};`;
const Grid = styled.div`display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(320px, 1fr); @media (max-width: 1024px) { grid-template-columns: 1fr; }`;
const MapBox = styled.div`height: 480px; position: relative; @media (max-width: 640px) { height: 340px; }`;
const Read = styled.div`padding: 24px 28px 12px 8px; display: flex; flex-direction: column; @media (max-width: 1024px) { padding: 8px 28px 20px; } @media (max-width: 640px) { padding: 8px 16px 16px; }
  .n { font-size: clamp(96px, 11vw, 160px); font-weight: 900; letter-spacing: -0.08em; line-height: .8; margin-left: -6px; font-variant-numeric: tabular-nums; } .d { font-size: 15px; font-weight: 700; } .ev { min-height: 104px; margin-top: 18px; } .ev h3 { font-size: 26px; font-weight: 900; letter-spacing: -0.04em; margin: 0 0 6px; } .ev p { font-size: 15px; line-height: 1.5; color: #DDD5CA; max-width: 44ch; }`;
const Acts = styled.div`padding: 0 28px 30px; display: flex; flex-wrap: wrap; gap: 10px; @media (max-width: 640px) { padding: 0 16px 24px; }`;
const Dock = styled.div`border-top: 1px solid ${C.inkLine}; padding: 18px 28px 26px; display: grid; grid-template-columns: auto 1fr; gap: 0 20px; align-items: center; @media (max-width: 640px) { padding: 14px 16px 22px; gap: 0 12px; }`;
const Track = styled.div`position: relative; height: 64px;
  input { -webkit-appearance: none; appearance: none; position: absolute; left: 0; right: 0; top: 6px; width: 100%; height: 44px; margin: 0; padding: 0; background: transparent; border: 0; cursor: grab; z-index: 2; } input:active { cursor: grabbing; }
  input::-webkit-slider-runnable-track { height: 44px; } input::-webkit-slider-thumb { -webkit-appearance: none; width: 16px; height: 44px; background: ${C.orange}; border: 3px solid ${C.ink}; box-shadow: 0 0 0 1px ${C.orange}; } input::-moz-range-thumb { width: 12px; height: 38px; background: ${C.orange}; border: 3px solid ${C.ink}; border-radius: 0; }
  .rail { position: absolute; left: 8px; right: 8px; top: 24px; height: 8px; background: ${C.ink3}; } .fill { position: absolute; inset: 0; background: ${C.orange}; transform-origin: left; } .tick { position: absolute; top: -6px; width: 3px; height: 20px; margin-left: -1px; background: ${C.cream}; } .tick b { position: absolute; top: 26px; left: 0; transform: translateX(-50%); font-size: 12px; font-weight: 700; white-space: nowrap; color: ${C.greyInk}; } .tick.last b { transform: translateX(-100%); } .tick.first b { transform: none; }`;

const W = 560; const H = 120; const X = (d) => (d / REPLAY_DAYS) * W; const Y = (v) => H - (v / 100) * H;
const line = (keys) => keys.map(([d, v], i) => `${i ? 'L' : 'M'}${X(d)} ${Y(v)}`).join('');

export default function OutbreakReplay({ geo, actions, reduced }) {
  const [branch, setBranch] = useState('act');
  const [day, setDay] = useState(0);
  const [playing, setPlaying] = useState(false);
  const field = useRef(null); const now = useRef(0); const fired = useRef(-1); const box = useRef(null); const started = useRef(false);
  const events = useMemo(() => [...EVENTS.common, ...EVENTS[branch]], [branch]);
  const score = Math.round(at(PATHS[branch], day)); const cases = Math.round(at(CASES[branch], day));
  const acted = branch === 'act' && day >= 7.6; const level = bandForScore(score);
  const current = [...events].reverse().find((e) => day >= e.day) || events[0];

  const values = useMemo(() => Object.fromEntries(WARDS.map((w) => [w.id, w.id === REPLAY_WARD
    ? { color: acted ? C.teal : RISK[level].color, level, label: score, word: acted ? 'Acted on' : RISK[level].word, acted }
    : { color: '#352F29', level: 'LOW', label: '', word: '' }])), [score, level, acted]);

  const fire = useCallback((e) => {
    const f = field.current; if (!f || reduced) return;
    const ids = ['Sector-11', 'Sector-13', 'Sector-10', 'Sector-03'];
    if (e.kind === 'satellite') [0, 1, 2].forEach((i) => f.signal('satellite', 'sky', REPLAY_WARD, { delay: i * 140 }));
    if (e.kind === 'field') ids.forEach((id, i) => f.signal('field', id, REPLAY_WARD, { delay: i * 120 }));
    if (e.kind === 'hospital') ids.forEach((id, i) => f.signal('hospital', id, REPLAY_WARD, { delay: i * 100 }));
    if (e.kind === 'alert') { f.land(REPLAY_WARD, 'CRITICAL'); sound.play('land'); } else sound.play('arrive');
    if (e.kind === 'team') f.dispatch('Sector-07', REPLAY_WARD, { count: 22, onArrive: () => { sound.play('cool'); f.land(REPLAY_WARD, 'HIGH'); } });
  }, [reduced]);

  useEffect(() => {
    if (!playing) return undefined;
    let raf; let last;
    const step = (t) => {
      const dt = last ? Math.min(60, t - last) : 0; last = t;
      now.current = Math.min(REPLAY_DAYS, now.current + dt / 1050);
      events.forEach((e) => { if (now.current >= e.day && fired.current < e.day) { fired.current = e.day; fire(e); } });
      setDay(now.current);
      if (now.current >= REPLAY_DAYS) { setPlaying(false); return; }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf);
  }, [playing, events, fire]);

  // Starts once when it scrolls into view, unless motion is reduced.
  useEffect(() => {
    if (reduced || !geo) return undefined;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !started.current) { started.current = true; setPlaying(true); } }, { threshold: 0.5 });
    io.observe(box.current); return () => io.disconnect();
  }, [reduced, geo]);

  const seek = (d) => { const v = Math.max(0, Math.min(REPLAY_DAYS, d)); setPlaying(false); started.current = true; now.current = v; fired.current = [...events].reverse().find((e) => v >= e.day)?.day ?? -1; setDay(v); };
  const toggle = () => { if (day >= REPLAY_DAYS) { now.current = 0; fired.current = -1; setDay(0); } started.current = true; setPlaying((p) => !p); };
  const onKey = (e) => { const m = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (m) { e.preventDefault(); seek(m > 0 ? Math.floor(day + 1.001) : Math.ceil(day - 1.001)); } };

  return (
    <Wrap ref={box} aria-label="Outbreak replay">
      <Grid>
        <MapBox><StaticField geo={geo} values={values} selected={REPLAY_WARD} fieldRef={field} pad={24} label={`Ward map on day ${Math.floor(day)}. ${wardNo(REPLAY_WARD)} scores ${score}.`} /></MapBox>
        <Read>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginBottom: 22 }}><span className="d">{wardNo(REPLAY_WARD)}, day {Math.floor(day)}</span><IllustrativeTag ink>Illustrative scenario</IllustrativeTag></div>
          <div className="n" style={{ color: acted ? C.teal : C.cream }}>{score}</div>
          <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginTop: 18, fontWeight: 700, fontSize: 15 }}><RiskBadge level={level} /><span>{cases} confirmed cases</span></div>
          <div className="ev" aria-live="polite"><h3 aria-level={2}>{current.title}</h3><p>{current.text}</p></div>
          <svg viewBox={`0 -8 ${W} ${H + 14}`} role="img" aria-label="Score over 14 days, with and without action" style={{ width: '100%', margin: '8px 0 14px', overflow: 'visible' }}>
            <defs><clipPath id="cue-rp"><rect x="0" y="-10" width={X(day)} height={H + 20} /></clipPath></defs>
            <line x1="0" x2={W} y1={Y(THRESHOLD)} y2={Y(THRESHOLD)} stroke={C.greyInk} strokeDasharray="3 5" /><text x="0" y={Y(THRESHOLD) - 7} fill={C.greyInk} fontSize="13" fontWeight="600">Alert line, {THRESHOLD}</text>
            <path d={line(PATHS[branch === 'act' ? 'wait' : 'act'])} fill="none" stroke={C.inkLine} strokeWidth="3" />
            <path d={line(PATHS[branch])} fill="none" stroke={branch === 'act' ? C.teal : C.red} strokeWidth="5" clipPath="url(#cue-rp)" />
            <rect x={X(day) - 5} y={Y(at(PATHS[branch], day)) - 5} width="10" height="10" fill={C.cream} />
          </svg>
          <Tabs $ink><button aria-pressed={branch === 'act'} onClick={() => setBranch('act')}>Act on day 7</button><button aria-pressed={branch === 'wait'} onClick={() => setBranch('wait')}>Wait for hospitals</button></Tabs>
        </Read>
      </Grid>
      <Dock>
        <IconButton $ink onClick={toggle} aria-label={playing ? 'Pause replay' : day >= REPLAY_DAYS ? 'Replay from the start' : 'Play replay'} style={{ background: C.orange, color: C.ink, width: 52, height: 52 }}>{playing ? <FiPause size={22} /> : day >= REPLAY_DAYS ? <FiRotateCcw size={21} /> : <FiPlay size={22} />}</IconButton>
        <Track>
          <div className="rail" aria-hidden="true"><div className="fill" style={{ transform: `scaleX(${day / REPLAY_DAYS})` }} />{events.map((e, i) => <span key={e.day} className={`tick ${i === 0 ? 'first' : ''} ${i === events.length - 1 ? 'last' : ''}`} style={{ left: `${(e.day / REPLAY_DAYS) * 100}%` }}><b>{i === 0 ? 'Day 0' : e.day}</b></span>)}</div>
          <input type="range" min="0" max={REPLAY_DAYS} step="0.02" value={day} onChange={(e) => seek(+e.target.value)} onKeyDown={onKey} aria-label="Day" aria-valuetext={`Day ${Math.floor(day)}, score ${score}`} />
        </Track>
      </Dock>
      {actions && <Acts>{actions}</Acts>}
    </Wrap>
  );
}
