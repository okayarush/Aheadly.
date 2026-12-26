import React from 'react';
import styled from 'styled-components';
import { FiArrowRight } from 'react-icons/fi';
import { T } from './theme';
import { MadeByArva } from './Logo';
import { Button } from './ui';
import PortalBar from './PortalBar';

// Entry page shared by the municipal, hospital, resident and ASHA portals.
export const Wrap = styled.div`max-width: 1176px; margin: 0 auto; padding: 0 28px; @media (max-width: 640px) { padding: 0 16px; }`;
const Head = styled.header`padding: clamp(44px, 8vw, 92px) 0 clamp(30px, 5vw, 54px); .ic { width: 64px; height: 64px; border-radius: 19px; display: grid; place-items: center; background: ${T.btn}; color: #fff; margin-bottom: 22px; box-shadow: inset 0 1px 0 rgba(255,255,255,.25), var(--t-lift); } h1 { font-size: clamp(36px, 6vw, 60px); font-weight: 700; letter-spacing: -.038em; line-height: 1.03; text-wrap: balance; } p { font-size: clamp(17px, 2vw, 20px); line-height: 1.45; max-width: 56ch; margin: 16px 0 26px; color: ${T.grey}; } && button { min-height: 50px; padding: 0 24px; font-size: 16px; border-radius: 15px; } > * { animation: cueRise 560ms cubic-bezier(.2,.8,.2,1) backwards; } > *:nth-child(2) { animation-delay: 50ms; } > *:nth-child(3) { animation-delay: 110ms; } > *:nth-child(4) { animation-delay: 170ms; }`;
export const Tiles = styled.div`display: grid; grid-template-columns: repeat(auto-fill, minmax(min(${(p) => p.$min || '300px'}, 100%), 1fr)); gap: 12px;`;
// A card that opens something: icon, title, one line, and an arrow that leans forward on hover.
const Card = styled.button`&& { position: relative; width: 100%; display: grid; grid-template-columns: 46px minmax(0, 1fr) 20px; gap: 2px 14px; align-items: center; padding: 18px; text-align: left; background: ${T.surface}; color: ${T.ink}; border-radius: 20px; box-shadow: var(--t-lift); font: 400 14px/1.45 ${T.font}; text-decoration: none; transition: box-shadow 220ms, transform 260ms cubic-bezier(.2,.8,.2,1); } &&:hover { box-shadow: var(--t-lift-up); transform: translateY(-2px); } &&:active { transform: scale(.985); }
  .i { width: 46px; height: 46px; border-radius: 14px; display: grid; place-items: center; background: ${(p) => (p.$bad ? T.bad : T.actionSoft)}; color: ${(p) => (p.$bad ? T.surface : T.action)}; } b { display: block; font-size: 16px; font-weight: 600; letter-spacing: -.01em; } .d { color: ${T.grey}; } .a { color: ${T.grey}; transition: transform 260ms cubic-bezier(.2,.8,.2,1), color 160ms; } &&:hover .a { transform: translateX(4px); color: ${T.action}; }`;
export const Tile = ({ Icon, title, text, onClick, bad, ...rest }) => <Card type="button" onClick={onClick} $bad={bad} {...rest}><span className="i"><Icon size={23} aria-hidden="true" /></span><span><b>{title}</b><span className="d">{text}</span></span><FiArrowRight className="a" size={18} aria-hidden="true" /></Card>;
export const Foot = () => <footer style={{ padding: '34px 0 30px' }}><Wrap style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 32px', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, color: T.grey }}><span data-fine>CUE is a prototype. It is not in use by any municipal corporation.</span><MadeByArva color="inherit" /></Wrap></footer>;

export default function Welcome({ title, text, cta, onEnter, tasks, Icon, children }) {
  return (
    <div>
      <PortalBar />
      <Wrap><Head>{Icon && <div className="ic"><Icon size={34} aria-hidden="true" /></div>}<h1>{title}</h1><p>{text}</p><Button onClick={onEnter}>{cta}</Button></Head></Wrap>
      <Wrap style={{ paddingBottom: 26 }}><h2 style={{ fontSize: 21, fontWeight: 650, letterSpacing: '-.018em', marginBottom: 14 }}>Services in this portal</h2><Tiles>{tasks.map((t) => <Tile key={t.t} Icon={t.Icon} title={t.t} text={t.d} onClick={t.go} />)}</Tiles></Wrap>
      {children && <Wrap style={{ paddingLeft: 0, paddingRight: 0 }}>{children}</Wrap>}
      <Foot />
    </div>
  );
}
