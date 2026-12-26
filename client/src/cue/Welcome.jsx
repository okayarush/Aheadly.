import React from 'react';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { FiArrowUpRight } from 'react-icons/fi';
import { C } from './tokens';
import Logo, { MadeByArva } from './Logo';
import { Button } from './ui';

// Shared front door for the City, Hospital and ASHA portals.
const Hero = styled.header`background: ${C.ink}; color: ${C.cream}; padding: 0 28px 56px; .bar { height: 72px; display: flex; align-items: center; justify-content: space-between; margin-bottom: clamp(36px, 8vh, 96px); } .bar a:last-child { color: ${C.cream}; font-size: 14px; font-weight: 700; padding: 12px 0; text-underline-offset: 4px; }
  h1 { font-size: clamp(44px, 9vw, 150px); font-weight: 900; letter-spacing: -0.065em; line-height: .88; margin: 0; max-width: 11ch; } .foot { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 24px 48px; margin-top: 36px; } p { font-size: clamp(17px, 1.5vw, 21px); line-height: 1.45; max-width: 44ch; color: #D9D1C7; }
  h1 span { display: inline-block; overflow: hidden; vertical-align: top; padding: .04em .06em .16em 0; margin: -.04em 0 -.16em; } h1 i { display: inline-block; font-style: normal; animation: up 760ms cubic-bezier(.16,1,.3,1) both; animation-delay: calc(var(--i) * 60ms + 80ms); } @keyframes up { from { transform: translateY(115%); } }
  @media (max-width: 640px) { padding: 0 16px 36px; }`;
const Task = styled.button`
  && { position: relative; isolation: isolate; overflow: hidden; width: 100%; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 40px; gap: 6px 40px; align-items: center; padding: 26px 28px; text-align: left; background: none; border: 0; border-bottom: 1px solid ${C.line}; color: ${C.ink}; cursor: pointer; }
  &::before { content: ''; position: absolute; inset: 0; background: ${C.orange}; transform: scaleY(0); transform-origin: bottom; transition: transform 340ms cubic-bezier(.16,1,.3,1); z-index: -1; } &:hover::before, &:focus-visible::before { transform: none; }
  b { font-size: clamp(26px, 3.8vw, 56px); font-weight: 900; letter-spacing: -0.055em; line-height: .98; } span { font-size: 17px; line-height: 1.45; color: ${C.grey}; transition: color 140ms; } &:hover span, &:focus-visible span { color: ${C.ink}; } svg { width: 30px; height: 30px; justify-self: end; transition: transform 300ms cubic-bezier(.16,1,.3,1); } &:hover svg { transform: translate(3px, -3px); }
  @media (max-width: 800px) { && { grid-template-columns: minmax(0, 1fr) 28px; padding: 20px 16px; } span { grid-column: 1; font-size: 16px; } svg { grid-row: 1; grid-column: 2; width: 24px; height: 24px; } }`;
const Foot = styled.footer`display: flex; flex-wrap: wrap; gap: 12px 40px; justify-content: space-between; align-items: center; padding: 28px; border-top: 1px solid ${C.line}; p { font-size: 14px; color: ${C.grey}; line-height: 1.5; } @media (max-width: 640px) { padding: 24px 16px; }`;

export default function Welcome({ title, text, cta, onEnter, tasks, children }) {
  return (
    <div>
      <Hero>
        <div className="bar"><Link to="/" aria-label="CUE home"><Logo height={26} color={C.cream} /></Link><Link to="/">Change role</Link></div>
        <h1 aria-label={title}>{title.split(' ').map((w, i) => <React.Fragment key={i}>{i > 0 && ' '}<span aria-hidden="true"><i style={{ '--i': i }}>{w}</i></span></React.Fragment>)}</h1>
        <div className="foot"><p>{text}</p><Button onClick={onEnter} style={{ minHeight: 56, padding: '16px 26px', fontSize: 17 }}>{cta} <FiArrowUpRight aria-hidden="true" /></Button></div>
      </Hero>
      {tasks.map((t) => <Task key={t.t} type="button" onClick={t.go}><b>{t.t}</b><span>{t.d}</span><FiArrowUpRight aria-hidden="true" /></Task>)}
      {children}
      <Foot><p>CUE is a prototype with illustrative data. It is not in use by any city.</p><MadeByArva /></Foot>
    </div>
  );
}
