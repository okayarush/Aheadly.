import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import { motion } from 'framer-motion';
import { Link, useLocation } from 'react-router-dom';
import { FiGrid, FiMap, FiClipboard, FiTrendingUp, FiFileText, FiDatabase, FiMenu, FiX, FiGlobe, FiBookOpen, FiSearch, FiMessageSquare, FiInfo, FiMoon, FiSun } from 'react-icons/fi';
import { TbBuildingHospital, TbHomeHeart, TbUsers } from 'react-icons/tb';
import Logo, { LogoWithTagline } from '../../cue/Logo';
import { T, glass } from '../../cue/theme';
import { SPRING } from '../../cue/glass';
import { toggleAppearance, useAppearance } from '../../cue/appearance';
import { IconButton } from '../../cue/ui';
import { openPalette } from '../../cue/CommandPalette';
import { openAsk } from '../../cue/ask/open';
import { togglePresent, usePresent } from '../../cue/present';

const BP = 1024;
// Demo mode switch: a small dot in the corner, filled while on.
const Dot = styled.button`&& { position: absolute; left: 0; top: 0; width: 24px; height: 24px; padding: 0; display: grid; place-items: center; background: none; border-radius: 12px; } &&::before { content: ''; width: 5px; height: 5px; border-radius: 50%; background: ${(p) => (p.$on ? T.action : T.grey)}; opacity: ${(p) => (p.$on ? 0.75 : 0.28)}; transition: opacity 160ms; } &&:hover::before { opacity: .9; }`;
const Bar = styled.header`display: none; align-items: center; gap: 4px; position: absolute; z-index: 1100; top: 8px; left: 8px; right: 8px; height: 52px; padding: 0 6px 0 16px; ${glass} border-radius: 16px; & > a { margin-right: auto; } @media (max-width: ${BP}px) { display: flex; } @media print { display: none !important; }`;
const Aside = styled.aside`
  position: absolute; z-index: 1100; left: 12px; top: 12px; bottom: 12px; width: 232px; overflow-y: auto; display: flex; flex-direction: column; ${glass} border-radius: 20px; padding: 16px 0 10px; font-family: ${T.font}; scrollbar-color: var(--t-edge) transparent;
  @media (max-width: ${BP}px) { position: fixed; inset: 8px auto 8px 8px; width: min(300px, 86vw); z-index: 5001; background: var(--t-panel); visibility: ${(p) => (p.$open ? 'visible' : 'hidden')}; transition: transform 380ms cubic-bezier(.2,.9,.25,1), visibility 380ms; transform: translateX(${(p) => (p.$open ? 0 : 'calc(-100% - 20px)')}); }
  @media print { display: none !important; }
  .sub { padding: 8px 20px 0; font-size: 12.5px; line-height: 1.4; color: ${T.grey}; } .grp { padding: 14px 20px 4px; font-size: 12px; font-weight: 600; color: ${T.grey}; } .foot { margin-top: auto; padding-top: 6px; border-top: 1px solid ${T.line}; }
  && a.it, && button.it { position: relative; display: flex; align-items: center; gap: 10px; width: calc(100% - 20px); min-height: 33px; margin: 1px 10px; padding: 0 10px; border-radius: 9px; background: none; color: ${T.ink}; font: 400 13.5px/1.3 ${T.font}; text-align: left; text-decoration: none; transition: background 140ms, transform 140ms; svg { flex: none; color: ${T.action}; } > * { position: relative; } > i { position: absolute; inset: 0; border-radius: 9px; background: ${T.btn}; } &:hover { background: ${T.fill}; } &:active { transform: scale(.98); } &:focus-visible { outline-offset: -2px; } &.active { color: #fff; font-weight: 600; } &.active svg { color: #fff; } @media (pointer: coarse) { min-height: 44px; } }
  && .find { margin: 14px 12px 0; min-height: 34px; padding: 0 12px; display: flex; align-items: center; gap: 9px; background: ${T.fill}; border-radius: 10px; color: ${T.ink}; font: 400 14px ${T.font}; &:hover { background: ${T.line}; } kbd { margin-left: auto; font: 12px ${T.font}; color: ${T.grey}; } }`;
