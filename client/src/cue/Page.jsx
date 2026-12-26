import React, { useEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import { C } from './tokens';

// Shared page furniture for the cream shell.
export const PageHead = styled.header`
  padding: 28px 28px 24px; h1 { font-size: clamp(34px, 5vw, 68px); font-weight: 900; letter-spacing: -0.055em; line-height: .96; margin: 0; max-width: 16ch; }
  p { font-size: 17px; line-height: 1.5; color: ${C.grey}; max-width: 62ch; margin-top: 16px; } .tags { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 16px; }
  @media (max-width: 640px) { padding: 22px 16px 20px; }
`;
export const Section = styled.section`padding: ${(p) => (p.$tight ? '32px 28px' : '56px 28px')}; background: ${(p) => (p.$ink ? C.ink : 'transparent')}; color: ${(p) => (p.$ink ? C.cream : C.ink)}; border-top: 1px solid ${(p) => (p.$ink ? C.ink : C.line)};
  > h2, .sechead h2 { font-size: clamp(26px, 3.2vw, 42px); font-weight: 900; letter-spacing: -0.045em; line-height: 1.02; margin: 0; } @media (max-width: 640px) { padding: ${(p) => (p.$tight ? '26px 16px' : '40px 16px')}; }`;
export const Lead = styled.p`font-size: 16px; line-height: 1.55; max-width: 62ch; margin-top: 10px; color: ${(p) => (p.$ink ? C.greyInk : C.grey)};`;
export const Tabs = styled.div`display: flex; flex-wrap: wrap; gap: 0; button { min-height: 44px; padding: 0 16px; font-size: 14px; font-weight: 700; background: transparent; color: ${(p) => (p.$ink ? C.cream : C.ink)}; box-shadow: inset 0 0 0 1px ${(p) => (p.$ink ? C.inkLine : C.line)}; margin: 0 -1px -1px 0; transition: background 140ms; }
  button:hover { background: ${(p) => (p.$ink ? C.ink3 : C.cream2)}; } button[aria-pressed="true"] { background: ${(p) => (p.$ink ? C.orange : C.ink)}; color: ${(p) => (p.$ink ? C.ink : C.cream)}; }`;

const RiseBox = styled.div`opacity: 0; transform: translateY(28px); &.in { opacity: 1; transform: none; transition: opacity 420ms, transform 760ms cubic-bezier(.16,1,.3,1); } @media (prefers-reduced-motion: reduce) { opacity: 1; transform: none; }`;
// Slides its content in once, the first time it enters the viewport.
export function Rise({ children, className = '', ...rest }) {
  const ref = useRef(null); const [on, setOn] = useState(false);
  useEffect(() => { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { rootMargin: '0px 0px -6% 0px' }); io.observe(ref.current); return () => io.disconnect(); }, []);
  return <RiseBox ref={ref} className={`${className} ${on ? 'in' : ''}`} {...rest}>{children}</RiseBox>;
}
// Heading on the left, content on the right. Stacks below 900px.
export const Split = styled.div`display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: 24px 56px; align-items: start; h2 { font-size: clamp(30px, 4vw, 60px); font-weight: 900; letter-spacing: -0.055em; line-height: .97; margin: 0; } h3 { font-size: 20px; font-weight: 800; letter-spacing: -0.025em; line-height: 1.2; margin: 0 0 6px; } p { font-size: 17px; line-height: 1.55; max-width: 60ch; } > div > * + p { margin-top: 12px; } @media (max-width: 900px) { grid-template-columns: minmax(0, 1fr); }`;
export const Rows = styled.ul`list-style: none; padding: 0; margin: 0; li { border-top: 1px solid ${(p) => (p.$ink ? C.inkLine : C.line)}; padding: 16px 0; } li:first-child { border-top: 2px solid ${(p) => (p.$ink ? C.cream : C.ink)}; } p { font-size: 16px; line-height: 1.5; color: ${(p) => (p.$ink ? C.greyInk : C.grey)}; }`;
export const Tech = styled.details`margin-top: 24px; border: 1px solid ${(p) => (p.$ink ? C.inkLine : C.line)}; summary { cursor: pointer; padding: 13px 16px; min-height: 44px; font-size: 15px; font-weight: 700; } summary:hover { background: ${(p) => (p.$ink ? C.ink3 : C.cream2)}; } .in { padding: 4px 16px 18px; font-size: 15px; line-height: 1.6; } .in p { font-size: 15px; } .in p + p { margin-top: 8px; } code { font-family: ui-monospace, Menlo, monospace; font-size: 14px; overflow-wrap: anywhere; }`;
export const TableWrap = styled.div`overflow-x: auto; table { width: 100%; border-collapse: collapse; font-size: 15px; font-variant-numeric: tabular-nums; } th, td { text-align: left; padding: 12px 16px 12px 0; border-bottom: 1px solid ${(p) => (p.$ink ? C.inkLine : C.line)}; white-space: nowrap; } th { font-size: 14px; font-weight: 700; color: ${(p) => (p.$ink ? C.greyInk : C.grey)}; border-bottom: 2px solid ${(p) => (p.$ink ? C.cream : C.ink)}; }`;
