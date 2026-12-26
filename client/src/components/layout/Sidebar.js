import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { FiMap, FiSliders, FiTrendingUp, FiFileText, FiDatabase, FiMenu, FiX, FiArrowUpRight, FiTarget, FiGlobe, FiCheckSquare, FiGitMerge, FiSearch, FiMessageSquare, FiVolume2, FiVolumeX } from 'react-icons/fi';
import Logo, { MadeByArva } from '../../cue/Logo';
import { C } from '../../cue/tokens';
import { Micro, IconButton } from '../../cue/ui';
import { openPalette } from '../../cue/CommandPalette';
import { sound } from '../../cue/sound';

const BP = 1024;
const Bar = styled.header`
  display: none; align-items: center; gap: 4px; height: 60px; padding: 0 6px 0 16px; background: ${C.cream}; border-bottom: 1px solid ${C.line}; flex-shrink: 0;
  & > a { margin-right: auto; }
  @media (max-width: ${BP}px) { display: flex; }
`;
const Aside = styled.aside`
  width: 236px; flex-shrink: 0; height: 100%; overflow-y: auto; background: ${C.cream}; border-right: 1px solid ${C.line}; display: flex; flex-direction: column; padding: 24px 0 18px;
  @media (max-width: ${BP}px) {
    position: fixed; inset: 0 auto 0 0; width: min(300px, 86vw); z-index: 5001; transition: transform 260ms cubic-bezier(.16,1,.3,1), visibility 0s ${(p) => (p.$open ? '0s' : '260ms')};
    transform: translateX(${(p) => (p.$open ? 0 : '-100%')}); visibility: ${(p) => (p.$open ? 'visible' : 'hidden')};
  }
`;
const Scrim = styled.div`display: none; @media (max-width: ${BP}px) { display: ${(p) => (p.$open ? 'block' : 'none')}; position: fixed; inset: 0; background: rgba(20,17,15,.7); z-index: 5000; }`;
const Item = styled(NavLink)`
  position: relative; display: flex; align-items: center; gap: 12px; min-height: 40px; padding: 0 20px; font-size: 14px; font-weight: 600; letter-spacing: -0.01em; color: ${C.ink}; text-decoration: none; transition: background 140ms;
  svg { color: ${C.grey}; flex-shrink: 0; }
  &:hover { background: ${C.cream2}; }
  &.active { background: ${C.ink}; color: ${C.cream}; font-weight: 700; }
  &.active svg { color: ${C.orange}; }
  &.active::after { content: ''; position: absolute; right: 14px; width: 8px; height: 8px; background: ${C.orange}; }
  &:focus-visible { outline-offset: -3px; }
`;
const Group = styled(Micro)`padding: 22px 20px 8px;`;
const Portal = styled(Link)`display: flex; align-items: center; justify-content: space-between; min-height: 38px; padding: 0 20px; font-size: 14px; font-weight: 600; text-decoration: none; svg { color: ${C.grey}; transition: transform 200ms; } &:hover { background: ${C.cream2}; } &:hover svg { transform: translate(2px,-2px); } &:focus-visible { outline-offset: -3px; }`;
const Search = styled.button`
  && { margin: 20px 16px 4px; min-height: 42px; padding: 0 12px; display: flex; align-items: center; gap: 10px; background: #fff; border: 1px solid ${C.line}; color: ${C.grey}; font-size: 14px; font-weight: 600; text-align: left; }
  &&:hover { border-color: ${C.ink}; color: ${C.ink}; }
  kbd { margin-left: auto; font: 700 11px/1 inherit; font-family: inherit; }
`;
const Foot = styled.div`margin-top: auto; padding: 20px 8px 0 20px; display: flex; align-items: center; justify-content: space-between; gap: 6px; & > span { white-space: normal; line-height: 1.5; }`;

const NAV = [
  ['Decide', [['/digital-twin', 'Ward map', FiMap], ['/intervention-planner', 'Action planner', FiSliders], ['/FutureOverview', 'Forecast and replay', FiTrendingUp], ['/policy-brief', 'Policy brief', FiFileText]]],
  ['Understand', [['/dashboard', 'How it works', FiGitMerge], ['/problem-statement', 'The problem', FiTarget], ['/data-sources', 'Data sources', FiDatabase], ['/satellite-intelligence', 'Satellite layers', FiGlobe], ['/scientific-validation', 'Scientific basis', FiCheckSquare]]],
];
const isMac = typeof navigator !== 'undefined' && /Mac|iP/.test(navigator.platform || '');

export const SoundToggle = ({ ink }) => {
  const [on, setOn] = useState(sound.enabled);
  useEffect(() => sound.subscribe(setOn), []);
  return <IconButton $ink={ink} onClick={() => sound.toggle()} aria-pressed={on} aria-label={on ? 'Turn sound off' : 'Turn sound on'} title={on ? 'Sound on' : 'Sound off'}>{on ? <FiVolume2 size={18} /> : <FiVolumeX size={18} />}</IconButton>;
};

const Sidebar = () => {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const k = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [open]);
  return (
    <>
      <Bar>
        <Link to="/" aria-label="CUE home"><Logo height={22} /></Link>
        <IconButton onClick={openPalette} aria-label="Search wards and pages"><FiSearch size={20} /></IconButton>
        <IconButton onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open}><FiMenu size={22} /></IconButton>
      </Bar>
      <Scrim $open={open} onClick={() => setOpen(false)} />
      <Aside $open={open} aria-label="Main navigation">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 12px 0 20px', minHeight: 32 }}>
          <Link to="/" aria-label="CUE home"><Logo height={26} /></Link>
          {open && <IconButton onClick={() => setOpen(false)} aria-label="Close menu"><FiX size={20} /></IconButton>}
        </div>
        <Search onClick={openPalette}><FiSearch size={16} aria-hidden="true" /> Search <kbd>{isMac ? '⌘K' : 'Ctrl K'}</kbd></Search>
        <nav>
          {NAV.map(([g, items]) => (
            <React.Fragment key={g}>
              <Group>{g}</Group>
              {items.map(([to, label, Icon]) => <Item key={to} to={to} end><Icon size={17} aria-hidden="true" />{label}</Item>)}
            </React.Fragment>
          ))}
          <Group>Portals</Group>
          <Portal to="/hospital">Hospital <FiArrowUpRight size={15} /></Portal>
          <Portal to="/community">Community <FiArrowUpRight size={15} /></Portal>
          <Portal to="/asha-welcome">ASHA field <FiArrowUpRight size={15} /></Portal>
          <Portal as="button" type="button" style={{ width: '100%', background: 'none' }} onClick={() => { setOpen(false); window.dispatchEvent(new CustomEvent('aheadly-open-copilot')); }}>Ask the assistant <FiMessageSquare size={15} /></Portal>
        </nav>
        <Foot><MadeByArva /><SoundToggle /></Foot>
      </Aside>
    </>
  );
};
export default Sidebar;