const Scrim = styled.div`display: none; @media (max-width: ${BP}px) { display: ${(p) => (p.$open ? 'block' : 'none')}; position: fixed; inset: 0; background: var(--t-scrim); z-index: 5000; animation: fadeIn 200ms ease-out; }`;

export const NAV = [
  ['Monitor', [['/overview', 'City overview', FiGrid], ['/digital-twin', 'Ward risk map', FiMap], ['/FutureOverview', 'Outbreak forecast', FiTrendingUp]]],
  ['Respond', [['/intervention-planner', 'Intervention planning', FiClipboard], ['/policy-brief', 'Ward briefs', FiFileText]]],
  ['Reference', [['/dashboard', 'Methodology', FiBookOpen], ['/data-sources', 'Data sources', FiDatabase], ['/satellite-intelligence', 'Satellite data', FiGlobe], ['/scientific-validation', 'Research basis', FiFileText], ['/problem-statement', 'Scope and status', FiInfo]]],
  ['Other portals', [['/hospital', 'Hospitals', TbBuildingHospital], ['/asha-welcome', 'ASHA field staff', TbHomeHeart], ['/community', 'Residents', TbUsers]]],
];
const isMac = typeof navigator !== 'undefined' && /Mac|iP/.test(navigator.platform || '');

export default function Sidebar() {
  const [open, setOpen] = useState(false); const { pathname } = useLocation(); const present = usePresent(); const dark = useAppearance() === 'dark'; const at = pathname === '/health-priority' ? '/policy-brief' : pathname;
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => { if (!open) return undefined; const k = (e) => e.key === 'Escape' && setOpen(false); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [open]);
  return (
    <>
      <Bar><Link to="/" aria-label="CUE home"><Logo height={20} color="var(--t-ink)" /></Link><IconButton onClick={() => openAsk()} aria-label="Ask CUE"><FiMessageSquare size={19} /></IconButton><IconButton onClick={openPalette} aria-label="Search wards and pages"><FiSearch size={19} /></IconButton><IconButton onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open}><FiMenu size={21} /></IconButton></Bar>
      <Scrim $open={open} onClick={() => setOpen(false)} />
      <Aside $open={open} aria-label="Main navigation">
        <Dot type="button" $on={present} aria-label="Demo mode" aria-pressed={present} onClick={togglePresent} />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 12px 0 20px', minHeight: 32 }}><Link to="/" aria-label="CUE home"><LogoWithTagline height={22} color="var(--t-ink)" /></Link>{open && <IconButton onClick={() => setOpen(false)} aria-label="Close menu"><FiX size={20} /></IconButton>}</div>
        <div className="sub">Municipal health intelligence<br />Solapur, 16 wards</div>
        <button type="button" className="find" onClick={openPalette}><FiSearch size={15} aria-hidden="true" /> Search <kbd>{isMac ? '⌘K' : 'Ctrl K'}</kbd></button>
        <nav style={{ paddingBottom: 12 }}>{NAV.map(([g, items]) => <React.Fragment key={g}><div className="grp">{g}</div>{items.map(([to, label, Icon]) => { const on = at === to; return <Link key={to} to={to} data-fine={to === '/problem-statement' ? '' : undefined} className={`it${on ? ' active' : ''}`} aria-current={on ? 'page' : undefined}>{on && <motion.i layoutId="nav-pill" transition={SPRING} />}{Icon && <Icon size={16} aria-hidden="true" />}<span>{label}</span></Link>; })}</React.Fragment>)}</nav>
        <div className="foot"><button type="button" className="it" onClick={() => { setOpen(false); openAsk(); }}><FiMessageSquare size={16} aria-hidden="true" /><span>Ask CUE</span></button><button type="button" className="it" onClick={toggleAppearance}>{dark ? <FiSun size={16} aria-hidden="true" /> : <FiMoon size={16} aria-hidden="true" />}<span>{dark ? 'Light appearance' : 'Dark appearance'}</span></button></div>
      </Aside>
    </>
  );
}
