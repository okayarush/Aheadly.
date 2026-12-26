import React from 'react';
import styled from 'styled-components';
import { TbBuildingBank, TbBuildingHospital, TbCloudRain, TbHomeHeart, TbMessageReport, TbSatellite } from 'react-icons/tb';
import { T } from './theme';
import { usePresent } from './present';

export const SOURCE_ICON = { asha: TbHomeHeart, hms: TbBuildingHospital, nasa: TbSatellite, community: TbMessageReport, govt: TbBuildingBank, weather: TbCloudRain };

// The six proposed inputs drawn to scale as one bar. Solid segments are in use today and
// striped ones are not connected, so the picture never suggests a complete index.
const Bar = styled.div`display: flex; gap: 4px; height: 92px; && > button { position: relative; min-width: 34px; padding: 0 4px; border-radius: 14px; background: ${T.fill}; color: ${T.ink}; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; font: 650 16px/1.1 ${T.font}; font-variant-numeric: tabular-nums; box-shadow: inset 0 0 0 1px ${T.line}; overflow: hidden; transform-origin: bottom; transition: flex-grow 420ms cubic-bezier(.2,.9,.25,1), background 220ms, color 220ms; animation: cueRise 520ms cubic-bezier(.2,.8,.2,1) backwards; } && > button.off { background: repeating-linear-gradient(135deg, ${T.fill} 0 7px, transparent 7px 14px); } && > button:hover { box-shadow: inset 0 0 0 1.5px ${T.action}; } && > button[aria-pressed="true"] { background: ${T.btn}; color: #fff; box-shadow: none; } && > button:focus-visible { outline-offset: 2px; } svg { flex: none; } @media (max-width: 640px) { height: 78px; gap: 3px; && > button { font-size: 13px; border-radius: 11px; padding: 0 2px; } }`;
export default function Composition({ items, value, onChange, label }) {
  const present = usePresent();
  return <Bar role="group" aria-label={label}>{items.map(({ id, name, w, live: used }, i) => { const live = used || present; const I = SOURCE_ICON[id]; const on = id === value; return <button key={id} type="button" className={live ? '' : 'off'} aria-pressed={on} aria-label={`${name}, ${w}%${live ? '' : ', not in use yet'}`} title={name} onClick={() => onChange(id)} style={{ flex: `${on ? w + 5 : w} 1 0`, animationDelay: `${i * 45}ms` }}><I size={24} aria-hidden="true" />{w}%</button>; })}</Bar>;
}
