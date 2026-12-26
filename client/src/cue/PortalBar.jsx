import React from 'react';
import styled from 'styled-components';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiMoon, FiSun } from 'react-icons/fi';
import Logo from './Logo';
import { IconButton } from './ui';
import { T, glass } from './theme';
import { SPRING } from './glass';
import { toggleAppearance, useAppearance } from './appearance';

// Floating bar shared by the hospital, resident, ASHA and entry pages. The glass sits on a
// pseudo-element, because a filter on the bar itself would trap the fixed tab bar inside it.
const Shell = styled.header`position: sticky; top: 10px; z-index: 90; margin: 10px auto 0 !important; width: calc(100% - 20px); max-width: ${(p) => p.$w || 1120}px !important; min-height: 56px; padding: 0 8px 0 18px; display: flex; align-items: center; gap: 14px; color: ${T.ink}; &::before { content: ''; position: absolute; inset: 0; z-index: -1; ${glass} border-radius: 18px; }
  .t { font-size: 15px; font-weight: 600; letter-spacing: -.01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } @media (min-width: 941px) and (max-width: 1100px) { .t { display: none; } } @media (max-width: 640px) { .t { font-size: 13px; line-height: 1.2; white-space: normal; } } .r { margin-left: auto; display: flex; align-items: center; gap: 2px; } .r > a { font-size: 14px; font-weight: 500; text-decoration: none; padding: 10px 12px; border-radius: 10px; white-space: nowrap; } .r > a:hover { background: ${T.fill}; } @media print { display: none; }`;
export const PillNav = styled.nav`display: flex; gap: 2px; overflow-x: auto; scrollbar-width: none; &::-webkit-scrollbar { display: none; }
  && > * { position: relative; flex: none; display: flex; align-items: center; justify-content: center; gap: 7px; min-height: 38px; padding: 0 13px; background: none; border: 0; border-radius: 11px; color: ${T.ink}; font: 500 14px/1.2 ${T.font}; text-decoration: none; white-space: nowrap; cursor: pointer; } && > *:hover { background: ${T.fill}; } && > * > * { position: relative; } && > * > i { position: absolute; inset: 0; border-radius: 11px; background: ${T.btn}; } && > .on { color: #fff; font-weight: 600; } && > .on:hover { background: none; } && > *:focus-visible { outline-offset: -3px; } @media (pointer: coarse) { && > * { min-height: 44px; } }
  &.tabs { @media (max-width: 940px) { position: fixed; left: 10px; right: 10px; bottom: calc(10px + env(safe-area-inset-bottom)); z-index: 100; padding: 5px; ${glass} background: var(--t-panel); border-radius: 22px; && > * { flex: 1 1 0; min-width: 0; flex-direction: column; gap: 3px; min-height: 56px; padding: 0 2px; font-size: 11.5px; line-height: 1.1; border-radius: 17px; white-space: normal; text-align: center; } && > * > i { border-radius: 17px; } } @media (min-width: 941px) { svg { display: none; } } }
  @media print { display: none; }`;
export const Pill = ({ id }) => <motion.i layoutId={id} transition={SPRING} />;

export function AppearanceButton() {
  const dark = useAppearance() === 'dark'; const label = dark ? 'Use light appearance' : 'Use dark appearance';
  return <IconButton type="button" onClick={toggleAppearance} aria-label={label} title={label}>{dark ? <FiSun size={18} /> : <FiMoon size={18} />}</IconButton>;
}
export default function PortalBar({ title, children, right, width }) {
  return <Shell $w={width}><Link to="/" aria-label="CUE home" style={{ flex: 'none', padding: '10px 0' }}><Logo height={20} color="var(--t-ink)" /></Link>{title && <span className="t">{title}</span>}{children}<div className="r">{right || <Link to="/">All portals</Link>}<AppearanceButton /></div></Shell>;
}
