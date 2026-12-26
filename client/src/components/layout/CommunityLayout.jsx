import React from 'react';
import styled from 'styled-components';
import { Link, useLocation } from 'react-router-dom';
import { FiHome, FiMessageSquare, FiHeart, FiUsers, FiUser } from 'react-icons/fi';
import { T } from '../../cue/theme';
import PortalBar, { Pill, PillNav } from '../../cue/PortalBar';

const Wrap = styled.div`min-height: 100%; color: ${T.ink}; padding-bottom: 100px; > * { max-width: 1176px; margin-left: auto; margin-right: auto; } @media (min-width: 941px) { padding-bottom: 40px; }`;
const ITEMS = [['Home', FiHome, '/community'], ['Report issue', FiMessageSquare, '/community-sanitation'], ['Symptoms', FiHeart, '/community-symptoms'], ['Ward status', FiUsers, '/leaderboard'], ['Record', FiUser, '/health-passport']];

export default function CommunityLayout({ children }) {
  const { pathname } = useLocation();
  return (
    <Wrap>
      <PortalBar>
        <PillNav className="tabs" aria-label="Residents' portal">{ITEMS.map(([t, I, to]) => { const on = pathname === to; return <Link key={to} to={to} className={on ? 'on' : ''} aria-current={on ? 'page' : undefined}>{on && <Pill id="resident-nav" />}<I size={20} aria-hidden="true" /><span>{t}</span></Link>; })}</PillNav>
      </PortalBar>
      {children}
    </Wrap>
  );
}
